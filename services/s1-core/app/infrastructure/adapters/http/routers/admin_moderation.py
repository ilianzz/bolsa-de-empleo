from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.adapters.persistence.dual_write.mongo_mirror import get_mirror
from app.infrastructure.adapters.persistence.postgres.models import EmpresaTable, ConvocatoriaTable
from app.infrastructure.database.postgres import get_db
from app.infrastructure.http.dependencies import require_admin

router = APIRouter(tags=["admin-moderation"])


class ModerationAction(BaseModel):
    estado: str
    motivo_rechazo: str | None = None
    observaciones_admin: str | None = None


@router.put("/admin/empresas/{empresa_id}/accion")
async def moderate_company(
    empresa_id: str,
    payload: ModerationAction,
    db: AsyncSession = Depends(get_db),
    _admin=Depends(require_admin),
):
    estado = payload.estado.strip().lower()
    if estado not in {"aprobada", "rechazada"}:
        raise HTTPException(status_code=422, detail="estado debe ser aprobada o rechazada")
    motivo = (payload.motivo_rechazo or "").strip()
    if estado == "rechazada" and not motivo:
        raise HTTPException(status_code=422, detail="Se requiere motivo_rechazo para rechazar")

    company = await db.get(EmpresaTable, empresa_id)
    if not company or company.is_deleted:
        raise HTTPException(status_code=404, detail="Empresa no encontrada")
    if company.estado != "pendiente":
        raise HTTPException(status_code=409, detail="La solicitud de empresa ya fue procesada")

    company.estado = estado
    company.motivo_rechazo = motivo if estado == "rechazada" else None
    await db.commit()
    await db.refresh(company)
    mirror = get_mirror()
    if mirror:
        await mirror.upsert(
            "empresas",
            company.id,
            {"estado": company.estado, "motivo_rechazo": company.motivo_rechazo},
        )
    return {
        "message": "Solicitud de empresa actualizada",
        "id": company.id,
        "estado": company.estado,
    }


@router.put("/admin/convocatorias/{convocatoria_id}/accion")
async def moderate_opening(
    convocatoria_id: str,
    payload: ModerationAction,
    db: AsyncSession = Depends(get_db),
    _admin=Depends(require_admin),
):
    estado = payload.estado.strip().lower()
    if estado not in {"aprobada", "rechazada"}:
        raise HTTPException(status_code=422, detail="estado debe ser aprobada o rechazada")
    motivo = (payload.motivo_rechazo or "").strip()
    if estado == "rechazada" and not motivo:
        raise HTTPException(status_code=422, detail="Se requiere motivo_rechazo para rechazar")

    opening = await db.get(ConvocatoriaTable, convocatoria_id)
    if not opening or opening.is_deleted:
        raise HTTPException(status_code=404, detail="Convocatoria no encontrada")
    if opening.estado != "pendiente":
        raise HTTPException(status_code=409, detail="La convocatoria ya fue revisada")

    opening.estado = estado
    opening.motivo_rechazo = motivo if estado == "rechazada" else None
    opening.observaciones_admin = payload.observaciones_admin
    await db.commit()
    await db.refresh(opening)
    mirror = get_mirror()
    if mirror:
        await mirror.upsert(
            "convocatorias",
            opening.id,
            {
                "estado": opening.estado,
                "motivo_rechazo": opening.motivo_rechazo,
                "observaciones_admin": opening.observaciones_admin,
            },
        )
    return {
        "message": "Convocatoria revisada",
        "id": opening.id,
        "estado": opening.estado,
    }
