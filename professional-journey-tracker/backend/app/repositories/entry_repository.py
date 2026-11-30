"""Data access layer for entries. No business logic here."""
import uuid
from datetime import date
from typing import Any

from sqlalchemy import func, or_, select, text
from sqlalchemy.orm import Session

from app.models.entry import Entry


class EntryRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def create(self, data: dict[str, Any]) -> Entry:
        entry = Entry(**data)
        self.db.add(entry)
        self.db.flush()
        self.db.refresh(entry)
        return entry

    def get_by_id(self, entry_id: uuid.UUID) -> Entry | None:
        return self.db.get(Entry, entry_id)

    def update(self, entry: Entry, data: dict[str, Any]) -> Entry:
        for key, value in data.items():
            setattr(entry, key, value)
        self.db.flush()
        self.db.refresh(entry)
        return entry

    def delete(self, entry: Entry) -> None:
        self.db.delete(entry)
        self.db.flush()

    def list_entries(
        self,
        *,
        start_date: date | None = None,
        end_date: date | None = None,
        project: str | None = None,
        category: str | None = None,
        skill: str | None = None,
        q: str | None = None,
        sort: str = "desc",
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[Entry], int]:
        stmt = select(Entry)

        if start_date:
            stmt = stmt.where(Entry.start_date >= start_date)
        if end_date:
            stmt = stmt.where(Entry.start_date <= end_date)
        if project:
            stmt = stmt.where(func.lower(Entry.project) == project.lower())
        if category:
            stmt = stmt.where(func.lower(Entry.category) == category.lower())
        if skill:
            # PostgreSQL array containment: skill_lower = ANY(lower(skills))
            stmt = stmt.where(
                Entry.skills.any_() if False else  # type: ignore[attr-defined]
                # Use text to call array contains with case-insensitive match
                # We lower-transform the skills column via unnest in SQL
                Entry.skills.op("@>")(
                    # This matches skills that contain the given skill (case-sensitive)
                    # We handle case in the service layer by looking up canonical spelling
                    text(f"ARRAY['{skill}']")
                )
            )
        if q:
            stmt = stmt.where(
                Entry.search_vector.op("@@")(func.plainto_tsquery("english", q))
            )

        count_stmt = select(func.count()).select_from(stmt.subquery())
        total: int = self.db.execute(count_stmt).scalar_one()

        if sort == "asc":
            stmt = stmt.order_by(Entry.start_date.asc())
        else:
            stmt = stmt.order_by(Entry.start_date.desc())

        stmt = stmt.offset((page - 1) * page_size).limit(page_size)
        items = list(self.db.execute(stmt).scalars().all())

        return items, total

    # ── Distinct value helpers ────────────────────────────────────────────────

    def distinct_projects(self) -> list[tuple[str, int]]:
        rows = (
            self.db.execute(
                select(Entry.project, func.count(Entry.id).label("cnt"))
                .where(Entry.project.isnot(None))
                .group_by(Entry.project)
                .order_by(func.count(Entry.id).desc())
            )
            .all()
        )
        return [(r.project, r.cnt) for r in rows]

    def distinct_categories(self) -> list[tuple[str, int]]:
        rows = (
            self.db.execute(
                select(Entry.category, func.count(Entry.id).label("cnt"))
                .where(Entry.category.isnot(None))
                .group_by(Entry.category)
                .order_by(func.count(Entry.id).desc())
            )
            .all()
        )
        return [(r.category, r.cnt) for r in rows]

    def distinct_skills(self) -> list[tuple[str, int]]:
        """Unnest skills array and count occurrences."""
        rows = self.db.execute(
            text(
                """
                SELECT skill, COUNT(*) AS cnt
                FROM entries, unnest(skills) AS skill
                GROUP BY skill
                ORDER BY cnt DESC
                """
            )
        ).all()
        return [(r.skill, r.cnt) for r in rows]

    def entries_per_month(self, months: int = 12) -> list[tuple[str, int]]:
        rows = self.db.execute(
            text(
                """
                SELECT to_char(start_date, 'YYYY-MM') AS month,
                       COUNT(*) AS cnt
                FROM entries
                WHERE start_date >= NOW() - INTERVAL ':months months'
                GROUP BY month
                ORDER BY month ASC
                """.replace(":months", str(months))
            )
        ).all()
        return [(r.month, r.cnt) for r in rows]

    def last_n_entries(self, n: int = 5) -> list[Entry]:
        stmt = select(Entry).order_by(Entry.created_at.desc()).limit(n)
        return list(self.db.execute(stmt).scalars().all())

    def count_entries_in_period(self, start: date, end: date) -> int:
        """Count entries that overlap [start, end]."""
        stmt = select(func.count(Entry.id)).where(
            Entry.start_date <= end,
            func.coalesce(Entry.end_date, Entry.start_date) >= start,
        )
        return self.db.execute(stmt).scalar_one()

    def entries_in_period(self, start: date, end: date) -> list[Entry]:
        stmt = (
            select(Entry)
            .where(
                Entry.start_date <= end,
                func.coalesce(Entry.end_date, Entry.start_date) >= start,
            )
            .order_by(Entry.start_date.asc())
        )
        return list(self.db.execute(stmt).scalars().all())

    def total_count(self) -> int:
        return self.db.execute(select(func.count(Entry.id))).scalar_one()

    def count_this_month(self) -> int:
        stmt = select(func.count(Entry.id)).where(
            func.to_char(Entry.start_date, "YYYY-MM")
            == func.to_char(func.current_date(), "YYYY-MM")
        )
        return self.db.execute(stmt).scalar_one()

    def find_canonical_project(self, project: str) -> str | None:
        """Return existing project name matching case-insensitively, or None."""
        row = self.db.execute(
            select(Entry.project)
            .where(func.lower(Entry.project) == project.lower())
            .limit(1)
        ).scalar_one_or_none()
        return row

    def find_canonical_category(self, category: str) -> str | None:
        row = self.db.execute(
            select(Entry.category)
            .where(func.lower(Entry.category) == category.lower())
            .limit(1)
        ).scalar_one_or_none()
        return row

    def find_canonical_skills(self, skills: list[str]) -> list[str]:
        """
        For each skill in the input list, return the existing spelling
        (case-insensitive match) if one exists, otherwise use the input spelling.
        """
        if not skills:
            return []
        rows = self.db.execute(
            text(
                """
                SELECT DISTINCT skill
                FROM entries, unnest(skills) AS skill
                WHERE lower(skill) = ANY(:lower_skills)
                """,
            ),
            {"lower_skills": [s.lower() for s in skills]},
        ).all()
        canonical_map: dict[str, str] = {r.skill.lower(): r.skill for r in rows}
        return [canonical_map.get(s.lower(), s) for s in skills]
