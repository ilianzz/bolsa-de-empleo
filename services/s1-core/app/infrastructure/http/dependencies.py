"""
Dependencies hexagonal Fase 5 – JWT + RBAC con Postgres (dual-write)
Mirror backend/app/dependencies.py pero con DualWriteUserRepository
"""
import hmac
import os

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.database.postgres import get_db
from app.infrastructure.security.security import verify_token, is_token_revoked
from app.infrastructure.adapters.persistence.dual_write.user_dual import DualWriteUserRepository

security = HTTPBearer(auto_error=False)

ROLE_HIERARCHY = {"dev": 0, "admin": 1, "directivo": 2, "egresado": 3, "empresa": 4, "consultor": 5}


async def get_current_user(request: Request, credentials: HTTPAuthorizationCredentials | None = Depends(security), db: AsyncSession = Depends(get_db)):
    token = None
    if credentials and credentials.credentials:
        token = credentials.credentials
    else:
        token = request.cookies.get("access_token")
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="No autenticado", headers={"WWW-Authenticate": "Bearer"})

    payload = verify_token(token, token_type="access")
    if not payload:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token inválido o expirado", headers={"WWW-Authenticate": "Bearer"})

    jti = payload.get("jti")
    if jti and await is_token_revoked(jti):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token revocado", headers={"WWW-Authenticate": "Bearer"})

    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token sin sub")

    repo = DualWriteUserRepository(db)
    user = await repo.find_by_id(user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Usuario no encontrado")
    if user.is_deleted:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Account has been deleted.", headers={"WWW-Authenticate": "Bearer"})
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Usuario desactivado")
    return user


async def get_current_user_optional(request: Request, credentials: HTTPAuthorizationCredentials | None = Depends(security), db: AsyncSession = Depends(get_db)):
    try:
        return await get_current_user(request, credentials, db)
    except HTTPException:
        return None


def require_roles(*roles: str):
    async def _check(current_user = Depends(get_current_user)):
        if current_user.rol.value not in roles:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=f"Se requiere rol: {', '.join(roles)}")
        return current_user
    return _check


def require_hierarchy(*roles: str):
    min_level = min(ROLE_HIERARCHY[r] for r in roles)
    async def _check(current_user = Depends(get_current_user)):
        if current_user.rol.value in roles:
            return current_user
        lvl = ROLE_HIERARCHY.get(current_user.rol.value)
        if lvl is not None and lvl < min_level:
            return current_user
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=f"Se requiere rol: {', '.join(roles)}")
    return _check


require_admin = require_roles("admin")
require_egresado = require_hierarchy("egresado")
require_empresa = require_roles("empresa")
require_directivo_or_admin = require_roles("directivo", "admin")
require_consultor_or_admin = require_roles("consultor", "admin")


def require_service_token(request: Request):
    """Valida X-Service-Token para callbacks internos S3→S1 (Fase 5)."""
    token = request.headers.get("X-Service-Token") or request.headers.get("x-service-token")
    expected = os.getenv("S3_SERVICE_TOKEN") or os.getenv("SERVICE_TOKEN")
    if not expected:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Service token no configurado")
    if not token or not hmac.compare_digest(token, expected):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Service token inválido")
    return True
