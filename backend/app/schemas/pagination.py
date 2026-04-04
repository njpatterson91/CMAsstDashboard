"""
Pagination schemas for list endpoints.
"""
from pydantic import BaseModel, Field
from typing import Generic, TypeVar, List

T = TypeVar("T")


class PaginationParams(BaseModel):
    """Query parameters accepted by every list endpoint."""
    skip: int = Field(0, ge=0, description="Number of records to skip")
    limit: int = Field(100, ge=1, le=500, description="Max records to return")


class PaginatedResponse(BaseModel, Generic[T]):
    """Wrapper returned by paginated list endpoints."""
    items: List[T]
    total: int
    skip: int
    limit: int
