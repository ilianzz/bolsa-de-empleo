"""
Entidad pura Video – S1 CORE (SSOT Postgres Fase 6 políglota)
Mirror de services/s2-connect/src/domain/entities/video.ts
"""
from dataclasses import dataclass, field
from datetime import datetime, timezone


@dataclass
class Video:
    id: str
    titulo: str
    youtube_url: str
    descripcion: str | None = None
    orden: int = 0
    is_active: bool = True
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
