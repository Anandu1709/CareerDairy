"""Dashboard and appraisal endpoints."""
from datetime import date

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import verify_token
from app.schemas.dashboard import AppraisalSummaryResponse, DashboardResponse
from app.services.dashboard_service import DashboardService

router = APIRouter(tags=["dashboard"], dependencies=[Depends(verify_token)])


@router.get("/dashboard", response_model=DashboardResponse)
def get_dashboard(db: Session = Depends(get_db)):
    svc = DashboardService(db)
    return svc.get_dashboard()


@router.get("/appraisal/summary", response_model=AppraisalSummaryResponse)
def get_appraisal_summary(
    start_date: date = Query(...),
    end_date: date = Query(...),
    db: Session = Depends(get_db),
):
    svc = DashboardService(db)
    return svc.get_appraisal_summary(start_date, end_date)
