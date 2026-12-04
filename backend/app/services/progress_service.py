"""Business logic for My Progress aggregations and weekly reflections."""

from collections import defaultdict
from datetime import date, timedelta
from uuid import UUID

from app.repositories.progress_repository import ProgressRepository
from app.schemas.progress import (
    DailyActivityPoint,
    ProgressOverviewOut,
    WeeklyReviewOut,
    WeeklyReviewUpsert,
)


class ProgressService:
    """Builds database-driven progress summaries and manages weekly reflections."""

    def __init__(self, repo: ProgressRepository) -> None:
        self.repo = repo

    async def get_overview(self, user_id: UUID, days: int = 7) -> ProgressOverviewOut:
        end_date = date.today()
        start_date = end_date - timedelta(days=days - 1)
        raw = await self.repo.fetch_window_data(user_id, start_date, end_date)

        tasks_by_day: dict[date, int] = defaultdict(int)
        tasks_completed_total = 0
        for task in raw["tasks"]:
            if task.is_completed:
                tasks_completed_total += 1
                day = task.completed_at.date() if task.completed_at else task.updated_at.date()
                tasks_by_day[day] += 1

        routines_by_day: dict[date, int] = defaultdict(int)
        for comp in raw["completions"]:
            routines_by_day[comp.completed_date] += 1

        journals_by_day: dict[date, int] = defaultdict(int)
        for entry in raw["journals"]:
            journals_by_day[entry.entry_date.date()] += 1

        studies_by_day: dict[date, int] = defaultdict(int)
        study_minutes = 0
        for study in raw["studies"]:
            studies_by_day[study.studied_at.date()] += 1
            if study.duration_minutes:
                study_minutes += study.duration_minutes

        daily_series: list[DailyActivityPoint] = []
        cursor = start_date
        while cursor <= end_date:
            daily_series.append(
                DailyActivityPoint(
                    activity_date=cursor,
                    tasks_completed=tasks_by_day[cursor],
                    routines_completed=routines_by_day[cursor],
                    journal_entries=journals_by_day[cursor],
                    study_sessions=studies_by_day[cursor],
                )
            )
            cursor += timedelta(days=1)

        return ProgressOverviewOut(
            days=days,
            start_date=start_date,
            end_date=end_date,
            tasks_completed=tasks_completed_total,
            tasks_total=len(raw["tasks"]),
            routine_checkins=len(raw["completions"]),
            active_routines=raw["active_routines"],
            journal_entries=len(raw["journals"]),
            bible_study_sessions=len(raw["studies"]),
            bible_study_minutes=study_minutes,
            milestones_count=raw["milestones_count"],
            sleep_schedules_configured=raw["sleep_schedules_configured"],
            sleep_exceptions_in_window=raw["sleep_exceptions_in_window"],
            daily_series=daily_series,
        )

    async def list_reviews(self, user_id: UUID) -> list[WeeklyReviewOut]:
        reviews = await self.repo.list_reviews(user_id)
        return [WeeklyReviewOut.model_validate(r) for r in reviews]

    async def get_review(self, user_id: UUID, week_start: date) -> WeeklyReviewOut:
        review = await self.repo.get_review(user_id, week_start)
        if review is None:
            return WeeklyReviewOut(week_start=week_start)
        return WeeklyReviewOut.model_validate(review)

    async def upsert_review(
        self,
        user_id: UUID,
        week_start: date,
        payload: WeeklyReviewUpsert,
    ) -> WeeklyReviewOut:
        review = await self.repo.upsert_review(
            user_id,
            week_start,
            went_well=payload.went_well,
            struggled_with=payload.struggled_with,
            learned=payload.learned,
            accomplished=payload.accomplished,
            neglected=payload.neglected,
            next_week_focus=payload.next_week_focus,
        )
        return WeeklyReviewOut.model_validate(review)
