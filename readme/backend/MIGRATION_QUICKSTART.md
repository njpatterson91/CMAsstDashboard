# Quick Start: Database Migrations

## Your Database Has Been Successfully Migrated! ✅

The FastAPI backend now uses Alembic for database migrations, making it production-ready.

**Important**: Your existing database (`data/cm_dashboard.db`) and all data have been preserved!

## What Changed?

1. **Alembic installed** - Professional database migration tool
2. **Initial migration created** - Captures your current schema
3. **Database stamped** - Marked as up-to-date
4. **Helper scripts added** - Easy-to-use migration commands

## Quick Commands

### Check Migration Status
```bash
cd backend
./migrate.sh status
```

### Apply Migrations (when there are updates)
```bash
cd backend
./migrate.sh upgrade
```

### Create New Migration (after changing models)
```bash
cd backend
./migrate.sh create
```

## Starting the Application

Nothing changes in how you start the app! Just run as before:

```bash
cd backend
source venv/bin/activate
uvicorn app.main:app --reload
```

Or from the project root:
```bash
./run.sh
```

## When You Need to Make Schema Changes

1. **Edit models**: Modify `backend/app/models.py`
2. **Create migration**: Run `./migrate.sh create`
3. **Review migration**: Check the generated file in `alembic/versions/`
4. **Apply migration**: Run `./migrate.sh upgrade`

## Example: Adding a New Field

Let's say you want to add a `middle_name` field to the `Youth` model:

```python
# In backend/app/models.py
class Youth(Base):
    # ... existing fields ...
    first_name = Column(String, nullable=False)
    middle_name = Column(String, nullable=True)  # NEW FIELD
    last_name = Column(String, nullable=False)
    # ... rest of fields ...
```

Then create and apply the migration:

```bash
cd backend
./migrate.sh create
# Enter: "add_middle_name_to_youth"
./migrate.sh upgrade
```

Done! The field is added without losing any data.

## Files Added

- `backend/alembic/` - Migration configuration and version files
- `backend/alembic.ini` - Alembic configuration
- `backend/migrate.sh` - Helper script for common commands ⭐
- `backend/README_MIGRATIONS.md` - Detailed documentation

## Need Help?

See `backend/README_MIGRATIONS.md` for complete documentation and troubleshooting.

## Production Deployment Checklist

When deploying updates:

1. ✅ Backup database: `cp data/cm_dashboard.db data/cm_dashboard.db.backup`
2. ✅ Pull latest code with migrations
3. ✅ Apply migrations: `./migrate.sh upgrade`
4. ✅ Restart application

## Benefits You Now Have

- ✅ **Version Control for Database** - All schema changes tracked in Git
- ✅ **Safe Updates** - Migrations tested before applying to production
- ✅ **Rollback Support** - Can undo changes if needed
- ✅ **Team Collaboration** - Multiple devs can work on schema
- ✅ **Data Preservation** - No more data loss from schema changes
- ✅ **Production Ready** - Industry standard approach
