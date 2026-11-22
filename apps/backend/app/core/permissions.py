"""
OLTVIA — Rol ve Yetki Tabanlı Erişim Denetimi (RBAC Permission Dependencies).

Her endpoint için:
- Rol denetimi (`require_roles`): 'superadmin', 'school_admin', 'teacher', 'student', 'parent'
- İzin kodu denetimi (`require_permission`): 'branch:write', 'pdr:read', 'homework:grade' vb.
- Süperadmin her yetkiye koşulsuz sahiptir (bypass).
- Okul yöneticisi, öğretmen, öğrenci ve veli izinleri tenant bağlamına ve rol izin matrisine göre doğrulanır.
"""

from __future__ import annotations

import logging
from collections.abc import Awaitable, Callable
from typing import Sequence
from uuid import UUID

from fastapi import Depends, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.context import (
    SUPERADMIN_ROLE,
    current_role,
    current_tenant_id,
    current_user_id,
    get_request_context,
    is_superadmin,
)
from app.core.database import get_db_session
from app.core.exceptions import AuthenticationError, PermissionDeniedError
from app.core.redis import CacheKeys, get_redis

logger = logging.getLogger("oltvia.permissions")


def require_authenticated() -> None:
    """Kullanıcının geçerli bir JWT oturumu olduğunu doğrular."""
    ctx = get_request_context()
    if not ctx.is_authenticated:
        raise AuthenticationError("Kimlik doğrulaması gerekli.")


def require_roles(*allowed_roles: str) -> Callable[[], None]:
    """Belirtilen rollerden en az birine sahip olmayı zorunlu kılar."""
    def _role_checker() -> None:
        require_authenticated()
        role = current_role.get()
        if is_superadmin():
            return
        if role not in allowed_roles:
            raise PermissionDeniedError(
                f"Bu işlem için yetkiniz yok. Gerekli rol: {', '.join(allowed_roles)}"
            )

    return _role_checker


async def check_user_permission(
    permission_code: str,
    role: str,
    tenant_id: UUID | None,
    db: AsyncSession,
) -> bool:
    """
    Kullanıcının belirtilen izin koduna sahip olup olmadığını kontrol eder.
    Önce Redis önbelleğine bakar, yoksa veritabanından 'role_permissions' ve 'permissions' tablolarını sorgular.
    """
    if role == SUPERADMIN_ROLE:
        return True

    # 1. Redis önbellek sorgusu
    try:
        r = get_redis()
        cache_key = CacheKeys.role_permissions(tenant_id, role)
        has_perm = await r.sismember(cache_key, permission_code)
        if has_perm:
            return True
    except Exception as exc:
        logger.debug("Redis izin önbellek okuma hatası: %s", exc)

    # 2. DB Sorgusu (Geçici/Fallback çözüm: role_permissions & permissions tablosu)
    # Model tabloları Faz 2'de tanımlandığında doğrudan ORM kullanılacaktır.
    # Ham SQL ile Tenant Override + Global izin birleştirme:
    try:
        from sqlalchemy import text
        stmt = text("""
            SELECT rp.is_granted
            FROM role_permissions rp
            JOIN permissions p ON p.id = rp.permission_id
            WHERE p.code = :code
              AND rp.role = :role
              AND (rp.tenant_id = :tenant_id OR rp.tenant_id IS NULL)
            ORDER BY rp.tenant_id NULLS LAST
            LIMIT 1
        """)
        res = await db.execute(stmt, {"code": permission_code, "role": role, "tenant_id": tenant_id})
        granted = res.scalar_one_or_none()
        if granted is not None:
            return bool(granted)
    except Exception as exc:
        logger.debug("İzin sorgulanırken DB fallback hatası (tablo henüz olmayabilir): %s", exc)

    # Varsayılan temel rol tabanlı izin haritası (Fallback Matrisi)
    DEFAULT_ROLE_PERMS: dict[str, set[str]] = {
        "school_admin": {
            "branch:read", "branch:write", "user:read", "user:write",
            "curriculum:override", "time:override", "settings:manage",
            "announcement:manage", "student:manage", "teacher:manage", "parent:manage"
        },
        "teacher": {
            "branch:read", "curriculum:read", "homework:manage", "homework:grade",
            "attendance:manage", "meeting:manage", "chat:read", "chat:write"
        },
        "student": {
            "curriculum:read", "progress:read", "progress:write", "homework:submit",
            "schedule:read", "goal:manage", "chat:read", "chat:write"
        },
        "parent": {
            "child:read", "academic:read", "report:read", "finance:read", "announcement:read"
        }
    }

    return permission_code in DEFAULT_ROLE_PERMS.get(role, set())


def require_permission(permission_code: str) -> Callable[[AsyncSession], Awaitable[None]]:
    """Endpoint düzeyinde spesifik izin kodunu zorunlu kılar."""
    async def _permission_checker(db: AsyncSession = Depends(get_db_session)) -> None:
        require_authenticated()
        if is_superadmin():
            return
        role = current_role.get()
        tenant_id = current_tenant_id.get()
        if not role:
            raise AuthenticationError("Geçerli bir kullanıcı rolü bulunamadı.")

        has_perm = await check_user_permission(permission_code, role, tenant_id, db)
        if not has_perm:
            raise PermissionDeniedError(f"Bu eylem için '{permission_code}' izni gereklidir.")

    return _permission_checker
