"""
OLTVIA — Ortak Ayarlar ve İzin Servisi (Shared Settings & Permissions Service).

* System Settings: Global + Kurumsal yapılandırma anahtarları.
* Role Permissions: Rol bazlı dinamik izin sorgulaması ve kurum seviyesinde izin açma/kapatma.
"""

from __future__ import annotations

from typing import Any
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.context import get_current_tenant_id
from app.models.settings_permissions import Permission, RolePermission, SystemSetting


class SharedSettingsService:
    """Sistem ayarları ve rol izinleri servisi."""

    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def get_setting(self, key: str, default: Any = None) -> Any:
        """Belirtilen ayar anahtarını döner (Tenant öncelikli, yoksa Global)."""
        tenant_id = get_current_tenant_id()
        if tenant_id:
            query = select(SystemSetting).where(
                SystemSetting.tenant_id == tenant_id,
                SystemSetting.key == key,
            )
            result = await self.session.execute(query)
            setting = result.scalars().first()
            if setting:
                return setting.value

        query = select(SystemSetting).where(
            SystemSetting.tenant_id.is_(None),
            SystemSetting.key == key,
        )
        result = await self.session.execute(query)
        setting = result.scalars().first()
        if setting:
            return setting.value

        return default

    async def get_role_permissions(self, role: str) -> set[str]:
        """
        Belirtilen rolün izinlerini döner.
        Global varsayılanlar üzerine kurumun izin ezmeleri (grant/revoke) uygulanır.
        """
        tenant_id = get_current_tenant_id()

        # 1. Global izinler
        global_query = select(RolePermission).where(
            RolePermission.tenant_id.is_(None),
            RolePermission.role == role,
            RolePermission.is_granted.is_(True),
        )
        global_res = await self.session.execute(global_query)
        perms = {rp.permission_code for rp in global_res.scalars().all()}

        # 2. Kurum izin ezmeleri
        if tenant_id:
            tenant_query = select(RolePermission).where(
                RolePermission.tenant_id == tenant_id,
                RolePermission.role == role,
            )
            tenant_res = await self.session.execute(tenant_query)
            for rp in tenant_res.scalars().all():
                if rp.is_granted:
                    perms.add(rp.permission_code)
                else:
                    perms.discard(rp.permission_code)

        return perms
