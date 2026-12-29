"use client";
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  GraduationCap,
  HeartHandshake,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import { SidebarTheme } from './OltviaStudentSidebar';
import OltviaDailyRoadmap, { type RoadmapStep } from './OltviaDailyRoadmap';
import OltviaTodayHoverCard, { type TodayHoverRow } from './OltviaTodayHoverCard';
import OltviaAiChatCard from './OltviaAiChatCard';
import OltviaDailyProgressPanel from './OltviaDailyProgressPanel';
import OltviaTasksStudentParentView from './OltviaTasksStudentParentView';
import OltviaYksAnalysisView from './OltviaYksAnalysisView';
import OltviaDetailedReportView from './OltviaDetailedReportView';
import { fetchParentLiveChildren, type StudentOverviewRow } from '@/lib/progressApi';
import type { AssistantContext } from '@/lib/panelTools';

/* ═══════════════════════════════════════════════════════════════════════════
   VELİ PANELİ — ANA SAYFA (HARDCODE SUNUM / PITCH DECK)
   Öğrenci ve Öğretmen panelleriyle birebir aynı Liquid Glass, Porcelain Frost
   (Açık Mod) & Holst Deep Navy (Koyu Mod) tasarım diliyle kurgulanmıştır.
   ═══════════════════════════════════════════════════════════════════════════ */

interface Ui {
  isDark: boolean;
  glass: React.CSSProperties;
  tp: string;
  ts: string;
  tm: string;
  line: string;
  soft: string;
}

const STEEL = 'var(--c-steel)';
const SAND = 'var(--c-sand)';
const SAGE = 'var(--c-sage)';
const OCHRE = 'var(--c-ochre)';
const CLAY = 'var(--c-clay)';
const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const SERIF = "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif";

const PARENT = {
  greetingName: 'Mehmet Bey',
  studentName: 'Arda Kılıç',
  branch: '12-A Sayısal',
  school: 'İstanbul Oltvia Lisesi',
  targetMajor: 'İTÜ · Bilgisayar Mühendisliği',
  attendanceRate: 96,
  excusedDays: 3,
  homeworkDone: 14,
  homeworkTotal: 15,
};

const TRIALS = [
  { label: 'Deneme 1', date: '18 Eki', tyt: 84.25, ayt: 52.5, rank: 4 },
  { label: 'Deneme 2', date: '1 Kas', tyt: 86.75, ayt: 55.0, rank: 3 },
  { label: 'Deneme 3', date: '15 Kas', tyt: 88.5, ayt: 57.75, rank: 2 },
  { label: 'Deneme 4', date: '29 Kas', tyt: 90.0, ayt: 60.25, rank: 2 },
  { label: 'Deneme 5', date: '6 Ara', tyt: 90.75, ayt: 62.0, rank: 1 },
  { label: 'Deneme 6', date: '14 Ara', tyt: 94.5, ayt: 64.25, rank: 1 },
];
const TYT_TARGET = 105;
const AYT_TARGET = 72;

const STUDENT_ROADMAP_STEPS: RoadmapStep[] = [
  { id: 1, title: '08:40 · Fizik', note: 'Dalga Mekaniği · Katıldı', durationMin: 40, completed: true },
  { id: 2, title: '09:30 · İleri Mat.', note: 'İntegral Uygulama · Katıldı', durationMin: 40, completed: true },
  { id: 3, title: '10:20 · Kimya', note: 'Asit-Baz Dengesi · Katıldı', durationMin: 40, completed: true },
  { id: 4, title: '14:00 · Türev Etüdü', note: 'Burak Hoca · Etüt-2 (Şimdi)', durationMin: 45, completed: false },
  { id: 5, title: '17:30 · TYT Mat.', note: '40 Soru Hız Denemesi', durationMin: 50, completed: false },
  { id: 6, title: '20:00 · OLTVAI Tekrar', note: 'Sokratik yanlış analizi', durationMin: 30, completed: false },
];

const TODAY_ROWS: TodayHoverRow[] = [
  { id: '1', time: '08:40 – 09:20', title: 'Fizik · Dalga Mekaniği', meta: 'D-204 · Zeynep Kaya', badge: 'Katıldı', tone: 'emerald' },
  { id: '2', time: '09:30 – 10:10', title: 'İleri Matematik · İntegral', meta: 'A-101 · Burak Aksoy', badge: 'Katıldı', tone: 'emerald' },
  { id: '3', time: '10:20 – 11:00', title: 'Kimya · Asit-Baz Dengesi', meta: 'Lab-1 · Emre Aydın', badge: 'Katıldı', tone: 'emerald' },
  { id: '4', time: '14:00 – 14:45', title: 'Türev Tekrar Etüdü', meta: 'Etüt-2 · Burak Aksoy', badge: 'Şimdi', tone: 'coral' },
  { id: '5', time: '17:30 – 18:20', title: 'Ev Çalışması · TYT Matematik', meta: 'Günlük 40 soru hedefi', badge: 'Planlı', tone: 'violet' },
  { id: '6', time: '20:00 – 20:30', title: 'OLTVAI Yanlış Analizi', meta: 'Hız problemleri tekrarı', badge: 'Planlı', tone: 'amber' },
];

const SUBJECT_PERFORMANCE = [
  { subject: 'Matematik', detail: '37 doğru · 3 yanlış · Sınıf 1.', score: 36.25, max: 40, diff: 2.5 },
  { subject: 'Fizik', detail: '13 doğru · 1 yanlış · Dalga Mekaniği', score: 12.75, max: 14, diff: 1.25 },
  { subject: 'Kimya', detail: '12 doğru · 1 yanlış · Asit-Baz', score: 11.5, max: 13, diff: 0.75 },
];

const TEACHER_NOTES = [
  {
    teacher: 'Burak Aksoy',
    role: 'Matematik',
    date: 'Bugün · 11:15',
    note: 'Son 3 denemede 12-A birincisi. Hız problemlerinde zaman kazanınca 38+ nete rahat çıkacak.',
    tone: SAND,
    ink: 'var(--sand-ink)',
  },
  {
    teacher: 'Zeynep Kaya',
    role: 'Fizik',
    date: 'Dün · 16:40',
    note: 'Dalga Mekaniği deney raporunu ve tüm çalışma sorularını eksiksiz teslim etti.',
    tone: STEEL,
    ink: 'var(--steel-ink)',
  },
  {
    teacher: 'Selin Demir',
    role: 'Rehberlik & PDR',
    date: '14 Ara',
    note: 'Sınav kaygı düzeyi düşük, uyku ve haftalık tekrar ritmi oldukça dengeli.',
    tone: SAGE,
    ink: 'var(--sage-ink)',
  },
];

const PARENT_UPDATES = [
  {
    title: 'Burak Aksoy ile Veli Görüşmesi',
    meta: 'Perşembe · 15:30 · Çevrim içi (Onaylandı)',
    tag: 'GÖRÜŞME',
    right: 'Per 15:30',
    color: STEEL,
    ink: 'var(--steel-ink)',
  },
  {
    title: 'Fizik · Dalga Mekaniği Soru Fasikülü',
    meta: 'Teslim yarın 17:00 · Arda %80 tamamladı',
    tag: 'ÖDEV',
    right: '%80',
    color: OCHRE,
    ink: 'var(--ochre-ink)',
  },
  {
    title: 'Devamsızlık Durumu Normal',
    meta: 'Bu dönem 3 gün özürlü · 0 gün özürsüz',
    tag: 'DEVAM',
    right: '%96',
    color: SAGE,
    ink: 'var(--sage-ink)',
  },
  {
    title: 'TYT Deneme 9 Uygulaması',
    meta: 'Pazartesi · 09:00 · Konferans Salonu',
    tag: 'SINAV',
    right: 'Pzt 09:00',
    color: SAND,
    ink: 'var(--sand-ink)',
  },
];

const PARENT_AI_CONTEXT: AssistantContext = {
  id: 'parent-home',
  title: 'Veli Rehberlik Asistanı',
  meta: 'Arda Kılıç · 12-A Sayısal · Güncel Özet',
  opening:
    'Arda’nın son deneme grafiğini, ödev düzenini veya evde nasıl destek olabileceğinizi sorabilirsiniz; veriye dayalı, sakin ve net bir özet sunarım.',
  prompts: [
    {
      label: 'Arda’nın bu haftaki özeti',
      reply:
        'Arda bu hafta 15 ödevin 14’ünü zamanında tamamladı ve TYT Deneme 6’da 94,50 netle sınıf birincisi oldu. Devamsızlık durumu sorunsuz (%96 devam). Şu an tek odak alanı hız problemlerinde süreyi biraz daha verimli kullanmak.',
    },
    {
      label: 'Evde nasıl destek olabilirim?',
      reply:
        'Arda zaten kendi çalışma disiplinini kurmuş durumda. Evde net veya sıralama baskısı kurmak yerine akşam 20:30 sonrası ekran molası ve düzenli uyku saatini korumak en büyük desteği sağlar.',
    },
    {
      label: 'Hangi konuda zorlanıyor?',
      reply:
        'Son iki denemede Matematik “Problemler — Hız” sorularında süre kaynaklı 3 yanlış görünüyor. Burak Hoca bugünkü 14:00 etüdünde bu konuyu birebir tekrar ediyor.',
    },
  ],
  steps: [
    'Arda’nın hem TYT (+3,75 net) hem AYT (+2,25 net) eğrisi son 6 denemedir kesintisiz yükseliyor.',
    'Perşembe 15:30’daki Burak Aksoy görüşmesi için kısa bir soru listesi hazırlamamı ister misiniz?',
  ],
};

const TR_DAYS_SHORT = ['PAZ', 'PZT', 'SAL', 'ÇAR', 'PER', 'CUM', 'CMT'];
const TR_DAYS_FULL = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

function goTab(tab: string) {
  window.dispatchEvent(new CustomEvent('oltvia_switch_tab', { detail: { tab } }));
}

function buildSmoothPath(pts: { x: number; y: number }[]) {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const mx = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${mx} ${p0.y.toFixed(1)}, ${mx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

function Counter({
  to,
  decimals = 0,
  suffix = '',
  duration = 1100,
  start = true,
}: {
  to: number;
  decimals?: number;
  suffix?: string;
  duration?: number;
  start?: boolean;
}) {
  const reduce = useReducedMotion();
  const [val, setVal] = useState(reduce ? to : 0);

  useEffect(() => {
    if (reduce) {
      setVal(to);
      return;
    }
    if (!start) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 4);
      setVal(to * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, duration, reduce, start]);

  return (
    <span>
      {val.toLocaleString('tr-TR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
      {suffix}
    </span>
  );
}

function GlassCard({
  ui,
  children,
  className = '',
}: {
  ui: Ui;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`relative rounded-[28px] overflow-hidden liquid-glass ${className}`} style={ui.glass}>
      {children}
    </div>
  );
}

function CardHead({
  ui,
  icon: Icon,
  title,
  sub,
  action,
  tint = STEEL,
}: {
  ui: Ui;
  icon: React.ElementType;
  title: string;
  sub?: string;
  action?: React.ReactNode;
  tint?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4">
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
          style={{
            background: `linear-gradient(145deg, color-mix(in srgb, ${tint} 20%, transparent) 0%, color-mix(in srgb, ${tint} 7%, transparent) 100%)`,
            border: `1px solid color-mix(in srgb, ${tint} 32%, transparent)`,
            boxShadow: ui.isDark ? 'inset 0 1px 0 rgba(255,255,255,0.14)' : 'inset 0 1px 0 #FFFFFF',
          }}
        >
          <Icon size={16} strokeWidth={2.1} style={{ color: tint }} />
        </div>
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold tracking-tight truncate" style={{ color: ui.tp }}>
            {title}
          </h3>
          {sub ? (
            <p className="text-[12px] mt-0.5 truncate" style={{ color: ui.tm }}>
              {sub}
            </p>
          ) : null}
        </div>
      </div>
      {action}
    </div>
  );
}

/* ─────────────────────────── 1. Birleşik Hero ──────────────────────────── */

function ParentHeroFrame({ ui }: { ui: Ui }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const last = TRIALS[TRIALS.length - 1];
  const prev = TRIALS[TRIALS.length - 2];
  const tytDelta = +(last.tyt - prev.tyt).toFixed(2);

  const W = 680;
  const H = 186;
  const padL = 28;
  const padR = 16;
  const padT = 14;
  const padB = 24;
  const minV = 45;
  const maxV = 115;
  const ticks = [110, 90, 70, 50];
  const baselineY = H - padB;
  const mapX = (i: number) => padL + (i / (TRIALS.length - 1)) * (W - padL - padR);
  const mapY = (v: number) => padT + ((maxV - v) / (maxV - minV)) * (baselineY - padT);

  const tytPts = TRIALS.map((d, i) => ({ x: mapX(i), y: mapY(d.tyt) }));
  const aytPts = TRIALS.map((d, i) => ({ x: mapX(i), y: mapY(d.ayt) }));
  const tytPath = buildSmoothPath(tytPts);
  const aytPath = buildSmoothPath(aytPts);
  const tytArea = `${tytPath} L ${tytPts[tytPts.length - 1].x.toFixed(1)} ${baselineY} L ${tytPts[0].x.toFixed(1)} ${baselineY} Z`;

  const activeIdx = hoveredIdx ?? TRIALS.length - 1;
  const activeTrial = TRIALS[activeIdx];
  const tytColor = ui.isDark ? '#F4F1DE' : '#0D1B2A';
  const aytColor = ui.isDark ? 'var(--c-steel-soft)' : 'var(--c-steel)';

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: EASE }}
      className="relative overflow-hidden p-6 sm:p-7 liquid-glass"
      style={{ ...ui.glass, borderRadius: 28 }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-[0.86fr_1.94fr] gap-7 lg:gap-0 items-stretch">
        {/* Sol: Arda'nın Genel Özeti */}
        <div className="flex flex-col justify-between lg:pr-8 lg:border-r" style={{ borderColor: ui.line }}>
          <div className="h-7 flex items-center text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: ui.tm }}>
            {PARENT.studentName.toUpperCase()} · {PARENT.branch.toUpperCase()}
          </div>

          <div className="my-5">
            <div className="flex items-end gap-3">
              <span className="font-numeral text-[62px] leading-none font-bold tracking-tight tabular-nums" style={{ color: ui.tp }}>
                <Counter to={last.tyt} decimals={2} duration={1050} />
              </span>
              <span className="pb-2 text-[13.5px] font-semibold" style={{ color: ui.ts }}>
                son TYT neti
              </span>
            </div>
            <p className="text-[12.5px] font-medium mt-3 leading-relaxed" style={{ color: ui.ts }}>
              Hedef: <span className="font-semibold" style={{ color: ui.tp }}>{PARENT.targetMajor}</span>
            </p>
            <div
              className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold"
              style={{
                color: 'var(--sage-ink)',
                background: `color-mix(in srgb, ${SAGE} ${ui.isDark ? '14%' : '12%'}, transparent)`,
                border: `1px solid color-mix(in srgb, ${SAGE} ${ui.isDark ? '28%' : '26%'}, transparent)`,
              }}
            >
              <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: SAGE }} />
              <span>Son denemede +{tytDelta.toFixed(2)} net · Sınıf {last.rank}.</span>
            </div>
          </div>

          <div className="flex items-center gap-6 pt-4 border-t" style={{ borderColor: ui.line }}>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: ui.tm }}>
                DEVAM ORANI
              </div>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="text-[18px] font-bold tabular-nums" style={{ color: ui.tp }}>
                  %{PARENT.attendanceRate}
                </span>
                <span className="text-[11px] font-medium" style={{ color: ui.tm }}>
                  ({PARENT.excusedDays} gün özürlü)
                </span>
              </div>
            </div>
            <div className="h-7 w-px" style={{ background: ui.line }} />
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: ui.tm }}>
                ÖDEV TESLİMİ
              </div>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-[18px] font-bold tabular-nums" style={{ color: ui.tp }}>
                  {PARENT.homeworkDone}
                </span>
                <span className="text-[11px] font-medium tabular-nums" style={{ color: ui.tm }}>
                  / {PARENT.homeworkTotal}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Sağ: TYT · AYT Gelişim Eğrisi */}
        <div className="flex flex-col justify-between lg:pl-8 min-w-0">
          <div className="h-7 flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: ui.tp }}>
              TYT · AYT DENEMELERİ
            </span>
            <div className="flex items-center gap-4 text-[11px] font-medium" style={{ color: ui.ts }}>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full" style={{ background: tytColor }} />
                TYT
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full" style={{ background: aytColor }} />
                AYT
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 border-t border-dashed" style={{ borderColor: SAND }} />
                Hedef
              </span>
              <button
                type="button"
                onClick={() => goTab('sinav-sonuclari')}
                aria-label="Sınav sonuçlarına git"
                className="inline-flex items-center justify-center hover:opacity-70 transition-opacity cursor-pointer"
                style={{ color: ui.ts }}
              >
                <ArrowUpRight size={15} />
              </button>
            </div>
          </div>

          <div className="relative mt-3" onMouseLeave={() => setHoveredIdx(null)}>
            {/* Hover Liquid Glass Bilgi Kartı */}
            <AnimatePresence>
              {hoveredIdx !== null && activeTrial && (
                <motion.div
                  key={activeTrial.label}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.16 }}
                  className="pointer-events-none absolute top-1 left-8 z-20 px-3.5 py-2 rounded-2xl text-[11.5px]"
                  style={{
                    background: 'var(--glass-bg-solid)',
                    border: 'var(--glass-border)',
                    boxShadow: 'var(--glass-shadow)',
                  }}
                >
                  <div className="font-bold" style={{ color: ui.tp }}>
                    {activeTrial.label} · {activeTrial.date}
                  </div>
                  <div className="flex items-center gap-3 mt-0.5 tabular-nums" style={{ color: ui.ts }}>
                    <span>TYT: <strong style={{ color: ui.tp }}>{activeTrial.tyt.toFixed(2)}</strong> / {TYT_TARGET}</span>
                    <span>AYT: <strong style={{ color: 'var(--steel-ink)' }}>{activeTrial.ayt.toFixed(2)}</strong> / {AYT_TARGET}</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[186px] overflow-visible">
              <defs>
                <linearGradient id="parentTytArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={tytColor} stopOpacity={ui.isDark ? '0.13' : '0.12'} />
                  <stop offset="100%" stopColor={tytColor} stopOpacity="0" />
                </linearGradient>
                <clipPath id="parentChartSweep">
                  <motion.rect
                    x={0}
                    y={0}
                    height={H}
                    initial={{ width: 0 }}
                    animate={{ width: W }}
                    transition={{ duration: 1.05, ease: EASE }}
                  />
                </clipPath>
              </defs>

              {ticks.map((val) => {
                const y = mapY(val);
                return (
                  <g key={val}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={W - padR}
                      y2={y}
                      stroke={ui.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(13,27,42,0.07)'}
                      strokeDasharray="2 5"
                    />
                    <text x={padL - 8} y={y + 3.5} textAnchor="end" fontSize="10.5" fontWeight="600" fill={ui.tm} data-numeral="true">
                      {val}
                    </text>
                  </g>
                );
              })}

              {hoveredIdx !== null && (
                <line
                  x1={mapX(hoveredIdx)}
                  y1={padT}
                  x2={mapX(hoveredIdx)}
                  y2={baselineY}
                  stroke={ui.isDark ? 'rgba(255,255,255,0.20)' : 'rgba(13,27,42,0.18)'}
                  strokeDasharray="3 4"
                />
              )}

              <g clipPath="url(#parentChartSweep)">
                <line
                  x1={padL}
                  y1={mapY(TYT_TARGET)}
                  x2={W - padR}
                  y2={mapY(TYT_TARGET)}
                  stroke={SAND}
                  strokeWidth="1.4"
                  strokeDasharray="4 6"
                  opacity={ui.isDark ? 0.65 : 0.78}
                />
                <line
                  x1={padL}
                  y1={mapY(AYT_TARGET)}
                  x2={W - padR}
                  y2={mapY(AYT_TARGET)}
                  stroke={SAND}
                  strokeWidth="1.2"
                  strokeDasharray="3 6"
                  opacity={ui.isDark ? 0.42 : 0.55}
                />
                <path d={tytArea} fill="url(#parentTytArea)" />
                <path d={tytPath} fill="none" stroke={tytColor} strokeWidth={ui.isDark ? '2.2' : '2.6'} strokeLinecap="round" />
                <path d={aytPath} fill="none" stroke={aytColor} strokeWidth={ui.isDark ? '2.1' : '2.45'} strokeLinecap="round" />
              </g>

              {TRIALS.map((d, i) => {
                const x = mapX(i);
                const isFocused = activeIdx === i;
                return (
                  <g
                    key={d.label}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(i)}
                  >
                    <rect x={x - 36} y={padT} width={72} height={baselineY - padT + 18} fill="transparent" />
                    <circle
                      cx={x}
                      cy={mapY(d.tyt)}
                      r={isFocused ? 4.8 : 3.2}
                      fill={ui.isDark ? '#0D1B2A' : '#FFFFFF'}
                      stroke={tytColor}
                      strokeWidth="2"
                    />
                    <circle
                      cx={x}
                      cy={mapY(d.ayt)}
                      r={isFocused ? 4.2 : 2.8}
                      fill={ui.isDark ? '#0D1B2A' : '#FFFFFF'}
                      stroke={aytColor}
                      strokeWidth="1.9"
                    />
                    <text
                      x={x}
                      y={H - 4}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight={isFocused ? '700' : '500'}
                      fill={isFocused ? ui.tp : ui.tm}
                    >
                      {d.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>
    </motion.section>
  );
}

/* ─────────────────────────── 2. Ders & Öğretmen Kartları ────────────────── */

function SubjectPerformanceCard({ ui }: { ui: Ui }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-50px' });

  return (
    <GlassCard ui={ui} className="h-full flex flex-col">
      <CardHead
        ui={ui}
        icon={BookOpen}
        title="Ders & Kazanım Durumu"
        sub="Son TYT Deneme 6 · Branş netleri"
        tint={STEEL}
        action={
          <button
            type="button"
            onClick={() => goTab('gelisim-analizi')}
            className="inline-flex items-center gap-1 text-[12px] font-semibold hover:opacity-70 transition-opacity cursor-pointer"
            style={{ color: 'var(--steel-ink)' }}
          >
            Analiz <ChevronRight size={14} />
          </button>
        }
      />

      <div ref={ref} className="px-5 pb-5 flex-1 flex flex-col">
        {SUBJECT_PERFORMANCE.map((s, i) => {
          const isFirst = i === 0;
          const pct = (s.score / s.max) * 100;
          return (
            <motion.div
              key={s.subject}
              initial={{ opacity: 0, y: 12 }}
              animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
              transition={{ duration: 0.42, ease: EASE, delay: 0.08 * i }}
              className="relative flex items-center gap-3 px-3 py-2.5 rounded-xl"
              style={{
                borderTop: i === 0 ? 'none' : `1px solid ${ui.line}`,
                background: isFirst
                  ? `linear-gradient(135deg, color-mix(in srgb, ${SAND} ${ui.isDark ? '14%' : '13%'}, transparent) 0%, rgba(255,255,255,${ui.isDark ? '0.025' : '0.52'}) 72%)`
                  : 'transparent',
                border: isFirst ? `1px solid color-mix(in srgb, ${SAND} ${ui.isDark ? '28%' : '34%'}, transparent)` : undefined,
              }}
            >
              <span
                className="w-6 shrink-0 text-center leading-none font-bold"
                style={{ fontFamily: SERIF, fontSize: isFirst ? 20 : 17, color: isFirst ? 'var(--sand-ink)' : ui.tm }}
              >
                {i + 1}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-[13.5px] font-semibold truncate" style={{ color: isFirst ? ui.tp : ui.ts }}>
                    {s.subject}
                  </span>
                  <span className="text-[10.5px] truncate" style={{ color: ui.tm }}>
                    {s.detail}
                  </span>
                </div>
                <div
                  className="mt-2 h-[3px] rounded-full overflow-hidden"
                  style={{ background: ui.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(13,27,42,0.08)' }}
                >
                  <motion.div
                    className="h-full rounded-full"
                    style={{
                      background: isFirst
                        ? `linear-gradient(90deg, ${SAND}, var(--c-sand-soft))`
                        : `linear-gradient(90deg, color-mix(in srgb, ${STEEL} 72%, transparent), var(--c-steel-soft))`,
                    }}
                    initial={{ width: 0 }}
                    animate={{ width: inView ? `${pct}%` : 0 }}
                    transition={{ duration: 0.85, ease: EASE, delay: 0.2 + i * 0.1 }}
                  />
                </div>
              </div>

              <div className="shrink-0 text-right pr-1">
                <span className="leading-none tabular-nums font-bold tracking-tight" style={{ fontFamily: SERIF, fontSize: isFirst ? 20 : 18, color: ui.tp }}>
                  <Counter to={s.score} decimals={2} start={inView} />
                </span>
                <span className="text-[10.5px] ml-1" style={{ color: ui.tm }}>
                  / {s.max}
                </span>
                <p className="text-[11px] font-semibold tabular-nums mt-0.5" style={{ color: 'var(--sage-ink)' }}>
                  +{s.diff.toFixed(2)}
                </p>
              </div>
            </motion.div>
          );
        })}

        {/* Alt Güçlü Konu Şeridi */}
        <div className="mt-auto pt-4" style={{ borderTop: `1px solid ${ui.line}` }}>
          <h5 className="text-[10px] font-bold uppercase tracking-[0.18em] mb-2.5" style={{ color: ui.tm }}>
            EN GÜÇLÜ KAZANIM ALANI
          </h5>
          <div
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-[16px]"
            style={{
              background: `linear-gradient(135deg, color-mix(in srgb, ${SAGE} ${ui.isDark ? '14%' : '11%'}, transparent) 0%, ${ui.isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.62)'} 70%)`,
              border: `1px solid color-mix(in srgb, ${SAGE} 28%, transparent)`,
            }}
          >
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
              style={{ background: `color-mix(in srgb, ${SAGE} 18%, transparent)`, border: `1px solid color-mix(in srgb, ${SAGE} 32%, transparent)` }}
            >
              <CheckCircle2 size={13.5} style={{ color: 'var(--sage-ink)' }} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-semibold truncate" style={{ color: ui.tp }}>
                Temel Kavramlar &amp; İntegral
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: SAGE }} />
                <span className="text-[10px] font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--sage-ink)' }}>
                  GÜÇLÜ
                </span>
              </div>
            </div>
            <span className="text-[14.5px] font-bold tabular-nums shrink-0" style={{ color: 'var(--sage-ink)' }}>
              %88
            </span>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}

function TeacherNotesCard({ ui }: { ui: Ui }) {
  return (
    <GlassCard ui={ui} className="h-full flex flex-col">
      <CardHead
        ui={ui}
        icon={MessageSquareText}
        title="Öğretmen Geri Bildirimleri"
        sub="Branş ve PDR gözlem notları"
        tint={SAND}
        action={
          <button
            type="button"
            onClick={() => goTab('ogretmen-iletisim')}
            className="inline-flex items-center gap-1 text-[12px] font-semibold hover:opacity-70 transition-opacity cursor-pointer"
            style={{ color: 'var(--sand-ink)' }}
          >
            İletişim <ChevronRight size={14} />
          </button>
        }
      />

      <div className="px-5 pb-5 flex-1 flex flex-col space-y-2">
        {TEACHER_NOTES.map((item, i) => (
          <div
            key={item.teacher}
            className="flex items-start gap-3 px-3.5 py-2.5 rounded-[16px]"
            style={{
              background:
                i === 0
                  ? `linear-gradient(135deg, color-mix(in srgb, ${item.tone} ${ui.isDark ? '13%' : '11%'}, transparent) 0%, ${ui.isDark ? 'rgba(255,255,255,0.025)' : 'rgba(255,255,255,0.58)'} 72%)`
                  : ui.isDark
                  ? 'rgba(255,255,255,0.025)'
                  : 'rgba(255,255,255,0.52)',
              border: i === 0 ? `1px solid color-mix(in srgb, ${item.tone} 28%, transparent)` : `1px solid ${ui.line}`,
            }}
          >
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-[11px] font-bold mt-0.5"
              style={{
                background: `linear-gradient(145deg, color-mix(in srgb, ${item.tone} 24%, transparent), color-mix(in srgb, ${item.tone} 9%, transparent))`,
                border: `1px solid color-mix(in srgb, ${item.tone} 38%, transparent)`,
                color: item.ink,
              }}
            >
              {item.teacher.split(' ').map((n) => n[0]).join('')}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[13px] font-semibold truncate" style={{ color: ui.tp }}>
                    {item.teacher}
                  </span>
                  <span
                    className="text-[10px] font-medium px-1.5 py-0.5 rounded-md shrink-0"
                    style={{ color: item.ink, background: `color-mix(in srgb, ${item.tone} 13%, transparent)` }}
                  >
                    {item.role}
                  </span>
                </div>
                <span className="text-[10.5px] shrink-0" style={{ color: ui.tm }}>
                  {item.date}
                </span>
              </div>
              <p className="text-[11.5px] leading-relaxed mt-1" style={{ color: ui.ts }}>
                {item.note}
              </p>
            </div>
          </div>
        ))}

        {/* Alt Destek Alanı Şeridi */}
        <div className="mt-auto pt-4" style={{ borderTop: `1px solid ${ui.line}` }}>
          <h5 className="text-[10px] font-bold uppercase tracking-[0.18em] mb-2.5" style={{ color: ui.tm }}>
            ÖNCELİKLİ DESTEK ALANI
          </h5>
          <div
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-[16px]"
            style={{
              background: `linear-gradient(135deg, color-mix(in srgb, ${CLAY} ${ui.isDark ? '13%' : '10%'}, transparent) 0%, ${ui.isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.62)'} 70%)`,
              border: `1px solid color-mix(in srgb, ${CLAY} 26%, transparent)`,
            }}
          >
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
              style={{ background: `color-mix(in srgb, ${CLAY} 18%, transparent)`, border: `1px solid color-mix(in srgb, ${CLAY} 32%, transparent)` }}
            >
              <Target size={13.5} style={{ color: 'var(--clay-ink)' }} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-semibold truncate" style={{ color: ui.tp }}>
                Problemler — Hız (Bugün 14:00 etütte)
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: CLAY }} />
                <span className="text-[10px] font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--clay-ink)' }}>
                  TAKİPTE
                </span>
              </div>
            </div>
            <span className="text-[14.5px] font-bold tabular-nums shrink-0" style={{ color: 'var(--clay-ink)' }}>
              %64
            </span>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}

/* ─────────────────────────── 3. Veli Ajanda & Durum Kartı ──────────────── */

function ParentUpdatesCard({ ui }: { ui: Ui }) {
  return (
    <GlassCard ui={ui} className="h-full flex flex-col">
      <CardHead
        ui={ui}
        icon={CalendarDays}
        title="Ödev, Devamsızlık & Takvim"
        sub="Bu hafta dikkat edilmesi gereken 4 kayıt"
        tint={SAGE}
        action={
          <button
            type="button"
            onClick={() => goTab('devamsizlik')}
            className="inline-flex items-center gap-1 text-[12px] font-semibold hover:opacity-70 transition-opacity cursor-pointer"
            style={{ color: 'var(--sage-ink)' }}
          >
            Detay <ChevronRight size={14} />
          </button>
        }
      />

      <div id="parent-updates-section" className="px-4 pb-5 space-y-2 flex-1 scroll-mt-24">
        {PARENT_UPDATES.map((item) => (
          <div
            key={item.title}
            className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-[18px]"
            style={{
              background: `linear-gradient(135deg, color-mix(in srgb, ${item.color} ${ui.isDark ? '13%' : '10%'}, transparent) 0%, ${ui.isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.62)'} 70%)`,
              border: `1px solid color-mix(in srgb, ${item.color} 26%, transparent)`,
            }}
          >
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold truncate" style={{ color: ui.tp }}>
                {item.title}
              </p>
              <p className="text-[11.5px] truncate mt-0.5" style={{ color: ui.ts }}>
                {item.meta}
              </p>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                <span className="text-[10px] font-bold uppercase tracking-[0.12em]" style={{ color: item.ink }}>
                  {item.tag}
                </span>
              </div>
            </div>
            <span className="text-[13px] font-bold tabular-nums shrink-0" style={{ color: item.ink }}>
              {item.right}
            </span>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}

/* ─────────────────────────── Ana Veli Paneli ────────────────────────────── */

const SUBTAB_INFO: Record<string, { title: string; desc: string; icon: React.ElementType }> = {
  'haftalik-program': { title: 'Haftalık Ders Programı', desc: 'Arda Kılıç · 12-A Sayısal haftalık ders ve etüt programı.', icon: CalendarDays },
  'gunluk-takip': { title: 'Günlük İlerleme & Takip', desc: 'Günlük çalışma serisi, etüt katılımı ve hedef tamamlanma oranı.', icon: Clock },
  'odev-durumu': { title: 'Ödev & Proje Durumu', desc: 'Bu dönem verilen 15 ödevden 14’ü zamanında teslim edildi (%93).', icon: CheckCircle2 },
  'sinav-sonuclari': { title: 'Sınav & Deneme Sonuçları', desc: 'TYT Deneme 6: 94,50 net · AYT Deneme 6: 64,25 net · Sınıf 1.', icon: GraduationCap },
  'gelisim-analizi': { title: 'Akademik Gelişim Analizi', desc: 'Son 6 denemede TYT +10,25 net, AYT +11,75 net kesintisiz yükseliş.', icon: Sparkles },
  'detayli-karne': { title: 'Detaylı Gelişim Raporu', desc: 'Dönem içi yazılı, deneme ve öğretmen gözlemlerinin birleşik karnesi.', icon: BookOpen },
  devamsizlik: { title: 'Devamsızlık Durumu', desc: 'Toplam devam oranı %96 · 3 gün özürlü, 0 gün özürsüz devamsızlık.', icon: ShieldCheck },
  'ogretmen-iletisim': { title: 'Öğretmen İletişim', desc: 'Branş öğretmenleri ve sınıf rehber öğretmeni ile doğrudan mesajlaşma.', icon: MessageSquareText },
  'rehberlik-pdr': { title: 'Rehberlik & PDR', desc: 'PDR görüşme notları, sınav stresi takibi ve ev destek önerileri.', icon: HeartHandshake },
};

function ParentLiveTabWrapper({ ui, kind }: { ui: Ui; kind: 'progress' | 'tasks' | 'yks' | 'report' }) {
  const [children, setChildren] = useState<StudentOverviewRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetchParentLiveChildren();
        if (!active) return;
        setChildren(res.students);
        if (res.students.length > 0) {
          setSelectedId((prev) => prev || res.students[0].id);
        }
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Bağlı öğrenci bilgisi alınamadı.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <GlassCard ui={ui} className="p-10 text-center">
        <p className="text-[13px] font-medium" style={{ color: ui.ts }}>
          Öğrenci bağlantısı ve canlı veriler yükleniyor...
        </p>
      </GlassCard>
    );
  }

  if (error) {
    return (
      <GlassCard ui={ui} className="p-10 text-center space-y-2">
        <p className="text-[15px] font-bold" style={{ color: ui.tp }}>
          Canlı takip yüklenemedi
        </p>
        <p className="text-[12.5px]" style={{ color: ui.ts }}>
          {error}
        </p>
      </GlassCard>
    );
  }

  if (!selectedId) {
    return (
      <GlassCard ui={ui} className="p-10 text-center">
        <p className="text-[14px] font-semibold" style={{ color: ui.tp }}>
          Veli hesabınıza bağlı aktif öğrenci bulunamadı.
        </p>
      </GlassCard>
    );
  }

  return (
    <div className="space-y-4">
      {children.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {children.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedId(c.id)}
              className="px-3.5 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer"
              style={
                c.id === selectedId
                  ? { background: 'var(--c-action)', color: '#FFFFFF' }
                  : { color: ui.ts, background: ui.soft, border: `1px solid ${ui.line}` }
              }
            >
              {c.full_name} · {c.branch_name}
            </button>
          ))}
        </div>
      )}
      {kind === 'progress' ? (
        <OltviaDailyProgressPanel ui={ui} mode="parent" studentId={selectedId} />
      ) : kind === 'tasks' ? (
        <OltviaTasksStudentParentView ui={ui} mode="parent" studentId={selectedId} />
      ) : kind === 'yks' ? (
        <OltviaYksAnalysisView ui={ui} mode="parent" studentId={selectedId} />
      ) : (
        <OltviaDetailedReportView ui={ui} mode="parent" studentId={selectedId} />
      )}
    </div>
  );
}

export default function OltviaParentDashboardView({
  activeTab,
  theme,
  isExpanded,
}: {
  activeTab: string;
  theme: SidebarTheme;
  isExpanded: boolean;
}) {
  const isDark = theme === 'dark';
  const [today, setToday] = useState({ short: 'PZT', full: 'Pazartesi' });

  useEffect(() => {
    const dow = new Date().getDay();
    setToday({ short: TR_DAYS_SHORT[dow] ?? 'PZT', full: TR_DAYS_FULL[dow] ?? 'Pazartesi' });
  }, []);

  const ui: Ui = useMemo(
    () => ({
      isDark,
      glass: {
        background: 'var(--glass-bg)',
        border: 'var(--glass-border)',
        boxShadow: 'var(--glass-shadow)',
        backdropFilter: 'var(--glass-filter)',
        WebkitBackdropFilter: 'var(--glass-filter)',
      },
      tp: isDark ? '#F4F1DE' : '#0D1B2A',
      ts: isDark ? '#B8C7D6' : '#3E556E',
      tm: isDark ? '#8296AB' : '#6A8096',
      line: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(13,27,42,0.08)',
      soft: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(13,27,42,0.06)',
    }),
    [isDark],
  );

  const subInfo = SUBTAB_INFO[activeTab];

  return (
    <div
      data-oltvia-scroller="true"
      className="absolute top-[84px] bottom-0 left-0 right-0 overflow-y-auto overflow-x-hidden pt-4 pb-10 transition-all duration-300 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full"
      style={{
        paddingLeft: isExpanded ? '332px' : '116px',
        paddingRight: isExpanded ? '48px' : '36px',
        scrollbarColor: isDark ? 'rgba(255,255,255,0.15) transparent' : 'rgba(0,0,0,0.12) transparent',
      }}
    >
      <div
        data-oltvia-content-anchor="true"
        data-oltvia-title-inset={0}
        className="max-w-[1360px] mx-auto w-full px-2 sm:px-4"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: EASE }}
          >
            {activeTab === 'oltvia' ? (
              <OltviaAiChatCard ui={ui} variant="full" context={PARENT_AI_CONTEXT} />
            ) : activeTab === 'gunluk-takip' ? (
              <ParentLiveTabWrapper ui={ui} kind="progress" />
            ) : activeTab === 'odev-durumu' ? (
              <ParentLiveTabWrapper ui={ui} kind="tasks" />
            ) : activeTab === 'gelisim-analizi' ? (
              <ParentLiveTabWrapper ui={ui} kind="yks" />
            ) : activeTab === 'detayli-karne' ? (
              <ParentLiveTabWrapper ui={ui} kind="report" />
            ) : activeTab === 'ana-sayfa' ? (
              <div className="space-y-6 pb-4">
                {/* Üst Karşılama Satırı */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h1 className="text-[34px] sm:text-[38px] font-black tracking-[-0.025em] leading-[1.12]" style={{ color: ui.tp }}>
                    Hoş geldin, {PARENT.greetingName}
                  </h1>
                  <button
                    type="button"
                    onClick={() => document.getElementById('parent-updates-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-[12px] font-semibold cursor-pointer transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
                    style={{
                      color: 'var(--sage-ink)',
                      background: `linear-gradient(135deg, color-mix(in srgb, ${SAGE} ${ui.isDark ? '16%' : '12%'}, transparent), ${ui.isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.72)'})`,
                      border: `1px solid color-mix(in srgb, ${SAGE} ${ui.isDark ? '32%' : '26%'}, transparent)`,
                    }}
                  >
                    <span className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: SAGE }} />
                    <span>{PARENT.studentName} · 12-A · Okulda</span>
                  </button>
                </div>

                {/* 1. Birleşik Liquid Glass Hero */}
                <ParentHeroFrame ui={ui} />

                {/* 2. Arda'nın Günlük Akışı + Bugünün Programı Hover Kartı */}
                <OltviaDailyRoadmap
                  ui={ui}
                  fixedSteps={STUDENT_ROADMAP_STEPS}
                  eyebrow="ARDA'NIN GÜNÜ"
                  heading="Günlük İlerleme & Okul Akışı"
                  arrowTab="gunluk-takip"
                  rightSlot={
                    <OltviaTodayHoverCard
                      ui={ui}
                      shortDay={today.short}
                      fullDay={today.full}
                      countLabel={
                        <>
                          <span className="tabular-nums">{TODAY_ROWS.length}</span> Etkinlik · Haftalık Program
                        </>
                      }
                      rows={TODAY_ROWS}
                      onOpen={() => goTab('haftalik-program')}
                    />
                  }
                />

                {/* 3. Ders & Kazanım Durumu + Öğretmen Geri Bildirimleri (50/50) */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
                  <SubjectPerformanceCard ui={ui} />
                  <TeacherNotesCard ui={ui} />
                </div>

                {/* 4. Ödev/Devamsızlık/Takvim + OLTVAI Veli Rehberlik Asistanı (50/50) */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
                  <ParentUpdatesCard ui={ui} />
                  <div className="h-full">
                    <OltviaAiChatCard
                      ui={ui}
                      variant="compact"
                      context={PARENT_AI_CONTEXT}
                      onOpenFull={() => goTab('oltvia')}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <GlassCard ui={ui} className="p-8 sm:p-10">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div
                      className="w-11 h-11 rounded-2xl flex items-center justify-center"
                      style={{
                        background: `color-mix(in srgb, ${STEEL} 16%, transparent)`,
                        border: `1px solid color-mix(in srgb, ${STEEL} 30%, transparent)`,
                      }}
                    >
                      {subInfo ? <subInfo.icon size={20} style={{ color: 'var(--steel-ink)' }} /> : <Sparkles size={20} style={{ color: 'var(--steel-ink)' }} />}
                    </div>
                    <div>
                      <h2 className="text-[22px] font-bold tracking-tight" style={{ color: ui.tp }}>
                        {subInfo?.title ?? 'Veli Paneli'}
                      </h2>
                      <p className="text-[13.5px] mt-0.5" style={{ color: ui.ts }}>
                        {subInfo?.desc ?? 'Arda Kılıç · 12-A Sayısal veli görünümü.'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => goTab('ana-sayfa')}
                    className="px-4 py-2 rounded-full text-[12.5px] font-semibold cursor-pointer transition-opacity hover:opacity-80"
                    style={{
                      background: 'var(--c-action)',
                      color: '#FFFFFF',
                    }}
                  >
                    Ana Sayfaya Dön
                  </button>
                </div>
              </GlassCard>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
