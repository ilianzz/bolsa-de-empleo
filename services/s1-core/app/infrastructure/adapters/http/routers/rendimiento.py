"""System resource metrics for the administrator dashboard."""
import asyncio
import logging

from fastapi import APIRouter, Depends

from app.infrastructure.adapters.external.cloudinary_adapter import configure
from app.infrastructure.database import mongo
from app.infrastructure.http.dependencies import require_admin

logger = logging.getLogger(__name__)
router = APIRouter(tags=["admin-rendimiento"])


def _usage_metric(value: object) -> dict[str, int | float | None]:
    metric = value if isinstance(value, dict) else {}
    return {
        "usage": metric.get("usage", 0),
        "limit": metric.get("limit"),
        "used_percent": metric.get("used_percent"),
    }


async def _cloudinary_metrics() -> dict:
    try:
        configure()
        import cloudinary.api

        usage = await asyncio.to_thread(cloudinary.api.usage)
        resources = int(usage.get("resources") or 0)
        derived = int(usage.get("derived_resources") or 0)
        raw_resources = int(usage.get("raw_resources") or 0)
        return {
            "plan": usage.get("plan") or "Desconocido",
            "credits": _usage_metric(usage.get("credits")),
            "storage": _usage_metric(usage.get("storage")),
            "bandwidth": _usage_metric(usage.get("bandwidth")),
            "total_images": resources,
            "total_raw": raw_resources,
            "images_including_derived": resources + derived,
            "raw_including_derived": raw_resources,
        }
    except Exception:
        logger.exception("No se pudieron consultar las métricas de Cloudinary")
        return {
            "plan": "No disponible",
            "credits": {"usage": 0, "limit": 0, "used_percent": None},
            "storage": {"usage": 0, "limit": None, "used_percent": None},
            "bandwidth": {"usage": 0, "limit": None, "used_percent": None},
            "total_images": 0,
            "total_raw": 0,
            "images_including_derived": 0,
            "raw_including_derived": 0,
            "error": "No se pudieron consultar métricas de Cloudinary. Revisa la configuración y los logs.",
        }


async def _mongo_metrics() -> dict:
    client = mongo.client
    if client is None:
        return {
            "dataSize": 0,
            "storageSize": 0,
            "indexSize": 0,
            "fileSize": 0,
            "objects": 0,
            "collections": 0,
            "collections_detail": {},
            "avg_obj_size": 0,
            "error": "La conexión a MongoDB no está disponible.",
        }

    try:
        db = client[mongo.settings.MONGODB_DB_NAME]
        stats = await db.command("dbStats")
        collection_names = await db.list_collection_names(filter={"type": "collection"})
        collections_detail: dict[str, int] = {}
        for name in collection_names:
            collection_stats = await db.command("collStats", name)
            collections_detail[name] = int(collection_stats.get("count") or 0)

        return {
            "dataSize": stats.get("dataSize", 0),
            "storageSize": stats.get("storageSize", 0),
            "indexSize": stats.get("indexSize", 0),
            "fileSize": stats.get("fsTotalSize", 0),
            "objects": stats.get("objects", 0),
            "collections": stats.get("collections", len(collection_names)),
            "collections_detail": collections_detail,
            "avg_obj_size": stats.get("avgObjSize", 0),
        }
    except Exception:
        logger.exception("No se pudieron consultar las métricas de MongoDB")
        return {
            "dataSize": 0,
            "storageSize": 0,
            "indexSize": 0,
            "fileSize": 0,
            "objects": 0,
            "collections": 0,
            "collections_detail": {},
            "avg_obj_size": 0,
            "error": "No se pudieron consultar métricas de MongoDB. Revisa la conexión y los logs.",
        }


@router.get("/admin/rendimiento")
async def obtener_rendimiento(_admin=Depends(require_admin)):
    cloudinary_metrics, mongo_metrics = await asyncio.gather(
        _cloudinary_metrics(),
        _mongo_metrics(),
    )
    return {
        "cloudinary": cloudinary_metrics,
        "local_db": mongo_metrics,
        "backup": {
            "enabled": False,
            "message": "El servicio de copias de seguridad no está configurado.",
        },
    }
