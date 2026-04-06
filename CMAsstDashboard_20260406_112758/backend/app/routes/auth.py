"""
Authentication routes — login / logout / refresh / me.
"""
from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from datetime import timedelta
from jose import JWTError
import logging

from app.database import get_db
from app.config import ACCESS_TOKEN_EXPIRE_MINUTES, REFRESH_TOKEN_EXPIRE_MINUTES
from app.models.user import User
from app.schemas import UserLogin, Token, UserResponse
from app.utils.auth import (
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_refresh_token,
    revoke_token,
    is_token_revoked,
    get_current_user,
    cleanup_expired_tokens,
)

from slowapi import Limiter
from slowapi.util import get_remote_address

logger = logging.getLogger(__name__)

router = APIRouter()
limiter = Limiter(key_func=get_remote_address)


class RefreshRequest(BaseModel):
    refresh_token: str


class LogoutRequest(BaseModel):
    access_token: str | None = None
    refresh_token: str | None = None


@router.post("/login", response_model=Token)
@limiter.limit("5/minute")
async def login(request: Request, credentials: UserLogin, db: Session = Depends(get_db)):
    """Authenticate with email + password and receive access + refresh JWTs."""
    user = db.query(User).filter(User.email == credentials.email).first()

    if not user or not user.is_active or not verify_password(credentials.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token_data = {"sub": user.email, "role": user.role}

    access_token = create_access_token(
        data=token_data,
        expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES),
    )
    refresh_token = create_refresh_token(
        data=token_data,
        expires_delta=timedelta(minutes=REFRESH_TOKEN_EXPIRE_MINUTES),
    )

    # Opportunistic cleanup of expired blocklist entries
    try:
        cleanup_expired_tokens(db)
    except Exception:
        pass  # non-critical

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
    }


@router.post("/refresh", response_model=Token)
@limiter.limit("10/minute")
async def refresh(request: Request, body: RefreshRequest, db: Session = Depends(get_db)):
    """
    Exchange a valid refresh token for a new access + refresh token pair.
    The old refresh token is revoked (rotation).
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired refresh token",
    )

    try:
        payload = decode_refresh_token(body.refresh_token)
        email: str | None = payload.get("sub")
        token_type: str | None = payload.get("type")
        jti: str | None = payload.get("jti")

        if email is None or token_type != "refresh":
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    # Was this refresh token already revoked?
    if jti and is_token_revoked(jti, db):
        raise credentials_exception

    # Does the user still exist and is active?
    user = db.query(User).filter(User.email == email).first()
    if user is None or not user.is_active:
        raise credentials_exception

    # Revoke the old refresh token (rotation)
    revoke_token(body.refresh_token, "refresh", db)

    # Issue a fresh pair
    token_data = {"sub": user.email, "role": user.role}
    new_access = create_access_token(
        data=token_data,
        expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES),
    )
    new_refresh = create_refresh_token(
        data=token_data,
        expires_delta=timedelta(minutes=REFRESH_TOKEN_EXPIRE_MINUTES),
    )

    return {
        "access_token": new_access,
        "refresh_token": new_refresh,
        "token_type": "bearer",
    }


@router.post("/logout")
async def logout(
    body: LogoutRequest | None = None,
    db: Session = Depends(get_db),
):
    """
    Revoke the supplied tokens server-side.
    The client should also discard them from storage.
    No auth required — the tokens to revoke are sent in the request body.
    """
    if body:
        if body.access_token:
            revoke_token(body.access_token, "access", db)
        if body.refresh_token:
            revoke_token(body.refresh_token, "refresh", db)

    return {"message": "Logged out successfully"}


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    """Return the currently authenticated user's profile + features."""
    return current_user
