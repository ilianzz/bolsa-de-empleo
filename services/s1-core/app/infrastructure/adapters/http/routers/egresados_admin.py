"""Administrative egresado listing and filter metadata."""
from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.adapters.persistence.postgres.models import (
    CarreraTable,
    EgresadoCarreraTable,
    EgresadoTable,
    UserTable,
)
from app.infrastructure.database.postgres import get_db
from app.infrastructure.http.dependencies import require_admin

router = APIRouter(prefix="/api/v1/admin/egresados", tags=["egresados-admin"])


@router.get("")
async def listar_egresados(
    page: int = Query(1, ge=1),
    page_size: int = Query(15, ge=1, le=100),
    q: str | None = None,
    nivel: str | None = None,
    carrera_id: str | None = None,
    sort_name: str | None = None,
    empleado: bool | None = None,
    has_duplicates: bool | None = None,
    _admin=Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    filters = [EgresadoTable.is_deleted.is_(False)]
    if q:
        term = f"%{q.strip()}%"
        filters.append(or_(
            EgresadoTable.nombre.ilike(term),
            EgresadoTable.apellido.ilike(term),
            EgresadoTable.numero_documento.ilike(term),
            EgresadoTable.email.ilike(term),
        ))
    if nivel:
        career_profiles = select(EgresadoCarreraTable.egresado_id).join(
            CarreraTable, CarreraTable.id == EgresadoCarreraTable.carrera_id
        ).where(CarreraTable.nivel == nivel)
        filters.append(or_(
            EgresadoTable.nivel_estudio_itp == nivel,
            EgresadoTable.id.in_(career_profiles),
        ))
    if carrera_id:
        career_profiles = select(EgresadoCarreraTable.egresado_id).where(
            EgresadoCarreraTable.carrera_id == carrera_id
        )
        filters.append(EgresadoTable.id.in_(career_profiles))
    if empleado is not None:
        filters.append(EgresadoTable.empleado_actualmente.is_(empleado))
    if has_duplicates is not None:
        career_counts = (
            select(EgresadoCarreraTable.egresado_id)
            .group_by(EgresadoCarreraTable.egresado_id)
            .having(func.count(EgresadoCarreraTable.carrera_id) > 1)
        )
        predicate = EgresadoTable.id.in_(career_counts)
        filters.append(predicate if has_duplicates else ~predicate)

    total = int(await db.scalar(
        select(func.count()).select_from(EgresadoTable).where(*filters)
    ) or 0)
    total_unicos = int(await db.scalar(
        select(func.count(func.distinct(EgresadoTable.numero_documento)))
        .where(*filters)
    ) or 0)
    query = select(EgresadoTable).where(*filters)
    order_column = func.lower(EgresadoTable.nombre)
    if sort_name == "desc":
        query = query.order_by(order_column.desc(), EgresadoTable.id)
    elif sort_name == "asc":
        query = query.order_by(order_column.asc(), EgresadoTable.id)
    else:
        query = query.order_by(EgresadoTable.created_at.desc().nullslast(), EgresadoTable.id)

    profiles = (await db.execute(
        select(EgresadoTable, UserTable)
        .outerjoin(UserTable, UserTable.id == EgresadoTable.user_id)
        .where(EgresadoTable.id.in_(
            select(EgresadoTable.id).where(*filters)
        ))
        .order_by(order_column.asc() if sort_name == "asc" else order_column.desc()
                  if sort_name == "desc" else EgresadoTable.created_at.desc().nullslast(),
                  EgresadoTable.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )).all()

    profile_ids = [profile.id for profile, _ in profiles]
    career_rows = []
    if profile_ids:
        career_rows = (await db.execute(
            select(EgresadoCarreraTable.egresado_id, CarreraTable.id, CarreraTable.nombre, CarreraTable.nivel)
            .join(CarreraTable, CarreraTable.id == EgresadoCarreraTable.carrera_id)
            .where(EgresadoCarreraTable.egresado_id.in_(profile_ids))
            .order_by(CarreraTable.nombre)
        )).all()

    careers_by_profile: dict[str, list[dict]] = {}
    for profile_id, career_id, career_name, career_level in career_rows:
        careers_by_profile.setdefault(profile_id, []).append({
            "carrera_nombre": career_name,
            "carrera_nivel": career_level,
            "carrera_id": career_id,
        })

    items = []
    for profile, user in profiles:
        careers = careers_by_profile.get(profile.id, [])
        primary_career = careers[0] if careers else None
        items.append({
            "id": profile.id,
            "nombre": profile.nombre,
            "apellido": profile.apellido,
            "numero_documento": profile.numero_documento,
            "tipo_documento": profile.tipo_documento,
            "celular": profile.celular,
            "email": profile.email,
            "cuenta": {
                "existe": user is not None,
                "activa": bool(user and user.is_active),
                "verificada": bool(user and user.is_verified),
                "eliminada": bool(user and user.is_deleted),
                "ultimo_acceso": user.last_login.isoformat() if user and user.last_login else None,
            },
            "is_active": profile.is_active,
            "total_titulaciones": len(careers),
            "es_titulado_multiple": len(careers) > 1,
            "carrera_nombre": primary_career["carrera_nombre"] if primary_career else profile.programa_academico,
            "carrera_nivel": primary_career["carrera_nivel"] if primary_career else profile.nivel_estudio_itp,
            "carrera_id": primary_career["carrera_id"] if primary_career else None,
            "carreras": careers,
            "carrera_principal": primary_career,
        })

    total_pages = (total + page_size - 1) // page_size
    return {
        "success": True,
        "data": items,
        "pagination": {
            "total": total,
            "total_unicos": total_unicos,
            "page": page,
            "page_size": page_size,
            "total_pages": total_pages,
            "has_next": page < total_pages,
            "has_prev": page > 1,
        },
    }


@router.get("/resumen-conteo")
async def resumen_egresados(
    _admin=Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    active_profiles = EgresadoTable.is_deleted.is_(False)
    total = int(await db.scalar(
        select(func.count()).select_from(EgresadoTable).where(active_profiles)
    ) or 0)
    total_unicos = int(await db.scalar(
        select(func.count(func.distinct(EgresadoTable.numero_documento)))
        .where(active_profiles)
    ) or 0)
    con_cuenta = int(await db.scalar(
        select(func.count()).select_from(EgresadoTable).where(
            active_profiles, EgresadoTable.user_id.is_not(None)
        )
    ) or 0)
    titulados_multiple = int(await db.scalar(
        select(func.count()).select_from(
            select(EgresadoCarreraTable.egresado_id)
            .join(EgresadoTable, EgresadoTable.id == EgresadoCarreraTable.egresado_id)
            .where(active_profiles)
            .group_by(EgresadoCarreraTable.egresado_id)
            .having(func.count(EgresadoCarreraTable.carrera_id) > 1)
            .subquery()
        )
    ) or 0)
    return {
        "total_egresados": total,
        "total_unicos": total_unicos,
        "con_cuenta": con_cuenta,
        "sin_cuenta": total - con_cuenta,
        "total_titulados_multiple": titulados_multiple,
        "distribucion_nivel": [],
        "distribucion_nivel_unicos": [],
    }


@router.get("/catalogos")
async def catalogos_egresados(
    nivel: str | None = None,
    _admin=Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    profile_levels = (await db.execute(
        select(EgresadoTable.nivel_estudio_itp)
        .where(
            EgresadoTable.is_deleted.is_(False),
            EgresadoTable.nivel_estudio_itp.is_not(None),
            EgresadoTable.nivel_estudio_itp != "",
        )
        .distinct()
    )).scalars().all()
    career_levels = (await db.execute(
        select(CarreraTable.nivel).where(CarreraTable.is_active.is_(True)).distinct()
    )).scalars().all()
    levels = sorted({value for value in [*profile_levels, *career_levels] if value})

    careers_query = select(CarreraTable).where(CarreraTable.is_active.is_(True))
    if nivel:
        careers_query = careers_query.where(CarreraTable.nivel == nivel)
    careers = (await db.execute(careers_query.order_by(CarreraTable.nombre))).scalars().all()

    titles = (await db.execute(
        select(EgresadoTable.titulo_itp)
        .where(
            EgresadoTable.is_deleted.is_(False),
            EgresadoTable.titulo_itp.is_not(None),
            EgresadoTable.titulo_itp != "",
        )
        .distinct()
        .order_by(EgresadoTable.titulo_itp)
    )).scalars().all()

    return {
        "niveles": [{"value": value, "label": value} for value in levels],
        "titulos": [{"value": value, "label": value} for value in titles],
        "programas": [
            {"value": career.id, "label": career.nombre, "nivel": career.nivel}
            for career in careers
        ],
        "areas": [],
    }
