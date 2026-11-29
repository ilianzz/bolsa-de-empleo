"""
Entidades puras Contenido CMS – S1 CORE (SSOT Postgres Fase 6A políglota)
"""
from dataclasses import dataclass, field
from datetime import datetime, timezone


def _now():
    return datetime.now(timezone.utc)


@dataclass
class CarouselItem:
    id: str
    titulo: str
    imagen_url: str
    descripcion: str | None = None
    enlace: str | None = None
    texto_boton: str | None = "Más información"
    cloudinary_public_id: str | None = None
    orden: int = 0
    is_active: bool = True
    created_at: datetime = field(default_factory=_now)
    updated_at: datetime = field(default_factory=_now)


@dataclass
class PasoConfig:
    id: str
    paso: int
    tipo_formulario: str
    titulo: str
    descripcion: str | None = None
    icono: str | None = None


@dataclass
class SeccionConfig:
    id: str
    tipo_formulario: str
    titulo: str
    paso: int
    orden: int = 0
    descripcion: str | None = None
    icono: str | None = None
    is_active: bool = True


@dataclass
class ConfiguracionGlobal:
    id: str
    encuesta_egresados_activa: bool = True
    encuesta_empleadores_activa: bool = True
    updated_by: str | None = None
    updated_at: datetime = field(default_factory=_now)


@dataclass
class PerfilPublicoConfig:
    id: str
    egresado_id: str
    campo_id: str
    visible: bool = True
    orden: int = 0
