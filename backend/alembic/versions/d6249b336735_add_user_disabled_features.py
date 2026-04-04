"""add_user_disabled_features

Revision ID: d6249b336735
Revises: 4fb3c758c2af
Create Date: 2026-02-23 09:38:21.965519

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'd6249b336735'
down_revision: Union[str, Sequence[str], None] = '4fb3c758c2af'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table('user_disabled_features',
    sa.Column('user_id', sa.Integer(), nullable=False),
    sa.Column('feature_key', sa.String(), nullable=False),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('user_id', 'feature_key')
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_table('user_disabled_features')
