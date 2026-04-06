"""
Tests for youth endpoints.
"""
import pytest
from tests.conftest import make_youth_data


class TestListYouth:
    """GET /api/youth/"""

    def test_list_youth_empty(self, client, admin_user, admin_headers):
        resp = client.get("/api/youth/", headers=admin_headers)
        assert resp.status_code == 200
        assert resp.json() == []

    def test_list_youth_with_data(self, client, admin_user, admin_headers):
        client.post("/api/youth/", headers=admin_headers, json=make_youth_data())
        resp = client.get("/api/youth/", headers=admin_headers)
        assert resp.status_code == 200
        assert len(resp.json()) == 1

    def test_list_youth_excludes_dismissed(self, client, admin_user, admin_headers):
        client.post("/api/youth/", headers=admin_headers, json=make_youth_data(status=0))
        client.post("/api/youth/", headers=admin_headers, json=make_youth_data(
            first_name="Dismissed", last_name="Kid", status=1,
        ))
        resp = client.get("/api/youth/", headers=admin_headers)
        assert len(resp.json()) == 1

    def test_list_youth_include_dismissed(self, client, admin_user, admin_headers):
        client.post("/api/youth/", headers=admin_headers, json=make_youth_data(status=0))
        client.post("/api/youth/", headers=admin_headers, json=make_youth_data(
            first_name="Dismissed", last_name="Kid", status=1,
        ))
        resp = client.get("/api/youth/?include_dismissed=true", headers=admin_headers)
        assert len(resp.json()) == 2

    def test_list_youth_no_auth(self, client):
        resp = client.get("/api/youth/")
        assert resp.status_code == 401


class TestCreateYouth:
    """POST /api/youth/"""

    def test_create_youth_success(self, client, admin_user, admin_headers):
        resp = client.post("/api/youth/", headers=admin_headers, json=make_youth_data())
        assert resp.status_code == 200
        data = resp.json()
        assert data["first_name"] == "John"
        assert data["last_name"] == "Doe"

    def test_create_youth_minimal(self, client, admin_user, admin_headers):
        resp = client.post("/api/youth/", headers=admin_headers, json={
            "first_name": "Jane", "last_name": "Doe",
        })
        assert resp.status_code == 200

    def test_create_youth_missing_name(self, client, admin_user, admin_headers):
        resp = client.post("/api/youth/", headers=admin_headers, json={
            "first_name": "OnlyFirst",
        })
        assert resp.status_code == 422

    def test_create_youth_invalid_jsw(self, client, admin_user, admin_headers):
        resp = client.post("/api/youth/", headers=admin_headers, json=make_youth_data(jsw_id=99999))
        assert resp.status_code == 400


class TestGetYouth:
    """GET /api/youth/{youth_id}"""

    def test_get_youth_success(self, client, admin_user, admin_headers):
        create = client.post("/api/youth/", headers=admin_headers, json=make_youth_data())
        yid = create.json()["id"]
        resp = client.get(f"/api/youth/{yid}", headers=admin_headers)
        assert resp.status_code == 200
        assert resp.json()["id"] == yid

    def test_get_youth_not_found(self, client, admin_user, admin_headers):
        resp = client.get("/api/youth/99999", headers=admin_headers)
        assert resp.status_code == 404


class TestUpdateYouth:
    """PUT /api/youth/{youth_id}"""

    def test_update_youth_success(self, client, admin_user, admin_headers):
        create = client.post("/api/youth/", headers=admin_headers, json=make_youth_data())
        yid = create.json()["id"]
        resp = client.put(f"/api/youth/{yid}", headers=admin_headers, json={
            "first_name": "Updated",
        })
        assert resp.status_code == 200
        assert resp.json()["first_name"] == "Updated"

    def test_update_youth_not_found(self, client, admin_user, admin_headers):
        resp = client.put("/api/youth/99999", headers=admin_headers, json={
            "first_name": "Ghost",
        })
        assert resp.status_code == 404


class TestDeleteYouth:
    """DELETE /api/youth/{youth_id}"""

    def test_delete_youth_success(self, client, admin_user, admin_headers):
        create = client.post("/api/youth/", headers=admin_headers, json=make_youth_data())
        yid = create.json()["id"]
        resp = client.delete(f"/api/youth/{yid}", headers=admin_headers)
        assert resp.status_code == 200
        # Verify gone
        assert client.get(f"/api/youth/{yid}", headers=admin_headers).status_code == 404

    def test_delete_youth_not_found(self, client, admin_user, admin_headers):
        resp = client.delete("/api/youth/99999", headers=admin_headers)
        assert resp.status_code == 404


class TestYouthProfile:
    """GET /api/youth/{youth_id}/profile"""

    def test_get_profile(self, client, admin_user, admin_headers):
        create = client.post("/api/youth/", headers=admin_headers, json=make_youth_data())
        yid = create.json()["id"]
        resp = client.get(f"/api/youth/{yid}/profile", headers=admin_headers)
        assert resp.status_code == 200
        data = resp.json()
        assert "youth" in data
        assert "recent_writeups" in data
        assert "recent_sirs" in data


# TestYouthNotes removed – youth note CRUD is now covered by the unified
# notes system tested in test_notes.py (entity_type="youth" filter).
