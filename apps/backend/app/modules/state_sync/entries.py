"""Kullanıcıya ait anahtar bazlı kalıcı veri: okuma ve sürüm kontrollü yazma."""

from __future__ import annotations

import json
from typing import Any, Literal

from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.context import require_tenant_id, require_user_id
from app.core.exceptions import ConflictError
from app.models.user_state import UserStateEntry
from app.modules.progress.hub import progress_hub
from app.modules.state_sync.service import MAX_STATE_SIZE_BYTES, StateSyncPayloadTooLargeError

#: Saklanabilecek anahtarlar. Listede olmayan anahtar 422 alır; uç nokta genel amaçlı depo değildir.
StateKey = Literal["daily_roadmap", "zkitap_history", "pdr_technique_counts"]


async def read_entry(db: AsyncSession, key: str) -> dict[str, Any]:
    """Oturum sahibinin kaydı. Kayıt yoksa `value: null, version: 0`."""
    row = (
        await db.execute(
            select(UserStateEntry.value, UserStateEntry.version).where(
                UserStateEntry.tenant_id == require_tenant_id(),
                UserStateEntry.user_id == require_user_id(),
                UserStateEntry.key == key,
            )
        )
    ).first()
    return {"key": key, "value": row.value if row else None, "version": row.version if row else 0}


async def write_entry(db: AsyncSession, key: str, value: Any, base_version: int) -> dict[str, Any]:
    """
    Kaydı yalnızca `base_version` hâlâ günceldeyse yazar.

    Sürüm kontrolü ve artırımı tek UPDATE içinde yapılır; eşzamanlı iki yazmadan
    yalnızca biri başarılı olur, diğeri 409 alıp güncel değeri yeniden okur.
    """
    tenant_id, user_id = require_tenant_id(), require_user_id()
    if len(json.dumps(value, ensure_ascii=False).encode("utf-8")) > MAX_STATE_SIZE_BYTES:
        raise StateSyncPayloadTooLargeError()

    conflict = ConflictError("Bu veri başka bir cihazdan güncellendi.", code="state_version_conflict")

    if base_version == 0:
        db.add(UserStateEntry(tenant_id=tenant_id, user_id=user_id, key=key, value=value, version=1))
        try:
            await db.commit()
        except IntegrityError as exc:
            await db.rollback()
            raise conflict from exc
        if key == "daily_roadmap":
            await progress_hub.broadcast_student_update(tenant_id, user_id, "roadmap_updated")
        return {"key": key, "value": value, "version": 1}

    result = await db.execute(
        update(UserStateEntry)
        .where(
            UserStateEntry.tenant_id == tenant_id,
            UserStateEntry.user_id == user_id,
            UserStateEntry.key == key,
            UserStateEntry.version == base_version,
        )
        .values(value=value, version=base_version + 1)
    )
    if result.rowcount != 1:
        await db.rollback()
        raise conflict
    await db.commit()
    if key == "daily_roadmap":
        await progress_hub.broadcast_student_update(tenant_id, user_id, "roadmap_updated")
    return {"key": key, "value": value, "version": base_version + 1}
