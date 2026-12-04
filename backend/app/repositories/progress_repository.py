"""User-scoped repository for weekly reviews and progress aggregations."""

from datetime import UTC, date, datetime, time
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.daily import Task
from app.models.faith import BibleStudySession
from app.models.journal import JournalEntry, Milestone
from app.models.progress import WeeklyReview
from app.models.rhythm import (
    Routine,
    RoutineCompletion,
    ScheduleException,
    SleepSchedule,
)


class ProgressRepository:
    """Queries across user-owned tables for progress summaries and reviews."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def get_review(self, user_id: UUID, week_start: date) -> WeeklyReview | None:
        stmt = select(WeeklyReview).where(
            WeeklyReview.user_id == user_id,
            WeeklyReview.week_start == week_start,
        )
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def list_reviews(self, user_id: UUID, *, limit: int = 12) -> list[WeeklyReview]:
        stmt = (
            select(WeeklyReview)
            .where(WeeklyReview.user_id == user_id)
            .order_by(WeeklyReview.week_start.desc())
            .limit(limit)
        )
        result = await self.db.execute(stmt)
        return list(result.scalars().all())

    async def upsert_review(
        self,
        user_id: UUID,
        week_start: date,
        *,
        went_well: str | None,
        struggled_with: str | None,
        learned: str | None,
        accomplished: str | None,
        neglected: str | None,
        next_week_focus: str | None,
    ) -> WeeklyReview:
        review = await self.get_review(user_id, week_start)
        if review is None:
            review = WeeklyReview(
                user_id=user_id,
                week_start=week_start,
                went_well=went_well,
                struggled_with=struggled_with,
                learned=learned,
                accomplished=accomplished,
                neglected=neglected,
                next_week_focus=next_week_focus,
            )
            self.db.add(review)
        else:
            review.went_well = went_well
            review.struggled_with = struggled_with
            review.learned = learned
            review.accomplished = accomplished
            review.neglected = neglected
            review.next_week_focus = next_week_focus

        await self.db.commit()
        await self.db.refresh(review)
        return review

    async def fetch_window_data(
        self,
        user_id: UUID,
        start_date: date,
        end_date: date,
    ) -> dict:
        start_dt = datetime.combine(start_date, time.min, tzinfo=UTC)
        end_dt = datetime.combine(end_date, time.max, tzinfo=UTC)

        tasks_res = await self.db.execute(
            select(Task).where(
                Task.user_id == user_id,
                Task.created_at >= start_dt,
                Task.created_at <= end_dt,
            )
        )
        tasks = list(tasks_res.scalars().all())

        completions_res = await self.db.execute(
            select(RoutineCompletion).where(
                RoutineCompletion.user_id == user_id,
                RoutineCompletion.completed_date >= start_date,
                RoutineCompletion.completed_date <= end_date,
                RoutineCompletion.status.in_(["completed", "partial"]),
            )
        )
        completions = list(completions_res.scalars().all())

        active_routines_count = await self.db.scalar(
            select(func.count(Routine.id)).where(
                Routine.user_id == user_id,
                Routine.is_active.is_(True),
            )
        )

        journal_res = await self.db.execute(
            select(JournalEntry).where(
                JournalEntry.user_id == user_id,
                JournalEntry.entry_date >= start_dt,
                JournalEntry.entry_date <= end_dt,
            )
        )
        journals = list(journal_res.scalars().all())

        study_res = await self.db.execute(
            select(BibleStudySession).where(
                BibleStudySession.user_id == user_id,
                BibleStudySession.studied_at >= start_dt,
                BibleStudySession.studied_at <= end_dt,
            )
        )
        studies = list(study_res.scalars().all())

        milestones_count = await self.db.scalar(
            select(func.count(Milestone.id)).where(
                Milestone.user_id == user_id,
                Milestone.milestone_date >= start_date,
                Milestone.milestone_date <= end_date,
            )
        )

        sleep_schedules_count = await self.db.scalar(
            select(func.count(SleepSchedule.id)).where(
                SleepSchedule.user_id == user_id,
                SleepSchedule.is_active.is_(True),
            )
        )

        sleep_exceptions_count = await self.db.scalar(
            select(func.count(ScheduleException.id)).where(
                ScheduleException.user_id == user_id,
                ScheduleException.exception_date >= start_date,
                ScheduleException.exception_date <= end_date,
            )
        )

        return {
            "tasks": tasks,
            "completions": completions,
            "active_routines": active_routines_count or 0,
            "journals": journals,
            "studies": studies,
            "milestones_count": milestones_count or 0,
            "sleep_schedules_configured": sleep_schedules_count or 0,
            "sleep_exceptions_in_window": sleep_exceptions_count or 0,
        }
