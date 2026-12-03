"""Routines, sleep schedules, schedule exceptions, and meal plans ORM models."""

import uuid
from datetime import date, time

from sqlalchemy import (
    JSON,
    Boolean,
    Date,
    ForeignKey,
    Integer,
    String,
    Text,
    Time,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, UUIDTimestampMixin


class Routine(UUIDTimestampMixin, Base):
    """Recurring routine (morning, evening, leisure/rest, or custom)."""

    __tablename__ = "routines"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    routine_type: Mapped[str] = mapped_column(String(32), default="custom", nullable=False)
    preferred_time: Mapped[time | None] = mapped_column(Time, nullable=True)
    items: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    completions: Mapped[list["RoutineCompletion"]] = relationship(
        back_populates="routine",
        cascade="all, delete-orphan",
    )


class RoutineCompletion(UUIDTimestampMixin, Base):
    """Non-punitive daily completion record for a routine."""

    __tablename__ = "routine_completions"
    __table_args__ = (
        UniqueConstraint("routine_id", "completed_date", name="uq_routine_completions_date"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    routine_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("routines.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    completed_date: Mapped[date] = mapped_column(Date, nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="completed", nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    routine: Mapped["Routine"] = relationship(back_populates="completions")


class SleepSchedule(UUIDTimestampMixin, Base):
    """Preferred sleep and wake schedule (default or per day of week)."""

    __tablename__ = "sleep_schedules"
    __table_args__ = (
        UniqueConstraint("user_id", "day_of_week", name="uq_sleep_schedules_user_day"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    day_of_week: Mapped[int | None] = mapped_column(Integer, nullable=True)
    preferred_wake_time: Mapped[time] = mapped_column(Time, nullable=False)
    preferred_bed_time: Mapped[time] = mapped_column(Time, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class ScheduleException(UUIDTimestampMixin, Base):
    """Date-specific exception for work or unusual sleep commitments."""

    __tablename__ = "schedule_exceptions"
    __table_args__ = (
        UniqueConstraint("user_id", "exception_date", name="uq_schedule_exceptions_user_date"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    exception_date: Mapped[date] = mapped_column(Date, nullable=False)
    wake_time: Mapped[time | None] = mapped_column(Time, nullable=True)
    bed_time: Mapped[time | None] = mapped_column(Time, nullable=True)
    reason: Mapped[str | None] = mapped_column(String(200), nullable=True)


class MealPlan(UUIDTimestampMixin, Base):
    """Planned meals and custom meal reminders."""

    __tablename__ = "meal_plans"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    meal_date: Mapped[date] = mapped_column(Date, index=True, nullable=False)
    meal_type: Mapped[str] = mapped_column(String(32), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    reminder_time: Mapped[time | None] = mapped_column(Time, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
