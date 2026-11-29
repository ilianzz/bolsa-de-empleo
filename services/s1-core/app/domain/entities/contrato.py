from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4

from libs.shared.enums import EstadoContrato


@dataclass
class Contrato:
    id: str = field(default_factory=lambda: str(uuid4()))
    codigo_unico: str = ""  # CTR-YYYY-NNNNN generado por Postgres seq
    postulacion_id: Optional[str] = None
    egresado_id: str = ""
    empresa_id: str = ""
    convocatoria_id: Optional[str] = None
    estado: EstadoContrato = EstadoContrato.PENDIENTE
    fecha_oferta: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    fecha_limite_respuesta: Optional[datetime] = None
    fecha_respuesta_egresado: Optional[datetime] = None
    motivo_rechazo_egresado: Optional[str] = None
    fecha_inicio: Optional[datetime] = None
    fecha_fin: Optional[datetime] = None
    evaluacion: Optional[dict] = None  # {calificacion 1-5, comentario}

    def aceptar(self):
        if self.estado != EstadoContrato.PENDIENTE:
            raise ValueError("Solo PENDIENTE puede ser ACEPTADO")
        if self.fecha_limite_respuesta and datetime.now(timezone.utc) > self.fecha_limite_respuesta:
            raise ValueError("Contrato expirado, no puede aceptarse")
        self.estado = EstadoContrato.ACEPTADO
        self.fecha_respuesta_egresado = datetime.now(timezone.utc)

    def rechazar(self, motivo: str):
        self.estado = EstadoContrato.RECHAZADO_EGRESADO
        self.motivo_rechazo_egresado = motivo
        self.fecha_respuesta_egresado = datetime.now(timezone.utc)

    def expirar(self):
        self.estado = EstadoContrato.EXPIRADO

    def activar(self):
        self.estado = EstadoContrato.ACTIVO

    def finalizar(self):
        self.estado = EstadoContrato.FINALIZADO

    def esta_vencido(self) -> bool:
        return bool(self.fecha_limite_respuesta and datetime.now(timezone.utc) > self.fecha_limite_respuesta)
