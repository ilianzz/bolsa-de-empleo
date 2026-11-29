from typing import Optional

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.entities.convocatoria import Convocatoria
from app.application.ports.out.convocatoria_repository import ConvocatoriaRepository
from app.infrastructure.adapters.persistence.postgres.models import ConvocatoriaTable


def _to_entity(row: ConvocatoriaTable) -> Convocatoria:
    from libs.shared.enums import EstadoConvocatoria, ModalidadTrabajo, TipoContrato

    return Convocatoria(
        id=row.id,
        empresa_id=row.empresa_id,
        titulo=row.titulo,
        descripcion=row.descripcion,
        requisitos=row.requisitos or "",
        funciones=row.funciones or "",
        salario_min=row.salario_min,
        salario_max=row.salario_max,
        modalidad=ModalidadTrabajo(row.modalidad),
        tipo_contrato=TipoContrato(row.tipo_contrato),
        ubicacion=row.ubicacion,
        vacantes=row.vacantes,
        categorias_ids=row.categorias_ids or [],
        estado=EstadoConvocatoria(row.estado),
        fecha_cierre=row.fecha_cierre,
        fecha_publicacion=row.fecha_publicacion,
        nivel_riesgo_global=row.nivel_riesgo_global,
        requiere_revision_manual=row.requiere_revision_manual,
        analisis_resultado=row.analisis_resultado,
        total_postulaciones=row.total_postulaciones,
        is_deleted=row.is_deleted,
        created_at=row.created_at,
    )


class PostgresConvocatoriaRepository(ConvocatoriaRepository):
    def __init__(self, db: AsyncSession):
        self.db = db

    async def find_by_id(self, convocatoria_id: str) -> Optional[Convocatoria]:
        res = await self.db.get(ConvocatoriaTable, convocatoria_id)
        return _to_entity(res) if res else None

    async def find_by_empresa(self, empresa_id: str, page: int = 1, page_size: int = 10) -> tuple[list[Convocatoria], int]:
        q = select(ConvocatoriaTable).where(ConvocatoriaTable.empresa_id == empresa_id, ConvocatoriaTable.is_deleted == False)  # noqa: E712
        total = await self.db.scalar(select(func.count()).select_from(q.subquery())) or 0
        rows = (await self.db.execute(q.offset((page - 1) * page_size).limit(page_size))).scalars().all()
        return [_to_entity(r) for r in rows], int(total)

    async def find_aprobadas(self, filtros: dict, page: int = 1, page_size: int = 10) -> tuple[list[Convocatoria], int]:
        from libs.shared.enums import EstadoConvocatoria

        q = select(ConvocatoriaTable).where(
            ConvocatoriaTable.estado == EstadoConvocatoria.APROBADA.value,
            ConvocatoriaTable.is_deleted == False,  # noqa: E712
        )
        if filtros.get("ubicacion"):
            q = q.where(ConvocatoriaTable.ubicacion.ilike(f"%{filtros['ubicacion']}%"))
        if filtros.get("modalidad"):
            q = q.where(ConvocatoriaTable.modalidad == filtros["modalidad"])
        total = await self.db.scalar(select(func.count()).select_from(q.subquery())) or 0
        rows = (await self.db.execute(q.order_by(ConvocatoriaTable.created_at.desc()).offset((page - 1) * page_size).limit(page_size))).scalars().all()
        return [_to_entity(r) for r in rows], int(total)

    async def save(self, convocatoria: Convocatoria) -> Convocatoria:
        row = await self.db.get(ConvocatoriaTable, convocatoria.id)
        data = {
            "id": convocatoria.id,
            "empresa_id": convocatoria.empresa_id,
            "titulo": convocatoria.titulo,
            "descripcion": convocatoria.descripcion,
            "requisitos": convocatoria.requisitos,
            "funciones": convocatoria.funciones,
            "salario_min": convocatoria.salario_min,
            "salario_max": convocatoria.salario_max,
            "modalidad": convocatoria.modalidad.value,
            "tipo_contrato": convocatoria.tipo_contrato.value,
            "ubicacion": convocatoria.ubicacion,
            "vacantes": convocatoria.vacantes,
            "categorias_ids": convocatoria.categorias_ids,
            "estado": convocatoria.estado.value,
            "fecha_cierre": convocatoria.fecha_cierre,
            "fecha_publicacion": convocatoria.fecha_publicacion,
            "nivel_riesgo_global": convocatoria.nivel_riesgo_global,
            "requiere_revision_manual": convocatoria.requiere_revision_manual,
            "analisis_resultado": convocatoria.analisis_resultado,
            "total_postulaciones": convocatoria.total_postulaciones,
            "is_deleted": convocatoria.is_deleted,
        }
        if row:
            for k, v in data.items():
                setattr(row, k, v)
        else:
            row = ConvocatoriaTable(**data)  # type: ignore[arg-type]
            self.db.add(row)
        await self.db.commit()
        await self.db.refresh(row)
        return _to_entity(row)

    async def delete(self, convocatoria_id: str) -> None:
        row = await self.db.get(ConvocatoriaTable, convocatoria_id)
        if row:
            row.is_deleted = True  # type: ignore[assignment]
            await self.db.commit()

    async def update_analisis(self, convocatoria_id: str, analisis: dict, nivel_riesgo: str, requiere_revision: bool) -> None:
        row = await self.db.get(ConvocatoriaTable, convocatoria_id)
        if row:
            row.analisis_resultado = analisis  # type: ignore[assignment]
            row.nivel_riesgo_global = nivel_riesgo  # type: ignore[assignment]
            row.requiere_revision_manual = requiere_revision  # type: ignore[assignment]
            await self.db.commit()
