"""add_phase_fields_to_youth

Revision ID: c9a3f035a150
Revises: a1b2c3d4e5f6
Create Date: 2026-03-04 13:10:26.475682

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c9a3f035a150'
down_revision: Union[str, Sequence[str], None] = 'a1b2c3d4e5f6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    with op.batch_alter_table('youth', schema=None) as batch_op:
        batch_op.add_column(sa.Column('phase', sa.String(length=50), nullable=True))
        batch_op.add_column(sa.Column('date_off_red', sa.Date(), nullable=True))
        batch_op.add_column(sa.Column('phase_freeze', sa.Boolean(), nullable=True))
        batch_op.add_column(sa.Column('phase_freeze_date', sa.Date(), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    with op.batch_alter_table('youth', schema=None) as batch_op:
        batch_op.drop_column('phase_freeze_date')
        batch_op.drop_column('phase_freeze')
        batch_op.drop_column('date_off_red')
        batch_op.drop_column('phase')
