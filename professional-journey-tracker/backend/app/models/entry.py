"""SQLAlchemy model for the `entries` table."""
import uuid
from datetime import date, datetime

from sqlalchemy import (
    CheckConstraint,
    Column,
    Computed,
    Date,
    Index,
    String,
    Text,
    text,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, TSVECTOR, UUID
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func

from app.core.database import Base


class Entry(Base):
    __tablename__ = "entries"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    end_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    project: Mapped[str | None] = mapped_column(String(150), nullable=True)
    category: Mapped[str | None] = mapped_column(String(100), nullable=True)
    # TEXT[] array stored in PostgreSQL
    skills: Mapped[list[str]] = mapped_column(
        ARRAY(Text), nullable=False, server_default=text("'{}'")
    )
    outcome: Mapped[str | None] = mapped_column(Text, nullable=True)
    # JSONB array: [{ "label": str, "url": "https://..." }]
    evidence_links: Mapped[list[dict]] = mapped_column(
        JSONB, nullable=False, server_default=text("'[]'")
    )
    created_at: Mapped[datetime] = mapped_column(
        nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        nullable=False, server_default=func.now(), onupdate=func.now()
    )
    # Generated TSVECTOR column — Alembic renders this as a Computed column
    search_vector: Mapped[str | None] = mapped_column(
        TSVECTOR,
        Computed(
            "to_tsvector('english', coalesce(title,'') || ' ' || coalesce(description,'') || ' ' || coalesce(outcome,''))",
            persisted=True,
        ),
        nullable=True,
    )

    __table_args__ = (
        CheckConstraint(
            "end_date IS NULL OR end_date >= start_date",
            name="chk_entries_dates",
        ),
        # Indexes defined here so Alembic picks them up automatically
        Index("idx_entries_start_date", "start_date"),
        Index("idx_entries_project", text("lower(project)")),
        Index("idx_entries_category", text("lower(category)")),
        Index("idx_entries_skills", "skills", postgresql_using="gin"),
        Index("idx_entries_search", "search_vector", postgresql_using="gin"),
    )
