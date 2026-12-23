"use client";
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, LayoutGroup, useInView, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ChevronUp,
  School,
  Trophy,
  Clock,
  MapPin,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { SidebarTheme } from './OltviaStudentSidebar';
import OltviaMessagesInbox from './OltviaMessaging';
import { CLASS_DERIVATIVE_CONTEXT, openTool, riskContext, type InterventionKind } from '@/lib/panelTools';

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
/** Mor yazı ve simge: koyu zeminde okunması için açık tonu kullanılır. */
const accentInk = (ui: { isDark: boolean }) => (ui.isDark ? 'var(--c-steel-soft)' : ACCENT);
const CORAL = 'var(--c-sand)';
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
    <div className={`relative rounded-[26px] overflow-hidden ${className}`} style={{ ...ui.glass, ...style }}>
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
          className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
          style={{ background: `color-mix(in srgb, ${tint} 10%, transparent)`, border: `1px solid color-mix(in srgb, ${tint} 18%, transparent)` }}
        >
          <Icon size={18} style={{ color: tint }} />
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
const SERIF = 'Georgia, "Times New Roman", serif';

const RISK = [
  { name: 'Elif Demir', branch: '12-A', delta: -14, note: 'Türev kazanımı 3 denemedir düşüyor', topic: 'Türev', trend: [86, 82, 76, 74, 72] },
  { name: 'Kerem Yıldız', branch: '11-C', delta: -11, note: 'Son 2 ödev teslim edilmedi', topic: 'Matematik', trend: [78, 77, 72, 69, 67] },
  { name: 'Zeynep Arslan', branch: '10-B', delta: -9, note: 'Devamsızlık 14 gün', topic: 'Matematik', trend: [71, 70, 68, 65, 64] },
  { name: 'Mert Özkan', branch: '9-A', delta: -7, note: 'Deneme neti 6 puan geriledi', topic: 'Matematik', trend: [64, 63, 61, 60, 59] },
];

/** Düşüş oranına göre risk seviyesi ve rengi. */
function riskLevel(delta: number): { label: string; color: string; dots: number } {
  if (delta <= -12) return { label: 'Kritik', color: 'var(--clay-ink)', dots: 3 };
  if (delta <= -9) return { label: 'Yüksek', color: 'var(--sand-ink)', dots: 2 };
  return { label: 'Orta', color: 'var(--ochre-ink)', dots: 1 };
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

/* ─────────────────────────── 1. Kahraman bant (çerçevesiz) ─────────────── */

/** "HH:MM" -> gün başından beri geçen dakika */
function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/**
 * Sunum saati: gerçek saat yerine ders programıyla tutarlı bir demo saati
 * işletilir, böylece ilerleme çubuğu ve geri sayım anlamlı görünür.
 */
const DEMO_CLOCK_START_MIN = 10 * 60 + 38; // 10:38

function NowCard({ ui }: { ui: Ui }) {
  const [elapsedSec, setElapsedSec] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setElapsedSec(s => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const current = LESSONS.find(l => l.state === 'now');
  const next = LESSONS.find(l => l.state === 'next');

  const nowSec = DEMO_CLOCK_START_MIN * 60 + elapsedSec;
  const hh = String(Math.floor(nowSec / 3600) % 24).padStart(2, '0');
  const mm = String(Math.floor(nowSec / 60) % 60).padStart(2, '0');
  const ss = String(nowSec % 60).padStart(2, '0');

  const startMin = current ? toMinutes(current.time) : 0;
  const endMin = current ? toMinutes(current.end) : 1;
  const nowMin = nowSec / 60;
  const progress = Math.min(1, Math.max(0, (nowMin - startMin) / (endMin - startMin)));
  const leftMin = Math.max(0, Math.ceil(endMin - nowMin));

  const nextStartMin = next ? toMinutes(next.time) : 0;
  const toNextTotalSec = Math.max(0, Math.round(nextStartMin * 60 - nowSec));
  const toNextMin = String(Math.floor(toNextTotalSec / 60)).padStart(2, '0');
  const toNextSec = String(toNextTotalSec % 60).padStart(2, '0');

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 14 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.8, ease: EASE, delay: 0.15 }}
      className="relative w-full"
    >
      {/* Cam katmanı yok: blok hero ile aynı zemin üzerinde durur. */}
      <div className="relative z-10">
        {/* Üst satır: etiket + büyük saat */}
        <div className="flex items-end justify-between gap-4">
          <span className="text-[10.5px] font-bold uppercase tracking-[0.22em] pb-1.5" style={{ color: ui.tm }}>
            Şu an
          </span>
          <div className="flex items-baseline gap-1">
            <span className="text-[34px] font-bold tabular-nums leading-none tracking-[-0.03em]" style={{ color: ui.tp }}>
              {hh}:{mm}
            </span>
            <span className="text-[16px] font-semibold tabular-nums leading-none" style={{ color: ui.tm }}>
              :{ss}
            </span>
          </div>
        </div>

        {/* Ders kuyruğu: tek gövde — üstte işleyen ders, altında sıradaki ders.
            Windows amblemindeki gibi sağa doğru kaçan perspektifle durur. */}
        <div className="mt-4 rounded-[20px] overflow-hidden" style={ui.glass}>
          {current ? (
            <div
              className="px-4 py-3.5"
              style={{ background: ui.isDark ? 'rgba(255,255,255,0.05)' : 'rgba(65,90,119,0.05)' }}
            >
              <div className="flex items-center gap-2.5">
                <span className="relative flex h-2.5 w-2.5 shrink-0">
                  <motion.span
                    className="absolute inline-flex h-full w-full rounded-full"
                    style={{ background: MINT }}
                    animate={{ scale: [1, 2.6], opacity: [0.65, 0] }}
                    transition={{ duration: 1.9, repeat: Infinity, ease: 'easeOut' }}
                  />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5" style={{ background: MINT }} />
                </span>
                <span className="text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: 'var(--sage-ink)' }}>
                  Ders devam ediyor
                </span>
                <span className="ml-auto text-[11.5px] font-semibold tabular-nums" style={{ color: ui.ts }}>
                  {leftMin} dk kaldı
                </span>
              </div>

              <div className="mt-3 flex items-baseline gap-2.5 flex-wrap">
                <span className="text-[26px] font-bold tracking-[-0.03em] leading-none" style={{ color: ui.tp }}>
                  {current.branch}
                </span>
                <span className="text-[17px] font-semibold leading-none" style={{ color: ui.ts }}>
                  {current.subject}
                </span>
              </div>

              <p className="mt-2.5 text-[14.5px] font-semibold leading-snug" style={{ color: ui.tp }}>
                {current.topic}
              </p>

              <div className="mt-3 flex items-center gap-4 text-[12.5px] font-medium" style={{ color: ui.ts }}>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={13} style={{ color: accentInk(ui) }} /> {current.room}
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Clock size={13} style={{ color: accentInk(ui) }} /> {current.time} – {current.end}
                </span>
              </div>
            </div>
          ) : null}

          {/* İki bölümü ayıran ders ilerleme çubuğu */}
          <div className="h-[3px] w-full" style={{ background: `color-mix(in srgb, ${ACCENT} 15%, transparent)` }}>
            <motion.div
              className="h-full"
              style={{ background: 'var(--c-action)' }}
              initial={{ width: 0 }}
              animate={{ width: `${progress * 100}%` }}
              transition={{ duration: 1.1, ease: EASE }}
            />
          </div>

          {next ? (
            <div
              className="px-4 py-3"
              style={{ background: ui.isDark ? 'rgba(255,255,255,0.028)' : 'rgba(13,27,42,0.028)' }}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <motion.span
                      animate={{ y: [2, -2, 2] }}
                      transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                      className="inline-flex"
                    >
                      <ChevronUp size={13} style={{ color: ui.tm }} />
                    </motion.span>
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: ui.tm }}>
                      Sırada
                    </span>
                  </div>
                  <p className="text-[14px] font-bold truncate mt-1.5" style={{ color: ui.ts }}>
                    {next.branch} · {next.topic}
                  </p>
                  <p className="text-[11.5px] truncate tabular-nums" style={{ color: ui.tm }}>
                    {next.time} · {next.room}
                  </p>
                </div>

                <div className="shrink-0 text-right">
                  <p className="text-[22px] font-bold tabular-nums leading-none tracking-[-0.02em]" style={{ color: ui.ts }}>
                    {toNextMin}:{toNextSec}
                  </p>
                  <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] mt-1.5" style={{ color: ui.tm }}>
                    Başlamasına
                  </p>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </motion.div>
  );
}

function Hero({ ui }: { ui: Ui }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
  }, []);

  const dateLabel = now ? now.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' }) : '';
  const greeting = now ? (now.getHours() < 12 ? 'Günaydın' : now.getHours() < 18 ? 'İyi günler' : 'İyi akşamlar') : 'Merhaba';

  return (
    <div className="relative py-7 sm:py-8">
      {/* Alttaki kart ızgarasıyla aynı sütun yapısı: sağdaki blok tam hizalanır */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-center">
        <div className="xl:col-span-2 min-w-0 px-5 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="flex items-center gap-2.5 mb-3"
          >
            <OltviaEmblem size={18} isDark={ui.isDark} />
            <span className="text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: ui.tm }}>
              Öğretmen
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE, delay: 0.06 }}
            className="text-[36px] sm:text-[46px] font-bold tracking-[-0.035em] leading-[1.04]"
            style={{ color: ui.tp }}
          >
            {greeting}, {TEACHER.firstName} Hoca
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE, delay: 0.12 }}
            className="mt-3 text-[15px] leading-relaxed max-w-[62ch]"
            style={{ color: ui.ts }}
          >
            Bugün <strong style={{ color: ui.tp }}>5 dersin</strong> var,{' '}
            <strong style={{ color: ui.tp }}>23 ödev</strong> değerlendirmeni bekliyor. 12-A&apos;da türev kazanımı
            kritik seviyede.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE, delay: 0.18 }}
            className="mt-5 flex flex-wrap items-center gap-2.5"
          >
            <Chip ui={ui} tone="green">● {TEACHER.title}</Chip>
            <Chip ui={ui}>{TEACHER.school}</Chip>
            <Chip ui={ui}>{dateLabel}</Chip>
          </motion.div>
        </div>

        <NowCard ui={ui} />
      </div>
    </div>
  );
}

/* ─────────────────────────── 2. Bugünün ders akışı ─────────────────────── */

/* Yol haritası geometrisi: gün, soldan sağa akan dalgalı bir güzergâh olarak çizilir. */
const ROAD = {
  x0: 36,
  x1: 964,
  cy: 150,
  amp: 38,
  stops: [110, 305, 500, 695, 890],
  viewBox: '0 44 1000 250',
};

function roadY(x: number): number {
  const span = ROAD.stops[ROAD.stops.length - 1] - ROAD.stops[0];
  return ROAD.cy - ROAD.amp * Math.sin(((x - ROAD.stops[0]) / span) * 2 * Math.PI);
}

/**
 * Sayfa kaydırıldıkça güzergâhın ne kadarının geçildiğini veren oran.
 * Kart görüntü alanından geçerken 0'dan 1'e yükselir.
 */
function useScrollRouteProgress(ref: React.RefObject<HTMLElement>) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let scroller: HTMLElement | null = el.parentElement;
    while (scroller) {
      const oy = getComputedStyle(scroller).overflowY;
      if (oy === 'auto' || oy === 'scroll') break;
      scroller = scroller.parentElement;
    }

    let raf = 0;
    const measure = () => {
      raf = 0;
      const rect = el.getBoundingClientRect();
      const viewH = scroller ? scroller.clientHeight : window.innerHeight;
      const top = scroller ? rect.top - scroller.getBoundingClientRect().top : rect.top;
      const raw = (viewH - top) / (viewH + rect.height);
      setProgress(Math.min(1, Math.max(0, raw)));
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };

    measure();
    const target: HTMLElement | Window = scroller ?? window;
    target.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      target.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ref]);

  return progress;
}

function TodayTimeline({ ui }: { ui: Ui }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const [length, setLength] = useState(0);
  const [marker, setMarker] = useState({ x: ROAD.x0, y: roadY(ROAD.x0) });

  const progress = useScrollRouteProgress(wrapRef);

  const roadPath = useMemo(() => {
    let d = `M ${ROAD.x0} ${roadY(ROAD.x0).toFixed(2)}`;
    for (let x = ROAD.x0 + 4; x <= ROAD.x1; x += 4) d += ` L ${x} ${roadY(x).toFixed(2)}`;
    return d;
  }, []);

  const nowIdx = Math.max(0, LESSONS.findIndex(l => l.state === 'now'));

  // Güzergâh başından mevcut derse kadar olan uzunluk: imleç buradan ileri gitmez.
  const [limit, setLimit] = useState(0);

  useEffect(() => {
    const path = pathRef.current;
    if (!path) return;
    const total = path.getTotalLength();
    setLength(total);

    // Mevcut durağın x koordinatına denk gelen yay uzunluğu ikili aramayla bulunur
    const targetX = ROAD.stops[nowIdx];
    let lo = 0;
    let hi = total;
    for (let i = 0; i < 24; i += 1) {
      const mid = (lo + hi) / 2;
      if (path.getPointAtLength(mid).x < targetX) lo = mid;
      else hi = mid;
    }
    setLimit((lo + hi) / 2);
  }, [roadPath, nowIdx]);

  useEffect(() => {
    const path = pathRef.current;
    if (!path || !limit) return;
    const pt = path.getPointAtLength(progress * limit);
    setMarker({ x: pt.x, y: pt.y });
  }, [progress, limit]);

  const doneCount = LESSONS.filter(l => l.state === 'done').length;

  return (
    <GlassCard ui={ui}>
      <CardHead
        ui={ui}
        icon={CalendarDays}
        title="Günün Yolculuğu"
        sub={`${LESSONS.length} durak · ${doneCount} tamamlandı`}
        tint={accentInk(ui)}
        action={
          <button
            onClick={() => goTab('ders-programi')}
            className="inline-flex items-center gap-1 text-[12px] font-semibold hover:opacity-70 transition-opacity"
            style={{ color: accentInk(ui) }}
          >
            Tüm program <ChevronRight size={14} />
          </button>
        }
      />

      <div ref={wrapRef} className="px-3 pb-5 flex items-center">
        <svg viewBox={ROAD.viewBox} className="w-full h-auto overflow-visible">
          <defs>
          </defs>

          {/* Güzergâhın zemini */}
          <path
            ref={pathRef}
            d={roadPath}
            fill="none"
            stroke={ui.isDark ? 'rgba(255,255,255,0.07)' : 'rgba(13,27,42,0.05)'}
            strokeWidth={13}
            strokeLinecap="round"
          />

          {/* Henüz geçilmemiş bölüm: noktalı yol */}
          <path
            d={roadPath}
            fill="none"
            stroke={ui.isDark ? 'rgba(255,255,255,0.20)' : 'rgba(13,27,42,0.20)'}
            strokeWidth={3}
            strokeLinecap="round"
            strokeDasharray="1 11"
          />

          {/* Geçilen bölüm: kaydırmayla dolan gradyan şerit */}
          {limit > 0 ? (
            <path
              d={roadPath}
              fill="none"
              stroke={ACCENT}
              strokeWidth={4}
              strokeLinecap="round"
              strokeDasharray={`${limit * progress} ${length}`}
            />
          ) : null}

          {/* Varış noktası: bayrak */}
          <g transform={`translate(${ROAD.x1 - 2}, ${roadY(ROAD.x1)})`}>
            <line x1="0" y1="2" x2="0" y2="-26" stroke={ui.tm} strokeWidth="2" strokeLinecap="round" />
            <path d="M 0 -26 L 20 -20 L 0 -14 Z" fill={CORAL} />
            <circle cx="0" cy="3" r="3" fill={ui.tm} />
          </g>

          {LESSONS.map((l, i) => {
            const cx = ROAD.stops[i];
            const cy = roadY(cx);
            const isNow = l.state === 'now';
            const isDone = l.state === 'done';
            const tint = isNow ? ACCENT : isDone ? MINT : ui.isDark ? 'rgba(255,255,255,0.30)' : 'rgba(13,27,42,0.26)';

            const above = i % 2 === 0;
            const boxH = 62;
            const boxW = 188;
            const boxY = above ? cy - 26 - boxH : cy + 26;
            const boxX = cx - boxW / 2;
            const dim = hovered !== null && hovered !== i;

            return (
              <g
                key={l.slot}
                opacity={dim ? 0.4 : 1}
                style={{ transition: 'opacity 0.25s', cursor: 'pointer' }}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
              >
                <motion.line
                  x1={cx}
                  y1={above ? cy - 13 : cy + 13}
                  x2={cx}
                  y2={above ? boxY + boxH : boxY}
                  stroke={tint}
                  strokeWidth={1.5}
                  strokeDasharray="2 3"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.4, delay: 0.5 + i * 0.1 }}
                />

                <motion.g
                  initial={{ opacity: 0, y: above ? 12 : -12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, ease: EASE, delay: 0.5 + i * 0.1 }}
                >
                  <rect
                    x={boxX}
                    y={boxY}
                    width={boxW}
                    height={boxH}
                    rx={16}
                    fill={
                      isNow
                        ? ui.isDark
                          ? 'rgba(65,90,119,0.22)'
                          : 'rgba(65,90,119,0.10)'
                        : ui.isDark
                        ? 'rgba(255,255,255,0.045)'
                        : 'rgba(255,255,255,0.78)'
                    }
                    stroke={isNow ? `color-mix(in srgb, ${ACCENT} 40%, transparent)` : ui.line}
                    strokeWidth={1}
                  />
                  <text x={boxX + 16} y={boxY + 23} fontSize={15} fontWeight={700} fill={isNow ? accentInk(ui) : ui.tp}>
                    {l.time}
                  </text>
                  <text x={boxX + 62} y={boxY + 23} fontSize={11} fill={ui.tm}>
                    – {l.end}
                  </text>
                  <text x={boxX + 16} y={boxY + 41} fontSize={12.5} fontWeight={700} fill={ui.tp}>
                    {l.branch} · {l.subject}
                  </text>
                  <text x={boxX + 16} y={boxY + 55} fontSize={10.5} fill={ui.tm}>
                    {l.topic.length > 26 ? `${l.topic.slice(0, 25)}…` : l.topic} · {l.room}
                  </text>
                </motion.g>

                {isNow ? (
                  <>
                    <circle cx={cx} cy={cy} r={13} fill={ACCENT} />
                    <circle cx={cx} cy={cy} r={5} fill="#FFFFFF" />
                  </>
                ) : isDone ? (
                  <>
                    <circle cx={cx} cy={cy} r={12} fill={MINT} />
                    <path
                      d={`M ${cx - 5} ${cy} l 3.5 3.5 L ${cx + 5.5} ${cy - 4.5}`}
                      fill="none"
                      stroke={ui.isDark ? '#0D1B2A' : '#FFFFFF'}
                      strokeWidth={2.2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </>
                ) : (
                  <>
                    <circle cx={cx} cy={cy} r={11} fill={ui.isDark ? '#0D1B2A' : '#FFFFFF'} stroke={tint} strokeWidth={2} />
                    <circle cx={cx} cy={cy} r={3} fill={tint} />
                  </>
                )}
              </g>
            );
          })}

          {/* Yolda ilerleyen OLTVIA amblemi — konumu sayfa kaydırmasıyla belirlenir */}
          <g transform={`translate(${marker.x}, ${marker.y})`} style={{ pointerEvents: 'none' }}>
            <circle r="19" fill={ACCENT} opacity="0.18" />
            <circle
              r="15"
              fill={ui.isDark ? '#0D1B2A' : '#FFFFFF'}
              stroke={ACCENT}
              strokeWidth="2"
            />
            <g transform="translate(-10.5, -10.5) scale(0.21)">
              <path d="M 78 28 A 36 36 0 1 0 78 72" stroke={ui.isDark ? '#FFFFFF' : '#0D1B2A'} strokeWidth="15" fill="none" />
              <circle cx="78" cy="28" r="8.5" fill={ACCENT} />
              <circle cx="78" cy="72" r="8.5" fill={CORAL} />
              <circle cx="45" cy="40" r="10" fill={ui.isDark ? '#FFFFFF' : '#0D1B2A'} />
              <path d="M 25 68 A 20 20 0 0 1 65 68 Z" fill={ui.isDark ? '#FFFFFF' : '#0D1B2A'} />
            </g>
          </g>
        </svg>
      </div>
    </GlassCard>
  );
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
  kind,
  icon: Icon,
  show,
  baseDelay,
}: {
  ui: Ui;
  label: string;
  rows: { topic: string; rate: number }[];
  color: string;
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
              className="relative flex items-center gap-3 pl-4 pr-3 py-2.5 rounded-[16px] overflow-hidden"
              style={{
                background: ui.isDark ? 'rgba(255,255,255,0.035)' : 'rgba(255,255,255,0.55)',
                border: `1px solid ${ui.line}`,
              }}
              initial={{ opacity: 0, x: -10 }}
              animate={show ? { opacity: 1, x: 0 } : { opacity: 0, x: -10 }}
              transition={{ duration: 0.4, ease: EASE, delay }}
              whileHover={{ x: 3 }}
            >
              {/* Sol kenardaki renk şeridi */}
              <motion.span
                className="absolute left-0 top-0 bottom-0 w-[3px] rounded-r-full"
                style={{ background: color }}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: show ? 1 : 0 }}
                transition={{ duration: 0.4, ease: EASE, delay }}
              />

              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                style={{ background: `color-mix(in srgb, ${color} 11%, transparent)`, border: `1px solid color-mix(in srgb, ${color} 19%, transparent)` }}
              >
                <Icon size={13} style={{ color }} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-semibold truncate" style={{ color: ui.tp }}>
                  {r.topic}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <div className="flex items-center gap-[3px]">
                    {[0, 1, 2].map(d => (
                      <motion.span
                        key={d}
                        className="h-[3px] w-3.5 rounded-full"
                        style={{ background: d < level.dots ? color : ui.soft }}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: show ? 1 : 0 }}
                        transition={{ duration: 0.3, ease: EASE, delay: delay + 0.15 + d * 0.07 }}
                      />
                    ))}
                  </div>
                  <span className="text-[9.5px] font-bold uppercase tracking-[0.12em]" style={{ color }}>
                    {level.label}
                  </span>
                </div>
              </div>

              <span className="text-[14px] font-bold tabular-nums shrink-0" style={{ color }}>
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
                background: isFirst ? `color-mix(in srgb, ${CORAL} 5%, transparent)` : 'transparent',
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

                <div className="mt-1.5 h-[2px] rounded-full" style={{ background: ui.soft }}>
                  <motion.div
                    className="h-full rounded-full"
                    style={{ background: isFirst ? CORAL : `color-mix(in srgb, ${ACCENT} 60%, transparent)` }}
                    initial={{ width: 0 }}
                    animate={{ width: inView ? `${pct}%` : 0 }}
                    transition={{ duration: 0.85, ease: EASE, delay: barDelay }}
                  />
                </div>
              </div>

              <div className="shrink-0 text-right pr-1">
                <span
                  className="leading-none tabular-nums"
                  style={{ fontFamily: SERIF, fontSize: isFirst ? 22 : 20, color: ui.tp }}
                >
                  <Counter to={c.net} decimals={2} duration={1100} start={inView} />
                </span>
                <span className="text-[10.5px] ml-1" style={{ color: ui.tm }}>
                  / {MATH_MAX}
                </span>
                <p className="text-[10px] font-semibold tabular-nums mt-0.5" style={{ color: 'var(--sage-ink)' }}>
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
                background: isFirst ? `color-mix(in srgb, ${CORAL} 5%, transparent)` : 'transparent',
              }}
            >
              {isFirst && inView ? <FirstPlaceSweep color={CORAL} /> : null}

              <RankNumber rank={i + 1} isFirst={isFirst} ui={ui} />

              <div
                className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-[11px] font-bold"
                style={{
                  background: isFirst ? CORAL : ui.soft,
                  color: isFirst ? '#0D1B2A' : ui.ts,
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
                    className="text-[10px] px-1.5 py-0.5 rounded-md shrink-0"
                    style={{ color: ui.tm, background: ui.soft }}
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
                  className="leading-none tabular-nums"
                  style={{ fontFamily: SERIF, fontSize: isFirst ? 22 : 20, color: ui.tp }}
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
          color={CORAL}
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


/* ─────────────────────────── 4. OLTVIA Asistan ─────────────────────────── */

const AI_LINE =
  '12-A sınıfında türev kazanımında başarı %38. Bu 3 denemedir düşüyor. Sınıfa özel 12 soruluk tekrar testi hazırladım.';

/** Mesajlaşma uygulamalarındaki "yazıyor" göstergesi. */
function TypingDots({ color }: { color: string }) {
  return (
    <span className="inline-flex items-center gap-[5px]">
      {[0, 1, 2].map(i => (
        <motion.span
          key={i}
          className="block w-[7px] h-[7px] rounded-full"
          style={{ background: color }}
          animate={{ y: [0, -5, 0], opacity: [0.45, 1, 0.45] }}
          transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut', delay: i * 0.16 }}
        />
      ))}
    </span>
  );
}

function AiCard({ ui }: { ui: Ui }) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<'typing' | 'message'>(reduce ? 'message' : 'typing');

  useEffect(() => {
    if (reduce) return;
    const t = setTimeout(() => setPhase('message'), 2200);
    return () => clearTimeout(t);
  }, [reduce]);

  return (
    <div className="relative rounded-[26px] overflow-hidden h-full flex flex-col" style={ui.glass}>
      <div className="px-6 py-6 flex-1 flex flex-col justify-center">
        <div>
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
              style={{ background: ui.soft, border: `1px solid ${ui.line}` }}
            >
              <OltviaEmblem size={22} isDark={ui.isDark} />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <OltviaWordmark isDark={ui.isDark} />
                <span className="text-[15px] font-bold tracking-tight" style={{ color: ui.tp }}>
                  Asistan
                </span>
              </div>
              <p className="text-[11px] mt-0.5" style={{ color: phase === 'typing' ? accentInk(ui) : ui.tm }}>
                {phase === 'typing' ? 'yazıyor…' : 'Sınıf verilerini az önce analiz etti'}
              </p>
            </div>
          </div>

          <div className="mt-4 min-h-[132px]">
            <AnimatePresence mode="wait">
              {phase === 'typing' ? (
                <motion.div
                  key="typing"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3, ease: EASE }}
                  className="inline-flex items-center rounded-[18px] rounded-tl-md px-4 py-3.5"
                  style={{
                    background: ui.isDark ? 'rgba(255,255,255,0.055)' : 'rgba(65,90,119,0.07)',
                    border: `1px solid ${ui.line}`,
                  }}
                >
                  <TypingDots color={accentInk(ui)} />
                </motion.div>
              ) : (
                <motion.div
                  key="message"
                  initial={{ opacity: 0, y: 12, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.5, ease: EASE }}
                >
                  <div
                    className="rounded-[18px] rounded-tl-md px-4 py-3.5"
                    style={{
                      background: ui.isDark ? 'rgba(255,255,255,0.045)' : 'rgba(65,90,119,0.055)',
                      border: `1px solid ${ui.line}`,
                    }}
                  >
                    <p className="text-[13.5px] leading-[1.65]" style={{ color: ui.ts }}>
                      {AI_LINE}
                    </p>
                  </div>

                  <motion.div
                    className="mt-4 flex flex-wrap gap-2.5"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, ease: EASE, delay: 0.35 }}
                  >
                    <motion.button
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => openTool('intervention', { branch: '12-A', topic: 'Türev', kind: 'test' })}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[12.5px] font-semibold text-white"
                      style={{ background: 'var(--c-action)' }}
                    >
                      Tekrar testini gönder <ArrowRight size={14} />
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => openTool('assistant', CLASS_DERIVATIVE_CONTEXT)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[12.5px] font-semibold"
                      style={{ color: ui.tp, background: ui.soft, border: `1px solid ${ui.line}` }}
                    >
                      OLTVAI ile İncele
                    </motion.button>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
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
          <stop offset="0%" stopColor={color} stopOpacity="0.32" />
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
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.9, ease: EASE, delay }}
      />
      <motion.circle
        cx={last[0]}
        cy={last[1]}
        r={2.8}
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
  return (
    <GlassCard ui={ui} className="h-full flex flex-col">
      <CardHead
        ui={ui}
        icon={AlertTriangle}
        title="Risk Altındaki Öğrenciler"
        sub="4 öğrenci erken uyarı veriyor"
        tint={CORAL}
        action={
          <button
            onClick={() => goTab('rehberlik-pdr')}
            className="inline-flex items-center gap-1 text-[12px] font-semibold hover:opacity-70 transition-opacity"
            style={{ color: 'var(--sand-ink)' }}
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
              className="group relative pl-5 pr-3 py-3 rounded-[18px] overflow-hidden"
              style={{
                background: ui.isDark ? 'rgba(255,255,255,0.035)' : 'rgba(255,255,255,0.55)',
                border: `1px solid ${ui.line}`,
              }}
            >
              {/* Sol kenardaki risk şeridi */}
              <motion.span
                className="absolute left-0 top-0 bottom-0 w-[3px] rounded-r-full"
                style={{ background: level.color }}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ duration: 0.5, ease: EASE, delay: 0.08 + i * 0.08 }}
              />

              <div className="flex items-center gap-3">
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-[12px] font-bold text-white dark:text-[#0D1B2A]"
                style={{ background: level.color }}
              >
                {r.name.split(' ').map(n => n[0]).join('')}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-[13px] font-semibold truncate" style={{ color: ui.tp }}>
                    {r.name}
                  </p>
                  <span className="text-[10.5px] px-1.5 py-0.5 rounded-md shrink-0" style={{ color: ui.tm, background: ui.soft }}>
                    {r.branch}
                  </span>
                </div>
                <p className="text-[11.5px] truncate mt-0.5" style={{ color: ui.tm }}>
                  {r.note}
                </p>
                {/* Risk seviyesi göstergesi */}
                <div className="flex items-center gap-1.5 mt-1.5">
                  <div className="flex items-center gap-[3px]">
                    {[0, 1, 2].map(d => (
                      <motion.span
                        key={d}
                        className="h-[3px] w-4 rounded-full"
                        style={{ background: d < level.dots ? level.color : ui.soft }}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: 0.35, ease: EASE, delay: delay + d * 0.08 }}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.12em]" style={{ color: level.color }}>
                    {level.label}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <FallChart points={r.trend} color={level.color} delay={delay} />
                <p className="inline-flex items-center gap-0.5 text-[15px] font-bold tabular-nums leading-none" style={{ color: level.color }}>
                  <TrendingDown size={13} />−<Counter to={Math.abs(r.delta)} duration={1000} suffix="%" />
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


/* ─────────────────────────── Ana sayfa bileşimi ────────────────────────── */

function TeacherHome({ ui }: { ui: Ui }) {
  return (
    <div className="space-y-6">
      <Hero ui={ui} />

      {/* Izgara: her satırdaki kartlar aynı yükseklikte başlayıp biter */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2">
          <TodayTimeline ui={ui} />
        </div>
        <AiCard ui={ui} />

        <div className="xl:col-span-2">
          <ExamRankings ui={ui} />
        </div>
        <RiskList ui={ui} />

        <div className="xl:col-span-3">
          <WeeklyAgenda ui={ui} />
        </div>
      </div>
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
      ts: isDark ? 'rgba(244,241,222,0.74)' : 'rgba(13,27,42,0.76)',
      tm: isDark ? 'rgba(244,241,222,0.62)' : 'rgba(13,27,42,0.68)',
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
        data-oltvia-title-inset={activeTab === 'ana-sayfa' || (activeTab !== 'mesajlar' && !TAB_LABELS[activeTab]) ? 24 : 0}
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
