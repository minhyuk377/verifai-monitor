"""Redis service for collecting Redis server information."""

from typing import Any, Dict, Optional

import redis.asyncio as aioredis

from app.config import settings


class RedisService:
    """Service for Redis server information collection."""

    def __init__(self) -> None:
        self._client: Optional[aioredis.Redis] = None

    async def connect(self) -> None:
        """Connect to Redis server."""
        self._client = aioredis.from_url(
            settings.REDIS_URL,
            decode_responses=True,
        )

    async def disconnect(self) -> None:
        """Disconnect from Redis server."""
        if self._client:
            await self._client.aclose()
            self._client = None

    @property
    def client(self) -> aioredis.Redis:
        """Get the Redis client."""
        if not self._client:
            raise RuntimeError("Redis client not connected")
        return self._client

    async def get_info(self, section: Optional[str] = None) -> Dict[str, Any]:
        """Get Redis INFO for a specific section or all sections."""
        if section:
            info = await self.client.info(section)
        else:
            info = await self.client.info()
        return dict(info)

    async def get_memory_info(self) -> Dict[str, Any]:
        """Get Redis memory information."""
        info = await self.get_info("memory")
        return {
            "used_memory": info.get("used_memory", 0),
            "used_memory_human": info.get("used_memory_human", "0B"),
            "used_memory_peak": info.get("used_memory_peak", 0),
            "used_memory_peak_human": info.get("used_memory_peak_human", "0B"),
            "used_memory_rss": info.get("used_memory_rss", 0),
            "used_memory_rss_human": info.get("used_memory_rss_human", "0B"),
            "maxmemory": info.get("maxmemory", 0),
            "maxmemory_human": info.get("maxmemory_human", "0B"),
            "mem_fragmentation_ratio": info.get("mem_fragmentation_ratio", 0),
        }

    async def get_clients_info(self) -> Dict[str, Any]:
        """Get Redis clients information."""
        info = await self.get_info("clients")
        return {
            "connected_clients": info.get("connected_clients", 0),
            "blocked_clients": info.get("blocked_clients", 0),
            "tracking_clients": info.get("tracking_clients", 0),
        }

    async def get_stats_info(self) -> Dict[str, Any]:
        """Get Redis stats information."""
        info = await self.get_info("stats")
        return {
            "total_connections_received": info.get("total_connections_received", 0),
            "total_commands_processed": info.get("total_commands_processed", 0),
            "instantaneous_ops_per_sec": info.get("instantaneous_ops_per_sec", 0),
            "rejected_connections": info.get("rejected_connections", 0),
            "expired_keys": info.get("expired_keys", 0),
            "evicted_keys": info.get("evicted_keys", 0),
            "keyspace_hits": info.get("keyspace_hits", 0),
            "keyspace_misses": info.get("keyspace_misses", 0),
        }

    async def get_keyspace_info(self) -> Dict[str, Any]:
        """Get Redis keyspace information."""
        info = await self.get_info("keyspace")
        keyspace = {}
        for key, value in info.items():
            if key.startswith("db"):
                keyspace[key] = value
        return keyspace

    async def get_server_info(self) -> Dict[str, Any]:
        """Get Redis server information."""
        info = await self.get_info("server")
        return {
            "redis_version": info.get("redis_version", "unknown"),
            "uptime_in_seconds": info.get("uptime_in_seconds", 0),
            "uptime_in_days": info.get("uptime_in_days", 0),
        }

    async def get_full_info(self) -> Dict[str, Any]:
        """Get comprehensive Redis information."""
        return {
            "server": await self.get_server_info(),
            "memory": await self.get_memory_info(),
            "clients": await self.get_clients_info(),
            "stats": await self.get_stats_info(),
            "keyspace": await self.get_keyspace_info(),
        }

    async def scan_keys(
        self,
        pattern: str = "*",
        count: int = 100,
    ) -> Dict[str, int]:
        """Scan keys and return count by pattern prefix."""
        cursor = 0
        key_counts: Dict[str, int] = {}

        while True:
            cursor, keys = await self.client.scan(
                cursor=cursor,
                match=pattern,
                count=count,
            )
            for key in keys:
                # Extract prefix (first part before ":")
                prefix = key.split(":")[0] if ":" in key else key
                key_counts[prefix] = key_counts.get(prefix, 0) + 1

            if cursor == 0:
                break

        return key_counts


# Singleton instance
redis_service = RedisService()
