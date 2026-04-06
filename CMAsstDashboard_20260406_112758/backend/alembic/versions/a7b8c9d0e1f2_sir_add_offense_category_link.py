"""sir add offense category link

Revision ID: a7b8c9d0e1f2
Revises: 1663c417a580
Create Date: 2026-04-06 10:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a7b8c9d0e1f2'
down_revision: Union[str, None] = '1663c417a580'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    # Step 1: Add offense_category_id if it doesn't already exist (idempotent)
    result = conn.execute(sa.text("PRAGMA table_info(sirs)"))
    columns = [row[1] for row in result.fetchall()]
    if 'offense_category_id' not in columns:
        op.add_column('sirs', sa.Column('offense_category_id', sa.Integer(), nullable=True))

    # Step 2: Migrate existing data
    categories = conn.execute(
        sa.text("SELECT id, category_name FROM offense_categories WHERE category_type = 'Major Offense SIR' AND is_active = 1")
    ).fetchall()

    if categories:
        default_cat_id = categories[0][0]

        # Try to match existing SIRs by title
        for cat_id, cat_name in categories:
            conn.execute(
                sa.text("UPDATE sirs SET offense_category_id = :cat_id WHERE title = :cat_name AND offense_category_id IS NULL"),
                {"cat_id": cat_id, "cat_name": cat_name},
            )
            short_name = cat_name.replace("SIR - ", "")
            conn.execute(
                sa.text("UPDATE sirs SET offense_category_id = :cat_id WHERE title LIKE :pattern AND offense_category_id IS NULL"),
                {"cat_id": cat_id, "pattern": f"%{short_name}%"},
            )

        # Set remaining unmatched SIRs to the default category
        conn.execute(
            sa.text("UPDATE sirs SET offense_category_id = :default_id WHERE offense_category_id IS NULL"),
            {"default_id": default_cat_id},
        )

    # Step 3: Single batch to finalize schema — make non-nullable, add FK/index, drop severity
    with op.batch_alter_table('sirs', schema=None) as batch_op:
        batch_op.alter_column('offense_category_id', nullable=False)
        batch_op.create_index('ix_sirs_offense_category_id', ['offense_category_id'])
        batch_op.create_foreign_key(
            'fk_sirs_offense_category_id',
            'offense_categories',
            ['offense_category_id'],
            ['id'],
        )
        batch_op.alter_column('title', nullable=True)
        batch_op.drop_index('ix_sirs_severity')
        batch_op.drop_column('severity')


def downgrade() -> None:
    with op.batch_alter_table('sirs', schema=None) as batch_op:
        batch_op.add_column(sa.Column('severity', sa.String(), nullable=True))
        batch_op.alter_column('title', nullable=False)
        batch_op.drop_constraint('fk_sirs_offense_category_id', type_='foreignkey')
        batch_op.drop_index('ix_sirs_offense_category_id')
        batch_op.drop_column('offense_category_id')
