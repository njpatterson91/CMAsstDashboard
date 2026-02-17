"""
Database models - Common enums and base types
"""
import enum


class OffenseCategoryType(str, enum.Enum):
    MINOR_OFFENSE = "Minor Offense"
    MAJOR_OFFENSE = "Major Offense"
    MAJOR_OFFENSE_SIR = "Major Offense SIR"


class ResidentResponseType(str, enum.Enum):
    ACCEPTS_RESPONSIBILITY = "Accepts Responsibility"
    NOT_GUILTY = "Pleads Not Guilty"
    REFUSED_TO_SIGN = "Refused to Sign"


class DisciplinaryBoardOutcomeType(str, enum.Enum):
    UPHELD = "Upheld"
    DROPPED = "Dropped"
    REDUCED = "Reduced"


class SecurityLevel(str, enum.Enum):
    HARDWARE_SECURE = "Hardware Secure"
    STAFF_SECURE = "Staff Secure"
