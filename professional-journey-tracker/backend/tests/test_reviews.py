"""Tests for reviews: create, duplicate protection, list, update."""
import uuid

import pytest


def _create(client, headers, **kwargs):
    payload = {
        "review_type": "weekly",
        "period_start": "2026-01-06",
        "period_end": "2026-01-12",
        **kwargs,
    }
    return client.post("/api/reviews", json=payload, headers=headers)


class TestCreateReview:
    def test_create_weekly(self, client, auth_headers):
        resp = _create(client, auth_headers)
        assert resp.status_code == 201
        data = resp.json()
        assert data["review_type"] == "weekly"
        assert data["period_start"] == "2026-01-06"

    def test_create_monthly(self, client, auth_headers):
        resp = client.post(
            "/api/reviews",
            json={
                "review_type": "monthly",
                "period_start": "2026-02-01",
                "period_end": "2026-02-28",
                "summary": "Great month",
            },
            headers=auth_headers,
        )
        assert resp.status_code == 201
        assert resp.json()["review_type"] == "monthly"

    def test_invalid_type_422(self, client, auth_headers):
        resp = client.post(
            "/api/reviews",
            json={
                "review_type": "quarterly",
                "period_start": "2026-01-01",
                "period_end": "2026-03-31",
            },
            headers=auth_headers,
        )
        assert resp.status_code == 422

    def test_period_end_before_start_422(self, client, auth_headers):
        resp = client.post(
            "/api/reviews",
            json={
                "review_type": "weekly",
                "period_start": "2026-01-12",
                "period_end": "2026-01-06",
            },
            headers=auth_headers,
        )
        assert resp.status_code == 422


class TestDuplicateReview:
    def test_duplicate_409(self, client, auth_headers):
        _create(client, auth_headers, period_start="2026-03-02", period_end="2026-03-08")
        resp = _create(
            client, auth_headers, period_start="2026-03-02", period_end="2026-03-08"
        )
        assert resp.status_code == 409
        assert resp.json()["detail"]["code"] == "DUPLICATE_REVIEW"

    def test_different_type_same_start_ok(self, client, auth_headers):
        """weekly and monthly can share the same period_start (different type)."""
        _create(
            client,
            auth_headers,
            review_type="weekly",
            period_start="2026-04-01",
            period_end="2026-04-07",
        )
        resp = client.post(
            "/api/reviews",
            json={
                "review_type": "monthly",
                "period_start": "2026-04-01",
                "period_end": "2026-04-30",
            },
            headers=auth_headers,
        )
        assert resp.status_code == 201


class TestUpdateReview:
    def test_update_summary(self, client, auth_headers):
        create_resp = _create(
            client, auth_headers, period_start="2026-05-04", period_end="2026-05-10"
        )
        review_id = create_resp.json()["id"]

        resp = client.put(
            f"/api/reviews/{review_id}",
            json={"summary": "Updated summary"},
            headers=auth_headers,
        )
        assert resp.status_code == 200
        assert resp.json()["summary"] == "Updated summary"

    def test_update_missing_404(self, client, auth_headers):
        resp = client.put(
            f"/api/reviews/{uuid.uuid4()}",
            json={"summary": "x"},
            headers=auth_headers,
        )
        assert resp.status_code == 404


class TestListReviews:
    def test_list_all(self, client, auth_headers):
        _create(client, auth_headers, period_start="2026-06-01", period_end="2026-06-07")
        resp = client.get("/api/reviews", headers=auth_headers)
        assert resp.status_code == 200
        data = resp.json()
        assert "items" in data
        assert "total" in data

    def test_filter_by_type(self, client, auth_headers):
        client.post(
            "/api/reviews",
            json={
                "review_type": "monthly",
                "period_start": "2026-07-01",
                "period_end": "2026-07-31",
            },
            headers=auth_headers,
        )
        resp = client.get("/api/reviews?review_type=monthly", headers=auth_headers)
        for item in resp.json()["items"]:
            assert item["review_type"] == "monthly"
