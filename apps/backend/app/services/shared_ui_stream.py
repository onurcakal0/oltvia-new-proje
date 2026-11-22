"""
OLTVIA — Ortak UI Teması ve Stream / Streak Hesaplama Servisi.

* UI Theme: Liquid Glass & Koyu Mor tema ayarları (Tenant override veya Global varsayılan).
* Stream Rules: XP ve Streak hesaplama çarpanları ve liderlik tablosu puanlama motoru.
"""

from __future__ import annotations

from typing import Any
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.context import get_current_tenant_id
from app.models.ui_stream import StreamCalculationRule, UIThemeConfig


class SharedUIStreamService:
    """Arayüz teması ve öğrenme akışı hesaplama servisi."""

    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def get_effective_ui_theme(self) -> UIThemeConfig:
        """Kurumun özel temasını arar; yoksa Global Liquid Glass temasını döndürür."""
        tenant_id = get_current_tenant_id()
        if tenant_id:
            query = select(UIThemeConfig).where(UIThemeConfig.tenant_id == tenant_id)
            result = await self.session.execute(query)
            tenant_theme = result.scalars().first()
            if tenant_theme:
                return tenant_theme

        query = select(UIThemeConfig).where(UIThemeConfig.tenant_id.is_(None))
        result = await self.session.execute(query)
        global_theme = result.scalars().first()
        if not global_theme:
            # Yedek varsayılan nesne
            return UIThemeConfig(
                theme_name="OLTVIA Liquid Glass Dark",
                primary_color="#6366f1",
                accent_color="#a855f7",
                glass_effect=True,
                border_radius="12px",
            )
        return global_theme

    async def get_effective_stream_rule(self) -> StreamCalculationRule:
        """Puanlama ve streak kuralını getirir (Tenant öncelikli, fallback Global)."""
        tenant_id = get_current_tenant_id()
        if tenant_id:
            query = select(StreamCalculationRule).where(StreamCalculationRule.tenant_id == tenant_id)
            result = await self.session.execute(query)
            tenant_rule = result.scalars().first()
            if tenant_rule:
                return tenant_rule

        query = select(StreamCalculationRule).where(StreamCalculationRule.tenant_id.is_(None))
        result = await self.session.execute(query)
        global_rule = result.scalars().first()
        if not global_rule:
            return StreamCalculationRule(
                rule_name="Standart Oltvia Algoritması",
                xp_per_question=10,
                streak_multiplier=1.2,
                difficulty_weights={"easy": 1.0, "medium": 1.5, "hard": 2.5},
            )
        return global_rule

    def calculate_question_xp(
        self,
        *,
        rule: StreamCalculationRule,
        difficulty: str = "medium",
        streak_count: int = 0,
        is_correct: bool = True,
    ) -> int:
        """Tekil soru için kazanılan net XP değerini hesaplar."""
        if not is_correct:
            return 1  # Çaba puanı

        base_xp = rule.xp_per_question
        difficulty_multiplier = float(rule.difficulty_weights.get(difficulty, 1.0))
        
        # Streak çarpanı: Her 5 günlük seride çarpan artar (maksimum 3x)
        streak_bonus = min(3.0, 1.0 + ((streak_count // 5) * (rule.streak_multiplier - 1.0)))
        
        return int(base_xp * difficulty_multiplier * streak_bonus)
