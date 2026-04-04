"""
Tests for admin endpoints: user CRUD, feature management.
"""
import pytest
from tests.conftest import ADMIN_EMAIL, ADMIN_PASSWORD, USER_EMAIL


class TestListFeatures:
    """GET /api/admin/features"""

    def test_list_features_admin(self, client, admin_user, admin_headers):
        resp = client.get("/api/admin/features", headers=admin_headers)
        assert resp.status_code == 200
        features = resp.json()
        assert len(features) >= 15  # we have 20 features defined
        keys = [f["key"] for f in features]
        assert "dashboard" in keys
        assert "youth" in keys
        assert "admin" in keys

    def test_list_features_non_admin(self, client, regular_user, user_headers):
        resp = client.get("/api/admin/features", headers=user_headers)
        assert resp.status_code == 403

    def test_list_features_no_auth(self, client):
        resp = client.get("/api/admin/features")
        assert resp.status_code == 401


class TestCreateUser:
    """POST /api/admin/users"""

    def test_create_user_success(self, client, admin_user, admin_headers):
        resp = client.post("/api/admin/users", headers=admin_headers, json={
            "email": "new@test.com",
            "password": "NewPass123",
            "full_name": "New User",
            "role": "user",
        })
        assert resp.status_code == 201
        data = resp.json()
        assert data["email"] == "new@test.com"
        assert data["full_name"] == "New User"
        assert data["role"] == "user"
        assert data["is_active"] is True
        assert "hashed_password" not in data

    def test_create_user_duplicate_email(self, client, admin_user, admin_headers):
        resp = client.post("/api/admin/users", headers=admin_headers, json={
            "email": ADMIN_EMAIL,
            "password": "DupePass123",
            "full_name": "Dupe",
        })
        assert resp.status_code == 409

    def test_create_user_weak_password(self, client, admin_user, admin_headers):
        resp = client.post("/api/admin/users", headers=admin_headers, json={
            "email": "weak@test.com",
            "password": "short",
        })
        assert resp.status_code == 422

    def test_create_user_no_uppercase_password(self, client, admin_user, admin_headers):
        resp = client.post("/api/admin/users", headers=admin_headers, json={
            "email": "weak@test.com",
            "password": "alllower1",
        })
        assert resp.status_code == 422

    def test_create_user_non_admin(self, client, regular_user, user_headers):
        resp = client.post("/api/admin/users", headers=user_headers, json={
            "email": "hack@test.com",
            "password": "HackPass1",
        })
        assert resp.status_code == 403

    def test_create_user_invalid_email(self, client, admin_user, admin_headers):
        resp = client.post("/api/admin/users", headers=admin_headers, json={
            "email": "not-an-email",
            "password": "ValidPass1",
        })
        assert resp.status_code == 422


class TestListUsers:
    """GET /api/admin/users"""

    def test_list_users_admin(self, client, admin_user, admin_headers):
        resp = client.get("/api/admin/users", headers=admin_headers)
        assert resp.status_code == 200
        users = resp.json()
        assert len(users) >= 1
        assert any(u["email"] == ADMIN_EMAIL for u in users)

    def test_list_users_non_admin(self, client, regular_user, user_headers):
        resp = client.get("/api/admin/users", headers=user_headers)
        assert resp.status_code == 403


class TestGetUser:
    """GET /api/admin/users/{user_id}"""

    def test_get_user_success(self, client, admin_user, admin_headers):
        resp = client.get(f"/api/admin/users/{admin_user.id}", headers=admin_headers)
        assert resp.status_code == 200
        assert resp.json()["email"] == ADMIN_EMAIL

    def test_get_user_not_found(self, client, admin_user, admin_headers):
        resp = client.get("/api/admin/users/99999", headers=admin_headers)
        assert resp.status_code == 404


class TestUpdateUser:
    """PUT /api/admin/users/{user_id}"""

    def test_update_user_name(self, client, admin_user, regular_user, admin_headers):
        resp = client.put(f"/api/admin/users/{regular_user.id}", headers=admin_headers, json={
            "full_name": "Updated Name",
        })
        assert resp.status_code == 200
        assert resp.json()["full_name"] == "Updated Name"

    def test_update_user_role(self, client, admin_user, regular_user, admin_headers):
        resp = client.put(f"/api/admin/users/{regular_user.id}", headers=admin_headers, json={
            "role": "admin",
        })
        assert resp.status_code == 200
        assert resp.json()["role"] == "admin"

    def test_update_user_password(self, client, admin_user, regular_user, admin_headers):
        resp = client.put(f"/api/admin/users/{regular_user.id}", headers=admin_headers, json={
            "password": "NewPass999",
        })
        assert resp.status_code == 200
        # Verify login works with new password
        login_resp = client.post("/api/auth/login", json={
            "email": USER_EMAIL, "password": "NewPass999"
        })
        assert login_resp.status_code == 200

    def test_admin_cannot_demote_self(self, client, admin_user, admin_headers):
        resp = client.put(f"/api/admin/users/{admin_user.id}", headers=admin_headers, json={
            "role": "user",
        })
        assert resp.status_code == 400

    def test_admin_cannot_deactivate_self(self, client, admin_user, admin_headers):
        resp = client.put(f"/api/admin/users/{admin_user.id}", headers=admin_headers, json={
            "is_active": False,
        })
        assert resp.status_code == 400

    def test_update_disabled_features(self, client, admin_user, regular_user, admin_headers):
        resp = client.put(f"/api/admin/users/{regular_user.id}", headers=admin_headers, json={
            "disabled_features": ["admin", "writeups"],
        })
        assert resp.status_code == 200
        data = resp.json()
        assert "admin" in data["disabled_features"]
        assert "writeups" in data["disabled_features"]

    def test_update_invalid_feature_key(self, client, admin_user, regular_user, admin_headers):
        resp = client.put(f"/api/admin/users/{regular_user.id}", headers=admin_headers, json={
            "disabled_features": ["nonexistent_feature"],
        })
        assert resp.status_code == 400

    def test_update_user_not_found(self, client, admin_user, admin_headers):
        resp = client.put("/api/admin/users/99999", headers=admin_headers, json={
            "full_name": "Ghost",
        })
        assert resp.status_code == 404


class TestDeleteUser:
    """DELETE /api/admin/users/{user_id}"""

    def test_delete_user_success(self, client, admin_user, regular_user, admin_headers):
        resp = client.delete(f"/api/admin/users/{regular_user.id}", headers=admin_headers)
        assert resp.status_code == 204
        # Verify user is gone
        get_resp = client.get(f"/api/admin/users/{regular_user.id}", headers=admin_headers)
        assert get_resp.status_code == 404

    def test_admin_cannot_delete_self(self, client, admin_user, admin_headers):
        resp = client.delete(f"/api/admin/users/{admin_user.id}", headers=admin_headers)
        assert resp.status_code == 400

    def test_delete_nonexistent_user(self, client, admin_user, admin_headers):
        resp = client.delete("/api/admin/users/99999", headers=admin_headers)
        assert resp.status_code == 404
