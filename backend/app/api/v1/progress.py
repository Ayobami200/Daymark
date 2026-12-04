"""API endpoints for My Progress overview and weekly reflections."""

from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.repositories.progress_repository import ProgressRepository
from app.schemas.progress import (
    ProgressOverviewOut,
    WeeklyReviewOut,
    WeeklyReviewUpsert,
)
from app.services.progress_service import ProgressService

router = APIRouter(prefix="/progress", tags=["progress"])


def _progress_service(db: AsyncSession) -> ProgressService:
    return ProgressService(ProgressRepository(db))


@router.get("/overview", response_model=ProgressOverviewOut)
async def get_progress_overview(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    days: Annotated[int, Query(ge=7, le=90)] = 7,
) -> ProgressOverviewOut:
    """Get database-driven weekly or monthly personal progress overview."""
    return await _progress_service(db).get_overview(current_user.id, days=days)


@router.get("/reviews", response_model=list[WeeklyReviewOut])
async def list_weekly_reviews(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[WeeklyReviewOut]:
    """List recent weekly reflections."""
    return await _progress_service(db).list_reviews(current_user.id)


@router.get("/reviews/{week_start}", response_model=WeeklyReviewOut)
async def get_weekly_review(
    week_start: date,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> WeeklyReviewOut:
    """Get the weekly reflection for a given week start date."""
    return await _progress_service(db).get_review(current_user.id, week_start)


@router.put("/reviews/{week_start}", response_model=WeeklyReviewOut)
async def upsert_weekly_review(
    week_start: date,
    payload: WeeklyReviewUpsert,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> WeeklyReviewOut:
    """Save or update a weekly reflection."""
    return await _progress_service(db).upsert_review(current_user.id, week_start, payload)
