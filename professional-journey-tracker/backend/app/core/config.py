from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
    )

    # Database
    database_url: str = ""

    # Auth
    auth_secret: str = "dev-secret-change-me"
    allowed_email: str = ""

    # Environment ("development" | "production")
    environment: str = "development"

    # CORS — comma-separated
    allowed_origins: str = "http://localhost:3000"

    # Rate limiting (in-memory sliding window per client IP)
    rate_limit_requests: int = 120
    rate_limit_window_seconds: int = 60

    @property
    def cors_origins(self) -> list[str]:
        origins = [o.strip() for o in self.allowed_origins.split(",") if o.strip()]
        # Never allow wildcard origin alongside allow_credentials=True
        return [o for o in origins if o != "*"]


settings = Settings()
