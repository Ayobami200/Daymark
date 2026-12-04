"""ORM models for Bible study sessions, scripture references, and prayer journal."""

import uuid
from datetime import datetime, time

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text, Time, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, UUIDTimestampMixin


class BibleStudySession(UUIDTimestampMixin, Base):
    """Flexible Bible study session record."""

    __tablename__ = "bible_study_sessions"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    duration_minutes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    observations: Mapped[str | None] = mapped_column(Text, nullable=True)
    interpretation: Mapped[str | None] = mapped_column(Text, nullable=True)
    questions: Mapped[str | None] = mapped_column(Text, nullable=True)
    application: Mapped[str | None] = mapped_column(Text, nullable=True)
    key_lessons: Mapped[str | None] = mapped_column(Text, nullable=True)
    studied_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        index=True,
        nullable=False,
    )

    scriptures: Mapped[list["ScriptureReference"]] = relationship(
        back_populates="session",
        cascade="all, delete-orphan",
    )


class ScriptureReference(UUIDTimestampMixin, Base):
    """Scripture reference linked to a Bible study session."""

    __tablename__ = "scripture_references"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("bible_study_sessions.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    reference_text: Mapped[str] = mapped_column(String(120), nullable=False)
    user_excerpt: Mapped[str | None] = mapped_column(String(500), nullable=True)

    session: Mapped["BibleStudySession"] = relationship(back_populates="scriptures")


class PrayerEntry(UUIDTimestampMixin, Base):
    """Personal prayer journal entry."""

    __tablename__ = "prayer_entries"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    category: Mapped[str | None] = mapped_column(String(48), index=True, nullable=True)
    title: Mapped[str | None] = mapped_column(String(200), nullable=True)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    reflection_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_answered: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    answered_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    reminder_time: Mapped[time | None] = mapped_column(Time, nullable=True)
