"""
Tests for writeup endpoints (core CRUD, offense categories, resident responses, board outcomes).
"""
import pytest
from tests.conftest import make_youth_data


class TestOffenseCategories:
    """Offense category endpoints"""

    def test_list_offense_categories(self, client, admin_user, admin_headers):
        resp = client.get("/api/writeups/offense-categories/", headers=admin_headers)
        assert resp.status_code == 200
        assert isinstance(resp.json(), list)

    def test_create_offense_category(self, client, admin_user, admin_headers):
        resp = client.post("/api/writeups/offense-categories/", headers=admin_headers, json={
            "category_name": "Test Offense",
            "category_type": "Minor Offense",
            "points": 5,
        })
        assert resp.status_code == 200
        assert resp.json()["category_name"] == "Test Offense"

    def test_create_offense_category_missing_fields(self, client, admin_user, admin_headers):
        resp = client.post("/api/writeups/offense-categories/", headers=admin_headers, json={
            "category_name": "Incomplete",
        })
        assert resp.status_code == 422

    def test_list_resident_responses(self, client, admin_user, admin_headers):
        resp = client.get("/api/writeups/resident-responses/", headers=admin_headers)
        assert resp.status_code == 200

    def test_list_board_outcomes(self, client, admin_user, admin_headers):
        resp = client.get("/api/writeups/board-outcomes/", headers=admin_headers)
        assert resp.status_code == 200


class TestWriteupCRUD:
    """Writeup /api/writeups/ CRUD"""

    def _create_youth(self, client, headers):
        return client.post("/api/youth/", headers=headers, json=make_youth_data()).json()["id"]

    def test_list_writeups_empty(self, client, admin_user, admin_headers):
        resp = client.get("/api/writeups/", headers=admin_headers)
        assert resp.status_code == 200
        assert resp.json() == []

    def test_create_writeup(self, client, admin_user, admin_headers):
        yid = self._create_youth(client, admin_headers)
        resp = client.post("/api/writeups/", headers=admin_headers, json={
            "youth_id": yid,
            "incident_date": "2024-07-15T10:00:00",
            "incident_location": "Unit A",
            "incident_description": "Test incident",
        })
        assert resp.status_code == 200
        data = resp.json()
        assert data["youth_id"] == yid

    def test_create_writeup_minimal(self, client, admin_user, admin_headers):
        resp = client.post("/api/writeups/", headers=admin_headers, json={
            "incident_date": "2024-07-15T10:00:00",
        })
        assert resp.status_code == 200

    def test_get_writeup(self, client, admin_user, admin_headers):
        create = client.post("/api/writeups/", headers=admin_headers, json={
            "incident_date": "2024-07-15T10:00:00",
        })
        wid = create.json()["id"]
        resp = client.get(f"/api/writeups/{wid}", headers=admin_headers)
        assert resp.status_code == 200
        assert resp.json()["id"] == wid

    def test_get_writeup_not_found(self, client, admin_user, admin_headers):
        resp = client.get("/api/writeups/99999", headers=admin_headers)
        assert resp.status_code == 404

    def test_update_writeup(self, client, admin_user, admin_headers):
        create = client.post("/api/writeups/", headers=admin_headers, json={
            "incident_date": "2024-07-15T10:00:00",
        })
        wid = create.json()["id"]
        resp = client.put(f"/api/writeups/{wid}", headers=admin_headers, json={
            "incident_location": "Updated Location",
            "status": "Submitted",
        })
        assert resp.status_code == 200
        assert resp.json()["incident_location"] == "Updated Location"

    def test_delete_writeup(self, client, admin_user, admin_headers):
        create = client.post("/api/writeups/", headers=admin_headers, json={
            "incident_date": "2024-07-15T10:00:00",
        })
        wid = create.json()["id"]
        resp = client.delete(f"/api/writeups/{wid}", headers=admin_headers)
        assert resp.status_code == 200

    def test_filter_by_youth_id(self, client, admin_user, admin_headers):
        yid = self._create_youth(client, admin_headers)
        client.post("/api/writeups/", headers=admin_headers, json={
            "youth_id": yid, "incident_date": "2024-07-15T10:00:00",
        })
        client.post("/api/writeups/", headers=admin_headers, json={
            "incident_date": "2024-07-16T10:00:00",
        })
        resp = client.get(f"/api/writeups/?youth_id={yid}", headers=admin_headers)
        assert len(resp.json()) == 1

    def test_filter_by_status(self, client, admin_user, admin_headers):
        create = client.post("/api/writeups/", headers=admin_headers, json={
            "incident_date": "2024-07-15T10:00:00",
        })
        wid = create.json()["id"]
        client.put(f"/api/writeups/{wid}", headers=admin_headers, json={
            "status": "Submitted",
        })
        resp = client.get("/api/writeups/?status=Submitted", headers=admin_headers)
        assert len(resp.json()) == 1

    def test_pending_dboard(self, client, admin_user, admin_headers):
        resp = client.get("/api/writeups/pending-dboard", headers=admin_headers)
        assert resp.status_code == 200
        assert isinstance(resp.json(), list)

    def test_point_totals(self, client, admin_user, admin_headers):
        resp = client.get("/api/writeups/point-totals/", headers=admin_headers)
        assert resp.status_code == 200
        assert isinstance(resp.json(), list)

    def test_no_auth(self, client):
        resp = client.get("/api/writeups/")
        assert resp.status_code == 401
