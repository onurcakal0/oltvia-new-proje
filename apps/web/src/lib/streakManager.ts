/**
 * Oltvia Öğrenci Günlük Zincir Kırma ve Giriş Serisi Takipçisi (Streak Manager)
 * 
 * - Öğrencinin sisteme her gün girişini gerçek zamanlı takip eder.
 * - Günlük girişleri localStorage ve event-bus üzerinden senkronize tutar.
 * - Arka arkaya girilen günleri hesaplar, zincir durumunu ve günlük soru hedeflerini yönetir.
 * - GitHub tarzı aktiflik seviyeleri (dakika bazlı) ve profil avatar çerçevelerini yönetir.
 */

import { authFetch } from './authFetch';
import { userKey } from './session';

export interface HistoryDayRecord {
  date: string;       // YYYY-MM-DD
  dayIndex: number;   // 1, 2, 3...
  target: number;     // 100
  solved: number;     // 145
  activeMinutes: number; // 95 dk
  streakCount: number;
  isCompleted: boolean;
}

export interface MilestoneItem {
  days: number;
  title: string;
  desc: string;
  icon: string;
  frameId: string;
  frameName: string;
  frameColor: string;
  frameRingStyle: string;
}

// 20 Kapsamlı ve Çeşitlendirilmiş Haftalık Zincir Hedefi & Profil Çerçeveleri (Her 1 Hafta = 7 Gün)
export const MILESTONES: MilestoneItem[] = [
  { days: 7, title: 'İlk Hafta', desc: 'İlk 7 gününü kesintisiz tamamladın, ritmin başladı!', icon: '🌱', frameId: 'spark_bronze', frameName: 'Bronz Kıvılcım Çerçevesi', frameColor: '#B88B46', frameRingStyle: 'ring-2 ring-amber-600/70 shadow-[0_0_12px_rgba(184,139,70,0.5)]' },
  { days: 14, title: 'Kararlılık Ateşi', desc: '2 hafta boyunca zinciri hiç kırmadın.', icon: '🕯️', frameId: 'flame_amber', frameName: 'Kehribar Işıltı Çerçevesi', frameColor: '#D1AE74', frameRingStyle: 'ring-2 ring-amber-500 shadow-[0_0_14px_rgba(209,174,116,0.6)]' },
  { days: 21, title: 'Alışkanlık Kıvılcımı', desc: '21 günlük kuralı aştın, disiplin artık refleksin.', icon: '🔥', frameId: 'fire_starter', frameName: 'Mercan Alev Çerçevesi', frameColor: '#B79A66', frameRingStyle: 'ring-2 ring-orange-500 shadow-[0_0_15px_rgba(198,117,95,0.7)]' },
  { days: 28, title: 'İlk Ay Eşiği', desc: '4 haftalık kesintisiz çalışma ivmesi yakaladın.', icon: '⚡', frameId: 'momentum_spark', frameName: 'Altın Momentum Çerçevesi', frameColor: '#D7B782', frameRingStyle: 'ring-2 ring-yellow-400 shadow-[0_0_14px_rgba(215,183,130,0.7)]' },
  { days: 35, title: 'Ritim Ustası', desc: '5 haftadır çalışma düzeninden ödün vermedin.', icon: '🎯', frameId: 'rhythm_purple', frameName: 'Ametist Ritim Çerçevesi', frameColor: '#728BA4', frameRingStyle: 'ring-2 ring-purple-500 shadow-[0_0_16px_rgba(114,139,164,0.7)]' },
  { days: 42, title: 'Derin Odak', desc: '6 haftalık düzenli tempo ile netlerin yükseliyor.', icon: '🔮', frameId: 'aura_indigo', frameName: 'Mistik İndigo Çerçevesi', frameColor: '#647F9A', frameRingStyle: 'ring-2 ring-indigo-500 shadow-[0_0_16px_rgba(100,127,154,0.7)]' },
  { days: 49, title: 'Yörünge Dengesi', desc: '7 haftalık kusursuz istikrar döngüsü.', icon: '⭕', frameId: 'fire_ring', frameName: 'Yörünge Işık Çerçevesi', frameColor: '#D38B77', frameRingStyle: 'ring-[3px] ring-orange-500 shadow-[0_0_18px_rgba(211,139,119,0.8)]' },
  { days: 56, title: 'Odak Kalkanı', desc: '8 haftalık dikkat zırhı artık sarsılmıyor.', icon: '🛡️', frameId: 'shield_emerald', frameName: 'Zümrüt Kalkan Çerçevesi', frameColor: '#8FA491', frameRingStyle: 'ring-[3px] ring-emerald-500 shadow-[0_0_16px_rgba(143,164,145,0.7)]' },
  { days: 63, title: 'Çelik İrade', desc: '9 hafta kesintisiz disiplin serisi.', icon: '⚔️', frameId: 'steel_will', frameName: 'Platin Çelik Çerçeve', frameColor: '#90A4B8', frameRingStyle: 'ring-[3px] ring-slate-300 dark:ring-slate-100 shadow-[0_0_16px_rgba(255,255,255,0.7)]' },
  { days: 70, title: 'Fırtına Süvarisi', desc: '10 haftadır sınav hazırlığında zirve temposu.', icon: '🌪️', frameId: 'storm_rider', frameName: 'Buzul Fırtına Çerçevesi', frameColor: '#91A6B9', frameRingStyle: 'ring-[3px] ring-cyan-400 shadow-[0_0_18px_rgba(145,166,185,0.8)]' },
  { days: 77, title: 'Zihin Akışı', desc: '11 haftalık istikrarlı öğrenme akışı.', icon: '🧠', frameId: 'mind_flow', frameName: 'Nöron Işıltısı Çerçevesi', frameColor: '#C97962', frameRingStyle: 'ring-[3px] ring-pink-500 shadow-[0_0_18px_rgba(201,121,98,0.8)]' },
  { days: 84, title: 'Gümüş Zincir', desc: '12 hafta (3 ay) boyunca kırılmayan zincir.', icon: '⛓️', frameId: 'silver_chain', frameName: 'Gümüş Zincir Çerçevesi', frameColor: '#DBD4BF', frameRingStyle: 'ring-[3px] ring-slate-200 shadow-[0_0_16px_rgba(219,212,191,0.8)]' },
  { days: 91, title: 'Prizma Tacı', desc: '13 haftalık üst düzey çalışma disiplini.', icon: '👑', frameId: 'legend_crown', frameName: 'Altın Prizma Çerçevesi', frameColor: '#D7B782', frameRingStyle: 'ring-[3px] ring-yellow-400 shadow-[0_0_22px_rgba(215,183,130,0.9)]' },
  { days: 98, title: 'Güneş Patlaması', desc: '14 haftalık kesintisiz akademik enerji.', icon: '☀️', frameId: 'solar_flare', frameName: 'Solar Prizma Çerçevesi', frameColor: '#D1AE74', frameRingStyle: 'ring-[3px] ring-amber-400 shadow-[0_0_20px_rgba(209,174,116,0.9)]' },
  { days: 105, title: 'Nova Işıltısı', desc: '15 haftadır her gün hedeflerine bir adım daha yakın.', icon: '🌟', frameId: 'starlight_nova', frameName: 'Yıldız Tozu Nova Çerçevesi', frameColor: '#6B859F', frameRingStyle: 'ring-[3px] ring-violet-500 shadow-[0_0_20px_rgba(107,133,159,0.9)]' },
  { days: 112, title: 'YKS Maratoncusu', desc: '16 hafta boyunca disiplininden hiç taviz vermedin.', icon: '🏃‍♂️', frameId: 'marathon_flame', frameName: 'Kızıl Spektrum Çerçevesi', frameColor: '#C4725B', frameRingStyle: 'ring-[3px] ring-red-500 shadow-[0_0_20px_rgba(196,114,91,0.9)]' },
  { days: 119, title: 'Sarsılmaz Zirve', desc: '17 haftalık irade — hiçbir engel seni durduramadı.', icon: '🏔️', frameId: 'mountain_peak', frameName: 'Elmas Zirve Çerçevesi', frameColor: '#A0B1C2', frameRingStyle: 'ring-[3px] ring-sky-400 shadow-[0_0_20px_rgba(160,177,194,0.9)]' },
  { days: 126, title: 'Kristal Efsane', desc: '18 haftalık saf ve berrak çalışma istikrarı.', icon: '💎', frameId: 'diamond_crystal', frameName: 'İridyum Kristal Çerçeve', frameColor: '#8FA4B8', frameRingStyle: 'ring-[3px] ring-purple-300 shadow-[0_0_22px_rgba(143,164,184,0.9)]' },
  { days: 133, title: 'Şampiyonlar Ligi', desc: '19 haftalık üstün disiplin ve kararlılık anıtı.', icon: '💯', frameId: 'century_gold', frameName: 'Kraliyet Spektrum Çerçevesi', frameColor: '#E0C698', frameRingStyle: 'ring-[3px] ring-amber-300 shadow-[0_0_24px_rgba(224,198,152,1)]' },
  { days: 140, title: 'Titan İradesi', desc: '20 haftalık efsanevi seri — zirveyi kendin inşa ettin.', icon: '🔱', frameId: 'titan_lightning', frameName: 'Titan Aurora Grandmaster', frameColor: '#C6755E', frameRingStyle: 'ring-[3px] ring-rose-500 shadow-[0_0_25px_rgba(198,117,94,1)]' },
];

export interface StudentStreakData {
  currentStreak: number;
  longestStreak: number;
  lastLoginDate: string; // YYYY-MM-DD
  loginDates: string[];  // YYYY-MM-DD listesi
  targetQuestions: number;
  solvedToday: number;
  dailyQuestions: Record<string, number>; // date -> count
  dailyActiveMinutes: Record<string, number>; // date -> minutes
  dailyHistory: HistoryDayRecord[]; // Gün gün kayıt listesi
  equippedAvatarFrame: string; // Kuşanılan çerçeve ID'si
  lastUpdated: string;
}

const STORAGE_KEY = 'oltvia_student_streak';
const FRAME_STORAGE_KEY = 'oltvia_equipped_frame';

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  (typeof window !== 'undefined' ? `http://${window.location.hostname}:8001` : 'http://localhost:8001');

/**
 * Backend'den öğrencinin gerçek verilerini çeker ve yerel depolama ile senkronize eder.
 */
export async function syncStreakFromBackend(): Promise<StudentStreakData | null> {
  if (typeof window === 'undefined') return null;

  try {
    const token = localStorage.getItem('oltvia_token') || localStorage.getItem('edux_token');
    const activeSchoolCode = localStorage.getItem('oltvia_active_school_code') || 'IST-101';
    let emailParam = '';

    try {
      const userRaw = localStorage.getItem('oltvia_user');
      if (userRaw) {
        const u = JSON.parse(userRaw);
        if (u.email) emailParam = u.email;
      }
    } catch {
      // ignore
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token && !token.includes('demo-token')) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const query = new URLSearchParams();
    if (activeSchoolCode) query.set('school_code', activeSchoolCode);
    if (emailParam) query.set('email', emailParam);

    const res = await authFetch(`${BACKEND_URL}/api/v1/student/streak?${query.toString()}`, {
      headers,
    });

    if (res.ok) {
      const remote = await res.json();
      const updated: StudentStreakData = {
        currentStreak: remote.currentStreak ?? 5,
        longestStreak: remote.longestStreak ?? 14,
        lastLoginDate: remote.lastLoginDate ?? getTodayStr(),
        loginDates: remote.loginDates ?? [],
        targetQuestions: remote.targetQuestions ?? 100,
        solvedToday: remote.solvedToday ?? 0,
        dailyQuestions: remote.dailyQuestions ?? {},
        dailyActiveMinutes: remote.dailyActiveMinutes ?? {},
        dailyHistory: remote.dailyHistory ?? [],
        equippedAvatarFrame: remote.equippedAvatarFrame ?? 'spark_bronze',
        lastUpdated: remote.lastUpdated ?? new Date().toISOString(),
      };

      localStorage.setItem(userKey(STORAGE_KEY), JSON.stringify(updated));
      localStorage.setItem(userKey(FRAME_STORAGE_KEY), updated.equippedAvatarFrame);

      dispatchStreakUpdate(updated);
      window.dispatchEvent(
        new CustomEvent('oltvia_frame_updated', {
          detail: { frameId: updated.equippedAvatarFrame },
        })
      );

      return updated;
    }
  } catch (err) {
    console.warn("Backend streak senkronizasyonu yapılamadı, yerel veriler kullanılıyor:", err);
  }
  return null;
}

export function getTodayStr(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDaysDiff(dateStr1: string, dateStr2: string): number {
  const d1 = new Date(dateStr1 + 'T00:00:00');
  const d2 = new Date(dateStr2 + 'T00:00:00');
  const diffTime = d2.getTime() - d1.getTime();
  return Math.round(diffTime / (1000 * 60 * 60 * 24));
}

export function formatDateToIso(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Backend verisi gelene kadar gösterilen boş başlangıç; uydurma ilerleme içermez. */
function createDefaultStreakData(): StudentStreakData {
  return {
    currentStreak: 0,
    longestStreak: 0,
    lastLoginDate: getTodayStr(),
    loginDates: [],
    targetQuestions: 100,
    solvedToday: 0,
    dailyQuestions: {},
    dailyActiveMinutes: {},
    dailyHistory: [],
    equippedAvatarFrame: 'spark_bronze',
    lastUpdated: new Date().toISOString(),
  };
}

/**
 * Mevcut seri verilerini okur
 */
export function getStreakData(): StudentStreakData {
  if (typeof window === 'undefined') {
    return createDefaultStreakData();
  }

  try {
    const raw = localStorage.getItem(userKey(STORAGE_KEY));
    if (!raw) {
      const initial = createDefaultStreakData();
      localStorage.setItem(userKey(STORAGE_KEY), JSON.stringify(initial));
      return initial;
    }
    const parsed: StudentStreakData = JSON.parse(raw);
    
    // Gerekli yeni alanları kontrol et ve eksikse doldur
    if (!parsed.dailyActiveMinutes) {
      parsed.dailyActiveMinutes = createDefaultStreakData().dailyActiveMinutes;
    }
    if (!parsed.dailyHistory || parsed.dailyHistory.length === 0) {
      parsed.dailyHistory = createDefaultStreakData().dailyHistory;
    }
    if (!parsed.equippedAvatarFrame) {
      parsed.equippedAvatarFrame = 'spark_bronze';
    }

    return parsed;
  } catch (e) {
    return createDefaultStreakData();
  }
}

/**
 * Girişi sisteme kaydeder ve seriyi günceller
 */
export function recordStudentLogin(): StudentStreakData {
  if (typeof window === 'undefined') return createDefaultStreakData();

  const data = getStreakData();
  const todayStr = getTodayStr();

  if (!data.loginDates.includes(todayStr)) {
    data.loginDates.push(todayStr);
  }

  // Bugün aktif kalma dakikasını en az 30 dk veya mevcut + 5 dk olarak kaydet
  if (!data.dailyActiveMinutes[todayStr]) {
    data.dailyActiveMinutes[todayStr] = 45;
  }

  if (data.lastLoginDate === todayStr) {
    // Bugün zaten giriş yapılmış
    ensureTodayInHistory(data, todayStr);
    localStorage.setItem(userKey(STORAGE_KEY), JSON.stringify(data));
    dispatchStreakUpdate(data);
    return data;
  }

  const diff = getDaysDiff(data.lastLoginDate, todayStr);

  if (diff === 1) {
    // Dün girilmiş, bugün de girildi: Seri 1 artar!
    data.currentStreak += 1;
    if (data.currentStreak > data.longestStreak) {
      data.longestStreak = data.currentStreak;
    }
  } else if (diff > 1) {
    // 1 günden fazla ara verildi: Zincir kırıldı, bugünden itibaren 1'den başlar
    data.currentStreak = 1;
  }

  data.lastLoginDate = todayStr;
  data.lastUpdated = new Date().toISOString();

  if (data.dailyQuestions[todayStr] === undefined) {
    data.dailyQuestions[todayStr] = 0;
  }
  data.solvedToday = data.dailyQuestions[todayStr];

  ensureTodayInHistory(data, todayStr);

  localStorage.setItem(userKey(STORAGE_KEY), JSON.stringify(data));
  dispatchStreakUpdate(data);
  return data;
}

function ensureTodayInHistory(data: StudentStreakData, todayStr: string) {
  const existingIndex = data.dailyHistory.findIndex(h => h.date === todayStr);
  const currentSolved = data.dailyQuestions[todayStr] || data.solvedToday || 0;
  const currentTarget = data.targetQuestions || 100;
  const activeMins = data.dailyActiveMinutes[todayStr] || 45;

  if (existingIndex >= 0) {
    data.dailyHistory[existingIndex].solved = currentSolved;
    data.dailyHistory[existingIndex].target = currentTarget;
    data.dailyHistory[existingIndex].activeMinutes = activeMins;
    data.dailyHistory[existingIndex].streakCount = data.currentStreak;
    data.dailyHistory[existingIndex].isCompleted = currentSolved >= currentTarget;
  } else {
    data.dailyHistory.push({
      date: todayStr,
      dayIndex: data.dailyHistory.length + 1,
      target: currentTarget,
      solved: currentSolved,
      activeMinutes: activeMins,
      streakCount: data.currentStreak,
      isCompleted: currentSolved >= currentTarget,
    });
  }
}

/**
 * Günlük hedefi güncelleme (Yerel + Backend DB Kaydı)
 */
export function setDailyTarget(target: number): StudentStreakData {
  const data = getStreakData();
  data.targetQuestions = target;
  data.lastUpdated = new Date().toISOString();

  const todayStr = getTodayStr();
  ensureTodayInHistory(data, todayStr);

  localStorage.setItem(userKey(STORAGE_KEY), JSON.stringify(data));
  dispatchStreakUpdate(data);

  // Backend veritabanına asenkron kalıcı kaydet
  if (typeof window !== 'undefined') {
    const activeSchoolCode = localStorage.getItem('oltvia_active_school_code') || 'IST-101';
    let emailParam = '';
    try {
      const userRaw = localStorage.getItem('oltvia_user');
      if (userRaw) emailParam = JSON.parse(userRaw).email || '';
    } catch {
      // ignore
    }

    authFetch(`${BACKEND_URL}/api/v1/student/streak/target`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        target,
        school_code: activeSchoolCode,
        email: emailParam,
      }),
    }).catch((err) => console.warn('Hedef backend senkronizasyon hatası:', err));
  }

  return data;
}

/**
 * Profil Çerçevesi Kuşanma (Yerel + Backend DB Kaydı)
 */
export function equipAvatarFrame(frameId: string): StudentStreakData {
  const data = getStreakData();
  data.equippedAvatarFrame = frameId;
  data.lastUpdated = new Date().toISOString();

  if (typeof window !== 'undefined') {
    localStorage.setItem(userKey(STORAGE_KEY), JSON.stringify(data));
    localStorage.setItem(userKey(FRAME_STORAGE_KEY), frameId);
    window.dispatchEvent(new CustomEvent('oltvia_frame_updated', { detail: { frameId } }));

    const activeSchoolCode = localStorage.getItem('oltvia_active_school_code') || 'IST-101';
    let emailParam = '';
    try {
      const userRaw = localStorage.getItem('oltvia_user');
      if (userRaw) emailParam = JSON.parse(userRaw).email || '';
    } catch {
      // ignore
    }

    authFetch(`${BACKEND_URL}/api/v1/student/streak/frame`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        frame_id: frameId,
        school_code: activeSchoolCode,
        email: emailParam,
      }),
    }).catch((err) => console.warn('Çerçeve backend senkronizasyon hatası:', err));
  }

  dispatchStreakUpdate(data);
  return data;
}

/**
 * Çözülen Soru Sayısını Artırma (Yerel + Backend DB Kaydı)
 */
export function recordSolvedQuestions(count: number = 1): StudentStreakData {
  const data = getStreakData();
  const todayStr = getTodayStr();

  if (!data.dailyQuestions[todayStr]) {
    data.dailyQuestions[todayStr] = 0;
  }
  data.dailyQuestions[todayStr] += count;
  data.solvedToday = data.dailyQuestions[todayStr];
  data.lastUpdated = new Date().toISOString();

  ensureTodayInHistory(data, todayStr);

  localStorage.setItem(userKey(STORAGE_KEY), JSON.stringify(data));
  dispatchStreakUpdate(data);

  if (typeof window !== 'undefined') {
    const activeSchoolCode = localStorage.getItem('oltvia_active_school_code') || 'IST-101';
    let emailParam = '';
    try {
      const userRaw = localStorage.getItem('oltvia_user');
      if (userRaw) emailParam = JSON.parse(userRaw).email || '';
    } catch {
      // ignore
    }

    authFetch(`${BACKEND_URL}/api/v1/student/streak/solve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        count,
        school_code: activeSchoolCode,
        email: emailParam,
      }),
    }).catch((err) => console.warn('Soru çözme backend senkronizasyon hatası:', err));
  }

  return data;
}

/**
 * Platformda Geçirilen Aktif Süreyi Artırma (Yerel + Backend DB Kaydı)
 */
export function recordActivityPing(minutes: number = 5): StudentStreakData {
  const data = getStreakData();
  const todayStr = getTodayStr();

  if (!data.dailyActiveMinutes[todayStr]) {
    data.dailyActiveMinutes[todayStr] = 0;
  }
  data.dailyActiveMinutes[todayStr] += minutes;
  data.lastUpdated = new Date().toISOString();

  ensureTodayInHistory(data, todayStr);

  localStorage.setItem(userKey(STORAGE_KEY), JSON.stringify(data));
  dispatchStreakUpdate(data);

  if (typeof window !== 'undefined') {
    const activeSchoolCode = localStorage.getItem('oltvia_active_school_code') || 'IST-101';
    let emailParam = '';
    try {
      const userRaw = localStorage.getItem('oltvia_user');
      if (userRaw) emailParam = JSON.parse(userRaw).email || '';
    } catch {
      // ignore
    }

    authFetch(`${BACKEND_URL}/api/v1/student/streak/activity`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        minutes,
        school_code: activeSchoolCode,
        email: emailParam,
      }),
    }).catch((err) => console.warn('Aktiflik backend senkronizasyon hatası:', err));
  }

  return data;
}

export function getEquippedAvatarFrame(): string {
  if (typeof window === 'undefined') return 'spark_bronze';
  return localStorage.getItem(userKey(FRAME_STORAGE_KEY)) || getStreakData().equippedAvatarFrame || 'spark_bronze';
}

function dispatchStreakUpdate(data: StudentStreakData) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('oltvia_streak_updated', { detail: data }));
  }
}
