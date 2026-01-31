"""TaskIQ stream API routes."""

from typing import Any, Dict, List

from fastapi import APIRouter, Query

from app.services.taskiq_service import taskiq_service

router = APIRouter()


@router.get("/stream")
async def get_stream_info() -> Dict[str, Any]:
    """Get TaskIQ stream information.

    Returns stream length, groups count, and first/last entries.
    """
    return await taskiq_service.get_stream_info()


@router.get("/groups")
async def get_groups_info() -> List[Dict[str, Any]]:
    """Get consumer groups information.

    Returns list of consumer groups with their pending counts.
    """
    return await taskiq_service.get_groups_info()


@router.get("/consumers")
async def get_consumers_info() -> List[Dict[str, Any]]:
    """Get consumers information.

    Returns list of consumers with idle times and pending counts.
    """
    return await taskiq_service.get_consumers_info()


@router.get("/pending")
async def get_pending_summary() -> Dict[str, Any]:
    """Get pending messages summary.

    Returns total pending count and per-consumer breakdown.
    """
    return await taskiq_service.get_pending_summary()


@router.get("/tasks")
async def get_recent_tasks(
    count: int = Query(default=50, ge=1, le=200),
) -> List[Dict[str, Any]]:
    """Get recent tasks from the stream.

    Args:
        count: Number of tasks to retrieve (1-200)
    """
    return await taskiq_service.get_recent_tasks(count=count)


@router.get("/stats")
async def get_task_stats() -> Dict[str, Any]:
    """Get task statistics by type."""
    return await taskiq_service.get_task_stats()
