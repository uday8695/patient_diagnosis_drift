from __future__ import annotations

import json
from dataclasses import dataclass

from app.core.settings import settings


@dataclass
class MemoryStore:
    """Tiny "memo" layer for caching derived artifacts.

    Uses Redis if reachable; otherwise falls back to in-memory dict.
    """

    _redis: object | None
    _fallback: dict[str, str]


    async def get_json(self, key: str) -> dict | None:
        if self._redis is not None:
            try:
                value = await self._redis.get(key)  # type: ignore[attr-defined]
                if value is None:
                    return None
                if isinstance(value, (bytes, bytearray)):
                    value = value.decode("utf-8")
                return json.loads(value)
            except Exception:
                return None

        raw = self._fallback.get(key)
        if raw is None:
            return None
        try:
            return json.loads(raw)
        except Exception:
            return None

    async def set_json(self, key: str, value: dict, ttl_seconds: int | None = None) -> None:
        raw = json.dumps(value)
        if self._redis is not None:
            try:
                if ttl_seconds:
                    await self._redis.setex(key, ttl_seconds, raw)  # type: ignore[attr-defined]
                else:
                    await self._redis.set(key, raw)  # type: ignore[attr-defined]
                return
            except Exception:
                pass

        self._fallback[key] = raw


_memory_store: MemoryStore | None = None


async def get_memory_store() -> MemoryStore:
    global _memory_store
    if _memory_store is not None:
        return _memory_store

    redis_client: object | None = None
    try:
        import redis.asyncio as redis  # type: ignore

        redis_client = redis.from_url(settings.redis_url, encoding="utf-8", decode_responses=False)
        await redis_client.ping()
    except Exception:
        redis_client = None

    _memory_store = MemoryStore(_redis=redis_client, _fallback={})
    return _memory_store
