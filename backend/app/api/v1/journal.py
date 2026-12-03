"""API endpoints for My Journal, voice recordings, milestones, and My Archive."""

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, Query, Response, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import get_current_user
from app.core.config import get_settings
from app.core.database import get_db
from app.integrations.ai import get_ai_provider
from app.integrations.storage import get_storage_backend
from app.models.user import User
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
    JournalRecordingOut,
    JournalTagOut,
    MilestoneCreate,
    MilestoneOut,
    MilestoneUpdate,
)
from app.services.journal_service import JournalService

router = APIRouter(tags=["journal", "archive"])


def _journal_service(db: AsyncSession) -> JournalService:
    return JournalService(
        JournalRepository(db),
        RecordingRepository(db),
        MilestoneRepository(db),
        get_storage_backend(),
        get_ai_provider(),
    )


@router.get("/ai/status")
async def ai_status(
    _current_user: Annotated[User, Depends(get_current_user)],
) -> dict[str, str | bool]:
    """Report whether optional backend AI features are enabled."""
    settings = get_settings()
    provider = get_ai_provider()
    return {"enabled": provider.is_available, "provider": settings.AI_PROVIDER}


@router.get("/journal", response_model=list[JournalEntryOut])
async def list_journal_entries(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    q: Annotated[str | None, Query()] = None,
    category: Annotated[str | None, Query()] = None,
    tag: Annotated[str | None, Query()] = None,
    favorites_only: Annotated[bool, Query()] = False,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[JournalEntryOut]:
    """List journal entries with search and category/tag/favorite filters."""
    entries = await _journal_service(db).list_entries(
        current_user.id,
        q=q,
        category=category,
        tag=tag,
        favorites_only=favorites_only,
        limit=limit,
        offset=offset,
    )
    return [JournalEntryOut.model_validate(e) for e in entries]


@router.post("/journal", response_model=JournalEntryOut, status_code=status.HTTP_201_CREATED)
async def create_journal_entry(
    payload: JournalEntryCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> JournalEntryOut:
    """Create a written or voice-backed journal entry."""
    entry = await _journal_service(db).create_entry(current_user.id, payload)
    return JournalEntryOut.model_validate(entry)


@router.get("/journal/tags", response_model=list[JournalTagOut])
async def list_journal_tags(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[JournalTagOut]:
    """List all journal tags for the current user."""
    tags = await _journal_service(db).list_tags(current_user.id)
    return [JournalTagOut.model_validate(t) for t in tags]


@router.post(
    "/journal/recordings",
    response_model=JournalRecordingOut,
    status_code=status.HTTP_201_CREATED,
)
async def upload_recording(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    file: Annotated[UploadFile, File()],
    duration_seconds: Annotated[int | None, Form()] = None,
    transcript: Annotated[str | None, Form()] = None,
) -> JournalRecordingOut:
    """Upload a voice recording (and optional browser-dictated transcript)."""
    data = await file.read()
    mime_type = file.content_type or "audio/webm"
    rec = await _journal_service(db).upload_recording(
        current_user.id,
        data=data,
        mime_type=mime_type,
        duration_seconds=duration_seconds,
        transcript=transcript,
    )
    return JournalRecordingOut.model_validate(rec)


@router.get("/journal/recordings/{recording_id}/audio")
async def get_recording_audio(
    recording_id: UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> Response:
    """Stream the owner's stored audio recording."""
    data, mime_type = await _journal_service(db).get_recording_audio(current_user.id, recording_id)
    return Response(content=data, media_type=mime_type)


@router.post(
    "/journal/recordings/{recording_id}/transcribe",
    response_model=JournalRecordingOut,
)
async def transcribe_recording(
    recording_id: UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> JournalRecordingOut:
    """Explicitly trigger optional backend AI transcription for a recording."""
    rec = await _journal_service(db).transcribe_recording(current_user.id, recording_id)
    return JournalRecordingOut.model_validate(rec)


@router.get("/journal/{entry_id}", response_model=JournalEntryOut)
async def get_journal_entry(
    entry_id: UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> JournalEntryOut:
    """Get a single journal entry."""
    entry = await _journal_service(db).get_entry(current_user.id, entry_id)
    return JournalEntryOut.model_validate(entry)


@router.patch("/journal/{entry_id}", response_model=JournalEntryOut)
async def update_journal_entry(
    entry_id: UUID,
    payload: JournalEntryUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> JournalEntryOut:
    """Update a journal entry or explicitly approve AI-suggested edits."""
    entry = await _journal_service(db).update_entry(current_user.id, entry_id, payload)
    return JournalEntryOut.model_validate(entry)


@router.delete("/journal/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_journal_entry(
    entry_id: UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    """Delete a journal entry and any attached audio recording."""
    await _journal_service(db).delete_entry(current_user.id, entry_id)


@router.post("/journal/{entry_id}/ai-organize", response_model=JournalEntryOut)
async def ai_organize_entry(
    entry_id: UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> JournalEntryOut:
    """Explicitly request optional AI organization suggestions for an entry."""
    entry = await _journal_service(db).organize_entry_with_ai(current_user.id, entry_id)
    return JournalEntryOut.model_validate(entry)


@router.get("/milestones", response_model=list[MilestoneOut])
async def list_milestones(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[MilestoneOut]:
    """List personal milestones."""
    milestones = await _journal_service(db).list_milestones(current_user.id)
    return [MilestoneOut.model_validate(m) for m in milestones]


@router.post("/milestones", response_model=MilestoneOut, status_code=status.HTTP_201_CREATED)
async def create_milestone(
    payload: MilestoneCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> MilestoneOut:
    """Create a personal milestone."""
    milestone = await _journal_service(db).create_milestone(current_user.id, payload)
    return MilestoneOut.model_validate(milestone)


@router.patch("/milestones/{milestone_id}", response_model=MilestoneOut)
async def update_milestone(
    milestone_id: UUID,
    payload: MilestoneUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> MilestoneOut:
    """Update a personal milestone."""
    milestone = await _journal_service(db).update_milestone(current_user.id, milestone_id, payload)
    return MilestoneOut.model_validate(milestone)


@router.delete("/milestones/{milestone_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_milestone(
    milestone_id: UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    """Delete a personal milestone."""
    await _journal_service(db).delete_milestone(current_user.id, milestone_id)


@router.get("/archive/export", response_model=ArchiveExportOut)
async def export_archive(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ArchiveExportOut:
    """Export all journal entries and milestones as JSON."""
    return await _journal_service(db).export_archive(current_user.id)
