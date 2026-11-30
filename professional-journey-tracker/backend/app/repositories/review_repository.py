"""Data access layer for reviews."""
import uuid
from datetime import date
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.review import Review


class ReviewRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def create(self, data: dict[str, Any]) -> Review:
        review = Review(**data)
        self.db.add(review)
        self.db.flush()
        self.db.refresh(review)
        return review

    def get_by_id(self, review_id: uuid.UUID) -> Review | None:
        return self.db.get(Review, review_id)

    def find_by_type_and_start(
        self, review_type: str, period_start: date
    ) -> Review | None:
        return self.db.execute(
            select(Review)
            .where(Review.review_type == review_type)
            .where(Review.period_start == period_start)
        ).scalar_one_or_none()

    def update(self, review: Review, data: dict[str, Any]) -> Review:
        for key, value in data.items():
            setattr(review, key, value)
        self.db.flush()
        self.db.refresh(review)
        return review

    def list_reviews(
        self,
        *,
        review_type: str | None = None,
        start_date: date | None = None,
        end_date: date | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[Review], int]:
        stmt = select(Review)

        if review_type:
            stmt = stmt.where(Review.review_type == review_type)
        if start_date:
            stmt = stmt.where(Review.period_start >= start_date)
        if end_date:
            stmt = stmt.where(Review.period_start <= end_date)

        count_stmt = select(func.count()).select_from(stmt.subquery())
        total: int = self.db.execute(count_stmt).scalar_one()

        stmt = stmt.order_by(Review.period_start.desc())
        stmt = stmt.offset((page - 1) * page_size).limit(page_size)
        items = list(self.db.execute(stmt).scalars().all())

        return items, total

    def week_review_exists(self, week_start: date, week_end: date) -> bool:
        return (
            self.db.execute(
                select(func.count(Review.id)).where(
                    Review.review_type == "weekly",
                    Review.period_start >= week_start,
                    Review.period_start <= week_end,
                )
            ).scalar_one()
            > 0
        )

    def month_review_exists(self, year: int, month: int) -> bool:
        return (
            self.db.execute(
                select(func.count(Review.id)).where(
                    Review.review_type == "monthly",
                    func.extract("year", Review.period_start) == year,
                    func.extract("month", Review.period_start) == month,
                )
            ).scalar_one()
            > 0
        )
