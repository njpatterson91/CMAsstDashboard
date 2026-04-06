# Writeups System - Fully Normalized & Relational Implementation

## Overview
The writeups system has been completely redesigned with a fully normalized and relational database structure that separates concerns and ensures data integrity.

## Database Structure

### New Tables Created

#### `offense_categories`
- **Purpose**: Store all possible offense types
- **Fields**:
  - `id` (PK)
  - `category_name` (Unique) - e.g., "Disruptive Behavior"
  - `category_type` (FK) - Links to offense type: Minor Offense | Major Offense | Major Offense SIR
  - `points` - Point value: 25 for minor, 100 for major
  - `description` - Optional description
  - `order` - Display order in UI
  - `is_active` - Allows deactivating offenses without deleting
  - `date_created`, `date_modified` - Audit trail

**Relationships**: One-to-Many with Writeups

#### `resident_responses`
- **Purpose**: Standardize youth response options
- **Fields**:
  - `id` (PK)
  - `response_type` (Unique) - "Accepts Responsibility" | "Pleads Not Guilty" | "Refused to Sign"
  - `description` - Optional details
  - `date_created` - Audit trail

**Relationships**: One-to-Many with Writeups

#### `disciplinary_board_outcomes`
- **Purpose**: Standardize board decision options
- **Fields**:
  - `id` (PK)
  - `outcome_type` (Unique) - "Upheld" | "Dropped" | "Reduced"
  - `description` - Optional details
  - `date_created` - Audit trail

**Relationships**: One-to-Many with Writeups

#### Updated `writeups` Table
- **Changes**: Now heavily relational with foreign keys
- **Key Fields**:
  - `youth_id` (FK) - Links to youth
  - `offense_category_id` (FK) - Links to specific offense
  - `issuing_staff_id` (FK) - Links to staff member
  - `resident_response_id` (FK) - Links to youth's response
  - `board_outcome_id` (FK) - Links to board decision
  - `incident_date`, `incident_time`, `incident_location` - Incident details
  - `incident_description`, `youth_statement` - Narrative details
  - `board_hearing_conducted` (Boolean) - Whether hearing was held
  - `board_hearing_date` - When hearing occurred
  - `board_notes ` - Board notes
  - `status` - Draft | Submitted | Pending_Board_Review | Closed
  - Audit trail fields

## API Endpoints

### Offense Categories
```
GET /api/writeups/offense-categories/        # List all offense categories
POST /api/writeups/offense-categories/       # Create new offense category
  - Body: { category_name, category_type, points, description, order }
```

### Resident Responses
```
GET /api/writeups/resident-responses/        # List all response options
```

### Disciplinary Board Outcomes
```
GET /api/writeups/board-outcomes/            # List all board outcome options
```

### Writeups CRUD
```
GET /api/writeups/                           # List all writeups (with filters)
  - Query params: youth_id, status, category_type
POST /api/writeups/                          # Create new writeup
GET /api/writeups/{writeup_id}               # Get detailed writeup with all relations
PUT /api/writeups/{writeup_id}               # Update writeup
DELETE /api/writeups/{writeup_id}            # Delete writeup
```

## Frontend Component (`Writeups.tsx`)

### Features

#### 1. **Dashboard Statistics**
- Total writeups count
- Minor offenses count
- Major offenses count
- SIR offenses count

#### 2. **Filtering**
- Filter by status (Draft, Submitted, Pending_Board_Review, Closed)
- Filter by offense type (Minor, Major, SIR)

#### 3. **Create/Edit Writeups**
Dialog form with sections:

**Incident Details**
- Youth selection (dropdown)
- Offense category selection with points display
- Incident date and time
- Incident location
- Incident description

**Youth Response**
- Youth statement (textarea)
- Response type (Accepts Responsibility | Pleads Not Guilty | Refused to Sign)

**Issuing Staff**
- Staff member selection with position display

**Disciplinary Board**
- Toggle for "Board Hearing Conducted"
- If conducted:
  - Board hearing date
  - Board outcome selection (Upheld | Dropped | Reduced)
  - Board notes

**Status Management**
- Status dropdown (Draft | Submitted | Pending_Board_Review | Closed)

#### 4. **Writeups Table**
Displays:
- Youth name
- Offense category
- Points (color-coded by severity)
- Incident date
- Location
- Status
- Action buttons (Edit, Delete)

## Data Population

### Seed Script (`seed_writeups.py`)

Automatically populates upon first database initialization:

**Minor Offenses (25 points each):**
1. Disruptive Behavior
2. Failure to Follow Staff Request
3. Failure to Follow Facility Rules
4. Racial Slurs
5. Sexual Slurs
6. Inappropriate Participation in Program
7. Inappropriate Personal Hygiene
8. Room Not Inspection Ready
9. Sagging
10. Out of Uniform
11. Profanity/Cursing
12. Disrespecting Staff
13. Failure to Follow Medical Procedure
14. Other - Minor Offense

**Major Offenses (100 points each):**
1. Sharing/Trading/Swapping Food
2. Gambling/Betting
3. Horseplaying
4. Out of Assigned Area
5. Interference with Staff/Manipulating
6. Inciting Negative Behavior
7. Threatening Residents/Staff
8. Stealing
9. Sexual Behavior/Misconduct
10. Failure to Follow Scheduled Program
11. Bullying
12. Out of Assigned Area During Showers
13. Disrupting Behavior During Phone Calls/Facetime
14. Unapproved items in Room

**Major Offense SIR (100 points, Auto Red Level):**
1. Assault
2. AWOL or AWOL Attempt
3. Dangerous Contraband
4. Fighting
5. Gang Related Behavior
6. Arson
7. Sexual Behavior Misconduct
8. Destruction of Property
9. Self-Mutilation
10. Extortion or Conspiracy
11. Stealing
12. Participation in Mass Disturbance

**Resident Responses:**
- Accepts Responsibility
- Pleads Not Guilty
- Refused to Sign

**Board Outcomes:**
- Upheld
- Dropped
- Reduced

## Normalization Benefits

1. **Data Integrity**
   - No duplicate offense definitions
   - Consistent response/outcome options
   - Foreign key constraints prevent orphaned records

2. **Scalability**
   - Easy to add new offense categories
   - Can deactivate instead of deleting
   - Sortable by custom order

3. **Auditability**
   - All lookups have creation dates
   - Writeups track full workflow
   - Clear status progression

4. **Queryability**
   - Group writeups by offense type
   - Analyze offense frequencies
   - Track board decision patterns
   - Generate compliance reports

5. **Maintainability**
   - Changes to offense names don't break relations
   - Clean separation of concerns
   - Easy to add new fields to normalized tables

## Usage Example

```typescript
// Create a writeup
const writeupData = {
  youth_id: 1,
  offense_category_id: 5,  // "Sexual Slurs"
  incident_date: "2026-02-15T14:30:00",
  incident_location: "Dorm Room",
  incident_description: "Youth used inappropriate language toward another resident",
  youth_statement: "I apologize for my behavior",
  issuing_staff_id: 3,
  resident_response_id: 1,  // "Accepts Responsibility"
  status: "Submitted"
}

const response = await apiClient.post('/writeups/', writeupData)
```

## Database Diagram

```
youth
  ├── └──> writeups
          ├──> offense_categories
          ├──> resident_responses
          ├──> disciplinary_board_outcomes
          └──> staff (issuing_staff)
```

## Files Modified

- `backend/app/models.py` - Added normalized tables
- `backend/app/schemas.py` - Added Pydantic schemas for all new tables
- `backend/app/routes/writeups.py` - Complete rewrite with new endpoints
- `backend/app/seed.py` - Integrated writeup seed data
- `backend/app/seed_writeups.py` - New seed script for offense categories
- `frontend/src/pages/Writeups.tsx` - Complete redesign with normalized structure

## Configuration & Deployment

The system automatically creates and seeds all tables on first run. No manual database setup is required.

To reseed the database:
```bash
python -m app.seed_writeups
```

## Next Steps

Potential enhancements:
1. Add compliance reporting dashboard
2. Implement bulk writeup import
3. Add email notifications for board hearings
4. Track behavioral trends per youth
5. Export writeups to PDF
