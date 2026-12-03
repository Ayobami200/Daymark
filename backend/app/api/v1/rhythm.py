"""API endpoints for My Rhythm (routines, sleep schedules, exceptions, and meals)."""

from datetime import date
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.repositories.rhythm_repository import (
    MealRepository,
    RoutineRepository,
    SleepRepository,
)
from app.schemas.rhythm import (
    EffectiveSleepOut,
    MealPlanCreate,
    MealPlanOut,
    MealPlanUpdate,
    RoutineCompletionCreate,
    RoutineCompletionOut,
    RoutineCreate,
    RoutineOut,
    RoutineUpdate,
    ScheduleExceptionOut,
    ScheduleExceptionUpsert,
    SleepScheduleOut,
    SleepScheduleUpsert,
)
from app.services.rhythm_service import RhythmService

router = APIRouter(tags=["rhythm"])


def _rhythm_service(db: AsyncSession) -> RhythmService:
    return RhythmService(
        RoutineRepository(db),
        SleepRepository(db),
        MealRepository(db),
    )


@router.get("/routines", response_model=list[RoutineOut])
async def list_routines(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    active_only: Annotated[bool, Query()] = False,
    days: Annotated[int, Query(ge=1, le=30)] = 7,
) -> list[RoutineOut]:
    """List routines along with recent non-punitive completion history."""
    return await _rhythm_service(db).list_routines(
        current_user.id,
        active_only=active_only,
        days=days,
    )


@router.post("/routines", response_model=RoutineOut, status_code=status.HTTP_201_CREATED)
async def create_routine(
    payload: RoutineCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> RoutineOut:
    """Create a routine or intentional leisure/rest block."""
    return await _rhythm_service(db).create_routine(current_user.id, payload)


@router.patch("/routines/{routine_id}", response_model=RoutineOut)
async def update_routine(
    routine_id: UUID,
    payload: RoutineUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> RoutineOut:
    """Update a routine."""
    return await _rhythm_service(db).update_routine(current_user.id, routine_id, payload)


@router.delete("/routines/{routine_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_routine(
    routine_id: UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    """Delete a routine."""
    await _rhythm_service(db).delete_routine(current_user.id, routine_id)


@router.post("/routines/{routine_id}/completions", response_model=RoutineCompletionOut)
async def log_routine_completion(
    routine_id: UUID,
    payload: RoutineCompletionCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> RoutineCompletionOut:
    """Log or update completion status for a routine on a date."""
    record = await _rhythm_service(db).log_completion(current_user.id, routine_id, payload)
    return RoutineCompletionOut.model_validate(record)


@router.get("/sleep/schedules", response_model=list[SleepScheduleOut])
async def list_sleep_schedules(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[SleepScheduleOut]:
    """List default and per-weekday sleep schedules."""
    schedules = await _rhythm_service(db).list_sleep_schedules(current_user.id)
    return [SleepScheduleOut.model_validate(s) for s in schedules]


@router.put("/sleep/schedules", response_model=SleepScheduleOut)
async def upsert_sleep_schedule(
    payload: SleepScheduleUpsert,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> SleepScheduleOut:
    """Create or update a default or weekday sleep schedule."""
    schedule = await _rhythm_service(db).upsert_sleep_schedule(current_user.id, payload)
    return SleepScheduleOut.model_validate(schedule)


@router.delete("/sleep/schedules/{schedule_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_sleep_schedule(
    schedule_id: UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    """Delete a sleep schedule."""
    await _rhythm_service(db).delete_sleep_schedule(current_user.id, schedule_id)


@router.get("/sleep/exceptions", response_model=list[ScheduleExceptionOut])
async def list_sleep_exceptions(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    from_date: Annotated[date | None, Query()] = None,
) -> list[ScheduleExceptionOut]:
    """List date-specific sleep schedule exceptions."""
    exceptions = await _rhythm_service(db).list_exceptions(current_user.id, from_date=from_date)
    return [ScheduleExceptionOut.model_validate(e) for e in exceptions]


@router.put("/sleep/exceptions", response_model=ScheduleExceptionOut)
async def upsert_sleep_exception(
    payload: ScheduleExceptionUpsert,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ScheduleExceptionOut:
    """Create or update a sleep schedule exception for a specific date."""
    exc = await _rhythm_service(db).upsert_exception(current_user.id, payload)
    return ScheduleExceptionOut.model_validate(exc)


@router.delete("/sleep/exceptions/{exception_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_sleep_exception(
    exception_id: UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    """Delete a sleep schedule exception."""
    await _rhythm_service(db).delete_exception(current_user.id, exception_id)


@router.get("/sleep/effective/{target_date}", response_model=EffectiveSleepOut)
async def get_effective_sleep(
    target_date: date,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> EffectiveSleepOut:
    """Resolve the effective sleep and wake times for a given date."""
    return await _rhythm_service(db).get_effective_sleep(current_user.id, target_date)


@router.get("/meals", response_model=list[MealPlanOut])
async def list_meals(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    meal_date: Annotated[date, Query()],
) -> list[MealPlanOut]:
    """List meal plans for a given date."""
    meals = await _rhythm_service(db).list_meals(current_user.id, meal_date)
    return [MealPlanOut.model_validate(m) for m in meals]


@router.post("/meals", response_model=MealPlanOut, status_code=status.HTTP_201_CREATED)
async def create_meal(
    payload: MealPlanCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> MealPlanOut:
    """Create a meal plan or reminder."""
    meal = await _rhythm_service(db).create_meal(current_user.id, payload)
    return MealPlanOut.model_validate(meal)


@router.patch("/meals/{meal_id}", response_model=MealPlanOut)
async def update_meal(
    meal_id: UUID,
    payload: MealPlanUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> MealPlanOut:
    """Update a meal plan or mark it completed."""
    meal = await _rhythm_service(db).update_meal(current_user.id, meal_id, payload)
    return MealPlanOut.model_validate(meal)


@router.delete("/meals/{meal_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_meal(
    meal_id: UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    """Delete a meal plan."""
    await _rhythm_service(db).delete_meal(current_user.id, meal_id)
