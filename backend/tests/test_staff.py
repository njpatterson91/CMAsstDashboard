"""
Tests for staff, JSW, and contractor endpoints.
"""
import pytest
from tests.conftest import make_staff_data


class TestStaffCRUD:
    """Staff /api/staff/ endpoints"""

    def test_list_staff_empty(self, client, admin_user, admin_headers):
        resp = client.get("/api/staff/", headers=admin_headers)
        assert resp.status_code == 200
        assert resp.json() == []

    def test_create_staff(self, client, admin_user, admin_headers):
        resp = client.post("/api/staff/", headers=admin_headers, json=make_staff_data())
        assert resp.status_code == 200
        data = resp.json()
        assert data["first_name"] == "Jane"
        assert data["position"] == "Case Manager"

    def test_create_staff_minimal(self, client, admin_user, admin_headers):
        resp = client.post("/api/staff/", headers=admin_headers, json={
            "first_name": "Min", "last_name": "Staff", "position": "Guard",
        })
        assert resp.status_code == 200

    def test_create_staff_missing_position(self, client, admin_user, admin_headers):
        resp = client.post("/api/staff/", headers=admin_headers, json={
            "first_name": "No", "last_name": "Position",
        })
        assert resp.status_code == 422

    def test_get_staff(self, client, admin_user, admin_headers):
        create = client.post("/api/staff/", headers=admin_headers, json=make_staff_data())
        sid = create.json()["id"]
        resp = client.get(f"/api/staff/{sid}", headers=admin_headers)
        assert resp.status_code == 200
        assert resp.json()["id"] == sid

    def test_get_staff_not_found(self, client, admin_user, admin_headers):
        resp = client.get("/api/staff/99999", headers=admin_headers)
        assert resp.status_code == 404

    def test_update_staff(self, client, admin_user, admin_headers):
        create = client.post("/api/staff/", headers=admin_headers, json=make_staff_data())
        sid = create.json()["id"]
        resp = client.put(f"/api/staff/{sid}", headers=admin_headers, json={
            "position": "Supervisor",
        })
        assert resp.status_code == 200
        assert resp.json()["position"] == "Supervisor"

    def test_delete_staff(self, client, admin_user, admin_headers):
        create = client.post("/api/staff/", headers=admin_headers, json=make_staff_data())
        sid = create.json()["id"]
        resp = client.delete(f"/api/staff/{sid}", headers=admin_headers)
        assert resp.status_code == 200

    def test_filter_by_position(self, client, admin_user, admin_headers):
        client.post("/api/staff/", headers=admin_headers, json=make_staff_data(position="Guard"))
        client.post("/api/staff/", headers=admin_headers, json=make_staff_data(
            first_name="Other", last_name="Person", position="Nurse", email="other@test.com",
        ))
        resp = client.get("/api/staff/position/Guard", headers=admin_headers)
        assert resp.status_code == 200
        assert len(resp.json()) == 1

    def test_no_auth(self, client):
        resp = client.get("/api/staff/")
        assert resp.status_code == 401


class TestJSWCRUD:
    """JSW /api/staff/jsw endpoints"""

    def test_list_jsw_empty(self, client, admin_user, admin_headers):
        resp = client.get("/api/staff/jsw", headers=admin_headers)
        assert resp.status_code == 200
        assert resp.json() == []

    def test_create_jsw(self, client, admin_user, admin_headers):
        resp = client.post("/api/staff/jsw", headers=admin_headers, json={
            "first_name": "JSW", "last_name": "Worker",
        })
        assert resp.status_code == 200
        assert resp.json()["first_name"] == "JSW"

    def test_get_jsw(self, client, admin_user, admin_headers):
        create = client.post("/api/staff/jsw", headers=admin_headers, json={
            "first_name": "JSW", "last_name": "Worker",
        })
        jid = create.json()["id"]
        resp = client.get(f"/api/staff/jsw/{jid}", headers=admin_headers)
        assert resp.status_code == 200

    def test_update_jsw(self, client, admin_user, admin_headers):
        create = client.post("/api/staff/jsw", headers=admin_headers, json={
            "first_name": "JSW", "last_name": "Worker",
        })
        jid = create.json()["id"]
        resp = client.put(f"/api/staff/jsw/{jid}", headers=admin_headers, json={
            "phone": "555-9999",
        })
        assert resp.status_code == 200

    def test_delete_jsw(self, client, admin_user, admin_headers):
        create = client.post("/api/staff/jsw", headers=admin_headers, json={
            "first_name": "JSW", "last_name": "Worker",
        })
        jid = create.json()["id"]
        resp = client.delete(f"/api/staff/jsw/{jid}", headers=admin_headers)
        assert resp.status_code == 200


class TestContractorCRUD:
    """Contractor /api/staff/contractors endpoints"""

    def test_list_contractors_empty(self, client, admin_user, admin_headers):
        resp = client.get("/api/staff/contractors", headers=admin_headers)
        assert resp.status_code == 200
        assert resp.json() == []

    def test_create_contractor(self, client, admin_user, admin_headers):
        resp = client.post("/api/staff/contractors", headers=admin_headers, json={
            "first_name": "Con", "last_name": "Tractor",
            "company": "BuildCo", "position": "Plumber",
        })
        assert resp.status_code == 200
        assert resp.json()["company"] == "BuildCo"

    def test_get_contractor(self, client, admin_user, admin_headers):
        create = client.post("/api/staff/contractors", headers=admin_headers, json={
            "first_name": "Con", "last_name": "Tractor",
        })
        cid = create.json()["id"]
        resp = client.get(f"/api/staff/contractors/{cid}", headers=admin_headers)
        assert resp.status_code == 200

    def test_update_contractor(self, client, admin_user, admin_headers):
        create = client.post("/api/staff/contractors", headers=admin_headers, json={
            "first_name": "Con", "last_name": "Tractor",
        })
        cid = create.json()["id"]
        resp = client.put(f"/api/staff/contractors/{cid}", headers=admin_headers, json={
            "company": "NewCo",
        })
        assert resp.status_code == 200
        assert resp.json()["company"] == "NewCo"

    def test_delete_contractor(self, client, admin_user, admin_headers):
        create = client.post("/api/staff/contractors", headers=admin_headers, json={
            "first_name": "Con", "last_name": "Tractor",
        })
        cid = create.json()["id"]
        resp = client.delete(f"/api/staff/contractors/{cid}", headers=admin_headers)
        assert resp.status_code == 200
