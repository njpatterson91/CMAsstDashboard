"""
Shared test fixtures for the CM Assistant Dashboard backend tests.

Provides:
- In-memory SQLite test database with all tables
- TestClient with DB override
- Pre-created admin and regular user fixtures with auth tokens
- Sample data factories for youth, staff, writeups, etc.
"""
import pytest
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from fastapi.testclient import TestClient

from app.main import app
from app.database import Base, get_db
from app.models.user import User
from app.utils.auth import hash_password, create_access_token


# --------------- Database fixtures ---------------

@pytest.fixture()
def db_engine():
    """Create an in-memory SQLite engine for tests."""
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    # Enable foreign keys for SQLite
    @event.listens_for(engine, "connect")
    def set_sqlite_pragma(dbapi_connection, connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    # Create all tables
    Base.metadata.create_all(bind=engine)
    yield engine
    Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def db_session(db_engine):
    """Create a fresh DB session for each test."""
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=db_engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture()
def client(db_session):
    """FastAPI TestClient with the test DB session injected."""
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


# --------------- User fixtures ---------------

ADMIN_EMAIL = "admin@test.com"
ADMIN_PASSWORD = "Admin123!"
USER_EMAIL = "user@test.com"
USER_PASSWORD = "User1234!"


@pytest.fixture()
def admin_user(db_session) -> User:
    """Create and return an admin user in the test DB."""
    user = User(
        email=ADMIN_EMAIL,
        hashed_password=hash_password(ADMIN_PASSWORD),
        full_name="Test Admin",
        role="admin",
        is_active=True,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture()
def regular_user(db_session) -> User:
    """Create and return a regular (case_manager) user in the test DB."""
    user = User(
        email=USER_EMAIL,
        hashed_password=hash_password(USER_PASSWORD),
        full_name="Test User",
        role="case_manager",
        is_active=True,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture()
def admin_token(admin_user) -> str:
    """JWT token for the admin user."""
    return create_access_token({"sub": admin_user.email, "role": admin_user.role})


@pytest.fixture()
def user_token(regular_user) -> str:
    """JWT token for the regular user."""
    return create_access_token({"sub": regular_user.email, "role": regular_user.role})


@pytest.fixture()
def admin_headers(admin_token) -> dict:
    """Authorization headers for admin requests."""
    return {"Authorization": f"Bearer {admin_token}"}


@pytest.fixture()
def user_headers(user_token) -> dict:
    """Authorization headers for regular user requests."""
    return {"Authorization": f"Bearer {user_token}"}


# --------------- Data factory helpers ---------------

def make_youth_data(**overrides) -> dict:
    """Create a youth data payload with sensible defaults."""
    data = {
        "first_name": "John",
        "last_name": "Doe",
        "date_of_birth": "2008-01-15",
        "date_of_arrival": "2024-06-01",
        "security_level": "medium",
        "status": 0,
    }
    data.update(overrides)
    return data


def make_staff_data(**overrides) -> dict:
    """Create staff data with sensible defaults."""
    data = {
        "first_name": "Jane",
        "last_name": "Smith",
        "position": "Case Manager",
        "phone": 5100,
        "email": "jane.smith@facility.com",
    }
    data.update(overrides)
    return data


def make_sir_data(youth_id: int, offense_category_id: int, **overrides) -> dict:
    """Create SIR data with sensible defaults."""
    data = {
        "youth_id": youth_id,
        "offense_category_id": offense_category_id,
        "title": "Test Incident",
        "description": "A test incident report",
        "status": "Open",
    }
    data.update(overrides)
    return data


def make_offense_category_data(**overrides) -> dict:
    """Create offense category data for a Major Offense SIR."""
    data = {
        "category_name": "SIR - Assault",
        "category_type": "Major Offense SIR",
        "points": 100,
        "description": "Physical assault",
        "order": 1,
        "is_active": True,
    }
    data.update(overrides)
    return data


def make_visitation_data(youth_id: int, visitor_id: int, **overrides) -> dict:
    """Create visitation data with sensible defaults."""
    data = {
        "youth_id": youth_id,
        "approved_visitor_id": visitor_id,
        "visitor_name": "Parent Doe",
        "visit_date": "2024-07-15T10:00:00",
        "duration_minutes": 60,
        "notes": "Regular visit",
    }
    data.update(overrides)
    return data


def make_room_assignment_data(youth_id: int, **overrides) -> dict:
    """Create room assignment data with sensible defaults."""
    data = {
        "youth_id": youth_id,
        "dorm": "Lincoln",
        "pod": 1,
        "room_number": 1,
        "notes": "Initial assignment",
    }
    data.update(overrides)
    return data


def make_approved_visitor_data(youth_id: int, **overrides) -> dict:
    """Create approved visitor data with sensible defaults."""
    data = {
        "youth_id": youth_id,
        "first_name": "Parent",
        "last_name": "Doe",
        "relation_to_youth": "Parent",
        "phone": "555-0200",
    }
    data.update(overrides)
    return data


def make_note_data(**overrides) -> dict:
    """Create note data with sensible defaults.

    ``created_by_user_id`` is set server-side from the JWT, so it is NOT
    included in the payload sent by clients.
    """
    data = {
        "title": "Test Note",
        "content": "Some content",
        "start_date": "2024-07-15T09:00:00",
    }
    data.update(overrides)
    return data
