"""
Centralized application settings.

All secrets and tunables are loaded from environment / .env file.
Never hardcode secrets — the fallback values below are for local dev only.
"""
import os
from pathlib import Path
from dotenv import load_dotenv

# Load .env once at import time — use explicit path so it works
# regardless of the current working directory.
_BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(_BACKEND_DIR / ".env")

# ── Paths ──────────────────────────────────────────────────────────
BASE_DIR = _BACKEND_DIR.parent                          # project root
DATA_DIR = BASE_DIR / "data"
PDFS_DIR = Path(os.getenv("PDFS_DIR", DATA_DIR / "writeup_pdfs"))
TEMP_PDFS_DIR = Path(os.getenv("TEMP_PDFS_DIR", DATA_DIR / "temp_pdfs"))
ARCHIVED_PDFS_DIR = Path(os.getenv("ARCHIVED_PDFS_DIR", DATA_DIR / "archived_pdfs"))
PROCESSING_PDFS_DIR = Path(os.getenv("PROCESSING_PDFS_DIR", DATA_DIR / "processing_pdfs"))
PHOTOS_DIR = Path(os.getenv("PHOTOS_DIR", DATA_DIR / "photos"))

# ── Database ───────────────────────────────────────────────────────
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    f"sqlite:///{DATA_DIR / 'cm_dashboard.db'}",
)

# ── Auth / JWT ─────────────────────────────────────────────────────
SECRET_KEY: str = os.getenv("SECRET_KEY", "dev-only-change-me-in-production")
ALGORITHM: str = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))
REFRESH_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("REFRESH_TOKEN_EXPIRE_MINUTES", "10080"))  # 7 days

_ENVIRONMENT = os.getenv("ENVIRONMENT", "development")
if _ENVIRONMENT != "development" and SECRET_KEY == "dev-only-change-me-in-production":
    raise RuntimeError(
        "SECRET_KEY must be set to a strong random value in non-development environments. "
        "Set ENVIRONMENT=development to bypass this check."
    )

# Refresh token secret MUST be independent of access token secret.
# In dev, generate a distinct default; in production, require it via env.
_refresh_default = "dev-refresh-key-change-me-in-production" if _ENVIRONMENT == "development" else ""
REFRESH_SECRET_KEY: str = os.getenv("REFRESH_SECRET_KEY", _refresh_default)
if not REFRESH_SECRET_KEY:
    raise RuntimeError(
        "REFRESH_SECRET_KEY must be set in non-development environments. "
        "Generate a unique random value separate from SECRET_KEY."
    )
if _ENVIRONMENT != "development" and REFRESH_SECRET_KEY == SECRET_KEY:
    raise RuntimeError(
        "REFRESH_SECRET_KEY must be different from SECRET_KEY."
    )

# ── CORS ───────────────────────────────────────────────────────────
_cors_raw = os.getenv("CORS_ORIGINS", "")
CORS_ORIGINS: list[str] = (
    [o.strip() for o in _cors_raw.split(",") if o.strip()]
    if _cors_raw
    else [
        "http://localhost:3000",
        "http://localhost:3001",
        "http://localhost:3002",
        "http://localhost:5173",
        "http://localhost:8000",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001",
        "http://127.0.0.1:3002",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:8000",
        "http://localhost:5488",
        "http://127.0.0.1:5488",
    ]
)

# Regex to also allow any private network IP (LAN access)
CORS_ORIGIN_REGEX: str = r"^https?://(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|192\.168\.\d+\.\d+)(:\d+)?$"

# ── Upload limits ──────────────────────────────────────────────────
MAX_PDF_SIZE: int = 50 * 1024 * 1024     # 50 MB
MAX_PHOTO_SIZE: int = 10 * 1024 * 1024   # 10 MB

# ── Meilisearch (Knowledge Base search) ────────────────────────────
MEILISEARCH_URL: str = os.getenv("MEILISEARCH_URL", "http://localhost:7700")
MEILISEARCH_API_KEY: str = os.getenv("MEILISEARCH_API_KEY", "")
MEILISEARCH_ENABLED: bool = os.getenv("MEILISEARCH_ENABLED", "false").lower() in ("1", "true", "yes")
