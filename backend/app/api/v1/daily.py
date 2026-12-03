"""API endpoints for daily plans, task categories, and tasks."""

from datetime import date
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.repositories.daily_repository import (
    DailyPlanRepository,
    TaskCategoryRepository,
    TaskRepository,
)
from app.schemas.daily import (
    DailyPlanOut,
    DailyPlanUpsert,
    TaskCategoryCreate,
    TaskCategoryOut,
    TaskCreate,
    TaskOut,
    TaskUpdate,
)
from app.services.daily_service import DailyService

router = APIRouter(tags=["daily"])


def _daily_service(db: AsyncSession) -> DailyService:
    return DailyService(
        DailyPlanRepository(db),
        TaskCategoryRepository(db),
        TaskRepository(db),
    )


@router.get("/daily-plans/{plan_date}", response_model=DailyPlanOut)
async def get_daily_plan(
    plan_date: date,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> DailyPlanOut:
    """Get the daily plan for a given date (returns empty default if none exists)."""
    return await _daily_service(db).get_daily_plan(current_user.id, plan_date)


@router.put("/daily-plans/{plan_date}", response_model=DailyPlanOut)
async def upsert_daily_plan(
    plan_date: date,
    payload: DailyPlanUpsert,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> DailyPlanOut:
    """Create or update the daily plan (top 3 priorities, light-day mode, daily note)."""
    return await _daily_service(db).upsert_daily_plan(current_user.id, plan_date, payload)


@router.get("/task-categories", response_model=list[TaskCategoryOut])
async def list_task_categories(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[TaskCategoryOut]:
    """List task categories owned by the authenticated user."""
    categories = await _daily_service(db).list_categories(current_user.id)
    return [TaskCategoryOut.model_validate(c) for c in categories]


@router.post(
    "/task-categories",
    response_model=TaskCategoryOut,
    status_code=status.HTTP_201_CREATED,
)
async def create_task_category(
    payload: TaskCategoryCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> TaskCategoryOut:
    """Create a new task category."""
    category = await _daily_service(db).create_category(current_user.id, payload)
    return TaskCategoryOut.model_validate(category)


@router.delete(
    "/task-categories/{category_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_task_category(
    category_id: UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    """Delete a task category."""
    await _daily_service(db).delete_category(current_user.id, category_id)


@router.get("/tasks", response_model=list[TaskOut])
async def list_tasks(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    due_date: Annotated[date | None, Query()] = None,
    include_completed: Annotated[bool, Query()] = True,
    category_id: Annotated[UUID | None, Query()] = None,
) -> list[TaskOut]:
    """List tasks for the authenticated user with optional filters."""
    tasks = await _daily_service(db).list_tasks(
        current_user.id,
        due_date=due_date,
        include_completed=include_completed,
        category_id=category_id,
    )
    return [TaskOut.model_validate(t) for t in tasks]


@router.post("/tasks", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
async def create_task(
    payload: TaskCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> TaskOut:
    """Create a new task."""
    task = await _daily_service(db).create_task(current_user.id, payload)
    return TaskOut.model_validate(task)


@router.patch("/tasks/{task_id}", response_model=TaskOut)
async def update_task(
    task_id: UUID,
    payload: TaskUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> TaskOut:
    """Update a task or toggle its completion status."""
    task = await _daily_service(db).update_task(current_user.id, task_id, payload)
    return TaskOut.model_validate(task)


@router.delete("/tasks/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task(
    task_id: UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    """Delete a task."""
    await _daily_service(db).delete_task(current_user.id, task_id)
