"""Worker service for classifying and managing workers."""

from typing import Any, Dict, List
from enum import Enum

from app.config import settings
from app.services.taskiq_service import taskiq_service


class WorkerStatus(str, Enum):
    """Worker status classification."""

    ACTIVE = "active"
    STALE_RECENT = "stale_recent"
    STALE_OLD = "stale_old"
    RECOVERY = "recovery"


class WorkerService:
    """Service for worker classification and monitoring."""

    def classify_worker(self, consumer: Dict[str, Any]) -> WorkerStatus:
        """Classify a worker based on its idle time and name.

        Classification criteria:
        - Active: idle < 60 seconds
        - Stale Recent: 60s < idle < 1 hour (recent restart leftover)
        - Stale Old: idle > 1 hour (old deployment leftover)
        - Recovery: name starts with "recovery-" (pending message recovery)
        """
        name = consumer.get("name", "")
        idle_seconds = consumer.get("idle_seconds", 0)

        # Check for recovery workers first
        if name.startswith("recovery-"):
            return WorkerStatus.RECOVERY

        # Classify by idle time
        if idle_seconds < settings.WORKER_ACTIVE_THRESHOLD:
            return WorkerStatus.ACTIVE
        elif idle_seconds < settings.WORKER_STALE_RECENT_THRESHOLD:
            return WorkerStatus.STALE_RECENT
        else:
            return WorkerStatus.STALE_OLD

    async def get_all_workers(self) -> List[Dict[str, Any]]:
        """Get all workers with classification."""
        consumers = await taskiq_service.get_consumers_info()

        workers = []
        for consumer in consumers:
            if "error" in consumer:
                continue

            status = self.classify_worker(consumer)
            workers.append({
                **consumer,
                "status": status.value,
            })

        # Sort by status priority (active first)
        status_priority = {
            WorkerStatus.ACTIVE.value: 0,
            WorkerStatus.STALE_RECENT.value: 1,
            WorkerStatus.RECOVERY.value: 2,
            WorkerStatus.STALE_OLD.value: 3,
        }
        workers.sort(key=lambda w: status_priority.get(w["status"], 99))

        return workers

    async def get_worker_summary(self) -> Dict[str, Any]:
        """Get worker summary by status."""
        workers = await self.get_all_workers()

        summary: Dict[str, Any] = {
            "total": len(workers),
            "active": 0,
            "stale_recent": 0,
            "stale_old": 0,
            "recovery": 0,
            "total_pending": 0,
        }

        for worker in workers:
            status = worker.get("status", "unknown")
            if status in summary:
                summary[status] += 1
            summary["total_pending"] += worker.get("pending", 0)

        return summary

    async def get_active_workers(self) -> List[Dict[str, Any]]:
        """Get only active workers."""
        workers = await self.get_all_workers()
        return [w for w in workers if w.get("status") == WorkerStatus.ACTIVE.value]


# Singleton instance
worker_service = WorkerService()
