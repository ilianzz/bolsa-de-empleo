"""
Trayectoria CNA – SSOT Postgres S1 (Fase 6D políglota).

Core:    /api/v1/core/trayectoria
Legacy:  /api/v1/egresado/trayectoria (Strangler Fig).
"""
import logging
import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.database.postgres import get_db
from app.infrastructure.http.dependencies import get_current_user, require_admin
from app.infrastructure.http.auth_helpers import is_admin, own_egresado_id
from app.infrastructure.adapters.persistence.postgres.auditoria_repo import (
    PostgresTrayectoriaRepository,
)
from app.domain.entities.auditoria import (
    ExperienciaLaboral, LogroProfesional, ParticipacionInstitucional, Emprendimiento,
)

logger = logging.getLogger(__name__)

core_router = APIRouter(prefix="/api/v1/core/trayectoria", tags=["trayectoria"])
legacy_router = APIRouter(prefix="/api/v1/egresado/trayectoria", tags=["trayectoria-legacy"])


# ── DTOs ──
class ExperienciaDTO(BaseModel):
    empresa: str
    cargo: str
    tipo_vinculacion: str
    nivel_cargo: str
    fecha_inicio: datetime
    funciones: str | None = None
    tipo_contrato: str | None = None
    relacion_estudios: bool = True
    sector: str | None = None
    salario: float | None = None
    rango_salarial: str | None = None
    fecha_fin: datetime | None = None
    es_primer_empleo: bool = False
    is_active: bool = True


class LogroDTO(BaseModel):
    tipo: str
    titulo: str
    fecha: datetime
    descripcion: str | None = None
    institucion: str | None = None
    is_active: bool = True


class ParticipacionDTO(BaseModel):
    tipo: str
    descripcion: str
    fecha_inicio: datetime
    programa_relacionado: str | None = None
    fecha_fin: datetime | None = None
    is_active: bool = True


class EmprendimientoDTO(BaseModel):
    nombre_empresa: str
    fecha_creacion: datetime
    nit: str | None = None
    sector: str | None = None
    descripcion: str | None = None
    empleados_generados: int | None = None
    is_active: bool = True


# ── mappers ──
def _e(v: ExperienciaLaboral) -> dict:
    return {"id": v.id, "empresa": v.empresa, "cargo": v.cargo,
        "tipo_vinculacion": v.tipo_vinculacion, "nivel_cargo": v.nivel_cargo,
        "fecha_inicio": v.fecha_inicio.isoformat() if v.fecha_inicio else None,
        "fecha_fin": v.fecha_fin.isoformat() if v.fecha_fin else None,
        "es_primer_empleo": v.es_primer_empleo, "sector": v.sector,
        "salario": v.salario, "is_active": v.is_active}


def _l(v: LogroProfesional) -> dict:
    return {"id": v.id, "tipo": v.tipo, "titulo": v.titulo,
        "descripcion": v.descripcion, "institucion": v.institucion,
        "fecha": v.fecha.isoformat() if v.fecha else None, "is_active": v.is_active}


def _p(v: ParticipacionInstitucional) -> dict:
    return {"id": v.id, "tipo": v.tipo, "descripcion": v.descripcion,
        "programa_relacionado": v.programa_relacionado,
        "fecha_inicio": v.fecha_inicio.isoformat() if v.fecha_inicio else None,
        "is_active": v.is_active}


def _m(v: Emprendimiento) -> dict:
    return {"id": v.id, "nombre_empresa": v.nombre_empresa, "nit": v.nit,
        "sector": v.sector, "empleados_generados": v.empleados_generados,
        "fecha_creacion": v.fecha_creacion.isoformat() if v.fecha_creacion else None,
        "is_active": v.is_active}


async def _composite(db: AsyncSession, egresado_id: str):
    repo = PostgresTrayectoriaRepository(db)
    return {"experiencias": [_e(x) for x in await repo.list_experiencias(egresado_id)],
        "logros": [_l(x) for x in await repo.list_logros(egresado_id)],
        "participacion": [_p(x) for x in await repo.list_participacion(egresado_id)],
        "emprendimientos": [_m(x) for x in await repo.list_emprendimientos(egresado_id)]}


@core_router.get("/{egresado_id}")
async def trayectoria_core(egresado_id: str, db: AsyncSession = Depends(get_db),
        user=Depends(get_current_user)):
    if not is_admin(user):
        egresado_id = await own_egresado_id(user, db)
    return await _composite(db, egresado_id)


@legacy_router.get("/{egresado_id}")
async def trayectoria_legacy(egresado_id: str, db: AsyncSession = Depends(get_db),
        user=Depends(get_current_user)):
    if not is_admin(user):
        egresado_id = await own_egresado_id(user, db)
    return await _composite(db, egresado_id)


@core_router.get("/resumen/{egresado_id}")
@legacy_router.get("/resumen/{egresado_id}")
async def trayectoria_resumen(egresado_id: str, db: AsyncSession = Depends(get_db),
        user=Depends(get_current_user)):
    if not is_admin(user):
        egresado_id = await own_egresado_id(user, db)
    repo = PostgresTrayectoriaRepository(db)
    return await repo.resumen(egresado_id)


async def _create_exp(db: AsyncSession, egresado_id: str, dto: ExperienciaDTO):
    repo = PostgresTrayectoriaRepository(db)
    saved = await repo.save_experiencia(ExperienciaLaboral(id=str(uuid.uuid4()),
        egresado_id=egresado_id, empresa=dto.empresa, cargo=dto.cargo,
        tipo_vinculacion=dto.tipo_vinculacion, nivel_cargo=dto.nivel_cargo,
        fecha_inicio=dto.fecha_inicio, funciones=dto.funciones,
        tipo_contrato=dto.tipo_contrato, relacion_estudios=dto.relacion_estudios,
        sector=dto.sector, salario=dto.salario, rango_salarial=dto.rango_salarial,
        fecha_fin=dto.fecha_fin, es_primer_empleo=dto.es_primer_empleo,
        is_active=dto.is_active))
    return {"success": True, "data": _e(saved)}


@core_router.post("/experiencias", status_code=201)
async def exp_create_core(dto: ExperienciaDTO, db: AsyncSession = Depends(get_db),
        user=Depends(get_current_user),
        egresado_id: str | None = Query(default=None)):
    if not egresado_id or not is_admin(user):
        egresado_id = await own_egresado_id(user, db)
    return await _create_exp(db, egresado_id, dto)


@legacy_router.post("/experiencias", status_code=201)
async def exp_create_legacy(dto: ExperienciaDTO, db: AsyncSession = Depends(get_db),
        user=Depends(get_current_user),
        egresado_id: str | None = Query(default=None)):
    if not egresado_id or not is_admin(user):
        egresado_id = await own_egresado_id(user, db)
    return await _create_exp(db, egresado_id, dto)


@core_router.delete("/experiencias/{exp_id}")
@legacy_router.delete("/experiencias/{exp_id}")
async def exp_delete(exp_id: str, db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin)):
    repo = PostgresTrayectoriaRepository(db)
    if not await repo.delete_experiencia(exp_id):
        raise HTTPException(status_code=404, detail="No encontrada")
    return {"success": True}


@core_router.post("/logros", status_code=201)
@legacy_router.post("/logros", status_code=201)
async def logro_create(dto: LogroDTO, db: AsyncSession = Depends(get_db),
        user=Depends(get_current_user),
        egresado_id: str | None = Query(default=None)):
    if not egresado_id or not is_admin(user):
        egresado_id = await own_egresado_id(user, db)
    repo = PostgresTrayectoriaRepository(db)
    saved = await repo.save_logro(LogroProfesional(id=str(uuid.uuid4()),
        egresado_id=egresado_id, tipo=dto.tipo, titulo=dto.titulo, fecha=dto.fecha,
        descripcion=dto.descripcion, institucion=dto.institucion, is_active=dto.is_active))
    return {"success": True, "data": _l(saved)}


@core_router.delete("/logros/{logro_id}")
@legacy_router.delete("/logros/{logro_id}")
async def logro_delete(logro_id: str, db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin)):
    repo = PostgresTrayectoriaRepository(db)
    if not await repo.delete_logro(logro_id):
        raise HTTPException(status_code=404, detail="No encontrado")
    return {"success": True}


@core_router.post("/participacion", status_code=201)
@legacy_router.post("/participacion", status_code=201)
async def part_create(dto: ParticipacionDTO, db: AsyncSession = Depends(get_db),
        user=Depends(get_current_user),
        egresado_id: str | None = Query(default=None)):
    if not egresado_id or not is_admin(user):
        egresado_id = await own_egresado_id(user, db)
    repo = PostgresTrayectoriaRepository(db)
    saved = await repo.save_participacion(ParticipacionInstitucional(id=str(uuid.uuid4()),
        egresado_id=egresado_id, tipo=dto.tipo, descripcion=dto.descripcion,
        fecha_inicio=dto.fecha_inicio, programa_relacionado=dto.programa_relacionado,
        fecha_fin=dto.fecha_fin, is_active=dto.is_active))
    return {"success": True, "data": _p(saved)}


@core_router.delete("/participacion/{part_id}")
@legacy_router.delete("/participacion/{part_id}")
async def part_delete(part_id: str, db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin)):
    repo = PostgresTrayectoriaRepository(db)
    if not await repo.delete_participacion(part_id):
        raise HTTPException(status_code=404, detail="No encontrada")
    return {"success": True}


@core_router.post("/emprendimientos", status_code=201)
@legacy_router.post("/emprendimientos", status_code=201)
async def empr_create(dto: EmprendimientoDTO, db: AsyncSession = Depends(get_db),
        user=Depends(get_current_user),
        egresado_id: str | None = Query(default=None)):
    if not egresado_id or not is_admin(user):
        egresado_id = await own_egresado_id(user, db)
    repo = PostgresTrayectoriaRepository(db)
    saved = await repo.save_emprendimiento(Emprendimiento(id=str(uuid.uuid4()),
        egresado_id=egresado_id, nombre_empresa=dto.nombre_empresa,
        fecha_creacion=dto.fecha_creacion, nit=dto.nit, sector=dto.sector,
        descripcion=dto.descripcion, empleados_generados=dto.empleados_generados,
        is_active=dto.is_active))
    return {"success": True, "data": _m(saved)}


@core_router.delete("/emprendimientos/{emp_id}")
@legacy_router.delete("/emprendimientos/{emp_id}")
async def empr_delete(emp_id: str, db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin)):
    repo = PostgresTrayectoriaRepository(db)
    if not await repo.delete_emprendimiento(emp_id):
        raise HTTPException(status_code=404, detail="No encontrado")
    return {"success": True}
