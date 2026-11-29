"""
Conexión Mongo S1 CORE – Beanie (heredado monolito) para collections que siguen en Mongo en Fase 0
"""
import logging
from typing import Optional

import motor.motor_asyncio
from beanie import init_beanie

from app.infrastructure.config.settings import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

client: Optional[motor.motor_asyncio.AsyncIOMotorClient] = None


async def connect_mongo():
    global client
    if settings.USE_MOCK_DB:
        from mongomock_motor import AsyncMongoMockClient  # type: ignore

        client = AsyncMongoMockClient()  # type: ignore[assignment]
        logger.warning("⚠️ S1 Mongo mock activo")
    else:
        client = motor.motor_asyncio.AsyncIOMotorClient(settings.MONGODB_URL)
    db = client[settings.MONGODB_DB_NAME]
    # Fase 4: dual-write necesita mirror global
    try:
        from app.infrastructure.adapters.persistence.dual_write.mongo_mirror import MongoMirror, set_global_mirror
        mirror = MongoMirror(client, settings.MONGODB_DB_NAME)
        set_global_mirror(mirror)
        logger.info("🪞 Mongo mirror global seteado Fase 4")
    except Exception as e:
        logger.warning(f"Mirror set fallo: {e}")
    try:
        from app.infrastructure.adapters.persistence.mongo.documents import DOCUMENT_MODELS

        await init_beanie(database=db, document_models=DOCUMENT_MODELS, allow_index_dropping=True)
        logger.info(f"✅ S1 Mongo conectado: {settings.MONGODB_DB_NAME} ({len(DOCUMENT_MODELS)} models)")
    except Exception as e:
        logger.warning(f"⚠️ Beanie init S1 Mongo falló: {e}")


async def close_mongo():
    global client
    if client:
        client.close()
        logger.info("🔌 S1 Mongo cerrado")
