from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4

from libs.shared.enums import EstadoPostulacion


@dataclass
class Postulacion:
    id: str = field(default_factory=lambda: str(uuid4()))
    egresado_id: str = ""
    convocatoria_id: str = ""
    empresa_id: str = ""
    estado: EstadoPostulacion = EstadoPostulacion.POSTULADO
    cv_url: Optional[str] = None
    documentos: list[dict] = field(default_factory=list)
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    matchmaking_score: Optional[float] = None

    def considerar(self):
        if self.estado != EstadoPostulacion.POSTULADO:
            raise ValueError("Solo POSTULADO puede pasar a CONSIDERADO")
        self.estado = EstadoPostulacion.CONSIDERADO

    def rechazar(self):
        self.estado = EstadoPostulacion.RECHAZADO

    def cancelar(self):
        self.estado = EstadoPostulacion.CANCELADO
