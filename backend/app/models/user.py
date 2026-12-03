"""User and UserPreferences ORM models."""

import uuid
from datetime import time

from sqlalchemy import JSON, Boolean, ForeignKey, String, Time
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, UUIDTimestampMixin


class User(UUIDTimestampMixin, Base):
    """Registered DAYMARK user."""

    __tablename__ = "users"

    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    display_name: Mapped[str] = mapped_column(String(120), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    preferences: Mapped["UserPreferences"] = relationship(
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
    )


class UserPreferences(UUIDTimestampMixin, Base):
    """Per-user preferences and defaults."""

    __tablename__ = "user_preferences"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )
    timezone: Mapped[str] = mapped_column(String(64), default="UTC", nullable=False)
    default_wake_time: Mapped[time | None] = mapped_column(Time, nullable=True)
    default_bed_time: Mapped[time | None] = mapped_column(Time, nullable=True)
    ai_enabled: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    ui_settings: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)

    user: Mapped["User"] = relationship(back_populates="preferences")
