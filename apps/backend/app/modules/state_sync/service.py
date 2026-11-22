"""
OLTVIA — Kullanıcı Bazlı Otomatik Kayıt Motoru (Auto-Save State Engine).

Kullanıcının arayüz durumunu (filtreler, aktif konu, soru çözme konumu, form taslağı)
Redis önbelleğinde anlık olarak günceller ve PostgreSQL profiline (StudentProfile,
TeacherProfile, ParentProfile) asenkron olarak yazar.

Boyut limiti: Maksimum 512 KB JSON verisi.
Güvenlik: Yalnızca oturum açmış kullanıcının kendi profiline yazma hakkı (IDOR korumalı).
"""

from __future__ import annotations

import json
from typing import Any
import uuid

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.context import get_current_role, get_current_tenant_id, get_current_user_id
from app.core.exceptions import AppError, NotFoundError
from app.core.redis import redis_client
from app.models.user import ParentProfile, StudentProfile, TeacherProfile

MAX_STATE_SIZE_BYTES = 512 * 1024  # 512 KB


class StateSyncPayloadTooLargeError(AppError):
    status_code: int = 413
    code: str = "STATE_TOO_LARGE"
    title: str = "Durum verisi boyutu aşıldı"

    def __init__(self) -> None:
        super().__init__(
            detail="Otomatik kayıt durum verisi 512 KB sınırını aşamaz.",
            code="STATE_TOO_LARGE",
        )


class ProfileStateSyncService:
    """Kullanıcı durumunu Redis ve DB arasında senkronize eden motor."""

    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    def _redis_key(self, user_id: uuid.UUID) -> str:
        return f"state:user:{user_id}"

    async def get_state(self, user_id: uuid.UUID | None = None) -> dict[str, Any]:
        """Kullanıcının aktif UI/çalışma durumunu döndürür."""
        uid = user_id or get_current_user_id()
        if not uid:
            raise NotFoundError("Kullanıcı kimliği bulunamadı.")

        # 1. Hızlı yol: Redis önbelleği
        cached = await redis_client.get(self._redis_key(uid))
        if cached:
            try:
                return json.loads(cached)
            except Exception:
                pass

        # 2. Veritabanı sorgusu (Rol bazlı profil)
        role = get_current_role()
        state: dict[str, Any] | None = None

        if role == "student":
            res = await self.session.execute(
                select(StudentProfile.auto_save_state).where(StudentProfile.user_id == uid)
            )
            state = res.scalar_one_or_none()
        elif role == "teacher":
            res = await self.session.execute(
                select(TeacherProfile.auto_save_state).where(TeacherProfile.user_id == uid)
            )
            state = res.scalar_one_or_none()
        elif role == "parent":
            res = await self.session.execute(
                select(ParentProfile.auto_save_state).where(ParentProfile.user_id == uid)
            )
            state = res.scalar_one_or_none()

        result = state or {}

        # Redis'e yaz (1 saatlik TTL)
        await redis_client.setex(self._redis_key(uid), 3600, json.dumps(result))
        return result

    async def save_state(self, new_state: dict[str, Any]) -> dict[str, Any]:
        """
        Kullanıcının durumunu günceller.
        Önce Redis'e anında yazar (debounce desteği), ardından DB'ye kalıcı kaydeder.
        """
        uid = get_current_user_id()
        if not uid:
            raise NotFoundError("Kullanıcı kimliği bulunamadı.")

        serialized = json.dumps(new_state, ensure_ascii=False)
        if len(serialized.encode("utf-8")) > MAX_STATE_SIZE_BYTES:
            raise StateSyncPayloadTooLargeError()

        # 1. Redis Önbellek Güncellemesi
        await redis_client.setex(self._redis_key(uid), 3600, serialized)

        # 2. Veritabanı Kalıcı Güncellemesi
        role = get_current_role()
        if role == "student":
            await self.session.execute(
                update(StudentProfile)
                .where(StudentProfile.user_id == uid)
                .values(auto_save_state=new_state)
            )
        elif role == "teacher":
            await self.session.execute(
                update(TeacherProfile)
                .where(TeacherProfile.user_id == uid)
                .values(auto_save_state=new_state)
            )
        elif role == "parent":
            await self.session.execute(
                update(ParentProfile)
                .where(ParentProfile.user_id == uid)
                .values(auto_save_state=new_state)
            )

        await self.session.commit()
        return new_state
