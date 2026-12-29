"""
OLTVIA — Çok Kiracılı Gerçek Zamanlı İlerleme Yayın Merkezi (ProgressEventHub).

* Öğrenci bir çalışma oturumu eklediğinde, sildiğinde, hedef güncellediğinde
  veya günlük yol haritası görevini tamamladığında:
    1) O öğrenciyi izleyen tüm bağlantılara (Öğrenci, Öğretmen, Veli, Okul İdaresi)
    2) Aynı okulun canlı özetini izleyen Öğretmen / Okul İdaresi kanallarına
  milisaniyeler içinde WebSocket olayı yayınlanır.
"""

from __future__ import annotations

import asyncio
import uuid
from collections import defaultdict
from datetime import UTC, datetime
from typing import Any

from fastapi import WebSocket


class ProgressEventHub:
    """Tenant ve öğrenci bazlı bellek içi asenkron WebSocket yayın yöneticisi."""

    def __init__(self) -> None:
        self._student_channels: dict[tuple[str, str], set[WebSocket]] = defaultdict(set)
        self._overview_channels: dict[str, set[WebSocket]] = defaultdict(set)
        self._lock = asyncio.Lock()

    async def subscribe_student(
        self,
        websocket: WebSocket,
        tenant_id: uuid.UUID,
        student_user_id: uuid.UUID,
    ) -> None:
        key = (str(tenant_id), str(student_user_id))
        async with self._lock:
            self._student_channels[key].add(websocket)

    async def unsubscribe_student(
        self,
        websocket: WebSocket,
        tenant_id: uuid.UUID,
        student_user_id: uuid.UUID,
    ) -> None:
        key = (str(tenant_id), str(student_user_id))
        async with self._lock:
            sockets = self._student_channels.get(key)
            if sockets:
                sockets.discard(websocket)
                if not sockets:
                    self._student_channels.pop(key, None)

    async def subscribe_overview(
        self,
        websocket: WebSocket,
        tenant_id: uuid.UUID,
    ) -> None:
        tkey = str(tenant_id)
        async with self._lock:
            self._overview_channels[tkey].add(websocket)

    async def unsubscribe_overview(
        self,
        websocket: WebSocket,
        tenant_id: uuid.UUID,
    ) -> None:
        tkey = str(tenant_id)
        async with self._lock:
            sockets = self._overview_channels.get(tkey)
            if sockets:
                sockets.discard(websocket)
                if not sockets:
                    self._overview_channels.pop(tkey, None)

    async def broadcast_student_update(
        self,
        tenant_id: uuid.UUID,
        student_user_id: uuid.UUID,
        event_type: str,
        summary: dict[str, Any] | None = None,
    ) -> None:
        """Öğrenci kanalına ve okul özet kanalına anlık olay yayınlar."""
        tkey = str(tenant_id)
        skey = str(student_user_id)
        payload = {
            "type": event_type,
            "tenant_id": tkey,
            "student_id": skey,
            "summary": summary or {},
            "timestamp": datetime.now(UTC).isoformat(),
        }

        async with self._lock:
            student_sockets = list(self._student_channels.get((tkey, skey), ()))
            overview_sockets = list(self._overview_channels.get(tkey, ()))

        targets = list({id(ws): ws for ws in (*student_sockets, *overview_sockets)}.values())
        if not targets:
            return

        dead: list[WebSocket] = []
        for ws in targets:
            try:
                await ws.send_json(payload)
            except Exception:
                dead.append(ws)

        if dead:
            async with self._lock:
                for ws in dead:
                    if (tkey, skey) in self._student_channels:
                        self._student_channels[(tkey, skey)].discard(ws)
                    if tkey in self._overview_channels:
                        self._overview_channels[tkey].discard(ws)


# Uygulama genelinde paylaşılan tekil olay merkezi
progress_hub = ProgressEventHub()
