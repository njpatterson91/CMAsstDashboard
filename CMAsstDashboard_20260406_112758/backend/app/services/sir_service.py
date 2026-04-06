"""
SIR Service – Business logic for Serious Incident Reports
"""
from app.models import SIR
from app.schemas import SIRCreate, SIRUpdate
from app.services.base import CRUDBase


class SIRService(CRUDBase[SIR, SIRCreate, SIRUpdate]):
    model = SIR
