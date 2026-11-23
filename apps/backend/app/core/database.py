"""
OLTVIA — Asenkron veritabanı katmanı ve RLS bağlamı.

Güvenlik modeli:
1. Uygulama, yalnızca DML yetkisine sahip ve RLS'e tabi `oltvia_app_user` rolüyle bağlanır
   (config doğrulayıcısı süper kullanıcıyı reddeder; başlangıçta rol yetkileri ayrıca denetlenir).
2. Her transaction başında (`after_begin`) transaction-kapsamlı `set_config(..., true)` ile
   `app.current_tenant_id`, `app.current_user_id`, `app.is_superadmin` set edilir.
   `is_local=true` olduğundan değerler COMMIT/ROLLBACK ile otomatik silinir; havuza dönen
   bağlantıda bir önceki isteğin tenant bilgisi ASLA kalmaz.
3. Bağlam, oturum oluşturulurken `contextvars`'tan okunup `session.info`'ya sabitlenir.
   Böylece greenlet sınırları ve sonraki transaction'lar (commit sonrası yeni begin) için de
   aynı değerler deterministik olarak yeniden uygulanır.
4. Fail-closed: tenant bağlamı yoksa boş string set edilir → RLS politikası sıfır satır döndürür.
"""

from __future__ import annotations

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Any
from uuid import UUID

from sqlalchemy import event, text
from sqlalchemy.engine import Connection
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import Session, SessionTransaction

from app.core.config import Settings, settings
from app.core.context import SUPERADMIN_ROLE, current_role, current_tenant_id, current_user_id

logger = logging.getLogger("oltvia.db")

_INFO_TENANT = "rls_tenant_id"
_INFO_USER = "rls_user_id"
_INFO_SUPERADMIN = "rls_is_superadmin"

_SET_RLS_CONTEXT_SQL = text(
    "SELECT "
    "set_config('app.current_tenant_id', :tenant_id, true), "
    "set_config('app.current_user_id', :user_id, true), "
    "set_config('app.is_superadmin', :is_superadmin, true)"
)


def create_engine(cfg: Settings = settings) -> AsyncEngine:
    db_url = cfg.DATABASE_URL.get_secret_value()
    if "sqlite" in db_url:
        return create_async_engine(
            db_url,
            echo=cfg.DB_ECHO,
        )
    return create_async_engine(
        db_url,
        echo=cfg.DB_ECHO,
        pool_size=cfg.DB_POOL_SIZE,
        max_overflow=cfg.DB_MAX_OVERFLOW,
        pool_timeout=cfg.DB_POOL_TIMEOUT,
        pool_recycle=cfg.DB_POOL_RECYCLE,
        pool_pre_ping=True,
        connect_args={
            "server_settings": {
                "application_name": "oltvia-api",
                "statement_timeout": str(cfg.DB_STATEMENT_TIMEOUT_MS),
                "idle_in_transaction_session_timeout": "60000",
                "timezone": "UTC",
            },
        },
    )


class TenantScopedSession(Session):
    """RLS bağlam hook'unun yalnızca bu uygulamanın oturumlarına uygulanması için ayrı sınıf."""


engine: AsyncEngine = create_engine()

AsyncSessionLocal: async_sessionmaker[AsyncSession] = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    sync_session_class=TenantScopedSession,
    autoflush=False,
    expire_on_commit=False,
)


# ---------------------------------------------------------------------- RLS hook
@event.listens_for(TenantScopedSession, "after_begin")
def _apply_rls_context(session: Session, transaction: SessionTransaction, connection: Connection) -> None:
    """Her yeni transaction'da RLS değişkenlerini transaction-kapsamlı olarak set eder."""
    if connection.dialect.name != "postgresql":
        return
    if not session.info.get("rls_bound"):
        # Bağlamı bağlanmamış oturum: fail-closed (tenant yok, superadmin değil).
        tenant_id, user_id, is_superadmin = None, None, False
    else:
        tenant_id = session.info.get(_INFO_TENANT)
        user_id = session.info.get(_INFO_USER)
        is_superadmin = bool(session.info.get(_INFO_SUPERADMIN))

    connection.execute(
        _SET_RLS_CONTEXT_SQL,
        {
            "tenant_id": str(tenant_id) if tenant_id else "",
            "user_id": str(user_id) if user_id else "",
            "is_superadmin": "true" if is_superadmin else "false",
        },
    )


def bind_rls_context(
    session: AsyncSession,
    *,
    tenant_id: UUID | None,
    user_id: UUID | None,
    is_superadmin: bool,
) -> None:
    """Oturumun RLS bağlamını sabitler. Aktif transaction varsa bir sonrakinde geçerli olur."""
    if is_superadmin and tenant_id is None and user_id is None:
        raise ValueError("Superadmin bağlamı kimliği belirli bir kullanıcıya bağlanmalıdır.")
    session.info.update(
        {
            "rls_bound": True,
            _INFO_TENANT: tenant_id,
            _INFO_USER: user_id,
            _INFO_SUPERADMIN: is_superadmin,
        }
    )


# ---------------------------------------------------------------------- Oturum üreticileri
async def get_db_session() -> AsyncIterator[AsyncSession]:
    """
    FastAPI dependency'si. Bağlamı istek contextvars'ından okur.

    Transaction yönetimi: endpoint başarıyla biterse commit, hata olursa rollback.
    """
    async with AsyncSessionLocal() as session:
        bind_rls_context(
            session,
            tenant_id=current_tenant_id.get(),
            user_id=current_user_id.get(),
            is_superadmin=current_role.get() == SUPERADMIN_ROLE,
        )
        try:
            yield session
            await session.commit()
        except BaseException:
            await session.rollback()
            raise


get_db = get_db_session


@asynccontextmanager
async def tenant_session(
    *,
    tenant_id: UUID | None,
    user_id: UUID | None = None,
    is_superadmin: bool = False,
    commit: bool = True,
) -> AsyncIterator[AsyncSession]:
    """
    Arka plan işleri, WebSocket döngüleri, seed ve testler için açık bağlamlı oturum.

    Örn. giriş akışında host'tan çözümlenen tenant için:
        async with tenant_session(tenant_id=resolved_tenant.id) as db: ...
    """
    async with AsyncSessionLocal() as session:
        bind_rls_context(session, tenant_id=tenant_id, user_id=user_id, is_superadmin=is_superadmin)
        try:
            yield session
            if commit:
                await session.commit()
            else:
                await session.rollback()
        except BaseException:
            await session.rollback()
            raise


# ---------------------------------------------------------------------- Başlangıç denetimleri
_ROLE_POSTURE_SQL = text(
    """
    SELECT r.rolname, r.rolsuper, r.rolbypassrls, r.rolcreaterole, r.rolcreatedb
    FROM pg_roles r
    WHERE r.rolname = current_user
    """
)


async def verify_database_posture(cfg: Settings = settings) -> dict[str, Any]:
    """
    Uygulama rolünün RLS'i atlatamayacağını doğrular. Üretimde ihlal varsa başlatmayı durdurur.
    """
    if engine.dialect.name != "postgresql":
        return {"dialect": "sqlite", "mode": "development_fallback"}
    async with engine.connect() as conn:
        row = (await conn.execute(_ROLE_POSTURE_SQL)).mappings().one()
    posture = dict(row)
    violations = [
        flag
        for flag in ("rolsuper", "rolbypassrls", "rolcreaterole", "rolcreatedb")
        if posture.get(flag)
    ]
    if posture["rolname"] != cfg.DB_APP_ROLE:
        violations.append(f"unexpected_role:{posture['rolname']}")
    if violations:
        message = f"Güvensiz veritabanı rolü yapılandırması: {violations}"
        if cfg.is_production:
            raise RuntimeError(message)
        logger.warning(message)
    return posture


async def dispose_engine() -> None:
    await engine.dispose()
