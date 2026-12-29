/**
 * OLTVIA — Yetkili backend istek yardımcısı.
 *
 * Backend'in tüm /api/v1 uç noktaları (giriş ve şifre sıfırlama hariç) kimlik
 * doğrulaması ister. Bileşenler ham `fetch` kullandığı için Authorization
 * başlığı gönderilmiyordu ve istekler 401 dönüyordu; bu da bileşenlerin sabit
 * varsayılan verilerine düşmesine yol açıyordu (örn. ders programında
 * "0 planlanmış ders").
 *
 * Tüm backend çağrıları buradan geçer.
 */

export const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8001";

/** Çevrimdışı/demo oturumlarda yazılan sahte jeton; backend'e gönderilmez. */
const DEMO_TOKEN_MARKER = "demo-token";

/**
 * Oturum jetonunu döndürür.
 *
 * İki anahtar da okunur: giriş ekranı jetonu hem `oltvia_token` hem
 * `edux_token` altına yazıyor ve kod tabanında ikisi de kullanılıyor.
 */
export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const token =
      localStorage.getItem("oltvia_token") || localStorage.getItem("edux_token");
    if (!token || token.includes(DEMO_TOKEN_MARKER)) return null;
    return token;
  } catch {
    // Gizli sekme veya engellenmiş site verisi
    return null;
  }
}

/** Oturum açılmış mı (gerçek jeton var mı). */
export function isAuthenticated(): boolean {
  return getAuthToken() !== null;
}

/**
 * Authorization başlığı eklenmiş `fetch`.
 *
 * `input` mutlak bir URL olabilir veya `/api/v1/...` gibi göreli bir yol
 * olabilir; göreli yollar BACKEND_URL ile birleştirilir.
 */
export async function authFetch(
  input: string,
  init: RequestInit = {},
): Promise<Response> {
  const url = /^https?:\/\//i.test(input) ? input : `${BACKEND_URL}${input}`;

  const headers = new Headers(init.headers);

  const token = getAuthToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  // SuperAdmin seçili okulu yönetirken hedef okulu bildirir; normal rollerde
  // backend JWT içindeki tenant_id'yi esas alır ve bu başlığı yok sayar.
  if (typeof window !== "undefined" && !headers.has("X-School-Code")) {
    try {
      const activeSchool = localStorage.getItem("oltvia_active_school_code");
      if (activeSchool) headers.set("X-School-Code", activeSchool);
    } catch {
      // storage kapalıysa sessizce geç
    }
  }

  // Gövdeli isteklerde çağıranın verdiği Content-Type korunur, yoksa JSON kabul edilir.
  // FormData'da Content-Type'ı tarayıcı (multipart sınır değeriyle) kendisi koyar.
  const isFormData = typeof FormData !== "undefined" && init.body instanceof FormData;
  if (init.body !== undefined && !isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  return fetch(url, { ...init, headers });
}

/**
 * `authFetch` + JSON çözümleme.
 *
 * Yanıt başarısızsa `null` döner; 401/403 durumunda konsola tek satır uyarı
 * yazar, böylece "veri gelmiyor" durumu sessizce sabit varsayılanlara
 * düşmek yerine fark edilir.
 */
export async function authFetchJson<T = unknown>(
  input: string,
  init: RequestInit = {},
): Promise<T | null> {
  try {
    const res = await authFetch(input, init);
    if (res.status === 401 || res.status === 403) {
      console.warn(
        `[OLTVIA] Yetkisiz istek (${res.status}): ${input} — oturum açılmamış veya jeton geçersiz.`,
      );
      return null;
    }
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch (err) {
    console.warn(`[OLTVIA] İstek başarısız: ${input}`, err);
    return null;
  }
}
