"""
Security utils – Fase 5 endurecido
Mirror backend/app/utils/security.py con settings hexagonales s1-core
"""
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional
import uuid

import bcrypt
from jose import JWTError, jwt

from app.infrastructure.config.settings import get_settings

settings = get_settings()


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def create_access_token(data: Dict[str, Any], expires_delta: Optional[timedelta] = None) -> tuple[str, str]:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (expires_delta or timedelta(minutes=settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES))
    jti = str(uuid.uuid4())
    to_encode.update({"exp": expire, "type": "access", "jti": jti})
    return jwt.encode(to_encode, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM), jti


def create_refresh_token(data: Dict[str, Any]) -> tuple[str, str]:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(days=settings.JWT_REFRESH_TOKEN_EXPIRE_DAYS)
    jti = str(uuid.uuid4())
    to_encode.update({"exp": expire, "type": "refresh", "jti": jti})
    return jwt.encode(to_encode, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM), jti


def create_2fa_temp_token(user_id: str) -> tuple[str, str]:
    """Token temporal (5 min) para completar el segundo factor TOTP."""
    to_encode = {"sub": user_id}
    expire = datetime.now(timezone.utc) + timedelta(minutes=5)
    jti = str(uuid.uuid4())
    to_encode.update({"exp": expire, "type": "2fa_pending", "jti": jti})
    return jwt.encode(to_encode, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM), jti


def decode_token(token: str) -> Dict[str, Any]:
    return jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])


def verify_token(token: str, token_type: str = "access") -> Optional[Dict[str, Any]]:
    try:
        payload = decode_token(token)
        if payload.get("type") != token_type:
            return None
        return payload
    except JWTError:
        return None


async def revoke_token(jti: str, expire_seconds: int = 3600) -> None:
    try:
        from app.infrastructure.adapters.cache.redis_adapter import redis_set
        await redis_set(f"blacklist:{jti}", "1", expire_seconds)
    except Exception:
        pass


async def is_token_revoked(jti: str) -> bool:
    if not jti:
        return False
    try:
        from app.infrastructure.adapters.cache.redis_adapter import redis_exists
        return await redis_exists(f"blacklist:{jti}")
    except Exception:
        return False


def get_token_remaining_ttl(payload: Dict[str, Any]) -> int:
    try:
        exp = payload.get("exp")
        if not exp:
            return 3600
        now = datetime.now(timezone.utc).timestamp()
        return max(int(exp - now), 60)
    except Exception:
        return 3600
