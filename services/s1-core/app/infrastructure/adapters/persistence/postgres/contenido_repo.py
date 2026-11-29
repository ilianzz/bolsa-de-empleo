from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.entities.contenido import (
    CarouselItem, PasoConfig, SeccionConfig, ConfiguracionGlobal, PerfilPublicoConfig,
)
from app.application.ports.out.contenido_repositories import (
    CarouselRepository, PasoConfigRepository, SeccionConfigRepository,
    ConfiguracionGlobalRepository, PerfilPublicoConfigRepository,
)
from app.infrastructure.adapters.persistence.postgres.models import (
    CarouselTable, PasoConfigTable, SeccionConfigTable,
    ConfiguracionGlobalTable, PerfilPublicoConfigTable,
)


def _to_carousel(r: CarouselTable) -> CarouselItem:
    return CarouselItem(id=r.id, titulo=r.titulo, imagen_url=r.imagen_url,
        descripcion=r.descripcion, enlace=r.enlace, texto_boton=r.texto_boton,
        cloudinary_public_id=r.cloudinary_public_id, orden=r.orden or 0,
        is_active=r.is_active, created_at=r.created_at, updated_at=r.updated_at)


def _to_paso(r: PasoConfigTable) -> PasoConfig:
    return PasoConfig(id=r.id, paso=r.paso, tipo_formulario=r.tipo_formulario,
        titulo=r.titulo, descripcion=r.descripcion, icono=r.icono)


def _to_seccion(r: SeccionConfigTable) -> SeccionConfig:
    return SeccionConfig(id=r.id, tipo_formulario=r.tipo_formulario, titulo=r.titulo,
        paso=r.paso, orden=r.orden or 0, descripcion=r.descripcion,
        icono=r.icono, is_active=r.is_active)


def _to_config(r: ConfiguracionGlobalTable) -> ConfiguracionGlobal:
    return ConfiguracionGlobal(id=r.id,
        encuesta_egresados_activa=r.encuesta_egresados_activa,
        encuesta_empleadores_activa=r.encuesta_empleadores_activa,
        updated_by=r.updated_by, updated_at=r.updated_at)


def _to_perfil(r: PerfilPublicoConfigTable) -> PerfilPublicoConfig:
    return PerfilPublicoConfig(id=r.id, egresado_id=r.egresado_id,
        campo_id=r.campo_id, visible=r.visible, orden=r.orden or 0)


class PostgresCarouselRepository(CarouselRepository):
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list_public(self, limit: int = 4) -> list[CarouselItem]:
        q = select(CarouselTable).where(CarouselTable.is_active == True).order_by(CarouselTable.orden).limit(limit)  # noqa: E712
        return [_to_carousel(r) for r in (await self.db.execute(q)).scalars().all()]

    async def list_all(self) -> list[CarouselItem]:
        q = select(CarouselTable).order_by(CarouselTable.orden)
        return [_to_carousel(r) for r in (await self.db.execute(q)).scalars().all()]

    async def find_by_id(self, item_id: str) -> Optional[CarouselItem]:
        row = await self.db.get(CarouselTable, item_id)
        return _to_carousel(row) if row else None

    async def save(self, item: CarouselItem) -> CarouselItem:
        row = await self.db.get(CarouselTable, item.id)
        if row is None:
            row = CarouselTable(id=item.id)
            self.db.add(row)
        row.titulo, row.imagen_url = item.titulo, item.imagen_url
        row.descripcion, row.enlace = item.descripcion, item.enlace
        row.texto_boton, row.cloudinary_public_id = item.texto_boton, item.cloudinary_public_id
        row.orden, row.is_active = item.orden, item.is_active
        await self.db.commit()
        await self.db.refresh(row)
        return _to_carousel(row)

    async def delete(self, item_id: str) -> bool:
        row = await self.db.get(CarouselTable, item_id)
        if row is None:
            return False
        await self.db.delete(row)
        await self.db.commit()
        return True

    async def count(self) -> int:
        from sqlalchemy import func
        return int(await self.db.scalar(select(func.count()).select_from(CarouselTable)) or 0)


class PostgresPasoConfigRepository(PasoConfigRepository):
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list_by_tipo(self, tipo: str) -> list[PasoConfig]:
        q = select(PasoConfigTable).where(PasoConfigTable.tipo_formulario == tipo).order_by(PasoConfigTable.paso)
        return [_to_paso(r) for r in (await self.db.execute(q)).scalars().all()]

    async def list_all(self) -> list[PasoConfig]:
        q = select(PasoConfigTable).order_by(PasoConfigTable.tipo_formulario, PasoConfigTable.paso)
        return [_to_paso(r) for r in (await self.db.execute(q)).scalars().all()]

    async def save(self, paso: PasoConfig) -> PasoConfig:
        row = await self.db.get(PasoConfigTable, paso.id)
        if row is None:
            row = PasoConfigTable(id=paso.id)
            self.db.add(row)
        row.paso, row.tipo_formulario, row.titulo = paso.paso, paso.tipo_formulario, paso.titulo
        row.descripcion, row.icono = paso.descripcion, paso.icono
        await self.db.commit()
        await self.db.refresh(row)
        return _to_paso(row)

    async def delete(self, paso_id: str) -> bool:
        row = await self.db.get(PasoConfigTable, paso_id)
        if row is None:
            return False
        await self.db.delete(row)
        await self.db.commit()
        return True


class PostgresSeccionConfigRepository(SeccionConfigRepository):
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list_by_tipo(self, tipo: str) -> list[SeccionConfig]:
        q = select(SeccionConfigTable).where(SeccionConfigTable.tipo_formulario == tipo).order_by(SeccionConfigTable.paso, SeccionConfigTable.orden)
        return [_to_seccion(r) for r in (await self.db.execute(q)).scalars().all()]

    async def list_all(self) -> list[SeccionConfig]:
        q = select(SeccionConfigTable).order_by(SeccionConfigTable.tipo_formulario, SeccionConfigTable.paso, SeccionConfigTable.orden)
        return [_to_seccion(r) for r in (await self.db.execute(q)).scalars().all()]

    async def save(self, seccion: SeccionConfig) -> SeccionConfig:
        row = await self.db.get(SeccionConfigTable, seccion.id)
        if row is None:
            row = SeccionConfigTable(id=seccion.id)
            self.db.add(row)
        row.tipo_formulario, row.titulo, row.paso = seccion.tipo_formulario, seccion.titulo, seccion.paso
        row.orden, row.descripcion = seccion.orden, seccion.descripcion
        row.icono, row.is_active = seccion.icono, seccion.is_active
        await self.db.commit()
        await self.db.refresh(row)
        return _to_seccion(row)

    async def delete(self, seccion_id: str) -> bool:
        row = await self.db.get(SeccionConfigTable, seccion_id)
        if row is None:
            return False
        await self.db.delete(row)
        await self.db.commit()
        return True


class PostgresConfiguracionGlobalRepository(ConfiguracionGlobalRepository):
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_singleton(self) -> Optional[ConfiguracionGlobal]:
        q = select(ConfiguracionGlobalTable).limit(1)
        row = (await self.db.execute(q)).scalars().first()
        return _to_config(row) if row else None

    async def save(self, config: ConfiguracionGlobal) -> ConfiguracionGlobal:
        row = await self.db.get(ConfiguracionGlobalTable, config.id)
        if row is None:
            row = ConfiguracionGlobalTable(id=config.id)
            self.db.add(row)
        row.encuesta_egresados_activa = config.encuesta_egresados_activa
        row.encuesta_empleadores_activa = config.encuesta_empleadores_activa
        row.updated_by = config.updated_by
        await self.db.commit()
        await self.db.refresh(row)
        return _to_config(row)


class PostgresPerfilPublicoConfigRepository(PerfilPublicoConfigRepository):
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list_by_egresado(self, egresado_id: str) -> list[PerfilPublicoConfig]:
        q = select(PerfilPublicoConfigTable).where(PerfilPublicoConfigTable.egresado_id == egresado_id).order_by(PerfilPublicoConfigTable.orden)
        return [_to_perfil(r) for r in (await self.db.execute(q)).scalars().all()]

    async def upsert(self, cfg: PerfilPublicoConfig) -> PerfilPublicoConfig:
        from sqlalchemy import and_
        q = select(PerfilPublicoConfigTable).where(and_(
            PerfilPublicoConfigTable.egresado_id == cfg.egresado_id,
            PerfilPublicoConfigTable.campo_id == cfg.campo_id))
        row = (await self.db.execute(q)).scalars().first()
        if row is None:
            row = PerfilPublicoConfigTable(id=cfg.id, egresado_id=cfg.egresado_id, campo_id=cfg.campo_id)
            self.db.add(row)
        row.visible, row.orden = cfg.visible, cfg.orden
        await self.db.commit()
        await self.db.refresh(row)
        return _to_perfil(row)
