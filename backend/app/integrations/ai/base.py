"""Provider-independent AI service protocol."""

from dataclasses import dataclass
from typing import Protocol


@dataclass
class AIJournalSuggestion:
    """Structured AI organization suggestion for a journal entry."""

    suggested_title: str | None
    organized_content: str
    summary: str | None
    suggested_tags: list[str]


class AIProviderUnavailableError(RuntimeError):
    """Raised when AI features are disabled or provider is unavailable."""


class AIProvider(Protocol):
    """Abstract interface for optional AI capabilities."""

    is_available: bool

    async def transcribe(self, audio_bytes: bytes, mime_type: str) -> str:
        """Transcribe an audio recording into text."""
        ...

    async def organize_journal(self, text: str) -> AIJournalSuggestion:
        """Clean up transcription and suggest title, summary, and tags without inventing facts."""
        ...
