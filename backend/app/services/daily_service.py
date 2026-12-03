"""Business logic for DailyPlan, TaskCategory, and Task."""

from datetime import UTC, date, datetime
from uuid import UUID

from fastapi import HTTPException, status

from app.models.daily import Task, TaskCategory
from app.repositories.daily_repository import (
    DailyPlanRepository,
    TaskCategoryRepository,
    TaskRepository,
)
from app.schemas.daily import (
    DailyPlanOut,
    DailyPlanUpsert,
    TaskCategoryCreate,
    TaskCreate,
    TaskUpdate,
)


class DailyService:
    """Coordinates daily planning and task management for a user."""

    def __init__(
        self,
        plan_repo: DailyPlanRepository,
        category_repo: TaskCategoryRepository,
        task_repo: TaskRepository,
    ) -> None:
        self.plan_repo = plan_repo
        self.category_repo = category_repo
        self.task_repo = task_repo

    async def get_daily_plan(self, user_id: UUID, plan_date: date) -> DailyPlanOut:
        plan = await self.plan_repo.get_by_date(user_id, plan_date)
        if plan is None:
            return DailyPlanOut(plan_date=plan_date)
        return DailyPlanOut.model_validate(plan)

    async def upsert_daily_plan(
        self,
        user_id: UUID,
        plan_date: date,
        payload: DailyPlanUpsert,
    ) -> DailyPlanOut:
        priorities = (
            [item.model_dump() for item in payload.top_priorities]
            if payload.top_priorities is not None
            else None
        )
        plan = await self.plan_repo.upsert(
            user_id,
            plan_date,
            is_light_day=payload.is_light_day,
            top_priorities=priorities,
            daily_note=payload.daily_note,
            update_daily_note="daily_note" in payload.model_fields_set,
        )
        return DailyPlanOut.model_validate(plan)

    async def list_categories(self, user_id: UUID) -> list[TaskCategory]:
        return await self.category_repo.list_for_user(user_id)

    async def create_category(
        self,
        user_id: UUID,
        payload: TaskCategoryCreate,
    ) -> TaskCategory:
        existing = await self.category_repo.get_by_name(user_id, payload.name)
        if existing is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A category with this name already exists.",
            )
        return await self.category_repo.create(
            user_id,
            name=payload.name,
            color=payload.color,
        )

    async def delete_category(self, user_id: UUID, category_id: UUID) -> None:
        category = await self.category_repo.get_by_id(user_id, category_id)
        if category is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Category not found.",
            )
        await self.category_repo.delete(category)

    async def list_tasks(
        self,
        user_id: UUID,
        *,
        due_date: date | None = None,
        include_completed: bool = True,
        category_id: UUID | None = None,
    ) -> list[Task]:
        return await self.task_repo.list_for_user(
            user_id,
            due_date=due_date,
            include_completed=include_completed,
            category_id=category_id,
        )

    async def create_task(self, user_id: UUID, payload: TaskCreate) -> Task:
        if payload.category_id is not None:
            cat = await self.category_repo.get_by_id(user_id, payload.category_id)
            if cat is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Task category not found.",
                )
        return await self.task_repo.create(
            user_id,
            title=payload.title,
            description=payload.description,
            priority=payload.priority,
            due_date=payload.due_date,
            scheduled_time=payload.scheduled_time,
            category_id=payload.category_id,
            recurrence_rule=payload.recurrence_rule,
        )

    async def update_task(
        self,
        user_id: UUID,
        task_id: UUID,
        payload: TaskUpdate,
    ) -> Task:
        task = await self.task_repo.get_by_id(user_id, task_id)
        if task is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Task not found.",
            )

        fields = payload.model_fields_set
        if "category_id" in fields and payload.category_id is not None:
            cat = await self.category_repo.get_by_id(user_id, payload.category_id)
            if cat is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Task category not found.",
                )

        if "title" in fields and payload.title is not None:
            task.title = payload.title.strip()
        if "description" in fields:
            task.description = payload.description
        if "priority" in fields and payload.priority is not None:
            task.priority = payload.priority
        if "due_date" in fields:
            task.due_date = payload.due_date
        if "scheduled_time" in fields:
            task.scheduled_time = payload.scheduled_time
        if "category_id" in fields:
            task.category_id = payload.category_id
        if "recurrence_rule" in fields:
            task.recurrence_rule = payload.recurrence_rule

        completed_at = task.completed_at
        if "is_completed" in fields and payload.is_completed is not None:
            task.is_completed = payload.is_completed
            completed_at = datetime.now(UTC) if payload.is_completed else None

        return await self.task_repo.save(user_id, task, completed_at=completed_at)

    async def delete_task(self, user_id: UUID, task_id: UUID) -> None:
        task = await self.task_repo.get_by_id(user_id, task_id)
        if task is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Task not found.",
            )
        await self.task_repo.delete(task)
