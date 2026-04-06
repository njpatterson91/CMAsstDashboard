"""add_youth_notes_table

Revision ID: 73c6f30b97b6
Revises: 98fa7b69fce2
Create Date: 2026-02-19 10:43:22.234525

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '73c6f30b97b6'
down_revision: Union[str, Sequence[str], None] = '98fa7b69fce2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table(
        'youth_notes',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('youth_id', sa.Integer(), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('author', sa.String(length=255), nullable=False),
        sa.Column('date_created', sa.DateTime(timezone=True), server_default=sa.text('(CURRENT_TIMESTAMP)'), nullable=False),
        sa.ForeignKeyConstraint(['youth_id'], ['youth.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_youth_notes_id'), 'youth_notes', ['id'], unique=False)
    op.create_index(op.f('ix_youth_notes_youth_id'), 'youth_notes', ['youth_id'], unique=False)


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index(op.f('ix_youth_notes_youth_id'), table_name='youth_notes')
    op.drop_index(op.f('ix_youth_notes_id'), table_name='youth_notes')
    op.drop_table('youth_notes')
