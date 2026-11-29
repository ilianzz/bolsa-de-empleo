"""
Contenido CMS – SSOT Postgres S1 (Fase 6A políglota).

Core:    /api/v1/core/{carousel,pasos-config,secciones-config,configuracion,perfiles-publicos}
Legacy:  /api/v1/{carousel,pasos-config,secciones-config} , /api/v1/admin/configuracion/encuestas ,
         /api/v1/egresado/perfil-publico/config (Strangler Fig).
Subida de imágenes sigue en S2/Cloudinary: aquí solo metadata (imagen_url).
"""
import json
import logging
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.database.postgres import get_db
from app.infrastructure.http.dependencies import get_current_user, require_admin
from app.infrastructure.http.auth_helpers import is_admin, own_egresado_id
from app.infrastructure.adapters.persistence.postgres.contenido_repo import (
    PostgresCarouselRepository, PostgresPasoConfigRepository,
    PostgresSeccionConfigRepository, PostgresConfiguracionGlobalRepository,
    PostgresPerfilPublicoConfigRepository,
)
from app.domain.entities.contenido import (
    CarouselItem, PasoConfig, SeccionConfig, ConfiguracionGlobal, PerfilPublicoConfig,
)

logger = logging.getLogger(__name__)

carousel_router = APIRouter(prefix="/api/v1/core/carousel", tags=["carousel"])
carousel_legacy = APIRouter(prefix="/api/v1/carousel", tags=["carousel-legacy"])
pasos_router = APIRouter(prefix="/api/v1/core/pasos-config", tags=["pasos-config"])
pasos_legacy = APIRouter(prefix="/api/v1/pasos-config", tags=["pasos-config-legacy"])
secciones_router = APIRouter(prefix="/api/v1/core/secciones-config", tags=["secciones-config"])
secciones_legacy = APIRouter(prefix="/api/v1/secciones-config", tags=["secciones-config-legacy"])
config_router = APIRouter(prefix="/api/v1/core/configuracion", tags=["configuracion"])
config_legacy = APIRouter(prefix="/api/v1/admin/configuracion", tags=["configuracion-legacy"])
perfiles_router = APIRouter(prefix="/api/v1/core/perfiles-publicos", tags=["perfiles-publicos"])
perfiles_legacy = APIRouter(prefix="/api/v1/egresado/perfil-publico", tags=["perfiles-publicos-legacy"])

CAROUSEL_CACHE = "carousel:public"


# ── DTOs ──
class CarouselCreateDTO(BaseModel):
    titulo: str = Field(min_length=1, max_length=200)
    imagen_url: str = Field(min_length=8, max_length=500)
    descripcion: str | None = None
    enlace: str | None = None
    texto_boton: str | None = "Más información"
    cloudinary_public_id: str | None = None
    orden: int = 0
    is_active: bool = True


class CarouselUpdateDTO(BaseModel):
    titulo: str | None = None
    imagen_url: str | None = None
    descripcion: str | None = None
    enlace: str | None = None
    texto_boton: str | None = None
    cloudinary_public_id: str | None = None
    orden: int | None = None
    is_active: bool | None = None


class ReorderDTO(BaseModel):
    items: list[dict]


class PasoCreateDTO(BaseModel):
    paso: int
    tipo_formulario: str
    titulo: str
    descripcion: str | None = None
    icono: str | None = None


class SeccionCreateDTO(BaseModel):
    tipo_formulario: str
    titulo: str
    paso: int
    orden: int = 0
    descripcion: str | None = None
    icono: str | None = None
    is_active: bool = True


class SeccionUpdateDTO(BaseModel):
    titulo: str | None = None
    paso: int | None = None
    orden: int | None = None
    descripcion: str | None = None
    icono: str | None = None
    is_active: bool | None = None


class EncuestaConfigDTO(BaseModel):
    encuesta_egresados_activa: bool | None = None
    encuesta_empleadores_activa: bool | None = None
    updated_by: str | None = None


class PerfilSaveDTO(BaseModel):
    configs: list[dict]


# ── helpers ──
def _c(v: CarouselItem) -> dict:
    return {"id": v.id, "titulo": v.titulo, "descripcion": v.descripcion,
        "imagen_url": v.imagen_url, "enlace": v.enlace, "texto_boton": v.texto_boton,
        "cloudinary_public_id": v.cloudinary_public_id, "orden": v.orden,
        "is_active": v.is_active,
        "created_at": v.created_at.isoformat() if v.created_at else None,
        "updated_at": v.updated_at.isoformat() if v.updated_at else None}


def _p(v: PasoConfig) -> dict:
    return {"id": v.id, "paso": v.paso, "tipo_formulario": v.tipo_formulario,
        "titulo": v.titulo, "descripcion": v.descripcion, "icono": v.icono}


def _s(v: SeccionConfig) -> dict:
    return {"id": v.id, "tipo_formulario": v.tipo_formulario, "titulo": v.titulo,
        "paso": v.paso, "orden": v.orden, "descripcion": v.descripcion,
        "icono": v.icono, "is_active": v.is_active}


def _g(v: ConfiguracionGlobal) -> dict:
    return {"id": v.id, "encuesta_egresados_activa": v.encuesta_egresados_activa,
        "encuesta_empleadores_activa": v.encuesta_empleadores_activa,
        "updated_by": v.updated_by,
        "updated_at": v.updated_at.isoformat() if v.updated_at else None}


async def _cache_get(key: str):
    try:
        from app.infrastructure.adapters.cache.redis_adapter import redis_get
        raw = await redis_get(key)
        return json.loads(raw) if raw else None
    except Exception:
        return None


async def _cache_set(key: str, data, exp: int = 300):
    try:
        from app.infrastructure.adapters.cache.redis_adapter import redis_set
        await redis_set(key, json.dumps(data), expire_seconds=exp)
    except Exception:
        pass


async def _cache_del(*keys: str):
    try:
        from app.infrastructure.adapters.cache.redis_adapter import redis_delete
        for k in keys:
            await redis_delete(k)
    except Exception:
        pass


# ── Carousel ──
async def _carousel_public(db: AsyncSession):
    try:
        cached = await _cache_get(CAROUSEL_CACHE)
        if cached is not None:
            return cached
        repo = PostgresCarouselRepository(db)
        data = [_c(v) for v in await repo.list_public(limit=4)]
        await _cache_set(CAROUSEL_CACHE, data)
        return data
    except Exception as e:
        logger.error(f"Error carousel public: {e}")
        return []


@carousel_router.get("/public")
async def carousel_public_core(db: AsyncSession = Depends(get_db)):
    return await _carousel_public(db)


@carousel_legacy.get("/public")
async def carousel_public_legacy(db: AsyncSession = Depends(get_db)):
    return await _carousel_public(db)


async def _carousel_all(db: AsyncSession):
    repo = PostgresCarouselRepository(db)
    return [_c(v) for v in await repo.list_all()]


@carousel_router.get("")
async def carousel_all_core(db: AsyncSession = Depends(get_db)):
    return await _carousel_all(db)


@carousel_legacy.get("")
@carousel_legacy.get("/")
async def carousel_all_legacy(db: AsyncSession = Depends(get_db)):
    return await _carousel_all(db)


@carousel_router.post("", status_code=201)
@carousel_legacy.post("", status_code=201)
@carousel_legacy.post("/", status_code=201, include_in_schema=False)
async def carousel_create(db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin),
        titulo: str = Form(...),
        descripcion: str | None = Form(default=None),
        enlace: str | None = Form(default=None),
        texto_boton: str | None = Form(default="Más información"),
        orden: int = Form(default=0),
        is_active: bool = Form(default=True),
        file: UploadFile = File(...)):
    # NOTE: multipart como legacy/S2 (el admin del frontend envía FormData).
    # Subida binaria a Cloudinary aquí (S1 dueño CMS); solo metadata en Postgres.
    from app.infrastructure.adapters.external.cloudinary_adapter import upload_image
    repo = PostgresCarouselRepository(db)
    if await repo.count() >= 4:
        raise HTTPException(status_code=400, detail="Límite máximo de 4 items en el carrusel")
    content = await file.read()
    if not content:
        raise HTTPException(status_code=422, detail="Imagen vacía")
    try:
        uploaded = upload_image(content, file.filename or "carousel.jpg", folder="carousel")
    except Exception as e:
        logger.error(f"Cloudinary upload falló: {e}")
        raise HTTPException(status_code=502, detail="No se pudo subir la imagen")
    saved = await repo.save(CarouselItem(id=str(uuid.uuid4()), titulo=titulo,
        imagen_url=uploaded["url"], descripcion=descripcion, enlace=enlace,
        texto_boton=texto_boton, cloudinary_public_id=uploaded["public_id"],
        orden=orden, is_active=is_active))
    await _cache_del(CAROUSEL_CACHE)
    return {"success": True, "data": _c(saved)}


@carousel_router.put("/{item_id}")
@carousel_legacy.put("/{item_id}")
async def carousel_update(item_id: str, db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin),
        titulo: str | None = Form(default=None),
        descripcion: str | None = Form(default=None),
        enlace: str | None = Form(default=None),
        texto_boton: str | None = Form(default=None),
        orden: int | None = Form(default=None),
        is_active: bool | None = Form(default=None),
        file: UploadFile | None = File(default=None)):
    from app.infrastructure.adapters.external.cloudinary_adapter import upload_image, delete_image
    repo = PostgresCarouselRepository(db)
    item = await repo.find_by_id(item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Item no encontrado")
    data = {"titulo": titulo, "descripcion": descripcion, "enlace": enlace,
        "texto_boton": texto_boton, "orden": orden, "is_active": is_active}
    for k, v in data.items():
        if v is not None:
            setattr(item, k, v)
    if file is not None:
        content = await file.read()
        if content:
            if item.cloudinary_public_id:
                delete_image(item.cloudinary_public_id)
            try:
                uploaded = upload_image(content, file.filename or "carousel.jpg", folder="carousel")
            except Exception as e:
                logger.error(f"Cloudinary upload falló: {e}")
                raise HTTPException(status_code=502, detail="No se pudo subir la imagen")
            item.imagen_url = uploaded["url"]
            item.cloudinary_public_id = uploaded["public_id"]
    item.updated_at = datetime.now(timezone.utc)
    saved = await repo.save(item)
    await _cache_del(CAROUSEL_CACHE)
    return {"success": True, "data": _c(saved)}


@carousel_router.delete("/{item_id}")
@carousel_legacy.delete("/{item_id}")
async def carousel_delete(item_id: str, db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin)):
    from app.infrastructure.adapters.external.cloudinary_adapter import delete_image
    repo = PostgresCarouselRepository(db)
    item = await repo.find_by_id(item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Item no encontrado")
    await repo.delete(item_id)
    if item.cloudinary_public_id:
        delete_image(item.cloudinary_public_id)
    await _cache_del(CAROUSEL_CACHE)
    return {"success": True}


async def _carousel_reorder(db: AsyncSession, items: list[dict]):
    repo = PostgresCarouselRepository(db)
    for obj in items:
        try:
            item = await repo.find_by_id(str(obj["id"]))
            if item:
                item.orden = int(obj["orden"])
                await repo.save(item)
        except Exception:
            continue
    await _cache_del(CAROUSEL_CACHE)
    return {"success": True}


@carousel_router.post("/reorder")
@carousel_legacy.post("/reorder")
async def carousel_reorder(dto: ReorderDTO, db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin)):
    return await _carousel_reorder(db, dto.items)


# ── Pasos ──
async def _pasos_list(db: AsyncSession, tipo: str | None):
    repo = PostgresPasoConfigRepository(db)
    items = await repo.list_by_tipo(tipo) if tipo else await repo.list_all()
    return [_p(v) for v in items]


@pasos_router.get("")
async def pasos_core(db: AsyncSession = Depends(get_db), tipo: str | None = Query(default=None)):
    return await _pasos_list(db, tipo)


@pasos_legacy.get("")
async def pasos_legacy_list(db: AsyncSession = Depends(get_db), tipo: str | None = Query(default=None)):
    return await _pasos_list(db, tipo)


@pasos_router.post("", status_code=201)
@pasos_legacy.post("", status_code=201)
async def pasos_create(dto: PasoCreateDTO, db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin)):
    repo = PostgresPasoConfigRepository(db)
    saved = await repo.save(PasoConfig(id=str(uuid.uuid4()), paso=dto.paso,
        tipo_formulario=dto.tipo_formulario, titulo=dto.titulo,
        descripcion=dto.descripcion, icono=dto.icono))
    return {"success": True, "data": _p(saved)}


@pasos_router.delete("/{paso_id}")
@pasos_legacy.delete("/{paso_id}")
async def pasos_delete(paso_id: str, db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin)):
    repo = PostgresPasoConfigRepository(db)
    if not await repo.delete(paso_id):
        raise HTTPException(status_code=404, detail="Paso no encontrado")
    return {"success": True}


# ── Secciones ──
async def _secciones_list(db: AsyncSession, tipo: str | None):
    repo = PostgresSeccionConfigRepository(db)
    items = await repo.list_by_tipo(tipo) if tipo else await repo.list_all()
    return [_s(v) for v in items]


@secciones_router.get("")
async def secciones_core(db: AsyncSession = Depends(get_db), tipo: str | None = Query(default=None)):
    return await _secciones_list(db, tipo)


@secciones_legacy.get("")
async def secciones_legacy_list(db: AsyncSession = Depends(get_db), tipo: str | None = Query(default=None)):
    return await _secciones_list(db, tipo)


@secciones_router.post("", status_code=201)
@secciones_legacy.post("", status_code=201)
async def secciones_create(dto: SeccionCreateDTO, db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin)):
    repo = PostgresSeccionConfigRepository(db)
    saved = await repo.save(SeccionConfig(id=str(uuid.uuid4()),
        tipo_formulario=dto.tipo_formulario, titulo=dto.titulo, paso=dto.paso,
        orden=dto.orden, descripcion=dto.descripcion, icono=dto.icono,
        is_active=dto.is_active))
    return {"success": True, "data": _s(saved)}


@secciones_router.put("/{seccion_id}")
@secciones_legacy.put("/{seccion_id}")
async def secciones_update(seccion_id: str, dto: SeccionUpdateDTO, db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin)):
    from sqlalchemy import select
    from app.infrastructure.adapters.persistence.postgres.models import SeccionConfigTable
    row = await db.get(SeccionConfigTable, seccion_id)
    if not row:
        raise HTTPException(status_code=404, detail="Sección no encontrada")
    repo = PostgresSeccionConfigRepository(db)
    current = await repo.list_by_tipo(row.tipo_formulario)
    item = next((x for x in current if x.id == seccion_id), None)
    if not item:
        raise HTTPException(status_code=404, detail="Sección no encontrada")
    for k, v in dto.model_dump(exclude_unset=True).items():
        setattr(item, k, v)
    saved = await repo.save(item)
    return {"success": True, "data": _s(saved)}


@secciones_router.delete("/{seccion_id}")
@secciones_legacy.delete("/{seccion_id}")
async def secciones_delete(seccion_id: str, db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin)):
    repo = PostgresSeccionConfigRepository(db)
    if not await repo.delete(seccion_id):
        raise HTTPException(status_code=404, detail="Sección no encontrada")
    return {"success": True}


# ── Configuración global (singleton) ──
async def _config_get(db: AsyncSession):
    repo = PostgresConfiguracionGlobalRepository(db)
    cfg = await repo.get_singleton()
    if not cfg:
        cfg = await repo.save(ConfiguracionGlobal(id=str(uuid.uuid4())))
    return _g(cfg)


@config_router.get("/encuestas")
async def config_core(db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin)):
    return await _config_get(db)


@config_legacy.get("/encuestas")
async def config_legacy_get(db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin)):
    return await _config_get(db)


@config_router.put("/encuestas")
@config_legacy.put("/encuestas")
async def config_update(dto: EncuestaConfigDTO, db: AsyncSession = Depends(get_db),
        admin=Depends(require_admin)):
    repo = PostgresConfiguracionGlobalRepository(db)
    cfg = await repo.get_singleton()
    if not cfg:
        cfg = ConfiguracionGlobal(id=str(uuid.uuid4()))
    data = dto.model_dump(exclude_unset=True)
    data.pop("updated_by", None)
    for k, v in data.items():
        setattr(cfg, k, v)
    cfg.updated_by = admin.email
    cfg.updated_at = datetime.now(timezone.utc)
    saved = await repo.save(cfg)
    return {"success": True, "data": _g(saved)}


# ── Perfiles públicos ──
async def _perfil_get(db: AsyncSession, egresado_id: str):
    repo = PostgresPerfilPublicoConfigRepository(db)
    rows = await repo.list_by_egresado(egresado_id)
    pasos = await PostgresPasoConfigRepository(db).list_all()
    secciones = await PostgresSeccionConfigRepository(db).list_all()
    return {"config": [{"campo_id": r.campo_id, "visible": r.visible, "orden": r.orden} for r in rows],
        "pasos": [_p(p) for p in pasos], "secciones": [_s(s) for s in secciones]}


@perfiles_router.get("")
async def perfiles_core(db: AsyncSession = Depends(get_db),
        user=Depends(get_current_user),
        egresado_id: str = Query(...)):
    if not is_admin(user):
        egresado_id = await own_egresado_id(user, db)
    return await _perfil_get(db, egresado_id)


@perfiles_legacy.get("/config")
async def perfiles_legacy_get(db: AsyncSession = Depends(get_db),
        user=Depends(get_current_user),
        egresado_id: str | None = Query(default=None)):
    if not egresado_id or not is_admin(user):
        egresado_id = await own_egresado_id(user, db)
    return await _perfil_get(db, egresado_id)


async def _perfil_save(db: AsyncSession, egresado_id: str, configs: list[dict]):
    repo = PostgresPerfilPublicoConfigRepository(db)
    count = 0
    for c in configs:
        try:
            await repo.upsert(PerfilPublicoConfig(id=str(uuid.uuid4()),
                egresado_id=egresado_id, campo_id=str(c["campo_id"]),
                visible=bool(c.get("visible", True)), orden=int(c.get("orden", 0))))
            count += 1
        except Exception:
            continue
    return {"count": count}


@perfiles_router.put("")
async def perfiles_core_save(db: AsyncSession = Depends(get_db),
        user=Depends(get_current_user),
        egresado_id: str = Query(...), dto: PerfilSaveDTO | None = None):
    if not is_admin(user):
        egresado_id = await own_egresado_id(user, db)
    return await _perfil_save(db, egresado_id, (dto.configs if dto else []))


@perfiles_legacy.put("/config")
async def perfiles_legacy_save(dto: PerfilSaveDTO, db: AsyncSession = Depends(get_db),
        user=Depends(get_current_user),
        egresado_id: str | None = Query(default=None)):
    if not egresado_id or not is_admin(user):
        egresado_id = await own_egresado_id(user, db)
    return await _perfil_save(db, egresado_id, dto.configs)
