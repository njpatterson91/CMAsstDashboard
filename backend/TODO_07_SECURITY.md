# TODO 07 — Security Hardening

## Status: NOT STARTED

## Goal
Make the application secure enough for production use.

---

## Tasks

### 7.1 Fix Authentication
- [ ] Create a `User` model with email, hashed_password, role, is_active
- [ ] Implement real password verification in login endpoint (currently accepts anything)
- [ ] Create `get_current_user` dependency that validates JWT tokens
- [ ] Add a user seed for default admin account

### 7.2 Protect Routes
- [ ] Add `Depends(get_current_user)` to all routes except login
- [ ] Add role-based access control for admin endpoints
- [ ] Protect `POST /api/admin/reset-database` with admin-only check (or remove entirely)

### 7.3 Fix Configuration Security
- [ ] Move `SECRET_KEY` to `.env` with no insecure default fallback
- [ ] Move CORS origins to `.env` variable
- [ ] Move `ACCESS_TOKEN_EXPIRE_MINUTES` to `.env`
- [ ] Create `.env.example` with placeholder values
- [ ] Add `.env` to `.gitignore` if not already there

### 7.4 File Security
- [ ] Add file size limits to all upload endpoints
- [ ] Validate file types on upload (only accept PDF/image MIME types)
- [ ] Canonicalize file paths to prevent directory traversal
- [ ] Don't store absolute filesystem paths in DB — use relative paths

---

## Expected Outcome
- Real authentication with password hashing
- All routes require valid JWT
- No hardcoded secrets
- File uploads validated and size-limited

> **Note:** This is the most impactful TODO for production readiness, but also
> the most invasive. Consider implementing after all other TODOs to avoid
> breaking the dev workflow with auth requirements during refactoring.
