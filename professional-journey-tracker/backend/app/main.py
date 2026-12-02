"""FastAPI application entry point."""
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import dashboard, entries, metadata, reviews
from app.core.config import settings
from app.core.database import check_db_connection
from app.core.middleware import RateLimitMiddleware, SecurityHeadersMiddleware

app = FastAPI(
    title="Professional Journey Tracker API",
    version="1.0.0",
    description="Backend API for the Professional Journey Tracker single-user app.",
)

# ── Security Headers & Rate Limiting ──────────────────────────────────────────
app.add_middleware(
    SecurityHeadersMiddleware,
    is_production=settings.environment.lower() == "production",
)
app.add_middleware(
    RateLimitMiddleware,
    max_requests=settings.rate_limit_requests,
    window_seconds=settings.rate_limit_window_seconds,
)

# ── CORS ──────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

# ── Global error handler: normalize to { error: { code, message } } ──────────
@app.exception_handler(Exception)
async def generic_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"error": {"code": "INTERNAL_ERROR", "message": "An unexpected error occurred"}},
    )


# ── Routes ────────────────────────────────────────────────────────────────────
API_PREFIX = "/api"

app.include_router(entries.router, prefix=API_PREFIX)
app.include_router(reviews.router, prefix=API_PREFIX)
app.include_router(dashboard.router, prefix=API_PREFIX)
app.include_router(metadata.router, prefix=API_PREFIX)


# ── Root & Health (no auth) ───────────────────────────────────────────────────
@app.get("/", tags=["health"])
async def root():
    return {
        "message": "CareerDairy API is running",
        "status": "ok",
    }


@app.get("/api/health", tags=["health"])
def health():
    db_ok = check_db_connection()
    return {
        "status": "ok" if db_ok else "degraded",
        "database": "connected" if db_ok else "unreachable",
    }
