"""
Callback S3 → S1: S3 analiza y notifica a S1 via PATCH /convocatorias/{id}/analisis
Hexagonal: adapter http delega a repositorio, no conoce detalles IA.
"""
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.database.postgres import get_db
from app.infrastructure.adapters.persistence.dual_write.convocatoria_dual import DualWriteConvocatoriaRepository
from app.infrastructure.http.dependencies import require_service_token

router = APIRouter(prefix="/api/v1/core/convocatorias", tags=["analisis-callback"])


class AnalisisCallbackDTO(BaseModel):
    analisis: dict
    nivel_riesgo: str  # ninguno|bajo|medio|alto
    requiere_revision: bool = False
    analizado_por: Optional[str] = "s3-insight"


@router.patch("/{convocatoria_id}/analisis", summary="S3 callback – actualiza análisis IA (interno, requiere X-Service-Token)")
async def callback_analisis(
    convocatoria_id: str,
    dto: AnalisisCallbackDTO,
    db: AsyncSession = Depends(get_db),
    _svc: bool = Depends(require_service_token),
):
    repo = DualWriteConvocatoriaRepository(db)
    conv = await repo.find_by_id(convocatoria_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Convocatoria no encontrada")
    await repo.update_analisis(convocatoria_id, dto.analisis, dto.nivel_riesgo, dto.requiere_revision)
    return {"success": True, "data": {"id": convocatoria_id, "nivel_riesgo": dto.nivel_riesgo, "requiere_revision": dto.requiere_revision}, "message": f"Análisis actualizado por {dto.analizado_por}"}


@router.get("/{convocatoria_id}/analisis", summary="Obtener análisis IA de convocatoria")
async def get_analisis(convocatoria_id: str, db: AsyncSession = Depends(get_db)):
    repo = DualWriteConvocatoriaRepository(db)
    conv = await repo.find_by_id(convocatoria_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Convocatoria no encontrada")
    return {
        "success": True,
        "data": {
            "id": conv.id,
            "nivel_riesgo_global": conv.nivel_riesgo_global,
            "requiere_revision_manual": conv.requiere_revision_manual,
            "analisis_resultado": conv.analisis_resultado,
        },
    }
