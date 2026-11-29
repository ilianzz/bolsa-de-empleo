"""
Helpers auth Fase 6 – deriva egresado_id/empresa_id propios desde el JWT.
"""
from fastapi import Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.database.postgres import get_db
from app.infrastructure.http.dependencies import get_current_user
from app.infrastructure.adapters.persistence.postgres.models import EgresadoTable, EmpresaTable


async def own_egresado_id(current_user=Depends(get_current_user),
        db: AsyncSession = Depends(get_db)) -> str:
    """Egresado dueño del token. Admin puede pasar egresado_id por query (ver routers)."""
    if getattr(current_user.rol, "value", current_user.rol) == "admin":
        return ""
    q = select(EgresadoTable.id).where(EgresadoTable.user_id == current_user.id)
    row = (await db.execute(q)).scalar()
    if not row:
        raise HTTPException(status_code=403, detail="Usuario sin ficha de egresado")
    return str(row)


async def own_empresa_id(current_user=Depends(get_current_user),
        db: AsyncSession = Depends(get_db)) -> str:
    if getattr(current_user.rol, "value", current_user.rol) == "admin":
        return ""
    q = select(EmpresaTable.id).where(EmpresaTable.user_id == current_user.id)
    row = (await db.execute(q)).scalar()
    if not row:
        raise HTTPException(status_code=403, detail="Usuario sin ficha de empresa")
    return str(row)


def is_admin(user) -> bool:
    return getattr(user.rol, "value", user.rol) == "admin"
