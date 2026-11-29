"""
Eventos de dominio – contrato async entre S1/S2/S3 vía RabbitMQ / Redis Streams.
Cada evento es inmutable y versionado. S1 publica, S2/S3 consumen.
"""
from datetime import datetime, timezone
from typing import Any, Literal
from pydantic import BaseModel, Field
from uuid import uuid4


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class DomainEvent(BaseModel):
    event_id: str = Field(default_factory=lambda: str(uuid4()))
    event_type: str
    aggregate_type: str
    aggregate_id: str
    occurred_at: datetime = Field(default_factory=utcnow)
    version: int = 1
    payload: dict[str, Any] = Field(default_factory=dict)
    metadata: dict[str, Any] = Field(default_factory=dict)

    class Config:
        frozen = False


# ── Identity ──
class UserRegistered(DomainEvent):
    event_type: Literal["user.registered"] = "user.registered"  # type: ignore
    aggregate_type: Literal["user"] = "user"  # type: ignore


class UserLoggedIn(DomainEvent):
    event_type: Literal["user.logged_in"] = "user.logged_in"  # type: ignore
    aggregate_type: Literal["user"] = "user"  # type: ignore


# ── Bolsa de Empleo ──
class ConvocatoriaCreada(DomainEvent):
    event_type: Literal["convocatoria.creada"] = "convocatoria.creada"  # type: ignore
    aggregate_type: Literal["convocatoria"] = "convocatoria"  # type: ignore


class ConvocatoriaAprobada(DomainEvent):
    event_type: Literal["convocatoria.aprobada"] = "convocatoria.aprobada"  # type: ignore
    aggregate_type: Literal["convocatoria"] = "convocatoria"  # type: ignore


class ConvocatoriaAnalizada(DomainEvent):
    """Publicado por S3 tras análisis IA. S1 actualiza analisis_resultado."""
    event_type: Literal["convocatoria.analizada"] = "convocatoria.analizada"  # type: ignore
    aggregate_type: Literal["convocatoria"] = "convocatoria"  # type: ignore


class PostulacionCreada(DomainEvent):
    event_type: Literal["postulacion.creada"] = "postulacion.creada"  # type: ignore
    aggregate_type: Literal["postulacion"] = "postulacion"  # type: ignore


class PostulacionContactada(DomainEvent):
    event_type: Literal["postulacion.contactada"] = "postulacion.contactada"  # type: ignore
    aggregate_type: Literal["postulacion"] = "postulacion"  # type: ignore


# ── Contratación ──
class ContratoOfertado(DomainEvent):
    event_type: Literal["contrato.ofertado"] = "contrato.ofertado"  # type: ignore
    aggregate_type: Literal["contrato"] = "contrato"  # type: ignore


class ContratoAceptado(DomainEvent):
    event_type: Literal["contrato.aceptado"] = "contrato.aceptado"  # type: ignore
    aggregate_type: Literal["contrato"] = "contrato"  # type: ignore


class ContratoRechazado(DomainEvent):
    event_type: Literal["contrato.rechazado"] = "contrato.rechazado"  # type: ignore
    aggregate_type: Literal["contrato"] = "contrato"  # type: ignore


class ContratoExpirado(DomainEvent):
    event_type: Literal["contrato.expirado"] = "contrato.expirado"  # type: ignore
    aggregate_type: Literal["contrato"] = "contrato"  # type: ignore


# ── Encuestas ──
class EncuestaRespondida(DomainEvent):
    event_type: Literal["encuesta.respondida"] = "encuesta.respondida"  # type: ignore
    aggregate_type: Literal["encuesta"] = "encuesta"  # type: ignore


# ── Notificaciones (S2 consume todos y envía email) ──
class NotificacionSolicitada(DomainEvent):
    event_type: Literal["notificacion.solicitada"] = "notificacion.solicitada"  # type: ignore
    aggregate_type: Literal["notificacion"] = "notificacion"  # type: ignore


# ── Outbox (persistido en Postgres para garantía at-least-once) ──
class OutboxRecord(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid4()))
    event_type: str
    aggregate_type: str
    aggregate_id: str
    payload: dict[str, Any]
    created_at: datetime = Field(default_factory=utcnow)
    published: bool = False
    published_at: datetime | None = None
    retry_count: int = 0
    last_error: str | None = None
