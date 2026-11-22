"""
OLTVIA — Kullanıcı Bazlı Otomatik Kayıt Motoru Testleri (Auto-Save State Tests).

* Kullanıcının arayüz durumunun (filtreler, soru çözme durumu) Redis ve DB'ye anlık kaydı.
* 512 KB sınır denetimi.
* Kullanıcılar arası tam durum izolasyonu.
"""

from __future__ import annotations

import unittest
import uuid
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.context import RequestContext, request_context
from app.models.base import Base
from app.models.tenant import Tenant
from app.models.user import StudentProfile, User
from app.modules.state_sync.service import (
    ProfileStateSyncService,
    StateSyncPayloadTooLargeError,
)


class TestAutoSaveState(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self) -> None:
        self.engine = create_async_engine("sqlite+aiosqlite:///:memory:", echo=False)
        self.session_factory = async_sessionmaker(self.engine, expire_on_commit=False, class_=AsyncSession)

        async with self.engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)

        self.db = self.session_factory()
        self.tenant = Tenant(
            id=uuid.uuid4(),
            name="Test Okulu",
            code="TST-01",
            subdomain="testokul",
        )
        self.db.add(self.tenant)

        # Öğrenci 1
        self.user_1 = User(id=uuid.uuid4(), tenant_id=self.tenant.id, role="student", full_name="Ali V.", hashed_password="pw")
        # Öğrenci 2
        self.user_2 = User(id=uuid.uuid4(), tenant_id=self.tenant.id, role="student", full_name="Ayşe D.", hashed_password="pw")
        self.db.add_all([self.user_1, self.user_2])
        await self.db.flush()

        self.sp_1 = StudentProfile(tenant_id=self.tenant.id, user_id=self.user_1.id, student_number="101")
        self.sp_2 = StudentProfile(tenant_id=self.tenant.id, user_id=self.user_2.id, student_number="102")
        self.db.add_all([self.sp_1, self.sp_2])
        await self.db.commit()

    async def asyncTearDown(self) -> None:
        await self.db.close()
        await self.engine.dispose()

    async def test_01_save_and_retrieve_user_state(self) -> None:
        """Kullanıcının kaydettiği UI/çalışma durumu başarıyla geri okunabilmelidir."""
        service = ProfileStateSyncService(self.db)
        ctx = RequestContext(tenant_id=self.tenant.id, user_id=self.user_1.id, role="student")

        with request_context(ctx):
            state_data = {
                "active_tab": "matematik",
                "question_index": 14,
                "draft_answer": "C",
                "theme_mode": "liquid_glass_purple",
            }
            saved = await service.save_state(state_data)
            self.assertEqual(saved, state_data)

            # Geri oku
            loaded = await service.get_state()
            self.assertEqual(loaded["active_tab"], "matematik")
            self.assertEqual(loaded["question_index"], 14)

    async def test_02_user_state_isolation(self) -> None:
        """Kullanıcı 1'in kaydettiği durum, Kullanıcı 2'nin durumundan tamamen izoledir."""
        service = ProfileStateSyncService(self.db)

        # Kullanıcı 1 kaydı
        ctx_1 = RequestContext(tenant_id=self.tenant.id, user_id=self.user_1.id, role="student")
        with request_context(ctx_1):
            await service.save_state({"ali_progress": "Sayfa 45"})

        # Kullanıcı 2 kaydı
        ctx_2 = RequestContext(tenant_id=self.tenant.id, user_id=self.user_2.id, role="student")
        with request_context(ctx_2):
            await service.save_state({"ayse_progress": "Sayfa 90"})

        # Doğrulama: Birbirlerinin verisine sızamazlar
        with request_context(ctx_1):
            s1 = await service.get_state()
            self.assertEqual(s1.get("ali_progress"), "Sayfa 45")
            self.assertNotIn("ayse_progress", s1)

        with request_context(ctx_2):
            s2 = await service.get_state()
            self.assertEqual(s2.get("ayse_progress"), "Sayfa 90")
            self.assertNotIn("ali_progress", s2)

    async def test_03_payload_too_large_rejection(self) -> None:
        """512 KB sınırını aşan durum verisi reddedilmelidir."""
        service = ProfileStateSyncService(self.db)
        ctx = RequestContext(tenant_id=self.tenant.id, user_id=self.user_1.id, role="student")

        with request_context(ctx):
            huge_data = {"giant_blob": "x" * (600 * 1024)}
            with self.assertRaises(StateSyncPayloadTooLargeError):
                await service.save_state(huge_data)


if __name__ == "__main__":
    unittest.main()
