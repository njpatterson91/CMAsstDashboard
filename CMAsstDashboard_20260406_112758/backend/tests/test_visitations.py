"""
Tests for visitation and approved-visitor endpoints.
"""
import pytest
from tests.conftest import make_youth_data, make_approved_visitor_data, make_visitation_data, make_staff_data


class TestApprovedVisitorsCRUD:
    """Approved visitors /api/approved-visitors/ CRUD"""

    def _create_youth(self, client, headers):
        return client.post("/api/youth/", headers=headers, json=make_youth_data()).json()["id"]

    def test_list_empty(self, client, admin_user, admin_headers):
        resp = client.get("/api/approved-visitors/", headers=admin_headers)
        assert resp.status_code == 200
        assert resp.json() == []

    def test_create_visitor(self, client, admin_user, admin_headers):
        yid = self._create_youth(client, admin_headers)
        resp = client.post("/api/approved-visitors/", headers=admin_headers,
                          json=make_approved_visitor_data(yid))
        assert resp.status_code == 200
        data = resp.json()
        assert data["first_name"] == "Parent"
        assert data["youth_id"] == yid

    def test_create_visitor_invalid_youth(self, client, admin_user, admin_headers):
        resp = client.post("/api/approved-visitors/", headers=admin_headers,
                          json=make_approved_visitor_data(99999))
        assert resp.status_code in (400, 404)

    def test_create_duplicate_visitor(self, client, admin_user, admin_headers):
        yid = self._create_youth(client, admin_headers)
        data = make_approved_visitor_data(yid)
        client.post("/api/approved-visitors/", headers=admin_headers, json=data)
        resp = client.post("/api/approved-visitors/", headers=admin_headers, json=data)
        assert resp.status_code == 400

    def test_get_visitor(self, client, admin_user, admin_headers):
        yid = self._create_youth(client, admin_headers)
        create = client.post("/api/approved-visitors/", headers=admin_headers,
                            json=make_approved_visitor_data(yid))
        vid = create.json()["id"]
        resp = client.get(f"/api/approved-visitors/{vid}", headers=admin_headers)
        assert resp.status_code == 200

    def test_update_visitor(self, client, admin_user, admin_headers):
        yid = self._create_youth(client, admin_headers)
        create = client.post("/api/approved-visitors/", headers=admin_headers,
                            json=make_approved_visitor_data(yid))
        vid = create.json()["id"]
        resp = client.put(f"/api/approved-visitors/{vid}", headers=admin_headers, json={
            "phone": "555-9999",
        })
        assert resp.status_code == 200

    def test_delete_visitor(self, client, admin_user, admin_headers):
        yid = self._create_youth(client, admin_headers)
        create = client.post("/api/approved-visitors/", headers=admin_headers,
                            json=make_approved_visitor_data(yid))
        vid = create.json()["id"]
        resp = client.delete(f"/api/approved-visitors/{vid}", headers=admin_headers)
        assert resp.status_code == 200

    def test_approve_visitor(self, client, admin_user, admin_headers):
        yid = self._create_youth(client, admin_headers)
        # Create staff for approval
        staff = client.post("/api/staff/", headers=admin_headers, json=make_staff_data())
        staff_id = staff.json()["id"]
        # Create visitor
        create = client.post("/api/approved-visitors/", headers=admin_headers,
                            json=make_approved_visitor_data(yid))
        vid = create.json()["id"]
        resp = client.post(f"/api/approved-visitors/{vid}/approve?approved_by_id={staff_id}",
                          headers=admin_headers)
        assert resp.status_code == 200

    def test_reject_visitor(self, client, admin_user, admin_headers):
        yid = self._create_youth(client, admin_headers)
        staff = client.post("/api/staff/", headers=admin_headers, json=make_staff_data())
        staff_id = staff.json()["id"]
        create = client.post("/api/approved-visitors/", headers=admin_headers,
                            json=make_approved_visitor_data(yid))
        vid = create.json()["id"]
        resp = client.post(f"/api/approved-visitors/{vid}/reject?rejected_by_id={staff_id}",
                          headers=admin_headers)
        assert resp.status_code == 200

    def test_filter_by_youth(self, client, admin_user, admin_headers):
        yid = self._create_youth(client, admin_headers)
        client.post("/api/approved-visitors/", headers=admin_headers,
                   json=make_approved_visitor_data(yid))
        resp = client.get(f"/api/approved-visitors/?youth_id={yid}", headers=admin_headers)
        assert len(resp.json()) == 1


class TestVisitationsCRUD:
    """Visitations /api/visitations/ CRUD"""

    def _setup_youth_and_visitor(self, client, headers):
        yid = client.post("/api/youth/", headers=headers, json=make_youth_data()).json()["id"]
        vid = client.post("/api/approved-visitors/", headers=headers,
                         json=make_approved_visitor_data(yid)).json()["id"]
        return yid, vid

    def test_list_empty(self, client, admin_user, admin_headers):
        resp = client.get("/api/visitations/", headers=admin_headers)
        assert resp.status_code == 200
        assert resp.json() == []

    def test_create_visitation(self, client, admin_user, admin_headers):
        yid, vid = self._setup_youth_and_visitor(client, admin_headers)
        resp = client.post("/api/visitations/", headers=admin_headers,
                          json=make_visitation_data(yid, vid))
        assert resp.status_code == 200
        assert resp.json()["youth_id"] == yid

    def test_create_visitation_invalid_youth(self, client, admin_user, admin_headers):
        resp = client.post("/api/visitations/", headers=admin_headers, json={
            "youth_id": 99999,
            "visit_date": "2024-07-15T10:00:00",
            "visitor_name": "Nobody",
        })
        assert resp.status_code in (400, 404)

    def test_get_visitation(self, client, admin_user, admin_headers):
        yid, vid = self._setup_youth_and_visitor(client, admin_headers)
        create = client.post("/api/visitations/", headers=admin_headers,
                            json=make_visitation_data(yid, vid))
        vis_id = create.json()["id"]
        resp = client.get(f"/api/visitations/{vis_id}", headers=admin_headers)
        assert resp.status_code == 200

    def test_update_visitation(self, client, admin_user, admin_headers):
        yid, vid = self._setup_youth_and_visitor(client, admin_headers)
        create = client.post("/api/visitations/", headers=admin_headers,
                            json=make_visitation_data(yid, vid))
        vis_id = create.json()["id"]
        resp = client.put(f"/api/visitations/{vis_id}", headers=admin_headers, json={
            "notes": "Updated notes",
        })
        assert resp.status_code == 200

    def test_delete_visitation(self, client, admin_user, admin_headers):
        yid, vid = self._setup_youth_and_visitor(client, admin_headers)
        create = client.post("/api/visitations/", headers=admin_headers,
                            json=make_visitation_data(yid, vid))
        vis_id = create.json()["id"]
        resp = client.delete(f"/api/visitations/{vis_id}", headers=admin_headers)
        assert resp.status_code == 200

    def test_filter_by_youth_id(self, client, admin_user, admin_headers):
        yid, vid = self._setup_youth_and_visitor(client, admin_headers)
        client.post("/api/visitations/", headers=admin_headers,
                   json=make_visitation_data(yid, vid))
        resp = client.get(f"/api/visitations/?youth_id={yid}", headers=admin_headers)
        assert len(resp.json()) == 1

    def test_no_auth(self, client):
        resp = client.get("/api/visitations/")
        assert resp.status_code == 401
