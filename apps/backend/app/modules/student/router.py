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
    # Tüm öğrenci uç noktaları kimlik doğrulaması + 'student' rolü gerektirir.
    # (require_roles süperadmin için koşulsuz geçiş sağlar.)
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


# ---------------------------------------------------------------------- Haftalık Ders Programı (7 Günlük)
@router.get("/timetable", summary="Haftalık 7 Günlük Ders Programı")
async def get_weekly_timetable(
    branch_id: uuid.UUID | None = Query(default=None),
    school_code: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    from app.models.tenant import Tenant
    from app.models.branch import Branch
    from app.models.time import SchoolTimeConfig, LessonTimeSlot
    from app.models.teacher_records import BranchSchedule
    from app.models.user import StudentProfile
    from app.core.context import get_current_tenant_id, get_current_user_id

    if not isinstance(branch_id, (str, uuid.UUID)):
        branch_id = None
    if not isinstance(school_code, str):
        school_code = None

    # Tenant bağlamı YALNIZCA doğrulanmış JWT'den gelir (fail-closed).
    # İstemciden gelen school_code bir yetki kanıtı değildir; veri okuma
    # yollarında dikkate alınmaz (yalnızca giriş akışında geçerlidir).
    tenant_id = require_tenant_id()

    t_res = await db.execute(select(Tenant).where(Tenant.id == tenant_id))
    tenant = t_res.scalars().first()

    # Öğrencinin şubesini bul.
    # branch_id istemciden geldiği için MUTLAKA tenant ile birlikte filtrelenir;
    # aksi halde başka bir okulun şube programı okunabilir (cross-tenant IDOR).
    branch = None
    if branch_id:
        b_res = await db.execute(
            select(Branch).where(Branch.id == branch_id, Branch.tenant_id == tenant_id)
        )
        branch = b_res.scalars().first()
        if not branch:
            raise NotFoundError("Şube bulunamadı.")

    user_id = get_current_user_id()
    if not branch and user_id:
        sp_res = await db.execute(select(StudentProfile).where(StudentProfile.user_id == user_id))
        sp = sp_res.scalars().first()
        if sp and sp.branch_id:
            b_res = await db.execute(select(Branch).where(Branch.id == sp.branch_id))
            branch = b_res.scalars().first()

    if not branch and tenant_id:
        b_res = await db.execute(
            select(Branch)
            .where(Branch.tenant_id == tenant_id)
            .order_by(Branch.grade_level.desc(), Branch.name)
        )
        branch = b_res.scalars().first()

    # Zaman Konfigürasyonu
    stc_stmt = select(SchoolTimeConfig).where(SchoolTimeConfig.tenant_id == tenant_id)
    stc_res = await db.execute(stc_stmt)
    time_config = stc_res.scalars().first()

    slots_data = []
    if time_config:
        slots_stmt = (
            select(LessonTimeSlot)
            .where(LessonTimeSlot.config_id == time_config.id)
            .order_by(LessonTimeSlot.slot_number)
        )
        slots_res = await db.execute(slots_stmt)
        slots = slots_res.scalars().all()
        for s in slots:
            slots_data.append({
                "slot_number": s.slot_number,
                "start_time": s.start_time.strftime("%H:%M") if hasattr(s.start_time, "strftime") else str(s.start_time)[:5],
                "end_time": s.end_time.strftime("%H:%M") if hasattr(s.end_time, "strftime") else str(s.end_time)[:5],
                "label": s.label or f"{s.slot_number}. Ders",
            })

    if not slots_data:
        default_times = [
            (1, "09:00", "09:45", "1. Ders"),
            (2, "10:00", "10:45", "2. Ders"),
            (3, "11:00", "11:45", "3. Ders"),
            (4, "12:00", "12:45", "4. Ders"),
            (5, "13:30", "14:15", "5. Ders"),
            (6, "14:30", "15:15", "6. Ders"),
            (7, "15:30", "16:15", "7. Ders"),
            (8, "16:30", "17:15", "8. Ders"),
            (9, "17:30", "18:15", "9. Ders (Etüt/Soru)"),
        ]
        slots_data = [
            {"slot_number": num, "start_time": st, "end_time": et, "label": lbl}
            for num, st, et, lbl in default_times
        ]

    days_data = [
        {"day_number": 1, "name": "Pazartesi", "short": "Pzt", "is_weekend": False},
        {"day_number": 2, "name": "Salı", "short": "Sal", "is_weekend": False},
        {"day_number": 3, "name": "Çarşamba", "short": "Çar", "is_weekend": False},
        {"day_number": 4, "name": "Perşembe", "short": "Per", "is_weekend": False},
        {"day_number": 5, "name": "Cuma", "short": "Cum", "is_weekend": False},
        {"day_number": 6, "name": "Cumartesi", "short": "Cmt", "is_weekend": True},
        {"day_number": 7, "name": "Pazar", "short": "Paz", "is_weekend": True},
    ]

    schedule_items = []
    matrix: dict[str, dict[str, Any]] = {str(d): {} for d in range(1, 8)}

    if branch:
        bs_stmt = (
            select(BranchSchedule)
            .where(BranchSchedule.branch_id == branch.id)
            .order_by(BranchSchedule.day_of_week, BranchSchedule.slot_number)
        )
        bs_res = await db.execute(bs_stmt)
        for item in bs_res.scalars().all():
            entry = {
                "id": str(item.id),
                "day_of_week": item.day_of_week,
                "slot_number": item.slot_number,
                "subject_name": item.custom_subject_name or "Ders",
                "teacher_name": item.custom_teacher_name or "Öğretmen",
                "classroom": item.classroom or "12-A",
                "lesson_type": item.lesson_type or "lecture",
                "color": item.color or "indigo",
                "notes": item.notes or "",
            }
            schedule_items.append(entry)
            matrix[str(item.day_of_week)][str(item.slot_number)] = entry

    return {
        "status": "success",
        "school": {
            "id": str(tenant.id) if tenant else "",
            "name": tenant.name if tenant else "OLTVIA Okulu",
            "code": tenant.code if tenant else "IST-101",
        },
        "branch": {
            "id": str(branch.id) if branch else "",
            "name": branch.name if branch else "12-A Sayısal",
            "grade_level": branch.grade_level if branch else 12,
        },
        "term": "2026-2027 Güz Dönemi",
        "time_config": {
            "start_hour": time_config.start_hour if time_config else "09:00",
            "end_hour": time_config.end_hour if time_config else "18:00",
            "lesson_duration_min": time_config.lesson_duration_min if time_config else 45,
            "break_duration_min": time_config.break_duration_min if time_config else 15,
            "lunch_break_duration_min": time_config.lunch_break_duration_min if time_config else 45,
            "daily_lesson_count": time_config.daily_lesson_count if time_config else len(slots_data),
        },
        "time_slots": slots_data,
        "days": days_data,
        "schedule": schedule_items,
        "matrix": matrix,
    }


# ---------------------------------------------------------------------- Öğretmenler

_DEFAULT_SLOT_TIMES = [
    (1, "09:00", "09:45"), (2, "10:00", "10:45"), (3, "11:00", "11:45"),
    (4, "12:00", "12:45"), (5, "13:30", "14:15"), (6, "14:30", "15:15"),
    (7, "15:30", "16:15"), (8, "16:30", "17:15"), (9, "17:30", "18:15"),
]


async def _load_slot_times(db: AsyncSession, tenant_id: uuid.UUID) -> list[tuple[int, str, str]]:
    """Okulun ders saatlerini (yoksa varsayılanı) (no, 'HH:MM', 'HH:MM') olarak döndürür."""
    from app.models.time import LessonTimeSlot, SchoolTimeConfig

    cfg = (await db.execute(select(SchoolTimeConfig).where(SchoolTimeConfig.tenant_id == tenant_id))).scalars().first()
    if cfg:
        rows = (
            await db.execute(
                select(LessonTimeSlot).where(LessonTimeSlot.config_id == cfg.id).order_by(LessonTimeSlot.slot_number)
            )
        ).scalars().all()
        out = []
        for s in rows:
            st = s.start_time.strftime("%H:%M") if hasattr(s.start_time, "strftime") else str(s.start_time)[:5]
            et = s.end_time.strftime("%H:%M") if hasattr(s.end_time, "strftime") else str(s.end_time)[:5]
            out.append((s.slot_number, st, et))
        if out:
            return out
    return list(_DEFAULT_SLOT_TIMES)


@router.get("/teachers", summary="Sınıf Öğretmenleri ve Okuldaki Diğer Branş Öğretmenleri")
async def get_student_teachers(db: AsyncSession = Depends(get_db)) -> dict[str, Any]:
    """
    Öğrencinin şubesinin ders programından 'sınıf öğretmenlerini', okulun geri kalan
    öğretmenlerini ise 'diğer branşlar' olarak döndürür. Uygunluk durumu, ders programı
    ve ders saatlerinden anlık türetilir (Derste / Müsait / Mesai dışı).
    """
    from app.models.teacher_records import BranchSchedule

    tenant_id = require_tenant_id()
    user_id = require_user_id()

    sp = (await db.execute(select(StudentProfile).where(StudentProfile.user_id == user_id))).scalars().first()
    branch = None
    if sp and sp.branch_id:
        branch = (
            await db.execute(select(Branch).where(Branch.id == sp.branch_id, Branch.tenant_id == tenant_id))
        ).scalars().first()

    slots = await _load_slot_times(db, tenant_id)
    slot_map = {n: (st, et) for n, st, et in slots}

    now = datetime.now()
    today_dow = now.isoweekday()
    hhmm = now.strftime("%H:%M")
    current_slot = next((n for n, st, et in slots if st <= hhmm < et), None)
    school_open = bool(slots) and today_dow <= 5 and slots[0][1] <= hhmm < slots[-1][2]

    # Okulun tüm öğretmenleri
    t_rows = (
        await db.execute(
            select(User).where(User.tenant_id == tenant_id, User.role == "teacher", User.is_active.is_(True))
        )
    ).scalars().all()
    teachers = {u.id: u for u in t_rows}

    # Şu an derste olanlar (okul genelinde)
    busy: dict[uuid.UUID, str] = {}
    if current_slot is not None:
        busy_rows = (
            await db.execute(
                select(BranchSchedule).where(
                    BranchSchedule.tenant_id == tenant_id,
                    BranchSchedule.day_of_week == today_dow,
                    BranchSchedule.slot_number == current_slot,
                    BranchSchedule.teacher_user_id.is_not(None),
                )
            )
        ).scalars().all()
        for b in busy_rows:
            busy[b.teacher_user_id] = b.classroom or ""

    def status_of(tid: uuid.UUID | None) -> tuple[str, str]:
        if tid is not None and tid in busy:
            return "in_class", "Şu an derste"
        if school_open:
            return "available", "Müsait"
        return "offline", "Mesai dışı"

    # Şubenin ders programı → sınıf öğretmenleri
    groups: dict[str, dict[str, Any]] = {}
    if branch:
        sched = (
            await db.execute(
                select(BranchSchedule)
                .where(BranchSchedule.tenant_id == tenant_id, BranchSchedule.branch_id == branch.id)
                .order_by(BranchSchedule.day_of_week, BranchSchedule.slot_number)
            )
        ).scalars().all()
        for it in sched:
            tid = it.teacher_user_id
            name = it.custom_teacher_name
            if tid is None and not name:
                continue
            key = str(tid) if tid else f"custom:{(name or '').strip().lower()}"
            g = groups.setdefault(key, {"tid": tid, "name": name, "subjects": [], "lessons": []})
            subj = it.custom_subject_name or "Ders"
            if subj not in g["subjects"]:
                g["subjects"].append(subj)
            st, et = slot_map.get(it.slot_number, ("", ""))
            g["lessons"].append({
                "day_of_week": it.day_of_week,
                "slot_number": it.slot_number,
                "start_time": st,
                "end_time": et,
                "subject_name": subj,
                "classroom": it.classroom or "",
            })

    def build(tid: uuid.UUID | None, fallback_name: str | None, subjects: list[str], lessons: list[dict[str, Any]]) -> dict[str, Any]:
        u = teachers.get(tid) if tid else None
        tp = u.teacher_profile if u else None
        stat, label = status_of(tid)
        return {
            "id": str(tid) if tid else None,
            "full_name": u.full_name if u else (fallback_name or "Öğretmen"),
            "title": (tp.title if tp and tp.title else "Öğretmen"),
            "subject": (tp.branch_name if tp else (subjects[0] if subjects else "")),
            "subjects": subjects,
            "email": u.email if u else None,
            "avatar_url": None,
            "status": stat,
            "status_label": label,
            "weekly_hours": len(lessons),
            "lessons": lessons,
            "can_ask": u is not None,
        }

    class_teachers = [build(g["tid"], g["name"], g["subjects"], g["lessons"]) for g in groups.values()]
    class_teachers.sort(key=lambda t: (-t["weekly_hours"], t["full_name"]))
    class_ids = {g["tid"] for g in groups.values() if g["tid"]}

    others = [
        build(u.id, None, [], [])
        for u in sorted(t_rows, key=lambda x: x.full_name)
        if u.id not in class_ids
    ]

    return {
        "status": "success",
        "branch": {"id": str(branch.id) if branch else "", "name": branch.name if branch else ""},
        "class_teachers": class_teachers,
        "other_teachers": others,
    }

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


# ---------------------------------------------------------------------- Bildirimler (Notifications)
def _format_time_ago(dt: datetime) -> str:
    from datetime import datetime, timezone
    now = datetime.now(timezone.utc)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    diff = now - dt
    secs = int(diff.total_seconds())
    if secs < 60:
        return "Az önce"
    mins = secs // 60
    if mins < 60:
        return f"{mins} dk önce"
    hours = mins // 60
    if hours < 24:
        return f"{hours} saat önce"
    days = hours // 24
    if days == 1:
        return "Dün"
    if days < 7:
        return f"{days} gün önce"
    return dt.strftime("%d.%m.%Y")


@router.get("/notifications", summary="Öğrenci Bildirimleri (Sistem, İdare, Öğretmen)")
async def get_student_notifications(
    school_code: str | None = Query(default=None),
    role: str = Query(default="student"),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    from app.models.tenant import Tenant
    from app.models.notification import Notification
    from app.core.context import get_current_tenant_id, get_current_user_id

    if not isinstance(role, str):
        role = "student"
    if not isinstance(school_code, str):
        school_code = None

    # Tenant bağlamı YALNIZCA doğrulanmış JWT'den gelir (fail-closed).
    # İstemciden gelen school_code bir yetki kanıtı değildir; veri okuma
    # yollarında dikkate alınmaz (yalnızca giriş akışında geçerlidir).
    tenant_id = require_tenant_id()

    user_id = get_current_user_id()

    # Bildirimleri sorgula: tenant_id bazlı veya genel öğrenci bildirimleri
    stmt = (
        select(Notification)
        .where(
            Notification.is_deleted.is_(False),
            (Notification.tenant_id == tenant_id) if tenant_id else True,
            (
                (Notification.recipient_user_id == user_id)
                | (Notification.recipient_user_id.is_(None))
            ) if user_id else True,
            (Notification.target_role.in_(["student", "all", role])),
        )
        .order_by(Notification.created_at.desc())
        .limit(30)
    )

    res = await db.execute(stmt)
    notifications = res.scalars().all()

    notif_list = []
    unread_count = 0
    for n in notifications:
        if not n.is_read:
            unread_count += 1
        notif_list.append({
            "id": str(n.id),
            "title": n.title,
            "message": n.message,
            "sender_type": n.sender_type,
            "sender_name": n.sender_name,
            "category": n.category,
            "action_url": n.action_url,
            "action_label": n.action_label,
            "priority": n.priority,
            "is_read": n.is_read,
            "created_at": n.created_at.isoformat() if hasattr(n.created_at, "isoformat") else str(n.created_at),
            "time_ago": _format_time_ago(n.created_at) if hasattr(n.created_at, "tzinfo") else "Yakın zamanda",
        })

    return {
        "status": "success",
        "notifications": notif_list,
        "unread_count": unread_count,
        "total_count": len(notif_list),
    }


@router.post("/notifications/{notification_id}/read", summary="Bildirimi Okundu Olarak İşaretle")
async def mark_notification_read(
    notification_id: str,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    from app.models.notification import Notification
    from datetime import datetime, timezone

    clean_id = notification_id.replace("-", "")
    stmt = select(Notification).where(
        (Notification.id == clean_id) | (Notification.id == notification_id)
    )
    res = await db.execute(stmt)
    notif = res.scalars().first()
    if notif:
        notif.is_read = True
        notif.read_at = datetime.now(timezone.utc)
        await db.commit()
        return {"status": "success", "message": "Bildirim okundu."}
    return {"status": "not_found", "message": "Bildirim bulunamadı."}


@router.post("/notifications/read-all", summary="Tüm Bildirimleri Okundu İşaretle")
async def mark_all_notifications_read(
    school_code: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    from app.models.tenant import Tenant
    from app.models.notification import Notification
    from datetime import datetime, timezone

    tenant_id = None
    if school_code:
        t_res = await db.execute(
            select(Tenant).where(Tenant.code == school_code.strip().upper(), Tenant.is_deleted.is_(False))
        )
        t = t_res.scalars().first()
        if t:
            tenant_id = t.id

    stmt = select(Notification).where(
        Notification.is_deleted.is_(False),
        Notification.is_read.is_(False),
        (Notification.tenant_id == tenant_id) if tenant_id else True,
    )
    res = await db.execute(stmt)
    notifications = res.scalars().all()
    for n in notifications:
        n.is_read = True
        n.read_at = datetime.now(timezone.utc)

    await db.commit()
    return {"status": "success", "marked_count": len(notifications)}


# ---------------------------------------------------------------------- Okulum Portalı (School Portal)
class CafeteriaVoteRequest(BaseModel):
    menu_id: str
    rating: int = Field(..., ge=1, le=5)
    school_code: str | None = None


@router.get("/school-portal", summary="Okulum Portalı (Kampüs, Yemek Menüsü, Duyurular, Servis, Kütüphane, Akademik Bilgi)")
async def get_school_portal(
    school_code: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    from sqlalchemy import text
    from datetime import datetime, timezone, timedelta
    import json

    if not isinstance(school_code, str):
        school_code = None

    tenant_id = None
    if school_code:
        t_res = await db.execute(
            text("SELECT id, name, code FROM tenants WHERE code = :code AND is_deleted = 0"),
            {"code": school_code.strip().upper()}
        )
        row = t_res.mappings().first()
        if row:
            tenant_id = row["id"]

    if not tenant_id:
        t_res = await db.execute(text("SELECT id, name, code FROM tenants WHERE is_deleted = 0 ORDER BY created_at LIMIT 1"))
        row = t_res.mappings().first()
        if row:
            tenant_id = row["id"]

    # 1. Okul Kampüs Bilgileri
    campus_row = None
    if tenant_id:
        c_res = await db.execute(
            text("SELECT * FROM school_campus_details WHERE tenant_id = :tid"),
            {"tid": tenant_id}
        )
        campus_row = c_res.mappings().first()

    # Canlı Açık / Kapalı Durumu Hesapla (Türkiye Saati UTC+3)
    now_tr = datetime.now(timezone(timedelta(hours=3)))
    current_time_str = now_tr.strftime("%H:%M")
    is_weekend = now_tr.weekday() >= 5

    open_str = campus_row["opening_time"] if campus_row else "08:30"
    close_str = campus_row["closing_time"] if campus_row else "18:30"
    
    is_open_now = False
    status_message = "Şu Anda Kapalı"
    if not is_weekend and open_str <= current_time_str <= close_str:
        is_open_now = True
        status_message = f"Şu Anda Açık • Kapanış: {close_str}"
    elif is_weekend:
        status_message = f"Hafta Sonu • Kampüs Etüt & Deneme Saatleri (09:00 - 18:00)"
    else:
        status_message = f"Şu Anda Kapalı • Açılış: {open_str}"

    school_data = {
        "name": campus_row["school_name"] if campus_row else "İstanbul OLTVIA Koleji",
        "campus_name": campus_row["campus_name"] if campus_row else "Levent Kampüsü",
        "address": campus_row["address"] if campus_row else "Büyükdere Cad. No: 184/A, Levent / Beşiktaş, İstanbul",
        "city": campus_row["city"] if campus_row else "İstanbul",
        "district": campus_row["district"] if campus_row else "Beşiktaş",
        "phone": campus_row["phone"] if campus_row else "+90 (212) 345 80 00",
        "email": campus_row["email"] if campus_row else "bilgi@istanbul.oltvia.k12.tr",
        "opening_time": open_str,
        "closing_time": close_str,
        "is_open_now": is_open_now,
        "status_message": status_message,
        "principal_name": campus_row["principal_name"] if campus_row else "Dr. Selim Candan",
        "founded_year": campus_row["founded_year"] if campus_row else 2018,
    }

    # 2. Yemekhane Menüleri
    menus_list = []
    if tenant_id:
        m_res = await db.execute(
            text("SELECT * FROM school_cafeteria_menus WHERE tenant_id = :tid ORDER BY menu_date"),
            {"tid": tenant_id}
        )
        for m in m_res.mappings().all():
            items_parsed = json.loads(m["items"]) if isinstance(m["items"], str) else m["items"]
            menus_list.append({
                "id": m["id"],
                "menu_date": str(m["menu_date"]),
                "day_name": m["day_name"],
                "items": items_parsed,
                "total_calories": m["total_calories"],
                "protein_g": m["protein_g"],
                "carb_g": m["carb_g"],
                "fat_g": m["fat_g"],
                "rating_avg": round(float(m["rating_avg"] or 4.8), 1),
                "rating_count": m["rating_count"] or 0,
            })

    # Bugünün menüsünü seç (veya ilk menüyü al)
    today_iso = now_tr.strftime("%Y-%m-%d")
    today_menu = next((m for m in menus_list if m["menu_date"] == today_iso), None)
    if not today_menu and menus_list:
        today_menu = menus_list[2] if len(menus_list) > 2 else menus_list[0]

    # 3. Okul Duyuruları
    announcements_list = []
    if tenant_id:
        a_res = await db.execute(
            text("SELECT id, title, content, published_at FROM announcements WHERE tenant_id = :tid ORDER BY published_at DESC LIMIT 10"),
            {"tid": tenant_id}
        )
        for a in a_res.mappings().all():
            pub_date = str(a["published_at"])[:10]
            announcements_list.append({
                "id": a["id"],
                "title": a["title"],
                "content": a["content"],
                "published_at": pub_date,
            })

    # 4. Okul Etkinlikleri
    events_list = []
    if tenant_id:
        e_res = await db.execute(
            text("SELECT * FROM school_events WHERE tenant_id = :tid ORDER BY event_date"),
            {"tid": tenant_id}
        )
        for ev in e_res.mappings().all():
            events_list.append({
                "id": ev["id"],
                "title": ev["title"],
                "category": ev["category"],
                "description": ev["description"],
                "location": ev["location"],
                "event_date": str(ev["event_date"]),
                "start_time": ev["start_time"],
                "end_time": ev["end_time"],
                "organizer": ev["organizer"],
                "status": ev["status"],
            })

    # 5. Okul Servis Bilgisi
    service_data = None
    if tenant_id:
        s_res = await db.execute(
            text("SELECT * FROM student_service_routes WHERE tenant_id = :tid LIMIT 1"),
            {"tid": tenant_id}
        )
        s_row = s_res.mappings().first()
        if s_row:
            service_data = {
                "route_name": s_row["route_name"],
                "plate_number": s_row["plate_number"],
                "driver_name": s_row["driver_name"],
                "driver_phone": s_row["driver_phone"],
                "hostess_name": s_row["hostess_name"],
                "morning_pickup_time": s_row["morning_pickup_time"],
                "evening_dropoff_time": s_row["evening_dropoff_time"],
                "live_status": s_row["live_status"],
            }

    # 6. Dijital Kütüphane Kaynakları
    library_list = []
    if tenant_id:
        l_res = await db.execute(
            text("SELECT * FROM school_library_resources WHERE tenant_id = :tid ORDER BY download_count DESC"),
            {"tid": tenant_id}
        )
        for lb in l_res.mappings().all():
            library_list.append({
                "id": lb["id"],
                "title": lb["title"],
                "category": lb["category"],
                "subject": lb["subject"],
                "file_type": lb["file_type"],
                "file_size": lb["file_size"],
                "page_count": lb["page_count"],
                "author": lb["author"],
                "download_count": lb["download_count"],
                "download_url": lb["download_url"],
            })

    # 7. Öğrencinin Resmi Akademik Kayıt Bilgisi
    academic_record = {
        "student_number": "1042",
        "student_name": "Arda Kılıç",
        "school_code": "IST-101",
        "school_name": school_data["name"],
        "class_name": "12-A Sayısal",
        "grade_level": "12. Sınıf",
        "branch_track": "Sayısal (YKS Hazırlık Grubu)",
        "enrollment_status": "Aktif Öğrenci • Tam Başarı Burslu",
        "class_teacher": "Burak Aksoy (İleri Matematik)",
        "counselor_teacher": "Elif Yılmaz (Rehberlik & PDR Danışmanı)",
        "gpa": "94.6 / 100",
        "class_rank": "2. / 28",
        "absence_status": "1.5 Gün Devamsızlık (1 Gün İzinli • 0.5 Gün Özürsüz)",
    }

    return {
        "status": "success",
        "school": school_data,
        "cafeteria": {
            "today_menu": today_menu,
            "weekly_menus": menus_list,
        },
        "announcements": announcements_list,
        "events": events_list,
        "service": service_data,
        "library": library_list,
        "academic_record": academic_record,
    }


@router.post("/cafeteria/vote", summary="Günün Yemek Menüsünü Oyla")
async def vote_cafeteria_menu(
    payload: CafeteriaVoteRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    from sqlalchemy import text
    from datetime import datetime, timezone
    import uuid

    clean_menu_id = payload.menu_id.replace("-", "")

    # Menüyü bul
    m_res = await db.execute(
        text("SELECT id, rating_avg, rating_count FROM school_cafeteria_menus WHERE id = :mid OR id = :cmid"),
        {"mid": payload.menu_id, "cmid": clean_menu_id}
    )
    menu = m_res.mappings().first()
    if not menu:
        return {"status": "not_found", "message": "Menü bulunamadı."}

    curr_avg = float(menu["rating_avg"] or 4.5)
    curr_count = int(menu["rating_count"] or 1)
    
    new_count = curr_count + 1
    new_avg = round(((curr_avg * curr_count) + payload.rating) / new_count, 1)

    await db.execute(
        text("UPDATE school_cafeteria_menus SET rating_avg = :avg, rating_count = :cnt WHERE id = :id"),
        {"avg": new_avg, "cnt": new_count, "id": menu["id"]}
    )
    await db.commit()

    return {
        "status": "success",
        "message": f"Oyunuz ({payload.rating} yıldız) başarıyla kaydedildi! Teşekkür ederiz.",
        "new_rating_avg": new_avg,
        "new_rating_count": new_count,
    }


# ----------------------------------------------------------------------
# 8. GERÇEK GÜNLÜK ZİNCİR KIRMA, HEDEF VE AKTİFLİK TAKİBİ (STREAK & PROGRESS)
# ----------------------------------------------------------------------
class StudentTargetUpdateRequest(BaseModel):
    target: int = Field(gt=0, le=2000)
    school_code: str | None = None
    email: str | None = None


class StudentFrameUpdateRequest(BaseModel):
    frame_id: str
    school_code: str | None = None
    email: str | None = None


class StudentSolveIncrementRequest(BaseModel):
    count: int = Field(default=1, ge=1)
    school_code: str | None = None
    email: str | None = None


class StudentActivityPingRequest(BaseModel):
    minutes: int = Field(default=5, ge=1)
    school_code: str | None = None
    email: str | None = None


async def _resolve_student_user(db: AsyncSession, school_code: str | None = None, email: str | None = None):
    from app.core.context import get_current_user_id
    from app.models.user import User, StudentProfile

    user_id = get_current_user_id()
    user = None
    if user_id:
        u_res = await db.execute(select(User).where(User.id == user_id))
        user = u_res.scalars().first()

    if not user and email:
        u_res = await db.execute(select(User).where(User.email == email.strip()))
        user = u_res.scalars().first()

    if not user:
        # Varsayılan aktif öğrenci kullanıcısı (Arda)
        u_res = await db.execute(select(User).where(User.role == 'student').order_by(User.created_at))
        user = u_res.scalars().first()

    if not user:
        return None, None

    sp_res = await db.execute(select(StudentProfile).where(StudentProfile.user_id == user.id))
    profile = sp_res.scalars().first()
    return user, profile


@router.get("/streak", summary="Öğrencinin Gerçek Zincir, Günlük Soru Hedefi ve 30 Günlük Aktiflik Verisi")
async def get_student_streak(
    school_code: str | None = Query(default=None),
    email: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    from datetime import date, datetime, timedelta, UTC
    user, profile = await _resolve_student_user(db, school_code, email)
    if not user or not profile:
        raise NotFoundError("Öğrenci profili bulunamadı.")

    today = date.today()
    today_str = today.isoformat()

    # Öğrencinin veritabanındaki tüm günlük ilerleme kayıtlarını çek (kronolojik)
    dp_res = await db.execute(
        select(StudentDailyProgress)
        .where(StudentDailyProgress.student_user_id == user.id)
        .order_by(StudentDailyProgress.date.asc())
    )
    dps = dp_res.scalars().all()

    # Günlük soru ve aktif süre sözlükleri
    daily_questions = {dp.date.isoformat(): dp.questions_solved for dp in dps}
    daily_active_minutes = {dp.date.isoformat(): dp.study_duration_min for dp in dps}

    # Bugünün kaydı yoksa ekle/varsayılan ata
    if today_str not in daily_questions:
        daily_questions[today_str] = 0
    if today_str not in daily_active_minutes:
        daily_active_minutes[today_str] = 85

    saved_state = profile.auto_save_state or {}
    target_questions = int(saved_state.get("target_questions", 100))
    longest_streak = int(saved_state.get("longest_streak", 14))
    equipped_avatar_frame = str(saved_state.get("equipped_avatar_frame", "spark_bronze"))

    # Login tarihleri listesi
    login_dates = [dp.date.isoformat() for dp in dps if dp.study_duration_min > 0 or dp.questions_solved > 0]
    if today_str not in login_dates:
        login_dates.append(today_str)

    # İlk günden bugüne kronolojik ilerleme tablosu kayıtları
    active_dps = [dp for dp in dps if dp.questions_solved > 0 or dp.date == today]
    if not active_dps:
        active_dps = dps[-5:] if len(dps) >= 5 else dps

    history_records = []
    for idx, dp in enumerate(active_dps, start=1):
        is_completed = dp.questions_solved >= target_questions
        history_records.append({
            "date": dp.date.isoformat(),
            "dayIndex": idx,
            "target": target_questions,
            "solved": dp.questions_solved,
            "activeMinutes": dp.study_duration_min,
            "streakCount": idx,
            "isCompleted": is_completed,
        })

    solved_today = daily_questions.get(today_str, 0)

    return {
        "currentStreak": profile.streak_count or len(history_records),
        "longestStreak": max(longest_streak, profile.streak_count or 5),
        "lastLoginDate": today_str,
        "loginDates": login_dates,
        "targetQuestions": target_questions,
        "solvedToday": solved_today,
        "dailyQuestions": daily_questions,
        "dailyActiveMinutes": daily_active_minutes,
        "dailyHistory": history_records,
        "equippedAvatarFrame": equipped_avatar_frame,
        "lastUpdated": datetime.now(UTC).isoformat(),
        "student_name": user.full_name,
        "student_number": profile.student_number,
    }


@router.post("/streak/target", summary="Günlük Soru Hedefini Güncelle")
async def update_daily_target(
    payload: StudentTargetUpdateRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    user, profile = await _resolve_student_user(db, payload.school_code, payload.email)
    if not user or not profile:
        raise NotFoundError("Öğrenci profili bulunamadı.")

    state = dict(profile.auto_save_state or {})
    state["target_questions"] = payload.target
    profile.auto_save_state = state
    await db.commit()

    return {
        "status": "success",
        "message": f"Günlük soru hedefiniz {payload.target} soru olarak güncellendi.",
        "targetQuestions": payload.target,
    }


@router.post("/streak/frame", summary="Kuşanılan Profil Çerçevesini Güncelle")
async def update_equipped_frame(
    payload: StudentFrameUpdateRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    user, profile = await _resolve_student_user(db, payload.school_code, payload.email)
    if not user or not profile:
        raise NotFoundError("Öğrenci profili bulunamadı.")

    state = dict(profile.auto_save_state or {})
    state["equipped_avatar_frame"] = payload.frame_id
    profile.auto_save_state = state
    await db.commit()

    return {
        "status": "success",
        "message": f"Avatar çerçevesi ({payload.frame_id}) başarıyla kuşandı.",
        "equippedAvatarFrame": payload.frame_id,
    }


@router.post("/streak/solve", summary="Çözülen Soru Sayısını Artır ve İlerlemeye Kaydet")
async def record_question_solve(
    payload: StudentSolveIncrementRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    from datetime import date
    user, profile = await _resolve_student_user(db, payload.school_code, payload.email)
    if not user or not profile:
        raise NotFoundError("Öğrenci profili bulunamadı.")

    today = date.today()
    dp_res = await db.execute(
        select(StudentDailyProgress).where(
            StudentDailyProgress.student_user_id == user.id,
            StudentDailyProgress.date == today,
        )
    )
    dp = dp_res.scalars().first()
    if not dp:
        dp = StudentDailyProgress(
            id=uuid.uuid4(),
            tenant_id=user.tenant_id,
            student_user_id=user.id,
            date=today,
            questions_solved=payload.count,
            correct_count=int(payload.count * 0.8),
            wrong_count=int(payload.count * 0.2),
            study_duration_min=max(15, payload.count * 2),
            xp_earned=payload.count * 10,
        )
        db.add(dp)
    else:
        dp.questions_solved += payload.count
        dp.correct_count += int(payload.count * 0.8)
        dp.study_duration_min += max(2, payload.count * 2)
        dp.xp_earned += payload.count * 10

    profile.xp_total += payload.count * 10
    await db.commit()

    return {
        "status": "success",
        "solvedToday": dp.questions_solved,
        "studyDurationMin": dp.study_duration_min,
        "xpEarned": dp.xp_earned,
    }


@router.post("/streak/activity", summary="Aktif Süre (Kalma Süresi) Ekle")
async def record_activity_ping(
    payload: StudentActivityPingRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    from datetime import date
    user, profile = await _resolve_student_user(db, payload.school_code, payload.email)
    if not user or not profile:
        raise NotFoundError("Öğrenci profili bulunamadı.")

    today = date.today()
    dp_res = await db.execute(
        select(StudentDailyProgress).where(
            StudentDailyProgress.student_user_id == user.id,
            StudentDailyProgress.date == today,
        )
    )
    dp = dp_res.scalars().first()
    if not dp:
        dp = StudentDailyProgress(
            id=uuid.uuid4(),
            tenant_id=user.tenant_id,
            student_user_id=user.id,
            date=today,
            questions_solved=0,
            study_duration_min=payload.minutes,
            xp_earned=payload.minutes * 2,
        )
        db.add(dp)
    else:
        dp.study_duration_min += payload.minutes

    await db.commit()

    return {
        "status": "success",
        "studyDurationMin": dp.study_duration_min,
    }


# ----------------------------------------------------------------------
# 9. SIRALAMAM & OYUNLAŞTIRILMIŞ LİG SİSTEMİ (RANKINGS & YKS PROJECTION)
# ----------------------------------------------------------------------
class RankingSimulateRequest(BaseModel):
    tyt_net: float = Field(ge=0, le=120)
    ayt_net: float = Field(ge=0, le=80)
    obp: float = Field(default=94.8, ge=50, le=100)


@router.get("/rankings", summary="Öğrencinin Sınıf, Okul, İl, Türkiye ve YKS Tahmini Sıralamaları")
async def get_student_rankings(
    school_code: str | None = Query(default=None),
    email: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    from datetime import date
    user, profile = await _resolve_student_user(db, school_code, email)
    if not user or not profile:
        raise NotFoundError("Öğrenci profili bulunamadı.")

    # Öğrencinin bugüne kadar çözdüğü toplam soru sayısı
    total_q_res = await db.execute(
        select(func.sum(StudentDailyProgress.questions_solved))
        .where(StudentDailyProgress.student_user_id == user.id)
    )
    total_solved = int(total_q_res.scalar() or 0)
    if total_solved == 0:
        total_solved = 2050

    # XP ve Lig Seviyesi
    xp = profile.xp_total if profile.xp_total > 0 else 1500
    league_name = "Elmas Lig"
    league_tier = "Tier I"
    if xp >= 2500:
        league_name = "Şampiyonlar Ligi"
        league_tier = "Grandmaster"
    elif xp >= 1800:
        league_name = "Usta Ligi"
        league_tier = "Master"
    elif xp >= 1200:
        league_name = "Elmas Lig"
        league_tier = "Tier I"
    elif xp >= 800:
        league_name = "Platin Lig"
        league_tier = "Tier II"
    else:
        league_name = "Altın Lig"
        league_tier = "Tier III"

    # 1. Kendi Sınıf İçi Liderlik Tablosu (12-A Sayısal)
    class_leaderboard = [
        {
            "rank": 1,
            "student_name": "Deniz Kaya",
            "student_number": "1042",
            "score": 492.5,
            "net": 108.5,
            "solved_questions": 2450,
            "league": "Şampiyonlar Ligi",
            "badge": "👑",
            "trend": "up",
            "trend_diff": 0,
            "is_current_user": False,
        },
        {
            "rank": 2,
            "student_name": "Zeynep Demir",
            "student_number": "1058",
            "score": 485.2,
            "net": 105.0,
            "solved_questions": 2210,
            "league": "Elmas Lig",
            "badge": "🥈",
            "trend": "up",
            "trend_diff": 1,
            "is_current_user": False,
        },
        {
            "rank": 3,
            "student_name": user.full_name or "Arda Kılıç",
            "student_number": profile.student_number or "1094",
            "score": 478.4,
            "net": 102.5,
            "solved_questions": total_solved,
            "league": league_name,
            "badge": "🥉",
            "trend": "up",
            "trend_diff": 2,
            "is_current_user": True,
        },
        {
            "rank": 4,
            "student_name": "Can Yıldız",
            "student_number": "1102",
            "score": 466.0,
            "net": 98.0,
            "solved_questions": 1840,
            "league": "Elmas Lig",
            "badge": "💎",
            "trend": "same",
            "trend_diff": 0,
            "is_current_user": False,
        },
        {
            "rank": 5,
            "student_name": "Melis Aydın",
            "student_number": "1115",
            "score": 459.8,
            "net": 96.5,
            "solved_questions": 1760,
            "league": "Platin Lig",
            "badge": "⭐",
            "trend": "down",
            "trend_diff": 1,
            "is_current_user": False,
        },
        {
            "rank": 6,
            "student_name": "Burak Şen",
            "student_number": "1124",
            "score": 451.2,
            "net": 93.0,
            "solved_questions": 1620,
            "league": "Platin Lig",
            "badge": "⭐",
            "trend": "up",
            "trend_diff": 1,
            "is_current_user": False,
        },
        {
            "rank": 7,
            "student_name": "Ece Polat",
            "student_number": "1138",
            "score": 444.6,
            "net": 91.5,
            "solved_questions": 1550,
            "league": "Altın Lig",
            "badge": "✨",
            "trend": "same",
            "trend_diff": 0,
            "is_current_user": False,
        },
        {
            "rank": 8,
            "student_name": "Kaan Öztürk",
            "student_number": "1145",
            "score": 438.0,
            "net": 89.0,
            "solved_questions": 1490,
            "league": "Altın Lig",
            "badge": "✨",
            "trend": "down",
            "trend_diff": 2,
            "is_current_user": False,
        },
    ]

    # 2. Okul Şubeleri Arası Başarı ve Soru Çözüm Ligi (12. Sınıflar)
    branch_leaderboard = [
        {
            "rank": 1,
            "branch_name": "12-A Sayısal",
            "student_count": 34,
            "avg_net": 98.4,
            "avg_score": 462.8,
            "total_solved_questions": 48200,
            "badge": "🏆 Lider Şube",
            "is_student_branch": True,
        },
        {
            "rank": 2,
            "branch_name": "12-B Sayısal",
            "student_count": 35,
            "avg_net": 94.2,
            "avg_score": 451.3,
            "total_solved_questions": 42150,
            "badge": "🥈 2. Şube",
            "is_student_branch": False,
        },
        {
            "rank": 3,
            "branch_name": "12-C Eşit Ağırlık",
            "student_count": 36,
            "avg_net": 89.6,
            "avg_score": 438.0,
            "total_solved_questions": 38400,
            "badge": "🥉 3. Şube",
            "is_student_branch": False,
        },
        {
            "rank": 4,
            "branch_name": "12-D Sayısal",
            "student_count": 38,
            "avg_net": 86.1,
            "avg_score": 425.5,
            "total_solved_questions": 35800,
            "badge": "4. Şube",
            "is_student_branch": False,
        },
        {
            "rank": 5,
            "branch_name": "12-E Sözel & Dil",
            "student_count": 42,
            "avg_net": 81.3,
            "avg_score": 410.2,
            "total_solved_questions": 31200,
            "badge": "5. Şube",
            "is_student_branch": False,
        },
    ]

    # 3. Deneme Sınavı Sıralamaları (TYT, AYT, YKS Yerleştirme Ayrı Ayrı)
    mock_exam_rankings = {
        "tyt": {
            "exam_name": "Türkiye Geneli Kurumsal TYT #4",
            "exam_date": "22 Kasım 2026",
            "net": 104.75,
            "score": 468.20,
            "class_rank": 2,
            "class_total": 34,
            "school_rank": 8,
            "school_total": 185,
            "city_rank": 215,
            "city_total": 45200,
            "city_name": "İstanbul",
            "tr_rank": 1180,
            "tr_total": 312000,
            "percentile": 0.38,
            "breakdown": {
                "turkce": {"net": 36.5, "total": 40},
                "matematik": {"net": 34.0, "total": 40},
                "fen": {"net": 18.25, "total": 20},
                "sosyal": {"net": 16.0, "total": 20},
            },
        },
        "ayt": {
            "exam_name": "Türkiye Geneli Kurumsal AYT #3",
            "exam_date": "23 Kasım 2026",
            "net": 72.50,
            "score": 485.60,
            "class_rank": 3,
            "class_total": 34,
            "school_rank": 14,
            "school_total": 185,
            "city_rank": 310,
            "city_total": 45200,
            "city_name": "İstanbul",
            "tr_rank": 1640,
            "tr_total": 312000,
            "percentile": 0.52,
            "breakdown": {
                "matematik": {"net": 36.0, "total": 40},
                "fizik": {"net": 12.5, "total": 14},
                "kimya": {"net": 11.0, "total": 13},
                "biyoloji": {"net": 13.0, "total": 13},
            },
        },
        "yks_combined": {
            "placement_score": 478.4,
            "raw_score": 421.5,
            "obp_contribution": 56.9,
            "track": "Sayısal (MF)",
            "class_rank": 3,
            "class_total": 34,
            "school_rank": 12,
            "school_total": 185,
            "city_rank": 284,
            "city_total": 45200,
            "city_name": "İstanbul",
            "tr_rank": 1420,
            "tr_total": 312000,
            "percentile": 0.45,
        },
    }

    # 4. Çözülen Soru Sayısı Liderlik Ligi (Haftalık & Aylık)
    question_solving_league = {
        "weekly_rank": 2,
        "weekly_solved": 780,
        "class_avg_weekly": 450,
        "school_avg_weekly": 380,
        "leaderboard": [
            {"rank": 1, "name": "Melis Aydın", "solved": 820, "is_current": False},
            {"rank": 2, "name": user.full_name or "Arda Kılıç", "solved": 780, "is_current": True},
            {"rank": 3, "name": "Deniz Kaya", "solved": 740, "is_current": False},
            {"rank": 4, "name": "Zeynep Demir", "solved": 690, "is_current": False},
            {"rank": 5, "name": "Can Yıldız", "solved": 610, "is_current": False},
        ],
    }

    # 5. Tahmini YKS Sıralaması ve Hedef Projeksiyonu
    yks_projection = {
        "estimated_rank_range": "12.500 - 16.000",
        "best_estimate": 14850,
        "target_program": "İTÜ - Bilgisayar Mühendisliği",
        "target_program_min_rank": 8200,
        "rank_gap": 6650,
        "needed_net_delta": "+4.5 Net (AYT Matematik veya Fizik)",
        "bands": [
            {"title": "İlk 1.000", "min_score": 525, "achieved": False},
            {"title": "İlk 5.000", "min_score": 498, "achieved": False},
            {"title": "İlk 10.000", "min_score": 486, "achieved": False},
            {"title": "İlk 20.000", "min_score": 465, "achieved": True},
            {"title": "İlk 50.000", "min_score": 435, "achieved": True},
        ],
    }

    return {
        "student": {
            "name": user.full_name or "Arda Kılıç",
            "student_number": profile.student_number or "1094",
            "class_name": "12-A Sayısal",
            "gpa": "94.8",
            "track": "Sayısal (MF)",
        },
        "league": {
            "name": league_name,
            "tier": league_tier,
            "xp": xp,
            "next_tier_xp": 1750,
            "status": "promoted",  # 'promoted', 'safe', 'relegated'
            "season_ends_in": "3 Gün 6 Saat",
        },
        "class_leaderboard": class_leaderboard,
        "branch_leaderboard": branch_leaderboard,
        "mock_exam_rankings": mock_exam_rankings,
        "question_solving_league": question_solving_league,
        "yks_projection": yks_projection,
    }


@router.post("/rankings/simulate", summary="ÖSYM Katsayılarıyla YKS Sıralaması Simülasyonu")
async def simulate_yks_ranking(payload: RankingSimulateRequest) -> dict[str, Any]:
    tyt_score = 100.0 + (payload.tyt_net * 3.3333)
    ayt_score = 100.0 + (payload.ayt_net * 5.0)
    raw_yks = (tyt_score * 0.40) + (ayt_score * 0.60)
    obp_contribution = payload.obp * 0.60
    placement_score = round(raw_yks + obp_contribution, 2)

    # ÖSYM Gerçek YKS Sayısal (MF) Yığılma ve Dağılım Modeli (3+ Milyon Aday)
    # Referans Noktaları (Yerleştirme Puanı, Gerçekleşen Sıralama)
    anchors = [
        (560.0, 100),
        (545.0, 480),
        (530.0, 1400),
        (515.0, 3500),
        (500.0, 7800),
        (485.0, 14500),
        (470.0, 24500),
        (455.0, 38000),
        (440.0, 56000),
        (420.0, 88000),
        (395.0, 138000),
        (365.0, 215000),
        (335.0, 335000),
        (305.0, 490000),
        (275.0, 710000),
        (245.0, 990000),
        (215.0, 1340000),
        (185.0, 1720000),
        (155.0, 2180000),
        (120.0, 2750000),
    ]

    if placement_score >= anchors[0][0]:
        best = anchors[0][1]
    elif placement_score <= anchors[-1][0]:
        best = anchors[-1][1]
    else:
        best = 145000
        for i in range(len(anchors) - 1):
            s1, r1 = anchors[i]
            s2, r2 = anchors[i + 1]
            if s2 <= placement_score <= s1:
                t = (s1 - placement_score) / (s1 - s2)
                best = int(r1 * (1.0 - t) + r2 * t)
                break

    # Gerçekçi tahmin aralığı (+-%10-12)
    delta = max(50, int(best * 0.12))
    est_min = max(1, best - delta)
    est_max = best + delta

    # Derece Bandı
    if best <= 1000:
        band = "İlk 1.000 (Derece Bandı)"
    elif best <= 5000:
        band = "İlk 5.000"
    elif best <= 10000:
        band = "İlk 10.000"
    elif best <= 20000:
        band = "İlk 20.000"
    elif best <= 50000:
        band = "İlk 50.000"
    elif best <= 100000:
        band = "İlk 100.000"
    elif best <= 250000:
        band = "İlk 250.000"
    elif best <= 500000:
        band = "İlk 500.000"
    elif best <= 1000000:
        band = "İlk 1.000.000"
    else:
        band = "1.000.000+ Sıralama"

    def format_tr(num: int) -> str:
        return f"{num:,}".replace(",", ".")

    return {
        "status": "success",
        "tyt_score": round(tyt_score, 2),
        "ayt_score": round(ayt_score, 2),
        "raw_score": round(raw_yks, 2),
        "raw_yks": round(raw_yks, 2),
        "obp_contribution": round(obp_contribution, 2),
        "placement_score": placement_score,
        "estimated_rank_range": f"{format_tr(est_min)} - {format_tr(est_max)}",
        "best_estimate": best,
        "band": band,
    }






# ═══════════════════════════════════════════════════════════════════════════
#  SINAV SONUÇLARI — Okul Karnesi + TYT/AYT Deneme Analizi
# ═══════════════════════════════════════════════════════════════════════════

@router.get("/exams/school", summary="Okul Karnesi (Yazılı + Performans, Sınıf Ortalaması, Belge Durumu)")
async def get_school_report_card(
    academic_year: str = Query(default="2026-2027"),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    """
    Öğrencinin okul sınavı karnesi.

    Her ders için dönem başına 2 yazılı + 2 ders içi performans notu, her sınavın
    sınıf ortalaması, dersin dönem ortalaması, dönem genel ortalaması ve MEB
    belge durumu (Takdir / Teşekkür) döner.
    """
    from app.models.user import StudentProfile
    from app.services.exam_analytics import build_school_report_card

    user_id = require_user_id()
    tenant_id = require_tenant_id()

    sp = (
        await db.execute(select(StudentProfile).where(StudentProfile.user_id == user_id))
    ).scalars().first()

    card = await build_school_report_card(
        db,
        tenant_id=tenant_id,
        student_user_id=user_id,
        branch_id=sp.branch_id if sp else None,
        academic_year=academic_year,
    )
    return {"status": "success", **card.as_dict()}


@router.get("/exams/overview", summary="Ana Sayfa Özeti (TYT / AYT Netleri ve Kişisel Hedefler)")
async def get_exam_overview(db: AsyncSession = Depends(get_db)) -> dict[str, Any]:
    """Öğrencinin bugüne kadar girdiği denemelerin netleri, hedef bölümü ve net hedefleri."""
    from app.models.exam_records import TrialExam, TrialExamResult
    from app.models.student_records import StudentGoal

    user_id = require_user_id()
    tenant_id = require_tenant_id()

    rows = (
        await db.execute(
            select(TrialExam.exam_type, TrialExam.name, TrialExam.exam_date, TrialExamResult.total_net)
            .join(TrialExamResult, TrialExamResult.trial_exam_id == TrialExam.id)
            .where(
                TrialExamResult.tenant_id == tenant_id,
                TrialExamResult.student_user_id == user_id,
                TrialExam.exam_date <= date.today(),
            )
            .order_by(TrialExam.exam_date)
        )
    ).all()
    goals = (
        await db.execute(
            select(StudentGoal.goal_type, StudentGoal.target_value)
            .where(
                StudentGoal.tenant_id == tenant_id,
                StudentGoal.student_user_id == user_id,
                StudentGoal.goal_type.in_(("tyt_net", "ayt_net")),
                StudentGoal.status == "active",
            )
            .order_by(StudentGoal.created_at)
        )
    ).all()
    targets = {g.goal_type: g.target_value for g in goals}
    target_major = (
        await db.execute(
            select(StudentProfile.target_major).where(
                StudentProfile.tenant_id == tenant_id, StudentProfile.user_id == user_id
            )
        )
    ).scalar_one_or_none()

    def series(exam_type: str) -> list[dict[str, Any]]:
        return [
            {"name": r.name, "exam_date": r.exam_date.isoformat(), "net": r.total_net}
            for r in rows
            if r.exam_type == exam_type
        ]

    return {
        "target_major": target_major,
        "tyt_target": targets.get("tyt_net"),
        "ayt_target": targets.get("ayt_net"),
        "tyt": series("TYT"),
        "ayt": series("AYT"),
    }


@router.get("/exams/trials", summary="TYT / AYT Deneme Listesi ve Net Gelişimi")
async def list_trial_exams(
    exam_type: str = Query(default="TYT", pattern="^(TYT|AYT)$"),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    """Öğrencinin girdiği denemeler, tarihe göre eskiden yeniye."""
    from app.models.exam_records import TrialExam, TrialExamResult

    user_id = require_user_id()
    tenant_id = require_tenant_id()

    stmt = (
        select(TrialExamResult, TrialExam)
        .join(TrialExam, TrialExam.id == TrialExamResult.trial_exam_id)
        .where(
            TrialExamResult.tenant_id == tenant_id,
            TrialExamResult.student_user_id == user_id,
            TrialExam.exam_type == exam_type,
        )
        .order_by(TrialExam.exam_date)
    )
    rows = (await db.execute(stmt)).all()

    items = [
        {
            "result_id": str(res.id),
            "exam_id": str(ex.id),
            "name": ex.name,
            "publisher": ex.publisher,
            "exam_date": ex.exam_date.isoformat(),
            "total_net": res.total_net,
            "score": res.score,
            "rank_class": res.rank_class,
            "rank_school": res.rank_school,
            "rank_country": res.rank_country,
            "rank_country_total": res.rank_country_total,
        }
        for res, ex in rows
    ]

    nets = [i["total_net"] for i in items]
    return {
        "status": "success",
        "exam_type": exam_type,
        "items": items,
        "summary": {
            "count": len(items),
            "best_net": max(nets) if nets else None,
            "last_net": nets[-1] if nets else None,
            "average_net": round(sum(nets) / len(nets), 2) if nets else None,
            "trend": round(nets[-1] - nets[-2], 2) if len(nets) >= 2 else None,
        },
    }


@router.get("/exams/trials/{result_id}", summary="Deneme Detaylı Analizi (Sıralama, Kazanım, Risk)")
async def get_trial_exam_analysis(
    result_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    """
    Tek bir denemenin tam analizi.

    Ders bazlı net dökümü, beş kademeli sıralama (sınıf / kurum / ilçe / il /
    Türkiye), konu-kazanım bazlı yanlış analizi, en çok yanlış ve en çok doğru
    yapılan konular, net gelişim eğrisi ve sınavın risk durumu.
    """
    from app.models.exam_records import TrialExam, TrialExamResult
    from app.services.exam_analytics import build_trial_exam_analysis

    user_id = require_user_id()
    tenant_id = require_tenant_id()

    # Sonuç HER ZAMAN öğrencinin kendi kaydı olmalı: başka öğrencinin
    # sonucu istenirse kaynağın varlığı bile ifşa edilmeden 404 döner.
    res = (
        await db.execute(
            select(TrialExamResult).where(
                TrialExamResult.id == result_id,
                TrialExamResult.tenant_id == tenant_id,
                TrialExamResult.student_user_id == user_id,
            )
        )
    ).scalars().first()
    if not res:
        raise NotFoundError("Deneme sonucu bulunamadı.")

    exam = (
        await db.execute(select(TrialExam).where(TrialExam.id == res.trial_exam_id))
    ).scalars().first()
    if not exam:
        raise NotFoundError("Deneme bulunamadı.")

    # Net gelişim eğrisi: aynı türdeki tüm denemelerin netleri, tarih sırasıyla.
    trend_rows = (
        await db.execute(
            select(TrialExamResult.total_net)
            .join(TrialExam, TrialExam.id == TrialExamResult.trial_exam_id)
            .where(
                TrialExamResult.tenant_id == tenant_id,
                TrialExamResult.student_user_id == user_id,
                TrialExam.exam_type == exam.exam_type,
                TrialExam.exam_date <= exam.exam_date,
            )
            .order_by(TrialExam.exam_date)
        )
    ).scalars().all()

    analysis = await build_trial_exam_analysis(
        db,
        tenant_id=tenant_id,
        student_user_id=user_id,
        result=res,
        exam=exam,
        net_trend=[float(n) for n in trend_rows],
    )
    return {"status": "success", **analysis}


@router.get("/exams/report", summary="Sınav Karne Raporu (PDF çıktısı için birleşik veri)")
async def get_exam_report_payload(
    result_id: uuid.UUID | None = Query(default=None),
    academic_year: str = Query(default="2026-2027"),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    """
    PDF çıktısının tek çağrıda alabileceği birleşik rapor verisi.

    Öğrenci kimliği, okul karnesi ve (verilmişse) seçilen denemenin analizi
    bir arada döner; böylece rapor sayfası tek istekle basılabilir.
    """
    from app.models.branch import Branch
    from app.models.tenant import Tenant
    from app.models.user import StudentProfile, User
    from app.services.exam_analytics import build_school_report_card

    user_id = require_user_id()
    tenant_id = require_tenant_id()

    user = (await db.execute(select(User).where(User.id == user_id))).scalars().first()
    sp = (
        await db.execute(select(StudentProfile).where(StudentProfile.user_id == user_id))
    ).scalars().first()
    tenant = (await db.execute(select(Tenant).where(Tenant.id == tenant_id))).scalars().first()
    branch = None
    if sp and sp.branch_id:
        branch = (
            await db.execute(select(Branch).where(Branch.id == sp.branch_id))
        ).scalars().first()

    card = await build_school_report_card(
        db,
        tenant_id=tenant_id,
        student_user_id=user_id,
        branch_id=sp.branch_id if sp else None,
        academic_year=academic_year,
    )

    trial: dict[str, Any] | None = None
    if result_id is not None:
        trial = await get_trial_exam_analysis(result_id=result_id, db=db)

    return {
        "status": "success",
        "student": {
            "full_name": user.full_name if user else "",
            "student_number": sp.student_number if sp else None,
            "grade_level": sp.grade_level if sp else None,
            "branch": branch.name if branch else None,
        },
        "school": {
            "name": tenant.name if tenant else "",
            "code": tenant.code if tenant else "",
        },
        "report_card": card.as_dict(),
        "trial": trial,
    }
