"""add_audit_configs_table

Revision ID: c3b5d7e9f1a2
Revises: b7a2c4e6f8d0
Create Date: 2026-02-23 14:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = 'c3b5d7e9f1a2'
down_revision: Union[str, Sequence[str], None] = 'b7a2c4e6f8d0'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'audit_configs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=255), nullable=False),
        sa.Column('description', sa.String(length=500), nullable=True),
        sa.Column('rules_json', sa.Text(), nullable=False),
        sa.Column('date_created', sa.DateTime(), server_default=sa.text('(CURRENT_TIMESTAMP)'), nullable=False),
        sa.Column('date_modified', sa.DateTime(), server_default=sa.text('(CURRENT_TIMESTAMP)'), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('name'),
    )
    op.create_index(op.f('ix_audit_configs_id'), 'audit_configs', ['id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_audit_configs_id'), table_name='audit_configs')
    op.drop_table('audit_configs')
