from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Enum, Text, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from app.database import Base


# ============== ENUMS ==============
class OffenseCategoryType(str, enum.Enum):
    MINOR_OFFENSE = "Minor Offense"
    MAJOR_OFFENSE = "Major Offense"
    MAJOR_OFFENSE_SIR = "Major Offense SIR"


class ResidentResponseType(str, enum.Enum):
    ACCEPTS_RESPONSIBILITY = "Accepts Responsibility"
    NOT_GUILTY = "Pleads Not Guilty"
    REFUSED_TO_SIGN = "Refused to Sign"


class DisciplinaryBoardOutcomeType(str, enum.Enum):
    UPHELD = "Upheld"
    DROPPED = "Dropped"
    REDUCED = "Reduced"


# ============== OFFENSE TABLES ==============
class OffenseCategory(Base):
    __tablename__ = "offense_categories"
    
    id = Column(Integer, primary_key=True, index=True)
    category_name = Column(String, nullable=False, unique=True)
    category_type = Column(Enum(OffenseCategoryType), nullable=False, index=True)
    points = Column(Integer, nullable=False)  # 25 for minor, 100 for major
    description = Column(Text, nullable=True)
    order = Column(Integer, nullable=False)  # For ordering in UI
    is_active = Column(Boolean, default=True)
    date_created = Column(DateTime, default=datetime.utcnow)
    date_modified = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    writeups = relationship("Writeup", back_populates="offense_category")


class ResidentResponse(Base):
    __tablename__ = "resident_responses"
    
    id = Column(Integer, primary_key=True, index=True)
    response_type = Column(Enum(ResidentResponseType), nullable=False, unique=True)
    description = Column(Text, nullable=True)
    date_created = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    writeups = relationship("Writeup", back_populates="resident_response")


class DisciplinaryBoardOutcome(Base):
    __tablename__ = "disciplinary_board_outcomes"
    
    id = Column(Integer, primary_key=True, index=True)
    outcome_type = Column(Enum(DisciplinaryBoardOutcomeType), nullable=False, unique=True)
    description = Column(Text, nullable=True)
    date_created = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    writeups = relationship("Writeup", back_populates="board_outcome")


class Staff(Base):
    __tablename__ = "staff"
    
    id = Column(Integer, primary_key=True, index=True)
    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    position = Column(String, nullable=False)  # Case Manager, Therapist, etc.
    phone = Column(Integer, nullable=True)  # 4-digit extension
    email = Column(String, nullable=True)
    date_created = Column(DateTime, default=datetime.utcnow)
    date_modified = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    youth_as_case_manager = relationship("Youth", foreign_keys="Youth.case_manager_id", back_populates="case_manager")
    youth_as_therapist = relationship("Youth", foreign_keys="Youth.therapist_id", back_populates="therapist")


class Contractor(Base):
    __tablename__ = "contractors"
    
    id = Column(Integer, primary_key=True, index=True)
    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    company = Column(String, nullable=True)
    position = Column(String, nullable=True)  # Counselor, Instructor, Service Provider, etc.
    phone = Column(String, nullable=True)
    email = Column(String, nullable=True)
    date_created = Column(DateTime, default=datetime.utcnow)
    date_modified = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class JSW(Base):
    __tablename__ = "jsw"
    
    id = Column(Integer, primary_key=True, index=True)
    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    phone = Column(String, nullable=True)
    date_created = Column(DateTime, default=datetime.utcnow)
    date_modified = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    youth = relationship("Youth", back_populates="jsw")


class SecurityLevel(str, enum.Enum):
    HARDWARE_SECURE = "Hardware Secure"
    STAFF_SECURE = "Staff Secure"


class Youth(Base):
    __tablename__ = "youth"
    
    id = Column(Integer, primary_key=True, index=True)
    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    date_of_birth = Column(DateTime, nullable=True)
    date_of_arrival = Column(DateTime, nullable=True)
    jsw_id = Column(Integer, ForeignKey("jsw.id", ondelete="SET NULL"), nullable=True)
    case_manager_id = Column(Integer, ForeignKey("staff.id", ondelete="SET NULL"), nullable=True)
    therapist_id = Column(Integer, ForeignKey("staff.id", ondelete="SET NULL"), nullable=True)
    security_level = Column(String, nullable=True)  # Hardware Secure, Staff Secure
    photo_path = Column(String, nullable=True)
    date_created = Column(DateTime, default=datetime.utcnow)
    date_modified = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    jsw = relationship("JSW", back_populates="youth")
    case_manager = relationship("Staff", foreign_keys=[case_manager_id], back_populates="youth_as_case_manager")
    therapist = relationship("Staff", foreign_keys=[therapist_id], back_populates="youth_as_therapist")
    writeups = relationship("Writeup", back_populates="youth", cascade="all, delete-orphan")
    visitations = relationship("Visitation", back_populates="youth", cascade="all, delete-orphan")
    approved_visitors = relationship("ApprovedVisitor", back_populates="youth", cascade="all, delete-orphan")
    room_assignments = relationship("RoomAssignment", back_populates="youth", cascade="all, delete-orphan")
    sirs = relationship("SIR", back_populates="youth", cascade="all, delete-orphan")


class Writeup(Base):
    __tablename__ = "writeups"
    
    id = Column(Integer, primary_key=True, index=True)
    youth_id = Column(Integer, ForeignKey("youth.id", ondelete="CASCADE"), nullable=True)
    issuing_staff_id = Column(Integer, ForeignKey("staff.id", ondelete="SET NULL"), nullable=True)
    offense_category_id = Column(Integer, ForeignKey("offense_categories.id", ondelete="RESTRICT"), nullable=True)
    resident_response_id = Column(Integer, ForeignKey("resident_responses.id", ondelete="SET NULL"), nullable=True)
    board_outcome_id = Column(Integer, ForeignKey("disciplinary_board_outcomes.id", ondelete="SET NULL"), nullable=True)
    
    # Writeup Details
    incident_date = Column(DateTime, nullable=False)
    incident_time = Column(String, nullable=True)  # HH:MM format
    incident_location = Column(String, nullable=True)
    incident_description = Column(Text, nullable=True)
    
    # Youth Response
    youth_statement = Column(Text, nullable=True)
    
    # Staff Documentation
    issuing_staff_name = Column(String, nullable=True)  # Denormalized for convenience
    staff_notes = Column(Text, nullable=True)
    
    # Disciplinary Board
    board_hearing_conducted = Column(Boolean, default=False)
    board_hearing_date = Column(DateTime, nullable=True)
    board_notes = Column(Text, nullable=True)
    
    # Status Tracking
    status = Column(String, default="Draft")  # Draft, Submitted, Pending_Board_Review, Closed
    pdf_filename = Column(String, nullable=True)
    
    date_created = Column(DateTime, default=datetime.utcnow)
    date_modified = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    youth = relationship("Youth", back_populates="writeups")
    offense_category = relationship("OffenseCategory", back_populates="writeups")
    issuing_staff = relationship("Staff", foreign_keys=[issuing_staff_id])
    resident_response = relationship("ResidentResponse", back_populates="writeups")
    board_outcome = relationship("DisciplinaryBoardOutcome", back_populates="writeups")


class Visitation(Base):
    __tablename__ = "visitation"
    
    id = Column(Integer, primary_key=True, index=True)
    youth_id = Column(Integer, ForeignKey("youth.id", ondelete="CASCADE"), nullable=False)
    approved_visitor_id = Column(Integer, ForeignKey("approved_visitors.id", ondelete="CASCADE"), nullable=True)
    visitor_name = Column(String, nullable=True)  # Legacy field, kept for backwards compatibility
    visit_date = Column(DateTime, nullable=False)
    duration_minutes = Column(Integer, nullable=True)
    notes = Column(Text, nullable=True)
    date_created = Column(DateTime, default=datetime.utcnow)
    date_modified = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    youth = relationship("Youth", back_populates="visitations")
    approved_visitor = relationship("ApprovedVisitor", back_populates="visitations")


class ApprovedVisitor(Base):
    __tablename__ = "approved_visitors"
    
    id = Column(Integer, primary_key=True, index=True)
    youth_id = Column(Integer, ForeignKey("youth.id", ondelete="CASCADE"), nullable=False)
    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    relation_to_youth = Column(String, nullable=False)
    phone = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)
    notes = Column(Text, nullable=True)
    date_created = Column(DateTime, default=datetime.utcnow)
    date_modified = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    youth = relationship("Youth", back_populates="approved_visitors")
    visitations = relationship("Visitation", back_populates="approved_visitor")


class RoomAssignment(Base):
    __tablename__ = "room_assignment"
    
    id = Column(Integer, primary_key=True, index=True)
    youth_id = Column(Integer, ForeignKey("youth.id", ondelete="CASCADE"), nullable=False)
    dorm = Column(String, nullable=False)  # Alpha, Bravo, Charlie, Delta
    pod = Column(Integer, nullable=False)
    room_number = Column(Integer, nullable=False)
    assignment_date = Column(DateTime, default=datetime.utcnow)
    date_created = Column(DateTime, default=datetime.utcnow)
    date_modified = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    youth = relationship("Youth", back_populates="room_assignments")


class SIR(Base):
    __tablename__ = "sirs"
    
    id = Column(Integer, primary_key=True, index=True)
    youth_id = Column(Integer, ForeignKey("youth.id", ondelete="CASCADE"), nullable=False)
    title = Column(String, nullable=False)
    description = Column(String, nullable=True)
    severity = Column(String, nullable=True)  # Low, Medium, High
    status = Column(String, default="Open")  # Open, In Progress, Closed
    date_created = Column(DateTime, default=datetime.utcnow)
    date_modified = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    youth = relationship("Youth", back_populates="sirs")
