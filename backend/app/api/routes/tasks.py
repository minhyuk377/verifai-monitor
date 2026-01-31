"""Task history API routes."""

from typing import Any, Dict, Optional

from fastapi import APIRouter, Query

from app.services.taskiq_service import taskiq_service

router = APIRouter()


@router.get("")
async def get_tasks(
    count: int = Query(default=50, ge=1, le=200),
    task_name: Optional[str] = Query(default=None, description="Filter by task name"),
) -> Dict[str, Any]:
    """Get task history with optional filtering.

    Args:
        count: Maximum number of tasks to retrieve
        task_name: Optional task name filter
    """
    tasks = await taskiq_service.get_recent_tasks(count=count * 2 if task_name else count)

    # Apply filter if specified
    if task_name:
        filtered = []
        for task in tasks:
            if "error" in task:
                continue
            data = task.get("data", {})
            if isinstance(data, dict) and data.get("task_name") == task_name:
                filtered.append(task)
                if len(filtered) >= count:
                    break
        tasks = filtered

    return {
        "tasks": tasks[:count],
        "count": len(tasks[:count]),
        "filter": {"task_name": task_name} if task_name else None,
    }


@router.get("/stats")
async def get_task_stats() -> Dict[str, Any]:
    """Get task statistics by type."""
    return await taskiq_service.get_task_stats()
