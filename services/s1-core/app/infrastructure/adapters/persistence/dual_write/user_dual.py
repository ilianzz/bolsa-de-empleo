import logging
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.domain.entities.user import User
from app.application.ports.out.user_repository import UserRepository
from app.infrastructure.adapters.persistence.postgres.models import UserTable
from app.infrastructure.adapters.persistence.dual_write.mongo_mirror import get_mirror

logger = logging.getLogger(__name__)


def _to_entity(row: UserTable) -> User:
    from libs.shared.enums import RolUsuario
    return User(
        id=row.id, email=row.email, password_hash=row.password_hash,
        rol=RolUsuario(row.rol), is_active=row.is_active, is_verified=row.is_verified,
        is_deleted=row.is_deleted, must_change_password=row.must_change_password,
        totp_secret=row.totp_secret, is_2fa_enabled=row.is_2fa_enabled,
        created_at=row.created_at, last_login=row.last_login,
    )


class DualWriteUserRepository(UserRepository):
    def __init__(self, db: AsyncSession):
        self.db = db
        self.mirror = get_mirror()

    async def find_by_id(self, user_id: str) -> Optional[User]:
        row = await self.db.get(UserTable, user_id)
        return _to_entity(row) if row else None

    async def find_by_email(self, email: str) -> Optional[User]:
        q = select(UserTable).where(UserTable.email == email)
        row = (await self.db.execute(q)).scalars().first()
        return _to_entity(row) if row else None

    async def exists_by_email(self, email: str) -> bool:
        q = select(UserTable).where(UserTable.email == email)
        return (await self.db.execute(q)).scalars().first() is not None

    async def save(self, user: User) -> User:
        row = await self.db.get(UserTable, user.id)
        data = {
            "id": user.id, "email": user.email, "password_hash": user.password_hash,
            "rol": user.rol.value, "is_active": user.is_active, "is_verified": user.is_verified,
            "is_deleted": user.is_deleted, "must_change_password": user.must_change_password,
            "totp_secret": user.totp_secret, "is_2fa_enabled": user.is_2fa_enabled,
            "created_at": user.created_at, "last_login": user.last_login,
        }
        if row:
            for k, v in data.items():
                setattr(row, k, v)
        else:
            row = UserTable(**data)  # type: ignore
            self.db.add(row)
        await self.db.commit()
        await self.db.refresh(row)
        if self.mirror:
            await self.mirror.upsert("users", user.id, {**data, "_id": user.id, "rol": user.rol.value})
        return _to_entity(row)
