"""
Outbox Worker – Fase 4 CDC
Polling cada 5s sobre s1_core_outbox (published=false) → publica a RabbitMQ → marca published=true
Garantiza at-least-once. Reintentos con retry_count + last_error.
Mirror de backend/app/services/backup_service.py pero para outbox.
"""
import asyncio
import json
import logging
from datetime import datetime, timezone

logger = logging.getLogger(__name__)


async def run_outbox_worker(db_session_factory, publisher, interval: int = 5):
    """db_session_factory: callable que retorna AsyncSession."""
    logger.info(f"📦 Outbox worker iniciando (interval={interval}s)")
    while True:
        try:
            async with db_session_factory() as db:
                from sqlalchemy import select
                from app.infrastructure.adapters.persistence.postgres.models import OutboxTable
                q = (
                    select(OutboxTable)
                    .where(OutboxTable.published.is_(False))
                    .order_by(OutboxTable.created_at)
                    .limit(20)
                    .with_for_update(skip_locked=True)
                )
                rows = (await db.execute(q)).scalars().all()
                for row in rows:
                    try:
                        event = {
                            "event_id": row.id,
                            "event_type": row.event_type,
                            "aggregate_type": row.aggregate_type,
                            "aggregate_id": row.aggregate_id,
                            "payload": row.payload,
                            "occurred_at": row.created_at.isoformat() if row.created_at else datetime.now(timezone.utc).isoformat(),
                        }
                        # Publicar via publisher (RabbitEventPublisher)
                        from libs.shared.events import DomainEvent
                        ev = DomainEvent(event_type=row.event_type, aggregate_type=row.aggregate_type, aggregate_id=row.aggregate_id, payload=row.payload)
                        await publisher.publish(ev)
                        row.published = True  # type: ignore
                        row.published_at = datetime.now(timezone.utc)  # type: ignore
                        logger.info(f"📤 Outbox publicado {row.event_type} {row.aggregate_id}")
                    except Exception as e:
                        row.retry_count += 1  # type: ignore
                        row.last_error = str(e)[:500]  # type: ignore
                        logger.error(f"Outbox publish fallo {row.id}: {e}")
                await db.commit()
        except Exception as e:
            logger.error(f"Outbox worker loop error: {e}", exc_info=True)
        await asyncio.sleep(interval)
