"""
OLTVIA — Kullanıcıya Ait Kalıcı Uygulama Verisi.

Arayüzün cihazlar arasında taşınması gereken küçük verileri (günlük rota,
Z-Kitap geçmişi, PDR sayaçları) kullanıcı + anahtar başına bir satırda tutar.
Her satırın sürüm numarası vardır; iki cihaz aynı anda yazarsa sonraki yazma
öncekini sessizce ezmek yerine çakışma alır.
"""

from __future__ import annotations

import uuid
from typing import Any

from sqlalchemy import JSON, ForeignKey, Integer, String, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TenantScopedMixin, TimestampMixin, UUIDPrimaryKeyMixin


class UserStateEntry(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    __tablename__ = "user_state_entries"
    __table_args__ = (UniqueConstraint("tenant_id", "user_id", "key", name="uq_user_state_entries_user_key"),)

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    key: Mapped[str] = mapped_column(String(64), nullable=False)
    value: Mapped[Any] = mapped_column(JSON, nullable=False)
    version: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
