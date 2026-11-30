"""Tests for auth: 401 on missing/invalid token, 403 on wrong email."""
from datetime import datetime, timedelta, timezone

import pytest
from jose import jwt

from app.core.config import settings
from tests.conftest import make_token

ALGORITHM = "HS256"


class TestNoToken:
    def test_entries_401_no_token(self, client):
        resp = client.get("/api/entries")
        assert resp.status_code == 401

    def test_dashboard_401_no_token(self, client):
        # dashboard calls DB — patch the DB-dependent part
        resp = client.get("/api/dashboard")
        # Could be 401 (auth rejected before DB) or 500 (SQLite incompatibility after auth)
        # In SQLite mode the auth check still fires first → 401
        assert resp.status_code == 401

    def test_reviews_401_no_token(self, client):
        resp = client.get("/api/reviews")
        assert resp.status_code == 401

    def test_health_no_auth_required(self, client):
        # /health should not require auth (may return 200 or degraded)
        resp = client.get("/api/health")
        assert resp.status_code == 200


class TestInvalidToken:
    def test_malformed_token_401(self, client):
        resp = client.get(
            "/api/entries", headers={"Authorization": "Bearer notavalidjwt"}
        )
        assert resp.status_code == 401

    def test_wrong_secret_401(self, client):
        token = make_token(secret="wrong-secret-entirely")
        resp = client.get(
            "/api/entries", headers={"Authorization": f"Bearer {token}"}
        )
        assert resp.status_code == 401

    def test_expired_token_401(self, client):
        token = make_token(exp_delta=-60)  # expired 60 s ago
        resp = client.get(
            "/api/entries", headers={"Authorization": f"Bearer {token}"}
        )
        assert resp.status_code == 401


class TestWrongEmail:
    def test_different_email_403(self, client):
        token = make_token(email="attacker@example.com")
        resp = client.get(
            "/api/entries", headers={"Authorization": f"Bearer {token}"}
        )
        assert resp.status_code == 403


class TestValidToken:
    def test_valid_token_200(self, client, auth_headers):
        resp = client.get("/api/entries", headers=auth_headers)
        assert resp.status_code == 200
