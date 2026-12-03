"""Daily planning, tasks, and task categories ORM models."""

import uuid
from datetime import date, datetime, time

from sqlalchemy import (
    JSON,
    Boolean,
    Date,
    DateTime,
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


class DailyPlan(UUIDTimestampMixin, Base):
    """Daily plan with up to 3 top priorities, light-day mode, and quick capture note."""

    __tablename__ = "daily_plans"
    __table_args__ = (
        UniqueConstraint("user_id", "plan_date", name="uq_daily_plans_user_date"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    plan_date: Mapped[date] = mapped_column(Date, nullable=False)
    is_light_day: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    top_priorities: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    daily_note: Mapped[str | None] = mapped_column(Text, nullable=True)


class TaskCategory(UUIDTimestampMixin, Base):
    """User-defined category for organizing tasks."""

    __tablename__ = "task_categories"
    __table_args__ = (
        UniqueConstraint("user_id", "name", name="uq_task_categories_user_name"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String(80), nullable=False)
    color: Mapped[str | None] = mapped_column(String(32), nullable=True)

    tasks: Mapped[list["Task"]] = relationship(back_populates="category")


class Task(UUIDTimestampMixin, Base):
    """User task with priority, due date, optional time, and recurrence."""

    __tablename__ = "tasks"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    category_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("task_categories.id", ondelete="SET NULL"),
        nullable=True,
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    priority: Mapped[int] = mapped_column(Integer, default=2, nullable=False)
    due_date: Mapped[date | None] = mapped_column(Date, index=True, nullable=True)
    scheduled_time: Mapped[time | None] = mapped_column(Time, nullable=True)
    is_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    recurrence_rule: Mapped[str | None] = mapped_column(String(64), nullable=True)

    category: Mapped["TaskCategory | None"] = relationship(back_populates="tasks")
