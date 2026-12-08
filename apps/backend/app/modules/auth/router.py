"""
OLTVIA — Kimlik Doğrulama ve Oturum Yönetimi Router'ı (Auth Router).

* Çok Kiracılı Giriş: Kurum kodu / Subdomain üzerinden izole kimlik doğrulama.
* HttpOnly + Secure + SameSite=Strict Cookie akışı.
* PyJWT Rotation + Replay / Reuse Attack Koruması.
* Redis Token Kara Listesi (Blacklist) ve Aile Tabanlı Oturum Sonlandırma.
"""

from __future__ import annotations

import uuid
from typing import Any
from fastapi import APIRouter, Cookie, Depends, Request, Response, status
from pydantic import BaseModel, Field
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.context import get_current_tenant_id, get_current_user_id, is_superadmin
from app.core.database import get_db
from app.core.exceptions import AuthenticationError, NotFoundError, TenantResolutionError
from app.core.permissions import require_authenticated
from app.core.redis import (
    blacklist_token,
    is_token_blacklisted,
    rate_limit,
    record_refresh_token,
    revoke_session_family,
    validate_refresh_token,
)
from app.core.security import (
    TokenType,
    attach_auth_cookies,
    clear_auth_cookies,
    decode_token,
    issue_token_pair,
    verify_password,
)
from app.models.tenant import Tenant
from app.models.user import StudentProfile, User
from app.modules.state_sync.service import ProfileStateSyncService
from app.services.shared_settings import SharedSettingsService

router = APIRouter(prefix="/auth", tags=["Authentication"])


class LoginRequest(BaseModel):
    login_id: str | None = Field(default=None, description="E-posta, kullanıcı adı veya öğrenci numarası")
    identifier: str | None = Field(default=None, description="Frontend giriş alanı (identifier)")
    role: str | None = Field(default=None, description="Öğrenci, öğretmen, veli, idare")
    password: str = Field(min_length=1, max_length=128)
    school_code: str | None = Field(default=None, description="Kurum kodu (Örn: ATATURK-01)")

    @property
    def target_identifier(self) -> str:
        val = self.identifier or self.login_id or ""
        return val.strip()


class AuthUserResponse(BaseModel):
    id: uuid.UUID
    email: str | None = None
    username: str | None = None
    full_name: str
    role: str
    tenant_id: uuid.UUID | None = None
    tenant_name: str | None = None
    tenant_code: str | None = None
    access_token: str | None = None
    token_type: str = "bearer"
    user: dict[str, Any] | None = None
    permissions: list[str] = []
    auto_save_state: dict[str, Any] | None = None


@router.post(
    "/login",
    summary="Güvenli Çok Kiracılı Giriş Yap",
    status_code=status.HTTP_200_OK,
    # Kaba kuvvet (brute-force) koruması: IP başına dakikada N deneme.
    dependencies=[
        Depends(
            rate_limit(
                "login",
                limit=settings.RATE_LIMIT_LOGIN_PER_MINUTE,
                window_seconds=60,
                scope="ip",
            )
        )
    ],
)
async def login(
    req: LoginRequest,
    response: Response,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> AuthUserResponse:
    # 1. Tenant Kimliğini Çözümle
    tenant_id = get_current_tenant_id()
    tenant_subdomain: str | None = None
    tenant_name: str | None = None

    if req.school_code:
        sc = req.school_code.strip()
        t_stmt = select(Tenant).where(
            or_(func.upper(Tenant.code) == sc.upper(), func.lower(Tenant.subdomain) == sc.lower()),
            Tenant.is_active.is_(True),
            Tenant.is_deleted.is_(False),
        )
        t_res = await db.execute(t_stmt)
        tenant_obj = t_res.scalars().first()
        if not tenant_obj:
            raise TenantResolutionError("Belirtilen kurum kodu ile eşleşen aktif okul bulunamadı.")
        tenant_id = tenant_obj.id
        tenant_subdomain = tenant_obj.subdomain
        tenant_name = tenant_obj.name
    elif tenant_id:
        t_stmt = select(Tenant).where(Tenant.id == tenant_id, Tenant.is_active.is_(True), Tenant.is_deleted.is_(False))
        t_res = await db.execute(t_stmt)
        tenant_obj = t_res.scalars().first()
        if tenant_obj:
            tenant_subdomain = tenant_obj.subdomain
            tenant_name = tenant_obj.name

    # 2. Kullanıcıyı Ara
    ident = req.target_identifier
    if not ident:
        raise AuthenticationError("Lütfen kullanıcı kimlik bilginizi (E-posta, kullanıcı adı veya numara) giriniz.")

    # Önce genel süper yönetici kontrolü
    user: User | None = None
    if not tenant_id:
        su_stmt = select(User).where(
            User.role == "superadmin",
            User.is_active.is_(True),
            User.is_deleted.is_(False),
            or_(User.email == ident, User.username == ident),
        )
        su_res = await db.execute(su_stmt)
        user = su_res.scalars().first()

    # Okul kullanıcısı kontrolü
    if not user:
        if not tenant_id:
            raise TenantResolutionError("Giriş yapabilmek için lütfen okul kodunu belirtin veya okul alt alan adını kullanın.")

        user_query = select(User).where(
            User.tenant_id == tenant_id,
            User.is_active.is_(True),
            User.is_deleted.is_(False),
            or_(
                func.lower(User.email) == ident.strip().lower(),
                func.lower(User.username) == ident.strip().lower(),
            ),
        )
        user_res = await db.execute(user_query)
        user = user_res.scalars().first()

        # Eğer e-posta/kullanıcı adı ile bulunamadıysa, öğrenci numarası veya telefon ile ara
        if not user:
            sp_query = select(StudentProfile).join(User).where(
                StudentProfile.tenant_id == tenant_id,
                StudentProfile.student_number == ident,
                User.is_active.is_(True),
                User.is_deleted.is_(False),
            )
            sp_res = await db.execute(sp_query)
            sp = sp_res.scalars().first()
            if sp:
                user = sp.user
            else:
                # Telefon ile arama (Veli için)
                u_phone_stmt = select(User).where(
                    User.tenant_id == tenant_id,
                    User.phone_number == ident,
                    User.is_active.is_(True),
                    User.is_deleted.is_(False),
                )
                u_phone_res = await db.execute(u_phone_stmt)
                user = u_phone_res.scalars().first()

    if not user or not verify_password(req.password, user.hashed_password):
        raise AuthenticationError("Geçersiz kimlik bilgileri veya şifre.")

    # 3. Token Çifti Üret
    token_pair = issue_token_pair(
        user_id=user.id,
        tenant_id=user.tenant_id,
        role=user.role,
        tenant_subdomain=tenant_subdomain,
    )

    # 4. Redis Refresh Family Kaydı
    await record_refresh_token(
        session_id=token_pair.refresh.session_id,
        jti=token_pair.refresh.jti,
        user_id=user.id,
        lifetime_seconds=token_pair.refresh.max_age,
    )

    # 5. HttpOnly Güvenli Çerezleri Ata
    attach_auth_cookies(response, token_pair)

    # 6. İzinleri ve Durumu Getir
    settings_service = SharedSettingsService(db)
    perms = await settings_service.get_role_permissions(user.role)

    state_service = ProfileStateSyncService(db)
    auto_state = await state_service.get_state(user.id)

    user_dict = {
        "id": str(user.id),
        "email": user.email,
        "username": user.username,
        "full_name": user.full_name,
        "role": user.role,
        "tenant_id": str(user.tenant_id) if user.tenant_id else None,
        "tenant_name": tenant_name,
        "tenant_code": req.school_code,
    }

    return AuthUserResponse(
        id=user.id,
        email=user.email,
        username=user.username,
        full_name=user.full_name,
        role=user.role,
        tenant_id=user.tenant_id,
        tenant_name=tenant_name,
        tenant_code=req.school_code,
        access_token=token_pair.access.token,
        token_type="bearer",
        user=user_dict,
        permissions=sorted(list(perms)),
        auto_save_state=auto_state,
    )


@router.post(
    "/refresh",
    summary="Oturum Yenileme (Token Rotation & Replay Koruması)",
    dependencies=[
        Depends(rate_limit("refresh", limit=30, window_seconds=60, scope="ip"))
    ],
)
async def refresh_session(
    response: Response,
    refresh_token: str | None = Cookie(None, alias=settings.REFRESH_COOKIE_NAME),
    db: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    if not refresh_token:
        raise AuthenticationError("Yenileme çerezi (refresh token) bulunamadı.")

    payload = decode_token(refresh_token, expected_type=TokenType.REFRESH)

    # Replay Attack / Reuse Doğrulaması
    is_valid = await validate_refresh_token(
        session_id=payload.sid,
        jti=payload.jti,
    )
    if not is_valid:
        # Aile tehlikede: Aileyi derhal feshet ve çerezleri temizle!
        await revoke_session_family(payload.sid)
        clear_auth_cookies(response)
        raise AuthenticationError("Yenileme jetonu yeniden kullanım (replay) şüphesi! Oturum güvenlik nedeniyle kapatıldı.")

    # Yeni token çifti üret (Rotation)
    new_token_pair = issue_token_pair(
        user_id=payload.user_id,
        tenant_id=payload.tenant_id,
        role=payload.role,
        tenant_subdomain=payload.tsub,
        session_id=payload.sid,
    )

    # Yeni JTI'ı aileye kaydet
    await record_refresh_token(
        session_id=payload.sid,
        jti=new_token_pair.refresh.jti,
        user_id=payload.user_id,
        lifetime_seconds=new_token_pair.refresh.max_age,
    )

    # Çerezleri güncelle
    attach_auth_cookies(response, new_token_pair)
    return {"status": "success", "message": "Oturum başarıyla yenilendi."}


@router.post("/logout", summary="Güvenli Çıkış Yap (Token Blacklist & Session Revoke)")
async def logout(
    request: Request,
    response: Response,
    access_token: str | None = Cookie(None, alias=settings.ACCESS_COOKIE_NAME),
    refresh_token: str | None = Cookie(None, alias=settings.REFRESH_COOKIE_NAME),
) -> dict[str, str]:
    # Token çerezde olmayabilir: istemci Authorization: Bearer başlığı da kullanabilir.
    # (Bu başlık okunmadığı için logout, Bearer kullanan istemcilerde hiçbir şeyi
    #  iptal etmiyordu.)
    if not access_token:
        auth_header = request.headers.get("authorization")
        if auth_header and auth_header.lower().startswith("bearer "):
            access_token = auth_header[7:].strip()

    # 1. Access Token'ı kara listeye al + oturum ailesini feshet.
    #    Geçersiz/süresi dolmuş token sessizce atlanır, ancak iptal servisinin
    #    kendisi başarısız olursa hata YUTULMAZ (aksi halde "çıkış yapıldı" yanıtı
    #    verilirken token geçerli kalmaya devam eder).
    if access_token:
        payload = None
        try:
            payload = decode_token(access_token, expected_type=TokenType.ACCESS)
        except AuthenticationError:
            payload = None
        if payload is not None:
            await blacklist_token(jti=payload.jti, remaining_seconds=payload.remaining_seconds)
            await revoke_session_family(payload.sid, payload.user_id)

    if refresh_token:
        ref_payload = None
        try:
            ref_payload = decode_token(refresh_token, expected_type=TokenType.REFRESH)
        except AuthenticationError:
            ref_payload = None
        if ref_payload is not None:
            await revoke_session_family(ref_payload.sid, ref_payload.user_id)

    # 2. Çerezleri sil
    clear_auth_cookies(response)
    return {"status": "success", "message": "Oturum başarıyla sonlandırıldı."}


@router.get("/me", summary="Aktif Kullanıcı Bilgisi ve İzinleri", dependencies=[Depends(require_authenticated)])
async def get_current_user_profile(
    db: AsyncSession = Depends(get_db),
) -> AuthUserResponse:
    user_id = get_current_user_id()
    if not user_id:
        raise NotFoundError("Kullanıcı bulunamadı.")

    stmt = select(User).where(User.id == user_id, User.is_deleted.is_(False))
    res = await db.execute(stmt)
    user = res.scalars().first()
    if not user:
        raise NotFoundError("Kullanıcı kaydı bulunamadı.")

    tenant_name: str | None = None
    tenant_code: str | None = None
    if user.tenant_id:
        t_stmt = select(Tenant.name, Tenant.code).where(Tenant.id == user.tenant_id)
        t_res = await db.execute(t_stmt)
        row = t_res.first()
        if row:
            tenant_name, tenant_code = row

    settings_service = SharedSettingsService(db)
    perms = await settings_service.get_role_permissions(user.role)

    state_service = ProfileStateSyncService(db)
    auto_state = await state_service.get_state(user.id)

    user_dict = {
        "id": str(user.id),
        "email": user.email,
        "username": user.username,
        "full_name": user.full_name,
        "role": user.role,
        "tenant_id": str(user.tenant_id) if user.tenant_id else None,
        "tenant_name": tenant_name,
        "tenant_code": tenant_code,
    }

    return AuthUserResponse(
        id=user.id,
        email=user.email,
        username=user.username,
        full_name=user.full_name,
        role=user.role,
        tenant_id=user.tenant_id,
        tenant_name=tenant_name,
        tenant_code=tenant_code,
        # /me bir oturum acma uc noktasi degildir: yeni token uretmez ve dondurmez.
        access_token=None,
        token_type="bearer",
        user=user_dict,
        permissions=sorted(list(perms)),
        auto_save_state=auto_state,
    )
