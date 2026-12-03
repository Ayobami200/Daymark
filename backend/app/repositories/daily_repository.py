"""User-scoped repositories for DailyPlan, TaskCategory, and Task."""

from datetime import date, datetime
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.daily import DailyPlan, Task, TaskCategory


class DailyPlanRepository:
    """Data access for DailyPlan scoped by user_id."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def get_by_date(self, user_id: UUID, plan_date: date) -> DailyPlan | None:
        stmt = select(DailyPlan).where(
            DailyPlan.user_id == user_id,
            DailyPlan.plan_date == plan_date,
        )
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def upsert(
        self,
        user_id: UUID,
        plan_date: date,
        *,
        is_light_day: bool | None = None,
        top_priorities: list[dict] | None = None,
        daily_note: str | None = None,
        update_daily_note: bool = False,
    ) -> DailyPlan:
        plan = await self.get_by_date(user_id, plan_date)
        if plan is None:
            plan = DailyPlan(
                user_id=user_id,
                plan_date=plan_date,
                is_light_day=is_light_day if is_light_day is not None else False,
                top_priorities=top_priorities if top_priorities is not None else [],
                daily_note=daily_note,
            )
            self.db.add(plan)
        else:
            if is_light_day is not None:
                plan.is_light_day = is_light_day
            if top_priorities is not None:
                plan.top_priorities = top_priorities
            if update_daily_note:
                plan.daily_note = daily_note

        await self.db.commit()
        await self.db.refresh(plan)
        return plan


class TaskCategoryRepository:
    """Data access for TaskCategory scoped by user_id."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def list_for_user(self, user_id: UUID) -> list[TaskCategory]:
        stmt = (
            select(TaskCategory)
            .where(TaskCategory.user_id == user_id)
            .order_by(TaskCategory.name.asc())
        )
        result = await self.db.execute(stmt)
        return list(result.scalars().all())

    async def get_by_id(self, user_id: UUID, category_id: UUID) -> TaskCategory | None:
        stmt = select(TaskCategory).where(
            TaskCategory.user_id == user_id,
            TaskCategory.id == category_id,
        )
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def get_by_name(self, user_id: UUID, name: str) -> TaskCategory | None:
        stmt = select(TaskCategory).where(
            TaskCategory.user_id == user_id,
            TaskCategory.name == name.strip(),
        )
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def create(self, user_id: UUID, *, name: str, color: str | None) -> TaskCategory:
        category = TaskCategory(user_id=user_id, name=name.strip(), color=color)
        self.db.add(category)
        await self.db.commit()
        await self.db.refresh(category)
        return category

    async def delete(self, category: TaskCategory) -> None:
        await self.db.delete(category)
        await self.db.commit()


class TaskRepository:
    """Data access for Task scoped by user_id."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def list_for_user(
        self,
        user_id: UUID,
        *,
        due_date: date | None = None,
        include_completed: bool = True,
        category_id: UUID | None = None,
    ) -> list[Task]:
        stmt = (
            select(Task)
            .options(selectinload(Task.category))
            .where(Task.user_id == user_id)
        )
        if due_date is not None:
            stmt = stmt.where(Task.due_date == due_date)
        if not include_completed:
            stmt = stmt.where(Task.is_completed.is_(False))
        if category_id is not None:
            stmt = stmt.where(Task.category_id == category_id)

        stmt = stmt.order_by(
            Task.is_completed.asc(),
            Task.priority.asc(),
            Task.scheduled_time.asc().nulls_last(),
            Task.created_at.desc(),
        )
        result = await self.db.execute(stmt)
        return list(result.scalars().all())

    async def get_by_id(self, user_id: UUID, task_id: UUID) -> Task | None:
        stmt = (
            select(Task)
            .options(selectinload(Task.category))
            .where(Task.user_id == user_id, Task.id == task_id)
        )
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def create(
        self,
        user_id: UUID,
        *,
        title: str,
        description: str | None,
        priority: int,
        due_date: date | None,
        scheduled_time,
        category_id: UUID | None,
        recurrence_rule: str | None,
    ) -> Task:
        task = Task(
            user_id=user_id,
            title=title.strip(),
            description=description,
            priority=priority,
            due_date=due_date,
            scheduled_time=scheduled_time,
            category_id=category_id,
            recurrence_rule=recurrence_rule,
        )
        self.db.add(task)
        await self.db.commit()
        return await self.get_by_id(user_id, task.id)  # type: ignore[return-value]

    async def save(self, user_id: UUID, task: Task, *, completed_at: datetime | None = None) -> Task:
        if completed_at is not None or not task.is_completed:
            task.completed_at = completed_at
        await self.db.commit()
        return await self.get_by_id(user_id, task.id)  # type: ignore[return-value]

    async def delete(self, task: Task) -> None:
        await self.db.delete(task)
        await self.db.commit()
