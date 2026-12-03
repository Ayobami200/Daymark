"""Unit tests for RhythmService (routines, sleep resolution, meals)."""

from datetime import date, time
from uuid import UUID, uuid4

import pytest

from app.models.rhythm import ScheduleException, SleepSchedule
from app.services.rhythm_service import RhythmService


class _StubRoutineRepo:
    async def list_for_user(self, *_args, **_kwargs):
        return []

    async def list_completions_since(self, *_args, **_kwargs):
        return []


class _InMemorySleepRepo:
    def __init__(self) -> None:
        self.schedules: list[SleepSchedule] = []
        self.exceptions: dict[tuple[UUID, date], ScheduleException] = {}

    async def list_schedules(self, user_id: UUID) -> list[SleepSchedule]:
        return [s for s in self.schedules if s.user_id == user_id]

    async def get_exception_by_date(
        self, user_id: UUID, exception_date: date
    ) -> ScheduleException | None:
        return self.exceptions.get((user_id, exception_date))


class _StubMealRepo:
    pass


@pytest.mark.asyncio
async def test_effective_sleep_resolution_priority() -> None:
    sleep_repo = _InMemorySleepRepo()
    service = RhythmService(
        _StubRoutineRepo(),  # type: ignore[arg-type]
        sleep_repo,  # type: ignore[arg-type]
        _StubMealRepo(),  # type: ignore[arg-type]
    )
    user_id = uuid4()
    thursday = date(2026, 12, 3)  # weekday() == 3

    unset = await service.get_effective_sleep(user_id, thursday)
    assert unset.source == "unset"

    sleep_repo.schedules.append(
        SleepSchedule(
            id=uuid4(),
            user_id=user_id,
            day_of_week=None,
            preferred_wake_time=time(6, 30),
            preferred_bed_time=time(22, 30),
            is_active=True,
        )
    )
    default_res = await service.get_effective_sleep(user_id, thursday)
    assert default_res.source == "default"
    assert default_res.wake_time == time(6, 30)

    sleep_repo.schedules.append(
        SleepSchedule(
            id=uuid4(),
            user_id=user_id,
            day_of_week=3,
            preferred_wake_time=time(7, 0),
            preferred_bed_time=time(23, 0),
            is_active=True,
        )
    )
    weekday_res = await service.get_effective_sleep(user_id, thursday)
    assert weekday_res.source == "weekday"
    assert weekday_res.wake_time == time(7, 0)

    sleep_repo.exceptions[(user_id, thursday)] = ScheduleException(
        id=uuid4(),
        user_id=user_id,
        exception_date=thursday,
        wake_time=time(8, 0),
        bed_time=None,
        reason="Late shift",
    )
    exc_res = await service.get_effective_sleep(user_id, thursday)
    assert exc_res.source == "exception"
    assert exc_res.wake_time == time(8, 0)
    assert exc_res.bed_time == time(23, 0)
    assert exc_res.reason == "Late shift"
