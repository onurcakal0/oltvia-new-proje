"""
OLTVIA — Veli Portalı Router'ı (Parent Router).

* Öğrenci Takibi: Bağlı çocukların streak, XP ve günlük ilerlemeleri.
* Sınav Takvimi: Şube sınav tarihleri.
* Finans / Ödeme: Okul taksitleri ve ödeme durumu.
* IDOR Koruması: Veli yalnızca parent_student_links ile kendisine bağlı öğrencilerin verisini görebilir.
"""

from __future__ import annotations

import uuid
from typing import Any
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.context import require_tenant_id, require_user_id
from app.core.database import get_db
from app.core.exceptions import PermissionDeniedError
from app.core.permissions import require_roles
from app.models.parent_records import ParentFinancialRecord, SchoolExamCalendar
from app.models.student_records import StudentDailyProgress
from app.models.user import ParentStudentLink, StudentProfile, User

router = APIRouter(
    prefix="/parent",
    tags=["Parent"],
    dependencies=[Depends(require_roles("parent"))],
)


@router.get("/children", summary="Veliye Bağlı Öğrencileri Listele")
async def get_my_children(
    db: AsyncSession = Depends(get_db),
) -> list[dict[str, Any]]:
    user_id = require_user_id()
    tenant_id = require_tenant_id()

    stmt = (
        select(ParentStudentLink, User, StudentProfile)
        .join(User, ParentStudentLink.student_user_id == User.id)
        .join(StudentProfile, StudentProfile.user_id == User.id)
        .where(
            ParentStudentLink.tenant_id == tenant_id,
            ParentStudentLink.parent_user_id == user_id,
        )
    )
    res = await db.execute(stmt)
    children = []
    for link, student_user, profile in res.all():
        children.append({
            "student_id": str(student_user.id),
            "full_name": student_user.full_name,
            "student_number": profile.student_number,
            "grade_level": profile.grade_level,
            "streak_count": profile.streak_count,
            "xp_total": profile.xp_total,
            "relationship_type": link.relationship_type,
        })
    return children


@router.get("/children/{student_id}/progress", summary="Çocuğun Akademik Gelişim Detayları")
async def get_child_progress(
    student_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> list[dict[str, Any]]:
    user_id = require_user_id()
    tenant_id = require_tenant_id()

    # IDOR Koruması: Veli bu öğrenciye gerçekten bağlı mı?
    link_stmt = select(ParentStudentLink).where(
        ParentStudentLink.tenant_id == tenant_id,
        ParentStudentLink.parent_user_id == user_id,
        ParentStudentLink.student_user_id == student_id,
    )
    link_res = await db.execute(link_stmt)
    if not link_res.scalars().first():
        raise PermissionDeniedError("Bu öğrencinin gelişim verilerini görüntüleme yetkiniz yok.")

    dp_stmt = (
        select(StudentDailyProgress)
        .where(
            StudentDailyProgress.tenant_id == tenant_id,
            StudentDailyProgress.student_user_id == student_id,
        )
        .order_by(StudentDailyProgress.date.desc())
        .limit(30)
    )
    dp_res = await db.execute(dp_stmt)
    progress_records = dp_res.scalars().all()
    return [
        {
            "date": p.date.isoformat(),
            "questions_solved": p.questions_solved,
            "correct_count": p.correct_count,
            "wrong_count": p.wrong_count,
            "study_duration_min": p.study_duration_min,
            "xp_earned": p.xp_earned,
        }
        for p in progress_records
    ]


@router.get("/finances", summary="Okul Taksit ve Ödeme Durumu")
async def get_finances(
    db: AsyncSession = Depends(get_db),
) -> list[dict[str, Any]]:
    user_id = require_user_id()
    tenant_id = require_tenant_id()

    stmt = (
        select(ParentFinancialRecord)
        .where(
            ParentFinancialRecord.tenant_id == tenant_id,
            ParentFinancialRecord.parent_user_id == user_id,
        )
        .order_by(ParentFinancialRecord.installment_no)
    )
    res = await db.execute(stmt)
    records = res.scalars().all()
    return [
        {
            "id": str(r.id),
            "student_id": str(r.student_user_id),
            "installment_no": r.installment_no,
            "amount": r.amount,
            "due_date": r.due_date.isoformat(),
            "status": r.status,
            "paid_at": r.paid_at.isoformat() if r.paid_at else None,
        }
        for r in records
    ]


@router.get("/exam-calendar", summary="Okul Sınav Takvimi")
async def get_exam_calendar(
    db: AsyncSession = Depends(get_db),
) -> list[dict[str, Any]]:
    tenant_id = require_tenant_id()
    stmt = (
        select(SchoolExamCalendar)
        .where(SchoolExamCalendar.tenant_id == tenant_id)
        .order_by(SchoolExamCalendar.exam_date)
    )
    res = await db.execute(stmt)
    exams = res.scalars().all()
    return [
        {
            "id": str(e.id),
            "exam_name": e.exam_name,
            "exam_date": e.exam_date.isoformat(),
            "exam_type": e.exam_type,
            "branch_id": str(e.branch_id) if e.branch_id else None,
        }
        for e in exams
    ]
