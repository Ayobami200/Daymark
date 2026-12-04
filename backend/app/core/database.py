"""Async SQLAlchemy engine, session factory, and declarative base."""

import uuid
from collections.abc import AsyncGenerator
from datetime import datetime

from sqlalchemy import DateTime, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

from app.core.config import get_settings

settings = get_settings()


def normalize_database_url(url: str) -> str:
    """Ensure Neon/standard postgres:// URLs work cleanly with asyncpg."""
    normalized = url.strip().strip('"').strip("'").strip()
    for prefix in ("DATABASE_URL_UNPOOLED=", "DATABASE_URL="):
        if normalized.startswith(prefix):
            normalized = normalized[len(prefix) :].strip().strip('"').strip("'")
    if normalized.startswith("psql "):
        normalized = normalized[len("psql ") :].strip().strip('"').strip("'")
    if not normalized:
        raise ValueError("DATABASE_URL is empty. Set DATABASE_URL in your environment.")
    if "://" not in normalized:
        raise ValueError(
            f"DATABASE_URL is missing '://' (length={len(normalized)}, starts_with={normalized[:12]!r})."
        )
    if normalized.startswith("postgres://"):
        normalized = "postgresql+asyncpg://" + normalized[len("postgres://") :]
    elif normalized.startswith("postgresql://"):
        normalized = "postgresql+asyncpg://" + normalized[len("postgresql://") :]
    normalized = normalized.replace("sslmode=require", "ssl=require")
    normalized = normalized.replace("&channel_binding=require", "")
    normalized = normalized.replace("?channel_binding=require&", "?")
    normalized = normalized.replace("?channel_binding=require", "")
    return normalized


DATABASE_URL = normalize_database_url(settings.DATABASE_URL)

engine = create_async_engine(
    DATABASE_URL,
    echo=settings.APP_ENV == "development",
    pool_pre_ping=True,
)

async_session_factory = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


class Base(DeclarativeBase):
    """Base class for all ORM models."""


class UUIDTimestampMixin:
    """Reusable UUID primary key and created/updated timestamps."""

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """Yield an async database session per request."""
    async with async_session_factory() as session:
        yield session
