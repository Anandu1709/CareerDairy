"""Business logic for reviews."""
import uuid
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.repositories.review_repository import ReviewRepository
from app.schemas.review import (
    ReviewCreate,
    ReviewListResponse,
    ReviewRead,
    ReviewUpdate,
)


class ReviewService:
    def __init__(self, db: Session) -> None:
        self.repo = ReviewRepository(db)
        self.db = db

    def create_review(self, payload: ReviewCreate) -> ReviewRead:
        # Enforce uniqueness: 409 if (review_type, period_start) already exists
        existing = self.repo.find_by_type_and_start(
            payload.review_type, payload.period_start
        )
        if existing:
            raise DuplicateReviewError(payload.review_type, str(payload.period_start))

        review = self.repo.create(payload.model_dump())
        self.db.commit()
        return ReviewRead.model_validate(review)

    def get_review(self, review_id: uuid.UUID) -> ReviewRead:
        review = self.repo.get_by_id(review_id)
        if not review:
            raise ReviewNotFoundError(review_id)
        return ReviewRead.model_validate(review)

    def update_review(self, review_id: uuid.UUID, payload: ReviewUpdate) -> ReviewRead:
        review = self.repo.get_by_id(review_id)
        if not review:
            raise ReviewNotFoundError(review_id)
        data = payload.model_dump(exclude_none=True)
        data["updated_at"] = datetime.now(timezone.utc)
        review = self.repo.update(review, data)
        self.db.commit()
        return ReviewRead.model_validate(review)

    def list_reviews(
        self,
        *,
        review_type: str | None = None,
        start_date=None,
        end_date=None,
        page: int = 1,
        page_size: int = 20,
    ) -> ReviewListResponse:
        items, total = self.repo.list_reviews(
            review_type=review_type,
            start_date=start_date,
            end_date=end_date,
            page=page,
            page_size=page_size,
        )
        return ReviewListResponse(
            items=[ReviewRead.model_validate(r) for r in items],
            total=total,
            page=page,
            page_size=page_size,
        )


class DuplicateReviewError(Exception):
    def __init__(self, review_type: str, period_start: str) -> None:
        self.review_type = review_type
        self.period_start = period_start
        super().__init__(
            f"A {review_type} review for {period_start} already exists"
        )


class ReviewNotFoundError(Exception):
    def __init__(self, review_id: uuid.UUID) -> None:
        self.review_id = review_id
        super().__init__(f"Review {review_id} not found")
