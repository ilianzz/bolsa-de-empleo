import logging

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import text

from app.infrastructure.config.settings import get_settings
from app.infrastructure.database.postgres import engine

router = APIRouter(tags=["health"])
settings = get_settings()
logger = logging.getLogger(__name__)


@router.get("/health")
@router.get("/api/v1/core/health")
@router.get("/api/v1/health")
async def health():
    dependencies = {}
    try:
        async with engine.connect() as connection:
            await connection.execute(text("SELECT 1"))
        dependencies["postgres"] = "healthy"
    except Exception as exc:
        logger.warning("Health check Postgres falló: %s", exc)
        dependencies["postgres"] = "unavailable"

    try:
        from app.infrastructure.database import mongo

        if mongo.client is None:
            raise RuntimeError("Mongo client no inicializado")
        await mongo.client.admin.command("ping")
        dependencies["mongo"] = "healthy"
    except Exception as exc:
        logger.warning("Health check Mongo falló: %s", exc)
        dependencies["mongo"] = "unavailable"

    if any(value != "healthy" for value in dependencies.values()):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "status": "unhealthy",
                "service": "s1-core",
                "dependencies": dependencies,
            },
        )

    return {
        "status": "healthy",
        "service": "s1-core",
        "version": settings.APP_VERSION,
        "env": settings.APP_ENV,
        "dependencies": dependencies,
    }


@router.get("/")
async def root():
    return {"app": settings.APP_NAME, "version": settings.APP_VERSION, "status": "online", "service": "s1-core", "docs": "/docs"}
