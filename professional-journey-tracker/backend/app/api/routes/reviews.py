"""Review endpoints."""
import uuid
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import verify_token
from app.schemas.review import ReviewCreate, ReviewListResponse, ReviewRead, ReviewUpdate
from app.services.review_service import (
    DuplicateReviewError,
    ReviewNotFoundError,
    ReviewService,
)

router = APIRouter(prefix="/reviews", tags=["reviews"], dependencies=[Depends(verify_token)])


@router.post("", response_model=ReviewRead, status_code=status.HTTP_201_CREATED)
def create_review(payload: ReviewCreate, db: Session = Depends(get_db)):
    svc = ReviewService(db)
    try:
        return svc.create_review(payload)
    except DuplicateReviewError as e:
        raise HTTPException(
            status_code=409,
            detail={
                "code": "DUPLICATE_REVIEW",
                "message": str(e),
            },
        )


@router.get("", response_model=ReviewListResponse)
def list_reviews(
    review_type: str | None = Query(None),
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    svc = ReviewService(db)
    return svc.list_reviews(
        review_type=review_type,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=page_size,
    )


@router.put("/{review_id}", response_model=ReviewRead)
def update_review(
    review_id: uuid.UUID, payload: ReviewUpdate, db: Session = Depends(get_db)
):
    svc = ReviewService(db)
    try:
        return svc.update_review(review_id, payload)
    except ReviewNotFoundError:
        raise HTTPException(
            status_code=404,
            detail={
                "code": "NOT_FOUND",
                "message": f"Review {review_id} not found",
            },
        )
