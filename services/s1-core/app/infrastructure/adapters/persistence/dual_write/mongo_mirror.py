"""
Mongo mirror helper – Fase 4 dual-write
Escribe copia espejo en Mongo para transición (S1 primario Postgres, mirror Mongo)
Fire-and-forget con log, no bloquea commit Postgres.
Mirror permite rollback Fase 4 y verificación counts.
"""
import logging
from typing import Any, Optional

logger = logging.getLogger(__name__)


class MongoMirror:
    def __init__(self, mongo_client=None, db_name: str = "BOLSA_EMPLEO_DB_UNIPMYO"):
        self.client = mongo_client
        self.db_name = db_name

    def set_client(self, client):
        self.client = client

    async def upsert(self, collection: str, doc_id: str, doc: dict[str, Any]) -> None:
        if not self.client:
            return
        try:
            # Normalizar _id: si doc ya tiene _id string, usarlo; si no, usar doc_id
            # Mongo tolera string _id en nuestro esquema Fase 4 (no ObjectId)
            db = self.client[self.db_name]
            await db[collection].update_one({"_id": doc_id}, {"$set": doc}, upsert=True)
            logger.debug(f"🪞 Mongo mirror upsert {collection}/{doc_id}")
        except Exception as e:
            logger.warning(f"⚠️ Mongo mirror fallo {collection}/{doc_id}: {e}")

    async def delete(self, collection: str, doc_id: str) -> None:
        if not self.client:
            return
        try:
            db = self.client[self.db_name]
            await db[collection].delete_one({"_id": doc_id})
            logger.debug(f"🪞 Mongo mirror delete {collection}/{doc_id}")
        except Exception as e:
            logger.warning(f"⚠️ Mongo mirror delete fallo {collection}/{doc_id}: {e}")

    async def count(self, collection: str) -> int:
        if not self.client:
            return -1
        try:
            db = self.client[self.db_name]
            return await db[collection].count_documents({})
        except Exception:
            return -1


# Singleton global – seteado en lifespan s1-core
_global_mirror: Optional[MongoMirror] = None


def get_mirror() -> Optional[MongoMirror]:
    return _global_mirror


def set_global_mirror(mirror: MongoMirror):
    global _global_mirror
    _global_mirror = mirror
