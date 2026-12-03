"""Pydantic schemas for My Journal, recordings, tags, milestones, and archive export."""

from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

JournalCategory = Literal[
    "daily_experience",
    "personal_reflection",
    "idea",
    "lesson_learned",
    "achievement",
    "challenge",
    "memorable_moment",
    "gratitude",
    "random_thought",
]


class JournalTagOut(BaseModel):
    """Serialized journal tag."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str


class JournalRecordingOut(BaseModel):
    """Serialized audio recording metadata."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    mime_type: str
    duration_seconds: int | None = None
    file_size_bytes: int
    transcript: str | None = None
    transcript_status: str
    created_at: datetime


class JournalEntryCreate(BaseModel):
    """Create a written or voice-backed journal entry."""

    title: str | None = Field(default=None, max_length=200)
    category: JournalCategory | None = None
    content: str = Field(min_length=1, max_length=30000)
    original_transcript: str | None = Field(default=None, max_length=30000)
    tags: list[str] = Field(default_factory=list, max_length=15)
    is_favorite: bool = False
    entry_date: datetime | None = None
    recording_id: UUID | None = None


class JournalEntryUpdate(BaseModel):
    """Update a journal entry or approve AI-suggested edits."""

    title: str | None = Field(default=None, max_length=200)
    category: JournalCategory | None = None
    content: str | None = Field(default=None, min_length=1, max_length=30000)
    tags: list[str] | None = Field(default=None, max_length=15)
    is_favorite: bool | None = None
    entry_date: datetime | None = None
    accept_ai_suggestion: bool | None = None


class JournalEntryOut(BaseModel):
    """Serialized journal entry."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str | None = None
    category: str
    content: str
    original_transcript: str | None = None
    ai_suggested_title: str | None = None
    ai_suggested_content: str | None = None
    ai_summary: str | None = None
    is_favorite: bool
    entry_date: datetime
    created_at: datetime
    updated_at: datetime
    tags: list[JournalTagOut] = Field(default_factory=list)
    recording: JournalRecordingOut | None = None


class MilestoneCreate(BaseModel):
    """Create a personal milestone."""

    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=4000)
    milestone_date: date
    category: str | None = Field(default=None, max_length=48)
    is_favorite: bool = False


class MilestoneUpdate(BaseModel):
    """Update a personal milestone."""

    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=4000)
    milestone_date: date | None = None
    category: str | None = Field(default=None, max_length=48)
    is_favorite: bool | None = None


class MilestoneOut(BaseModel):
    """Serialized personal milestone."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str
    description: str | None = None
    milestone_date: date
    category: str | None = None
    is_favorite: bool
    created_at: datetime
    updated_at: datetime


class ArchiveExportOut(BaseModel):
    """Full JSON export of user's personal archive."""

    exported_at: datetime
    journal_entries: list[JournalEntryOut]
    milestones: list[MilestoneOut]
