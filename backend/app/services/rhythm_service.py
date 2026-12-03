"""Business logic for My Rhythm (routines, sleep schedules, meals)."""

from collections import defaultdict
from datetime import date, timedelta
from uuid import UUID

from fastapi import HTTPException, status

from app.models.rhythm import MealPlan, Routine, RoutineCompletion, ScheduleException, SleepSchedule
from app.repositories.rhythm_repository import (
    MealRepository,
    RoutineRepository,
    SleepRepository,
)
from app.schemas.rhythm import (
    EffectiveSleepOut,
    MealPlanCreate,
    MealPlanUpdate,
    RoutineCompletionCreate,
    RoutineCompletionOut,
    RoutineCreate,
    RoutineOut,
    RoutineUpdate,
    ScheduleExceptionUpsert,
    SleepScheduleUpsert,
)


class RhythmService:
    """Coordinates routines, sleep schedules, exceptions, and meal planning."""

    def __init__(
        self,
        routine_repo: RoutineRepository,
        sleep_repo: SleepRepository,
        meal_repo: MealRepository,
    ) -> None:
        self.routine_repo = routine_repo
        self.sleep_repo = sleep_repo
        self.meal_repo = meal_repo

    async def list_routines(
        self,
        user_id: UUID,
        *,
        active_only: bool = False,
        days: int = 7,
    ) -> list[RoutineOut]:
        routines = await self.routine_repo.list_for_user(user_id, active_only=active_only)
        since_date = date.today() - timedelta(days=max(days - 1, 0))
        completions = await self.routine_repo.list_completions_since(user_id, since_date)

        by_routine: dict[UUID, list[RoutineCompletionOut]] = defaultdict(list)
        for comp in completions:
            by_routine[comp.routine_id].append(RoutineCompletionOut.model_validate(comp))

        result: list[RoutineOut] = []
        for routine in routines:
            out = RoutineOut.model_validate(routine)
            out.recent_completions = by_routine.get(routine.id, [])
            result.append(out)
        return result

    async def create_routine(self, user_id: UUID, payload: RoutineCreate) -> RoutineOut:
        routine = await self.routine_repo.create(
            user_id,
            name=payload.name,
            routine_type=payload.routine_type,
            preferred_time=payload.preferred_time,
            items=payload.items,
        )
        return RoutineOut.model_validate(routine)

    async def update_routine(
        self,
        user_id: UUID,
        routine_id: UUID,
        payload: RoutineUpdate,
    ) -> RoutineOut:
        routine = await self.routine_repo.get_by_id(user_id, routine_id)
        if routine is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Routine not found.",
            )
        fields = payload.model_fields_set
        if "name" in fields and payload.name is not None:
            routine.name = payload.name.strip()
        if "routine_type" in fields and payload.routine_type is not None:
            routine.routine_type = payload.routine_type
        if "preferred_time" in fields:
            routine.preferred_time = payload.preferred_time
        if "items" in fields and payload.items is not None:
            routine.items = [item.strip() for item in payload.items if item.strip()]
        if "is_active" in fields and payload.is_active is not None:
            routine.is_active = payload.is_active

        saved = await self.routine_repo.save(routine)
        return RoutineOut.model_validate(saved)

    async def delete_routine(self, user_id: UUID, routine_id: UUID) -> None:
        routine = await self.routine_repo.get_by_id(user_id, routine_id)
        if routine is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Routine not found.",
            )
        await self.routine_repo.delete(routine)

    async def log_completion(
        self,
        user_id: UUID,
        routine_id: UUID,
        payload: RoutineCompletionCreate,
    ) -> RoutineCompletion:
        routine: Routine | None = await self.routine_repo.get_by_id(user_id, routine_id)
        if routine is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Routine not found.",
            )
        return await self.routine_repo.upsert_completion(
            user_id,
            routine_id,
            completed_date=payload.completed_date,
            status=payload.status,
            notes=payload.notes,
        )

    async def list_sleep_schedules(self, user_id: UUID) -> list[SleepSchedule]:
        return await self.sleep_repo.list_schedules(user_id)

    async def upsert_sleep_schedule(
        self,
        user_id: UUID,
        payload: SleepScheduleUpsert,
    ) -> SleepSchedule:
        return await self.sleep_repo.upsert_schedule(
            user_id,
            day_of_week=payload.day_of_week,
            preferred_wake_time=payload.preferred_wake_time,
            preferred_bed_time=payload.preferred_bed_time,
            is_active=payload.is_active,
        )

    async def delete_sleep_schedule(self, user_id: UUID, schedule_id: UUID) -> None:
        schedule = await self.sleep_repo.get_schedule_by_id(user_id, schedule_id)
        if schedule is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Sleep schedule not found.",
            )
        await self.sleep_repo.delete_schedule(schedule)

    async def list_exceptions(
        self,
        user_id: UUID,
        *,
        from_date: date | None = None,
    ) -> list[ScheduleException]:
        return await self.sleep_repo.list_exceptions(user_id, from_date=from_date)

    async def upsert_exception(
        self,
        user_id: UUID,
        payload: ScheduleExceptionUpsert,
    ) -> ScheduleException:
        return await self.sleep_repo.upsert_exception(
            user_id,
            exception_date=payload.exception_date,
            wake_time=payload.wake_time,
            bed_time=payload.bed_time,
            reason=payload.reason,
        )

    async def delete_exception(self, user_id: UUID, exception_id: UUID) -> None:
        exc = await self.sleep_repo.get_exception_by_id(user_id, exception_id)
        if exc is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Schedule exception not found.",
            )
        await self.sleep_repo.delete_exception(exc)

    async def get_effective_sleep(self, user_id: UUID, target_date: date) -> EffectiveSleepOut:
        schedules = await self.sleep_repo.list_schedules(user_id)
        active = [s for s in schedules if s.is_active]
        by_day = {s.day_of_week: s for s in active}

        weekday_sched = by_day.get(target_date.weekday())
        default_sched = by_day.get(None)

        base_sched = weekday_sched or default_sched
        base_source = "weekday" if weekday_sched else ("default" if default_sched else "unset")

        exc = await self.sleep_repo.get_exception_by_date(user_id, target_date)
        if exc is not None:
            return EffectiveSleepOut(
                target_date=target_date,
                wake_time=exc.wake_time or (base_sched.preferred_wake_time if base_sched else None),
                bed_time=exc.bed_time or (base_sched.preferred_bed_time if base_sched else None),
                source="exception",
                reason=exc.reason,
            )

        if base_sched is None:
            return EffectiveSleepOut(target_date=target_date, source="unset")

        return EffectiveSleepOut(
            target_date=target_date,
            wake_time=base_sched.preferred_wake_time,
            bed_time=base_sched.preferred_bed_time,
            source=base_source,  # type: ignore[arg-type]
        )

    async def list_meals(self, user_id: UUID, meal_date: date) -> list[MealPlan]:
        return await self.meal_repo.list_for_date(user_id, meal_date)

    async def create_meal(self, user_id: UUID, payload: MealPlanCreate) -> MealPlan:
        return await self.meal_repo.create(
            user_id,
            meal_date=payload.meal_date,
            meal_type=payload.meal_type,
            title=payload.title,
            reminder_time=payload.reminder_time,
            notes=payload.notes,
        )

    async def update_meal(
        self,
        user_id: UUID,
        meal_id: UUID,
        payload: MealPlanUpdate,
    ) -> MealPlan:
        meal = await self.meal_repo.get_by_id(user_id, meal_id)
        if meal is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Meal plan not found.",
            )
        fields = payload.model_fields_set
        if "meal_type" in fields and payload.meal_type is not None:
            meal.meal_type = payload.meal_type
        if "title" in fields and payload.title is not None:
            meal.title = payload.title.strip()
        if "reminder_time" in fields:
            meal.reminder_time = payload.reminder_time
        if "notes" in fields:
            meal.notes = payload.notes
        if "is_completed" in fields and payload.is_completed is not None:
            meal.is_completed = payload.is_completed
        return await self.meal_repo.save(meal)

    async def delete_meal(self, user_id: UUID, meal_id: UUID) -> None:
        meal = await self.meal_repo.get_by_id(user_id, meal_id)
        if meal is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Meal plan not found.",
            )
        await self.meal_repo.delete(meal)
