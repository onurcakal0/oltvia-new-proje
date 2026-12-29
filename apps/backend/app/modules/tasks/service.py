"""
OLTVIA — Görev & Ödev Çekirdek Servis Katmanı.

* Öğretmen tüm bir şubeye veya tekil bir öğrenciye ödev/görev/proje/tekrar testi atar.
* Öğrenci "Başladım" veya "Teslim Et" dediğinde; Öğretmen puan/revizyon girdiğinde
  `progress_hub` üzerinden Öğrenci, Öğretmen, Veli ve Okul İdaresi anında güncellenir.
"""

from __future__ import annotations

import uuid
from datetime import UTC, datetime, timedelta
from typing import Any

from sqlalchemy import desc, func, select, union
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.branch import Branch, BranchTeacherAssignment
from app.models.teacher_records import BranchSchedule, TaskAssignment, TaskSubmission
from app.models.user import StudentProfile, User


def _is_overdue(due: datetime, status: str) -> bool:
    if status in ("submitted", "graded"):
        return False
    now = datetime.now(UTC)
    due_utc = due.replace(tzinfo=UTC) if due.tzinfo is None else due.astimezone(UTC)
    return due_utc < now


def _serialize_student_task(task: TaskAssignment, sub: TaskSubmission) -> dict[str, Any]:
    overdue = _is_overdue(task.due_date, sub.status)
    return {
        "task_id": str(task.id),
        "submission_id": str(sub.id),
        "task_type": task.task_type,
        "subject_name": task.subject_name,
        "title": task.title,
        "description": task.description,
        "priority": task.priority,
        "estimated_min": task.estimated_min,
        "due_date": task.due_date.isoformat(),
        "teacher_name": task.teacher_name,
        "target_scope": task.target_scope,
        "branch_name": task.branch_name,
        "status": sub.status,
        "is_overdue": overdue,
        "student_note": sub.student_note,
        "submitted_at": sub.submitted_at.isoformat() if sub.submitted_at else None,
        "score": sub.score,
        "teacher_feedback": sub.teacher_feedback,
        "graded_at": sub.graded_at.isoformat() if sub.graded_at else None,
        "created_at": task.created_at.isoformat() if task.created_at else None,
    }


async def ensure_initial_demo_tasks(db: AsyncSession, tenant_id: uuid.UUID) -> None:
    """Kurumda hiç görev/ödev yoksa ilk kurulum için 3 gerçekçi demo ödev oluşturur."""
    count = await db.scalar(
        select(func.count(TaskAssignment.id)).where(TaskAssignment.tenant_id == tenant_id)
    )
    if count and count > 0:
        return

    teacher = (
        await db.execute(
            select(User).where(
                User.tenant_id == tenant_id,
                User.role == "teacher",
                User.username == "burak.aksoy",
                User.is_active.is_(True),
            )
        )
    ).scalars().first() or (
        await db.execute(
            select(User).where(
                User.tenant_id == tenant_id,
                User.role == "teacher",
                User.is_active.is_(True),
            )
        )
    ).scalars().first()
    branch = (
        await db.execute(
            select(Branch)
            .where(Branch.tenant_id == tenant_id)
            .order_by(Branch.grade_level.desc(), Branch.name)
        )
    ).scalars().first()
    if not teacher or not branch:
        return

    branch_students = (
        await db.execute(
            select(User)
            .join(StudentProfile, StudentProfile.user_id == User.id)
            .where(
                User.tenant_id == tenant_id,
                User.role == "student",
                User.is_active.is_(True),
                StudentProfile.branch_id == branch.id,
            )
        )
    ).scalars().all()
    if not branch_students:
        return

    arda = next((s for s in branch_students if s.username == "arda"), branch_students[0])
    now = datetime.now(UTC)

    specs = [
        (
            "branch",
            None,
            "odev",
            "Matematik",
            "Türev Uygulamaları — 40 Soru Fasikülü",
            "Maksimum-minimum problemleri ve teğet denklemi testlerini çözüp yanlış soruların numaralarını teslim notuna yazın.",
            "high",
            60,
            now + timedelta(days=2),
            branch_students,
        ),
        (
            "student",
            arda.id,
            "tekrar_testi",
            "Matematik",
            "Bireysel Görev: Problemler — Hız Telafi Testi",
            "Son denemede süre kaybı yaşanan hareket ve işçi problemlerinden 20 soruluk zamanlı tekrar.",
            "critical",
            35,
            now + timedelta(days=1),
            [arda],
        ),
        (
            "branch",
            None,
            "odev",
            "Fizik",
            "Dalga Mekaniği — Kırınım & Girişim Çalışma Kağıdı",
            "Su dalgalarında girişim ve çift yarıkta kırınım özet sorularını tamamlayın.",
            "normal",
            45,
            now + timedelta(days=4),
            branch_students,
        ),
    ]

    for idx, (scope, target_sid, ttype, subj, title, desc_txt, prio, est, due, recipients) in enumerate(specs):
        ta = TaskAssignment(
            tenant_id=tenant_id,
            teacher_user_id=teacher.id,
            teacher_name=teacher.full_name,
            target_scope=scope,
            branch_id=branch.id if scope == "branch" else None,
            branch_name=branch.name,
            target_student_id=target_sid,
            task_type=ttype,
            subject_name=subj,
            title=title,
            description=desc_txt,
            priority=prio,
            estimated_min=est,
            due_date=due,
        )
        db.add(ta)
        await db.flush()
        for st in recipients:
            st_status = "pending"
            st_note = None
            st_sub_at = None
            st_score = None
            st_fb = None
            st_graded_at = None
            if idx == 2 and st.id == arda.id:
                st_status = "graded"
                st_note = "Tüm sorular çözüldü, 2 soru üzerinde tekrar durdum."
                st_sub_at = now - timedelta(hours=6)
                st_score = 95.0
                st_fb = "Harika çalışma Arda, çözümlerin çok düzenli."
                st_graded_at = now - timedelta(hours=3)
            elif idx == 0 and st.id == arda.id:
                st_status = "in_progress"
            db.add(
                TaskSubmission(
                    tenant_id=tenant_id,
                    task_id=ta.id,
                    student_user_id=st.id,
                    status=st_status,
                    student_note=st_note,
                    submitted_at=st_sub_at,
                    score=st_score,
                    teacher_feedback=st_fb,
                    graded_at=st_graded_at,
                )
            )

    await db.commit()


async def get_student_tasks_snapshot(
    db: AsyncSession,
    tenant_id: uuid.UUID,
    student_user_id: uuid.UUID,
) -> dict[str, Any]:
    await ensure_initial_demo_tasks(db, tenant_id)

    st_row = (
        await db.execute(
            select(User, StudentProfile, Branch.name)
            .join(StudentProfile, StudentProfile.user_id == User.id)
            .outerjoin(Branch, Branch.id == StudentProfile.branch_id)
            .where(User.id == student_user_id, User.tenant_id == tenant_id)
        )
    ).first()

    rows = (
        await db.execute(
            select(TaskAssignment, TaskSubmission)
            .join(TaskSubmission, TaskSubmission.task_id == TaskAssignment.id)
            .where(
                TaskAssignment.tenant_id == tenant_id,
                TaskSubmission.tenant_id == tenant_id,
                TaskSubmission.student_user_id == student_user_id,
            )
            .order_by(TaskAssignment.due_date.asc())
        )
    ).all()

    items = [_serialize_student_task(t, s) for t, s in rows]
    pending_c = sum(1 for x in items if x["status"] in ("pending", "revision") and not x["is_overdue"])
    in_prog_c = sum(1 for x in items if x["status"] == "in_progress" and not x["is_overdue"])
    done_c = sum(1 for x in items if x["status"] in ("submitted", "graded"))
    overdue_c = sum(1 for x in items if x["is_overdue"])
    graded_scores = [x["score"] for x in items if isinstance(x["score"], (int, float))]
    avg_score = round(sum(graded_scores) / len(graded_scores), 1) if graded_scores else None
    completion_rate = round((done_c / len(items)) * 100) if items else 0

    return {
        "student": {
            "id": str(student_user_id),
            "full_name": st_row[0].full_name if st_row else "",
            "student_number": st_row[1].student_number if st_row else "",
            "branch_name": (st_row[2] or f"{st_row[1].grade_level}. Sınıf") if st_row else "",
        },
        "stats": {
            "total": len(items),
            "pending": pending_c,
            "in_progress": in_prog_c,
            "completed": done_c,
            "overdue": overdue_c,
            "completion_rate": completion_rate,
            "avg_score": avg_score,
        },
        "tasks": items,
        "updated_at": datetime.now(UTC).isoformat(),
    }


async def get_teacher_tasks_overview(
    db: AsyncSession,
    tenant_id: uuid.UUID,
    teacher_user_id: uuid.UUID,
) -> dict[str, Any]:
    await ensure_initial_demo_tasks(db, tenant_id)

    # Öğretmenin atandığı şubeler
    my_branch_ids = union(
        select(BranchTeacherAssignment.branch_id).where(
            BranchTeacherAssignment.tenant_id == tenant_id,
            BranchTeacherAssignment.teacher_user_id == teacher_user_id,
        ),
        select(BranchSchedule.branch_id).where(
            BranchSchedule.tenant_id == tenant_id,
            BranchSchedule.teacher_user_id == teacher_user_id,
        ),
    ).subquery()

    branches = (
        await db.execute(
            select(Branch)
            .where(Branch.tenant_id == tenant_id, Branch.id.in_(select(my_branch_ids.c.branch_id)))
            .order_by(Branch.grade_level.desc(), Branch.name)
        )
    ).scalars().all()

    students_rows = (
        await db.execute(
            select(User.id, User.full_name, StudentProfile.student_number, Branch.id, Branch.name)
            .join(StudentProfile, StudentProfile.user_id == User.id)
            .join(Branch, Branch.id == StudentProfile.branch_id)
            .where(
                User.tenant_id == tenant_id,
                User.role == "student",
                User.is_active.is_(True),
                Branch.id.in_(select(my_branch_ids.c.branch_id)),
            )
            .order_by(Branch.grade_level.desc(), Branch.name, User.full_name)
        )
    ).all()

    # Öğretmenin oluşturduğu ödevler
    tasks = (
        await db.execute(
            select(TaskAssignment)
            .where(
                TaskAssignment.tenant_id == tenant_id,
                TaskAssignment.teacher_user_id == teacher_user_id,
            )
            .order_by(desc(TaskAssignment.created_at))
        )
    ).scalars().all()

    task_ids = [t.id for t in tasks]
    subs_rows = (
        await db.execute(
            select(TaskSubmission, User.full_name, StudentProfile.student_number, Branch.name)
            .join(User, User.id == TaskSubmission.student_user_id)
            .join(StudentProfile, StudentProfile.user_id == User.id)
            .outerjoin(Branch, Branch.id == StudentProfile.branch_id)
            .where(
                TaskSubmission.tenant_id == tenant_id,
                TaskSubmission.task_id.in_(task_ids),
            )
            .order_by(User.full_name)
        )
    ).all() if task_ids else []

    subs_by_task: dict[uuid.UUID, list[dict[str, Any]]] = {tid: [] for tid in task_ids}
    task_map = {t.id: t for t in tasks}
    for sub, full_name, st_no, b_name in subs_rows:
        t = task_map[sub.task_id]
        subs_by_task[sub.task_id].append({
            "submission_id": str(sub.id),
            "student_id": str(sub.student_user_id),
            "student_name": full_name,
            "student_number": st_no,
            "branch_name": b_name or t.branch_name,
            "status": sub.status,
            "is_overdue": _is_overdue(t.due_date, sub.status),
            "student_note": sub.student_note,
            "submitted_at": sub.submitted_at.isoformat() if sub.submitted_at else None,
            "score": sub.score,
            "teacher_feedback": sub.teacher_feedback,
            "graded_at": sub.graded_at.isoformat() if sub.graded_at else None,
        })

    tasks_out = []
    total_subs = 0
    total_submitted = 0
    total_graded = 0
    total_overdue = 0

    for t in tasks:
        slist = subs_by_task.get(t.id, [])
        sub_c = sum(1 for x in slist if x["status"] in ("submitted", "graded"))
        grad_c = sum(1 for x in slist if x["status"] == "graded")
        ov_c = sum(1 for x in slist if x["is_overdue"])
        total_subs += len(slist)
        total_submitted += sub_c
        total_graded += grad_c
        total_overdue += ov_c

        tasks_out.append({
            "id": str(t.id),
            "task_type": t.task_type,
            "subject_name": t.subject_name,
            "title": t.title,
            "description": t.description,
            "priority": t.priority,
            "estimated_min": t.estimated_min,
            "due_date": t.due_date.isoformat(),
            "target_scope": t.target_scope,
            "branch_name": t.branch_name,
            "target_student_id": str(t.target_student_id) if t.target_student_id else None,
            "total_assigned": len(slist),
            "submitted_count": sub_c,
            "graded_count": grad_c,
            "overdue_count": ov_c,
            "submissions": slist,
            "created_at": t.created_at.isoformat() if t.created_at else None,
        })

    return {
        "stats": {
            "total_tasks": len(tasks_out),
            "total_assigned": total_subs,
            "submitted_count": total_submitted,
            "graded_count": total_graded,
            "overdue_count": total_overdue,
            "submission_rate": round((total_submitted / total_subs) * 100) if total_subs else 0,
        },
        "branches": [{"id": str(b.id), "name": b.name, "grade_level": b.grade_level} for b in branches],
        "students": [
            {
                "id": str(uid),
                "full_name": fname,
                "student_number": stno,
                "branch_id": str(bid),
                "branch_name": bname,
            }
            for uid, fname, stno, bid, bname in students_rows
        ],
        "tasks": tasks_out,
        "updated_at": datetime.now(UTC).isoformat(),
    }


async def get_admin_tasks_overview(
    db: AsyncSession,
    tenant_id: uuid.UUID,
) -> dict[str, Any]:
    await ensure_initial_demo_tasks(db, tenant_id)

    tasks = (
        await db.execute(
            select(TaskAssignment)
            .where(TaskAssignment.tenant_id == tenant_id)
            .order_by(desc(TaskAssignment.created_at))
            .limit(60)
        )
    ).scalars().all()
    task_ids = [t.id for t in tasks]
    subs = (
        await db.execute(
            select(TaskSubmission).where(
                TaskSubmission.tenant_id == tenant_id,
                TaskSubmission.task_id.in_(task_ids),
            )
        )
    ).scalars().all() if task_ids else []

    by_task: dict[uuid.UUID, list[TaskSubmission]] = {tid: [] for tid in task_ids}
    for s in subs:
        by_task[s.task_id].append(s)

    total_assigned = len(subs)
    total_submitted = sum(1 for s in subs if s.status in ("submitted", "graded"))
    total_graded = sum(1 for s in subs if s.status == "graded")
    task_map = {t.id: t for t in tasks}
    total_overdue = sum(1 for s in subs if _is_overdue(task_map[s.task_id].due_date, s.status))

    items = []
    for t in tasks:
        slist = by_task.get(t.id, [])
        sub_c = sum(1 for s in slist if s.status in ("submitted", "graded"))
        grad_c = sum(1 for s in slist if s.status == "graded")
        ov_c = sum(1 for s in slist if _is_overdue(t.due_date, s.status))
        items.append({
            "id": str(t.id),
            "title": t.title,
            "subject_name": t.subject_name,
            "task_type": t.task_type,
            "priority": t.priority,
            "teacher_name": t.teacher_name,
            "target_scope": t.target_scope,
            "branch_name": t.branch_name,
            "due_date": t.due_date.isoformat(),
            "total_assigned": len(slist),
            "submitted_count": sub_c,
            "graded_count": grad_c,
            "overdue_count": ov_c,
            "completion_rate": round((sub_c / len(slist)) * 100) if slist else 0,
        })

    return {
        "stats": {
            "total_tasks": len(items),
            "total_assigned": total_assigned,
            "submitted_count": total_submitted,
            "graded_count": total_graded,
            "overdue_count": total_overdue,
            "submission_rate": round((total_submitted / total_assigned) * 100) if total_assigned else 0,
        },
        "tasks": items,
        "updated_at": datetime.now(UTC).isoformat(),
    }
