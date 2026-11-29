"""
Auditoría y comunicaciones – SSOT Postgres S1 (Fase 6C políglota).

Rutas exactas que espera el gateway/frontend hex:
  GET/DELETE /api/v1/admin/logs , GET /api/v1/admin/logs/exportar-excel
Core extra: contact-logs, audits, notificaciones, quejas.
"""
import csv
import io
import logging
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.database.postgres import get_db
from app.infrastructure.http.dependencies import get_current_user, require_admin
from app.infrastructure.http.auth_helpers import is_admin
from app.infrastructure.adapters.persistence.postgres.auditoria_repo import (
    PostgresAuditLogRepository, PostgresContactLogRepository,
    PostgresConvocatoriaAuditRepository, PostgresCampoDinamicoAuditRepository,
    PostgresNotificacionRepository, PostgresQuejaRepository,
)
from app.domain.entities.auditoria import (
    AuditLog, ContactLog, ConvocatoriaAudit, CampoDinamicoAudit,
    Notificacion, Queja,
)

logger = logging.getLogger(__name__)

logs_router = APIRouter(prefix="/api/v1/admin/logs", tags=["logs"])
core_router = APIRouter(prefix="/api/v1/core", tags=["auditoria"])
quejas_public = APIRouter(prefix="/api/v1/quejas", tags=["quejas"])

ACTION_LABELS = {"create": "Crear", "update": "Actualizar", "delete": "Eliminar",
    "login": "Inicio de sesión", "logout": "Cierre de sesión",
    "security": "Seguridad", "admin_action": "Acción admin"}
ACTION_SEVERITY = {"create": "info", "update": "info", "delete": "warning",
    "login": "info", "logout": "info", "security": "critical", "admin_action": "warning"}


def _log_item(v: AuditLog) -> dict:
    details = v.details or {}
    return {"id": v.id, "action": v.action,
        "action_label": ACTION_LABELS.get(v.action, v.action),
        "severity": ACTION_SEVERITY.get(v.action, "info"),
        "timestamp": v.timestamp.isoformat() if v.timestamp else None,
        "description": details.get("description") or f"{v.action} en {v.target_collection or 'sistema'}",
        "user_email": v.user_email or "", "user_id": v.user_id,
        "ip_address": v.ip_address, "user_agent": details.get("user_agent"),
        "target_name": details.get("target_name"),
        "target_collection": v.target_collection, "target_label": v.target_collection or "sistema",
        "target_id": v.target_id, "details": details, "rewrites": None}


@logs_router.get("")
async def logs_list(db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin),
        page: int = Query(default=1, ge=1), page_size: int = Query(default=20, ge=1, le=200),
        action: str | None = Query(default=None), days: int | None = Query(default=None),
        q: str | None = Query(default=None)):
    repo = PostgresAuditLogRepository(db)
    items, total = await repo.list(action=action, days=days, q=q, page=page, page_size=page_size)
    import math
    return {"items": [_log_item(v) for v in items], "total": total,
        "page": page, "page_size": page_size, "pages": math.ceil(total / page_size) if page_size else 0}


@logs_router.delete("/{log_id}")
async def logs_delete(log_id: str, db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin)):
    repo = PostgresAuditLogRepository(db)
    if not await repo.delete(log_id):
        raise HTTPException(status_code=404, detail="Log no encontrado")
    return {"success": True}


@logs_router.get("/exportar-excel")
async def logs_export(db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin),
        action: str | None = Query(default=None), days: int | None = Query(default=None),
        q: str | None = Query(default=None)):
    # CSV compatible Excel (S1 no tiene openpyxl)
    repo = PostgresAuditLogRepository(db)
    items, _ = await repo.list(action=action, days=days, q=q, page=1, page_size=5000)
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["id", "timestamp", "action", "user_email", "ip", "target_collection", "target_id", "description"])
    for v in items:
        d = _log_item(v)
        w.writerow([d["id"], d["timestamp"], d["action"], d["user_email"],
            d["ip_address"], d["target_collection"], d["target_id"], d["description"]])
    buf.seek(0)
    return StreamingResponse(iter([buf.getvalue()]), media_type="application/vnd.ms-excel",
        headers={"Content-Disposition": "attachment; filename=audit_logs.csv"})


# ── Escritura genérica de auditoría (uso interno servicios) ──
class AuditCreateDTO(BaseModel):
    action: str
    user_id: str | None = None
    user_email: str | None = None
    ip_address: str | None = None
    target_collection: str | None = None
    target_id: str | None = None
    details: dict = Field(default_factory=dict)


@core_router.post("/auditoria/log", status_code=201)
async def audit_write(dto: AuditCreateDTO, db: AsyncSession = Depends(get_db),
        admin=Depends(require_admin)):
    repo = PostgresAuditLogRepository(db)
    saved = await repo.save(AuditLog(id=str(uuid.uuid4()), action=dto.action,
        user_id=dto.user_id, user_email=dto.user_email or admin.email, ip_address=dto.ip_address,
        target_collection=dto.target_collection, target_id=dto.target_id, details=dto.details))
    return {"success": True, "data": _log_item(saved)}


# ── Contact logs ──
class ContactCreateDTO(BaseModel):
    canal: str = Field(pattern="^(email|whatsapp)$")
    dato_contacto: str
    postulacion_id: str | None = None
    convocatoria_id: str | None = None
    empresa_id: str | None = None
    egresado_id: str | None = None
    ip_origen: str | None = None
    user_agent: str | None = None


@core_router.get("/contact-logs")
async def contact_list(db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin),
        empresa_id: str | None = Query(default=None),
        egresado_id: str | None = Query(default=None),
        page: int = Query(default=1, ge=1), page_size: int = Query(default=20, ge=1, le=200)):
    repo = PostgresContactLogRepository(db)
    items, total = await repo.list(empresa_id=empresa_id, egresado_id=egresado_id, page=page, page_size=page_size)
    return {"success": True, "data": [{"id": v.id, "canal": v.canal,
        "dato_contacto": v.dato_contacto, "postulacion_id": v.postulacion_id,
        "convocatoria_id": v.convocatoria_id, "empresa_id": v.empresa_id,
        "egresado_id": v.egresado_id,
        "iniciado_en": v.iniciado_en.isoformat() if v.iniciado_en else None} for v in items],
        "total": total}


@core_router.post("/contact-logs", status_code=201)
async def contact_create(dto: ContactCreateDTO, db: AsyncSession = Depends(get_db),
        user=Depends(get_current_user)):
    repo = PostgresContactLogRepository(db)
    saved = await repo.save(ContactLog(id=str(uuid.uuid4()), canal=dto.canal,
        dato_contacto=dto.dato_contacto, postulacion_id=dto.postulacion_id,
        convocatoria_id=dto.convocatoria_id, empresa_id=dto.empresa_id,
        egresado_id=dto.egresado_id, ip_origen=dto.ip_origen, user_agent=dto.user_agent))
    return {"success": True, "data": {"id": saved.id}}


# ── Audits por recurso ──
@core_router.get("/convocatoria-audits")
async def conv_audits(db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin),
        convocatoria_id: str = Query(...)):
    repo = PostgresConvocatoriaAuditRepository(db)
    rows = await repo.list_by_convocatoria(convocatoria_id)
    return {"success": True, "data": [{"id": r.id, "accion": r.accion,
        "usuario_email": r.usuario_email,
        "timestamp": r.timestamp.isoformat() if r.timestamp else None,
        "nivel_riesgo": r.nivel_riesgo, "motivo": r.motivo} for r in rows]}


@core_router.get("/campo-dinamico-audits")
async def campo_audits(db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin),
        tipo: str | None = Query(default=None),
        page: int = Query(default=1, ge=1), page_size: int = Query(default=20, ge=1, le=200)):
    repo = PostgresCampoDinamicoAuditRepository(db)
    rows, total = await repo.list(tipo=tipo, page=page, page_size=page_size)
    return {"success": True, "data": [{"id": r.id, "tipo_elemento": r.tipo_elemento,
        "elemento_nombre": r.elemento_nombre, "accion": r.accion,
        "usuario_email": r.usuario_email,
        "timestamp": r.timestamp.isoformat() if r.timestamp else None} for r in rows],
        "total": total}


# ── Notificaciones ──
class NotifCreateDTO(BaseModel):
    titulo: str = Field(min_length=1, max_length=200)
    mensaje: str
    tipo: str = "info"
    destinatario_email: str | None = None
    destinatario_rol: str | None = None
    metadata: dict = Field(default_factory=dict)


@core_router.get("/notificaciones")
async def notif_list(db: AsyncSession = Depends(get_db),
        user=Depends(get_current_user),
        email: str | None = Query(default=None),
        solo_no_leidas: bool = Query(default=False),
        page: int = Query(default=1, ge=1), page_size: int = Query(default=20, ge=1, le=200)):
    if not is_admin(user):
        email = user.email
    repo = PostgresNotificacionRepository(db)
    rows, total = await repo.list(email=email, solo_no_leidas=solo_no_leidas, page=page, page_size=page_size)
    return {"success": True, "data": [{"id": r.id, "tipo": r.tipo, "titulo": r.titulo,
        "mensaje": r.mensaje, "leida": r.leida,
        "created_at": r.created_at.isoformat() if r.created_at else None} for r in rows],
        "total": total}


@core_router.post("/notificaciones", status_code=201)
async def notif_create(dto: NotifCreateDTO, db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin)):
    repo = PostgresNotificacionRepository(db)
    saved = await repo.save(Notificacion(id=str(uuid.uuid4()), titulo=dto.titulo,
        mensaje=dto.mensaje, tipo=dto.tipo, destinatario_email=dto.destinatario_email,
        destinatario_rol=dto.destinatario_rol, metadata=dto.metadata))
    return {"success": True, "data": {"id": saved.id}}


@core_router.patch("/notificaciones/{notif_id}/leida")
async def notif_leida(notif_id: str, db: AsyncSession = Depends(get_db),
        user=Depends(get_current_user)):
    repo = PostgresNotificacionRepository(db)
    row = await repo.marcar_leida(notif_id)
    if not row:
        raise HTTPException(status_code=404, detail="Notificación no encontrada")
    return {"success": True}


# ── Quejas ──
class QuejaCreateDTO(BaseModel):
    nombre: str
    email: str
    asunto: str
    mensaje: str


@quejas_public.post("", status_code=201)
async def queja_create(dto: QuejaCreateDTO, db: AsyncSession = Depends(get_db)):
    repo = PostgresQuejaRepository(db)
    saved = await repo.save(Queja(id=str(uuid.uuid4()), nombre=dto.nombre,
        email=dto.email, asunto=dto.asunto, mensaje=dto.mensaje))
    return {"success": True, "data": {"id": saved.id}}


@core_router.get("/quejas")
async def queja_list(db: AsyncSession = Depends(get_db),
        _admin=Depends(require_admin),
        estado: str | None = Query(default=None),
        page: int = Query(default=1, ge=1), page_size: int = Query(default=20, ge=1, le=200)):
    repo = PostgresQuejaRepository(db)
    rows, total = await repo.list(estado=estado, page=page, page_size=page_size)
    return {"success": True, "data": [{"id": r.id, "nombre": r.nombre, "email": r.email,
        "asunto": r.asunto, "mensaje": r.mensaje, "estado": r.estado,
        "created_at": r.created_at.isoformat() if r.created_at else None} for r in rows],
        "total": total}


@core_router.patch("/quejas/{queja_id}/estado")
async def queja_estado(queja_id: str, estado: str = Query(...),
        db: AsyncSession = Depends(get_db),
        admin=Depends(require_admin),
        atendida_por: str | None = Query(default=None)):
    if estado not in ("pendiente", "atendida", "cerrada"):
        raise HTTPException(status_code=422, detail="Estado inválido")
    repo = PostgresQuejaRepository(db)
    row = await repo.cambiar_estado(queja_id, estado, atendida_por or admin.email)
    if not row:
        raise HTTPException(status_code=404, detail="Queja no encontrada")
    return {"success": True}
