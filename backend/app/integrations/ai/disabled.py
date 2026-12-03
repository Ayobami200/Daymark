"""Default no-op AI provider used when AI_ENABLED=false."""

from app.integrations.ai.base import AIJournalSuggestion, AIProviderUnavailableError


class DisabledAIProvider:
    """Safe fallback when AI integrations are disabled."""

    is_available: bool = False

    async def transcribe(self, audio_bytes: bytes, mime_type: str) -> str:
        raise AIProviderUnavailableError(
            "AI transcription is disabled. Enable AI_ENABLED and configure a provider on the backend."
        )

    async def organize_journal(self, text: str) -> AIJournalSuggestion:
        raise AIProviderUnavailableError(
            "AI organization is disabled. Enable AI_ENABLED and configure a provider on the backend."
        )
