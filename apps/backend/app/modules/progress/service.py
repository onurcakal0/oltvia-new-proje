"""
OLTVIA — Günlük İlerleme Durumu Çekirdek Servis Katmanı.

* Tek Gerçeklik Kaynağı: Öğrenci, Öğretmen, Veli ve Okul İdaresi aynı
  veritabanı snapshot'ını kendi yetki sınırları içinde okur.
* Atomik Hesaplama: Her çalışma oturumu eklendiğinde/silindiğinde
  `StudentDailyProgress` ve `StudentProfile` (XP/Streak) tek işlemde güncellenir.
* IDOR & Çok Kiracılı Güvenlik:
    - student      -> yalnızca kendi verisi
    - parent       -> yalnızca `ParentStudentLink` ile bağlı kendi çocuğu
    - teacher      -> yalnızca atandığı / dersine girdiği şubelerin öğrencileri
    - school_admin -> kendi okulundaki (`tenant_id`) tüm öğrenciler
"""

from __future__ import annotations

import uuid
from collections import defaultdict
from datetime import UTC, date, datetime, timedelta
from typing import Any

from sqlalchemy import desc, func, select, union
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundError, PermissionDeniedError
from app.models.branch import Branch, BranchTeacherAssignment
from app.models.student_records import (
    StudentDailyProgress,
    StudentGoal,
    StudentProgressFeedback,
    StudentStudySession,
)
from app.models.teacher_records import BranchSchedule
from app.models.user import ParentStudentLink, StudentProfile, User
from app.models.user_state import UserStateEntry

DEFAULT_DAILY_QUESTIONS = 120
DEFAULT_DAILY_DURATION_MIN = 150


# ---------------------------------------------------------------------- Yetki & IDOR Koruması
async def get_teacher_allowed_student_ids(
    db: AsyncSession,
    tenant_id: uuid.UUID,
    teacher_user_id: uuid.UUID,
) -> set[uuid.UUID]:
    my_branches = union(
        select(BranchTeacherAssignment.branch_id).where(
            BranchTeacherAssignment.tenant_id == tenant_id,
            BranchTeacherAssignment.teacher_user_id == teacher_user_id,
        ),
        select(BranchSchedule.branch_id).where(
            BranchSchedule.tenant_id == tenant_id,
            BranchSchedule.teacher_user_id == teacher_user_id,
        ),
    ).subquery()

    rows = await db.execute(
        select(User.id)
        .join(StudentProfile, StudentProfile.user_id == User.id)
        .where(
            User.tenant_id == tenant_id,
            User.role == "student",
            User.is_active.is_(True),
            StudentProfile.branch_id.in_(select(my_branches.c.branch_id)),
        )
    )
    return {uid for (uid,) in rows.all()}


async def assert_can_view_student_progress(
    db: AsyncSession,
    tenant_id: uuid.UUID,
    viewer_id: uuid.UUID,
    viewer_role: str,
    student_user_id: uuid.UUID,
) -> None:
    """Rol bazlı IDOR koruması: yetkisiz erişimde 403/404 fırlatır."""
    if viewer_role == "student":
        if viewer_id != student_user_id:
            raise PermissionDeniedError("Yalnızca kendi ilerleme verilerinizi görüntüleyebilirsiniz.")
        return

    if viewer_role == "parent":
        linked = await db.scalar(
            select(ParentStudentLink.id).where(
                ParentStudentLink.tenant_id == tenant_id,
                ParentStudentLink.parent_user_id == viewer_id,
                ParentStudentLink.student_user_id == student_user_id,
            )
        )
        if not linked:
            raise PermissionDeniedError("Bu öğrencinin ilerleme verilerini görüntüleme yetkiniz yok.")
        return

    if viewer_role == "teacher":
        allowed = await get_teacher_allowed_student_ids(db, tenant_id, viewer_id)
        if student_user_id not in allowed:
            raise NotFoundError("Öğrenci atandığınız şubelerde bulunamadı.")
        return

    if viewer_role in ("school_admin", "superadmin"):
        exists = await db.scalar(
            select(User.id).where(
                User.id == student_user_id,
                User.tenant_id == tenant_id,
                User.role == "student",
            )
        )
        if not exists:
            raise NotFoundError("Öğrenci bu kurumda bulunamadı.")
        return

    raise PermissionDeniedError("Bu kaynak için yetkiniz bulunmuyor.")


# ---------------------------------------------------------------------- Hesaplama & Senkronizasyon
def calculate_session_xp(correct_count: int, wrong_count: int, study_duration_min: int) -> int:
    return max(5, correct_count * 3 + wrong_count * 1 + study_duration_min // 2)


async def recompute_daily_summary(
    db: AsyncSession,
    tenant_id: uuid.UUID,
    student_user_id: uuid.UUID,
    target_date: date,
) -> StudentDailyProgress:
    """
    Belirli bir günün tüm `StudentStudySession` kayıtlarını toplayıp
    `StudentDailyProgress` özetini ve `StudentProfile` XP/Streak değerlerini
    tek atomik işlemde senkronize eder.
    """
    agg_stmt = select(
        func.coalesce(func.sum(StudentStudySession.questions_solved), 0),
        func.coalesce(func.sum(StudentStudySession.correct_count), 0),
        func.coalesce(func.sum(StudentStudySession.wrong_count), 0),
        func.coalesce(func.sum(StudentStudySession.study_duration_min), 0),
        func.coalesce(func.sum(StudentStudySession.xp_earned), 0),
    ).where(
        StudentStudySession.tenant_id == tenant_id,
        StudentStudySession.student_user_id == student_user_id,
        StudentStudySession.date == target_date,
    )
    q_sum, c_sum, w_sum, d_sum, xp_sum = (await db.execute(agg_stmt)).one()

    dp = (
        await db.execute(
            select(StudentDailyProgress).where(
                StudentDailyProgress.tenant_id == tenant_id,
                StudentDailyProgress.student_user_id == student_user_id,
                StudentDailyProgress.date == target_date,
            )
        )
    ).scalars().first()

    old_xp = dp.xp_earned if dp else 0
    if dp is None:
        dp = StudentDailyProgress(
            tenant_id=tenant_id,
            student_user_id=student_user_id,
            date=target_date,
            questions_solved=int(q_sum),
            correct_count=int(c_sum),
            wrong_count=int(w_sum),
            study_duration_min=int(d_sum),
            xp_earned=int(xp_sum),
        )
        db.add(dp)
    else:
        dp.questions_solved = int(q_sum)
        dp.correct_count = int(c_sum)
        dp.wrong_count = int(w_sum)
        dp.study_duration_min = int(d_sum)
        dp.xp_earned = int(xp_sum)

    # Profil XP & Streak güncellemesi
    profile = (
        await db.execute(
            select(StudentProfile).where(
                StudentProfile.tenant_id == tenant_id,
                StudentProfile.user_id == student_user_id,
            )
        )
    ).scalars().first()
    if profile:
        delta_xp = int(xp_sum) - int(old_xp)
        profile.xp_total = max(0, (profile.xp_total or 0) + delta_xp)
        profile.current_level = max(1, 1 + profile.xp_total // 250)
        if target_date == date.today() and (int(q_sum) > 0 or int(d_sum) > 0):
            if (profile.streak_count or 0) < 1:
                profile.streak_count = 1
            profile.last_activity_date = target_date

    await db.flush()
    return dp


async def get_student_goals(
    db: AsyncSession,
    tenant_id: uuid.UUID,
    student_user_id: uuid.UUID,
) -> dict[str, int]:
    rows = (
        await db.execute(
            select(StudentGoal).where(
                StudentGoal.tenant_id == tenant_id,
                StudentGoal.student_user_id == student_user_id,
                StudentGoal.status == "active",
                StudentGoal.goal_type.in_(["daily_questions", "study_hours"]),
            )
        )
    ).scalars().all()

    daily_questions = DEFAULT_DAILY_QUESTIONS
    daily_duration_min = DEFAULT_DAILY_DURATION_MIN
    for g in rows:
        if g.goal_type == "daily_questions" and g.target_value > 0:
            daily_questions = int(round(g.target_value))
        elif g.goal_type == "study_hours" and g.target_value > 0:
            # Değer saat (<= 16) veya dakika (> 16) olarak saklanmış olabilir
            daily_duration_min = int(round(g.target_value * 60)) if g.target_value <= 16 else int(round(g.target_value))

    return {
        "daily_questions": daily_questions,
        "daily_duration_min": daily_duration_min,
    }


async def upsert_student_goals(
    db: AsyncSession,
    tenant_id: uuid.UUID,
    student_user_id: uuid.UUID,
    daily_questions: int,
    daily_duration_min: int,
) -> dict[str, int]:
    today = date.today()
    end_d = today + timedelta(days=180)
    desired = {
        "daily_questions": float(daily_questions),
        "study_hours": float(daily_duration_min),
    }
    existing = (
        await db.execute(
            select(StudentGoal).where(
                StudentGoal.tenant_id == tenant_id,
                StudentGoal.student_user_id == student_user_id,
                StudentGoal.status == "active",
                StudentGoal.goal_type.in_(list(desired.keys())),
            )
        )
    ).scalars().all()
    by_type = {g.goal_type: g for g in existing}

    for gtype, val in desired.items():
        if gtype in by_type:
            by_type[gtype].target_value = val
            by_type[gtype].end_date = end_d
        else:
            db.add(
                StudentGoal(
                    tenant_id=tenant_id,
                    student_user_id=student_user_id,
                    goal_type=gtype,
                    target_value=val,
                    current_value=0.0,
                    start_date=today,
                    end_date=end_d,
                    status="active",
                )
            )
    await db.flush()
    return {"daily_questions": daily_questions, "daily_duration_min": daily_duration_min}


async def _read_roadmap_for_student(
    db: AsyncSession,
    tenant_id: uuid.UUID,
    student_user_id: uuid.UUID,
    target_date: date,
) -> dict[str, Any]:
    row = (
        await db.execute(
            select(UserStateEntry.value).where(
                UserStateEntry.tenant_id == tenant_id,
                UserStateEntry.user_id == student_user_id,
                UserStateEntry.key == "daily_roadmap",
            )
        )
    ).scalar_one_or_none()

    steps: list[dict[str, Any]] = []
    if isinstance(row, dict) and isinstance(row.get("steps"), list):
        # Günlük yol haritası bugüne aitse göster
        if not row.get("date") or row.get("date") == target_date.isoformat():
            for s in row["steps"]:
                if isinstance(s, dict):
                    steps.append({
                        "id": s.get("id"),
                        "title": str(s.get("title") or ""),
                        "note": str(s.get("note") or ""),
                        "duration_min": int(s.get("durationMin") or s.get("duration_min") or 30),
                        "completed": bool(s.get("completed", False)),
                    })

    completed = sum(1 for s in steps if s["completed"])
    return {
        "total": len(steps),
        "completed": completed,
        "steps": steps,
    }


# ---------------------------------------------------------------------- İlk Kurulum Demo Örnek Verisi (Boşsa)
async def ensure_initial_demo_sessions(
    db: AsyncSession,
    tenant_id: uuid.UUID,
    student_user_id: uuid.UUID,
) -> None:
    """
    Sadece öğrencinin hiç oturumu yoksa (ilk kurulum) gerçekçi geçmiş çalışma
    oturumları oluşturur; sonrasında tüm veriler canlı DB kayıtlarıdır.
    """
    existing_count = await db.scalar(
        select(func.count(StudentStudySession.id)).where(
            StudentStudySession.tenant_id == tenant_id,
            StudentStudySession.student_user_id == student_user_id,
        )
    )
    if existing_count and existing_count > 0:
        return

    # Yalnızca demo öğrenci Arda için başlangıç 5 günlük gerçekçi geçmiş üret
    user = await db.scalar(select(User).where(User.id == student_user_id))
    if not user or user.username != "arda":
        return

    today = date.today()
    seed_rows = [
        (0, "Matematik", "Türev Uygulamaları", "soru_cozumu", 40, 35, 4, 55, "Hız denemesi tamamlandı"),
        (0, "Fizik", "Dalga Mekaniği", "konu_calismasi", 25, 22, 2, 40, "Kırınım ve girişim soru çözümü"),
        (1, "Matematik", "İntegral Alan Hesabı", "soru_cozumu", 50, 44, 5, 65, None),
        (1, "Kimya", "Asit-Baz Dengesi", "tekrar", 35, 31, 3, 45, None),
        (2, "Türkçe", "Paragraf Hız Testi", "deneme", 40, 36, 4, 42, None),
        (2, "Biyoloji", "Sinir Sistemi", "konu_calismasi", 30, 26, 3, 38, None),
        (3, "Matematik", "Limit ve Süreklilik", "soru_cozumu", 45, 39, 5, 60, None),
        (4, "Fizik", "Elektrik ve Manyetizma", "soru_cozumu", 35, 29, 4, 50, None),
        (5, "Geometri", "Çemberde Açı ve Uzunluk", "soru_cozumu", 40, 33, 5, 55, None),
    ]
    touched_dates: set[date] = set()
    for days_ago, subj, topic, act, q, c, w, dur, note in seed_rows:
        d = today - timedelta(days=days_ago)
        touched_dates.add(d)
        blank = max(0, q - c - w)
        db.add(
            StudentStudySession(
                tenant_id=tenant_id,
                student_user_id=student_user_id,
                date=d,
                subject_name=subj,
                topic_name=topic,
                activity_type=act,
                questions_solved=q,
                correct_count=c,
                wrong_count=w,
                blank_count=blank,
                study_duration_min=dur,
                xp_earned=calculate_session_xp(c, w, dur),
                note=note,
            )
        )
    await db.flush()
    for d in sorted(touched_dates):
        await recompute_daily_summary(db, tenant_id, student_user_id, d)
    await db.commit()


# ---------------------------------------------------------------------- Tek Gerçeklik Snapshot'ı
async def get_student_progress_snapshot(
    db: AsyncSession,
    tenant_id: uuid.UUID,
    student_user_id: uuid.UUID,
    target_date: date | None = None,
    history_days: int = 14,
) -> dict[str, Any]:
    day = target_date or date.today()
    await ensure_initial_demo_sessions(db, tenant_id, student_user_id)

    row = (
        await db.execute(
            select(User, StudentProfile, Branch.name)
            .join(StudentProfile, StudentProfile.user_id == User.id)
            .outerjoin(Branch, Branch.id == StudentProfile.branch_id)
            .where(
                User.id == student_user_id,
                User.tenant_id == tenant_id,
            )
        )
    ).first()
    if not row:
        raise NotFoundError("Öğrenci profili bulunamadı.")
    student_user, profile, branch_name = row

    # Bugünkü çalışma oturumları
    sessions = (
        await db.execute(
            select(StudentStudySession)
            .where(
                StudentStudySession.tenant_id == tenant_id,
                StudentStudySession.student_user_id == student_user_id,
                StudentStudySession.date == day,
            )
            .order_by(desc(StudentStudySession.created_at))
        )
    ).scalars().all()

    q_total = sum(s.questions_solved for s in sessions)
    c_total = sum(s.correct_count for s in sessions)
    w_total = sum(s.wrong_count for s in sessions)
    b_total = sum(s.blank_count for s in sessions)
    dur_total = sum(s.study_duration_min for s in sessions)
    xp_total_today = sum(s.xp_earned for s in sessions)
    net_score = round(c_total - (w_total * 0.25), 2)
    accuracy_pct = round((c_total / q_total) * 100, 1) if q_total > 0 else 0.0

    # Son N gün geçmişi (boş günler 0 ile doldurulur)
    start_date = day - timedelta(days=history_days - 1)
    dp_rows = (
        await db.execute(
            select(StudentDailyProgress)
            .where(
                StudentDailyProgress.tenant_id == tenant_id,
                StudentDailyProgress.student_user_id == student_user_id,
                StudentDailyProgress.date >= start_date,
                StudentDailyProgress.date <= day,
            )
            .order_by(StudentDailyProgress.date.asc())
        )
    ).scalars().all()
    dp_by_date = {r.date: r for r in dp_rows}

    history: list[dict[str, Any]] = []
    for offset in range(history_days):
        d = start_date + timedelta(days=offset)
        r = dp_by_date.get(d)
        history.append({
            "date": d.isoformat(),
            "questions_solved": r.questions_solved if r else 0,
            "correct_count": r.correct_count if r else 0,
            "wrong_count": r.wrong_count if r else 0,
            "study_duration_min": r.study_duration_min if r else 0,
            "xp_earned": r.xp_earned if r else 0,
        })

    # Son 7 gün ders bazlı dağılım
    week_start = day - timedelta(days=6)
    week_sessions = (
        await db.execute(
            select(StudentStudySession).where(
                StudentStudySession.tenant_id == tenant_id,
                StudentStudySession.student_user_id == student_user_id,
                StudentStudySession.date >= week_start,
                StudentStudySession.date <= day,
            )
        )
    ).scalars().all()
    subj_map: dict[str, dict[str, int]] = defaultdict(
        lambda: {"questions": 0, "correct": 0, "wrong": 0, "duration_min": 0, "sessions": 0}
    )
    for ws in week_sessions:
        item = subj_map[ws.subject_name]
        item["questions"] += ws.questions_solved
        item["correct"] += ws.correct_count
        item["wrong"] += ws.wrong_count
        item["duration_min"] += ws.study_duration_min
        item["sessions"] += 1

    subject_breakdown = sorted(
        [
            {
                "subject": subj,
                "questions": v["questions"],
                "correct": v["correct"],
                "wrong": v["wrong"],
                "duration_min": v["duration_min"],
                "sessions": v["sessions"],
                "accuracy_pct": round((v["correct"] / v["questions"]) * 100, 1) if v["questions"] > 0 else 0.0,
            }
            for subj, v in subj_map.items()
        ],
        key=lambda x: (-x["questions"], -x["duration_min"]),
    )

    # Öğretmen / İdare koçluk notları
    fb_rows = (
        await db.execute(
            select(StudentProgressFeedback)
            .where(
                StudentProgressFeedback.tenant_id == tenant_id,
                StudentProgressFeedback.student_user_id == student_user_id,
            )
            .order_by(desc(StudentProgressFeedback.created_at))
            .limit(12)
        )
    ).scalars().all()

    goals = await get_student_goals(db, tenant_id, student_user_id)
    roadmap = await _read_roadmap_for_student(db, tenant_id, student_user_id, day)

    return {
        "student": {
            "id": str(student_user.id),
            "full_name": student_user.full_name,
            "student_number": profile.student_number,
            "branch_name": branch_name or f"{profile.grade_level}. Sınıf",
            "grade_level": profile.grade_level,
            "streak_count": profile.streak_count or 0,
            "xp_total": profile.xp_total or 0,
            "current_level": profile.current_level or 1,
        },
        "date": day.isoformat(),
        "today": {
            "questions_solved": q_total,
            "correct_count": c_total,
            "wrong_count": w_total,
            "blank_count": b_total,
            "net_score": net_score,
            "accuracy_pct": accuracy_pct,
            "study_duration_min": dur_total,
            "xp_earned": xp_total_today,
            "sessions_count": len(sessions),
        },
        "goals": goals,
        "roadmap": roadmap,
        "sessions": [
            {
                "id": str(s.id),
                "date": s.date.isoformat(),
                "subject_name": s.subject_name,
                "topic_name": s.topic_name,
                "activity_type": s.activity_type,
                "questions_solved": s.questions_solved,
                "correct_count": s.correct_count,
                "wrong_count": s.wrong_count,
                "blank_count": s.blank_count,
                "study_duration_min": s.study_duration_min,
                "xp_earned": s.xp_earned,
                "note": s.note,
                "created_at": s.created_at.isoformat() if s.created_at else None,
            }
            for s in sessions
        ],
        "subject_breakdown": subject_breakdown,
        "history": history,
        "feedbacks": [
            {
                "id": str(f.id),
                "author_name": f.author_name,
                "author_role": f.author_role,
                "date": f.date.isoformat(),
                "kind": f.kind,
                "message": f.message,
                "created_at": f.created_at.isoformat() if f.created_at else None,
            }
            for f in fb_rows
        ],
        "updated_at": datetime.now(UTC).isoformat(),
    }


# ---------------------------------------------------------------------- Rol Bazlı Canlı Özetler
async def build_students_live_overview(
    db: AsyncSession,
    tenant_id: uuid.UUID,
    student_ids: list[uuid.UUID] | None = None,
    target_date: date | None = None,
) -> dict[str, Any]:
    """Öğretmen şubeleri veya okul geneli için bugünkü canlı ilerleme özeti."""
    day = target_date or date.today()

    stmt = (
        select(User, StudentProfile, Branch.name)
        .join(StudentProfile, StudentProfile.user_id == User.id)
        .outerjoin(Branch, Branch.id == StudentProfile.branch_id)
        .where(
            User.tenant_id == tenant_id,
            User.role == "student",
            User.is_active.is_(True),
        )
        .order_by(Branch.grade_level.desc(), Branch.name, User.full_name)
    )
    if student_ids is not None:
        if not student_ids:
            return {
                "date": day.isoformat(),
                "stats": {
                    "total_students": 0,
                    "active_today": 0,
                    "inactive_today": 0,
                    "total_questions_today": 0,
                    "total_duration_min_today": 0,
                    "avg_questions_active": 0,
                },
                "branches": [],
                "students": [],
                "updated_at": datetime.now(UTC).isoformat(),
            }
        stmt = stmt.where(User.id.in_(student_ids))

    user_rows = (await db.execute(stmt)).all()
    uids = [u.id for u, _, _ in user_rows]

    # Demo öğrenci Arda için başlangıç verisi yoksa tek seferlik oluştur
    for u, _, _ in user_rows:
        if u.username == "arda":
            await ensure_initial_demo_sessions(db, tenant_id, u.id)
            break

    dp_rows = (
        await db.execute(
            select(StudentDailyProgress).where(
                StudentDailyProgress.tenant_id == tenant_id,
                StudentDailyProgress.student_user_id.in_(uids),
                StudentDailyProgress.date == day,
            )
        )
    ).scalars().all() if uids else []
    dp_map = {r.student_user_id: r for r in dp_rows}

    goal_rows = (
        await db.execute(
            select(StudentGoal).where(
                StudentGoal.tenant_id == tenant_id,
                StudentGoal.student_user_id.in_(uids),
                StudentGoal.status == "active",
                StudentGoal.goal_type == "daily_questions",
            )
        )
    ).scalars().all() if uids else []
    goal_map = {g.student_user_id: int(round(g.target_value)) for g in goal_rows if g.target_value > 0}

    roadmap_rows = (
        await db.execute(
            select(UserStateEntry.user_id, UserStateEntry.value).where(
                UserStateEntry.tenant_id == tenant_id,
                UserStateEntry.user_id.in_(uids),
                UserStateEntry.key == "daily_roadmap",
            )
        )
    ).all() if uids else []
    roadmap_map: dict[uuid.UUID, tuple[int, int]] = {}
    for uid, val in roadmap_rows:
        if isinstance(val, dict) and isinstance(val.get("steps"), list):
            if not val.get("date") or val.get("date") == day.isoformat():
                steps = [s for s in val["steps"] if isinstance(s, dict)]
                roadmap_map[uid] = (sum(1 for s in steps if s.get("completed")), len(steps))

    students_out: list[dict[str, Any]] = []
    branch_agg: dict[str, dict[str, int]] = defaultdict(
        lambda: {"students": 0, "active": 0, "questions": 0, "duration_min": 0}
    )

    total_q = 0
    total_dur = 0
    active_today = 0

    for u, sp, bname in user_rows:
        dp = dp_map.get(u.id)
        q = dp.questions_solved if dp else 0
        c = dp.correct_count if dp else 0
        w = dp.wrong_count if dp else 0
        dur = dp.study_duration_min if dp else 0
        rm_done, rm_total = roadmap_map.get(u.id, (0, 0))
        is_active_today = q > 0 or dur > 0 or rm_done > 0
        if is_active_today:
            active_today += 1
        total_q += q
        total_dur += dur
        branch_label = bname or f"{sp.grade_level}. Sınıf"

        ba = branch_agg[branch_label]
        ba["students"] += 1
        if is_active_today:
            ba["active"] += 1
        ba["questions"] += q
        ba["duration_min"] += dur

        goal_q = goal_map.get(u.id, DEFAULT_DAILY_QUESTIONS)
        students_out.append({
            "id": str(u.id),
            "full_name": u.full_name,
            "student_number": sp.student_number,
            "branch_name": branch_label,
            "grade_level": sp.grade_level,
            "streak_count": sp.streak_count or 0,
            "xp_total": sp.xp_total or 0,
            "questions_today": q,
            "correct_today": c,
            "wrong_today": w,
            "accuracy_pct": round((c / q) * 100, 1) if q > 0 else 0.0,
            "duration_min_today": dur,
            "goal_questions": goal_q,
            "goal_pct": min(100, round((q / goal_q) * 100)) if goal_q > 0 else 0,
            "roadmap_done": rm_done,
            "roadmap_total": rm_total,
            "is_active_today": is_active_today,
            "updated_at": dp.updated_at.isoformat() if dp and dp.updated_at else None,
        })

    branches_out = [
        {
            "branch_name": bname,
            "students_count": v["students"],
            "active_today": v["active"],
            "total_questions": v["questions"],
            "avg_questions": round(v["questions"] / v["students"], 1) if v["students"] > 0 else 0.0,
            "total_duration_min": v["duration_min"],
        }
        for bname, v in sorted(branch_agg.items())
    ]

    return {
        "date": day.isoformat(),
        "stats": {
            "total_students": len(students_out),
            "active_today": active_today,
            "inactive_today": len(students_out) - active_today,
            "total_questions_today": total_q,
            "total_duration_min_today": total_dur,
            "avg_questions_active": round(total_q / active_today, 1) if active_today > 0 else 0.0,
        },
        "branches": branches_out,
        "students": students_out,
        "updated_at": datetime.now(UTC).isoformat(),
    }
