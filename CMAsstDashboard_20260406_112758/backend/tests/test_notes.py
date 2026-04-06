"""
Tests for the unified notes system.
"""
import pytest
from tests.conftest import make_note_data


class TestNotesCRUD:
    """Notes /api/notes/ CRUD"""

    def test_list_notes_empty(self, client, admin_user, admin_headers):
        resp = client.get("/api/notes/", headers=admin_headers)
        assert resp.status_code == 200
        assert resp.json() == []

    def test_create_note(self, client, admin_user, admin_headers):
        resp = client.post("/api/notes/", headers=admin_headers,
                          json=make_note_data())
        assert resp.status_code == 200
        data = resp.json()
        assert data["title"] == "Test Note"
        # created_by_user_id should be set from JWT
        assert data["created_by_user_id"] == admin_user.id

    def test_create_note_missing_title(self, client, admin_user, admin_headers):
        resp = client.post("/api/notes/", headers=admin_headers, json={
            "content": "No title",
            "start_date": "2024-07-15T09:00:00",
        })
        assert resp.status_code == 422

    def test_create_note_with_entity(self, client, admin_user, admin_headers):
        resp = client.post("/api/notes/", headers=admin_headers,
                          json=make_note_data(entity_type="youth", entity_id=1))
        assert resp.status_code == 200
        data = resp.json()
        assert data["entity_type"] == "youth"
        assert data["entity_id"] == 1

    def test_create_note_with_category(self, client, admin_user, admin_headers):
        resp = client.post("/api/notes/", headers=admin_headers,
                          json=make_note_data(category="case_note"))
        assert resp.status_code == 200
        assert resp.json()["category"] == "case_note"

    def test_get_note(self, client, admin_user, admin_headers):
        create = client.post("/api/notes/", headers=admin_headers,
                            json=make_note_data())
        note_id = create.json()["id"]
        resp = client.get(f"/api/notes/{note_id}", headers=admin_headers)
        assert resp.status_code == 200
        assert resp.json()["id"] == note_id

    def test_get_note_not_found(self, client, admin_user, admin_headers):
        resp = client.get("/api/notes/99999", headers=admin_headers)
        assert resp.status_code == 404

    def test_update_note(self, client, admin_user, admin_headers):
        create = client.post("/api/notes/", headers=admin_headers,
                            json=make_note_data())
        note_id = create.json()["id"]
        resp = client.put(f"/api/notes/{note_id}", headers=admin_headers, json={
            "title": "New Title",
        })
        assert resp.status_code == 200
        assert resp.json()["title"] == "New Title"

    def test_delete_note(self, client, admin_user, admin_headers):
        create = client.post("/api/notes/", headers=admin_headers,
                            json=make_note_data())
        note_id = create.json()["id"]
        resp = client.delete(f"/api/notes/{note_id}", headers=admin_headers)
        assert resp.status_code == 200

    def test_complete_note(self, client, admin_user, admin_headers):
        create = client.post("/api/notes/", headers=admin_headers,
                            json=make_note_data())
        note_id = create.json()["id"]
        resp = client.post(f"/api/notes/{note_id}/complete", headers=admin_headers)
        assert resp.status_code == 200
        assert resp.json()["status"] == "completed"
        assert resp.json()["completed_at"] is not None

    def test_reopen_note(self, client, admin_user, admin_headers):
        create = client.post("/api/notes/", headers=admin_headers,
                            json=make_note_data())
        note_id = create.json()["id"]
        client.post(f"/api/notes/{note_id}/complete", headers=admin_headers)
        resp = client.post(f"/api/notes/{note_id}/reopen", headers=admin_headers)
        assert resp.status_code == 200
        assert resp.json()["status"] == "active"
        assert resp.json()["completed_at"] is None

    def test_toggle_pin(self, client, admin_user, admin_headers):
        create = client.post("/api/notes/", headers=admin_headers,
                            json=make_note_data())
        note_id = create.json()["id"]
        # Pin
        resp = client.post(f"/api/notes/{note_id}/pin", headers=admin_headers)
        assert resp.status_code == 200
        assert resp.json()["is_pinned"] is True
        # Unpin
        resp = client.post(f"/api/notes/{note_id}/pin", headers=admin_headers)
        assert resp.status_code == 200
        assert resp.json()["is_pinned"] is False

    def test_filter_by_entity(self, client, admin_user, admin_headers):
        client.post("/api/notes/", headers=admin_headers,
                   json=make_note_data(entity_type="youth", entity_id=42))
        client.post("/api/notes/", headers=admin_headers,
                   json=make_note_data(title="General Note"))
        resp = client.get("/api/notes/?entity_type=youth&entity_id=42",
                         headers=admin_headers)
        assert resp.status_code == 200
        assert len(resp.json()) == 1
        assert resp.json()[0]["entity_id"] == 42

    def test_search_notes(self, client, admin_user, admin_headers):
        client.post("/api/notes/", headers=admin_headers,
                   json=make_note_data(title="Medication review"))
        client.post("/api/notes/", headers=admin_headers,
                   json=make_note_data(title="Unrelated task"))
        resp = client.get("/api/notes/?search=medication", headers=admin_headers)
        assert resp.status_code == 200
        assert len(resp.json()) == 1

    def test_no_auth(self, client):
        resp = client.get("/api/notes/")
        assert resp.status_code == 401
