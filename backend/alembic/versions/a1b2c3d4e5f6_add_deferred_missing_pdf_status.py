"""add deferred_missing_pdf writeup status

Revision ID: a1b2c3d4e5f6
Revises: dad43623a05e
Create Date: 2026-03-04

"""
from typing import Sequence, Union

from alembic import op


# revision identifiers, used by Alembic.
revision: str = 'a1b2c3d4e5f6'
down_revision: Union[str, None] = 'dad43623a05e'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add 'Deferred_Missing_PDF' to the writeupstatus enum
    # SQLite doesn't have native enums, so the column is just a VARCHAR.
    # For PostgreSQL you would run:
    #   op.execute("ALTER TYPE writeupstatus ADD VALUE IF NOT EXISTS 'Deferred_Missing_PDF'")
    # For SQLite nothing is needed — any string value is accepted.
    pass


def downgrade() -> None:
    # Revert any deferred writeups back to Pending_Board_Review
    op.execute(
        "UPDATE writeups SET status = 'Pending_Board_Review' WHERE status = 'Deferred_Missing_PDF'"
    )
