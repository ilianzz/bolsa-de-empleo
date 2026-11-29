from datetime import date, datetime, time, timedelta, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.application.dto.convocatoria_dto import ConvocatoriaCreateDTO
from app.infrastructure.adapters.http.router_utils import (
    contrato_to_dict,
    convocatoria_to_dict,
    egresado_to_dict,
    empresa_to_dict,
    get_empresa_for_user,
    get_extras,
    notificar,
    pagination,
    postulacion_to_dict,
    set_extra,
)
from app.infrastructure.adapters.persistence.dual_write.contrato_dual import DualWriteContratoRepository
from app.infrastructure.adapters.persistence.dual_write.mongo_mirror import get_mirror
from app.infrastructure.adapters.persistence.postgres.models import (
    CarreraTable,
    ContratoTable,
    ConvocatoriaTable,
    EgresadoCarreraTable,
    EgresadoTable,
    EmpresaDatoExtraTable,
    EmpresaTable,
    PostulacionTable,
)
from app.infrastructure.database.postgres import get_db
from app.infrastructure.http.dependencies import require_empresa
from app.infrastructure.adapters.http.routers.convocatorias import crear_convocatoria_empresa

router = APIRouter(prefix="/api/v1/core/empresa", tags=["empresa"])

PROFILE_FIELDS = {
    "razon_social",
    "nit",
    "sector",
    "descripcion",
    "ciudad",
    "departamento",
    "telefono",
    "email_contacto",
    "nombre_contacto",
    "cargo_contacto",
    "sitio_web",
}


class PostulacionAction(BaseModel):
    estado: str
    mensaje_empresa: str | None = None
    motivo_rechazo: str | None = None


class ContratoCreate(BaseModel):
    postulacion_id: str
    cargo: str | None = None
    fecha_inicio: date | None = None
    fecha_fin: date | None = None


class ContratoFinalize(BaseModel):
    fecha_fin: date


def _as_utc_datetime(value: date | None) -> datetime | None:
    if value is None:
        return None
    return datetime.combine(value, time.min, tzinfo=timezone.utc)


async def _company_for_user(db: AsyncSession, user_id: str, *, approved: bool = False):
    company = await get_empresa_for_user(db, user_id)
    if not company.is_active:
        raise HTTPException(status_code=403, detail="La cuenta de empresa está inactiva")
    if approved and company.estado != "aprobada":
        raise HTTPException(status_code=403, detail="Se requiere una empresa aprobada")
    return company


async def _company_owned_application(
    db: AsyncSession,
    company_id: str,
    application_id: str,
) -> tuple[PostulacionTable, ConvocatoriaTable, EgresadoTable]:
    result = await db.execute(
        select(PostulacionTable, ConvocatoriaTable, EgresadoTable)
        .join(ConvocatoriaTable, ConvocatoriaTable.id == PostulacionTable.convocatoria_id)
        .join(EgresadoTable, EgresadoTable.id == PostulacionTable.egresado_id)
        .where(
            PostulacionTable.id == application_id,
            PostulacionTable.empresa_id == company_id,
            ConvocatoriaTable.empresa_id == company_id,
            ConvocatoriaTable.is_deleted.is_(False),
            EgresadoTable.is_deleted.is_(False),
        )
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Postulación no encontrada")
    return row


async def _graduate_profile(db: AsyncSession, graduate: EgresadoTable) -> dict[str, Any]:
    extras = await get_extras(db, graduate.id)
    career_rows = (
        await db.execute(
            select(CarreraTable, EgresadoCarreraTable)
            .join(EgresadoCarreraTable, EgresadoCarreraTable.carrera_id == CarreraTable.id)
            .where(EgresadoCarreraTable.egresado_id == graduate.id)
            .order_by(EgresadoCarreraTable.created_at)
        )
    ).all()
    careers = [
        {
            "carrera_id": career.id,
            "nombre": career.nombre,
            "nivel": career.nivel,
            "fecha_graduacion": record.fecha_graduacion.isoformat() if record.fecha_graduacion else None,
        }
        for career, record in career_rows
    ]
    profile = egresado_to_dict(graduate, extras, careers)
    profile["cv_url"] = (graduate.cv_documento or {}).get("ruta") if isinstance(graduate.cv_documento, dict) else None
    return profile


@router.get("/perfil")
async def get_profile(
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_empresa),
):
    company = await _company_for_user(db, current_user.id)
    extras = (
        await db.execute(
            select(EmpresaDatoExtraTable).where(EmpresaDatoExtraTable.empresa_id == company.id)
        )
    ).scalars().all()
    return empresa_to_dict(company, {item.campo_nombre: item.valor for item in extras})


@router.put("/perfil")
async def update_profile(
    payload: dict[str, Any],
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_empresa),
):
    company = await _company_for_user(db, current_user.id)
    if "nit" in payload and payload["nit"]:
        existing_nit = await db.scalar(
            select(EmpresaTable.id).where(
                EmpresaTable.nit == payload["nit"],
                EmpresaTable.id != company.id,
                EmpresaTable.is_deleted.is_(False),
            )
        )
        if existing_nit:
            raise HTTPException(status_code=409, detail="El NIT ya está registrado por otra empresa")
    for key in PROFILE_FIELDS.intersection(payload):
        setattr(company, key, payload[key])
    dynamic_fields = payload.get("campos_dinamicos", payload.get("datos_extra", {}))
    if dynamic_fields is not None:
        if not isinstance(dynamic_fields, dict):
            raise HTTPException(status_code=422, detail="campos_dinamicos debe ser un objeto")
        for key, value in dynamic_fields.items():
            await set_extra(db, company.id, key, value)
    await db.commit()
    await db.refresh(company)
    extras = (
        await db.execute(
            select(EmpresaDatoExtraTable).where(EmpresaDatoExtraTable.empresa_id == company.id)
        )
    ).scalars().all()
    return empresa_to_dict(company, {item.campo_nombre: item.valor for item in extras})


@router.get("/convocatorias")
async def list_company_openings(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    estado: str | None = None,
    modalidad: str | None = None,
    tipo_contrato: str | None = None,
    ciudad: str | None = None,
    busqueda: str | None = None,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_empresa),
):
    company = await _company_for_user(db, current_user.id)
    query = select(ConvocatoriaTable).where(
        ConvocatoriaTable.empresa_id == company.id,
        ConvocatoriaTable.is_deleted.is_(False),
    )
    if estado:
        query = query.where(ConvocatoriaTable.estado == estado.lower())
    if modalidad:
        query = query.where(ConvocatoriaTable.modalidad == modalidad.lower())
    if tipo_contrato:
        query = query.where(ConvocatoriaTable.tipo_contrato == tipo_contrato.lower())
    if ciudad:
        query = query.where(ConvocatoriaTable.ubicacion.ilike(f"%{ciudad.strip()}%"))
    if busqueda:
        query = query.where(ConvocatoriaTable.titulo.ilike(f"%{busqueda.strip()}%"))
    total = int(await db.scalar(select(func.count()).select_from(query.subquery())) or 0)
    openings = (
        await db.execute(
            query.order_by(ConvocatoriaTable.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
    ).scalars().all()
    return {
        "data": [convocatoria_to_dict(item, company) for item in openings],
        "pagination": pagination(total, page, page_size),
    }


@router.post("/convocatorias", status_code=201)
async def create_company_opening(
    dto: ConvocatoriaCreateDTO,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_empresa),
):
    conv = await crear_convocatoria_empresa(dto, db, current_user)
    return {"message": "Convocatoria creada", "id": conv.id}


@router.get("/convocatorias/{convocatoria_id}")
async def get_company_opening(
    convocatoria_id: str,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_empresa),
):
    company = await _company_for_user(db, current_user.id)
    conv = await db.get(ConvocatoriaTable, convocatoria_id)
    if not conv or conv.empresa_id != company.id or conv.is_deleted:
        raise HTTPException(status_code=404, detail="Convocatoria no encontrada")
    return convocatoria_to_dict(conv, company)


@router.get("/convocatorias/{convocatoria_id}/postulaciones")
async def list_applicants(
    convocatoria_id: str,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    estado: str | None = None,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_empresa),
):
    company = await _company_for_user(db, current_user.id, approved=True)
    conv = await db.get(ConvocatoriaTable, convocatoria_id)
    if not conv or conv.empresa_id != company.id or conv.is_deleted:
        raise HTTPException(status_code=404, detail="Convocatoria no encontrada")
    query = select(PostulacionTable).where(
        PostulacionTable.convocatoria_id == conv.id,
        PostulacionTable.empresa_id == company.id,
    )
    if estado:
        query = query.where(PostulacionTable.estado == estado.lower())
    total = int(await db.scalar(select(func.count()).select_from(query.subquery())) or 0)
    applications = (
        await db.execute(
            query.order_by(PostulacionTable.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
    ).scalars().all()
    applicants = []
    for application in applications:
        graduate = await db.get(EgresadoTable, application.egresado_id)
        if not graduate or graduate.is_deleted:
            continue
        item = postulacion_to_dict(application, conv, company, graduate)
        item["egresado"] = await _graduate_profile(db, graduate)
        item["convocatoria"] = convocatoria_to_dict(conv, company)
        applicants.append(item)
    return {
        "data": applicants,
        "pagination": pagination(total, page, page_size),
    }


@router.get("/egresados/{egresado_id}/perfil")
async def get_applicant_profile(
    egresado_id: str,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_empresa),
):
    company = await _company_for_user(db, current_user.id, approved=True)
    has_application = await db.scalar(
        select(PostulacionTable.id).where(
            PostulacionTable.empresa_id == company.id,
            PostulacionTable.egresado_id == egresado_id,
        ).limit(1)
    )
    graduate = await db.get(EgresadoTable, egresado_id)
    if not has_application or not graduate or graduate.is_deleted:
        raise HTTPException(status_code=404, detail="Perfil de egresado no encontrado")
    return await _graduate_profile(db, graduate)


@router.put("/postulaciones/{postulacion_id}/accion")
async def update_application_status(
    postulacion_id: str,
    payload: PostulacionAction,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_empresa),
):
    company = await _company_for_user(db, current_user.id, approved=True)
    application, _, graduate = await _company_owned_application(db, company.id, postulacion_id)
    status_value = payload.estado.lower()
    if status_value not in {"considerado", "rechazado"}:
        raise HTTPException(status_code=422, detail="estado debe ser CONSIDERADO o RECHAZADO")
    if application.estado not in {"postulado", "considerado"}:
        raise HTTPException(status_code=409, detail="La postulación ya no permite esta acción")
    application.estado = status_value
    application.mensaje_empresa = payload.mensaje_empresa
    application.motivo_rechazo = payload.motivo_rechazo if status_value == "rechazado" else None
    await notificar(
        db,
        titulo="Actualización de tu postulación",
        mensaje=payload.motivo_rechazo or payload.mensaje_empresa or f"Tu postulación cambió a {status_value}.",
        email=graduate.email,
        rol="egresado",
        metadata={"postulacion_id": application.id, "estado": status_value},
    )
    await db.commit()
    return {"message": "Postulación actualizada", "id": application.id, "estado": application.estado}


@router.post("/contratos", status_code=201)
async def create_contract_offer(
    payload: ContratoCreate,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_empresa),
):
    company = await _company_for_user(db, current_user.id, approved=True)
    application, conv, graduate = await _company_owned_application(db, company.id, payload.postulacion_id)
    if application.estado not in {"postulado", "considerado"}:
        raise HTTPException(status_code=409, detail="La postulación no está disponible para una oferta")
    if payload.fecha_inicio and payload.fecha_fin and payload.fecha_fin < payload.fecha_inicio:
        raise HTTPException(status_code=422, detail="La fecha de fin no puede ser anterior a la fecha de inicio")
    existing_offer = await db.scalar(
        select(ContratoTable.id).where(
            ContratoTable.postulacion_id == application.id,
            ContratoTable.estado.in_(["pendiente", "aceptado", "activo"]),
        ).limit(1)
    )
    if existing_offer:
        raise HTTPException(status_code=409, detail="Ya existe una oferta activa para esta postulación")
    occupied_slots = int(
        await db.scalar(
            select(func.count()).select_from(ContratoTable).where(
                ContratoTable.convocatoria_id == conv.id,
                ContratoTable.estado.in_(["pendiente", "aceptado", "activo"]),
            )
        ) or 0
    )
    if occupied_slots >= conv.vacantes:
        raise HTTPException(status_code=409, detail="No hay vacantes disponibles para esta convocatoria")

    repository = DualWriteContratoRepository(db)
    code = await repository.next_codigo_unico()
    contract = ContratoTable(
        codigo_unico=code,
        postulacion_id=application.id,
        egresado_id=graduate.id,
        empresa_id=company.id,
        convocatoria_id=conv.id,
        estado="pendiente",
        tipo_contrato=conv.tipo_contrato,
        cargo=payload.cargo or conv.titulo,
        modalidad_contrato=conv.modalidad,
        salario=conv.salario_min,
        rango_salarial=(
            f"{conv.salario_min:g} - {conv.salario_max:g}"
            if conv.salario_min is not None and conv.salario_max is not None
            else None
        ),
        egresado_nombre=f"{graduate.nombre} {graduate.apellido}".strip(),
        empresa_razon_social=company.razon_social,
        convocatoria_titulo=conv.titulo,
        fecha_oferta=datetime.now(timezone.utc),
        fecha_inicio=_as_utc_datetime(payload.fecha_inicio),
        fecha_fin=_as_utc_datetime(payload.fecha_fin),
    )
    application.estado = "contrato_pendiente"
    db.add(contract)
    await db.flush()
    await notificar(
        db,
        titulo="Nueva oferta de contrato",
        mensaje=f"{company.razon_social} te envió una oferta para {conv.titulo}.",
        email=graduate.email,
        rol="egresado",
        metadata={"contrato_id": contract.id, "postulacion_id": application.id},
    )
    await db.commit()
    await db.refresh(contract)
    mirror = get_mirror()
    if mirror:
        await mirror.upsert(
            "contratos",
            contract.id,
            {
                "id": contract.id,
                "codigo_unico": contract.codigo_unico,
                "postulacion_id": contract.postulacion_id,
                "egresado_id": contract.egresado_id,
                "empresa_id": contract.empresa_id,
                "convocatoria_id": contract.convocatoria_id,
                "estado": contract.estado,
                "tipo_contrato": contract.tipo_contrato,
                "cargo": contract.cargo,
                "modalidad_contrato": contract.modalidad_contrato,
                "salario": contract.salario,
                "rango_salarial": contract.rango_salarial,
                "egresado_nombre": contract.egresado_nombre,
                "empresa_razon_social": contract.empresa_razon_social,
                "convocatoria_titulo": contract.convocatoria_titulo,
                "fecha_oferta": contract.fecha_oferta.isoformat(),
                "fecha_inicio": contract.fecha_inicio.isoformat() if contract.fecha_inicio else None,
                "fecha_fin": contract.fecha_fin.isoformat() if contract.fecha_fin else None,
            },
        )
    return {"message": "Oferta de contrato enviada", "id": contract.id, "codigo_unico": contract.codigo_unico}


@router.get("/contratos")
async def list_company_contracts(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    estado: str | None = None,
    convocatoria_id: str | None = None,
    q: str | None = None,
    fecha_desde: date | None = None,
    fecha_hasta: date | None = None,
    sort_by: str = "created_at",
    sort_order: str = "desc",
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_empresa),
):
    company = await _company_for_user(db, current_user.id, approved=True)
    query = select(ContratoTable).where(ContratoTable.empresa_id == company.id)
    if estado:
        query = query.where(ContratoTable.estado == estado.lower())
    if convocatoria_id:
        query = query.where(ContratoTable.convocatoria_id == convocatoria_id)
    if q:
        term = f"%{q.strip()}%"
        query = query.where(
            ContratoTable.egresado_nombre.ilike(term)
            | ContratoTable.convocatoria_titulo.ilike(term)
            | ContratoTable.codigo_unico.ilike(term)
        )
    if fecha_desde:
        query = query.where(ContratoTable.fecha_inicio >= _as_utc_datetime(fecha_desde))
    if fecha_hasta:
        query = query.where(
            ContratoTable.fecha_inicio < _as_utc_datetime(fecha_hasta + timedelta(days=1))
        )
    sort_columns = {
        "created_at": ContratoTable.created_at,
        "fecha_inicio": ContratoTable.fecha_inicio,
        "fecha_oferta": ContratoTable.fecha_oferta,
        "estado": ContratoTable.estado,
        "egresado_nombre": ContratoTable.egresado_nombre,
        "cargo": ContratoTable.cargo,
    }
    sort_column = sort_columns.get(sort_by, ContratoTable.created_at)
    ordering = sort_column.asc() if sort_order.lower() == "asc" else sort_column.desc()
    total = int(await db.scalar(select(func.count()).select_from(query.subquery())) or 0)
    contracts = (
        await db.execute(
            query.order_by(ordering).offset((page - 1) * page_size).limit(page_size)
        )
    ).scalars().all()
    status_rows = (
        await db.execute(
            select(ContratoTable.estado, func.count())
            .where(ContratoTable.empresa_id == company.id)
            .group_by(ContratoTable.estado)
        )
    ).all()
    return {
        "data": [contrato_to_dict(contract, empresa=company) for contract in contracts],
        "pagination": pagination(total, page, page_size),
        "conteo_por_estado": {status: count for status, count in status_rows},
    }


@router.get("/contratos/{contrato_id}")
async def get_company_contract(
    contrato_id: str,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_empresa),
):
    company = await _company_for_user(db, current_user.id, approved=True)
    contract = await db.get(ContratoTable, contrato_id)
    if not contract or contract.empresa_id != company.id:
        raise HTTPException(status_code=404, detail="Contrato no encontrado")
    conv = await db.get(ConvocatoriaTable, contract.convocatoria_id) if contract.convocatoria_id else None
    graduate = await db.get(EgresadoTable, contract.egresado_id)
    return contrato_to_dict(contract, detalle=True, conv=conv, empresa=company, egresado=graduate)


@router.put("/contratos/{contrato_id}/finalizar")
async def finalize_company_contract(
    contrato_id: str,
    payload: ContratoFinalize,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_empresa),
):
    company = await _company_for_user(db, current_user.id, approved=True)
    contract = await db.get(ContratoTable, contrato_id)
    if not contract or contract.empresa_id != company.id:
        raise HTTPException(status_code=404, detail="Contrato no encontrado")
    if contract.estado not in {"activo", "aceptado"}:
        raise HTTPException(status_code=409, detail="Solo se pueden finalizar contratos aceptados o activos")
    contract.estado = "finalizado"
    contract.fecha_fin = _as_utc_datetime(payload.fecha_fin)
    contract.fecha_finalizacion = datetime.now(timezone.utc)
    contract.finalizado_por = "empresa"
    await db.commit()
    await db.refresh(contract)
    mirror = get_mirror()
    if mirror:
        await mirror.upsert(
            "contratos",
            contract.id,
            {
                "estado": contract.estado,
                "fecha_fin": contract.fecha_fin.isoformat() if contract.fecha_fin else None,
                "fecha_finalizacion": contract.fecha_finalizacion.isoformat(),
                "finalizado_por": contract.finalizado_por,
            },
        )
    return {"message": "Contrato finalizado", "id": contract.id, "estado": contract.estado}
