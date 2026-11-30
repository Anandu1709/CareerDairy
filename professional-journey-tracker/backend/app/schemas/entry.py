"""Pydantic schemas for entries."""
import re
from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, field_validator, model_validator


class EvidenceLinkSchema(BaseModel):
    label: str
    url: str

    @field_validator("label")
    @classmethod
    def label_required(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("label is required")
        return v

    @field_validator("url")
    @classmethod
    def url_https(cls, v: str) -> str:
        if not re.match(r"^https://", v):
            raise ValueError("url must start with https://")
        return v


class EntryBase(BaseModel):
    title: str
    description: str | None = None
    start_date: date
    end_date: date | None = None
    project: str | None = None
    category: str | None = None
    skills: list[str] = []
    outcome: str | None = None
    evidence_links: list[EvidenceLinkSchema] = []

    @model_validator(mode="after")
    def validate_dates(self):
        if self.end_date and self.end_date < self.start_date:
            raise ValueError("end_date must be >= start_date")
        return self

    @field_validator("title")
    @classmethod
    def title_required(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("title is required")
        return v

    @field_validator("project")
    @classmethod
    def project_trim(cls, v: str | None) -> str | None:
        if v is None:
            return None
        v = v.strip()
        return v or None

    @field_validator("category")
    @classmethod
    def category_trim(cls, v: str | None) -> str | None:
        if v is None:
            return None
        v = v.strip()
        return v or None

    @field_validator("skills")
    @classmethod
    def skills_trim(cls, v: list[str]) -> list[str]:
        return [s.strip() for s in v if s and s.strip()]

    @field_validator("evidence_links")
    @classmethod
    def evidence_max_10(cls, v: list[EvidenceLinkSchema]) -> list[EvidenceLinkSchema]:
        if len(v) > 10:
            raise ValueError("evidence_links can have at most 10 items")
        return v


class EntryCreate(EntryBase):
    pass


class EntryUpdate(EntryBase):
    """PUT is a full replace, so all fields present as in EntryCreate."""
    pass


class EntryRead(EntryBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    created_at: datetime
    updated_at: datetime


class EntryListResponse(BaseModel):
    items: list[EntryRead]
    total: int
    page: int
    page_size: int
