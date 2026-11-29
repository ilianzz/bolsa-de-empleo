"""
Outbox pattern – garantiza at-least-once delivery.
En Fase 0: tabla outbox en Postgres (s1_core_outbox). Worker publica pendientes a Rabbit.
"""
from datetime import datetime, timezone
from sqlalchemy import Column, String, Boolean, Integer, DateTime, JSON
from sqlalchemy.orm import declarative_base

Base = declarative_base()


class OutboxTable(Base):
    __tablename__ = "s1_core_outbox"

    id = Column(String, primary_key=True)
    event_type = Column(String, nullable=False, index=True)
    aggregate_type = Column(String, nullable=False)
    aggregate_id = Column(String, nullable=False, index=True)
    payload = Column(JSON, nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    published = Column(Boolean, default=False, index=True)
    published_at = Column(DateTime(timezone=True), nullable=True)
    retry_count = Column(Integer, default=0)
    last_error = Column(String, nullable=True)
