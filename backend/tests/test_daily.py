"""Unit tests for DailyService and schema validation."""

from datetime import UTC, date, datetime
from uuid import UUID, uuid4

import pytest
from fastapi import HTTPException
from pydantic import ValidationError

from app.models.daily import DailyPlan, Task, TaskCategory
from app.schemas.daily import DailyPlanUpsert, PriorityItem, TaskCreate, TaskUpdate
from app.services.daily_service import DailyService


class _InMemoryDailyPlanRepo:
    def __init__(self) -> None:
        self.plans: dict[tuple[UUID, date], DailyPlan] = {}

    async def get_by_date(self, user_id: UUID, plan_date: date) -> DailyPlan | None:
        return self.plans.get((user_id, plan_date))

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
        existing = self.plans.get((user_id, plan_date))
        now = datetime.now(UTC)
        if existing is None:
            existing = DailyPlan(
                id=uuid4(),
                user_id=user_id,
                plan_date=plan_date,
                is_light_day=is_light_day or False,
                top_priorities=top_priorities or [],
                daily_note=daily_note,
                created_at=now,
                updated_at=now,
            )
            self.plans[(user_id, plan_date)] = existing
        else:
            if is_light_day is not None:
                existing.is_light_day = is_light_day
            if top_priorities is not None:
                existing.top_priorities = top_priorities
            if update_daily_note:
                existing.daily_note = daily_note
            existing.updated_at = now
        return existing


class _InMemoryCategoryRepo:
    def __init__(self) -> None:
        self.categories: dict[UUID, TaskCategory] = {}

    async def list_for_user(self, user_id: UUID) -> list[TaskCategory]:
        return [c for c in self.categories.values() if c.user_id == user_id]

    async def get_by_id(self, user_id: UUID, category_id: UUID) -> TaskCategory | None:
        cat = self.categories.get(category_id)
        return cat if cat and cat.user_id == user_id else None

    async def get_by_name(self, user_id: UUID, name: str) -> TaskCategory | None:
        for cat in self.categories.values():
            if cat.user_id == user_id and cat.name == name.strip():
                return cat
        return None


class _InMemoryTaskRepo:
    def __init__(self) -> None:
        self.tasks: dict[UUID, Task] = {}

    async def list_for_user(self, user_id: UUID, **_kwargs) -> list[Task]:
        return [t for t in self.tasks.values() if t.user_id == user_id]

    async def get_by_id(self, user_id: UUID, task_id: UUID) -> Task | None:
        task = self.tasks.get(task_id)
        return task if task and task.user_id == user_id else None

    async def create(self, user_id: UUID, **kwargs) -> Task:
        now = datetime.now(UTC)
        task = Task(
            id=uuid4(),
            user_id=user_id,
            title=kwargs["title"].strip(),
            description=kwargs["description"],
            priority=kwargs["priority"],
            due_date=kwargs["due_date"],
            scheduled_time=kwargs["scheduled_time"],
            category_id=kwargs["category_id"],
            recurrence_rule=kwargs["recurrence_rule"],
            is_completed=False,
            created_at=now,
            updated_at=now,
        )
        self.tasks[task.id] = task
        return task

    async def save(self, _user_id: UUID, task: Task, *, completed_at=None) -> Task:
        task.completed_at = completed_at
        return task

    async def delete(self, task: Task) -> None:
        self.tasks.pop(task.id, None)


def test_top_priorities_limited_to_three() -> None:
    with pytest.raises(ValidationError):
        DailyPlanUpsert(
            top_priorities=[
                PriorityItem(title="One"),
                PriorityItem(title="Two"),
                PriorityItem(title="Three"),
                PriorityItem(title="Four"),
            ]
        )


@pytest.mark.asyncio
async def test_daily_plan_and_task_isolation() -> None:
    service = DailyService(
        _InMemoryDailyPlanRepo(),  # type: ignore[arg-type]
        _InMemoryCategoryRepo(),  # type: ignore[arg-type]
        _InMemoryTaskRepo(),  # type: ignore[arg-type]
    )
    user_a = uuid4()
    user_b = uuid4()
    today = date(2026, 12, 3)

    plan = await service.upsert_daily_plan(
        user_a,
        today,
        DailyPlanUpsert(
            is_light_day=True,
            top_priorities=[PriorityItem(title="Finish API")],
            daily_note="Keep today simple.",
        ),
    )
    assert plan.is_light_day is True
    assert len(plan.top_priorities) == 1

    task = await service.create_task(
        user_a,
        TaskCreate(title="Review PR", priority=1, due_date=today),
    )
    updated = await service.update_task(
        user_a,
        task.id,
        TaskUpdate(is_completed=True),
    )
    assert updated.is_completed is True
    assert updated.completed_at is not None

    with pytest.raises(HTTPException) as exc:
        await service.update_task(user_b, task.id, TaskUpdate(title="Hijack"))
    assert exc.value.status_code == 404
