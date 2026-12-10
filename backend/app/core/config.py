from functools import lru_cache

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str
    jwt_secret_key: SecretStr
    jwt_access_token_minutes: int = Field(default=60, gt=0, le=1440)
    cors_origins: list[str] = ["http://localhost:5173"]
    upload_dir: str = "./uploads"
    max_upload_size_mb: int = Field(default=15, gt=0, le=100)
    admin_bootstrap_token: SecretStr

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


@lru_cache
def get_settings() -> Settings:
    return Settings()
