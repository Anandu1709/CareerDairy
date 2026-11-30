"""Compute dashboard and appraisal data from entries."""
from datetime import date, timedelta

from sqlalchemy.orm import Session

from app.repositories.entry_repository import EntryRepository
from app.repositories.review_repository import ReviewRepository
from app.schemas.dashboard import (
    AppraisalSummaryResponse,
    CategoryCount,
    DashboardResponse,
    MonthCount,
    ProjectCount,
    SkillCount,
)
from app.schemas.entry import EntryRead


def _week_bounds(today: date) -> tuple[date, date]:
    """Monday..Sunday of current week (ISO)."""
    monday = today - timedelta(days=today.weekday())
    sunday = monday + timedelta(days=6)
    return monday, sunday


class DashboardService:
    def __init__(self, db: Session) -> None:
        self.entry_repo = EntryRepository(db)
        self.review_repo = ReviewRepository(db)

    def get_dashboard(self) -> DashboardResponse:
        total_entries = self.entry_repo.total_count()
        projects = self.entry_repo.distinct_projects()
        skills_raw = self.entry_repo.distinct_skills()
        entries_this_month = self.entry_repo.count_this_month()
        last_5 = self.entry_repo.last_n_entries(5)
        per_month_raw = self.entry_repo.entries_per_month(12)

        today = date.today()
        week_start, week_end = _week_bounds(today)
        week_exists = self.review_repo.week_review_exists(week_start, week_end)
        month_exists = self.review_repo.month_review_exists(today.year, today.month)

        return DashboardResponse(
            total_entries=total_entries,
            total_projects=len(projects),
            total_skills=len(skills_raw),
            entries_this_month=entries_this_month,
            last_5_entries=[EntryRead.model_validate(e) for e in last_5],
            entries_per_month=[
                MonthCount(month=m, count=c) for m, c in per_month_raw
            ],
            current_week_review_exists=week_exists,
            current_month_review_exists=month_exists,
        )

    def get_appraisal_summary(
        self, start_date: date, end_date: date
    ) -> AppraisalSummaryResponse:
        entries = self.entry_repo.entries_in_period(start_date, end_date)

        # Group by project
        project_counts: dict[str | None, int] = {}
        category_counts: dict[str | None, int] = {}
        skill_counts: dict[str, int] = {}
        outcomes: list[str] = []
        total_evidence = 0

        for e in entries:
            project_counts[e.project] = project_counts.get(e.project, 0) + 1
            category_counts[e.category] = category_counts.get(e.category, 0) + 1
            for skill in e.skills:
                skill_counts[skill] = skill_counts.get(skill, 0) + 1
            if e.outcome:
                outcomes.append(e.outcome)
            total_evidence += len(e.evidence_links or [])

        return AppraisalSummaryResponse(
            start_date=start_date.isoformat(),
            end_date=end_date.isoformat(),
            total_entries=len(entries),
            total_evidence=total_evidence,
            by_project=[
                ProjectCount(project=k, count=v)
                for k, v in sorted(project_counts.items(), key=lambda x: -x[1])
            ],
            by_category=[
                CategoryCount(category=k, count=v)
                for k, v in sorted(category_counts.items(), key=lambda x: -x[1])
            ],
            top_skills=[
                SkillCount(skill=k, count=v)
                for k, v in sorted(skill_counts.items(), key=lambda x: -x[1])
            ],
            outcomes=outcomes,
        )
