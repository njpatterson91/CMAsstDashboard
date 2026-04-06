# Comprehensive Seed Data Documentation

## Overview
This comprehensive seed data script populates the database with realistic test data for full system testing and demo purposes.

## What's Included

### Staff (25 total)
- **10 Case Managers** - Assigned to youth for case management
- **10 Therapists** - Assigned to youth for therapy sessions  
- **5 Additional Staff** - Directors and managers (Program Director, Clinical Director, Facility Director, Education Director, Operations Manager)

### Juvenile Service Workers (10 total)
- **10 JSWs** - Assigned to youth for daily supervision

### Contractors (5 total)
- Various external service providers from different companies

### Youth (96 total)
- **72 Hardware Secure** - Higher security level youth
- **24 Staff Secure** - Standard security level youth
- Each youth assigned to:
  - 1 Case Manager
  - 1 Therapist
  - 1 JSW
- Age range: 15-18 years old
- Arrival dates: 30-365 days ago

### Room Assignments (96 total)
- All youth assigned to dorm rooms
- **4 Dorms**: Alpha, Bravo, Charlie, Delta
- **Pods**: Alpha (4), Bravo (4), Charlie (2), Delta (2)
- Each assignment includes dorm, pod, and room number

### Approved Visitors (480 total)
- **5 approved visitors per youth**
- Relations include: Mother, Father, Guardian, Grandmother, Grandfather, Aunt, Uncle, Sister, Brother, Stepmother, Stepfather, Foster Parent, Legal Guardian, Cousin, Family Friend
- 75% active, 25% inactive
- Each has contact information

### Writeups (960 total)
- **10 writeups per youth**
- Status distribution:
  - 10% Draft
  - 30% Submitted
  - 20% Pending Board Review
  - 40% Closed
- Offense categories: Minor Offenses (14), Major Offenses (14), Major SIR Offenses (12)
- Includes:
  - Incident date/time/location
  - Offense category
  - Issuing staff
  - Youth statement (some)
  - Resident response
  - Board hearing details (for applicable cases)
  - PDF filename (for submitted/closed cases)

### Visitations (192-288 approx)
- **1-3 visitations per youth**
- Mix of past visits and upcoming scheduled visits
- Linked to approved visitors
- Duration: 30, 45, 60, or 90 minutes
- Notes indicate weekend vs regular visitations

### SIRs - Serious Incident Reports (14-19 approx)
- **~15% of youth** have 1-2 SIRs
- Types: Altercation, Property Damage, Elopement Attempt, Physical Altercation, Threatening Behavior, Self-Harm, Contraband, Assault on Staff, Major Disruption
- Severity levels: Low, Medium, High, Critical
- Status: Open, In Progress, Under Review, Closed

### Reference Data
- **40 Offense Categories**
  - 14 Minor Offenses (25 points each)
  - 14 Major Offenses (100 points each)
  - 12 Major SIR Offenses (100 points each)
- **3 Resident Response Types**
  - Accepts Responsibility
  - Not Guilty
  - Refused to Sign
- **Disciplinary Board Outcomes** (varies, seeded from seed_writeups.py)

## Running the Seed

### Option 1: Using the shell script
```bash
./seed_comprehensive.sh
```

### Option 2: Direct Python execution
```bash
cd backend
python3 -c "from app.seed_comprehensive import init_comprehensive_db; init_comprehensive_db()"
```

## Data Quality Features

- **Realistic Names**: Uses diverse pool of 100 first names and 100 last names
- **Realistic Dates**: All dates are logically consistent (incidents after arrival, board hearings after incidents, etc.)
- **Proper Relationships**: All foreign keys properly linked (youth to staff, writeups to youth, visitors to youth, etc.)
- **Distribution**: Weighted distributions for status, security levels, and other categoricals
- **Variety**: Random but realistic variety in locations, times, offense types, etc.

## What You Might Still Need

Based on your system, here are additional data types you might want to consider:

1. **Education Records** - If you track academic progress
2. **Medical Records** - If you track health information
3. **Program Enrollments** - If youth participate in specific programs
4. **Behavior Points** - If you have a point tracking system
5. **Incident Photos** - Physical files for serious incidents
6. **Court Documents** - Legal paperwork
7. **Family Contact Logs** - Communication history
8. **Medication Administration Records (MAR)** - If applicable
9. **Restraint/Seclusion Logs** - If you track these interventions
10. **Transportation Logs** - If you track youth movement off-site

## Safety Notes

⚠️ **WARNING**: This script will **DELETE ALL EXISTING DATA** before seeding.

- Always backup your database before running
- Only use on development/testing databases
- Never run on production data
- The script will prompt for confirmation before proceeding

## Performance

Seeding time: Approximately 30-60 seconds depending on system performance
- Creating 960 writeups takes the most time
- Progress indicators show completion percentage

## Verification

After seeding, verify the data:

```python
# Check counts
from app.database import SessionLocal
from app.models import Youth, Writeup, ApprovedVisitor, Staff, JSW

db = SessionLocal()
print(f"Youth: {db.query(Youth).count()}")  # Should be 96
print(f"Writeups: {db.query(Writeup).count()}")  # Should be 960
print(f"Approved Visitors: {db.query(ApprovedVisitor).count()}")  # Should be 480
print(f"Staff: {db.query(Staff).count()}")  # Should be 25
print(f"JSWs: {db.query(JSW).count()}")  # Should be 10
```
