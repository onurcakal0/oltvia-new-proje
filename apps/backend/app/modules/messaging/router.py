"""
OLTVIA — Öğretmen ↔ Öğrenci Mesajlaşma Router'ı.

* Konuşmalar: Gelen kutusu listesi, okunmamış sayacı.
* İletiler: Metin + tek ek (fotoğraf / video / ses kaydı).
* Ekler: Yalnızca konuşmanın tarafları indirebilir (kimlik doğrulamalı).
* Sohbeti öğrenci başlatır; öğretmen gelen kutusundan yanıtlar.
"""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from fastapi import APIRouter, Depends, File, Form, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.context import current_role, require_tenant_id, require_user_id
from app.core.database import get_db
from app.core.exceptions import DomainValidationError, NotFoundError, PermissionDeniedError
from app.core.permissions import require_authenticated
from app.models.messaging import DirectMessage, DirectThread
from app.models.user import User

router = APIRouter(
    prefix="/messaging",
    tags=["Messaging"],
    dependencies=[Depends(require_authenticated)],
)

UPLOAD_ROOT = Path(__file__).resolve().parents[3] / "uploads" / "messages"
MAX_ATTACHMENT_BYTES = 25 * 1024 * 1024  # 25 MB
MAX_BODY_CHARS = 4000

# İzin verilen ek türleri: mime → (tür, uzantı). Başka hiçbir şey kabul edilmez.
ALLOWED_MIME: dict[str, tuple[str, str]] = {
    "image/jpeg": ("image", ".jpg"),
    "image/png": ("image", ".png"),
    "image/webp": ("image", ".webp"),
    "image/gif": ("image", ".gif"),
    "video/mp4": ("video", ".mp4"),
    "video/webm": ("video", ".webm"),
    "video/quicktime": ("video", ".mov"),
    "audio/webm": ("audio", ".webm"),
    "audio/ogg": ("audio", ".ogg"),
    "audio/mpeg": ("audio", ".mp3"),
    "audio/mp4": ("audio", ".m4a"),
    "audio/x-m4a": ("audio", ".m4a"),
    "audio/aac": ("audio", ".aac"),
    "audio/wav": ("audio", ".wav"),
    "audio/x-wav": ("audio", ".wav"),
}
PREVIEW_BY_KIND = {"image": "📷 Fotoğraf", "video": "🎥 Video", "audio": "🎤 Ses kaydı"}


class ThreadCreateRequest(BaseModel):
    peer_user_id: uuid.UUID


def _me() -> tuple[uuid.UUID, uuid.UUID, str]:
    role = current_role.get()
    if role not in ("student", "teacher"):
        raise PermissionDeniedError("Mesajlaşma yalnızca öğrenci ve öğretmenler içindir.")
    return require_tenant_id(), require_user_id(), role


def _iso(dt: datetime | None) -> str | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=UTC)
    return dt.isoformat()


def _peer_dict(u: User | None) -> dict[str, Any]:
    if u is None:
        return {"id": None, "full_name": "Kullanıcı", "role": "", "subtitle": ""}
    if u.role == "teacher":
        tp = u.teacher_profile
        sub = (tp.branch_name if tp else "") or "Öğretmen"
    else:
        sp = u.student_profile
        cls = sp.branch.name if sp and sp.branch else ""
        sub = f"{cls} • {sp.student_number}" if sp and cls else (sp.student_number if sp else "Öğrenci")
    return {"id": str(u.id), "full_name": u.full_name, "role": u.role, "subtitle": sub, "avatar_url": None}


def _thread_dict(t: DirectThread, role: str, peer: User | None) -> dict[str, Any]:
    return {
        "id": str(t.id),
        "peer": _peer_dict(peer),
        "last_message_at": _iso(t.last_message_at),
        "last_message_preview": t.last_message_preview or "",
        "unread": t.student_unread if role == "student" else t.teacher_unread,
    }


def _message_dict(m: DirectMessage, my_id: uuid.UUID) -> dict[str, Any]:
    att = None
    if m.attachment_path:
        att = {
            "kind": m.attachment_kind,
            "name": m.attachment_name,
            "mime": m.attachment_mime,
            "size": m.attachment_size,
            "duration": m.attachment_duration,
            "url": f"/api/v1/messaging/messages/{m.id}/attachment",
        }
    return {
        "id": str(m.id),
        "mine": m.sender_user_id == my_id,
        "sender_role": m.sender_role,
        "topic": m.topic or "",
        "body": m.body or "",
        "attachment": att,
        "created_at": _iso(m.created_at),
        "read": m.read_at is not None,
    }


async def _get_thread_for_member(db: AsyncSession, thread_id: uuid.UUID) -> tuple[DirectThread, str, uuid.UUID]:
    tenant_id, user_id, role = _me()
    t = (
        await db.execute(
            select(DirectThread).where(
                DirectThread.id == thread_id,
                DirectThread.tenant_id == tenant_id,
            )
        )
    ).scalars().first()
    # Var olmayan ile yetkisiz konuşma aynı cevabı verir (varlık sızdırma yok).
    if not t or user_id not in (t.student_user_id, t.teacher_user_id):
        raise NotFoundError("Konuşma bulunamadı.")
    return t, role, user_id


# ---------------------------------------------------------------------- Konuşmalar
@router.get("/threads", summary="Gelen Kutusu: Konuşma Listesi")
async def list_threads(db: AsyncSession = Depends(get_db)) -> list[dict[str, Any]]:
    tenant_id, user_id, role = _me()
    col = DirectThread.student_user_id if role == "student" else DirectThread.teacher_user_id
    peer_col = "teacher_user_id" if role == "student" else "student_user_id"
    threads = (
        await db.execute(
            select(DirectThread)
            .where(DirectThread.tenant_id == tenant_id, col == user_id)
            .order_by(DirectThread.last_message_at.desc(), DirectThread.created_at.desc())
        )
    ).scalars().all()
    peer_ids = {getattr(t, peer_col) for t in threads}
    peers: dict[uuid.UUID, User] = {}
    if peer_ids:
        rows = (await db.execute(select(User).where(User.id.in_(peer_ids), User.tenant_id == tenant_id))).scalars().all()
        peers = {u.id: u for u in rows}
    return [_thread_dict(t, role, peers.get(getattr(t, peer_col))) for t in threads]


@router.post("/threads", summary="Öğretmenle Sohbet Başlat (Öğrenci)")
async def open_thread(req: ThreadCreateRequest, db: AsyncSession = Depends(get_db)) -> dict[str, Any]:
    tenant_id, user_id, role = _me()
    if role != "student":
        raise PermissionDeniedError("Sohbeti öğrenci başlatır; öğretmenler gelen kutusundan yanıtlar.")
    teacher = (
        await db.execute(
            select(User).where(
                User.id == req.peer_user_id,
                User.tenant_id == tenant_id,
                User.role == "teacher",
                User.is_active.is_(True),
            )
        )
    ).scalars().first()
    if not teacher:
        raise NotFoundError("Öğretmen bulunamadı.")

    t = (
        await db.execute(
            select(DirectThread).where(
                DirectThread.tenant_id == tenant_id,
                DirectThread.student_user_id == user_id,
                DirectThread.teacher_user_id == teacher.id,
            )
        )
    ).scalars().first()
    if not t:
        t = DirectThread(tenant_id=tenant_id, student_user_id=user_id, teacher_user_id=teacher.id)
        db.add(t)
        await db.commit()
        await db.refresh(t)
    return _thread_dict(t, role, teacher)


@router.get("/unread-count", summary="Toplam Okunmamış Mesaj Sayısı")
async def unread_count(db: AsyncSession = Depends(get_db)) -> dict[str, int]:
    tenant_id, user_id, role = _me()
    col = DirectThread.student_user_id if role == "student" else DirectThread.teacher_user_id
    unread = DirectThread.student_unread if role == "student" else DirectThread.teacher_unread
    rows = (await db.execute(select(unread).where(DirectThread.tenant_id == tenant_id, col == user_id))).scalars().all()
    return {"unread": int(sum(rows))}


# ---------------------------------------------------------------------- İletiler
@router.get("/threads/{thread_id}/messages", summary="Konuşmanın İletileri (okundu olarak işaretler)")
async def get_messages(thread_id: uuid.UUID, db: AsyncSession = Depends(get_db)) -> dict[str, Any]:
    t, role, user_id = await _get_thread_for_member(db, thread_id)

    msgs = (
        await db.execute(
            select(DirectMessage)
            .where(DirectMessage.thread_id == t.id)
            .order_by(DirectMessage.created_at.desc())
            .limit(300)
        )
    ).scalars().all()
    msgs = list(reversed(msgs))

    # Karşı tarafın gönderdiği okunmamışları okundu yap + sayaç sıfırla.
    now = datetime.now(UTC)
    changed = False
    for m in msgs:
        if m.sender_user_id != user_id and m.read_at is None:
            m.read_at = now
            changed = True
    if role == "student" and t.student_unread:
        t.student_unread = 0
        changed = True
    if role == "teacher" and t.teacher_unread:
        t.teacher_unread = 0
        changed = True
    out = [_message_dict(m, user_id) for m in msgs]
    if changed:
        await db.commit()
    return {"messages": out}


@router.post("/threads/{thread_id}/messages", summary="Mesaj Gönder (metin / fotoğraf / video / ses)")
async def send_message(
    thread_id: uuid.UUID,
    body: str | None = Form(default=None),
    topic: str | None = Form(default=None),
    duration: int | None = Form(default=None),
    file: UploadFile | None = File(default=None),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    t, role, user_id = await _get_thread_for_member(db, thread_id)

    text = (body or "").strip()
    if len(text) > MAX_BODY_CHARS:
        raise DomainValidationError(f"Mesaj en fazla {MAX_BODY_CHARS} karakter olabilir.")
    if not text and not file:
        raise DomainValidationError("Boş mesaj gönderilemez.")

    attach: dict[str, Any] = {}
    if file is not None and file.filename is not None:
        mime = (file.content_type or "").split(";")[0].strip().lower()
        if mime not in ALLOWED_MIME:
            raise DomainValidationError("Yalnızca fotoğraf, video ve ses dosyaları gönderilebilir.")
        kind, ext = ALLOWED_MIME[mime]

        dest_dir = UPLOAD_ROOT / str(t.tenant_id) / str(t.id)
        dest_dir.mkdir(parents=True, exist_ok=True)
        dest = dest_dir / f"{uuid.uuid4().hex}{ext}"
        size = 0
        try:
            with dest.open("wb") as fh:
                while chunk := await file.read(1024 * 1024):
                    size += len(chunk)
                    if size > MAX_ATTACHMENT_BYTES:
                        raise DomainValidationError("Dosya en fazla 25 MB olabilir.")
                    fh.write(chunk)
        except Exception:
            dest.unlink(missing_ok=True)
            raise
        if size == 0:
            dest.unlink(missing_ok=True)
            raise DomainValidationError("Dosya boş.")

        # Görünen ad: yalnızca dosya adı kısmı, kontrol karakterleri temizlenmiş.
        safe_name = "".join(c for c in Path(file.filename).name if c.isprintable())[:200] or f"dosya{ext}"
        attach = {
            "attachment_path": str(dest.relative_to(UPLOAD_ROOT)),
            "attachment_kind": kind,
            "attachment_name": safe_name,
            "attachment_mime": mime,
            "attachment_size": size,
            "attachment_duration": duration if duration and 0 < duration < 3600 else None,
        }

    now = datetime.now(UTC)
    msg = DirectMessage(
        tenant_id=t.tenant_id,
        thread_id=t.id,
        sender_user_id=user_id,
        sender_role=role,
        topic=(topic or "").strip()[:120] or None,
        body=text or None,
        created_at=now,
        **attach,
    )
    db.add(msg)
    t.last_message_at = now
    t.last_message_preview = (text[:120] if text else PREVIEW_BY_KIND.get(attach.get("attachment_kind", ""), ""))
    if role == "student":
        t.teacher_unread = (t.teacher_unread or 0) + 1
    else:
        t.student_unread = (t.student_unread or 0) + 1
    await db.commit()
    await db.refresh(msg)
    return _message_dict(msg, user_id)


@router.get("/messages/{message_id}/attachment", summary="Ek Dosyayı İndir (yalnızca konuşma tarafları)")
async def get_attachment(message_id: uuid.UUID, db: AsyncSession = Depends(get_db)) -> FileResponse:
    tenant_id, user_id, _role = _me()
    m = (
        await db.execute(
            select(DirectMessage).where(DirectMessage.id == message_id, DirectMessage.tenant_id == tenant_id)
        )
    ).scalars().first()
    if not m or not m.attachment_path:
        raise NotFoundError("Ek bulunamadı.")
    await _get_thread_for_member(db, m.thread_id)  # yetki: konuşma tarafı mı?

    path = (UPLOAD_ROOT / m.attachment_path).resolve()
    if UPLOAD_ROOT.resolve() not in path.parents or not path.is_file():
        raise NotFoundError("Ek bulunamadı.")
    return FileResponse(
        path,
        media_type=m.attachment_mime or "application/octet-stream",
        headers={"X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=3600"},
    )

