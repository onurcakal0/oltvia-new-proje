"""
OLTVIA — Redis altyapısı.

* Paylaşılan asenkron bağlantı havuzu (lifespan ile açılır/kapanır).
* Atomik (Lua) kayan pencere rate limiter + FastAPI dependency fabrikası.
* Token iptal listesi (access `jti` blacklist) ve refresh token ailesi rotation/reuse tespiti.
* Tenant ve kullanıcı izole önbellek anahtarları (`tenant:{tid}:student:{uid}:dashboard`).
"""

from __future__ import annotations

import logging
import time
from collections.abc import Awaitable, Callable
from typing import Literal
from uuid import UUID, uuid4

from fastapi import Request
from redis.asyncio import ConnectionPool, Redis
from redis.exceptions import RedisError

from app.core.config import Settings, settings
from app.core.context import current_tenant_id, current_user_id
from app.core.exceptions import RateLimitExceededError, ServiceUnavailableError

logger = logging.getLogger("oltvia.redis")

_pool: ConnectionPool | None = None
_client: Redis | None = None


# ====================================================================== Bağlantı yönetimi
async def init_redis(cfg: Settings = settings) -> Redis:
    """
    Paylaşılan havuzu açar ve bağlantıyı doğrular.

    Ping başarısız olursa havuz BIRAKILMAZ: `_client`/`_pool` tekrar `None` yapılır,
    böylece `get_redis()` yarı kullanılabilir bir istemci döndürüp token iptali gibi
    güvenlik kontrollerinin sessizce başarısız olmasına yol açmaz.
    """
    global _pool, _client
    if _client is None:
        _pool = ConnectionPool.from_url(
            cfg.REDIS_URL.get_secret_value(),
            max_connections=cfg.REDIS_MAX_CONNECTIONS,
            decode_responses=True,
            health_check_interval=30,
            socket_timeout=5,
            socket_connect_timeout=5,
        )
        _client = Redis(connection_pool=_pool)
    try:
        await _client.ping()
    except BaseException:
        await close_redis()
        raise
    return _client


def redis_is_available() -> bool:
    """Redis bağlantısının başlatılmış olup olmadığını söyler (ağ kontrolü yapmaz)."""
    return _client is not None


def _degradation_allowed() -> bool:
    """
    Redis erişilemezken güvenlik kontrollerinin 'fail-open' davranmasına izin verilir mi?

    Üretim/staging'de ASLA: token iptali, refresh rotation ve rate limit sessizce
    devre dışı kalmaz. Yerel geliştirmede, Redis kurulu olmayan makinelerde
    çalışabilmek için izin verilir ve her seferinde uyarı loglanır.
    """
    return not settings.is_production


async def close_redis() -> None:
    global _pool, _client
    if _client is not None:
        await _client.aclose()
        _client = None
    if _pool is not None:
        await _pool.aclose()
        _pool = None


def get_redis() -> Redis:
    if _client is None:
        raise ServiceUnavailableError("Önbellek servisi başlatılmadı.")
    return _client


def key(*parts: object, cfg: Settings = settings) -> str:
    """Ortak önekli, `:` ayrılmış anahtar üretir."""
    return ":".join([cfg.REDIS_KEY_PREFIX, *(str(p) for p in parts)])


# ====================================================================== Rate limiter
# Kayan pencere günlüğü: ZSET içinde her isteğin zaman damgası tutulur. Tek Lua script'i ile
# temizleme + sayma + ekleme atomik yapılır (yarış durumu yok).
_SLIDING_WINDOW_LUA = """
local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local member = ARGV[4]
redis.call('ZREMRANGEBYSCORE', key, 0, now - window)
local count = redis.call('ZCARD', key)
if count >= limit then
  local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
  local retry = window
  if oldest[2] then retry = (tonumber(oldest[2]) + window) - now end
  return {0, count, retry}
end
redis.call('ZADD', key, now, member)
redis.call('PEXPIRE', key, window)
return {1, count + 1, 0}
"""


class RateLimiter:
    def __init__(self, redis: Redis, cfg: Settings = settings) -> None:
        self._redis = redis
        self._cfg = cfg
        self._script = redis.register_script(_SLIDING_WINDOW_LUA)

    async def hit(self, bucket: str, *, limit: int, window_seconds: int) -> tuple[bool, int, int]:
        """`(izin_verildi, mevcut_sayı, retry_after_saniye)` döndürür."""
        now_ms = int(time.time() * 1000)
        allowed, count, retry_ms = await self._script(
            keys=[key("rl", bucket, cfg=self._cfg)],
            args=[now_ms, window_seconds * 1000, limit, f"{now_ms}-{uuid4().hex[:8]}"],
        )
        return bool(allowed), int(count), max(1, int(retry_ms) // 1000) if not allowed else 0


RateLimitScope = Literal["ip", "user", "tenant", "user_or_ip"]


def client_ip(request: Request, cfg: Settings = settings) -> str:
    """Yalnızca güvenilen proxy sayısı kadar X-Forwarded-For atlanır (sahteciliğe karşı)."""
    if cfg.TRUSTED_PROXY_COUNT > 0:
        forwarded = request.headers.get("x-forwarded-for", "")
        hops = [h.strip() for h in forwarded.split(",") if h.strip()]
        if len(hops) >= cfg.TRUSTED_PROXY_COUNT:
            return hops[-cfg.TRUSTED_PROXY_COUNT]
    return request.client.host if request.client else "unknown"


def rate_limit(
    name: str,
    *,
    limit: int,
    window_seconds: int = 60,
    scope: RateLimitScope = "user_or_ip",
) -> Callable[[Request], Awaitable[None]]:
    """
    Kullanım: `@router.post("/login", dependencies=[Depends(rate_limit("login", limit=5))])`
    Kova anahtarı tenant'a göre ayrılır; bir okuldaki yoğunluk diğerini etkilemez.
    """

    async def _dependency(request: Request) -> None:
        if not settings.RATE_LIMIT_ENABLED:
            return
        tenant = current_tenant_id.get()
        user = current_user_id.get()
        ip = client_ip(request)
        identity: str
        if scope == "ip":
            identity = f"ip:{ip}"
        elif scope == "user":
            identity = f"user:{user}" if user else f"ip:{ip}"
        elif scope == "tenant":
            identity = f"tenant:{tenant or 'none'}"
        else:
            identity = f"user:{user}" if user else f"ip:{ip}"
        bucket = f"{name}:{tenant or 'global'}:{identity}"
        try:
            limiter = RateLimiter(get_redis())
            allowed, _, retry_after = await limiter.hit(bucket, limit=limit, window_seconds=window_seconds)
        except (RedisError, ServiceUnavailableError) as exc:
            # Üretimde fail-closed (503): limitsiz brute-force'a izin verilmez.
            # Config doğrulayıcısı üretimde RATE_LIMIT_FAIL_OPEN=true'yu yasaklar.
            # Yerel geliştirmede Redis kurulu olmayabilir; bu durumda uyarıyla geçilir.
            if settings.RATE_LIMIT_FAIL_OPEN or _degradation_allowed():
                logger.warning("rate_limit_fail_open bucket=%s error=%s", name, exc)
                return
            raise ServiceUnavailableError("İstek limiti servisi kullanılamıyor.") from exc
        if not allowed:
            raise RateLimitExceededError(retry_after=retry_after)

    return _dependency


# ====================================================================== Token iptal & rotation
class TokenRevocationStore:
    """
    * Access token iptali: `jti` token süresi dolana kadar blacklist'te tutulur.
    * Refresh rotation: her oturum (`sid`) için geçerli tek refresh `jti` saklanır.
      Eski (rotate edilmiş) bir refresh token tekrar kullanılırsa → token hırsızlığı kabul
      edilir ve tüm oturum ailesi iptal edilir (reuse detection).
    * Kullanıcının tüm oturumları (şifre değişimi / hesap askıya alma) tek seferde iptal edilir.
    """

    def __init__(self, redis: Redis) -> None:
        self._r = redis

    # -- access
    async def revoke_access(self, jti: str, ttl_seconds: int) -> None:
        if ttl_seconds > 0:
            await self._r.set(key("revoked", "jti", jti), "1", ex=ttl_seconds)

    async def is_access_revoked(self, jti: str) -> bool:
        return bool(await self._r.exists(key("revoked", "jti", jti)))

    # -- refresh ailesi
    async def register_session(
        self, *, user_id: UUID, session_id: str, refresh_jti: str, ttl_seconds: int
    ) -> None:
        pipe = self._r.pipeline(transaction=True)
        pipe.set(key("session", session_id, "refresh"), refresh_jti, ex=ttl_seconds)
        pipe.sadd(key("user", user_id, "sessions"), session_id)
        pipe.expire(key("user", user_id, "sessions"), ttl_seconds)
        await pipe.execute()

    async def rotate_refresh(
        self, *, session_id: str, presented_jti: str, new_jti: str, ttl_seconds: int
    ) -> bool:
        """Atomik karşılaştır-değiştir. Eşleşmezse `False` (reuse) döner."""
        script = self._r.register_script(
            """
            local current = redis.call('GET', KEYS[1])
            if (not current) or current ~= ARGV[1] then return 0 end
            redis.call('SET', KEYS[1], ARGV[2], 'EX', tonumber(ARGV[3]))
            return 1
            """
        )
        result = await script(
            keys=[key("session", session_id, "refresh")],
            args=[presented_jti, new_jti, ttl_seconds],
        )
        return bool(result)

    async def is_session_active(self, session_id: str) -> bool:
        return bool(await self._r.exists(key("session", session_id, "refresh")))

    async def revoke_session(self, *, user_id: UUID | None, session_id: str) -> None:
        pipe = self._r.pipeline(transaction=True)
        pipe.delete(key("session", session_id, "refresh"))
        if user_id is not None:
            pipe.srem(key("user", user_id, "sessions"), session_id)
        await pipe.execute()

    async def revoke_all_user_sessions(self, user_id: UUID) -> int:
        sessions_key = key("user", user_id, "sessions")
        session_ids: set[str] = await self._r.smembers(sessions_key)
        pipe = self._r.pipeline(transaction=True)
        for sid in session_ids:
            pipe.delete(key("session", sid, "refresh"))
        pipe.delete(sessions_key)
        await pipe.execute()
        return len(session_ids)


# ====================================================================== Önbellek anahtarları
class CacheKeys:
    """Tüm önbellek anahtarları tenant ile ön eklenir — tenant'lar arası çakışma imkânsızdır."""

    @staticmethod
    def student_dashboard(tenant_id: UUID, user_id: UUID) -> str:
        return key("tenant", tenant_id, "student", user_id, "dashboard")

    @staticmethod
    def student_streak(tenant_id: UUID, user_id: UUID) -> str:
        return key("tenant", tenant_id, "student", user_id, "streak")

    @staticmethod
    def teacher_dashboard(tenant_id: UUID, user_id: UUID) -> str:
        return key("tenant", tenant_id, "teacher", user_id, "dashboard")

    @staticmethod
    def parent_dashboard(tenant_id: UUID, user_id: UUID) -> str:
        return key("tenant", tenant_id, "parent", user_id, "dashboard")

    @staticmethod
    def role_permissions(tenant_id: UUID | None, role: str) -> str:
        return key("tenant", tenant_id or "global", "perms", role)

    @staticmethod
    def tenant_by_host(host: str) -> str:
        return key("tenant_host", host.lower())

    @staticmethod
    def chat_channel(tenant_id: UUID, conversation_id: UUID) -> str:
        return key("tenant", tenant_id, "chat", conversation_id)


async def invalidate(*cache_keys: str) -> None:
    """Önbellek invalidasyonu; Redis erişilemezse işlem bozulmaz (yalnızca loglanır)."""
    if not cache_keys:
        return
    try:
        await get_redis().delete(*cache_keys)
    except (RedisError, ServiceUnavailableError) as exc:
        logger.warning("cache_invalidation_failed keys=%s error=%s", cache_keys, exc)


# ====================================================================== Kolaylık Fonksiyonları & İstemci
class _ResilientRedisProxy:
    """Redis bağlantısı yokken bile test veya yerel ortamda düşmeyi engelleyen proxy."""

    def __init__(self) -> None:
        self._memory_cache: dict[str, str] = {}

    async def get(self, k: str) -> str | None:
        try:
            return await get_redis().get(k)
        except Exception:
            return self._memory_cache.get(k)

    async def setex(self, k: str, ttl: int, val: str) -> None:
        try:
            await get_redis().set(k, val, ex=ttl)
        except Exception:
            self._memory_cache[k] = val

    async def delete(self, *keys: str) -> None:
        try:
            await get_redis().delete(*keys)
        except Exception:
            for k in keys:
                self._memory_cache.pop(k, None)


redis_client = _ResilientRedisProxy()


async def blacklist_token(jti: str, remaining_seconds: int) -> None:
    """Access token'ı kara listeye alır. Üretimde başarısızlık yutulmaz."""
    try:
        store = TokenRevocationStore(get_redis())
        await store.revoke_access(jti, remaining_seconds)
    except (RedisError, ServiceUnavailableError) as exc:
        logger.error("token_blacklist_failed jti=%s error=%s", jti, exc)
        if not _degradation_allowed():
            raise ServiceUnavailableError("Oturum iptal servisi kullanılamıyor.") from exc


async def is_token_blacklisted(jti: str) -> bool:
    """
    Token'ın iptal edilip edilmediğini söyler.

    FAIL-CLOSED: Redis'e ulaşılamıyorsa üretimde token İPTAL EDİLMİŞ sayılır
    (True). Aksi halde Redis'i düşürmek, logout edilmiş tüm token'ları yeniden
    geçerli kılan bir atlatma yöntemi olurdu.
    """
    try:
        store = TokenRevocationStore(get_redis())
        return await store.is_access_revoked(jti)
    except (RedisError, ServiceUnavailableError) as exc:
        if _degradation_allowed():
            logger.warning("token_blacklist_check_skipped (dev) jti=%s error=%s", jti, exc)
            return False
        logger.error("token_blacklist_check_failed jti=%s error=%s", jti, exc)
        return True


async def record_refresh_token(
    session_id: str,
    jti: str,
    user_id: UUID,
    lifetime_seconds: int,
) -> None:
    """Oturum ailesinin geçerli refresh jti'sini kaydeder. Üretimde sessizce atlanmaz."""
    try:
        store = TokenRevocationStore(get_redis())
        await store.register_session(
            user_id=user_id,
            session_id=session_id,
            refresh_jti=jti,
            ttl_seconds=lifetime_seconds,
        )
    except (RedisError, ServiceUnavailableError) as exc:
        logger.error("refresh_session_register_failed sid=%s error=%s", session_id, exc)
        if not _degradation_allowed():
            raise ServiceUnavailableError("Oturum kayıt servisi kullanılamıyor.") from exc


async def validate_refresh_token(session_id: str, jti: str) -> bool:
    """
    Sunulan refresh token'ın oturum ailesinin GÜNCEL token'ı olduğunu doğrular.

    FAIL-CLOSED: Redis'e ulaşılamıyorsa üretimde `False` döner. Önceki davranış
    (`except: return True`) rotation/reuse tespitini tamamen etkisiz kılıyordu —
    çalınmış bir refresh token ömrü boyunca sınırsız kullanılabiliyordu.
    """
    try:
        r = get_redis()
        current = await r.get(key("session", session_id, "refresh"))
        return current is not None and current == jti
    except (RedisError, ServiceUnavailableError) as exc:
        if _degradation_allowed():
            logger.warning("refresh_validation_skipped (dev) sid=%s error=%s", session_id, exc)
            return True
        logger.error("refresh_validation_failed sid=%s error=%s", session_id, exc)
        return False


async def revoke_session_family(session_id: str, user_id: UUID | None = None) -> None:
    """Oturum ailesini feshdeder. Üretimde başarısızlık yutulmaz."""
    try:
        store = TokenRevocationStore(get_redis())
        await store.revoke_session(user_id=user_id, session_id=session_id)
    except (RedisError, ServiceUnavailableError) as exc:
        logger.error("session_revoke_failed sid=%s error=%s", session_id, exc)
        if not _degradation_allowed():
            raise ServiceUnavailableError("Oturum iptal servisi kullanılamıyor.") from exc

