"""unify_notes_system

Revision ID: 31deeabbae57
Revises: 4e96020a12d7
Create Date: 2026-03-06 10:00:00.000000

Merges the ``notes`` and ``youth_notes`` tables into a single unified
notes system.  Key changes:

1. Add ``entity_type``, ``entity_id``, ``is_pinned``, ``created_by_user_id``
2. Migrate ``youth_notes`` rows into ``notes``
3. Remove recurrence / reminder / ``is_completed`` / old FK columns
4. Drop ``youth_notes`` table
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "31deeabbae57"
down_revision: Union[str, Sequence[str], None] = "4e96020a12d7"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ── Step 1: Add new columns to notes ──────────────────────
    with op.batch_alter_table("notes", schema=None) as batch_op:
        batch_op.add_column(sa.Column("entity_type", sa.String(50), nullable=True))
        batch_op.add_column(sa.Column("entity_id", sa.Integer(), nullable=True))
        batch_op.add_column(sa.Column("is_pinned", sa.Boolean(), server_default=sa.text("0"), nullable=True))
        batch_op.add_column(sa.Column("created_by_user_id", sa.Integer(), nullable=True))
        batch_op.create_index("ix_notes_entity_type", ["entity_type"])
        batch_op.create_index("ix_notes_entity_id", ["entity_id"])
        batch_op.create_index("ix_notes_entity", ["entity_type", "entity_id"])
        batch_op.create_index("ix_notes_created_by_user_id", ["created_by_user_id"])

    # ── Step 2: Backfill created_by_user_id ───────────────────
    # Old created_by_id referenced staff.id but the frontend always sent
    # User.id — there's no reliable mapping. Set all existing rows to the
    # first admin user (id=1) as a safe default.
    op.execute("UPDATE notes SET created_by_user_id = 1 WHERE created_by_user_id IS NULL")

    # Backfill entity linking from old assigned_to columns
    op.execute("""
        UPDATE notes SET entity_type = 'youth', entity_id = assigned_to_youth_id
        WHERE assigned_to_youth_id IS NOT NULL
    """)
    op.execute("""
        UPDATE notes SET entity_type = 'staff', entity_id = assigned_to_staff_id
        WHERE assigned_to_staff_id IS NOT NULL AND entity_type IS NULL
    """)

    # ── Step 3: Migrate youth_notes into notes ────────────────
    conn = op.get_bind()
    result = conn.execute(sa.text(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='youth_notes'"
    ))
    if result.fetchone():
        op.execute("""
            INSERT INTO notes (title, content, start_date, all_day, category, priority,
                               entity_type, entity_id, status, is_pinned,
                               created_by_user_id, created_at, updated_at)
            SELECT
                'Profile Note',
                author || ': ' || content,
                date_created,
                1,
                'case_note',
                'medium',
                'youth',
                youth_id,
                'active',
                0,
                1,
                date_created,
                date_created
            FROM youth_notes
        """)

    # ── Step 4: Rebuild notes table without old columns ───────
    with op.batch_alter_table("notes", schema=None) as batch_op:
        batch_op.create_foreign_key(
            "fk_notes_created_by_user_id", "users", ["created_by_user_id"], ["id"],
        )
        batch_op.drop_column("is_recurring")
        batch_op.drop_column("recurrence_pattern")
        batch_op.drop_column("recurrence_interval")
        batch_op.drop_column("recurrence_end_date")
        batch_op.drop_column("recurrence_days_of_week")
        batch_op.drop_column("has_reminder")
        batch_op.drop_column("reminder_minutes_before")
        batch_op.drop_column("reminder_sent")
        batch_op.drop_column("is_completed")
        batch_op.drop_column("assigned_to_staff_id")
        batch_op.drop_column("assigned_to_youth_id")
        batch_op.drop_column("created_by_id")

    # ── Step 5: Drop youth_notes table ────────────────────────
    conn = op.get_bind()
    if conn.execute(sa.text(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='youth_notes'"
    )).fetchone():
        op.drop_index("ix_youth_notes_youth_id", table_name="youth_notes")
        op.drop_index("ix_youth_notes_id", table_name="youth_notes")
        op.drop_table("youth_notes")


def downgrade() -> None:
    """Downgrade: recreate youth_notes and add back old columns."""
    op.create_table(
        "youth_notes",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("youth_id", sa.Integer(), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("author", sa.String(length=255), nullable=False),
        sa.Column("date_created", sa.DateTime(timezone=True),
                   server_default=sa.text("(CURRENT_TIMESTAMP)"), nullable=False),
        sa.ForeignKeyConstraint(["youth_id"], ["youth.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_youth_notes_id", "youth_notes", ["id"], unique=False)
    op.create_index("ix_youth_notes_youth_id", "youth_notes", ["youth_id"], unique=False)

    with op.batch_alter_table("notes", schema=None) as batch_op:
        batch_op.add_column(sa.Column("is_recurring", sa.Boolean(), server_default=sa.text("0")))
        batch_op.add_column(sa.Column("recurrence_pattern", sa.String(50)))
        batch_op.add_column(sa.Column("recurrence_interval", sa.Integer(), server_default=sa.text("1")))
        batch_op.add_column(sa.Column("recurrence_end_date", sa.DateTime()))
        batch_op.add_column(sa.Column("recurrence_days_of_week", sa.String(50)))
        batch_op.add_column(sa.Column("has_reminder", sa.Boolean(), server_default=sa.text("0")))
        batch_op.add_column(sa.Column("reminder_minutes_before", sa.Integer()))
        batch_op.add_column(sa.Column("reminder_sent", sa.Boolean(), server_default=sa.text("0")))
        batch_op.add_column(sa.Column("is_completed", sa.Boolean(), server_default=sa.text("0")))
        batch_op.add_column(sa.Column("assigned_to_staff_id", sa.Integer()))
        batch_op.add_column(sa.Column("assigned_to_youth_id", sa.Integer()))
        batch_op.add_column(sa.Column("created_by_id", sa.Integer()))
        batch_op.drop_column("entity_type")
        batch_op.drop_column("entity_id")
        batch_op.drop_column("is_pinned")
        batch_op.drop_column("created_by_user_id")
