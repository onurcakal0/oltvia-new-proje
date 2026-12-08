/**
 * Oltvia Öğrenci Günlük Zincir Kırma ve Giriş Serisi Takipçisi (Streak Manager)
 * 
 * - Öğrencinin sisteme her gün girişini gerçek zamanlı takip eder.
 * - Günlük girişleri localStorage ve event-bus üzerinden senkronize tutar.
 * - Arka arkaya girilen günleri hesaplar, zincir durumunu ve günlük soru hedeflerini yönetir.
 * - GitHub tarzı aktiflik seviyeleri (dakika bazlı) ve profil avatar çerçevelerini yönetir.
 */

import { authFetch } from './authFetch';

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

// 20 Kapsamlı ve Çeşitlendirilmiş Zincir Hedefi & Profil Çerçeveleri
export const MILESTONES: MilestoneItem[] = [
  { days: 1, title: 'İlk Adım', desc: 'Sisteme ilk adımını attın, serin başladı!', icon: '🌱', frameId: 'spark_bronze', frameName: 'Bronz Kıvılcım Çerçevesi', frameColor: '#CD7F32', frameRingStyle: 'ring-2 ring-amber-600/70 shadow-[0_0_12px_rgba(205,127,50,0.5)]' },
  { days: 2, title: 'Kararlılık Ateşi', desc: 'İkinci gününde de zinciri kırmadın.', icon: '🕯️', frameId: 'flame_amber', frameName: 'Kehribar Işıltı Çerçevesi', frameColor: '#F59E0B', frameRingStyle: 'ring-2 ring-amber-500 shadow-[0_0_14px_rgba(245,158,11,0.6)]' },
  { days: 3, title: 'Ateşleyici', desc: '3 günlük başlangıç serisi tamamlandı.', icon: '🔥', frameId: 'fire_starter', frameName: 'Turuncu Alev Çerçevesi', frameColor: '#EA580C', frameRingStyle: 'ring-2 ring-orange-500 shadow-[0_0_15px_rgba(234,88,12,0.7)]' },
  { days: 4, title: 'Momentum', desc: 'Çalışma hızın ivme kazanıyor.', icon: '⚡', frameId: 'momentum_spark', frameName: 'Momentum Enerji Çerçevesi', frameColor: '#EAB308', frameRingStyle: 'ring-2 ring-yellow-400 shadow-[0_0_14px_rgba(234,179,8,0.7)]' },
  { days: 5, title: 'Ritim Ustası', desc: 'Hafta içi disiplinini kurdun.', icon: '🎯', frameId: 'rhythm_purple', frameName: 'Ametist Ritim Çerçevesi', frameColor: '#A855F7', frameRingStyle: 'ring-2 ring-purple-500 shadow-[0_0_16px_rgba(168,85,247,0.7)]' },
  { days: 6, title: 'Hafta Arifesi', desc: 'Tam bir haftaya 1 gün kaldı!', icon: '🔮', frameId: 'aura_indigo', frameName: 'Mistik İndigo Çerçevesi', frameColor: '#6366F1', frameRingStyle: 'ring-2 ring-indigo-500 shadow-[0_0_16px_rgba(99,102,241,0.7)]' },
  { days: 7, title: 'Ateş Çemberi', desc: '1 hafta boyunca zinciri kırmadın!', icon: '⭕', frameId: 'fire_ring', frameName: 'Dönen Alev Çemberi', frameColor: '#F97316', frameRingStyle: 'ring-[3px] ring-orange-500 shadow-[0_0_18px_rgba(249,115,22,0.8)]' },
  { days: 10, title: 'Odak Kalkanı', desc: 'Dikkatin dağılmaz bir zırha dönüştü.', icon: '🛡️', frameId: 'shield_emerald', frameName: 'Zümrüt Kalkan Çerçevesi', frameColor: '#10B981', frameRingStyle: 'ring-[3px] ring-emerald-500 shadow-[0_0_16px_rgba(16,185,129,0.7)]' },
  { days: 14, title: 'Çelik İrade', desc: '2 haftalık kesintisiz disiplin serisi.', icon: '⚔️', frameId: 'steel_will', frameName: 'Platin Çelik Çerçeve', frameColor: '#94A3B8', frameRingStyle: 'ring-[3px] ring-slate-300 dark:ring-slate-100 shadow-[0_0_16px_rgba(255,255,255,0.7)]' },
  { days: 18, title: 'Fırtına Süvarisi', desc: 'Sınav hazırlığında fırtına gibi esiyorsun.', icon: '🌪️', frameId: 'storm_rider', frameName: 'Fırtına Girdabı Çerçevesi', frameColor: '#06B6D4', frameRingStyle: 'ring-[3px] ring-cyan-400 shadow-[0_0_18px_rgba(6,182,212,0.8)]' },
  { days: 21, title: '21 Gün Kuralı', desc: 'Bilinçaltında kalıcı bir alışkanlık oluşturdun.', icon: '🧠', frameId: 'mind_flow', frameName: 'Nöron Işıltısı Çerçevesi', frameColor: '#EC4899', frameRingStyle: 'ring-[3px] ring-pink-500 shadow-[0_0_18px_rgba(236,72,153,0.8)]' },
  { days: 25, title: 'Gümüş Zincir', desc: 'Gümüş kalitesinde sağlam bir çalışma döngüsü.', icon: '⛓️', frameId: 'silver_chain', frameName: 'Gümüş Zincir Çerçevesi', frameColor: '#CBD5E1', frameRingStyle: 'ring-[3px] ring-slate-200 shadow-[0_0_16px_rgba(203,213,225,0.8)]' },
  { days: 30, title: 'Efsanevi Zincir Kırıcı', desc: 'Tam 1 ay aralıksız çalışma alışkanlığı!', icon: '👑', frameId: 'legend_crown', frameName: 'Altın Hükümdar Tacı Çerçevesi', frameColor: '#EAB308', frameRingStyle: 'ring-[3px] ring-yellow-400 shadow-[0_0_22px_rgba(234,179,8,0.9)]' },
  { days: 40, title: 'Güneş Patlaması', desc: 'Sınav enerjin maksimum seviyede.', icon: '☀️', frameId: 'solar_flare', frameName: 'Güneş Patlaması Çerçevesi', frameColor: '#F59E0B', frameRingStyle: 'ring-[3px] ring-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.9)]' },
  { days: 50, title: 'Yarı Yüzyıl Serisi', desc: '50 gün arka arkaya hedeflerini tamamladın.', icon: '🌟', frameId: 'starlight_nova', frameName: 'Yıldız Tozu Nova Çerçevesi', frameColor: '#8B5CF6', frameRingStyle: 'ring-[3px] ring-violet-500 shadow-[0_0_20px_rgba(139,92,246,0.9)]' },
  { days: 60, title: 'YKS Maratoncusu', desc: '2 ay boyunca disiplininden taviz vermedin.', icon: '🏃‍♂️', frameId: 'marathon_flame', frameName: 'Kızıl Kor Maraton Çerçevesi', frameColor: '#EF4444', frameRingStyle: 'ring-[3px] ring-red-500 shadow-[0_0_20px_rgba(239,68,68,0.9)]' },
  { days: 75, title: 'Sarsılmaz Disiplin', desc: 'Hiçbir mazeret seni yolundan döndüremedi.', icon: '🏔️', frameId: 'mountain_peak', frameName: 'Elmas Zirve Çerçevesi', frameColor: '#38BDF8', frameRingStyle: 'ring-[3px] ring-sky-400 shadow-[0_0_20px_rgba(56,189,248,0.9)]' },
  { days: 90, title: 'Çeyrek Yıl Efsanesi', desc: '3 ay kesintisiz YKS hazırlığı!', icon: '💎', frameId: 'diamond_crystal', frameName: 'Saf Kristal Çerçeve', frameColor: '#A78BFA', frameRingStyle: 'ring-[3px] ring-purple-300 shadow-[0_0_22px_rgba(167,139,250,0.9)]' },
  { days: 100, title: 'Yüzler Kulübü', desc: '100 günlük sarsılmaz sınav hazırlığı anıtı.', icon: '💯', frameId: 'century_gold', frameName: 'Altın 100 Şampiyonluk Çerçevesi', frameColor: '#FBBF24', frameRingStyle: 'ring-[3px] ring-amber-300 shadow-[0_0_24px_rgba(251,191,36,1)]' },
  { days: 120, title: 'Titan İradesi', desc: 'Zirveye giden yolu kendin inşa ettin.', icon: '🔱', frameId: 'titan_lightning', frameName: 'Titan Yıldırımı Grandmaster', frameColor: '#F43F5E', frameRingStyle: 'ring-[3px] ring-rose-500 shadow-[0_0_25px_rgba(244,63,94,1)]' },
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

      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      localStorage.setItem(FRAME_STORAGE_KEY, updated.equippedAvatarFrame);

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

/**
 * İlk kez çalışan sistem için geçmiş 30 günün aktiflik verilerini ve
 * 5 günlük aktif başlangıç geçmişini oluşturur.
 */
function createDefaultStreakData(): StudentStreakData {
  const today = new Date();
  const loginDates: string[] = [];
  const dailyQuestions: Record<string, number> = {};
  const dailyActiveMinutes: Record<string, number> = {};
  const dailyHistory: HistoryDayRecord[] = [];

  // Son 30 gün için zengin GitHub benzeri aktiflik dakikaları (0 dk, 20 dk, 45 dk, 85 dk, 130 dk)
  const pattern = [
    0, 25, 60, 45, 90, 110, 0,
    30, 75, 40, 0, 120, 85, 95,
    0, 40, 65, 80, 140, 0, 35,
    50, 70, 90, 120, 150, 160, 140, 110, 95
  ];

  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateStr = formatDateToIso(d);
    const mins = pattern[29 - i] ?? 45;
    dailyActiveMinutes[dateStr] = mins;

    // Eğer son 5 gün içindeyse loginDates'e ekle
    if (i <= 4) {
      loginDates.push(dateStr);
    } else if (mins > 0 && (i === 7 || i === 8 || i === 11 || i === 12 || i === 13 || i === 18 || i === 19)) {
      loginDates.push(dateStr);
    }
  }

  // Son 5 günün geçmiş listesi (Öğrencinin 1. günden 5. güne kadar ilerleme günlüğü)
  const sampleData = [
    { dayIndex: 1, offset: 4, target: 100, solved: 135, mins: 120 },
    { dayIndex: 2, offset: 3, target: 100, solved: 160, mins: 140 },
    { dayIndex: 3, offset: 2, target: 100, solved: 110, mins: 90 },
    { dayIndex: 4, offset: 1, target: 100, solved: 155, mins: 130 },
    { dayIndex: 5, offset: 0, target: 100, solved: 95, mins: 85 },
  ];

  sampleData.forEach((s) => {
    const d = new Date(today);
    d.setDate(today.getDate() - s.offset);
    const dateStr = formatDateToIso(d);
    dailyQuestions[dateStr] = s.solved;
    dailyActiveMinutes[dateStr] = s.mins;

    dailyHistory.push({
      date: dateStr,
      dayIndex: s.dayIndex,
      target: s.target,
      solved: s.solved,
      activeMinutes: s.mins,
      streakCount: s.dayIndex,
      isCompleted: s.solved >= s.target,
    });
  });

  const todayStr = getTodayStr();

  return {
    currentStreak: 5,
    longestStreak: 14,
    lastLoginDate: todayStr,
    loginDates,
    targetQuestions: 100,
    solvedToday: dailyQuestions[todayStr] || 95,
    dailyQuestions,
    dailyActiveMinutes,
    dailyHistory,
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
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createDefaultStreakData();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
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
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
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

  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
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

  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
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
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    localStorage.setItem(FRAME_STORAGE_KEY, frameId);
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

  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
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

  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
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
  return localStorage.getItem(FRAME_STORAGE_KEY) || getStreakData().equippedAvatarFrame || 'spark_bronze';
}

function dispatchStreakUpdate(data: StudentStreakData) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('oltvia_streak_updated', { detail: data }));
  }
}
