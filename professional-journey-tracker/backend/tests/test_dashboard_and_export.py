"""Tests for dashboard, appraisal summary, and CSV export endpoints."""
import csv
import io


def _create_entry(client, headers, **kwargs):
    payload = {
        "title": "Sample work",
        "start_date": "2026-03-10",
        **kwargs,
    }
    resp = client.post("/api/entries", json=payload, headers=headers)
    assert resp.status_code == 201
    return resp.json()


class TestDashboard:
    def test_requires_auth(self, client):
        resp = client.get("/api/dashboard")
        assert resp.status_code == 401

    def test_dashboard_counts(self, client, auth_headers):
        _create_entry(
            client,
            auth_headers,
            title="Launched v1",
            start_date="2026-03-10",
            project="Core",
            skills=["Python", "FastAPI"],
        )
        _create_entry(
            client,
            auth_headers,
            title="Built UI",
            start_date="2026-03-15",
            project="Frontend",
            skills=["React"],
        )

        resp = client.get("/api/dashboard", headers=auth_headers)
        assert resp.status_code == 200
        data = resp.json()
        assert data["total_entries"] == 2
        assert data["total_projects"] == 2
        assert data["total_skills"] == 3
        assert len(data["last_5_entries"]) == 2
        assert isinstance(data["current_week_review_exists"], bool)
        assert isinstance(data["current_month_review_exists"], bool)


class TestAppraisalSummary:
    def test_requires_auth(self, client):
        resp = client.get(
            "/api/appraisal/summary?start_date=2026-01-01&end_date=2026-06-30"
        )
        assert resp.status_code == 401

    def test_summary_aggregates_period(self, client, auth_headers):
        _create_entry(
            client,
            auth_headers,
            title="H1 deliverable",
            start_date="2026-02-01",
            project="Alpha",
            category="Delivery",
            skills=["Python", "SQL"],
            outcome="Reduced latency by 30%",
            evidence_links=[
                {"label": "PR #12", "url": "https://github.com/org/repo/pull/12"}
            ],
        )
        _create_entry(
            client,
            auth_headers,
            title="H2 deliverable",
            start_date="2026-08-01",
            project="Beta",
            category="Architecture",
            skills=["Go"],
            outcome="Shipped service",
        )

        resp = client.get(
            "/api/appraisal/summary?start_date=2026-01-01&end_date=2026-06-30",
            headers=auth_headers,
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["total_entries"] == 1
        assert data["total_evidence"] == 1
        assert data["by_project"] == [{"project": "Alpha", "count": 1}]
        assert data["by_category"] == [{"category": "Delivery", "count": 1}]
        assert {s["skill"]: s["count"] for s in data["top_skills"]} == {
            "Python": 1,
            "SQL": 1,
        }
        assert data["outcomes"] == ["Reduced latency by 30%"]


class TestExportCsv:
    def test_requires_auth(self, client):
        resp = client.get("/api/entries/export")
        assert resp.status_code == 401

    def test_export_filtered_csv(self, client, auth_headers):
        _create_entry(
            client,
            auth_headers,
            title="In range",
            start_date="2026-04-05",
            project="Alpha",
            skills=["Python"],
            evidence_links=[
                {"label": "Doc", "url": "https://docs.example.com/1"}
            ],
        )
        _create_entry(
            client,
            auth_headers,
            title="Out of range",
            start_date="2026-09-01",
            project="Beta",
        )

        resp = client.get(
            "/api/entries/export?start_date=2026-01-01&end_date=2026-06-30",
            headers=auth_headers,
        )
        assert resp.status_code == 200
        assert resp.headers["content-type"].startswith("text/csv")
        assert "entries.csv" in resp.headers.get("content-disposition", "")

        rows = list(csv.DictReader(io.StringIO(resp.text)))
        assert len(rows) == 1
        assert rows[0]["title"] == "In range"
        assert rows[0]["project"] == "Alpha"
        assert rows[0]["skills"] == "Python"
        assert "https://docs.example.com/1" in rows[0]["evidence_links"]

