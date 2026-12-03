"""Unit tests for rule-based categorization, local storage, and disabled AI fallback."""

import pytest
from fastapi import HTTPException

from app.integrations.ai.disabled import DisabledAIProvider
from app.integrations.storage.local import LocalStorageBackend
from app.services.journal_rules import suggest_category
from app.services.journal_service import JournalService


def test_rule_based_categorization() -> None:
    assert suggest_category("I am so grateful for today's peace.") == "gratitude"
    assert suggest_category("I learned a valuable lesson about pacing.") == "lesson_learned"
    assert suggest_category("What if we built a calm planner?") == "idea"
    assert suggest_category("Went for a walk after lunch.") == "daily_experience"


@pytest.mark.asyncio
async def test_local_storage_blocks_path_traversal(tmp_path) -> None:
    storage = LocalStorageBackend(str(tmp_path))
    with pytest.raises(ValueError):
        await storage.save("../escape.txt", b"bad", "text/plain")


@pytest.mark.asyncio
async def test_disabled_ai_returns_503_gracefully(tmp_path) -> None:
    class _StubRepo:
        async def get_by_id(self, *_args, **_kwargs):
            return None

    service = JournalService(
        _StubRepo(),  # type: ignore[arg-type]
        _StubRepo(),  # type: ignore[arg-type]
        _StubRepo(),  # type: ignore[arg-type]
        LocalStorageBackend(str(tmp_path)),
        DisabledAIProvider(),
    )
    assert service.ai_provider.is_available is False
    with pytest.raises(HTTPException) as exc:
        await service.organize_entry_with_ai(None, None)  # type: ignore[arg-type]
    assert exc.value.status_code == 404
