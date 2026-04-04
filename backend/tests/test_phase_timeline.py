"""
Tests for phase timeline endpoints.
"""
import pytest


class TestPhaseTimeline:
    """Phase timeline /api/phase-timeline/ endpoints"""

    def test_get_records_empty(self, client, admin_user, admin_headers):
        resp = client.get("/api/phase-timeline/records", headers=admin_headers)
        assert resp.status_code == 200
        data = resp.json()
        assert data["total_records"] == 0
        assert data["records"] == []

    def test_delete_all_records_empty(self, client, admin_user, admin_headers):
        resp = client.delete("/api/phase-timeline/records", headers=admin_headers)
        assert resp.status_code == 200
        assert resp.json()["count"] == 0

    def test_delete_week_records(self, client, admin_user, admin_headers):
        resp = client.delete("/api/phase-timeline/records/week/2024-01-01", headers=admin_headers)
        assert resp.status_code == 200

    def test_no_auth(self, client):
        resp = client.get("/api/phase-timeline/records")
        assert resp.status_code == 401


class TestReports:
    """Reports /api/reports/ endpoints"""

    def test_no_auth(self, client):
        resp = client.get("/api/reports/commissary/pdf?start_date=2024-01-01&end_date=2024-01-31")
        assert resp.status_code == 401
