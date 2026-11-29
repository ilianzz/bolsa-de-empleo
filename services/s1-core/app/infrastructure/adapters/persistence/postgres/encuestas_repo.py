from typing import Optional

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.entities.encuestas import (
    EncuestaDefinicion, EncuestaRespuestaHistorico, EncuestaEstadoEgresado,
    EncuestaPertinencia, EncuestaEmpleador,
)
from app.application.ports.out.encuestas_repositories import (
    EncuestaDefinicionRepository, EncuestaRespuestaRepository, EncuestaEstadoRepository,
    EncuestaPertinenciaRepository, EncuestaEmpleadorRepository,
)
from app.infrastructure.adapters.persistence.postgres.models import (
    EncuestaDefinicionTable, EncuestaRespuestaHistoricoTable, EncuestaEstadoEgresadoTable,
    EncuestaPertinenciaTable, EncuestaEmpleadorTable,
)


def _to_def(r: EncuestaDefinicionTable) -> EncuestaDefinicion:
    return EncuestaDefinicion(id=r.id, nombre=r.nombre, rol_destino=r.rol_destino,
        descripcion=r.descripcion, pasos=r.pasos or [], campos=r.campos or [],
        secciones=r.secciones or [], activa=r.activa, version=r.version or 1,
        created_at=r.created_at, updated_at=r.updated_at)


def _to_hist(r: EncuestaRespuestaHistoricoTable) -> EncuestaRespuestaHistorico:
    return EncuestaRespuestaHistorico(id=r.id, encuesta_id=r.encuesta_id,
        respuesta_anonima=r.respuesta_anonima or {}, metadata=r.metadata_json or {},
        egresado_ref=r.egresado_ref, created_at=r.created_at)


def _to_estado(r: EncuestaEstadoEgresadoTable) -> EncuestaEstadoEgresado:
    return EncuestaEstadoEgresado(id=r.id, egresado_id=r.egresado_id, estados=r.estados or {})


def _to_pert(r: EncuestaPertinenciaTable) -> EncuestaPertinencia:
    return EncuestaPertinencia(id=r.id, egresado_id=r.egresado_id,
        satisfaccion_general=r.satisfaccion_general, nivel_pertinencia=r.nivel_pertinencia,
        competencias_mas_utilizadas=r.competencias_mas_utilizadas or [],
        competencias_faltantes=r.competencias_faltantes or [],
        sugerencias_mejora=r.sugerencias_mejora,
        interes_participacion_docente=r.interes_participacion_docente,
        interes_mentor=r.interes_mentor, interes_investigador=r.interes_investigador,
        campos_dinamicos=r.campos_dinamicos or {}, fecha_respuesta=r.fecha_respuesta)


def _to_empl(r: EncuestaEmpleadorTable) -> EncuestaEmpleador:
    return EncuestaEmpleador(id=r.id, empresa_id=r.empresa_id, egresado_id=r.egresado_id,
        contrato_id=r.contrato_id, desempeno_tecnico=r.desempeno_tecnico,
        competencias_blandas=r.competencias_blandas, etica_y_valores=r.etica_y_valores,
        capacidad_aprendizaje=r.capacidad_aprendizaje,
        satisfaccion_con_el_egresado=r.satisfaccion_con_el_egresado,
        volveria_a_contratar=r.volveria_a_contratar,
        campos_dinamicos=r.campos_dinamicos or {}, fecha_respuesta=r.fecha_respuesta)


class PostgresEncuestaDefinicionRepository(EncuestaDefinicionRepository):
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list(self, rol_destino: str | None = None, solo_activas: bool = False) -> list[EncuestaDefinicion]:
        q = select(EncuestaDefinicionTable).order_by(EncuestaDefinicionTable.created_at)
        if rol_destino:
            q = q.where(EncuestaDefinicionTable.rol_destino == rol_destino)
        if solo_activas:
            q = q.where(EncuestaDefinicionTable.activa == True)  # noqa: E712
        return [_to_def(r) for r in (await self.db.execute(q)).scalars().all()]

    async def find_by_id(self, encuesta_id: str) -> Optional[EncuestaDefinicion]:
        row = await self.db.get(EncuestaDefinicionTable, encuesta_id)
        return _to_def(row) if row else None

    async def save(self, definicion: EncuestaDefinicion) -> EncuestaDefinicion:
        row = await self.db.get(EncuestaDefinicionTable, definicion.id)
        if row is None:
            row = EncuestaDefinicionTable(id=definicion.id)
            self.db.add(row)
        row.nombre, row.rol_destino, row.descripcion = definicion.nombre, definicion.rol_destino, definicion.descripcion
        row.pasos, row.campos, row.secciones = definicion.pasos, definicion.campos, definicion.secciones
        row.activa, row.version = definicion.activa, definicion.version
        await self.db.commit()
        await self.db.refresh(row)
        return _to_def(row)

    async def delete(self, encuesta_id: str) -> bool:
        row = await self.db.get(EncuestaDefinicionTable, encuesta_id)
        if row is None:
            return False
        await self.db.delete(row)
        await self.db.commit()
        return True


class PostgresEncuestaRespuestaRepository(EncuestaRespuestaRepository):
    def __init__(self, db: AsyncSession):
        self.db = db

    async def save(self, respuesta: EncuestaRespuestaHistorico) -> EncuestaRespuestaHistorico:
        row = EncuestaRespuestaHistoricoTable(id=respuesta.id, encuesta_id=respuesta.encuesta_id,
            egresado_ref=respuesta.egresado_ref, respuesta_anonima=respuesta.respuesta_anonima,
            metadata_json=respuesta.metadata)
        self.db.add(row)
        await self.db.commit()
        await self.db.refresh(row)
        return _to_hist(row)

    async def list_by_encuesta(self, encuesta_id: str, limit: int = 200) -> list[EncuestaRespuestaHistorico]:
        q = select(EncuestaRespuestaHistoricoTable).where(
            EncuestaRespuestaHistoricoTable.encuesta_id == encuesta_id
        ).order_by(EncuestaRespuestaHistoricoTable.created_at.desc()).limit(limit)
        return [_to_hist(r) for r in (await self.db.execute(q)).scalars().all()]

    async def count_by_encuesta(self, encuesta_id: str) -> int:
        q = select(func.count()).select_from(EncuestaRespuestaHistoricoTable).where(
            EncuestaRespuestaHistoricoTable.encuesta_id == encuesta_id)
        return int(await self.db.scalar(q) or 0)


class PostgresEncuestaEstadoRepository(EncuestaEstadoRepository):
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_by_egresado(self, egresado_id: str) -> Optional[EncuestaEstadoEgresado]:
        q = select(EncuestaEstadoEgresadoTable).where(EncuestaEstadoEgresadoTable.egresado_id == egresado_id)
        row = (await self.db.execute(q)).scalars().first()
        return _to_estado(row) if row else None

    async def marcar_respondida(self, egresado_id: str, encuesta_id: str) -> EncuestaEstadoEgresado:
        import uuid
        row = (await self.db.execute(select(EncuestaEstadoEgresadoTable).where(
            EncuestaEstadoEgresadoTable.egresado_id == egresado_id))).scalars().first()
        if row is None:
            row = EncuestaEstadoEgresadoTable(id=str(uuid.uuid4()), egresado_id=egresado_id, estados={})
            self.db.add(row)
        estados = dict(row.estados or {})
        estados[encuesta_id] = True
        row.estados = estados
        # flag JSON mutation for SQLAlchemy
        from sqlalchemy.orm.attributes import flag_modified
        flag_modified(row, "estados")
        await self.db.commit()
        await self.db.refresh(row)
        return _to_estado(row)


class PostgresEncuestaPertinenciaRepository(EncuestaPertinenciaRepository):
    def __init__(self, db: AsyncSession):
        self.db = db

    async def save(self, respuesta: EncuestaPertinencia) -> EncuestaPertinencia:
        row = EncuestaPertinenciaTable(
            id=respuesta.id, egresado_id=respuesta.egresado_id,
            satisfaccion_general=respuesta.satisfaccion_general,
            nivel_pertinencia=respuesta.nivel_pertinencia,
            competencias_mas_utilizadas=respuesta.competencias_mas_utilizadas,
            competencias_faltantes=respuesta.competencias_faltantes,
            sugerencias_mejora=respuesta.sugerencias_mejora,
            interes_participacion_docente=respuesta.interes_participacion_docente,
            interes_mentor=respuesta.interes_mentor,
            interes_investigador=respuesta.interes_investigador,
            campos_dinamicos=respuesta.campos_dinamicos,
            fecha_respuesta=respuesta.fecha_respuesta)
        self.db.add(row)
        await self.db.commit()
        await self.db.refresh(row)
        return _to_pert(row)

    async def list_recent(self, limit: int = 200) -> list[EncuestaPertinencia]:
        q = select(EncuestaPertinenciaTable).order_by(
            EncuestaPertinenciaTable.fecha_respuesta.desc()).limit(limit)
        return [_to_pert(r) for r in (await self.db.execute(q)).scalars().all()]

    async def promedios(self) -> dict:
        q = select(func.avg(EncuestaPertinenciaTable.satisfaccion_general),
            func.avg(EncuestaPertinenciaTable.nivel_pertinencia),
            func.count()).select_from(EncuestaPertinenciaTable)
        row = (await self.db.execute(q)).one()
        return {"satisfaccion_promedio": float(row[0]) if row[0] is not None else None,
            "pertinencia_promedio": float(row[1]) if row[1] is not None else None,
            "total": int(row[2] or 0)}


class PostgresEncuestaEmpleadorRepository(EncuestaEmpleadorRepository):
    def __init__(self, db: AsyncSession):
        self.db = db

    async def save(self, respuesta: EncuestaEmpleador) -> EncuestaEmpleador:
        row = EncuestaEmpleadorTable(
            id=respuesta.id, empresa_id=respuesta.empresa_id, egresado_id=respuesta.egresado_id,
            contrato_id=respuesta.contrato_id, desempeno_tecnico=respuesta.desempeno_tecnico,
            competencias_blandas=respuesta.competencias_blandas, etica_y_valores=respuesta.etica_y_valores,
            capacidad_aprendizaje=respuesta.capacidad_aprendizaje,
            satisfaccion_con_el_egresado=respuesta.satisfaccion_con_el_egresado,
            volveria_a_contratar=respuesta.volveria_a_contratar,
            campos_dinamicos=respuesta.campos_dinamicos, fecha_respuesta=respuesta.fecha_respuesta)
        self.db.add(row)
        await self.db.commit()
        await self.db.refresh(row)
        return _to_empl(row)

    async def list_recent(self, limit: int = 200) -> list[EncuestaEmpleador]:
        q = select(EncuestaEmpleadorTable).order_by(
            EncuestaEmpleadorTable.fecha_respuesta.desc()).limit(limit)
        return [_to_empl(r) for r in (await self.db.execute(q)).scalars().all()]

    async def promedios(self) -> dict:
        q = select(func.avg(EncuestaEmpleadorTable.desempeno_tecnico),
            func.avg(EncuestaEmpleadorTable.competencias_blandas),
            func.avg(EncuestaEmpleadorTable.etica_y_valores),
            func.avg(EncuestaEmpleadorTable.capacidad_aprendizaje),
            func.avg(EncuestaEmpleadorTable.satisfaccion_con_el_egresado),
            func.count()).select_from(EncuestaEmpleadorTable)
        row = (await self.db.execute(q)).one()
        vals = [float(v) if v is not None else None for v in row[:5]]
        return {"desempeno_promedio": vals[0], "blandas_promedio": vals[1],
            "etica_promedio": vals[2], "aprendizaje_promedio": vals[3],
            "satisfaccion_promedio": vals[4], "total": int(row[5] or 0)}
