"""initial_migration

Revision ID: 854635478249
Revises: 
Create Date: 2026-02-16 17:57:14.994444

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '854635478249'
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # This is a baseline migration for adopting Alembic on an existing database.
    # The database already contains all tables with data, so no operations are performed.
    #
    # Note: `alembic check` may report minor differences (indexes on primary keys,
    # nullable flags) between models and database. This is expected and safe.
    # Future migrations will be generated correctly from this baseline.
    pass


def downgrade() -> None:
    """Downgrade schema."""
    # This is the baseline migration, nothing to downgrade
    pass
