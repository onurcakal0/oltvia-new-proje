"""
OLTVIA — İzinler (RBAC), Rol Matrisleri ve Sistem Ayarları Modelleri.

* Permission: Sistemdeki atomik izin tanımları (örn: 'student:read', 'homework:create').
* RolePermission: Global veya Kurumsal Rol-İzin haritası.
* SystemSetting: Genel ve kiracı bazlı yapılandırma anahtar-değerleri.
"""

from __future__ import annotations

import uuid
from typing import Any
from sqlalchemy import Boolean, ForeignKey, Index, JSON, String, Text, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TenantOptionalMixin, TimestampMixin, UUIDPrimaryKeyMixin


class Permission(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Sistemdeki her bir atomik izin yetkisi."""

    __tablename__ = "permissions"

    code: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    module: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)


class RolePermission(Base, UUIDPrimaryKeyMixin, TenantOptionalMixin, TimestampMixin):
    """Rol ve İzin arasındaki eşleştirme (Global şablon + Tenant override)."""

    __tablename__ = "role_permissions"
    __table_args__ = (
        UniqueConstraint("tenant_id", "role", "permission_code", name="uq_role_permissions_tenant_role_perm"),
        Index("ix_role_permissions_lookup", "tenant_id", "role"),
    )

    role: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    permission_code: Mapped[str] = mapped_column(
        String(100),
        ForeignKey("permissions.code", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    is_granted: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class SystemSetting(Base, UUIDPrimaryKeyMixin, TenantOptionalMixin, TimestampMixin):
    """Kurum veya Global seviyede dinamik ayarlar."""

    __tablename__ = "system_settings"
    __table_args__ = (
        UniqueConstraint("tenant_id", "key", name="uq_system_settings_tenant_key"),
    )

    key: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    value: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
