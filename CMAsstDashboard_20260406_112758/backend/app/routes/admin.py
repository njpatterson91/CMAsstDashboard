"""
Admin-only routes — user management, feature management.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
import logging

from app.database import get_db
from app.utils.auth import require_admin, hash_password
from app.models.user import User, DisabledFeature, ALL_FEATURES
from app.models.enums import UserRole
from app.schemas import UserResponse, UserUpdate, UserCreate, FeatureInfo

logger = logging.getLogger(__name__)

router = APIRouter()


# ── Feature catalogue ─────────────────────────────────────────────
@router.get("/features", response_model=List[FeatureInfo])
async def list_features(current_user: User = Depends(require_admin)):
    """Return all available feature keys + labels."""
    return [FeatureInfo(key=k, label=v) for k, v in ALL_FEATURES.items()]


# ── User CRUD ─────────────────────────────────────────────────────
@router.get("/users", response_model=List[UserResponse])
async def list_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Return every user (with their feature flags)."""
    return db.query(User).order_by(User.id).all()


@router.post("/users", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_user(
    payload: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Admin-only: create a new user account."""
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        )

    user = User(
        email=payload.email,
        hashed_password=hash_password(payload.password),
        full_name=payload.full_name,
        role=payload.role,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    logger.info("Admin %s created user %s", current_user.email, user.email)
    return user


@router.get("/users/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/users/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: int,
    payload: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Update a user's profile, role, active status, or disabled features."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Prevent admins from demoting themselves
    if user.id == current_user.id and payload.role and payload.role != "admin":
        raise HTTPException(
            status_code=400,
            detail="You cannot remove your own admin role",
        )
    if user.id == current_user.id and payload.is_active is False:
        raise HTTPException(
            status_code=400,
            detail="You cannot deactivate your own account",
        )

    if payload.full_name is not None:
        user.full_name = payload.full_name
    if payload.role is not None:
        try:
            UserRole(payload.role)
        except ValueError:
            valid = ", ".join(r.value for r in UserRole)
            raise HTTPException(status_code=400, detail=f"Role must be one of: {valid}")
        user.role = payload.role
    if payload.is_active is not None:
        user.is_active = payload.is_active
    if payload.password is not None:
        user.hashed_password = hash_password(payload.password)

    if payload.disabled_features is not None:
        # Validate all keys
        invalid = set(payload.disabled_features) - set(ALL_FEATURES.keys())
        if invalid:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid feature keys: {', '.join(sorted(invalid))}",
            )
        # Replace the entire set
        db.query(DisabledFeature).filter(DisabledFeature.user_id == user.id).delete()
        for key in payload.disabled_features:
            db.add(DisabledFeature(user_id=user.id, feature_key=key))

    db.commit()
    db.refresh(user)
    logger.info("Admin %s updated user %s", current_user.email, user.email)
    return user


@router.delete("/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Permanently delete a user."""
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="You cannot delete your own account")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    db.delete(user)
    db.commit()
    logger.info("Admin %s deleted user %s", current_user.email, user.email)


@router.get("/health")
async def admin_health(current_user: User = Depends(require_admin)):
    """Health check endpoint for admin panel."""
    return {"status": "healthy"}
