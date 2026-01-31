"""WebSocket endpoint for real-time updates."""

import asyncio
import json
from typing import Any, Dict

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.config import settings
from app.services.redis_service import redis_service
from app.services.taskiq_service import taskiq_service
from app.services.worker_service import worker_service

router = APIRouter()


async def collect_monitor_data() -> Dict[str, Any]:
    """Collect all monitoring data."""
    redis_info = await redis_service.get_full_info()
    stream_info = await taskiq_service.get_stream_info()
    pending_info = await taskiq_service.get_pending_summary()
    worker_summary = await worker_service.get_worker_summary()
    workers = await worker_service.get_all_workers()

    return {
        "redis": redis_info,
        "taskiq": {
            "stream": stream_info,
            "pending": pending_info,
        },
        "workers": {
            "summary": worker_summary,
            "list": workers,
        },
    }


@router.websocket("/ws/monitor")
async def websocket_monitor(websocket: WebSocket) -> None:
    """WebSocket endpoint for real-time monitoring updates.

    Pushes comprehensive monitoring data every WS_UPDATE_INTERVAL seconds.
    """
    await websocket.accept()

    try:
        while True:
            # Collect and send monitoring data
            data = await collect_monitor_data()
            await websocket.send_text(json.dumps(data))

            # Wait for next update interval
            await asyncio.sleep(settings.WS_UPDATE_INTERVAL)

    except WebSocketDisconnect:
        pass
    except Exception:
        # Connection closed or error
        pass
