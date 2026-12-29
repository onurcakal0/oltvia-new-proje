"""
OLTVIA — 4 Rollü Canlı YKS Not & Hedef Analizi API Router'ı.

* Öğrenci: kendi TYT/AYT analizini görür, yeni deneme sonucu girebilir ve hedeflerini güncelleyebilir.
* Öğretmen / Okul İdaresi: kendi yetkili öğrencilerinin canlı YKS analizini görür, deneme girebilir ve hedef önerebilir.
* Veli: bağlı çocuğunun canlı YKS not ve hedef analizini salt okunur takip eder.
* Her yeni sınav veya hedef değişikliği `progress_hub` üzerinden 4 role 0 ms gecikmeyle yayınlanır.
"""

from __future__ import annotations

import uuid
from datetime import date as DateType
from typing import Any, Literal

from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.context import get_current_role, require_tenant_id, require_user_id
from app.core.database import get_db
from app.core.permissions import require_authenticated, require_roles
from app.modules.progress.hub import progress_hub
from app.modules.progress.service import assert_can_view_student_progress
from app.modules.yks.service import (
    get_student_yks_analytics,
    record_trial_exam_for_student,
    upsert_yks_targets,
)

router = APIRouter(prefix="/yks", tags=["YKS Analytics Realtime"])


class YksTargetsUpdateRequest(BaseModel):
    target_major: str | None = Field(default=None, max_length=150)
    tyt_target: float = Field(ge=10, le=120)
    ayt_target: float = Field(ge=5, le=80)


class SectionScoreInput(BaseModel):
    section_code: str = Field(min_length=2, max_length=40)
    correct_count: int = Field(default=0, ge=0, le=40)
    wrong_count: int = Field(default=0, ge=0, le=40)


class TrialExamCreateRequest(BaseModel):
    exam_type: Literal["TYT", "AYT"]
    name: str = Field(min_length=2, max_length=160)
    publisher: str | None = Field(default=None, max_length=120)
    exam_date: DateType | None = None
    sections: list[SectionScoreInput] = Field(min_length=1)

    @field_validator("name", "publisher", mode="before")
    @classmethod
    def _strip(cls, v: Any) -> Any:
        return v.strip() if isinstance(v, str) else v


@router.get(
    "/me",
    summary="Öğrencinin Canlı YKS Not & Hedef Analizi",
    dependencies=[Depends(require_roles("student"))],
)
async def get_my_yks(db: AsyncSession = Depends(get_db)) -> dict[str, Any]:
    return await get_student_yks_analytics(db, require_tenant_id(), require_user_id())


@router.put(
    "/me/targets",
    summary="Öğrenci YKS Hedeflerini Güncelle (4 Role Anlık Yayınlanır)",
    dependencies=[Depends(require_roles("student"))],
)
async def update_my_yks_targets(
    req: YksTargetsUpdateRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    tenant_id = require_tenant_id()
    user_id = require_user_id()
    targets = await upsert_yks_targets(db, tenant_id, user_id, req.target_major, req.tyt_target, req.ayt_target)
    await db.commit()
    await progress_hub.broadcast_student_update(tenant_id, user_id, "yks_targets_updated", targets)
    return await get_student_yks_analytics(db, tenant_id, user_id)


@router.post(
    "/me/trials",
    summary="Yeni TYT / AYT Denemesi Gir (Tüm Grafikler Otomatik Güncellenir)",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles("student"))],
)
async def add_my_trial_exam(
    req: TrialExamCreateRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    tenant_id = require_tenant_id()
    user_id = require_user_id()
    res_row = await record_trial_exam_for_student(
        db=db,
        tenant_id=tenant_id,
        student_user_id=user_id,
        exam_type=req.exam_type,
        name=req.name,
        publisher=req.publisher,
        exam_date=req.exam_date or DateType.today(),
        sections_input=[s.model_dump() for s in req.sections],
    )
    await db.commit()
    await progress_hub.broadcast_student_update(
        tenant_id,
        user_id,
        "yks_exam_added",
        {"exam_type": req.exam_type, "total_net": res_row.total_net},
    )
    return await get_student_yks_analytics(db, tenant_id, user_id)


@router.get(
    "/students/{student_id}",
    summary="Öğrencinin Canlı YKS Not & Hedef Analizi (4 Rol IDOR Korumalı)",
    dependencies=[Depends(require_authenticated)],
)
async def get_student_yks_by_id(
    student_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    tenant_id = require_tenant_id()
    viewer_id = require_user_id()
    viewer_role = get_current_role() or ""
    await assert_can_view_student_progress(db, tenant_id, viewer_id, viewer_role, student_id)
    return await get_student_yks_analytics(db, tenant_id, student_id)


@router.put(
    "/students/{student_id}/targets",
    summary="Öğretmen / İdare Öğrenci YKS Hedefini Güncelle",
    dependencies=[Depends(require_roles("teacher", "school_admin"))],
)
async def update_student_yks_targets(
    student_id: uuid.UUID,
    req: YksTargetsUpdateRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    tenant_id = require_tenant_id()
    viewer_id = require_user_id()
    viewer_role = get_current_role() or "teacher"
    await assert_can_view_student_progress(db, tenant_id, viewer_id, viewer_role, student_id)
    targets = await upsert_yks_targets(db, tenant_id, student_id, req.target_major, req.tyt_target, req.ayt_target)
    await db.commit()
    await progress_hub.broadcast_student_update(tenant_id, student_id, "yks_targets_updated", targets)
    return await get_student_yks_analytics(db, tenant_id, student_id)


@router.post(
    "/students/{student_id}/trials",
    summary="Öğretmen / İdare Öğrenci Adına Yeni Deneme Sonucu Gir",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles("teacher", "school_admin"))],
)
async def add_student_trial_exam(
    student_id: uuid.UUID,
    req: TrialExamCreateRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    tenant_id = require_tenant_id()
    viewer_id = require_user_id()
    viewer_role = get_current_role() or "teacher"
    await assert_can_view_student_progress(db, tenant_id, viewer_id, viewer_role, student_id)
    res_row = await record_trial_exam_for_student(
        db=db,
        tenant_id=tenant_id,
        student_user_id=student_id,
        exam_type=req.exam_type,
        name=req.name,
        publisher=req.publisher,
        exam_date=req.exam_date or DateType.today(),
        sections_input=[s.model_dump() for s in req.sections],
    )
    await db.commit()
    await progress_hub.broadcast_student_update(
        tenant_id,
        student_id,
        "yks_exam_added",
        {"exam_type": req.exam_type, "total_net": res_row.total_net},
    )
    return await get_student_yks_analytics(db, tenant_id, student_id)
