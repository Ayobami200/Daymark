"""API v1 router aggregation."""

from fastapi import APIRouter

from app.api.v1.auth import router as auth_router
from app.api.v1.daily import router as daily_router
from app.api.v1.faith import router as faith_router
from app.api.v1.journal import router as journal_router
from app.api.v1.progress import router as progress_router
from app.api.v1.rhythm import router as rhythm_router

api_v1_router = APIRouter()
api_v1_router.include_router(auth_router)
api_v1_router.include_router(daily_router)
api_v1_router.include_router(rhythm_router)
api_v1_router.include_router(journal_router)
api_v1_router.include_router(faith_router)
api_v1_router.include_router(progress_router)
