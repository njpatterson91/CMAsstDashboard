"""
Youth Service - Business logic for youth operations
"""
from sqlalchemy.orm import Session
from app.models import Youth, Staff, JSW
from app.schemas import YouthCreate, YouthUpdate
from typing import List, Optional


class YouthService:
    @staticmethod
    def get_all(db: Session, skip: int = 0, limit: int = 100) -> List[Youth]:
        """Get all youth with pagination"""
        return db.query(Youth).offset(skip).limit(limit).all()
    
    @staticmethod
    def get_by_id(db: Session, youth_id: int) -> Optional[Youth]:
        """Get a specific youth by ID"""
        return db.query(Youth).filter(Youth.id == youth_id).first()
    
    @staticmethod
    def create(db: Session, youth_data: YouthCreate) -> Youth:
        """Create a new youth record"""
        youth = Youth(**youth_data.model_dump())
        db.add(youth)
        db.commit()
        db.refresh(youth)
        return youth
    
    @staticmethod
    def update(db: Session, youth_id: int, youth_data: YouthUpdate) -> Optional[Youth]:
        """Update an existing youth record"""
        youth = db.query(Youth).filter(Youth.id == youth_id).first()
        if not youth:
            return None
        
        update_data = youth_data.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(youth, field, value)
        
        db.commit()
        db.refresh(youth)
        return youth
    
    @staticmethod
    def delete(db: Session, youth_id: int) -> bool:
        """Delete a youth record"""
        youth = db.query(Youth).filter(Youth.id == youth_id).first()
        if not youth:
            return False
        
        db.delete(youth)
        db.commit()
        return True
    
    @staticmethod
    def search(db: Session, query: str) -> List[Youth]:
        """Search youth by first or last name"""
        search_pattern = f"%{query}%"
        return db.query(Youth).filter(
            (Youth.first_name.ilike(search_pattern)) | 
            (Youth.last_name.ilike(search_pattern))
        ).all()
