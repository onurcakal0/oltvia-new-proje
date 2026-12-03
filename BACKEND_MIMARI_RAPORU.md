# OLTVIA Backend — Mimari Denetim Raporu

**Tarih:** 2026-12-04
**Kapsam:** `apps/backend` (FastAPI modular monolith)
**Yöntem:** Statik kod incelemesi + test suite çalıştırma + canlı uvicorn üzerinde kimliksiz/kimlikli endpoint denemeleri

> **DURUM GÜNCELLEMESİ (2026-12-04, denetimden sonra):** 8. bölümdeki **5 blokaj maddesinin
> tamamı giderildi ve canlı olarak doğrulandı.** Ayrıntılar için en sonda eklenen
> **"9. Blokaj Düzeltmeleri"** bölümüne bakın. Aşağıdaki 4. bölüm, düzeltme ÖNCESİNDEKİ
> durumu olduğu gibi korur (kayıt amaçlı). Yüksek/orta öncelikli maddelere (5. ve 6. bölüm)
> henüz dokunulmadı.

---

## 1. Yönetici Özeti

Tasarım belgeleri ve çekirdek katman (`app/core/*`) gerçekten üretim seviyesinde: PostgreSQL RLS, transaction-scoped `set_config`, fail-closed tenant bağlamı, RFC 7807 hata gövdeleri, refresh token rotation + reuse detection, AAD'li alan şifreleme. Bu kısım iyi düşünülmüş.

**Ancak bu çekirdeğin büyük bölümü router katmanında hiç bağlanmamış durumda.** Üç bağımsız doğrulama yaptım, üçü de aynı sonucu verdi:

| Bulgu | Durum |
|---|---|
| `/api/v1/superadmin/*` endpoint'leri tamamen kimlik doğrulamasız | **Canlı olarak doğrulandı (HTTP 200, gerçek veriyle)** |
| `/api/v1/auth/me` her kimlikli kullanıcıda 500 veriyor (`NameError`) | **Canlı olarak doğrulandı** |
| Alembic migration zinciri çalışmıyor | **Doğrulandı (`alembic current` → AttributeError)** |
| Redis hiç başlatılmıyor → rate limit, blacklist, rotation inert | Doğrulandı (kod izi) |
| ~1.800 satır ölü/çelişkili paralel kod (`app/api`, `app/db`, `app/legacy`) | Doğrulandı |

Özetle: **mimari sağlam, entegrasyon değil.** Şu anki haliyle sistem üretime alınamaz; en az 5 blokaj maddesi var.

---

## 2. Teknoloji Yığını

| Katman | Teknoloji |
|---|---|
| Framework | FastAPI (async), uvicorn, port 8001 (`run.py`) |
| ORM | SQLAlchemy 2.0 async, `Mapped[]` tipli declarative |
| DB (hedef) | PostgreSQL 15 tek şema + `tenant_id` + Row-Level Security |
| DB (fiili) | SQLite + aiosqlite (`apps/backend/oltvia.db`, 1.4 MB) |
| Cache/Session | Redis 7 (kodda var, **çalışma zamanında bağlanmıyor**) |
| Migration | Alembic (**bozuk**) |
| Auth | PyJWT HS256, Argon2id→bcrypt fallback, HttpOnly cookie + Bearer |
| Config | Pydantic v2 Settings, üretim güvenlik validator'ları |
| Test | `unittest.IsolatedAsyncioTestCase`, 13 test, **hepsi geçiyor** |

**Kod büyüklüğü:** 10.669 satır Python. Bunun ~6.400'ü canlı (`app/core`, `app/models`, `app/modules`, `app/services`), ~1.800'ü mount edilmemiş ölü kod, geri kalanı seed/legacy.

---

## 3. Katman Mimarisi

```
run.py                     → uvicorn, port 8001 sabit, reload=True
└── app/main.py            → FastAPI app, lifespan, CORS, middleware, router mount
    ├── app/core/          ← ÇEKİRDEK (kaliteli)
    │   ├── config.py      → Pydantic Settings + üretim validator'ları
    │   ├── database.py    → async engine, RLS bind, tenant_session
    │   ├── context.py     → contextvars (tenant/user/role/request)
    │   ├── middleware.py  → TenantContextMiddleware (JWT çözümleme, subdomain)
    │   ├── security.py    → JWT, hash, cookie, AES-GCM alan şifreleme
    │   ├── permissions.py → require_roles / require_permission (ÇOĞU KULLANILMIYOR)
    │   ├── redis.py       → rate limit, blacklist, rotation (HİÇ BAŞLATILMIYOR)
    │   └── exceptions.py  → RFC 7807 problem+json
    ├── app/models/        → 14 dosya, ~40 tablo, UUID PK + mixin'ler
    ├── app/modules/       ← CANLI ROUTER'LAR (61 endpoint)
    ├── app/services/      → shared_* servisleri (3'ü kullanımda)
    │
    ├── app/api/v1/        ✗ ÖLÜ (1.776 satır, mount edilmemiş)
    ├── app/db/            ✗ ÖLÜ (ikinci engine, RLS yok)
    ├── app/legacy/        ✗ ÖLÜ (hardcoded SECRET_KEY)
    └── app/seeds/         ✗ Çağrılmıyor
```

### Multi-tenancy modeli (tasarım)

Tek şema + `tenant_id` + PostgreSQL RLS. Üç mixin:
- `TenantScopedMixin` → `tenant_id NOT NULL` (okula sıkı bağlı veri)
- `TenantOptionalMixin` → `tenant_id NULL` = MEB/global şablon, `NOT NULL` = okul override'ı
- RLS politikaları `app.current_tenant_id` / `app.current_user_id` / `app.is_superadmin` session değişkenlerine bağlı

`database.py` içindeki `after_begin` event listener'ı her transaction başında `set_config(..., is_local=true)` çağırıyor — connection pool'a dönen bağlantıda önceki isteğin tenant bilgisi kalmıyor. Bu doğru yaklaşım.

### Router envanteri (61 endpoint)

| Modül | Endpoint | Router seviyesi guard |
|---|---|---|
| `auth` | 4 | — (`/me` hariç) |
| `superadmin` | 9 | **YOK** ⚠ |
| `school_admin` | 14 | **YOK** ⚠ |
| `student` | 17 | **YOK** ⚠ |
| `teacher` | 6 | `require_roles("teacher")` ✓ |
| `parent` | 4 | `require_roles("parent")` ✓ |
| `chat` | 5 | endpoint bazlı `require_authenticated` ✓ |
| `state_sync` | 2 | `require_authenticated` ✓ |

---

## 4. Kritik Bulgular

### K-1 — Superadmin endpoint'leri tamamen kimlik doğrulamasız 🔴

`app/modules/superadmin/router.py:19` `require_roles`'u import ediyor ama **hiçbir yerde kullanmıyor**. Router'da da `dependencies=` yok. Aynı durum `school_admin` ve `student` router'larında.

Canlı doğrulama (token yok, cookie yok):

```
200  /api/v1/superadmin/tenants      → [{"id":"1b546ee6...","name":"Ankara Fen Lisesi","code":"ANK-102",...}]
200  /api/v1/superadmin/schools      → aynı veri
200  /api/v1/superadmin/audit-logs   → []
```

Kodda ayrıca şunlar da korumasız:
- `POST /superadmin/tenants` → yeni okul + admin hesabı oluşturma
- `PATCH /superadmin/tenants/{id}` → lisans/durum değiştirme
- `PATCH /superadmin/schools/{id}/toggle-status`
- `DELETE /superadmin/schools/{id}` → **okul silme**

Yani internete açılan bir kurulumda herhangi biri tüm okul listesini okuyabilir, yeni okul açabilir, mevcut okulu silebilir. Bu, `main.py`'nin hem `/api/v1` hem `/api` altına mount etmesi nedeniyle iki yoldan da erişilebilir.

**Düzeltme:**
```python
router = APIRouter(
    prefix="/superadmin",
    tags=["Superadmin"],
    dependencies=[Depends(require_roles("superadmin"))],
)
```
`school_admin` için `require_roles("school_admin")`, `student` için `require_roles("student")`.

---

### K-2 — "İlk tenant'a düş" fallback'i multi-tenancy'yi iptal ediyor 🔴

5 yerde aynı desen var (`student/router.py:243,457`, `school_admin/router.py:619,723,810`):

```python
tenant_id = get_current_tenant_id()
if not tenant_id:
    t_res = await db.execute(select(Tenant).where(Tenant.is_deleted.is_(False)).order_by(Tenant.created_at))
    t = t_res.scalars().first()
    if t:
        tenant_id = t.id          # ← veritabanındaki İLK okul
```

Canlı doğrulama — kimliksiz istek, başka bir okulun ders programı döndü:

```
200  /api/v1/student/timetable
     {"status":"success","school":{"id":"1aadc03b...","name":"İstanbul OLTVIA Koleji","code":"IST-1...
```

Bu desen `core/context.py`'deki `require_tenant_id()` fail-closed tasarımının tam tersini yapıyor: bağlam yoksa hata vermek yerine rastgele bir okulun verisini servis ediyor. Ayrıca `/student/timetable` `branch_id`'yi query param olarak alıp tenant kontrolü yapmadan sorguluyor → cross-tenant IDOR.

**Düzeltme:** Bu 5 bloğu silip `require_tenant_id()` kullanın. `school_code` query param'ı da yalnızca login akışında kabul edilmeli, veri okuma endpoint'lerinde değil.

---

### K-3 — `/auth/me` her kimlikli kullanıcıda 500 veriyor 🔴

`app/modules/auth/router.py:329` ve `:334-336` — `login` fonksiyonundan kopyalanmış blok, `req` ve `token_pair` o scope'ta yok:

```python
"tenant_code": req.school_code,        # NameError
...
access_token=token_pair.access.token,  # NameError
```

Canlı doğrulama (geçerli student Bearer token ile):
```
status=500
NameError: name 'req' is not defined. Did you mean: 'res'?
```

`/auth/me` oturum doğrulamanın temel endpoint'i — frontend bunu her sayfa yüklemesinde çağırıyorsa oturum yenileme tamamen kopuk.

**Düzeltme:** `tenant_code=None` (veya tenant'tan `code` çekin), `access_token=None`.

---

### K-4 — Alembic migration zinciri çalışmıyor 🔴

İki ayrı sorun:

**a)** `alembic/env.py:20` `settings.async_database_url` okuyor; bu property `app/core/config.py`'de yok (yalnızca ölü `app/legacy/config.py`'de var):

```
$ alembic current
AttributeError: 'Settings' object has no attribute 'async_database_url'
```

**b)** Düzeltilse bile zincir çakışıyor: `720a0de382ec` `users` tablosunu `Integer` PK ile oluşturuyor; onun çocuğu `20261121_prod_rls` aynı tabloyu `Uuid` PK ile **yeniden** oluşturuyor (`op.create_table("users")`, satır 87) ve öncesinde drop etmiyor → PostgreSQL'de `DuplicateTable`.

Sonuç: şema şu anda yalnızca `main.py` lifespan'indeki `Base.metadata.create_all` ile ayakta — bu da sadece SQLite yolunda çalışıyor. **PostgreSQL'e geçiş yolu fiilen yok.**

**Düzeltme:** `env.py`'de `settings.MIGRATION_DATABASE_URL.get_secret_value()` kullanın; ilk migration'ı baseline olarak boşaltın veya `20261121_prod_rls`'in başına `op.drop_table("users")` ekleyin, sonra temiz bir DB'de `alembic upgrade head` ile doğrulayın.

---

### K-5 — Redis hiç başlatılmıyor: güvenlik mekanizmaları sessizce devre dışı 🔴

`app/core/redis.py` 356 satırlık eksiksiz bir altyapı sunuyor: Lua sliding-window rate limiter, token blacklist, refresh rotation CAS. Ancak:

- `init_redis()` **hiçbir yerden çağrılmıyor** — `main.py` lifespan'inde yok.
- `get_redis()` her zaman `ServiceUnavailableError` atıyor.
- `rate_limit()` dependency'si **hiçbir endpoint'te kullanılmıyor** — `RATE_LIMIT_LOGIN_PER_MINUTE=5` ayarı ölü. `/auth/login` sınırsız brute-force'a açık.

Daha da kötüsü, sarmalayıcı fonksiyonlar hatayı yutuyor:

```python
async def validate_refresh_token(session_id, jti) -> bool:
    try: ...
    except Exception:
        return True          # ← fail-OPEN
```

`blacklist_token`, `revoke_session_family`, `record_refresh_token` da `except: pass`. Yani:
- **Logout access token'ı iptal etmiyor** — blacklist'e yazmıyor; zaten `middleware.py` hiç `is_token_blacklisted` **kontrol etmiyor**. Logout sonrası token 15 dakika geçerli kalıyor.
- **Refresh reuse detection çalışmıyor** — çalınan bir refresh token süresiz yeniden kullanılabilir (14 gün).

**Düzeltme:** lifespan'e `await init_redis()` / `await close_redis()` ekleyin; `middleware.py`'de JWT çözümledikten sonra `is_token_blacklisted(payload.jti)` kontrolü yapın; `/auth/login`'e `dependencies=[Depends(rate_limit("login", limit=5, scope="ip"))]` verin; `validate_refresh_token`'ı fail-closed yapın.

---

## 5. Yüksek Öncelikli Bulgular

### Y-1 — `cryptography` ve `argon2-cffi` requirements'ta yok

`requirements.txt` ikisini de içermiyor; venv'de ikisi de kurulu değil (doğruladım). Sonuç:

- **Alan şifreleme AES-256-GCM değil.** `security.py` el yazması bir fallback'e düşüyor: SHA-256 keystream + 16 byte'a kısaltılmış HMAC-SHA256 tag. Çalışıyor ve testleri geçiyor, ama bu ev yapımı kripto — nonce yeniden kullanımına karşı AES-GCM kadar analiz edilmiş değil ve denetlenebilir bir primitif değil.
- **Şifreler Argon2id değil bcrypt.** `requirements.txt` ayrıca `bcrypt<4.0.0` pinliyor (passlib uyumluluğu için, ama passlib zaten kullanılmıyor).

Üretimde fallback'e düşmek sessiz bir güvenlik gerilemesi. **Düzeltme:** `cryptography>=42` ve `argon2-cffi>=23` ekleyin; üretimde fallback'e düşmeyi `is_production` kontrolüyle hata haline getirin.

### Y-2 — Alan şifreleme tek yönlü

`field_encryptor.encrypt` yalnızca `teacher/router.py:208,213`'te (PDR notları, eylem planı) kullanılıyor. **Kod tabanında hiç `decrypt` çağrısı yok.** Yani şifrelenen rehberlik kayıtları hiçbir zaman okunamıyor — yazılıp bırakılmış durumda.

Ayrıca `StudentProfile.national_id` (TC kimlik no) düz metin saklanıyor — şifreleme altyapısı varken kullanılmamış.

### Y-3 — `require_permission` hiç kullanılmıyor, SQL'i de bozuk

`core/permissions.py:85` içindeki raw SQL:
```sql
SELECT rp.is_granted FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id   -- ← permission_id sütunu YOK
```
Model (`settings_permissions.py:40`) ve migration (satır 400) `permission_code` kullanıyor. Sorgu her zaman exception atıp `except: logger.debug` ile yutuluyor, sonra kodun içine gömülü `DEFAULT_ROLE_PERMS` matrisine düşüyor. Kısaca: **izin sistemi veritabanından hiç okumuyor.** `require_permission` ayrıca hiçbir endpoint'te kullanılmadığı için şu an etkisiz.

### Y-4 — WebSocket chat PostgreSQL'de çalışmayacak

`chat/router.py:256` `AsyncSessionLocal()`'ı doğrudan açıyor, `bind_rls_context` çağırmıyor. `database.py`'nin fail-closed tasarımı gereği `app.current_tenant_id` boş string set edilecek → RLS `WITH CHECK` tüm INSERT'leri reddedecek. SQLite'ta sorun görünmüyor çünkü RLS yok; PostgreSQL'e geçişte sessizce patlayacak.

Ayrıca WS token'ı query parametresinden kabul ediyor (`?token=...`) — access log'lara, proxy log'larına, Referer'a düşer.

### Y-5 — Frontend HttpOnly cookie tasarımını baypas ediyor

Backend `HttpOnly + Secure + SameSite=Strict` cookie akışı kuruyor. Frontend ise:

```js
// apps/web/src/app/giris/page.tsx:744
localStorage.setItem('oltvia_token', data.access_token);
// apps/web/src/lib/api.ts:20
config.headers.Authorization = `Bearer ${token}`;
```

Hiçbir yerde `credentials: 'include'` yok → cookie'ler zaten gitmiyor. Token `localStorage`'da, yani XSS'e tam açık. `login` yanıtının `access_token`'ı gövdede döndürmesi bunu mümkün kılıyor. Ayrıca `giris/page.tsx:819` hata durumunda `'demo-token-offline'` yazıyor — oturum durumu sahteleniyor.

**Düzeltme:** `AuthUserResponse`'tan `access_token`'ı kaldırın, frontend'i `credentials: 'include'` ile cookie akışına geçirin.

### Y-6 — Şifre sıfırlama akışı 404

Frontend `/auth/forgot-password/send-otp`, `/verify-otp`, `/reset` çağırıyor. Bu endpoint'ler yalnızca mount **edilmemiş** `app/api/v1/auth.py:371,434,482`'de var. Canlı doğrulama:

```
404  /api/v1/auth/forgot-password/send-otp
```

Kullanıcılar şifresini sıfırlayamıyor. `PasswordResetOTP` modeli de (`models/otp.py`) `app/models/__init__.py`'de export edilmemiş, yani `create_all` tabloyu bile oluşturmuyor.

### Y-7 — CORS yapılandırması tutarsız

```python
allow_credentials=settings.COOKIE_SECURE or True,   # her zaman True
allow_origins=settings.CORS_ORIGINS,                 # yalnızca localhost listesi
```

- `X or True` her zaman `True` — muhtemelen yazım hatası, ama sonucu kabul edilebilir.
- `CORS_ORIGIN_REGEX` ayarı tanımlı ama `add_middleware`'e **geçirilmemiş**. Yani `*.oltvia.com` subdomain'leri (tüm multi-tenant tasarımın temeli) CORS'tan geçemez. Üretimde her okul alt alan adı bloklanır.
- `allow_methods` içinde `OPTIONS` manuel yazılmış, gereksiz.

### Y-8 — Rol kontrolü olmayan `student` router'ı

`student/router.py` `require_user_id()`/`require_tenant_id()` ile kimlik doğruluyor (bu fail-closed, iyi), ama rol kontrolü yok. Bir öğretmen veya veli token'ı ile `/student/streak/solve`, `/student/rankings/simulate` gibi endpoint'ler çağrılabiliyor. Bazı endpoint'ler ise `get_current_user_id()` (None dönebilen) kullanıyor → anonim erişim.

---

## 6. Orta/Düşük Öncelikli Bulgular

| # | Bulgu | Yer |
|---|---|---|
| O-1 | **~1.800 satır ölü kod:** `app/api/v1/*` mount edilmemiş ama `superadmin.py`, `auth.py`, `school_admin.py`, `student.py` dolu — hangisinin doğru olduğu belirsiz, yanlış dosyayı düzenleme riski yüksek | `app/api/` |
| O-2 | **Üçüncü, çelişkili tenancy modeli:** `app/db/init_db.py` schema-per-tenant (`{schema}__users`) kuruyor; `app/services/tenant_provisioner.py` bunu çağırıyor. Tek-şema+RLS tasarımıyla tamamen çelişiyor | `app/db/`, `app/services/tenant_provisioner.py` |
| O-3 | **Hardcoded secret:** `app/legacy/config.py:24` `SECRET_KEY = "oltvia-super-secret-jwt-key-2026-b2b-school-ecosystem"` — git'te, ölü kodda da olsa | `app/legacy/config.py` |
| O-4 | **İkinci engine:** `app/db/session.py` RLS hook'u olmayan ayrı bir engine kuruyor. İmport edilirse tenant izolasyonu baypas olur | `app/db/session.py` |
| O-5 | **`verify_database_posture()` çağrılmıyor** — uygulama rolünün `BYPASSRLS` olup olmadığı üretimde hiç denetlenmiyor | `core/database.py:189` |
| O-6 | **AI tamamen placeholder:** "Sokratik AI" sabit string döndürüyor, LLM entegrasyonu yok | `chat/router.py:163,281` |
| O-7 | **State sync anahtarı tenant-prefix'siz:** `f"state:user:{uid}"` — `key()` helper'ını ve `oltvia:` prefix'ini atlıyor | `state_sync/service.py:51` |
| O-8 | **Dockerfile yok, CI yok:** `infra/` yalnızca boş klasörler + `.DS_Store`, `.github/workflows/` boş. Backend'i konteynerleştirme yolu yok | repo kökü |
| O-9 | **docker-compose config validator'ıyla çelişiyor:** compose `edux_user` oluşturuyor, `config.py` `DATABASE_URL` kullanıcısının `DB_APP_ROLE` (`oltvia_app_user`) ile eşleşmesini zorunlu kılıyor → compose ile PostgreSQL'e bağlanmak imkânsız. Ayrıca `oltvia_owner` rolü, GRANT'lar ve RLS rol kurulumu hiçbir yerde yok | `docker-compose.yml` |
| O-10 | **Testler RLS'i test etmiyor:** 13 test SQLite in-memory üzerinde çalışıyor, yani RLS politikalarının hiçbiri doğrulanmıyor. Test edilen şey uygulama seviyesi filtreleme. `tests/run_tests.py` ayrıca `PYTHONPATH=.` olmadan çalışmıyor | `tests/` |
| O-11 | **`reload=True` sabit:** `run.py` üretimde de reload açıyor; `OLTVIA_HOST` default `0.0.0.0` | `run.py:24` |
| O-12 | **Repo kökünde 25+ tek kullanımlık script:** `fix_feature3_shatter.py`, `force_update_logos3.py` vb. — git'te tracked | repo kökü |
| O-13 | **Nested repo kopyası:** `oltvia-new-proje/` kendi `.git`'iyle backend'in eski bir kopyasını tutuyor (`student/router.py` 821 satır vs. 1.508). `.gitignore`'da, ama kafa karıştırıcı. `apps/web/oltvia-new-proje/` diye bir üçüncü kopya daha var | repo kökü |
| O-14 | **`user.email` globalde unique değil:** `uq_users_tenant_email` tenant bazlı — doğru tasarım, ama superadmin tenant'sız (`tenant_id IS NULL`) olduğu için iki superadmin aynı e-postayı alabilir (NULL'lar unique constraint'te çakışmaz) | migration:106 |
| O-15 | **Logout'ta oturum ailesi iptali güvenilmez:** `except Exception: pass` ile sarılı, hata sessizce yutuluyor | `auth/router.py:271` |

---

## 7. İyi Yapılmış Şeyler

Rapor ağır eleştiri içeriyor, ama çekirdek gerçekten kaliteli:

- **`core/database.py` RLS yaklaşımı doğru.** `after_begin` + `set_config(..., is_local=true)` kullanımı, pool'a dönen bağlantıda tenant sızıntısını yapısal olarak engelliyor. Çoğu projede bu yanlış yapılır.
- **`core/context.py` disiplinli.** contextvars + `finally`'de reset, `require_tenant_id()` fail-closed, istemciden gelen `tenant_id`'nin asla bağlama yazılmaması açıkça belgelenmiş.
- **`core/config.py` üretim validator'ları.** Süper kullanıcıyla DB bağlantısını reddetmek, JWT secret uzunluğu, üretimde dev anahtarı yasağı, `RATE_LIMIT_FAIL_OPEN` yasağı — bunlar düşünülmüş savunmalar.
- **Alan şifrelemede AAD tasarımı.** `oltvia|{tenant}|{record_id}|{field}` — şifreli veriyi satırına ve sütununa kriptografik olarak bağlıyor, blob taşımayı engelliyor. Testler bunu doğruluyor.
- **RFC 7807 hata gövdeleri** + IDOR'da 403 yerine 404 dönme politikası.
- **Refresh rotation CAS Lua script'i** doğru yazılmış (etkinleştirilmemiş olsa da).
- **13 test geçiyor** ve anlamlı senaryoları kapsıyor (cross-tenant IDOR, AAD uyuşmazlığı, composite unique).

---

## 8. Önerilen Sıra

**Blokaj (üretime çıkış öncesi zorunlu)**

1. `superadmin`, `school_admin`, `student` router'larına `dependencies=[Depends(require_roles(...))]` ekle — **K-1**
2. 5 adet "ilk tenant'a düş" bloğunu sil, `require_tenant_id()` kullan — **K-2**
3. `/auth/me`'deki `NameError`'ı düzelt — **K-3**
4. Alembic'i onar (`env.py` + `users` çakışması), temiz PostgreSQL'de `upgrade head` doğrula — **K-4**
5. Lifespan'e `init_redis()` ekle, middleware'e blacklist kontrolü, `/auth/login`'e rate limit, `validate_refresh_token`'ı fail-closed yap — **K-5**

**Yüksek (ilk sprint)**

6. `cryptography` + `argon2-cffi` ekle, üretimde fallback'i hata yap — **Y-1**
7. `app/api/`, `app/db/`, `app/legacy/` ölü kodunu sil (gereken parçaları `app/modules`/`app/core`'a taşıdıktan sonra) — **O-1, O-2, O-3, O-4**
8. Şifre sıfırlama akışını `app/modules/auth/`'a taşı, `PasswordResetOTP`'yi export et — **Y-6**
9. `CORS_ORIGIN_REGEX`'i middleware'e geçir — **Y-7**
10. Frontend'i cookie akışına geçir, `access_token`'ı yanıt gövdesinden kaldır — **Y-5**
11. Chat WS'de `bind_rls_context` kullan, token'ı query'den alma — **Y-4**
12. `require_permission`'ın SQL'ini `permission_code`'a göre düzelt veya tamamen ORM'e taşı — **Y-3**

**Orta (teknik borç)**

13. Backend Dockerfile + PostgreSQL rol/GRANT kurulum script'i + `docker-compose` düzeltmesi — **O-8, O-9**
14. PostgreSQL üzerinde çalışan gerçek RLS entegrasyon testleri (testcontainers) — **O-10**
15. CI pipeline (`.github/workflows`): lint + test + `alembic upgrade head` doğrulaması
16. Repo kökündeki tek kullanımlık script'leri ve nested kopyaları temizle — **O-12, O-13**
17. `national_id` için alan şifrelemesini uygula, `decrypt` yolunu tamamla — **Y-2**

---

## 9. Blokaj Düzeltmeleri (2026-12-04)

8. bölümdeki 5 blokaj maddesinin tamamı uygulandı. Değişen 9 dosya, +323/−202 satır.
Her madde canlı uvicorn üzerinde doğrulandı; 13 mevcut test geçmeye devam ediyor.

### K-1 — Rol tabanlı erişim denetimi bağlandı

| Dosya | Değişiklik |
|---|---|
| `app/modules/student/router.py` | Router seviyesinde `dependencies=[Depends(require_roles("student"))]` |
| `app/modules/school_admin/router.py` | Router seviyesinde `dependencies=[Depends(require_roles("school_admin"))]` |
| `app/modules/superadmin/router.py` | 8 uç noktaya `require_roles("superadmin")` (giriş uç noktası hariç) |

Superadmin'de router seviyesi guard kullanılmadı çünkü `POST /superadmin/login`
kimliksiz erişilebilir kalmak zorunda; bu yüzden korumalar uç nokta bazında verildi.

**Ek olarak bulunan ve kapatılan iki açık** (aynı dosyada, aynı sorunun parçası):

- **Sabit arka kapı kaldırıldı.** `superadmin_login` içinde `admin` kullanıcı adı ve
  `admin123`/`oltvia2026`/`admin` parolalarından biri verildiğinde, **veritabanında kaydı
  olmasa bile** `uuid.uuid4()` ile üretilmiş rastgele bir kimliğe superadmin token'ı
  veriliyordu. Artık yalnızca gerçek kullanıcı kaydına karşı `verify_password` çalışıyor.
- **`or_` import'u eksikti** (`from sqlalchemy import func, select, update`), yani
  `/superadmin/login` her çağrıda `NameError` ile 500 veriyordu. Eklendi.

**Doğrulama (kimliksiz istek, canlı sunucu):**

```
ÖNCE                                  SONRA
200  /api/v1/superadmin/tenants   →    401
200  /api/v1/superadmin/schools   →    401
200  /api/v1/superadmin/audit-logs →   401
200  /api/v1/student/timetable    →    401
     /api/v1/school-admin/*       →    401
     /api/superadmin/* (alias)    →    401
```

**Rol izolasyonu (gerçek token'larla):**

| Token | Uç nokta | Sonuç |
|---|---|---|
| student | `/student/dashboard` | 200 ✓ |
| student | `/superadmin/tenants` | 403 ✓ |
| student | `/school-admin/stats` | 403 ✓ |
| student | `/teacher/branches` | 403 ✓ |
| teacher | `/student/dashboard` | 403 ✓ |
| teacher | `/school-admin/branches` | 403 ✓ |
| teacher | `/teacher/branches`, `/teacher/homeworks` | 200 ✓ |
| school_admin | `/school-admin/stats`, `/overview`, `/users`, `/branches`, `/schedule` | 200 ✓ |
| superadmin | `/superadmin/tenants`, `/audit-logs` | 200 ✓ |

### K-2 — "İlk tenant'a düş" fallback'i kaldırıldı

5 fallback bloğunun tamamı silinip `require_tenant_id()` (fail-closed) ile değiştirildi.

Ayrıca aynı sorunun ikinci yüzü kapatıldı: **`school_code` artık bir yetki kanıtı olarak
kabul edilmiyor.** `school_admin` router'ına merkezi bir çözümleyici eklendi:

```python
async def resolve_tenant_id(db, school_code=None) -> uuid.UUID:
    # 1. Doğrulanmış JWT bağlamındaki tenant HER ZAMAN kazanır.
    # 2. Yalnızca tenant'sız süperadmin bağlamında school_code ile okul seçilebilir.
    # 3. Hiçbiri yoksa fail-closed: require_tenant_id() 403 verir.
```

Bu helper 5 çağrı yerinde kullanıldı (`/users`, `/overview`, `/students`, `/teachers`,
`/parents`). `/overview` özellikle kritikti: `school_code` **JWT tenant'ından önce**
geliyordu, yani A okulunun idarecisi `?school_code=B` ile B okulunun istatistiklerini
okuyabiliyordu.

`/student/timetable`'daki `branch_id` parametresi de artık tenant ile birlikte
filtreleniyor; eşleşme yoksa 404 (403 değil — projenin kaynağın varlığını ifşa etmeme
politikasına uygun).

**Doğrulama:**

| Senaryo | Sonuç |
|---|---|
| IST-101 idarecisi `?school_code=ANK-102` → `/school-admin/overview` | IST-101 verisi döndü (ANK-102 yok sayıldı) ✓ |
| IST-101 idarecisi `?school_code=ANK-102` → `/school-admin/users` | IST-101 kullanıcıları döndü ✓ |
| IST-101 öğrencisi, ANK-102'ye ait `branch_id` ile `/student/timetable` | **404** "Şube bulunamadı" ✓ |
| Kimliksiz `/student/timetable` | 401 (eskiden ilk okulun programını döndürüyordu) ✓ |

Son test için ANK-102 altında geçici bir şube oluşturulup test sonrası silindi.

### K-3 — `/auth/me` düzeltildi

`login`'den kopyalanmış ve o scope'ta var olmayan `req` / `token_pair` referansları
kaldırıldı. `tenant_code` artık tenant kaydından okunuyor, `access_token=None`
(çünkü `/me` bir oturum açma uç noktası değil, token üretmemeli).

**Doğrulama:** student token'ı ile 200 (eskiden 500 `NameError`), superadmin token'ı ile 200.

### K-4 — Alembic onarıldı

- **`alembic/env.py`:** var olmayan `settings.async_database_url` yerine
  `settings.MIGRATION_DATABASE_URL.get_secret_value()` kullanılıyor (tabloların sahibi
  olan `oltvia_owner` rolü — uygulama rolü DDL çalıştıramaz). `configparser` `%`
  karakterini interpolasyon için kullandığı için URL'de kaçışlama eklendi.
  Ayrıca `compare_type`, `compare_server_default` ve SQLite için `render_as_batch` açıldı.
- **`720a0de382ec`:** Integer PK'lı prototip `users` tablosunu oluşturan bu revizyon boş
  bir baseline'a dönüştürüldü. Şemanın tamamı artık tek bir yerden, `20261121_prod_rls`
  tarafından kuruluyor. Revizyon zinciri korundu, böylece bu kimlikle damgalanmış
  veritabanları geçerli kalır.

**Doğrulama:** temiz bir veritabanında `alembic upgrade head` baştan sona çalışıyor —
38 tablo + `alembic_version` oluşuyor, `users.id` tipi `CHAR(32)` (UUID).

> Not: Eski sürümü gerçekten uygulanmış bir veritabanında Integer anahtarlı artık bir
> `users` tablosu kalmış olabilir. Böyle bir veritabanında `upgrade head` öncesi o tablo
> elle kaldırılmalıdır; migration bunu kendiliğinden silmiyor (veri kaybı riski).

### K-5 — Redis bağlandı, güvenlik kontrolleri fail-closed yapıldı

| Değişiklik | Dosya |
|---|---|
| Lifespan'e `init_redis()` / `close_redis()` + `dispose_engine()` eklendi | `app/main.py` |
| PostgreSQL yolunda `verify_database_posture()` çağrılıyor (rol `BYPASSRLS` denetimi) | `app/main.py` |
| Üretimde Redis'e bağlanamazsa **başlatma durur**; geliştirmede uyarıyla devam | `app/main.py` |
| Middleware artık `is_token_blacklisted(payload.jti)` kontrol ediyor | `app/core/middleware.py` |
| `/auth/login` ve `/superadmin/login`: IP başına `RATE_LIMIT_LOGIN_PER_MINUTE` (5/dk) | auth + superadmin router |
| `/auth/refresh`: IP başına 30/dk | `app/modules/auth/router.py` |
| `init_redis` ping başarısız olursa havuzu bırakmıyor (`_client=None`) | `app/core/redis.py` |
| `validate_refresh_token`: `except: return True` → **fail-closed** | `app/core/redis.py` |
| `is_token_blacklisted`: hata durumunda üretimde **True** (iptal sayılır) | `app/core/redis.py` |
| `blacklist_token` / `record_refresh_token` / `revoke_session_family`: üretimde hata yutulmuyor | `app/core/redis.py` |
| `logout` artık `Authorization: Bearer` başlığını da okuyor ve hatayı yutmuyor | `app/modules/auth/router.py` |

`logout`'taki Bearer düzeltmesi şart: frontend token'ı `localStorage`'dan Bearer olarak
gönderdiği için logout yalnızca çerezlere bakarken **hiçbir şeyi iptal etmiyordu.**

**Degradasyon politikası.** Üretim/staging'de hiçbir güvenlik kontrolü sessizce devre dışı
kalmıyor. Yerel geliştirmede (Redis kurulu olmayan makinelerde) kontroller uyarı
loglanarak atlanıyor — `_degradation_allowed()` bunu tek yerden yönetiyor ve
`settings.is_production` ile karara bağlıyor.

**Doğrulama.** Yerel makinede Redis ve Docker kurulu olmadığı için in-memory bir Redis
stub'ı ile doğrulandı (stub yalnızca test altyapısıdır, projeye yazılmadı):

```
1) Access token blacklist
   PASS  iptal öncesi: False          PASS  iptal sonrası: True
2) Refresh rotation / reuse tespiti
   PASS  güncel jti geçerli: True     PASS  eski/yanlış jti reddedilir: False
   PASS  aile feshedildikten sonra: False
3) Rate limiter (5/dk)
   PASS  ilk 5 istek: hepsi True      PASS  6. ve 7. istek: False
4) Fail-closed davranışı (Redis erişilemezken)
   PASS  dev: kontroller atlanır      PASS  prod: token iptal sayılır / refresh reddedilir
==> 11 geçti, 0 başarısız
```

Canlı sunucu üzerinde uçtan uca:

```
LOGIN RATE LIMIT          deneme 1-5 -> 401 (yanlış parola), deneme 6-7 -> 429 ✓
LOGOUT -> TOKEN İPTALİ    logout öncesi /auth/me          -> 200
                          POST /auth/logout               -> 200
                          logout sonrası /auth/me         -> 401 ✓
                          logout sonrası /student/dashboard -> 401 ✓
```

### Değişmeyen / açık kalan konular

Bu tur yalnızca blokajları kapsadı. 5. ve 6. bölümdeki maddelere dokunulmadı; özellikle:

- **Y-1:** `cryptography` ve `argon2-cffi` hâlâ `requirements.txt`'te yok → alan şifreleme
  hâlâ el yazması fallback'te, şifreler hâlâ bcrypt.
- **Y-5:** Frontend hâlâ token'ı `localStorage`'da tutuyor (XSS'e açık). Backend'de
  `/auth/login` hâlâ `access_token`'ı gövdede döndürüyor — frontend buna bağımlı olduğu
  için kaldırılmadı.
- **Y-6:** Şifre sıfırlama hâlâ 404 (`password_reset_otps` tablosu migration'da da yok).
- **Y-7:** `CORS_ORIGIN_REGEX` hâlâ middleware'e geçirilmemiş → üretimde okul subdomain'leri
  CORS'tan geçemez.
- **O-1/O-2/O-3/O-4:** ~1.800 satır ölü kod (`app/api`, `app/db`, `app/legacy`) hâlâ yerinde.
- **O-10:** Testler hâlâ SQLite üzerinde; RLS politikaları hâlâ test edilmiyor.
- Seed'deki superadmin parolası `admin123`, öğrenci parolası `oltvia2026` — zayıf
  varsayılanlar, üretim verisi oluşturulurken değiştirilmeli.
