"""
Convocatoria Dual-Write Repository – Fase 4
Postgres primario, Mongo mirror (fire-and-forget)
+ Outbox pattern para evento convocatoria.creada → RabbitMQ
"""
import logging
from typing import Optional
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.entities.convocatoria import Convocatoria
from app.application.ports.out.convocatoria_repository import ConvocatoriaRepository
from app.infrastructure.adapters.persistence.postgres.models import ConvocatoriaTable, OutboxTable
from app.infrastructure.adapters.persistence.dual_write.mongo_mirror import get_mirror

logger = logging.getLogger(__name__)


def _to_entity(row: ConvocatoriaTable) -> Convocatoria:
    from libs.shared.enums import EstadoConvocatoria, ModalidadTrabajo, TipoContrato
    return Convocatoria(
        id=row.id, empresa_id=row.empresa_id, titulo=row.titulo,
        descripcion=row.descripcion, requisitos=row.requisitos or "", funciones=row.funciones or "",
        salario_min=row.salario_min, salario_max=row.salario_max,
        modalidad=ModalidadTrabajo(row.modalidad), tipo_contrato=TipoContrato(row.tipo_contrato),
        ubicacion=row.ubicacion, vacantes=row.vacantes, categorias_ids=row.categorias_ids or [],
        estado=EstadoConvocatoria(row.estado), fecha_cierre=row.fecha_cierre,
        fecha_publicacion=row.fecha_publicacion, nivel_riesgo_global=row.nivel_riesgo_global,
        requiere_revision_manual=row.requiere_revision_manual, analisis_resultado=row.analisis_resultado,
        total_postulaciones=row.total_postulaciones, is_deleted=row.is_deleted, created_at=row.created_at,
    )


class DualWriteConvocatoriaRepository(ConvocatoriaRepository):
    def __init__(self, db: AsyncSession):
        self.db = db
        self.mirror = get_mirror()

    async def find_by_id(self, convocatoria_id: str) -> Optional[Convocatoria]:
        # Primario Postgres
        row = await self.db.get(ConvocatoriaTable, convocatoria_id)
        if row:
            return _to_entity(row)
        # Fallback: si Postgres no tiene (pre-migración), intentar Mongo mirror
        return None

    async def find_by_empresa(self, empresa_id: str, page=1, page_size=10):
        q = select(ConvocatoriaTable).where(ConvocatoriaTable.empresa_id == empresa_id, ConvocatoriaTable.is_deleted == False)  # noqa
        total = await self.db.scalar(select(func.count()).select_from(q.subquery())) or 0
        rows = (await self.db.execute(q.offset((page-1)*page_size).limit(page_size))).scalars().all()
        return [_to_entity(r) for r in rows], int(total)

    async def find_aprobadas(self, filtros: dict, page=1, page_size=10):
        from libs.shared.enums import EstadoConvocatoria
        q = select(ConvocatoriaTable).where(ConvocatoriaTable.estado == EstadoConvocatoria.APROBADA.value, ConvocatoriaTable.is_deleted == False)  # noqa
        if filtros.get("ubicacion"):
            q = q.where(ConvocatoriaTable.ubicacion.ilike(f"%{filtros['ubicacion']}%"))
        if filtros.get("modalidad"):
            q = q.where(ConvocatoriaTable.modalidad == filtros["modalidad"])
        total = await self.db.scalar(select(func.count()).select_from(q.subquery())) or 0
        rows = (await self.db.execute(q.order_by(ConvocatoriaTable.created_at.desc()).offset((page-1)*page_size).limit(page_size))).scalars().all()
        return [_to_entity(r) for r in rows], int(total)

    async def save(self, convocatoria: Convocatoria) -> Convocatoria:
        row = await self.db.get(ConvocatoriaTable, convocatoria.id)
        is_new = row is None
        data = {
            "id": convocatoria.id, "empresa_id": convocatoria.empresa_id, "titulo": convocatoria.titulo,
            "descripcion": convocatoria.descripcion, "requisitos": convocatoria.requisitos, "funciones": convocatoria.funciones,
            "salario_min": convocatoria.salario_min, "salario_max": convocatoria.salario_max,
            "modalidad": convocatoria.modalidad.value, "tipo_contrato": convocatoria.tipo_contrato.value,
            "ubicacion": convocatoria.ubicacion, "vacantes": convocatoria.vacantes,
            "categorias_ids": convocatoria.categorias_ids, "estado": convocatoria.estado.value,
            "fecha_cierre": convocatoria.fecha_cierre, "fecha_publicacion": convocatoria.fecha_publicacion,
            "nivel_riesgo_global": convocatoria.nivel_riesgo_global,
            "requiere_revision_manual": convocatoria.requiere_revision_manual,
            "analisis_resultado": convocatoria.analisis_resultado,
            "total_postulaciones": convocatoria.total_postulaciones, "is_deleted": convocatoria.is_deleted,
        }
        if row:
            for k, v in data.items():
                setattr(row, k, v)
        else:
            row = ConvocatoriaTable(**data)  # type: ignore
            self.db.add(row)
        if is_new:
            self.db.add(OutboxTable(
                event_type="convocatoria.creada",
                aggregate_type="convocatoria",
                aggregate_id=convocatoria.id,
                payload={
                    "convocatoria_id": convocatoria.id,
                    "empresa_id": convocatoria.empresa_id,
                    "titulo": convocatoria.titulo,
                    "descripcion": convocatoria.descripcion,
                    "requisitos": convocatoria.requisitos,
                    "funciones": convocatoria.funciones,
                    "modalidad": convocatoria.modalidad.value,
                    "ubicacion": convocatoria.ubicacion,
                },
            ))
        await self.db.commit()
        await self.db.refresh(row)
        entity = _to_entity(row)

        # Mirror Mongo fire-and-forget
        if self.mirror:
            mongo_doc = {**data, "_id": convocatoria.id, "is_deleted": convocatoria.is_deleted}
            await self.mirror.upsert("convocatorias", convocatoria.id, mongo_doc)
        return entity

    async def delete(self, convocatoria_id: str):
        row = await self.db.get(ConvocatoriaTable, convocatoria_id)
        if row:
            row.is_deleted = True  # type: ignore
            await self.db.commit()
        if self.mirror:
            await self.mirror.upsert("convocatorias", convocatoria_id, {"is_deleted": True})

    async def update_analisis(self, convocatoria_id: str, analisis: dict, nivel_riesgo: str, requiere_revision: bool):
        row = await self.db.get(ConvocatoriaTable, convocatoria_id)
        if row:
            row.analisis_resultado = analisis  # type: ignore
            row.nivel_riesgo_global = nivel_riesgo  # type: ignore
            row.requiere_revision_manual = requiere_revision  # type: ignore
            await self.db.commit()
        if self.mirror:
            await self.mirror.upsert("convocatorias", convocatoria_id, {"analisis_resultado": analisis, "nivel_riesgo_global": nivel_riesgo, "requiere_revision_manual": requiere_revision})
