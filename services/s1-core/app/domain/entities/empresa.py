from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4

from libs.shared.enums import EstadoEmpresa


@dataclass
class Empresa:
    id: str = field(default_factory=lambda: str(uuid4()))
    user_id: Optional[str] = None
    razon_social: str = ""
    nit: str = ""
    sector: str = ""
    descripcion: str = ""
    ciudad: str = ""
    departamento: str = ""
    telefono: str = ""
    email_contacto: str = ""
    estado: EstadoEmpresa = EstadoEmpresa.PENDIENTE
    is_active: bool = True
    is_deleted: bool = False
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))

    def aprobar(self):
        self.estado = EstadoEmpresa.APROBADA

    def rechazar(self):
        self.estado = EstadoEmpresa.RECHAZADA

    def suspender(self):
        self.estado = EstadoEmpresa.SUSPENDIDA
