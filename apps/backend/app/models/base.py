"""
OLTVIA — Veri Tabanı Taban Modeli ve Kalıtım Mixinleri.

Tek Şema + tenant_id + PostgreSQL Row-Level Security (RLS) uyumlu mimari.
Tüm birincil anahtarlar UUID v4 standartındadır.
"""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import Boolean, DateTime, ForeignKey, Index, Uuid
from sqlalchemy.orm import DeclarativeBase, Mapped, declared_attr, mapped_column


class Base(DeclarativeBase):
    """Tüm SQLAlchemy modellerinin miras aldığı temel bildirim sınıfı."""

    __abstract__ = True

    def to_dict(self) -> dict[str, Any]:
        """Model alanlarını sözlük olarak döndürür."""
        return {c.name: getattr(self, c.name) for c in self.__table__.columns}


class UUIDPrimaryKeyMixin:
    """Tüm tablolar için UUID v4 tabanlı birincil anahtar mixini."""

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        index=True,
        nullable=False,
    )


class TimestampMixin:
    """Oluşturulma ve son güncelleme zaman damgası mixini (UTC)."""

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        nullable=False,
        index=True,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        onupdate=lambda: datetime.now(UTC),
        nullable=False,
    )


class SoftDeleteMixin:
    """Yumuşak silme (Soft Delete) mantığı mixini."""

    is_deleted: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
        index=True,
    )
    deleted_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        default=None,
        nullable=True,
    )

    def mark_deleted(self) -> None:
        self.is_deleted = True
        self.deleted_at = datetime.now(UTC)


class TenantScopedMixin:
    """
    Kiracıya (Okul/Kurum) kesin bağlı tablolar için mixin.
    PostgreSQL RLS politikaları doğrudan bu 'tenant_id' sütununa bağlanır.
    CASCADE ile kurum silindiğinde ilgili tüm kiracı verisi temizlenir.
    """

    @declared_attr
    def tenant_id(cls) -> Mapped[uuid.UUID]:
        return mapped_column(
            Uuid(as_uuid=True),
            ForeignKey("tenants.id", ondelete="CASCADE"),
            nullable=False,
            index=True,
        )


class TenantOptionalMixin:
    """
    Ortak şablon + Kurum özelleştirmesi (Global Template + Tenant Override)
    destekleyen tablolar için mixin. tenant_id IS NULL ise MEB/Global şablondur,
    tenant_id IS NOT NULL ise o kuruma özel özelleştirmedir.
    """

    @declared_attr
    def tenant_id(cls) -> Mapped[uuid.UUID | None]:
        return mapped_column(
            Uuid(as_uuid=True),
            ForeignKey("tenants.id", ondelete="CASCADE"),
            nullable=True,
            index=True,
        )
