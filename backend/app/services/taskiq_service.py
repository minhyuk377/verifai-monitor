"""TaskIQ service for analyzing Redis streams."""

import json
from typing import Any, Dict, List, Optional, Tuple, Union
from datetime import datetime

from app.config import settings
from app.services.redis_service import redis_service


class TaskIQService:
    """Service for TaskIQ stream analysis."""

    @property
    def stream_name(self) -> str:
        """Get the TaskIQ stream name."""
        return settings.TASKIQ_STREAM_NAME

    @property
    def group_name(self) -> str:
        """Get the TaskIQ consumer group name."""
        return settings.TASKIQ_GROUP_NAME

    async def get_stream_info(self) -> Dict[str, Any]:
        """Get TaskIQ stream information using XINFO STREAM."""
        try:
            info = await redis_service.client.xinfo_stream(self.stream_name)
            return {
                "length": info.get("length", 0),
                "radix_tree_keys": info.get("radix-tree-keys", 0),
                "radix_tree_nodes": info.get("radix-tree-nodes", 0),
                "last_generated_id": info.get("last-generated-id", "0-0"),
                "groups": info.get("groups", 0),
                "first_entry": self._format_entry(info.get("first-entry")),
                "last_entry": self._format_entry(info.get("last-entry")),
            }
        except Exception as e:
            # Stream might not exist yet
            return {
                "length": 0,
                "radix_tree_keys": 0,
                "radix_tree_nodes": 0,
                "last_generated_id": "0-0",
                "groups": 0,
                "first_entry": None,
                "last_entry": None,
                "error": str(e),
            }

    def _format_entry(self, entry: Any) -> Optional[Dict[str, Any]]:
        """Format a stream entry."""
        if not entry:
            return None

        entry_id = entry[0] if isinstance(entry, (list, tuple)) else None
        data = entry[1] if isinstance(entry, (list, tuple)) and len(entry) > 1 else {}

        # Parse timestamp from entry ID
        timestamp: Optional[str] = None
        if entry_id and "-" in str(entry_id):
            try:
                ts_ms = int(str(entry_id).split("-")[0])
                timestamp = datetime.fromtimestamp(ts_ms / 1000).isoformat()
            except (ValueError, TypeError):
                pass

        # Try to parse task data
        # TaskIQ uses "data" field in the stream entries
        task_data: Optional[Dict[str, Any]] = None
        if isinstance(data, dict):
            raw_data = data.get("data") or data.get("message")
            if raw_data:
                try:
                    task_data = json.loads(raw_data)
                except (json.JSONDecodeError, TypeError):
                    task_data = {"raw": raw_data}

        return {
            "id": entry_id,
            "timestamp": timestamp,
            "data": task_data,
        }

    async def get_groups_info(self) -> List[Dict[str, Any]]:
        """Get consumer groups information using XINFO GROUPS."""
        try:
            groups = await redis_service.client.xinfo_groups(self.stream_name)
            return [
                {
                    "name": g.get("name", "unknown"),
                    "consumers": g.get("consumers", 0),
                    "pending": g.get("pending", 0),
                    "last_delivered_id": g.get("last-delivered-id", "0-0"),
                    "entries_read": g.get("entries-read"),
                    "lag": g.get("lag"),
                }
                for g in groups
            ]
        except Exception as e:
            return [{"error": str(e)}]

    async def get_consumers_info(self) -> List[Dict[str, Any]]:
        """Get consumers information using XINFO CONSUMERS."""
        try:
            consumers = await redis_service.client.xinfo_consumers(
                self.stream_name,
                self.group_name,
            )
            return [
                {
                    "name": c.get("name", "unknown"),
                    "pending": c.get("pending", 0),
                    "idle": c.get("idle", 0),
                    "idle_seconds": c.get("idle", 0) / 1000,
                    "inactive": c.get("inactive"),
                }
                for c in consumers
            ]
        except Exception as e:
            return [{"error": str(e)}]

    async def get_pending_summary(self) -> Dict[str, Any]:
        """Get pending messages summary using XPENDING."""
        try:
            pending = await redis_service.client.xpending(
                self.stream_name,
                self.group_name,
            )
            # XPENDING returns: [count, min_id, max_id, [[consumer, count], ...]]
            if not pending:
                return {
                    "count": 0,
                    "min_id": None,
                    "max_id": None,
                    "consumers": [],
                }

            return {
                "count": pending.get("pending", 0),
                "min_id": pending.get("min"),
                "max_id": pending.get("max"),
                "consumers": [
                    {"name": c["name"], "pending": c["pending"]}
                    for c in pending.get("consumers", [])
                ],
            }
        except Exception as e:
            return {"count": 0, "error": str(e)}

    async def get_recent_tasks(
        self,
        count: int = 100,
        start: str = "+",
        end: str = "-",
    ) -> List[Dict[str, Any]]:
        """Get recent tasks from stream using XREVRANGE."""
        try:
            entries = await redis_service.client.xrevrange(
                self.stream_name,
                max=start,
                min=end,
                count=count,
            )

            tasks = []
            for entry_id, data in entries:
                task = self._format_entry((entry_id, data))
                if task:
                    tasks.append(task)

            return tasks
        except Exception as e:
            return [{"error": str(e)}]

    async def get_task_stats(self) -> Dict[str, Any]:
        """Get task statistics by type."""
        tasks = await self.get_recent_tasks(count=200)
        stats: Dict[str, int] = {}

        for task in tasks:
            if "error" in task:
                continue
            data = task.get("data", {})
            if isinstance(data, dict):
                task_name = data.get("task_name", "unknown")
                stats[task_name] = stats.get(task_name, 0) + 1

        return {
            "total": len(tasks),
            "by_type": stats,
        }


# Singleton instance
taskiq_service = TaskIQService()
