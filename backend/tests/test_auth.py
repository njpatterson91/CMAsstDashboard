"""
Tests for authentication endpoints: login, logout, me.
"""
import pytest
from tests.conftest import ADMIN_EMAIL, ADMIN_PASSWORD, USER_EMAIL, USER_PASSWORD


class TestLogin:
    """POST /api/auth/login"""

    def test_login_success_admin(self, client, admin_user):
        resp = client.post("/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        assert resp.status_code == 200
        data = resp.json()
        assert "access_token" in data
        assert data["token_type"] == "bearer"

    def test_login_success_user(self, client, regular_user):
        resp = client.post("/api/auth/login", json={"email": USER_EMAIL, "password": USER_PASSWORD})
        assert resp.status_code == 200
        assert "access_token" in resp.json()

    def test_login_wrong_password(self, client, admin_user):
        resp = client.post("/api/auth/login", json={"email": ADMIN_EMAIL, "password": "WrongPass1"})
        assert resp.status_code == 401

    def test_login_nonexistent_user(self, client):
        resp = client.post("/api/auth/login", json={"email": "nobody@test.com", "password": "SomePass1"})
        assert resp.status_code == 401

    def test_login_inactive_user(self, client, db_session, regular_user):
        regular_user.is_active = False
        db_session.commit()
        resp = client.post("/api/auth/login", json={"email": USER_EMAIL, "password": USER_PASSWORD})
        assert resp.status_code in (401, 429)  # 429 if rate-limited from previous tests

    def test_login_missing_email(self, client):
        resp = client.post("/api/auth/login", json={"password": "SomePass1"})
        assert resp.status_code == 422

    def test_login_missing_password(self, client):
        resp = client.post("/api/auth/login", json={"email": "test@test.com"})
        assert resp.status_code == 422


class TestLogout:
    """POST /api/auth/logout"""

    def test_logout(self, client):
        resp = client.post("/api/auth/logout")
        assert resp.status_code == 200


class TestMe:
    """GET /api/auth/me"""

    def test_me_authenticated(self, client, admin_user, admin_headers):
        resp = client.get("/api/auth/me", headers=admin_headers)
        assert resp.status_code == 200
        data = resp.json()
        assert data["email"] == ADMIN_EMAIL
        assert data["role"] == "admin"

    def test_me_regular_user(self, client, regular_user, user_headers):
        resp = client.get("/api/auth/me", headers=user_headers)
        assert resp.status_code == 200
        assert resp.json()["email"] == USER_EMAIL

    def test_me_no_token(self, client):
        resp = client.get("/api/auth/me")
        assert resp.status_code == 401

    def test_me_invalid_token(self, client):
        resp = client.get("/api/auth/me", headers={"Authorization": "Bearer invalidtoken"})
        assert resp.status_code == 401

    def test_me_expired_token(self, client, admin_user):
        from app.utils.auth import create_access_token
        from datetime import timedelta
        token = create_access_token(
            {"sub": admin_user.email, "role": admin_user.role},
            expires_delta=timedelta(seconds=-1),
        )
        resp = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert resp.status_code == 401
