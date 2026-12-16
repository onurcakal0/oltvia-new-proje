"use client";
import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowUpRight,
  Building,
  ChevronLeft,
  ChevronRight,
  Clock,
  User,
  Utensils,
} from 'lucide-react';

/**
 * İki Adımlı Animasyonlu Ders Programı Akışı
 * ──────────────────────────────────────────
 * Adım 1: 7 gün, Liquid Glass kartlar halinde dizilir.
 * Adım 2: Bir güne tıklandığında 7 günlük bar animasyonla kapanır ve
 *         yerine seçilen günün programı tek bir Liquid Glass kart
 *         içinde kademeli (staggered) zaman akışıyla açılır.
 */

const CORAL = '#FF5A4D';

export interface ScheduleDayMeta {
  day_number: number;
  name: string;
  short: string;
  is_weekend: boolean;
}

export interface ScheduleSlotMeta {
  slot_number: number;
  start_time: string;
  end_time: string;
}

export interface ScheduleEntry {
  slot: ScheduleSlotMeta;
  lesson: any | null;
}

interface FlowUi {
  isDark: boolean;
  tp: string;
  ts: string;
  line: string;
  soft: string;
}

interface Props {
  ui: FlowUi;
  days: ScheduleDayMeta[];
  todayDay: number;
  selectedDay: number;
  onSelectDay: (dayNumber: number) => void;
  entries: ScheduleEntry[];
  allLessons: any[];
  timeSlotsCount: number;
  startHour: string;
  endHour: string;
  getSubjectColor: (colorKey: string) => {
    cardBg: string;
    border: string;
    accent: string;
    pillBg: string;
    text: string;
  };
  getLessonTypeBadge: (type: string) => {
    label: string;
    bg: string;
    text: string;
  };
  onOpenLesson: (lesson: any) => void;
}

export default function OltviaDayScheduleFlow({
  ui,
  days,
  todayDay,
  selectedDay,
  onSelectDay,
  entries,
  allLessons,
  timeSlotsCount,
  startHour,
  endHour,
  getSubjectColor,
  getLessonTypeBadge,
  onOpenLesson,
}: Props) {
  const { isDark } = ui;
  // Adım 1 (false): 7 günlük seçim barı | Adım 2 (true): Seçilen günün detaylı programı
  const [isDayOpen, setIsDayOpen] = useState(false);

  const selectedDayInfo = days.find((d) => d.day_number === selectedDay) || days[0];
  const activeLessonCount = entries.filter((e) => e.lesson).length;

  const glassCardStyle: React.CSSProperties = {
    background: isDark
      ? 'linear-gradient(135deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0.022) 100%)'
      : 'linear-gradient(135deg, rgba(255,255,255,0.88) 0%, rgba(255,255,255,0.58) 100%)',
    border: isDark ? '1px solid rgba(255,255,255,0.10)' : '1px solid rgba(255,255,255,0.95)',
    boxShadow: isDark
      ? '0 16px 42px -12px rgba(0,0,0,0.58), inset 0 1px 0 rgba(255,255,255,0.14)'
      : '0 14px 36px -12px rgba(26,29,36,0.10), inset 0 1px 0 #FFFFFF',
    backdropFilter: 'blur(26px) saturate(180%)',
    WebkitBackdropFilter: 'blur(26px) saturate(180%)',
  };

  const handlePickDay = (dayNum: number) => {
    onSelectDay(dayNum);
    setIsDayOpen(true);
  };

  const stepDay = (dir: number) => {
    const idx = days.findIndex((d) => d.day_number === selectedDay);
    if (idx < 0) return;
    const next = days[(idx + dir + days.length) % days.length];
    onSelectDay(next.day_number);
  };

  const countForDay = (dayNum: number) =>
    allLessons.filter((l) => l.day_of_week === dayNum).length;

  return (
    <div className="relative">
      <AnimatePresence mode="wait">
        {!isDayOpen ? (
          /* ══════════════════════════════════════════════════════════════════
             ADIM 1: OLTVIA LİQUİD GLASS 7 GÜNLÜK MODERN SEÇİM SÜTUNLARI
             ══════════════════════════════════════════════════════════════════ */
          <motion.div
            key="step-1-days"
            initial={{ opacity: 0, y: 16, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -18, scale: 0.96, transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }}
            transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
            className="pt-2"
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              {days.map((d, idx) => {
                const isToday = todayDay === d.day_number;
                const dayLessons = allLessons
                  .filter((l) => l.day_of_week === d.day_number)
                  .sort((a, b) => (a.slot_number || 0) - (b.slot_number || 0));
                const dayLessonCount = dayLessons.length;
                const previewLessons = dayLessons.slice(0, 3);
                const metaLabel = d.is_weekend
                  ? dayLessonCount > 0
                    ? `${dayLessonCount} Etkinlik`
                    : 'Deneme / Kamp'
                  : dayLessonCount > 0
                  ? `${dayLessonCount} Ders`
                  : `${timeSlotsCount} Saat`;

                return (
                  <motion.button
                    key={d.day_number}
                    type="button"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.38, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                    whileHover={{ y: -5 }}
                    whileTap={{ scale: 0.985 }}
                    onClick={() => handlePickDay(d.day_number)}
                    className="group relative rounded-[24px] p-5 min-h-[260px] lg:min-h-[calc(100vh-310px)] max-h-[460px] flex flex-col justify-between text-left cursor-pointer focus:outline-none overflow-hidden transition-colors duration-300"
                    style={{
                      background: isToday
                        ? isDark
                          ? 'radial-gradient(115% 65% at 50% 100%, rgba(255,90,77,0.17) 0%, transparent 66%), linear-gradient(155deg, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.025) 100%)'
                          : 'radial-gradient(115% 65% at 50% 100%, rgba(255,90,77,0.11) 0%, transparent 66%), linear-gradient(155deg, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.68) 100%)'
                        : glassCardStyle.background,
                      border: isToday
                        ? `1px solid rgba(255,90,77,${isDark ? 0.38 : 0.42})`
                        : glassCardStyle.border,
                      boxShadow: isToday
                        ? `0 22px 54px -14px rgba(255,90,77,${isDark ? 0.34 : 0.22}), inset 0 1px 0 ${isDark ? 'rgba(255,255,255,0.20)' : '#FFFFFF'}`
                        : glassCardStyle.boxShadow,
                      backdropFilter: 'blur(26px) saturate(180%)',
                      WebkitBackdropFilter: 'blur(26px) saturate(180%)',
                    }}
                  >
                    {/* Üst: Kısa gün kodu + Bugün / Sıra */}
                    <div className="flex items-center justify-between gap-2 w-full">
                      <span
                        className="text-[10.5px] font-bold uppercase tracking-[0.16em]"
                        style={{ color: isToday ? (isDark ? '#FFB4AC' : '#E0483C') : ui.ts }}
                      >
                        {d.short}
                      </span>
                      {isToday ? (
                        <span
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase tracking-wider"
                          style={{
                            color: isDark ? '#FFB4AC' : '#E0483C',
                            background: 'rgba(255,90,77,0.14)',
                            border: '1px solid rgba(255,90,77,0.32)',
                          }}
                        >
                          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: CORAL }} />
                          Bugün
                        </span>
                      ) : (
                        <span className="text-[10.5px] font-mono tabular-nums" style={{ color: ui.ts, opacity: 0.55 }}>
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                      )}
                    </div>

                    {/* Orta: Ortalanmış, Büyük Silver Hologram Gün Adı + Alt Meta */}
                    <div className="my-auto py-8 w-full flex flex-col items-center justify-center text-center">
                      <h3
                        className="oltvia-silver-text font-black tracking-[-0.025em] leading-tight select-none transition-transform duration-300 group-hover:scale-[1.03]"
                        style={{
                          fontSize: 'clamp(1.22rem, 1.55vw, 1.5rem)',
                          backgroundImage: isDark
                            ? 'linear-gradient(105deg, rgba(226,232,240,0.82) 0%, rgba(226,232,240,0.82) 40%, rgba(255,255,255,0.98) 50%, rgba(226,232,240,0.82) 60%, rgba(226,232,240,0.82) 100%)'
                            : 'linear-gradient(105deg, rgba(26,29,36,0.86) 0%, rgba(26,29,36,0.86) 40%, rgba(100,116,139,0.95) 50%, rgba(26,29,36,0.86) 60%, rgba(26,29,36,0.86) 100%)',
                          animationDelay: `-${(idx * 1.4).toFixed(2)}s`,
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                        }}
                      >
                        {d.name}
                      </h3>
                      <p className="text-[12px] font-medium mt-2 tracking-wide" style={{ color: ui.ts }}>
                        {metaLabel}
                      </p>
                    </div>

                    {/* Alt: İnce ayraç + Programı Aç ↗ */}
                    <div
                      className="pt-3.5 flex items-center justify-between text-[11.5px] font-semibold"
                      style={{
                        borderTop: `1px solid ${ui.line}`,
                        color: isToday ? (isDark ? '#FFB4AC' : '#E0483C') : ui.ts,
                      }}
                    >
                      <span className="transition-opacity duration-200 group-hover:opacity-100 opacity-80">
                        Programı Aç
                      </span>
                      <ArrowUpRight
                        size={14}
                        strokeWidth={2.2}
                        className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      />
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        ) : (
          /* ══════════════════════════════════════════════════════════════════
             ADIM 2: SEÇİLEN GÜNÜN LİQUİD GLASS PROGRAM KARTI
             ══════════════════════════════════════════════════════════════════ */
          <motion.div
            key="step-2-schedule"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97, transition: { duration: 0.2, ease: [0.4, 0, 1, 1] } }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="relative rounded-[26px] p-5 sm:p-7 overflow-hidden"
            style={glassCardStyle}
          >
            {/* Kart Üst Başlığı: Sol Geri Butonu • Orta Gün Adı • Sağ Gün Değiştiriciler */}
            <div
              className="relative flex flex-wrap items-center justify-between gap-3 pb-5 mb-5"
              style={{ borderBottom: `1px solid ${ui.line}` }}
            >
              {/* Sol: Günlere Dön (Adım 1'i tekrar açar) */}
              <button
                type="button"
                onClick={() => setIsDayOpen(false)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
                style={{
                  color: ui.tp,
                  background: isDark
                    ? 'linear-gradient(135deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.03) 100%)'
                    : 'linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.65) 100%)',
                  border: isDark ? '1px solid rgba(255,255,255,0.14)' : '1px solid rgba(26,29,36,0.09)',
                  boxShadow: isDark ? 'inset 0 1px 0 rgba(255,255,255,0.18)' : 'inset 0 1px 0 #FFFFFF',
                }}
              >
                <ArrowLeft size={14} strokeWidth={2.3} />
                <span>Günler</span>
              </button>

              {/* Orta: Seçilen Gün Başlığı (Çizimdeki gibi ortalanmış) */}
              <div className="flex flex-col items-center text-center mx-auto sm:mx-0">
                <div className="flex items-center gap-2">
                  <motion.h3
                    key={selectedDayInfo.day_number}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    className="text-lg sm:text-xl font-black uppercase tracking-[0.12em]"
                    style={{ color: ui.tp }}
                  >
                    {selectedDayInfo.name}
                  </motion.h3>
                  {selectedDay === todayDay && (
                    <span
                      className="px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase tracking-wider"
                      style={{
                        color: isDark ? '#FFB4AC' : '#E0483C',
                        background: 'rgba(255,90,77,0.12)',
                        border: '1px solid rgba(255,90,77,0.3)',
                      }}
                    >
                      Bugün
                    </span>
                  )}
                </div>
                <span className="text-[11.5px] font-medium mt-0.5" style={{ color: ui.ts }}>
                  {activeLessonCount} planlanmış ders • {startHour} – {endHour}
                </span>
              </div>

              {/* Sağ: Önceki / Sonraki Gün & Bugün Kısayolu */}
              <div className="flex items-center gap-1.5">
                {selectedDay !== todayDay && (
                  <button
                    type="button"
                    onClick={() => onSelectDay(todayDay)}
                    className="px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer mr-1"
                    style={{
                      color: isDark ? '#FFB4AC' : '#E0483C',
                      background: 'rgba(255,90,77,0.10)',
                      border: '1px solid rgba(255,90,77,0.28)',
                    }}
                  >
                    Bugün
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => stepDay(-1)}
                  aria-label="Önceki gün"
                  className="w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer hover:scale-105 active:scale-95"
                  style={{
                    color: ui.tp,
                    background: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(26,29,36,0.06)',
                    border: `1px solid ${ui.line}`,
                  }}
                >
                  <ChevronLeft size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => stepDay(1)}
                  aria-label="Sonraki gün"
                  className="w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer hover:scale-105 active:scale-95"
                  style={{
                    color: ui.tp,
                    background: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(26,29,36,0.06)',
                    border: `1px solid ${ui.line}`,
                  }}
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>

            {/* Zaman Çizelgesi Satırları (Kademeli Animasyonla Belirir) */}
            <motion.div
              key={selectedDay}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.25 }}
              className="space-y-2.5"
            >
              {entries.map((item, idx) => {
                const { slot, lesson } = item;
                const showLunchBreak = idx === 3;

                return (
                  <React.Fragment key={slot.slot_number}>
                    <motion.div
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.32, delay: idx * 0.035, ease: [0.16, 1, 0.3, 1] }}
                    >
                      {lesson ? (
                        (() => {
                          const theme = getSubjectColor(lesson.color || 'indigo');
                          const badge = getLessonTypeBadge(lesson.lesson_type);

                          return (
                            <div
                              onClick={() => onOpenLesson(lesson)}
                              className="group relative rounded-2xl px-4 py-3.5 transition-all duration-200 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:translate-x-0.5"
                              style={{
                                background: isDark
                                  ? 'linear-gradient(135deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%)'
                                  : 'linear-gradient(135deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.72) 100%)',
                                border: `1px solid ${isDark ? 'rgba(255,255,255,0.09)' : 'rgba(26,29,36,0.07)'}`,
                                boxShadow: isDark ? 'inset 0 1px 0 rgba(255,255,255,0.08)' : 'inset 0 1px 0 #FFFFFF',
                              }}
                            >
                              {/* Sol ince renk vurgusu */}
                              <span
                                aria-hidden="true"
                                className="absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full"
                                style={{ backgroundColor: theme.accent }}
                              />

                              {/* Saat & Sıra */}
                              <div className="flex items-center gap-3.5 sm:w-44 shrink-0 pl-1.5">
                                <span
                                  className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold tabular-nums shrink-0"
                                  style={{
                                    background: `${theme.accent}1E`,
                                    color: theme.accent,
                                    border: `1px solid ${theme.accent}35`,
                                  }}
                                >
                                  {slot.slot_number}
                                </span>
                                <div className="flex items-center gap-1.5 text-xs font-mono font-semibold tabular-nums" style={{ color: ui.tp }}>
                                  <Clock size={12} style={{ color: ui.ts }} />
                                  <span>{slot.start_time} – {slot.end_time}</span>
                                </div>
                              </div>

                              {/* Ders Bilgisi */}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h4 className="text-[14px] font-bold tracking-tight truncate" style={{ color: ui.tp }}>
                                    {lesson.subject_name}
                                  </h4>
                                  <span
                                    className="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                                    style={{
                                      background: `${theme.accent}18`,
                                      color: theme.accent,
                                      border: `1px solid ${theme.accent}30`,
                                    }}
                                  >
                                    {badge.label}
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-3 mt-1 text-[11.5px] font-medium" style={{ color: ui.ts }}>
                                  <span className="inline-flex items-center gap-1">
                                    <User size={11.5} />
                                    {lesson.teacher_name || 'Ders Öğretmeni'}
                                  </span>
                                  <span>•</span>
                                  <span className="inline-flex items-center gap-1">
                                    <Building size={11.5} />
                                    {lesson.classroom || 'Derslik'}
                                  </span>
                                </div>
                              </div>

                              {/* Sağ Detay Oku */}
                              <div className="hidden sm:flex items-center shrink-0 pr-1">
                                <ChevronRight
                                  size={16}
                                  className="transition-transform duration-200 group-hover:translate-x-1"
                                  style={{ color: ui.ts }}
                                />
                              </div>
                            </div>
                          );
                        })()
                      ) : (
                        /* Boş / Serbest Çalışma Slotu — Sade ve Sessiz Hiyerarşi */
                        <div
                          className="rounded-xl px-4 py-2.5 flex items-center gap-3.5 transition-opacity duration-200 opacity-55 hover:opacity-85"
                          style={{
                            border: `1px dashed ${ui.line}`,
                            background: isDark ? 'rgba(255,255,255,0.015)' : 'rgba(26,29,36,0.02)',
                          }}
                        >
                          <span
                            className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-mono font-semibold shrink-0"
                            style={{
                              background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(26,29,36,0.05)',
                              color: ui.ts,
                            }}
                          >
                            {slot.slot_number}
                          </span>
                          <span className="text-xs font-mono tabular-nums shrink-0" style={{ color: ui.ts }}>
                            {slot.start_time} – {slot.end_time}
                          </span>
                          <span className="text-xs font-medium truncate" style={{ color: ui.ts }}>
                            Serbest Çalışma & Bireysel Etüt
                          </span>
                        </div>
                      )}
                    </motion.div>

                    {/* Öğle Arası Minimal Ayıraç */}
                    {showLunchBreak && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.35, delay: 0.16 }}
                        className="py-1.5 flex items-center gap-3"
                      >
                        <div className="flex-1 h-px" style={{ background: ui.line }} />
                        <span
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold"
                          style={{
                            color: ui.ts,
                            background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(26,29,36,0.04)',
                            border: `1px solid ${ui.line}`,
                          }}
                        >
                          <Utensils size={11.5} style={{ color: CORAL }} />
                          <span>12:45 – 13:30 • Öğle Arası</span>
                        </span>
                        <div className="flex-1 h-px" style={{ background: ui.line }} />
                      </motion.div>
                    )}
                  </React.Fragment>
                );
              })}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
