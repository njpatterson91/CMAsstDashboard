"""
Tests for SIR (Significant Incident Report) endpoints.
"""
import pytest
from tests.conftest import make_youth_data, make_sir_data, make_offense_category_data


class TestSIRCRUD:
    """SIR /api/sirs/ CRUD operations"""

    def _create_youth(self, client, headers):
        resp = client.post("/api/youth/", headers=headers, json=make_youth_data())
        return resp.json()["id"]

    def _create_offense_category(self, client, headers, **overrides):
        resp = client.post(
            "/api/writeups/offense-categories/",
            headers=headers,
            json=make_offense_category_data(**overrides),
        )
        return resp.json()["id"]

    def test_list_sirs_empty(self, client, admin_user, admin_headers):
        resp = client.get("/api/sirs/", headers=admin_headers)
        assert resp.status_code == 200
        assert resp.json() == []

    def test_create_sir(self, client, admin_user, admin_headers):
        yid = self._create_youth(client, admin_headers)
        cat_id = self._create_offense_category(client, admin_headers)
        resp = client.post("/api/sirs/", headers=admin_headers, json=make_sir_data(yid, cat_id))
        assert resp.status_code == 200
        data = resp.json()
        assert data["offense_category_id"] == cat_id
        assert data["offense_category_name"] == "SIR - Assault"
        assert data["youth_id"] == yid

    def test_create_sir_invalid_youth(self, client, admin_user, admin_headers):
        cat_id = self._create_offense_category(client, admin_headers)
        resp = client.post("/api/sirs/", headers=admin_headers, json=make_sir_data(99999, cat_id))
        assert resp.status_code in (400, 404)

    def test_create_sir_invalid_offense_category(self, client, admin_user, admin_headers):
        yid = self._create_youth(client, admin_headers)
        resp = client.post("/api/sirs/", headers=admin_headers, json=make_sir_data(yid, 99999))
        assert resp.status_code == 400
        assert "Offense category not found" in resp.json()["detail"]

    def test_create_sir_wrong_category_type(self, client, admin_user, admin_headers):
        yid = self._create_youth(client, admin_headers)
        # Create a Minor Offense category (not SIR)
        minor_cat_id = self._create_offense_category(
            client, admin_headers,
            category_name="Minor - Disruptive",
            category_type="Minor Offense",
            points=25,
        )
        resp = client.post("/api/sirs/", headers=admin_headers, json=make_sir_data(yid, minor_cat_id))
        assert resp.status_code == 400
        assert "Major Offense SIR" in resp.json()["detail"]

    def test_get_sir(self, client, admin_user, admin_headers):
        yid = self._create_youth(client, admin_headers)
        cat_id = self._create_offense_category(client, admin_headers)
        create = client.post("/api/sirs/", headers=admin_headers, json=make_sir_data(yid, cat_id))
        sir_id = create.json()["id"]
        resp = client.get(f"/api/sirs/{sir_id}", headers=admin_headers)
        assert resp.status_code == 200
        assert resp.json()["id"] == sir_id
        assert resp.json()["offense_category_name"] == "SIR - Assault"

    def test_get_sir_not_found(self, client, admin_user, admin_headers):
        resp = client.get("/api/sirs/99999", headers=admin_headers)
        assert resp.status_code == 404

    def test_update_sir(self, client, admin_user, admin_headers):
        yid = self._create_youth(client, admin_headers)
        cat_id = self._create_offense_category(client, admin_headers)
        create = client.post("/api/sirs/", headers=admin_headers, json=make_sir_data(yid, cat_id))
        sir_id = create.json()["id"]
        resp = client.put(f"/api/sirs/{sir_id}", headers=admin_headers, json={
            "status": "Closed",
        })
        assert resp.status_code == 200
        assert resp.json()["status"] == "Closed"

    def test_delete_sir(self, client, admin_user, admin_headers):
        yid = self._create_youth(client, admin_headers)
        cat_id = self._create_offense_category(client, admin_headers)
        create = client.post("/api/sirs/", headers=admin_headers, json=make_sir_data(yid, cat_id))
        sir_id = create.json()["id"]
        resp = client.delete(f"/api/sirs/{sir_id}", headers=admin_headers)
        assert resp.status_code == 200

    def test_filter_by_youth_id(self, client, admin_user, admin_headers):
        yid1 = self._create_youth(client, admin_headers)
        yid2 = client.post("/api/youth/", headers=admin_headers, json=make_youth_data(
            first_name="Other", last_name="Youth",
        )).json()["id"]
        cat_id = self._create_offense_category(client, admin_headers)
        client.post("/api/sirs/", headers=admin_headers, json=make_sir_data(yid1, cat_id))
        client.post("/api/sirs/", headers=admin_headers, json=make_sir_data(yid2, cat_id))
        resp = client.get(f"/api/sirs/?youth_id={yid1}", headers=admin_headers)
        assert len(resp.json()) == 1

    def test_filter_by_status(self, client, admin_user, admin_headers):
        yid = self._create_youth(client, admin_headers)
        cat_id = self._create_offense_category(client, admin_headers)
        client.post("/api/sirs/", headers=admin_headers, json=make_sir_data(yid, cat_id, status="Open"))
        client.post("/api/sirs/", headers=admin_headers, json=make_sir_data(
            yid, cat_id, title="Another", status="Closed",
        ))
        resp = client.get("/api/sirs/?status=Open", headers=admin_headers)
        assert len(resp.json()) == 1

    def test_filter_by_offense_category_id(self, client, admin_user, admin_headers):
        yid = self._create_youth(client, admin_headers)
        cat1 = self._create_offense_category(client, admin_headers)
        cat2 = self._create_offense_category(client, admin_headers, category_name="SIR - Fighting")
        client.post("/api/sirs/", headers=admin_headers, json=make_sir_data(yid, cat1))
        client.post("/api/sirs/", headers=admin_headers, json=make_sir_data(yid, cat2))
        resp = client.get(f"/api/sirs/?offense_category_id={cat1}", headers=admin_headers)
        assert len(resp.json()) == 1

    def test_no_auth(self, client):
        resp = client.get("/api/sirs/")
        assert resp.status_code == 401
