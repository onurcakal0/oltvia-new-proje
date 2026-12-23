"""Kullanıcıya ait kalıcı kayıt: izolasyon ve eşzamanlı yazma koruması."""

from __future__ import annotations

import unittest
import uuid

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

import app.models  # noqa: F401  (tüm tablolar metadata'ya kaydolsun)
from app.core.context import RequestContext, request_context
from app.core.exceptions import ConflictError
from app.models.base import Base
from app.models.tenant import Tenant
from app.models.user import User
from app.modules.state_sync.entries import read_entry, write_entry
from app.modules.state_sync.service import MAX_STATE_SIZE_BYTES, StateSyncPayloadTooLargeError

KEY = "pdr_technique_counts"


class TestUserStateEntries(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self) -> None:
        self.engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        async with self.engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        self.db = async_sessionmaker(self.engine, expire_on_commit=False, class_=AsyncSession)()
        tenant_id = uuid.uuid4()
        self.db.add(Tenant(id=tenant_id, name="Test", code="TST-01", subdomain="test"))
        users = [
            User(id=uuid.uuid4(), tenant_id=tenant_id, role="student", full_name=n, hashed_password="x")
            for n in ("Ali", "Ayşe")
        ]
        self.db.add_all(users)
        await self.db.commit()
        self.ali, self.ayse = (
            RequestContext(tenant_id=tenant_id, user_id=u.id, role="student") for u in users
        )

    async def asyncTearDown(self) -> None:
        await self.db.close()
        await self.engine.dispose()

    async def test_students_do_not_share_entries(self) -> None:
        with request_context(self.ali):
            await write_entry(self.db, KEY, {"nefes": 3}, 0)
        with request_context(self.ayse):
            self.assertEqual((await read_entry(self.db, KEY))["version"], 0)
            await write_entry(self.db, KEY, {"nefes": 9}, 0)
        with request_context(self.ali):
            self.assertEqual((await read_entry(self.db, KEY))["value"], {"nefes": 3})

    async def test_stale_write_conflicts_and_keeps_newer_value(self) -> None:
        with request_context(self.ali):
            await write_entry(self.db, KEY, {"nefes": 1}, 0)
            await write_entry(self.db, KEY, {"nefes": 2}, 1)
            for stale in (0, 1):
                with self.assertRaises(ConflictError):
                    await write_entry(self.db, KEY, {"nefes": 99}, stale)
            self.assertEqual(await read_entry(self.db, KEY), {"key": KEY, "value": {"nefes": 2}, "version": 2})

    async def test_oversized_value_is_rejected(self) -> None:
        with request_context(self.ali), self.assertRaises(StateSyncPayloadTooLargeError):
            await write_entry(self.db, KEY, "x" * (MAX_STATE_SIZE_BYTES + 1), 0)


if __name__ == "__main__":
    unittest.main()
