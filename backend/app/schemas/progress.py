"""Pydantic schemas for My Progress overview and weekly reviews."""

from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class DailyActivityPoint(BaseModel):
    """Single day's activity counts for progress visualization."""

    activity_date: date
    tasks_completed: int = 0
    routines_completed: int = 0
    journal_entries: int = 0
    study_sessions: int = 0


class ProgressOverviewOut(BaseModel):
    """Database-driven personal progress summary over a time window."""

    days: int
    start_date: date
    end_date: date
    tasks_completed: int
    tasks_total: int
    routine_checkins: int
    active_routines: int
    journal_entries: int
    bible_study_sessions: int
    bible_study_minutes: int
    milestones_count: int
    sleep_schedules_configured: int
    sleep_exceptions_in_window: int
    daily_series: list[DailyActivityPoint] = Field(default_factory=list)


class WeeklyReviewUpsert(BaseModel):
    """Create or update a weekly reflection."""

    went_well: str | None = Field(default=None, max_length=10000)
    struggled_with: str | None = Field(default=None, max_length=10000)
    learned: str | None = Field(default=None, max_length=10000)
    accomplished: str | None = Field(default=None, max_length=10000)
    neglected: str | None = Field(default=None, max_length=10000)
    next_week_focus: str | None = Field(default=None, max_length=10000)


class WeeklyReviewOut(BaseModel):
    """Serialized weekly reflection."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID | None = None
    week_start: date
    went_well: str | None = None
    struggled_with: str | None = None
    learned: str | None = None
    accomplished: str | None = None
    neglected: str | None = None
    next_week_focus: str | None = None
    ai_summary: str | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None
