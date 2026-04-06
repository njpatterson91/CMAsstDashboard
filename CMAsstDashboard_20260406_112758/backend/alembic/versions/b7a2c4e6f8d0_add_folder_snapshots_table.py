"""add_folder_snapshots_table

Revision ID: b7a2c4e6f8d0
Revises: d6249b336735
Create Date: 2026-02-23 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b7a2c4e6f8d0'
down_revision: Union[str, Sequence[str], None] = 'd6249b336735'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create folder_snapshots table."""
    op.create_table(
        'folder_snapshots',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('youth_id', sa.Integer(), nullable=False),
        sa.Column('label', sa.String(length=255), nullable=True),
        sa.Column('raw_paths', sa.Text(), nullable=False),
        sa.Column('tree_json', sa.Text(), nullable=False),
        sa.Column('date_created', sa.DateTime(), server_default=sa.text('(CURRENT_TIMESTAMP)'), nullable=False),
        sa.ForeignKeyConstraint(['youth_id'], ['youth.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_folder_snapshots_id'), 'folder_snapshots', ['id'], unique=False)
    op.create_index(op.f('ix_folder_snapshots_youth_id'), 'folder_snapshots', ['youth_id'], unique=False)


def downgrade() -> None:
    """Drop folder_snapshots table."""
    op.drop_index(op.f('ix_folder_snapshots_youth_id'), table_name='folder_snapshots')
    op.drop_index(op.f('ix_folder_snapshots_id'), table_name='folder_snapshots')
    op.drop_table('folder_snapshots')
