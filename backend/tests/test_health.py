"""Health endpoint smoke tests."""

from contextlib import asynccontextmanager

import pytest

from app import main as app_main


class _DummySession:
    async def execute(self, *_args, **_kwargs) -> int:
        return 1


@asynccontextmanager
async def _dummy_session_factory():
    yield _DummySession()


@pytest.mark.asyncio
async def test_health_returns_ok(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(app_main, "async_session_factory", _dummy_session_factory)
    result = await app_main.health_check()
    assert result == {"status": "ok", "database": "ok"}


@pytest.mark.asyncio
async def test_health_handles_unavailable_db(monkeypatch: pytest.MonkeyPatch) -> None:
    @asynccontextmanager
    async def _failing_session_factory():
        raise OSError("Connection refused")
        yield  # pragma: no cover

    monkeypatch.setattr(app_main, "async_session_factory", _failing_session_factory)
    result = await app_main.health_check()
    assert result == {"status": "ok", "database": "unavailable"}
