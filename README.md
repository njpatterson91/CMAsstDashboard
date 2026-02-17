# CM Assistant Dashboard

A comprehensive Streamlit-based dashboard for case managers to track and manage various operations including youth records, staff assignments, incidents, visitation, and more.

## Features

The dashboard includes modules for:

- **👥 Youth Tracking** - Manage and track youth records and information
- **👔 Staff Management** - Track staff assignments, schedules, and performance
- **📝 Writeups** - Document and manage youth behavior incidents
- **👨‍👩‍👧 Visitation Log** - Track youth visits and visitor information
- **🛏️ Dorm & Room Assignment** - Daily management of room assignments
- **⚠️ Significant Incident Reports (SIRs)** - Manage significant incidents
- **🔍 Youth Audit Tool** - Per-youth audit and compliance tracking

## Project Structure

```
CMAsstDashboard/
├── app.py                 # Main Streamlit application
├── requirements.txt       # Python dependencies
├── .gitignore            # Git ignore file
├── README.md             # This file
├── pages/                # Streamlit multi-page app directory
│   ├── 1_Youth_Tracking.py
│   ├── 2_Staff_Management.py
│   ├── 3_Writeups.py
│   ├── 4_Visitation_Log.py
│   ├── 5_Dorm_Room_Assignment.py
│   ├── 6_SIRs.py
│   └── 7_Youth_Audit_Tool.py
├── utils/                # Utility modules
│   ├── __init__.py
│   └── database.py       # Database utilities and initialization
└── data/                 # Data storage directory
    └── dashboard.db      # SQLite database (created at runtime)
```

## Installation

1. Clone or download this repository
2. Navigate to the project directory:
   ```bash
   cd CMAsstDashboard
   ```
3. Create a virtual environment (optional but recommended):
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```
4. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

## Running the Application

Start the Streamlit app:

```bash
streamlit run app.py
```

The dashboard will open in your browser at `http://localhost:8501`

## Development Status

All modules are currently in development phase (🔄). The scaffolding is in place, and features will be implemented based on requirements.

## Database

The application uses SQLite for data storage. The database is automatically initialized on first run with the following tables:
- `youth` - Youth records
- `staff` - Staff information
- `writeups` - Behavior incident writeups
- `visitation` - Visit logs
- `room_assignment` - Dorm and room assignments
- `sirs` - Significant incident reports

## Requirements

- Python 3.8+
- Streamlit 1.28.1
- Pandas 2.1.3
- NumPy 1.26.2

See `requirements.txt` for full list of dependencies.

## Notes

- This is a scaffolded version ready for feature development
- Each page is independent and can be developed in parallel
- Database schema is pre-configured based on planned features

## Future Enhancements

- User authentication and authorization
- Data export/import functionality
- Advanced reporting and analytics
- Integration with external systems
- Mobile-responsive UI improvements

---

**Version:** 0.1.0  
**Last Updated:** 2026-02-14
