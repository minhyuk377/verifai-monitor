"""Worker status API routes."""

from typing import Any, Dict, List

from fastapi import APIRouter

from app.services.worker_service import worker_service

router = APIRouter()


@router.get("/summary")
async def get_worker_summary() -> Dict[str, Any]:
    """Get worker summary by status.

    Returns counts of active, stale, and recovery workers.
    """
    return await worker_service.get_worker_summary()


@router.get("")
async def get_all_workers() -> List[Dict[str, Any]]:
    """Get all workers with classification.

    Returns list of workers with their status classification:
    - active: idle < 60 seconds
    - stale_recent: 60s < idle < 1 hour
    - stale_old: idle > 1 hour
    - recovery: name starts with "recovery-"
    """
    return await worker_service.get_all_workers()


@router.get("/active")
async def get_active_workers() -> List[Dict[str, Any]]:
    """Get only active workers."""
    return await worker_service.get_active_workers()
