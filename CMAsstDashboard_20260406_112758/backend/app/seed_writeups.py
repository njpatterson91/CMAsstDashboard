"""
Seed script to populate offense categories, resident responses, and board outcomes
for the writeup system.
"""

from sqlalchemy.orm import Session
from app.database import SessionLocal, Base, engine
from app.models import (
    OffenseCategory, OffenseCategoryType,
    ResidentResponse, ResidentResponseType,
    DisciplinaryBoardOutcome, DisciplinaryBoardOutcomeType
)


def seed_offense_categories(db: Session):
    """Seed offense categories from the writeup guidelines"""
    
    # Check if already seeded (with a buffer for partial seeding)
    existing_count = db.query(OffenseCategory).count()
    if existing_count >= 36:  # Expected total: 14 minor + 14 major + 12 major SIR
        print(f"✓ Offense categories already exist ({existing_count} found), skipping...")
        return
    
    # If partially seeded, we'll fill in missing ones
    
    # Minor Offenses - 25 Points
    minor_offenses = [
        ("Disruptive Behavior", "Minor Offense", 25, 1),
        ("Failure to Follow Staff Request", "Minor Offense", 25, 2),
        ("Failure to Follow Facility Rules", "Minor Offense", 25, 3),
        ("Racial Slurs", "Minor Offense", 25, 4),
        ("Sexual Slurs", "Minor Offense", 25, 5),
        ("Inappropriate Participation in Program", "Minor Offense", 25, 6),
        ("Inappropriate Personal Hygiene", "Minor Offense", 25, 7),
        ("Room Not Inspection Ready", "Minor Offense", 25, 8),
        ("Sagging", "Minor Offense", 25, 9),
        ("Out of Uniform", "Minor Offense", 25, 10),
        ("Profanity/Cursing", "Minor Offense", 25, 11),
        ("Disrespecting Staff", "Minor Offense", 25, 12),
        ("Failure to Follow Medical Procedure", "Minor Offense", 25, 13),
        ("Other - Minor Offense", "Minor Offense", 25, 14),
    ]
    
    # Major Offenses - 100 Points
    major_offenses = [
        ("Sharing/Trading/Swapping Food", "Major Offense", 100, 1),
        ("Gambling/Betting", "Major Offense", 100, 2),
        ("Horseplaying", "Major Offense", 100, 3),
        ("Out of Assigned Area", "Major Offense", 100, 4),
        ("Interference with Staff/Manipulating", "Major Offense", 100, 5),
        ("Inciting Negative Behavior", "Major Offense", 100, 6),
        ("Threatening Residents/Staff", "Major Offense", 100, 7),
        ("Stealing", "Major Offense", 100, 8),
        ("Sexual Behavior/Misconduct", "Major Offense", 100, 9),
        ("Failure to Follow Scheduled Program", "Major Offense", 100, 10),
        ("Bullying", "Major Offense", 100, 11),
        ("Out of Assigned Area During Showers", "Major Offense", 100, 12),
        ("Disrupting Behavior During Phone Calls/Facetime", "Major Offense", 100, 13),
        ("Unapproved items in Room", "Major Offense", 100, 14),
    ]
    
    # Major Offense SIR - 100 Points (Automatic Red Level)
    major_sir_offenses = [
        ("SIR - Assault", "Major Offense SIR", 100, 1),
        ("SIR - AWOL or AWOL Attempt", "Major Offense SIR", 100, 2),
        ("SIR - Dangerous Contraband", "Major Offense SIR", 100, 3),
        ("SIR - Fighting", "Major Offense SIR", 100, 4),
        ("SIR - Gang Related Behavior", "Major Offense SIR", 100, 5),
        ("SIR - Arson", "Major Offense SIR", 100, 6),
        ("SIR - Sexual Behavior Misconduct", "Major Offense SIR", 100, 7),
        ("SIR - Destruction of Property", "Major Offense SIR", 100, 8),
        ("SIR - Self-Mutilation", "Major Offense SIR", 100, 9),
        ("SIR - Extortion or Conspiracy", "Major Offense SIR", 100, 10),
        ("SIR - Stealing", "Major Offense SIR", 100, 11),
        ("SIR - Participation in Mass Disturbance", "Major Offense SIR", 100, 12),
    ]
    
    # Combine all offenses
    all_offenses = minor_offenses + major_offenses + major_sir_offenses
    
    added_count = 0
    skipped_count = 0
    
    for name, category_type, points, order in all_offenses:
        try:
            # Check if this specific offense already exists
            exists = db.query(OffenseCategory).filter(
                OffenseCategory.category_name == name
            ).first()
            
            if not exists:
                offense = OffenseCategory(
                    category_name=name,
                    category_type=category_type,
                    points=points,
                    order=order,
                    is_active=True
                )
                db.add(offense)
                db.flush()  # Flush each item to catch duplicates early
                added_count += 1
            else:
                skipped_count += 1
        except Exception as item_error:
            # If individual item fails, log it but continue with others
            print(f"  ⚠ Skipping '{name}': {str(item_error)}")
            db.rollback()
            skipped_count += 1
            continue
    
    try:
        db.commit()
        final_count = db.query(OffenseCategory).count()
        print(f"✓ Offense categories: {added_count} added, {skipped_count} skipped, {final_count} total")
    except Exception as e:
        db.rollback()
        print(f"✗ Error committing offense categories: {str(e)}")
        raise


def seed_resident_responses(db: Session):
    """Seed resident response options"""
    
    # Check if already seeded
    existing_count = db.query(ResidentResponse).count()
    if existing_count > 0:
        print(f"✓ Resident responses already exist ({existing_count} found), skipping...")
        return
    
    responses = [
        (ResidentResponseType.ACCEPTS_RESPONSIBILITY, "Youth accepts responsibility for the stated charge"),
        (ResidentResponseType.NOT_GUILTY, "Youth does not accept responsibility and pleads not guilty"),
        (ResidentResponseType.REFUSED_TO_SIGN, "Youth was advised of rights but refused to sign"),
    ]
    
    try:
        for response_type, description in responses:
            exists = db.query(ResidentResponse).filter(
                ResidentResponse.response_type == response_type
            ).first()
            
            if not exists:
                response = ResidentResponse(
                    response_type=response_type,
                    description=description
                )
                db.add(response)
        
        db.commit()
        final_count = db.query(ResidentResponse).count()
        print(f"✓ Seeded/verified {final_count} resident response options")
    except Exception as e:
        db.rollback()
        print(f"✗ Error seeding resident responses: {str(e)}")
        raise


def seed_board_outcomes(db: Session):
    """Seed disciplinary board outcome options"""
    
    # Check if already seeded
    existing_count = db.query(DisciplinaryBoardOutcome).count()
    if existing_count > 0:
        print(f"✓ Board outcomes already exist ({existing_count} found), skipping...")
        return
    
    outcomes = [
        (DisciplinaryBoardOutcomeType.UPHELD, "The disciplinary board upheld the charge"),
        (DisciplinaryBoardOutcomeType.DROPPED, "The disciplinary board dropped the charge; requires full board hearing"),
        (DisciplinaryBoardOutcomeType.REDUCED, "The disciplinary board reduced the severity of the charge"),
    ]
    
    try:
        for outcome_type, description in outcomes:
            exists = db.query(DisciplinaryBoardOutcome).filter(
                DisciplinaryBoardOutcome.outcome_type == outcome_type
            ).first()
            
            if not exists:
                outcome = DisciplinaryBoardOutcome(
                    outcome_type=outcome_type,
                    description=description
                )
                db.add(outcome)
        
        db.commit()
        final_count = db.query(DisciplinaryBoardOutcome).count()
        print(f"✓ Seeded/verified {final_count} board outcome options")
    except Exception as e:
        db.rollback()
        print(f"✗ Error seeding board outcomes: {str(e)}")
        raise


def seed_database():
    """Run all seed functions"""
    print("Starting database seeding for writeup system...")
    print()
    
    # Create tables if they don't exist
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        seed_offense_categories(db)
        seed_resident_responses(db)
        seed_board_outcomes(db)
        print()
        print("✓ Database seeding completed successfully!")
    except Exception as e:
        db.rollback()
        print(f"✗ Error during seeding: {str(e)}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
