"""API endpoints for My Faith (Bible study sessions and prayer journal)."""

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.repositories.faith_repository import BibleStudyRepository, PrayerRepository
from app.schemas.faith import (
    BibleStudyCreate,
    BibleStudyOut,
    BibleStudyUpdate,
    PrayerEntryCreate,
    PrayerEntryOut,
    PrayerEntryUpdate,
)
from app.services.faith_service import FaithService

router = APIRouter(prefix="/faith", tags=["faith"])


def _faith_service(db: AsyncSession) -> FaithService:
    return FaithService(BibleStudyRepository(db), PrayerRepository(db))


@router.get("/studies", response_model=list[BibleStudyOut])
async def list_studies(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    q: Annotated[str | None, Query()] = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
) -> list[BibleStudyOut]:
    """List Bible study sessions with optional search across notes and scripture references."""
    studies = await _faith_service(db).list_studies(current_user.id, q=q, limit=limit)
    return [BibleStudyOut.model_validate(s) for s in studies]


@router.post("/studies", response_model=BibleStudyOut, status_code=status.HTTP_201_CREATED)
async def create_study(
    payload: BibleStudyCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> BibleStudyOut:
    """Create a Bible study session."""
    study = await _faith_service(db).create_study(current_user.id, payload)
    return BibleStudyOut.model_validate(study)


@router.patch("/studies/{session_id}", response_model=BibleStudyOut)
async def update_study(
    session_id: UUID,
    payload: BibleStudyUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> BibleStudyOut:
    """Update a Bible study session."""
    study = await _faith_service(db).update_study(current_user.id, session_id, payload)
    return BibleStudyOut.model_validate(study)


@router.delete("/studies/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_study(
    session_id: UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    """Delete a Bible study session."""
    await _faith_service(db).delete_study(current_user.id, session_id)


@router.get("/prayers", response_model=list[PrayerEntryOut])
async def list_prayers(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    category: Annotated[str | None, Query()] = None,
    answered: Annotated[bool | None, Query()] = None,
) -> list[PrayerEntryOut]:
    """List personal prayer journal entries."""
    prayers = await _faith_service(db).list_prayers(
        current_user.id,
        category=category,
        answered=answered,
    )
    return [PrayerEntryOut.model_validate(p) for p in prayers]


@router.post("/prayers", response_model=PrayerEntryOut, status_code=status.HTTP_201_CREATED)
async def create_prayer(
    payload: PrayerEntryCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> PrayerEntryOut:
    """Create a prayer journal entry."""
    prayer = await _faith_service(db).create_prayer(current_user.id, payload)
    return PrayerEntryOut.model_validate(prayer)


@router.patch("/prayers/{prayer_id}", response_model=PrayerEntryOut)
async def update_prayer(
    prayer_id: UUID,
    payload: PrayerEntryUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> PrayerEntryOut:
    """Update a prayer journal entry or mark it answered."""
    prayer = await _faith_service(db).update_prayer(current_user.id, prayer_id, payload)
    return PrayerEntryOut.model_validate(prayer)


@router.delete("/prayers/{prayer_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_prayer(
    prayer_id: UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    """Delete a prayer journal entry."""
    await _faith_service(db).delete_prayer(current_user.id, prayer_id)
