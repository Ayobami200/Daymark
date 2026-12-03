"""Business logic for My Journal, recordings, optional AI triggers, and My Archive."""

from datetime import UTC, datetime
from uuid import UUID, uuid4

from fastapi import HTTPException, status

from app.integrations.ai.base import AIProvider, AIProviderUnavailableError
from app.integrations.storage.base import StorageBackend
from app.models.journal import JournalEntry, JournalRecording, JournalTag, Milestone
from app.repositories.journal_repository import (
    JournalRepository,
    MilestoneRepository,
    RecordingRepository,
)
from app.schemas.journal import (
    ArchiveExportOut,
    JournalEntryCreate,
    JournalEntryOut,
    JournalEntryUpdate,
    MilestoneCreate,
    MilestoneOut,
    MilestoneUpdate,
)
from app.services.journal_rules import suggest_category

MAX_AUDIO_BYTES = 25 * 1024 * 1024  # 25 MB
ALLOWED_AUDIO_MIME_TYPES = {
    "audio/webm",
    "audio/ogg",
    "audio/mp4",
    "audio/mpeg",
    "audio/wav",
    "audio/x-m4a",
    "audio/webm;codecs=opus",
}


class JournalService:
    """Coordinates journal entries, voice recordings, milestones, and optional AI."""

    def __init__(
        self,
        journal_repo: JournalRepository,
        recording_repo: RecordingRepository,
        milestone_repo: MilestoneRepository,
        storage: StorageBackend,
        ai_provider: AIProvider,
    ) -> None:
        self.journal_repo = journal_repo
        self.recording_repo = recording_repo
        self.milestone_repo = milestone_repo
        self.storage = storage
        self.ai_provider = ai_provider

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
        return await self.journal_repo.list_entries(
            user_id,
            q=q,
            category=category,
            tag=tag,
            favorites_only=favorites_only,
            limit=limit,
            offset=offset,
        )

    async def get_entry(self, user_id: UUID, entry_id: UUID) -> JournalEntry:
        entry = await self.journal_repo.get_by_id(user_id, entry_id)
        if entry is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Journal entry not found.",
            )
        return entry

    async def create_entry(self, user_id: UUID, payload: JournalEntryCreate) -> JournalEntry:
        recording: JournalRecording | None = None
        if payload.recording_id is not None:
            recording = await self.recording_repo.get_by_id(user_id, payload.recording_id)
            if recording is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Recording not found.",
                )
            if recording.entry_id is not None:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Recording is already attached to an entry.",
                )

        category = payload.category or suggest_category(payload.content)
        tags = await self.journal_repo.get_or_create_tags(user_id, payload.tags)

        entry = await self.journal_repo.create_entry(
            user_id,
            title=payload.title,
            category=category,
            content=payload.content,
            original_transcript=payload.original_transcript,
            is_favorite=payload.is_favorite,
            entry_date=payload.entry_date,
            tags=tags,
        )

        if recording is not None:
            recording.entry_id = entry.id
            await self.recording_repo.save(recording)
            entry = await self.journal_repo.get_by_id(user_id, entry.id)  # type: ignore[assignment]

        return entry

    async def update_entry(
        self,
        user_id: UUID,
        entry_id: UUID,
        payload: JournalEntryUpdate,
    ) -> JournalEntry:
        entry = await self.get_entry(user_id, entry_id)
        fields = payload.model_fields_set

        if payload.accept_ai_suggestion:
            if entry.ai_suggested_content:
                if not entry.original_transcript:
                    entry.original_transcript = entry.content
                entry.content = entry.ai_suggested_content
            if entry.ai_suggested_title and not entry.title:
                entry.title = entry.ai_suggested_title

        if "title" in fields:
            entry.title = payload.title.strip() if payload.title else None
        if "category" in fields and payload.category is not None:
            entry.category = payload.category
        if "content" in fields and payload.content is not None:
            entry.content = payload.content
        if "is_favorite" in fields and payload.is_favorite is not None:
            entry.is_favorite = payload.is_favorite
        if "entry_date" in fields and payload.entry_date is not None:
            entry.entry_date = payload.entry_date
        if "tags" in fields and payload.tags is not None:
            entry.tags = await self.journal_repo.get_or_create_tags(user_id, payload.tags)

        return await self.journal_repo.save_entry(user_id, entry)

    async def delete_entry(self, user_id: UUID, entry_id: UUID) -> None:
        entry = await self.get_entry(user_id, entry_id)
        storage_key = entry.recording.storage_key if entry.recording else None
        await self.journal_repo.delete_entry(entry)
        if storage_key:
            await self.storage.delete(storage_key)

    async def list_tags(self, user_id: UUID) -> list[JournalTag]:
        return await self.journal_repo.list_tags(user_id)

    async def upload_recording(
        self,
        user_id: UUID,
        *,
        data: bytes,
        mime_type: str,
        duration_seconds: int | None,
        transcript: str | None,
    ) -> JournalRecording:
        normalized_mime = mime_type.split(";")[0].strip().lower()
        if mime_type.lower() not in ALLOWED_AUDIO_MIME_TYPES and normalized_mime not in ALLOWED_AUDIO_MIME_TYPES:
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail="Unsupported audio format.",
            )
        if len(data) == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Audio file is empty.",
            )
        if len(data) > MAX_AUDIO_BYTES:
            raise HTTPException(
                status_code=status.HTTP_413_CONTENT_TOO_LARGE,
                detail="Audio recording exceeds 25 MB limit.",
            )

        ext = normalized_mime.split("/")[-1].replace("x-m4a", "m4a")
        key = f"recordings/{user_id}/{uuid4()}.{ext}"
        await self.storage.save(key, data, mime_type)

        cleaned_transcript = transcript.strip() if transcript and transcript.strip() else None
        return await self.recording_repo.create(
            user_id,
            storage_key=key,
            mime_type=normalized_mime,
            duration_seconds=duration_seconds,
            file_size_bytes=len(data),
            transcript=cleaned_transcript,
            transcript_status="browser" if cleaned_transcript else "none",
        )

    async def get_recording_audio(
        self,
        user_id: UUID,
        recording_id: UUID,
    ) -> tuple[bytes, str]:
        rec = await self.recording_repo.get_by_id(user_id, recording_id)
        if rec is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Recording not found.",
            )
        try:
            data = await self.storage.read(rec.storage_key)
        except FileNotFoundError as exc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Audio file not found in storage.",
            ) from exc
        return data, rec.mime_type

    async def transcribe_recording(
        self,
        user_id: UUID,
        recording_id: UUID,
    ) -> JournalRecording:
        rec = await self.recording_repo.get_by_id(user_id, recording_id)
        if rec is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Recording not found.",
            )
        if not self.ai_provider.is_available:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="AI transcription is disabled. Edit the transcript manually or use browser dictation.",
            )
        audio_bytes = await self.storage.read(rec.storage_key)
        try:
            text = await self.ai_provider.transcribe(audio_bytes, rec.mime_type)
        except AIProviderUnavailableError as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=str(exc),
            ) from exc
        rec.transcript = text
        rec.transcript_status = "ai"
        return await self.recording_repo.save(rec)

    async def organize_entry_with_ai(
        self,
        user_id: UUID,
        entry_id: UUID,
    ) -> JournalEntry:
        entry = await self.get_entry(user_id, entry_id)
        if not self.ai_provider.is_available:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="AI organization is disabled on this server.",
            )
        try:
            suggestion = await self.ai_provider.organize_journal(entry.content)
        except AIProviderUnavailableError as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=str(exc),
            ) from exc
        entry.ai_suggested_title = suggestion.suggested_title
        entry.ai_suggested_content = suggestion.organized_content
        entry.ai_summary = suggestion.summary
        return await self.journal_repo.save_entry(user_id, entry)

    async def list_milestones(self, user_id: UUID) -> list[Milestone]:
        return await self.milestone_repo.list_for_user(user_id)

    async def create_milestone(self, user_id: UUID, payload: MilestoneCreate) -> Milestone:
        return await self.milestone_repo.create(
            user_id,
            title=payload.title,
            description=payload.description,
            milestone_date=payload.milestone_date,
            category=payload.category,
            is_favorite=payload.is_favorite,
        )

    async def update_milestone(
        self,
        user_id: UUID,
        milestone_id: UUID,
        payload: MilestoneUpdate,
    ) -> Milestone:
        milestone = await self.milestone_repo.get_by_id(user_id, milestone_id)
        if milestone is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Milestone not found.",
            )
        fields = payload.model_fields_set
        if "title" in fields and payload.title is not None:
            milestone.title = payload.title.strip()
        if "description" in fields:
            milestone.description = payload.description
        if "milestone_date" in fields and payload.milestone_date is not None:
            milestone.milestone_date = payload.milestone_date
        if "category" in fields:
            milestone.category = payload.category
        if "is_favorite" in fields and payload.is_favorite is not None:
            milestone.is_favorite = payload.is_favorite
        return await self.milestone_repo.save(milestone)

    async def delete_milestone(self, user_id: UUID, milestone_id: UUID) -> None:
        milestone = await self.milestone_repo.get_by_id(user_id, milestone_id)
        if milestone is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Milestone not found.",
            )
        await self.milestone_repo.delete(milestone)

    async def export_archive(self, user_id: UUID) -> ArchiveExportOut:
        entries = await self.journal_repo.list_entries(user_id, limit=1000)
        milestones = await self.milestone_repo.list_for_user(user_id)
        return ArchiveExportOut(
            exported_at=datetime.now(UTC),
            journal_entries=[JournalEntryOut.model_validate(e) for e in entries],
            milestones=[MilestoneOut.model_validate(m) for m in milestones],
        )
