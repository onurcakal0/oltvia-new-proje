"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Flame,
  CheckCircle2,
} from 'lucide-react';
import OltviaWeeklyChainTree from './OltviaWeeklyChainTree';
import OltviaStudyRhythm from './OltviaStudyRhythm';
import OltviaMilestoneArcCarousel from './OltviaMilestoneArcCarousel';
import {
  StudentStreakData,
  HistoryDayRecord,
  getStreakData,
  recordStudentLogin,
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
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  useEffect(() => {
    // 1. Önce yerel önbellekten anında yükle (gecikmesiz his)
    const fresh = recordStudentLogin();
    setStreakData(fresh);
    setEquippedFrame(getEquippedAvatarFrame());

    // 2. Backend veritabanından öğrencinin gerçek verilerini çekip eşitle
    syncStreakFromBackend().then((remoteData) => {
      if (remoteData) {
        setStreakData(remoteData);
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
      const dayNames = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
      const monthNames = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
      const fullName = dayNames[d.getDay()];
      const dateLabel = `${d.getDate()} ${monthNames[d.getMonth()]}`;
      const isToday = iso === todayStr;
      const isCompleted = streakData.loginDates.includes(iso);
      const questions = streakData.dailyQuestions[iso] || 0;

      list.push({
        iso,
        fullName,
        dateLabel,
        isToday,
        isCompleted,
        questions,
      });
    }
    return list;
  }, [streakData, todayStr]);

  // Günlük İlerleme Kaydı penceresi için etkinlik verisi
  const rhythmActivity = useMemo(
    () => ({
      loginDates: streakData.loginDates,
      minutes: streakData.dailyActiveMinutes,
      questions: streakData.dailyQuestions,
      history: Object.fromEntries(
        streakData.dailyHistory.map((r) => [r.date, { target: r.target, solved: r.solved, minutes: r.activeMinutes }])
      ),
      defaultTarget: streakData.targetQuestions || 100,
      currentStreak: streakData.currentStreak,
    }),
    [streakData]
  );

  return (
    <div className="space-y-7 pb-16">
      {/* ── ÜST BAŞLIK & BİLGİ PİLL ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight" style={{ color: ui.tp }}>
            İstikrar Serisi
          </h1>
          <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Her gün giriş yap, serini koru; özel rozetler ve avatar çerçeveleriyle istikrarını sergile.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div
            className="relative flex items-center gap-3 pl-2.5 pr-4 py-2 rounded-full select-none overflow-hidden"
            style={{
              background: isDark
                ? 'linear-gradient(135deg, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.025) 100%)'
                : 'linear-gradient(135deg, rgba(255,255,255,0.94) 0%, rgba(255,255,255,0.64) 100%)',
              border: isDark ? '1px solid rgba(255,255,255,0.14)' : '1px solid rgba(255,255,255,0.95)',
              boxShadow: isDark
                ? 'inset 0 1px 0 rgba(255,255,255,0.22), 0 10px 26px -8px rgba(0,0,0,0.55)'
                : 'inset 0 1px 0 #FFFFFF, 0 8px 20px -6px rgba(26,29,36,0.10)',
              backdropFilter: 'blur(24px) saturate(190%)',
              WebkitBackdropFilter: 'blur(24px) saturate(190%)',
            }}
          >
            {/* İnce cam içi mercan parıltısı */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: 'radial-gradient(60% 120% at 14% 50%, rgba(255,90,77,0.16) 0%, transparent 70%)',
              }}
            />

            {/* Yuvarlak cam madalyon içinde alev */}
            <div
              className="relative z-10 w-8 h-8 rounded-full flex items-center justify-center shrink-0"
              style={{
                background: 'rgba(255,90,77,0.14)',
                border: '1px solid rgba(255,90,77,0.34)',
                boxShadow: '0 0 14px -2px rgba(255,90,77,0.45)',
              }}
            >
              <Flame size={15} strokeWidth={2.2} style={{ color: '#FF5A4D' }} fill="#FF5A4D" fillOpacity={0.25} />
            </div>

            <div className="relative z-10 text-left leading-tight">
              <span
                className="text-[9.5px] font-bold uppercase tracking-[0.14em] block"
                style={{ color: ui.ts }}
              >
                Aktif Seri
              </span>
              <strong className="text-[13px] font-black tabular-nums block mt-0.5" style={{ color: ui.tp }}>
                {streakData.currentStreak} Gün Kesintisiz
              </strong>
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

      {/* ── 2. HAFTALIK ZİNCİR AĞACI (SON 7 GÜN) ── */}
      <OltviaWeeklyChainTree ui={ui} days={weekDays} streak={streakData.currentStreak} />

      {/* ── GÜNLÜK İLERLEME KAYDI (zincir ile başarı çerçeveleri arasında) ── */}
      <OltviaStudyRhythm ui={ui} activity={rhythmActivity} />

      {/* ── 5. YARIM AY YÖRÜNGE PROFİL ÇERÇEVELERİ KARUSELİ ── */}
      <OltviaMilestoneArcCarousel
        ui={ui}
        milestones={MILESTONES}
        currentStreak={streakData.currentStreak}
        equippedFrame={equippedFrame}
        onEquip={handleEquipFrame}
      />
    </div>
  );
}
