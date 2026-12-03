"""User-scoped repositories for journal entries, recordings, tags, and milestones."""

from datetime import date, datetime
from uuid import UUID

from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.journal import (
    JournalEntry,
    JournalRecording,
    JournalTag,
    Milestone,
)


class JournalRepository:
    """Data access for JournalEntry and JournalTag scoped by user_id."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def get_or_create_tags(self, user_id: UUID, names: list[str]) -> list[JournalTag]:
        cleaned = list(dict.fromkeys(n.strip().lower() for n in names if n.strip()))
        if not cleaned:
            return []

        stmt = select(JournalTag).where(
            JournalTag.user_id == user_id,
            JournalTag.name.in_(cleaned),
        )
        result = await self.db.execute(stmt)
        existing = {tag.name: tag for tag in result.scalars().all()}

        tags: list[JournalTag] = []
        for name in cleaned:
            tag = existing.get(name)
            if tag is None:
                tag = JournalTag(user_id=user_id, name=name[:64])
                self.db.add(tag)
            tags.append(tag)
        return tags

    async def list_tags(self, user_id: UUID) -> list[JournalTag]:
        stmt = (
            select(JournalTag)
            .where(JournalTag.user_id == user_id)
            .order_by(JournalTag.name.asc())
        )
        result = await self.db.execute(stmt)
        return list(result.scalars().all())

    async def list_entries(
        self,
        user_id: UUID,
        *,
        q: str | None = None,
        category: str | None = None,
        tag: str | None = None,
        favorites_only: bool = False,
        limit: int = 50,
        offset: int = 0,
    ) -> list[JournalEntry]:
        stmt = (
            select(JournalEntry)
            .options(selectinload(JournalEntry.tags), selectinload(JournalEntry.recording))
            .where(JournalEntry.user_id == user_id)
        )
        if q:
            pattern = f"%{q.strip()}%"
            stmt = stmt.where(
                or_(
                    JournalEntry.title.ilike(pattern),
                    JournalEntry.content.ilike(pattern),
                )
            )
        if category:
            stmt = stmt.where(JournalEntry.category == category)
        if favorites_only:
            stmt = stmt.where(JournalEntry.is_favorite.is_(True))
        if tag:
            stmt = stmt.join(JournalEntry.tags).where(JournalTag.name == tag.strip().lower())

        stmt = (
            stmt.order_by(JournalEntry.entry_date.desc(), JournalEntry.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        result = await self.db.execute(stmt)
        return list(result.scalars().unique().all())

    async def get_by_id(self, user_id: UUID, entry_id: UUID) -> JournalEntry | None:
        stmt = (
            select(JournalEntry)
            .options(selectinload(JournalEntry.tags), selectinload(JournalEntry.recording))
            .where(JournalEntry.user_id == user_id, JournalEntry.id == entry_id)
        )
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def create_entry(
        self,
        user_id: UUID,
        *,
        title: str | None,
        category: str,
        content: str,
        original_transcript: str | None,
        is_favorite: bool,
        entry_date: datetime | None,
        tags: list[JournalTag],
    ) -> JournalEntry:
        entry = JournalEntry(
            user_id=user_id,
            title=title.strip() if title else None,
            category=category,
            content=content,
            original_transcript=original_transcript,
            is_favorite=is_favorite,
            tags=tags,
        )
        if entry_date is not None:
            entry.entry_date = entry_date
        self.db.add(entry)
        await self.db.commit()
        return await self.get_by_id(user_id, entry.id)  # type: ignore[return-value]

    async def save_entry(self, user_id: UUID, entry: JournalEntry) -> JournalEntry:
        await self.db.commit()
        return await self.get_by_id(user_id, entry.id)  # type: ignore[return-value]

    async def delete_entry(self, entry: JournalEntry) -> None:
        await self.db.delete(entry)
        await self.db.commit()


class RecordingRepository:
    """Data access for JournalRecording scoped by user_id."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def create(
        self,
        user_id: UUID,
        *,
        storage_key: str,
        mime_type: str,
        duration_seconds: int | None,
        file_size_bytes: int,
        transcript: str | None,
        transcript_status: str,
    ) -> JournalRecording:
        rec = JournalRecording(
            user_id=user_id,
            storage_key=storage_key,
            mime_type=mime_type,
            duration_seconds=duration_seconds,
            file_size_bytes=file_size_bytes,
            transcript=transcript,
            transcript_status=transcript_status,
        )
        self.db.add(rec)
        await self.db.commit()
        await self.db.refresh(rec)
        return rec

    async def get_by_id(self, user_id: UUID, recording_id: UUID) -> JournalRecording | None:
        stmt = select(JournalRecording).where(
            JournalRecording.user_id == user_id,
            JournalRecording.id == recording_id,
        )
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def save(self, recording: JournalRecording) -> JournalRecording:
        await self.db.commit()
        await self.db.refresh(recording)
        return recording


class MilestoneRepository:
    """Data access for Milestone scoped by user_id."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def list_for_user(self, user_id: UUID) -> list[Milestone]:
        stmt = (
            select(Milestone)
            .where(Milestone.user_id == user_id)
            .order_by(Milestone.milestone_date.desc(), Milestone.created_at.desc())
        )
        result = await self.db.execute(stmt)
        return list(result.scalars().all())

    async def get_by_id(self, user_id: UUID, milestone_id: UUID) -> Milestone | None:
        stmt = select(Milestone).where(
            Milestone.user_id == user_id,
            Milestone.id == milestone_id,
        )
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def create(
        self,
        user_id: UUID,
        *,
        title: str,
        description: str | None,
        milestone_date: date,
        category: str | None,
        is_favorite: bool,
    ) -> Milestone:
        milestone = Milestone(
            user_id=user_id,
            title=title.strip(),
            description=description,
            milestone_date=milestone_date,
            category=category,
            is_favorite=is_favorite,
        )
        self.db.add(milestone)
        await self.db.commit()
        await self.db.refresh(milestone)
        return milestone

    async def save(self, milestone: Milestone) -> Milestone:
        await self.db.commit()
        await self.db.refresh(milestone)
        return milestone

    async def delete(self, milestone: Milestone) -> None:
        await self.db.delete(milestone)
        await self.db.commit()
