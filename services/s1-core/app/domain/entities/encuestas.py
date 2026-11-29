"""
Entidades puras Encuestas CNA – S1 CORE (SSOT Postgres Fase 6B políglota)
"""
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any


def _now():
    return datetime.now(timezone.utc)


@dataclass
class EncuestaDefinicion:
    id: str
    nombre: str
    rol_destino: str  # egresado | empresa
    descripcion: str | None = None
    pasos: list = field(default_factory=list)
    campos: list = field(default_factory=list)
    secciones: list = field(default_factory=list)
    activa: bool = True
    version: int = 1
    created_at: datetime = field(default_factory=_now)
    updated_at: datetime = field(default_factory=_now)


@dataclass
class EncuestaRespuestaHistorico:
    id: str
    encuesta_id: str
    respuesta_anonima: dict = field(default_factory=dict)
    metadata: dict = field(default_factory=dict)
    egresado_ref: str | None = None
    created_at: datetime = field(default_factory=_now)


@dataclass
class EncuestaEstadoEgresado:
    id: str
    egresado_id: str
    estados: dict = field(default_factory=dict)  # {encuesta_id: bool}


@dataclass
class EncuestaPertinencia:
    id: str
    egresado_id: str
    satisfaccion_general: int | None = None
    nivel_pertinencia: int | None = None
    competencias_mas_utilizadas: list = field(default_factory=list)
    competencias_faltantes: list = field(default_factory=list)
    sugerencias_mejora: str | None = None
    interes_participacion_docente: bool = False
    interes_mentor: bool = False
    interes_investigador: bool = False
    campos_dinamicos: dict = field(default_factory=dict)
    fecha_respuesta: datetime = field(default_factory=_now)


@dataclass
class EncuestaEmpleador:
    id: str
    empresa_id: str
    egresado_id: str
    contrato_id: str | None = None
    desempeno_tecnico: int | None = None
    competencias_blandas: int | None = None
    etica_y_valores: int | None = None
    capacidad_aprendizaje: int | None = None
    satisfaccion_con_el_egresado: int | None = None
    volveria_a_contratar: bool = True
    campos_dinamicos: dict = field(default_factory=dict)
    fecha_respuesta: datetime = field(default_factory=_now)
