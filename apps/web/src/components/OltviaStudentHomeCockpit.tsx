"use client";
import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  CheckSquare,
} from 'lucide-react';
import OltviaDailyRoadmap from './OltviaDailyRoadmap';
import { openTool } from '@/lib/panelTools';
import OltviaAiChatCard from './OltviaAiChatCard';
import { authFetch, authFetchJson } from '@/lib/authFetch';

/**
 * YKS Kokpit — Öğrenci Ana Sayfası
 * ──────────────────────────────────────────────────────────────────────────────
 * 1. Çerçevesiz Üst Sahne : Sol YKS 2027 geri sayım + Sağ geniş TYT/AYT & Hedef grafiği
 *    (hover'da son deneme, TYT neti, AYT neti ve hedefler anlık Liquid Glass kartta görünür).
 * 2. Orta Sahne           : Çerçevesiz Günlük İlerleme Yol Haritası (OltviaDailyRoadmap).
 * 3. Alt 2 Kart           : Bugünün Programı · Kritik Ödevler (simetrik 2 sütun).
 * 4. Alt İnce Şerit       : Duyuru + Günün Menüsü.
 */

interface CockpitUi {
  isDark: boolean;
  glass: React.CSSProperties;
  tp: string;
  ts: string;
  tm: string;
  line: string;
  soft: string;
}

const CORAL = 'var(--c-sand)';
const VIOLET = 'var(--c-steel)';
const VIOLET_LIGHT = 'var(--c-steel-soft)';
const EMERALD = 'var(--c-sage)';
const AMBER = 'var(--c-ochre)';

const YKS_DATE = new Date(2027, 5, 19); // 19 Haziran 2027
/** Grafikte gösterilen en fazla deneme sayısı. */
const MAX_TRIALS = 6;

interface ExamOverview {
  target_major: string | null;
  tyt_target: number | null;
  ayt_target: number | null;
  tyt: Array<{ name: string; exam_date: string; net: number }>;
  ayt: Array<{ name: string; exam_date: string; net: number }>;
}

interface TrialPoint {
  full: string;
  date: string;
  tyt: number | null;
  ayt: number | null;
}

/** Aynı sıradaki TYT ve AYT denemelerini tek noktada eşler (1. TYT ile 1. AYT gibi). */
function pairTrials(o: ExamOverview): TrialPoint[] {
  const fmt = (iso: string) =>
    new Date(`${iso}T00:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  return Array.from({ length: Math.max(o.tyt.length, o.ayt.length) }, (_, i) => {
    const t = o.tyt[i];
    const a = o.ayt[i];
    return {
      full: `Deneme ${i + 1}`,
      date: Array.from(new Set([t, a].filter(Boolean).map((e) => fmt(e.exam_date)))).join(' · '),
      tyt: t ? t.net : null,
      ayt: a ? a.net : null,
    };
  }).slice(-MAX_TRIALS);
}

const formatNet = (v: number | null | undefined) => (v == null ? '—' : v.toFixed(2));

interface CockpitLessonRow {
  id: string;
  slot: number;
  time: string;
  title: string;
  meta: string;
  badge: string;
  tone: 'emerald' | 'violet' | 'coral' | 'amber';
}

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8001';

const FALLBACK_TODAY_LESSONS: CockpitLessonRow[] = [
  { id: 'f1', slot: 1, time: '09:00 – 09:45', title: 'Fizik', meta: 'D-204 · Dalga Mekaniği', badge: '1. Ders', tone: 'emerald' },
  { id: 'f2', slot: 2, time: '10:00 – 10:45', title: 'İleri Matematik', meta: 'D-112 · İntegral', badge: '2. Ders', tone: 'violet' },
  { id: 'f3', slot: 3, time: '11:00 – 11:45', title: 'Kimya', meta: 'Lab-2 · Asit-Baz Dengesi', badge: '3. Ders', tone: 'violet' },
  { id: 'f4', slot: 4, time: '12:00 – 12:45', title: 'Biyoloji', meta: 'D-108 · Fotosentez', badge: '4. Ders', tone: 'violet' },
  { id: 'f5', slot: 5, time: '13:30 – 14:15', title: 'Türk Dili ve Edebiyatı', meta: 'D-201 · Paragraf', badge: '5. Ders', tone: 'violet' },
];

const TR_DAYS_FULL = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const TR_DAYS_SHORT = ['PAZ', 'PZT', 'SAL', 'ÇAR', 'PER', 'CUM', 'CMT'];

const URGENT_TASKS = [
  { title: 'Dalga Mekaniği Soru Seti', course: 'Fizik', due: 'Yarın', tone: 'coral' as const },
  { title: 'Asit-Baz Çalışma Föyü', course: 'Kimya', due: '2 gün', tone: 'amber' as const },
];

/** Catmull-Rom → Cubic Bezier yumuşak eğri üretici */
function buildSmoothPath(pts: Array<{ x: number; y: number }>): string {
  if (pts.length < 2) return '';
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

function goTo(tab: string) {
  window.dispatchEvent(new CustomEvent('oltvia_switch_tab', { detail: { tab } }));
}

function IconChip({ ui, color, children }: { ui: CockpitUi; color: string; children: React.ReactNode }) {
  return (
    <div
      className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
      style={{
        color,
        background: ui.isDark
          ? `linear-gradient(145deg, color-mix(in srgb, ${color} 17%, transparent) 0%, rgba(255,255,255,0.03) 100%)`
          : `linear-gradient(145deg, color-mix(in srgb, ${color} 12%, transparent) 0%, rgba(255,255,255,0.8) 100%)`,
        border: `1px solid color-mix(in srgb, ${color} 28%, transparent)`,
        boxShadow: ui.isDark ? 'inset 0 1px 0 rgba(255,255,255,0.14)' : 'inset 0 1px 0 #fff',
      }}
    >
      {children}
    </div>
  );
}

function StatusBadge({
  ui,
  tone,
  children,
}: {
  ui: CockpitUi;
  tone: 'coral' | 'amber' | 'emerald' | 'violet';
  children: React.ReactNode;
}) {
  const color = { coral: CORAL, amber: AMBER, emerald: EMERALD, violet: VIOLET }[tone];
  return (
    <span
      className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-[10.5px] font-semibold tabular-nums shrink-0"
      style={{
        color: ui.isDark
          ? color
          : tone === 'amber'
          ? '#8D4331'
          : tone === 'emerald'
          ? '#435647'
          : tone === 'coral'
          ? '#9A4A36'
          : '#2F445C',
        background: `color-mix(in srgb, ${color} 10%, transparent)`,
        border: `1px solid color-mix(in srgb, ${color} 28%, transparent)`,
      }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}` }} />
      {children}
    </span>
  );
}

function CardHeader({
  ui,
  icon,
  color,
  title,
  sub,
  to,
}: {
  ui: CockpitUi;
  icon: React.ReactNode;
  color: string;
  title: string;
  sub: string;
  to: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 mb-5">
      <div className="flex items-center gap-3 min-w-0">
        <IconChip ui={ui} color={color}>
          {icon}
        </IconChip>
        <div className="min-w-0">
          <h3 className="text-[14px] font-bold tracking-tight truncate" style={{ color: ui.tp }}>
            {title}
          </h3>
          <p className="text-[11px] font-medium truncate" style={{ color: ui.ts }}>
            {sub}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => goTo(to)}
        aria-label={`${title} sayfasını aç`}
        className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-transform duration-200 hover:scale-105 active:scale-95"
        style={{
          color: ui.ts,
          background: ui.soft,
          border: `1px solid ${ui.line}`,
        }}
      >
        <ArrowUpRight size={14} strokeWidth={2.2} />
      </button>
    </div>
  );
}

const rise = (i: number) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, delay: 0.06 * i, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
});

export default function OltviaStudentHomeCockpit({ ui }: { ui: CockpitUi }) {
  const [daysLeft, setDaysLeft] = useState<number | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [todayMeta, setTodayMeta] = useState({ short: 'CMT', full: 'Cumartesi', isWeekend: true });
  const [overview, setOverview] = useState<ExamOverview | null>(null);
  const [overviewFailed, setOverviewFailed] = useState(false);
  const [todayLessons, setTodayLessons] = useState<CockpitLessonRow[]>(FALLBACK_TODAY_LESSONS);

  useEffect(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    setDaysLeft(Math.max(0, Math.round((YKS_DATE.getTime() - startOfToday.getTime()) / 86_400_000)));
    const dow = now.getDay();
    const todayDayNum = dow === 0 ? 7 : dow;
    setTodayMeta({
      short: TR_DAYS_SHORT[dow] ?? 'CMT',
      full: TR_DAYS_FULL[dow] ?? 'Cumartesi',
      isWeekend: dow === 0 || dow === 6,
    });

    let cancelled = false;
    authFetchJson<ExamOverview>('/api/v1/student/exams/overview').then((data) => {
      if (cancelled) return;
      if (data) setOverview(data);
      else setOverviewFailed(true);
    });
    (async () => {
      try {
        const schoolCode =
          (typeof window !== 'undefined' && localStorage.getItem('oltvia_active_school_code')) || 'IST-101';
        const res = await authFetch(
          `${BACKEND_URL}/api/v1/student/timetable?school_code=${encodeURIComponent(schoolCode)}`
        );
        if (!res.ok || cancelled) return;
        const data = await res.json();
        const slots: Array<{ slot_number: number; start_time: string; end_time: string; label?: string }> =
          Array.isArray(data?.time_slots) ? data.time_slots : [];
        const slotMap = new Map(slots.map((s) => [s.slot_number, s]));
        const rawSchedule: Array<{
          id: string;
          day_of_week: number;
          slot_number: number;
          subject_name: string;
          teacher_name?: string;
          classroom?: string;
          lesson_type?: string;
        }> = Array.isArray(data?.schedule) ? data.schedule : [];

        const dayEntries = rawSchedule
          .filter((entry) => entry.day_of_week === todayDayNum)
          .sort((a, b) => (a.slot_number || 0) - (b.slot_number || 0));

        if (!cancelled && dayEntries.length > 0) {
          const nowMin = now.getHours() * 60 + now.getMinutes();
          const toMin = (hhmm?: string) => {
            if (!hhmm || !hhmm.includes(':')) return -1;
            const [h, m] = hhmm.split(':').map(Number);
            return h * 60 + m;
          };
          let foundNext = false;
          const mapped: CockpitLessonRow[] = dayEntries.map((entry) => {
            const slot = slotMap.get(entry.slot_number);
            const startMin = toMin(slot?.start_time);
            const endMin = toMin(slot?.end_time);
            const isNow = startMin >= 0 && endMin >= 0 && nowMin >= startMin && nowMin <= endMin;
            let isNext = false;
            if (!isNow && !foundNext && startMin > nowMin) {
              isNext = true;
              foundNext = true;
            }
            const metaParts = [entry.classroom, entry.teacher_name].filter(Boolean);
            return {
              id: entry.id || `${entry.day_of_week}_${entry.slot_number}`,
              slot: entry.slot_number,
              time: slot ? `${slot.start_time} – ${slot.end_time}` : `${entry.slot_number}. Ders`,
              title: entry.subject_name,
              meta: metaParts.join(' · ') || 'Derslik',
              badge: isNow ? 'Şimdi' : isNext ? 'Sıradaki' : `${entry.slot_number}. Ders`,
              tone: isNow ? 'emerald' : isNext ? 'coral' : 'violet',
            };
          });
          setTodayLessons(mapped);
        }
      } catch {
        // Fallback ders programı korunur
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const surface: React.CSSProperties = { ...ui.glass, borderRadius: 28 };
  const innerRow: React.CSSProperties = {
    background: ui.isDark ? 'rgba(255,255,255,0.035)' : 'rgba(13,27,42,0.035)',
    border: `1px solid ${ui.line}`,
  };

  // Grafik geometrisi (tam genişlik, sıfır yatay kayma — başlık ve tablo sol/sağ kenarları hizalı)
  const W = 680;
  const H = 186;
  const padL = 26;
  const padR = 16;
  const padT = 14;
  const padB = 24;
  const tytTarget = overview?.tyt_target ?? null;
  const aytTarget = overview?.ayt_target ?? null;
  const trials = overview ? pairTrials(overview) : [];
  const allValues = [...trials.flatMap((d) => [d.tyt, d.ayt]), tytTarget, aytTarget].filter(
    (v): v is number => v !== null
  );
  // Ölçek öğrencinin kendi netlerine göre açılır; düşük netler grafiğin dışında kalmaz
  const minV = allValues.length ? Math.max(0, Math.floor((Math.min(...allValues) - 8) / 10) * 10) : 0;
  const maxV = allValues.length ? Math.min(120, Math.ceil((Math.max(...allValues) + 5) / 10) * 10) : 120;
  const ticks = [0.94, 0.66, 0.38, 0.1].map((r) => Math.round((minV + (maxV - minV) * r) / 5) * 5);
  const baselineY = H - padB;
  const mapX = (i: number) => padL + (trials.length > 1 ? i / (trials.length - 1) : 0.5) * (W - padL - padR);
  const mapY = (v: number) => padT + ((maxV - v) / (maxV - minV)) * (baselineY - padT);

  const toPts = (pick: (d: TrialPoint) => number | null) =>
    trials.flatMap((d, i) => {
      const v = pick(d);
      return v === null ? [] : [{ x: mapX(i), y: mapY(v) }];
    });
  const tytPts = toPts((d) => d.tyt);
  const tytPath = buildSmoothPath(tytPts);
  const aytPath = buildSmoothPath(toPts((d) => d.ayt));
  const tytAreaPath = tytPath
    ? `${tytPath} L ${tytPts[tytPts.length - 1].x.toFixed(1)} ${baselineY} L ${tytPts[0].x.toFixed(1)} ${baselineY} Z`
    : '';
  const targetPath = (v: number | null) =>
    v === null || trials.length === 0 ? '' : `M ${padL} ${mapY(v).toFixed(1)} L ${W - padR} ${mapY(v).toFixed(1)}`;

  const lastTyt = overview?.tyt[overview.tyt.length - 1]?.net;
  const lastAyt = overview?.ayt[overview.ayt.length - 1]?.net;
  const activeIdx = hoveredIdx ?? trials.length - 1;
  const activeTrial = trials[activeIdx];
  const tytLineColor = ui.isDark ? '#F4F1DE' : '#0D1B2A';
  const aytLineColor = ui.isDark ? VIOLET_LIGHT : 'var(--c-steel)';

  return (
    <div className="space-y-6 pb-4">
      {/* ── 1. BİRLEŞİK LİQUİD GLASS HERO: Sol YKS Geri Sayım + Sağ TYT/AYT Grafiği (Eşit Hizalı) ── */}
      <motion.section
        {...rise(0)}
        className="relative overflow-hidden p-6 sm:p-7"
        style={surface}
      >
        <div className="grid grid-cols-1 lg:grid-cols-[0.86fr_1.94fr] gap-7 lg:gap-0 items-stretch">
          {/* Sol: YKS 2027 Geri Sayım & Son Netler (sağ tarafla üst-alt birebir hizalı) */}
          <div
            className="flex flex-col justify-between lg:pr-8 lg:border-r"
            style={{ borderColor: ui.line }}
          >
            {/* Üst satır — sağdaki TYT · AYT DENEMELERİ ile aynı h-7 hizasında */}
            <div className="h-7 flex items-center text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: ui.tm }}>
              YKS <span className="mx-1 tabular-nums">2027</span> · <span className="mx-1 tabular-nums">19</span> HAZİRAN
            </div>

            {/* Orta: Büyük 182 gün kaldı + Hedef bölüm */}
            <div className="my-5">
              <div className="flex items-end gap-3">
                <span
                  className="font-numeral text-[66px] leading-none font-bold tracking-tight tabular-nums"
                  style={{ color: ui.tp }}
                >
                  {daysLeft === null ? '—' : daysLeft}
                </span>
                <span className="pb-2 text-[13.5px] font-semibold" style={{ color: ui.ts }}>
                  gün kaldı
                </span>
              </div>
              <p className="text-[12.5px] font-medium mt-3 leading-relaxed" style={{ color: ui.ts }}>
                Hedef: <span className="font-semibold" style={{ color: ui.tp }}>{overview?.target_major || (overview ? 'Henüz belirlenmedi' : '—')}</span>
              </p>
              {(() => {
                const tytArr = overview?.tyt ?? [];
                const diff =
                  tytArr.length >= 2
                    ? +(tytArr[tytArr.length - 1].net - tytArr[tytArr.length - 2].net).toFixed(2)
                    : null;
                const positive = diff === null || diff >= 0;
                const tone = positive ? 'var(--c-sage)' : 'var(--c-ochre)';
                const ink = positive ? 'var(--sage-ink)' : 'var(--ochre-ink)';
                const msg =
                  diff === null
                    ? 'Haftalık çalışma ritmi dengede'
                    : diff >= 0
                    ? `Son denemede +${diff.toFixed(2)} TYT ivmesi · Hedef rotasında`
                    : `Son denemede ${diff.toFixed(2)} TYT · Odak telafi planı hazır`;
                return (
                  <div
                    className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold"
                    style={{
                      color: ink,
                      background: `color-mix(in srgb, ${tone} ${ui.isDark ? '14%' : '12%'}, transparent)`,
                      border: `1px solid color-mix(in srgb, ${tone} ${ui.isDark ? '28%' : '26%'}, transparent)`,
                    }}
                  >
                    <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: tone }} />
                    <span>{msg}</span>
                  </div>
                );
              })()}
            </div>

            {/* Alt satır — sağdaki Deneme 1..6 taban çizgisiyle dengeli */}
            <div className="flex items-center gap-5 pt-4 border-t" style={{ borderColor: ui.line }}>
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: ui.tm }}>
                  SON TYT
                </div>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="text-[18px] font-bold tabular-nums" style={{ color: ui.tp }}>
                    {formatNet(lastTyt)}
                  </span>
                  <span className="text-[11px] font-medium tabular-nums" style={{ color: ui.tm }}>
                    {tytTarget !== null && `/ ${tytTarget}`}
                  </span>
                </div>
              </div>
              <div className="w-px h-7" style={{ backgroundColor: ui.line }} />
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: ui.tm }}>
                  SON AYT
                </div>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="text-[18px] font-bold tabular-nums" style={{ color: aytLineColor }}>
                    {formatNet(lastAyt)}
                  </span>
                  <span className="text-[11px] font-medium tabular-nums" style={{ color: ui.tm }}>
                    {aytTarget !== null && `/ ${aytTarget}`}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Sağ: Hizalı TYT + AYT + Kısa Kırmızı Hedef Grafiği */}
          <div className="relative flex flex-col justify-between lg:pl-8">
            {/* Üst satır — soldaki YKS 2027 · 19 HAZİRAN ile aynı h-7 hizasında */}
            <div className="h-7 flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: ui.tp }}>
                TYT · AYT DENEMELERİ
              </div>

              <div className="flex items-center gap-4 text-[11px] font-medium">
                <span className="inline-flex items-center gap-1.5" style={{ color: ui.ts }}>
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: tytLineColor }} />
                  TYT
                </span>
                <span className="inline-flex items-center gap-1.5" style={{ color: ui.ts }}>
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: aytLineColor }} />
                  AYT
                </span>
                <span className="inline-flex items-center gap-1.5" style={{ color: ui.ts }}>
                  <span className="w-3.5 h-0 border-t-[1.5px] border-dashed" style={{ borderColor: CORAL }} />
                  Hedef
                </span>
                <button
                  type="button"
                  onClick={() => goTo('sinav-sonuclari')}
                  aria-label="Sınav Sonuçları sayfasını aç"
                  className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-transform duration-200 hover:scale-105"
                  style={{ color: ui.ts, background: ui.soft, border: `1px solid ${ui.line}` }}
                >
                  <ArrowUpRight size={13} strokeWidth={2.2} />
                </button>
              </div>
            </div>

            {/* SVG Grafik Sahnesi (w-full h-auto ile sıfır orantısızlık, soldan sağa animasyonlu açılış) */}
            <div className="relative w-full mt-auto">
              <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block overflow-visible select-none">
                <defs>
                  <linearGradient id="heroTytArea" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor={ui.isDark ? '#FFFFFF' : '#0D1B2A'} stopOpacity={ui.isDark ? '0.10' : '0.07'} />
                    <stop offset="100%" stopColor="transparent" stopOpacity="0" />
                  </linearGradient>
                  <clipPath id="heroChartSweep">
                    <motion.rect
                      x={padL - 6}
                      y={0}
                      height={H}
                      initial={{ width: 0 }}
                      animate={{ width: W - padL + 24 }}
                      transition={{ duration: 1.25, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </clipPath>
                </defs>

                {/* Y ekseni değerleri + ince yatay çizgiler */}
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

                {/* Dikey hover kılavuz çizgisi */}
                {hoveredIdx !== null && trials[hoveredIdx] && (
                  <line
                    x1={mapX(hoveredIdx)}
                    y1={padT}
                    x2={mapX(hoveredIdx)}
                    y2={baselineY}
                    stroke={ui.isDark ? 'rgba(255,255,255,0.20)' : 'rgba(13,27,42,0.18)'}
                    strokeWidth="1"
                    strokeDasharray="3 4"
                  />
                )}

                {/* Soldan sağa tek parça halinde açılan tüm eğriler, hedef çizgileri ve dolgu */}
                <g clipPath="url(#heroChartSweep)">
                  {/* 1. Hedef çizgileri — kısa kırmızı/mercan kesikli çizgiler */}
                  <path
                    d={targetPath(tytTarget)}
                    fill="none"
                    stroke={CORAL}
                    strokeWidth="1.5"
                    strokeDasharray="4 6"
                    opacity={ui.isDark ? 0.62 : 0.7}
                  />
                  <path
                    d={targetPath(aytTarget)}
                    fill="none"
                    stroke={CORAL}
                    strokeWidth="1.3"
                    strokeDasharray="3 6"
                    opacity={ui.isDark ? 0.42 : 0.5}
                  />

                  {/* 2. TYT alt cam dolgusu + ana eğri */}
                  <path d={tytAreaPath} fill="url(#heroTytArea)" />
                  <path
                    d={tytPath}
                    fill="none"
                    stroke={tytLineColor}
                    strokeWidth={ui.isDark ? '2.2' : '2.6'}
                    strokeLinecap="round"
                  />

                  {/* 3. AYT ana eğri */}
                  <path
                    d={aytPath}
                    fill="none"
                    stroke={aytLineColor}
                    strokeWidth={ui.isDark ? '2.1' : '2.45'}
                    strokeLinecap="round"
                  />
                </g>

                {/* Etkileşimli veri noktaları — çizgi ilerledikçe soldan sağa sırayla belirir */}
                {trials.map((d, i) => {
                  const x = mapX(i);
                  const isFocused = activeIdx === i;
                  const dotDelay = 0.22 + i * 0.14;
                  return (
                    <motion.g
                      key={d.full}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.35, delay: dotDelay, ease: [0.16, 1, 0.3, 1] }}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIdx(i)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      onClick={() => goTo('sinav-sonuclari')}
                    >
                      <rect x={x - 42} y={0} width={84} height={H} fill="transparent" />

                      {/* Hover'da kısa hedef çizgilerinin üzerindeki hedef noktaları */}
                      {hoveredIdx === i && (
                        <>
                          {tytTarget !== null && <circle cx={x} cy={mapY(tytTarget)} r="3" fill={ui.isDark ? '#0D1B2A' : '#FFF'} stroke={CORAL} strokeWidth="1.5" />}
                          {aytTarget !== null && <circle cx={x} cy={mapY(aytTarget)} r="2.6" fill={ui.isDark ? '#0D1B2A' : '#FFF'} stroke={CORAL} strokeWidth="1.4" />}
                        </>
                      )}

                      {/* TYT noktası */}
                      {d.tyt !== null && isFocused && (
                        <circle
                          cx={x}
                          cy={mapY(d.tyt ?? 0)}
                          r="7"
                          fill={ui.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(13,27,42,0.10)'}
                          stroke={ui.isDark ? 'rgba(255,255,255,0.22)' : 'rgba(13,27,42,0.18)'}
                          strokeWidth="1"
                        />
                      )}
                      <circle
                        cx={x}
                        cy={mapY(d.tyt ?? 0)}
                        r={d.tyt === null ? 0 : isFocused ? 3.8 : 2.6}
                        fill={tytLineColor}
                        stroke={ui.isDark ? '#0D1B2A' : '#FFFFFF'}
                        strokeWidth="1.5"
                      />

                      {/* AYT noktası */}
                      {d.ayt !== null && isFocused && (
                        <circle
                          cx={x}
                          cy={mapY(d.ayt ?? 0)}
                          r="6.5"
                          fill={ui.isDark ? 'rgba(143,164,184,0.18)' : 'rgba(65,90,119,0.14)'}
                        />
                      )}
                      <circle
                        cx={x}
                        cy={mapY(d.ayt ?? 0)}
                        r={d.ayt === null ? 0 : isFocused ? 3.5 : 2.5}
                        fill={aytLineColor}
                        stroke={ui.isDark ? '#0D1B2A' : '#FFFFFF'}
                        strokeWidth="1.5"
                      />

                      {/* X ekseni etiketi */}
                      <text
                        x={x}
                        y={H - 5}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight={isFocused ? 700 : 500}
                        fill={isFocused ? ui.tp : ui.tm}
                      >
                        {d.full}
                      </text>
                    </motion.g>
                  );
                })}
              </svg>

              {trials.length === 0 && (overview || overviewFailed) && (
                <p className="absolute inset-0 flex items-center justify-center text-[12.5px] font-medium" style={{ color: ui.ts }}>
                  {overviewFailed ? 'Deneme sonuçları şu an yüklenemedi.' : 'Henüz deneme sonucun yok.'}
                </p>
              )}

              {/* Hover'da açılan animasyonlu Liquid Glass bilgi kutusu */}
              <AnimatePresence>
                {hoveredIdx !== null && activeTrial && (
                  <motion.div
                    key={hoveredIdx}
                    initial={{ opacity: 0, y: 6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.96 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="pointer-events-none absolute top-2 z-20 rounded-2xl px-3.5 py-2.5 min-w-[205px]"
                    style={{
                      left: mapX(hoveredIdx) > W * 0.6 ? undefined : `${Math.min(62, (mapX(hoveredIdx) / W) * 74 + 6)}%`,
                      right: mapX(hoveredIdx) > W * 0.6 ? '6%' : undefined,
                      background: ui.isDark
                        ? 'linear-gradient(145deg, rgba(13,27,42,0.92) 0%, rgba(13,27,42,0.96) 100%)'
                        : 'linear-gradient(145deg, rgba(255,255,255,0.96) 0%, rgba(250,248,237,0.94) 100%)',
                      border: ui.isDark ? '1px solid rgba(255,255,255,0.14)' : '1px solid rgba(13,27,42,0.10)',
                      boxShadow: ui.isDark
                        ? '0 16px 36px -10px rgba(0,0,0,0.75), inset 0 1px 0 rgba(255,255,255,0.18)'
                        : '0 14px 32px -10px rgba(13,27,42,0.16), inset 0 1px 0 #FFFFFF',
                    }}
                  >
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <span className="text-[11px] font-bold tracking-tight" style={{ color: ui.tp }}>
                        {activeTrial.full}
                      </span>
                      <span className="text-[10px] font-medium" style={{ color: ui.tm }}>
                        {activeTrial.date}
                      </span>
                    </div>
                    <div className="space-y-1.5 text-[11px] tabular-nums">
                      <div className="flex items-center justify-between gap-4">
                        <span className="inline-flex items-center gap-1.5" style={{ color: ui.ts }}>
                          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: tytLineColor }} />
                          TYT Neti
                        </span>
                        <span className="font-bold" style={{ color: ui.tp }}>
                          {formatNet(activeTrial.tyt)}{' '}
                          <span className="font-medium text-[10px]" style={{ color: 'var(--sand-ink)' }}>
                            {tytTarget !== null && `/ ${tytTarget}`}
                          </span>
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="inline-flex items-center gap-1.5" style={{ color: ui.ts }}>
                          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: aytLineColor }} />
                          AYT Neti
                        </span>
                        <span className="font-bold" style={{ color: ui.tp }}>
                          {formatNet(activeTrial.ayt)}{' '}
                          <span className="font-medium text-[10px]" style={{ color: 'var(--sand-ink)' }}>
                            {aytTarget !== null && `/ ${aytTarget}`}
                          </span>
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

      {/* ── 2. GÜNLÜK GÖREV YOL HARİTASI + SAĞDA GÜNÜN DERS PROGRAMI (120FPS CSS GPU HOVER) ── */}
      <OltviaDailyRoadmap
        ui={ui}
        rightSlot={
          <div
            tabIndex={0}
            className="group relative w-full h-full min-h-[300px] rounded-[24px] p-6 flex flex-col justify-between text-left focus:outline-none overflow-hidden"
            style={{
              background: 'radial-gradient(115% 65% at 50% 100%, color-mix(in srgb, var(--c-sand) 20%, transparent) 0%, transparent 66%), var(--glass-bg)',
              border: 'var(--glass-border-sand)',
              boxShadow: 'var(--glass-shadow)',
              backdropFilter: 'var(--glass-filter)',
              WebkitBackdropFilter: 'var(--glass-filter)',
              contain: 'layout paint',
            }}
          >
            {/* Üst satır: Kısa gün kodu */}
            <div className="flex items-center justify-between gap-2 w-full shrink-0">
              <span
                className="text-[10.5px] font-bold uppercase tracking-[0.16em]"
                style={{ color: ui.isDark ? '#DCCDB2' : '#6A5228' }}
              >
                {todayMeta.short}
              </span>
            </div>

            {/* Orta sahne: 0 React re-render, saf GPU opacity+transform crossfade */}
            <div className="relative flex-1 my-3 min-h-[182px] w-full">
              {/* Katman 1 (Varsayılan): Silver Hologram Gün Adı + Ders Sayısı */}
              <div
                className="absolute inset-0 flex flex-col items-center justify-center text-center transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] opacity-100 translate-y-0 scale-100 group-hover:opacity-0 group-hover:-translate-y-2.5 group-hover:scale-[0.97] group-focus-within:opacity-0 group-focus-within:-translate-y-2.5 pointer-events-none"
                style={{ willChange: 'transform, opacity' }}
              >
                <h3
                  className="oltvia-silver-text font-black tracking-[-0.025em] leading-tight select-none"
                  style={{
                    fontSize: 'clamp(1.75rem, 2.2vw, 2.15rem)',
                    backgroundImage: ui.isDark
                      ? 'linear-gradient(105deg, rgba(244,241,222,0.82) 0%, rgba(244,241,222,0.82) 40%, rgba(255,255,255,0.98) 50%, rgba(244,241,222,0.82) 60%, rgba(244,241,222,0.82) 100%)'
                      : 'linear-gradient(105deg, rgba(13,27,42,0.86) 0%, rgba(13,27,42,0.86) 40%, rgba(91,118,147,0.95) 50%, rgba(13,27,42,0.86) 60%, rgba(13,27,42,0.86) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  {todayMeta.full}
                </h3>
                <p className="text-[12.5px] font-medium mt-2 tracking-wide" style={{ color: ui.ts }}>
                  <span className="tabular-nums">{todayLessons.length}</span> {todayMeta.isWeekend ? 'Etkinlik' : 'Ders'} · Ders Programı
                </p>
              </div>

              {/* Katman 2 (Hover): Günün Tam Ders Programı (Kaydırılabilir) */}
              <div
                className="absolute inset-0 overflow-y-auto pr-1 space-y-2 transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] opacity-0 translate-y-3 pointer-events-none group-hover:opacity-100 group-hover:translate-y-0 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:translate-y-0 group-focus-within:pointer-events-auto"
                style={{ willChange: 'transform, opacity' }}
              >
                {todayLessons.map((l) => (
                  <div
                    key={l.id}
                    className="rounded-xl px-3 py-2 flex items-center justify-between gap-2.5"
                    style={{
                      background: ui.isDark ? 'rgba(255,255,255,0.055)' : 'rgba(255,255,255,0.74)',
                      border: ui.isDark ? '1px solid rgba(255,255,255,0.10)' : '1px solid rgba(13,27,42,0.08)',
                      boxShadow: ui.isDark ? 'inset 0 1px 0 rgba(255,255,255,0.10)' : 'inset 0 1px 0 #FFFFFF',
                    }}
                  >
                    <div className="min-w-0">
                      <div className="text-[10px] font-semibold tabular-nums leading-none mb-1" style={{ color: ui.tm }}>
                        {l.time}
                      </div>
                      <div className="text-[12.5px] font-bold tracking-tight truncate" style={{ color: ui.tp }}>
                        {l.title}
                      </div>
                      <div className="text-[10.5px] font-medium truncate mt-0.5" style={{ color: ui.ts }}>
                        {l.meta}
                      </div>
                    </div>
                    <StatusBadge ui={ui} tone={l.tone}>
                      {l.badge}
                    </StatusBadge>
                  </div>
                ))}
              </div>
            </div>

            {/* Alt satır: İnce ayraç + Programı Aç ↗ */}
            <button
              type="button"
              onClick={() => goTo('ders-programi')}
              className="pt-3.5 flex items-center justify-between text-[11.5px] font-semibold w-full shrink-0 cursor-pointer"
              style={{
                borderTop: `1px solid ${ui.line}`,
                color: ui.isDark ? '#DCCDB2' : '#6A5228',
              }}
            >
              <span className="transition-opacity duration-200 group-hover:opacity-100 opacity-85">
                Programı Aç
              </span>
              <ArrowUpRight
                size={14}
                strokeWidth={2.2}
                className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </button>
          </div>
        }
      />

      {/* ── 3. ALT SIRA: Sol Kritik Ödevler + Sağ OLTVAI Liquid Glass Sohbet ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-[0.92fr_1.48fr] gap-5 items-stretch">
        {/* Sol: Kritik Ödevler */}
        <motion.section {...rise(1)} className="p-6 flex flex-col justify-between" style={surface}>
          <CardHeader
            ui={ui}
            icon={<CheckSquare size={16} strokeWidth={2.1} />}
            color={AMBER}
            title="Kritik Ödevler"
            sub="Teslimi en yakın 2 görev"
            to="gorevler-odevler"
          />
          <div className="space-y-3 my-auto">
            {URGENT_TASKS.map((t) => (
              <div key={t.title} className="rounded-2xl p-4 flex items-center justify-between gap-3" style={innerRow}>
                <div className="min-w-0">
                  <div className="text-[10.5px] font-semibold mb-0.5" style={{ color: ui.tm }}>
                    {t.course}
                  </div>
                  <div className="text-[13.5px] font-bold tracking-tight truncate" style={{ color: ui.tp }}>
                    {t.title}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge ui={ui} tone={t.tone}>{t.due}</StatusBadge>
                  <button
                    type="button"
                    onClick={() => openTool('focus', { title: t.title, note: `${t.course} · teslim ${t.due.toLocaleLowerCase('tr')}` })}
                    aria-label={`${t.title} için odak modunu başlat`}
                    className="h-9 px-3.5 rounded-full text-[13px] font-semibold cursor-pointer active:scale-[0.98] transition-transform"
                    style={{ color: ui.tp, background: ui.soft, border: `1px solid ${ui.line}` }}
                  >
                    Başla
                  </button>
                </div>
              </div>
            ))}
          </div>
        </motion.section>

        {/* Sağ: OLTVAI Liquid Glass Kartı (Animasyonlu OLTVIΛ ⇄ OLTVΛI + Chat) */}
        <motion.section {...rise(2)} className="h-full">
          <OltviaAiChatCard ui={ui} variant="compact" onOpenFull={() => goTo('oltvai')} />
        </motion.section>
      </div>
    </div>
  );
}
