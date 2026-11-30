"""Pydantic schemas for dashboard and appraisal responses."""
from pydantic import BaseModel

from app.schemas.entry import EntryRead


class MonthCount(BaseModel):
    month: str  # YYYY-MM
    count: int


class DashboardResponse(BaseModel):
    total_entries: int
    total_projects: int
    total_skills: int
    entries_this_month: int
    last_5_entries: list[EntryRead]
    entries_per_month: list[MonthCount]
    current_week_review_exists: bool
    current_month_review_exists: bool


class ProjectCount(BaseModel):
    project: str | None
    count: int


class CategoryCount(BaseModel):
    category: str | None
    count: int


class SkillCount(BaseModel):
    skill: str
    count: int


class AppraisalSummaryResponse(BaseModel):
    start_date: str  # ISO date string
    end_date: str
    total_entries: int
    total_evidence: int
    by_project: list[ProjectCount]
    by_category: list[CategoryCount]
    top_skills: list[SkillCount]
    outcomes: list[str]
