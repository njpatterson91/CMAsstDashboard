from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db, engine, Base

router = APIRouter()


@router.post("/reset-database")
async def reset_database(db: Session = Depends(get_db)):
    """
    Reset the database: drop all tables and recreate them.
    WARNING: This will delete all data!
    """
    try:
        # Drop all tables
        Base.metadata.drop_all(bind=engine)
        
        # Recreate all tables
        Base.metadata.create_all(bind=engine)
        
        return {
            "status": "success",
            "message": "Database has been reset and recreated (empty)"
        }
    except Exception as e:
        return {
            "status": "error",
            "message": str(e)
        }


@router.get("/health")
async def admin_health():
    """Health check endpoint for admin panel"""
    return {"status": "healthy"}
