"""
OLTVIA — Ortak UI Teması ve Stream / Streak Hesaplama Kuralları Modelleri.

* UIThemeConfig: Liquid Glass & Koyu Mor tema konfigürasyonu.
  Global tema tenant_id=None olarak saklanır; okul dilerse renk paletini ezebilir.
* StreamCalculationRule: Streak, XP ve Liderlik sıralaması hesap kuralları.
"""

from __future__ import annotations

from typing import Any
from sqlalchemy import Boolean, Float, Integer, JSON, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TenantOptionalMixin, TimestampMixin, UUIDPrimaryKeyMixin


class UIThemeConfig(Base, UUIDPrimaryKeyMixin, TenantOptionalMixin, TimestampMixin):
    """Kurumsal ve Global Arayüz / Tema Ayarları (Liquid Glass)."""

    __tablename__ = "ui_theme_configs"
    __table_args__ = (
        UniqueConstraint("tenant_id", "theme_name", name="uq_ui_theme_tenant_name"),
    )

    theme_name: Mapped[str] = mapped_column(String(100), default="OLTVIA Liquid Glass Dark", nullable=False)
    primary_color: Mapped[str] = mapped_column(String(50), default="#6366f1", nullable=False)
    accent_color: Mapped[str] = mapped_column(String(50), default="#a855f7", nullable=False)
    glass_effect: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    border_radius: Mapped[str] = mapped_column(String(20), default="12px", nullable=False)
    custom_css: Mapped[str | None] = mapped_column(Text, nullable=True)


class StreamCalculationRule(Base, UUIDPrimaryKeyMixin, TenantOptionalMixin, TimestampMixin):
    """Puanlama, Streak Çarpanı ve Gamification Kuralları."""

    __tablename__ = "stream_calculation_rules"
    __table_args__ = (
        UniqueConstraint("tenant_id", "rule_name", name="uq_stream_rules_tenant_name"),
    )

    rule_name: Mapped[str] = mapped_column(String(100), default="Standart Oltvia Algoritması", nullable=False)
    xp_per_question: Mapped[int] = mapped_column(Integer, default=10, nullable=False)
    streak_multiplier: Mapped[float] = mapped_column(Float, default=1.2, nullable=False)
    
    # Zorluk katsayıları: örn: {"easy": 1.0, "medium": 1.5, "hard": 2.5}
    difficulty_weights: Mapped[dict[str, Any]] = mapped_column(
        JSON,
        default=lambda: {"easy": 1.0, "medium": 1.5, "hard": 2.5},
        nullable=False,
    )
    leaderboard_scope: Mapped[str] = mapped_column(String(50), default="branch", nullable=False)
