"""
Encuestas CNA – SSOT Postgres S1 (Fase 6B políglota).

Core:    /api/v1/core/encuestas
Legacy:  /api/v1/admin/encuestas , /api/v1/egresado/encuestas|encuesta ,
         /api/v1/empresa/encuestas (Strangler Fig).
"""
import logging
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.database.postgres import get_db
from app.infrastructure.http.dependencies import get_current_user, require_admin
from app.infrastructure.http.auth_helpers import is_admin, own_egresado_id, own_empresa_id
from app.infrastructure.adapters.persistence.postgres.encuestas_repo import (
    PostgresEncuestaDefinicionRepository, PostgresEncuestaRespuestaRepository,
    PostgresEncuestaEstadoRepository, PostgresEncuestaPertinenciaRepository,
    PostgresEncuestaEmpleadorRepository,
)
from app.domain.entities.encuestas import (
    EncuestaDefinicion, EncuestaRespuestaHistorico,
    EncuestaPertinencia, EncuestaEmpleador,
)

logger = logging.getLogger(__name__)

core_router = APIRouter(prefix="/api/v1/core/encuestas", tags=["encuestas"])
admin_legacy = APIRouter(prefix="/api/v1/admin/encuestas", tags=["encuestas-legacy"])
egresado_legacy = APIRouter(prefix="/api/v1/egresado", tags=["encuestas-egresado-legacy"])
empresa_legacy = APIRouter(prefix="/api/v1/empresa", tags=["encuestas-empresa-legacy"])


# ── DTOs ──
class DefinicionCreateDTO(BaseModel):
    nombre: str = Field(min_length=1, max_length=200)
    rol_destino: str = Field(pattern="^(egresado|empresa)$")
    descripcion: str | None = None
    pasos: list = Field(default_factory=list)
    campos: list = Field(default_factory=list)
    secciones: list = Field(default_factory=list)
    activa: bool = True


class DefinicionUpdateDTO(BaseModel):
    nombre: str | None = None
    descripcion: str | None = None
    pasos: list | None = None
    campos: list | None = None
    secciones: list | None = None
    activa: bool | None = None
    rol_destino: str | None = None


class PertinenciaCreateDTO(BaseModel):
    satisfaccion_general: int | None = Field(default=None, ge=1, le=5)
    nivel_pertinencia: int | None = Field(default=None, ge=1, le=5)
    competencias_mas_utilizadas: list[str] = Field(default_factory=list)
    competencias_faltantes: list[str] = Field(default_factory=list)
    sugerencias_mejora: str | None = None
    interes_participacion_docente: bool = False
    interes_mentor: bool = False
    interes_investigador: bool = False
    campos_dinamicos: dict = Field(default_factory=dict)


class EmpleadorCreateDTO(BaseModel):
    empresa_id: str | None = None
    egresado_id: str | None = None
    contrato_id: str | None = None
    desempeno_tecnico: int | None = Field(default=None, ge=1, le=5)
    competencias_blandas: int | None = Field(default=None, ge=1, le=5)
    etica_y_valores: int | None = Field(default=None, ge=1, le=5)
    capacidad_aprendizaje: int | None = Field(default=None, ge=1, le=5)
    satisfaccion_con_el_egresado: int | None = Field(default=None, ge=1, le=5)
    volveria_a_contratar: bool = True
    campos_dinamicos: dict = Field(default_factory=dict)


# ── mappers ──
def _d(v: EncuestaDefinicion) -> dict:
    return {"id": v.id, "nombre": v.nombre, "rol_destino": v.rol_destino,
        "descripcion": v.descripcion, "pasos": v.pasos, "campos": v.campos,
        "secciones": v.secciones, "activa": v.activa, "version": v.version,
        "created_at": v.created_at.isoformat() if v.created_at else None,
        "updated_at": v.updated_at.isoformat() if v.updated_at else None}


def _norm(data, many: bool = True):
    # Compat frontend: acepta array o {data: [...]}
    return {"success": True, "data": data}


# ── Definiciones ──
async def _defs(db: AsyncSession, rol: str | None, activas: bool):
    repo = PostgresEncuestaDefinicionRepository(db)
    return [_d(v) for v in await repo.list(rol_destino=rol, solo_activas=activas)]


@core_router.get("/definiciones")
async def defs_core(db: AsyncSession = Depends(get_db),
        rol_destino: str | None = Query(default=None),
        solo_activas: bool = Query(default=False)):
    return _norm(await _defs(db, rol_destino, solo_activas))


@admin_legacy.get("/")
@admin_legacy.get("")
async def defs_legacy(db: AsyncSession = Depends(get_db),
        rol_destino: str | None = Query(default=None)):
    return _norm(await _defs(db, rol_destino, False))


@core_router.post("/definiciones", status_code=201)
@admin_legacy.post("/", status_code=201)
@admin_legacy.post("", status_code=201, include_in_schema=False)
async def defs_create(dto: DefinicionCreateDTO, db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin)):
    repo = PostgresEncuestaDefinicionRepository(db)
    saved = await repo.save(EncuestaDefinicion(id=str(uuid.uuid4()), nombre=dto.nombre,
        rol_destino=dto.rol_destino, descripcion=dto.descripcion, pasos=dto.pasos,
        campos=dto.campos, secciones=dto.secciones, activa=dto.activa))
    return _norm(_d(saved), many=False)


async def _def_get(db: AsyncSession, encuesta_id: str):
    repo = PostgresEncuestaDefinicionRepository(db)
    item = await repo.find_by_id(encuesta_id)
    if not item:
        raise HTTPException(status_code=404, detail="Encuesta no encontrada")
    return _norm(_d(item), many=False)


@core_router.get("/definiciones/{encuesta_id}")
async def def_get_core(encuesta_id: str, db: AsyncSession = Depends(get_db)):
    return await _def_get(db, encuesta_id)


@admin_legacy.get("/{encuesta_id}/config")
async def def_get_legacy(encuesta_id: str, db: AsyncSession = Depends(get_db)):
    return await _def_get(db, encuesta_id)


@core_router.put("/definiciones/{encuesta_id}")
@admin_legacy.put("/{encuesta_id}")
async def def_update(encuesta_id: str, dto: DefinicionUpdateDTO, db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin)):
    repo = PostgresEncuestaDefinicionRepository(db)
    item = await repo.find_by_id(encuesta_id)
    if not item:
        raise HTTPException(status_code=404, detail="Encuesta no encontrada")
    data = dto.model_dump(exclude_unset=True)
    structural = any(k in data for k in ("pasos", "campos", "secciones"))
    for k, v in data.items():
        setattr(item, k, v)
    if structural:
        item.version += 1
    item.updated_at = datetime.now(timezone.utc)
    saved = await repo.save(item)
    return _norm(_d(saved), many=False)


@core_router.delete("/definiciones/{encuesta_id}")
@admin_legacy.delete("/{encuesta_id}")
async def def_delete(encuesta_id: str, db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin)):
    repo = PostgresEncuestaDefinicionRepository(db)
    if not await repo.delete(encuesta_id):
        raise HTTPException(status_code=404, detail="Encuesta no encontrada")
    return {"success": True}


async def _def_toggle(db: AsyncSession, encuesta_id: str):
    repo = PostgresEncuestaDefinicionRepository(db)
    item = await repo.find_by_id(encuesta_id)
    if not item:
        raise HTTPException(status_code=404, detail="Encuesta no encontrada")
    item.activa = not item.activa
    await repo.save(item)
    return {"activa": item.activa}


@core_router.post("/definiciones/{encuesta_id}/toggle")
@admin_legacy.post("/{encuesta_id}/toggle")
async def def_toggle(encuesta_id: str, db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin)):
    return await _def_toggle(db, encuesta_id)


async def _historial(db: AsyncSession, encuesta_id: str):
    repo = PostgresEncuestaRespuestaRepository(db)
    rows = await repo.list_by_encuesta(encuesta_id)
    return [{"id": r.id, "encuesta_id": r.encuesta_id, "egresado_ref": r.egresado_ref,
        "respuesta_anonima": r.respuesta_anonima, "metadata": r.metadata,
        "created_at": r.created_at.isoformat() if r.created_at else None} for r in rows]


@core_router.get("/definiciones/{encuesta_id}/historial")
@admin_legacy.get("/{encuesta_id}/historial")
async def def_historial(encuesta_id: str, db: AsyncSession = Depends(get_db)):
    return _norm(await _historial(db, encuesta_id))


async def _resultados(db: AsyncSession, encuesta_id: str):
    def_repo = PostgresEncuestaDefinicionRepository(db)
    definicion = await def_repo.find_by_id(encuesta_id)
    if not definicion:
        raise HTTPException(status_code=404, detail="Encuesta no encontrada")
    total = await PostgresEncuestaRespuestaRepository(db).count_by_encuesta(encuesta_id)
    out: dict = {"definicion": _d(definicion), "total_respuestas": total}
    if definicion.rol_destino == "egresado":
        out["pertinencia"] = await PostgresEncuestaPertinenciaRepository(db).promedios()
    else:
        out["empleadores"] = await PostgresEncuestaEmpleadorRepository(db).promedios()
    return _norm(out, many=False)


@core_router.get("/definiciones/{encuesta_id}/resultados")
@admin_legacy.get("/{encuesta_id}/resultados")
async def def_resultados(encuesta_id: str, db: AsyncSession = Depends(get_db)):
    return await _resultados(db, encuesta_id)


@admin_legacy.get("/{encuesta_id}/crosstab")
async def def_crosstab(encuesta_id: str, key: str = Query(...), db: AsyncSession = Depends(get_db)):
    rows = await PostgresEncuestaRespuestaRepository(db).list_by_encuesta(encuesta_id, limit=2000)
    dist: dict[str, int] = {}
    for r in rows:
        val = (r.respuesta_anonima or {}).get(key, "__sin_respuesta__")
        label = str(val)
        dist[label] = dist.get(label, 0) + 1
    return {"key": key, "total": len(rows), "distribucion": dist}


# ── Responder (egresado/empresa) ──
async def _responder(db: AsyncSession, encuesta_id: str, body: dict, egresado_id: str | None):
    def_repo = PostgresEncuestaDefinicionRepository(db)
    definicion = await def_repo.find_by_id(encuesta_id)
    if not definicion or not definicion.activa:
        raise HTTPException(status_code=404, detail="Encuesta no disponible")
    payload = dict(body or {})
    ref = egresado_id or payload.pop("egresado_id", None)
    metadata = payload.pop("metadata", {}) if isinstance(payload.get("metadata"), dict) else {}
    repo = PostgresEncuestaRespuestaRepository(db)
    saved = await repo.save(EncuestaRespuestaHistorico(id=str(uuid.uuid4()),
        encuesta_id=encuesta_id, egresado_ref=ref,
        respuesta_anonima=payload, metadata=metadata if isinstance(metadata, dict) else {}))
    if ref:
        await PostgresEncuestaEstadoRepository(db).marcar_respondida(ref, encuesta_id)
    return {"success": True, "data": {"id": saved.id}}


@core_router.post("/{encuesta_id}/respuesta")
async def responder_core(encuesta_id: str, body: dict,
        db: AsyncSession = Depends(get_db),
        user=Depends(get_current_user),
        egresado_id: str | None = Query(default=None)):
    if not egresado_id or not is_admin(user):
        try:
            egresado_id = await own_egresado_id(user, db)
        except Exception:
            pass  # anónima con metadata
    return await _responder(db, encuesta_id, body, egresado_id)


@egresado_legacy.post("/encuestas/{encuesta_id}/respuesta")
async def responder_egresado(encuesta_id: str, body: dict,
        db: AsyncSession = Depends(get_db),
        user=Depends(get_current_user),
        egresado_id: str | None = Query(default=None)):
    if not egresado_id or not is_admin(user):
        egresado_id = await own_egresado_id(user, db)
    return await _responder(db, encuesta_id, body, egresado_id)


@empresa_legacy.post("/encuestas/{encuesta_id}/respuesta")
async def responder_empresa(encuesta_id: str, body: dict,
        db: AsyncSession = Depends(get_db),
        user=Depends(get_current_user),
        egresado_id: str | None = Query(default=None)):
    if not egresado_id and not is_admin(user):
        try:
            egresado_id = await own_egresado_id(user, db)
        except Exception:
            pass
    return await _responder(db, encuesta_id, body, egresado_id)


async def _estado_activas(db: AsyncSession, egresado_id: str | None):
    def_repo = PostgresEncuestaDefinicionRepository(db)
    defs = await def_repo.list(rol_destino="egresado", solo_activas=True)
    estados: dict = {}
    if egresado_id:
        est = await PostgresEncuestaEstadoRepository(db).get_by_egresado(egresado_id)
        estados = est.estados if est else {}
    return {"items": [{**_d(v), "respondida": bool(estados.get(v.id))} for v in defs]}


@core_router.get("/estado")
async def estado_core(db: AsyncSession = Depends(get_db),
        user=Depends(get_current_user),
        egresado_id: str | None = Query(default=None)):
    if not egresado_id and not is_admin(user):
        egresado_id = await own_egresado_id(user, db)
    return await _estado_activas(db, egresado_id)


@egresado_legacy.get("/encuestas/estado")
async def estado_egresado(db: AsyncSession = Depends(get_db),
        user=Depends(get_current_user),
        egresado_id: str | None = Query(default=None)):
    if not egresado_id and not is_admin(user):
        egresado_id = await own_egresado_id(user, db)
    return await _estado_activas(db, egresado_id)


@egresado_legacy.get("/encuesta/estado")
async def estado_pertinencia_legacy(db: AsyncSession = Depends(get_db),
        user=Depends(get_current_user),
        egresado_id: str | None = Query(default=None)):
    if not egresado_id and not is_admin(user):
        egresado_id = await own_egresado_id(user, db)
    # Resumen legacy de pertinencia CNA por egresado
    if egresado_id:
        from sqlalchemy import select, func
        from app.infrastructure.adapters.persistence.postgres.models import EncuestaPertinenciaTable
        total = await db.scalar(select(func.count()).select_from(EncuestaPertinenciaTable).where(
            EncuestaPertinenciaTable.egresado_id == egresado_id)) or 0
        return {"respondida": total > 0, "activa": True, "completada": total > 0, "fecha_ultima": None}
    defs = await PostgresEncuestaDefinicionRepository(db).list(rol_destino="egresado", solo_activas=True)
    return {"respondida": False, "activa": bool(defs), "completada": False, "fecha_ultima": None}


@empresa_legacy.get("/encuestas")
async def empresa_activas(db: AsyncSession = Depends(get_db)):
    defs = await PostgresEncuestaDefinicionRepository(db).list(rol_destino="empresa", solo_activas=True)
    return {"items": [_d(v) for v in defs]}


# ── Pertinencia / Empleadores (CNA) ──
@core_router.get("/pertinencia")
async def pertinencia_list(db: AsyncSession = Depends(get_db), limit: int = Query(default=200, le=1000)):
    rows = await PostgresEncuestaPertinenciaRepository(db).list_recent(limit=limit)
    return _norm([{"id": r.id, "egresado_id": r.egresado_id,
        "satisfaccion_general": r.satisfaccion_general, "nivel_pertinencia": r.nivel_pertinencia,
        "sugerencias_mejora": r.sugerencias_mejora,
        "fecha_respuesta": r.fecha_respuesta.isoformat() if r.fecha_respuesta else None} for r in rows])


@core_router.post("/pertinencia", status_code=201)
async def pertinencia_create(dto: PertinenciaCreateDTO, db: AsyncSession = Depends(get_db),
        user=Depends(get_current_user),
        egresado_id: str | None = Query(default=None)):
    if not egresado_id or not is_admin(user):
        egresado_id = await own_egresado_id(user, db)
    if not egresado_id:
        raise HTTPException(status_code=422, detail="egresado_id requerido")
    repo = PostgresEncuestaPertinenciaRepository(db)
    saved = await repo.save(EncuestaPertinencia(id=str(uuid.uuid4()), egresado_id=egresado_id,
        satisfaccion_general=dto.satisfaccion_general, nivel_pertinencia=dto.nivel_pertinencia,
        competencias_mas_utilizadas=dto.competencias_mas_utilizadas,
        competencias_faltantes=dto.competencias_faltantes,
        sugerencias_mejora=dto.sugerencias_mejora,
        interes_participacion_docente=dto.interes_participacion_docente,
        interes_mentor=dto.interes_mentor, interes_investigador=dto.interes_investigador,
        campos_dinamicos=dto.campos_dinamicos))
    return {"success": True, "data": {"id": saved.id}}


@core_router.get("/empleadores")
async def empleadores_list(db: AsyncSession = Depends(get_db), limit: int = Query(default=200, le=1000)):
    rows = await PostgresEncuestaEmpleadorRepository(db).list_recent(limit=limit)
    return _norm([{"id": r.id, "empresa_id": r.empresa_id, "egresado_id": r.egresado_id,
        "satisfaccion_con_el_egresado": r.satisfaccion_con_el_egresado,
        "volveria_a_contratar": r.volveria_a_contratar,
        "fecha_respuesta": r.fecha_respuesta.isoformat() if r.fecha_respuesta else None} for r in rows])


@core_router.post("/empleadores", status_code=201)
async def empleadores_create(dto: EmpleadorCreateDTO, db: AsyncSession = Depends(get_db),
        user=Depends(get_current_user)):
    if not is_admin(user):
        if not dto.empresa_id:
            try:
                dto.empresa_id = await own_empresa_id(user, db)
            except Exception:
                pass
        if not dto.egresado_id:
            try:
                dto.egresado_id = await own_egresado_id(user, db)
            except Exception:
                pass
    if not dto.empresa_id or not dto.egresado_id:
        raise HTTPException(status_code=422, detail="empresa_id y egresado_id son requeridos")
    repo = PostgresEncuestaEmpleadorRepository(db)
    saved = await repo.save(EncuestaEmpleador(id=str(uuid.uuid4()),
        empresa_id=dto.empresa_id, egresado_id=dto.egresado_id, contrato_id=dto.contrato_id,
        desempeno_tecnico=dto.desempeno_tecnico, competencias_blandas=dto.competencias_blandas,
        etica_y_valores=dto.etica_y_valores, capacidad_aprendizaje=dto.capacidad_aprendizaje,
        satisfaccion_con_el_egresado=dto.satisfaccion_con_el_egresado,
        volveria_a_contratar=dto.volveria_a_contratar, campos_dinamicos=dto.campos_dinamicos))
    return {"success": True, "data": {"id": saved.id}}
