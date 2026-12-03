"""AI provider factory."""

from app.core.config import get_settings
from app.integrations.ai.base import AIProvider
from app.integrations.ai.disabled import DisabledAIProvider


def get_ai_provider() -> AIProvider:
    """Return configured AI provider, defaulting to DisabledAIProvider."""
    settings = get_settings()
    if not settings.AI_ENABLED or settings.AI_PROVIDER == "none":
        return DisabledAIProvider()
    # Additional providers (OpenAI, Gemini, etc.) plug in here without touching domain services.
    return DisabledAIProvider()
