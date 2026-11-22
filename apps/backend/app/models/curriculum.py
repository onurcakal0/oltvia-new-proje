"""
OLTVIA — Müfredat ve Kazanım (Curriculum) Modelleri.

Global Şablon + Kurum Özelleştirmesi (Global Template + Tenant Override):
MEB müfredatı tenant_id=None ve is_global=True olarak saklanır;
Kurumlar dilerse kendi özel derslerini veya kazanımlarını tenant_id ile ekler.
"""

from __future__ import annotations

import uuid
from typing import TYPE_CHECKING
from sqlalchemy import Boolean, ForeignKey, Index, Integer, String, Text, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, SoftDeleteMixin, TenantOptionalMixin, TimestampMixin, UUIDPrimaryKeyMixin


class Subject(Base, UUIDPrimaryKeyMixin, TenantOptionalMixin, TimestampMixin, SoftDeleteMixin):
    """Ders modeli (Örn: Matematik, Fizik, Biyoloji)."""

    __tablename__ = "subjects"
    __table_args__ = (
        UniqueConstraint("tenant_id", "grade_level", "code", name="uq_subjects_tenant_grade_code"),
        Index("ix_subjects_grade_global", "grade_level", "is_global"),
    )

    code: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    grade_level: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    field_type: Mapped[str] = mapped_column(String(50), default="Ortak", nullable=False)
    is_global: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    units: Mapped[list[CurriculumUnit]] = relationship(
        "CurriculumUnit",
        back_populates="subject",
        cascade="all, delete-orphan",
        lazy="selectin",
    )


class CurriculumUnit(Base, UUIDPrimaryKeyMixin, TenantOptionalMixin, TimestampMixin):
    """Müfredat Ünitesi (Örn: Fonksiyonlar, Elektrik ve Manyetizma)."""

    __tablename__ = "curriculum_units"
    __table_args__ = (
        UniqueConstraint("tenant_id", "subject_id", "unit_number", name="uq_curriculum_units_tenant_subj_num"),
    )

    subject_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("subjects.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    unit_number: Mapped[int] = mapped_column(Integer, nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    is_global: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    subject: Mapped[Subject] = relationship("Subject", back_populates="units")
    topics: Mapped[list[CurriculumTopic]] = relationship(
        "CurriculumTopic",
        back_populates="unit",
        cascade="all, delete-orphan",
        lazy="selectin",
    )


class CurriculumTopic(Base, UUIDPrimaryKeyMixin, TenantOptionalMixin, TimestampMixin):
    """Ünite altındaki Konu başlığı."""

    __tablename__ = "curriculum_topics"
    __table_args__ = (
        UniqueConstraint("tenant_id", "unit_id", "order_num", name="uq_curriculum_topics_tenant_unit_order"),
    )

    unit_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("curriculum_units.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    order_num: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    is_global: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    unit: Mapped[CurriculumUnit] = relationship("CurriculumUnit", back_populates="topics")
    outcomes: Mapped[list[LearningOutcome]] = relationship(
        "LearningOutcome",
        back_populates="topic",
        cascade="all, delete-orphan",
        lazy="selectin",
    )


class LearningOutcome(Base, UUIDPrimaryKeyMixin, TenantOptionalMixin, TimestampMixin):
    """Öğrenme Kazanımı (Örn: MAT.10.1.1 - Fonksiyon kavramını açıklar)."""

    __tablename__ = "learning_outcomes"
    __table_args__ = (
        UniqueConstraint("tenant_id", "topic_id", "code", name="uq_learning_outcomes_tenant_topic_code"),
        Index("ix_outcomes_code", "code"),
    )

    topic_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("curriculum_topics.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    code: Mapped[str] = mapped_column(String(50), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    bloom_taxonomy_level: Mapped[str] = mapped_column(String(50), default="Anlama", nullable=False)
    is_global: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    topic: Mapped[CurriculumTopic] = relationship("CurriculumTopic", back_populates="outcomes")
