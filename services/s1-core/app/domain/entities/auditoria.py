"""
Entidades puras Auditoría + Trayectoria – S1 CORE (SSOT Postgres Fase 6C/6D)
"""
from dataclasses import dataclass, field
from datetime import datetime, timezone


def _now():
    return datetime.now(timezone.utc)


@dataclass
class AuditLog:
    id: str
    action: str
    timestamp: datetime = field(default_factory=_now)
    user_id: str | None = None
    user_email: str | None = None
    ip_address: str | None = None
    target_collection: str | None = None
    target_id: str | None = None
    details: dict = field(default_factory=dict)
    prev_hash: str | None = None
    hash: str | None = None


@dataclass
class ContactLog:
    id: str
    canal: str
    dato_contacto: str
    postulacion_id: str | None = None
    convocatoria_id: str | None = None
    empresa_id: str | None = None
    egresado_id: str | None = None
    ip_origen: str | None = None
    user_agent: str | None = None
    iniciado_en: datetime = field(default_factory=_now)


@dataclass
class ConvocatoriaAudit:
    id: str
    convocatoria_id: str
    accion: str
    usuario_id: str | None = None
    usuario_email: str | None = None
    timestamp: datetime = field(default_factory=_now)
    detalles: dict = field(default_factory=dict)
    campos_anteriores: dict | None = None
    campos_nuevos: dict | None = None
    nivel_riesgo: str | None = None
    senales_detectadas: list = field(default_factory=list)
    motivo: str | None = None
    observaciones: str | None = None
    ip_address: str | None = None


@dataclass
class CampoDinamicoAudit:
    id: str
    tipo_elemento: str
    accion: str
    elemento_id: str | None = None
    elemento_nombre: str | None = None
    elemento_etiqueta: str | None = None
    timestamp: datetime = field(default_factory=_now)
    usuario_id: str | None = None
    usuario_email: str | None = None
    cambios: dict | None = None
    valores_anteriores: dict | None = None
    valores_nuevos: dict | None = None
    ip_address: str | None = None


@dataclass
class Notificacion:
    id: str
    titulo: str
    mensaje: str
    tipo: str = "info"
    destinatario_email: str | None = None
    destinatario_rol: str | None = None
    leida: bool = False
    metadata: dict = field(default_factory=dict)
    created_at: datetime = field(default_factory=_now)


@dataclass
class Queja:
    id: str
    nombre: str
    email: str
    asunto: str
    mensaje: str
    estado: str = "pendiente"
    created_at: datetime = field(default_factory=_now)
    atendida_at: datetime | None = None
    atendida_por: str | None = None


@dataclass
class ExperienciaLaboral:
    id: str
    egresado_id: str
    empresa: str
    cargo: str
    tipo_vinculacion: str
    nivel_cargo: str
    fecha_inicio: datetime = field(default_factory=_now)
    funciones: str | None = None
    tipo_contrato: str | None = None
    relacion_estudios: bool = True
    sector: str | None = None
    salario: float | None = None
    rango_salarial: str | None = None
    fecha_fin: datetime | None = None
    es_primer_empleo: bool = False
    is_active: bool = True


@dataclass
class LogroProfesional:
    id: str
    egresado_id: str
    tipo: str
    titulo: str
    fecha: datetime = field(default_factory=_now)
    descripcion: str | None = None
    institucion: str | None = None
    is_active: bool = True


@dataclass
class ParticipacionInstitucional:
    id: str
    egresado_id: str
    tipo: str
    descripcion: str
    fecha_inicio: datetime = field(default_factory=_now)
    programa_relacionado: str | None = None
    fecha_fin: datetime | None = None
    is_active: bool = True


@dataclass
class Emprendimiento:
    id: str
    egresado_id: str
    nombre_empresa: str
    fecha_creacion: datetime = field(default_factory=_now)
    nit: str | None = None
    sector: str | None = None
    descripcion: str | None = None
    empleados_generados: int | None = None
    is_active: bool = True
