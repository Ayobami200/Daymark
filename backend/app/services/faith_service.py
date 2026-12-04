"""Business logic for My Faith (Bible study sessions and prayer journal)."""

from datetime import UTC, datetime
from uuid import UUID

from fastapi import HTTPException, status

from app.models.faith import BibleStudySession, PrayerEntry, ScriptureReference
from app.repositories.faith_repository import BibleStudyRepository, PrayerRepository
from app.schemas.faith import (
    BibleStudyCreate,
    BibleStudyUpdate,
    PrayerEntryCreate,
    PrayerEntryUpdate,
)


class FaithService:
    """Coordinates Bible study sessions and prayer journal entries."""

    def __init__(
        self,
        study_repo: BibleStudyRepository,
        prayer_repo: PrayerRepository,
    ) -> None:
        self.study_repo = study_repo
        self.prayer_repo = prayer_repo

    async def list_studies(
        self,
        user_id: UUID,
        *,
        q: str | None = None,
        limit: int = 50,
    ) -> list[BibleStudySession]:
        return await self.study_repo.list_for_user(user_id, q=q, limit=limit)

    async def create_study(
        self,
        user_id: UUID,
        payload: BibleStudyCreate,
    ) -> BibleStudySession:
        refs = [(s.reference_text, s.user_excerpt) for s in payload.scriptures]
        return await self.study_repo.create(
            user_id,
            title=payload.title,
            duration_minutes=payload.duration_minutes,
            observations=payload.observations,
            interpretation=payload.interpretation,
            questions=payload.questions,
            application=payload.application,
            key_lessons=payload.key_lessons,
            studied_at=payload.studied_at,
            scriptures=refs,
        )

    async def update_study(
        self,
        user_id: UUID,
        session_id: UUID,
        payload: BibleStudyUpdate,
    ) -> BibleStudySession:
        session = await self.study_repo.get_by_id(user_id, session_id)
        if session is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Bible study session not found.",
            )
        fields = payload.model_fields_set
        if "title" in fields and payload.title is not None:
            session.title = payload.title.strip()
        for attr in (
            "duration_minutes",
            "observations",
            "interpretation",
            "questions",
            "application",
            "key_lessons",
        ):
            if attr in fields:
                setattr(session, attr, getattr(payload, attr))
        if "scriptures" in fields and payload.scriptures is not None:
            session.scriptures = [
                ScriptureReference(
                    user_id=user_id,
                    reference_text=s.reference_text.strip(),
                    user_excerpt=s.user_excerpt,
                )
                for s in payload.scriptures
            ]
        return await self.study_repo.save(user_id, session)

    async def delete_study(self, user_id: UUID, session_id: UUID) -> None:
        session = await self.study_repo.get_by_id(user_id, session_id)
        if session is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Bible study session not found.",
            )
        await self.study_repo.delete(session)

    async def list_prayers(
        self,
        user_id: UUID,
        *,
        category: str | None = None,
        answered: bool | None = None,
    ) -> list[PrayerEntry]:
        return await self.prayer_repo.list_for_user(
            user_id,
            category=category,
            answered=answered,
        )

    async def create_prayer(
        self,
        user_id: UUID,
        payload: PrayerEntryCreate,
    ) -> PrayerEntry:
        return await self.prayer_repo.create(
            user_id,
            category=payload.category,
            title=payload.title,
            content=payload.content,
            reflection_notes=payload.reflection_notes,
            reminder_time=payload.reminder_time,
        )

    async def update_prayer(
        self,
        user_id: UUID,
        prayer_id: UUID,
        payload: PrayerEntryUpdate,
    ) -> PrayerEntry:
        prayer = await self.prayer_repo.get_by_id(user_id, prayer_id)
        if prayer is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Prayer entry not found.",
            )
        fields = payload.model_fields_set
        if "category" in fields:
            prayer.category = payload.category
        if "title" in fields:
            prayer.title = payload.title.strip() if payload.title else None
        if "content" in fields and payload.content is not None:
            prayer.content = payload.content
        if "reflection_notes" in fields:
            prayer.reflection_notes = payload.reflection_notes
        if "reminder_time" in fields:
            prayer.reminder_time = payload.reminder_time
        if "is_answered" in fields and payload.is_answered is not None:
            prayer.is_answered = payload.is_answered
            prayer.answered_at = datetime.now(UTC) if payload.is_answered else None
        return await self.prayer_repo.save(prayer)

    async def delete_prayer(self, user_id: UUID, prayer_id: UUID) -> None:
        prayer = await self.prayer_repo.get_by_id(user_id, prayer_id)
        if prayer is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Prayer entry not found.",
            )
        await self.prayer_repo.delete(prayer)
