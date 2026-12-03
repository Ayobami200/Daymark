"""Journal entries, voice recordings, tags, and personal milestones ORM models."""

import uuid
from datetime import date, datetime

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, UUIDTimestampMixin


class JournalEntryTag(Base):
    """Association table between JournalEntry and JournalTag."""

    __tablename__ = "journal_entry_tags"

    entry_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("journal_entries.id", ondelete="CASCADE"),
        primary_key=True,
    )
    tag_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("journal_tags.id", ondelete="CASCADE"),
        primary_key=True,
    )


class JournalTag(UUIDTimestampMixin, Base):
    """User-owned tag for organizing journal entries."""

    __tablename__ = "journal_tags"
    __table_args__ = (
        UniqueConstraint("user_id", "name", name="uq_journal_tags_user_name"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String(64), nullable=False)

    entries: Mapped[list["JournalEntry"]] = relationship(
        secondary="journal_entry_tags",
        back_populates="tags",
    )


class JournalEntry(UUIDTimestampMixin, Base):
    """Personal journal entry with optional original transcript and AI suggestions."""

    __tablename__ = "journal_entries"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    title: Mapped[str | None] = mapped_column(String(200), nullable=True)
    category: Mapped[str] = mapped_column(
        String(48),
        default="daily_experience",
        index=True,
        nullable=False,
    )
    content: Mapped[str] = mapped_column(Text, nullable=False)
    original_transcript: Mapped[str | None] = mapped_column(Text, nullable=True)
    ai_suggested_title: Mapped[str | None] = mapped_column(String(200), nullable=True)
    ai_suggested_content: Mapped[str | None] = mapped_column(Text, nullable=True)
    ai_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_favorite: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    entry_date: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        index=True,
        nullable=False,
    )

    recording: Mapped["JournalRecording | None"] = relationship(
        back_populates="entry",
        uselist=False,
        cascade="all, delete-orphan",
    )
    tags: Mapped[list["JournalTag"]] = relationship(
        secondary="journal_entry_tags",
        back_populates="entries",
    )


class JournalRecording(UUIDTimestampMixin, Base):
    """Stored audio recording linked to a journal entry."""

    __tablename__ = "journal_recordings"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    entry_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("journal_entries.id", ondelete="CASCADE"),
        unique=True,
        nullable=True,
    )
    storage_key: Mapped[str] = mapped_column(String(500), nullable=False)
    mime_type: Mapped[str] = mapped_column(String(100), nullable=False)
    duration_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True)
    file_size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    transcript: Mapped[str | None] = mapped_column(Text, nullable=True)
    transcript_status: Mapped[str] = mapped_column(String(32), default="none", nullable=False)

    entry: Mapped["JournalEntry | None"] = relationship(back_populates="recording")


class Milestone(UUIDTimestampMixin, Base):
    """Personal life milestone for the archive."""

    __tablename__ = "milestones"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    milestone_date: Mapped[date] = mapped_column(Date, index=True, nullable=False)
    category: Mapped[str | None] = mapped_column(String(48), nullable=True)
    is_favorite: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
