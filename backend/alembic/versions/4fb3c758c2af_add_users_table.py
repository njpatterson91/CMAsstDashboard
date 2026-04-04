"""add_users_table

Revision ID: 4fb3c758c2af
Revises: a9d3e5f7b2c4
Create Date: 2026-02-21 11:40:27.370161

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '4fb3c758c2af'
down_revision: Union[str, Sequence[str], None] = 'a9d3e5f7b2c4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table('users',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('email', sa.String(), nullable=False),
    sa.Column('hashed_password', sa.String(), nullable=False),
    sa.Column('full_name', sa.String(), nullable=True),
    sa.Column('role', sa.String(), nullable=False),
    sa.Column('is_active', sa.Boolean(), nullable=False),
    sa.Column('created_at', sa.DateTime(), server_default=sa.text('(CURRENT_TIMESTAMP)'), nullable=True),
    sa.Column('updated_at', sa.DateTime(), server_default=sa.text('(CURRENT_TIMESTAMP)'), nullable=True),
    sa.PrimaryKeyConstraint('id')
    )
    with op.batch_alter_table('users', schema=None) as batch_op:
        batch_op.create_index(batch_op.f('ix_users_email'), ['email'], unique=True)
        batch_op.create_index(batch_op.f('ix_users_id'), ['id'], unique=False)

    # Create indexes added in TODO_04 (idempotent via IF NOT EXISTS for SQLite)
    index_statements = [
        "CREATE INDEX IF NOT EXISTS ix_approved_visitors_youth_id ON approved_visitors (youth_id)",
        "CREATE INDEX IF NOT EXISTS ix_notes_assigned_to_staff_id ON notes (assigned_to_staff_id)",
        "CREATE INDEX IF NOT EXISTS ix_notes_assigned_to_youth_id ON notes (assigned_to_youth_id)",
        "CREATE INDEX IF NOT EXISTS ix_notes_created_by_id ON notes (created_by_id)",
        "CREATE INDEX IF NOT EXISTS ix_notes_start_date ON notes (start_date)",
        "CREATE INDEX IF NOT EXISTS ix_notes_status ON notes (status)",
        "CREATE INDEX IF NOT EXISTS ix_room_assignment_dorm ON room_assignment (dorm)",
        "CREATE INDEX IF NOT EXISTS ix_sirs_severity ON sirs (severity)",
        "CREATE INDEX IF NOT EXISTS ix_sirs_status ON sirs (status)",
        "CREATE INDEX IF NOT EXISTS ix_sirs_youth_id ON sirs (youth_id)",
        "CREATE INDEX IF NOT EXISTS ix_visitation_approved_visitor_id ON visitation (approved_visitor_id)",
        "CREATE INDEX IF NOT EXISTS ix_visitation_visit_date ON visitation (visit_date)",
        "CREATE INDEX IF NOT EXISTS ix_visitation_youth_id ON visitation (youth_id)",
        "CREATE INDEX IF NOT EXISTS ix_writeups_incident_date ON writeups (incident_date)",
        "CREATE INDEX IF NOT EXISTS ix_writeups_issuing_staff_id ON writeups (issuing_staff_id)",
        "CREATE INDEX IF NOT EXISTS ix_writeups_offense_category_id ON writeups (offense_category_id)",
        "CREATE INDEX IF NOT EXISTS ix_writeups_status ON writeups (status)",
        "CREATE INDEX IF NOT EXISTS ix_writeups_youth_id ON writeups (youth_id)",
        "CREATE INDEX IF NOT EXISTS ix_youth_case_manager_id ON youth (case_manager_id)",
        "CREATE INDEX IF NOT EXISTS ix_youth_jsw_id ON youth (jsw_id)",
        "CREATE INDEX IF NOT EXISTS ix_youth_therapist_id ON youth (therapist_id)",
    ]
    for stmt in index_statements:
        op.execute(sa.text(stmt))


def downgrade() -> None:
    """Downgrade schema."""
    with op.batch_alter_table('users', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_users_id'))
        batch_op.drop_index(batch_op.f('ix_users_email'))

    op.drop_table('users')
