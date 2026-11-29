"""
Conexión Postgres S1 CORE – SQLAlchemy async
"""
import logging
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import declarative_base

from app.infrastructure.config.settings import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

engine = create_async_engine(
    settings.POSTGRES_URL,
    echo=False,
    pool_size=10,
    max_overflow=20,
    pool_pre_ping=True,
)

AsyncSessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
Base = declarative_base()


async def get_db() -> AsyncSession:  # type: ignore
    async with AsyncSessionLocal() as session:
        yield session  # type: ignore[misc]


async def init_postgres():
    # Crear tablas outbox + futuras entidades (convocatorias, etc) vía create_all en dev
    # En prod usar alembic upgrade head
    from app.infrastructure.adapters.messaging.outbox import OutboxTable  # noqa: F401
    from app.infrastructure.adapters.persistence.postgres.models import Base as DomainBase  # noqa: F401
    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
            # Domain tables
            try:
                await conn.run_sync(DomainBase.metadata.create_all)
            except Exception:
                pass
        logger.info("✅ Postgres inicializado (tablas creadas si no existían)")
    except Exception as e:
        logger.warning(f"⚠️ Postgres init falló (¿no levantado?): {e}")


async def close_postgres():
    await engine.dispose()
    logger.info("🔌 Postgres cerrado")
