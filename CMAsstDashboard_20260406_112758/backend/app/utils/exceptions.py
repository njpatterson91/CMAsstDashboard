"""
Custom exception classes for consistent error handling.
"""
from fastapi import HTTPException


class NotFoundError(HTTPException):
    """Raised when a requested entity does not exist."""

    def __init__(self, entity: str, id: int | str | None = None):
        detail = f"{entity} not found" if id is None else f"{entity} with id {id} not found"
        super().__init__(status_code=404, detail=detail)


class ValidationError(HTTPException):
    """Raised when input validation fails beyond Pydantic checks."""

    def __init__(self, message: str, field: str | None = None):
        detail = f"{field}: {message}" if field else message
        super().__init__(status_code=422, detail=detail)


class ConflictError(HTTPException):
    """Raised when an action conflicts with existing state (duplicate, etc.)."""

    def __init__(self, message: str):
        super().__init__(status_code=409, detail=message)
