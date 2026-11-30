"""JWT verification dependency for FastAPI routes."""
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt

from app.core.config import settings

# auto_error=False so we control the error response (Starlette raises 403 by
# default when the header is absent, but the spec requires 401).
_bearer = HTTPBearer(auto_error=False)

ALGORITHM = "HS256"


def verify_token(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
) -> str:
    """
    Verify the HS256 JWT from the Authorization: Bearer header.
    Returns the email claim on success.
    Raises 401 for missing/invalid tokens, 403 for wrong email.
    """
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "MISSING_TOKEN", "message": "Authorization header required"},
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = credentials.credentials
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail={"code": "INVALID_TOKEN", "message": "Invalid or expired token"},
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        payload = jwt.decode(token, settings.auth_secret, algorithms=[ALGORITHM])
    except JWTError:
        raise credentials_exception

    email: str | None = payload.get("email")
    if not email:
        raise credentials_exception

    if email != settings.allowed_email:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": "FORBIDDEN", "message": "Email not authorised"},
        )

    return email


# Convenience alias used as a FastAPI dependency
CurrentUser = Depends(verify_token)
