import asyncio
import json
from typing import Any, Dict, List, Optional
from app.config import now_vn


class EventBus:
    """Bộ phát sự kiện Server-Sent Events (SSE) thời gian thực cho Văn phòng AI 2D & Auto-Pilot."""

    def __init__(self) -> None:
        self._subscribers: List[asyncio.Queue] = []
        self.autopilot_state: Dict[str, Any] = {
            "running": False,
            "step": 0,
            "total_steps": 4,
            "title": "",
            "detail": "",
            "target_tab": "office",
            "updated_at": now_vn().isoformat(),
        }
        self.last_discord_toast: Optional[Dict[str, Any]] = None

    def subscribe(self) -> asyncio.Queue:
        q: asyncio.Queue = asyncio.Queue(maxsize=100)
        self._subscribers.append(q)
        return q

    def unsubscribe(self, q: asyncio.Queue) -> None:
        if q in self._subscribers:
            self._subscribers.remove(q)

    async def broadcast(self, event_type: str, data: Dict[str, Any]) -> None:
        payload = {
            "type": event_type,
            "timestamp": now_vn().isoformat(),
            "data": data,
        }
        if event_type == "autopilot_progress":
            self.autopilot_state = {**self.autopilot_state, **data, "updated_at": now_vn().isoformat()}
        elif event_type == "discord_toast":
            self.last_discord_toast = {**data, "timestamp": now_vn().isoformat()}

        stale_queues: List[asyncio.Queue] = []
        for q in list(self._subscribers):
            try:
                if q.full():
                    try:
                        q.get_nowait()
                    except asyncio.QueueEmpty:
                        pass
                q.put_nowait(payload)
            except Exception:
                stale_queues.append(q)

        for sq in stale_queues:
            self.unsubscribe(sq)

    @staticmethod
    def format_sse(payload: Dict[str, Any]) -> str:
        json_str = json.dumps(payload, ensure_ascii=False)
        return f"data: {json_str}\n\n"


event_bus = EventBus()
