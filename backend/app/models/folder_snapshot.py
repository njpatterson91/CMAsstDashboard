"""
FolderSnapshot model - stores parsed file-path tree snapshots linked to a youth.
"""
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from app.database import Base


class FolderSnapshot(Base):
    __tablename__ = "folder_snapshots"

    id = Column(Integer, primary_key=True, index=True)
    youth_id = Column(Integer, ForeignKey("youth.id", ondelete="CASCADE"), nullable=False, index=True)
    label = Column(String(255), nullable=True)  # optional description / label
    raw_paths = Column(Text, nullable=False)     # original pasted paths (newline-separated)
    tree_json = Column(Text, nullable=False)     # JSON string of the parsed tree
    date_created = Column(DateTime, server_default=func.now(), nullable=False)

    # Relationships
    youth = relationship("Youth", back_populates="folder_snapshots")
