"""Canlı özet kanalının yetki süzgeci ve gerçek okula sahte ödev yazılmaması."""

from __future__ import annotations

import unittest
import uuid
from contextlib import asynccontextmanager
from unittest.mock import patch

from fastapi import WebSocketDisconnect
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

import app.models  # noqa: F401  (tüm tablolar metadata'ya kaydolsun)
from app.core.security import issue_token_pair
from app.models.base import Base
from app.models.branch import Branch, BranchTeacherAssignment
from app.models.teacher_records import TaskAssignment
from app.models.tenant import Tenant
from app.models.user import StudentProfile, User
from app.modules.progress import router as progress_router
from app.modules.progress.hub import ProgressEventHub
from app.modules.tasks.service import (
    get_admin_tasks_overview,
    get_student_tasks_snapshot,
    get_teacher_tasks_overview,
)
from app.seeds.demo_seed import seed_demo_tasks


class FakeSocket:
    """Bağlandıktan sonra `on_ready` çalıştırıp kopan en küçük WebSocket taklidi."""

    def __init__(self, on_ready=None) -> None:
        self.cookies: dict[str, str] = {}
        self.accepted = False
        self.sent: list[dict] = []
        self._on_ready = on_ready

    async def accept(self) -> None:
        self.accepted = True

    async def close(self, code: int = 1000) -> None:
        pass

    async def send_json(self, data: dict) -> None:
        self.sent.append(data)

    async def receive_text(self) -> str:
        if self._on_ready:
            await self._on_ready()
        raise WebSocketDisconnect()


class TestProgressChannelAndDemoTasks(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self) -> None:
        self.engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        async with self.engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        self.db = async_sessionmaker(self.engine, expire_on_commit=False, class_=AsyncSession)()

        self.school = uuid.uuid4()
        self.teacher = uuid.uuid4()
        my_branch, other_branch = uuid.uuid4(), uuid.uuid4()
        self.mine, self.not_mine = uuid.uuid4(), uuid.uuid4()
        self.db.add_all([
            Tenant(id=self.school, name="Gerçek Okul", code="GRC-01", subdomain="gercek"),
            User(id=self.teacher, tenant_id=self.school, role="teacher", full_name="Ayşe", hashed_password="x"),
            Branch(id=my_branch, tenant_id=self.school, name="12-A", grade_level=12),
            Branch(id=other_branch, tenant_id=self.school, name="11-B", grade_level=11),
            BranchTeacherAssignment(tenant_id=self.school, branch_id=my_branch, teacher_user_id=self.teacher),
        ])
        for uid, branch in ((self.mine, my_branch), (self.not_mine, other_branch)):
            self.db.add_all([
                User(id=uid, tenant_id=self.school, role="student", full_name="Öğrenci", hashed_password="x"),
                StudentProfile(tenant_id=self.school, user_id=uid, student_number=uid.hex[:8], branch_id=branch),
            ])
        await self.db.commit()

    async def asyncTearDown(self) -> None:
        await self.db.close()
        await self.engine.dispose()

    async def _overview_events(self, role: str, user_id: uuid.UUID | None = None) -> tuple[bool, set[str]]:
        """Rolü özet kanalına bağlar, iki öğrenci için olay yayınlar; (kabul, görülen öğrenciler) döner."""
        hub = ProgressEventHub()

        async def broadcast() -> None:
            for sid in (self.mine, self.not_mine):
                await hub.broadcast_student_update(self.school, sid, "task_graded", {"score": 80})

        @asynccontextmanager
        async def session(**_):
            yield self.db

        token = issue_token_pair(
            user_id=user_id or uuid.uuid4(), tenant_id=self.school, role=role, tenant_subdomain="gercek"
        ).access.token
        ws = FakeSocket(broadcast)
        with patch.object(progress_router, "progress_hub", hub), patch.object(
            progress_router, "tenant_session", session
        ):
            await progress_router.progress_realtime_ws(
                ws, token=token, student_id=None, scope="overview", school_code=None
            )
        self.assertFalse(hub._overview_channels, "bağlantı kapanınca abonelik kalmamalı")
        return ws.accepted, {e["student_id"] for e in ws.sent if e["type"] == "task_graded"}

    async def test_parent_and_student_cannot_join_overview(self) -> None:
        for role in ("parent", "student"):
            self.assertEqual(await self._overview_events(role), (False, set()), role)

    async def test_teacher_sees_only_own_branch_students(self) -> None:
        self.assertEqual(await self._overview_events("teacher", self.teacher), (True, {str(self.mine)}))

    async def test_teacher_without_branch_sees_nobody(self) -> None:
        self.assertEqual(await self._overview_events("teacher"), (True, set()))

    async def test_school_admin_sees_whole_school(self) -> None:
        self.assertEqual(await self._overview_events("school_admin"), (True, {str(self.mine), str(self.not_mine)}))

    async def _task_count(self) -> int:
        return await self.db.scalar(select(func.count()).select_from(TaskAssignment))

    async def test_opening_screens_never_creates_tasks(self) -> None:
        await get_teacher_tasks_overview(self.db, self.school, self.teacher)
        await get_student_tasks_snapshot(self.db, self.school, self.mine)
        await get_admin_tasks_overview(self.db, self.school)
        self.assertEqual(await self._task_count(), 0)

    async def test_demo_seed_still_creates_tasks_once(self) -> None:
        await seed_demo_tasks(self.db, self.school)
        await seed_demo_tasks(self.db, self.school)
        self.assertEqual(await self._task_count(), 3)


if __name__ == "__main__":
    unittest.main()
