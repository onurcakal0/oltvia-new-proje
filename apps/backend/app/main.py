"""
OLTVIA — Kurumsal Çok Kiracılı Modular Monolith Backend Uygulaması.

FastAPI 0.100+ (async/await)
PostgreSQL 15+ Tek Şema + tenant_id + Row-Level Security (RLS)
Redis 7 Token Blacklist, Rate Limiting & WebSocket Stream
"""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from typing import AsyncIterator
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import dispose_engine, verify_database_posture
from app.core.exceptions import register_exception_handlers
from app.core.middleware import TenantContextMiddleware
from app.core.redis import close_redis, init_redis
from app.modules.auth.router import router as auth_router
from app.modules.chat.router import router as chat_router
from app.modules.messaging.router import router as messaging_router
from app.modules.parent.router import router as parent_router
from app.modules.progress.router import router as progress_router
from app.modules.tasks.router import router as tasks_router
from app.modules.yks.router import router as yks_router
from app.modules.reports.router import router as reports_router
from app.modules.school_admin.router import router as school_admin_router
from app.modules.state_sync.router import router as state_sync_router
from app.modules.student.router import router as student_router
from app.modules.superadmin.router import router as superadmin_router
from app.modules.teacher.router import router as teacher_router


logger = logging.getLogger("oltvia.startup")


async def _seed_demo_if_empty() -> None:
    """
    Kullanıcı tablosu boşsa demo veriyi kurar (yalnızca geliştirme/test).

    Var olan bir veritabanına dokunmaz: tek bir kullanıcı bile varsa atlanır.
    Seed başarısız olursa uygulama yine de açılır; nedeni loglanır.
    """
    if settings.is_production:
        return

    from sqlalchemy import func, select

    from app.core.database import tenant_session
    from app.models.user import User

    try:
        from app.seeds.demo_seed import (
            ensure_demo_accounts,
            print_credentials,
            seed_demo_data,
        )

        from app.models.exam_records import TrialExam

        async with tenant_session(tenant_id=None) as db:
            was_empty = not await db.scalar(select(func.count(User.id)))
            if was_empty:
                print("[OLTVIA] Veritabanı boş — demo verisi kuruluyor...")

            # seed_demo_data idempotent'tir: var olan kaydı çoğaltmaz, yalnızca
            # eksikleri tamamlar. Her açılışta çalıştırmanın sebebi, eksik
            # kurulumun da düzelmesi: veritabanında başka bir kullanıcı varsa
            # seed eskiden tamamen atlanıyor, demo okulları ve hesapları hiç
            # oluşmuyordu. Ekip bu yüzden farklı giriş bilgileriyle çalışıyordu.
            result = await seed_demo_data(db, verbose=was_empty)
            changed = result.get("account_changes") or []

            # Okullar eksikse yukarıdaki çağrı zaten kurar; bu ikinci geçiş,
            # yalnızca hesap/parola sapmalarını yakalamak için.
            changed += await ensure_demo_accounts(db, verbose=True)

        # Sınav/deneme verisi yoksa kurulur (kendi oturumunu açar).
        async with tenant_session(tenant_id=None) as db:
            has_trials = await db.scalar(select(func.count(TrialExam.id)))
        if not has_trials:
            from app.seeds.exam_seed import seed_exam_data

            await seed_exam_data()

        if was_empty or changed:
            print_credentials()
    except Exception as exc:  # noqa: BLE001 — seed hatası uygulamayı düşürmemeli
        logger.warning("Demo verisi kurulamadı: %s", exc)
        print(f"[OLTVIA] UYARI: Demo verisi kurulamadı ({exc}). "
              f"Elle kurmak için: python -m app.seeds.demo_seed")


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    # ------------------------------------------------------------------ Başlangıç
    print(f"[OLTVIA] Sistem '{settings.ENVIRONMENT}' ortamında başlatılıyor...")

    # 1. Veritabanı
    db_url_str = settings.DATABASE_URL.get_secret_value()
    if "sqlite" in db_url_str:
        print("[OLTVIA] SQLite yerel geliştirme veritabanı aktif.")
        from app.core.database import engine
        from app.models.base import Base
        import app.models  # Modelleri yükle
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)

        # Depoyu yeni klonlayanda oltvia.db yoktur (.gitignore'da), yani tablolar
        # boş oluşur ve hiç kimse giriş yapamaz. Bu yüzden geliştirme ortamında
        # kullanıcı tablosu boşsa demo veri otomatik kurulur; böylece ekipteki
        # herkes aynı hesaplarla aynı veriyi görür.
        await _seed_demo_if_empty()
    else:
        print("[OLTVIA] Multi-Tenant Tek Şema + PostgreSQL RLS aktif.")
        # Uygulama rolünün RLS'i atlatamadığını doğrula (üretimde ihlalde başlatma durur).
        posture = await verify_database_posture()
        print(f"[OLTVIA] Veritabanı rol denetimi: {posture}")

    # 2. Redis — token iptali, refresh rotation ve rate limit buna bağlıdır.
    #    Üretimde bağlanamazsa başlatma DURUR: bu mekanizmaların sessizce
    #    devre dışı kalması kabul edilemez (eski davranış buydu).
    try:
        await init_redis()
        print("[OLTVIA] Redis bağlantısı kuruldu (token blacklist + rate limit aktif).")
    except Exception as exc:
        if settings.is_production:
            raise RuntimeError(
                f"Redis'e bağlanılamadı; üretimde token iptali ve rate limit zorunludur: {exc}"
            ) from exc
        logger.warning(
            "Redis'e bağlanılamadı (%s). Yerel geliştirme modunda devam ediliyor: "
            "token blacklist, refresh rotation ve rate limit DEVRE DIŞI.",
            exc,
        )
        print("[OLTVIA] UYARI: Redis yok — token iptali ve rate limit devre dışı (yalnızca geliştirme).")

    yield

    # ------------------------------------------------------------------ Kapanış
    print("[OLTVIA] Sistem kapatılıyor...")
    await close_redis()
    await dispose_engine()


app = FastAPI(
    title="OLTVIA Education Ecosystem API",
    description="Üretim Standardında Çok Kiracılı (Multi-Tenant) B2B Eğitim Ekosistemi Backend'i",
    version="2.0.0",
    docs_url="/docs" if settings.ENVIRONMENT != "production" else None,
    redoc_url="/redoc" if settings.ENVIRONMENT != "production" else None,
    openapi_url="/openapi.json" if settings.ENVIRONMENT != "production" else None,
    lifespan=lifespan,
)

# 1. İstisna Yöneticileri (RFC 7807 Problem Details)
register_exception_handlers(app)

# 2. CORS Yapılandırması
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=settings.COOKIE_SECURE or True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["X-Request-ID", "Content-Disposition"],
)

# 3. Tenant ve Güvenlik Middleware'i
app.add_middleware(TenantContextMiddleware)

# 4. Modül Router'ları (/api/v1 ve frontend geriye dönük uyumluluk alias'ları)
API_V1_PREFIX = "/api/v1"
app.include_router(auth_router, prefix=API_V1_PREFIX)
app.include_router(superadmin_router, prefix=API_V1_PREFIX)
app.include_router(school_admin_router, prefix=API_V1_PREFIX)
app.include_router(student_router, prefix=API_V1_PREFIX)
app.include_router(teacher_router, prefix=API_V1_PREFIX)
app.include_router(parent_router, prefix=API_V1_PREFIX)
app.include_router(chat_router, prefix=API_V1_PREFIX)
app.include_router(messaging_router, prefix=API_V1_PREFIX)
app.include_router(state_sync_router, prefix=API_V1_PREFIX)
app.include_router(progress_router, prefix=API_V1_PREFIX)
app.include_router(tasks_router, prefix=API_V1_PREFIX)
app.include_router(yks_router, prefix=API_V1_PREFIX)
app.include_router(reports_router, prefix=API_V1_PREFIX)

# Frontend doğrudan /api/... çağıran rotalar için alias bağlamaları:
app.include_router(superadmin_router, prefix="/api")
app.include_router(school_admin_router, prefix="/api")
app.include_router(student_router, prefix="/api")
app.include_router(auth_router, prefix="/api")
app.include_router(teacher_router, prefix="/api")
app.include_router(parent_router, prefix="/api")
app.include_router(progress_router, prefix="/api")
app.include_router(tasks_router, prefix="/api")
app.include_router(yks_router, prefix="/api")
app.include_router(reports_router, prefix="/api")


@app.get("/health", tags=["Health"])
async def health_check() -> dict[str, str]:
    return {
        "status": "healthy",
        "platform": "OLTVIA Modular Monolith",
        "version": "2.0.0",
        "environment": settings.ENVIRONMENT,
    }
