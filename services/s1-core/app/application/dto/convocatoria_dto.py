from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field

from libs.shared.enums import EstadoConvocatoria, ModalidadTrabajo, TipoContrato


class ConvocatoriaCreateDTO(BaseModel):
    titulo: str = Field(min_length=5, max_length=150)
    descripcion: str = Field(min_length=10, max_length=5000)
    requisitos: str = Field(default="", max_length=3000)
    funciones: str = Field(default="", max_length=3000)
    salario_min: Optional[float] = Field(default=None, ge=0)
    salario_max: Optional[float] = Field(default=None, ge=0)
    modalidad: ModalidadTrabajo = ModalidadTrabajo.PRESENCIAL
    tipo_contrato: TipoContrato = TipoContrato.TERMINO_FIJO
    ubicacion: str = Field(min_length=2, max_length=150)
    vacantes: int = Field(ge=1, le=100, default=1)
    categorias_ids: list[str] = Field(default_factory=list)
    fecha_cierre: Optional[datetime] = None


class ConvocatoriaUpdateDTO(BaseModel):
    titulo: Optional[str] = Field(default=None, min_length=5, max_length=150)
    descripcion: Optional[str] = None
    estado: Optional[EstadoConvocatoria] = None
    fecha_cierre: Optional[datetime] = None


class ConvocatoriaResponseDTO(BaseModel):
    id: str
    empresa_id: str
    titulo: str
    descripcion: str
    modalidad: ModalidadTrabajo
    tipo_contrato: TipoContrato
    ubicacion: str
    vacantes: int
    estado: EstadoConvocatoria
    nivel_riesgo_global: Optional[str] = None
    requiere_revision_manual: bool = False
    total_postulaciones: int = 0
    created_at: datetime

    class Config:
        from_attributes = True
