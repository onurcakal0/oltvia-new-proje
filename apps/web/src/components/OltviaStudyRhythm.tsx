"use client";
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { formatDateToIso } from '../lib/streakManager';

/**
 * İlerleme Kaydı
 * ──────────────
 * Zincir takvimi ile başarı çerçeveleri arasında duran liquid glass kart. 3 görünüm sunar:
 *   1H → son 7 gün, dikey ilerleme çubukları
 *   1A → son 30 gün, gün numaralı ısı kutuları
 *   1Y → son 365 gün, aylara ayrılmış, yana kaydırılabilir yıllık harita
 * Bir güne gelindiğinde sağdaki panel o günün tarih, soru hedefi, çözülen soru,
 * başarı oranı ve aktif süre bilgisini animasyonla gösterir.
 */

const CORAL = '#FF5A4D';

export interface RhythmHistoryEntry {
  target: number;
  solved: number;
  minutes: number;
}

export interface RhythmActivity {
  loginDates: string[];
  minutes: Record<string, number>;
  questions: Record<string, number>;
  history: Record<string, RhythmHistoryEntry>;
  defaultTarget: number;
  currentStreak: number;
}

interface RhythmUi {
  isDark: boolean;
  tp: string;
  ts: string;
  line: string;
  soft: string;
}

type RangeKey = '1H' | '1A' | '1Y';
const RANGES: RangeKey[] = ['1H', '1A', '1Y'];

const MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const MONTHS_LONG = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const WEEKDAYS_BY_GETDAY = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const WEEKDAYS_LONG = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const ROW_LABELS = ['Pzt', '', 'Çar', '', 'Cum', '', ''];

const CELL = 14;
const GAP = 4;
const MONTH_GAP = 12; // aylar arası ekstra boşluk
const LABEL_ROW_H = 22;

interface DayCell {
  iso: string;
  date: Date;
  minutes: number;
  questions: number;
  active: boolean;
  level: 0 | 1 | 2 | 3;
  isToday: boolean;
}

function buildDays(activity: RhythmActivity, count: number): DayCell[] {
  const login = new Set(activity.loginDates);
  const today = new Date();
  const todayIso = formatDateToIso(today);
  const list: DayCell[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const iso = formatDateToIso(d);
    const minutes = activity.minutes[iso] || 0;
    const questions = activity.questions[iso] || 0;
    const active = login.has(iso) || minutes > 0 || questions > 0;
    let level: 0 | 1 | 2 | 3 = 0;
    if (active) level = minutes >= 60 ? 3 : minutes >= 30 ? 2 : 1;
    list.push({ iso, date: d, minutes, questions, active, level, isToday: iso === todayIso });
  }
  return list;
}

function longestRun(flags: boolean[]) {
  let best = 0;
  let cur = 0;
  for (const f of flags) {
    cur = f ? cur + 1 : 0;
    if (cur > best) best = cur;
  }
  return best;
}

function formatMinutes(m: number) {
  if (m < 60) return `${m} dk`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} sa ${r} dk` : `${h} sa`;
}

interface DayDetail {
  cell: DayCell;
  target: number;
  solved: number;
  minutes: number;
  rate: number;
}

function detailFor(cell: DayCell, activity: RhythmActivity): DayDetail {
  const h = activity.history[cell.iso];
  const target = h?.target ?? activity.defaultTarget;
  const solved = Math.max(h?.solved ?? 0, cell.questions);
  const minutes = cell.minutes || h?.minutes || 0;
  const rate = target > 0 ? Math.min(100, Math.round((solved / target) * 100)) : 0;
  return { cell, target, solved, minutes, rate };
}

type HoverFn = (c: DayCell | null) => void;

/* ═══════════════════════ Yıllık (1Y) — 6 ay üstte, 6 ay altta ═══════════════════════ */
interface MonthBlock {
  key: string;
  label: string;
  cols: (DayCell | null)[][];
}

function YearGrid({ days, palette, ui, onHover }: { days: DayCell[]; palette: string[]; ui: RhythmUi; onHover: HoverFn }) {
  const monthBlocks = useMemo(() => {
    const byMonth = new Map<string, { label: string; list: DayCell[] }>();
    days.forEach((d) => {
      const key = `${d.date.getFullYear()}-${String(d.date.getMonth() + 1).padStart(2, '0')}`;
      if (!byMonth.has(key)) {
        byMonth.set(key, { label: MONTHS[d.date.getMonth()], list: [] });
      }
      byMonth.get(key)!.list.push(d);
    });

    // Son 12 tam/aktif ayı al (6 ay üst sıra, 6 ay alt sıra)
    const last12 = Array.from(byMonth.entries()).slice(-12);
    return last12.map(([key, { label, list }]): MonthBlock => {
      const cols: (DayCell | null)[][] = [];
      let cur: (DayCell | null)[] = new Array(7).fill(null);
      list.forEach((d) => {
        const row = (d.date.getDay() + 6) % 7; // Pazartesi = 0
        if (row === 0 && cur.some(Boolean)) {
          cols.push(cur);
          cur = new Array(7).fill(null);
        }
        cur[row] = d;
      });
      if (cur.some(Boolean)) cols.push(cur);
      return { key, label, cols };
    });
  }, [days]);

  const rows = [monthBlocks.slice(0, 6), monthBlocks.slice(6, 12)];
  const todayRing = ui.isDark ? 'inset 0 0 0 1.5px rgba(255,255,255,0.8)' : 'inset 0 0 0 1.5px rgba(26,29,36,0.7)';

  return (
    <div className="flex flex-col gap-5">
      {rows.map((rowMonths, rowIdx) => (
        <div key={rowIdx} className="flex items-start" style={{ gap: 10 }}>
          {/* Sabit gün etiketleri */}
          <div className="flex flex-col shrink-0" style={{ gap: GAP }}>
            <div style={{ height: LABEL_ROW_H }} />
            {ROW_LABELS.map((l, r) => (
              <div key={r} className="text-[11px] font-medium flex items-center" style={{ height: CELL, color: ui.ts }}>
                {l}
              </div>
            ))}
          </div>

          {/* 6 aylık bloklar */}
          <div
            className="min-w-0 flex-1 overflow-x-auto pb-1 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full"
            style={{ scrollbarWidth: 'thin', scrollbarColor: ui.isDark ? 'rgba(255,255,255,0.18) transparent' : 'rgba(0,0,0,0.18) transparent' }}
          >
            <div className="inline-flex items-start" style={{ gap: MONTH_GAP + 4 }}>
              {rowMonths.map((month, mi) => (
                <div key={month.key} className="flex flex-col shrink-0">
                  <div className="text-[12px] font-medium whitespace-nowrap" style={{ height: LABEL_ROW_H, color: ui.ts }}>
                    {month.label}
                  </div>
                  <div className="flex" style={{ gap: GAP }}>
                    {month.cols.map((col, ci) => (
                      <div key={ci} className="flex flex-col" style={{ gap: GAP }}>
                        {col.map((cell, ri) =>
                          cell ? (
                            <div
                              key={ri}
                              onMouseEnter={() => onHover(cell)}
                              className="oltvia-hit oltvia-cell-in"
                              style={{
                                width: CELL,
                                height: CELL,
                                borderRadius: 4,
                                background: palette[cell.level],
                                animationDelay: `${(rowIdx * 6 + mi) * 32 + ci * 14 + ri * 12}ms`,
                                boxShadow: cell.isToday ? todayRing : undefined,
                              }}
                            />
                          ) : (
                            <div key={ri} style={{ width: CELL, height: CELL }} />
                          )
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ═══════════════════════════ Aylık (1A) — gün kutuları ═══════════════════════════ */
function MonthGrid({ days, palette, ui, onHover }: { days: DayCell[]; palette: string[]; ui: RhythmUi; onHover: HoverFn }) {
  const todayRing = ui.isDark ? 'inset 0 0 0 1.5px rgba(255,255,255,0.8)' : 'inset 0 0 0 1.5px rgba(26,29,36,0.7)';
  return (
    <div className="grid grid-cols-6 sm:grid-cols-10 sm:grid-rows-3 gap-2.5 flex-1 h-full min-h-[260px]">
      {days.map((d, i) => {
        const showMonth = d.date.getDate() === 1 || d.isToday;
        const color = d.level >= 2 ? '#FFFFFF' : d.level === 1 ? (ui.isDark ? '#F3C9C5' : '#A63329') : ui.ts;
        return (
          <div
            key={d.iso}
            onMouseEnter={() => onHover(d)}
            className="oltvia-cell-in oltvia-hit rounded-2xl flex flex-col items-center justify-center min-h-[60px] h-full"
            style={{
              background: palette[d.level],
              color,
              animationDelay: `${i * 16}ms`,
              boxShadow: d.isToday ? todayRing : undefined,
            }}
          >
            <span className="text-[15px] font-bold leading-none tabular-nums">{d.date.getDate()}</span>
            {showMonth && <span className="text-[10px] font-medium mt-1.5 leading-none opacity-80">{MONTHS[d.date.getMonth()]}</span>}
          </div>
        );
      })}
    </div>
  );
}

/* ═══════════════════════════ Haftalık (1H) — dikey çubuklar ═══════════════════════════ */
function WeekBars({ days, palette, ui, onHover }: { days: DayCell[]; palette: string[]; ui: RhythmUi; onHover: HoverFn }) {
  return (
    <div className="flex items-stretch justify-between gap-3 px-2 sm:px-6 pt-1 pb-1 flex-1 h-full min-h-[260px]">
      {days.map((d, i) => {
        const pct = d.active ? Math.max(12, Math.min(100, (d.minutes / 120) * 100)) : 0;
        return (
          <div
            key={d.iso}
            onMouseEnter={() => onHover(d)}
            className="flex flex-col items-center gap-3 flex-1 h-full cursor-default"
          >
            <div className="relative flex-1 w-[26px] overflow-hidden rounded-full" style={{ background: palette[0] }}>
              <motion.div
                className="absolute bottom-0 inset-x-0 rounded-full"
                style={{ background: palette[d.level] }}
                initial={{ height: 0 }}
                animate={{ height: `${pct}%` }}
                transition={{ duration: 0.75, delay: 0.07 * i, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
            <span className="text-[13px] shrink-0" style={{ color: d.isToday ? ui.tp : ui.ts, fontWeight: d.isToday ? 700 : 500 }}>
              {WEEKDAYS_BY_GETDAY[d.date.getDay()]}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ═══════════════════════════ Sağdaki gün detay paneli ═══════════════════════════ */
function DetailPane({ ui, detail, isHover }: { ui: RhythmUi; detail: DayDetail; isHover: boolean }) {
  const { cell, target, solved, minutes, rate } = detail;
  const d = cell.date;

  const container = {
    hidden: { opacity: 0, x: 18 },
    show: { opacity: 1, x: 0, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] as const, staggerChildren: 0.06 } },
    exit: { opacity: 0, x: -12, transition: { duration: 0.14 } },
  };
  const item = {
    hidden: { opacity: 0, y: 8 },
    show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] as const } },
  };

  const label = 'text-[10.5px] font-bold uppercase tracking-[0.14em]';

  return (
    <div
      className="rounded-2xl p-5 h-full"
      style={{
        background: ui.isDark ? 'rgba(255,255,255,0.035)' : 'rgba(26,29,36,0.03)',
        border: `1px solid ${ui.line}`,
        minHeight: 250,
      }}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={cell.iso} variants={container} initial="hidden" animate="show" exit="exit" className="flex flex-col gap-4">
          <motion.div variants={item}>
            <div className="flex items-center gap-2">
              <span className={label} style={{ color: ui.ts }}>
                Tarih
              </span>
              {!isHover && (
                <span
                  className="px-1.5 py-px rounded-full text-[9px] font-bold uppercase tracking-wider"
                  style={{ color: '#FFB4AC', background: 'rgba(255,90,77,0.12)', border: '1px solid rgba(255,90,77,0.28)' }}
                >
                  Bugün
                </span>
              )}
            </div>
            <div className="text-[19px] font-bold tracking-tight mt-1 leading-tight" style={{ color: ui.tp }}>
              {d.getDate()} {MONTHS_LONG[d.getMonth()]} {d.getFullYear()}
            </div>
            <div className="text-[12px] font-medium mt-0.5" style={{ color: ui.ts }}>
              {WEEKDAYS_LONG[d.getDay()]}
              {!cell.active && ' • Giriş yok'}
            </div>
          </motion.div>

          <motion.div variants={item} className="grid grid-cols-2 gap-3">
            <div>
              <div className={label} style={{ color: ui.ts }}>
                Soru Hedefi
              </div>
              <div className="text-[20px] font-bold tabular-nums mt-1" style={{ color: ui.tp }}>
                {target}
                <span className="text-[11px] font-medium ml-1" style={{ color: ui.ts }}>
                  soru
                </span>
              </div>
            </div>
            <div>
              <div className={label} style={{ color: ui.ts }}>
                Çözülen
              </div>
              <div className="text-[20px] font-bold tabular-nums mt-1" style={{ color: solved > 0 ? CORAL : ui.tp }}>
                {solved}
                <span className="text-[11px] font-medium ml-1" style={{ color: ui.ts }}>
                  soru
                </span>
              </div>
            </div>
          </motion.div>

          <motion.div variants={item}>
            <div className="flex items-center justify-between">
              <span className={label} style={{ color: ui.ts }}>
                Başarı Oranı
              </span>
              <span className="text-[13px] font-bold tabular-nums" style={{ color: ui.tp }}>
                %{rate}
              </span>
            </div>
            <div className="mt-2 h-2 rounded-full overflow-hidden" style={{ background: ui.isDark ? 'rgba(255,255,255,0.07)' : 'rgba(26,29,36,0.08)' }}>
              <motion.div
                className="h-full rounded-full"
                style={{ background: `linear-gradient(90deg, #B0463F, ${CORAL})`, boxShadow: rate > 0 ? `0 0 10px rgba(255,90,77,0.55)` : 'none' }}
                initial={{ width: 0 }}
                animate={{ width: `${rate}%` }}
                transition={{ duration: 0.8, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </motion.div>

          <motion.div variants={item}>
            <div className={label} style={{ color: ui.ts }}>
              Aktif Süre
            </div>
            <div className="text-[20px] font-bold tabular-nums mt-1" style={{ color: ui.tp }}>
              {formatMinutes(minutes)}
            </div>
          </motion.div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* ═════════════════════════════════ Kart ═════════════════════════════════ */
function RhythmPanel({ ui, activity }: { ui: RhythmUi; activity: RhythmActivity }) {
  const { isDark } = ui;
  const [range, setRange] = useState<RangeKey>('1Y');
  const [hovered, setHovered] = useState<DayCell | null>(null);

  const palette = isDark
    ? ['rgba(255,255,255,0.055)', '#5B2F2D', '#B0463F', CORAL]
    : ['rgba(26,29,36,0.06)', '#F9CFC9', '#EE8B81', CORAL];

  const allDays = useMemo(() => buildDays(activity, 365), [activity]);
  const days = range === '1H' ? allDays.slice(-7) : range === '1A' ? allDays.slice(-30) : allDays;
  const todayCell = allDays[allDays.length - 1];
  const selected = hovered ?? todayCell;
  const detail = useMemo(() => detailFor(selected, activity), [selected, activity]);

  const firstIso = useMemo(() => {
    const keys = [
      ...activity.loginDates,
      ...Object.keys(activity.minutes).filter((k) => activity.minutes[k] > 0),
      ...Object.keys(activity.questions).filter((k) => activity.questions[k] > 0),
    ].sort();
    return keys[0] || null;
  }, [activity]);

  const activeCount = days.filter((d) => d.active).length;
  const eligible = firstIso ? days.filter((d) => d.iso >= firstIso).length : 0;
  const pct = eligible ? Math.round((activeCount / eligible) * 100) : 0;
  const longest = longestRun(days.map((d) => d.active));
  const avgMin = activeCount ? Math.round(days.reduce((s, d) => s + d.minutes, 0) / activeCount) : 0;

  const stat = (v: React.ReactNode) => (
    <span style={{ color: ui.tp }} className="font-semibold">
      {v}
    </span>
  );
  const dot = <span className="w-1 h-1 rounded-full shrink-0" style={{ background: ui.line }} />;

  return (
    <div
      className="relative rounded-[24px] p-5 sm:p-6"
      style={
        {
          '--oltvia-ring': isDark ? 'rgba(255,255,255,0.85)' : 'rgba(26,29,36,0.75)',
          background: isDark
            ? 'linear-gradient(135deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0.025) 100%)'
            : 'linear-gradient(135deg, rgba(255,255,255,0.86) 0%, rgba(255,255,255,0.58) 100%)',
          border: isDark ? '1px solid rgba(255,255,255,0.10)' : '1px solid rgba(255,255,255,0.95)',
          boxShadow: isDark
            ? '0 12px 36px -8px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.14)'
            : '0 10px 30px -8px rgba(26,29,36,0.09), inset 0 1px 0 rgba(255,255,255,1)',
          backdropFilter: 'blur(26px) saturate(180%)',
          WebkitBackdropFilter: 'blur(26px) saturate(180%)',
        } as React.CSSProperties
      }
    >
      <style>{`
        @keyframes oltvia-cell-in { from { opacity: 0; transform: scale(.35); } to { opacity: 1; transform: scale(1); } }
        .oltvia-cell-in { animation: oltvia-cell-in .5s cubic-bezier(.16,1,.3,1) both; }
        .oltvia-hit { cursor: default; transition: transform .15s ease; }
        .oltvia-hit:hover { outline: 1.5px solid var(--oltvia-ring); outline-offset: 1px; transform: scale(1.12); }
        @media (prefers-reduced-motion: reduce) { .oltvia-cell-in { animation: none !important; opacity: 1 !important; } }
      `}</style>

      {/* Başlık + seri rozeti + aralık seçici */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3 flex-wrap">
          <h4 className="text-[17px] font-bold tracking-tight" style={{ color: ui.tp }}>
            İlerleme Kaydı
          </h4>
          <span
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[12.5px] font-semibold"
            style={{
              color: isDark ? '#FFB4AC' : '#C23A2E',
              background: 'rgba(255,90,77,0.10)',
              border: '1px solid rgba(255,90,77,0.30)',
            }}
          >
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: CORAL, boxShadow: `0 0 10px ${CORAL}` }} />
            {activity.currentStreak} Günlük Seri
          </span>
        </div>

        <div
          className="inline-flex p-1 rounded-xl gap-0.5"
          style={{
            background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(26,29,36,0.05)',
            border: `1px solid ${ui.line}`,
          }}
          role="tablist"
          aria-label="Zaman aralığı"
        >
          {RANGES.map((r) => {
            const on = r === range;
            return (
              <button
                key={r}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => {
                  setRange(r);
                  setHovered(null);
                }}
                className="px-3 py-1 rounded-lg text-[12.5px] font-semibold transition-colors duration-200 focus:outline-none"
                style={{
                  color: on ? ui.tp : ui.ts,
                  background: on ? (isDark ? 'rgba(255,255,255,0.12)' : '#FFFFFF') : 'transparent',
                  boxShadow: on && !isDark ? '0 1px 3px rgba(26,29,36,0.12)' : 'none',
                }}
              >
                {r}
              </button>
            );
          })}
        </div>
      </div>

      {/* Görünüm + sağdaki gün detayı */}
      <div className="flex flex-col lg:flex-row lg:items-stretch gap-6">
        <motion.div
          key={range}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="min-w-0 flex-1 flex flex-col"
          onMouseLeave={() => setHovered(null)}
        >
          {range === '1Y' && <YearGrid days={days} palette={palette} ui={ui} onHover={setHovered} />}
          {range === '1A' && <MonthGrid days={days} palette={palette} ui={ui} onHover={setHovered} />}
          {range === '1H' && <WeekBars days={days} palette={palette} ui={ui} onHover={setHovered} />}
        </motion.div>

        <div className="lg:w-[260px] shrink-0">
          <DetailPane ui={ui} detail={detail} isHover={!!hovered && !hovered.isToday} />
        </div>
      </div>

      {/* Alt özet + gösterge */}
      <div
        className="mt-5 pt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[13px]"
        style={{ borderTop: `1px solid ${ui.line}`, color: ui.ts }}
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {range === '1H' ? (
            <>
              <span>{stat(`${activeCount}/7`)} aktif gün</span>
              {dot}
              <span>Günlük ort. {stat(formatMinutes(avgMin))}</span>
              {dot}
              <span>{stat(`%${pct}`)} istikrar</span>
            </>
          ) : (
            <>
              <span>{stat(activeCount)} aktif gün</span>
              {dot}
              <span>En uzun seri: {stat(`${longest} gün`)}</span>
              {dot}
              <span>{stat(`%${pct}`)} istikrar</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-[12px] mr-0.5">Az</span>
          {palette.map((c, i) => (
            <span key={i} className="rounded-[4px]" style={{ width: 14, height: 14, background: c }} />
          ))}
          <span className="text-[12px] ml-0.5">Çok</span>
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════ Sayfaya gömülü kart (kaydırınca animasyonla belirir) ═════════════════════ */
export default function OltviaStudyRhythm({ ui, activity }: { ui: RhythmUi; activity: RhythmActivity }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
    >
      <RhythmPanel ui={ui} activity={activity} />
    </motion.div>
  );
}
