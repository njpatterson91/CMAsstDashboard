# CM Assistant Dashboard

A comprehensive case management system for tracking and managing youth records, staff assignments, incidents, visitation, and more. Built with FastAPI backend and React TypeScript frontend.

## Features

The dashboard includes modules for:

- **👥 Youth Tracking** - Manage and track youth records and information
- **👔 Staff Management** - Track staff assignments, schedules, and performance
- **📝 Writeups** - Document and manage youth behavior incidents
- **👨‍👩‍👧 Visitation Log** - Track youth visits and visitor information
- **🛏️ Dorm & Room Assignment** - Daily management of room assignments
- **⚠️ Significant Incident Reports (SIRs)** - Manage significant incidents
- **📊 Phase Timeline** - Track youth progress through weekly Phase Sheet data with visualizations

## Project Structure

```
CMAsstDashboard/
├── backend/              # FastAPI backend
│   ├── app/             # Application code
│   │   ├── models/      # SQLAlchemy models
│   │   ├── routes/      # API endpoints
│   │   ├── schemas/     # Pydantic schemas
│   │   ├── services/    # Business logic
│   │   └── utils/       # Utility functions (PDF generation, etc.)
│   ├── alembic/         # Database migrations
│   ├── requirements.txt # Python dependencies
│   └── dev.sh          # Development server script
├── frontend/            # React TypeScript frontend
│   ├── src/
│   │   ├── components/  # React components
│   │   ├── pages/       # Page components
│   │   ├── services/    # API services
│   │   └── types/       # TypeScript types
│   └── package.json
├── data/                # Data storage
│   ├── photos/
│   ├── temp_pdfs/
│   └── writeup_pdfs/
├── readme/              # Documentation
└── README.md            # This file
```

## Installation

### Quick Start

The easiest way to run the full application:

```bash
./run.sh
```

This script will:
1. Start the FastAPI backend on port 8000
2. Start the React frontend on port 5173

### Manual Setup

**Backend:**
```bash
cd backend
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
./dev.sh  # or: uvicorn app.main:app --reload --port 8000
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

## Running the Application

### Full Stack
```bash
./run.sh
```
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs
- Frontend: http://localhost:5173

### Individual Components

**Backend only:**
```bash
cd backend && ./dev.sh
```

**Frontend only:**
```bash
cd frontend && npm run dev
```

## Development Status

The application is actively being developed with the following status:
- ✅ Backend API (FastAPI) - Operational
- ✅ Database (PostgreSQL/SQLite) - Configured with Alembic migrations
- ✅ Frontend (React + TypeScript) - Operational
- ✅ Phase Timeline - Integrated into main app with file upload and visualization
- 🔄 Additional features in development

## Database

The application uses SQLAlchemy ORM with Alembic for migrations. Database tables include:
- `youth` - Youth records and information
- `staff` - Staff information and assignments
- `writeups` - Behavior incident documentation
- `visitation` - Visit logs and visitor information
- `room_assignment` - Dorm and room assignments
- `sirs` - Significant incident reports
- `notes` - General notes and documentation

**Database Migrations:**
```bash
cd backend
./migrate.sh "Description of changes"
```

## Phase Timeline

Integrated feature for tracking youth progress through weekly Phase Sheets.

**Features:**
- Upload multiple weekly Excel files
- Parse Staff Secure and Hardware Secure tabs
- Visualize weekly points and running totals with interactive charts
- Filter by individual youth and security type
- Export timeline data to Excel

**How to Use:**
1. Navigate to "Phase Timeline" in the app sidebar
2. Upload one or more Phase Sheet `.xlsx` files
3. Select a youth from the dropdown
4. View charts and timeline data
5. Export processed data as needed

**Excel File Requirements:**
- Must contain "Staff Secure" or "Hardware Secure" sheets
- Cell B1 should have date range: `MM/DD/YY - MM/DD/YY`
- Row 2 contains column headers
- Data starts in row 3

## Requirements

**Backend:**
- Python 3.8+
- FastAPI 0.104+
- SQLAlchemy 2.0+
- pandas 2.0+ (for Phase Timeline)
- openpyxl 3.1+ (for Excel parsing)
- See `backend/requirements.txt` for full list

**Frontend:**
- Node.js 16+
- React 18+
- TypeScript 5+
- Chart.js 4+ (for Phase Timeline visualizations)
- See `frontend/package.json` for full list

## Documentation

Comprehensive documentation is available in the `readme/` directory:
- [Backend Status](readme/BACKEND_STATUS.md)
- [Migration Guide](readme/backend/MIGRATION_QUICKSTART.md)
- [Project Status](readme/project-docs/PROJECT_STATUS.md)
- [Setup Guide](readme/project-docs/SETUP.md)

## API Documentation

Interactive API documentation is available when running the backend:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Notes

- Backend uses JWT authentication for secure API access
- PDF generation available for writeups, visitation reports, and dorm assignments
- Phase Timeline fully integrated into the main application
- Database migrations managed through Alembic

## Future Enhancements

- Persistent storage of Phase Timeline data in database
- Advanced reporting and analytics
- Real-time notifications and alerts
- Mobile app development
- Enhanced PDF customization options

---

**Version:** 1.0.0  
**Last Updated:** 2026-02-17
