from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.application.dto.convocatoria_dto import ConvocatoriaCreateDTO
from app.application.use_cases.create_convocatoria import CreateConvocatoriaUseCase
from app.infrastructure.database.postgres import get_db
from app.infrastructure.adapters.persistence.dual_write.convocatoria_dual import DualWriteConvocatoriaRepository
from app.infrastructure.adapters.persistence.postgres.models import EmpresaTable
from app.infrastructure.http.dependencies import require_empresa

router = APIRouter(prefix="/api/v1/core/convocatorias", tags=["convocatorias"])
# Router legacy para compatibilidad Strangler Fig: frontend aún llama /api/v1/convocatorias/*
legacy_router = APIRouter(prefix="/api/v1/convocatorias", tags=["convocatorias-legacy"])


@router.post("", status_code=201)
async def crear_convocatoria(
    dto: ConvocatoriaCreateDTO,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_empresa),
):
    conv = await crear_convocatoria_empresa(dto, db, current_user)
    return {"success": True, "data": {"id": conv.id, "titulo": conv.titulo, "estado": conv.estado.value}, "message": "Convocatoria creada dual-write (Postgres+Mongo mirror) + evento outbox → S3"}


async def crear_convocatoria_empresa(dto: ConvocatoriaCreateDTO, db: AsyncSession, current_user):
    empresa = (await db.execute(
        select(EmpresaTable).where(
            EmpresaTable.user_id == current_user.id,
            EmpresaTable.is_active.is_(True),
            EmpresaTable.is_deleted.is_(False),
        )
    )).scalars().first()
    if not empresa or empresa.estado != "aprobada":
        raise HTTPException(status_code=403, detail="Se requiere una empresa aprobada para crear convocatorias")

    repo = DualWriteConvocatoriaRepository(db)
    uc = CreateConvocatoriaUseCase(repo)
    try:
        return await uc.execute(empresa_id=empresa.id, dto=dto)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))


async def _listar_convocatorias_mongo_fallback(page: int, page_size: int, ubicacion: str | None, modalidad: str | None):
    """Fallback a Mongo hex_mongo cuando Postgres está vacío (Fase 4 ETL incompleto)."""
    try:
        from app.infrastructure.database.mongo import client
        from app.infrastructure.config.settings import get_settings
        import math
        settings = get_settings()
        if client is None:
            return None
        db = client[settings.MONGODB_DB_NAME]
        coll = db["convocatorias"]
        # Filtros básicos compatibles con legacy
        query: dict = {"estado": "aprobada", "is_active": True, "is_deleted": {"$ne": True}}
        if ubicacion:
            query["ubicacion"] = {"$regex": ubicacion, "$options": "i"}
        if modalidad:
            query["modalidad"] = modalidad
        total = await coll.count_documents(query)
        if total == 0:
            # Intenta sin filtros estrictos (al menos aprobadas)
            query = {"estado": "aprobada"}
            total = await coll.count_documents(query)
        skip = (page - 1) * page_size
        cursor = coll.find(query).sort("fecha_publicacion", -1).skip(skip).limit(page_size)
        docs = await cursor.to_list(length=page_size)
        items = []
        for d in docs:
            items.append({
                "id": str(d.get("_id")),
                "titulo": d.get("titulo", ""),
                "ubicacion": d.get("ubicacion", ""),
                "modalidad": d.get("modalidad", "presencial"),
                "estado": d.get("estado", "aprobada"),
                "descripcion": d.get("descripcion", ""),
                "salario_min": d.get("salario_min"),
                "salario_max": d.get("salario_max"),
                "categorias_nombres": d.get("categorias_nombres", []),
                "fecha_publicacion": str(d.get("fecha_publicacion", "")),
            })
        return {
            "success": True,
            "data": items,
            "pagination": {"total": total, "page": page, "page_size": page_size, "total_pages": math.ceil(total / page_size) if page_size else 0, "has_next": page * page_size < total},
            "source": "mongo_fallback"
        }
    except Exception as e:
        import logging
        logging.getLogger(__name__).warning(f"mongo fallback convocatorias fallo: {e}")
        return None

@router.get("")
@legacy_router.get("")
@legacy_router.get("/")
async def listar_convocatorias(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    ubicacion: str | None = None,
    modalidad: str | None = None,
    db: AsyncSession = Depends(get_db),
):
    repo = DualWriteConvocatoriaRepository(db)
    filtros: dict = {}
    if ubicacion:
        filtros["ubicacion"] = ubicacion
    if modalidad:
        filtros["modalidad"] = modalidad
    items, total = await repo.find_aprobadas(filtros, page, page_size)
    if total > 0 or len(items) > 0:
        return {
            "success": True,
            "data": [{"id": c.id, "titulo": c.titulo, "ubicacion": c.ubicacion, "modalidad": c.modalidad.value, "estado": c.estado.value} for c in items],
            "pagination": {"total": total, "page": page, "page_size": page_size, "total_pages": (total + page_size - 1) // page_size, "has_next": page * page_size < total},
        }
    # Fallback Mongo
    fallback = await _listar_convocatorias_mongo_fallback(page, page_size, ubicacion, modalidad)
    if fallback:
        return fallback
    return {
        "success": True,
        "data": [],
        "pagination": {"total": 0, "page": page, "page_size": page_size, "total_pages": 0, "has_next": False},
    }


@router.get("/categorias", summary="Listar categorías (hex)")
@legacy_router.get("/categorias", summary="Listar categorías (legacy compat)")
async def listar_categorias():
    """Retorna categorías desde Mongo si existe, sino fallback estático (evita 404/502)."""
    # Intenta Mongo raw (legacy collection `categoria` / `categorias`)
    try:
        from app.infrastructure.database.mongo import client
        from app.infrastructure.config.settings import get_settings
        settings = get_settings()
        if client is not None:
            db = client[settings.MONGODB_DB_NAME]
            # Probar ambas colecciones por compatibilidad
            for coll_name in ["Categoria", "categoria", "categorias", "Category"]:
                try:
                    coll = db[coll_name]
                    cursor = coll.find({"is_active": True})
                    docs = await cursor.to_list(length=100)
                    if docs:
                        result = []
                        for d in docs:
                            result.append({
                                "id": str(d.get("_id")),
                                "nombre": d.get("nombre", ""),
                                "slug": d.get("slug", d.get("nombre", "").lower().replace(" ", "-")),
                                "is_active": d.get("is_active", True),
                                "count": d.get("count", 0),
                            })
                        return result
                except Exception:
                    continue
            # Si no hay docs en Mongo, intentar contar por convocatorias aprobadas (categorias_nombres)
            try:
                coll_conv = db["Convocatoria"]
                pipeline = [
                    {"$match": {"estado": "aprobada", "is_active": True}},
                    {"$unwind": "$categorias_nombres"},
                    {"$group": {"_id": "$categorias_nombres", "count": {"$sum": 1}}},
                    {"$sort": {"count": -1}},
                ]
                agg = await coll_conv.aggregate(pipeline).to_list(length=50)
                if agg:
                    return [{"id": str(a["_id"]), "nombre": a["_id"], "slug": str(a["_id"]).lower().replace(" ", "-"), "is_active": True, "count": a["count"]} for a in agg if a["_id"]]
            except Exception:
                pass
    except Exception as e:
        # Log pero no fallar
        import logging
        logging.getLogger(__name__).warning(f"categorias mongo fallo: {e}")
    # Fallback estático (siempre 200 para no romper frontend) - sin tildes para evitar doble encoding
    return [
        {"id": "cat-software", "nombre": "Desarrollo de Software", "slug": "desarrollo-software", "is_active": True, "count": 0},
        {"id": "cat-admin", "nombre": "Administracion", "slug": "administracion", "is_active": True, "count": 0},
        {"id": "cat-conta", "nombre": "Contabilidad", "slug": "contabilidad", "is_active": True, "count": 0},
        {"id": "cat-marketing", "nombre": "Marketing", "slug": "marketing", "is_active": True, "count": 0},
        {"id": "cat-ingenieria", "nombre": "Ingenieria", "slug": "ingenieria", "is_active": True, "count": 0},
    ]


@router.get("/popular-terms", summary="Términos populares (hex)")
@legacy_router.get("/popular-terms", summary="Términos populares (legacy)")
async def get_popular_terms():
    # Fallback compatible: intenta Mongo agregación, sino vacío
    try:
        from app.infrastructure.database.mongo import client
        from app.infrastructure.config.settings import get_settings
        settings = get_settings()
        if client is not None:
            db = client[settings.MONGODB_DB_NAME]
            coll = db["Convocatoria"]
            # Reusa lógica simple: top categorias_nombres
            pipeline = [
                {"$match": {"estado": "aprobada", "is_active": True}},
                {"$unwind": "$categorias_nombres"},
                {"$group": {"_id": "$categorias_nombres", "count": {"$sum": 1}}},
                {"$sort": {"count": -1}},
                {"$limit": 8},
            ]
            agg = await coll.aggregate(pipeline).to_list(length=8)
            if agg:
                return [a["_id"] for a in agg if a["_id"]]
    except Exception:
        pass
    return []


@router.get("/{convocatoria_id}")
@legacy_router.get("/{convocatoria_id}")
async def detalle_convocatoria(convocatoria_id: str, db: AsyncSession = Depends(get_db)):
    repo = DualWriteConvocatoriaRepository(db)
    conv = await repo.find_by_id(convocatoria_id)
    if conv:
        return {"success": True, "data": {"id": conv.id, "titulo": conv.titulo, "descripcion": conv.descripcion, "estado": conv.estado.value, "nivel_riesgo": conv.nivel_riesgo_global}}
    # Fallback Mongo
    try:
        from app.infrastructure.database.mongo import client
        from app.infrastructure.config.settings import get_settings
        from bson import ObjectId
        settings = get_settings()
        if client is not None:
            dbm = client[settings.MONGODB_DB_NAME]
            coll = dbm["convocatorias"]
            doc = None
            try:
                doc = await coll.find_one({"_id": ObjectId(convocatoria_id)})
            except Exception:
                doc = await coll.find_one({"_id": convocatoria_id})
            if doc:
                return {"success": True, "data": {"id": str(doc.get("_id")), "titulo": doc.get("titulo"), "descripcion": doc.get("descripcion"), "estado": doc.get("estado"), "nivel_riesgo": (doc.get("analisis_resultado") or {}).get("nivel_riesgo")}, "source": "mongo_fallback"}
    except Exception:
        pass
    raise HTTPException(status_code=404, detail="Convocatoria no encontrada")
