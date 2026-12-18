"""
OLTVIA — Öğretmen ↔ Öğrenci Birebir Mesajlaşma Modelleri.

* DirectThread: Bir öğrenci ile bir öğretmen arasındaki tekil konuşma (çift başına bir tane).
* DirectMessage: Metin ve/veya tek ek (fotoğraf, video, ses kaydı) içeren ileti.
"""

from __future__ import annotations

import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Index, Integer, String, Text, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TenantScopedMixin, TimestampMixin, UUIDPrimaryKeyMixin


class DirectThread(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    __tablename__ = "direct_threads"
    __table_args__ = (
        UniqueConstraint("tenant_id", "student_user_id", "teacher_user_id", name="uq_direct_threads_pair"),
        Index("ix_direct_threads_teacher_last", "teacher_user_id", "last_message_at"),
        Index("ix_direct_threads_student_last", "student_user_id", "last_message_at"),
    )

    student_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    teacher_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    last_message_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    last_message_preview: Mapped[str | None] = mapped_column(String(160), nullable=True)
    student_unread: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    teacher_unread: Mapped[int] = mapped_column(Integer, default=0, nullable=False)


class DirectMessage(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    __tablename__ = "direct_messages"
    __table_args__ = (Index("ix_direct_messages_thread_created", "thread_id", "created_at"),)

    thread_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("direct_threads.id", ondelete="CASCADE"), nullable=False, index=True
    )
    sender_user_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    sender_role: Mapped[str] = mapped_column(String(20), nullable=False)  # student | teacher
    topic: Mapped[str | None] = mapped_column(String(120), nullable=True)
    body: Mapped[str | None] = mapped_column(Text, nullable=True)

    attachment_path: Mapped[str | None] = mapped_column(String(500), nullable=True)
    attachment_kind: Mapped[str | None] = mapped_column(String(20), nullable=True)  # image | video | audio
    attachment_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    attachment_mime: Mapped[str | None] = mapped_column(String(100), nullable=True)
    attachment_size: Mapped[int | None] = mapped_column(Integer, nullable=True)
    attachment_duration: Mapped[int | None] = mapped_column(Integer, nullable=True)  # saniye (ses/video)

    read_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
