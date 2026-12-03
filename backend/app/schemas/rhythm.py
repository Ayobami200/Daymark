"""Pydantic schemas for routines, sleep schedules, exceptions, and meal plans."""

from datetime import date, datetime, time
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

RoutineType = Literal["morning", "evening", "leisure", "custom"]
CompletionStatus = Literal["completed", "partial", "skipped"]
MealType = Literal["breakfast", "lunch", "dinner", "custom"]


class RoutineCreate(BaseModel):
    """Create a recurring routine or intentional leisure/rest block."""

    name: str = Field(min_length=1, max_length=120)
    routine_type: RoutineType = "custom"
    preferred_time: time | None = None
    items: list[str] = Field(default_factory=list, max_length=25)


class RoutineUpdate(BaseModel):
    """Partially update a routine."""

    name: str | None = Field(default=None, min_length=1, max_length=120)
    routine_type: RoutineType | None = None
    preferred_time: time | None = None
    items: list[str] | None = Field(default=None, max_length=25)
    is_active: bool | None = None


class RoutineCompletionCreate(BaseModel):
    """Log or update completion status for a routine on a given date."""

    completed_date: date
    status: CompletionStatus = "completed"
    notes: str | None = Field(default=None, max_length=1000)


class RoutineCompletionOut(BaseModel):
    """Serialized routine completion record."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    routine_id: UUID
    completed_date: date
    status: str
    notes: str | None = None
    created_at: datetime


class RoutineOut(BaseModel):
    """Serialized routine with recent completions."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    routine_type: str
    preferred_time: time | None = None
    items: list[str] = Field(default_factory=list)
    is_active: bool
    created_at: datetime
    updated_at: datetime
    recent_completions: list[RoutineCompletionOut] = Field(default_factory=list)


class SleepScheduleUpsert(BaseModel):
    """Create or update a default or weekday sleep schedule."""

    day_of_week: int | None = Field(default=None, ge=0, le=6)
    preferred_wake_time: time
    preferred_bed_time: time
    is_active: bool = True


class SleepScheduleOut(BaseModel):
    """Serialized sleep schedule."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    day_of_week: int | None = None
    preferred_wake_time: time
    preferred_bed_time: time
    is_active: bool


class ScheduleExceptionUpsert(BaseModel):
    """Create or update a date-specific sleep schedule exception."""

    exception_date: date
    wake_time: time | None = None
    bed_time: time | None = None
    reason: str | None = Field(default=None, max_length=200)


class ScheduleExceptionOut(BaseModel):
    """Serialized schedule exception."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    exception_date: date
    wake_time: time | None = None
    bed_time: time | None = None
    reason: str | None = None


class EffectiveSleepOut(BaseModel):
    """Resolved sleep/wake targets for a specific date."""

    target_date: date
    wake_time: time | None = None
    bed_time: time | None = None
    source: Literal["exception", "weekday", "default", "unset"]
    reason: str | None = None


class MealPlanCreate(BaseModel):
    """Create a planned meal or reminder."""

    meal_date: date
    meal_type: MealType
    title: str = Field(min_length=1, max_length=200)
    reminder_time: time | None = None
    notes: str | None = Field(default=None, max_length=1000)


class MealPlanUpdate(BaseModel):
    """Partially update a meal plan."""

    meal_type: MealType | None = None
    title: str | None = Field(default=None, min_length=1, max_length=200)
    reminder_time: time | None = None
    notes: str | None = Field(default=None, max_length=1000)
    is_completed: bool | None = None


class MealPlanOut(BaseModel):
    """Serialized meal plan."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    meal_date: date
    meal_type: str
    title: str
    reminder_time: time | None = None
    notes: str | None = None
    is_completed: bool
