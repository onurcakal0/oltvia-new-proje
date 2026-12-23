/**
 * OLTVIA — Oturum ve kullanıcıya özel tarayıcı verisi.
 *
 * Tarayıcıda saklanan her kişisel anahtar kullanıcı kimliğiyle ayrılır ve çıkışta
 * silinir; böylece aynı bilgisayarı kullanan iki öğrenci birbirinin verisini görmez.
 * Kalıcı kayıt backend'dedir, buradaki kopya yalnızca hızlı açılış içindir.
 */

/** Kişisel verinin saklandığı anahtarların ön ekleri. */
const PERSONAL_PREFIXES = [
  'oltvia_student_streak',
  'oltvia_equipped_frame',
  'oltvia_daily_roadmap',
  'oltvia_zkitap_history',
  'oltvia_pdr_technique_counts',
  'oltvia_oltvai_chat',
  'oltvia_focus_session',
];

const SESSION_KEYS = ['oltvia_token', 'edux_token', 'oltvia_user', 'oltvia_active_school_code'];

export function getCurrentUserId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const user = JSON.parse(localStorage.getItem('oltvia_user') || 'null');
    return typeof user?.id === 'string' ? user.id : null;
  } catch {
    return null;
  }
}

/** Anahtarı oturum sahibine özel hale getirir. */
export function userKey(base: string): string {
  return `${base}:${getCurrentUserId() ?? 'misafir'}`;
}

/**
 * Oturumu ve tarayıcıdaki tüm kişisel veriyi siler. Tema gibi cihaz tercihleri kalır.
 * Hem çıkışta hem yeni girişten hemen önce çağrılır (oturumu düşen kullanıcı çıkış yapmamış olabilir).
 */
export function clearSession(): void {
  if (typeof window === 'undefined') return;
  for (const store of [localStorage, sessionStorage]) {
    for (const key of Object.keys(store)) {
      if (SESSION_KEYS.includes(key) || PERSONAL_PREFIXES.some((p) => key.startsWith(p))) {
        store.removeItem(key);
      }
    }
  }
}

export function logout(): void {
  clearSession();
  window.location.href = '/giris';
}
