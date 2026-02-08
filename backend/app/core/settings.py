from typing import Optional

from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field


def _split_csv(value: Optional[str]) -> list[str]:
    if not value:
        return []
    return [v.strip() for v in value.split(",") if v.strip()]


class Settings(BaseSettings):
    # Load env vars from either repo root (.env) or backend/.env depending on where the server is started.
    # Also supports `.env.example` as a convenience (users often edit it by mistake).
    model_config = SettingsConfigDict(
        env_file=(".env", ".env.example", "../.env", "../.env.example"),
        env_file_encoding="utf-8",
    )

    app_name: str = Field(default="patient-diagnosis-drift", alias="APP_NAME")
    env: str = Field(default="dev", alias="ENV")

    cors_origins_raw: str = Field(default="http://localhost:5173", alias="CORS_ORIGINS")

    database_url: str = Field(default="sqlite+aiosqlite:///./app.db", alias="DATABASE_URL")
    redis_url: str = Field(default="redis://localhost:6379/0", alias="REDIS_URL")

    gemini_api_key: Optional[str] = Field(default=None, alias="GEMINI_API_KEY")
    gemini_model: str = Field(default="gemini-flash-latest", alias="GEMINI_MODEL")

    embedding_model: str = Field(default="sentence-transformers/all-MiniLM-L6-v2", alias="EMBEDDING_MODEL")

    vector_store_dir: str = Field(default=".vector_store", alias="VECTOR_STORE_DIR")
    report_cache_ttl_seconds: int = Field(default=900, alias="REPORT_CACHE_TTL_SECONDS")

    @property
    def cors_origins(self) -> list[str]:
        return _split_csv(self.cors_origins_raw)


settings = Settings()
