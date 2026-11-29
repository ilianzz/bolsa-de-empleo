from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.entities.video import Video
from app.application.ports.out.video_repository import VideoRepository
from app.infrastructure.adapters.persistence.postgres.models import VideoTable


def _to_entity(row: VideoTable) -> Video:
    return Video(
        id=row.id,
        titulo=row.titulo,
        youtube_url=row.youtube_url,
        descripcion=row.descripcion,
        orden=row.orden or 0,
        is_active=row.is_active,
        created_at=row.created_at,
        updated_at=row.updated_at,
    )


class PostgresVideoRepository(VideoRepository):
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list_public(self) -> list[Video]:
        q = select(VideoTable).where(VideoTable.is_active == True).order_by(VideoTable.orden)  # noqa: E712
        rows = (await self.db.execute(q)).scalars().all()
        return [_to_entity(r) for r in rows]

    async def list_all(self) -> list[Video]:
        q = select(VideoTable).order_by(VideoTable.orden)
        rows = (await self.db.execute(q)).scalars().all()
        return [_to_entity(r) for r in rows]

    async def find_by_id(self, video_id: str) -> Optional[Video]:
        row = await self.db.get(VideoTable, video_id)
        return _to_entity(row) if row else None

    async def save(self, video: Video) -> Video:
        row = await self.db.get(VideoTable, video.id)
        if row is None:
            row = VideoTable(id=video.id)
            self.db.add(row)
        row.titulo = video.titulo
        row.youtube_url = video.youtube_url
        row.descripcion = video.descripcion
        row.orden = video.orden
        row.is_active = video.is_active
        await self.db.commit()
        await self.db.refresh(row)
        return _to_entity(row)

    async def delete(self, video_id: str) -> bool:
        row = await self.db.get(VideoTable, video_id)
        if row is None:
            return False
        await self.db.delete(row)
        await self.db.commit()
        return True
