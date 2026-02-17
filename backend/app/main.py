from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from dotenv import load_dotenv
import os

from app.database import engine, Base, SessionLocal
from app.routes import auth, youth, staff, writeups, visitations, approved_visitors, sirs, room_assignments, admin, notes

# Load environment variables
load_dotenv()

# NOTE: Database tables are now managed by Alembic migrations
# Run `alembic upgrade head` to apply migrations before starting the server
# See backend/README_MIGRATIONS.md for more information

# Initialize FastAPI app
app = FastAPI(
    title="CM Assistant Dashboard API",
    description="Case Manager Assistant Dashboard API",
    version="1.0.0"
)

# Configure CORS
origins = [
    "http://localhost:3000",  # React dev server
    "http://localhost:3001",  # React dev server (fallback)
    "http://localhost:3002",  # React dev server (when ports in use)
    "http://localhost:5173",  # Vite dev server
    "http://localhost:8000",  # FastAPI
    "http://127.0.0.1:3000",
    "http://127.0.0.1:3001",
    "http://127.0.0.1:3002",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:8000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allow_headers=["*"],
    expose_headers=["*"],
)

# Add a simple OPTIONS catch-all endpoint
@app.options("/{full_path:path}")
async def options_handler(full_path: str):
    return Response(status_code=200)


# Include routers
app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(youth.router, prefix="/api/youth", tags=["youth"])
app.include_router(staff.router, prefix="/api/staff", tags=["staff"])
app.include_router(writeups.router, prefix="/api/writeups", tags=["writeups"])
app.include_router(visitations.router, prefix="/api/visitations", tags=["visitations"])
app.include_router(approved_visitors.router, prefix="/api/approved-visitors", tags=["approved_visitors"])
app.include_router(sirs.router, prefix="/api/sirs", tags=["sirs"])
app.include_router(room_assignments.router, prefix="/api/room-assignments", tags=["room_assignments"])
app.include_router(admin.router, prefix="/api/admin", tags=["admin"])
app.include_router(notes.router, prefix="/api/notes", tags=["notes"])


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
