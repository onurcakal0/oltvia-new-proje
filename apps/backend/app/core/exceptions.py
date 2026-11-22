"""
OLTVIA — Standartlaştırılmış RFC 7807 (`application/problem+json`) hata yanıtları.

Kurallar:
* İç hata ayrıntıları (SQL, stack trace, şema adları) istemciye asla sızdırılmaz.
* IDOR korumasında başka tenant'a / kullanıcıya ait kaynaklar için 403 yerine 404
  dönülmesi tercih edilir (kaynağın varlığı bile ifşa edilmez) — `NotFoundError`.
* Her yanıt `instance` (istek yolu) ve `request_id` içerir; loglarla korelasyon sağlar.
"""

from __future__ import annotations

import logging
from typing import Any

from fastapi import FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict
from sqlalchemy.exc import DBAPIError, IntegrityError
from starlette.exceptions import HTTPException as StarletteHTTPException

logger = logging.getLogger("oltvia.errors")

PROBLEM_JSON = "application/problem+json"
PROBLEM_TYPE_BASE = "https://errors.oltvia.com/"


class ProblemDetail(BaseModel):
    model_config = ConfigDict(extra="allow")

    type: str
    title: str
    status: int
    detail: str | None = None
    instance: str | None = None
    code: str
    request_id: str | None = None


class AppError(Exception):
    """Tüm alan (domain) hatalarının tabanı."""

    status_code: int = 400
    code: str = "bad_request"
    title: str = "Geçersiz istek"

    def __init__(
        self,
        detail: str | None = None,
        *,
        code: str | None = None,
        extra: dict[str, Any] | None = None,
        headers: dict[str, str] | None = None,
    ) -> None:
        self.detail = detail or self.title
        if code:
            self.code = code
        self.extra = extra or {}
        self.headers = headers or {}
        super().__init__(self.detail)


class AuthenticationError(AppError):
    status_code = 401
    code = "authentication_required"
    title = "Kimlik doğrulaması gerekli"

    def __init__(self, detail: str | None = None, **kwargs: Any) -> None:
        headers = kwargs.pop("headers", None) or {}
        headers.setdefault("WWW-Authenticate", 'Cookie realm="oltvia"')
        super().__init__(detail, headers=headers, **kwargs)


class TokenExpiredError(AuthenticationError):
    code = "token_expired"
    title = "Oturum süresi doldu"


class PermissionDeniedError(AppError):
    status_code = 403
    code = "permission_denied"
    title = "Bu işlem için yetkiniz yok"


class TenantResolutionError(AppError):
    status_code = 403
    code = "tenant_resolution_failed"
    title = "Okul (tenant) bağlamı doğrulanamadı"


class NotFoundError(AppError):
    status_code = 404
    code = "not_found"
    title = "Kaynak bulunamadı"


class ConflictError(AppError):
    status_code = 409
    code = "conflict"
    title = "Kaynak çakışması"


class DomainValidationError(AppError):
    status_code = 422
    code = "validation_error"
    title = "Doğrulama hatası"


class RateLimitExceededError(AppError):
    status_code = 429
    code = "rate_limit_exceeded"
    title = "Çok fazla istek"

    def __init__(self, retry_after: int, detail: str | None = None) -> None:
        super().__init__(
            detail or "İstek limiti aşıldı. Lütfen daha sonra tekrar deneyin.",
            extra={"retry_after": retry_after},
            headers={"Retry-After": str(max(1, retry_after))},
        )


class ServiceUnavailableError(AppError):
    status_code = 503
    code = "service_unavailable"
    title = "Servis geçici olarak kullanılamıyor"


# ---------------------------------------------------------------------- Yanıt üretimi
def _request_id(request: Request) -> str | None:
    from app.core.context import current_request_id

    return getattr(request.state, "request_id", None) or current_request_id.get()


def problem_response(
    request: Request,
    *,
    status: int,
    code: str,
    title: str,
    detail: str | None = None,
    headers: dict[str, str] | None = None,
    extra: dict[str, Any] | None = None,
) -> JSONResponse:
    problem = ProblemDetail(
        type=f"{PROBLEM_TYPE_BASE}{code}",
        title=title,
        status=status,
        detail=detail,
        instance=request.url.path,
        code=code,
        request_id=_request_id(request),
        **(extra or {}),
    )
    return JSONResponse(
        status_code=status,
        content=jsonable_encoder(problem.model_dump(exclude_none=True)),
        media_type=PROBLEM_JSON,
        headers=headers,
    )


_HTTP_STATUS_CODES: dict[int, tuple[str, str]] = {
    400: ("bad_request", "Geçersiz istek"),
    401: ("authentication_required", "Kimlik doğrulaması gerekli"),
    403: ("permission_denied", "Bu işlem için yetkiniz yok"),
    404: ("not_found", "Kaynak bulunamadı"),
    405: ("method_not_allowed", "Yönteme izin verilmiyor"),
    409: ("conflict", "Kaynak çakışması"),
    413: ("payload_too_large", "İstek gövdesi çok büyük"),
    415: ("unsupported_media_type", "Desteklenmeyen içerik türü"),
    422: ("validation_error", "Doğrulama hatası"),
    429: ("rate_limit_exceeded", "Çok fazla istek"),
}


# ---------------------------------------------------------------------- Handler'lar
async def _app_error_handler(request: Request, exc: AppError) -> JSONResponse:
    if exc.status_code >= 500:
        logger.error("app_error code=%s detail=%s", exc.code, exc.detail)
    return problem_response(
        request,
        status=exc.status_code,
        code=exc.code,
        title=exc.title,
        detail=exc.detail,
        headers=exc.headers,
        extra=exc.extra,
    )


async def _validation_error_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    errors = [
        {
            "loc": [str(part) for part in err.get("loc", ())],
            "msg": err.get("msg", ""),
            "type": err.get("type", ""),
        }
        for err in exc.errors()
    ]
    return problem_response(
        request,
        status=422,
        code="validation_error",
        title="Doğrulama hatası",
        detail="İstek verisi doğrulanamadı.",
        extra={"errors": errors},
    )


async def _http_exception_handler(request: Request, exc: StarletteHTTPException) -> JSONResponse:
    code, title = _HTTP_STATUS_CODES.get(exc.status_code, ("http_error", "HTTP hatası"))
    detail = exc.detail if isinstance(exc.detail, str) else title
    return problem_response(
        request,
        status=exc.status_code,
        code=code,
        title=title,
        detail=detail,
        headers=getattr(exc, "headers", None),
    )


async def _integrity_error_handler(request: Request, exc: IntegrityError) -> JSONResponse:
    # Ham constraint/SQL mesajı istemciye dönmez; yalnızca loglanır.
    logger.warning("integrity_error request_id=%s orig=%s", _request_id(request), exc.orig)
    return problem_response(
        request,
        status=409,
        code="conflict",
        title="Kaynak çakışması",
        detail="Kayıt mevcut bir kayıtla çakışıyor veya bütünlük kuralını ihlal ediyor.",
    )


async def _dbapi_error_handler(request: Request, exc: DBAPIError) -> JSONResponse:
    orig = str(getattr(exc, "orig", exc))
    # RLS WITH CHECK ihlali: başka tenant'a yazma girişimi.
    if "row-level security" in orig.lower():
        logger.warning("rls_violation request_id=%s", _request_id(request))
        return problem_response(
            request,
            status=403,
            code="tenant_isolation_violation",
            title="Bu işlem için yetkiniz yok",
            detail="Kayıt, mevcut okul bağlamı dışında değiştirilemez.",
        )
    logger.exception("database_error request_id=%s", _request_id(request))
    return problem_response(
        request,
        status=503,
        code="database_unavailable",
        title="Servis geçici olarak kullanılamıyor",
        detail="Veritabanı işlemi tamamlanamadı.",
    )


async def _unhandled_error_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.exception("unhandled_error request_id=%s", _request_id(request))
    return problem_response(
        request,
        status=500,
        code="internal_error",
        title="Beklenmeyen bir hata oluştu",
        detail="İsteğiniz işlenirken bir hata oluştu.",
    )


def register_exception_handlers(app: FastAPI) -> None:
    app.add_exception_handler(AppError, _app_error_handler)  # type: ignore[arg-type]
    app.add_exception_handler(RequestValidationError, _validation_error_handler)  # type: ignore[arg-type]
    app.add_exception_handler(StarletteHTTPException, _http_exception_handler)  # type: ignore[arg-type]
    app.add_exception_handler(IntegrityError, _integrity_error_handler)  # type: ignore[arg-type]
    app.add_exception_handler(DBAPIError, _dbapi_error_handler)  # type: ignore[arg-type]
    app.add_exception_handler(Exception, _unhandled_error_handler)
