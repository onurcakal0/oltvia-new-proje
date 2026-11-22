"""
OLTVIA — Ortak Zaman ve Çizelge Servisi (Shared Time & Schedule Service).

Kurumun özel zil/ders saatleri şablonu varsa o kullanılır;
yoksa sistem varsayılanı olan Global MEB zaman şablonu miras alınır.
"""

from __future__ import annotations

import uuid
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.context import get_current_tenant_id
from app.models.time import AcademicTerm, LessonTimeSlot, SchoolTimeConfig


class SharedTimeService:
    """Okul zaman çizelgesi, zil saatleri ve akademik dönem servisi."""

    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def get_effective_time_config(self) -> SchoolTimeConfig:
        """
        Kurumun kendi zaman yapılandırmasını arar.
        Tanımlanmamışsa global MEB standart şablonunu döndürür.
        """
        tenant_id = get_current_tenant_id()

        # 1. Kurumun kendi ayarını ara
        if tenant_id:
            query = select(SchoolTimeConfig).where(SchoolTimeConfig.tenant_id == tenant_id)
            result = await self.session.execute(query)
            tenant_config = result.scalars().first()
            if tenant_config:
                return tenant_config

        # 2. Global şablonu getir
        query = select(SchoolTimeConfig).where(SchoolTimeConfig.tenant_id.is_(None))
        result = await self.session.execute(query)
        global_config = result.scalars().first()
        if not global_config:
            raise RuntimeError("Sistemde varsayılan global zaman şablonu bulunamadı.")
        return global_config

    async def get_effective_slots(self, config_id: uuid.UUID) -> list[LessonTimeSlot]:
        """İlgili konfigürasyonun günlük ders saatlerini sırayla döndürür."""
        query = (
            select(LessonTimeSlot)
            .where(LessonTimeSlot.config_id == config_id)
            .order_by(LessonTimeSlot.slot_number)
        )
        result = await self.session.execute(query)
        return list(result.scalars().all())

    async def get_active_term(self) -> AcademicTerm | None:
        """Kurumun aktif akademik dönemini döndürür."""
        tenant_id = get_current_tenant_id()
        if not tenant_id:
            return None

        query = select(AcademicTerm).where(
            AcademicTerm.tenant_id == tenant_id,
            AcademicTerm.is_active.is_(True),
        )
        result = await self.session.execute(query)
        return result.scalars().first()
