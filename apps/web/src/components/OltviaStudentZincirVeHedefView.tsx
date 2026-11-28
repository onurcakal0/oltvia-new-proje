"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Flame,
  CheckCircle2,
  Trophy,
  Target,
  Calendar,
  Sparkles,
  BookOpen,
  TrendingUp,
  Award,
  Zap,
  Clock,
  Shield,
  Crown,
  Lock,
  Check,
  ChevronDown,
  Info
} from 'lucide-react';
import {
  StudentStreakData,
  HistoryDayRecord,
  getStreakData,
  recordStudentLogin,
  setDailyTarget,
  equipAvatarFrame,
  getEquippedAvatarFrame,
  getTodayStr,
  formatDateToIso,
  syncStreakFromBackend,
  recordSolvedQuestions,
  recordActivityPing,
  MILESTONES,
  MilestoneItem,
} from '../lib/streakManager';

interface Ui {
  isDark: boolean;
  bg?: string;
  card?: string;
  cardBorder?: string;
  line: string;
  tp: string;
  ts: string;
  soft: string;
  hover?: string;
}

interface ZincirVeHedefProps {
  ui: Ui;
}

export { MILESTONES, type MilestoneItem };

/**
 * Ultra-Şık ve Gerçekçi Akışkan Alev Animasyonu (Organic High-End Living Flame)
 */
function RealisticAnimatedFlame({ size = 88 }: { size?: number }) {
  return (
    <div className="relative flex items-center justify-center select-none" style={{ width: size, height: size }}>
      {/* 1. Arka Plan Ortam Işığı & Köz Parıltısı */}
      <motion.div
        animate={{
          scale: [1, 1.18, 0.96, 1.12, 1],
          opacity: [0.75, 1, 0.7, 0.95, 0.75],
        }}
        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute inset-0 rounded-full bg-gradient-to-t from-red-600/80 via-orange-500/70 to-amber-300/60 blur-xl pointer-events-none"
      />

      <svg
        viewBox="0 0 100 120"
        className="w-full h-full relative z-10 drop-shadow-[0_4px_16px_rgba(249,115,22,0.9)]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Dış Derin Ateş Gradyanı */}
          <linearGradient id="realFlameOuter" x1="50" y1="120" x2="50" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#991B1B" />
            <stop offset="25%" stopColor="#DC2626" />
            <stop offset="55%" stopColor="#EA580C" />
            <stop offset="85%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#FDE047" />
          </linearGradient>

          {/* Sol ve Sağ Alev Dilleri Gradyanı */}
          <linearGradient id="realFlameMid" x1="50" y1="115" x2="50" y2="15" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#EA580C" />
            <stop offset="40%" stopColor="#F97316" />
            <stop offset="75%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#FEF08A" />
          </linearGradient>

          {/* Akkor İç Çekirdek */}
          <linearGradient id="realFlameCore" x1="50" y1="110" x2="50" y2="35" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="40%" stopColor="#FDE047" />
            <stop offset="80%" stopColor="#FEF9C3" />
            <stop offset="100%" stopColor="#FFFFFF" />
          </linearGradient>

          {/* Akkor Beyaz Merkez */}
          <linearGradient id="realFlameWhiteHeart" x1="50" y1="105" x2="50" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="100%" stopColor="#FFFFFF" />
          </linearGradient>
        </defs>

        {/* 1. Dış Ana Alev Gövdesi (Gerçek Alev Formu & Kıvrımlı Diller) */}
        <motion.path
          d="M50 2 C54 20, 68 28, 76 42 C84 56, 88 72, 84 90 C80 108, 66 118, 50 119 C34 118, 20 108, 16 90 C12 72, 16 56, 24 42 C32 28, 46 20, 50 2 Z"
          fill="url(#realFlameOuter)"
          animate={{
            d: [
              "M50 2 C54 20, 68 28, 76 42 C84 56, 88 72, 84 90 C80 108, 66 118, 50 119 C34 118, 20 108, 16 90 C12 72, 16 56, 24 42 C32 28, 46 20, 50 2 Z",
              "M50 6 C52 24, 72 32, 78 46 C84 60, 84 76, 80 92 C76 108, 64 118, 50 119 C36 118, 24 108, 20 92 C16 76, 16 60, 22 46 C28 32, 48 24, 50 6 Z",
              "M50 1 C56 18, 64 26, 74 40 C84 54, 86 70, 82 88 C78 106, 65 118, 50 119 C35 118, 22 106, 18 88 C14 70, 16 54, 26 40 C36 26, 44 18, 50 1 Z",
              "M50 2 C54 20, 68 28, 76 42 C84 56, 88 72, 84 90 C80 108, 66 118, 50 119 C34 118, 20 108, 16 90 C12 72, 16 56, 24 42 C32 28, 46 20, 50 2 Z",
            ],
            scaleY: [1, 1.04, 0.97, 1],
            scaleX: [1, 0.98, 1.03, 1],
          }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* 2. Sol Dinamik Alev Dili (Kıvrılan Dış Dil) */}
        <motion.path
          d="M32 48 C24 58, 20 72, 25 86 C29 98, 40 108, 48 112 C36 110, 26 98, 23 84 C20 70, 24 58, 32 48 Z"
          fill="url(#realFlameMid)"
          animate={{
            d: [
              "M32 48 C24 58, 20 72, 25 86 C29 98, 40 108, 48 112 C36 110, 26 98, 23 84 C20 70, 24 58, 32 48 Z",
              "M30 44 C22 56, 18 70, 24 84 C28 96, 38 106, 46 110 C34 108, 24 96, 21 82 C18 68, 22 56, 30 44 Z",
              "M34 52 C26 62, 22 74, 26 88 C30 100, 42 110, 50 114 C38 112, 28 100, 25 86 C22 72, 26 62, 34 52 Z",
              "M32 48 C24 58, 20 72, 25 86 C29 98, 40 108, 48 112 C36 110, 26 98, 23 84 C20 70, 24 58, 32 48 Z",
            ],
            opacity: [0.85, 1, 0.75, 0.85],
          }}
          transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* 3. Sağ Dinamik Alev Dili (Kıvrılan Dış Dil) */}
        <motion.path
          d="M68 48 C76 58, 80 72, 75 86 C71 98, 60 108, 52 112 C64 110, 74 98, 77 84 C80 70, 76 58, 68 48 Z"
          fill="url(#realFlameMid)"
          animate={{
            d: [
              "M68 48 C76 58, 80 72, 75 86 C71 98, 60 108, 52 112 C64 110, 74 98, 77 84 C80 70, 76 58, 68 48 Z",
              "M70 52 C78 62, 82 74, 78 88 C74 100, 62 110, 54 114 C66 112, 76 100, 79 86 C82 72, 78 62, 70 52 Z",
              "M66 44 C74 56, 78 70, 72 84 C68 96, 58 106, 50 110 C62 108, 72 96, 75 82 C78 68, 74 56, 66 44 Z",
              "M68 48 C76 58, 80 72, 75 86 C71 98, 60 108, 52 112 C64 110, 74 98, 77 84 C80 70, 76 58, 68 48 Z",
            ],
            opacity: [0.85, 0.75, 1, 0.85],
          }}
          transition={{ duration: 1.25, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* 4. Orta Altın Işıltılı Alev Dili */}
        <motion.path
          d="M50 20 C56 36, 68 48, 68 68 C68 88, 60 104, 50 108 C40 104, 32 88, 32 68 C32 48, 44 36, 50 20 Z"
          fill="url(#realFlameCore)"
          animate={{
            d: [
              "M50 20 C56 36, 68 48, 68 68 C68 88, 60 104, 50 108 C40 104, 32 88, 32 68 C32 48, 44 36, 50 20 Z",
              "M50 16 C58 34, 66 46, 67 66 C68 86, 58 102, 50 107 C42 102, 32 86, 33 66 C34 46, 42 34, 50 16 Z",
              "M50 23 C54 38, 70 50, 69 70 C68 90, 61 105, 50 109 C39 105, 32 90, 31 70 C30 50, 46 38, 50 23 Z",
              "M50 20 C56 36, 68 48, 68 68 C68 88, 60 104, 50 108 C40 104, 32 88, 32 68 C32 48, 44 36, 50 20 Z",
            ],
            scaleY: [1, 1.06, 0.96, 1],
          }}
          transition={{ duration: 0.95, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* 5. Beyaz-Akkor En Sıcak Kalp */}
        <motion.path
          d="M50 48 C54 60, 58 70, 58 84 C58 98, 54 104, 50 105 C46 104, 42 98, 42 84 C42 70, 46 60, 50 48 Z"
          fill="url(#realFlameWhiteHeart)"
          animate={{
            scaleY: [1, 1.12, 0.92, 1],
            scaleX: [1, 0.94, 1.06, 1],
            opacity: [0.92, 1, 0.85, 0.92],
          }}
          transition={{ duration: 0.7, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* 6. Uçuşan Canlı Kıvılcımlar (Rising Embers) */}
        <motion.circle
          cx="50"
          cy="26"
          r="2.4"
          fill="#FEF08A"
          animate={{
            cy: [30, -12],
            cx: [50, 56, 44],
            opacity: [1, 0],
            r: [2.5, 0.5],
          }}
          transition={{ duration: 1.2, repeat: Infinity, ease: 'easeOut' }}
        />
        <motion.circle
          cx="44"
          cy="36"
          r="1.8"
          fill="#FDE047"
          animate={{
            cy: [38, -6],
            cx: [44, 38, 46],
            opacity: [0.9, 0],
            r: [2, 0.4],
          }}
          transition={{ duration: 1.4, delay: 0.35, repeat: Infinity, ease: 'easeOut' }}
        />
        <motion.circle
          cx="56"
          cy="42"
          r="1.9"
          fill="#F59E0B"
          animate={{
            cy: [44, 2],
            cx: [56, 62, 54],
            opacity: [0.85, 0],
            r: [2.2, 0.5],
          }}
          transition={{ duration: 1.5, delay: 0.7, repeat: Infinity, ease: 'easeOut' }}
        />
      </svg>
    </div>
  );
}

export default function OltviaStudentZincirVeHedefView({ ui }: ZincirVeHedefProps) {
  const isDark = ui.isDark;
  const [streakData, setStreakData] = useState<StudentStreakData>(getStreakData());
  const [equippedFrame, setEquippedFrame] = useState<string>(getEquippedAvatarFrame());
  const [showTargetModal, setShowTargetModal] = useState(false);
  const [targetInput, setTargetInput] = useState('100');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  useEffect(() => {
    // 1. Önce yerel önbellekten anında yükle (gecikmesiz his)
    const fresh = recordStudentLogin();
    setStreakData(fresh);
    setTargetInput(String(fresh.targetQuestions || 100));
    setEquippedFrame(getEquippedAvatarFrame());

    // 2. Backend veritabanından öğrencinin gerçek verilerini çekip eşitle
    syncStreakFromBackend().then((remoteData) => {
      if (remoteData) {
        setStreakData(remoteData);
        setTargetInput(String(remoteData.targetQuestions || 100));
        if (remoteData.equippedAvatarFrame) {
          setEquippedFrame(remoteData.equippedAvatarFrame);
        }
      }
    });

    // 3. Platformda aktif kaldıkça her 2 dakikada bir 2 dk aktif süre ekle
    const activityInterval = setInterval(() => {
      recordActivityPing(2);
    }, 120000);

    // 4. Test veya soru çözümü tamamlandığında çözülen soruyu gerçek zamanlı ekle
    const handleTestCompleted = (e: any) => {
      if (e.detail?.totalQuestions) {
        recordSolvedQuestions(e.detail.totalQuestions);
      }
    };

    const handleStreakUpdate = (e: any) => {
      if (e.detail) {
        setStreakData(e.detail);
      }
    };
    const handleFrameUpdate = (e: any) => {
      if (e.detail?.frameId) {
        setEquippedFrame(e.detail.frameId);
      }
    };

    window.addEventListener('oltvia_streak_updated', handleStreakUpdate);
    window.addEventListener('oltvia_frame_updated', handleFrameUpdate);
    window.addEventListener('oltvia_test_completed', handleTestCompleted);
    return () => {
      clearInterval(activityInterval);
      window.removeEventListener('oltvia_streak_updated', handleStreakUpdate);
      window.removeEventListener('oltvia_frame_updated', handleFrameUpdate);
      window.removeEventListener('oltvia_test_completed', handleTestCompleted);
    };
  }, []);

  const triggerFeedback = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 3500);
  };

  const handleSaveTarget = () => {
    const val = parseInt(targetInput, 10);
    if (val > 0) {
      const updated = setDailyTarget(val);
      setStreakData(updated);
      setShowTargetModal(false);
      triggerFeedback(`Günlük soru hedefin ${val} olarak güncellendi.`);
    }
  };

  const handleEquipFrame = (milestone: MilestoneItem) => {
    if (streakData.currentStreak < milestone.days) {
      triggerFeedback(`Bu çerçeveyi kuşanmak için ${milestone.days} günlük seriye ulaşmalısın.`);
      return;
    }
    equipAvatarFrame(milestone.frameId);
    setEquippedFrame(milestone.frameId);
    triggerFeedback(`"${milestone.frameName}" profil avatarına kuşandı! ✨`);
  };

  // Son 7 günün takvimi
  const todayStr = getTodayStr();
  const weekDays = useMemo(() => {
    const list = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = formatDateToIso(d);
      const dayNames = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
      const dayName = dayNames[d.getDay()];
      const isToday = iso === todayStr;
      const isCompleted = streakData.loginDates.includes(iso);
      const questions = streakData.dailyQuestions[iso] || 0;

      list.push({
        iso,
        dayName,
        dateNumber: d.getDate(),
        isToday,
        isCompleted,
        questions,
      });
    }
    return list;
  }, [streakData, todayStr]);

  // GitHub Tarzı 30 Günlük Aktiflik Verisi (Dakika Bazlı Yoğunluk Seviyesi: 0..4)
  const githubCells = useMemo(() => {
    const list = [];
    const today = new Date();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = formatDateToIso(d);
      const minutes = streakData.dailyActiveMinutes[iso] || 0;
      const questions = streakData.dailyQuestions[iso] || 0;
      const isToday = iso === todayStr;

      // 0: Yok, 1: 1-29 dk, 2: 30-59 dk, 3: 60-89 dk, 4: 90+ dk
      let level = 0;
      if (minutes >= 90) level = 4;
      else if (minutes >= 60) level = 3;
      else if (minutes >= 30) level = 2;
      else if (minutes > 0) level = 1;

      list.push({
        iso,
        dateFormatted: `${d.getDate()} ${['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'][d.getMonth()]}`,
        minutes,
        questions,
        level,
        isToday,
      });
    }
    return list;
  }, [streakData, todayStr]);

  const targetProgress = Math.min(100, Math.round((streakData.solvedToday / (streakData.targetQuestions || 1)) * 100));

  // Bir sonraki hedefe kalan
  const nextMilestone = useMemo(() => {
    return MILESTONES.find(m => m.days > streakData.currentStreak) || MILESTONES[MILESTONES.length - 1];
  }, [streakData.currentStreak]);

  return (
    <div className="space-y-7 pb-16">
      {/* ── ÜST BAŞLIK & BİLGİ PİLL ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-black uppercase tracking-wider bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25">
              Alışkanlık & Disiplin
            </span>
            <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
              • Gerçek Zamanlı Giriş Sayacı
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight" style={{ color: ui.tp }}>
            Günlük Zincir Kırma ve Hedef
          </h1>
          <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Sisteme her gün giriş yaparak çalışma serini büyüt. Rozetleri açarak profil avatar çerçevelerini kuşan ve YKS yolundaki zinciri asla kırma!
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 shadow-sm">
            <Flame className="animate-bounce" size={20} />
            <div className="text-left">
              <span className="text-[10px] uppercase font-black block tracking-wider opacity-80">Aktif Seri</span>
              <strong className="text-sm font-black">{streakData.currentStreak} Gün Kesintisiz</strong>
            </div>
          </div>
        </div>
      </div>

      {/* GERİ BİLDİRİM TOASTI */}
      <AnimatePresence>
        {feedbackMsg && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-3.5 rounded-2xl bg-emerald-600 text-white font-bold text-xs flex items-center gap-2.5 shadow-xl shadow-emerald-600/30"
          >
            <CheckCircle2 size={16} />
            <span>{feedbackMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── 1. HERO BÜYÜK SERİ KARTI (CANLI ALEV ANİMASYONU) ── */}
      <div
        className="p-6 sm:p-8 rounded-3xl border shadow-xl relative overflow-hidden transition-all duration-300"
        style={{
          background: isDark
            ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.18) 0%, rgba(20, 24, 33, 0.95) 100%)'
            : 'linear-gradient(135deg, rgba(254, 243, 199, 0.95) 0%, rgba(255, 255, 255, 0.98) 100%)',
          borderColor: isDark ? 'rgba(245, 158, 11, 0.35)' : 'rgba(245, 158, 11, 0.3)',
        }}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="flex items-start sm:items-center gap-5">
            {/* Canlı Akışkan Alev Animasyonu Kutusu */}
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-br from-amber-400 via-orange-500 to-red-600 p-[2px] shadow-xl shadow-orange-500/40 shrink-0 relative overflow-hidden group">
              <div className="w-full h-full rounded-[22px] bg-gradient-to-b from-amber-500/30 via-orange-600/20 to-slate-950/40 backdrop-blur-md flex items-center justify-center relative overflow-hidden">
                <RealisticAnimatedFlame size={72} />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight" style={{ color: ui.tp }}>
                  {streakData.currentStreak} Günlük Seri!
                </h2>
                <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Zincir Bozulmadı</span>
                </span>
              </div>
              <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 max-w-xl leading-relaxed">
                Her gün sisteme giriş yaparak ve soru hedefini tamamlayarak çalışma serini büyütüyorsun. Harika bir disiplin temposu!
              </p>
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-400 pt-1">
                <CheckCircle2 size={15} />
                <span>Bugünkü girişin başarıyla kaydedildi • Son giriş: Bugün ({streakData.lastLoginDate})</span>
              </div>
            </div>
          </div>

          {/* İstatistik Rozetleri */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 shrink-0">
            <div className="p-3.5 rounded-2xl border text-center" style={{ backgroundColor: ui.soft, borderColor: ui.line }}>
              <span className="text-[10px] font-black uppercase text-slate-600 dark:text-slate-400 block">En Uzun Seri</span>
              <strong className="text-lg font-black font-mono text-amber-600 dark:text-amber-400">{streakData.longestStreak} Gün</strong>
            </div>
            <div className="p-3.5 rounded-2xl border text-center" style={{ backgroundColor: ui.soft, borderColor: ui.line }}>
              <span className="text-[10px] font-black uppercase text-slate-600 dark:text-slate-400 block">Toplam Giriş</span>
              <strong className="text-lg font-black font-mono text-purple-600 dark:text-purple-400">{streakData.loginDates.length} Gün</strong>
            </div>
            <div className="p-3.5 rounded-2xl border text-center col-span-2 sm:col-span-1" style={{ backgroundColor: ui.soft, borderColor: ui.line }}>
              <span className="text-[10px] font-black uppercase text-slate-600 dark:text-slate-400 block">Haftalık Uyum</span>
              <strong className="text-lg font-black font-mono text-emerald-600 dark:text-emerald-400">%100</strong>
            </div>
          </div>
        </div>

        {/* Sonraki Hedefe İlerleme Çubuğu */}
        <div className="mt-6 pt-5 border-t" style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)' }}>
          <div className="flex items-center justify-between text-xs font-bold mb-2">
            <span className="text-slate-700 dark:text-slate-300">
              Sıradaki Hedef: <strong>{nextMilestone.days}. Gün — "{nextMilestone.title}"</strong>
            </span>
            <span className="text-amber-600 dark:text-amber-400 font-mono">
              {streakData.currentStreak >= nextMilestone.days ? '✓ Tamamlandı' : `${nextMilestone.days - streakData.currentStreak} Gün Kaldı`}
            </span>
          </div>
          <div className="w-full h-3 rounded-full overflow-hidden bg-black/10 dark:bg-white/10 p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-500"
              style={{ width: `${Math.min(100, (streakData.currentStreak / nextMilestone.days) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* ── 2. HAFTALIK ZİNCİR DURUMU (SON 7 GÜN) ── */}
      <div
        className="p-6 sm:p-7 rounded-3xl border shadow-sm space-y-4"
        style={{ backgroundColor: ui.card, borderColor: ui.cardBorder }}
      >
        <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: ui.line }}>
          <div className="flex items-center gap-2.5">
            <Calendar className="text-amber-600 dark:text-amber-400" size={18} />
            <h3 className="text-base font-black" style={{ color: ui.tp }}>
              Haftalık Zincir Durumu • Son 7 Gün
            </h3>
          </div>
          <span className="text-xs font-bold text-amber-700 dark:text-amber-400">
            {weekDays.filter(d => d.isCompleted).length} / 7 Gün Tamamlandı
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
          {weekDays.map((d) => (
            <div
              key={d.iso}
              className={`p-4 rounded-2xl border text-center transition-all duration-200 relative ${
                d.isToday
                  ? 'ring-2 ring-amber-500 shadow-md scale-[1.02]'
                  : 'hover:scale-[1.01]'
              }`}
              style={{
                backgroundColor: d.isCompleted
                  ? isDark ? 'rgba(245, 158, 11, 0.1)' : 'rgba(254, 243, 199, 0.7)'
                  : ui.soft,
                borderColor: d.isToday
                  ? '#F59E0B'
                  : d.isCompleted
                  ? isDark ? 'rgba(245, 158, 11, 0.3)' : 'rgba(245, 158, 11, 0.35)'
                  : ui.line,
              }}
            >
              {d.isToday && (
                <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-amber-500 text-white shadow-sm">
                  Bugün
                </span>
              )}

              <span className="text-[11px] font-black uppercase block text-slate-700 dark:text-slate-300">
                {d.dayName}
              </span>
              <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mt-0.5">
                {d.dateNumber} Gün
              </span>

              <div className="my-2.5 flex justify-center">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center text-xl transition-transform ${
                    d.isCompleted
                      ? 'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/30'
                      : 'bg-black/5 dark:bg-white/5 text-slate-400 opacity-40'
                  }`}
                >
                  {d.isCompleted ? '🔥' : '🔒'}
                </div>
              </div>

              <span
                className={`text-[11px] font-black block font-mono ${
                  d.isCompleted
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {d.isCompleted ? (d.questions > 0 ? `${d.questions} Soru` : 'Giriş Yapıldı') : 'Bekliyor'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* ── 3. GÜNLÜK HEDEF & GITHUB TARZI AKTİFLİK HARİTASI ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Günün Soru Hedefi Kartı (Soru ekleme butonları kaldırıldı, sadeleştirildi) */}
        <div
          className="lg:col-span-1 p-6 sm:p-7 rounded-3xl border shadow-sm space-y-5 flex flex-col justify-between"
          style={{ backgroundColor: ui.card, borderColor: ui.cardBorder }}
        >
          <div>
            <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: ui.line }}>
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
                  <Target size={18} />
                </div>
                <h3 className="text-base font-black" style={{ color: ui.tp }}>
                  Günün Soru Hedefi
                </h3>
              </div>

              <button
                onClick={() => setShowTargetModal(true)}
                className="px-3 py-1.5 rounded-xl border text-xs font-bold hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
                style={{ borderColor: ui.line, color: ui.tp }}
              >
                Hedefi Düzenle
              </button>
            </div>

            <div className="mt-5 space-y-3">
              <div className="flex items-end justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">
                    Bugün Çözülen Soru
                  </span>
                  <div className="flex items-baseline gap-1.5 mt-0.5">
                    <span className="text-3xl font-black font-mono text-purple-600 dark:text-purple-400">
                      {streakData.solvedToday}
                    </span>
                    <span className="text-xs font-bold text-slate-500">/ {streakData.targetQuestions} Soru</span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400">
                    %{targetProgress}
                  </span>
                  <span className="text-[10px] font-bold text-slate-500 block">
                    {targetProgress >= 100 ? '✓ Hedef Aşıldı' : `${Math.max(0, streakData.targetQuestions - streakData.solvedToday)} kaldı`}
                  </span>
                </div>
              </div>

              <div className="w-full h-3 rounded-full overflow-hidden bg-black/10 dark:bg-white/10 p-0.5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-purple-600 to-indigo-500 transition-all duration-500"
                  style={{ width: `${targetProgress}%` }}
                />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t" style={{ borderColor: ui.line }}>
            <button
              onClick={() => {
                window.dispatchEvent(new CustomEvent('oltvia_switch_tab', { detail: { tab: 'okulum' } }));
                setTimeout(() => {
                  window.dispatchEvent(new CustomEvent('oltvia_open_library'));
                }, 150);
              }}
              className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black text-xs shadow-md shadow-purple-600/30 flex items-center justify-center gap-2 cursor-pointer transition-transform hover:scale-[1.02]"
            >
              <BookOpen size={14} />
              <span>Kütüphanede Soru Çöz</span>
            </button>
          </div>
        </div>

        {/* GitHub Tarzı 30 Günlük Aktiflik Isı Haritası */}
        <div
          className="lg:col-span-2 p-6 sm:p-7 rounded-3xl border shadow-sm space-y-4"
          style={{ backgroundColor: ui.card, borderColor: ui.cardBorder }}
        >
          <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: ui.line }}>
            <div className="flex items-center gap-2">
              <Sparkles className="text-amber-500" size={17} />
              <h4 className="text-base font-black" style={{ color: ui.tp }}>
                Son 30 Gün Aktiflik Haritası
              </h4>
            </div>
            <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
              Kullanıcının platformda kalma süresine göre ölçülür
            </span>
          </div>

          <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Platformda geçirilen süre ve soru çözme yoğunluğuna göre renklendirilir: Ne kadar fazla kalınırsa o kadar koyu turuncu renk alır.
          </p>

          {/* GitHub Hücre Izgarası */}
          <div className="grid grid-cols-6 sm:grid-cols-10 gap-2.5 pt-2">
            {githubCells.map((c) => {
              // Level renk sınıfları
              let bgStyle = '';
              if (c.level === 0) {
                bgStyle = isDark ? 'bg-white/5 border-white/5 text-slate-500 opacity-40' : 'bg-slate-100 border-slate-200 text-slate-400';
              } else if (c.level === 1) {
                bgStyle = isDark ? 'bg-amber-500/25 border-amber-500/40 text-amber-200' : 'bg-amber-100 border-amber-200 text-amber-800';
              } else if (c.level === 2) {
                bgStyle = isDark ? 'bg-amber-500/50 border-amber-500/60 text-amber-100' : 'bg-amber-300 border-amber-400 text-amber-950 font-black';
              } else if (c.level === 3) {
                bgStyle = 'bg-amber-500 border-amber-400 text-white font-black shadow-sm shadow-amber-500/30';
              } else {
                bgStyle = 'bg-orange-600 border-orange-500 text-white font-black shadow-md shadow-orange-600/40';
              }

              return (
                <div
                  key={c.iso}
                  title={`${c.iso} (${c.dateFormatted}): ${c.minutes > 0 ? `${c.minutes} dk aktif • ${c.questions} soru çözüldü` : 'Giriş yok'}`}
                  className={`h-11 rounded-xl border flex flex-col items-center justify-center text-[10px] font-mono transition-all duration-200 cursor-pointer hover:scale-110 ${bgStyle} ${
                    c.isToday ? 'ring-2 ring-purple-500 ring-offset-1' : ''
                  }`}
                >
                  <span className="font-sans font-bold text-[9px]">{c.dateFormatted.split(' ')[0]}</span>
                  <span className="text-[10px] font-black">{c.minutes > 0 ? `${c.minutes}d` : '-'}</span>
                </div>
              );
            })}
          </div>

          {/* GitHub Lejantı (Daha Az -> Daha Fazla) */}
          <div className="pt-2 flex flex-wrap items-center justify-between text-xs font-semibold text-slate-500 border-t" style={{ borderColor: ui.line }}>
            <span>Son 30 günlük çalışma oturumları</span>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] mr-1">Daha Az</span>
              <div className="w-3.5 h-3.5 rounded bg-slate-200 dark:bg-white/10" title="0 dk" />
              <div className="w-3.5 h-3.5 rounded bg-amber-100 dark:bg-amber-500/25" title="1-29 dk" />
              <div className="w-3.5 h-3.5 rounded bg-amber-300 dark:bg-amber-500/50" title="30-59 dk" />
              <div className="w-3.5 h-3.5 rounded bg-amber-500" title="60-89 dk" />
              <div className="w-3.5 h-3.5 rounded bg-orange-600" title="90+ dk" />
              <span className="text-[11px] ml-1">Daha Fazla</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── 4. GÜNLÜK İLERLEME GEÇMİŞİ LİSTESİ (İLK GÜNDEN BUGÜNE GÜNLÜK KAYITLAR) ── */}
      <div
        className="p-6 sm:p-7 rounded-3xl border shadow-sm space-y-4"
        style={{ backgroundColor: ui.card, borderColor: ui.cardBorder }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b" style={{ borderColor: ui.line }}>
          <div className="flex items-center gap-2.5">
            <TrendingUp className="text-purple-600 dark:text-purple-400" size={19} />
            <div>
              <h3 className="text-base font-black" style={{ color: ui.tp }}>
                İlk Günden Bugüne Günlük İlerleme Kayıtları
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                Her gün sisteme giriş yapıp soru çözdükçe ilerlemeler aşağıya doğru kronolojik olarak kaydedilir
              </p>
            </div>
          </div>

          <span className="px-3 py-1 rounded-full text-xs font-black bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/25 w-fit">
            {streakData.dailyHistory.length} Günlük Kayıt Arşivi
          </span>
        </div>

        {/* Tablo / Kart Listesi */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b text-slate-500 font-bold uppercase tracking-wider text-[10px]" style={{ borderColor: ui.line }}>
                <th className="py-2.5 px-3">Gün</th>
                <th className="py-2.5 px-3">Tarih</th>
                <th className="py-2.5 px-3">Hedef</th>
                <th className="py-2.5 px-3">Çözülen Soru</th>
                <th className="py-2.5 px-3">Başarı Oranı</th>
                <th className="py-2.5 px-3">Aktif Süre</th>
                <th className="py-2.5 px-3">Zincir Durumu</th>
                <th className="py-2.5 px-3 text-right">Durum</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: ui.line }}>
              {streakData.dailyHistory.slice().reverse().map((record) => {
                const ratio = Math.round((record.solved / (record.target || 1)) * 100);
                const isOver = record.solved >= record.target;

                return (
                  <tr
                    key={record.date}
                    className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors font-medium"
                  >
                    <td className="py-3 px-3 font-black text-amber-600 dark:text-amber-400">
                      Gün #{record.dayIndex}
                    </td>
                    <td className="py-3 px-3 font-semibold" style={{ color: ui.tp }}>
                      {record.date}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-600 dark:text-slate-400">
                      {record.target} Soru
                    </td>
                    <td className="py-3 px-3 font-mono font-black" style={{ color: ui.tp }}>
                      {record.solved} Soru
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 rounded-full"
                            style={{ width: `${Math.min(100, ratio)}%` }}
                          />
                        </div>
                        <span className="font-mono font-bold text-[11px] text-emerald-600 dark:text-emerald-400">
                          %{ratio}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-600 dark:text-slate-400">
                      <div className="flex items-center gap-1">
                        <Clock size={12} />
                        <span>{record.activeMinutes} dk</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-bold text-amber-600 dark:text-amber-400">
                      🔥 {record.streakCount}. Gün Serisi
                    </td>
                    <td className="py-3 px-3 text-right">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                          isOver
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30'
                        }`}
                      >
                        {isOver ? '✓ Tamamlandı' : '⏳ Devam Ediyor'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── 5. 20 ZİNCİR HEDEFİ & ÖZELLEŞTİRİLEBİLEN PROFİL ÇERÇEVELERİ ── */}
      <div
        className="p-6 sm:p-7 rounded-3xl border shadow-sm space-y-5"
        style={{ backgroundColor: ui.card, borderColor: ui.cardBorder }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b" style={{ borderColor: ui.line }}>
          <div>
            <div className="flex items-center gap-2">
              <Trophy className="text-amber-500" size={19} />
              <h3 className="text-base sm:text-lg font-black" style={{ color: ui.tp }}>
                20 Seviyeli Zincir Başarıları & Profil Çerçeveleri
              </h3>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-medium mt-0.5">
              Her rozeti kazandığında özel avatar çerçevesi açılır. Beğendiğin çerçeveyi kuşanarak profilinde sergileyebilirsin!
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-purple-600 dark:text-purple-400">
              {MILESTONES.filter(m => streakData.currentStreak >= m.days).length} / 20 Kazanıldı
            </span>
          </div>
        </div>

        {/* 20 Hedefin Izgarası */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
          {MILESTONES.map((m) => {
            const isUnlocked = streakData.currentStreak >= m.days;
            const isEquipped = equippedFrame === m.frameId;

            return (
              <div
                key={m.days}
                className={`p-4 rounded-2xl border text-center flex flex-col justify-between transition-all relative ${
                  isUnlocked
                    ? 'border-amber-500/40 bg-amber-500/5 shadow-sm hover:scale-[1.02]'
                    : 'opacity-50 border-dashed hover:opacity-75'
                } ${isEquipped ? 'ring-2 ring-emerald-500 ring-offset-2' : ''}`}
                style={{
                  backgroundColor: isUnlocked ? undefined : ui.soft,
                  borderColor: isUnlocked ? undefined : ui.line,
                }}
              >
                {isEquipped && (
                  <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-emerald-600 text-white shadow-sm flex items-center gap-1">
                    <Check size={10} />
                    <span>Kuşanıldı</span>
                  </span>
                )}

                <div>
                  {/* Rozet Simgesi & Önizleme Çerçevesi */}
                  <div className="relative w-14 h-14 mx-auto mb-2 flex items-center justify-center">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl transition-all ${
                        isUnlocked ? m.frameRingStyle : 'bg-black/5 dark:bg-white/5'
                      }`}
                      style={{
                        backgroundColor: isUnlocked ? undefined : undefined,
                      }}
                    >
                      {m.icon}
                    </div>
                  </div>

                  <h4 className="text-xs font-black" style={{ color: ui.tp }}>
                    {m.title}
                  </h4>
                  <span className="text-[10px] font-black text-amber-600 dark:text-amber-400 block mt-0.5">
                    {m.days}. Gün Hedefi
                  </span>
                  <p className="text-[10px] text-slate-500 mt-1 line-clamp-2">
                    {m.desc}
                  </p>
                  <span className="text-[9.5px] font-bold text-purple-600 dark:text-purple-400 block mt-1">
                    🎁 {m.frameName}
                  </span>
                </div>

                {/* Kuşan / Kilitli Butonu */}
                <div className="mt-3 pt-2.5 border-t" style={{ borderColor: ui.line }}>
                  {isUnlocked ? (
                    <button
                      onClick={() => handleEquipFrame(m)}
                      className={`w-full py-1.5 px-2 rounded-xl text-[10.5px] font-black transition-all cursor-pointer ${
                        isEquipped
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-purple-600 hover:bg-purple-500 text-white shadow-sm hover:scale-105'
                      }`}
                    >
                      {isEquipped ? '✓ Kuşanıldı' : 'Çerçeveyi Kuşan'}
                    </button>
                  ) : (
                    <div className="text-[10px] font-bold text-slate-400 flex items-center justify-center gap-1 py-1">
                      <Lock size={11} />
                      <span>{m.days - streakData.currentStreak} gün kaldı</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* HEDEF DÜZENLEME MODALI */}
      <AnimatePresence>
        {showTargetModal && (
          <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm rounded-3xl p-6 border shadow-2xl space-y-4"
              style={{
                backgroundColor: isDark ? '#141824' : '#FFFFFF',
                borderColor: ui.line,
              }}
            >
              <h3 className="text-base font-black" style={{ color: ui.tp }}>
                Günlük Soru Hedefini Belirle
              </h3>
              <p className="text-xs text-slate-500">
                Her gün çözmek istediğin soru sayısını gir:
              </p>

              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="10"
                  max="500"
                  value={targetInput}
                  onChange={(e) => setTargetInput(e.target.value)}
                  className="w-full p-3 rounded-xl border text-sm font-black font-mono outline-none"
                  style={{
                    backgroundColor: ui.soft,
                    borderColor: ui.line,
                    color: ui.tp,
                  }}
                />
                <span className="text-xs font-bold text-slate-500 shrink-0">Soru / Gün</span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  onClick={() => setShowTargetModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                >
                  İptal
                </button>
                <button
                  onClick={handleSaveTarget}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black text-xs shadow-md shadow-purple-600/30 cursor-pointer"
                >
                  Kaydet
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
