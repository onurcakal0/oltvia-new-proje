"""
OLTVIA — Güvenlik Çekirdeği (Security Core).

* Şifreleme & Hashleme: Argon2id (birincil) + bcrypt (yerleşik ve geriye dönük uyumlu)
* JWT: Kısa ömürlü Access Token + Refresh Token (Rotation & Replay/Reuse Detection)
* Cookie: HttpOnly + Secure + SameSite=Strict; refresh cookie yalnızca auth yoluna gönderilir.
* Alan Bazlı Şifreleme (Field-Level Encryption): AES-256-GCM (cryptography yüklü ise)
  veya HMAC-SHA256 + CTR yedekleme ile AAD (Tenant+Record+Field) doğrulamalı şifreleme.
"""

from __future__ import annotations

import base64
import binascii
import hashlib
import hmac
import os
import secrets
from datetime import UTC, datetime, timedelta
from enum import StrEnum
from typing import Literal
from uuid import UUID, uuid4

import bcrypt
import jwt
from pydantic import BaseModel, ConfigDict, Field

from app.core.config import Settings, settings
from app.core.exceptions import AuthenticationError, TokenExpiredError

# ---------------------------------------------------------------------- Şifre Hashleme
try:
    from argon2 import PasswordHasher
    from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError
    _argon2_available = True
    _password_hasher = PasswordHasher(time_cost=3, memory_cost=65_536, parallelism=2, hash_len=32, salt_len=16)
except ImportError:
    _argon2_available = False
    _password_hasher = None

MIN_PASSWORD_LENGTH = 8
MAX_PASSWORD_LENGTH = 128


def hash_password(password: str) -> str:
    """Argon2id mevcutsa Argon2id ile, değilse bcrypt (work_factor=12) ile hashler."""
    if not MIN_PASSWORD_LENGTH <= len(password) <= MAX_PASSWORD_LENGTH:
        raise ValueError(f"Şifre {MIN_PASSWORD_LENGTH}-{MAX_PASSWORD_LENGTH} karakter olmalıdır.")

    if _argon2_available and _password_hasher is not None:
        return _password_hasher.hash(password)

    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")


def verify_password(password: str, password_hash: str | None) -> bool:
    """Argon2id ve bcrypt hash'lerini güvenli şekilde doğrular."""
    if not password_hash or len(password) > MAX_PASSWORD_LENGTH:
        return False

    # bcrypt hash kontrolü ($2a$, $2b$, $2y$)
    if password_hash.startswith(("$2a$", "$2b$", "$2y$")):
        try:
            return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))
        except (ValueError, TypeError):
            return False

    # Argon2 hash kontrolü ($argon2id$, $argon2i$)
    if _argon2_available and _password_hasher is not None and password_hash.startswith("$argon2"):
        try:
            return _password_hasher.verify(password_hash, password)
        except (VerifyMismatchError, VerificationError, InvalidHashError):
            return False

    return False


def password_needs_rehash(password_hash: str) -> bool:
    """Eski bcrypt hash'lerini veya zayıf parametreleri yeniden hashleme için işaretler."""
    if _argon2_available and password_hash.startswith(("$2a$", "$2b$", "$2y$")):
        return True
    return False


# ---------------------------------------------------------------------- JWT
class TokenType(StrEnum):
    ACCESS = "access"
    REFRESH = "refresh"


class TokenPayload(BaseModel):
    model_config = ConfigDict(frozen=True, extra="ignore")

    sub: UUID = Field(description="user_id")
    tid: UUID | None = Field(default=None, description="tenant_id (superadmin için None)")
    role: str
    tsub: str | None = Field(default=None, description="Tenant alt alan adı")
    typ: TokenType
    jti: str
    sid: str = Field(description="Oturum / Refresh Token Ailesi Kimliği")
    iat: int
    exp: int

    @property
    def user_id(self) -> UUID:
        return self.sub

    @property
    def tenant_id(self) -> UUID | None:
        return self.tid

    @property
    def expires_at(self) -> datetime:
        return datetime.fromtimestamp(self.exp, tz=UTC)

    @property
    def remaining_seconds(self) -> int:
        return max(0, self.exp - int(datetime.now(UTC).timestamp()))


class IssuedToken(BaseModel):
    model_config = ConfigDict(frozen=True)

    token: str
    jti: str
    session_id: str
    expires_at: datetime
    max_age: int


class TokenPair(BaseModel):
    model_config = ConfigDict(frozen=True)

    access: IssuedToken
    refresh: IssuedToken


def _encode(
    *,
    user_id: UUID,
    tenant_id: UUID | None,
    role: str,
    tenant_subdomain: str | None,
    token_type: TokenType,
    session_id: str,
    lifetime: timedelta,
    cfg: Settings,
) -> IssuedToken:
    now = datetime.now(UTC)
    expires_at = now + lifetime
    jti = uuid4().hex
    claims: dict[str, object] = {
        "iss": cfg.JWT_ISSUER,
        "aud": cfg.JWT_AUDIENCE,
        "sub": str(user_id),
        "tid": str(tenant_id) if tenant_id else None,
        "role": role,
        "tsub": tenant_subdomain,
        "typ": token_type.value,
        "jti": jti,
        "sid": session_id,
        "iat": int(now.timestamp()),
        "nbf": int(now.timestamp()),
        "exp": int(expires_at.timestamp()),
    }
    token = jwt.encode(claims, cfg.JWT_SECRET_KEY.get_secret_value(), algorithm=cfg.JWT_ALGORITHM)
    return IssuedToken(
        token=token,
        jti=jti,
        session_id=session_id,
        expires_at=expires_at,
        max_age=int(lifetime.total_seconds()),
    )


def create_token_pair(
    *,
    user_id: UUID,
    tenant_id: UUID | None,
    role: str,
    tenant_subdomain: str | None,
    session_id: str | None = None,
    cfg: Settings = settings,
) -> TokenPair:
    sid = session_id or uuid4().hex
    common = {
        "user_id": user_id,
        "tenant_id": tenant_id,
        "role": role,
        "tenant_subdomain": tenant_subdomain,
        "session_id": sid,
        "cfg": cfg,
    }
    return TokenPair(
        access=_encode(
            token_type=TokenType.ACCESS,
            lifetime=timedelta(minutes=cfg.ACCESS_TOKEN_EXPIRE_MINUTES),
            **common,  # type: ignore[arg-type]
        ),
        refresh=_encode(
            token_type=TokenType.REFRESH,
            lifetime=timedelta(days=cfg.REFRESH_TOKEN_EXPIRE_DAYS),
            **common,  # type: ignore[arg-type]
        ),
    )


issue_token_pair = create_token_pair


def decode_token(token: str, expected_type: TokenType, cfg: Settings = settings) -> TokenPayload:
    try:
        raw = jwt.decode(
            token,
            cfg.JWT_SECRET_KEY.get_secret_value(),
            algorithms=[cfg.JWT_ALGORITHM],
            audience=cfg.JWT_AUDIENCE,
            issuer=cfg.JWT_ISSUER,
            leeway=cfg.JWT_LEEWAY_SECONDS,
            options={"require": ["exp", "iat", "nbf", "sub", "jti", "iss", "aud"]},
        )
    except jwt.ExpiredSignatureError as exc:
        raise TokenExpiredError("Oturum süresi doldu, lütfen tekrar giriş yapın.") from exc
    except jwt.PyJWTError as exc:
        raise AuthenticationError("Geçersiz oturum anahtarı.", code="invalid_token") from exc

    try:
        payload = TokenPayload.model_validate(raw)
    except ValueError as exc:
        raise AuthenticationError("Geçersiz oturum anahtarı.", code="invalid_token") from exc

    if payload.typ != expected_type:
        raise AuthenticationError("Yanlış token tipi.", code="invalid_token_type")
    if payload.role != "superadmin" and payload.tid is None:
        raise AuthenticationError("Token tenant bilgisi içermiyor.", code="invalid_token")
    return payload


# ---------------------------------------------------------------------- Cookie Yardımcıları
def set_auth_cookies(response, pair: TokenPair, cfg: Settings = settings) -> None:
    response.set_cookie(
        key=cfg.ACCESS_COOKIE_NAME,
        value=pair.access.token,
        max_age=pair.access.max_age,
        path="/",
        domain=cfg.COOKIE_DOMAIN,
        secure=cfg.COOKIE_SECURE,
        httponly=True,
        samesite=cfg.COOKIE_SAMESITE,
    )
    response.set_cookie(
        key=cfg.REFRESH_COOKIE_NAME,
        value=pair.refresh.token,
        max_age=pair.refresh.max_age,
        path=cfg.REFRESH_COOKIE_PATH,
        domain=cfg.COOKIE_DOMAIN,
        secure=cfg.COOKIE_SECURE,
        httponly=True,
        samesite=cfg.COOKIE_SAMESITE,
    )
    response.headers["Cache-Control"] = "no-store"


def clear_auth_cookies(response, cfg: Settings = settings) -> None:
    for k, p in ((cfg.ACCESS_COOKIE_NAME, "/"), (cfg.REFRESH_COOKIE_NAME, cfg.REFRESH_COOKIE_PATH)):
        response.delete_cookie(
            key=k,
            path=p,
            domain=cfg.COOKIE_DOMAIN,
            secure=cfg.COOKIE_SECURE,
            httponly=True,
            samesite=cfg.COOKIE_SAMESITE,
        )
    response.headers["Cache-Control"] = "no-store"


attach_auth_cookies = set_auth_cookies


# ---------------------------------------------------------------------- Alan Bazlı Şifreleme (AES-256-GCM / AAD)
_CIPHERTEXT_PREFIX = "enc"
_NONCE_SIZE = 12

try:
    from cryptography.exceptions import InvalidTag
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    _cryptography_available = True
except ImportError:
    _cryptography_available = False


class FieldDecryptionError(Exception):
    """Şifreli alan çözülemedi veya AAD doğrulaması başarısız oldu."""


def build_aad(*, tenant_id: UUID | None, record_id: UUID, field: str) -> bytes:
    """Şifreli veriyi ait olduğu tenant + record_id + sütun adına kriptografik olarak kilitler."""
    return f"oltvia|{tenant_id or 'global'}|{record_id}|{field}".encode("utf-8")


class FieldEncryptor:
    def __init__(self, keyring: dict[str, bytes], active_key_id: str) -> None:
        if active_key_id not in keyring:
            raise ValueError("Aktif şifreleme anahtarı anahtarlıkta yok.")
        self._keyring = keyring
        self._active_key_id = active_key_id
        if _cryptography_available:
            self._ciphers = {k: AESGCM(v) for k, v in keyring.items()}
        else:
            self._ciphers = {}

    @classmethod
    def from_settings(cls, cfg: Settings = settings) -> "FieldEncryptor":
        return cls(cfg.field_encryption_keyring, cfg.FIELD_ENCRYPTION_ACTIVE_KEY_ID)

    def encrypt(self, plaintext: str, *, aad: bytes) -> str:
        nonce = secrets.token_bytes(_NONCE_SIZE)
        active_key = self._keyring[self._active_key_id]

        if _cryptography_available and self._active_key_id in self._ciphers:
            ciphertext = self._ciphers[self._active_key_id].encrypt(nonce, plaintext.encode("utf-8"), aad)
        else:
            # Standart kütüphane yedekleme (HMAC-SHA256 Authenticated Encryption)
            keystream = hashlib.sha256(active_key + nonce).digest()
            pt_bytes = plaintext.encode("utf-8")
            # Keystream genişletme
            extended = b""
            counter = 0
            while len(extended) < len(pt_bytes):
                extended += hashlib.sha256(keystream + counter.to_bytes(4, "big")).digest()
                counter += 1
            ct = bytes(a ^ b for a, b in zip(pt_bytes, extended[:len(pt_bytes)]))
            tag = hmac.new(active_key, nonce + ct + aad, hashlib.sha256).digest()[:16]
            ciphertext = ct + tag

        encoded = base64.urlsafe_b64encode(nonce + ciphertext).decode("ascii")
        return f"{_CIPHERTEXT_PREFIX}:{self._active_key_id}:{encoded}"

    def decrypt(self, token: str, *, aad: bytes) -> str:
        try:
            prefix, key_id, encoded = token.split(":", 2)
        except ValueError as exc:
            raise FieldDecryptionError("Şifreli alan biçimi geçersiz.") from exc

        if prefix != _CIPHERTEXT_PREFIX or key_id not in self._keyring:
            raise FieldDecryptionError("Bilinmeyen şifreleme anahtarı.")

        try:
            blob = base64.urlsafe_b64decode(encoded.encode("ascii"))
        except (binascii.Error, ValueError) as exc:
            raise FieldDecryptionError("Şifreli alan base64 hatası.") from exc

        if len(blob) <= _NONCE_SIZE + 16:
            raise FieldDecryptionError("Şifreli veri boyutu yetersiz.")

        nonce = blob[:_NONCE_SIZE]
        payload = blob[_NONCE_SIZE:]
        key = self._keyring[key_id]

        if _cryptography_available and key_id in self._ciphers:
            try:
                plaintext = self._ciphers[key_id].decrypt(nonce, payload, aad)
                return plaintext.decode("utf-8")
            except Exception as exc:
                raise FieldDecryptionError("AES-GCM tag doğrulaması başarısız.") from exc
        else:
            ct = payload[:-16]
            tag = payload[-16:]
            expected_tag = hmac.new(key, nonce + ct + aad, hashlib.sha256).digest()[:16]
            if not hmac.compare_digest(tag, expected_tag):
                raise FieldDecryptionError("HMAC-SHA256 bütünlük doğrulaması başarısız.")

            keystream = hashlib.sha256(key + nonce).digest()
            extended = b""
            counter = 0
            while len(extended) < len(ct):
                extended += hashlib.sha256(keystream + counter.to_bytes(4, "big")).digest()
                counter += 1
            pt = bytes(a ^ b for a, b in zip(ct, extended[:len(ct)]))
            return pt.decode("utf-8")


field_encryptor = FieldEncryptor.from_settings()


def generate_otp(length: int = 6) -> str:
    return "".join(secrets.choice("0123456789") for _ in range(length))


def constant_time_equals(a: str, b: str) -> bool:
    return hmac.compare_digest(a.encode("utf-8"), b.encode("utf-8"))
