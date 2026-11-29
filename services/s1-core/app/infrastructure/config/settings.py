"""
Settings S1 CORE – Hexagonal
Mantiene compatibilidad con backend/app/config.py pero añade Postgres/Rabbit
"""
from functools import lru_cache
from pathlib import Path
from typing import List, Optional

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=Path(__file__).parents[3] / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
        validate_assignment=True,
    )

    APP_ENV: str = "development"
    APP_NAME: str = "S1 CORE – Bolsa & Identidad"
    APP_VERSION: str = "2.0.0-fase0"
    PORT: int = 8000
    DEBUG: bool = True

    # Postgres (nuevo – Fase 0 dual)
    POSTGRES_URL: str = "postgresql+asyncpg://egresados:egresados_secret@localhost:5432/egresados_hex"
    POSTGRES_SYNC_URL: str = "postgresql://egresados:egresados_secret@localhost:5432/egresados_hex"

    # Mongo (legacy + config dinámica)
    MONGODB_URL: str = "mongodb://localhost:27017/BOLSA_EMPLEO_DB_UNIPMYO"
    MONGODB_DB_NAME: str = "BOLSA_EMPLEO_DB_UNIPMYO"
    USE_MOCK_DB: bool = False
    MONGODB_FALLBACK_TO_MOCK_ON_FAIL: bool = True

    # Redis / Rabbit
    REDIS_URL: Optional[str] = "redis://localhost:6379/0"
    RABBITMQ_URL: str = "amqp://guest:guest@localhost:5672/"

    # Auth
    JWT_SECRET_KEY: str = "cambia_este_secret_por_uno_seguro_32_chars_min"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    JWT_REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    CORS_ORIGINS: List[str] = ["http://localhost:3000", "http://localhost:8080"]

    ADMIN_EMAIL: str = "admin@uniputumayo.edu.co"
    ADMIN_PASSWORD: str = "Admin@2024!"
    CONSULTOR_EMAIL: str = "consultor@uniputumayo.edu.co"
    CONSULTOR_PASSWORD: str = "Consultor@2024!"

    CLOUDINARY_CLOUD_NAME: str = ""
    CLOUDINARY_API_KEY: str = ""
    CLOUDINARY_API_SECRET: str = ""

    # Cloud consumido por frontend URL
    FRONTEND_URL: str = "http://localhost:3000"
    CONTRATO_DIAS_LIMITE_RESPUESTA: int = 8

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors(cls, v):
        if isinstance(v, str):
            import json
            return json.loads(v)
        return v

    @property
    def is_production(self) -> bool:
        return self.APP_ENV == "production"


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]
