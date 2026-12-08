"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { authFetch } from '@/lib/authFetch';
import {
  Trophy,
  Medal,
  Crown,
  Award,
  TrendingUp,
  TrendingDown,
  Minus,
  Sparkles,
  Target,
  BarChart3,
  Sliders,
  Compass,
  Users,
  School,
  MapPin,
  Globe2,
  Zap,
  HelpCircle,
  RefreshCw,
  CheckCircle2,
  ChevronRight,
  Flame,
  Star,
  Activity,
  ArrowUpRight,
  Shield,
  Layers,
  BookOpen,
  Clock
} from 'lucide-react';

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

interface SiralamamProps {
  ui: Ui;
}

export default function OltviaStudentSiralamamView({ ui }: SiralamamProps) {
  const isDark = ui.isDark;

  // Navigation tabs
  const [activeTab, setActiveTab] = useState<'class' | 'branches' | 'exams' | 'questions' | 'yks'>('class');
  const [examSubTab, setExamSubTab] = useState<'tyt' | 'ayt' | 'yks_combined'>('yks_combined');

  // Backend state
  const [loading, setLoading] = useState<boolean>(true);
  const [rankingsData, setRankingsData] = useState<any>(null);

  // YKS Simulator states
  const [simTytNet, setSimTytNet] = useState<number>(104.75);
  const [simAytNet, setSimAytNet] = useState<number>(72.5);
  const [simObp, setSimObp] = useState<number>(94.8);
  const [simulating, setSimulating] = useState<boolean>(false);
  const [simResult, setSimResult] = useState<any>(null);

  // Fetch rankings data
  useEffect(() => {
    let isMounted = true;
    async function fetchRankings() {
      try {
        const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8001';
        let schoolCode = 'ist_oltvia';
        let email = '';
        if (typeof window !== 'undefined') {
          try {
            const raw = localStorage.getItem('oltvia_user');
            if (raw) {
              const u = JSON.parse(raw);
              if (u.school_code) schoolCode = u.school_code;
              if (u.email) email = u.email;
            }
          } catch (e) {}
        }

        const res = await authFetch(`${backendUrl}/api/v1/student/rankings?school_code=${encodeURIComponent(schoolCode)}&email=${encodeURIComponent(email)}`);
        if (res.ok) {
          const data = await res.json();
          if (isMounted) {
            setRankingsData(data);
            if (data.mock_exam_rankings?.tyt?.net) {
              setSimTytNet(data.mock_exam_rankings.tyt.net);
            }
            if (data.mock_exam_rankings?.ayt?.net) {
              setSimAytNet(data.mock_exam_rankings.ayt.net);
            }
          }
        }
      } catch (err) {
        console.warn('Backend rankings fetch fallback:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchRankings();
    return () => {
      isMounted = false;
    };
  }, []);

  // Real ÖSYM Anchor Points for Sayısal (MF) Placement Distribution
  const calculateOsymRank = (placementScore: number) => {
    const anchors = [
      { score: 560.0, rank: 100 },
      { score: 545.0, rank: 480 },
      { score: 530.0, rank: 1400 },
      { score: 515.0, rank: 3500 },
      { score: 500.0, rank: 7800 },
      { score: 485.0, rank: 14500 },
      { score: 470.0, rank: 24500 },
      { score: 455.0, rank: 38000 },
      { score: 440.0, rank: 56000 },
      { score: 420.0, rank: 88000 },
      { score: 395.0, rank: 138000 },
      { score: 365.0, rank: 215000 },
      { score: 335.0, rank: 335000 },
      { score: 305.0, rank: 490000 },
      { score: 275.0, rank: 710000 },
      { score: 245.0, rank: 990000 },
      { score: 215.0, rank: 1340000 },
      { score: 185.0, rank: 1720000 },
      { score: 155.0, rank: 2180000 },
      { score: 120.0, rank: 2750000 },
    ];

    let best = 145000;
    if (placementScore >= anchors[0].score) {
      best = anchors[0].rank;
    } else if (placementScore <= anchors[anchors.length - 1].score) {
      best = anchors[anchors.length - 1].rank;
    } else {
      for (let i = 0; i < anchors.length - 1; i++) {
        const s1 = anchors[i].score;
        const r1 = anchors[i].rank;
        const s2 = anchors[i + 1].score;
        const r2 = anchors[i + 1].rank;
        if (placementScore <= s1 && placementScore >= s2) {
          const t = (s1 - placementScore) / (s1 - s2);
          best = Math.round(r1 * (1 - t) + r2 * t);
          break;
        }
      }
    }

    const delta = Math.max(50, Math.round(best * 0.12));
    const minRank = Math.max(1, best - delta);
    const maxRank = best + delta;

    let band = "1.000.000+ Sıralama";
    if (best <= 1000) band = "İlk 1.000 (Derece Bandı)";
    else if (best <= 5000) band = "İlk 5.000";
    else if (best <= 10000) band = "İlk 10.000";
    else if (best <= 20000) band = "İlk 20.000";
    else if (best <= 50000) band = "İlk 50.000";
    else if (best <= 100000) band = "İlk 100.000";
    else if (best <= 250000) band = "İlk 250.000";
    else if (best <= 500000) band = "İlk 500.000";
    else if (best <= 1000000) band = "İlk 1.000.000";

    return {
      best,
      minRank,
      maxRank,
      range: `${minRank.toLocaleString('tr-TR')} - ${maxRank.toLocaleString('tr-TR')}`,
      band,
    };
  };

  // Simulator calculation
  const calculateSimulation = async (tyt: number, ayt: number, obp: number) => {
    // 1. Instant accurate client-side computation
    const tytScore = 100.0 + (tyt * 3.3333);
    const aytScore = 100.0 + (ayt * 5.0);
    const rawScore = Math.round(((tytScore * 0.40) + (aytScore * 0.60)) * 100) / 100;
    const obpContribution = Math.round((obp * 0.60) * 100) / 100;
    const placementScore = Math.round((rawScore + obpContribution) * 100) / 100;
    const rankInfo = calculateOsymRank(placementScore);

    const localResult = {
      placement_score: placementScore,
      raw_score: rawScore,
      raw_yks: rawScore,
      obp_contribution: obpContribution,
      estimated_rank_range: rankInfo.range,
      best_estimate: rankInfo.best,
      band: rankInfo.band,
    };
    setSimResult(localResult);

    // 2. Sync with backend API
    try {
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8001';
      const res = await authFetch(`${backendUrl}/api/v1/student/rankings/simulate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tyt_net: tyt, ayt_net: ayt, obp }),
      });
      if (res.ok) {
        const data = await res.json();
        setSimResult({
          ...data,
          raw_score: data.raw_score ?? data.raw_yks ?? rawScore,
          obp_contribution: data.obp_contribution ?? obpContribution,
          placement_score: data.placement_score ?? placementScore,
        });
      }
    } catch (e) {
      // Keep local result
    }
  };

  useEffect(() => {
    calculateSimulation(simTytNet, simAytNet, simObp);
  }, []);

  // Fallback data
  const student = rankingsData?.student || {
    name: 'Arda Kılıç',
    student_number: '1094',
    class_name: '12-A Sayısal',
    gpa: '94.8',
    track: 'Sayısal (MF)',
  };

  const league = rankingsData?.league || {
    name: 'Elmas Lig',
    tier: 'Tier I',
    xp: 1540,
    next_tier_xp: 1750,
    status: 'promoted',
    season_ends_in: '3 Gün 6 Saat',
  };

  const classList = rankingsData?.class_leaderboard || [
    { rank: 1, student_name: 'Deniz Kaya', student_number: '1042', score: 492.5, net: 108.5, solved_questions: 2450, league: 'Şampiyonlar Ligi', badge: '👑', trend: 'up', trend_diff: 0, is_current_user: false },
    { rank: 2, student_name: 'Zeynep Demir', student_number: '1058', score: 485.2, net: 105.0, solved_questions: 2210, league: 'Elmas Lig', badge: '🥈', trend: 'up', trend_diff: 1, is_current_user: false },
    { rank: 3, student_name: 'Arda Kılıç', student_number: '1094', score: 478.4, net: 102.5, solved_questions: 2050, league: 'Elmas Lig', badge: '🥉', trend: 'up', trend_diff: 2, is_current_user: true },
    { rank: 4, student_name: 'Can Yıldız', student_number: '1102', score: 466.0, net: 98.0, solved_questions: 1840, league: 'Elmas Lig', badge: '💎', trend: 'same', trend_diff: 0, is_current_user: false },
    { rank: 5, student_name: 'Melis Aydın', student_number: '1115', score: 459.8, net: 96.5, solved_questions: 1760, league: 'Platin Lig', badge: '⭐', trend: 'down', trend_diff: 1, is_current_user: false },
    { rank: 6, student_name: 'Burak Şen', student_number: '1124', score: 451.2, net: 93.0, solved_questions: 1620, league: 'Platin Lig', badge: '⭐', trend: 'up', trend_diff: 1, is_current_user: false },
    { rank: 7, student_name: 'Ece Polat', student_number: '1138', score: 444.6, net: 91.5, solved_questions: 1550, league: 'Altın Lig', badge: '✨', trend: 'same', trend_diff: 0, is_current_user: false },
    { rank: 8, student_name: 'Kaan Öztürk', student_number: '1145', score: 438.0, net: 89.0, solved_questions: 1490, league: 'Altın Lig', badge: '✨', trend: 'down', trend_diff: 2, is_current_user: false },
  ];

  const branchList = rankingsData?.branch_leaderboard || [
    { rank: 1, branch_name: '12-A Sayısal', student_count: 34, avg_net: 98.4, avg_score: 462.8, total_solved_questions: 48200, badge: '🏆 Lider Şube', is_student_branch: true },
    { rank: 2, branch_name: '12-B Sayısal', student_count: 35, avg_net: 94.2, avg_score: 451.3, total_solved_questions: 42150, badge: '🥈 2. Şube', is_student_branch: false },
    { rank: 3, branch_name: '12-C Eşit Ağırlık', student_count: 36, avg_net: 89.6, avg_score: 438.0, total_solved_questions: 38400, badge: '🥉 3. Şube', is_student_branch: false },
    { rank: 4, branch_name: '12-D Sayısal', student_count: 38, avg_net: 86.1, avg_score: 425.5, total_solved_questions: 35800, badge: '4. Şube', is_student_branch: false },
    { rank: 5, branch_name: '12-E Sözel & Dil', student_count: 42, avg_net: 81.3, avg_score: 410.2, total_solved_questions: 31200, badge: '5. Şube', is_student_branch: false },
  ];

  const mockRankings = rankingsData?.mock_exam_rankings || {
    tyt: {
      exam_name: 'Türkiye Geneli Kurumsal TYT #4',
      exam_date: '22 Kasım 2026',
      net: 104.75,
      score: 468.20,
      class_rank: 2,
      class_total: 34,
      school_rank: 8,
      school_total: 185,
      city_rank: 215,
      city_total: 45200,
      city_name: 'İstanbul',
      tr_rank: 1180,
      tr_total: 312000,
      percentile: 0.38,
      breakdown: {
        turkce: { net: 36.5, total: 40 },
        matematik: { net: 34.0, total: 40 },
        fen: { net: 18.25, total: 20 },
        sosyal: { net: 16.0, total: 20 },
      },
    },
    ayt: {
      exam_name: 'Türkiye Geneli Kurumsal AYT #3',
      exam_date: '23 Kasım 2026',
      net: 72.50,
      score: 485.60,
      class_rank: 3,
      class_total: 34,
      school_rank: 14,
      school_total: 185,
      city_rank: 310,
      city_total: 45200,
      city_name: 'İstanbul',
      tr_rank: 1640,
      tr_total: 312000,
      percentile: 0.52,
      breakdown: {
        matematik: { net: 36.0, total: 40 },
        fizik: { net: 12.5, total: 14 },
        kimya: { net: 11.0, total: 13 },
        biyoloji: { net: 13.0, total: 13 },
      },
    },
    yks_combined: {
      placement_score: 478.4,
      raw_score: 421.5,
      obp_contribution: 56.9,
      track: 'Sayısal (MF)',
      class_rank: 3,
      class_total: 34,
      school_rank: 12,
      school_total: 185,
      city_rank: 284,
      city_total: 45200,
      city_name: 'İstanbul',
      tr_rank: 1420,
      tr_total: 312000,
      percentile: 0.45,
    },
  };

  const questionLeague = rankingsData?.question_solving_league || {
    weekly_rank: 2,
    weekly_solved: 780,
    class_avg_weekly: 450,
    school_avg_weekly: 380,
    leaderboard: [
      { rank: 1, name: 'Melis Aydın', solved: 820, is_current: false },
      { rank: 2, name: 'Arda Kılıç', solved: 780, is_current: true },
      { rank: 3, name: 'Deniz Kaya', solved: 740, is_current: false },
      { rank: 4, name: 'Zeynep Demir', solved: 690, is_current: false },
      { rank: 5, name: 'Can Yıldız', solved: 610, is_current: false },
    ],
  };

  const yksProj = rankingsData?.yks_projection || {
    estimated_rank_range: '12.500 - 16.000',
    best_estimate: 14850,
    target_program: 'İTÜ - Bilgisayar Mühendisliği',
    target_program_min_rank: 8200,
    rank_gap: 6650,
    needed_net_delta: '+4.5 Net (AYT Matematik veya Fizik)',
    bands: [
      { title: 'İlk 1.000', min_score: 525, achieved: false },
      { title: 'İlk 5.000', min_score: 498, achieved: false },
      { title: 'İlk 10.000', min_score: 486, achieved: false },
      { title: 'İlk 20.000', min_score: 465, achieved: true },
      { title: 'İlk 50.000', min_score: 435, achieved: true },
    ],
  };

  const podiumStudents = useMemo(() => {
    const sorted = [...classList].sort((a, b) => a.rank - b.rank);
    return {
      first: sorted[0] || null,
      second: sorted[1] || null,
      third: sorted[2] || null,
    };
  }, [classList]);

  return (
    <div className="space-y-6 pb-16">
      {/* ──────────────────────────────────────────────────────────────────────────
          1. GAMIFICATION LEAGUE HERO (FİZİKİ DERECELENDİRME VE LİG KARTI)
          ────────────────────────────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        style={{
          background: isDark
            ? 'linear-gradient(135deg, rgba(30, 24, 54, 0.9) 0%, rgba(18, 20, 32, 0.95) 100%)'
            : 'linear-gradient(135deg, #FAF7FF 0%, #FFFFFF 100%)',
          borderColor: isDark ? 'rgba(147, 51, 234, 0.3)' : 'rgba(147, 51, 234, 0.25)',
          boxShadow: isDark
            ? '0 12px 35px -8px rgba(124, 58, 237, 0.2), inset 0 1px 0 rgba(255,255,255,0.08)'
            : '0 10px 30px -10px rgba(124, 58, 237, 0.12), inset 0 1px 0 #FFFFFF',
        }}
        className="relative overflow-hidden rounded-3xl border p-6 md:p-8"
      >
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-purple-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-16 h-64 w-64 rounded-full bg-amber-500/10 blur-3xl" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          {/* Sol: Profil & Lig Bilgisi */}
          <div className="flex items-start gap-4 sm:gap-5">
            <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-600 via-indigo-600 to-amber-500 p-[2px] shadow-lg shadow-purple-500/25">
              <div className="flex h-full w-full items-center justify-center rounded-[14px] bg-[#12131A]">
                <span className="text-3xl">💎</span>
              </div>
              <motion.div
                animate={{ rotate: [0, 10, -10, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -top-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-amber-400 text-xs text-amber-950 font-black shadow-md"
              >
                #3
              </motion.div>
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-purple-100 dark:bg-purple-500/15 px-3 py-0.5 text-xs font-bold text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-500/30">
                  {league.name} • {league.tier}
                </span>
                <span className="flex items-center gap-1.5 rounded-full bg-emerald-100 dark:bg-emerald-500/15 px-3 py-0.5 text-xs font-bold text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/30">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  Terfi Bölgesinde
                </span>
                <span className="rounded-full bg-slate-100 dark:bg-zinc-800 px-2.5 py-0.5 text-xs font-bold text-slate-700 dark:text-zinc-300 border border-slate-200 dark:border-zinc-700">
                  {student.class_name}
                </span>
              </div>

              <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-900 dark:text-slate-100">
                {student.name} • Başarı ve Sıralama Portali
              </h2>
              <p className="mt-0.5 text-xs sm:text-sm font-semibold text-slate-600 dark:text-zinc-300">
                Sınıf, okul şubeleri, il ve Türkiye geneli denemeler ile yapay zeka destekli ÖSYM YKS projeksiyonu.
              </p>
            </div>
          </div>

          {/* Sağ: Yeni Nesil Oyunlaştırılmış Terfi & XP İstasyonu */}
          <div
            className="relative flex flex-col gap-3 min-w-[310px] sm:min-w-[340px] rounded-2xl p-4 sm:p-5 border shadow-lg transition-all"
            style={{
              background: isDark
                ? 'linear-gradient(135deg, rgba(22, 25, 42, 0.85) 0%, rgba(15, 17, 28, 0.95) 100%)'
                : 'linear-gradient(135deg, #FFFFFF 0%, #F8FAFC 100%)',
              borderColor: isDark ? 'rgba(168, 85, 247, 0.35)' : 'rgba(168, 85, 247, 0.25)',
              boxShadow: isDark
                ? '0 10px 30px -8px rgba(124, 58, 237, 0.25), inset 0 1px 0 rgba(255,255,255,0.08)'
                : '0 8px 24px -6px rgba(124, 58, 237, 0.12), inset 0 1px 0 #FFFFFF',
            }}
          >
            {/* Üst Satır: Etiket ve Tamamlanma Yüzdesi */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-lg bg-purple-500/20 text-purple-600 dark:text-purple-400">
                  <Zap className="h-3 w-3 fill-current" />
                </span>
                <span className="text-[11px] font-black tracking-wider uppercase text-purple-700 dark:text-purple-300">
                  Terfi Hedefi
                </span>
              </div>

              <span className="rounded-full bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300 border border-purple-300 dark:border-purple-500/30 px-2.5 py-0.5 text-[11px] font-mono font-black">
                %{Math.round((league.xp / league.next_tier_xp) * 100)} İlerleme
              </span>
            </div>

            {/* Orta Satır: Hedef Lig İsmi ve XP Sayacı (Geniş ve Ferah) */}
            <div className="flex items-end justify-between pt-1">
              <div>
                <span className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 block">
                  Sonraki Aşama
                </span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-base">👑</span>
                  <span className="text-sm sm:text-base font-black text-slate-900 dark:text-white tracking-tight">
                    Şampiyonlar Ligi
                  </span>
                </div>
              </div>

              <div className="text-right">
                <div className="flex items-baseline justify-end gap-1 font-mono">
                  <span className="text-xl sm:text-2xl font-black text-purple-700 dark:text-purple-300">
                    {league.xp.toLocaleString('tr-TR')}
                  </span>
                  <span className="text-xs font-bold text-slate-400 dark:text-zinc-400">
                    / {league.next_tier_xp.toLocaleString('tr-TR')} XP
                  </span>
                </div>
              </div>
            </div>

            {/* Özel Enerji İlerleme Çubuğu */}
            <div className="relative mt-1">
              <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-zinc-800 overflow-hidden p-[1px]">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, (league.xp / league.next_tier_xp) * 100)}%` }}
                  transition={{ duration: 1.2, ease: 'easeOut' }}
                  className="h-full rounded-full bg-gradient-to-r from-purple-600 via-indigo-500 to-amber-400 shadow-sm relative"
                >
                  {/* Animasyonlu Işık Efekti */}
                  <div className="absolute inset-0 bg-white/20 animate-pulse" />
                </motion.div>
              </div>
            </div>

            {/* Alt Bilgi Şeridi: Kalan Süre ve Gereken XP */}
            <div
              className="mt-1 pt-2.5 border-t flex items-center justify-between text-xs font-semibold"
              style={{ borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0' }}
            >
              <div className="flex items-center gap-1.5 text-slate-600 dark:text-zinc-300">
                <Clock className="h-3.5 w-3.5 text-amber-500" />
                <span>
                  Sezon: <strong className="text-amber-700 dark:text-amber-400 font-bold">{league.season_ends_in}</strong>
                </span>
              </div>

              <span className="flex items-center gap-1 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 px-2 py-0.5 text-[11px] font-black border border-emerald-300 dark:border-emerald-500/25">
                <Shield className="h-3 w-3" />
                +{league.next_tier_xp - league.xp} XP Kaldı
              </span>
            </div>
          </div>
        </div>

        {/* Lig Seviyeleri (Ligler) Ayak İzi */}
        <div
          className="mt-6 pt-5 border-t flex items-center gap-2.5 overflow-x-auto no-scrollbar text-xs"
          style={{ borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#E2E8F0' }}
        >
          <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-zinc-300 shrink-0">
            LİGLER:
          </span>
          {[
            { name: 'Altın Lig', icon: '🥇', active: false, status: 'Tamamlandı' },
            { name: 'Platin Lig', icon: '⭐', active: false, status: 'Tamamlandı' },
            { name: 'Elmas Lig (Tier I)', icon: '💎', active: true, status: 'Mevcut Konumun' },
            { name: 'Usta Ligi', icon: '⚔️', active: false, status: 'Kilitli (1.800 XP)' },
            { name: 'Şampiyonlar Ligi', icon: '👑', active: false, status: 'Kilitli (2.500 XP)' },
          ].map((item, idx) => (
            <div
              key={idx}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border shrink-0 text-xs transition-all ${
                item.active
                  ? 'bg-purple-100 border-purple-400 text-purple-900 font-black dark:bg-purple-600/25 dark:border-purple-400 dark:text-purple-200 shadow-sm'
                  : 'bg-slate-100 border-slate-300 text-slate-800 font-bold dark:bg-zinc-800/60 dark:border-zinc-700 dark:text-zinc-300'
              }`}
            >
              <span>{item.icon}</span>
              <span>{item.name}</span>
              {item.active && (
                <span className="ml-1 text-[10px] bg-purple-600 text-white font-black px-1.5 py-0.2 rounded-full">
                  SEN
                </span>
              )}
            </div>
          ))}
        </div>
      </motion.div>

      {/* ──────────────────────────────────────────────────────────────────────────
          2. DYNAMIC METRIC PODS (4 BÜYÜK FİZİKİ SIRALAMA KARTI)
          ────────────────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Sınıf Sırası */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.05 }}
          style={{ backgroundColor: isDark ? ui.card : '#FFFFFF', borderColor: isDark ? ui.cardBorder : '#E2E8F0' }}
          className="relative rounded-2xl border p-5 shadow-sm overflow-hidden group hover:border-purple-500/50 transition-all"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-100 dark:bg-purple-500/15 text-purple-700 dark:text-purple-400">
                <Users className="h-5 w-5" />
              </div>
              <span className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-zinc-200">
                Sınıf İçi Sıra
              </span>
            </div>
            <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/25">
              İlk %9
            </span>
          </div>

          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-black font-mono tracking-tight text-slate-900 dark:text-white">
              #{mockRankings.yks_combined?.class_rank || 3}
            </span>
            <span className="text-sm font-bold text-slate-500 dark:text-zinc-400">
              / {mockRankings.yks_combined?.class_total || 34} Öğrenci
            </span>
          </div>

          <p className="mt-2 text-xs flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-400">
            <TrendingUp className="h-3.5 w-3.5" /> 12-A Sayısal şubesinde 3. sıradasın
          </p>
        </motion.div>

        {/* Okul 12. Sınıflar Sırası */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          style={{ backgroundColor: isDark ? ui.card : '#FFFFFF', borderColor: isDark ? ui.cardBorder : '#E2E8F0' }}
          className="relative rounded-2xl border p-5 shadow-sm overflow-hidden group hover:border-indigo-500/50 transition-all"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-400">
                <School className="h-5 w-5" />
              </div>
              <span className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-zinc-200">
                Okul Sırası
              </span>
            </div>
            <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-500/25">
              12. Sınıflar
            </span>
          </div>

          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-black font-mono tracking-tight text-slate-900 dark:text-white">
              #{mockRankings.yks_combined?.school_rank || 12}
            </span>
            <span className="text-sm font-bold text-slate-500 dark:text-zinc-400">
              / {mockRankings.yks_combined?.school_total || 185} Öğrenci
            </span>
          </div>

          <p className="mt-2 text-xs flex items-center gap-1.5 font-bold text-indigo-700 dark:text-indigo-400">
            <Star className="h-3.5 w-3.5" /> Tüm 12. sınıflarda ilk %6.5 dilim
          </p>
        </motion.div>

        {/* İstanbul İl Sıralaması */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.15 }}
          style={{ backgroundColor: isDark ? ui.card : '#FFFFFF', borderColor: isDark ? ui.cardBorder : '#E2E8F0' }}
          className="relative rounded-2xl border p-5 shadow-sm overflow-hidden group hover:border-amber-500/50 transition-all"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-400">
                <MapPin className="h-5 w-5" />
              </div>
              <span className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-zinc-200">
                İstanbul Geneli
              </span>
            </div>
            <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300 border border-amber-300 dark:border-amber-500/25">
              İl Derecesi
            </span>
          </div>

          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-black font-mono tracking-tight text-slate-900 dark:text-white">
              #{mockRankings.yks_combined?.city_rank?.toLocaleString('tr-TR') || 284}
            </span>
            <span className="text-sm font-bold text-slate-500 dark:text-zinc-400">
              / {mockRankings.yks_combined?.city_total?.toLocaleString('tr-TR') || '45.200'}
            </span>
          </div>

          <p className="mt-2 text-xs flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-400">
            <Award className="h-3.5 w-3.5" /> İstanbul genelinde ilk %0.6 dilimdesin
          </p>
        </motion.div>

        {/* Türkiye Geneli Sıralaması */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.2 }}
          style={{ backgroundColor: isDark ? ui.card : '#FFFFFF', borderColor: isDark ? ui.cardBorder : '#E2E8F0' }}
          className="relative rounded-2xl border p-5 shadow-sm overflow-hidden group hover:border-rose-500/50 transition-all"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-100 dark:bg-rose-500/15 text-rose-700 dark:text-rose-400">
                <Globe2 className="h-5 w-5" />
              </div>
              <span className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-zinc-200">
                Türkiye Geneli
              </span>
            </div>
            <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-900 dark:bg-rose-500/15 dark:text-rose-300 border border-rose-300 dark:border-rose-500/25">
              TR Geneli Kurumsal
            </span>
          </div>

          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-black font-mono tracking-tight text-slate-900 dark:text-white">
              #{mockRankings.yks_combined?.tr_rank?.toLocaleString('tr-TR') || '1.420'}
            </span>
            <span className="text-sm font-bold text-slate-500 dark:text-zinc-400">
              / {mockRankings.yks_combined?.tr_total?.toLocaleString('tr-TR') || '312.000'}
            </span>
          </div>

          <p className="mt-2 text-xs flex items-center gap-1.5 font-bold text-rose-700 dark:text-rose-400">
            <Crown className="h-3.5 w-3.5" /> %0.45 Yüzdelik Dilim (Derece Adayı)
          </p>
        </motion.div>
      </div>

      {/* ──────────────────────────────────────────────────────────────────────────
          3. MAIN INTERACTIVE TABS (ALT BÖLÜM SEKMELERİ)
          ────────────────────────────────────────────────────────────────────────── */}
      <div
        className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar border-b"
        style={{ borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#E2E8F0' }}
      >
        {[
          { id: 'class', label: 'Sınıf İçi Sıralama (12-A)', icon: Users },
          { id: 'branches', label: 'Okul Şubeleri Ligi', icon: School },
          { id: 'exams', label: 'Deneme Sınavları (TYT / AYT)', icon: BarChart3 },
          { id: 'questions', label: 'Soru Çözüm Ligi', icon: Flame },
          { id: 'yks', label: 'Tahmini YKS & Simülatör', icon: Sliders },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`relative flex items-center gap-2 px-4 py-2.5 rounded-xl font-black text-xs sm:text-sm whitespace-nowrap transition-all border ${
                isActive
                  ? 'bg-purple-600 text-white border-purple-600 shadow-md shadow-purple-600/30'
                  : 'bg-white/80 dark:bg-zinc-800/40 border-slate-300 dark:border-transparent text-slate-700 dark:text-zinc-300 hover:text-purple-700 dark:hover:text-white hover:border-purple-300'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ──────────────────────────────────────────────────────────────────────────
          TAB 1: SINIF İÇİ SIRALAMA & PODYUM (12-A SAYISAL)
          ────────────────────────────────────────────────────────────────────────── */}
      {activeTab === 'class' && (
        <motion.div
          key="tab-class"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="space-y-6"
        >
          {/* FİZİKİ PODYUM (1., 2. ve 3. Dereceler) */}
          <div
            style={{ backgroundColor: isDark ? ui.card : '#FFFFFF', borderColor: isDark ? ui.cardBorder : '#E2E8F0' }}
            className="rounded-3xl border p-6 md:p-8 shadow-sm"
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
                  12-A Sayısal Sınıf Podyumu 🏆
                </h3>
                <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-zinc-300 mt-0.5">
                  Son deneme sınavı ve haftalık soru puanlarına göre ilk 3 öğrenci
                </p>
              </div>
              <span className="rounded-full bg-purple-100 dark:bg-purple-500/15 px-3 py-1 text-xs font-black text-purple-800 dark:text-purple-300 border border-purple-300 dark:border-purple-500/30">
                34 Öğrenci Katılımı
              </span>
            </div>

            {/* Podyum Görsel Sahnesi */}
            <div className="flex items-end justify-center gap-3 sm:gap-6 pt-10 pb-4 max-w-2xl mx-auto">
              {/* 2. Sıra (Gümüş - Sol) */}
              {podiumStudents.second && (
                <div className="flex flex-col items-center flex-1 max-w-[170px]">
                  <div className="relative mb-2">
                    <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl bg-gradient-to-tr from-slate-400 to-slate-200 p-[2px] shadow-lg">
                      <div className="h-full w-full rounded-[14px] bg-[#1a1c23] flex items-center justify-center text-xl sm:text-2xl font-black text-slate-200">
                        {podiumStudents.second.student_name.slice(0, 2).toUpperCase()}
                      </div>
                    </div>
                    <div className="absolute -top-3 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-slate-300 text-slate-900 font-black text-xs shadow-md">
                      2
                    </div>
                  </div>

                  <span className="text-xs sm:text-sm font-black text-center line-clamp-1 text-slate-900 dark:text-white">
                    {podiumStudents.second.student_name}
                  </span>
                  <span className="text-xs font-mono font-bold text-slate-600 dark:text-zinc-300">
                    {podiumStudents.second.score} Puan
                  </span>

                  {/* Podyum Basamağı */}
                  <div className="mt-3 w-full h-28 sm:h-32 rounded-t-2xl bg-gradient-to-t from-slate-200 to-slate-100 dark:from-slate-700/40 dark:to-slate-500/20 border-t-2 border-slate-400 flex flex-col items-center justify-center p-2 text-center shadow-inner">
                    <span className="text-2xl">🥈</span>
                    <span className="text-xs font-black text-slate-800 dark:text-slate-200">2. Derece</span>
                    <span className="text-xs text-slate-600 dark:text-zinc-300 font-mono font-bold mt-1">
                      {podiumStudents.second.net} Net
                    </span>
                  </div>
                </div>
              )}

              {/* 1. Sıra (Altın - Orta - En Yüksek) */}
              {podiumStudents.first && (
                <div className="flex flex-col items-center flex-1 max-w-[190px] -mt-6">
                  <div className="relative mb-2">
                    <motion.div
                      animate={{ y: [0, -4, 0] }}
                      transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                      className="absolute -top-7 left-1/2 -translate-x-1/2 text-2xl"
                    >
                      👑
                    </motion.div>
                    <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-2xl bg-gradient-to-tr from-amber-500 via-yellow-400 to-amber-200 p-[2px] shadow-xl shadow-amber-500/25">
                      <div className="h-full w-full rounded-[14px] bg-[#1a1710] flex items-center justify-center text-2xl sm:text-3xl font-black text-amber-300">
                        {podiumStudents.first.student_name.slice(0, 2).toUpperCase()}
                      </div>
                    </div>
                    <div className="absolute -top-2 -right-2 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-yellow-500 text-amber-950 font-black text-sm shadow-md">
                      1
                    </div>
                  </div>

                  <span className="text-xs sm:text-sm font-black text-center line-clamp-1 text-slate-900 dark:text-white">
                    {podiumStudents.first.student_name}
                  </span>
                  <span className="text-xs font-mono text-amber-800 dark:text-amber-400 font-black">
                    {podiumStudents.first.score} Puan
                  </span>

                  {/* Podyum Basamağı */}
                  <div className="mt-3 w-full h-36 sm:h-44 rounded-t-2xl bg-gradient-to-t from-amber-100 via-amber-50 to-yellow-100/80 dark:from-amber-600/40 dark:via-amber-500/20 dark:to-yellow-400/30 border-t-2 border-yellow-400 flex flex-col items-center justify-center p-2 text-center shadow-lg shadow-amber-500/10">
                    <span className="text-3xl">🏆</span>
                    <span className="text-xs font-black text-amber-950 dark:text-amber-300">Sınıf Şampiyonu</span>
                    <span className="text-xs text-amber-900 dark:text-amber-200 font-mono font-bold mt-1">
                      {podiumStudents.first.net} Net
                    </span>
                  </div>
                </div>
              )}

              {/* 3. Sıra (Bronz / SEN - Sağ) */}
              {podiumStudents.third && (
                <div className="flex flex-col items-center flex-1 max-w-[170px]">
                  <div className="relative mb-2">
                    <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl bg-gradient-to-tr from-amber-700 to-orange-400 p-[2px] shadow-lg">
                      <div className="h-full w-full rounded-[14px] bg-[#1d1714] flex items-center justify-center text-xl sm:text-2xl font-black text-orange-300">
                        {podiumStudents.third.student_name.slice(0, 2).toUpperCase()}
                      </div>
                    </div>
                    <div className="absolute -top-3 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-amber-700 text-amber-100 font-black text-xs shadow-md">
                      3
                    </div>
                    {podiumStudents.third.is_current_user && (
                      <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-purple-600 px-2.5 py-0.5 text-[10px] font-black text-white shadow-md">
                        SEN
                      </span>
                    )}
                  </div>

                  <span className="text-xs sm:text-sm font-black text-center line-clamp-1 text-slate-900 dark:text-white">
                    {podiumStudents.third.student_name}
                  </span>
                  <span className="text-xs font-mono font-bold text-slate-600 dark:text-zinc-300">
                    {podiumStudents.third.score} Puan
                  </span>

                  {/* Podyum Basamağı */}
                  <div className="mt-3 w-full h-24 sm:h-28 rounded-t-2xl bg-gradient-to-t from-orange-100 to-amber-50 dark:from-orange-900/40 dark:to-amber-700/20 border-t-2 border-amber-600 flex flex-col items-center justify-center p-2 text-center shadow-inner">
                    <span className="text-2xl">🥉</span>
                    <span className="text-xs font-black text-amber-900 dark:text-amber-400">3. Derece</span>
                    <span className="text-xs text-slate-600 dark:text-zinc-300 font-mono font-bold mt-1">
                      {podiumStudents.third.net} Net
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* TÜM SINIF LİSTESİ TABLOSU */}
          <div
            style={{ backgroundColor: isDark ? ui.card : '#FFFFFF', borderColor: isDark ? ui.cardBorder : '#E2E8F0' }}
            className="rounded-3xl border overflow-hidden shadow-sm"
          >
            <div className="p-5 border-b flex items-center justify-between" style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}>
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                <h4 className="font-black text-sm sm:text-base text-slate-900 dark:text-white">
                  12-A Sayısal Sınıf Sıralama Tablosu
                </h4>
              </div>
              <span className="text-xs font-bold text-slate-600 dark:text-zinc-400">
                Puan ve Net Bazlı Sıralama
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr
                    className="border-b text-xs font-black uppercase tracking-wider text-slate-700 dark:text-zinc-300"
                    style={{
                      borderColor: isDark ? ui.line : '#E2E8F0',
                      backgroundColor: isDark ? 'rgba(0,0,0,0.2)' : '#F8FAFC',
                    }}
                  >
                    <th className="py-3.5 px-4">Sıra</th>
                    <th className="py-3.5 px-4">Öğrenci</th>
                    <th className="py-3.5 px-4">Lig</th>
                    <th className="py-3.5 px-4 text-center">Çözülen Soru</th>
                    <th className="py-3.5 px-4 text-center">Net</th>
                    <th className="py-3.5 px-4 text-right">YKS Puanı</th>
                    <th className="py-3.5 px-4 text-center">Trend</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}>
                  {classList.map((st: any) => {
                    const isSelf = st.is_current_user;
                    return (
                      <tr
                        key={st.rank}
                        className={`transition-colors ${
                          isSelf
                            ? 'bg-purple-100/70 dark:bg-purple-600/20 font-bold'
                            : 'hover:bg-slate-50 dark:hover:bg-zinc-800/20'
                        }`}
                      >
                        <td className="py-3.5 px-4 font-mono font-black text-slate-900 dark:text-white">
                          <div className="flex items-center gap-1.5">
                            {st.rank === 1 && <span>👑</span>}
                            {st.rank === 2 && <span>🥈</span>}
                            {st.rank === 3 && <span>🥉</span>}
                            <span>#{st.rank}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-black ${
                              isSelf
                                ? 'bg-purple-600 text-white shadow-sm'
                                : 'bg-slate-200 text-slate-800 dark:bg-zinc-800 dark:text-zinc-200'
                            }`}>
                              {st.student_name.slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className={`font-black ${isSelf ? 'text-purple-900 dark:text-purple-300' : 'text-slate-900 dark:text-white'}`}>
                                  {st.student_name}
                                </span>
                                {isSelf && (
                                  <span className="rounded-full bg-purple-600 text-white text-[9px] font-black px-1.5 py-0.2">
                                    SEN
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
                                No: {st.student_number}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="rounded-full bg-slate-100 border border-slate-300 dark:bg-zinc-800 dark:border-transparent px-2.5 py-0.5 text-xs text-slate-800 dark:text-zinc-200 font-bold">
                            {st.league}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono font-black text-slate-900 dark:text-white">
                          {st.solved_questions.toLocaleString('tr-TR')}
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono font-black text-amber-800 dark:text-amber-400 text-sm">
                          {st.net}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-black text-slate-900 dark:text-white text-sm">
                          {st.score}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          {st.trend === 'up' && (
                            <span className="inline-flex items-center gap-0.5 text-emerald-700 dark:text-emerald-400 font-black text-xs">
                              <TrendingUp className="h-3.5 w-3.5" /> +{st.trend_diff}
                            </span>
                          )}
                          {st.trend === 'down' && (
                            <span className="inline-flex items-center gap-0.5 text-rose-700 dark:text-rose-400 font-black text-xs">
                              <TrendingDown className="h-3.5 w-3.5" /> -{st.trend_diff}
                            </span>
                          )}
                          {st.trend === 'same' && (
                            <span className="inline-flex items-center text-slate-500 dark:text-zinc-400 text-xs font-bold">
                              <Minus className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </motion.div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────────
          TAB 2: OKUL ŞUBELERİ ARASI LİG (12. SINIFLAR)
          ────────────────────────────────────────────────────────────────────────── */}
      {activeTab === 'branches' && (
        <motion.div
          key="tab-branches"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="space-y-6"
        >
          {/* Header Banner */}
          <div
            style={{ backgroundColor: isDark ? ui.card : '#FFFFFF', borderColor: isDark ? ui.cardBorder : '#E2E8F0' }}
            className="rounded-3xl border p-6 shadow-sm"
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-amber-100 dark:bg-amber-500/15 px-3 py-0.5 text-xs font-black text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-500/25">
                    12. Sınıf Şubeleri Arası Yarış
                  </span>
                  <span className="rounded-full bg-emerald-100 dark:bg-emerald-500/15 px-3 py-0.5 text-xs font-black text-emerald-900 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/25">
                    🏆 12-A Şubesi Zirvede
                  </span>
                </div>
                <h3 className="text-xl font-black tracking-tight text-slate-900 dark:text-white mt-2">
                  Okul Şubeleri Başarı & Soru Ligi
                </h3>
                <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-zinc-300 mt-1">
                  Şubelerin ortalama TYT/AYT netleri, toplam çözdükleri soru sayıları ve başarı puanları kıyaslaması.
                </p>
              </div>

              <div className="rounded-2xl bg-purple-100 dark:bg-purple-500/10 border border-purple-300 dark:border-purple-500/25 p-4 text-center sm:text-right">
                <span className="text-xs font-black text-purple-900 dark:text-purple-300 uppercase tracking-wider block">
                  ŞUBE BONUSU
                </span>
                <span className="text-base font-black text-purple-900 dark:text-purple-200">
                  +500 XP Haftalık Bonus
                </span>
              </div>
            </div>
          </div>

          {/* Şube Kartları Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {branchList.map((branch: any) => {
              const isUserBranch = branch.is_student_branch;
              return (
                <div
                  key={branch.branch_name}
                  style={{
                    backgroundColor: isDark ? ui.card : '#FFFFFF',
                    borderColor: isUserBranch
                      ? isDark ? 'rgba(147, 51, 234, 0.6)' : '#A855F7'
                      : isDark ? ui.cardBorder : '#E2E8F0',
                  }}
                  className={`rounded-2xl border p-5 shadow-sm transition-all relative overflow-hidden ${
                    isUserBranch ? 'ring-2 ring-purple-500/40 shadow-purple-500/15' : ''
                  }`}
                >
                  {isUserBranch && (
                    <div className="absolute top-0 right-0 bg-gradient-to-l from-purple-600 to-indigo-600 text-white font-black text-[10px] px-3 py-0.5 rounded-bl-xl shadow">
                      SENİN ŞUBEN
                    </div>
                  )}

                  <div className="flex items-center gap-3">
                    <div className={`h-12 w-12 rounded-xl flex items-center justify-center font-mono font-black text-lg ${
                      branch.rank === 1
                        ? 'bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30'
                        : branch.rank === 2
                        ? 'bg-slate-200 text-slate-800 border border-slate-300 dark:bg-slate-400/20 dark:text-slate-200 dark:border-slate-400/30'
                        : 'bg-slate-100 text-slate-700 border border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-transparent'
                    }`}>
                      #{branch.rank}
                    </div>

                    <div>
                      <h4 className="font-black text-base text-slate-900 dark:text-white">
                        {branch.branch_name}
                      </h4>
                      <span className="text-xs font-bold text-slate-600 dark:text-zinc-400">
                        {branch.student_count} Öğrenci Kayıtlı
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3 pt-4 border-t" style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}>
                    <div>
                      <span className="text-xs text-slate-600 dark:text-zinc-400 font-bold block">Ortalama Net</span>
                      <span className="text-xl font-black font-mono text-amber-800 dark:text-amber-400">
                        {branch.avg_net}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-600 dark:text-zinc-400 font-bold block">Şube Puanı</span>
                      <span className="text-xl font-black font-mono text-slate-900 dark:text-white">
                        {branch.avg_score}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t flex items-center justify-between text-xs" style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}>
                    <span className="text-slate-700 dark:text-zinc-300 flex items-center gap-1 font-bold">
                      <Flame className="h-4 w-4 text-orange-500" /> Toplam Çözülen:
                    </span>
                    <span className="font-mono font-black text-slate-900 dark:text-white">
                      {branch.total_solved_questions.toLocaleString('tr-TR')} Soru
                    </span>
                  </div>

                  {/* Relative bar */}
                  <div className="mt-2 h-2 w-full rounded-full bg-slate-200 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        isUserBranch
                          ? 'bg-gradient-to-r from-purple-500 to-indigo-500'
                          : 'bg-slate-400 dark:bg-zinc-600'
                      }`}
                      style={{ width: `${(branch.avg_net / 110) * 100}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────────
          TAB 3: DENEME SINAVLARI (TYT, AYT, YKS BİRLEŞİK)
          ────────────────────────────────────────────────────────────────────────── */}
      {activeTab === 'exams' && (
        <motion.div
          key="tab-exams"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="space-y-6"
        >
          {/* Sub Tab Switcher */}
          <div
            className="flex items-center gap-2 p-1.5 rounded-2xl bg-white dark:bg-zinc-800/40 border max-w-fit shadow-sm"
            style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}
          >
            {[
              { id: 'yks_combined', label: 'YKS Birleşik Sıralama (TYT + AYT + OBP)' },
              { id: 'tyt', label: 'TYT Deneme #4 Sıralaması' },
              { id: 'ayt', label: 'AYT Deneme #3 Sıralaması' },
            ].map((sub) => {
              const active = examSubTab === sub.id;
              return (
                <button
                  key={sub.id}
                  onClick={() => setExamSubTab(sub.id as any)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-black transition-all ${
                    active
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'text-slate-700 dark:text-zinc-300 hover:text-purple-600 dark:hover:text-white'
                  }`}
                >
                  {sub.label}
                </button>
              );
            })}
          </div>

          {/* Sınav Detay ve Sıralama Matrisi */}
          <div
            style={{ backgroundColor: isDark ? ui.card : '#FFFFFF', borderColor: isDark ? ui.cardBorder : '#E2E8F0' }}
            className="rounded-3xl border p-6 md:p-8 shadow-sm space-y-6"
          >
            {examSubTab === 'yks_combined' && (
              <div>
                <div
                  className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-5 border-b"
                  style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}
                >
                  <div>
                    <h3 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
                      YKS Birleşik Yerleştirme Sıralaması 🎯
                    </h3>
                    <p className="text-xs sm:text-sm font-bold text-slate-600 dark:text-zinc-300 mt-0.5">
                      ÖSYM 2026 katsayıları ve OBP ({student.gpa}) katkısı eklenmiş resmi projeksiyon
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-slate-600 dark:text-zinc-400 block">Yerleştirme Puanı</span>
                    <span className="text-3xl font-black font-mono text-purple-700 dark:text-purple-400">
                      {mockRankings.yks_combined?.placement_score}
                    </span>
                  </div>
                </div>

                {/* 4 Seviyeli Derece Matrisi */}
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="rounded-2xl border p-4 bg-slate-50 dark:bg-zinc-800/20" style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}>
                    <span className="text-xs font-black text-slate-700 dark:text-zinc-300 uppercase tracking-wider block">Sınıf Sıralaması</span>
                    <span className="text-3xl font-black font-mono mt-1 block text-slate-900 dark:text-white">
                      #{mockRankings.yks_combined?.class_rank}
                    </span>
                    <span className="text-xs font-bold text-slate-500 dark:text-zinc-400">Toplam {mockRankings.yks_combined?.class_total} kişi</span>
                  </div>

                  <div className="rounded-2xl border p-4 bg-slate-50 dark:bg-zinc-800/20" style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}>
                    <span className="text-xs font-black text-slate-700 dark:text-zinc-300 uppercase tracking-wider block">Okul Sıralaması</span>
                    <span className="text-3xl font-black font-mono mt-1 block text-indigo-700 dark:text-indigo-400">
                      #{mockRankings.yks_combined?.school_rank}
                    </span>
                    <span className="text-xs font-bold text-slate-500 dark:text-zinc-400">Toplam {mockRankings.yks_combined?.school_total} kişi</span>
                  </div>

                  <div className="rounded-2xl border p-4 bg-slate-50 dark:bg-zinc-800/20" style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}>
                    <span className="text-xs font-black text-slate-700 dark:text-zinc-300 uppercase tracking-wider block">İstanbul İl Sırası</span>
                    <span className="text-3xl font-black font-mono mt-1 block text-amber-800 dark:text-amber-400">
                      #{mockRankings.yks_combined?.city_rank}
                    </span>
                    <span className="text-xs font-bold text-slate-500 dark:text-zinc-400">Toplam {mockRankings.yks_combined?.city_total?.toLocaleString('tr-TR')} aday</span>
                  </div>

                  <div className="rounded-2xl border p-4 bg-slate-50 dark:bg-zinc-800/20" style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}>
                    <span className="text-xs font-black text-slate-700 dark:text-zinc-300 uppercase tracking-wider block">Türkiye Sıralaması</span>
                    <span className="text-3xl font-black font-mono mt-1 block text-rose-700 dark:text-rose-400">
                      #{mockRankings.yks_combined?.tr_rank?.toLocaleString('tr-TR')}
                    </span>
                    <span className="text-xs font-bold text-slate-500 dark:text-zinc-400">Toplam {mockRankings.yks_combined?.tr_total?.toLocaleString('tr-TR')} aday</span>
                  </div>
                </div>
              </div>
            )}

            {examSubTab === 'tyt' && (
              <div>
                <div
                  className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-5 border-b"
                  style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}
                >
                  <div>
                    <span className="text-xs font-black text-purple-700 dark:text-purple-400">{mockRankings.tyt.exam_date}</span>
                    <h3 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
                      {mockRankings.tyt.exam_name}
                    </h3>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className="text-xs text-slate-600 dark:text-zinc-400 block font-bold">Toplam Net</span>
                      <span className="text-2xl font-black font-mono text-amber-800 dark:text-amber-400">{mockRankings.tyt.net}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-slate-600 dark:text-zinc-400 block font-bold">TYT Puanı</span>
                      <span className="text-2xl font-black font-mono text-slate-900 dark:text-white">{mockRankings.tyt.score}</span>
                    </div>
                  </div>
                </div>

                {/* Ders Dağılımı Kartları */}
                <div className="mt-6">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-zinc-300 mb-3">
                    Ders Bazlı Net Dağılımı
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {Object.entries(mockRankings.tyt.breakdown).map(([subject, data]: any) => (
                      <div key={subject} className="rounded-xl border p-3.5 bg-slate-50 dark:bg-zinc-800/20" style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}>
                        <span className="text-xs font-black capitalize text-slate-800 dark:text-zinc-200 block">{subject}</span>
                        <div className="mt-1 flex items-baseline justify-between">
                          <span className="text-lg font-black font-mono text-purple-700 dark:text-purple-400">{data.net}</span>
                          <span className="text-xs text-slate-500 dark:text-zinc-400 font-mono font-bold">/ {data.total} Soru</span>
                        </div>
                        <div className="mt-2 h-2 w-full rounded-full bg-slate-200 dark:bg-zinc-700/40 overflow-hidden">
                          <div className="h-full bg-purple-600 rounded-full" style={{ width: `${(data.net / data.total) * 100}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Sıralamalar */}
                <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-xl border bg-slate-50 dark:bg-zinc-800/20 text-center" style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}>
                    <span className="text-xs text-slate-600 dark:text-zinc-400 font-bold block">Sınıf Sırası</span>
                    <span className="text-xl font-black font-mono text-slate-900 dark:text-white">#{mockRankings.tyt.class_rank} / {mockRankings.tyt.class_total}</span>
                  </div>
                  <div className="p-3.5 rounded-xl border bg-slate-50 dark:bg-zinc-800/20 text-center" style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}>
                    <span className="text-xs text-slate-600 dark:text-zinc-400 font-bold block">Okul Sırası</span>
                    <span className="text-xl font-black font-mono text-indigo-700 dark:text-indigo-400">#{mockRankings.tyt.school_rank} / {mockRankings.tyt.school_total}</span>
                  </div>
                  <div className="p-3.5 rounded-xl border bg-slate-50 dark:bg-zinc-800/20 text-center" style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}>
                    <span className="text-xs text-slate-600 dark:text-zinc-400 font-bold block">İstanbul İl Sırası</span>
                    <span className="text-xl font-black font-mono text-amber-800 dark:text-amber-400">#{mockRankings.tyt.city_rank}</span>
                  </div>
                  <div className="p-3.5 rounded-xl border bg-slate-50 dark:bg-zinc-800/20 text-center" style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}>
                    <span className="text-xs text-slate-600 dark:text-zinc-400 font-bold block">TR Geneli Sırası</span>
                    <span className="text-xl font-black font-mono text-rose-700 dark:text-rose-400">#{mockRankings.tyt.tr_rank?.toLocaleString('tr-TR')}</span>
                  </div>
                </div>
              </div>
            )}

            {examSubTab === 'ayt' && (
              <div>
                <div
                  className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-5 border-b"
                  style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}
                >
                  <div>
                    <span className="text-xs font-black text-purple-700 dark:text-purple-400">{mockRankings.ayt.exam_date}</span>
                    <h3 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
                      {mockRankings.ayt.exam_name}
                    </h3>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className="text-xs text-slate-600 dark:text-zinc-400 block font-bold">Toplam Net</span>
                      <span className="text-2xl font-black font-mono text-amber-800 dark:text-amber-400">{mockRankings.ayt.net}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-slate-600 dark:text-zinc-400 block font-bold">AYT Puanı</span>
                      <span className="text-2xl font-black font-mono text-slate-900 dark:text-white">{mockRankings.ayt.score}</span>
                    </div>
                  </div>
                </div>

                {/* Ders Dağılımı Kartları */}
                <div className="mt-6">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-zinc-300 mb-3">
                    AYT Sayısal Ders Dağılımı
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {Object.entries(mockRankings.ayt.breakdown).map(([subject, data]: any) => (
                      <div key={subject} className="rounded-xl border p-3.5 bg-slate-50 dark:bg-zinc-800/20" style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}>
                        <span className="text-xs font-black capitalize text-slate-800 dark:text-zinc-200 block">{subject}</span>
                        <div className="mt-1 flex items-baseline justify-between">
                          <span className="text-lg font-black font-mono text-indigo-700 dark:text-indigo-400">{data.net}</span>
                          <span className="text-xs text-slate-500 dark:text-zinc-400 font-mono font-bold">/ {data.total} Soru</span>
                        </div>
                        <div className="mt-2 h-2 w-full rounded-full bg-slate-200 dark:bg-zinc-700/40 overflow-hidden">
                          <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${(data.net / data.total) * 100}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Sıralamalar */}
                <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-xl border bg-slate-50 dark:bg-zinc-800/20 text-center" style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}>
                    <span className="text-xs text-slate-600 dark:text-zinc-400 font-bold block">Sınıf Sırası</span>
                    <span className="text-xl font-black font-mono text-slate-900 dark:text-white">#{mockRankings.ayt.class_rank} / {mockRankings.ayt.class_total}</span>
                  </div>
                  <div className="p-3.5 rounded-xl border bg-slate-50 dark:bg-zinc-800/20 text-center" style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}>
                    <span className="text-xs text-slate-600 dark:text-zinc-400 font-bold block">Okul Sırası</span>
                    <span className="text-xl font-black font-mono text-indigo-700 dark:text-indigo-400">#{mockRankings.ayt.school_rank} / {mockRankings.ayt.school_total}</span>
                  </div>
                  <div className="p-3.5 rounded-xl border bg-slate-50 dark:bg-zinc-800/20 text-center" style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}>
                    <span className="text-xs text-slate-600 dark:text-zinc-400 font-bold block">İstanbul İl Sırası</span>
                    <span className="text-xl font-black font-mono text-amber-800 dark:text-amber-400">#{mockRankings.ayt.city_rank}</span>
                  </div>
                  <div className="p-3.5 rounded-xl border bg-slate-50 dark:bg-zinc-800/20 text-center" style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}>
                    <span className="text-xs text-slate-600 dark:text-zinc-400 font-bold block">TR Geneli Sırası</span>
                    <span className="text-xl font-black font-mono text-rose-700 dark:text-rose-400">#{mockRankings.ayt.tr_rank?.toLocaleString('tr-TR')}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────────
          TAB 4: SORU ÇÖZÜM LİGİ (HAFTALIK / AYLIK TEMPO)
          ────────────────────────────────────────────────────────────────────────── */}
      {activeTab === 'questions' && (
        <motion.div
          key="tab-questions"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="space-y-6"
        >
          {/* Soru Çözüm Metrikleri */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div
              style={{ backgroundColor: isDark ? ui.card : '#FFFFFF', borderColor: isDark ? ui.cardBorder : '#E2E8F0' }}
              className="rounded-2xl border p-5 shadow-sm"
            >
              <div className="flex items-center gap-2 text-purple-700 dark:text-purple-400 text-xs font-black uppercase tracking-wider">
                <Flame className="h-4 w-4" /> Bu Hafta Çözdüğün
              </div>
              <div className="mt-3 text-3xl font-black font-mono text-slate-900 dark:text-white">
                {questionLeague.weekly_solved} Soru
              </div>
              <p className="mt-1 text-xs text-emerald-800 dark:text-emerald-400 font-bold">
                Sınıf ortalamasından +%73 daha fazla!
              </p>
            </div>

            <div
              style={{ backgroundColor: isDark ? ui.card : '#FFFFFF', borderColor: isDark ? ui.cardBorder : '#E2E8F0' }}
              className="rounded-2xl border p-5 shadow-sm"
            >
              <div className="flex items-center gap-2 text-slate-700 dark:text-zinc-300 text-xs font-black uppercase tracking-wider">
                <Users className="h-4 w-4" /> 12-A Sınıf Ortalaması
              </div>
              <div className="mt-3 text-3xl font-black font-mono text-slate-800 dark:text-zinc-200">
                {questionLeague.class_avg_weekly} Soru
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400 font-semibold">
                Öğrenci başına haftalık ortalama
              </p>
            </div>

            <div
              style={{ backgroundColor: isDark ? ui.card : '#FFFFFF', borderColor: isDark ? ui.cardBorder : '#E2E8F0' }}
              className="rounded-2xl border p-5 shadow-sm"
            >
              <div className="flex items-center gap-2 text-slate-700 dark:text-zinc-300 text-xs font-black uppercase tracking-wider">
                <School className="h-4 w-4" /> 12. Sınıflar Okul Ortalaması
              </div>
              <div className="mt-3 text-3xl font-black font-mono text-slate-800 dark:text-zinc-200">
                {questionLeague.school_avg_weekly} Soru
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400 font-semibold">
                185 öğrencinin haftalık temposu
              </p>
            </div>
          </div>

          {/* Haftalık Soru Çözüm Liderleri */}
          <div
            style={{ backgroundColor: isDark ? ui.card : '#FFFFFF', borderColor: isDark ? ui.cardBorder : '#E2E8F0' }}
            className="rounded-3xl border overflow-hidden shadow-sm"
          >
            <div className="p-5 border-b flex items-center justify-between" style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}>
              <div>
                <h4 className="font-black text-base text-slate-900 dark:text-white">
                  Haftalık Soru Çözüm Liderlik Tablosu ⚡
                </h4>
                <p className="text-xs font-bold text-slate-600 dark:text-zinc-400">
                  Bu hafta sisteme kaydedilen ve z-kitap fasiküllerinden çözülen sorular
                </p>
              </div>
              <span className="rounded-full bg-orange-100 text-orange-900 dark:bg-orange-500/10 dark:text-orange-400 border border-orange-300 dark:border-orange-500/25 px-3 py-1 text-xs font-black">
                Liderlik Yarışı
              </span>
            </div>

            <div className="divide-y" style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}>
              {questionLeague.leaderboard.map((item: any) => {
                const isSelf = item.is_current;
                return (
                  <div
                    key={item.rank}
                    className={`flex items-center justify-between p-4 px-6 transition-colors ${
                      isSelf ? 'bg-purple-100/70 dark:bg-purple-600/15' : 'hover:bg-slate-50 dark:hover:bg-zinc-800/10'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <span className={`h-8 w-8 rounded-xl flex items-center justify-center font-mono font-black text-xs ${
                        item.rank === 1
                          ? 'bg-amber-400 text-amber-950 font-black'
                          : item.rank === 2
                          ? 'bg-slate-300 text-slate-900 font-black'
                          : 'bg-slate-200 text-slate-800 dark:bg-zinc-800 dark:text-zinc-200'
                      }`}>
                        #{item.rank}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`text-sm ${isSelf ? 'font-black text-purple-900 dark:text-purple-300' : 'font-black text-slate-900 dark:text-white'}`}>
                            {item.name}
                          </span>
                          {isSelf && (
                            <span className="rounded-full bg-purple-600 text-white text-[9px] font-black px-1.5 py-0.2">
                              SEN
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400">12-A Sayısal</span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-base font-black font-mono text-purple-700 dark:text-purple-400">
                        {item.solved} Soru
                      </span>
                      <div className="w-24 h-2 rounded-full bg-slate-200 dark:bg-zinc-800 mt-1 overflow-hidden">
                        <div className="h-full bg-purple-600 rounded-full" style={{ width: `${(item.solved / 1000) * 100}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────────
          TAB 5: TAHMİNİ YKS VE CANLI ÖSYM SİMÜLATÖRÜ
          ────────────────────────────────────────────────────────────────────────── */}
      {activeTab === 'yks' && (
        <motion.div
          key="tab-yks"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="space-y-6"
        >
          {/* YKS Hedef ve Projeksiyon Kartı */}
          <div
            style={{
              background: isDark
                ? 'linear-gradient(135deg, rgba(20, 24, 38, 0.9) 0%, rgba(13, 16, 26, 0.95) 100%)'
                : 'linear-gradient(135deg, #FAF8FF 0%, #FFFFFF 100%)',
              borderColor: isDark ? ui.cardBorder : '#E2E8F0',
            }}
            className="rounded-3xl border p-6 md:p-8 shadow-sm"
          >
            <div
              className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 pb-6 border-b"
              style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}
            >
              <div>
                <span className="rounded-full bg-purple-100 dark:bg-purple-500/15 px-3 py-0.5 text-xs font-black text-purple-800 dark:text-purple-300 border border-purple-300 dark:border-purple-500/25">
                  ÖSYM Resmi YKS Yığılma ve Dağılım Modeli
                </span>
                <h3 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white mt-2">
                  Tahmini YKS Sıralaması: <span className="text-amber-800 dark:text-amber-400 font-mono">14.850.</span> Sıra
                </h3>
                <p className="text-xs sm:text-sm font-bold text-slate-600 dark:text-zinc-300 mt-1">
                  Öngörülen sıralama bandı: <strong className="text-slate-900 dark:text-zinc-100">{yksProj.estimated_rank_range}</strong> (Sayısal Puan Türü)
                </p>
              </div>

              {/* Hedef Program Kıyaslaması */}
              <div className="p-4 rounded-2xl bg-purple-100/70 dark:bg-purple-500/10 border border-purple-300 dark:border-purple-500/20 min-w-[280px]">
                <span className="text-xs font-black text-purple-900 dark:text-purple-300 uppercase tracking-wider block">
                  Kişisel Hedefin
                </span>
                <span className="text-sm font-black text-purple-950 dark:text-purple-200 block mt-0.5">
                  {yksProj.target_program}
                </span>
                <div className="mt-2 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-zinc-300">
                  <span>Gereken Sıralama:</span>
                  <span className="font-mono text-amber-800 dark:text-amber-400 font-black">
                    İlk {yksProj.target_program_min_rank.toLocaleString('tr-TR')}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-xs text-rose-700 dark:text-rose-400 font-black">
                  <span>Mevcut Fark:</span>
                  <span>{yksProj.rank_gap.toLocaleString('tr-TR')} Sıra</span>
                </div>
              </div>
            </div>

            {/* Yapay Zeka Reçetesi */}
            <div className="mt-6 flex flex-col sm:flex-row items-start sm:items-center gap-3 p-4 rounded-2xl bg-amber-100/80 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/20">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-200 dark:bg-amber-500/20 text-amber-900 dark:text-amber-400 text-lg">
                💡
              </div>
              <div className="flex-1">
                <span className="text-xs font-black text-amber-900 dark:text-amber-400 uppercase tracking-wider block">
                  Hedefe Ulaşma Reçetesi
                </span>
                <p className="text-xs sm:text-sm text-slate-800 dark:text-zinc-200 font-bold mt-0.5">
                  Mevcut netlerinle hedefine sadece <strong>{yksProj.needed_net_delta}</strong> uzaklıktasın. AYT Fizik veya Matematik'te 4-5 soru daha doğru yaparak İTÜ hedefine girebilirsin.
                </p>
              </div>
            </div>

            {/* Başarı Bantları (Milestones) */}
            <div className="mt-6">
              <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-zinc-300 block mb-3">
                Hedef Derece Seviyeleri
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {yksProj.bands.map((band: any, idx: number) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-xl border text-center transition-all ${
                      band.achieved
                        ? 'bg-emerald-100 border-emerald-400 text-emerald-900 dark:bg-emerald-500/15 dark:border-emerald-500/30 dark:text-emerald-300 font-black'
                        : 'bg-slate-100 border-slate-300 text-slate-600 dark:bg-zinc-800/20 dark:border-zinc-700/30 dark:text-zinc-400 font-bold'
                    }`}
                  >
                    <span className="text-xs font-black block">{band.title}</span>
                    <span className="text-[11px] font-mono mt-0.5 block font-bold">{band.min_score}+ Puan</span>
                    <span className="text-[10px] font-black mt-1 inline-block">
                      {band.achieved ? '✅ Kazanıldı' : 'Hedefte'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* İNTERAKTİF ÖSYM CANLI SİMÜLATÖRÜ */}
          <div
            style={{ backgroundColor: isDark ? ui.card : '#FFFFFF', borderColor: isDark ? ui.cardBorder : '#E2E8F0' }}
            className="rounded-3xl border p-6 md:p-8 shadow-sm space-y-6"
          >
            <div
              className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b"
              style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}
            >
              <div>
                <h4 className="text-lg font-black tracking-tight text-slate-900 dark:text-white">
                  Canlı ÖSYM Puan & Sıralama Simülatörü 🧪
                </h4>
                <p className="text-xs font-bold text-slate-600 dark:text-zinc-400">
                  TYT ve AYT netlerini değiştirerek tahmini YKS yerleştirme puanını ve Türkiye sıralamanı anlık gör
                </p>
              </div>
              <button
                onClick={() => {
                  setSimTytNet(104.75);
                  setSimAytNet(72.5);
                  setSimObp(94.8);
                  calculateSimulation(104.75, 72.5, 94.8);
                }}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-300 dark:border-zinc-700 text-xs font-black text-slate-700 dark:text-zinc-300 hover:text-purple-600 hover:border-purple-400 transition-colors bg-white dark:bg-transparent"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Değerleri Sıfırla
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Sliders Area (2 Columns) */}
              <div className="lg:col-span-2 space-y-5">
                {/* TYT Net Slider */}
                <div
                  className="p-4 rounded-2xl border bg-slate-50 dark:bg-zinc-800/10 space-y-2"
                  style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-800 dark:text-zinc-200">
                      TYT Toplam Net (0 - 120)
                    </span>
                    <span className="text-xl font-black font-mono text-purple-700 dark:text-purple-400">
                      {simTytNet.toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="20"
                    max="120"
                    step="0.5"
                    value={simTytNet}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      setSimTytNet(v);
                      calculateSimulation(v, simAytNet, simObp);
                    }}
                    className="w-full accent-purple-600 cursor-pointer h-2 bg-slate-300 dark:bg-zinc-700 rounded-lg"
                  />
                  <div className="flex justify-between text-xs text-slate-600 dark:text-zinc-400 font-mono font-bold">
                    <span>20 Net</span>
                    <span>60 Net</span>
                    <span>100 Net</span>
                    <span>120 Net</span>
                  </div>
                </div>

                {/* AYT Net Slider */}
                <div
                  className="p-4 rounded-2xl border bg-slate-50 dark:bg-zinc-800/10 space-y-2"
                  style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-800 dark:text-zinc-200">
                      AYT Toplam Net (0 - 80)
                    </span>
                    <span className="text-xl font-black font-mono text-indigo-700 dark:text-indigo-400">
                      {simAytNet.toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="80"
                    step="0.5"
                    value={simAytNet}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      setSimAytNet(v);
                      calculateSimulation(simTytNet, v, simObp);
                    }}
                    className="w-full accent-indigo-600 cursor-pointer h-2 bg-slate-300 dark:bg-zinc-700 rounded-lg"
                  />
                  <div className="flex justify-between text-xs text-slate-600 dark:text-zinc-400 font-mono font-bold">
                    <span>10 Net</span>
                    <span>40 Net</span>
                    <span>65 Net</span>
                    <span>80 Net</span>
                  </div>
                </div>

                {/* OBP Slider */}
                <div
                  className="p-4 rounded-2xl border bg-slate-50 dark:bg-zinc-800/10 space-y-2"
                  style={{ borderColor: isDark ? ui.line : '#E2E8F0' }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-800 dark:text-zinc-200">
                      Diploma Notu (OBP: 50 - 100)
                    </span>
                    <span className="text-xl font-black font-mono text-amber-800 dark:text-amber-400">
                      {simObp.toFixed(1)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="50"
                    max="100"
                    step="0.1"
                    value={simObp}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      setSimObp(v);
                      calculateSimulation(simTytNet, simAytNet, v);
                    }}
                    className="w-full accent-amber-600 cursor-pointer h-2 bg-slate-300 dark:bg-zinc-700 rounded-lg"
                  />
                  <div className="flex justify-between text-xs text-slate-600 dark:text-zinc-400 font-mono font-bold">
                    <span>50.0</span>
                    <span>75.0</span>
                    <span>90.0</span>
                    <span>100.0</span>
                  </div>
                </div>
              </div>

              {/* Simulation Result Card (1 Column) */}
              <div
                style={{
                  background: isDark
                    ? 'linear-gradient(135deg, rgba(30, 24, 54, 0.95) 0%, rgba(15, 17, 26, 0.95) 100%)'
                    : 'linear-gradient(135deg, #F3E8FF 0%, #FFFFFF 100%)',
                  borderColor: isDark ? 'rgba(147, 51, 234, 0.3)' : '#D8B4FE',
                }}
                className="rounded-2xl border p-6 flex flex-col justify-between shadow-lg"
              >
                <div>
                  <span className="text-xs font-black uppercase tracking-wider text-purple-800 dark:text-purple-300 block">
                    Simülasyon Sonucu
                  </span>

                  <div className="mt-4">
                    <span className="text-xs text-slate-600 dark:text-zinc-400 font-bold block">
                      Hesaplanan Yerleştirme Puanı
                    </span>
                    <span className="text-4xl font-black font-mono tracking-tight text-purple-700 dark:text-purple-300">
                      {simResult?.placement_score !== undefined ? Number(simResult.placement_score).toFixed(2) : '0.00'}
                    </span>
                    <div className="flex items-center gap-3 text-xs text-slate-700 dark:text-zinc-300 mt-1 font-mono font-bold">
                      <span>Ham: {simResult?.raw_score !== undefined ? Number(simResult.raw_score).toFixed(2) : (simResult?.raw_yks !== undefined ? Number(simResult.raw_yks).toFixed(2) : '0.00')}</span>
                      <span>•</span>
                      <span>OBP: +{simResult?.obp_contribution !== undefined ? Number(simResult.obp_contribution).toFixed(2) : '0.00'}</span>
                    </div>
                  </div>

                  <div className="mt-6 pt-5 border-t border-purple-200 dark:border-purple-500/20">
                    <span className="text-xs text-slate-600 dark:text-zinc-400 font-bold block">
                      Tahmini Türkiye Sıralaması
                    </span>
                    <span className="text-2xl font-black font-mono text-amber-800 dark:text-amber-400 mt-1 block">
                      #{simResult?.best_estimate !== undefined ? Number(simResult.best_estimate).toLocaleString('tr-TR') : '-'}
                    </span>
                    <span className="text-xs font-black text-slate-800 dark:text-zinc-200 mt-0.5 block">
                      Aralık: {simResult?.estimated_rank_range || '-'}
                    </span>
                    <span className="mt-2 inline-block rounded-full bg-purple-200 dark:bg-purple-500/20 px-2.5 py-0.5 text-xs font-black text-purple-900 dark:text-purple-200">
                      {simResult?.band || 'Genel Sıralama'}
                    </span>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-purple-200 dark:border-purple-500/20 text-xs text-slate-600 dark:text-zinc-400 font-bold">
                  <CheckCircle2 className="h-4 w-4 inline text-emerald-600 mr-1" />
                  ÖSYM standart sapma verileri baz alınmıştır.
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
