"""
OLTVIA — Zaman Hiyerarşisi ve Ders Saatleri (Time & Schedule) Modelleri.

* AcademicTerm: Eğitim-Öğretim Dönemleri (1. Dönem, 2. Dönem).
* SchoolTimeConfig: Ders/Teneffüs süre şablonları (Global varsayılan + Kurumsal özelleştirme).
* LessonTimeSlot: Günlük ders saatleri slotları (1. Ders 08:30-09:10).
"""

from __future__ import annotations

import uuid
from datetime import date, time
from sqlalchemy import Boolean, Date, ForeignKey, Integer, String, Time, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TenantOptionalMixin, TenantScopedMixin, TimestampMixin, UUIDPrimaryKeyMixin


class AcademicTerm(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Akademik Dönem modeli."""

    __tablename__ = "academic_terms"
    __table_args__ = (
        UniqueConstraint("tenant_id", "name", name="uq_academic_terms_tenant_name"),
    )

    name: Mapped[str] = mapped_column(String(100), nullable=False)
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    end_date: Mapped[date] = mapped_column(Date, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class SchoolTimeConfig(Base, UUIDPrimaryKeyMixin, TenantOptionalMixin, TimestampMixin):
    """Ders, teneffüs ve öğle arası süre konfigürasyonu."""

    __tablename__ = "school_time_configs"
    __table_args__ = (
        UniqueConstraint("tenant_id", "name", name="uq_school_time_configs_tenant_name"),
    )

    name: Mapped[str] = mapped_column(String(100), nullable=False, default="Standart MEB Çizelgesi")
    start_hour: Mapped[str] = mapped_column(String(10), default="09:00", nullable=False)
    end_hour: Mapped[str] = mapped_column(String(10), default="18:00", nullable=False)
    lesson_duration_min: Mapped[int] = mapped_column(Integer, default=45, nullable=False)
    break_duration_min: Mapped[int] = mapped_column(Integer, default=15, nullable=False)
    lunch_break_duration_min: Mapped[int] = mapped_column(Integer, default=45, nullable=False)
    daily_lesson_count: Mapped[int] = mapped_column(Integer, default=9, nullable=False)

    slots: Mapped[list[LessonTimeSlot]] = relationship(
        "LessonTimeSlot",
        back_populates="config",
        cascade="all, delete-orphan",
        lazy="selectin",
    )


class LessonTimeSlot(Base, UUIDPrimaryKeyMixin, TenantOptionalMixin, TimestampMixin):
    """Günün her ders diliminin başlangıç ve bitiş saati."""

    __tablename__ = "lesson_time_slots"
    __table_args__ = (
        UniqueConstraint("config_id", "slot_number", name="uq_lesson_time_slots_config_slot"),
    )

    config_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("school_time_configs.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    slot_number: Mapped[int] = mapped_column(Integer, nullable=False)
    start_time: Mapped[time] = mapped_column(Time, nullable=False)
    end_time: Mapped[time] = mapped_column(Time, nullable=False)
    label: Mapped[str | None] = mapped_column(String(100), nullable=True)

    config: Mapped[SchoolTimeConfig] = relationship("SchoolTimeConfig", back_populates="slots")
