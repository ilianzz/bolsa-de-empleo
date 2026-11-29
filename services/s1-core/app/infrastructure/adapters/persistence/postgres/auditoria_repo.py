from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import select, func, or_
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.entities.auditoria import (
    AuditLog, ContactLog, ConvocatoriaAudit, CampoDinamicoAudit,
    Notificacion, Queja, ExperienciaLaboral, LogroProfesional,
    ParticipacionInstitucional, Emprendimiento,
)
from app.application.ports.out.auditoria_repositories import (
    AuditLogRepository, ContactLogRepository, ConvocatoriaAuditRepository,
    CampoDinamicoAuditRepository, NotificacionRepository, QuejaRepository,
    TrayectoriaRepository,
)
from app.infrastructure.adapters.persistence.postgres.models import (
    AuditLogTable, ContactLogTable, ConvocatoriaAuditTable, CampoDinamicoAuditTable,
    NotificacionTable, QuejaTable, ExperienciaLaboralTable, LogroProfesionalTable,
    ParticipacionInstitucionalTable, EmprendimientoTable,
)


def _to_audit(r: AuditLogTable) -> AuditLog:
    return AuditLog(id=r.id, action=r.action, timestamp=r.timestamp,
        user_id=r.user_id, user_email=r.user_email, ip_address=r.ip_address,
        target_collection=r.target_collection, target_id=r.target_id,
        details=r.details or {}, prev_hash=r.prev_hash, hash=r.hash)


def _to_contact(r: ContactLogTable) -> ContactLog:
    return ContactLog(id=r.id, canal=r.canal, dato_contacto=r.dato_contacto,
        postulacion_id=r.postulacion_id, convocatoria_id=r.convocatoria_id,
        empresa_id=r.empresa_id, egresado_id=r.egresado_id, ip_origen=r.ip_origen,
        user_agent=r.user_agent, iniciado_en=r.iniciado_en)


class PostgresAuditLogRepository(AuditLogRepository):
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list(self, action: str | None, days: int | None, q: str | None, page: int, page_size: int) -> tuple[list[AuditLog], int]:
        query = select(AuditLogTable)
        if action:
            query = query.where(AuditLogTable.action == action)
        if days:
            cutoff = datetime.now(timezone.utc).replace(tzinfo=None)
            from datetime import timedelta
            query = query.where(AuditLogTable.timestamp >= (cutoff - timedelta(days=days)))
        if q:
            like = f"%{q}%"
            query = query.where(or_(AuditLogTable.user_email.ilike(like),
                AuditLogTable.target_collection.ilike(like), AuditLogTable.action.ilike(like)))
        total = int(await self.db.scalar(select(func.count()).select_from(query.subquery())) or 0)
        query = query.order_by(AuditLogTable.timestamp.desc()).offset((page - 1) * page_size).limit(page_size)
        rows = (await self.db.execute(query)).scalars().all()
        return [_to_audit(r) for r in rows], total

    async def save(self, log: AuditLog) -> AuditLog:
        row = AuditLogTable(id=log.id, timestamp=log.timestamp, action=log.action,
            user_id=log.user_id, user_email=log.user_email, ip_address=log.ip_address,
            target_collection=log.target_collection, target_id=log.target_id,
            details=log.details, prev_hash=log.prev_hash, hash=log.hash)
        self.db.add(row)
        await self.db.commit()
        await self.db.refresh(row)
        return _to_audit(row)

    async def delete(self, log_id: str) -> bool:
        row = await self.db.get(AuditLogTable, log_id)
        if row is None:
            return False
        await self.db.delete(row)
        await self.db.commit()
        return True


class PostgresContactLogRepository(ContactLogRepository):
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list(self, empresa_id: str | None, egresado_id: str | None, page: int, page_size: int) -> tuple[list[ContactLog], int]:
        query = select(ContactLogTable)
        if empresa_id:
            query = query.where(ContactLogTable.empresa_id == empresa_id)
        if egresado_id:
            query = query.where(ContactLogTable.egresado_id == egresado_id)
        total = int(await self.db.scalar(select(func.count()).select_from(query.subquery())) or 0)
        query = query.order_by(ContactLogTable.iniciado_en.desc()).offset((page - 1) * page_size).limit(page_size)
        return [_to_contact(r) for r in (await self.db.execute(query)).scalars().all()], total

    async def save(self, log: ContactLog) -> ContactLog:
        row = ContactLogTable(id=log.id, canal=log.canal, dato_contacto=log.dato_contacto,
            postulacion_id=log.postulacion_id, convocatoria_id=log.convocatoria_id,
            empresa_id=log.empresa_id, egresado_id=log.egresado_id,
            ip_origen=log.ip_origen, user_agent=log.user_agent, iniciado_en=log.iniciado_en)
        self.db.add(row)
        await self.db.commit()
        await self.db.refresh(row)
        return _to_contact(row)


def _to_convaudit(r: ConvocatoriaAuditTable) -> ConvocatoriaAudit:
    return ConvocatoriaAudit(id=r.id, convocatoria_id=r.convocatoria_id, accion=r.accion,
        usuario_id=r.usuario_id, usuario_email=r.usuario_email, timestamp=r.timestamp,
        detalles=r.detalles or {}, campos_anteriores=r.campos_anteriores,
        campos_nuevos=r.campos_nuevos, nivel_riesgo=r.nivel_riesgo,
        senales_detectadas=r.senales_detectadas or [], motivo=r.motivo,
        observaciones=r.observaciones, ip_address=r.ip_address)


class PostgresConvocatoriaAuditRepository(ConvocatoriaAuditRepository):
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list_by_convocatoria(self, convocatoria_id: str) -> list[ConvocatoriaAudit]:
        q = select(ConvocatoriaAuditTable).where(
            ConvocatoriaAuditTable.convocatoria_id == convocatoria_id
        ).order_by(ConvocatoriaAuditTable.timestamp.desc())
        return [_to_convaudit(r) for r in (await self.db.execute(q)).scalars().all()]

    async def save(self, audit: ConvocatoriaAudit) -> ConvocatoriaAudit:
        row = ConvocatoriaAuditTable(id=audit.id, convocatoria_id=audit.convocatoria_id,
            accion=audit.accion, usuario_id=audit.usuario_id, usuario_email=audit.usuario_email,
            timestamp=audit.timestamp, detalles=audit.detalles,
            campos_anteriores=audit.campos_anteriores, campos_nuevos=audit.campos_nuevos,
            nivel_riesgo=audit.nivel_riesgo, senales_detectadas=audit.senales_detectadas,
            motivo=audit.motivo, observaciones=audit.observaciones, ip_address=audit.ip_address)
        self.db.add(row)
        await self.db.commit()
        await self.db.refresh(row)
        return _to_convaudit(row)


def _to_campaudit(r: CampoDinamicoAuditTable) -> CampoDinamicoAudit:
    return CampoDinamicoAudit(id=r.id, tipo_elemento=r.tipo_elemento, accion=r.accion,
        elemento_id=r.elemento_id, elemento_nombre=r.elemento_nombre,
        elemento_etiqueta=r.elemento_etiqueta, timestamp=r.timestamp,
        usuario_id=r.usuario_id, usuario_email=r.usuario_email, cambios=r.cambios,
        valores_anteriores=r.valores_anteriores, valores_nuevos=r.valores_nuevos,
        ip_address=r.ip_address)


class PostgresCampoDinamicoAuditRepository(CampoDinamicoAuditRepository):
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list(self, tipo: str | None, page: int, page_size: int) -> tuple[list[CampoDinamicoAudit], int]:
        query = select(CampoDinamicoAuditTable)
        if tipo:
            query = query.where(CampoDinamicoAuditTable.tipo_elemento == tipo)
        total = int(await self.db.scalar(select(func.count()).select_from(query.subquery())) or 0)
        query = query.order_by(CampoDinamicoAuditTable.timestamp.desc()).offset((page - 1) * page_size).limit(page_size)
        return [_to_campaudit(r) for r in (await self.db.execute(query)).scalars().all()], total

    async def save(self, audit: CampoDinamicoAudit) -> CampoDinamicoAudit:
        row = CampoDinamicoAuditTable(id=audit.id, tipo_elemento=audit.tipo_elemento,
            accion=audit.accion, elemento_id=audit.elemento_id,
            elemento_nombre=audit.elemento_nombre, elemento_etiqueta=audit.elemento_etiqueta,
            timestamp=audit.timestamp, usuario_id=audit.usuario_id,
            usuario_email=audit.usuario_email, cambios=audit.cambios,
            valores_anteriores=audit.valores_anteriores, valores_nuevos=audit.valores_nuevos,
            ip_address=audit.ip_address)
        self.db.add(row)
        await self.db.commit()
        await self.db.refresh(row)
        return _to_campaudit(row)


def _to_notif(r: NotificacionTable) -> Notificacion:
    return Notificacion(id=r.id, titulo=r.titulo, mensaje=r.mensaje, tipo=r.tipo,
        destinatario_email=r.destinatario_email, destinatario_rol=r.destinatario_rol,
        leida=r.leida, metadata=r.metadata_json or {}, created_at=r.created_at)


class PostgresNotificacionRepository(NotificacionRepository):
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list(self, email: str | None, solo_no_leidas: bool, page: int, page_size: int) -> tuple[list[Notificacion], int]:
        query = select(NotificacionTable)
        if email:
            query = query.where(NotificacionTable.destinatario_email == email)
        if solo_no_leidas:
            query = query.where(NotificacionTable.leida == False)  # noqa: E712
        total = int(await self.db.scalar(select(func.count()).select_from(query.subquery())) or 0)
        query = query.order_by(NotificacionTable.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
        return [_to_notif(r) for r in (await self.db.execute(query)).scalars().all()], total

    async def save(self, n: Notificacion) -> Notificacion:
        row = NotificacionTable(id=n.id, tipo=n.tipo, titulo=n.titulo, mensaje=n.mensaje,
            destinatario_email=n.destinatario_email, destinatario_rol=n.destinatario_rol,
            leida=n.leida, metadata_json=n.metadata)
        self.db.add(row)
        await self.db.commit()
        await self.db.refresh(row)
        return _to_notif(row)

    async def marcar_leida(self, notif_id: str) -> Optional[Notificacion]:
        row = await self.db.get(NotificacionTable, notif_id)
        if row is None:
            return None
        row.leida = True
        await self.db.commit()
        await self.db.refresh(row)
        return _to_notif(row)


def _to_queja(r: QuejaTable) -> Queja:
    return Queja(id=r.id, nombre=r.nombre, email=r.email, asunto=r.asunto,
        mensaje=r.mensaje, estado=r.estado, created_at=r.created_at,
        atendida_at=r.atendida_at, atendida_por=r.atendida_por)


class PostgresQuejaRepository(QuejaRepository):
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list(self, estado: str | None, page: int, page_size: int) -> tuple[list[Queja], int]:
        query = select(QuejaTable)
        if estado:
            query = query.where(QuejaTable.estado == estado)
        total = int(await self.db.scalar(select(func.count()).select_from(query.subquery())) or 0)
        query = query.order_by(QuejaTable.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
        return [_to_queja(r) for r in (await self.db.execute(query)).scalars().all()], total

    async def save(self, queja: Queja) -> Queja:
        row = QuejaTable(id=queja.id, nombre=queja.nombre, email=queja.email,
            asunto=queja.asunto, mensaje=queja.mensaje, estado=queja.estado)
        self.db.add(row)
        await self.db.commit()
        await self.db.refresh(row)
        return _to_queja(row)

    async def cambiar_estado(self, queja_id: str, estado: str, atendida_por: str | None) -> Optional[Queja]:
        row = await self.db.get(QuejaTable, queja_id)
        if row is None:
            return None
        row.estado = estado
        row.atendida_por = atendida_por
        if estado in ("atendida", "cerrada"):
            row.atendida_at = datetime.now(timezone.utc)
        await self.db.commit()
        await self.db.refresh(row)
        return _to_queja(row)


# ── Trayectoria ──
def _to_exp(r: ExperienciaLaboralTable) -> ExperienciaLaboral:
    return ExperienciaLaboral(id=r.id, egresado_id=r.egresado_id, empresa=r.empresa,
        cargo=r.cargo, tipo_vinculacion=r.tipo_vinculacion, nivel_cargo=r.nivel_cargo,
        fecha_inicio=r.fecha_inicio, funciones=r.funciones, tipo_contrato=r.tipo_contrato,
        relacion_estudios=r.relacion_estudios, sector=r.sector, salario=r.salario,
        rango_salarial=r.rango_salarial, fecha_fin=r.fecha_fin,
        es_primer_empleo=r.es_primer_empleo, is_active=r.is_active)


def _to_logro(r: LogroProfesionalTable) -> LogroProfesional:
    return LogroProfesional(id=r.id, egresado_id=r.egresado_id, tipo=r.tipo,
        titulo=r.titulo, fecha=r.fecha, descripcion=r.descripcion,
        institucion=r.institucion, is_active=r.is_active)


def _to_part(r: ParticipacionInstitucionalTable) -> ParticipacionInstitucional:
    return ParticipacionInstitucional(id=r.id, egresado_id=r.egresado_id, tipo=r.tipo,
        descripcion=r.descripcion, fecha_inicio=r.fecha_inicio,
        programa_relacionado=r.programa_relacionado, fecha_fin=r.fecha_fin,
        is_active=r.is_active)


def _to_empr(r: EmprendimientoTable) -> Emprendimiento:
    return Emprendimiento(id=r.id, egresado_id=r.egresado_id, nombre_empresa=r.nombre_empresa,
        fecha_creacion=r.fecha_creacion, nit=r.nit, sector=r.sector,
        descripcion=r.descripcion, empleados_generados=r.empleados_generados,
        is_active=r.is_active)


class PostgresTrayectoriaRepository(TrayectoriaRepository):
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list_experiencias(self, egresado_id: str) -> list[ExperienciaLaboral]:
        q = select(ExperienciaLaboralTable).where(
            ExperienciaLaboralTable.egresado_id == egresado_id
        ).order_by(ExperienciaLaboralTable.fecha_inicio.desc())
        return [_to_exp(r) for r in (await self.db.execute(q)).scalars().all()]

    async def save_experiencia(self, e: ExperienciaLaboral) -> ExperienciaLaboral:
        row = await self.db.get(ExperienciaLaboralTable, e.id)
        if row is None:
            row = ExperienciaLaboralTable(id=e.id, egresado_id=e.egresado_id)
            self.db.add(row)
        row.empresa, row.cargo, row.funciones = e.empresa, e.cargo, e.funciones
        row.tipo_vinculacion, row.tipo_contrato = e.tipo_vinculacion, e.tipo_contrato
        row.nivel_cargo, row.relacion_estudios = e.nivel_cargo, e.relacion_estudios
        row.sector, row.salario, row.rango_salarial = e.sector, e.salario, e.rango_salarial
        row.fecha_inicio, row.fecha_fin = e.fecha_inicio, e.fecha_fin
        row.es_primer_empleo, row.is_active = e.es_primer_empleo, e.is_active
        await self.db.commit()
        await self.db.refresh(row)
        return _to_exp(row)

    async def delete_experiencia(self, exp_id: str) -> bool:
        row = await self.db.get(ExperienciaLaboralTable, exp_id)
        if row is None:
            return False
        await self.db.delete(row)
        await self.db.commit()
        return True

    async def list_logros(self, egresado_id: str) -> list[LogroProfesional]:
        q = select(LogroProfesionalTable).where(
            LogroProfesionalTable.egresado_id == egresado_id
        ).order_by(LogroProfesionalTable.fecha.desc())
        return [_to_logro(r) for r in (await self.db.execute(q)).scalars().all()]

    async def save_logro(self, e: LogroProfesional) -> LogroProfesional:
        row = await self.db.get(LogroProfesionalTable, e.id)
        if row is None:
            row = LogroProfesionalTable(id=e.id, egresado_id=e.egresado_id)
            self.db.add(row)
        row.tipo, row.titulo, row.descripcion = e.tipo, e.titulo, e.descripcion
        row.institucion, row.fecha, row.is_active = e.institucion, e.fecha, e.is_active
        await self.db.commit()
        await self.db.refresh(row)
        return _to_logro(row)

    async def delete_logro(self, logro_id: str) -> bool:
        row = await self.db.get(LogroProfesionalTable, logro_id)
        if row is None:
            return False
        await self.db.delete(row)
        await self.db.commit()
        return True

    async def list_participacion(self, egresado_id: str) -> list[ParticipacionInstitucional]:
        q = select(ParticipacionInstitucionalTable).where(
            ParticipacionInstitucionalTable.egresado_id == egresado_id
        ).order_by(ParticipacionInstitucionalTable.fecha_inicio.desc())
        return [_to_part(r) for r in (await self.db.execute(q)).scalars().all()]

    async def save_participacion(self, e: ParticipacionInstitucional) -> ParticipacionInstitucional:
        row = await self.db.get(ParticipacionInstitucionalTable, e.id)
        if row is None:
            row = ParticipacionInstitucionalTable(id=e.id, egresado_id=e.egresado_id)
            self.db.add(row)
        row.tipo, row.descripcion = e.tipo, e.descripcion
        row.programa_relacionado, row.fecha_inicio = e.programa_relacionado, e.fecha_inicio
        row.fecha_fin, row.is_active = e.fecha_fin, e.is_active
        await self.db.commit()
        await self.db.refresh(row)
        return _to_part(row)

    async def delete_participacion(self, part_id: str) -> bool:
        row = await self.db.get(ParticipacionInstitucionalTable, part_id)
        if row is None:
            return False
        await self.db.delete(row)
        await self.db.commit()
        return True

    async def list_emprendimientos(self, egresado_id: str) -> list[Emprendimiento]:
        q = select(EmprendimientoTable).where(
            EmprendimientoTable.egresado_id == egresado_id
        ).order_by(EmprendimientoTable.fecha_creacion.desc())
        return [_to_empr(r) for r in (await self.db.execute(q)).scalars().all()]

    async def save_emprendimiento(self, e: Emprendimiento) -> Emprendimiento:
        row = await self.db.get(EmprendimientoTable, e.id)
        if row is None:
            row = EmprendimientoTable(id=e.id, egresado_id=e.egresado_id)
            self.db.add(row)
        row.nombre_empresa, row.nit, row.sector = e.nombre_empresa, e.nit, e.sector
        row.descripcion, row.empleados_generados = e.descripcion, e.empleados_generados
        row.fecha_creacion, row.is_active = e.fecha_creacion, e.is_active
        await self.db.commit()
        await self.db.refresh(row)
        return _to_empr(row)

    async def delete_emprendimiento(self, emp_id: str) -> bool:
        row = await self.db.get(EmprendimientoTable, emp_id)
        if row is None:
            return False
        await self.db.delete(row)
        await self.db.commit()
        return True

    async def resumen(self, egresado_id: str) -> dict:
        exps = await self.list_experiencias(egresado_id)
        return {"total_experiencias": len(exps),
            "total_logros": len(await self.list_logros(egresado_id)),
            "total_participacion": len(await self.list_participacion(egresado_id)),
            "total_emprendimientos": len(await self.list_emprendimientos(egresado_id)),
            "tiene_experiencia": bool(exps),
            "es_emprendedor": bool(await self.list_emprendimientos(egresado_id))}
