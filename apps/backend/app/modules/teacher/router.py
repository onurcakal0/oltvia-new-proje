"""
OLTVIA — Öğretmen Portalı Router'ı (Teacher Router).

* Şubeler & Dersler: Atanmış sınıflar ve dersler.
* Müfredat Takibi: Kazanım tamamlama ve işleme kaydı.
* Ödev Yönetimi: Ödev verme, teslimleri listeleme ve notlandırma.
* Hızlı Müdahale: Öğrenciye mesaj, etüt daveti ve tekrar testi (bkz. interventions.py).
* Hassas PDR Kayıtları: AES-256-GCM / AAD ile şifrelenmiş görüşme notları.
"""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Any
from fastapi import APIRouter, Depends, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.context import require_tenant_id, require_user_id
from app.core.database import get_db
from app.core.exceptions import NotFoundError
from app.core.permissions import require_roles
from app.core.security import build_aad, field_encryptor
from app.models.branch import Branch, BranchTeacherAssignment
from app.models.curriculum import Subject
from app.models.student_records import StudentPDRRecord
from app.models.teacher_records import (
    Homework,
    HomeworkSubmission,
    TeacherCurriculumTracking,
)
from app.modules.teacher.interventions import InterventionRequest, intervene, list_my_students

router = APIRouter(
    prefix="/teacher",
    tags=["Teacher"],
    dependencies=[Depends(require_roles("teacher"))],
)


# ---------------------------------------------------------------------- Schemas
class CurriculumTrackRequest(BaseModel):
    branch_id: uuid.UUID
    outcome_id: uuid.UUID
    status: str = Field(default="taught", pattern="^(planned|taught|reinforced)$")


class HomeworkCreateRequest(BaseModel):
    branch_id: uuid.UUID
    subject_id: uuid.UUID
    title: str = Field(min_length=3, max_length=255)
    description: str
    due_date: datetime


class GradeSubmissionRequest(BaseModel):
    submission_id: uuid.UUID
    score: float = Field(ge=0, le=100)
    feedback: str | None = None


class PDRCreateRequest(BaseModel):
    student_user_id: uuid.UUID
    notes: str = Field(min_length=5, description="Görüşme notları (Veritabanında AES-256 ile şifrelenir)")
    action_plan: str | None = None
    tags: str | None = None


# ---------------------------------------------------------------------- Atanmış Şubeler
@router.get("/branches", summary="Öğretmenin Atandığı Şube ve Dersler")
async def get_my_branches(
    db: AsyncSession = Depends(get_db),
) -> list[dict[str, Any]]:
    user_id = require_user_id()
    tenant_id = require_tenant_id()

    stmt = (
        select(BranchTeacherAssignment, Branch, Subject)
        .join(Branch, BranchTeacherAssignment.branch_id == Branch.id)
        .outerjoin(Subject, BranchTeacherAssignment.subject_id == Subject.id)
        .where(
            BranchTeacherAssignment.tenant_id == tenant_id,
            BranchTeacherAssignment.teacher_user_id == user_id,
        )
    )
    res = await db.execute(stmt)
    items = []
    for assign, branch, subject in res.all():
        items.append({
            "assignment_id": str(assign.id),
            "branch_id": str(branch.id),
            "branch_name": branch.name,
            "grade_level": branch.grade_level,
            "subject_id": str(subject.id) if subject else None,
            "subject_name": subject.name if subject else "Genel",
            "is_class_advisor": assign.is_class_advisor,
        })
    return items


# ---------------------------------------------------------------------- Öğrenciler ve Hızlı Müdahale
@router.get("/students", summary="Öğretmenin Şubelerindeki Öğrenciler")
async def get_my_students(db: AsyncSession = Depends(get_db)) -> list[dict[str, Any]]:
    return await list_my_students(db)


@router.post("/interventions", summary="Öğrenciye Mesaj, Etüt Daveti veya Tekrar Testi Gönder")
async def create_intervention(req: InterventionRequest, db: AsyncSession = Depends(get_db)) -> dict[str, Any]:
    return await intervene(db, req)


# ---------------------------------------------------------------------- Müfredat Takibi
@router.post("/curriculum/track", summary="Kazanım İşlendi Olarak İşaretle")
async def track_curriculum(
    req: CurriculumTrackRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    user_id = require_user_id()
    tenant_id = require_tenant_id()

    tracking = TeacherCurriculumTracking(
        tenant_id=tenant_id,
        teacher_user_id=user_id,
        branch_id=req.branch_id,
        outcome_id=req.outcome_id,
        completed_at=datetime.now(UTC),
        status=req.status,
    )
    db.add(tracking)
    await db.commit()
    return {"status": "success", "message": "Kazanım işleme durumu kaydedildi."}


# ---------------------------------------------------------------------- Ödev Yönetimi
@router.get("/homeworks", summary="Verilen Ödevleri Listele")
async def list_homeworks(
    branch_id: uuid.UUID | None = None,
    db: AsyncSession = Depends(get_db),
) -> list[dict[str, Any]]:
    user_id = require_user_id()
    tenant_id = require_tenant_id()

    stmt = select(Homework).where(
        Homework.tenant_id == tenant_id,
        Homework.teacher_user_id == user_id,
    )
    if branch_id:
        stmt = stmt.where(Homework.branch_id == branch_id)
    res = await db.execute(stmt.order_by(Homework.due_date.desc()))
    homeworks = res.scalars().all()
    return [
        {
            "id": str(h.id),
            "branch_id": str(h.branch_id),
            "subject_id": str(h.subject_id),
            "title": h.title,
            "description": h.description,
            "due_date": h.due_date.isoformat(),
        }
        for h in homeworks
    ]


@router.post("/homeworks", summary="Yeni Ödev Tanımla", status_code=status.HTTP_201_CREATED)
async def create_homework(
    req: HomeworkCreateRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    user_id = require_user_id()
    tenant_id = require_tenant_id()

    hw = Homework(
        tenant_id=tenant_id,
        teacher_user_id=user_id,
        branch_id=req.branch_id,
        subject_id=req.subject_id,
        title=req.title,
        description=req.description,
        due_date=req.due_date,
    )
    db.add(hw)
    await db.commit()
    return {"id": str(hw.id), "title": hw.title, "status": "created"}


@router.post("/homeworks/grade", summary="Ödev Notlandır")
async def grade_homework(
    req: GradeSubmissionRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    tenant_id = require_tenant_id()
    stmt = select(HomeworkSubmission).where(
        HomeworkSubmission.id == req.submission_id,
        HomeworkSubmission.tenant_id == tenant_id,
    )
    res = await db.execute(stmt)
    sub = res.scalars().first()
    if not sub:
        raise NotFoundError("Ödev teslimi bulunamadı.")

    sub.score = req.score
    sub.teacher_feedback = req.feedback
    await db.commit()
    return {"status": "success", "message": "Ödev notlandırıldı."}


# ---------------------------------------------------------------------- PDR (Alan Bazlı Şifreleme)
@router.post("/pdr", summary="Öğrenci PDR Kaydı Ekle (AES-256 Şifreli)")
async def create_pdr_record(
    req: PDRCreateRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    user_id = require_user_id()
    tenant_id = require_tenant_id()
    record_id = uuid.uuid4()

    # Kriptografik AAD (Tenant + Record + Field)
    aad_notes = build_aad(tenant_id=tenant_id, record_id=record_id, field="encrypted_notes")
    encrypted_notes = field_encryptor.encrypt(req.notes, aad=aad_notes)

    encrypted_plan: str | None = None
    if req.action_plan:
        aad_plan = build_aad(tenant_id=tenant_id, record_id=record_id, field="encrypted_action_plan")
        encrypted_plan = field_encryptor.encrypt(req.action_plan, aad=aad_plan)

    pdr = StudentPDRRecord(
        id=record_id,
        tenant_id=tenant_id,
        student_user_id=req.student_user_id,
        counselor_user_id=user_id,
        session_date=datetime.now(UTC),
        encrypted_notes=encrypted_notes,
        encrypted_action_plan=encrypted_plan,
        tags=req.tags,
    )
    db.add(pdr)
    await db.commit()
    return {"status": "success", "pdr_id": str(record_id), "message": "PDR kaydı güvenle şifrelenerek saklandı."}
