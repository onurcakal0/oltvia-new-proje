"""
OLTVIA — İstek, Güvenlik ve Çok Kiracılı Bağlam Ara Katmanı (Middleware).

Sorumluluklar:
1. Request ID üretimi ve log/hata korelasyonu.
2. Domain / Subdomain çözümleme ve Cross-Tenant Cookie koruması:
   - Kullanıcı X okulunun alt alan adındaysa (örn. xokulu.oltvia.com),
     başka bir okula ait (örn. yokulu.oltvia.com) token ile istek yapamaz.
3. HttpOnly Cookie (veya Authorization Bearer başlığı) üzerinden JWT çözümleme.
4. `contextvars` (`current_tenant_id`, `current_user_id`, `current_role`, `current_request_id`)
   değişkenlerinin atomik olarak set edilmesi ve istek bitiminde `finally` bloğunda temizlenmesi.
5. Güvenlik başlıklarının (HSTS, X-Content-Type-Options, X-Frame-Options vb.) eklenmesi.
"""

from __future__ import annotations

import logging
from uuid import UUID, uuid4

from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint

from app.core.config import settings
from app.core.context import (
    RequestContext,
    reset_request_context,
    set_request_context,
)
from app.core.exceptions import AuthenticationError, TenantResolutionError
from app.core.redis import client_ip, is_token_blacklisted
from app.core.security import TokenType, decode_token

logger = logging.getLogger("oltvia.middleware")


def extract_subdomain(host: str) -> str | None:
    """
    Host başlığından alt alan adını çıkarır:
    örn. 'xokulu.oltvia.com' -> 'xokulu'
    örn. 'admin.oltvia.com' -> 'admin'
    örn. 'localhost:8000' / '127.0.0.1' -> None
    """
    host_without_port = host.split(":")[0].strip().lower()
    root = settings.ROOT_DOMAIN.lower()

    if host_without_port in settings.DEV_LOCAL_HOSTS or host_without_port == root:
        return None

    if host_without_port.endswith(f".{root}"):
        sub = host_without_port[: -len(root) - 1]
        return sub if sub else None

    # Özel domain (örn. xkoleji.k12.tr) durumu için subdomain doğrudan None kalabilir
    return None


class TenantContextMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        # 1. Request ID belirle
        request_id = request.headers.get("x-request-id") or uuid4().hex
        request.state.request_id = request_id

        # 2. İstemci IP ve Host
        ip = client_ip(request, cfg=settings)
        host = request.headers.get("host", "")
        subdomain = extract_subdomain(host)

        # 3. Token'ı Cookie veya Authorization Header'dan oku
        token_str: str | None = request.cookies.get(settings.ACCESS_COOKIE_NAME)
        if not token_str:
            auth_header = request.headers.get("authorization")
            if auth_header and auth_header.lower().startswith("bearer "):
                token_str = auth_header[7:].strip()

        # 4. JWT Çözümleme ve Kimlik Doğrulama
        user_id: UUID | None = None
        tenant_id: UUID | None = None
        role: str | None = None
        session_id: str | None = None

        if token_str:
            try:
                payload = decode_token(token_str, TokenType.ACCESS, cfg=settings)

                # İptal (logout / şifre değişimi / hesap askıya alma) denetimi.
                # Bu kontrol olmadan logout, access token'ı ömrü (15 dk) boyunca
                # geçerli bırakıyordu: blacklist'e yazılıyor ama hiç okunmuyordu.
                if await is_token_blacklisted(payload.jti):
                    raise AuthenticationError("Oturum iptal edilmiş.", code="token_revoked")

                user_id = payload.user_id
                tenant_id = payload.tenant_id
                role = payload.role
                session_id = payload.sid

                # Çapraz Tenant Koruması (Cross-Tenant Token Replay Prevention):
                # Kullanıcı süperadmin değilse ve subdomain belirlenebiliyorsa, token'daki tsub eşleşmelidir.
                if role != "superadmin" and subdomain and payload.tsub:
                    if subdomain.lower() != payload.tsub.lower():
                        raise TenantResolutionError(
                            "Oturum açılan okul ile ziyaret edilen okul adresi uyuşmuyor."
                        )
            except Exception as exc:
                # Token geçersizse veya süresi dolduysa isteğe anonim devam edilir (veya endpoint koruması yakalar)
                logger.debug("Token çözümleme atlandı/hata: %s", exc)

        # 5. ContextVars Kurulumu
        req_ctx = RequestContext(
            tenant_id=tenant_id,
            user_id=user_id,
            role=role,
            session_id=session_id,
            request_id=request_id,
            client_ip=ip,
        )
        tokens = set_request_context(req_ctx)

        try:
            response = await call_next(request)
        finally:
            # İstek bitiminde context'i kesinlikle sıfırla (leak koruması)
            reset_request_context(tokens)

        # 6. Güvenlik ve İzleme Başlıklarını Ekle
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        if settings.is_production:
            response.headers["Strict-Transport-Security"] = f"max-age={settings.HSTS_MAX_AGE}; includeSubDomains; preload"

        return response
