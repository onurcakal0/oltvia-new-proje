"""
OLTVIA — Öğretmenin tek tıkla müdahalesi: mesaj, etüt daveti, tekrar testi.

* Öğretmen yalnızca atandığı veya ders programında dersine girdiği şubelerin
  öğrencilerini görür ve yalnızca onlara gönderebilir.
* Mesaj, öğrencinin mesaj kutusuna düşer. Etüt ve test bildirim olarak iletilir.
* Seçilen öğrencilerden biri kapsam dışındaysa hiçbirine gönderilmez.
"""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Any, Literal

from pydantic import BaseModel, Field, field_validator
from sqlalchemy import select, union
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.context import require_tenant_id, require_user_id
from app.core.exceptions import NotFoundError
from app.models.branch import Branch, BranchTeacherAssignment
from app.models.messaging import DirectMessage, DirectThread
from app.models.notification import Notification
from app.models.teacher_records import BranchSchedule
from app.models.user import StudentProfile, User


class InterventionRequest(BaseModel):
    student_user_ids: list[uuid.UUID] = Field(min_length=1, max_length=60)
    kind: Literal["message", "etut", "test"]
    title: str = Field(min_length=3, max_length=120)
    text: str = Field(min_length=3, max_length=2000)

    @field_validator("title", "text", mode="before")
    @classmethod
    def _strip(cls, v: Any) -> Any:
        return v.strip() if isinstance(v, str) else v


#: Bildirim türü -> (kategori, açılacak öğrenci sekmesi, düğme yazısı)
_NOTIFICATION_META = {
    "etut": ("lesson", "ders-programi", "Programı aç"),
    "test": ("assignment", "gorevler-odevler", "Görevlere git"),
}


async def list_my_students(db: AsyncSession) -> list[dict[str, Any]]:
    """Öğretmenin şubelerindeki etkin öğrenciler, şube ve ada göre sıralı."""
    tenant_id, user_id = require_tenant_id(), require_user_id()
    my_branches = union(
        select(BranchTeacherAssignment.branch_id).where(
            BranchTeacherAssignment.tenant_id == tenant_id,
            BranchTeacherAssignment.teacher_user_id == user_id,
        ),
        select(BranchSchedule.branch_id).where(
            BranchSchedule.tenant_id == tenant_id,
            BranchSchedule.teacher_user_id == user_id,
        ),
    ).subquery()
    rows = await db.execute(
        select(User.id, User.full_name, StudentProfile.student_number, Branch.id, Branch.name)
        .join(StudentProfile, StudentProfile.user_id == User.id)
        .join(Branch, Branch.id == StudentProfile.branch_id)
        .where(
            User.tenant_id == tenant_id,
            Branch.tenant_id == tenant_id,
            User.role == "student",
            User.is_active.is_(True),
            Branch.id.in_(select(my_branches.c.branch_id)),
        )
        .order_by(Branch.grade_level.desc(), Branch.name, User.full_name)
    )
    return [
        {
            "id": str(uid),
            "full_name": name,
            "student_number": number,
            "branch_id": str(branch_id),
            "branch_name": branch_name,
        }
        for uid, name, number, branch_id, branch_name in rows.all()
    ]


async def intervene(db: AsyncSession, req: InterventionRequest) -> dict[str, Any]:
    tenant_id, user_id = require_tenant_id(), require_user_id()
    targets = set(req.student_user_ids)
    allowed = {uuid.UUID(s["id"]) for s in await list_my_students(db)}
    if not targets <= allowed:
        # Var olmayan ile yetkisiz öğrenci aynı cevabı verir (varlık sızdırma yok).
        raise NotFoundError("Seçilen öğrencilerden biri sınıflarınızda bulunamadı. Hiçbir gönderim yapılmadı.")

    if req.kind == "message":
        await _send_messages(db, tenant_id, user_id, targets, req)
    else:
        category, tab, label = _NOTIFICATION_META[req.kind]
        teacher_name = await db.scalar(select(User.full_name).where(User.id == user_id))
        db.add_all(
            Notification(
                tenant_id=tenant_id,
                recipient_user_id=student_id,
                target_role="student",
                sender_type="teacher",
                sender_name=teacher_name or "Öğretmenin",
                title=req.title,
                message=req.text,
                category=category,
                action_url=tab,
                action_label=label,
                priority="high",
            )
            for student_id in targets
        )
    await db.commit()
    return {"status": "success", "kind": req.kind, "delivered": len(targets)}


async def _send_messages(
    db: AsyncSession, tenant_id: uuid.UUID, teacher_id: uuid.UUID, targets: set[uuid.UUID], req: InterventionRequest
) -> None:
    now = datetime.now(UTC)
    found = await db.execute(
        select(DirectThread).where(
            DirectThread.tenant_id == tenant_id,
            DirectThread.teacher_user_id == teacher_id,
            DirectThread.student_user_id.in_(targets),
        )
    )
    threads = {t.student_user_id: t for t in found.scalars().all()}
    for student_id in targets:
        thread = threads.get(student_id)
        if thread is None:
            thread = DirectThread(tenant_id=tenant_id, student_user_id=student_id, teacher_user_id=teacher_id)
            db.add(thread)
            await db.flush()
        db.add(
            DirectMessage(
                tenant_id=tenant_id,
                thread_id=thread.id,
                sender_user_id=teacher_id,
                sender_role="teacher",
                topic=req.title,
                body=req.text,
                created_at=now,
            )
        )
        thread.last_message_at = now
        thread.last_message_preview = req.text[:120]
        thread.student_unread = (thread.student_unread or 0) + 1
