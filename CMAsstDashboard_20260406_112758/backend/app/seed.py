from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from app.models import Staff, Contractor, JSW, Youth, Writeup, Visitation, RoomAssignment, SIR, ApprovedVisitor, OffenseCategory, ResidentResponse, DisciplinaryBoardOutcome
from app.database import SessionLocal, engine, Base
from app.seed_writeups import seed_offense_categories, seed_resident_responses, seed_board_outcomes
import random


def seed_database(db: Session = None):
    """Seed the database with comprehensive test data"""
    if db is None:
        db = SessionLocal()
    
    print("Starting database seed...")
    
    # Clear existing data
    print("Clearing existing data...")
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
    
    # Seed offense categories, responses, and outcomes FIRST
    print("Seeding writeup reference data...")
    seed_offense_categories(db)
    seed_resident_responses(db)
    seed_board_outcomes(db)
    
    # Create Staff members
    staff_members = [
        Staff(
            first_name="John",
            last_name="Smith",
            position="Case Manager",
            phone=101,
            email="john.smith@example.com"
        ),
        Staff(
            first_name="Emma",
            last_name="Johnson",
            position="Therapist",
            phone=102,
            email="emma.johnson@example.com"
        ),
        Staff(
            first_name="Michael",
            last_name="Brown",
            position="Case Manager",
            phone=103,
            email="michael.brown@example.com"
        ),
        Staff(
            first_name="Sarah",
            last_name="Davis",
            position="Therapist",
            phone=104,
            email="sarah.davis@example.com"
        ),
        Staff(
            first_name="Robert",
            last_name="Wilson",
            position="Director",
            phone=105,
            email="robert.wilson@example.com"
        ),
    ]
    db.add_all(staff_members)
    db.commit()
    
    # Create Contractors
    contractors = [
        Contractor(
            first_name="Chris",
            last_name="Anderson",
            company="Wellness Solutions",
            position="Counselor",
            phone="555-0201",
            email="chris.anderson@example.com"
        ),
        Contractor(
            first_name="Lisa",
            last_name="Martinez",
            company="Community Services",
            position="Instructor",
            phone="555-0202",
            email="lisa.martinez@example.com"
        ),
        Contractor(
            first_name="David",
            last_name="Lee",
            company="Health Providers Inc",
            position="Service Provider",
            phone="555-0203",
            email="david.lee@example.com"
        ),
    ]
    db.add_all(contractors)
    db.commit()
    
    # Create JSW members
    jsws = [
        JSW(
            first_name="Priya",
            last_name="Patel",
            phone=None
        ),
        JSW(
            first_name="James",
            last_name="Taylor",
            phone=None
        ),
        JSW(
            first_name="Amanda",
            last_name="White",
            phone=None
        ),
    ]
    db.add_all(jsws)
    db.commit()
    
    # Create Youth
    youth_list = [
        Youth(
            first_name="Alex",
            last_name="Thompson",
            date_of_birth=datetime(2006, 3, 15),
            date_of_arrival=datetime.utcnow() - timedelta(days=180),
            jsw_id=jsws[0].id,
            case_manager_id=staff_members[0].id,
            therapist_id=staff_members[1].id,
            security_level="Staff Secure"
        ),
        Youth(
            first_name="Jordan",
            last_name="Harris",
            date_of_birth=datetime(2007, 7, 22),
            date_of_arrival=datetime.utcnow() - timedelta(days=90),
            jsw_id=jsws[1].id,
            case_manager_id=staff_members[2].id,
            therapist_id=staff_members[3].id,
            security_level="Staff Secure"
        ),
        Youth(
            first_name="Morgan",
            last_name="Garcia",
            date_of_birth=datetime(2005, 12, 8),
            date_of_arrival=datetime.utcnow() - timedelta(days=270),
            jsw_id=jsws[2].id,
            case_manager_id=staff_members[0].id,
            therapist_id=staff_members[1].id,
            security_level="Hardware Secure"
        ),
        Youth(
            first_name="Casey",
            last_name="Rodriguez",
            date_of_birth=datetime(2006, 9, 3),
            date_of_arrival=datetime.utcnow() - timedelta(days=60),
            jsw_id=jsws[0].id,
            case_manager_id=staff_members[2].id,
            therapist_id=staff_members[3].id,
            security_level="Staff Secure"
        ),
        Youth(
            first_name="Taylor",
            last_name="Clark",
            date_of_birth=datetime(2007, 1, 14),
            date_of_arrival=datetime.utcnow() - timedelta(days=150),
            jsw_id=jsws[1].id,
            case_manager_id=staff_members[0].id,
            therapist_id=staff_members[1].id,
            security_level="Hardware Secure"
        ),
        Youth(
            first_name="Riley",
            last_name="Lewis",
            date_of_birth=datetime(2005, 5, 27),
            date_of_arrival=datetime.utcnow() - timedelta(days=200),
            jsw_id=jsws[2].id,
            case_manager_id=staff_members[2].id,
            therapist_id=staff_members[3].id,
            security_level="Staff Secure"
        ),
        Youth(
            first_name="Sam",
            last_name="Walker",
            date_of_birth=datetime(2006, 11, 10),
            date_of_arrival=datetime.utcnow() - timedelta(days=45),
            jsw_id=jsws[0].id,
            case_manager_id=staff_members[0].id,
            therapist_id=staff_members[1].id,
            security_level="Staff Secure"
        ),
        Youth(
            first_name="Blake",
            last_name="Hall",
            date_of_birth=datetime(2007, 4, 19),
            date_of_arrival=datetime.utcnow() - timedelta(days=120),
            jsw_id=jsws[1].id,
            case_manager_id=staff_members[2].id,
            therapist_id=staff_members[3].id,
            security_level="Hardware Secure"
        ),
        Youth(
            first_name="Quinn",
            last_name="Allen",
            date_of_birth=datetime(2005, 8, 6),
            date_of_arrival=datetime.utcnow() - timedelta(days=300),
            jsw_id=jsws[2].id,
            case_manager_id=staff_members[0].id,
            therapist_id=staff_members[1].id,
            security_level="Staff Secure"
        ),
        Youth(
            first_name="Justice",
            last_name="King",
            date_of_birth=datetime(2006, 6, 25),
            date_of_arrival=datetime.utcnow() - timedelta(days=75),
            jsw_id=jsws[0].id,
            case_manager_id=staff_members[2].id,
            therapist_id=staff_members[3].id,
            security_level="Staff Secure"
        ),
    ]
    db.add_all(youth_list)
    db.commit()
    
    # Create Room Assignments
    dorms = ["Alpha", "Bravo", "Charlie", "Delta"]
    pods = [
        [1, 2, 3, 4],  # Alpha
        [1, 2, 3, 4],  # Bravo
        [1, 2],        # Charlie
        [1, 2],        # Delta
    ]
    
    room_assignments = [
        RoomAssignment(youth_id=youth_list[0].id, dorm="Alpha", pod=1, room_number=1),
        RoomAssignment(youth_id=youth_list[1].id, dorm="Alpha", pod=1, room_number=2),
        RoomAssignment(youth_id=youth_list[2].id, dorm="Alpha", pod=1, room_number=3),
        RoomAssignment(youth_id=youth_list[3].id, dorm="Alpha", pod=2, room_number=5),
        RoomAssignment(youth_id=youth_list[4].id, dorm="Bravo", pod=1, room_number=1),
        RoomAssignment(youth_id=youth_list[5].id, dorm="Bravo", pod=1, room_number=2),
        RoomAssignment(youth_id=youth_list[6].id, dorm="Charlie", pod=1, room_number=1),
        RoomAssignment(youth_id=youth_list[7].id, dorm="Charlie", pod=1, room_number=2),
        RoomAssignment(youth_id=youth_list[8].id, dorm="Delta", pod=1, room_number=1),
        RoomAssignment(youth_id=youth_list[9].id, dorm="Delta", pod=1, room_number=3),
    ]
    db.add_all(room_assignments)
    db.commit()
    
    # Create Visitations
    visitations = [
        Visitation(
            youth_id=youth_list[0].id,
            visitor_name="Parent Visit",
            visit_date=datetime.utcnow() - timedelta(days=7),
            duration_minutes=60
        ),
        Visitation(
            youth_id=youth_list[1].id,
            visitor_name="Guardian Visit",
            visit_date=datetime.utcnow() - timedelta(days=14),
            duration_minutes=45
        ),
        Visitation(
            youth_id=youth_list[2].id,
            visitor_name="Sibling Visit",
            visit_date=datetime.utcnow() - timedelta(days=21),
            duration_minutes=30
        ),
    ]
    db.add_all(visitations)
    db.commit()
    
    # Create sample Writeups (with proper foreign keys to seeded categories)
    # Note: In a real system, write-ups would only be created through the API
    # These are just samples for testing the system
    
    # We'll create minimal writeups since categories might not exist yet
    # The offensecat seeding happens in seed_writeups.py
    pass  # Skip seeding writeups for now - they should be created via API
    
    db.commit()
    
    # Create SIRs (Serious Incident Reports)
    sirs = [
        SIR(
            youth_id=youth_list[1].id,
            title="Altercation with Peer",
            description="Youth engaged in physical altercation with another resident",
            severity="High",
            status="Open"
        ),
        SIR(
            youth_id=youth_list[5].id,
            title="Property Damage",
            description="Youth damaged room furniture",
            severity="Medium",
            status="In Progress"
        ),
        SIR(
            youth_id=youth_list[9].id,
            title="Elopement Attempt",
            description="Youth attempted to leave campus without permission",
            severity="High",
            status="Closed"
        ),
    ]
    db.add_all(sirs)
    db.commit()
    
    # Seed writeup offense categories and response options
    seed_offense_categories(db)
    seed_resident_responses(db)
    seed_board_outcomes(db)
    
    print("Database seeding complete!")


def init_db():
    """Initialize database with tables and seed data"""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
