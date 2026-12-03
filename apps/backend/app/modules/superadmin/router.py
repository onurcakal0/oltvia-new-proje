"""
OLTVIA — Süper Yönetici Modülü Router'ı (Superadmin Router).

Sistem genelinde tüm okulları/kiracıları ve lisansları yönetir.
Yalnızca 'superadmin' rolü tarafından erişilebilir.
"""

from __future__ import annotations

import uuid
from typing import Any
from fastapi import APIRouter, Depends, Query, status
from pydantic import BaseModel, Field, model_validator
from sqlalchemy import func, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.exceptions import NotFoundError
from app.core.config import settings
from app.core.permissions import require_roles
from app.core.redis import rate_limit
from app.core.security import hash_password
from app.models.audit import ActivityAuditLog
from app.models.tenant import Tenant
from app.models.user import User

router = APIRouter(
    prefix="/superadmin",
    tags=["Superadmin"],
)


class TenantCreateRequest(BaseModel):
    name: str | None = None
    code: str | None = None
    subdomain: str | None = None
    domain: str | None = Field(default=None, max_length=255)
    license_type: str = Field(default="ozel_okul")  # ozel_okul, dershane, devlet_okulu
    max_students: int = Field(default=500, ge=10)
    admin_email: str | None = None
    admin_password: str | None = None
    admin_name: str | None = None

    # Frontend geriye dönük uyumluluk alanları
    school_name: str | None = None
    school_code: str | None = None
    initial_admin_password: str | None = None

    @model_validator(mode="before")
    @classmethod
    def populate_aliases(cls, data: Any) -> Any:
        if isinstance(data, dict):
            if not data.get("name") and data.get("school_name"):
                data["name"] = data["school_name"]
            if not data.get("code") and data.get("school_code"):
                data["code"] = data["school_code"]
            if not data.get("subdomain"):
                data["subdomain"] = (data.get("code") or data.get("school_code") or "okul").lower()
            if not data.get("admin_password") and data.get("initial_admin_password"):
                data["admin_password"] = data["initial_admin_password"]
        return data


class TenantResponse(BaseModel):
    id: uuid.UUID
    name: str
    code: str
    subdomain: str
    domain: str | None
    license_type: str
    max_students: int
    is_active: bool
    student_count: int = 0


@router.get("/tenants", summary="Tüm Okulları ve Lisansları Listele", dependencies=[Depends(require_roles("superadmin"))])
async def list_tenants(
    db: AsyncSession = Depends(get_db),
) -> list[TenantResponse]:
    stmt = select(Tenant).where(Tenant.is_deleted.is_(False)).order_by(Tenant.name)
    res = await db.execute(stmt)
    tenants = res.scalars().all()

    items: list[TenantResponse] = []
    for t in tenants:
        count_stmt = select(func.count(User.id)).where(
            User.tenant_id == t.id,
            User.role == "student",
            User.is_deleted.is_(False),
        )
        count_res = await db.execute(count_stmt)
        s_count = count_res.scalar() or 0

        items.append(
            TenantResponse(
                id=t.id,
                name=t.name,
                code=t.code,
                subdomain=t.subdomain,
                domain=t.domain,
                license_type=t.license_type,
                max_students=t.max_students,
                is_active=t.is_active,
                student_count=s_count,
            )
        )
    return items


@router.post("/tenants", summary="Yeni Okul (Tenant) Kurulumu Yap", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_roles("superadmin"))])
async def create_tenant(
    req: TenantCreateRequest,
    db: AsyncSession = Depends(get_db),
) -> TenantResponse:
    tenant = Tenant(
        name=req.name,
        code=req.code.upper(),
        subdomain=req.subdomain.lower(),
        domain=req.domain.lower() if req.domain else None,
        license_type=req.license_type,
        max_students=req.max_students,
        is_active=True,
    )
    db.add(tenant)
    await db.flush()

    # İsteğe bağlı ilk okul yöneticisi kullanıcısı oluştur
    if req.admin_email and req.admin_password:
        admin_user = User(
            tenant_id=tenant.id,
            role="school_admin",
            email=req.admin_email,
            username=req.admin_email.split("@")[0],
            hashed_password=hash_password(req.admin_password),
            full_name=req.admin_name or f"{req.name} Müdürü",
            is_active=True,
            is_verified=True,
        )
        db.add(admin_user)

    await db.commit()
    return TenantResponse(
        id=tenant.id,
        name=tenant.name,
        code=tenant.code,
        subdomain=tenant.subdomain,
        domain=tenant.domain,
        license_type=tenant.license_type,
        max_students=tenant.max_students,
        is_active=tenant.is_active,
        student_count=0,
    )


@router.patch("/tenants/{tenant_id}", summary="Okul Lisans / Durum Güncelle", dependencies=[Depends(require_roles("superadmin"))])
async def update_tenant(
    tenant_id: uuid.UUID,
    is_active: bool | None = None,
    max_students: int | None = None,
    license_type: str | None = None,
    db: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    stmt = select(Tenant).where(Tenant.id == tenant_id, Tenant.is_deleted.is_(False))
    res = await db.execute(stmt)
    tenant = res.scalars().first()
    if not tenant:
        raise NotFoundError("Okul bulunamadı.")

    if is_active is not None:
        tenant.is_active = is_active
    if max_students is not None:
        tenant.max_students = max_students
    if license_type is not None:
        tenant.license_type = license_type

    await db.commit()
    return {"status": "success", "message": "Okul ayarları güncellendi."}


@router.get("/audit-logs", summary="Sistem Genel Denetim Günlüğü", dependencies=[Depends(require_roles("superadmin"))])
async def get_audit_logs(
    limit: int = Query(default=50, le=100),
    db: AsyncSession = Depends(get_db),
) -> list[dict[str, Any]]:
    stmt = select(ActivityAuditLog).order_by(ActivityAuditLog.created_at.desc()).limit(limit)
    res = await db.execute(stmt)
    logs = res.scalars().all()
    return [
        {
            "id": str(log.id),
            "tenant_id": str(log.tenant_id) if log.tenant_id else None,
            "user_id": str(log.user_id) if log.user_id else None,
            "action": log.action,
            "resource": log.resource,
            "resource_id": log.resource_id,
            "client_ip": log.client_ip,
            "status_code": log.status_code,
            "created_at": log.created_at.isoformat(),
        }
        for log in logs
    ]


# ---------------------------------------------------------------------- Frontend Adaptör Uç Noktaları (/schools)
class SuperadminLoginRequest(BaseModel):
    username: str
    password: str


@router.post(
    "/login",
    summary="Süper Yönetici Girişi",
    # Kaba kuvvet koruması: IP başına dakikada N deneme.
    dependencies=[
        Depends(
            rate_limit(
                "superadmin_login",
                limit=settings.RATE_LIMIT_LOGIN_PER_MINUTE,
                window_seconds=60,
                scope="ip",
            )
        )
    ],
)
async def superadmin_login(
    req: SuperadminLoginRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    from app.core.exceptions import AuthenticationError
    from app.core.security import issue_token_pair, verify_password

    stmt = select(User).where(
        User.role == "superadmin",
        User.is_active.is_(True),
        User.is_deleted.is_(False),
        or_(User.username == req.username, User.email == req.username),
    )
    res = await db.execute(stmt)
    user = res.scalars().first()

    # Kimlik bilgileri yalnızca veritabanındaki gerçek superadmin kaydına karşı doğrulanır.
    # (Eskiden burada admin/admin123 sabit arka kapısı vardı ve kaydı olmayan bir kullanıcıya
    #  rastgele UUID ile superadmin token'ı veriyordu — kaldırıldı.)
    if not user or not verify_password(req.password, user.hashed_password):
        raise AuthenticationError("Geçersiz süper yönetici kullanıcı adı veya şifre.")

    uid = user.id
    token_pair = issue_token_pair(user_id=uid, tenant_id=None, role="superadmin", tenant_subdomain=None)

    return {
        "status": "success",
        "access_token": token_pair.access.token,
        "token_type": "bearer",
        "user": {
            "id": str(uid),
            "username": req.username,
            "role": "superadmin",
        },
    }


@router.get("/schools", summary="Okul Listesi (Frontend /schools uyumlu)", dependencies=[Depends(require_roles("superadmin"))])
async def list_schools_adapter(
    db: AsyncSession = Depends(get_db),
) -> list[dict[str, Any]]:
    stmt = select(Tenant).where(Tenant.is_deleted.is_(False)).order_by(Tenant.name)
    res = await db.execute(stmt)
    tenants = res.scalars().all()

    items = []
    for t in tenants:
        count_stmt = select(func.count(User.id)).where(
            User.tenant_id == t.id,
            User.role == "student",
            User.is_deleted.is_(False),
        )
        count_res = await db.execute(count_stmt)
        s_count = count_res.scalar() or 0

        items.append({
            "id": str(t.id),
            "name": t.name,
            "code": t.code,
            "subdomain": t.subdomain,
            "domain": t.domain,
            "school_name": t.name,
            "school_code": t.code,
            "schema_name": t.subdomain or f"schema_{t.code.lower()}",
            "license_type": t.license_type,
            "max_students": t.max_students,
            "is_active": t.is_active,
            "student_count": s_count,
            "created_at": t.created_at.isoformat(),
        })
    return items


@router.post("/schools", summary="Okul Ekle (Frontend /schools uyumlu)", dependencies=[Depends(require_roles("superadmin"))])
async def create_school_adapter(
    req: TenantCreateRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    tenant_resp = await create_tenant(req, db)
    return {
        "id": str(tenant_resp.id),
        "name": tenant_resp.name,
        "code": tenant_resp.code,
        "subdomain": tenant_resp.subdomain,
        "domain": tenant_resp.domain,
        "school_name": tenant_resp.name,
        "school_code": tenant_resp.code,
        "schema_name": tenant_resp.subdomain or f"schema_{tenant_resp.code.lower()}",
        "is_active": tenant_resp.is_active,
    }


@router.patch("/schools/{school_id}/toggle-status", summary="Okul Durumunu Değiştir (Aktif/Pasif)", dependencies=[Depends(require_roles("superadmin"))])
async def toggle_school_status(
    school_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    stmt = select(Tenant).where(Tenant.id == school_id, Tenant.is_deleted.is_(False))
    res = await db.execute(stmt)
    tenant = res.scalars().first()
    if not tenant:
        raise NotFoundError("Okul bulunamadı.")

    tenant.is_active = not tenant.is_active
    await db.commit()
    return {"status": "success", "is_active": tenant.is_active}


@router.delete("/schools/{school_id}", summary="Okulu Sil", dependencies=[Depends(require_roles("superadmin"))])
async def delete_school(
    school_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    stmt = select(Tenant).where(Tenant.id == school_id, Tenant.is_deleted.is_(False))
    res = await db.execute(stmt)
    tenant = res.scalars().first()
    if not tenant:
        raise NotFoundError("Okul bulunamadı.")

    tenant.mark_deleted()
    await db.commit()
    return {"status": "success", "message": f"{tenant.name} okulu başarıyla silindi."}
