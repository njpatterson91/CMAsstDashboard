"""
Auth utility — password hashing, JWT helpers, FastAPI dependency.

Tokens carry a JTI (JWT ID) that is checked against the blocklist on every
request so that both access and refresh tokens can be revoked server-side.
"""
from datetime import datetime, timedelta, timezone
from typing import Optional
from uuid import uuid4

from fastapi import Depends, HTTPException, Query, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
import bcrypt
from sqlalchemy.orm import Session

from app.config import (
    SECRET_KEY,
    REFRESH_SECRET_KEY,
    ALGORITHM,
    ACCESS_TOKEN_EXPIRE_MINUTES,
    REFRESH_TOKEN_EXPIRE_MINUTES,
)
from app.database import get_db
from app.models.user import User
from app.models.token_blocklist import TokenBlocklist

# --------------- password hashing ---------------

def hash_password(plain: str) -> str:
    return bcrypt.hashpw(plain.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


# --------------- JWT ---------------
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login", auto_error=False)


def _create_token(
    data: dict,
    secret: str,
    expires_delta: timedelta,
    token_type: str,
) -> str:
    """Internal helper – builds a JWT with a unique JTI and type claim."""
    to_encode = data.copy()
    now = datetime.now(timezone.utc)
    to_encode.update({
        "exp": now + expires_delta,
        "iat": now,
        "jti": str(uuid4()),
        "type": token_type,
    })
    return jwt.encode(to_encode, secret, algorithm=ALGORITHM)


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    delta = expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    return _create_token(data, SECRET_KEY, delta, "access")


def create_refresh_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    delta = expires_delta or timedelta(minutes=REFRESH_TOKEN_EXPIRE_MINUTES)
    return _create_token(data, REFRESH_SECRET_KEY, delta, "refresh")


def decode_access_token(token: str) -> dict:
    """Decode & validate an access token, returning the full payload."""
    return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])


def decode_refresh_token(token: str) -> dict:
    """Decode & validate a refresh token, returning the full payload."""
    return jwt.decode(token, REFRESH_SECRET_KEY, algorithms=[ALGORITHM])


# --------------- Blocklist helpers ---------------

def is_token_revoked(jti: str, db: Session) -> bool:
    return db.query(TokenBlocklist).filter(TokenBlocklist.jti == jti).first() is not None


def revoke_token(token_raw: str, token_type: str, db: Session) -> None:
    """Decode a raw JWT (access or refresh), then add its JTI to the blocklist."""
    try:
        secret = SECRET_KEY if token_type == "access" else REFRESH_SECRET_KEY
        payload = jwt.decode(secret=secret, token=token_raw, algorithms=[ALGORITHM])
    except JWTError:
        return  # already expired / invalid — nothing to revoke

    jti = payload.get("jti")
    if not jti:
        return

    # Guard against double inserts
    if is_token_revoked(jti, db):
        return

    db.add(TokenBlocklist(
        jti=jti,
        token_type=token_type,
        user_email=payload.get("sub", ""),
        expires_at=datetime.fromtimestamp(payload["exp"], tz=timezone.utc),
    ))
    db.commit()


def cleanup_expired_tokens(db: Session) -> int:
    """Delete blocklist rows whose tokens have already expired (housekeeping)."""
    now = datetime.now(timezone.utc)
    count = db.query(TokenBlocklist).filter(TokenBlocklist.expires_at < now).delete()
    db.commit()
    return count


# --------------- FastAPI dependencies ---------------
async def get_current_user(
    token: Optional[str] = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    """
    Validate the JWT and return the corresponding User row.
    Raises 401 if token is missing/invalid/revoked or user not found/inactive.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if token is None:
        raise credentials_exception

    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: Optional[str] = payload.get("sub")
        token_type: Optional[str] = payload.get("type")
        jti: Optional[str] = payload.get("jti")
        if email is None or token_type != "access":
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    # Check server-side revocation
    if jti and is_token_revoked(jti, db):
        raise credentials_exception

    user = db.query(User).filter(User.email == email).first()
    if user is None or not user.is_active:
        raise credentials_exception

    return user


async def get_current_user_from_token_param(
    token: Optional[str] = Query(None, alias="token"),
    db: Session = Depends(get_db),
) -> User:
    """
    Validate a JWT passed as a query parameter.
    Used for endpoints that serve files directly to the browser (iframes, img tags)
    where the Authorization header cannot be set.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if token is None:
        raise credentials_exception

    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: Optional[str] = payload.get("sub")
        token_type: Optional[str] = payload.get("type")
        jti: Optional[str] = payload.get("jti")
        if email is None or token_type != "access":
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    # Check server-side revocation
    if jti and is_token_revoked(jti, db):
        raise credentials_exception

    user = db.query(User).filter(User.email == email).first()
    if user is None or not user.is_active:
        raise credentials_exception

    return user


async def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """Restrict access to admin-only endpoints."""
    if current_user.role not in ("admin",):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin privileges required",
        )
    return current_user


def require_role(*allowed_roles: str):
    """
    Dependency factory — returns a FastAPI dependency that checks
    the current user has one of the specified roles.

    Usage::

        @router.get("/reports/commissary/pdf")
        async def export_report(user: User = Depends(require_role("admin", "case_manager"))):
            ...
    """
    async def _check(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have the required role for this action",
            )
        return current_user
    return _check


def require_feature(feature_key: str):
    """
    Dependency factory — returns a FastAPI dependency that checks
    the current user has access to *feature_key*.

    Usage::

        @router.get("/youth")
        async def list_youth(user: User = Depends(require_feature("youth"))):
            ...
    """
    async def _check(current_user: User = Depends(get_current_user)) -> User:
        if not current_user.has_feature(feature_key):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"You do not have access to the '{feature_key}' feature",
            )
        return current_user
    return _check
