# Database Migrations with Alembic

This project now uses Alembic for database migrations, making it production-ready with proper schema version control.

## Overview

The database schema is managed through Alembic migrations, which allows you to:
- Track database schema changes over time
- Apply schema updates without losing data
- Roll back changes if needed
- Work with multiple environments (dev, staging, production)

## Initial Setup (Already Completed)

The project has been configured with:
- ✅ Alembic installed and initialized
- ✅ Initial migration created from existing schema
- ✅ Database stamped with current version
- ✅ Existing data preserved

## Common Migration Commands

All commands should be run from the `backend` directory with the virtual environment activated:

```bash
cd backend
source venv/bin/activate
```

### Check Current Migration Status

```bash
alembic current
```

Shows the current revision your database is at.

### View Migration History

```bash
alembic history --verbose
```

Shows all available migrations.

### Apply Migrations

```bash
alembic upgrade head
```

Applies all pending migrations to bring the database up to date.

### Create a New Migration

After making changes to models in `app/models.py`:

```bash
alembic revision --autogenerate -m "description_of_changes"
```

This will:
1. Compare your models to the current database schema
2. Generate a migration file with the detected changes
3. Save it in `alembic/versions/`

**Important**: Always review the auto-generated migration before applying it!

### Apply Specific Migration

```bash
alembic upgrade <revision_id>
```

### Rollback Migration

```bash
alembic downgrade -1  # Go back one migration
alembic downgrade <revision_id>  # Go back to specific revision
```

## Workflow for Schema Changes

1. **Modify Models**: Edit `app/models.py` to add/modify/remove fields or tables

2. **Generate Migration**:
   ```bash
   alembic revision --autogenerate -m "add_user_status_field"
   ```

3. **Review Migration**: Open the generated file in `alembic/versions/` and verify the changes

4. **Apply Migration**:
   ```bash
   alembic upgrade head
   ```

5. **Commit**: Commit both the model changes and migration file to version control

## Migration Files

Migration files are stored in: `backend/alembic/versions/`

Each file contains:
- `upgrade()`: SQL operations to apply the migration
- `downgrade()`: SQL operations to reverse the migration
- Revision ID and metadata

## Production Deployment

When deploying to production:

1. **Backup Database**:
   ```bash
   cp data/cm_dashboard.db data/cm_dashboard.db.backup
   ```

2. **Apply Migrations**:
   ```bash
   cd backend
   source venv/bin/activate
   alembic upgrade head
   ```

3. **Start Application**: The app will now use the updated schema

## Database Configuration

The database URL is configured in `app/database.py` and can be overridden with the `DATABASE_URL` environment variable.

Current setup:
- Default: SQLite at `data/cm_dashboard.db`
- Can be changed to PostgreSQL for production by setting `DATABASE_URL`

## Troubleshooting

### "Can't locate revision identified by X"

The database's migration tracking is out of sync. Check:
```bash
alembic current
alembic history
```

### `alembic check` reports differences (EXPECTED for baseline migration)

When you run `alembic check`, you may see messages about differences in indexes or nullable constraints on primary key columns. This is **expected behavior** when adopting Alembic on an existing database.

**Why this happens:**
- The baseline migration is a snapshot of the existing database
- SQLite and SQLAlchemy may represent certain constraints differently  - Primary key indexes are implicit in SQLite but explicit in the models

**This is safe and will not affect:**
- ✅ Your existing data
- ✅ Application functionality
- ✅ Future migrations (they will work correctly)

To verify everything is working:
```bash
alembic current  # Should show you're at the head revision
```

### Migration conflicts

If you have multiple developers creating migrations, you may need to merge migration branches:
```bash
alembic merge -m "merge description" <rev1> <rev2>
```

### Reset migration history (DESTRUCTIVE)

Only use this in development if migrations are completely broken:
```bash
# Backup your database first!
alembic stamp head  # Mark current schema as up-to-date
```

## Example: Adding a New Field

Let's say you want to add an `email_verified` field to users:

1. Edit `app/models.py`:
   ```python
   class User(Base):
       # ... existing fields ...
       email_verified = Column(Boolean, default=False)
   ```

2. Generate migration:
   ```bash
   alembic revision --autogenerate -m "add_email_verified_to_users"
   ```

3. Review the generated file in `alembic/versions/`

4. Apply it:
   ```bash
   alembic upgrade head
   ```

## Benefits of This Approach

- ✅ **No Data Loss**: Migrations preserve existing data
- ✅ **Version Control**: All schema changes are tracked in Git
- ✅ **Reproducible**: Same migrations work in dev, staging, and production
- ✅ **Rollback Support**: Can undo bad migrations
- ✅ **Team Collaboration**: Multiple developers can work on schema changes
- ✅ **Production Ready**: Industry standard for Python database migrations

## Additional Resources

- [Alembic Documentation](https://alembic.sqlalchemy.org/)
- [SQLAlchemy Documentation](https://docs.sqlalchemy.org/)
