"""Pydantic schemas for Bible study sessions, scripture references, and prayer journal."""

from datetime import datetime, time
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

PrayerCategory = Literal[
    "thanksgiving",
    "petition",
    "intercession",
    "confession",
    "guidance",
    "praise",
]


class ScriptureReferenceIn(BaseModel):
    """Scripture reference supplied by the user."""

    reference_text: str = Field(min_length=1, max_length=120)
    user_excerpt: str | None = Field(default=None, max_length=500)


class ScriptureReferenceOut(BaseModel):
    """Serialized scripture reference."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    reference_text: str
    user_excerpt: str | None = None


class BibleStudyCreate(BaseModel):
    """Create a flexible Bible study session."""

    title: str = Field(min_length=1, max_length=200)
    duration_minutes: int | None = Field(default=None, ge=1, le=600)
    observations: str | None = Field(default=None, max_length=15000)
    interpretation: str | None = Field(default=None, max_length=15000)
    questions: str | None = Field(default=None, max_length=10000)
    application: str | None = Field(default=None, max_length=10000)
    key_lessons: str | None = Field(default=None, max_length=10000)
    studied_at: datetime | None = None
    scriptures: list[ScriptureReferenceIn] = Field(default_factory=list, max_length=20)


class BibleStudyUpdate(BaseModel):
    """Update a Bible study session."""

    title: str | None = Field(default=None, min_length=1, max_length=200)
    duration_minutes: int | None = Field(default=None, ge=1, le=600)
    observations: str | None = Field(default=None, max_length=15000)
    interpretation: str | None = Field(default=None, max_length=15000)
    questions: str | None = Field(default=None, max_length=10000)
    application: str | None = Field(default=None, max_length=10000)
    key_lessons: str | None = Field(default=None, max_length=10000)
    scriptures: list[ScriptureReferenceIn] | None = Field(default=None, max_length=20)


class BibleStudyOut(BaseModel):
    """Serialized Bible study session."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str
    duration_minutes: int | None = None
    observations: str | None = None
    interpretation: str | None = None
    questions: str | None = None
    application: str | None = None
    key_lessons: str | None = None
    studied_at: datetime
    created_at: datetime
    updated_at: datetime
    scriptures: list[ScriptureReferenceOut] = Field(default_factory=list)


class PrayerEntryCreate(BaseModel):
    """Create a personal prayer journal entry."""

    category: PrayerCategory | None = None
    title: str | None = Field(default=None, max_length=200)
    content: str = Field(min_length=1, max_length=15000)
    reflection_notes: str | None = Field(default=None, max_length=10000)
    reminder_time: time | None = None


class PrayerEntryUpdate(BaseModel):
    """Update a prayer journal entry."""

    category: PrayerCategory | None = None
    title: str | None = Field(default=None, max_length=200)
    content: str | None = Field(default=None, min_length=1, max_length=15000)
    reflection_notes: str | None = Field(default=None, max_length=10000)
    is_answered: bool | None = None
    reminder_time: time | None = None


class PrayerEntryOut(BaseModel):
    """Serialized prayer journal entry."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    category: str | None = None
    title: str | None = None
    content: str
    reflection_notes: str | None = None
    is_answered: bool
    answered_at: datetime | None = None
    reminder_time: time | None = None
    created_at: datetime
    updated_at: datetime
