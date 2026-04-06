"""add visitor approval fields

Revision ID: ae3f7b8c9d12
Revises: 854635478249
Create Date: 2026-02-17 14:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from datetime import datetime


# revision identifiers, used by Alembic.
revision: str = 'ae3f7b8c9d12'
down_revision: Union[str, Sequence[str], None] = '854635478249'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add approval-related fields to approved_visitors table."""
    # Add status column with default 'approved' for existing records
    op.add_column('approved_visitors', 
                  sa.Column('status', sa.String(), nullable=False, server_default='approved'))
    
    # Add approval_date column (nullable for existing records)
    op.add_column('approved_visitors', 
                  sa.Column('approval_date', sa.DateTime(), nullable=True))
    
    # Add approved_by_id foreign key column (nullable)
    op.add_column('approved_visitors', 
                  sa.Column('approved_by_id', sa.Integer(), nullable=True))
    
    # Create foreign key constraint to staff table
    op.create_foreign_key(
        'fk_approved_visitors_approved_by_staff',
        'approved_visitors', 'staff',
        ['approved_by_id'], ['id'],
        ondelete='SET NULL'
    )


def downgrade() -> None:
    """Remove approval-related fields from approved_visitors table."""
    # Drop foreign key constraint
    op.drop_constraint('fk_approved_visitors_approved_by_staff', 'approved_visitors', type_='foreignkey')
    
    # Drop columns
    op.drop_column('approved_visitors', 'approved_by_id')
    op.drop_column('approved_visitors', 'approval_date')
    op.drop_column('approved_visitors', 'status')
