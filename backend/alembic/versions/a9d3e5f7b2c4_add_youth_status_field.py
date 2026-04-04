"""add youth status field

Revision ID: a9d3e5f7b2c4
Revises: f4d8e2a1b9c3
Create Date: 2026-02-20 15:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a9d3e5f7b2c4'
down_revision: Union[str, Sequence[str], None] = 'f4d8e2a1b9c3'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add status field to youth table for tracking active/dismissed status."""
    # Add status column with default value 0 (active)
    # 0 = active, 1 = dismissed
    op.add_column('youth', 
                  sa.Column('status', sa.Integer(), nullable=False, server_default='0'))
    
    # Create index on status for faster queries
    op.create_index('ix_youth_status', 'youth', ['status'])


def downgrade() -> None:
    """Remove status field from youth table."""
    op.drop_index('ix_youth_status', table_name='youth')
    op.drop_column('youth', 'status')
