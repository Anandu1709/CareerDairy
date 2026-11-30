"""Tests for entries CRUD, validation, filtering, search and pagination."""
import json
import uuid
from datetime import date

import pytest


def _create(client, headers, **kwargs):
    payload = {"title": "Test entry", "start_date": "2026-06-01", **kwargs}
    return client.post("/api/entries", json=payload, headers=headers)


class TestCreateEntry:
    def test_minimal_entry(self, client, auth_headers):
        resp = _create(client, auth_headers)
        assert resp.status_code == 201
        data = resp.json()
        assert data["title"] == "Test entry"
        assert data["start_date"] == "2026-06-01"
        assert data["skills"] == []
        assert data["evidence_links"] == []

    def test_full_entry(self, client, auth_headers):
        resp = _create(
            client,
            auth_headers,
            title="Full entry",
            description="A description",
            start_date="2026-01-01",
            end_date="2026-01-05",
            project="Project Alpha",
            category="Engineering",
            skills=["Python", "FastAPI"],
            outcome="Shipped feature X",
            evidence_links=[{"label": "PR", "url": "https://github.com/pr/1"}],
        )
        assert resp.status_code == 201
        data = resp.json()
        assert data["project"] == "Project Alpha"
        assert data["skills"] == ["Python", "FastAPI"]
        assert len(data["evidence_links"]) == 1


class TestDateValidation:
    def test_end_before_start_422(self, client, auth_headers):
        resp = _create(
            client,
            auth_headers,
            start_date="2026-06-10",
            end_date="2026-06-01",
        )
        assert resp.status_code == 422

    def test_end_equals_start_ok(self, client, auth_headers):
        resp = _create(
            client,
            auth_headers,
            start_date="2026-06-10",
            end_date="2026-06-10",
        )
        assert resp.status_code == 201

    def test_end_after_start_ok(self, client, auth_headers):
        resp = _create(
            client,
            auth_headers,
            start_date="2026-06-01",
            end_date="2026-06-30",
        )
        assert resp.status_code == 201

    def test_no_end_date_ok(self, client, auth_headers):
        resp = _create(client, auth_headers, start_date="2026-06-15")
        assert resp.status_code == 201
        assert resp.json()["end_date"] is None


class TestEvidenceLinkValidation:
    def test_http_url_rejected(self, client, auth_headers):
        resp = _create(
            client,
            auth_headers,
            evidence_links=[{"label": "PR", "url": "http://github.com/pr/1"}],
        )
        assert resp.status_code == 422

    def test_missing_label_rejected(self, client, auth_headers):
        resp = _create(
            client,
            auth_headers,
            evidence_links=[{"label": "", "url": "https://github.com/pr/1"}],
        )
        assert resp.status_code == 422

    def test_max_10_links_ok(self, client, auth_headers):
        links = [
            {"label": f"Link {i}", "url": f"https://example.com/{i}"}
            for i in range(10)
        ]
        resp = _create(client, auth_headers, evidence_links=links)
        assert resp.status_code == 201

    def test_11_links_rejected(self, client, auth_headers):
        links = [
            {"label": f"Link {i}", "url": f"https://example.com/{i}"}
            for i in range(11)
        ]
        resp = _create(client, auth_headers, evidence_links=links)
        assert resp.status_code == 422


class TestGetUpdateDelete:
    def test_get_entry(self, client, auth_headers):
        create_resp = _create(client, auth_headers, title="Get me")
        entry_id = create_resp.json()["id"]

        resp = client.get(f"/api/entries/{entry_id}", headers=auth_headers)
        assert resp.status_code == 200
        assert resp.json()["title"] == "Get me"

    def test_get_missing_404(self, client, auth_headers):
        resp = client.get(f"/api/entries/{uuid.uuid4()}", headers=auth_headers)
        assert resp.status_code == 404

    def test_update_entry(self, client, auth_headers):
        create_resp = _create(client, auth_headers, title="Before update")
        entry_id = create_resp.json()["id"]

        update_payload = {
            "title": "After update",
            "start_date": "2026-06-01",
        }
        resp = client.put(
            f"/api/entries/{entry_id}", json=update_payload, headers=auth_headers
        )
        assert resp.status_code == 200
        assert resp.json()["title"] == "After update"

    def test_delete_entry(self, client, auth_headers):
        create_resp = _create(client, auth_headers, title="Delete me")
        entry_id = create_resp.json()["id"]

        del_resp = client.delete(f"/api/entries/{entry_id}", headers=auth_headers)
        assert del_resp.status_code == 204

        get_resp = client.get(f"/api/entries/{entry_id}", headers=auth_headers)
        assert get_resp.status_code == 404

    def test_delete_missing_404(self, client, auth_headers):
        resp = client.delete(f"/api/entries/{uuid.uuid4()}", headers=auth_headers)
        assert resp.status_code == 404


class TestFilters:
    def _seed(self, client, headers):
        entries = [
            {"title": "Alpha", "start_date": "2026-01-15", "project": "Apollo", "category": "Engineering"},
            {"title": "Beta", "start_date": "2026-03-10", "project": "Apollo", "category": "Research"},
            {"title": "Gamma", "start_date": "2026-06-01", "project": "Hermes", "category": "Engineering"},
        ]
        ids = []
        for e in entries:
            r = client.post("/api/entries", json=e, headers=headers)
            ids.append(r.json()["id"])
        return ids

    def test_filter_by_project(self, client, auth_headers):
        self._seed(client, auth_headers)
        resp = client.get("/api/entries?project=Apollo", headers=auth_headers)
        data = resp.json()
        assert all(e["project"] == "Apollo" for e in data["items"])

    def test_filter_by_category(self, client, auth_headers):
        self._seed(client, auth_headers)
        resp = client.get("/api/entries?category=Engineering", headers=auth_headers)
        data = resp.json()
        assert all(e["category"] == "Engineering" for e in data["items"])

    def test_filter_by_date_range(self, client, auth_headers):
        self._seed(client, auth_headers)
        resp = client.get(
            "/api/entries?start_date=2026-02-01&end_date=2026-05-01",
            headers=auth_headers,
        )
        data = resp.json()
        for e in data["items"]:
            assert e["start_date"] >= "2026-02-01"
            assert e["start_date"] <= "2026-05-01"

    def test_pagination(self, client, auth_headers):
        # Seed 5 more entries
        for i in range(5):
            client.post(
                "/api/entries",
                json={"title": f"Page entry {i}", "start_date": "2026-07-01"},
                headers=auth_headers,
            )
        resp = client.get("/api/entries?page=1&page_size=2", headers=auth_headers)
        data = resp.json()
        assert len(data["items"]) <= 2
        assert data["page"] == 1
        assert data["page_size"] == 2
        assert "total" in data

    def test_sort_asc(self, client, auth_headers):
        self._seed(client, auth_headers)
        resp = client.get("/api/entries?sort=asc", headers=auth_headers)
        dates = [e["start_date"] for e in resp.json()["items"]]
        assert dates == sorted(dates)

    def test_sort_desc(self, client, auth_headers):
        self._seed(client, auth_headers)
        resp = client.get("/api/entries?sort=desc", headers=auth_headers)
        dates = [e["start_date"] for e in resp.json()["items"]]
        assert dates == sorted(dates, reverse=True)
