import asyncio
import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from starlette.middleware.base import BaseHTTPMiddleware

from app.config import CORS_ORIGINS, CORS_ORIGIN_REGEX
from app.database import engine, Base, SessionLocal
from app.utils.auth import cleanup_expired_tokens
from app.routes import auth, youth, staff, writeups, writeup_pdfs, writeup_reports, visitations, approved_visitors, sirs, room_assignments, admin, notes, phase_timeline, reports, folder_snapshots, audit_configs, spreadsheets, spreadsheet_ws, knowledge_base

logger = logging.getLogger(__name__)

# NOTE: Database tables are now managed by Alembic migrations
# Run `alembic upgrade head` to apply migrations before starting the server
# See backend/README_MIGRATIONS.md for more information

# Rate limiter
limiter = Limiter(key_func=get_remote_address, default_limits=["60/minute"])

# Background task: prune expired tokens from the blocklist every hour
_TOKEN_CLEANUP_INTERVAL = int(os.getenv("TOKEN_CLEANUP_INTERVAL_SECONDS", "3600"))

async def _periodic_token_cleanup():
    """Background coroutine that prunes expired tokens on a schedule."""
    while True:
        await asyncio.sleep(_TOKEN_CLEANUP_INTERVAL)
        try:
            db = SessionLocal()
            try:
                count = cleanup_expired_tokens(db)
                if count:
                    logger.info("Token cleanup: pruned %d expired blocklist entries", count)
            finally:
                db.close()
        except Exception:
            logger.exception("Error during periodic token cleanup")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan — start/stop background tasks."""
    task = asyncio.create_task(_periodic_token_cleanup())
    logger.info("Started periodic token cleanup (every %ds)", _TOKEN_CLEANUP_INTERVAL)
    yield
    task.cancel()
    try:
        await task
    except asyncio.CancelledError:
        pass


# Initialize FastAPI app
app = FastAPI(
    title="CM Assistant Dashboard API",
    description="Case Manager Assistant Dashboard API",
    version="1.0.0",
    lifespan=lifespan,
)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_origin_regex=CORS_ORIGIN_REGEX,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allow_headers=["Authorization", "Content-Type"],
)


# Security headers middleware
class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "SAMEORIGIN"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
        return response

app.add_middleware(SecurityHeadersMiddleware)

# Add a simple OPTIONS catch-all endpoint
@app.options("/{full_path:path}")
async def options_handler(full_path: str):
    return Response(status_code=200)


# Include routers
app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(youth.router, prefix="/api/youth", tags=["youth"])
app.include_router(staff.router, prefix="/api/staff", tags=["staff"])
app.include_router(writeup_pdfs.router, prefix="/api/writeups", tags=["writeup_pdfs"])
app.include_router(writeup_reports.router, prefix="/api/writeups", tags=["writeup_reports"])
app.include_router(writeups.router, prefix="/api/writeups", tags=["writeups"])
app.include_router(visitations.router, prefix="/api/visitations", tags=["visitations"])
app.include_router(approved_visitors.router, prefix="/api/approved-visitors", tags=["approved_visitors"])
app.include_router(sirs.router, prefix="/api/sirs", tags=["sirs"])
app.include_router(room_assignments.router, prefix="/api/room-assignments", tags=["room_assignments"])
app.include_router(admin.router, prefix="/api/admin", tags=["admin"])
app.include_router(notes.router, prefix="/api/notes", tags=["notes"])
app.include_router(phase_timeline.router, prefix="/api/phase-timeline", tags=["phase_timeline"])
app.include_router(reports.router, prefix="/api/reports", tags=["reports"])
app.include_router(folder_snapshots.router, prefix="/api/folder-snapshots", tags=["folder_snapshots"])
app.include_router(audit_configs.router, prefix="/api/audit-configs", tags=["audit_configs"])
app.include_router(spreadsheets.router, prefix="/api/spreadsheets", tags=["spreadsheets"])
app.include_router(spreadsheet_ws.router, tags=["spreadsheet_ws"])
app.include_router(knowledge_base.router, prefix="/api/kb", tags=["knowledge_base"])


@app.get("/")
async def root():
    return {
        "message": "CM Assistant Dashboard API",
        "version": "1.0.0",
        "docs": "/docs"
    }


@app.get("/health")
async def health_check():
    return {"status": "healthy"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
