# Backend - FastAPI + Alembic

Case Manager Assistant Dashboard backend API.

## Quick Start

```bash
# See all available commands
./dev.sh

# Start development server
source venv/bin/activate
uvicorn app.main:app --reload
```

Access the API:
- **API**: http://localhost:8000
- **Interactive Docs**: http://localhost:8000/docs
- **Alternative Docs**: http://localhost:8000/redoc

## 🚀 Helper Scripts

### Development Menu
```bash
./dev.sh
```
Shows all available commands and current status.

### Create New Endpoint
```bash
./create_endpoint.sh
```
Interactive script to scaffold a new API endpoint with routes and schemas.

### Create New Model
```bash
./create_model.sh
```
Interactive script to create a database model and generate migration.

### Database Migrations
```bash
./migrate.sh status    # Check migration status
./migrate.sh upgrade   # Apply migrations
./migrate.sh create    # Create new migration
./migrate.sh history   # View history
```

## 📚 Documentation

- [Helper Scripts Guide](../readme/backend/HELPER_SCRIPTS.md) - Detailed guide for all scripts
- [Migration Guide](../readme/backend/README_MIGRATIONS.md) - Database migration documentation
- [Quick Start](../readme/backend/MIGRATION_QUICKSTART.md) - Quick migration reference

## 🏗️ Structure

```
app/
├── main.py           # FastAPI application
├── database.py       # Database connection
├── models.py         # SQLAlchemy models
├── routes/           # API endpoints
├── schemas/          # Pydantic request/response schemas
├── services/         # Business logic
└── utils/            # Utility functions

alembic/              # Database migrations
├── versions/         # Migration files
└── env.py           # Migration environment

*.sh                  # Helper scripts
requirements.txt      # Python dependencies
```

## 🔧 Common Tasks

### Adding a New Feature
1. Create model: `./create_model.sh`
2. Apply migration: `./migrate.sh upgrade`
3. Create endpoint: `./create_endpoint.sh`
4. Add router to `main.py`
5. Test at http://localhost:8000/docs

### Modifying Models
1. Edit `app/models.py`
2. Create migration: `./migrate.sh create`
3. Review migration file
4. Apply: `./migrate.sh upgrade`

### Running Tests
```bash
source venv/bin/activate
python -m pytest
```

## 🛠️ Technology Stack

- **FastAPI** - Modern Python web framework
- **SQLAlchemy** - ORM for database operations
- **Alembic** - Database migration tool
- **Pydantic** - Data validation using Python type hints
- **SQLite** - Database (can be changed to PostgreSQL for production)

## 📖 API Documentation

The API is fully documented with OpenAPI/Swagger:
- Visit http://localhost:8000/docs when the server is running
- Try out endpoints directly in the browser
- View request/response schemas

## Need Help?

Run `./dev.sh` for a quick reference menu, or check the [detailed documentation](../readme/backend/).
