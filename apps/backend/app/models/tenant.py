"""
OLTVIA — Kurum / Okul (Tenant) Veri Modeli.

Çok kiracılı yapıda her okul bir Tenant kaydıdır.
Okullar subdomain veya özel domain ile çözümlenir.
"""

from __future__ import annotations

from typing import TYPE_CHECKING
from sqlalchemy import Boolean, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, SoftDeleteMixin, TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.user import User
    from app.models.branch import Branch


class Tenant(Base, UUIDPrimaryKeyMixin, TimestampMixin, SoftDeleteMixin):
    """Sistemdeki her bağımsız okulu / eğitim kurumunu temsil eden model."""

    __tablename__ = "tenants"

    name: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    code: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    subdomain: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    domain: Mapped[str | None] = mapped_column(String(255), unique=True, nullable=True, index=True)
    
    # Kurum türü: 'ozel_okul', 'dershane', 'devlet_okulu'
    license_type: Mapped[str] = mapped_column(String(50), default="ozel_okul", nullable=False)
    max_students: Mapped[int] = mapped_column(Integer, default=500, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False, index=True)

    # Geriye dönük uyumluluk takma adları
    @property
    def school_name(self) -> str:
        return self.name

    @property
    def school_code(self) -> str:
        return self.code

    # İlişkiler
    users: Mapped[list[User]] = relationship(
        "User",
        back_populates="tenant",
        cascade="all, delete-orphan",
        lazy="selectin",
    )
    branches: Mapped[list[Branch]] = relationship(
        "Branch",
        back_populates="tenant",
        cascade="all, delete-orphan",
        lazy="selectin",
    )
