"""
Redis adapter Fase 5 – simple wrapper con fallback memory
Usado por security (blacklist) y cache
"""
import logging
from typing import Optional

logger = logging.getLogger(__name__)

_client = None
_memory: dict[str, tuple[str, float]] = {}
try:
    import time as _time
except ImportError:
    _time = None  # type: ignore

from app.infrastructure.config.settings import get_settings
settings = get_settings()


def _get_client():
    global _client
    if _client is not None:
        return _client
    if not settings.REDIS_URL:
        return None
    try:
        import redis.asyncio as redis  # type: ignore
        _client = redis.from_url(settings.REDIS_URL, decode_responses=True)
        return _client
    except Exception as e:
        logger.warning(f"Redis no disponible: {e}")
        return None


async def redis_set(key: str, value: str, expire_seconds: int = 300):
    c = _get_client()
    if c:
        try:
            await c.set(key, value, ex=expire_seconds)
            return
        except Exception:
            pass
    # fallback memory
    import time
    _memory[key] = (value, time.time() + expire_seconds)


async def redis_get(key: str) -> Optional[str]:
    c = _get_client()
    if c:
        try:
            v = await c.get(key)
            if v:
                return v
        except Exception:
            pass
    import time
    entry = _memory.get(key)
    if not entry:
        return None
    val, exp = entry
    if time.time() > exp:
        _memory.pop(key, None)
        return None
    return val


async def redis_exists(key: str) -> bool:
    return (await redis_get(key)) is not None


async def redis_delete(key: str):
    c = _get_client()
    if c:
        try:
            await c.delete(key)
        except Exception:
            pass
    _memory.pop(key, None)
