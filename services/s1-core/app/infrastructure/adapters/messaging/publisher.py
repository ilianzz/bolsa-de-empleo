"""
Adapter EventPublisher → RabbitMQ (aio-pika) + fallback log (Fase 0)
Implementa outbox pattern simplificado: publica a exchange 'domain_events'
"""
import logging
from typing import Optional

from app.application.ports.out.event_publisher import EventPublisher
from app.infrastructure.config.settings import get_settings
from libs.shared.events import DomainEvent

logger = logging.getLogger(__name__)
settings = get_settings()


class RabbitEventPublisher(EventPublisher):
    def __init__(self, rabbit_url: Optional[str] = None):
        self.rabbit_url = rabbit_url or settings.RABBITMQ_URL
        self._connection = None
        self._channel = None

    async def _ensure_channel(self):
        if self._channel:
            return self._channel
        try:
            import aio_pika  # type: ignore
            self._connection = await aio_pika.connect_robust(self.rabbit_url)
            self._channel = await self._connection.channel()
            await self._channel.declare_exchange("domain_events", aio_pika.ExchangeType.TOPIC, durable=True)
            logger.info("🐰 RabbitMQ conectado")
            return self._channel
        except Exception as e:
            logger.warning(f"⚠️ RabbitMQ no disponible ({e}), usando fallback log")
            return None

    async def publish(self, event: DomainEvent) -> None:
        routing_key = event.event_type  # ej convocatoria.creada
        body = event.model_dump_json().encode()
        channel = await self._ensure_channel()
        if channel is None:
            raise RuntimeError(f"RabbitMQ unavailable; event {routing_key} remains pending")
        try:
            import aio_pika
            exchange = await channel.get_exchange("domain_events")
            await exchange.publish(
                aio_pika.Message(body=body, content_type="application/json", delivery_mode=aio_pika.DeliveryMode.PERSISTENT),
                routing_key=routing_key,
            )
            logger.info(f"📤 Evento publicado: {routing_key} id={event.aggregate_id}")
        except Exception as e:
            logger.error(f"Error publicando {routing_key}: {e}")
            raise RuntimeError(f"RabbitMQ publish failed for {routing_key}") from e

    async def publish_many(self, events: list[DomainEvent]) -> None:
        for ev in events:
            await self.publish(ev)


class LogEventPublisher(EventPublisher):
    """Publisher dummy para tests / dev sin Rabbit."""

    async def publish(self, event: DomainEvent) -> None:
        logger.info(f"[LOG PUBLISH] {event.event_type} -> {event.aggregate_id} payload={event.payload}")

    async def publish_many(self, events: list[DomainEvent]) -> None:
        for e in events:
            await self.publish(e)
