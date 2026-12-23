"""Öğretmen müdahalesi: şube kapsamı, okul izolasyonu ve teslim edilen kayıtlar."""

from __future__ import annotations

import unittest
import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

import app.models  # noqa: F401  (tüm tablolar metadata'ya kaydolsun)
from app.core.context import RequestContext, request_context
from app.core.exceptions import NotFoundError
from app.models.base import Base
from app.models.branch import Branch, BranchTeacherAssignment
from app.models.messaging import DirectMessage, DirectThread
from app.models.notification import Notification
from app.models.teacher_records import BranchSchedule
from app.models.tenant import Tenant
from app.models.user import StudentProfile, User
from app.modules.teacher.interventions import InterventionRequest, intervene, list_my_students


class TestTeacherInterventions(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self) -> None:
        self.engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        async with self.engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        self.db = async_sessionmaker(self.engine, expire_on_commit=False, class_=AsyncSession)()
        school, other_school = uuid.uuid4(), uuid.uuid4()
        self.db.add_all([
            Tenant(id=school, name="Test", code="TST-01", subdomain="test"),
            Tenant(id=other_school, name="Diğer", code="TST-02", subdomain="diger"),
        ])
        teacher = User(id=uuid.uuid4(), tenant_id=school, role="teacher", full_name="Burak", hashed_password="x")
        self.db.add(teacher)
        self.assigned = self._student(school, "12-A", "Elif")
        self.scheduled = self._student(school, "11-C", "Kerem")
        self.foreign_branch = self._student(school, "10-B", "Zeynep")
        self.other_school = self._student(other_school, "12-A", "Mert")
        self.db.add_all([
            BranchTeacherAssignment(tenant_id=school, branch_id=self.assigned[1], teacher_user_id=teacher.id),
            BranchSchedule(
                tenant_id=school, branch_id=self.scheduled[1], day_of_week=1, slot_number=1, teacher_user_id=teacher.id
            ),
        ])
        await self.db.commit()
        self.teacher = RequestContext(tenant_id=school, user_id=teacher.id, role="teacher")

    def _student(self, tenant_id: uuid.UUID, branch_name: str, name: str) -> tuple[uuid.UUID, uuid.UUID]:
        """Şubesiyle birlikte öğrenci ekler; (öğrenci, şube) kimliklerini döndürür."""
        branch_id, user_id = uuid.uuid4(), uuid.uuid4()
        self.db.add_all([
            Branch(id=branch_id, tenant_id=tenant_id, name=branch_name, grade_level=int(branch_name.split("-")[0])),
            User(id=user_id, tenant_id=tenant_id, role="student", full_name=name, hashed_password="x"),
            StudentProfile(tenant_id=tenant_id, user_id=user_id, student_number=name, branch_id=branch_id),
        ])
        return user_id, branch_id

    async def _count(self, model: type) -> int:
        return await self.db.scalar(select(func.count()).select_from(model))

    @staticmethod
    def _request(kind: str, *students: uuid.UUID) -> InterventionRequest:
        return InterventionRequest(student_user_ids=list(students), kind=kind, title="Türev", text="Konuşalım mı?")

    async def asyncTearDown(self) -> None:
        await self.db.close()
        await self.engine.dispose()

    async def test_lists_only_assigned_or_scheduled_branches(self) -> None:
        with request_context(self.teacher):
            names = [s["full_name"] for s in await list_my_students(self.db)]
        self.assertEqual(names, ["Elif", "Kerem"])

    async def test_message_reuses_one_thread_and_counts_unread(self) -> None:
        with request_context(self.teacher):
            await intervene(self.db, self._request("message", self.assigned[0]))
            await intervene(self.db, self._request("message", self.assigned[0]))
        thread = (await self.db.execute(select(DirectThread))).scalars().one()
        self.assertEqual((thread.student_user_id, thread.student_unread), (self.assigned[0], 2))
        self.assertEqual(await self._count(DirectMessage), 2)

    async def test_etut_and_test_reach_each_selected_student(self) -> None:
        with request_context(self.teacher):
            for kind in ("etut", "test"):
                result = await intervene(self.db, self._request(kind, self.assigned[0], self.scheduled[0]))
                self.assertEqual(result["delivered"], 2)
        sent = (await self.db.execute(select(Notification))).scalars().all()
        self.assertEqual({n.recipient_user_id for n in sent}, {self.assigned[0], self.scheduled[0]})
        self.assertEqual({n.category for n in sent}, {"lesson", "assignment"})
        self.assertEqual({n.sender_name for n in sent}, {"Burak"})

    async def test_out_of_scope_student_blocks_the_whole_send(self) -> None:
        with request_context(self.teacher):
            for outsider in (self.foreign_branch[0], self.other_school[0], uuid.uuid4()):
                for kind in ("message", "test"):
                    with self.assertRaises(NotFoundError):
                        await intervene(self.db, self._request(kind, self.assigned[0], outsider))
        self.assertEqual(await self._count(DirectThread), 0)
        self.assertEqual(await self._count(Notification), 0)


if __name__ == "__main__":
    unittest.main()
