"""
OLTVIA — Çok Kiracılı Veri İzolasyon Testleri (Tenant Isolation Tests).

Temel İzolasyon Kanıtı:
A okulundaki 10-A şubesindeki "Ahmet" ile B okulundaki 10-A şubesindeki "Ahmet"
aynı tabloda bulunurlar, ancak composite unique kısıtları ve tenant_id filtrelemesi
sayesinde verileri hiçbir koşulda birbirine karışamaz, çakışamaz ve sızamaz.
"""

from __future__ import annotations

import unittest
import uuid
from datetime import UTC, date, datetime
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.context import RequestContext, request_context
from app.core.exceptions import PermissionDeniedError
from app.models.base import Base
from app.models.branch import Branch
from app.models.tenant import Tenant
from app.models.user import ParentProfile, ParentStudentLink, StudentProfile, User
from app.modules.parent.router import get_child_progress


class TestTenantIsolation(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self) -> None:
        # SQLite Async In-Memory Motoru
        self.engine = create_async_engine("sqlite+aiosqlite:///:memory:", echo=False)
        self.session_factory = async_sessionmaker(self.engine, expire_on_commit=False, class_=AsyncSession)

        async with self.engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)

        self.db = self.session_factory()

        # 1. Okul A (Atatürk Anadolu Lisesi)
        self.tenant_a = Tenant(
            id=uuid.uuid4(),
            name="Atatürk Anadolu Lisesi",
            code="ATA-01",
            subdomain="ataturk",
            license_type="devlet_okulu",
            max_students=500,
        )
        # 2. Okul B (Cumhuriyet Fen Lisesi)
        self.tenant_b = Tenant(
            id=uuid.uuid4(),
            name="Cumhuriyet Fen Lisesi",
            code="CUM-01",
            subdomain="cumhuriyet",
            license_type="ozel_okul",
            max_students=1000,
        )
        self.db.add_all([self.tenant_a, self.tenant_b])
        await self.db.commit()

    async def asyncTearDown(self) -> None:
        await self.db.close()
        await self.engine.dispose()

    async def test_01_identical_branch_names_coexist_across_tenants(self) -> None:
        """A ve B okullarında aynı isimli ('10-A') şube aynı anda ve çakışmadan var olabilmelidir."""
        branch_a = Branch(
            id=uuid.uuid4(),
            tenant_id=self.tenant_a.id,
            name="10-A",
            grade_level=10,
            academic_year="2024-2025",
        )
        branch_b = Branch(
            id=uuid.uuid4(),
            tenant_id=self.tenant_b.id,
            name="10-A",
            grade_level=10,
            academic_year="2024-2025",
        )
        self.db.add_all([branch_a, branch_b])
        await self.db.commit()

        # Doğrulama: İki şube de başarıyla kaydedildi
        stmt = select(Branch).where(Branch.name == "10-A")
        res = await self.db.execute(stmt)
        branches = res.scalars().all()
        self.assertEqual(len(branches), 2)
        tenant_ids = {b.tenant_id for b in branches}
        self.assertIn(self.tenant_a.id, tenant_ids)
        self.assertIn(self.tenant_b.id, tenant_ids)

    async def test_02_duplicate_branch_in_same_tenant_is_rejected(self) -> None:
        """Aynı okul içinde aynı yıl ve isimde ('10-A') ikinci bir şube eklenemez (IntegrityError)."""
        b1 = Branch(
            tenant_id=self.tenant_a.id,
            name="10-A",
            grade_level=10,
            academic_year="2024-2025",
        )
        self.db.add(b1)
        await self.db.commit()

        b2 = Branch(
            tenant_id=self.tenant_a.id,
            name="10-A",
            grade_level=10,
            academic_year="2024-2025",
        )
        self.db.add(b2)
        with self.assertRaises(IntegrityError):
            await self.db.commit()
        await self.db.rollback()

    async def test_03_identical_student_names_and_numbers_across_tenants(self) -> None:
        """
        A okulundaki 10-A şubesindeki 1001 nolu 'Ahmet Yılmaz' ile
        B okulundaki 10-A şubesindeki 1001 nolu 'Ahmet Yılmaz' aynı veritabanında
        tamamen bağımsız ve çakışmasız yaşayabilmelidir.
        """
        # Okul A Şubesi & Öğrencisi
        b_a = Branch(id=uuid.uuid4(), tenant_id=self.tenant_a.id, name="10-A", grade_level=10)
        u_a = User(id=uuid.uuid4(), tenant_id=self.tenant_a.id, role="student", full_name="Ahmet Yılmaz", hashed_password="pw")
        self.db.add_all([b_a, u_a])
        await self.db.flush()

        sp_a = StudentProfile(
            tenant_id=self.tenant_a.id,
            user_id=u_a.id,
            student_number="1001",
            grade_level=10,
            branch_id=b_a.id,
            xp_total=1450,
        )
        self.db.add(sp_a)

        # Okul B Şubesi & Öğrencisi
        b_b = Branch(id=uuid.uuid4(), tenant_id=self.tenant_b.id, name="10-A", grade_level=10)
        u_b = User(id=uuid.uuid4(), tenant_id=self.tenant_b.id, role="student", full_name="Ahmet Yılmaz", hashed_password="pw")
        self.db.add_all([b_b, u_b])
        await self.db.flush()

        sp_b = StudentProfile(
            tenant_id=self.tenant_b.id,
            user_id=u_b.id,
            student_number="1001",
            grade_level=10,
            branch_id=b_b.id,
            xp_total=820,
        )
        self.db.add(sp_b)
        await self.db.commit()

        # Doğrulama 1: Okul A bağlamında sorgulama
        stmt_a = (
            select(StudentProfile, User.full_name)
            .join(User, StudentProfile.user_id == User.id)
            .where(StudentProfile.tenant_id == self.tenant_a.id)
        )
        res_a = await self.db.execute(stmt_a)
        rows_a = res_a.all()
        self.assertEqual(len(rows_a), 1)
        self.assertEqual(rows_a[0][0].student_number, "1001")
        self.assertEqual(rows_a[0][0].xp_total, 1450)
        self.assertEqual(rows_a[0][1], "Ahmet Yılmaz")

        # Doğrulama 2: Okul B bağlamında sorgulama
        stmt_b = (
            select(StudentProfile, User.full_name)
            .join(User, StudentProfile.user_id == User.id)
            .where(StudentProfile.tenant_id == self.tenant_b.id)
        )
        res_b = await self.db.execute(stmt_b)
        rows_b = res_b.all()
        self.assertEqual(len(rows_b), 1)
        self.assertEqual(rows_b[0][0].student_number, "1001")
        self.assertEqual(rows_b[0][0].xp_total, 820)
        self.assertEqual(rows_b[0][1], "Ahmet Yılmaz")

    async def test_04_cross_tenant_idor_prevention(self) -> None:
        """
        Okul A'daki bir veli, Okul B'deki bir öğrencinin veya başka bir öğrencinin
        akademik verilerini sorgulamaya çalıştığında PermissionDeniedError almalıdır.
        """
        # Okul A velisi ve öğrencisi
        parent_user = User(id=uuid.uuid4(), tenant_id=self.tenant_a.id, role="parent", full_name="Mehmet Yılmaz", hashed_password="pw")
        student_a = User(id=uuid.uuid4(), tenant_id=self.tenant_a.id, role="student", full_name="Ahmet Yılmaz", hashed_password="pw")
        # Okul B öğrencisi
        student_b = User(id=uuid.uuid4(), tenant_id=self.tenant_b.id, role="student", full_name="Caner Demir", hashed_password="pw")
        self.db.add_all([parent_user, student_a, student_b])
        await self.db.flush()

        # Veli yalnızca Okul A'daki Ahmet'e bağlıdır
        link = ParentStudentLink(
            tenant_id=self.tenant_a.id,
            parent_user_id=parent_user.id,
            student_user_id=student_a.id,
            relationship_type="baba",
        )
        self.db.add(link)
        await self.db.commit()

        # Okul A velisinin bağlamında Okul B öğrencisine IDOR erişim denemesi
        ctx = RequestContext(
            tenant_id=self.tenant_a.id,
            user_id=parent_user.id,
            role="parent",
        )
        with request_context(ctx):
            with self.assertRaises(PermissionDeniedError):
                await get_child_progress(student_id=student_b.id, db=self.db)


if __name__ == "__main__":
    unittest.main()
