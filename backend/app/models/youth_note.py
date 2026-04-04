from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class YouthNote(Base):
    """
    Simple notes specifically for youth profiles.
    Separate from the complex Note system.
    """
    __tablename__ = "youth_notes"

    id = Column(Integer, primary_key=True, index=True)
    youth_id = Column(Integer, ForeignKey("youth.id", ondelete="CASCADE"), nullable=False, index=True)
    content = Column(Text, nullable=False)
    author = Column(String(255), nullable=False)  # Staff name who wrote the note
    date_created = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    
    # Relationship
    youth = relationship("Youth", back_populates="youth_notes")
    
    def __repr__(self):
        return f"<YouthNote(id={self.id}, youth_id={self.youth_id}, author={self.author})>"
