"""
OLTVIA — 4 Rollü Canlı 360° Detaylı Rapor API Router'ı.

* Öğrenci: kendi konu bazlı hâkimiyet düzeyini ve OLTVAI önerilerini görür.
* Öğretmen / Veli / Okul İdaresi: IDOR korumalı olarak yetkili öğrencilerin
  canlı 360° detaylı raporunu görüntüler.
"""

from __future__ import annotations

import uuid
from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.context import get_current_role, require_tenant_id, require_user_id
from app.core.database import get_db
from app.core.permissions import require_authenticated, require_roles
from app.modules.progress.service import assert_can_view_student_progress
from app.modules.reports.service import build_student_detailed_report

router = APIRouter(prefix="/reports", tags=["Detailed Academic Report"])


@router.get(
    "/me",
    summary="Öğrencinin Canlı 360° Detaylı Raporu ve OLTVAI Önerileri",
    dependencies=[Depends(require_roles("student"))],
)
async def get_my_detailed_report(db: AsyncSession = Depends(get_db)) -> dict[str, Any]:
    return await build_student_detailed_report(db, require_tenant_id(), require_user_id())


@router.get(
    "/students/{student_id}",
    summary="Öğrencinin Canlı 360° Detaylı Raporu (4 Rol IDOR Korumalı)",
    dependencies=[Depends(require_authenticated)],
)
async def get_student_detailed_report(
    student_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    tenant_id = require_tenant_id()
    viewer_id = require_user_id()
    viewer_role = get_current_role() or ""
    await assert_can_view_student_progress(db, tenant_id, viewer_id, viewer_role, student_id)
    return await build_student_detailed_report(db, tenant_id, student_id)
