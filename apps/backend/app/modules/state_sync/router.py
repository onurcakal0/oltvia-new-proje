"""
OLTVIA — Otomatik Kayıt Motoru Router'ı (Auto-Save State Router).

Her rol (Öğrenci, Öğretmen, Veli) için güvenli durum okuma ve yazma uç noktaları.
"""

from __future__ import annotations

from typing import Any
from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.permissions import require_authenticated
from app.modules.state_sync.entries import StateKey, read_entry, write_entry
from app.modules.state_sync.service import ProfileStateSyncService

router = APIRouter(prefix="/state-sync", tags=["State Sync"])


class StateEntryWriteRequest(BaseModel):
    value: Any
    base_version: int = Field(ge=0, description="Okunan son sürüm; kayıt hiç yoksa 0")


@router.get(
    "/entries/{key}",
    summary="Kullanıcıya Ait Tek Kaydı Getir",
    dependencies=[Depends(require_authenticated)],
)
async def get_state_entry(key: StateKey, db: AsyncSession = Depends(get_db)) -> dict[str, Any]:
    return await read_entry(db, key)


@router.put(
    "/entries/{key}",
    summary="Kullanıcıya Ait Tek Kaydı Yaz (sürüm kontrollü)",
    dependencies=[Depends(require_authenticated)],
)
async def put_state_entry(
    key: StateKey, payload: StateEntryWriteRequest, db: AsyncSession = Depends(get_db)
) -> dict[str, Any]:
    return await write_entry(db, key, payload.value, payload.base_version)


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
