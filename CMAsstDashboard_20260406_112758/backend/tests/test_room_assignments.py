"""
Tests for room assignment endpoints.
"""
import pytest
from tests.conftest import make_youth_data, make_room_assignment_data


class TestRoomAssignmentCRUD:
    """Room assignments /api/room-assignments/ CRUD"""

    def _create_youth(self, client, headers):
        return client.post("/api/youth/", headers=headers, json=make_youth_data()).json()["id"]

    def test_list_empty(self, client, admin_user, admin_headers):
        resp = client.get("/api/room-assignments/", headers=admin_headers)
        assert resp.status_code == 200
        assert resp.json() == []

    def test_create_assignment(self, client, admin_user, admin_headers):
        yid = self._create_youth(client, admin_headers)
        resp = client.post("/api/room-assignments/", headers=admin_headers,
                          json=make_room_assignment_data(yid))
        assert resp.status_code == 200
        data = resp.json()
        assert data["youth_id"] == yid
        assert data["dorm"] == "Lincoln"
        assert data["is_active"] is True

    def test_create_assignment_deactivates_previous(self, client, admin_user, admin_headers):
        yid = self._create_youth(client, admin_headers)
        # First assignment
        client.post("/api/room-assignments/", headers=admin_headers,
                   json=make_room_assignment_data(yid, room_number=1))
        # Second assignment - should deactivate first
        client.post("/api/room-assignments/", headers=admin_headers,
                   json=make_room_assignment_data(yid, room_number=2))
        # Check only active
        resp = client.get(f"/api/room-assignments/?youth_id={yid}", headers=admin_headers)
        active = resp.json()
        assert len(active) == 1
        assert active[0]["room_number"] == 2

    def test_get_assignment(self, client, admin_user, admin_headers):
        yid = self._create_youth(client, admin_headers)
        create = client.post("/api/room-assignments/", headers=admin_headers,
                            json=make_room_assignment_data(yid))
        aid = create.json()["id"]
        resp = client.get(f"/api/room-assignments/{aid}", headers=admin_headers)
        assert resp.status_code == 200

    def test_get_assignment_not_found(self, client, admin_user, admin_headers):
        resp = client.get("/api/room-assignments/99999", headers=admin_headers)
        assert resp.status_code == 404

    def test_delete_assignment_soft_delete(self, client, admin_user, admin_headers):
        yid = self._create_youth(client, admin_headers)
        create = client.post("/api/room-assignments/", headers=admin_headers,
                            json=make_room_assignment_data(yid))
        aid = create.json()["id"]
        resp = client.delete(f"/api/room-assignments/{aid}", headers=admin_headers)
        assert resp.status_code == 200
        # Should not show in active-only list
        resp = client.get("/api/room-assignments/", headers=admin_headers)
        assert len(resp.json()) == 0
        # But should show when active_only=false
        resp = client.get("/api/room-assignments/?active_only=false", headers=admin_headers)
        assert len(resp.json()) == 1

    def test_youth_assignment_history(self, client, admin_user, admin_headers):
        yid = self._create_youth(client, admin_headers)
        client.post("/api/room-assignments/", headers=admin_headers,
                   json=make_room_assignment_data(yid, room_number=1))
        client.post("/api/room-assignments/", headers=admin_headers,
                   json=make_room_assignment_data(yid, room_number=2))
        resp = client.get(f"/api/room-assignments/youth/{yid}/history", headers=admin_headers)
        assert resp.status_code == 200
        data = resp.json()
        assert data["youth_id"] == yid
        assert data["total_moves"] >= 1

    def test_dorm_occupancy(self, client, admin_user, admin_headers):
        resp = client.get("/api/room-assignments/dorm/occupancy", headers=admin_headers)
        assert resp.status_code == 200
        # Should return dict of dorms
        assert isinstance(resp.json(), dict)

    def test_filter_by_dorm(self, client, admin_user, admin_headers):
        yid = self._create_youth(client, admin_headers)
        client.post("/api/room-assignments/", headers=admin_headers,
                   json=make_room_assignment_data(yid, dorm="Lincoln"))
        resp = client.get("/api/room-assignments/?dorm=Lincoln", headers=admin_headers)
        assert len(resp.json()) == 1

    def test_no_auth(self, client):
        resp = client.get("/api/room-assignments/")
        assert resp.status_code == 401
