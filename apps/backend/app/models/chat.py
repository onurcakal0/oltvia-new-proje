"""
OLTVIA — Gerçek Zamanlı Chat ve Sokratik AI Konuşma Modelleri.

* ChatConversation: Sohbet oturumu (Öğrenci-AI, Öğrenci-Öğretmen, Veli-Öğretmen).
* ChatMessage: İletiler (AI yanıtı veya kullanıcı mesajı, bilişsel telemetri verileriyle).
"""

from __future__ import annotations

import uuid
from typing import Any
from sqlalchemy import ForeignKey, Index, JSON, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TenantScopedMixin, TimestampMixin, UUIDPrimaryKeyMixin


class ChatConversation(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Sohbet oturumu modeli."""

    __tablename__ = "chat_conversations"
    __table_args__ = (
        Index("ix_chat_conversations_user", "tenant_id", "created_by_user_id"),
    )

    # conversation_type: 'ai_tutor', 'teacher_student', 'parent_teacher'
    conversation_type: Mapped[str] = mapped_column(String(50), default="ai_tutor", nullable=False)
    title: Mapped[str] = mapped_column(String(255), default="Yeni Sohbet", nullable=False)
    created_by_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    messages: Mapped[list[ChatMessage]] = relationship(
        "ChatMessage",
        back_populates="conversation",
        cascade="all, delete-orphan",
        order_by="ChatMessage.created_at",
        lazy="selectin",
    )


class ChatMessage(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Sohbet içindeki tekil mesaj."""

    __tablename__ = "chat_messages"
    __table_args__ = (
        Index("ix_chat_messages_conv_created", "conversation_id", "created_at"),
    )

    conversation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("chat_conversations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    # AI yanıtı ise sender_user_id = NULL
    sender_user_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    # sender_role: 'student', 'teacher', 'parent', 'ai_socratic'
    sender_role: Mapped[str] = mapped_column(String(50), nullable=False)
    message_text: Mapped[str] = mapped_column(Text, nullable=False)

    # Sokratik AI ve bilişsel haritalama meta verisi (telemetry, ipucu derinliği, vb.)
    ai_cognitive_data: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)

    conversation: Mapped[ChatConversation] = relationship("ChatConversation", back_populates="messages")
