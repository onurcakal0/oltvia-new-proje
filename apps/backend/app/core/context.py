"""
OLTVIA — Asenkron istek bağlamı (contextvars).

Her HTTP/WebSocket isteği kendi izole bağlamında çalışır; global değişken kullanılmaz.
Değerler yalnızca doğrulanmış JWT cookie'sinden `TenantContextMiddleware` tarafından set
edilir ve istek sonunda `finally` bloğunda reset edilir.

İstemciden (query/body) gelen `tenant_id` / `user_id` değerleri ASLA buraya yazılmaz.
"""

from __future__ import annotations

from collections.abc import Iterator
from contextlib import contextmanager
from contextvars import ContextVar, Token
from dataclasses import dataclass
from uuid import UUID

from app.core.exceptions import AuthenticationError, TenantResolutionError

current_tenant_id: ContextVar[UUID | None] = ContextVar("current_tenant_id", default=None)
current_user_id: ContextVar[UUID | None] = ContextVar("current_user_id", default=None)
current_role: ContextVar[str | None] = ContextVar("current_role", default=None)
current_session_id: ContextVar[str | None] = ContextVar("current_session_id", default=None)
current_request_id: ContextVar[str | None] = ContextVar("current_request_id", default=None)
current_client_ip: ContextVar[str | None] = ContextVar("current_client_ip", default=None)

SUPERADMIN_ROLE = "superadmin"


@dataclass(frozen=True, slots=True)
class RequestContext:
    """Bir isteğin değişmez kimlik/tenant anlık görüntüsü."""

    tenant_id: UUID | None
    user_id: UUID | None
    role: str | None
    session_id: str | None = None
    request_id: str | None = None
    client_ip: str | None = None

    @property
    def is_authenticated(self) -> bool:
        return self.user_id is not None and self.role is not None

    @property
    def is_superadmin(self) -> bool:
        return self.role == SUPERADMIN_ROLE


@dataclass(frozen=True, slots=True)
class _ContextTokens:
    tenant: Token[UUID | None]
    user: Token[UUID | None]
    role: Token[str | None]
    session: Token[str | None]
    request: Token[str | None]
    client_ip: Token[str | None]


def set_request_context(ctx: RequestContext) -> _ContextTokens:
    """Bağlamı set eder ve reset için gereken token'ları döndürür."""
    return _ContextTokens(
        tenant=current_tenant_id.set(ctx.tenant_id),
        user=current_user_id.set(ctx.user_id),
        role=current_role.set(ctx.role),
        session=current_session_id.set(ctx.session_id),
        request=current_request_id.set(ctx.request_id),
        client_ip=current_client_ip.set(ctx.client_ip),
    )


def reset_request_context(tokens: _ContextTokens) -> None:
    """`set_request_context` öncesindeki duruma birebir geri döner (ters sırayla)."""
    current_client_ip.reset(tokens.client_ip)
    current_request_id.reset(tokens.request)
    current_session_id.reset(tokens.session)
    current_role.reset(tokens.role)
    current_user_id.reset(tokens.user)
    current_tenant_id.reset(tokens.tenant)


def get_request_context() -> RequestContext:
    return RequestContext(
        tenant_id=current_tenant_id.get(),
        user_id=current_user_id.get(),
        role=current_role.get(),
        session_id=current_session_id.get(),
        request_id=current_request_id.get(),
        client_ip=current_client_ip.get(),
    )


@contextmanager
def request_context(ctx: RequestContext) -> Iterator[RequestContext]:
    """Arka plan işleri, WebSocket döngüleri ve testler için güvenli geçici bağlam."""
    tokens = set_request_context(ctx)
    try:
        yield ctx
    finally:
        reset_request_context(tokens)


# ---------------------------------------------------------------------- Yardımcılar
def get_current_tenant_id() -> UUID | None:
    return current_tenant_id.get()


def get_current_user_id() -> UUID | None:
    return current_user_id.get()


def get_current_role() -> str | None:
    return current_role.get()


def is_superadmin() -> bool:
    return current_role.get() == SUPERADMIN_ROLE


def require_user_id() -> UUID:
    user_id = current_user_id.get()
    if user_id is None:
        raise AuthenticationError("Kimlik doğrulaması gerekli.")
    return user_id


def require_tenant_id() -> UUID:
    """Tenant kapsamlı işlemler için zorunlu tenant kimliği (fail-closed)."""
    tenant_id = current_tenant_id.get()
    if tenant_id is None:
        raise TenantResolutionError("Bu işlem için okul (tenant) bağlamı gerekli.")
    return tenant_id
