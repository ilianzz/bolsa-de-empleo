"""
Solicitudes de registro + admin usuarios – S1 (Fase 6, contrato legacy plano).

  GET    /api/v1/admin/solicitudes-registro (estado?, skip?, limit?)
  GET    /api/v1/admin/solicitudes-registro/conteo-pendientes
  POST   /api/v1/admin/solicitudes-registro/{id}/aprobar
  POST   /api/v1/admin/solicitudes-registro/{id}/rechazar
  DELETE /api/v1/admin/solicitudes-registro/{id}
  POST   /api/v1/auth/solicitar-registro (público)
  GET    /api/v1/admin/usuarios (paginado, sin hashes)
"""
import logging
import secrets
import string
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, EmailStr
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.database.postgres import get_db
from app.infrastructure.http.dependencies import require_admin, require_consultor_or_admin
from app.infrastructure.adapters.persistence.postgres.models import (
    SolicitudRegistroTable, UserTable, EgresadoTable,
)
from app.infrastructure.security.security import hash_password

logger = logging.getLogger(__name__)

solicitudes_router = APIRouter(prefix="/api/v1/admin/solicitudes-registro", tags=["solicitudes"])
public_router = APIRouter(prefix="/api/v1/auth", tags=["registro-publico"])
users_router = APIRouter(prefix="/api/v1/admin/usuarios", tags=["usuarios"])


def _sol_dict(r: SolicitudRegistroTable) -> dict:
    return {"id": r.id, "tipo_documento": r.tipo_documento,
        "numero_documento": r.numero_documento, "nombre": r.nombre,
        "apellido": r.apellido, "email": r.email, "estado": r.estado,
        "motivo_rechazo": r.motivo_rechazo, "revisado_por": r.revisado_por,
        "revisado_at": r.revisado_at.isoformat() if r.revisado_at else None,
        "created_at": r.created_at.isoformat() if r.created_at else None}


@solicitudes_router.get("/conteo-pendientes")
async def conteo_pendientes(db: AsyncSession = Depends(get_db),
        _user=Depends(require_consultor_or_admin)):
    total = await db.scalar(select(func.count()).select_from(SolicitudRegistroTable).where(
        SolicitudRegistroTable.estado == "pendiente")) or 0
    return {"pendientes": int(total)}


@solicitudes_router.get("")
async def listar(db: AsyncSession = Depends(get_db),
        _user=Depends(require_consultor_or_admin),
        estado: str | None = Query(default=None),
        skip: int = Query(default=0, ge=0), limit: int = Query(default=20, ge=1, le=200)):
    q = select(SolicitudRegistroTable)
    if estado:
        q = q.where(SolicitudRegistroTable.estado == estado)
    total = int(await db.scalar(select(func.count()).select_from(q.subquery())) or 0)
    rows = (await db.execute(q.order_by(SolicitudRegistroTable.created_at.desc()).offset(skip).limit(limit))).scalars().all()
    return {"total": total, "solicitudes": [_sol_dict(r) for r in rows]}


class AprobarDTO(BaseModel):
    email_override: str | None = None


@solicitudes_router.post("/{solicitud_id}/aprobar")
async def aprobar(solicitud_id: str, dto: AprobarDTO, db: AsyncSession = Depends(get_db),
        admin=Depends(require_admin)):
    sol = await db.get(SolicitudRegistroTable, solicitud_id)
    if not sol:
        raise HTTPException(status_code=404, detail="Solicitud no encontrada")
    if sol.estado != "pendiente":
        raise HTTPException(status_code=400, detail=f"La solicitud ya fue procesada (estado: {sol.estado})")
    email_destino = (dto.email_override or sol.email).lower().strip()
    if await db.scalar(select(func.count()).select_from(UserTable).where(UserTable.email == email_destino)):
        raise HTTPException(status_code=400,
            detail=f"El correo {email_destino} ya está registrado. Usa email_override para cambiarlo.")
    # Egresado por documento ya vinculado a cuenta
    existing = (await db.execute(select(EgresadoTable).where(
        EgresadoTable.tipo_documento == sol.tipo_documento,
        EgresadoTable.numero_documento == sol.numero_documento))).scalars().all()
    if any(e.user_id for e in existing):
        raise HTTPException(status_code=409,
            detail="Este documento ya tiene una cuenta registrada en la plataforma.")
    alphabet = string.ascii_letters + string.digits
    password_temporal = "".join(secrets.choice(alphabet) for _ in range(12))
    import uuid
    nuevo_usuario = UserTable(id=str(uuid.uuid4()), email=email_destino,
        password_hash=hash_password(password_temporal), rol="egresado",
        is_active=True, is_verified=True, must_change_password=True)
    db.add(nuevo_usuario)
    await db.flush()
    try:
        if existing:
            eg = max(existing, key=lambda e: e.created_at or datetime.min.replace(tzinfo=timezone.utc))
            eg.user_id = nuevo_usuario.id
            eg.email = email_destino
            eg.nombre = sol.nombre
            eg.apellido = sol.apellido
            egresado_id = eg.id
        else:
            eg = EgresadoTable(id=str(uuid.uuid4()), user_id=nuevo_usuario.id,
                email=email_destino, nombre=sol.nombre, apellido=sol.apellido,
                tipo_documento=sol.tipo_documento, numero_documento=sol.numero_documento)
            db.add(eg)
            egresado_id = eg.id
    except Exception as e:
        await db.rollback()
        logger.error(f"Error al vincular perfil: {e}")
        raise HTTPException(status_code=400, detail="Error al vincular perfil")
    sol.estado = "aprobado"
    sol.revisado_por = admin.email
    sol.revisado_at = datetime.now(timezone.utc)
    await db.commit()
    logger.info(f"Solicitud {solicitud_id} aprobada -> usuario {nuevo_usuario.id} (clave temporal generada; envío email pendiente de SMTP)")
    return {"mensaje": f"Aprobado. Credenciales generadas para {email_destino}.",
        "usuario_id": nuevo_usuario.id, "egresado_id": egresado_id}


class RechazarDTO(BaseModel):
    motivo: str


@solicitudes_router.post("/{solicitud_id}/rechazar")
async def rechazar(solicitud_id: str, dto: RechazarDTO, db: AsyncSession = Depends(get_db),
        admin=Depends(require_admin)):
    sol = await db.get(SolicitudRegistroTable, solicitud_id)
    if not sol:
        raise HTTPException(status_code=404, detail="Solicitud no encontrada")
    if sol.estado != "pendiente":
        raise HTTPException(status_code=400, detail=f"La solicitud ya fue procesada (estado: {sol.estado})")
    sol.estado = "rechazado"
    sol.motivo_rechazo = dto.motivo
    sol.revisado_por = admin.email
    sol.revisado_at = datetime.now(timezone.utc)
    await db.commit()
    return {"mensaje": "Solicitud rechazada."}


@solicitudes_router.delete("/{solicitud_id}")
async def eliminar(solicitud_id: str, db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin)):
    sol = await db.get(SolicitudRegistroTable, solicitud_id)
    if not sol:
        raise HTTPException(status_code=404, detail="Solicitud no encontrada")
    await db.delete(sol)
    await db.commit()
    return {"mensaje": "Solicitud eliminada."}


class SolicitarDTO(BaseModel):
    tipo_documento: str = "CC"
    numero_documento: str
    nombre: str
    apellido: str
    email: EmailStr
    celular: str | None = None
    datos_adicionales: dict | None = None


@public_router.post("/solicitar-registro", status_code=201)
async def solicitar(dto: SolicitarDTO, db: AsyncSession = Depends(get_db)):
    import uuid
    if await db.scalar(select(func.count()).select_from(UserTable).where(
            UserTable.email == dto.email.lower())):
        raise HTTPException(status_code=400, detail="El correo ya está registrado.")
    row = SolicitudRegistroTable(id=str(uuid.uuid4()), tipo_documento=dto.tipo_documento,
        numero_documento=dto.numero_documento, nombre=dto.nombre, apellido=dto.apellido,
        email=dto.email.lower(), celular=dto.celular,
        datos_adicionales=dto.datos_adicionales or {}, estado="pendiente")
    db.add(row)
    try:
        await db.commit()
    except Exception:
        await db.rollback()
        raise HTTPException(status_code=400, detail="Ya existe una solicitud para ese documento.")
    return {"mensaje": "Tu solicitud fue enviada correctamente.", "solicitud_id": row.id}


@users_router.get("")
async def listar_usuarios(db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin),
        page: int = Query(default=1, ge=1), page_size: int = Query(default=20, ge=1, le=200),
        rol: str | None = Query(default=None)):
    q = select(UserTable)
    if rol:
        q = q.where(UserTable.rol == rol)
    total = int(await db.scalar(select(func.count()).select_from(q.subquery())) or 0)
    rows = (await db.execute(q.order_by(UserTable.created_at.desc()).offset((page - 1) * page_size).limit(page_size))).scalars().all()
    return {"total": total, "page": page, "page_size": page_size,
        "usuarios": [{"id": r.id, "email": r.email, "rol": r.rol,
            "is_active": r.is_active, "is_verified": r.is_verified,
            "created_at": r.created_at.isoformat() if r.created_at else None,
            "last_login": r.last_login.isoformat() if r.last_login else None} for r in rows]}
