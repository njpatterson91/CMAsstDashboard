# Backend Helper Scripts

Quick reference for backend development scripts.

## 🚀 Quick Start

Run the dev helper to see all available commands:
```bash
cd backend
./dev.sh
```

## 📦 Scaffolding Scripts

### Create New Endpoint
```bash
./create_endpoint.sh
```

**Interactive prompts:**
- Resource name (e.g., "document", "report")
- HTTP methods to include (GET, POST, PUT, DELETE)
- Whether to use a database model

**Creates:**
- `app/routes/{resource}.py` - Route handlers with CRUD operations
- `app/schemas/{resource}.py` - Pydantic schemas (Create, Update, Response)

**Example:**
```bash
$ ./create_endpoint.sh
Resource name: document
Include GET all? (y/n): y
Include GET by ID? (y/n): y
Include POST (create)? (y/n): y
Include PUT (update)? (y/n): y
Include DELETE? (y/n): y
Will this use a database model? (y/n): y
Model class name: Document
```

**Output:**
- ✅ `app/routes/document.py` created with full CRUD
- ✅ `app/schemas/document.py` created with schemas
- 📝 Instructions to add router to `main.py`

**Next steps:**
1. Add router to `app/main.py`:
   ```python
   from app.routes import document
   app.include_router(document.router, prefix="/api/documents", tags=["documents"])
   ```
2. Customize schemas and business logic
3. Test at http://localhost:8000/docs

### Create New Model
```bash
./create_model.sh
```

**Interactive prompts:**
- Model name (CamelCase)
- Table name
- Fields with types and nullable flags
- Foreign key relationships

**Creates:**
- Adds model to `app/models.py`
- Generates Alembic migration automatically

**Example:**
```bash
$ ./create_model.sh
Model name: Document
Table name: documents
Field: title:String:no
Field: content:Text:yes
Field: published:Boolean:yes
Field: user_id:Integer:yes
Field: (press enter)
Add Foreign Key relationships? (y/n): y
Relationship: user_id:User:CASCADE
```

**Next steps:**
1. Review migration in `alembic/versions/`
2. Apply migration: `./migrate.sh upgrade`
3. Create endpoint: `./create_endpoint.sh`

## 🗄️ Database Management

### Migration Helper Script
```bash
./migrate.sh [command]
```

**Commands:**
- `status` - Show current migration status
- `upgrade` - Apply all pending migrations
- `downgrade` - Rollback last migration
- `history` - Show migration history
- `create` - Create new migration (interactive)

**Examples:**
```bash
# Check what migrations are pending
./migrate.sh status

# Apply all migrations
./migrate.sh upgrade

# Create new migration after model changes
./migrate.sh create
# Enter: "add_published_field_to_documents"

# Rollback last migration
./migrate.sh downgrade
```

### Direct Alembic Commands
```bash
source venv/bin/activate

# Generate migration from model changes
alembic revision --autogenerate -m "description"

# Apply migrations
alembic upgrade head

# Rollback one migration
alembic downgrade -1

# Show current version
alembic current

# Show migration history
alembic history --verbose
```

## 🚀 Running the Server

### Development (with auto-reload)
```bash
cd backend
source venv/bin/activate
uvicorn app.main:app --reload
```

Access:
- API: http://localhost:8000
- Docs: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

### Production
```bash
cd backend
source venv/bin/activate
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

### Using the root run script
```bash
# From project root
./run.sh
```
This starts both backend and frontend automatically.

## 🔍 Database Tools

### SQLite CLI
```bash
# Open database
sqlite3 data/cm_dashboard.db

# Show all tables
.tables

# Show schema
.schema tablename

# Query data
SELECT * FROM youth LIMIT 10;

# Exit
.quit
```

### One-line queries
```bash
# Count records
sqlite3 data/cm_dashboard.db "SELECT COUNT(*) FROM youth;"

# View schema
sqlite3 data/cm_dashboard.db ".schema youth"

# Export to CSV
sqlite3 -header -csv data/cm_dashboard.db "SELECT * FROM youth;" > youth.csv
```

## 📚 Development Workflow

### Adding a New Feature

1. **Create database model** (if needed):
   ```bash
   ./create_model.sh
   ```

2. **Apply migration**:
   ```bash
   ./migrate.sh upgrade
   ```

3. **Create endpoint**:
   ```bash
   ./create_endpoint.sh
   ```

4. **Add router to main.py**:
   ```python
   from app.routes import myfeature
   app.include_router(myfeature.router, prefix="/api/myfeatures", tags=["myfeatures"])
   ```

5. **Test**:
   - Visit http://localhost:8000/docs
   - Try out the new endpoints

### Modifying Existing Models

1. **Edit model** in `app/models.py`

2. **Create migration**:
   ```bash
   ./migrate.sh create
   # Enter description like "add_status_to_documents"
   ```

3. **Review migration** in `alembic/versions/`

4. **Apply migration**:
   ```bash
   ./migrate.sh upgrade
   ```

5. **Update schemas** in `app/schemas/` if needed

6. **Update routes** in `app/routes/` if needed

## 🧪 Testing

### Manual Testing
- Use Swagger UI: http://localhost:8000/docs
- Use curl or Postman
- Check database directly with sqlite3

### Automated Testing (if implemented)
```bash
source venv/bin/activate
python -m pytest
```

## 🛠️ Troubleshooting

### Migration Issues

**Error: "Can't locate revision"**
```bash
# Check current status
./migrate.sh status

# View history
./migrate.sh history
```

**Database out of sync**
```bash
# Backup first!
cp ../data/cm_dashboard.db ../data/cm_dashboard.db.backup

# Reset to current state (CAREFUL!)
alembic stamp head
```

### Server Issues

**Port already in use**
```bash
# Find process using port 8000
lsof -ti:8000

# Kill it
kill $(lsof -ti:8000)
```

**Import errors**
```bash
# Reinstall dependencies
source venv/bin/activate
pip install -r requirements.txt
```

### Database Issues

**Locked database**
```bash
# Close all connections
# Check if server is running
lsof ../data/cm_dashboard.db

# Kill processes if needed
```

## 📁 Project Structure

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py              # FastAPI app
│   ├── database.py          # Database connection
│   ├── models.py            # SQLAlchemy models
│   ├── routes/              # API endpoints
│   │   ├── __init__.py
│   │   ├── youth.py
│   │   ├── staff.py
│   │   └── ...
│   ├── schemas/             # Pydantic schemas
│   │   ├── __init__.py
│   │   ├── youth.py
│   │   └── ...
│   ├── services/            # Business logic
│   └── utils/               # Utilities
├── alembic/                 # Database migrations
│   ├── versions/            # Migration files
│   └── env.py
├── venv/                    # Virtual environment
├── alembic.ini              # Alembic config
├── requirements.txt         # Python dependencies
├── create_endpoint.sh       # Scaffold new endpoint ⭐
├── create_model.sh          # Scaffold new model ⭐
├── migrate.sh              # Migration helper ⭐
└── dev.sh                  # Dev menu ⭐
```

## 💡 Tips & Best Practices

1. **Always backup before migrations**
   ```bash
   cp ../data/cm_dashboard.db ../data/cm_dashboard.db.backup
   ```

2. **Review auto-generated migrations**
   - Alembic isn't perfect
   - Check the generated migration before applying

3. **Use meaningful migration names**
   - ✅ "add_status_field_to_documents"
   - ❌ "update_model"

4. **Keep routes thin**
   - Put business logic in services
   - Routes should just validate and delegate

5. **Use Pydantic schemas**
   - Separate Create/Update/Response schemas
   - Validates data automatically

6. **Test with Swagger UI**
   - http://localhost:8000/docs
   - Interactive testing before frontend integration

7. **Commit migrations with code**
   - Migration files belong in version control
   - Team members need them to sync database

## 🔗 Related Documentation

- [Migration Documentation](../readme/backend/README_MIGRATIONS.md)
- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [Alembic Documentation](https://alembic.sqlalchemy.org/)
- [SQLAlchemy Documentation](https://docs.sqlalchemy.org/)

## Need Help?

Run `./dev.sh` to see the quick reference menu anytime!
