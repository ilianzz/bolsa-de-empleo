"""
Videos informativos – SSOT Postgres S1 (Fase 6 políglota).

Core:    /api/v1/core/videos
Legacy:  /api/v1/videos  (Strangler: misma forma que convocatorias legacy_router;
         S2-connect / frontend pueden migrar el consumo aquí y Mongo queda mirror)
"""
import json
import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.database.postgres import get_db
from app.infrastructure.http.dependencies import require_admin
from app.infrastructure.adapters.persistence.postgres.video_repo import PostgresVideoRepository
from app.domain.entities.video import Video

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/core/videos", tags=["videos"])
# Router legacy para compatibilidad Strangler Fig: frontend aún llama /api/v1/videos/*
legacy_router = APIRouter(prefix="/api/v1/videos", tags=["videos-legacy"])

CACHE_KEY = "videos:public"


class VideoCreateDTO(BaseModel):
    titulo: str = Field(min_length=1, max_length=200)
    youtube_url: str = Field(min_length=8, max_length=500)
    descripcion: str | None = None
    orden: int = 0
    is_active: bool = True


class VideoUpdateDTO(BaseModel):
    titulo: str | None = None
    youtube_url: str | None = None
    descripcion: str | None = None
    orden: int | None = None
    is_active: bool | None = None


def _to_dict(v: Video) -> dict:
    return {
        "id": v.id,
        "titulo": v.titulo,
        "descripcion": v.descripcion,
        "youtube_url": v.youtube_url,
        "orden": v.orden,
        "is_active": v.is_active,
        "created_at": v.created_at.isoformat() if v.created_at else None,
        "updated_at": v.updated_at.isoformat() if v.updated_at else None,
    }


async def _cached_public(repo: PostgresVideoRepository) -> list[dict]:
    from app.infrastructure.adapters.cache.redis_adapter import redis_get, redis_set

    try:
        cached = await redis_get(CACHE_KEY)
        if cached:
            return json.loads(cached)
    except Exception as e:
        logger.warning("No se pudo leer el cache de videos: %s", e)
    videos = await repo.list_public()
    data = [_to_dict(v) for v in videos]
    try:
        await redis_set(CACHE_KEY, json.dumps(data), expire_seconds=300)
    except Exception as e:
        logger.warning("No se pudo actualizar el cache de videos: %s", e)
    return data


async def _invalidate_cache():
    try:
        from app.infrastructure.adapters.cache.redis_adapter import redis_delete
        await redis_delete(CACHE_KEY)
    except Exception as e:
        logger.warning("No se pudo invalidar el cache de videos: %s", e)


async def _get_public(db: AsyncSession):
    try:
        repo = PostgresVideoRepository(db)
        return {"success": True, "data": await _cached_public(repo)}
    except Exception as e:
        logger.error(f"Error listando videos públicos: {e}")
        raise HTTPException(status_code=503, detail="No fue posible consultar los videos") from e


async def _get_all(db: AsyncSession):
    try:
        repo = PostgresVideoRepository(db)
        videos = await repo.list_all()
        return {"success": True, "data": [_to_dict(v) for v in videos]}
    except Exception as e:
        logger.error(f"Error listando videos: {e}")
        raise HTTPException(status_code=503, detail="No fue posible consultar los videos") from e


@router.get("/public")
async def public_videos_core(db: AsyncSession = Depends(get_db)):
    return await _get_public(db)


@legacy_router.get("/public")
async def public_videos_legacy(db: AsyncSession = Depends(get_db)):
    return await _get_public(db)


@router.get("")
async def all_videos_core(db: AsyncSession = Depends(get_db)):
    return await _get_all(db)


@legacy_router.get("")
async def all_videos_legacy(db: AsyncSession = Depends(get_db)):
    return await _get_all(db)


@router.post("", status_code=201)
@legacy_router.post("", status_code=201)
async def crear_video(dto: VideoCreateDTO, db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin)):
    import uuid

    repo = PostgresVideoRepository(db)
    video = Video(
        id=str(uuid.uuid4()),
        titulo=dto.titulo,
        youtube_url=dto.youtube_url,
        descripcion=dto.descripcion,
        orden=dto.orden,
        is_active=dto.is_active,
    )
    saved = await repo.save(video)
    await _invalidate_cache()
    return {"success": True, "data": _to_dict(saved), "message": "Video creado en Postgres S1"}


@router.put("/{video_id}")
@legacy_router.put("/{video_id}")
async def actualizar_video(video_id: str, dto: VideoUpdateDTO, db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin)):
    repo = PostgresVideoRepository(db)
    video = await repo.find_by_id(video_id)
    if not video:
        raise HTTPException(status_code=404, detail="Video no encontrado")
    data = dto.model_dump(exclude_unset=True)
    for key, value in data.items():
        setattr(video, key, value)
    video.updated_at = datetime.now(timezone.utc)
    saved = await repo.save(video)
    await _invalidate_cache()
    return {"success": True, "data": _to_dict(saved)}


@router.delete("/{video_id}")
@legacy_router.delete("/{video_id}")
async def eliminar_video(video_id: str, db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin)):
    repo = PostgresVideoRepository(db)
    ok = await repo.delete(video_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Video no encontrado")
    await _invalidate_cache()
    return {"success": True}


class VideoReorderDTO(BaseModel):
    class Item(BaseModel):
        id: str = Field(min_length=1)
        orden: int = Field(ge=0)

    items: list[Item] = Field(min_length=1)


@router.post("/reorder")
@legacy_router.post("/reorder")
async def reordenar_videos(dto: VideoReorderDTO, db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin)):
    from app.infrastructure.adapters.persistence.postgres.models import VideoTable
    for item in dto.items:
        row = await db.get(VideoTable, item.id)
        if row is None:
            raise HTTPException(status_code=404, detail=f"Video no encontrado: {item.id}")
        row.orden = item.orden
    await db.commit()
    await _invalidate_cache()
    return {"success": True}
