"use client";
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, LayoutGroup, useInView, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Layers,
  School,
  Trophy,
  Clock,
  MapPin,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { SidebarTheme } from './OltviaStudentSidebar';
import OltviaMessagesInbox from './OltviaMessaging';
import { openTool, riskContext, type AssistantContext, type InterventionKind } from '@/lib/panelTools';
import OltviaDailyRoadmap from './OltviaDailyRoadmap';
import type { RoadmapStep } from './OltviaDailyRoadmap';
import OltviaTodayHoverCard from './OltviaTodayHoverCard';
import type { TodayHoverRow } from './OltviaTodayHoverCard';
import OltviaAiChatCard from './OltviaAiChatCard';
import OltviaLiveStudentsDirectory from './OltviaLiveStudentsDirectory';
import OltviaTasksTeacherView from './OltviaTasksTeacherView';
import OltviaYksAnalysisView from './OltviaYksAnalysisView';
import OltviaDetailedReportView from './OltviaDetailedReportView';
import { fetchTeacherLiveOverview, type StudentOverviewRow } from '@/lib/progressApi';

/* ═══════════════════════════════════════════════════════════════════════════
   ÖĞRETMEN PANELİ — ANA SAYFA
   Tüm veriler gösterim amaçlı sabit (hardcoded) tanımlıdır; bu ekran sunum
   (pitch deck) için tasarlanmıştır. Tek istisna hızlı eylemlerdir: mesaj, etüt
   ve tekrar testi OltviaInterventionForm üzerinden gerçekten gönderilir.
   Animasyonlar sayfa kaydırmasına bağlı değildir; her kart kendi içinde
   yüklendiği anda canlanır.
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

const ACCENT = 'var(--c-steel)';
/** Koyu zeminde okunması için açık çelik tonu. */
const accentInk = (ui: { isDark: boolean }) => (ui.isDark ? 'var(--steel-ink)' : ACCENT);
const CORAL = 'var(--c-sand)';
const CLAY = 'var(--c-clay)';
const MINT = 'var(--c-sage)';
const AMBER = 'var(--c-ochre)';

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

/* ─────────────────────────── Ortak yardımcı bileşenler ─────────────────── */

/** Kart yüklendiği anda 0'dan hedefe yumuşayarak sayan sayaç. */
function Counter({
  to,
  decimals = 0,
  suffix = '',
  duration = 1200,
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
  style,
}: {
  ui: Ui;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div className={`relative rounded-[28px] overflow-hidden ${className}`} style={{ ...ui.glass, ...style }}>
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
  tint = ACCENT,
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

function Chip({
  ui,
  tone = 'neutral',
  children,
}: {
  ui: Ui;
  tone?: 'neutral' | 'green' | 'red' | 'amber' | 'violet';
  children: React.ReactNode;
}) {
  const map: Record<string, string> = {
    neutral: ui.isDark ? 'rgba(255,255,255,0.72)' : 'rgba(13,27,42,0.70)',
    green: MINT,
    red: CORAL,
    amber: AMBER,
    violet: accentInk(ui),
  };
  const c = map[tone];
  return (
    <span
      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap"
      style={{ color: c, background: `color-mix(in srgb, ${c} 10%, transparent)`, border: `1px solid color-mix(in srgb, ${c} 18%, transparent)` }}
    >
      {children}
    </span>
  );
}

/** OLTVIA yuvarlak amblemi (yan menüdeki amblemin aynısı). */
function OltviaEmblem({ size = 22, isDark = true }: { size?: number; isDark?: boolean }) {
  const ink = isDark ? '#FFFFFF' : '#0D1B2A';
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" aria-hidden="true">
      <path d="M 78 28 A 36 36 0 1 0 78 72" stroke={ink} strokeWidth="15" />
      <circle cx="78" cy="28" r="8.5" fill={ACCENT} />
      <circle cx="78" cy="72" r="8.5" fill={CORAL} />
      <circle cx="45" cy="40" r="10" fill={ink} />
      <path d="M 25 68 A 20 20 0 0 1 65 68 Z" fill={ink} />
    </svg>
  );
}

/** OLTVIΛ <-> OLTVΛI harf değişimli, parıltılı kelime markası. */
function OltviaWordmark({ isDark, className = '' }: { isDark: boolean; className?: string }) {
  const [isAiMode, setIsAiMode] = useState(false);

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;
    const runCycle = () => {
      timeoutId = setTimeout(() => {
        setIsAiMode(true);
        timeoutId = setTimeout(() => {
          setIsAiMode(false);
          runCycle();
        }, 3600);
      }, 5500);
    };
    runCycle();
    return () => clearTimeout(timeoutId);
  }, []);

  const neutralGradient = isDark
    ? 'linear-gradient(90deg, #FFFFFF 0%, #FFFFFF 35%, rgba(255,255,255,0.6) 50%, #FFFFFF 65%, #FFFFFF 100%)'
    : 'linear-gradient(90deg, #0D1B2A 0%, #0D1B2A 35%, #465668 50%, #0D1B2A 65%, #0D1B2A 100%)';
  const accentGradient = isDark
    ? 'linear-gradient(90deg, #B5C3D0 0%, #8FA4B8 50%, #6B859F 100%)'
    : 'linear-gradient(90deg, #415A77 0%, #68829D 50%, #415A77 100%)';

  const letterStyle = (accent: boolean): React.CSSProperties => ({
    backgroundImage: accent ? accentGradient : neutralGradient,
    backgroundSize: accent ? '200% 100%' : '250% 100%',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  });

  return (
    <div className={`flex items-center text-[15px] font-black tracking-[0.14em] font-sans select-none ${className}`}>
      <span className="animate-text-shimmer" style={letterStyle(false)}>
        OLTV
      </span>
      <span className="inline-flex items-center ml-[0.08em]">
        <LayoutGroup id="teacher-oltvia-swap">
          {isAiMode ? (
            <>
              <motion.span
                key="swap-a"
                layoutId="teacher-letter-a"
                transition={{ duration: 0.9, ease: EASE }}
                className="animate-text-shimmer inline-block"
                style={letterStyle(true)}
              >
                Λ
              </motion.span>
              <motion.span
                key="swap-i"
                layoutId="teacher-letter-i"
                transition={{ duration: 0.9, ease: EASE }}
                className="animate-text-shimmer inline-block ml-[0.12em]"
                style={letterStyle(true)}
              >
                I
              </motion.span>
            </>
          ) : (
            <>
              <motion.span
                key="swap-i"
                layoutId="teacher-letter-i"
                transition={{ duration: 0.9, ease: EASE }}
                className="animate-text-shimmer inline-block"
                style={letterStyle(false)}
              >
                I
              </motion.span>
              <motion.span
                key="swap-a"
                layoutId="teacher-letter-a"
                transition={{ duration: 0.9, ease: EASE }}
                className="animate-text-shimmer inline-block ml-[0.12em]"
                style={letterStyle(false)}
              >
                Λ
              </motion.span>
            </>
          )}
        </LayoutGroup>
      </span>
    </div>
  );
}

/* ─────────────────────────── Sabit gösterim verisi ─────────────────────── */

const TEACHER = {
  firstName: 'Burak',
  title: 'Matematik Zümre Başkanı',
  school: 'İstanbul Oltvia Lisesi',
};

const LESSONS = [
  { slot: 1, time: '08:40', end: '09:20', branch: '9-A', subject: 'Matematik', room: 'B-204', topic: 'Köklü İfadeler', state: 'done' },
  { slot: 2, time: '09:30', end: '10:10', branch: '10-B', subject: 'Matematik', room: 'B-204', topic: 'Fonksiyonlar', state: 'done' },
  { slot: 3, time: '10:20', end: '11:00', branch: '12-A', subject: 'Matematik', room: 'A-101', topic: 'Türev — Uygulama', state: 'now' },
  { slot: 4, time: '11:10', end: '11:50', branch: '11-C', subject: 'Matematik', room: 'B-204', topic: 'Logaritma', state: 'next' },
  { slot: 5, time: '13:00', end: '13:40', branch: '9-A', subject: 'Etüt', room: 'Etüt-2', topic: 'Soru Çözümü', state: 'next' },
];

const LAST_EXAM = { name: 'TYT Deneme 8', publisher: 'OLTVIA Yayınları', date: '14 Aralık' };
const MATH_MAX = 40;

/** Son TYT denemesinde matematik neti en yüksek 5 şube. */
const MATH_CLASS_RANKING = [
  { name: '12-A', students: 32, net: 28.5, prev: 24.75 },
  { name: '11-C', students: 30, net: 24.25, prev: 21.5 },
  { name: '12-B', students: 31, net: 22.0, prev: 20.25 },
  { name: '11-A', students: 29, net: 20.75, prev: 19.5 },
  { name: '10-B', students: 34, net: 19.75, prev: 18.25 },
  { name: '10-A', students: 33, net: 18.25, prev: 17.0 },
  { name: '9-A', students: 32, net: 16.5, prev: 14.0 },
  { name: '9-B', students: 31, net: 15.25, prev: 14.5 },
];

/** Son TYT denemesinde matematik neti en yüksek öğrenciler. */
const MATH_TOP_STUDENTS = [
  { name: 'Arda Yılmaz', branch: '12-A', net: 36.25, correct: 37, wrong: 3 },
  { name: 'Selin Kaya', branch: '12-A', net: 34.5, correct: 35, wrong: 2 },
  { name: 'Emir Şahin', branch: '11-C', net: 33.0, correct: 34, wrong: 4 },
  { name: 'Deniz Aydın', branch: '12-B', net: 31.75, correct: 33, wrong: 5 },
  { name: 'Ece Demir', branch: '10-B', net: 30.5, correct: 32, wrong: 6 },
  { name: 'Mert Koç', branch: '11-A', net: 29.25, correct: 31, wrong: 7 },
  { name: 'Zehra Tuna', branch: '12-A', net: 28.0, correct: 30, wrong: 8 },
  { name: 'Barış Acar', branch: '11-C', net: 26.75, correct: 29, wrong: 9 },
];

/** Son denemede matematik konularının doğru / yanlış dağılımı. */
const MATH_TOPIC_BEST = [
  { topic: 'Temel Kavramlar', rate: 86 },
  { topic: 'Sayı Basamakları', rate: 81 },
  { topic: 'Oran — Orantı', rate: 77 },
];

const MATH_TOPIC_WORST = [
  { topic: 'Problemler — Hız', rate: 64 },
  { topic: 'Olasılık', rate: 58 },
  { topic: 'Permütasyon', rate: 53 },
];

const RANK_LIMIT = 3;
const SERIF = "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif";

const RISK = [
  { name: 'Elif Demir', branch: '12-A', delta: -14, note: 'Türev kazanımı 3 denemedir düşüyor', topic: 'Türev', trend: [86, 82, 76, 74, 72] },
  { name: 'Kerem Yıldız', branch: '11-C', delta: -11, note: 'Son 2 ödev teslim edilmedi', topic: 'Matematik', trend: [78, 77, 72, 69, 67] },
  { name: 'Zeynep Arslan', branch: '10-B', delta: -9, note: 'Devamsızlık 14 gün', topic: 'Matematik', trend: [71, 70, 68, 65, 64] },
  { name: 'Mert Özkan', branch: '9-A', delta: -7, note: 'Deneme neti 6 puan geriledi', topic: 'Matematik', trend: [64, 63, 61, 60, 59] },
];

/** Düşüş oranına göre risk seviyesi ve rengi. */
function riskLevel(delta: number): { label: string; color: string; ink: string; dots: number } {
  if (delta <= -12) return { label: 'Kritik', color: 'var(--c-clay)', ink: 'var(--clay-ink)', dots: 3 };
  if (delta <= -9) return { label: 'Yüksek', color: 'var(--c-ochre)', ink: 'var(--ochre-ink)', dots: 2 };
  return { label: 'Orta', color: 'var(--c-sand)', ink: 'var(--sand-ink)', dots: 1 };
}

/** Haftalık ajanda: her gün için sınav, etkinlik, görüşme ve görevler. */
type AgendaKind = 'sinav' | 'gorusme' | 'etkinlik' | 'gorev';

const AGENDA_STYLE: Record<AgendaKind, { label: string; color: string }> = {
  sinav: { label: 'Sınav', color: 'var(--sand-ink)' },
  gorusme: { label: 'Veli Görüşmesi', color: 'var(--sage-ink)' },
  etkinlik: { label: 'Etkinlik', color: 'var(--steel-ink)' },
  gorev: { label: 'Görev', color: 'var(--ochre-ink)' },
};

const WEEK = [
  {
    short: 'Pzt',
    date: 14,
    events: [
      { time: '09:00', title: 'TYT Deneme 8 uygulaması', detail: 'Tüm şubeler · Konferans salonu', kind: 'sinav' as AgendaKind },
      { time: '15:40', title: '12-A yazılı notlarını gir', detail: '32 öğrenci · e-Okul', kind: 'gorev' as AgendaKind },
    ],
  },
  {
    short: 'Sal',
    date: 15,
    events: [
      { time: '15:30', title: 'Ayşe Demir ile görüşme', detail: 'Elif Demir velisi · Yüz yüze', kind: 'gorusme' as AgendaKind },
    ],
  },
  {
    short: 'Çar',
    date: 16,
    events: [
      { time: '16:00', title: 'Matematik zümre toplantısı', detail: 'Öğretmenler odası · 6 katılımcı', kind: 'etkinlik' as AgendaKind },
      { time: '17:00', title: 'Deneme analiz raporunu paylaş', detail: 'Okul idaresi', kind: 'gorev' as AgendaKind },
    ],
  },
  {
    short: 'Per',
    date: 17,
    events: [
      { time: '10:20', title: '11-C Matematik 2. yazılı', detail: 'B-204 · 40 dakika', kind: 'sinav' as AgendaKind },
      { time: '14:00', title: 'Türev tekrar etüdü', detail: '12-A · Etüt-2', kind: 'etkinlik' as AgendaKind },
    ],
  },
  {
    short: 'Cum',
    date: 18,
    events: [
      { time: '10:00', title: 'Hasan Yıldız ile görüşme', detail: 'Kerem Yıldız velisi · Görüntülü', kind: 'gorusme' as AgendaKind },
      { time: '13:30', title: 'Ödev teslim son gün', detail: '11-C · Logaritma çalışma kağıdı', kind: 'gorev' as AgendaKind },
    ],
  },
  {
    short: 'Cmt',
    date: 19,
    events: [
      { time: '11:00', title: 'Deneme değerlendirme semineri', detail: 'Zümre · Çevrim içi', kind: 'etkinlik' as AgendaKind },
      { time: '15:30', title: 'Selin Arslan ile görüşme', detail: 'Zeynep Arslan velisi · Telefon', kind: 'gorusme' as AgendaKind },
    ],
  },
  { short: 'Paz', date: 20, events: [] as { time: string; title: string; detail: string; kind: AgendaKind }[] },
];

const TODAY_INDEX = 5;

function goTab(tab: string) {
  window.dispatchEvent(new CustomEvent('oltvia_switch_tab', { detail: { tab } }));
}

/* ─────────────────────────── 3. Şube net trendi ────────────────────────── */
/** Tek bir net ölçümünün şube sütunları. */
/**
 * Sıralama satırlarının açılışı: 2.'den 5.'ye kadar olanlar sırayla yerine
 * oturur, birinci sıra en son aşağıdan yükselerek tepeye yerleşir.
 */
const ROW_RISE_DELAY = 0.75;

function rowMotion(index: number, rowHeight: number, show: boolean) {
  if (index === 0) {
    const hidden = { opacity: 0, y: rowHeight * 2.1, scale: 0.97 };
    return {
      initial: hidden,
      animate: show ? { opacity: 1, y: 0, scale: 1 } : hidden,
      transition: {
        type: 'spring' as const,
        stiffness: 170,
        damping: 18,
        mass: 0.9,
        delay: ROW_RISE_DELAY,
      },
    };
  }
  const hidden = { opacity: 0, y: 16 };
  return {
    initial: hidden,
    animate: show ? { opacity: 1, y: 0 } : hidden,
    transition: { duration: 0.4, ease: EASE, delay: 0.1 + (index - 1) * 0.1 },
  };
}

function RankNumber({ rank, isFirst, ui }: { rank: number; isFirst: boolean; ui: Ui }) {
  return (
    <span
      className="w-7 shrink-0 text-center leading-none"
      style={{
        fontFamily: SERIF,
        fontSize: isFirst ? 23 : 20,
        color: isFirst ? 'var(--sand-ink)' : ui.tm,
      }}
    >
      {rank}
    </span>
  );
}

/** Birinci sıra yerine oturduğunda bir kez geçen ince vurgu. */
function FirstPlaceSweep({ color }: { color: string }) {
  return (
    <motion.span
      className="absolute inset-0 rounded-xl pointer-events-none"
      style={{ background: `linear-gradient(90deg, transparent, color-mix(in srgb, ${color} 15%, transparent), transparent)` }}
      initial={{ opacity: 0, x: '-60%' }}
      animate={{ opacity: [0, 1, 0], x: '60%' }}
      transition={{ duration: 1.1, ease: EASE, delay: ROW_RISE_DELAY + 0.35 }}
    />
  );
}

/** Konu satırının seviye etiketi: oran arttıkça daha belirgin. */
function topicLevel(rate: number, kind: 'correct' | 'wrong'): { label: string; dots: number } {
  if (kind === 'correct') {
    if (rate >= 80) return { label: 'Güçlü', dots: 3 };
    if (rate >= 70) return { label: 'İyi', dots: 2 };
    return { label: 'Orta', dots: 1 };
  }
  if (rate >= 62) return { label: 'Kritik', dots: 3 };
  if (rate >= 55) return { label: 'Yüksek', dots: 2 };
  return { label: 'Orta', dots: 1 };
}

/** Kartların altındaki konu dağılımı: risk kartıyla aynı satır dili. */
function TopicStrip({
  ui,
  label,
  rows,
  color,
  ink,
  kind,
  icon: Icon,
  show,
  baseDelay,
}: {
  ui: Ui;
  label: string;
  rows: { topic: string; rate: number }[];
  color: string;
  ink: string;
  kind: 'correct' | 'wrong';
  icon: React.ElementType;
  show: boolean;
  baseDelay: number;
}) {
  return (
    <div className="mt-auto pt-4" style={{ borderTop: `1px solid ${ui.line}` }}>
      <h5 className="text-[10px] font-bold uppercase tracking-[0.18em] mb-2.5" style={{ color: ui.tm }}>
        {label}
      </h5>

      <div className="space-y-2">
        {rows.map((r, i) => {
          const level = topicLevel(r.rate, kind);
          const delay = baseDelay + i * 0.1;

          return (
            <motion.div
              key={r.topic}
              className="relative flex items-center gap-3 px-3.5 py-2.5 rounded-[16px] overflow-hidden"
              style={{
                background: `linear-gradient(135deg, color-mix(in srgb, ${color} ${ui.isDark ? '14%' : '11%'}, transparent) 0%, ${ui.isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.62)'} 70%)`,
                border: `1px solid color-mix(in srgb, ${color} 28%, transparent)`,
              }}
              initial={{ opacity: 0, x: -10 }}
              animate={show ? { opacity: 1, x: 0 } : { opacity: 0, x: -10 }}
              transition={{ duration: 0.4, ease: EASE, delay }}
              whileHover={{ x: 2 }}
            >
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                style={{ background: `color-mix(in srgb, ${color} 18%, transparent)`, border: `1px solid color-mix(in srgb, ${color} 32%, transparent)` }}
              >
                <Icon size={13.5} style={{ color: ink }} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-semibold truncate" style={{ color: ui.tp }}>
                  {r.topic}
                </p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                  <span className="text-[10px] font-bold uppercase tracking-[0.12em]" style={{ color: ink }}>
                    {level.label}
                  </span>
                </div>
              </div>

              <span className="text-[14.5px] font-bold tabular-nums shrink-0" style={{ color: ink }}>
                %<Counter to={r.rate} duration={900} start={show} />
              </span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

/** Kart 1: matematik netinde ilk 8 şube. */
function ClassRanking({ ui }: { ui: Ui }) {
  const top = MATH_CLASS_RANKING[0].net;
  const ref = useRef<HTMLDivElement>(null);
  // Kart ilk kez görüş alanına girdiğinde sıralama canlanır
  const inView = useInView(ref, { once: true, margin: '-60px' });

  return (
    <GlassCard ui={ui} className="h-full flex flex-col">
      <CardHead
        ui={ui}
        icon={School}
        title="Şube Sıralaması"
        sub={`Matematik neti · ${LAST_EXAM.name}`}
        tint={accentInk(ui)}
        action={
          <button
            onClick={() => goTab('sinif-raporu')}
            className="inline-flex items-center gap-1 text-[12px] font-semibold hover:opacity-70 transition-opacity"
            style={{ color: accentInk(ui) }}
          >
            Rapor <ChevronRight size={14} />
          </button>
        }
      />

      <div ref={ref} className="px-5 pb-5 flex-1 flex flex-col">
        {MATH_CLASS_RANKING.slice(0, RANK_LIMIT).map((c, i) => {
          const isFirst = i === 0;
          const diff = +(c.net - c.prev).toFixed(2);
          const pct = (c.net / top) * 100;
          const barDelay = isFirst ? ROW_RISE_DELAY + 0.25 : 0.3 + (i - 1) * 0.1;

          return (
            <motion.div
              key={c.name}
              {...rowMotion(i, 62, inView)}
              className="relative flex items-center gap-3 py-2.5 rounded-xl"
              style={{
                borderTop: i === 0 ? 'none' : `1px solid ${ui.line}`,
                background: isFirst
                  ? `linear-gradient(135deg, color-mix(in srgb, ${CORAL} ${ui.isDark ? '14%' : '13%'}, transparent) 0%, rgba(255,255,255,${ui.isDark ? '0.025' : '0.52'}) 72%)`
                  : 'transparent',
                border: isFirst ? `1px solid color-mix(in srgb, ${CORAL} ${ui.isDark ? '28%' : '34%'}, transparent)` : undefined,
              }}
            >
              {isFirst && inView ? <FirstPlaceSweep color={CORAL} /> : null}

              <RankNumber rank={i + 1} isFirst={isFirst} ui={ui} />

              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span
                    className="text-[13.5px] font-semibold truncate"
                    style={{ color: isFirst ? ui.tp : ui.ts }}
                  >
                    {c.name}
                  </span>
                  <span className="text-[10.5px] tabular-nums" style={{ color: ui.tm }}>
                    {c.students} öğrenci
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
                        ? `linear-gradient(90deg, ${CORAL}, var(--c-sand-soft))`
                        : `linear-gradient(90deg, color-mix(in srgb, ${ACCENT} 70%, transparent), var(--c-steel-soft))`,
                    }}
                    initial={{ width: 0 }}
                    animate={{ width: inView ? `${pct}%` : 0 }}
                    transition={{ duration: 0.85, ease: EASE, delay: barDelay }}
                  />
                </div>
              </div>

              <div className="shrink-0 text-right pr-1">
                <span
                  className="leading-none tabular-nums font-bold tracking-tight"
                  style={{ fontFamily: SERIF, fontSize: isFirst ? 20 : 18, color: ui.tp }}
                >
                  <Counter to={c.net} decimals={2} duration={1100} start={inView} />
                </span>
                <span className="text-[10.5px] ml-1" style={{ color: ui.tm }}>
                  / {MATH_MAX}
                </span>
                <p className="text-[11px] font-semibold tabular-nums mt-0.5" style={{ color: 'var(--sage-ink)' }}>
                  +{diff}
                </p>
              </div>
            </motion.div>
          );
        })}

        <TopicStrip
          ui={ui}
          label="En Çok Doğru Yapılan Konu"
          rows={MATH_TOPIC_BEST.slice(0, 1)}
          color={MINT}
          ink="var(--sage-ink)"
          kind="correct"
          icon={CheckCircle2}
          show={inView}
          baseDelay={0.95}
        />
      </div>
    </GlassCard>
  );
}

/** Kart 2: matematik netinde ilk 5 öğrenci. */
function StudentRanking({ ui }: { ui: Ui }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });

  return (
    <GlassCard ui={ui} className="h-full flex flex-col">
      <CardHead
        ui={ui}
        icon={Trophy}
        title="En Yüksek Netler"
        sub={`Okul geneli · ${LAST_EXAM.name}`}
        tint={CORAL}
        action={
          <button
            onClick={() => goTab('siniflarim')}
            className="inline-flex items-center gap-1 text-[12px] font-semibold hover:opacity-70 transition-opacity"
            style={{ color: 'var(--sand-ink)' }}
          >
            Tümü <ChevronRight size={14} />
          </button>
        }
      />

      <div ref={ref} className="px-5 pb-5 flex-1 flex flex-col">
        {MATH_TOP_STUDENTS.slice(0, RANK_LIMIT).map((st, i) => {
          const isFirst = i === 0;
          const blank = MATH_MAX - st.correct - st.wrong;

          return (
            <motion.div
              key={st.name}
              {...rowMotion(i, 60, inView)}
              className="relative flex items-center gap-3 py-2.5 rounded-xl"
              style={{
                borderTop: i === 0 ? 'none' : `1px solid ${ui.line}`,
                background: isFirst
                  ? `linear-gradient(135deg, color-mix(in srgb, ${CORAL} ${ui.isDark ? '14%' : '13%'}, transparent) 0%, rgba(255,255,255,${ui.isDark ? '0.025' : '0.52'}) 72%)`
                  : 'transparent',
                border: isFirst ? `1px solid color-mix(in srgb, ${CORAL} ${ui.isDark ? '28%' : '34%'}, transparent)` : undefined,
              }}
            >
              {isFirst && inView ? <FirstPlaceSweep color={CORAL} /> : null}

              <RankNumber rank={i + 1} isFirst={isFirst} ui={ui} />

              <div
                className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-[11px] font-bold"
                style={{
                  background: isFirst
                    ? `linear-gradient(145deg, color-mix(in srgb, ${CORAL} 26%, transparent) 0%, color-mix(in srgb, ${CORAL} 11%, transparent) 100%)`
                    : `linear-gradient(145deg, color-mix(in srgb, ${ACCENT} 18%, transparent) 0%, color-mix(in srgb, ${ACCENT} 7%, transparent) 100%)`,
                  border: isFirst
                    ? `1px solid color-mix(in srgb, ${CORAL} 42%, transparent)`
                    : `1px solid color-mix(in srgb, ${ACCENT} 28%, transparent)`,
                  color: isFirst ? 'var(--sand-ink)' : 'var(--steel-ink)',
                }}
              >
                {st.name.split(' ').map(n => n[0]).join('')}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span
                    className="text-[13.5px] font-semibold truncate"
                    style={{ color: isFirst ? ui.tp : ui.ts }}
                  >
                    {st.name}
                  </span>
                  <span
                    className="text-[10px] font-medium px-1.5 py-0.5 rounded-md shrink-0"
                    style={{
                      color: isFirst ? 'var(--sand-ink)' : ui.ts,
                      background: isFirst ? `color-mix(in srgb, ${CORAL} 14%, transparent)` : ui.soft,
                      border: `1px solid ${isFirst ? `color-mix(in srgb, ${CORAL} 26%, transparent)` : ui.line}`,
                    }}
                  >
                    {st.branch}
                  </span>
                </div>
                <p className="text-[10.5px] tabular-nums mt-0.5" style={{ color: ui.tm }}>
                  {st.correct} doğru · {st.wrong} yanlış · {blank} boş
                </p>
              </div>

              <div className="shrink-0 text-right pr-1">
                <span
                  className="leading-none tabular-nums font-bold tracking-tight"
                  style={{ fontFamily: SERIF, fontSize: isFirst ? 20 : 18, color: ui.tp }}
                >
                  <Counter to={st.net} decimals={2} duration={1100} start={inView} />
                </span>
                <span className="text-[10.5px] ml-1" style={{ color: ui.tm }}>
                  / {MATH_MAX}
                </span>
              </div>
            </motion.div>
          );
        })}

        <TopicStrip
          ui={ui}
          label="En Çok Yanlış Yapılan Konu"
          rows={MATH_TOPIC_WORST.slice(0, 1)}
          color={CLAY}
          ink="var(--clay-ink)"
          kind="wrong"
          icon={AlertTriangle}
          show={inView}
          baseDelay={0.95}
        />
      </div>
    </GlassCard>
  );
}

function ExamRankings({ ui }: { ui: Ui }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 h-full">
      <ClassRanking ui={ui} />
      <StudentRanking ui={ui} />
    </div>
  );
}


/* ─────────────────────────── 5. Risk listesi ───────────────────────────── */

/** Satır sonundaki düşüş eğrisi: yüklendiğinde kendini çizer. */
function FallChart({ points, color, delay }: { points: number[]; color: string; delay: number }) {
  const W = 58;
  const H = 26;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const coords = points.map((v, i) => {
    const x = (i / (points.length - 1)) * W;
    const y = H - ((v - min) / span) * H;
    return [x, y] as const;
  });
  const line = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const area = `${line} L ${W} ${H} L 0 ${H} Z`;
  const gid = `fall-${color.replace(/[^a-z0-9]/gi, '')}-${points.join('')}`;
  const last = coords[coords.length - 1];

  return (
    <svg width={W} height={H} className="overflow-visible shrink-0">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.38" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <motion.path
        d={area}
        fill={`url(#${gid})`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: delay + 0.75 }}
      />
      <motion.path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.9, ease: EASE, delay }}
      />
      <motion.circle
        cx={last[0]}
        cy={last[1]}
        r={3}
        fill={color}
        initial={{ scale: 0 }}
        animate={{ scale: [0, 1.5, 1] }}
        transition={{ duration: 0.5, ease: EASE, delay: delay + 0.85 }}
      />
    </svg>
  );
}

const RISK_ACTIONS: Array<{ kind: InterventionKind; label: string }> = [
  { kind: 'message', label: 'Mesaj At' },
  { kind: 'etut', label: 'Etüt Ata' },
  { kind: 'test', label: 'Test Ata' },
];

function RiskList({ ui }: { ui: Ui }) {
  const [sentMap, setSentMap] = useState<Record<string, { kind: string; label: string; time: string }>>({});

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem('oltvia_risk_actions_v1') || '{}');
      if (saved && typeof saved === 'object') setSentMap(saved);
    } catch {
      // ignore
    }
    const onSent = (e: Event) => {
      const d = (e as CustomEvent).detail;
      if (d?.studentName) {
        setSentMap((prev) => ({
          ...prev,
          [d.studentName]: { kind: d.kind, label: d.label, time: d.time },
        }));
      }
    };
    window.addEventListener('oltvia_intervention_sent', onSent);
    return () => window.removeEventListener('oltvia_intervention_sent', onSent);
  }, []);

  return (
    <GlassCard ui={ui} className="h-full flex flex-col">
      <CardHead
        ui={ui}
        icon={AlertTriangle}
        title="Risk Altındaki Öğrenciler"
        sub="4 öğrenci erken uyarı veriyor"
        tint={CLAY}
        action={
          <button
            onClick={() => goTab('rehberlik-pdr')}
            className="inline-flex items-center gap-1 text-[12px] font-semibold hover:opacity-70 transition-opacity"
            style={{ color: 'var(--clay-ink)' }}
          >
            PDR <ChevronRight size={14} />
          </button>
        }
      />

      <div className="px-4 pb-5 space-y-2 flex-1">
        {RISK.map((r, i) => {
          const level = riskLevel(r.delta);
          const delay = 0.15 + i * 0.1;

          return (
            <motion.div
              key={r.name}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, ease: EASE, delay: 0.08 + i * 0.08 }}
              className="group relative px-3.5 py-3 rounded-[18px] overflow-hidden"
              style={{
                background: `linear-gradient(135deg, color-mix(in srgb, ${level.color} ${ui.isDark ? '13%' : '10%'}, transparent) 0%, ${ui.isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.62)'} 70%)`,
                border: `1px solid color-mix(in srgb, ${level.color} 26%, transparent)`,
              }}
            >
              <div className="flex items-center gap-3">
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-[11.5px] font-bold"
                style={{
                  background: `linear-gradient(145deg, color-mix(in srgb, ${level.color} 24%, transparent) 0%, color-mix(in srgb, ${level.color} 10%, transparent) 100%)`,
                  border: `1px solid color-mix(in srgb, ${level.color} 40%, transparent)`,
                  color: level.ink,
                }}
              >
                {r.name.split(' ').map(n => n[0]).join('')}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-[13px] font-semibold truncate" style={{ color: ui.tp }}>
                    {r.name}
                  </p>
                  <span
                    className="text-[10px] font-medium px-1.5 py-0.5 rounded-md shrink-0"
                    style={{ color: ui.ts, background: ui.soft, border: `1px solid ${ui.line}` }}
                  >
                    {r.branch}
                  </span>
                </div>
                <p className="text-[11.5px] truncate mt-0.5" style={{ color: ui.ts }}>
                  {r.note}
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: level.color }} />
                    <span className="text-[10px] font-bold uppercase tracking-[0.12em]" style={{ color: level.ink }}>
                      {level.label}
                    </span>
                  </span>
                  {sentMap[r.name] && (
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold"
                      style={{
                        color: 'var(--sage-ink)',
                        background: 'color-mix(in srgb, var(--c-sage) 15%, transparent)',
                        border: '1px solid color-mix(in srgb, var(--c-sage) 30%, transparent)',
                      }}
                    >
                      <CheckCircle2 size={10.5} />
                      {sentMap[r.name].label} · {sentMap[r.name].time}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <div>
                  <FallChart points={r.trend} color={level.color} delay={delay} />
                </div>
                <p className="inline-flex items-center gap-0.5 text-[14.5px] font-bold tabular-nums leading-none" style={{ color: level.ink }}>
                  <TrendingDown size={12.5} />−<Counter to={Math.abs(r.delta)} duration={1000} suffix="%" />
                </p>
              </div>
              </div>

              {/* Tek tık müdahale: fareyle üzerine gelince ya da klavyeyle odaklanınca açılır */}
              <div className="oltvia-row-actions">
                <div className="overflow-hidden">
                  <div className="flex flex-wrap gap-1.5 pt-3">
                    {RISK_ACTIONS.map((a) => (
                      <button
                        key={a.kind}
                        type="button"
                        onClick={() => openTool('intervention', { studentName: r.name, branch: r.branch, topic: r.topic, kind: a.kind })}
                        aria-label={`${r.name}: ${a.label}`}
                        className="h-8 px-2.5 rounded-full text-[12px] font-semibold whitespace-nowrap active:scale-[0.98] transition-transform"
                        style={{ color: ui.tp, background: ui.soft, border: `1px solid ${ui.line}` }}
                      >
                        {a.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => openTool('assistant', riskContext(r))}
                      aria-label={`${r.name}: OLTVAI ile İncele`}
                      className="h-8 px-2.5 rounded-full text-[12px] font-semibold whitespace-nowrap active:scale-[0.98] transition-transform"
                      style={{ color: ui.isDark ? '#B5C3D0' : '#3F5773', background: ui.isDark ? 'rgba(107,133,159,0.14)' : 'rgba(65,90,119,0.07)', border: `1px solid ${ui.isDark ? 'rgba(107,133,159,0.32)' : 'rgba(65,90,119,0.22)'}` }}
                    >
                      OLTVAI ile İncele
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </GlassCard>
  );
}

/* ─────────────────────────── 7. Haftalık takvim ────────────────────────── */

function WeeklyAgenda({ ui }: { ui: Ui }) {
  const [active, setActive] = useState(TODAY_INDEX);
  const day = WEEK[active];
  const total = WEEK.reduce((n, d) => n + d.events.length, 0);

  return (
    <GlassCard ui={ui}>
      <CardHead
        ui={ui}
        icon={CalendarDays}
        title="Haftalık Takvim"
        sub={`14 – 20 Aralık · ${total} kayıt`}
        tint={MINT}
        action={
          <button
            onClick={() => goTab('ders-programi')}
            className="inline-flex items-center gap-1 text-[12px] font-semibold hover:opacity-70 transition-opacity"
            style={{ color: 'var(--sage-ink)' }}
          >
            Takvim <ChevronRight size={14} />
          </button>
        }
      />

      <div className="px-6 pb-6">
        {/* Gün şeridi */}
        <div className="grid grid-cols-7 gap-2">
          {WEEK.map((d, i) => {
            const isActive = i === active;
            const isToday = i === TODAY_INDEX;

            return (
              <button
                key={d.date}
                type="button"
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onClick={() => setActive(i)}
                className="rounded-2xl px-2 py-3 text-center transition-colors duration-200 focus:outline-none"
                style={{
                  background: isActive
                    ? ui.isDark
                      ? 'rgba(255,255,255,0.07)'
                      : 'rgba(255,255,255,0.75)'
                    : 'transparent',
                  border: `1px solid ${isActive ? `color-mix(in srgb, ${MINT} 24%, transparent)` : 'transparent'}`,
                }}
              >
                <p
                  className="text-[10px] font-bold uppercase tracking-[0.14em]"
                  style={{ color: isToday ? MINT : ui.tm }}
                >
                  {d.short}
                </p>
                <p
                  className="mt-1 leading-none tabular-nums"
                  style={{
                    fontFamily: SERIF,
                    fontSize: isActive ? 22 : 20,
                    color: isActive ? ui.tp : ui.ts,
                  }}
                >
                  {d.date}
                </p>

                {/* Günün kayıt noktaları */}
                <div className="mt-2 flex items-center justify-center gap-1 h-[6px]">
                  {d.events.length === 0 ? (
                    <span className="w-3 h-[2px] rounded-full" style={{ background: ui.soft }} />
                  ) : (
                    d.events.map((e, k) => (
                      <span
                        key={k}
                        className="w-[5px] h-[5px] rounded-full"
                        style={{ background: AGENDA_STYLE[e.kind].color }}
                      />
                    ))
                  )}
                </div>

                {isToday ? (
                  <span
                    className="mt-1.5 inline-block text-[8.5px] font-bold uppercase tracking-[0.12em]"
                    style={{ color: 'var(--sage-ink)' }}
                  >
                    Bugün
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Seçili günün programı */}
        <div className="mt-4 pt-4" style={{ borderTop: `1px solid ${ui.line}` }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={day.date}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25, ease: EASE }}
            >
              <div className="flex items-baseline gap-2 mb-3">
                <span className="text-[12.5px] font-bold" style={{ color: ui.tp }}>
                  {day.date} Aralık
                </span>
                <span className="text-[11px]" style={{ color: ui.tm }}>
                  {day.events.length > 0 ? `${day.events.length} kayıt` : 'Program boş'}
                </span>
              </div>

              {day.events.length === 0 ? (
                <p className="text-[12px] py-3" style={{ color: ui.tm }}>
                  Bu gün için planlanmış sınav, etkinlik veya görüşme yok.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {day.events.map((e, k) => {
                    const style = AGENDA_STYLE[e.kind];
                    return (
                      <motion.div
                        key={e.title}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3, ease: EASE, delay: 0.05 + k * 0.07 }}
                        whileHover={{ x: 3 }}
                        className="relative flex items-center gap-3 pl-4 pr-3 py-2.5 rounded-[16px] overflow-hidden"
                        style={{
                          background: ui.isDark ? 'rgba(255,255,255,0.035)' : 'rgba(255,255,255,0.55)',
                          border: `1px solid ${ui.line}`,
                        }}
                      >
                        <span
                          className="absolute left-0 top-0 bottom-0 w-[3px] rounded-r-full"
                          style={{ background: style.color }}
                        />

                        <span
                          className="text-[12px] font-bold tabular-nums shrink-0 w-[42px]"
                          style={{ color: style.color }}
                        >
                          {e.time}
                        </span>

                        <div className="min-w-0 flex-1">
                          <p className="text-[12.5px] font-semibold truncate" style={{ color: ui.tp }}>
                            {e.title}
                          </p>
                          <p className="text-[11px] truncate" style={{ color: ui.tm }}>
                            {e.detail}
                          </p>
                        </div>

                        <span
                          className="text-[9.5px] font-bold uppercase tracking-[0.12em] px-2 py-1 rounded-md shrink-0"
                          style={{ color: style.color, background: `color-mix(in srgb, ${style.color} 10%, transparent)` }}
                        >
                          {style.label}
                        </span>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </GlassCard>
  );
}


/* ─────────────────────────── Ana sayfa: yardımcılar ────────────────────── */

/** "HH:MM" -> gün başından beri geçen dakika */
function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/**
 * Sunum saati: gerçek saat yerine ders programıyla tutarlı bir demo saati
 * işletilir, böylece geri sayım anlamlı görünür.
 */
const DEMO_CLOCK_START_MIN = 10 * 60 + 38; // 10:38

/** Dersin bitmesine kalan dakika: yalnızca bu küçük parça saniyede bir yenilenir. */
function LiveLeftMinutes({ endMin }: { endMin: number }) {
  const [elapsedSec, setElapsedSec] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setElapsedSec(s => s + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const nowMin = (DEMO_CLOCK_START_MIN * 60 + elapsedSec) / 60;
  return <>{Math.max(0, Math.ceil(endMin - nowMin))}</>;
}

const TR_DAYS_FULL = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const TR_DAYS_SHORT = ['PAZ', 'PZT', 'SAL', 'ÇAR', 'PER', 'CUM', 'CMT'];

/** Yol haritası durakları: 5 ders + gün içi ek görevler (sağa kaydırılabilir). */
const ROADMAP_STEPS: RoadmapStep[] = [
  ...LESSONS.map((l, i) => ({
    id: i + 1,
    title: `${l.branch} · ${l.subject}`,
    note: l.topic,
    durationMin: 40,
    completed: l.state === 'done',
  })),
  { id: 6, title: 'Ödev Kontrolü', note: '23 ödev değerlendirmeni bekliyor', durationMin: 30, completed: false },
  { id: 7, title: 'Veli Görüşmesi', note: 'Elif Demir velisi · 15:30', durationMin: 25, completed: false },
  { id: 8, title: 'Zümre Toplantısı', note: 'Matematik zümresi · 16:30', durationMin: 40, completed: false },
];

type GradeLevel = 9 | 10 | 11 | 12;
const GRADES: GradeLevel[] = [9, 10, 11, 12];

interface GradeBranchPoint {
  name: string;
  students: number;
  net: number;
  prev: number;
  /** Şubenin önceki denemelerdeki kendi matematik net ortalaması */
  prevAvg: number;
}

/** Sınıf düzeyine göre şubelerin son deneme, önceki deneme ve kendi önceki deneme ortalamaları. */
const GRADE_SERIES: Record<GradeLevel, GradeBranchPoint[]> = {
  9: [
    { name: '9-A', students: 32, net: 16.5, prev: 14.0, prevAvg: 15.1 },
    { name: '9-B', students: 31, net: 15.25, prev: 14.5, prevAvg: 13.85 },
    { name: '9-C', students: 30, net: 17.0, prev: 15.25, prevAvg: 16.05 },
    { name: '9-D', students: 32, net: 16.0, prev: 14.75, prevAvg: 14.2 },
  ],
  10: [
    { name: '10-A', students: 33, net: 18.25, prev: 17.0, prevAvg: 16.4 },
    { name: '10-B', students: 34, net: 19.75, prev: 18.25, prevAvg: 18.9 },
    { name: '10-C', students: 31, net: 17.75, prev: 16.5, prevAvg: 15.9 },
    { name: '10-D', students: 32, net: 20.25, prev: 18.75, prevAvg: 19.35 },
  ],
  11: [
    { name: '11-A', students: 29, net: 20.75, prev: 19.5, prevAvg: 18.9 },
    { name: '11-B', students: 31, net: 22.5, prev: 20.25, prevAvg: 21.4 },
    { name: '11-C', students: 30, net: 24.25, prev: 21.5, prevAvg: 22.85 },
    { name: '11-D', students: 28, net: 21.75, prev: 20.0, prevAvg: 19.45 },
  ],
  12: [
    { name: '12-A', students: 32, net: 28.5, prev: 24.75, prevAvg: 26.4 },
    { name: '12-B', students: 31, net: 22.0, prev: 20.25, prevAvg: 21.15 },
    { name: '12-C', students: 30, net: 25.25, prev: 22.5, prevAvg: 23.8 },
    { name: '12-D', students: 29, net: 24.0, prev: 21.75, prevAvg: 22.65 },
  ],
};

const TEACHER_AI_CONTEXT: AssistantContext = {
  id: 'teacher-home-assistant',
  title: 'Öğretmen Analiz Asistanı',
  meta: 'Matematik Zümresi · TYT Deneme 8',
  opening:
    'Sınıf verilerini, kazanım eksiklerini veya risk altındaki öğrencileri sor; OLTVAI analiz edip aksiyon önersin.',
  prompts: [
    {
      label: '12-A türev kazanımı',
      reply:
        '12-A sınıfında türev kazanımında başarı %38 ve son 3 denemedir geriliyor. Sınıfa özel 4 kolay, 5 orta, 3 zor sorudan oluşan 12 soruluk tekrar testi taslağı hazır; istersen risk kartından tek tıkla gönderebilirsin.',
    },
    {
      label: 'Risk altındaki öğrenciler',
      reply:
        'Şu an 4 öğrenci erken uyarı veriyor: Elif Demir (−%14), Kerem Yıldız (−%11), Zeynep Arslan (−%9) ve Mert Özkan (−%7). En kritik olan Elif için türev kazanımına yönelik birebir etüt planlamanı öneriyorum.',
    },
    {
      label: 'TYT Deneme 8 özeti',
      reply:
        'TYT Deneme 8 matematik neti en yüksek şube 12-A (28,50). En yüksek ivme 9-A\'da (+2,50 net); en çok zorlanılan konu ise Problemler — Hız (%64 yanlış oranı). Zümre toplantısında bu kazanımı öne çıkarabilirsin.',
    },
  ],
  steps: [
    '12-A sınıfında türev kazanımında başarı %38. Öncelikle hangi öğrenci grubuna (ilk 5 mi, riskteki 4 öğrenciye mi) odaklanmak istersin?',
    'Anlaşıldı. Bu grup için 12 soruluk hedefli tekrar testi ve 25 dakikalık bir etüt bloğu önerebilirim; soldaki Risk kartından doğrudan "Etüt Ata" veya "Test Ata" ile iletebilirsin.',
    'Zümre raporu için bu bulguları 12-A, 11-C ve 10-B kırılımında özetledim. Başka bir şube veya kazanım incelemek istersen yazabilirsin.',
  ],
};

/* ─────────────────────────── Ana sayfa: birleşik Hero çerçevesi ────────── */

function TeacherHeroFrame({ ui }: { ui: Ui }) {
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel>(12);
  const [gradeMenuOpen, setGradeMenuOpen] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const current = LESSONS.find(l => l.state === 'now') ?? LESSONS[0];
  const next = LESSONS.find(l => l.state === 'next');
  const currentNo = LESSONS.findIndex(l => l.state === 'now') + 1;

  const surface: React.CSSProperties = { ...ui.glass, borderRadius: 28 };
  const series = GRADE_SERIES[selectedGrade];

  // Grafik geometrisi (tam genişlik; başlık ve tablo sol/sağ kenarları hizalı)
  const W = 680;
  const H = 186;
  const padL = 26;
  const padR = 16;
  const padT = 14;
  const padB = 24;
  const minV = 8;
  const maxV = 40;
  const baselineY = H - padB;
  const last = series.length - 1;
  const mapX = (i: number) => padL + (i / last) * (W - padL - padR);
  const mapY = (v: number) => padT + ((maxV - v) / (maxV - minV)) * (baselineY - padT);

  const netPts = series.map((d, i) => ({ x: mapX(i), y: mapY(d.net) }));
  const prevPts = series.map((d, i) => ({ x: mapX(i), y: mapY(d.prev) }));
  const avgPts = series.map((d, i) => ({ x: mapX(i), y: mapY(d.prevAvg) }));

  const smooth = (pts: Array<{ x: number; y: number }>) => {
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      d += ` C ${(p1.x + (p2.x - p0.x) / 6).toFixed(1)} ${(p1.y + (p2.y - p0.y) / 6).toFixed(1)}, ${(p2.x - (p3.x - p1.x) / 6).toFixed(1)} ${(p2.y - (p3.y - p1.y) / 6).toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return d;
  };

  const netPath = smooth(netPts);
  const prevPath = smooth(prevPts);
  const avgPath = smooth(avgPts);
  const netAreaPath = `${netPath} L ${netPts[last].x.toFixed(1)} ${baselineY} L ${netPts[0].x.toFixed(1)} ${baselineY} Z`;

  const activeIdx = hoveredIdx ?? last;
  const activeBranch = series[activeIdx] ?? series[last];
  const netLine = ui.isDark ? '#F4F1DE' : '#0D1B2A';
  const prevLine = ui.isDark ? 'var(--c-steel-soft)' : 'var(--c-steel)';
  const avgLine = 'var(--c-sand)';

  return (
    <div className="flex items-stretch">
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EASE }}
        className="relative flex-1 min-w-0 overflow-hidden p-6 sm:p-7"
        style={surface}
      >
        <div className="grid grid-cols-1 lg:grid-cols-[0.86fr_1.94fr] gap-7 lg:gap-0 items-stretch">
          {/* Sol: canlı ders geri sayımı (sağ tarafla üst-alt birebir hizalı) */}
          <div className="flex flex-col justify-between lg:pr-8 lg:border-r" style={{ borderColor: ui.line }}>
            <div
              className="h-7 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em]"
              style={{ color: ui.tm }}
            >
              <span className="relative flex h-2 w-2 shrink-0">
                <motion.span
                  className="absolute inline-flex h-full w-full rounded-full"
                  style={{ background: MINT }}
                  animate={{ scale: [1, 2.6], opacity: [0.65, 0] }}
                  transition={{ duration: 1.9, repeat: Infinity, ease: 'easeOut' }}
                />
                <span className="relative inline-flex rounded-full h-2 w-2" style={{ background: MINT }} />
              </span>
              Şu an · {current.branch} {current.subject}
            </div>

            <div className="my-5">
              <div className="flex items-end gap-3">
                <span
                  className="font-numeral text-[66px] leading-none font-bold tracking-tight tabular-nums"
                  style={{ color: ui.tp }}
                >
                  <LiveLeftMinutes endMin={toMinutes(current.end)} />
                </span>
                <span className="pb-2 text-[13.5px] font-semibold" style={{ color: ui.ts }}>
                  dk kaldı
                </span>
              </div>
              <p className="text-[12.5px] font-medium mt-3 leading-relaxed" style={{ color: ui.ts }}>
                Konu: <span className="font-semibold" style={{ color: ui.tp }}>{current.topic}</span> · {current.room}
              </p>
            </div>

            <div className="flex items-center gap-5 pt-4 border-t" style={{ borderColor: ui.line }}>
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: ui.tm }}>
                  SIRADAKİ
                </div>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="text-[18px] font-bold tabular-nums" style={{ color: ui.tp }}>
                    {next ? next.time : '—'}
                  </span>
                  <span className="text-[11px] font-medium tabular-nums" style={{ color: ui.tm }}>
                    / {next ? next.branch : '—'}
                  </span>
                </div>
              </div>
              <div className="w-px h-7" style={{ backgroundColor: ui.line }} />
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: ui.tm }}>
                  BUGÜN
                </div>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="text-[18px] font-bold tabular-nums" style={{ color: 'var(--steel-ink)' }}>
                    {currentNo}
                  </span>
                  <span className="text-[11px] font-medium tabular-nums" style={{ color: ui.tm }}>
                    / {LESSONS.length} ders
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Sağ: seçili sınıf düzeyinin matematik neti + şubeye özel önceki deneme ortalama eğrisi */}
          <div className="relative flex flex-col justify-between lg:pl-8">
            <div className="h-7 flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: ui.tp }}>
                {LAST_EXAM.name} · {selectedGrade}. Sınıflar
              </div>

              <div className="flex items-center gap-3.5 text-[11px] font-medium">
                <span className="inline-flex items-center gap-1.5" style={{ color: ui.ts }}>
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: netLine }} />
                  Son deneme
                </span>
                <span className="inline-flex items-center gap-1.5" style={{ color: ui.ts }}>
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: prevLine }} />
                  Önceki
                </span>
                <span className="inline-flex items-center gap-1.5" style={{ color: ui.ts }}>
                  <span className="w-3.5 h-0 border-t-[1.5px] border-dashed" style={{ borderColor: avgLine }} />
                  Önceki ort.
                </span>

                {/* Ok butonu */}
                <button
                  type="button"
                  onClick={() => goTab('sinav-degerlendirme')}
                  aria-label="Sınav Değerlendirme sayfasını aç"
                  className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-transform duration-200 hover:scale-105"
                  style={{ color: ui.ts, background: ui.soft, border: `1px solid ${ui.line}` }}
                >
                  <ArrowUpRight size={13} strokeWidth={2.2} />
                </button>

                {/* Sınıf seçici yan menü tetikleyici butonu (okun hemen yanında) */}
                <button
                  type="button"
                  onClick={() => setGradeMenuOpen(v => !v)}
                  aria-expanded={gradeMenuOpen}
                  aria-label="Sınıf düzeyini seç"
                  title="Sınıf düzeyini seç (9, 10, 11, 12)"
                  className="h-7 px-2.5 rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition-all duration-200 hover:scale-[1.03] active:scale-95"
                  style={{
                    color: gradeMenuOpen ? ui.tp : ui.ts,
                    background: gradeMenuOpen
                      ? 'color-mix(in srgb, var(--c-steel) 20%, transparent)'
                      : ui.soft,
                    border: gradeMenuOpen
                      ? '1px solid color-mix(in srgb, var(--c-steel) 44%, transparent)'
                      : `1px solid ${ui.line}`,
                  }}
                >
                  <Layers size={12.5} strokeWidth={2.2} />
                  <span className="text-[11.5px] font-bold tabular-nums leading-none">
                    {selectedGrade}
                  </span>
                </button>
              </div>
            </div>

            <div className="relative w-full mt-auto">
              <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block overflow-visible select-none">
                <defs>
                  <linearGradient id="teacherHeroArea" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor={ui.isDark ? '#F4F1DE' : '#0D1B2A'} stopOpacity={ui.isDark ? '0.10' : '0.13'} />
                    <stop offset="100%" stopColor="transparent" stopOpacity="0" />
                  </linearGradient>
                  <clipPath id={`teacherHeroSweep-${selectedGrade}`}>
                    <motion.rect
                      key={selectedGrade}
                      x={padL - 6}
                      y={0}
                      height={H}
                      initial={{ width: 0 }}
                      animate={{ width: W - padL + 24 }}
                      transition={{ duration: 0.95, delay: 0.08, ease: EASE }}
                    />
                  </clipPath>
                </defs>

                {[40, 30, 20, 10].map(val => {
                  const y = mapY(val);
                  return (
                    <g key={val}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={W - padR}
                        y2={y}
                        stroke={ui.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(13,27,42,0.08)'}
                        strokeWidth="1"
                        strokeDasharray="2 5"
                      />
                      <text
                        data-numeral="true"
                        x={padL - 8}
                        y={y + 3.5}
                        textAnchor="end"
                        fontSize="10.5"
                        fontWeight="700"
                        fill={ui.tm}
                      >
                        {val}
                      </text>
                    </g>
                  );
                })}

                {hoveredIdx !== null && netPts[hoveredIdx] && (
                  <line
                    x1={netPts[hoveredIdx].x}
                    y1={padT}
                    x2={netPts[hoveredIdx].x}
                    y2={baselineY}
                    stroke={ui.isDark ? 'rgba(244,241,222,0.20)' : 'rgba(13,27,42,0.18)'}
                    strokeWidth="1"
                    strokeDasharray="3 4"
                  />
                )}

                <g clipPath={`url(#teacherHeroSweep-${selectedGrade})`}>
                  {/* Her şubenin kendi önceki deneme ortalamalarını birleştiren kesikli eğri */}
                  <path
                    d={avgPath}
                    fill="none"
                    stroke={avgLine}
                    strokeWidth="1.5"
                    strokeDasharray="4 6"
                    opacity={ui.isDark ? 0.72 : 0.78}
                  />

                  <path d={netAreaPath} fill="url(#teacherHeroArea)" />
                  <path d={netPath} fill="none" stroke={netLine} strokeWidth="2.2" strokeLinecap="round" />
                  <path d={prevPath} fill="none" stroke={prevLine} strokeWidth="2.1" strokeLinecap="round" />
                </g>

                {series.map((d, i) => {
                  const nPt = netPts[i];
                  const pPt = prevPts[i];
                  const aPt = avgPts[i];
                  const focused = activeIdx === i;
                  return (
                    <motion.g
                      key={`${selectedGrade}-${d.name}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.32, delay: 0.16 + i * 0.12, ease: EASE }}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIdx(i)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      onClick={() => goTab('sinif-raporu')}
                    >
                      <rect x={nPt.x - 52} y={0} width={104} height={H} fill="transparent" />

                      {hoveredIdx === i && (
                        <circle
                          cx={aPt.x}
                          cy={aPt.y}
                          r="2.8"
                          fill={ui.isDark ? '#0D1B2A' : '#FFFFFF'}
                          stroke={avgLine}
                          strokeWidth="1.5"
                        />
                      )}

                      {focused && (
                        <circle
                          cx={nPt.x}
                          cy={nPt.y}
                          r="7"
                          fill={ui.isDark ? 'rgba(244,241,222,0.12)' : 'rgba(13,27,42,0.10)'}
                          stroke={ui.isDark ? 'rgba(244,241,222,0.22)' : 'rgba(13,27,42,0.18)'}
                          strokeWidth="1"
                        />
                      )}
                      <circle
                        cx={nPt.x}
                        cy={nPt.y}
                        r={focused ? 3.8 : 2.6}
                        fill={netLine}
                        stroke={ui.isDark ? '#0D1B2A' : '#FFFFFF'}
                        strokeWidth="1.5"
                      />

                      {focused && (
                        <circle
                          cx={pPt.x}
                          cy={pPt.y}
                          r="6.5"
                          fill="color-mix(in srgb, var(--c-steel) 20%, transparent)"
                        />
                      )}
                      <circle
                        cx={pPt.x}
                        cy={pPt.y}
                        r={focused ? 3.5 : 2.5}
                        fill={prevLine}
                        stroke={ui.isDark ? '#0D1B2A' : '#FFFFFF'}
                        strokeWidth="1.5"
                      />

                      <text
                        x={nPt.x}
                        y={H - 5}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight={focused ? 700 : 500}
                        fill={focused ? ui.tp : ui.tm}
                      >
                        {d.name}
                      </text>
                    </motion.g>
                  );
                })}
              </svg>

              {/* Hover'da açılan animasyonlu Holst Liquid Glass bilgi kutusu */}
              <AnimatePresence>
                {hoveredIdx !== null && (
                  <motion.div
                    key={`${selectedGrade}-${hoveredIdx}`}
                    initial={{ opacity: 0, y: 6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.96 }}
                    transition={{ duration: 0.16, ease: EASE }}
                    className="pointer-events-none absolute top-2 z-20 rounded-2xl px-3.5 py-2.5 min-w-[205px]"
                    style={{
                      left: hoveredIdx >= series.length - 2 ? undefined : `${Math.min(58, (hoveredIdx / last) * 70 + 6)}%`,
                      right: hoveredIdx >= series.length - 2 ? '6%' : undefined,
                      background: 'var(--glass-bg-solid)',
                      border: 'var(--glass-border)',
                      boxShadow: ui.isDark
                        ? '0 16px 36px -10px rgba(4,9,16,0.75), inset 0 1px 0 rgba(255,255,255,0.16)'
                        : '0 14px 32px -10px rgba(13,27,42,0.16), inset 0 1px 0 #FFFFFF',
                    }}
                  >
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <span className="text-[11px] font-bold tracking-tight" style={{ color: ui.tp }}>
                        {activeBranch.name} Şubesi
                      </span>
                      <span className="text-[10px] font-medium tabular-nums" style={{ color: ui.tm }}>
                        {activeBranch.students} öğrenci
                      </span>
                    </div>
                    <div className="space-y-1.5 text-[11px] tabular-nums">
                      <div className="flex items-center justify-between gap-4">
                        <span className="inline-flex items-center gap-1.5" style={{ color: ui.ts }}>
                          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: netLine }} />
                          Son deneme
                        </span>
                        <span className="font-bold" style={{ color: ui.tp }}>
                          {activeBranch.net.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="inline-flex items-center gap-1.5" style={{ color: ui.ts }}>
                          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: prevLine }} />
                          Önceki
                        </span>
                        <span className="font-bold" style={{ color: ui.tp }}>
                          {activeBranch.prev.toFixed(2)}
                        </span>
                      </div>
                      <div
                        className="flex items-center justify-between gap-4 pt-1.5 mt-1 border-t"
                        style={{ borderColor: ui.line }}
                      >
                        <span className="inline-flex items-center gap-1.5" style={{ color: ui.ts }}>
                          <span className="w-2.5 h-0 border-t-[1.5px] border-dashed" style={{ borderColor: avgLine }} />
                          Önceki ort.
                        </span>
                        <span className="font-bold" style={{ color: 'var(--sand-ink)' }}>
                          {activeBranch.prevAvg.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Sağda animasyonla açılan dikey Holst Liquid Glass sınıf çubuğu: 9, 10, 11, 12 */}
      <AnimatePresence initial={false}>
        {gradeMenuOpen && (
          <motion.aside
            key="grade-rail"
            initial={{ width: 0, opacity: 0, marginLeft: 0 }}
            animate={{ width: 64, opacity: 1, marginLeft: 12 }}
            exit={{ width: 0, opacity: 0, marginLeft: 0 }}
            transition={{ duration: 0.34, ease: EASE }}
            aria-label="Sınıf düzeyi seçimi"
            className="shrink-0 overflow-hidden"
          >
            <div
              className="w-16 h-full rounded-[24px] p-2 flex flex-col items-center justify-between gap-2"
              style={{
                ...ui.glass,
                borderRadius: 24,
              }}
            >
              {GRADES.map((g, idx) => {
                const isActive = selectedGrade === g;
                return (
                  <motion.button
                    key={g}
                    type="button"
                    initial={{ opacity: 0, scale: 0.86, x: 8 }}
                    animate={{ opacity: 1, scale: 1, x: 0 }}
                    transition={{ duration: 0.24, delay: 0.04 * idx, ease: EASE }}
                    onClick={() => {
                      setSelectedGrade(g);
                      setHoveredIdx(null);
                    }}
                    className="w-11 flex-1 min-h-[44px] rounded-2xl flex items-center justify-center cursor-pointer transition-all duration-200 hover:scale-[1.04] active:scale-95 focus:outline-none"
                    style={
                      isActive
                        ? {
                            color: ui.tp,
                            background: 'color-mix(in srgb, var(--c-steel) 24%, transparent)',
                            border: '1px solid color-mix(in srgb, var(--c-steel) 52%, transparent)',
                            boxShadow: ui.isDark
                              ? '0 8px 20px -6px rgba(13,27,42,0.55), inset 0 1px 0 rgba(255,255,255,0.22)'
                              : '0 8px 18px -6px rgba(65,90,119,0.24), inset 0 1px 0 #FFFFFF',
                          }
                        : {
                            color: ui.ts,
                            background: ui.isDark ? 'rgba(255,255,255,0.04)' : 'rgba(13,27,42,0.04)',
                            border: `1px solid ${ui.line}`,
                          }
                    }
                  >
                    <span className="text-[15px] font-bold tabular-nums leading-none">
                      {g}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─────────────────────────── Ana sayfa bileşimi ────────────────────────── */

function TeacherHome({ ui }: { ui: Ui }) {
  const [today, setToday] = useState({ short: 'CMT', full: 'Cumartesi' });
  useEffect(() => {
    const dow = new Date().getDay();
    setToday({ short: TR_DAYS_SHORT[dow] ?? 'CMT', full: TR_DAYS_FULL[dow] ?? 'Cumartesi' });
  }, []);

  const lessonRows: TodayHoverRow[] = (() => {
    let nextTaken = false;
    return LESSONS.map(l => {
      let badge = 'Bitti';
      let tone: TodayHoverRow['tone'] = 'violet';
      if (l.state === 'now') {
        badge = 'Şimdi';
        tone = 'emerald';
      } else if (l.state === 'next') {
        if (!nextTaken) {
          badge = 'Sıradaki';
          tone = 'coral';
          nextTaken = true;
        } else {
          badge = `${l.slot}. Ders`;
        }
      }
      return {
        id: String(l.slot),
        time: `${l.time} – ${l.end}`,
        title: `${l.branch} · ${l.subject}`,
        meta: `${l.room} · ${l.topic}`,
        badge,
        tone,
      };
    });
  })();

  return (
    <div className="space-y-6 pb-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[34px] sm:text-[38px] font-black tracking-[-0.025em] leading-[1.12]" style={{ color: ui.tp }}>
          Hoş geldin, {TEACHER.firstName} Hoca
        </h1>
        <button
          type="button"
          onClick={() => document.getElementById('teacher-risk-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-[12px] font-semibold cursor-pointer transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
          style={{
            color: 'var(--clay-ink)',
            background: `linear-gradient(135deg, color-mix(in srgb, var(--c-clay) ${ui.isDark ? '16%' : '12%'}, transparent), ${ui.isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.72)'})`,
            border: `1px solid color-mix(in srgb, var(--c-clay) ${ui.isDark ? '34%' : '28%'}, transparent)`,
            boxShadow: ui.isDark ? 'none' : '0 4px 14px -8px rgba(189,72,53,0.22)',
          }}
        >
          <span className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: 'var(--c-clay)' }} />
          <span>{RISK.length} Erken Uyarı</span>
          <span style={{ opacity: 0.7 }}>· İncele</span>
        </button>
      </div>

      <TeacherHeroFrame ui={ui} />

      {/* Günün ders akışı: çerçevesiz sağa kayan rota + sağda hover'da program açan Holst gün kartı */}
      <OltviaDailyRoadmap
        ui={ui}
        fixedSteps={ROADMAP_STEPS}
        eyebrow="GÜNÜN AKIŞI"
        heading="Günün Ders Akışı"
        arrowTab="ders-programi"
        rightSlot={
          <OltviaTodayHoverCard
            ui={ui}
            shortDay={today.short}
            fullDay={today.full}
            countLabel={
              <>
                <span className="tabular-nums">{LESSONS.length}</span> Ders · Ders Programı
              </>
            }
            rows={lessonRows}
            onOpen={() => goTab('ders-programi')}
          />
        }
      />

      <ExamRankings ui={ui} />

      {/* Alt sıra: sol risk listesi + sağ OLTVAI asistan (üstteki ExamRankings ile birebir 50/50 hizalı) */}
      <div id="teacher-risk-section" className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch scroll-mt-24">
        <RiskList ui={ui} />
        <div className="h-full">
          <OltviaAiChatCard
            ui={ui}
            variant="compact"
            context={TEACHER_AI_CONTEXT}
            onOpenFull={() => goTab('oltvia')}
          />
        </div>
      </div>

      <WeeklyAgenda ui={ui} />
    </div>
  );
}

/* ─────────────────────────── Henüz hazır olmayan sekmeler ──────────────── */

function Placeholder({ ui, label }: { ui: Ui; label: string }) {
  return (
    <GlassCard ui={ui} className="px-8 py-16 flex flex-col items-center text-center">
      <div
        className="w-14 h-14 rounded-3xl flex items-center justify-center mb-4"
        style={{ background: `color-mix(in srgb, ${ACCENT} 11%, transparent)`, border: `1px solid color-mix(in srgb, ${ACCENT} 20%, transparent)` }}
      >
        <BookOpen size={22} style={{ color: accentInk(ui) }} />
      </div>
      <h3 className="text-[17px] font-bold tracking-tight" style={{ color: ui.tp }}>
        {label}
      </h3>
      <p className="mt-2 text-[13px] max-w-[42ch]" style={{ color: ui.ts }}>
        Bu bölüm hazırlanıyor. Ana sayfadaki özet kartlarından ilgili verilere şimdiden ulaşabilirsin.
      </p>
    </GlassCard>
  );
}

/** Mesajlar sekmesi: öğrencilerden gelen kutusu. */
function TeacherMessages({ ui }: { ui: Ui }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight" style={{ color: ui.tp }}>
          Mesajlar
        </h1>
        <p className="text-xs sm:text-sm font-medium mt-1 max-w-2xl" style={{ color: ui.ts }}>
          Öğrencilerinden gelen soruları yanıtla. Fotoğraf, video ve ses kaydı da gönderebilirsin.
        </p>
      </div>
      <OltviaMessagesInbox ui={ui} viewer="teacher" />
    </div>
  );
}

function TeacherStudentAnalyticsTab({ ui, kind }: { ui: Ui; kind: 'yks' | 'report' }) {
  const [students, setStudents] = useState<StudentOverviewRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetchTeacherLiveOverview();
        if (!active) return;
        setStudents(res.students);
        if (res.students.length > 0) {
          const arda = res.students.find((s) => s.full_name.toLowerCase().includes('arda'));
          setSelectedId((prev) => prev || arda?.id || res.students[0].id);
        }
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
        <p className="text-[13px]" style={{ color: ui.ts }}>Öğrenci listesi yükleniyor...</p>
      </GlassCard>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11.5px] font-bold uppercase tracking-wider mr-1" style={{ color: ui.tm }}>
          Öğrenci Seç:
        </span>
        {students.slice(0, 12).map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSelectedId(s.id)}
            className="px-3 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer"
            style={
              selectedId === s.id
                ? { background: 'var(--c-action)', color: '#FFFFFF' }
                : { color: ui.ts, background: ui.soft, border: `1px solid ${ui.line}` }
            }
          >
            {s.full_name} · {s.branch_name}
          </button>
        ))}
      </div>
      {selectedId &&
        (kind === 'yks' ? (
          <OltviaYksAnalysisView ui={ui} mode="teacher" studentId={selectedId} />
        ) : (
          <OltviaDetailedReportView ui={ui} mode="teacher" studentId={selectedId} />
        ))}
    </div>
  );
}

const TAB_LABELS: Record<string, string> = {
  'ders-programi': 'Ders Programı',
  siniflarim: 'Sınıflarım & Öğrenciler',
  'odev-takip': 'Ödev & Görev Takibi',
  oltvia: 'OLTVIA',
  'sinav-degerlendirme': 'Sınav Değerlendirme',
  'kazanim-analizi': 'Başarı & Kazanım Analizi',
  'sinif-raporu': 'Detaylı Sınıf Raporu',
  'zumre-mufredat': 'Zümre & Müfredat',
  'veli-gorusmeleri': 'Veli Görüşmeleri',
  'rehberlik-pdr': 'Rehberlik & PDR',
  ayarlar: 'Ayarlar',
};

/* ─────────────────────────── Dışa açılan bileşen ───────────────────────── */

interface Props {
  activeTab: string;
  theme: SidebarTheme;
  isExpanded: boolean;
}

export default function OltviaTeacherDashboardView({ activeTab, theme, isExpanded }: Props) {
  const isDark = theme === 'dark';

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
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: EASE }}
          >
            {activeTab === 'mesajlar' ? (
              <TeacherMessages ui={ui} />
            ) : activeTab === 'siniflarim' ? (
              <OltviaLiveStudentsDirectory ui={ui} mode="teacher" />
            ) : activeTab === 'odev-takip' ? (
              <OltviaTasksTeacherView ui={ui} />
            ) : activeTab === 'kazanim-analizi' ? (
              <TeacherStudentAnalyticsTab ui={ui} kind="yks" />
            ) : activeTab === 'sinif-raporu' ? (
              <TeacherStudentAnalyticsTab ui={ui} kind="report" />
            ) : activeTab === 'oltvia' ? (
              <OltviaAiChatCard ui={ui} variant="full" context={TEACHER_AI_CONTEXT} />
            ) : activeTab === 'ana-sayfa' || !TAB_LABELS[activeTab] ? (
              <TeacherHome ui={ui} />
            ) : (
              <Placeholder ui={ui} label={TAB_LABELS[activeTab]} />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
