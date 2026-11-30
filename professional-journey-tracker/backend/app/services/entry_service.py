"""Business logic for entries.

Rules applied here:
- Trim and canonicalize project/category/skills (case-insensitive reuse).
- Validate evidence links (https only, label required, max 10).
- Set updated_at on every update.
- Date validation (end_date >= start_date).
"""
import uuid
from datetime import date, datetime, timezone

from sqlalchemy.orm import Session

from app.models.entry import Entry
from app.repositories.entry_repository import EntryRepository
from app.schemas.entry import EntryCreate, EntryListResponse, EntryRead, EntryUpdate


def _canonicalize(data: dict, repo: EntryRepository) -> dict:
    """Normalize project, category and skills to canonical case-insensitive spellings."""
    if data.get("project"):
        canonical = repo.find_canonical_project(data["project"])
        data["project"] = canonical if canonical else data["project"]
    if data.get("category"):
        canonical = repo.find_canonical_category(data["category"])
        data["category"] = canonical if canonical else data["category"]
    if data.get("skills"):
        data["skills"] = repo.find_canonical_skills(data["skills"])
    return data


def _serialize_evidence(links: list) -> list[dict]:
    return [lnk.model_dump() if hasattr(lnk, "model_dump") else dict(lnk) for lnk in links]


class EntryService:
    def __init__(self, db: Session) -> None:
        self.repo = EntryRepository(db)
        self.db = db

    def create_entry(self, payload: EntryCreate) -> EntryRead:
        data = payload.model_dump()
        data["evidence_links"] = _serialize_evidence(data["evidence_links"])
        data = _canonicalize(data, self.repo)
        entry = self.repo.create(data)
        self.db.commit()
        return EntryRead.model_validate(entry)

    def get_entry(self, entry_id: uuid.UUID) -> EntryRead:
        entry = self.repo.get_by_id(entry_id)
        if not entry:
            raise EntryNotFoundError(entry_id)
        return EntryRead.model_validate(entry)

    def update_entry(self, entry_id: uuid.UUID, payload: EntryUpdate) -> EntryRead:
        entry = self.repo.get_by_id(entry_id)
        if not entry:
            raise EntryNotFoundError(entry_id)
        data = payload.model_dump()
        data["evidence_links"] = _serialize_evidence(data["evidence_links"])
        data = _canonicalize(data, self.repo)
        data["updated_at"] = datetime.now(timezone.utc)
        entry = self.repo.update(entry, data)
        self.db.commit()
        return EntryRead.model_validate(entry)

    def delete_entry(self, entry_id: uuid.UUID) -> None:
        entry = self.repo.get_by_id(entry_id)
        if not entry:
            raise EntryNotFoundError(entry_id)
        self.repo.delete(entry)
        self.db.commit()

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
    ) -> EntryListResponse:
        # Resolve skill to canonical spelling before querying
        if skill:
            skills_resolved = self.repo.find_canonical_skills([skill])
            skill = skills_resolved[0] if skills_resolved else skill

        items, total = self.repo.list_entries(
            start_date=start_date,
            end_date=end_date,
            project=project,
            category=category,
            skill=skill,
            q=q,
            sort=sort,
            page=page,
            page_size=page_size,
        )
        return EntryListResponse(
            items=[EntryRead.model_validate(e) for e in items],
            total=total,
            page=page,
            page_size=page_size,
        )


class EntryNotFoundError(Exception):
    def __init__(self, entry_id: uuid.UUID) -> None:
        self.entry_id = entry_id
        super().__init__(f"Entry {entry_id} not found")
