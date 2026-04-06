#!/bin/bash

# Backend Development Helper
# Shows all available development scripts and commands

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

echo -e "${BLUE}╔════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║  Backend Development Helper Menu      ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════╝${NC}"
echo ""

echo -e "${CYAN}📦 Scaffolding Scripts:${NC}"
echo -e "  ${GREEN}./create_endpoint.sh${NC}     - Create a new API endpoint with routes & schemas"
echo -e "  ${GREEN}./create_model.sh${NC}        - Create a new database model & migration"
echo ""

echo -e "${CYAN}🗄️  Database Migrations:${NC}"
echo -e "  ${GREEN}./migrate.sh status${NC}      - Check migration status"
echo -e "  ${GREEN}./migrate.sh upgrade${NC}     - Apply pending migrations"
echo -e "  ${GREEN}./migrate.sh create${NC}      - Create new migration (after model changes)"
echo -e "  ${GREEN}./migrate.sh history${NC}     - View migration history"
echo -e "  ${GREEN}./migrate.sh downgrade${NC}   - Rollback last migration"
echo ""

echo -e "${CYAN}🚀 Server Commands:${NC}"
echo -e "  ${GREEN}./start_backend.sh${NC}"
echo -e "    → Start development server with automatic backup"
echo ""
echo -e "  ${GREEN}source venv/bin/activate && uvicorn app.main:app --reload${NC}"
echo -e "    → Start development server without backup"
echo ""
echo -e "  ${GREEN}source venv/bin/activate && uvicorn app.main:app --host 0.0.0.0 --port 8000${NC}"
echo -e "    → Start production server"
echo ""

echo -e "${CYAN}💾 Data Backup:${NC}"
echo -e "  ${GREEN}./backup_data.sh${NC}"
echo -e "    → Manually backup data folder"
echo ""
echo -e "  ${GREEN}ls -lht ../data_backups${NC}"
echo -e "    → View available backups (newest first)"
echo ""

echo -e "${CYAN}🧪 Testing & Development:${NC}"
echo -e "  ${GREEN}source venv/bin/activate${NC}"
echo -e "    → Activate virtual environment"
echo ""
echo -e "  ${GREEN}pip install -r requirements.txt${NC}"
echo -e "    → Install/update dependencies"
echo ""
echo -e "  ${GREEN}python -m pytest${NC}"
echo -e "    → Run tests (if test suite exists)"
echo ""

echo -e "${CYAN}📚 API Documentation:${NC}"
echo -e "  ${GREEN}http://localhost:8000/docs${NC}"
echo -e "    → Interactive API docs (Swagger UI)"
echo ""
echo -e "  ${GREEN}http://localhost:8000/redoc${NC}"
echo -e "    → Alternative API docs (ReDoc)"
echo ""

echo -e "${CYAN}🔍 Database Tools:${NC}"
echo -e "  ${GREEN}sqlite3 ../data/cm_dashboard.db${NC}"
echo -e "    → Open database in SQLite CLI"
echo ""
echo -e "  ${GREEN}sqlite3 ../data/cm_dashboard.db '.schema'${NC}"
echo -e "    → View database schema"
echo ""
echo -e "  ${GREEN}sqlite3 ../data/cm_dashboard.db 'SELECT * FROM tablename;'${NC}"
echo -e "    → Query a table"
echo ""

echo -e "${CYAN}📁 Project Structure:${NC}"
echo -e "  app/"
echo -e "  ├── models.py          - SQLAlchemy models"
echo -e "  ├── routes/            - API endpoints"
echo -e "  ├── schemas/           - Pydantic schemas"
echo -e "  ├── services/          - Business logic"
echo -e "  ├── utils/             - Utility functions"
echo -e "  └── main.py            - FastAPI application"
echo ""

echo -e "${CYAN}💡 Quick Tips:${NC}"
echo -e "  • After creating models, always generate a migration"
echo -e "  • Review auto-generated migrations before applying"
echo -e "  • Use schemas for request/response validation"
echo -e "  • Keep business logic in services, not routes"
echo ""

# Show quick status
echo -e "${YELLOW}Current Status:${NC}"
source venv/bin/activate 2>/dev/null
if alembic current -q 2>/dev/null | grep -q "head"; then
    echo -e "  ✅ Database migrations: ${GREEN}up to date${NC}"
else
    echo -e "  ⚠️  Database migrations: ${YELLOW}pending updates${NC}"
fi

if lsof -ti:8000 >/dev/null 2>&1; then
    echo -e "  ✅ Backend server: ${GREEN}running on port 8000${NC}"
else
    echo -e "  ⭕ Backend server: ${YELLOW}not running${NC}"
fi

echo ""
echo -e "${BLUE}For more details, see: ../readme/backend/${NC}"
