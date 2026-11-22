"""
OLTVIA — Ortak Müfredat ve Kazanım Servisi (Shared Curriculum Service).

Miras ve Birleştirme İlkesi (Global Template + Tenant Override):
Kurum sorgulama yaptığında:
1. İlgili sınıfa ait Global MEB müfredatı (tenant_id IS NULL) getirilir.
2. Kurumun kendi tanımladığı dersler/kazanımlar (tenant_id == current_tenant_id) getirilir.
3. Aynı ders kodu varsa, kurumun özelleştirmesi global şablonu ezer (override).
"""

from __future__ import annotations

import uuid
from typing import Sequence
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.context import get_current_tenant_id
from app.models.curriculum import (
    CurriculumTopic,
    CurriculumUnit,
    LearningOutcome,
    Subject,
)


class SharedCurriculumService:
    """Müfredat, ünite, konu ve kazanım sorgulama ve özelleştirme servisi."""

    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def get_effective_subjects(
        self,
        *,
        grade_level: int,
        field_type: str | None = None,
    ) -> list[Subject]:
        """
        Global ve kiracıya ait dersleri birleştirerek döndürür.
        Aynı ders kodu varsa kurum özelleştirmesi önceliklidir.
        """
        tenant_id = get_current_tenant_id()
        
        # Filtre: Global dersler veya aktif tenant dersleri
        query = select(Subject).where(
            Subject.grade_level == grade_level,
            Subject.is_deleted.is_(False),
            or_(Subject.tenant_id.is_(None), Subject.tenant_id == tenant_id),
        )
        if field_type:
            query = query.where(or_(Subject.field_type == field_type, Subject.field_type == "Ortak"))

        result = await self.session.execute(query.order_by(Subject.code))
        all_subjects = result.scalars().all()

        # Birleştirme (Tenant override kuralı)
        merged: dict[str, Subject] = {}
        # Önce global'leri ekle
        for s in all_subjects:
            if s.tenant_id is None:
                merged[s.code] = s
        # Varsa tenant özel dersleriyle ez veya listeye ekle
        for s in all_subjects:
            if s.tenant_id is not None:
                merged[s.code] = s

        return sorted(merged.values(), key=lambda x: x.code)

    async def get_subject_with_curriculum_tree(self, subject_id: uuid.UUID) -> Subject | None:
        """Dersin tüm ünite, konu ve kazanım ağacını döndürür."""
        tenant_id = get_current_tenant_id()
        query = select(Subject).where(
            Subject.id == subject_id,
            Subject.is_deleted.is_(False),
            or_(Subject.tenant_id.is_(None), Subject.tenant_id == tenant_id),
        )
        result = await self.session.execute(query)
        return result.scalars().first()

    async def create_tenant_subject(
        self,
        *,
        code: str,
        name: str,
        grade_level: int,
        field_type: str = "Ortak",
    ) -> Subject:
        """Kuruma özel yeni bir ders ekler (Kesinlikle tenant_id ile kilitlenir)."""
        tenant_id = get_current_tenant_id()
        if not tenant_id:
            raise ValueError("Kurum kimliği olmadan kurumsal ders oluşturulamaz.")

        subject = Subject(
            tenant_id=tenant_id,
            code=code.upper(),
            name=name,
            grade_level=grade_level,
            field_type=field_type,
            is_global=False,
        )
        self.session.add(subject)
        await self.session.flush()
        return subject
