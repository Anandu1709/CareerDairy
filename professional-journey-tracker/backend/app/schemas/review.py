"""Pydantic schemas for reviews."""
from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, field_validator, model_validator

VALID_TYPES = {"weekly", "monthly"}


class ReviewBase(BaseModel):
    review_type: str
    period_start: date
    period_end: date
    summary: str | None = None
    challenges: str | None = None
    learnings: str | None = None
    next_steps: str | None = None

    @field_validator("review_type")
    @classmethod
    def valid_type(cls, v: str) -> str:
        if v not in VALID_TYPES:
            raise ValueError(f"review_type must be one of {VALID_TYPES}")
        return v

    @model_validator(mode="after")
    def validate_period(self):
        if self.period_end < self.period_start:
            raise ValueError("period_end must be >= period_start")
        return self


class ReviewCreate(ReviewBase):
    pass


class ReviewUpdate(BaseModel):
    summary: str | None = None
    challenges: str | None = None
    learnings: str | None = None
    next_steps: str | None = None


class ReviewRead(ReviewBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    created_at: datetime
    updated_at: datetime


class ReviewListResponse(BaseModel):
    items: list[ReviewRead]
    total: int
    page: int
    page_size: int
