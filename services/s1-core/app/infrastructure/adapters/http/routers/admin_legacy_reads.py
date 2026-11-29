"""Read-only legacy admin endpoints backed by the S1 Postgres source of truth."""
import math

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.adapters.persistence.postgres.models import (
    CarreraTable,
    CategoriaTable,
    ContratoTable,
    EmpresaDatoExtraTable,
    EmpresaTable,
)
from app.infrastructure.database.postgres import get_db
from app.infrastructure.http.dependencies import require_admin

router = APIRouter(tags=["admin-legacy-reads"])


@router.get("/admin/empresas/stats")
async def empresa_stats(
    _admin=Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    rows = (await db.execute(
        select(EmpresaTable.estado, func.count())
        .where(EmpresaTable.is_deleted.is_(False))
        .group_by(EmpresaTable.estado)
    )).all()
    counts = {estado: int(total) for estado, total in rows}
    return {
        "total": sum(counts.values()),
        "aprobadas": counts.get("aprobada", 0),
        "pendientes": counts.get("pendiente", 0),
        "suspendidas": counts.get("suspendida", 0),
        "rechazadas": counts.get("rechazada", 0),
    }


@router.get("/admin/empresas")
async def listar_empresas(
    estado: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=200),
    _admin=Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    filters = [EmpresaTable.is_deleted.is_(False)]
    if estado:
        filters.append(EmpresaTable.estado == estado)

    total = int(await db.scalar(
        select(func.count()).select_from(EmpresaTable).where(*filters)
    ) or 0)
    rows = (await db.execute(
        select(EmpresaTable)
        .where(*filters)
        .order_by(EmpresaTable.created_at.desc(), EmpresaTable.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )).scalars().all()

    extras_by_empresa: dict[str, dict[str, object]] = {}
    if rows:
        extras = (await db.execute(
            select(EmpresaDatoExtraTable)
            .where(EmpresaDatoExtraTable.empresa_id.in_([row.id for row in rows]))
        )).scalars().all()
        for extra in extras:
            extras_by_empresa.setdefault(extra.empresa_id, {})[extra.campo_nombre] = extra.valor

    items = [
        {
            "id": row.id,
            "razon_social": row.razon_social,
            "nit": row.nit,
            "estado": row.estado,
            "ciudad": row.ciudad,
            "departamento": row.departamento,
            "sector": row.sector,
            "descripcion": row.descripcion,
            "telefono": row.telefono,
            "logo": row.logo,
            "nombre_contacto": row.nombre_contacto,
            "cargo_contacto": row.cargo_contacto,
            "email_contacto": row.email_contacto,
            "is_active": row.is_active,
            "motivo_rechazo": row.motivo_rechazo,
            "created_at": row.created_at.isoformat() if row.created_at else None,
            "updated_at": row.updated_at.isoformat() if row.updated_at else None,
            "campos_dinamicos": extras_by_empresa.get(row.id, {}),
        }
        for row in rows
    ]
    total_pages = math.ceil(total / page_size)
    return {
        "data": items,
        "pagination": {
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": total_pages,
            "has_next": page < total_pages,
            "has_prev": page > 1,
        },
    }


@router.get("/admin/contratos")
async def listar_contratos(
    estado: str | None = None,
    q: str | None = None,
    sort_order: str = Query("desc", pattern="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=200),
    _admin=Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    filters = []
    if estado:
        filters.append(ContratoTable.estado == estado)
    if q and q.strip():
        term = f"%{q.strip()}%"
        filters.append(or_(
            ContratoTable.codigo_unico.ilike(term),
            ContratoTable.egresado_nombre.ilike(term),
            ContratoTable.empresa_razon_social.ilike(term),
            ContratoTable.convocatoria_titulo.ilike(term),
        ))

    total = int(await db.scalar(
        select(func.count()).select_from(ContratoTable).where(*filters)
    ) or 0)
    state_rows = (await db.execute(
        select(ContratoTable.estado, func.count())
        .group_by(ContratoTable.estado)
    )).all()
    order_column = ContratoTable.codigo_unico.asc() if sort_order == "asc" else ContratoTable.codigo_unico.desc()
    rows = (await db.execute(
        select(ContratoTable)
        .where(*filters)
        .order_by(order_column, ContratoTable.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )).scalars().all()
    total_pages = math.ceil(total / page_size)

    return {
        "data": [
            {
                "id": row.id,
                "codigo_unico": row.codigo_unico,
                "postulacion_id": row.postulacion_id,
                "egresado_id": row.egresado_id,
                "empresa_id": row.empresa_id,
                "convocatoria_id": row.convocatoria_id,
                "estado": row.estado,
                "tipo_contrato": row.tipo_contrato,
                "cargo": row.cargo,
                "modalidad_contrato": row.modalidad_contrato,
                "salario": row.salario,
                "rango_salarial": row.rango_salarial,
                "nivel_cargo": row.nivel_cargo,
                "egresado_nombre": row.egresado_nombre,
                "empresa_razon_social": row.empresa_razon_social,
                "convocatoria_titulo": row.convocatoria_titulo,
                "fecha_oferta": row.fecha_oferta.isoformat() if row.fecha_oferta else None,
                "fecha_inicio": row.fecha_inicio.isoformat() if row.fecha_inicio else None,
                "fecha_fin": row.fecha_fin.isoformat() if row.fecha_fin else None,
                "created_at": row.created_at.isoformat() if row.created_at else None,
            }
            for row in rows
        ],
        "pagination": {
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": total_pages,
            "has_next": page < total_pages,
            "has_prev": page > 1,
        },
        "conteo_por_estado": {estado: int(count) for estado, count in state_rows},
    }


@router.get("/carreras")
@router.get("/carreras/", include_in_schema=False)
async def listar_carreras(
    nivel: str | None = None,
    only_active: bool | None = None,
    _admin=Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    filters = []
    if nivel:
        filters.append(CarreraTable.nivel == nivel)
    if only_active:
        filters.append(CarreraTable.is_active.is_(True))
    rows = (await db.execute(
        select(CarreraTable).where(*filters).order_by(CarreraTable.nombre, CarreraTable.id)
    )).scalars().all()
    return [
        {
            "id": row.id,
            "nombre": row.nombre,
            "nivel": row.nivel,
            "descripcion": row.descripcion,
            "is_active": row.is_active,
        }
        for row in rows
    ]


@router.get("/admin/categorias")
async def listar_categorias(
    _admin=Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    rows = (await db.execute(
        select(CategoriaTable)
        .order_by(CategoriaTable.nombre, CategoriaTable.id)
    )).scalars().all()
    carrera_ids = {
        carrera_id
        for row in rows
        for carrera_id in (row.carreras_ids or [])
    }
    carreras = (await db.execute(
        select(CarreraTable.id, CarreraTable.nombre)
        .where(CarreraTable.id.in_(carrera_ids))
    )).all() if carrera_ids else []
    carrera_names = {carrera_id: nombre for carrera_id, nombre in carreras}

    return [
        {
            "id": row.id,
            "nombre": row.nombre,
            "slug": row.slug,
            "descripcion": row.descripcion,
            "color": row.color,
            "icono": row.icono,
            "carreras_ids": row.carreras_ids or [],
            "carreras_nombres": [
                carrera_names[carrera_id]
                for carrera_id in (row.carreras_ids or [])
                if carrera_id in carrera_names
            ],
        }
        for row in rows
    ]
