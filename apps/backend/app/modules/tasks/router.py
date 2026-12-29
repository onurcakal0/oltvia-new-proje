"""
OLTVIA — 4 Rollü Eş Zamanlı Görev & Ödev API Router'ı.

* Öğrenci: kendi görev/ödevlerini görür, "Başladım" veya "Teslim Et" diyerek anlık günceller.
* Öğretmen: şubeye veya bireysel öğrenciye ödev/görev atar, teslimleri canlı izler, puanlar/revizyon ister.
* Veli: bağlı çocuğunun görev/ödev durumunu ve öğretmen değerlendirmelerini canlı izler.
* Okul İdaresi: okul geneli canlı ödev istatistiklerini ve teslim oranlarını izler.
"""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Any, Literal

from fastapi import APIRouter, Depends, Header, Query, status
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.context import get_current_role, require_tenant_id, require_user_id
from app.core.database import get_db
from app.core.exceptions import NotFoundError, PermissionDeniedError
from app.core.permissions import require_authenticated, require_roles
from app.models.branch import Branch
from app.models.notification import Notification
from app.models.teacher_records import TaskAssignment, TaskSubmission
from app.models.user import StudentProfile, User
from app.modules.progress.hub import progress_hub
from app.modules.progress.service import (
    assert_can_view_student_progress,
    get_teacher_allowed_student_ids,
)
from app.modules.tasks.service import (
    get_admin_tasks_overview,
    get_student_tasks_snapshot,
    get_teacher_tasks_overview,
)

router = APIRouter(prefix="/tasks", tags=["Tasks & Homeworks Realtime"])


class TaskCreateRequest(BaseModel):
    target_scope: Literal["branch", "student"] = "branch"
    branch_id: uuid.UUID | None = None
    target_student_id: uuid.UUID | None = None
    task_type: Literal["odev", "gorev", "proje", "tekrar_testi"] = "odev"
    subject_name: str = Field(min_length=2, max_length=100)
    title: str = Field(min_length=3, max_length=255)
    description: str = Field(default="", max_length=2000)
    priority: Literal["low", "normal", "high", "critical"] = "normal"
    estimated_min: int = Field(default=45, ge=5, le=480)
    due_date: datetime

    @field_validator("subject_name", "title", "description", mode="before")
    @classmethod
    def _strip(cls, v: Any) -> Any:
        return v.strip() if isinstance(v, str) else v


class StudentTaskUpdateRequest(BaseModel):
    status: Literal["pending", "in_progress", "submitted"]
    student_note: str | None = Field(default=None, max_length=1000)

    @field_validator("student_note", mode="before")
    @classmethod
    def _strip(cls, v: Any) -> Any:
        return v.strip() if isinstance(v, str) else v


class GradeTaskRequest(BaseModel):
    status: Literal["graded", "revision"] = "graded"
    score: float | None = Field(default=None, ge=0, le=100)
    teacher_feedback: str | None = Field(default=None, max_length=1000)

    @field_validator("teacher_feedback", mode="before")
    @classmethod
    def _strip(cls, v: Any) -> Any:
        return v.strip() if isinstance(v, str) else v


# ---------------------------------------------------------------------- Öğrenci Uç Noktaları
@router.get(
    "/me",
    summary="Öğrencinin Görev ve Ödev Listesi",
    dependencies=[Depends(require_roles("student"))],
)
async def get_my_tasks(db: AsyncSession = Depends(get_db)) -> dict[str, Any]:
    return await get_student_tasks_snapshot(db, require_tenant_id(), require_user_id())


@router.patch(
    "/me/{task_id}",
    summary="Öğrenci Görev/Ödev Durumunu Güncelle (Başladım / Teslim Et)",
    dependencies=[Depends(require_roles("student"))],
)
async def update_my_task_status(
    task_id: uuid.UUID,
    req: StudentTaskUpdateRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    tenant_id = require_tenant_id()
    student_id = require_user_id()

    sub = (
        await db.execute(
            select(TaskSubmission).where(
                TaskSubmission.tenant_id == tenant_id,
                TaskSubmission.task_id == task_id,
                TaskSubmission.student_user_id == student_id,
            )
        )
    ).scalars().first()
    if not sub:
        raise NotFoundError("Görev veya ödev kaydı bulunamadı.")

    sub.status = req.status
    if req.student_note is not None:
        sub.student_note = req.student_note
    if req.status == "submitted":
        sub.submitted_at = datetime.now(UTC)

    await db.commit()
    await progress_hub.broadcast_student_update(
        tenant_id=tenant_id,
        student_user_id=student_id,
        event_type="task_status_updated",
        summary={"task_id": str(task_id), "status": req.status},
    )
    return await get_student_tasks_snapshot(db, tenant_id, student_id)


# ---------------------------------------------------------------------- Çok Rollü Öğrenci Ödev Görünümü (Veli / Öğretmen / İdare)
@router.get(
    "/students/{student_id}",
    summary="Öğrencinin Görev & Ödev Durumu (IDOR Korumalı)",
    dependencies=[Depends(require_authenticated)],
)
async def get_student_tasks_by_id(
    student_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    tenant_id = require_tenant_id()
    viewer_id = require_user_id()
    viewer_role = get_current_role() or ""

    await assert_can_view_student_progress(db, tenant_id, viewer_id, viewer_role, student_id)
    return await get_student_tasks_snapshot(db, tenant_id, student_id)


# ---------------------------------------------------------------------- Öğretmen Ödev & Görev Yönetimi
@router.get(
    "/teacher/list",
    summary="Öğretmenin Atadığı Ödevler, Teslim Matrisi ve Hedeflenebilir Şube/Öğrenciler",
    dependencies=[Depends(require_roles("teacher"))],
)
async def list_teacher_tasks(db: AsyncSession = Depends(get_db)) -> dict[str, Any]:
    return await get_teacher_tasks_overview(db, require_tenant_id(), require_user_id())


@router.post(
    "/teacher",
    summary="Şubeye veya Tekil Öğrenciye Yeni Ödev / Görev Ata (Anlık Yayınlanır)",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles("teacher"))],
)
async def create_teacher_task(
    req: TaskCreateRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    tenant_id = require_tenant_id()
    teacher_id = require_user_id()
    allowed_ids = await get_teacher_allowed_student_ids(db, tenant_id, teacher_id)
    teacher_name = await db.scalar(select(User.full_name).where(User.id == teacher_id)) or "Öğretmen"

    recipient_ids: list[uuid.UUID] = []
    branch_name = ""
    resolved_branch_id: uuid.UUID | None = None
    resolved_student_id: uuid.UUID | None = None

    if req.target_scope == "student":
        if not req.target_student_id or req.target_student_id not in allowed_ids:
            raise PermissionDeniedError("Seçilen öğrenci sınıflarınızda bulunamadı.")
        resolved_student_id = req.target_student_id
        recipient_ids = [req.target_student_id]
        st_branch = (
            await db.execute(
                select(Branch.id, Branch.name)
                .join(StudentProfile, StudentProfile.branch_id == Branch.id)
                .where(StudentProfile.user_id == req.target_student_id)
            )
        ).first()
        if st_branch:
            resolved_branch_id = st_branch[0]
            branch_name = st_branch[1]
    else:
        if not req.branch_id:
            raise NotFoundError("Lütfen hedef bir şube seçin.")
        branch = (
            await db.execute(
                select(Branch).where(Branch.id == req.branch_id, Branch.tenant_id == tenant_id)
            )
        ).scalars().first()
        if not branch:
            raise NotFoundError("Şube bulunamadı.")
        resolved_branch_id = branch.id
        branch_name = branch.name

        rows = (
            await db.execute(
                select(User.id)
                .join(StudentProfile, StudentProfile.user_id == User.id)
                .where(
                    User.tenant_id == tenant_id,
                    User.role == "student",
                    User.is_active.is_(True),
                    StudentProfile.branch_id == branch.id,
                )
            )
        ).all()
        recipient_ids = [uid for (uid,) in rows if uid in allowed_ids]
        if not recipient_ids:
            raise PermissionDeniedError("Bu şubede ödev atanabilecek yetkili öğrenci bulunamadı.")

    task = TaskAssignment(
        tenant_id=tenant_id,
        teacher_user_id=teacher_id,
        teacher_name=teacher_name,
        target_scope=req.target_scope,
        branch_id=resolved_branch_id,
        branch_name=branch_name,
        target_student_id=resolved_student_id,
        task_type=req.task_type,
        subject_name=req.subject_name,
        title=req.title,
        description=req.description,
        priority=req.priority,
        estimated_min=req.estimated_min,
        due_date=req.due_date,
    )
    db.add(task)
    await db.flush()

    for sid in recipient_ids:
        db.add(
            TaskSubmission(
                tenant_id=tenant_id,
                task_id=task.id,
                student_user_id=sid,
                status="pending",
            )
        )
        db.add(
            Notification(
                tenant_id=tenant_id,
                recipient_user_id=sid,
                target_role="student",
                sender_type="teacher",
                sender_name=teacher_name,
                title=f"Yeni {req.subject_name}: {req.title}",
                message=req.description or f"Son teslim: {req.due_date.strftime('%d.%m.%Y')}",
                category="assignment",
                action_url="gorevler-odevler",
                action_label="Ödevi aç",
                priority="high" if req.priority in ("high", "critical") else "normal",
            )
        )

    await db.commit()

    # Hedeflenen her öğrencinin kanalına ve kurum özetine anlık yayın
    for sid in recipient_ids:
        await progress_hub.broadcast_student_update(
            tenant_id=tenant_id,
            student_user_id=sid,
            event_type="task_created",
            summary={"task_id": str(task.id), "title": task.title},
        )

    return await get_teacher_tasks_overview(db, tenant_id, teacher_id)


@router.delete(
    "/teacher/{task_id}",
    summary="Öğretmenin Kendi Atadığı Ödevi Silmesi",
    dependencies=[Depends(require_roles("teacher"))],
)
async def delete_teacher_task(
    task_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    tenant_id = require_tenant_id()
    teacher_id = require_user_id()

    task = (
        await db.execute(
            select(TaskAssignment).where(
                TaskAssignment.id == task_id,
                TaskAssignment.tenant_id == tenant_id,
                TaskAssignment.teacher_user_id == teacher_id,
            )
        )
    ).scalars().first()
    if not task:
        raise NotFoundError("Ödev bulunamadı.")

    sub_sids = [
        uid
        for (uid,) in (
            await db.execute(
                select(TaskSubmission.student_user_id).where(
                    TaskSubmission.tenant_id == tenant_id,
                    TaskSubmission.task_id == task_id,
                )
            )
        ).all()
    ]
    await db.delete(task)
    await db.commit()

    for sid in sub_sids:
        await progress_hub.broadcast_student_update(
            tenant_id=tenant_id,
            student_user_id=sid,
            event_type="task_deleted",
            summary={"task_id": str(task_id)},
        )

    return await get_teacher_tasks_overview(db, tenant_id, teacher_id)


@router.post(
    "/teacher/{task_id}/grade/{student_id}",
    summary="Öğrencinin Teslimini Puanla veya Revizyon İste (Anlık Yayınlanır)",
    dependencies=[Depends(require_roles("teacher"))],
)
async def grade_student_task(
    task_id: uuid.UUID,
    student_id: uuid.UUID,
    req: GradeTaskRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    tenant_id = require_tenant_id()
    teacher_id = require_user_id()

    task = (
        await db.execute(
            select(TaskAssignment).where(
                TaskAssignment.id == task_id,
                TaskAssignment.tenant_id == tenant_id,
                TaskAssignment.teacher_user_id == teacher_id,
            )
        )
    ).scalars().first()
    if not task:
        raise NotFoundError("Ödev bulunamadı.")

    sub = (
        await db.execute(
            select(TaskSubmission).where(
                TaskSubmission.tenant_id == tenant_id,
                TaskSubmission.task_id == task_id,
                TaskSubmission.student_user_id == student_id,
            )
        )
    ).scalars().first()
    if not sub:
        raise NotFoundError("Öğrenci teslim kaydı bulunamadı.")

    sub.status = req.status
    if req.score is not None:
        sub.score = req.score
    if req.teacher_feedback is not None:
        sub.teacher_feedback = req.teacher_feedback
    sub.graded_at = datetime.now(UTC)

    await db.commit()
    await progress_hub.broadcast_student_update(
        tenant_id=tenant_id,
        student_user_id=student_id,
        event_type="task_graded",
        summary={"task_id": str(task_id), "status": req.status, "score": req.score},
    )
    return await get_teacher_tasks_overview(db, tenant_id, teacher_id)


# ---------------------------------------------------------------------- Okul İdaresi Ödev Özeti
@router.get(
    "/admin/overview",
    summary="Okul Geneli Canlı Ödev ve Görev Özeti",
    dependencies=[Depends(require_roles("school_admin"))],
)
async def get_admin_tasks(
    school_code: str | None = Query(default=None),
    x_school_code: str | None = Header(default=None, alias="X-School-Code"),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    from app.modules.school_admin.router import resolve_tenant_id

    tenant_id = await resolve_tenant_id(db, school_code, x_school_code)
    return await get_admin_tasks_overview(db, tenant_id)
