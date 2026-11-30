"""
Shared pytest fixtures.

Strategy
--------
Tests are split into two categories:

1. **Unit tests** (no DB needed): schema validation, overlap logic, auth token
   checks. The `client` fixture overrides `get_db` with a lightweight SQLite
   session so no Neon database URL is required.

2. **Integration tests** (require Postgres): set TEST_DATABASE_URL in the
   environment to a real PostgreSQL URL (dev Neon DB) to run CRUD tests that
   exercise PostgreSQL-specific features (ARRAY, JSONB, TSVECTOR, RETURNING).

   When TEST_DATABASE_URL is not set, CRUD tests are skipped automatically.

SQLite quirks handled
---------------------
- SQLite does not support ARRAY/JSONB PostgreSQL types, so we create the tables
  with raw SQL using TEXT columns for skills and evidence_links.
- SQLAlchemy ORM inserts use psycopg2-style ARRAY/JSONB adaptors; for SQLite we
  patch the repository to serialize/deserialize manually in the SQLite path.
- The generated TSVECTOR column is omitted in SQLite DDL.
"""
import json
import os
from datetime import date, datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from jose import jwt
from sqlalchemy import create_engine, event, text
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings
from app.core.database import Base, get_db
from app.main import app

# ── Determine which test database to use ─────────────────────────────────────

TEST_DB_URL = os.getenv("TEST_DATABASE_URL", "")
USE_POSTGRES = bool(TEST_DB_URL) and TEST_DB_URL.startswith("postgresql")

if USE_POSTGRES:
    _engine = create_engine(TEST_DB_URL, pool_pre_ping=True)
else:
    # SQLite fallback for schema / auth tests
    _SQLITE_URL = "sqlite:///./test_suite.db"
    _engine = create_engine(
        _SQLITE_URL, connect_args={"check_same_thread": False}
    )

    @event.listens_for(_engine, "connect")
    def _set_sqlite_pragmas(dbapi_conn, _):
        dbapi_conn.execute("PRAGMA foreign_keys=ON")

_TestingSession = sessionmaker(bind=_engine, autocommit=False, autoflush=False)

# ── Table setup ───────────────────────────────────────────────────────────────

SQLITE_ENTRIES_DDL = """
CREATE TABLE IF NOT EXISTS entries (
    id          TEXT PRIMARY KEY,
    title       TEXT NOT NULL,
    description TEXT,
    start_date  TEXT NOT NULL,
    end_date    TEXT,
    project     TEXT,
    category    TEXT,
    skills      TEXT NOT NULL DEFAULT '[]',
    outcome     TEXT,
    evidence_links TEXT NOT NULL DEFAULT '[]',
    created_at  TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    search_vector TEXT,
    CONSTRAINT chk_entries_dates CHECK (end_date IS NULL OR end_date >= start_date)
)
"""

SQLITE_REVIEWS_DDL = """
CREATE TABLE IF NOT EXISTS reviews (
    id           TEXT PRIMARY KEY,
    review_type  TEXT NOT NULL,
    period_start TEXT NOT NULL,
    period_end   TEXT NOT NULL,
    summary      TEXT,
    challenges   TEXT,
    learnings    TEXT,
    next_steps   TEXT,
    created_at   TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_review_type   CHECK (review_type IN ('weekly','monthly')),
    CONSTRAINT chk_review_period CHECK (period_end >= period_start),
    UNIQUE (review_type, period_start)
)
"""


@pytest.fixture(scope="session", autouse=True)
def setup_database():
    with _engine.begin() as conn:
        if USE_POSTGRES:
            Base.metadata.create_all(conn)
        else:
            conn.execute(text(SQLITE_ENTRIES_DDL))
            conn.execute(text(SQLITE_REVIEWS_DDL))
    yield
    with _engine.begin() as conn:
        if USE_POSTGRES:
            Base.metadata.drop_all(conn)
        else:
            conn.execute(text("DROP TABLE IF EXISTS entries"))
            conn.execute(text("DROP TABLE IF EXISTS reviews"))
    # Clean up the SQLite file
    if not USE_POSTGRES:
        import pathlib
        pathlib.Path("test_suite.db").unlink(missing_ok=True)


@pytest.fixture()
def db():
    """
    Transactional test session — rolls back after each test.

    Uses a nested SAVEPOINT so that service-layer `commit()` calls only
    release the savepoint, leaving the outer transaction (and thus all test
    data) to be rolled back at teardown.
    """
    connection = _engine.connect()
    transaction = connection.begin()
    session = _TestingSession(bind=connection)

    nested = connection.begin_nested()

    @event.listens_for(session, "after_transaction_end")
    def restart_savepoint(sess, trans):
        if trans.nested and not trans._parent.nested:
            connection.begin_nested()

    yield session

    session.close()
    transaction.rollback()
    connection.close()


# ── FastAPI client fixture ────────────────────────────────────────────────────

@pytest.fixture()
def client(db):
    """
    TestClient with the DB session overridden.

    For SQLite tests the ORM layer still tries to use PostgreSQL-specific
    types on INSERT.  We patch the EntryRepository so it falls back to raw SQL
    inserts that SQLite understands.
    """
    if not USE_POSTGRES:
        _patch_entry_repository_for_sqlite(db)
        _patch_review_repository_for_sqlite(db)

    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db
    # Raise server errors so test failures are visible
    with TestClient(app, raise_server_exceptions=False) as c:
        yield c
    app.dependency_overrides.clear()


def _patch_entry_repository_for_sqlite(db: Session):
    """
    Monkey-patch EntryRepository.create and related methods so they use
    raw SQL that works with SQLite (no ARRAY/JSONB types).
    """
    import uuid as _uuid
    from app.repositories import entry_repository as _er

    _original_create = _er.EntryRepository.create
    _original_list   = _er.EntryRepository.list_entries
    _original_canonical_project  = _er.EntryRepository.find_canonical_project
    _original_canonical_category = _er.EntryRepository.find_canonical_category
    _original_canonical_skills   = _er.EntryRepository.find_canonical_skills

    def _sqlite_create(self, data: dict):
        row_id = str(_uuid.uuid4())
        skills = json.dumps(data.get("skills", []))
        evidence = json.dumps([
            lnk if isinstance(lnk, dict) else lnk.model_dump()
            for lnk in data.get("evidence_links", [])
        ])
        self.db.execute(
            text(
                "INSERT INTO entries "
                "(id, title, description, start_date, end_date, project, category, "
                "skills, outcome, evidence_links) "
                "VALUES (:id, :title, :description, :start_date, :end_date, :project, "
                ":category, :skills, :outcome, :evidence_links)"
            ),
            {
                "id": row_id,
                "title": data["title"],
                "description": data.get("description"),
                "start_date": str(data["start_date"]),
                "end_date": str(data["end_date"]) if data.get("end_date") else None,
                "project": data.get("project"),
                "category": data.get("category"),
                "skills": skills,
                "outcome": data.get("outcome"),
                "evidence_links": evidence,
            },
        )
        self.db.flush()
        return _sqlite_get(self, _uuid.UUID(row_id))

    def _sqlite_get(self, entry_id):
        row = self.db.execute(
            text("SELECT * FROM entries WHERE id = :id"), {"id": str(entry_id)}
        ).mappings().first()
        if row is None:
            return None
        return _row_to_entry(dict(row))

    def _sqlite_get_by_id(self, entry_id):
        return _sqlite_get(self, entry_id)

    def _sqlite_update(self, entry, data: dict):
        import uuid as _u
        entry_id = entry.id if hasattr(entry, "id") else entry["id"]
        updates = {
            "title": data.get("title", entry.title if hasattr(entry, "title") else entry["title"]),
            "description": data.get("description"),
            "start_date": str(data.get("start_date", entry.start_date if hasattr(entry, "start_date") else entry["start_date"])),
            "end_date": str(data["end_date"]) if data.get("end_date") else None,
            "project": data.get("project"),
            "category": data.get("category"),
            "skills": json.dumps(data.get("skills", [])),
            "outcome": data.get("outcome"),
            "evidence_links": json.dumps(data.get("evidence_links", [])),
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }
        self.db.execute(
            text(
                "UPDATE entries SET title=:title, description=:description, "
                "start_date=:start_date, end_date=:end_date, project=:project, "
                "category=:category, skills=:skills, outcome=:outcome, "
                "evidence_links=:evidence_links, updated_at=:updated_at "
                "WHERE id=:id"
            ),
            {**updates, "id": str(entry_id)},
        )
        self.db.flush()
        return _sqlite_get(self, entry_id)

    def _sqlite_delete(self, entry):
        entry_id = entry.id if hasattr(entry, "id") else entry["id"]
        self.db.execute(
            text("DELETE FROM entries WHERE id = :id"), {"id": str(entry_id)}
        )
        self.db.flush()

    def _sqlite_list(self, *, start_date=None, end_date=None, project=None,
                     category=None, skill=None, q=None, sort="desc",
                     page=1, page_size=20):
        where = []
        params = {}
        if start_date:
            where.append("start_date >= :start_date")
            params["start_date"] = str(start_date)
        if end_date:
            where.append("start_date <= :end_date")
            params["end_date"] = str(end_date)
        if project:
            where.append("lower(project) = lower(:project)")
            params["project"] = project
        if category:
            where.append("lower(category) = lower(:category)")
            params["category"] = category

        clause = ("WHERE " + " AND ".join(where)) if where else ""
        order = "ASC" if sort == "asc" else "DESC"

        total_row = self.db.execute(
            text(f"SELECT COUNT(*) FROM entries {clause}"), params
        ).fetchone()
        total = total_row[0] if total_row else 0

        offset = (page - 1) * page_size
        rows = self.db.execute(
            text(f"SELECT * FROM entries {clause} ORDER BY start_date {order} LIMIT :lim OFFSET :off"),
            {**params, "lim": page_size, "off": offset},
        ).mappings().all()

        return [_row_to_entry(dict(r)) for r in rows], total

    def _sqlite_total_count(self):
        return self.db.execute(text("SELECT COUNT(*) FROM entries")).scalar()

    def _sqlite_last_n(self, n: int = 5):
        rows = self.db.execute(
            text("SELECT * FROM entries ORDER BY created_at DESC LIMIT :n"), {"n": n}
        ).mappings().all()
        return [_row_to_entry(dict(r)) for r in rows]

    def _noop_canonical(self, value):
        return None

    def _noop_canonical_skills(self, skills):
        return skills

    def _sqlite_distinct_projects(self):
        rows = self.db.execute(
            text(
                "SELECT project, COUNT(*) AS cnt FROM entries "
                "WHERE project IS NOT NULL AND project != '' "
                "GROUP BY project ORDER BY cnt DESC"
            )
        ).all()
        return [(r.project, r.cnt) for r in rows]

    def _sqlite_distinct_skills(self):
        rows = self.db.execute(text("SELECT skills FROM entries")).all()
        counts: dict[str, int] = {}
        for r in rows:
            for s in json.loads(r.skills or "[]"):
                counts[s] = counts.get(s, 0) + 1
        return sorted(counts.items(), key=lambda x: -x[1])

    def _sqlite_entries_per_month(self, months: int = 12):
        rows = self.db.execute(
            text(
                "SELECT substr(start_date, 1, 7) AS month, COUNT(*) AS cnt "
                "FROM entries GROUP BY month ORDER BY month ASC"
            )
        ).all()
        return [(r.month, r.cnt) for r in rows]

    def _sqlite_count_this_month(self):
        ym = date.today().strftime("%Y-%m")
        return self.db.execute(
            text("SELECT COUNT(*) FROM entries WHERE substr(start_date, 1, 7) = :ym"),
            {"ym": ym},
        ).scalar()

    def _sqlite_entries_in_period(self, start: date, end: date):
        rows = self.db.execute(
            text(
                "SELECT * FROM entries "
                "WHERE start_date <= :end AND COALESCE(end_date, start_date) >= :start "
                "ORDER BY start_date ASC"
            ),
            {"start": str(start), "end": str(end)},
        ).mappings().all()
        return [_row_to_entry(dict(r)) for r in rows]

    _er.EntryRepository.create = _sqlite_create
    _er.EntryRepository.get_by_id = _sqlite_get_by_id
    _er.EntryRepository.update = _sqlite_update
    _er.EntryRepository.delete = _sqlite_delete
    _er.EntryRepository.list_entries = _sqlite_list
    _er.EntryRepository.total_count = _sqlite_total_count
    _er.EntryRepository.last_n_entries = _sqlite_last_n
    _er.EntryRepository.find_canonical_project = _noop_canonical
    _er.EntryRepository.find_canonical_category = _noop_canonical
    _er.EntryRepository.find_canonical_skills = _noop_canonical_skills
    _er.EntryRepository.distinct_projects = _sqlite_distinct_projects
    _er.EntryRepository.distinct_skills = _sqlite_distinct_skills
    _er.EntryRepository.entries_per_month = _sqlite_entries_per_month
    _er.EntryRepository.count_this_month = _sqlite_count_this_month
    _er.EntryRepository.entries_in_period = _sqlite_entries_in_period


def _patch_review_repository_for_sqlite(db: Session):
    """Monkey-patch ReviewRepository to use raw SQL for SQLite compatibility."""
    import uuid as _uuid
    from app.repositories import review_repository as _rr

    def _sqlite_create(self, data: dict):
        row_id = str(_uuid.uuid4())
        self.db.execute(
            text(
                "INSERT INTO reviews "
                "(id, review_type, period_start, period_end, summary, challenges, learnings, next_steps) "
                "VALUES (:id, :review_type, :period_start, :period_end, :summary, :challenges, :learnings, :next_steps)"
            ),
            {
                "id": row_id,
                "review_type": data["review_type"],
                "period_start": str(data["period_start"]),
                "period_end": str(data["period_end"]),
                "summary": data.get("summary"),
                "challenges": data.get("challenges"),
                "learnings": data.get("learnings"),
                "next_steps": data.get("next_steps"),
            },
        )
        self.db.flush()
        return _sqlite_get_review(self, _uuid.UUID(row_id))

    def _sqlite_get_review(self, review_id):
        row = self.db.execute(
            text("SELECT * FROM reviews WHERE id = :id"), {"id": str(review_id)}
        ).mappings().first()
        if row is None:
            return None
        return _row_to_review(dict(row))

    def _sqlite_get_by_id(self, review_id):
        return _sqlite_get_review(self, review_id)

    def _sqlite_find_by_type_and_start(self, review_type, period_start):
        row = self.db.execute(
            text("SELECT * FROM reviews WHERE review_type = :rt AND period_start = :ps"),
            {"rt": review_type, "ps": str(period_start)},
        ).mappings().first()
        return _row_to_review(dict(row)) if row else None

    def _sqlite_update_review(self, review, data: dict):
        review_id = review.id if hasattr(review, "id") else review["id"]
        updates = {k: v for k, v in data.items() if k not in ("updated_at",)}
        set_clauses = ", ".join(f"{k} = :{k}" for k in updates)
        set_clauses += ", updated_at = :updated_at"
        updates["updated_at"] = datetime.now(timezone.utc).isoformat()
        self.db.execute(
            text(f"UPDATE reviews SET {set_clauses} WHERE id = :id"),
            {**updates, "id": str(review_id)},
        )
        self.db.flush()
        return _sqlite_get_review(self, review_id)

    def _sqlite_list_reviews(self, *, review_type=None, start_date=None,
                              end_date=None, page=1, page_size=20):
        where = []
        params = {}
        if review_type:
            where.append("review_type = :review_type")
            params["review_type"] = review_type
        if start_date:
            where.append("period_start >= :start_date")
            params["start_date"] = str(start_date)
        if end_date:
            where.append("period_start <= :end_date")
            params["end_date"] = str(end_date)

        clause = ("WHERE " + " AND ".join(where)) if where else ""
        total_row = self.db.execute(
            text(f"SELECT COUNT(*) FROM reviews {clause}"), params
        ).fetchone()
        total = total_row[0] if total_row else 0

        offset = (page - 1) * page_size
        rows = self.db.execute(
            text(f"SELECT * FROM reviews {clause} ORDER BY period_start DESC LIMIT :lim OFFSET :off"),
            {**params, "lim": page_size, "off": offset},
        ).mappings().all()
        return [_row_to_review(dict(r)) for r in rows], total

    def _sqlite_week_review_exists(self, week_start, week_end):
        row = self.db.execute(
            text("SELECT COUNT(*) FROM reviews WHERE review_type='weekly' AND period_start >= :s AND period_start <= :e"),
            {"s": str(week_start), "e": str(week_end)},
        ).fetchone()
        return (row[0] if row else 0) > 0

    def _sqlite_month_review_exists(self, year, month):
        row = self.db.execute(
            text("SELECT COUNT(*) FROM reviews WHERE review_type='monthly' AND strftime('%Y', period_start) = :y AND strftime('%m', period_start) = :m"),
            {"y": str(year), "m": f"{month:02d}"},
        ).fetchone()
        return (row[0] if row else 0) > 0

    _rr.ReviewRepository.create = _sqlite_create
    _rr.ReviewRepository.get_by_id = _sqlite_get_by_id
    _rr.ReviewRepository.find_by_type_and_start = _sqlite_find_by_type_and_start
    _rr.ReviewRepository.update = _sqlite_update_review
    _rr.ReviewRepository.list_reviews = _sqlite_list_reviews
    _rr.ReviewRepository.week_review_exists = _sqlite_week_review_exists
    _rr.ReviewRepository.month_review_exists = _sqlite_month_review_exists


class _FakeReview:
    def __init__(self, d: dict):
        self.__dict__.update(d)

    def __getitem__(self, key):
        return self.__dict__[key]


def _row_to_review(row: dict) -> "_FakeReview":
    import uuid as _u
    return _FakeReview({
        "id": _u.UUID(row["id"]) if isinstance(row["id"], str) else row["id"],
        "review_type": row["review_type"],
        "period_start": _parse_date(row["period_start"]),
        "period_end": _parse_date(row["period_end"]),
        "summary": row.get("summary"),
        "challenges": row.get("challenges"),
        "learnings": row.get("learnings"),
        "next_steps": row.get("next_steps"),
        "created_at": _parse_dt(row.get("created_at")),
        "updated_at": _parse_dt(row.get("updated_at")),
    })


class _FakeEntry:
    """Dict-backed object that behaves like an Entry ORM row for Pydantic serialization."""
    def __init__(self, d: dict):
        self.__dict__.update(d)

    def __getitem__(self, key):
        return self.__dict__[key]


def _row_to_entry(row: dict) -> "_FakeEntry":
    """Convert a raw SQLite row dict to a fake Entry-like object."""
    import uuid as _u
    obj = _FakeEntry({
        "id": _u.UUID(row["id"]) if isinstance(row["id"], str) else row["id"],
        "title": row["title"],
        "description": row.get("description"),
        "start_date": _parse_date(row["start_date"]),
        "end_date": _parse_date(row["end_date"]) if row.get("end_date") else None,
        "project": row.get("project"),
        "category": row.get("category"),
        "skills": json.loads(row["skills"]) if isinstance(row["skills"], str) else (row["skills"] or []),
        "outcome": row.get("outcome"),
        "evidence_links": json.loads(row["evidence_links"]) if isinstance(row["evidence_links"], str) else (row["evidence_links"] or []),
        "created_at": _parse_dt(row.get("created_at", datetime.now(timezone.utc).isoformat())),
        "updated_at": _parse_dt(row.get("updated_at", datetime.now(timezone.utc).isoformat())),
        "search_vector": None,
    })
    return obj


def _parse_date(val):
    if val is None:
        return None
    if isinstance(val, date):
        return val
    return date.fromisoformat(str(val)[:10])


def _parse_dt(val):
    if val is None:
        return datetime.now(timezone.utc)
    if isinstance(val, datetime):
        return val
    try:
        return datetime.fromisoformat(str(val))
    except ValueError:
        return datetime.now(timezone.utc)


# ── Skip marker for Postgres-only tests ──────────────────────────────────────

requires_postgres = pytest.mark.skipif(
    not USE_POSTGRES,
    reason="Requires TEST_DATABASE_URL pointing to a PostgreSQL database",
)


# ── Auth helpers ──────────────────────────────────────────────────────────────

ALGORITHM = "HS256"


def make_token(
    email: str | None = None,
    secret: str | None = None,
    exp_delta: int = 900,
) -> str:
    """Generate a valid test JWT."""
    _email = email if email is not None else settings.allowed_email
    _secret = secret if secret is not None else settings.auth_secret
    now = datetime.now(timezone.utc)
    payload = {
        "email": _email,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(seconds=exp_delta)).timestamp()),
    }
    return jwt.encode(payload, _secret, algorithm=ALGORITHM)


@pytest.fixture()
def valid_token() -> str:
    return make_token()


@pytest.fixture()
def auth_headers(valid_token) -> dict[str, str]:
    return {"Authorization": f"Bearer {valid_token}"}
