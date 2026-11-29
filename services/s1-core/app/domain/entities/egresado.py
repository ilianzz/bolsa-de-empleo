from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4

from libs.shared.enums import TipoDocumentoIdentidad


@dataclass
class Egresado:
    id: str = field(default_factory=lambda: str(uuid4()))
    user_id: Optional[str] = None
    nombre: str = ""
    apellido: str = ""
    tipo_documento: TipoDocumentoIdentidad = TipoDocumentoIdentidad.CC
    numero_documento: str = ""
    email: str = ""
    celular: str = ""
    foto_perfil: Optional[str] = None
    is_active: bool = True
    is_deleted: bool = False
    encuesta_completada: bool = False
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))

    @property
    def nombre_completo(self) -> str:
        return f"{self.nombre} {self.apellido}".strip()
