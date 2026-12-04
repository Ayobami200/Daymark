"""ORM model for weekly reflections and reviews."""

import uuid
from datetime import date

from sqlalchemy import Date, ForeignKey, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base, UUIDTimestampMixin


class WeeklyReview(UUIDTimestampMixin, Base):
    """Weekly reflection answers for a specific week starting Monday."""

    __tablename__ = "weekly_reviews"
    __table_args__ = (
        UniqueConstraint("user_id", "week_start", name="uq_weekly_reviews_user_week"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    week_start: Mapped[date] = mapped_column(Date, index=True, nullable=False)
    went_well: Mapped[str | None] = mapped_column(Text, nullable=True)
    struggled_with: Mapped[str | None] = mapped_column(Text, nullable=True)
    learned: Mapped[str | None] = mapped_column(Text, nullable=True)
    accomplished: Mapped[str | None] = mapped_column(Text, nullable=True)
    neglected: Mapped[str | None] = mapped_column(Text, nullable=True)
    next_week_focus: Mapped[str | None] = mapped_column(Text, nullable=True)
    ai_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
