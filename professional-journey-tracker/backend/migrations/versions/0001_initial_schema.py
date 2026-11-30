"""Initial schema: entries and reviews tables.

Revision ID: 0001
Revises:
Create Date: 2026-11-30
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    # ── entries ──────────────────────────────────────────────────────────────
    op.create_table(
        "entries",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            server_default=sa.text("gen_random_uuid()"),
        ),
        sa.Column("title", sa.String(200), nullable=False),
        sa.Column("description", sa.Text, nullable=True),
        sa.Column("start_date", sa.Date, nullable=False),
        sa.Column("end_date", sa.Date, nullable=True),
        sa.Column("project", sa.String(150), nullable=True),
        sa.Column("category", sa.String(100), nullable=True),
        sa.Column(
            "skills",
            postgresql.ARRAY(sa.Text),
            nullable=False,
            server_default=sa.text("'{}'"),
        ),
        sa.Column("outcome", sa.Text, nullable=True),
        sa.Column(
            "evidence_links",
            postgresql.JSONB,
            nullable=False,
            server_default=sa.text("'[]'"),
        ),
        sa.Column(
            "created_at",
            sa.TIMESTAMP(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.Column(
            "updated_at",
            sa.TIMESTAMP(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.CheckConstraint(
            "end_date IS NULL OR end_date >= start_date",
            name="chk_entries_dates",
        ),
    )

    # Generated TSVECTOR column — DDL executed via raw SQL because Alembic does
    # not natively support GENERATED ALWAYS AS ... STORED for non-numeric columns.
    op.execute(
        """
        ALTER TABLE entries
        ADD COLUMN search_vector TSVECTOR
            GENERATED ALWAYS AS (
                to_tsvector(
                    'english',
                    coalesce(title,'') || ' ' ||
                    coalesce(description,'') || ' ' ||
                    coalesce(outcome,'')
                )
            ) STORED
        """
    )

    # Indexes
    op.create_index("idx_entries_start_date", "entries", ["start_date"])
    op.create_index(
        "idx_entries_project",
        "entries",
        [sa.text("lower(project)")],
    )
    op.create_index(
        "idx_entries_category",
        "entries",
        [sa.text("lower(category)")],
    )
    op.create_index(
        "idx_entries_skills",
        "entries",
        ["skills"],
        postgresql_using="gin",
    )
    op.create_index(
        "idx_entries_search",
        "entries",
        ["search_vector"],
        postgresql_using="gin",
    )

    # ── reviews ───────────────────────────────────────────────────────────────
    op.create_table(
        "reviews",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            server_default=sa.text("gen_random_uuid()"),
        ),
        sa.Column("review_type", sa.String(20), nullable=False),
        sa.Column("period_start", sa.Date, nullable=False),
        sa.Column("period_end", sa.Date, nullable=False),
        sa.Column("summary", sa.Text, nullable=True),
        sa.Column("challenges", sa.Text, nullable=True),
        sa.Column("learnings", sa.Text, nullable=True),
        sa.Column("next_steps", sa.Text, nullable=True),
        sa.Column(
            "created_at",
            sa.TIMESTAMP(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.Column(
            "updated_at",
            sa.TIMESTAMP(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.CheckConstraint(
            "review_type IN ('weekly', 'monthly')",
            name="chk_review_type",
        ),
        sa.CheckConstraint(
            "period_end >= period_start",
            name="chk_review_period",
        ),
        sa.UniqueConstraint(
            "review_type", "period_start", name="uq_review_type_period"
        ),
    )

    op.create_index("idx_reviews_period_start", "reviews", ["period_start"])


def downgrade() -> None:
    op.drop_table("reviews")
    # Drop indexes first (auto-dropped with the table on most DBs, but explicit is cleaner)
    op.drop_index("idx_entries_search", table_name="entries")
    op.drop_index("idx_entries_skills", table_name="entries")
    op.drop_index("idx_entries_category", table_name="entries")
    op.drop_index("idx_entries_project", table_name="entries")
    op.drop_index("idx_entries_start_date", table_name="entries")
    op.drop_table("entries")
