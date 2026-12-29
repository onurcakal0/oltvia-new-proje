"""
OLTVIA — Eş Zamanlı Günlük İlerleme Durumu API & WebSocket Router'ı.

* Öğrenci CRUD: çalışma oturumu ekle/sil, günlük hedef güncelle.
* Çok Rollü Canlı Okuma: Öğretmen (kendi şubeleri), Veli (bağlı çocuğu),
  Okul İdaresi (tüm kurum) ve Öğrenci (kendisi).
* Öğretmen & İdare Koçluk: geri bildirim/onay notu bırakma ve hedef önerme.
* WebSocket (`/progress/ws`): 0 ms gecikmeli eş zamanlı olay akışı.
"""

from __future__ import annotations

import uuid
from datetime import date as DateType
from typing import Any, Literal

from fastapi import APIRouter, Depends, Header, Query, WebSocket, WebSocketDisconnect, status
from pydantic import BaseModel, Field, field_validator, model_validator
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.context import require_tenant_id, require_user_id, get_current_role
from app.core.database import AsyncSessionLocal, get_db, tenant_session
from app.core.exceptions import NotFoundError, PermissionDeniedError
from app.core.permissions import require_authenticated, require_roles
from app.core.security import TokenType, decode_token
from app.models.student_records import StudentProgressFeedback, StudentStudySession
from app.models.user import ParentStudentLink, User
from app.modules.progress.hub import progress_hub
from app.modules.progress.service import (
    assert_can_view_student_progress,
    build_students_live_overview,
    calculate_session_xp,
    get_student_progress_snapshot,
    get_teacher_allowed_student_ids,
    recompute_daily_summary,
    upsert_student_goals,
)

router = APIRouter(prefix="/progress", tags=["Daily Progress Realtime"])


# ---------------------------------------------------------------------- Schemas
class StudySessionCreateRequest(BaseModel):
    date: DateType | None = None
    subject_name: str = Field(min_length=2, max_length=100)
    topic_name: str = Field(default="", max_length=200)
    activity_type: Literal["soru_cozumu", "konu_calismasi", "deneme", "tekrar"] = "soru_cozumu"
    questions_solved: int = Field(default=0, ge=0, le=300)
    correct_count: int = Field(default=0, ge=0, le=300)
    wrong_count: int = Field(default=0, ge=0, le=300)
    study_duration_min: int = Field(ge=1, le=360)
    note: str | None = Field(default=None, max_length=500)

    @field_validator("subject_name", "topic_name", "note", mode="before")
    @classmethod
    def _strip(cls, v: Any) -> Any:
        return v.strip() if isinstance(v, str) else v

    @model_validator(mode="after")
    def _check_counts(self) -> "StudySessionCreateRequest":
        if self.correct_count + self.wrong_count > self.questions_solved:
            raise ValueError("Doğru ve yanlış toplamı, çözülen toplam soru sayısını aşamaz.")
        return self


class GoalsUpdateRequest(BaseModel):
    daily_questions: int = Field(ge=10, le=600)
    daily_duration_min: int = Field(ge=15, le=720)


class FeedbackCreateRequest(BaseModel):
    date: DateType | None = None
    kind: Literal["praise", "coaching", "goal_update"] = "coaching"
    message: str = Field(min_length=3, max_length=1000)

    @field_validator("message", mode="before")
    @classmethod
    def _strip(cls, v: Any) -> Any:
        return v.strip() if isinstance(v, str) else v


# ---------------------------------------------------------------------- Öğrenci Uç Noktaları
@router.get(
    "/me",
    summary="Öğrencinin Kendi Günlük İlerleme Durumu",
    dependencies=[Depends(require_roles("student"))],
)
async def get_my_progress(
    target_date: DateType | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    return await get_student_progress_snapshot(db, require_tenant_id(), require_user_id(), target_date)


@router.post(
    "/me/sessions",
    summary="Çalışma Oturumu Ekle (4 Role Eş Zamanlı Yayınlanır)",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles("student"))],
)
async def create_my_study_session(
    req: StudySessionCreateRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    tenant_id = require_tenant_id()
    user_id = require_user_id()
    target_date = req.date or DateType.today()
    blank = max(0, req.questions_solved - req.correct_count - req.wrong_count)
    xp = calculate_session_xp(req.correct_count, req.wrong_count, req.study_duration_min)

    session_row = StudentStudySession(
        tenant_id=tenant_id,
        student_user_id=user_id,
        date=target_date,
        subject_name=req.subject_name,
        topic_name=req.topic_name,
        activity_type=req.activity_type,
        questions_solved=req.questions_solved,
        correct_count=req.correct_count,
        wrong_count=req.wrong_count,
        blank_count=blank,
        study_duration_min=req.study_duration_min,
        xp_earned=xp,
        note=req.note,
    )
    db.add(session_row)
    await db.flush()
    dp = await recompute_daily_summary(db, tenant_id, user_id, target_date)
    await db.commit()

    await progress_hub.broadcast_student_update(
        tenant_id=tenant_id,
        student_user_id=user_id,
        event_type="session_added",
        summary={
            "date": target_date.isoformat(),
            "subject_name": req.subject_name,
            "questions_today": dp.questions_solved,
            "duration_min_today": dp.study_duration_min,
        },
    )
    return await get_student_progress_snapshot(db, tenant_id, user_id, target_date)


@router.delete(
    "/me/sessions/{session_id}",
    summary="Kendi Çalışma Oturumunu Sil (Eş Zamanlı Yayınlanır)",
    dependencies=[Depends(require_roles("student"))],
)
async def delete_my_study_session(
    session_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    tenant_id = require_tenant_id()
    user_id = require_user_id()

    row = (
        await db.execute(
            select(StudentStudySession).where(
                StudentStudySession.id == session_id,
                StudentStudySession.tenant_id == tenant_id,
                StudentStudySession.student_user_id == user_id,
            )
        )
    ).scalars().first()
    if not row:
        raise NotFoundError("Çalışma kaydı bulunamadı.")

    target_date = row.date
    await db.delete(row)
    await db.flush()
    dp = await recompute_daily_summary(db, tenant_id, user_id, target_date)
    await db.commit()

    await progress_hub.broadcast_student_update(
        tenant_id=tenant_id,
        student_user_id=user_id,
        event_type="session_deleted",
        summary={
            "date": target_date.isoformat(),
            "questions_today": dp.questions_solved,
            "duration_min_today": dp.study_duration_min,
        },
    )
    return await get_student_progress_snapshot(db, tenant_id, user_id, target_date)


@router.put(
    "/me/goals",
    summary="Öğrencinin Günlük Hedefini Güncelle",
    dependencies=[Depends(require_roles("student"))],
)
async def update_my_goals(
    req: GoalsUpdateRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    tenant_id = require_tenant_id()
    user_id = require_user_id()
    goals = await upsert_student_goals(db, tenant_id, user_id, req.daily_questions, req.daily_duration_min)
    await db.commit()

    await progress_hub.broadcast_student_update(
        tenant_id=tenant_id,
        student_user_id=user_id,
        event_type="goal_updated",
        summary=goals,
    )
    return await get_student_progress_snapshot(db, tenant_id, user_id)


# ---------------------------------------------------------------------- Çok Rollü Öğrenci Detayı & Koçluk
@router.get(
    "/students/{student_id}",
    summary="Öğrenci Profilinin Canlı Günlük İlerleme Durumu (4 Rol IDOR Korumalı)",
    dependencies=[Depends(require_authenticated)],
)
async def get_student_progress_by_id(
    student_id: uuid.UUID,
    target_date: DateType | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    tenant_id = require_tenant_id()
    viewer_id = require_user_id()
    viewer_role = get_current_role() or ""

    await assert_can_view_student_progress(db, tenant_id, viewer_id, viewer_role, student_id)
    return await get_student_progress_snapshot(db, tenant_id, student_id, target_date)


@router.post(
    "/students/{student_id}/feedback",
    summary="Öğretmen / Okul İdaresi Koçluk veya Onay Notu Bırak",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles("teacher", "school_admin"))],
)
async def add_student_feedback(
    student_id: uuid.UUID,
    req: FeedbackCreateRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    tenant_id = require_tenant_id()
    viewer_id = require_user_id()
    viewer_role = get_current_role() or "teacher"

    await assert_can_view_student_progress(db, tenant_id, viewer_id, viewer_role, student_id)
    author_name = await db.scalar(select(User.full_name).where(User.id == viewer_id)) or "Eğitmen"
    target_date = req.date or DateType.today()

    fb = StudentProgressFeedback(
        tenant_id=tenant_id,
        student_user_id=student_id,
        author_user_id=viewer_id,
        author_role=viewer_role,
        author_name=author_name,
        date=target_date,
        kind=req.kind,
        message=req.message,
    )
    db.add(fb)
    await db.commit()

    await progress_hub.broadcast_student_update(
        tenant_id=tenant_id,
        student_user_id=student_id,
        event_type="feedback_added",
        summary={"author_name": author_name, "kind": req.kind},
    )
    return await get_student_progress_snapshot(db, tenant_id, student_id, target_date)


@router.put(
    "/students/{student_id}/goals",
    summary="Öğretmen / Okul İdaresi Öğrenci İçin Günlük Hedef Öner/Güncelle",
    dependencies=[Depends(require_roles("teacher", "school_admin"))],
)
async def update_student_goals_by_staff(
    student_id: uuid.UUID,
    req: GoalsUpdateRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    tenant_id = require_tenant_id()
    viewer_id = require_user_id()
    viewer_role = get_current_role() or "teacher"

    await assert_can_view_student_progress(db, tenant_id, viewer_id, viewer_role, student_id)
    author_name = await db.scalar(select(User.full_name).where(User.id == viewer_id)) or "Eğitmen"
    goals = await upsert_student_goals(db, tenant_id, student_id, req.daily_questions, req.daily_duration_min)
    db.add(
        StudentProgressFeedback(
            tenant_id=tenant_id,
            student_user_id=student_id,
            author_user_id=viewer_id,
            author_role=viewer_role,
            author_name=author_name,
            date=DateType.today(),
            kind="goal_update",
            message=f"Günlük hedef güncellendi: {req.daily_questions} soru · {req.daily_duration_min} dk.",
        )
    )
    await db.commit()

    await progress_hub.broadcast_student_update(
        tenant_id=tenant_id,
        student_user_id=student_id,
        event_type="goal_updated",
        summary=goals,
    )
    return await get_student_progress_snapshot(db, tenant_id, student_id)


# ---------------------------------------------------------------------- Rol Bazlı Canlı Özetler
@router.get(
    "/teacher/overview",
    summary="Öğretmenin Şubelerindeki Öğrencilerin Bugünkü Canlı İlerleme Özeti",
    dependencies=[Depends(require_roles("teacher"))],
)
async def get_teacher_live_overview(
    target_date: DateType | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    tenant_id = require_tenant_id()
    teacher_id = require_user_id()
    allowed_ids = sorted(await get_teacher_allowed_student_ids(db, tenant_id, teacher_id))
    return await build_students_live_overview(db, tenant_id, allowed_ids, target_date)


@router.get(
    "/parent/children",
    summary="Veliye Bağlı Öğrencilerin Canlı İlerleme Listesi",
    dependencies=[Depends(require_roles("parent"))],
)
async def get_parent_live_children(
    target_date: DateType | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    tenant_id = require_tenant_id()
    parent_id = require_user_id()
    rows = await db.execute(
        select(ParentStudentLink.student_user_id).where(
            ParentStudentLink.tenant_id == tenant_id,
            ParentStudentLink.parent_user_id == parent_id,
        )
    )
    child_ids = [uid for (uid,) in rows.all()]
    return await build_students_live_overview(db, tenant_id, child_ids, target_date)


@router.get(
    "/admin/overview",
    summary="Okul İdaresi İçin Okul Geneli Canlı Günlük İlerleme Panosu",
    dependencies=[Depends(require_roles("school_admin"))],
)
async def get_admin_live_overview(
    target_date: DateType | None = Query(default=None),
    school_code: str | None = Query(default=None),
    x_school_code: str | None = Header(default=None, alias="X-School-Code"),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    from app.modules.school_admin.router import resolve_tenant_id

    tenant_id = await resolve_tenant_id(db, school_code, x_school_code)
    return await build_students_live_overview(db, tenant_id, None, target_date)


# ---------------------------------------------------------------------- Gerçek Zamanlı WebSocket Akışı
@router.websocket("/ws")
async def progress_realtime_ws(
    websocket: WebSocket,
    token: str | None = Query(default=None),
    student_id: uuid.UUID | None = Query(default=None),
    scope: Literal["student", "overview"] = Query(default="student"),
    school_code: str | None = Query(default=None),
) -> None:
    """
    Gecikmesiz eş zamanlı ilerleme akışı.
    * JWT doğrulanır (query `token` veya `oltvia_at` cookie).
    * `scope=student`: belirtilen öğrenci (student rolü için kendisi) kanalına abone olur.
    * `scope=overview`: okul idaresi kurumun tamamını, öğretmen yalnızca kendi
      şubelerindeki öğrencileri izler. Veli ve öğrenci bu kanala bağlanamaz.
    """
    raw_token = token or websocket.cookies.get(settings.ACCESS_COOKIE_NAME)
    if not raw_token:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    try:
        payload = decode_token(raw_token, expected_type=TokenType.ACCESS)
    except Exception:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    tenant_id = payload.tid
    if tenant_id is None and payload.role == "superadmin" and school_code:
        from app.models.tenant import Tenant

        async with AsyncSessionLocal() as db:
            t_res = await db.execute(
                select(Tenant.id).where(
                    Tenant.code == school_code.strip().upper(),
                    Tenant.is_deleted.is_(False),
                )
            )
            tenant_id = t_res.scalar_one_or_none()

    if tenant_id is None:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    viewer_id = payload.sub
    viewer_role = payload.role

    target_student_id: uuid.UUID | None = student_id
    overview_student_ids: set[uuid.UUID] | None = None  # None = okulun tamamı
    if scope == "student":
        if viewer_role == "student":
            target_student_id = viewer_id
        elif target_student_id is None:
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return

        async with AsyncSessionLocal() as db:
            try:
                await assert_can_view_student_progress(db, tenant_id, viewer_id, viewer_role, target_student_id)
            except (PermissionDeniedError, NotFoundError):
                await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
                return
    else:
        if viewer_role not in ("teacher", "school_admin", "superadmin"):
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return
        if viewer_role == "teacher":
            async with tenant_session(tenant_id=tenant_id, user_id=viewer_id) as db:
                overview_student_ids = await get_teacher_allowed_student_ids(db, tenant_id, viewer_id)

    await websocket.accept()
    if scope == "student" and target_student_id is not None:
        await progress_hub.subscribe_student(websocket, tenant_id, target_student_id)
    else:
        await progress_hub.subscribe_overview(websocket, tenant_id, overview_student_ids)

    try:
        await websocket.send_json({
            "type": "connected",
            "scope": scope,
            "student_id": str(target_student_id) if target_student_id else None,
        })
        while True:
            msg = await websocket.receive_text()
            if msg == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        pass
    finally:
        if scope == "student" and target_student_id is not None:
            await progress_hub.unsubscribe_student(websocket, tenant_id, target_student_id)
        else:
            await progress_hub.unsubscribe_overview(websocket, tenant_id)
