"""
OLTVIA — Öğrenci Portalı Router'ı (Student Router).

* Dashboard: Streak sayısı, Toplam XP, Sınıf Liderlik Tablosu.
* Müfredat & Dersler: Miras alınan MEB müfredatı ve okul dersleri.
* Soru Çözme & Gamification: Dinamik XP hesaplama ve günlük ilerleme motoru.
* Kişisel Çalışma Çizelgesi: Bireysel haftalık plan.
"""

from __future__ import annotations

import uuid
from datetime import UTC, date, datetime
from typing import Any
from fastapi import APIRouter, Depends, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.context import get_current_user_id, require_tenant_id, require_user_id
from app.core.database import get_db
from app.core.exceptions import NotFoundError
from app.core.permissions import require_roles
from app.models.branch import Branch
from app.models.student_records import StudentDailyProgress, StudentPersonalSchedule
from app.models.user import StudentProfile, User
from app.services.shared_curriculum import SharedCurriculumService
from app.services.shared_ui_stream import SharedUIStreamService

router = APIRouter(
    prefix="/student",
    tags=["Student"],
    dependencies=[Depends(require_roles("student"))],
)


# ---------------------------------------------------------------------- Schemas
class QuestionSolveRequest(BaseModel):
    subject_id: uuid.UUID
    difficulty: str = Field(default="medium", pattern="^(easy|medium|hard)$")
    is_correct: bool = True
    duration_sec: int = Field(default=60, ge=1)


class ScheduleItemRequest(BaseModel):
    day_of_week: int = Field(ge=1, le=7)
    start_time: str = Field(description="HH:MM:SS formatı")
    end_time: str = Field(description="HH:MM:SS formatı")
    subject_name: str
    topic_name: str


# ---------------------------------------------------------------------- Dashboard & Gamification
@router.get("/dashboard", summary="Öğrenci Ana Kontrol Paneli ve Liderlik Durumu")
async def get_student_dashboard(
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    user_id = require_user_id()
    tenant_id = require_tenant_id()

    # Öğrenci Profilini Çek
    sp_stmt = select(StudentProfile).where(StudentProfile.user_id == user_id)
    sp_res = await db.execute(sp_stmt)
    profile = sp_res.scalars().first()
    if not profile:
        raise NotFoundError("Öğrenci profili bulunamadı.")

    # Bugünün İlerlemesi
    today = date.today()
    dp_stmt = select(StudentDailyProgress).where(
        StudentDailyProgress.tenant_id == tenant_id,
        StudentDailyProgress.student_user_id == user_id,
        StudentDailyProgress.date == today,
    )
    dp_res = await db.execute(dp_stmt)
    progress = dp_res.scalars().first()

    # Şube Liderlik Tablosu
    leaderboard = []
    user_rank = 1
    if profile.branch_id:
        lb_stmt = (
            select(StudentProfile, User.full_name)
            .join(User, StudentProfile.user_id == User.id)
            .where(
                StudentProfile.tenant_id == tenant_id,
                StudentProfile.branch_id == profile.branch_id,
                User.is_active.is_(True),
            )
            .order_by(desc(StudentProfile.xp_total))
            .limit(10)
        )
        lb_res = await db.execute(lb_stmt)
        for idx, (sp_item, full_name) in enumerate(lb_res.all(), start=1):
            if sp_item.user_id == user_id:
                user_rank = idx
            # İlk iki harf / baş harfler (Örn: Deniz K.)
            parts = full_name.split()
            short_name = f"{parts[0]} {parts[1][0]}." if len(parts) > 1 else full_name
            leaderboard.append({
                "rank": idx,
                "name": "Sen" if sp_item.user_id == user_id else short_name,
                "xp": sp_item.xp_total,
                "is_current_user": sp_item.user_id == user_id,
            })

    return {
        "streak_count": profile.streak_count,
        "xp_total": profile.xp_total,
        "current_level": profile.current_level,
        "rank": user_rank,
        "today_questions": progress.questions_solved if progress else 0,
        "today_correct": progress.correct_count if progress else 0,
        "today_duration_min": progress.study_duration_min if progress else 0,
        "leaderboard": leaderboard,
    }


@router.post("/solve-question", summary="Soru Çöz ve XP Kazan")
async def solve_question(
    req: QuestionSolveRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    user_id = require_user_id()
    tenant_id = require_tenant_id()

    # Öğrenci Profilini Çek
    sp_stmt = select(StudentProfile).where(StudentProfile.user_id == user_id)
    sp_res = await db.execute(sp_stmt)
    profile = sp_res.scalars().first()
    if not profile:
        raise NotFoundError("Öğrenci profili bulunamadı.")

    # XP Hesaplama Motoru
    ui_stream_service = SharedUIStreamService(db)
    rule = await ui_stream_service.get_effective_stream_rule()
    earned_xp = ui_stream_service.calculate_question_xp(
        rule=rule,
        difficulty=req.difficulty,
        streak_count=profile.streak_count,
        is_correct=req.is_correct,
    )

    # Profil Toplam XP Güncelle
    profile.xp_total += earned_xp
    # Seri Güncellemesi: Doğruysa ve serisi yoksa 1 yap
    if req.is_correct and profile.streak_count == 0:
        profile.streak_count = 1

    # Günlük İlerleme Kaydı (Upsert Mantığı)
    today = date.today()
    dp_stmt = select(StudentDailyProgress).where(
        StudentDailyProgress.tenant_id == tenant_id,
        StudentDailyProgress.student_user_id == user_id,
        StudentDailyProgress.date == today,
    )
    dp_res = await db.execute(dp_stmt)
    progress = dp_res.scalars().first()

    if not progress:
        progress = StudentDailyProgress(
            tenant_id=tenant_id,
            student_user_id=user_id,
            date=today,
            questions_solved=1,
            correct_count=1 if req.is_correct else 0,
            wrong_count=0 if req.is_correct else 1,
            study_duration_min=max(1, req.duration_sec // 60),
            xp_earned=earned_xp,
        )
        db.add(progress)
    else:
        progress.questions_solved += 1
        if req.is_correct:
            progress.correct_count += 1
        else:
            progress.wrong_count += 1
        progress.study_duration_min += max(1, req.duration_sec // 60)
        progress.xp_earned += earned_xp

    await db.commit()
    return {
        "earned_xp": earned_xp,
        "new_xp_total": profile.xp_total,
        "streak_count": profile.streak_count,
        "is_correct": req.is_correct,
    }


# ---------------------------------------------------------------------- Müfredat
@router.get("/curriculum", summary="Öğrencinin Sınıfına Uygun Müfredat")
async def get_curriculum(
    db: AsyncSession = Depends(get_db),
) -> list[dict[str, Any]]:
    user_id = require_user_id()
    sp_stmt = select(StudentProfile.grade_level).where(StudentProfile.user_id == user_id)
    sp_res = await db.execute(sp_stmt)
    grade = sp_res.scalar_one_or_none() or 10

    service = SharedCurriculumService(db)
    subjects = await service.get_effective_subjects(grade_level=grade)
    return [
        {
            "id": str(s.id),
            "code": s.code,
            "name": s.name,
            "grade_level": s.grade_level,
            "field_type": s.field_type,
            "is_global": s.is_global,
        }
        for s in subjects
    ]


# ---------------------------------------------------------------------- Kişisel Çizelge
@router.get("/schedule", summary="Öğrencinin Haftalık Kişisel Planı")
async def get_personal_schedule(
    db: AsyncSession = Depends(get_db),
) -> list[dict[str, Any]]:
    user_id = require_user_id()
    tenant_id = require_tenant_id()
    stmt = (
        select(StudentPersonalSchedule)
        .where(
            StudentPersonalSchedule.tenant_id == tenant_id,
            StudentPersonalSchedule.student_user_id == user_id,
        )
        .order_by(StudentPersonalSchedule.day_of_week, StudentPersonalSchedule.start_time)
    )
    res = await db.execute(stmt)
    items = res.scalars().all()
    return [
        {
            "id": str(i.id),
            "day_of_week": i.day_of_week,
            "start_time": i.start_time.isoformat(),
            "end_time": i.end_time.isoformat(),
            "subject_name": i.subject_name,
            "topic_name": i.topic_name,
            "is_completed": i.is_completed,
        }
        for i in items
    ]
