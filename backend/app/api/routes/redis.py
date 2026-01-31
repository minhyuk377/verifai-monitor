"""Redis statistics API routes."""

from typing import Any, Dict

from fastapi import APIRouter

from app.services.redis_service import redis_service

router = APIRouter()


@router.get("/info")
async def get_redis_info() -> Dict[str, Any]:
    """Get comprehensive Redis server information.

    Returns memory, clients, stats, and keyspace information.
    """
    return await redis_service.get_full_info()


@router.get("/memory")
async def get_redis_memory() -> Dict[str, Any]:
    """Get Redis memory information."""
    return await redis_service.get_memory_info()


@router.get("/clients")
async def get_redis_clients() -> Dict[str, Any]:
    """Get Redis clients information."""
    return await redis_service.get_clients_info()


@router.get("/stats")
async def get_redis_stats() -> Dict[str, Any]:
    """Get Redis stats information."""
    return await redis_service.get_stats_info()


@router.get("/keys")
async def get_redis_keys(pattern: str = "*") -> Dict[str, Any]:
    """Get key counts grouped by prefix.

    Args:
        pattern: Glob pattern to filter keys (default: "*")
    """
    key_counts = await redis_service.scan_keys(pattern=pattern)
    total = sum(key_counts.values())
    return {
        "total": total,
        "by_prefix": key_counts,
    }
