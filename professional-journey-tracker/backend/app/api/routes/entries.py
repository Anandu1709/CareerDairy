"""Entry CRUD endpoints."""
import csv
import io
import uuid
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import verify_token
from app.schemas.entry import EntryCreate, EntryListResponse, EntryRead, EntryUpdate
from app.services.entry_service import EntryNotFoundError, EntryService

router = APIRouter(prefix="/entries", tags=["entries"], dependencies=[Depends(verify_token)])


@router.post("", response_model=EntryRead, status_code=status.HTTP_201_CREATED)
def create_entry(payload: EntryCreate, db: Session = Depends(get_db)):
    svc = EntryService(db)
    return svc.create_entry(payload)


@router.get("", response_model=EntryListResponse)
def list_entries(
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    project: str | None = Query(None),
    category: str | None = Query(None),
    skill: str | None = Query(None),
    q: str | None = Query(None),
    sort: str = Query("desc", pattern="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    svc = EntryService(db)
    return svc.list_entries(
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


@router.get("/export", tags=["export"])
def export_entries_csv(
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    project: str | None = Query(None),
    category: str | None = Query(None),
    skill: str | None = Query(None),
    q: str | None = Query(None),
    db: Session = Depends(get_db),
):
    """CSV export using the same filters as GET /entries (no pagination)."""
    svc = EntryService(db)
    result = svc.list_entries(
        start_date=start_date,
        end_date=end_date,
        project=project,
        category=category,
        skill=skill,
        q=q,
        sort="desc",
        page=1,
        page_size=100,
    )

    # Fetch all pages if more than one
    while len(result.items) < result.total:
        nxt = svc.list_entries(
            start_date=start_date,
            end_date=end_date,
            project=project,
            category=category,
            skill=skill,
            q=q,
            sort="desc",
            page=result.page + 1,
            page_size=100,
        )
        result.items.extend(nxt.items)
        result.page = nxt.page

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(
        [
            "id", "title", "description", "start_date", "end_date",
            "project", "category", "skills", "outcome", "evidence_links",
            "created_at", "updated_at",
        ]
    )
    for e in result.items:
        writer.writerow(
            [
                e.id, e.title, e.description or "", e.start_date, e.end_date or "",
                e.project or "", e.category or "", "; ".join(e.skills),
                e.outcome or "",
                " | ".join(f"{l.label}: {l.url}" for l in e.evidence_links),
                e.created_at.isoformat(), e.updated_at.isoformat(),
            ]
        )

    return Response(
        content=output.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=entries.csv"},
    )


@router.get("/{entry_id}", response_model=EntryRead)
def get_entry(entry_id: uuid.UUID, db: Session = Depends(get_db)):
    svc = EntryService(db)
    try:
        return svc.get_entry(entry_id)
    except EntryNotFoundError:
        raise HTTPException(
            status_code=404,
            detail={"code": "NOT_FOUND", "message": f"Entry {entry_id} not found"},
        )


@router.put("/{entry_id}", response_model=EntryRead)
def update_entry(entry_id: uuid.UUID, payload: EntryUpdate, db: Session = Depends(get_db)):
    svc = EntryService(db)
    try:
        return svc.update_entry(entry_id, payload)
    except EntryNotFoundError:
        raise HTTPException(
            status_code=404,
            detail={"code": "NOT_FOUND", "message": f"Entry {entry_id} not found"},
        )


@router.delete("/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_entry(entry_id: uuid.UUID, db: Session = Depends(get_db)):
    svc = EntryService(db)
    try:
        svc.delete_entry(entry_id)
    except EntryNotFoundError:
        raise HTTPException(
            status_code=404,
            detail={"code": "NOT_FOUND", "message": f"Entry {entry_id} not found"},
        )
