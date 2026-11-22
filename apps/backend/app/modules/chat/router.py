"""
OLTVIA — Gerçek Zamanlı Chat ve Sokratik AI Soru-Cevap Router'ı (Chat & WebSocket).

* REST Uç Noktaları: Konuşma geçmişi, oturum yönetimi.
* WebSocket Uç Noktası: Anlık çift yönlü mesajlaşma ve Sokratik diyalog akışı.
* Bilişsel Telemetri: Sokratik derinlik ve pedagojik ipucu haritası.
"""

from __future__ import annotations

import json
import uuid
from datetime import UTC, datetime
from typing import Any
from fastapi import APIRouter, Depends, Query, WebSocket, WebSocketDisconnect, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.context import (
    RequestContext,
    get_current_user_id,
    require_tenant_id,
    require_user_id,
    set_request_context,
)
from app.core.database import AsyncSessionLocal, get_db
from app.core.exceptions import NotFoundError, PermissionDeniedError
from app.core.permissions import require_authenticated
from app.core.security import TokenType, decode_token
from app.models.chat import ChatConversation, ChatMessage

router = APIRouter(prefix="/chat", tags=["Chat & Socratic AI"])


class ConversationCreateRequest(BaseModel):
    title: str = Field(default="Yeni Sokratik Diyalog", max_length=255)
    conversation_type: str = Field(default="ai_tutor", pattern="^(ai_tutor|teacher_student|parent_teacher)$")


class MessageSendRequest(BaseModel):
    message_text: str = Field(min_length=1, max_length=4000)


# ---------------------------------------------------------------------- REST Endpoints
@router.get("/conversations", summary="Kullanıcının Konuşmalarını Listele", dependencies=[Depends(require_authenticated)])
async def list_conversations(
    db: AsyncSession = Depends(get_db),
) -> list[dict[str, Any]]:
    user_id = require_user_id()
    tenant_id = require_tenant_id()

    stmt = (
        select(ChatConversation)
        .where(
            ChatConversation.tenant_id == tenant_id,
            ChatConversation.created_by_user_id == user_id,
        )
        .order_by(ChatConversation.updated_at.desc())
    )
    res = await db.execute(stmt)
    convs = res.scalars().all()
    return [
        {
            "id": str(c.id),
            "title": c.title,
            "conversation_type": c.conversation_type,
            "created_at": c.created_at.isoformat(),
            "updated_at": c.updated_at.isoformat(),
        }
        for c in convs
    ]


@router.post("/conversations", summary="Yeni Konuşma Başlat", dependencies=[Depends(require_authenticated)])
async def create_conversation(
    req: ConversationCreateRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    user_id = require_user_id()
    tenant_id = require_tenant_id()

    conv = ChatConversation(
        tenant_id=tenant_id,
        created_by_user_id=user_id,
        title=req.title,
        conversation_type=req.conversation_type,
    )
    db.add(conv)
    await db.commit()
    return {"id": str(conv.id), "title": conv.title, "type": conv.conversation_type}


@router.get("/conversations/{conv_id}/messages", summary="Konuşma Mesaj Geçmişini Getir", dependencies=[Depends(require_authenticated)])
async def get_messages(
    conv_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> list[dict[str, Any]]:
    user_id = require_user_id()
    tenant_id = require_tenant_id()

    c_stmt = select(ChatConversation).where(
        ChatConversation.id == conv_id,
        ChatConversation.tenant_id == tenant_id,
    )
    c_res = await db.execute(c_stmt)
    conv = c_res.scalars().first()
    if not conv:
        raise NotFoundError("Konuşma bulunamadı.")
    if conv.created_by_user_id != user_id:
        raise PermissionDeniedError("Bu konuşmaya erişim yetkiniz yok.")

    m_stmt = (
        select(ChatMessage)
        .where(ChatMessage.conversation_id == conv_id)
        .order_by(ChatMessage.created_at.asc())
    )
    m_res = await db.execute(m_stmt)
    messages = m_res.scalars().all()
    return [
        {
            "id": str(m.id),
            "sender_role": m.sender_role,
            "message_text": m.message_text,
            "ai_cognitive_data": m.ai_cognitive_data,
            "created_at": m.created_at.isoformat(),
        }
        for m in messages
    ]


@router.post("/conversations/{conv_id}/messages", summary="Mesaj Gönder (Sokratik AI Yanıtı ile)", dependencies=[Depends(require_authenticated)])
async def post_message(
    conv_id: uuid.UUID,
    req: MessageSendRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    user_id = require_user_id()
    tenant_id = require_tenant_id()

    c_stmt = select(ChatConversation).where(
        ChatConversation.id == conv_id,
        ChatConversation.tenant_id == tenant_id,
    )
    c_res = await db.execute(c_stmt)
    conv = c_res.scalars().first()
    if not conv:
        raise NotFoundError("Konuşma bulunamadı.")

    # 1. Kullanıcı Mesajını Kaydet
    user_msg = ChatMessage(
        tenant_id=tenant_id,
        conversation_id=conv_id,
        sender_user_id=user_id,
        sender_role="student",
        message_text=req.message_text,
    )
    db.add(user_msg)
    await db.flush()

    # 2. Sokratik AI Yanıtı Üret (AI_TUTOR ise)
    ai_msg_data = None
    if conv.conversation_type == "ai_tutor":
        # Sokratik pedagojik yönlendirme şablonu
        socratic_response = (
            f"Harika bir soru! Doğrudan ezber cevap vermek yerine adım adım düşünelim:\n\n"
            f"Öncelikle bu konudaki temel tanımı hatırlıyor musun? Sence bu durumun ilk adımı ne olmalıdır?"
        )
        ai_msg = ChatMessage(
            tenant_id=tenant_id,
            conversation_id=conv_id,
            sender_user_id=None,
            sender_role="ai_socratic",
            message_text=socratic_response,
            ai_cognitive_data={
                "telemetry": "active",
                "socratic_depth": 1,
                "scaffolding_stage": "prompt_recall",
                "recommended_focus": "concept_definition",
            },
        )
        db.add(ai_msg)
        await db.flush()
        ai_msg_data = {
            "id": str(ai_msg.id),
            "sender_role": ai_msg.sender_role,
            "message_text": ai_msg.message_text,
            "ai_cognitive_data": ai_msg.ai_cognitive_data,
        }

    conv.updated_at = datetime.now(UTC)
    await db.commit()

    return {
        "user_message": {
            "id": str(user_msg.id),
            "message_text": user_msg.message_text,
        },
        "ai_response": ai_msg_data,
    }


# ---------------------------------------------------------------------- WebSocket
@router.websocket("/ws")
async def websocket_chat_endpoint(
    websocket: WebSocket,
    token: str | None = Query(None),
) -> None:
    """Gerçek zamanlı iki yönlü Sokratik Chat WebSocket hattı."""
    await websocket.accept()

    # Çerez veya Query parametresinden Token Çözümle
    cookie_token = websocket.cookies.get(settings.ACCESS_COOKIE_NAME)
    auth_token = token or cookie_token
    if not auth_token:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="Yetkilendirme gerekli.")
        return

    try:
        payload = decode_token(auth_token, expected_type=TokenType.ACCESS)
    except Exception:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="Geçersiz jeton.")
        return

    # Asenkron Contextvars Ayarla
    ctx = RequestContext(
        tenant_id=payload.tenant_id,
        user_id=payload.user_id,
        role=payload.role,
        session_id=payload.sid,
    )
    tokens = set_request_context(ctx)

    try:
        await websocket.send_json({
            "type": "connected",
            "message": "OLTVIA Sokratik AI Hattına Bağlandı.",
            "user_id": str(payload.user_id),
            "tenant_id": str(payload.tenant_id),
        })

        while True:
            raw_text = await websocket.receive_text()
            data = json.loads(raw_text)
            action = data.get("action")

            if action == "ping":
                await websocket.send_json({"type": "pong", "timestamp": datetime.now(UTC).isoformat()})
                continue

            if action == "ask_socratic":
                question = data.get("question", "")
                conversation_id_str = data.get("conversation_id")
                
                async with AsyncSessionLocal() as db:
                    conv_id = uuid.UUID(conversation_id_str) if conversation_id_str else None
                    if not conv_id:
                        new_conv = ChatConversation(
                            tenant_id=payload.tenant_id,
                            created_by_user_id=payload.user_id,
                            title="Sokratik Canlı Soru",
                            conversation_type="ai_tutor",
                        )
                        db.add(new_conv)
                        await db.flush()
                        conv_id = new_conv.id

                    # Soru ve AI yanıtını kaydet
                    u_msg = ChatMessage(
                        tenant_id=payload.tenant_id,
                        conversation_id=conv_id,
                        sender_user_id=payload.user_id,
                        sender_role="student",
                        message_text=question,
                    )
                    db.add(u_msg)

                    socratic_answer = (
                        f"Düşünmeye başlayalım: '{question}' sorusunda sence ilk hangi ipucunu incelemeliyiz?"
                    )
                    ai_msg = ChatMessage(
                        tenant_id=payload.tenant_id,
                        conversation_id=conv_id,
                        sender_user_id=None,
                        sender_role="ai_socratic",
                        message_text=socratic_answer,
                        ai_cognitive_data={"depth": 1, "pedagogy": "socratic_dialogue"},
                    )
                    db.add(ai_msg)
                    await db.commit()

                await websocket.send_json({
                    "type": "socratic_response",
                    "conversation_id": str(conv_id),
                    "ai_message": socratic_answer,
                    "depth": 1,
                })
    except WebSocketDisconnect:
        pass
    finally:
        # Context'i temizle
        from app.core.context import reset_request_context
        reset_request_context(tokens)
