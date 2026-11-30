"""GET /projects, /categories, /skills — distinct value endpoints."""
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import verify_token
from app.repositories.entry_repository import EntryRepository

router = APIRouter(tags=["metadata"], dependencies=[Depends(verify_token)])


class NameCount(BaseModel):
    name: str
    count: int


@router.get("/projects", response_model=list[NameCount])
def list_projects(db: Session = Depends(get_db)):
    repo = EntryRepository(db)
    return [NameCount(name=n, count=c) for n, c in repo.distinct_projects()]


@router.get("/categories", response_model=list[NameCount])
def list_categories(db: Session = Depends(get_db)):
    repo = EntryRepository(db)
    return [NameCount(name=n, count=c) for n, c in repo.distinct_categories()]


@router.get("/skills", response_model=list[NameCount])
def list_skills(db: Session = Depends(get_db)):
    repo = EntryRepository(db)
    return [NameCount(name=n, count=c) for n, c in repo.distinct_skills()]
