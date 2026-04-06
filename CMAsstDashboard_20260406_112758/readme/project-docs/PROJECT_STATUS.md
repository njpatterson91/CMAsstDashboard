# CM Assistant Dashboard - Project Status

**Last Updated:** February 14, 2026  
**Version:** 0.1.0

---

## ✅ COMPLETED FEATURES

### Project Setup
- [x] Streamlit project scaffolding
- [x] Virtual environment & dependencies
- [x] Project structure (pages/, utils/, data/)
- [x] SQLite database initialization

### Youth Module
- [x] Database schema with all fields:
  - First Name, Last Name, Date of Birth, Date of Arrival
  - JSW (Juvenile Services Worker) - FK to jsw table
  - Case Manager - FK to staff table (position filter)
  - Therapist - FK to staff table (position filter)
  - Security Level (Low, Medium, High)
  - Photo path (with upload/update support)
- [x] Add new youth form with proper field ordering
- [x] View all youth in table format
- [x] Search/select individual youth
- [x] Edit youth information
- [x] Edit/update photos
- [x] Delete youth records
- [x] Dynamic staff/JSW dropdowns from database

### Staff Management Module
- [x] Staff table with fields:
  - First Name, Last Name, Position (required)
  - Phone, Email (optional)
- [x] JSW table with fields:
  - First Name, Last Name
  - Phone (required)
- [x] Add staff members with position filtering
- [x] Add JSW records
- [x] View all staff filtered by position
- [x] View all JSW
- [x] Edit staff information
- [x] Edit JSW information
- [x] Delete staff and JSW records

### Dorm & Room Configuration
- [x] Dorm structure defined:
  - Alpha: 4 pods (1-4) × 12 rooms = 48 capacity
  - Bravo: 4 pods (1-4) × 12 rooms = 48 capacity
  - Charlie: 2 pods (1-2) × 12 rooms = 24 capacity
  - Delta: 2 pods (1-2) × 12 rooms = 24 capacity
  - **Total: 144 rooms**
- [x] Dorm overview with capacity display
- [x] Detailed dorm layout with pod structure
- [x] Pod-level occupancy tracking
- [x] Dorm-level occupancy display
- [x] Cascading dropdown selectors (Dorm → Pod → Room)

---

## 🔄 IN PROGRESS / SCAFFOLDED

### Pages Created (UI Exists, Need Data Integration)
- [ ] Writeups page (3_Writeups.py) - database table created
- [ ] Visitation Log page (4_Visitation_Log.py) - database table created
- [ ] SIRs page (6_SIRs.py) - database table created
- [ ] Youth Audit Tool (7_Youth_Audit_Tool.py) - no database yet

### Partially Implemented Features
- [ ] Room Assignment - Dorm Overview done, assignment logic needs implementation
- [ ] Assignment viewing - placeholder only

---

## ❓ NEEDS CLARIFICATION / DECISION

### Writeups Module
- [ ] Severity levels? (Minor, Major, Critical?)
- [ ] Categories? (Behavior, Policy Violation, Attendance, Other?)
- [ ] Status tracking? (Open, In Progress, Closed, Followup?)
- [ ] Followup action tracking?

### Visitation Log
- [ ] Required visitor information (Name, Relationship, Phone, ID?)
- [ ] Approval workflow needed?
- [ ] Visitor restrictions/blacklist?
- [ ] Duration vs Purpose tracking?
- [ ] Notes/observations field?

### SIRs (Significant Incident Reports)
- [ ] Severity classification? (Minor, Serious, Critical, Emergency?)
- [ ] Incident categories? (Violence, Medical, Escape, Property, Self-Harm, Other?)
- [ ] Investigation/Resolution workflow?
- [ ] Timeline tracking? (Occurred time vs Reported time?)
- [ ] Involved parties tracking?

### Youth Audit Tool
- [ ] Audit checklist items? (Medical, Behavioral, Educational, Legal, Mental Health?)
- [ ] Frequency of audits? (Weekly, Monthly, Per-incident?)
- [ ] Who conducts audits? (Case Manager, Admin, Therapist?)
- [ ] Audit history/versioning?
- [ ] Action items tracking?

### Room Assignments
- [ ] Assignment history? (Track moves throughout facility?)
- [ ] Mid-day moves allowed/logged?
- [ ] Room occupancy limits? (Single vs Double?)
- [ ] Approval workflow?
- [ ] Assignment notes? (Behavioral, medical, safety reasons?)

### Dashboard & General
- [ ] User authentication and role-based access control?
- [ ] Admin settings/configuration page?
- [ ] Data export/import features?
- [ ] Bulk operations? (Import multiple youth, mass updates?)
- [ ] Reporting/print features?
- [ ] Audit logs? (Who changed what, when?)
- [ ] Data retention policies?

---

## 📋 TODO - PRIORITY ORDER

### High Priority (Core Functionality)
1. [ ] Complete Writeups module (database CRUD + UI)
2. [ ] Complete Visitation Log module
3. [ ] Complete Room Assignment (assign youth feature)
4. [ ] View current room assignments

### Medium Priority (Important Features)
5. [ ] Complete SIRs module
6. [ ] Dashboard main page improvements (real stats)
7. [ ] Room Assignment history view

### Lower Priority (Enhancement Features)
8. [ ] Youth Audit Tool implementation
9. [ ] User authentication
10. [ ] Reporting features
11. [ ] Data export/import

---

## 📁 PROJECT STRUCTURE

```
CMAsstDashboard/
├── app.py                           # Main dashboard home page
├── requirements.txt                 # Dependencies
├── README.md                        # Project documentation
├── PROJECT_STATUS.md                # This file
├── pages/
│   ├── 1_Youth_Tracking.py         # ✅ Complete
│   ├── 2_Staff_Management.py       # ✅ Complete
│   ├── 3_Writeups.py               # 🔄 Scaffolded
│   ├── 4_Visitation_Log.py         # 🔄 Scaffolded
│   ├── 5_Dorm_Room_Assignment.py   # 🔄 Partial
│   ├── 6_SIRs.py                   # 🔄 Scaffolded
│   └── 7_Youth_Audit_Tool.py       # 🔄 Scaffolded
├── utils/
│   ├── __init__.py
│   ├── database.py                 # ✅ All CRUD operations
│   └── dorm_config.py              # ✅ Dorm structure
└── data/
    ├── dashboard.db                # SQLite database
    └── photos/                     # Youth photos
```

---

## 🔧 Database Summary

### Tables Created
- `youth` - Core youth records with foreign keys to staff/jsw
- `staff` - Staff members with position field
- `jsw` - Juvenile Services Workers
- `writeups` - Behavior incident writeups
- `visitation` - Visit logs
- `room_assignment` - Current and historical room assignments
- `sirs` - Significant incident reports

### Available CRUD Functions
#### Youth Operations
- `add_youth()` - Create new youth
- `get_all_youth()` - Get all youth
- `get_youth_by_id()` - Get specific youth
- `update_youth()` - Update youth info
- `delete_youth()` - Delete youth (cascades)

#### Staff Operations
- `add_staff()`, `get_all_staff()`, `get_staff_by_id()`, `get_staff_by_position()`, `update_staff()`, `delete_staff()`

#### JSW Operations
- `add_jsw()`, `get_all_jsw()`, `get_jsw_by_id()`, `update_jsw()`, `delete_jsw()`

#### Room Assignment Operations
- `assign_youth_to_room()` - Assign/update room
- `get_youth_in_pod()` - Get occupancy count
- `get_dorm_occupancy()` - Get dorm total
- `get_current_assignments()` - Get all assignments

---

## 🚀 NEXT STEPS

1. Review clarification questions above
2. Decide on feature scope for Writeups, Visitation, SIRs, Audit
3. Implement features in priority order
4. Test with sample data
5. Add user authentication if needed
6. Add reporting features if needed

---

## 📝 NOTES

- Database uses SQLite with proper foreign keys and cascading deletes
- All timestamps tracked (created/modified)
- Photos stored in `data/photos/` directory
- Status fields use enums where appropriate
- Relational design allows flexibility for future enhancements
