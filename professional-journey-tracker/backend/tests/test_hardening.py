"""Tests for security headers, CORS config, and rate limiting."""
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.core.middleware import RateLimitMiddleware, SecurityHeadersMiddleware


class TestCorsConfig:
    def test_wildcard_is_stripped_from_cors_origins(self):
        cfg = Settings(allowed_origins="*, https://app.example.com , http://localhost:3000")
        assert cfg.cors_origins == ["https://app.example.com", "http://localhost:3000"]


class TestSecurityHeaders:
    def test_security_headers_present_on_api_responses(self, client):
        resp = client.get("/api/health")
        assert resp.headers.get("x-content-type-options") == "nosniff"
        assert resp.headers.get("x-frame-options") == "DENY"
        assert resp.headers.get("referrer-policy") == "strict-origin-when-cross-origin"
        assert "camera=()" in resp.headers.get("permissions-policy", "")
        assert "cache-control" not in resp.headers

    def test_api_routes_set_no_store(self, client, auth_headers):
        resp = client.get("/api/dashboard", headers=auth_headers)
        assert resp.status_code == 200
        assert resp.headers.get("cache-control") == "no-store"

    def test_production_sets_hsts(self):
        mini = FastAPI()
        mini.add_middleware(SecurityHeadersMiddleware, is_production=True)

        @mini.get("/api/ping")
        def ping():
            return {"ok": True}

        tc = TestClient(mini)
        resp = tc.get("/api/ping")
        assert "max-age=31536000" in resp.headers.get("strict-transport-security", "")


class TestRateLimiting:
    def test_rate_limit_blocks_excess_requests_and_skips_health(self):
        mini = FastAPI()
        mini.add_middleware(RateLimitMiddleware, max_requests=2, window_seconds=60)

        @mini.get("/api/items")
        def items():
            return {"ok": True}

        @mini.get("/api/health")
        def health():
            return {"status": "ok"}

        tc = TestClient(mini)
        assert tc.get("/api/items").status_code == 200
        assert tc.get("/api/items").status_code == 200
        blocked = tc.get("/api/items")
        assert blocked.status_code == 429
        assert blocked.json()["error"]["code"] == "RATE_LIMITED"
        assert "retry-after" in blocked.headers

        # Health endpoint is never rate-limited
        assert tc.get("/api/health").status_code == 200

