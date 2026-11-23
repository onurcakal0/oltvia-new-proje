"""
OLTVIA — Kurumsal Çok Kiracılı Modular Monolith Backend Uygulaması.

FastAPI 0.100+ (async/await)
PostgreSQL 15+ Tek Şema + tenant_id + Row-Level Security (RLS)
Redis 7 Token Blacklist, Rate Limiting & WebSocket Stream
"""

from __future__ import annotations

from contextlib import asynccontextmanager
from typing import AsyncIterator
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.exceptions import register_exception_handlers
from app.core.middleware import TenantContextMiddleware
from app.modules.auth.router import router as auth_router
from app.modules.chat.router import router as chat_router
from app.modules.parent.router import router as parent_router
from app.modules.school_admin.router import router as school_admin_router
from app.modules.state_sync.router import router as state_sync_router
from app.modules.student.router import router as student_router
from app.modules.superadmin.router import router as superadmin_router
from app.modules.teacher.router import router as teacher_router


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    # Başlangıç kontrolleri
    print(f"[OLTVIA] Sistem '{settings.ENVIRONMENT}' ortamında başlatılıyor...")
    db_url_str = settings.DATABASE_URL.get_secret_value()
    if "sqlite" in db_url_str:
        print("[OLTVIA] SQLite yerel geliştirme veritabanı aktif.")
        from app.core.database import engine
        from app.models.base import Base
        import app.models  # Modelleri yükle
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
    else:
        print("[OLTVIA] Multi-Tenant Tek Şema + PostgreSQL RLS aktif.")
    yield
    print("[OLTVIA] Sistem kapatılıyor...")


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
app.include_router(state_sync_router, prefix=API_V1_PREFIX)

# Frontend doğrudan /api/... çağıran rotalar için alias bağlamaları:
app.include_router(superadmin_router, prefix="/api")
app.include_router(school_admin_router, prefix="/api")
app.include_router(student_router, prefix="/api")
app.include_router(auth_router, prefix="/api")
app.include_router(teacher_router, prefix="/api")
app.include_router(parent_router, prefix="/api")


@app.get("/health", tags=["Health"])
async def health_check() -> dict[str, str]:
    return {
        "status": "healthy",
        "platform": "OLTVIA Modular Monolith",
        "version": "2.0.0",
        "environment": settings.ENVIRONMENT,
    }
