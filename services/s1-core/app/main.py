"""
S1 CORE – Punto de entrada hexagonal
"""
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.infrastructure.config.settings import get_settings
from app.infrastructure.database.postgres import init_postgres, close_postgres
from app.infrastructure.database.mongo import connect_mongo, close_mongo
from app.infrastructure.adapters.http.routers import health, convocatorias, empresa, admin_moderation, egresado, egresados_admin, analisis_callback, auth, metrics, videos, contenido, encuestas, auditoria, trayectoria, solicitudes, admin_legacy_reads, rendimiento

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger(__name__)
settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info(f"Iniciando {settings.APP_NAME} v{settings.APP_VERSION} env={settings.APP_ENV}")
    # Postgres
    try:
        await init_postgres()
    except Exception as e:
        logger.warning(f"Postgres init diferido: {e}")
    # Seed bootstrap admin/consultor (.env) – idempotente
    try:
        from app.infrastructure.adapters.persistence.postgres.seed_users import ensure_seed_users
        await ensure_seed_users()
    except Exception as e:
        logger.warning(f"Seed usuarios diferido: {e}")
    # Mongo (dual-write mirror Fase 4)
    try:
        await connect_mongo()
    except Exception as e:
        logger.warning(f"Mongo connect diferido: {e}")
    # Outbox worker Fase 4 CDC → Rabbit
    outbox_task = None
    try:
        from app.infrastructure.adapters.messaging.publisher import RabbitEventPublisher
        from app.infrastructure.adapters.messaging.outbox_worker import run_outbox_worker
        from app.infrastructure.database.postgres import AsyncSessionLocal
        import asyncio

        def _session_factory():
            return AsyncSessionLocal()

        publisher = RabbitEventPublisher()
        outbox_task = asyncio.create_task(run_outbox_worker(_session_factory, publisher, interval=5))
        logger.info("📦 Outbox worker Fase 4 iniciado (5s)")
    except Exception as e:
        logger.warning(f"Outbox worker no iniciado: {e}")
    yield
    if outbox_task:
        outbox_task.cancel()
        try:
            import asyncio as _aio
            await _aio.gather(outbox_task, return_exceptions=True)
        except Exception:
            pass
    await close_postgres()
    await close_mongo()
    logger.info("S1 CORE detenido")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="S1 CORE – Bolsa & Identidad (hexagonal). Fase 5: Auth real JWT, Prometheus, SERVICE_TOKEN, hardening. Dual-write evaluando decommission.",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
)

try:
    from prometheus_fastapi_instrumentator import Instrumentator
    Instrumentator().instrument(app).expose(app, endpoint="/metrics", include_in_schema=False)
    logger.info("📊 Prometheus S1 /metrics habilitado")
except Exception as e:
    logger.warning(f"Prometheus S1 no habilitado: {e}")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept"],
)


@app.exception_handler(ValueError)
async def value_error_handler(request: Request, exc: ValueError):
    return JSONResponse(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, content={"success": False, "message": str(exc), "data": None})


@app.exception_handler(Exception)
async def generic_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled: {exc}", exc_info=True)
    return JSONResponse(status_code=500, content={"success": False, "message": "Error interno S1 CORE", "data": None})


# Routers hexagonales (adapters http)
app.include_router(health.router)
app.include_router(metrics.router)
app.include_router(auth.router, prefix="/api/v1/core")
app.include_router(auth.router, prefix="/api/v1", include_in_schema=False)
app.include_router(egresado.core_router)
app.include_router(egresado.router, include_in_schema=False)
app.include_router(egresados_admin.router)
app.include_router(convocatorias.router)
app.include_router(convocatorias.legacy_router)
app.include_router(empresa.router)
app.include_router(videos.router)
app.include_router(videos.legacy_router)
app.include_router(contenido.carousel_router)
app.include_router(contenido.carousel_legacy)
app.include_router(contenido.pasos_router)
app.include_router(contenido.pasos_legacy)
app.include_router(contenido.secciones_router)
app.include_router(contenido.secciones_legacy)
app.include_router(contenido.config_router)
app.include_router(contenido.config_legacy)
app.include_router(contenido.perfiles_router)
app.include_router(contenido.perfiles_legacy)
app.include_router(encuestas.core_router)
app.include_router(encuestas.admin_legacy)
app.include_router(encuestas.egresado_legacy)
app.include_router(encuestas.empresa_legacy)
app.include_router(auditoria.logs_router)
app.include_router(auditoria.core_router)
app.include_router(auditoria.quejas_public)
app.include_router(trayectoria.core_router)
app.include_router(trayectoria.legacy_router)
app.include_router(solicitudes.solicitudes_router)
app.include_router(solicitudes.public_router)
app.include_router(solicitudes.users_router)
app.include_router(analisis_callback.router)
app.include_router(admin_legacy_reads.router, prefix="/api/v1/core")
app.include_router(admin_legacy_reads.router, prefix="/api/v1", include_in_schema=False)
app.include_router(admin_moderation.router, prefix="/api/v1/core")
app.include_router(admin_moderation.router, prefix="/api/v1", include_in_schema=False)
app.include_router(rendimiento.router, prefix="/api/v1/core")
app.include_router(rendimiento.router, prefix="/api/v1", include_in_schema=False)
