"""User-scoped repositories for routines, sleep schedules, and meal plans."""

from datetime import date, time
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.rhythm import (
    MealPlan,
    Routine,
    RoutineCompletion,
    ScheduleException,
    SleepSchedule,
)


class RoutineRepository:
    """Data access for Routine and RoutineCompletion scoped by user_id."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def list_for_user(self, user_id: UUID, *, active_only: bool = False) -> list[Routine]:
        stmt = select(Routine).where(Routine.user_id == user_id)
        if active_only:
            stmt = stmt.where(Routine.is_active.is_(True))
        stmt = stmt.order_by(Routine.preferred_time.asc().nulls_last(), Routine.created_at.asc())
        result = await self.db.execute(stmt)
        return list(result.scalars().all())

    async def get_by_id(self, user_id: UUID, routine_id: UUID) -> Routine | None:
        stmt = select(Routine).where(Routine.user_id == user_id, Routine.id == routine_id)
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def create(
        self,
        user_id: UUID,
        *,
        name: str,
        routine_type: str,
        preferred_time: time | None,
        items: list[str],
    ) -> Routine:
        routine = Routine(
            user_id=user_id,
            name=name.strip(),
            routine_type=routine_type,
            preferred_time=preferred_time,
            items=[item.strip() for item in items if item.strip()],
        )
        self.db.add(routine)
        await self.db.commit()
        await self.db.refresh(routine)
        return routine

    async def save(self, routine: Routine) -> Routine:
        await self.db.commit()
        await self.db.refresh(routine)
        return routine

    async def delete(self, routine: Routine) -> None:
        await self.db.delete(routine)
        await self.db.commit()

    async def upsert_completion(
        self,
        user_id: UUID,
        routine_id: UUID,
        *,
        completed_date: date,
        status: str,
        notes: str | None,
    ) -> RoutineCompletion:
        stmt = select(RoutineCompletion).where(
            RoutineCompletion.user_id == user_id,
            RoutineCompletion.routine_id == routine_id,
            RoutineCompletion.completed_date == completed_date,
        )
        result = await self.db.execute(stmt)
        record = result.scalar_one_or_none()
        if record is None:
            record = RoutineCompletion(
                user_id=user_id,
                routine_id=routine_id,
                completed_date=completed_date,
                status=status,
                notes=notes,
            )
            self.db.add(record)
        else:
            record.status = status
            record.notes = notes
        await self.db.commit()
        await self.db.refresh(record)
        return record

    async def list_completions_since(
        self,
        user_id: UUID,
        since_date: date,
    ) -> list[RoutineCompletion]:
        stmt = (
            select(RoutineCompletion)
            .where(
                RoutineCompletion.user_id == user_id,
                RoutineCompletion.completed_date >= since_date,
            )
            .order_by(RoutineCompletion.completed_date.desc())
        )
        result = await self.db.execute(stmt)
        return list(result.scalars().all())


class SleepRepository:
    """Data access for SleepSchedule and ScheduleException scoped by user_id."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def list_schedules(self, user_id: UUID) -> list[SleepSchedule]:
        stmt = (
            select(SleepSchedule)
            .where(SleepSchedule.user_id == user_id)
            .order_by(SleepSchedule.day_of_week.asc().nulls_first())
        )
        result = await self.db.execute(stmt)
        return list(result.scalars().all())

    async def get_schedule_by_id(self, user_id: UUID, schedule_id: UUID) -> SleepSchedule | None:
        stmt = select(SleepSchedule).where(
            SleepSchedule.user_id == user_id,
            SleepSchedule.id == schedule_id,
        )
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def upsert_schedule(
        self,
        user_id: UUID,
        *,
        day_of_week: int | None,
        preferred_wake_time: time,
        preferred_bed_time: time,
        is_active: bool,
    ) -> SleepSchedule:
        day_filter = (
            SleepSchedule.day_of_week.is_(None)
            if day_of_week is None
            else SleepSchedule.day_of_week == day_of_week
        )
        stmt = select(SleepSchedule).where(SleepSchedule.user_id == user_id, day_filter)
        result = await self.db.execute(stmt)
        schedule = result.scalar_one_or_none()

        if schedule is None:
            schedule = SleepSchedule(
                user_id=user_id,
                day_of_week=day_of_week,
                preferred_wake_time=preferred_wake_time,
                preferred_bed_time=preferred_bed_time,
                is_active=is_active,
            )
            self.db.add(schedule)
        else:
            schedule.preferred_wake_time = preferred_wake_time
            schedule.preferred_bed_time = preferred_bed_time
            schedule.is_active = is_active

        await self.db.commit()
        await self.db.refresh(schedule)
        return schedule

    async def delete_schedule(self, schedule: SleepSchedule) -> None:
        await self.db.delete(schedule)
        await self.db.commit()

    async def list_exceptions(
        self,
        user_id: UUID,
        *,
        from_date: date | None = None,
    ) -> list[ScheduleException]:
        stmt = select(ScheduleException).where(ScheduleException.user_id == user_id)
        if from_date is not None:
            stmt = stmt.where(ScheduleException.exception_date >= from_date)
        stmt = stmt.order_by(ScheduleException.exception_date.asc())
        result = await self.db.execute(stmt)
        return list(result.scalars().all())

    async def get_exception_by_date(
        self,
        user_id: UUID,
        exception_date: date,
    ) -> ScheduleException | None:
        stmt = select(ScheduleException).where(
            ScheduleException.user_id == user_id,
            ScheduleException.exception_date == exception_date,
        )
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def get_exception_by_id(
        self,
        user_id: UUID,
        exception_id: UUID,
    ) -> ScheduleException | None:
        stmt = select(ScheduleException).where(
            ScheduleException.user_id == user_id,
            ScheduleException.id == exception_id,
        )
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def upsert_exception(
        self,
        user_id: UUID,
        *,
        exception_date: date,
        wake_time: time | None,
        bed_time: time | None,
        reason: str | None,
    ) -> ScheduleException:
        exc = await self.get_exception_by_date(user_id, exception_date)
        if exc is None:
            exc = ScheduleException(
                user_id=user_id,
                exception_date=exception_date,
                wake_time=wake_time,
                bed_time=bed_time,
                reason=reason,
            )
            self.db.add(exc)
        else:
            exc.wake_time = wake_time
            exc.bed_time = bed_time
            exc.reason = reason

        await self.db.commit()
        await self.db.refresh(exc)
        return exc

    async def delete_exception(self, exc: ScheduleException) -> None:
        await self.db.delete(exc)
        await self.db.commit()


class MealRepository:
    """Data access for MealPlan scoped by user_id."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def list_for_date(self, user_id: UUID, meal_date: date) -> list[MealPlan]:
        stmt = (
            select(MealPlan)
            .where(MealPlan.user_id == user_id, MealPlan.meal_date == meal_date)
            .order_by(MealPlan.reminder_time.asc().nulls_last(), MealPlan.created_at.asc())
        )
        result = await self.db.execute(stmt)
        return list(result.scalars().all())

    async def get_by_id(self, user_id: UUID, meal_id: UUID) -> MealPlan | None:
        stmt = select(MealPlan).where(MealPlan.user_id == user_id, MealPlan.id == meal_id)
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def create(
        self,
        user_id: UUID,
        *,
        meal_date: date,
        meal_type: str,
        title: str,
        reminder_time: time | None,
        notes: str | None,
    ) -> MealPlan:
        meal = MealPlan(
            user_id=user_id,
            meal_date=meal_date,
            meal_type=meal_type,
            title=title.strip(),
            reminder_time=reminder_time,
            notes=notes,
        )
        self.db.add(meal)
        await self.db.commit()
        await self.db.refresh(meal)
        return meal

    async def save(self, meal: MealPlan) -> MealPlan:
        await self.db.commit()
        await self.db.refresh(meal)
        return meal

    async def delete(self, meal: MealPlan) -> None:
        await self.db.delete(meal)
        await self.db.commit()
