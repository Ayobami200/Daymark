"""Pydantic schemas for DailyPlan, TaskCategory, and Task."""

from datetime import date, datetime, time
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class PriorityItem(BaseModel):
    """Single top-priority item for a daily plan."""

    title: str = Field(min_length=1, max_length=160)
    completed: bool = False


class DailyPlanUpsert(BaseModel):
    """Create or update a daily plan."""

    is_light_day: bool | None = None
    top_priorities: list[PriorityItem] | None = Field(default=None, max_length=3)
    daily_note: str | None = Field(default=None, max_length=4000)


class DailyPlanOut(BaseModel):
    """Serialized daily plan."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID | None = None
    plan_date: date
    is_light_day: bool = False
    top_priorities: list[PriorityItem] = Field(default_factory=list)
    daily_note: str | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None


class TaskCategoryCreate(BaseModel):
    """Payload to create a task category."""

    name: str = Field(min_length=1, max_length=80)
    color: str | None = Field(default=None, max_length=32)


class TaskCategoryOut(BaseModel):
    """Serialized task category."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    color: str | None = None


class TaskCreate(BaseModel):
    """Payload to create a task."""

    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    priority: int = Field(default=2, ge=1, le=3)
    due_date: date | None = None
    scheduled_time: time | None = None
    category_id: UUID | None = None
    recurrence_rule: str | None = Field(default=None, max_length=64)


class TaskUpdate(BaseModel):
    """Payload to partially update a task."""

    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    priority: int | None = Field(default=None, ge=1, le=3)
    due_date: date | None = None
    scheduled_time: time | None = None
    category_id: UUID | None = None
    is_completed: bool | None = None
    recurrence_rule: str | None = Field(default=None, max_length=64)


class TaskOut(BaseModel):
    """Serialized task."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str
    description: str | None = None
    priority: int
    due_date: date | None = None
    scheduled_time: time | None = None
    category_id: UUID | None = None
    category: TaskCategoryOut | None = None
    is_completed: bool
    completed_at: datetime | None = None
    recurrence_rule: str | None = None
    created_at: datetime
    updated_at: datetime
