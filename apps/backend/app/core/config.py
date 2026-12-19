"""
OLTVIA — Merkezi uygulama yapılandırması (Pydantic v2 Settings).

Tüm değerler ortam değişkenlerinden / `.env` dosyasından okunur. Üretim ortamında
güvensiz varsayılanlarla açılmayı engelleyen doğrulayıcılar içerir:

* Uygulama DB bağlantısı asla `postgres` süper kullanıcısı ile yapılamaz.
* JWT gizli anahtarı en az 32 karakter olmalıdır.
* Üretimde cookie'ler zorunlu olarak `Secure` olmalıdır.
* Alan bazlı şifreleme anahtarları tam olarak 32 bayt (AES-256) olmalıdır.
"""

from __future__ import annotations

import base64
import binascii
import os
from functools import lru_cache
from typing import Annotated, Literal

from pydantic import Field, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict
from sqlalchemy.engine import make_url

_BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
_DEFAULT_SQLITE_FILE = os.path.join(_BACKEND_DIR, "oltvia.db")

Environment = Literal["development", "test", "staging", "production"]

# Uygulama rolünün hiçbir koşulda kullanamayacağı süper kullanıcı adları.
_FORBIDDEN_APP_DB_USERS = frozenset({"postgres", "root", "admin", "rdsadmin", "azure_superuser"})


def _split_csv(value: object) -> object:
    """`a,b,c` biçimindeki env değerlerini listeye çevirir (JSON liste de kabul edilir)."""
    if isinstance(value, str):
        stripped = value.strip()
        if stripped.startswith("["):
            import json

            return json.loads(stripped)
        return [item.strip() for item in stripped.split(",") if item.strip()]
    return value


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    # ------------------------------------------------------------------ Genel
    ENV: Environment = "development"
    PROJECT_NAME: str = "OLTVIA API"
    VERSION: str = "2.0.0"
    API_V1_PREFIX: str = "/api/v1"
    LOG_LEVEL: Literal["DEBUG", "INFO", "WARNING", "ERROR"] = "INFO"

    # ------------------------------------------------------------------ Veritabanı
    # Uygulama bağlantısı: PostgreSQL varsa oltvia_app_user; yerel geliştirme için SQLite fallback
    DATABASE_URL: SecretStr = SecretStr(
        os.getenv(
            "DATABASE_URL",
            f"sqlite+aiosqlite:///{_DEFAULT_SQLITE_FILE}",
        )
    )
    # Migration bağlantısı: tabloların sahibi olan `oltvia_owner` rolü (Alembic kullanır).
    MIGRATION_DATABASE_URL: SecretStr = SecretStr(
        os.getenv(
            "MIGRATION_DATABASE_URL",
            f"sqlite+aiosqlite:///{_DEFAULT_SQLITE_FILE}",
        )
    )
    DB_APP_ROLE: str = "oltvia_app_user"
    DB_POOL_SIZE: int = Field(default=20, ge=1, le=200)
    DB_MAX_OVERFLOW: int = Field(default=10, ge=0, le=200)
    DB_POOL_TIMEOUT: int = Field(default=30, ge=1)
    DB_POOL_RECYCLE: int = Field(default=1800, ge=60)
    DB_STATEMENT_TIMEOUT_MS: int = Field(default=15_000, ge=100)
    DB_ECHO: bool = False

    # ------------------------------------------------------------------ Redis
    REDIS_URL: SecretStr = SecretStr("redis://localhost:6379/0")
    REDIS_MAX_CONNECTIONS: int = Field(default=100, ge=1)
    REDIS_KEY_PREFIX: str = "oltvia"

    # ------------------------------------------------------------------ JWT
    JWT_SECRET_KEY: SecretStr = SecretStr("dev-only-change-me-oltvia-jwt-secret-key-0123456789")
    JWT_ALGORITHM: Literal["HS256", "HS384", "HS512"] = "HS256"
    JWT_ISSUER: str = "oltvia-api"
    JWT_AUDIENCE: str = "oltvia-clients"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(default=525_600, ge=1, le=5_256_000)
    REFRESH_TOKEN_EXPIRE_DAYS: int = Field(default=365, ge=1, le=3650)
    JWT_LEEWAY_SECONDS: int = Field(default=10, ge=0, le=120)

    # ------------------------------------------------------------------ Cookie
    ACCESS_COOKIE_NAME: str = "oltvia_at"
    REFRESH_COOKIE_NAME: str = "oltvia_rt"
    REFRESH_COOKIE_PATH: str = "/api/v1/auth"
    COOKIE_DOMAIN: str | None = None
    COOKIE_SECURE: bool = True
    COOKIE_SAMESITE: Literal["strict", "lax"] = "strict"

    # ------------------------------------------------------------------ Tenant çözümleme
    ROOT_DOMAIN: str = "oltvia.com"
    # Superadmin paneline yalnızca bu host'lardan erişilebilir.
    SUPERADMIN_HOSTS: Annotated[list[str], NoDecode] = ["admin.oltvia.com"]
    # Geliştirme ortamında host eşleştirmesinin esnetildiği yerel host'lar.
    DEV_LOCAL_HOSTS: Annotated[list[str], NoDecode] = ["localhost", "127.0.0.1", "testserver"]
    # Alt alan adı olarak kullanılamayacak rezerve isimler.
    RESERVED_SUBDOMAINS: Annotated[list[str], NoDecode] = [
        "www", "api", "admin", "app", "static", "cdn", "mail", "status", "docs",
    ]

    # ------------------------------------------------------------------ Alan bazlı şifreleme (AES-256-GCM)
    # Biçim: "v1:<base64-32-bayt>,v2:<base64-32-bayt>" — anahtar rotasyonu desteklenir.
    FIELD_ENCRYPTION_KEYS: SecretStr = SecretStr(
        "v1:" + base64.b64encode(b"dev-only-oltvia-aes256-key-32by!").decode()
    )
    FIELD_ENCRYPTION_ACTIVE_KEY_ID: str = "v1"

    # ------------------------------------------------------------------ CORS & HTTP
    CORS_ORIGINS: Annotated[list[str], NoDecode] = [
        "http://localhost:3000",
        "http://localhost:3005",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3005",
    ]
    CORS_ORIGIN_REGEX: str | None = r"^https?://([a-z0-9-]+\.)?(oltvia\.com|localhost|127\.0\.0\.1)(:\d+)?$"
    TRUSTED_PROXY_COUNT: int = Field(default=0, ge=0, le=5)
    HSTS_MAX_AGE: int = 63_072_000

    # ------------------------------------------------------------------ Rate limit
    RATE_LIMIT_ENABLED: bool = True
    RATE_LIMIT_FAIL_OPEN: bool = False
    RATE_LIMIT_DEFAULT_PER_MINUTE: int = Field(default=120, ge=1)
    RATE_LIMIT_LOGIN_PER_MINUTE: int = Field(default=5, ge=1)

    # ------------------------------------------------------------------ Doğrulayıcılar
    @field_validator(
        "SUPERADMIN_HOSTS", "DEV_LOCAL_HOSTS", "RESERVED_SUBDOMAINS", "CORS_ORIGINS", mode="before"
    )
    @classmethod
    def _parse_list(cls, value: object) -> object:
        return _split_csv(value)

    @field_validator("SUPERADMIN_HOSTS", "DEV_LOCAL_HOSTS", "RESERVED_SUBDOMAINS")
    @classmethod
    def _lower_hosts(cls, value: list[str]) -> list[str]:
        return [item.lower() for item in value]

    @field_validator("ROOT_DOMAIN")
    @classmethod
    def _normalize_root(cls, value: str) -> str:
        return value.strip().lower().lstrip(".")

    @field_validator("JWT_SECRET_KEY")
    @classmethod
    def _jwt_secret_length(cls, value: SecretStr) -> SecretStr:
        if len(value.get_secret_value()) < 32:
            raise ValueError("JWT_SECRET_KEY en az 32 karakter olmalıdır.")
        return value

    @field_validator("DATABASE_URL")
    @classmethod
    def _app_db_must_not_be_superuser(cls, value: SecretStr) -> SecretStr:
        url = make_url(value.get_secret_value())
        if url.drivername.startswith("sqlite"):
            return value
        if not url.drivername.startswith("postgresql"):
            raise ValueError("DATABASE_URL PostgreSQL veya SQLite olmalıdır (postgresql+asyncpg://... veya sqlite+aiosqlite://...).")
        if (url.username or "").lower() in _FORBIDDEN_APP_DB_USERS:
            raise ValueError(
                "Uygulama veritabanına süper kullanıcı ile bağlanamaz; "
                "yalnızca DML yetkili 'oltvia_app_user' rolünü kullanın."
            )
        return value

    @model_validator(mode="after")
    def _validate_security_posture(self) -> "Settings":
        # Şifreleme anahtarlığının ayrıştırılabildiğini ve aktif anahtarın var olduğunu doğrula.
        keyring = self.field_encryption_keyring
        if self.FIELD_ENCRYPTION_ACTIVE_KEY_ID not in keyring:
            raise ValueError("FIELD_ENCRYPTION_ACTIVE_KEY_ID anahtarlıkta bulunamadı.")

        url = make_url(self.DATABASE_URL.get_secret_value())
        if not url.drivername.startswith("sqlite"):
            app_user = url.username
            if app_user != self.DB_APP_ROLE:
                raise ValueError(
                    f"DATABASE_URL kullanıcısı ({app_user}) DB_APP_ROLE ({self.DB_APP_ROLE}) ile eşleşmelidir."
                )

        if self.is_production:
            if not self.COOKIE_SECURE:
                raise ValueError("Üretimde COOKIE_SECURE=true zorunludur.")
            if "dev-only" in self.JWT_SECRET_KEY.get_secret_value():
                raise ValueError("Üretimde geliştirme JWT anahtarı kullanılamaz.")
            if "dev-only" in self.FIELD_ENCRYPTION_KEYS.get_secret_value() or any(
                b"dev-only" in key for key in keyring.values()
            ):
                raise ValueError("Üretimde geliştirme şifreleme anahtarı kullanılamaz.")
            if self.RATE_LIMIT_FAIL_OPEN:
                raise ValueError("Üretimde RATE_LIMIT_FAIL_OPEN=false olmalıdır.")
        return self

    # ------------------------------------------------------------------ Türetilmiş değerler
    @property
    def is_production(self) -> bool:
        return self.ENV in ("production", "staging")

    @property
    def ENVIRONMENT(self) -> str:
        return self.ENV

    @property
    def is_test(self) -> bool:
        return self.ENV == "test"

    @property
    def field_encryption_keyring(self) -> dict[str, bytes]:
        """`{key_id: 32 baytlık anahtar}` sözlüğünü döndürür."""
        keyring: dict[str, bytes] = {}
        for entry in self.FIELD_ENCRYPTION_KEYS.get_secret_value().split(","):
            entry = entry.strip()
            if not entry:
                continue
            key_id, sep, encoded = entry.partition(":")
            if not sep or not key_id:
                raise ValueError("FIELD_ENCRYPTION_KEYS biçimi 'id:base64' olmalıdır.")
            try:
                raw = base64.b64decode(encoded, validate=True)
            except (binascii.Error, ValueError) as exc:
                raise ValueError(f"'{key_id}' şifreleme anahtarı geçerli base64 değil.") from exc
            if len(raw) != 32:
                raise ValueError(f"'{key_id}' şifreleme anahtarı 32 bayt (AES-256) olmalıdır.")
            if key_id in keyring:
                raise ValueError(f"'{key_id}' şifreleme anahtarı birden fazla tanımlanmış.")
            keyring[key_id] = raw
        if not keyring:
            raise ValueError("En az bir alan şifreleme anahtarı tanımlanmalıdır.")
        return keyring


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()


settings: Settings = get_settings()
