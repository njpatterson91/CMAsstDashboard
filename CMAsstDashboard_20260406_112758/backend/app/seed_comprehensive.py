from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from app.models import (
    Staff, Contractor, JSW, Youth, Writeup, Visitation, 
    RoomAssignment, SIR, ApprovedVisitor, 
    OffenseCategory, ResidentResponse, DisciplinaryBoardOutcome
)
from app.database import SessionLocal, engine, Base
from app.seed_writeups import seed_offense_categories, seed_resident_responses, seed_board_outcomes
import random


# Sample data for realistic seeding
FIRST_NAMES = [
    "Alex", "Jordan", "Morgan", "Casey", "Taylor", "Riley", "Sam", "Blake", "Quinn", "Justice",
    "Avery", "Parker", "Sage", "Dakota", "Rowan", "Cameron", "Chris", "Drew", "Emerson", "Finley",
    "Harper", "Hayden", "Jamie", "Jesse", "Kendall", "Lane", "Logan", "Madison", "Marley", "Micah",
    "Noah", "Payton", "Peyton", "Phoenix", "Preston", "Reese", "River", "Rory", "Ryan", "Sawyer",
    "Skyler", "Sloane", "Spencer", "Sydney", "Tatum", "Teagan", "Tyler", "Wesley", "Zion", "Adrian",
    "Angel", "Ari", "Ashton", "Bailey", "Blake", "Brooks", "Camden", "Carter", "Charlie", "Chase",
    "Clayton", "Connor", "Cooper", "Dallas", "Dawson", "Dean", "Devon", "Dylan", "Easton", "Eden",
    "Eli", "Elliott", "Ellis", "Emery", "Evan", "Ezra", "Finley", "Flynn", "Gage", "Grayson",
    "Griffin", "Harley", "Harrison", "Hunter", "Isaiah", "Jackson", "Jaden", "Jasper", "Jaxon", "Jayden",
    "Jett", "Julian", "Kai", "Karter", "Keegan", "Kingston", "Knox", "Kyler", "Landon", "Legend"
]

LAST_NAMES = [
    "Thompson", "Harris", "Garcia", "Rodriguez", "Clark", "Lewis", "Walker", "Hall", "Allen", "King",
    "Wright", "Lopez", "Hill", "Scott", "Green", "Adams", "Baker", "Nelson", "Carter", "Mitchell",
    "Roberts", "Turner", "Phillips", "Campbell", "Parker", "Evans", "Edwards", "Collins", "Stewart", "Morris",
    "Rogers", "Reed", "Cook", "Morgan", "Bell", "Murphy", "Bailey", "Rivera", "Cooper", "Richardson",
    "Cox", "Howard", "Ward", "Torres", "Peterson", "Gray", "Ramirez", "James", "Watson", "Brooks",
    "Kelly", "Sanders", "Price", "Bennett", "Wood", "Barnes", "Ross", "Henderson", "Coleman", "Jenkins",
    "Perry", "Powell", "Long", "Patterson", "Hughes", "Flores", "Washington", "Butler", "Simmons", "Foster",
    "Gonzales", "Bryant", "Alexander", "Russell", "Griffin", "Diaz", "Hayes", "Myers", "Ford", "Hamilton",
    "Graham", "Sullivan", "Wallace", "Woods", "Cole", "West", "Jordan", "Owens", "Reynolds", "Fisher",
    "Ellis", "Harrison", "Gibson", "McDonald", "Cruz", "Marshall", "Ortiz", "Gomez", "Murray", "Freeman"
]

VISITOR_RELATIONS = [
    "Mother", "Father", "Guardian", "Grandmother", "Grandfather", 
    "Aunt", "Uncle", "Sister", "Brother", "Stepmother", 
    "Stepfather", "Foster Parent", "Legal Guardian", "Cousin", "Family Friend"
]

OFFENSE_LOCATIONS = [
    "Dorm Room", "Common Area", "Cafeteria", "Recreation Area", "Classroom",
    "Hallway", "Gymnasium", "Library", "Outdoor Area", "Bathroom",
    "Pod Area", "Program Room", "Medical Wing", "Visitation Area"
]

STAFF_POSITIONS_CM = ["Case Manager"] * 10
STAFF_POSITIONS_TH = ["Therapist"] * 10
STAFF_POSITIONS_DIR = ["Program Director", "Clinical Director", "Facility Director", "Education Director", "Operations Manager"]


def seed_comprehensive_database(db: Session = None):
    """Seed the database with comprehensive test data"""
    if db is None:
        db = SessionLocal()
    
    print("\n" + "="*60)
    print("COMPREHENSIVE DATABASE SEEDING")
    print("="*60 + "\n")
    
    # Clear existing data
    print("Step 1: Clearing existing data...")
    db.query(SIR).delete()
    db.query(RoomAssignment).delete()
    db.query(Visitation).delete()
    db.query(ApprovedVisitor).delete()
    db.query(Writeup).delete()
    db.query(Youth).delete()
    db.query(Staff).delete()
    db.query(Contractor).delete()
    db.query(JSW).delete()
    db.commit()
    print("✓ Existing data cleared\n")
    
    # Seed offense categories, responses, and outcomes FIRST
    print("Step 2: Seeding writeup reference data...")
    seed_offense_categories(db)
    seed_resident_responses(db)
    seed_board_outcomes(db)
    print()
    
    # Get offense categories for writeup creation
    offense_categories = db.query(OffenseCategory).filter(OffenseCategory.is_active == True).all()
    resident_responses = db.query(ResidentResponse).all()
    board_outcomes = db.query(DisciplinaryBoardOutcome).all()
    
    # Create 10 Case Managers
    print("Step 3: Creating staff members...")
    case_managers = []
    for i in range(10):
        cm = Staff(
            first_name=random.choice(FIRST_NAMES),
            last_name=random.choice(LAST_NAMES),
            position="Case Manager",
            phone=1000+i,
            email=f"casemanager{i+1}@facility.com"
        )
        case_managers.append(cm)
    db.add_all(case_managers)
    db.flush()
    print(f"✓ Created {len(case_managers)} Case Managers")
    
    # Create 10 Therapists
    therapists = []
    for i in range(10):
        therapist = Staff(
            first_name=random.choice(FIRST_NAMES),
            last_name=random.choice(LAST_NAMES),
            position="Therapist",
            phone=2000+i,
            email=f"therapist{i+1}@facility.com"
        )
        therapists.append(therapist)
    db.add_all(therapists)
    db.flush()
    print(f"✓ Created {len(therapists)} Therapists")
    
    # Create additional staff (directors, etc.)
    additional_staff = []
    for i in range(5):
        staff = Staff(
            first_name=random.choice(FIRST_NAMES),
            last_name=random.choice(LAST_NAMES),
            position=STAFF_POSITIONS_DIR[i],
            phone=3000+i,
            email=f"staff{i+1}@facility.com"
        )
        additional_staff.append(staff)
    db.add_all(additional_staff)
    db.flush()
    print(f"✓ Created {len(additional_staff)} Additional Staff (Directors/Managers)")
    
    all_staff = case_managers + therapists + additional_staff
    db.commit()
    print(f"✓ Total Staff: {len(all_staff)}\n")
    
    # Create 10 JSWs
    print("Step 4: Creating JSWs (Juvenile Service Workers)...")
    jsws = []
    for i in range(10):
        jsw = JSW(
            first_name=random.choice(FIRST_NAMES),
            last_name=random.choice(LAST_NAMES),
            phone=None
        )
        jsws.append(jsw)
    db.add_all(jsws)
    db.commit()
    print(f"✓ Created {len(jsws)} JSWs\n")
    
    # Create Contractors
    print("Step 5: Creating Contractors...")
    contractors = []
    contractor_companies = ["Wellness Solutions", "Community Services", "Health Providers Inc", "Educational Services", "Youth Programs LLC"]
    contractor_positions = ["Counselor", "Instructor", "Service Provider", "Consultant", "Specialist"]
    
    for i in range(5):
        contractor = Contractor(
            first_name=random.choice(FIRST_NAMES),
            last_name=random.choice(LAST_NAMES),
            company=contractor_companies[i % len(contractor_companies)],
            position=contractor_positions[i % len(contractor_positions)],
            phone=f"555-{5000+i:04d}",
            email=f"contractor{i+1}@{contractor_companies[i % len(contractor_companies)].lower().replace(' ', '')}.com"
        )
        contractors.append(contractor)
    db.add_all(contractors)
    db.commit()
    print(f"✓ Created {len(contractors)} Contractors\n")
    
    # Create 96 Youth (72 Hardware Secure, 24 Staff Secure)
    print("Step 6: Creating Youth...")
    youth_list = []
    
    # Hardware Secure youth (72)
    for i in range(72):
        dob_offset = random.randint(15*365, 18*365)  # 15-18 years old
        arrival_offset = random.randint(30, 365)  # Arrived 30-365 days ago
        
        youth = Youth(
            first_name=random.choice(FIRST_NAMES),
            last_name=random.choice(LAST_NAMES),
            date_of_birth=datetime.utcnow() - timedelta(days=dob_offset),
            date_of_arrival=datetime.utcnow() - timedelta(days=arrival_offset),
            jsw_id=random.choice(jsws).id,
            case_manager_id=random.choice(case_managers).id,
            therapist_id=random.choice(therapists).id,
            security_level="Hardware Secure"
        )
        youth_list.append(youth)
    
    # Staff Secure youth (24)
    for i in range(24):
        dob_offset = random.randint(15*365, 18*365)
        arrival_offset = random.randint(30, 365)
        
        youth = Youth(
            first_name=random.choice(FIRST_NAMES),
            last_name=random.choice(LAST_NAMES),
            date_of_birth=datetime.utcnow() - timedelta(days=dob_offset),
            date_of_arrival=datetime.utcnow() - timedelta(days=arrival_offset),
            jsw_id=random.choice(jsws).id,
            case_manager_id=random.choice(case_managers).id,
            therapist_id=random.choice(therapists).id,
            security_level="Staff Secure"
        )
        youth_list.append(youth)
    
    db.add_all(youth_list)
    db.commit()
    print(f"✓ Created {len(youth_list)} Youth (72 Hardware Secure, 24 Staff Secure)\n")
    
    # Create Room Assignments for all youth
    print("Step 7: Creating Room Assignments...")
    dorms = ["Alpha", "Bravo", "Charlie", "Delta"]
    pods_per_dorm = [4, 4, 2, 2]  # Alpha: 4 pods, Bravo: 4 pods, Charlie: 2 pods, Delta: 2 pods
    
    room_assignments = []
    youth_index = 0
    
    for dorm_idx, dorm in enumerate(dorms):
        num_pods = pods_per_dorm[dorm_idx]
        youth_per_pod = len(youth_list) // sum(pods_per_dorm)
        
        for pod in range(1, num_pods + 1):
            for room in range(1, youth_per_pod + 1):
                if youth_index < len(youth_list):
                    assignment = RoomAssignment(
                        youth_id=youth_list[youth_index].id,
                        dorm=dorm,
                        pod=pod,
                        room_number=room,
                        assignment_date=youth_list[youth_index].date_of_arrival
                    )
                    room_assignments.append(assignment)
                    youth_index += 1
    
    # Assign remaining youth if any
    while youth_index < len(youth_list):
        assignment = RoomAssignment(
            youth_id=youth_list[youth_index].id,
            dorm=random.choice(dorms),
            pod=random.randint(1, 2),
            room_number=random.randint(1, 10),
            assignment_date=youth_list[youth_index].date_of_arrival
        )
        room_assignments.append(assignment)
        youth_index += 1
    
    db.add_all(room_assignments)
    db.commit()
    print(f"✓ Created {len(room_assignments)} Room Assignments\n")
    
    # Create Approved Visitors (5 per youth)
    print("Step 8: Creating Approved Visitors (5 per youth)...")
    approved_visitors = []
    
    for youth in youth_list:
        # Create 5 approved visitors per youth
        for i in range(5):
            visitor = ApprovedVisitor(
                youth_id=youth.id,
                first_name=random.choice(FIRST_NAMES),
                last_name=random.choice([youth.last_name] + random.sample(LAST_NAMES, 2)),  # Sometimes same last name
                relation_to_youth=random.choice(VISITOR_RELATIONS),
                phone=f"555-{random.randint(6000, 9999):04d}",
                is_active=random.choice([True, True, True, False]),  # 75% active
                notes="Approved visitor" if random.random() > 0.5 else None
            )
            approved_visitors.append(visitor)
    
    db.add_all(approved_visitors)
    db.commit()
    print(f"✓ Created {len(approved_visitors)} Approved Visitors\n")
    
    # Create Writeups (10 per youth)
    print("Step 9: Creating Writeups (10 per youth)...")
    print("This may take a moment...")
    
    writeups = []
    statuses = ["Submitted", "Pending_Board_Review", "Closed"]
    status_weights = [0.35, 0.25, 0.4]  # No Draft status, redistributed weights
    
    for youth_idx, youth in enumerate(youth_list):
        # Create 10 writeups per youth
        for i in range(10):
            # Random date within their stay
            days_since_arrival = (datetime.utcnow() - youth.date_of_arrival).days
            incident_offset = random.randint(0, max(days_since_arrival, 1))
            incident_date = youth.date_of_arrival + timedelta(days=incident_offset)
            
            # Random offense category
            offense = random.choice(offense_categories)
            
            # Random staff member
            issuing_staff = random.choice(all_staff)
            
            # Random status
            status = random.choices(statuses, weights=status_weights)[0]
            
            # Board hearing for some closed cases
            board_hearing = status in ["Pending_Board_Review", "Closed"] and random.random() > 0.3
            
            writeup = Writeup(
                youth_id=youth.id,
                offense_category_id=offense.id,
                issuing_staff_id=issuing_staff.id,
                issuing_staff_name=f"{issuing_staff.first_name} {issuing_staff.last_name}",
                incident_date=incident_date,
                incident_time=f"{random.randint(6, 22):02d}:{random.choice(['00', '15', '30', '45'])}",
                incident_location=random.choice(OFFENSE_LOCATIONS),
                incident_description=f"Youth engaged in {offense.category_name.lower()}. Staff intervened and documented the incident.",
                youth_statement="I understand what I did was wrong." if random.random() > 0.5 else None,
                resident_response_id=random.choice(resident_responses).id,
                status=status,
                board_hearing_conducted=board_hearing,
                board_hearing_date=incident_date + timedelta(days=random.randint(1, 7)) if board_hearing else None,
                board_outcome_id=random.choice(board_outcomes).id if board_hearing else None,
                board_notes="Board reviewed the incident and determined appropriate consequences." if board_hearing else None,
                staff_notes="Additional notes from staff member." if random.random() > 0.5 else None,
                pdf_filename=f"Youth_{youth.last_name}_{youth.first_name}_{incident_date.strftime('%m%d%Y_%H%M')}.pdf",
                date_created=incident_date,
                date_modified=incident_date + timedelta(days=random.randint(0, 3))
            )
            writeups.append(writeup)
        
        # Progress indicator
        if (youth_idx + 1) % 10 == 0:
            print(f"  Progress: {youth_idx + 1}/{len(youth_list)} youth processed...")
    
    db.add_all(writeups)
    db.commit()
    print(f"✓ Created {len(writeups)} Writeups\n")
    
    # Create some Visitations
    print("Step 10: Creating Visitations...")
    visitations = []
    
    # Get approved visitors from database
    all_approved_visitors = db.query(ApprovedVisitor).filter(ApprovedVisitor.is_active == True).all()
    
    # Create 1-3 visitations per youth
    for youth in youth_list:
        youth_visitors = [v for v in all_approved_visitors if v.youth_id == youth.id]
        
        if youth_visitors:
            num_visits = random.randint(1, min(3, len(youth_visitors)))
            
            for i in range(num_visits):
                visit_offset = random.randint(-30, 7)  # Visits in last 30 days or next week
                visit_date = datetime.utcnow() + timedelta(days=visit_offset)
                
                visitor = random.choice(youth_visitors)
                
                visitation = Visitation(
                    youth_id=youth.id,
                    approved_visitor_id=visitor.id,
                    visitor_name=f"{visitor.first_name} {visitor.last_name}",
                    visit_date=visit_date,
                    duration_minutes=random.choice([30, 45, 60, 90]),
                    notes="Weekend visitation" if visit_date.weekday() in [5, 6] else "Regular visitation"
                )
                visitations.append(visitation)
    
    db.add_all(visitations)
    db.commit()
    print(f"✓ Created {len(visitations)} Visitations\n")
    
    # Create some SIRs (Serious Incident Reports)
    print("Step 11: Creating SIRs (Serious Incident Reports)...")
    sirs = []
    
    # Create SIRs for about 15% of youth
    sir_youth = random.sample(youth_list, int(len(youth_list) * 0.15))
    
    sir_titles = [
        "Altercation with Peer",
        "Property Damage",
        "Elopement Attempt",
        "Physical Altercation",
        "Threatening Behavior",
        "Self-Harm Incident",
        "Contraband Found",
        "Assault on Staff",
        "Major Disruption"
    ]
    
    sir_severities = ["Low", "Medium", "High", "Critical"]
    sir_statuses = ["Open", "In Progress", "Under Review", "Closed"]
    
    for youth in sir_youth:
        num_sirs = random.randint(1, 2)
        
        for i in range(num_sirs):
            days_since_arrival = (datetime.utcnow() - youth.date_of_arrival).days
            incident_offset = random.randint(0, max(days_since_arrival, 1))
            
            sir = SIR(
                youth_id=youth.id,
                title=random.choice(sir_titles),
                description=f"Serious incident involving youth {youth.first_name} {youth.last_name}. Immediate intervention required.",
                severity=random.choice(sir_severities),
                status=random.choice(sir_statuses),
                date_created=youth.date_of_arrival + timedelta(days=incident_offset)
            )
            sirs.append(sir)
    
    db.add_all(sirs)
    db.commit()
    print(f"✓ Created {len(sirs)} SIRs\n")
    
    # Print summary
    print("="*60)
    print("SEEDING COMPLETE - SUMMARY")
    print("="*60)
    print(f"Staff Members:        {len(all_staff)}")
    print(f"  - Case Managers:    {len(case_managers)}")
    print(f"  - Therapists:       {len(therapists)}")
    print(f"  - Other Staff:      {len(additional_staff)}")
    print(f"JSWs:                 {len(jsws)}")
    print(f"Contractors:          {len(contractors)}")
    print(f"Youth:                {len(youth_list)}")
    print(f"  - Hardware Secure:  72")
    print(f"  - Staff Secure:     24")
    print(f"Room Assignments:     {len(room_assignments)}")
    print(f"Approved Visitors:    {len(approved_visitors)} ({len(approved_visitors)//len(youth_list)} per youth)")
    print(f"Writeups:             {len(writeups)} ({len(writeups)//len(youth_list)} per youth)")
    print(f"Visitations:          {len(visitations)}")
    print(f"SIRs:                 {len(sirs)}")
    print(f"Offense Categories:   {len(offense_categories)}")
    print(f"Resident Responses:   {len(resident_responses)}")
    print(f"Board Outcomes:       {len(board_outcomes)}")
    print("="*60)
    print("\n✓ Database seeding complete!\n")


def init_comprehensive_db():
    """Initialize database with tables and comprehensive seed data"""
    print("Creating database tables...")
    Base.metadata.create_all(bind=engine)
    print("✓ Tables created\n")
    
    db = SessionLocal()
    try:
        seed_comprehensive_database(db)
    finally:
        db.close()


if __name__ == "__main__":
    init_comprehensive_db()
