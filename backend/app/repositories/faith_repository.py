"""User-scoped repositories for Bible study sessions and prayer entries."""

from datetime import datetime
from uuid import UUID

from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.faith import BibleStudySession, PrayerEntry, ScriptureReference


class BibleStudyRepository:
    """Data access for BibleStudySession scoped by user_id."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def list_for_user(
        self,
        user_id: UUID,
        *,
        q: str | None = None,
        limit: int = 50,
    ) -> list[BibleStudySession]:
        stmt = (
            select(BibleStudySession)
            .options(selectinload(BibleStudySession.scriptures))
            .where(BibleStudySession.user_id == user_id)
        )
        if q:
            pattern = f"%{q.strip()}%"
            stmt = stmt.outerjoin(BibleStudySession.scriptures).where(
                or_(
                    BibleStudySession.title.ilike(pattern),
                    BibleStudySession.observations.ilike(pattern),
                    BibleStudySession.key_lessons.ilike(pattern),
                    BibleStudySession.application.ilike(pattern),
                    ScriptureReference.reference_text.ilike(pattern),
                )
            )
        stmt = stmt.order_by(BibleStudySession.studied_at.desc()).limit(limit)
        result = await self.db.execute(stmt)
        return list(result.scalars().unique().all())

    async def get_by_id(self, user_id: UUID, session_id: UUID) -> BibleStudySession | None:
        stmt = (
            select(BibleStudySession)
            .options(selectinload(BibleStudySession.scriptures))
            .where(
                BibleStudySession.user_id == user_id,
                BibleStudySession.id == session_id,
            )
        )
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def create(
        self,
        user_id: UUID,
        *,
        title: str,
        duration_minutes: int | None,
        observations: str | None,
        interpretation: str | None,
        questions: str | None,
        application: str | None,
        key_lessons: str | None,
        studied_at: datetime | None,
        scriptures: list[tuple[str, str | None]],
    ) -> BibleStudySession:
        session = BibleStudySession(
            user_id=user_id,
            title=title.strip(),
            duration_minutes=duration_minutes,
            observations=observations,
            interpretation=interpretation,
            questions=questions,
            application=application,
            key_lessons=key_lessons,
        )
        if studied_at is not None:
            session.studied_at = studied_at
        session.scriptures = [
            ScriptureReference(
                user_id=user_id,
                reference_text=ref.strip(),
                user_excerpt=excerpt,
            )
            for ref, excerpt in scriptures
        ]
        self.db.add(session)
        await self.db.commit()
        return await self.get_by_id(user_id, session.id)  # type: ignore[return-value]

    async def save(self, user_id: UUID, session: BibleStudySession) -> BibleStudySession:
        await self.db.commit()
        return await self.get_by_id(user_id, session.id)  # type: ignore[return-value]

    async def delete(self, session: BibleStudySession) -> None:
        await self.db.delete(session)
        await self.db.commit()


class PrayerRepository:
    """Data access for PrayerEntry scoped by user_id."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def list_for_user(
        self,
        user_id: UUID,
        *,
        category: str | None = None,
        answered: bool | None = None,
    ) -> list[PrayerEntry]:
        stmt = select(PrayerEntry).where(PrayerEntry.user_id == user_id)
        if category:
            stmt = stmt.where(PrayerEntry.category == category)
        if answered is not None:
            stmt = stmt.where(PrayerEntry.is_answered.is_(answered))
        stmt = stmt.order_by(PrayerEntry.created_at.desc())
        result = await self.db.execute(stmt)
        return list(result.scalars().all())

    async def get_by_id(self, user_id: UUID, prayer_id: UUID) -> PrayerEntry | None:
        stmt = select(PrayerEntry).where(
            PrayerEntry.user_id == user_id,
            PrayerEntry.id == prayer_id,
        )
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def create(
        self,
        user_id: UUID,
        *,
        category: str | None,
        title: str | None,
        content: str,
        reflection_notes: str | None,
        reminder_time,
    ) -> PrayerEntry:
        prayer = PrayerEntry(
            user_id=user_id,
            category=category,
            title=title.strip() if title else None,
            content=content,
            reflection_notes=reflection_notes,
            reminder_time=reminder_time,
        )
        self.db.add(prayer)
        await self.db.commit()
        await self.db.refresh(prayer)
        return prayer

    async def save(self, prayer: PrayerEntry) -> PrayerEntry:
        await self.db.commit()
        await self.db.refresh(prayer)
        return prayer

    async def delete(self, prayer: PrayerEntry) -> None:
        await self.db.delete(prayer)
        await self.db.commit()
