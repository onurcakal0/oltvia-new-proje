"""
OLTVIA — Bildirim Modeli (Sistem, İdare, Öğretmen ve Zaman Çizelgesi Bildirimleri).
"""

from __future__ import annotations

import uuid
from datetime import datetime, UTC
from sqlalchemy import Boolean, DateTime, ForeignKey, Index, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin, SoftDeleteMixin


class Notification(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin, SoftDeleteMixin):
    """Kullanıcı ve şube bazlı sistem, idare ve öğretmen bildirimleri."""

    __tablename__ = "notifications"

    recipient_user_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    target_role: Mapped[str] = mapped_column(String(50), default="student", nullable=False)
    target_class: Mapped[str | None] = mapped_column(String(50), nullable=True)

    sender_type: Mapped[str] = mapped_column(String(50), default="system", nullable=False)  # system, admin, teacher
    sender_name: Mapped[str] = mapped_column(String(255), nullable=False)

    title: Mapped[str] = mapped_column(String(255), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String(50), default="system", nullable=False)  # exam, lesson, assignment, announcement, system

    action_url: Mapped[str | None] = mapped_column(String(255), nullable=True)
    action_label: Mapped[str | None] = mapped_column(String(100), nullable=True)
    priority: Mapped[str] = mapped_column(String(20), default="normal", nullable=False)  # normal, high, urgent

    is_read: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    read_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
