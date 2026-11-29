import logging
from datetime import datetime, timezone
from typing import Optional
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.entities.contrato import Contrato
from app.application.ports.out.contrato_repository import ContratoRepository
from app.infrastructure.adapters.persistence.postgres.models import ContratoTable, ContratoSequenceTable
from app.infrastructure.adapters.persistence.dual_write.mongo_mirror import get_mirror
from libs.shared.enums import EstadoContrato

logger = logging.getLogger(__name__)


def _to_entity(row: ContratoTable) -> Contrato:
    return Contrato(
        id=row.id, codigo_unico=row.codigo_unico, postulacion_id=row.postulacion_id,
        egresado_id=row.egresado_id, empresa_id=row.empresa_id, convocatoria_id=row.convocatoria_id,
        estado=EstadoContrato(row.estado), fecha_oferta=row.fecha_oferta,
        fecha_limite_respuesta=row.fecha_limite_respuesta, fecha_respuesta_egresado=row.fecha_respuesta_egresado,
        motivo_rechazo_egresado=row.motivo_rechazo_egresado, fecha_inicio=row.fecha_inicio, fecha_fin=row.fecha_fin,
        evaluacion=row.evaluacion,
    )


class DualWriteContratoRepository(ContratoRepository):
    def __init__(self, db: AsyncSession):
        self.db = db
        self.mirror = get_mirror()

    async def find_by_id(self, contrato_id: str) -> Optional[Contrato]:
        row = await self.db.get(ContratoTable, contrato_id)
        return _to_entity(row) if row else None

    async def find_by_egresado(self, egresado_id: str):
        q = select(ContratoTable).where(ContratoTable.egresado_id == egresado_id)
        rows = (await self.db.execute(q)).scalars().all()
        return [_to_entity(r) for r in rows]

    async def find_by_empresa(self, empresa_id: str, estado: Optional[EstadoContrato] = None):
        q = select(ContratoTable).where(ContratoTable.empresa_id == empresa_id)
        if estado:
            q = q.where(ContratoTable.estado == estado.value)
        rows = (await self.db.execute(q)).scalars().all()
        return [_to_entity(r) for r in rows]

    async def find_pendientes_vencidos(self):
        now = datetime.now(timezone.utc)
        q = select(ContratoTable).where(ContratoTable.estado == EstadoContrato.PENDIENTE.value, ContratoTable.fecha_limite_respuesta < now)
        rows = (await self.db.execute(q)).scalars().all()
        return [_to_entity(r) for r in rows]

    async def find_activos_vencidos(self):
        now = datetime.now(timezone.utc)
        q = select(ContratoTable).where(ContratoTable.estado == EstadoContrato.ACTIVO.value, ContratoTable.fecha_fin < now)
        rows = (await self.db.execute(q)).scalars().all()
        return [_to_entity(r) for r in rows]

    async def save(self, contrato: Contrato) -> Contrato:
        row = await self.db.get(ContratoTable, contrato.id)
        data = {
            "id": contrato.id, "codigo_unico": contrato.codigo_unico, "postulacion_id": contrato.postulacion_id,
            "egresado_id": contrato.egresado_id, "empresa_id": contrato.empresa_id, "convocatoria_id": contrato.convocatoria_id,
            "estado": contrato.estado.value, "fecha_oferta": contrato.fecha_oferta,
            "fecha_limite_respuesta": contrato.fecha_limite_respuesta, "fecha_respuesta_egresado": contrato.fecha_respuesta_egresado,
            "motivo_rechazo_egresado": contrato.motivo_rechazo_egresado, "fecha_inicio": contrato.fecha_inicio, "fecha_fin": contrato.fecha_fin,
            "evaluacion": contrato.evaluacion,
        }
        if row:
            for k, v in data.items():
                setattr(row, k, v)
        else:
            # Generar código si vacío
            if not contrato.codigo_unico:
                data["codigo_unico"] = await self.next_codigo_unico()
                contrato.codigo_unico = data["codigo_unico"]
            row = ContratoTable(**data)  # type: ignore
            self.db.add(row)
        await self.db.commit()
        await self.db.refresh(row)
        if self.mirror:
            await self.mirror.upsert("contratos", contrato.id, {**data, "_id": contrato.id})
        return _to_entity(row)

    async def next_codigo_unico(self) -> str:
        """Genera CTR-YYYY-NNNNN con lock pesimista SELECT FOR UPDATE."""
        year = datetime.now(timezone.utc).year
        # Transacción con lock
        seq = await self.db.get(ContratoSequenceTable, year)
        if not seq:
            seq = ContratoSequenceTable(year=year, last_number=0)  # type: ignore
            self.db.add(seq)
            await self.db.flush()
        # Lock FOR UPDATE (sqlalchemy)
        await self.db.execute(select(ContratoSequenceTable).where(ContratoSequenceTable.year == year).with_for_update())
        seq = await self.db.get(ContratoSequenceTable, year)  # recargar con lock
        seq.last_number += 1  # type: ignore
        await self.db.commit()
        await self.db.refresh(seq)
        return f"CTR-{year}-{seq.last_number:05d}"
