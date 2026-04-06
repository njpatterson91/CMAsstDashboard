"""add room assignment history tracking

Revision ID: f4d8e2a1b9c3
Revises: 73c6f30b97b6
Create Date: 2026-02-19 15:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from datetime import datetime


# revision identifiers, used by Alembic.
revision: str = 'f4d8e2a1b9c3'
down_revision: Union[str, Sequence[str], None] = '73c6f30b97b6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add fields to support room assignment history tracking."""
    # Add end_date column (nullable - active assignments have no end date)
    op.add_column('room_assignment', 
                  sa.Column('end_date', sa.DateTime(), nullable=True))
    
    # Add is_active column with default True for existing records
    op.add_column('room_assignment', 
                  sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'))
    
    # Add notes column for optional assignment notes
    op.add_column('room_assignment', 
                  sa.Column('notes', sa.String(), nullable=True))
    
    # Create index on is_active for faster queries
    op.create_index('ix_room_assignment_is_active', 'room_assignment', ['is_active'])
    
    # Create index on youth_id for faster history queries
    op.create_index('ix_room_assignment_youth_id', 'room_assignment', ['youth_id'])
    
    # Make assignment_date not nullable
    op.alter_column('room_assignment', 'assignment_date',
                    existing_type=sa.DateTime(),
                    nullable=False,
                    server_default=sa.func.now())


def downgrade() -> None:
    """Remove room assignment history tracking fields."""
    # Drop indexes
    op.drop_index('ix_room_assignment_youth_id', 'room_assignment')
    op.drop_index('ix_room_assignment_is_active', 'room_assignment')
    
    # Remove server default from assignment_date
    op.alter_column('room_assignment', 'assignment_date',
                    existing_type=sa.DateTime(),
                    nullable=True,
                    server_default=None)
    
    # Drop columns
    op.drop_column('room_assignment', 'notes')
    op.drop_column('room_assignment', 'is_active')
    op.drop_column('room_assignment', 'end_date')
