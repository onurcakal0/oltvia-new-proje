"""
OLTVIA — Otomatik Kayıt Motoru Router'ı (Auto-Save State Router).

Her rol (Öğrenci, Öğretmen, Veli) için güvenli durum okuma ve yazma uç noktaları.
"""

from __future__ import annotations

from typing import Any
from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.permissions import require_authenticated
from app.modules.state_sync.service import ProfileStateSyncService

router = APIRouter(prefix="/state-sync", tags=["State Sync"])


@router.get(
    "",
    summary="Aktif Kullanıcı Durumunu Getir",
    dependencies=[Depends(require_authenticated)],
)
async def get_my_state(
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    service = ProfileStateSyncService(db)
    return await service.get_state()


@router.put(
    "",
    summary="Kullanıcı Durumunu Kaydet (Auto-Save)",
    status_code=status.HTTP_200_OK,
    dependencies=[Depends(require_authenticated)],
)
async def save_my_state(
    state_payload: dict[str, Any],
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    service = ProfileStateSyncService(db)
    return await service.save_state(state_payload)
