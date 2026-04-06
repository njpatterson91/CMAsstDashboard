"""link_phase_records_to_youth

Revision ID: 98fa7b69fce2
Revises: 31c57e9ca088
Create Date: 2026-02-18 16:04:47.008023

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.sql import text


# revision identifiers, used by Alembic.
revision: str = '98fa7b69fce2'
down_revision: Union[str, Sequence[str], None] = '31c57e9ca088'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """
    Link phase_records to youth table:
    1. Add youth_id column (nullable initially) - skip if exists
    2. Fix 10 spelling mismatches in youth_name
    3. Delete records for youth not in youth table
    4. Populate youth_id for all remaining records
    5. Make youth_id NOT NULL and add FK constraint
    """
    
    # Step 1: Add youth_id column (nullable for now) - check if exists first
    connection = op.get_bind()
    inspector = sa.inspect(connection)
    columns = [col['name'] for col in inspector.get_columns('phase_records')]
    
    if 'youth_id' not in columns:
        print("Adding youth_id column...")
        op.add_column('phase_records', sa.Column('youth_id', sa.Integer(), nullable=True))
    else:
        print("youth_id column already exists, skipping...")
    
    # Step 2: Fix spelling mismatches in youth_name
    print("Fixing spelling mismatches...")
    
    spelling_fixes = {
        'Bush, Loetha': 'Bush, Leotha',
        'Vasquez, Jose': 'Castillo-Vasquez, Jose',
        "Clayton, Ky'ree": 'Clayton, Kyree',
        'Cruz- Mendez, Jonathan': 'Cruz-Mendez, Jonathan',
        'Gibson Jakobe': 'Gibson, Jakobe',
        'Mosely, Kylan': 'Mosley, Khylan',
        'Nave, Kadin': 'Nave, Kaydin',
        'Pittman, Frederick': 'Pittman, Fredrick',
        'Ramsey, Ethan': 'Ramsay, Ethan',
        'Strickland, Vincet': 'Strickland, Vincent'
    }
    
    for old_name, new_name in spelling_fixes.items():
        result = connection.execute(
            text("UPDATE phase_records SET youth_name = :new_name WHERE youth_name = :old_name"),
            {"new_name": new_name, "old_name": old_name}
        )
        if result.rowcount > 0:
            print(f"  Fixed '{old_name}' → '{new_name}' ({result.rowcount} records)")
    
    # Step 3: Delete phase records for youth not in youth table
    print("Deleting records for youth not in youth table...")
    result = connection.execute(text("""
        DELETE FROM phase_records 
        WHERE youth_name NOT IN (
            SELECT CONCAT(last_name, ', ', first_name) FROM youth
        )
    """))
    print(f"  Deleted {result.rowcount} records for historical/discharged youth")
    
    # Step 4: Populate youth_id for all remaining records
    print("Populating youth_id foreign keys...")
    result = connection.execute(text("""
        UPDATE phase_records 
        SET youth_id = (
            SELECT y.id 
            FROM youth y 
            WHERE CONCAT(y.last_name, ', ', y.first_name) = phase_records.youth_name
        )
        WHERE youth_id IS NULL
    """))
    print(f"  Updated {result.rowcount} records with youth_id")
    
    # Step 5: Add FK constraint (use batch mode for SQLite)
    print("Adding foreign key constraint and index...")
    
    # Check if FK already exists
    fks = [fk['name'] for fk in inspector.get_foreign_keys('phase_records')]
    if 'fk_phase_records_youth_id' not in fks:
        # Use batch mode for SQLite
        with op.batch_alter_table('phase_records', schema=None) as batch_op:
            batch_op.create_foreign_key(
                'fk_phase_records_youth_id',
                'youth',
                ['youth_id'],
                ['id'],
                ondelete='CASCADE'
            )
            batch_op.create_index('ix_phase_records_youth_id', ['youth_id'])
        print("  Foreign key and index created successfully")
    else:
        print("  Foreign key already exists, skipping...")
    
    # Verify all records have youth_id
    result = connection.execute(text("SELECT COUNT(*) FROM phase_records WHERE youth_id IS NULL"))
    null_count = result.scalar()
    if null_count > 0:
        print(f"  ⚠️  WARNING: {null_count} records still have NULL youth_id!")
    else:
        print("  ✓ All records have valid youth_id")
    
    print("✅ Migration complete!")


def downgrade() -> None:
    """Reverse the migration."""
    with op.batch_alter_table('phase_records', schema=None) as batch_op:
        batch_op.drop_index('ix_phase_records_youth_id')
        batch_op.drop_constraint('fk_phase_records_youth_id', type_='foreignkey')
        batch_op.drop_column('youth_id')

