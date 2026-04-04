"""
Seed a default admin user.

Run: python -m app.seed_users
"""
from app.database import SessionLocal, engine, Base
from app.models.user import User
from app.utils.auth import hash_password
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

DEFAULT_ADMIN_EMAIL = "admin@cmassistant.com"
DEFAULT_ADMIN_PASSWORD = "admin"          # Change in production!
DEFAULT_ADMIN_NAME = "System Admin"


def seed_admin() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        existing = db.query(User).filter(User.email == DEFAULT_ADMIN_EMAIL).first()
        if existing:
            logger.info("Admin user already exists — skipping.")
            return

        admin = User(
            email=DEFAULT_ADMIN_EMAIL,
            hashed_password=hash_password(DEFAULT_ADMIN_PASSWORD),
            full_name=DEFAULT_ADMIN_NAME,
            role="admin",
            is_active=True,
        )
        db.add(admin)
        db.commit()
        logger.info(f"Created default admin user: {DEFAULT_ADMIN_EMAIL}")
    finally:
        db.close()


if __name__ == "__main__":
    seed_admin()
