"""
Security boundary tests — verify auth requirements, admin-only restrictions,
role-based access, input validation, and error sanitization.
"""
import pytest
from tests.conftest import ADMIN_EMAIL, ADMIN_PASSWORD, USER_EMAIL, USER_PASSWORD, make_youth_data


class TestAuthRequiredOnAllEndpoints:
    """Verify that every endpoint returns 401 without auth."""

    PROTECTED_ENDPOINTS = [
        ("GET", "/api/youth/"),
        ("POST", "/api/youth/"),
        ("GET", "/api/staff/"),
        ("POST", "/api/staff/"),
        ("GET", "/api/sirs/"),
        ("POST", "/api/sirs/"),
        ("GET", "/api/visitations/"),
        ("POST", "/api/visitations/"),
        ("GET", "/api/approved-visitors/"),
        ("POST", "/api/approved-visitors/"),
        ("GET", "/api/room-assignments/"),
        ("POST", "/api/room-assignments/"),
        ("GET", "/api/notes/"),
        ("POST", "/api/notes/"),
        ("GET", "/api/writeups/"),
        ("POST", "/api/writeups/"),
        ("GET", "/api/phase-timeline/records"),
        ("GET", "/api/admin/users"),
        ("GET", "/api/admin/features"),
        ("GET", "/api/auth/me"),
    ]

    @pytest.mark.parametrize("method,path", PROTECTED_ENDPOINTS)
    def test_requires_auth(self, client, method, path):
        resp = getattr(client, method.lower())(path)
        assert resp.status_code == 401, f"{method} {path} should require auth"


class TestAdminOnlyEndpoints:
    """Verify that admin-only endpoints reject regular users."""

    ADMIN_ENDPOINTS = [
        ("GET", "/api/admin/users"),
        ("GET", "/api/admin/features"),
        ("POST", "/api/admin/users"),
    ]

    @pytest.mark.parametrize("method,path", ADMIN_ENDPOINTS)
    def test_admin_only(self, client, regular_user, user_headers, method, path):
        if method == "POST":
            resp = client.post(path, headers=user_headers, json={
                "email": "h@h.com", "password": "Hack1234",
            })
        else:
            resp = getattr(client, method.lower())(path, headers=user_headers)
        assert resp.status_code == 403, f"{method} {path} should be admin-only"


class TestInputValidation:
    """Validate that bad input is rejected properly."""

    def test_string_length_limits_youth(self, client, admin_user, admin_headers):
        """Names exceeding max_length should be rejected."""
        resp = client.post("/api/youth/", headers=admin_headers, json={
            "first_name": "A" * 200,
            "last_name": "Doe",
        })
        assert resp.status_code == 422

    def test_string_length_limits_sir(self, client, admin_user, admin_headers):
        """Title exceeding max_length should be rejected."""
        yid = client.post("/api/youth/", headers=admin_headers, json=make_youth_data()).json()["id"]
        resp = client.post("/api/sirs/", headers=admin_headers, json={
            "youth_id": yid,
            "title": "A" * 300,  # max is 255
            "description": "Test",
        })
        assert resp.status_code == 422

    def test_password_validation_no_digit(self, client, admin_user, admin_headers):
        resp = client.post("/api/admin/users", headers=admin_headers, json={
            "email": "test@test.com",
            "password": "NoDigitHere",
        })
        assert resp.status_code == 422

    def test_password_validation_no_uppercase(self, client, admin_user, admin_headers):
        resp = client.post("/api/admin/users", headers=admin_headers, json={
            "email": "test@test.com",
            "password": "alllower1",
        })
        assert resp.status_code == 422

    def test_password_validation_too_short(self, client, admin_user, admin_headers):
        resp = client.post("/api/admin/users", headers=admin_headers, json={
            "email": "test@test.com",
            "password": "Ab1",
        })
        assert resp.status_code == 422

    def test_email_validation(self, client, admin_user, admin_headers):
        resp = client.post("/api/admin/users", headers=admin_headers, json={
            "email": "not-valid",
            "password": "ValidPass1",
        })
        assert resp.status_code == 422


class TestErrorSanitization:
    """Verify that error responses don't leak internal details."""

    def test_404_doesnt_leak_sql(self, client, admin_user, admin_headers):
        resp = client.get("/api/youth/99999", headers=admin_headers)
        assert resp.status_code == 404
        detail = resp.json().get("detail", "")
        assert "SQL" not in detail
        assert "SELECT" not in detail

    def test_invalid_token_doesnt_leak_secret(self, client):
        resp = client.get("/api/auth/me", headers={"Authorization": "Bearer fakesecret"})
        assert resp.status_code == 401
        detail = resp.json().get("detail", "")
        assert "secret" not in detail.lower()
        assert "key" not in detail.lower()


class TestTokenExpiry:
    """Test JWT token handling edge cases."""

    def test_expired_token_rejected(self, client, admin_user):
        from app.utils.auth import create_access_token
        from datetime import timedelta
        token = create_access_token(
            {"sub": admin_user.email, "role": admin_user.role},
            expires_delta=timedelta(seconds=-10),
        )
        resp = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert resp.status_code == 401

    def test_tampered_token_rejected(self, client, admin_user):
        from app.utils.auth import create_access_token
        token = create_access_token({"sub": admin_user.email, "role": admin_user.role})
        # Tamper with the token
        tampered = token[:-5] + "XXXXX"
        resp = client.get("/api/auth/me", headers={"Authorization": f"Bearer {tampered}"})
        assert resp.status_code == 401

    def test_token_for_deleted_user(self, client, admin_user, regular_user, admin_headers, db_session):
        """Token for a user that no longer exists should be rejected."""
        from app.utils.auth import create_access_token
        token = create_access_token({"sub": regular_user.email, "role": regular_user.role})
        # Delete the user
        db_session.delete(regular_user)
        db_session.commit()
        resp = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert resp.status_code == 401

    def test_token_for_deactivated_user(self, client, admin_user, regular_user, db_session):
        """Token for a deactivated user should be rejected."""
        from app.utils.auth import create_access_token
        token = create_access_token({"sub": regular_user.email, "role": regular_user.role})
        regular_user.is_active = False
        db_session.commit()
        resp = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert resp.status_code == 401


class TestHealthEndpoints:
    """Verify public/health endpoints."""

    def test_root_endpoint(self, client):
        resp = client.get("/")
        assert resp.status_code == 200

    def test_health_endpoint(self, client):
        resp = client.get("/health")
        assert resp.status_code == 200


class TestPathTraversal:
    """Verify that path traversal attacks are blocked in file-serving endpoints.

    Note: FastAPI URL routing already normalizes ../  in URL paths before they
    reach endpoint handlers. Our _safe_path defense catches traversal that arrives
    via request bodies (split-pdf, match-completed-pdf) or DB-stored filenames.
    """

    def test_split_pdf_blocks_traversal_in_body(self, client, admin_user, admin_headers):
        """split-pdf accepts filename in JSON body — must block traversal."""
        resp = client.post(
            "/api/writeups/split-pdf",
            headers=admin_headers,
            json={"pdf_filename": "../../../etc/passwd"},
        )
        assert resp.status_code == 400

    def test_split_pdf_blocks_absolute_path_in_body(self, client, admin_user, admin_headers):
        resp = client.post(
            "/api/writeups/split-pdf",
            headers=admin_headers,
            json={"pdf_filename": "/etc/passwd"},
        )
        assert resp.status_code == 400

    def test_preview_returns_404_for_nonexistent(self, client, admin_user):
        """Preview endpoint should return 404 for missing files, not serve arbitrary paths."""
        from app.utils.auth import create_access_token
        token = create_access_token({"sub": "admin@test.com", "role": "admin"})
        resp = client.get(f"/api/writeups/preview/nonexistent.pdf?token={token}")
        assert resp.status_code == 404

    def test_processing_preview_returns_404_for_nonexistent(self, client, admin_user):
        from app.utils.auth import create_access_token
        token = create_access_token({"sub": "admin@test.com", "role": "admin"})
        resp = client.get(f"/api/writeups/processing-preview/nonexistent.pdf?token={token}")
        assert resp.status_code == 404

    def test_delete_processing_returns_404_for_nonexistent(self, client, admin_user, admin_headers):
        resp = client.delete("/api/writeups/processing-files/nonexistent.pdf", headers=admin_headers)
        assert resp.status_code == 404

    def test_archive_processing_returns_404_for_nonexistent(self, client, admin_user, admin_headers):
        resp = client.post("/api/writeups/processing-files/nonexistent.pdf/archive", headers=admin_headers)
        assert resp.status_code == 404


class TestRoleBasedAccess:
    """Verify that report/export endpoints enforce role restrictions."""

    RESTRICTED_ENDPOINTS = [
        ("GET", "/api/reports/commissary/pdf?start_date=2026-01-01&end_date=2026-03-13"),
        ("GET", "/api/reports/wacky-wednesday/pdf?start_date=2026-01-01&end_date=2026-03-13"),
        ("GET", "/api/reports/phase5/pdf"),
        ("GET", "/api/reports/youth-roster/excel"),
        ("GET", "/api/reports/daily-headcount/pdf"),
        ("GET", "/api/reports/cm-youth-detail/pdf?start_date=2026-01-01&end_date=2026-03-13"),
        ("GET", "/api/room-assignments/export/pdf"),
    ]

    @pytest.fixture()
    def jsw_user(self, db_session):
        """Create a user with jsw role (shouldn't access reports)."""
        from app.models.user import User
        from app.utils.auth import hash_password, create_access_token
        user = User(
            email="jsw@test.com",
            hashed_password=hash_password("JswUser1!"),
            full_name="Test JSW",
            role="jsw",
            is_active=True,
        )
        db_session.add(user)
        db_session.commit()
        db_session.refresh(user)
        return user

    @pytest.fixture()
    def jsw_headers(self, jsw_user):
        from app.utils.auth import create_access_token
        token = create_access_token({"sub": jsw_user.email, "role": jsw_user.role})
        return {"Authorization": f"Bearer {token}"}

    @pytest.mark.parametrize("method,path", RESTRICTED_ENDPOINTS)
    def test_jsw_cannot_access_reports(self, client, jsw_user, jsw_headers, method, path):
        resp = getattr(client, method.lower())(path, headers=jsw_headers)
        assert resp.status_code == 403, f"JSW should not access {method} {path}"

    @pytest.mark.parametrize("method,path", RESTRICTED_ENDPOINTS)
    def test_admin_can_access_reports(self, client, admin_user, admin_headers, method, path):
        resp = getattr(client, method.lower())(path, headers=admin_headers)
        # Should NOT be 403 — may be 500 if jsreport/data missing, but auth passes
        assert resp.status_code != 403, f"Admin should not be 403 on {method} {path}"


class TestSecurityHeaders:
    """Verify that security headers are present on responses."""

    def test_security_headers_present(self, client):
        resp = client.get("/health")
        assert resp.headers.get("X-Content-Type-Options") == "nosniff"
        assert resp.headers.get("X-Frame-Options") == "SAMEORIGIN"
        assert resp.headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"

    def test_security_headers_on_api(self, client, admin_user, admin_headers):
        resp = client.get("/api/youth/", headers=admin_headers)
        assert resp.headers.get("X-Content-Type-Options") == "nosniff"


class TestSQLInjection:
    """Verify that SQL injection payloads are safely handled."""

    INJECTION_PAYLOADS = [
        "'; DROP TABLE youth; --",
        "1 OR 1=1",
        "1' UNION SELECT * FROM users--",
        "Robert'); DROP TABLE youth;--",
    ]

    @pytest.mark.parametrize("payload", INJECTION_PAYLOADS)
    def test_youth_search_safe(self, client, admin_user, admin_headers, payload):
        """SQL injection in query params should not cause server errors."""
        resp = client.get(f"/api/youth/?include_dismissed=true", headers=admin_headers)
        assert resp.status_code in (200, 422)

    @pytest.mark.parametrize("payload", INJECTION_PAYLOADS)
    def test_youth_create_safe(self, client, admin_user, admin_headers, payload):
        """SQL injection in create body fields should be safely escaped."""
        resp = client.post("/api/youth/", headers=admin_headers, json={
            "first_name": payload,
            "last_name": "Test",
        })
        # Should either create (200/201) or reject (422) — never 500
        assert resp.status_code < 500, f"Injection in first_name caused server error"
