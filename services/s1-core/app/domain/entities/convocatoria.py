from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4

from libs.shared.enums import EstadoConvocatoria, ModalidadTrabajo, TipoContrato


@dataclass
class Convocatoria:
    id: str = field(default_factory=lambda: str(uuid4()))
    empresa_id: str = ""
    titulo: str = ""
    descripcion: str = ""
    requisitos: str = ""
    funciones: str = ""
    salario_min: Optional[float] = None
    salario_max: Optional[float] = None
    modalidad: ModalidadTrabajo = ModalidadTrabajo.PRESENCIAL
    tipo_contrato: TipoContrato = TipoContrato.TERMINO_FIJO
    ubicacion: str = ""
    vacantes: int = 1
    categorias_ids: list[str] = field(default_factory=list)
    estado: EstadoConvocatoria = EstadoConvocatoria.PENDIENTE
    fecha_cierre: Optional[datetime] = None
    fecha_publicacion: Optional[datetime] = None
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    is_deleted: bool = False
    total_postulaciones: int = 0
    # IA (escrito async por S3)
    nivel_riesgo_global: Optional[str] = None
    requiere_revision_manual: bool = False
    analisis_resultado: Optional[dict] = None

    def __post_init__(self):
        if self.salario_min is not None and self.salario_max is not None:
            if self.salario_min > self.salario_max:
                raise ValueError("salario_min no puede ser mayor que salario_max")
        if len(self.titulo) < 5:
            raise ValueError("titulo mínimo 5 caracteres")
        if not 1 <= self.vacantes <= 100:
            raise ValueError("vacantes 1-100")

    def puede_postular(self) -> bool:
        return (
            self.estado == EstadoConvocatoria.APROBADA
            and not self.is_deleted
            and (self.fecha_cierre is None or self.fecha_cierre > datetime.now(timezone.utc))
        )

    def aprobar(self):
        self.estado = EstadoConvocatoria.APROBADA
        self.fecha_publicacion = datetime.now(timezone.utc)

    def pausar(self):
        self.estado = EstadoConvocatoria.PAUSADA

    def cerrar(self):
        self.estado = EstadoConvocatoria.CERRADA
