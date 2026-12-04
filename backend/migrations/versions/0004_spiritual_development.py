"""Create Phase 4 Bible study, scripture reference, and prayer journal tables.

Revision ID: 0004_spiritual_development
Revises: 0003_personal_documentation
Create Date: 2026-12-04

"""
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0004_spiritual_development"
down_revision: str | Sequence[str] | None = "0003_personal_documentation"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Create bible_study_sessions, scripture_references, and prayer_entries tables."""
    op.create_table(
        "bible_study_sessions",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("duration_minutes", sa.Integer(), nullable=True),
        sa.Column("observations", sa.Text(), nullable=True),
        sa.Column("interpretation", sa.Text(), nullable=True),
        sa.Column("questions", sa.Text(), nullable=True),
        sa.Column("application", sa.Text(), nullable=True),
        sa.Column("key_lessons", sa.Text(), nullable=True),
        sa.Column(
            "studied_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
    )
    op.create_index("ix_bible_study_sessions_user_id", "bible_study_sessions", ["user_id"])
    op.create_index("ix_bible_study_sessions_studied_at", "bible_study_sessions", ["studied_at"])

    op.create_table(
        "scripture_references",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("session_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("reference_text", sa.String(length=120), nullable=False),
        sa.Column("user_excerpt", sa.String(length=500), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["session_id"], ["bible_study_sessions.id"], ondelete="CASCADE"),
    )
    op.create_index("ix_scripture_references_user_id", "scripture_references", ["user_id"])
    op.create_index("ix_scripture_references_session_id", "scripture_references", ["session_id"])

    op.create_table(
        "prayer_entries",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("category", sa.String(length=48), nullable=True),
        sa.Column("title", sa.String(length=200), nullable=True),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("reflection_notes", sa.Text(), nullable=True),
        sa.Column("is_answered", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("answered_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("reminder_time", sa.Time(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
    )
    op.create_index("ix_prayer_entries_user_id", "prayer_entries", ["user_id"])
    op.create_index("ix_prayer_entries_category", "prayer_entries", ["category"])


def downgrade() -> None:
    """Drop Phase 4 tables."""
    op.drop_index("ix_prayer_entries_category", table_name="prayer_entries")
    op.drop_index("ix_prayer_entries_user_id", table_name="prayer_entries")
    op.drop_table("prayer_entries")

    op.drop_index("ix_scripture_references_session_id", table_name="scripture_references")
    op.drop_index("ix_scripture_references_user_id", table_name="scripture_references")
    op.drop_table("scripture_references")

    op.drop_index("ix_bible_study_sessions_studied_at", table_name="bible_study_sessions")
    op.drop_index("ix_bible_study_sessions_user_id", table_name="bible_study_sessions")
    op.drop_table("bible_study_sessions")
