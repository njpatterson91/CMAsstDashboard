"""
Services Package

Business logic layer for the application.
Services encapsulate complex operations and keep routes thin.
"""

from app.services.youth_service import YouthService

__all__ = [
    "YouthService",
]
