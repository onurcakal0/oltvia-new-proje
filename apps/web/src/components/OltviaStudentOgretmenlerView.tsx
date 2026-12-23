"use client";
import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  GraduationCap,
  Mail,
  MessageSquareText,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { authFetch } from '@/lib/authFetch';
import OltviaMessagesInbox from './OltviaMessaging';

/* ═══════════════════════════════════════════════════════════════════════════
   ÖĞRETMENLER — Sınıf öğretmenleri + okuldaki diğer branşlar
   Tasarım dili: İstikrar Serisi (liquid glass, dönen çerçeve ışığı, mercan/mor vurgu)
   ═══════════════════════════════════════════════════════════════════════════ */

export interface OgretmenlerUi {
  isDark: boolean;
  glass: React.CSSProperties;
  tp: string;
  ts: string;
  tm: string;
  line: string;
  soft: string;
}

interface Lesson {
  day_of_week: number;
  slot_number: number;
  start_time: string;
  end_time: string;
  subject_name: string;
  classroom: string;
}

type TeacherStatus = 'in_class' | 'available' | 'offline';

interface Teacher {
  id: string | null;
  full_name: string;
  title: string;
  subject: string;
  subjects: string[];
  email: string | null;
  avatar_url: string | null;
  status: TeacherStatus;
  status_label: string;
  weekly_hours: number;
  lessons: Lesson[];
  can_ask: boolean;
}

interface TeachersResponse {
  branch: { id: string; name: string };
  class_teachers: Teacher[];
  other_teachers: Teacher[];
}

interface SentQuestion {
  id: string;
  topic: string;
  message_text: string;
  created_at: string;
}

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8001';
const CORAL = 'var(--c-sand)';
const PURPLE = 'var(--c-steel)';

const DAY_NAMES = ['', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
const TOPICS = ['Ders konusu', 'Ödev', 'Sınav', 'Genel'];

const STATUS_META: Record<TeacherStatus, { color: string; label: string }> = {
  in_class: { color: 'var(--sand-ink)', label: 'Derste' },
  available: { color: 'var(--sage-ink)', label: 'Müsait' },
  offline: { color: '#90A4B8', label: 'Mesai dışı' },
};

const AVATAR_GRADIENTS = [
  ['#3A5170', '#52708F'],
  ['#6A5228', '#8F7547'],
  ['#4C6150', '#5F7763'],
  ['#1B263B', '#415A77'],
  ['#6E4D1C', '#93682A'],
  ['#7D3B2B', '#A9523B'],
];

function initialsOf(name: string) {
  const parts = name
    .replace(/\b(Dr|Doç|Prof|Öğr|Uzm)\.?/gi, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toLocaleUpperCase('tr-TR');
  return (parts[0][0] + parts[parts.length - 1][0]).toLocaleUpperCase('tr-TR');
}

function gradientFor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_GRADIENTS[h % AVATAR_GRADIENTS.length];
}

/* ───────────────────────── Ortak yapı taşları ───────────────────────── */

function BorderBeam({ isDark }: { isDark: boolean }) {
  const gradient = isDark
    ? 'conic-gradient(from 0deg, transparent 0deg, transparent 260deg, rgba(65,90,119,0.05) 280deg, rgba(65,90,119,0.35) 315deg, rgba(107,133,159,0.85) 340deg, #FFFFFF 352deg, rgba(255,255,255,0.7) 357deg, transparent 360deg)'
    : 'conic-gradient(from 0deg, transparent 0deg, transparent 260deg, rgba(65,90,119,0.05) 280deg, rgba(65,90,119,0.3) 315deg, rgba(107,133,159,0.7) 340deg, #415A77 352deg, rgba(65,90,119,0.6) 357deg, transparent 360deg)';
  return (
    <div
      className="pointer-events-none absolute inset-0 rounded-[inherit] p-[1.5px] overflow-hidden z-0"
      style={{
        maskImage: 'linear-gradient(#fff 0 0), linear-gradient(#fff 0 0)',
        maskClip: 'content-box, border-box',
        maskComposite: 'exclude',
        WebkitMaskImage: 'linear-gradient(#fff 0 0), linear-gradient(#fff 0 0)',
        WebkitMaskClip: 'content-box, border-box',
        WebkitMaskComposite: 'xor',
      }}
    >
      <div
        className="absolute -inset-[150%] animate-border-beam opacity-70 group-hover:opacity-100 transition-opacity duration-500"
        style={{ animationDuration: '14s', background: gradient, willChange: 'transform' }}
      />
    </div>
  );
}

function Avatar({ t, size = 56, ring = true, ui }: { t: Teacher; size?: number; ring?: boolean; ui: OgretmenlerUi }) {
  const [g1, g2] = gradientFor(t.full_name);
  const meta = STATUS_META[t.status];
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <div
        className="w-full h-full rounded-full flex items-center justify-center overflow-hidden font-black text-white select-none"
        style={{
          background: `linear-gradient(135deg, ${g1} 0%, ${g2} 100%)`,
          fontSize: size * 0.34,
          letterSpacing: '0.02em',
          boxShadow: `0 8px 22px -8px color-mix(in srgb, ${g1} 60%, transparent), inset 0 1px 0 rgba(255,255,255,0.35)`,
        }}
      >
        {t.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={t.avatar_url} alt={t.full_name} className="w-full h-full object-cover" />
        ) : (
          initialsOf(t.full_name)
        )}
      </div>
      {ring && (
        <span
          className="absolute bottom-0 right-0 rounded-full"
          style={{
            width: Math.max(12, size * 0.25),
            height: Math.max(12, size * 0.25),
            background: meta.color,
            border: `2.5px solid ${ui.isDark ? '#0D1B2A' : '#FFFFFF'}`,
            boxShadow: `0 0 10px ${meta.color}`,
          }}
        />
      )}
    </div>
  );
}

function StatusPill({ t, ui }: { t: Teacher; ui: OgretmenlerUi }) {
  const meta = STATUS_META[t.status];
  return (
    <span
      className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-[10.5px] font-bold whitespace-nowrap"
      style={{
        color: ui.isDark ? '#F4F1DE' : '#0D1B2A',
        background: `color-mix(in srgb, ${meta.color} 12%, transparent)`,
        border: `1px solid color-mix(in srgb, ${meta.color} 33%, transparent)`,
      }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: meta.color, boxShadow: `0 0 6px ${meta.color}` }} />
      {t.status === 'in_class' ? 'Şu an derste' : meta.label}
    </span>
  );
}

function SubjectChip({ text, ui }: { text: string; ui: OgretmenlerUi }) {
  return (
    <span
      className="inline-flex items-center h-6 px-2.5 rounded-full text-[10.5px] font-bold uppercase tracking-[0.1em] whitespace-nowrap"
      style={{
        color: ui.isDark ? '#E4EAEE' : '#2F445C',
        background: ui.isDark ? 'rgba(107,133,159,0.14)' : 'rgba(65,90,119,0.08)',
        border: `1px solid ${ui.isDark ? 'rgba(143,164,184,0.28)' : 'rgba(65,90,119,0.20)'}`,
      }}
    >
      {text}
    </span>
  );
}

function SectionHeader({
  ui,
  icon,
  title,
  sub,
  count,
}: {
  ui: OgretmenlerUi;
  icon: React.ReactNode;
  title: string;
  sub: string;
  count: number;
}) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <div
        className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
        style={{ background: 'rgba(183,154,102,0.14)', border: '1px solid rgba(183,154,102,0.34)', color: 'var(--sand-ink)' }}
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="text-[15px] font-bold tracking-tight" style={{ color: ui.tp }}>
          {title}
        </h2>
        <p className="text-[11.5px] font-medium" style={{ color: ui.ts }}>
          {sub}
        </p>
      </div>
      <span
        className="text-[11px] font-black tabular-nums px-2.5 h-6 inline-flex items-center rounded-full"
        style={{ color: ui.tp, background: ui.soft }}
      >
        {count}
      </span>
    </div>
  );
}

/* ───────────────────────── Sınıf öğretmeni kartı ───────────────────────── */

function ClassTeacherCard({
  t,
  ui,
  index,
  onOpen,
  onMessage,
}: {
  t: Teacher;
  ui: OgretmenlerUi;
  index: number;
  onOpen: (tab: DetailTab) => void;
  onMessage: () => void;
}) {
  const nextLesson = useMemo(() => nextLessonOf(t.lessons), [t.lessons]);
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.05, 0.4), duration: 0.35 }}
      className="group relative rounded-[22px] transition-transform duration-300 hover:-translate-y-1 cursor-pointer"
      style={ui.glass}
      onClick={() => onOpen('ders')}
    >
      <BorderBeam isDark={ui.isDark} />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit]"
        style={{ background: 'radial-gradient(70% 90% at 0% 0%, rgba(107,133,159,0.14) 0%, transparent 70%)' }}
      />
      <div className="relative z-10 p-5 flex flex-col h-full">
        <div className="flex items-start gap-4">
          <Avatar t={t} size={60} ui={ui} />
          <div className="min-w-0 flex-1">
            <h3 className="text-[15.5px] font-extrabold tracking-tight leading-tight truncate" style={{ color: ui.tp }}>
              {t.full_name}
            </h3>
            <p className="text-[11.5px] font-medium mt-0.5 truncate" style={{ color: ui.ts }}>
              {t.title}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
              <SubjectChip text={t.subject || 'Ders'} ui={ui} />
              <StatusPill t={t} ui={ui} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 mt-4">
          <div className="rounded-2xl px-3 py-2.5" style={{ background: ui.soft }}>
            <div className="text-[9.5px] font-bold uppercase tracking-[0.14em]" style={{ color: ui.tm }}>
              Haftalık Ders
            </div>
            <div className="text-[15px] font-black tabular-nums mt-0.5" style={{ color: ui.tp }}>
              {t.weekly_hours} <span className="text-[11px] font-semibold" style={{ color: ui.ts }}>saat</span>
            </div>
          </div>
          <div className="rounded-2xl px-3 py-2.5" style={{ background: ui.soft }}>
            <div className="text-[9.5px] font-bold uppercase tracking-[0.14em]" style={{ color: ui.tm }}>
              Sıradaki Ders
            </div>
            <div className="text-[12.5px] font-bold mt-1 truncate" style={{ color: ui.tp }}>
              {nextLesson ? nextLesson.label : '—'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 mt-4 pt-4" style={{ borderTop: `1px solid ${ui.line}` }}>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onMessage();
            }}
            disabled={!t.can_ask}
            className="flex-1 h-9 rounded-full text-[12px] font-bold text-white inline-flex items-center justify-center gap-1.5 transition-transform hover:scale-[1.03] active:scale-95 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              background: 'linear-gradient(135deg, #3A5170 0%, #52708F 100%)',
              boxShadow: '0 8px 20px -8px rgba(65,90,119,0.7), inset 0 1px 0 rgba(255,255,255,0.3)',
            }}
          >
            <MessageSquareText size={14} /> Mesaj Gönder
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onOpen('ders');
            }}
            className="flex-1 h-9 rounded-full text-[12px] font-bold inline-flex items-center justify-center gap-1.5 transition-transform hover:scale-[1.03] active:scale-95 cursor-pointer"
            style={{ color: ui.tp, background: ui.soft, border: `1px solid ${ui.line}` }}
          >
            <BookOpen size={14} /> Ders Bilgileri
          </button>
        </div>
      </div>
    </motion.div>
  );
}

/* ───────────────────────── Diğer branş satırı ───────────────────────── */

function OtherTeacherRow({
  t,
  ui,
  index,
  onOpen,
}: {
  t: Teacher;
  ui: OgretmenlerUi;
  index: number;
  onOpen: () => void;
}) {
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.025, 0.3), duration: 0.3 }}
      onClick={onOpen}
      className="group flex items-center gap-3 text-left rounded-2xl px-3.5 py-3 transition-all hover:-translate-y-0.5 cursor-pointer"
      style={{
        background: ui.isDark ? 'rgba(255,255,255,0.035)' : 'rgba(255,255,255,0.6)',
        border: `1px dashed ${ui.isDark ? 'rgba(255,255,255,0.14)' : 'rgba(13,27,42,0.14)'}`,
      }}
    >
      <Avatar t={t} size={42} ui={ui} />
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-bold truncate" style={{ color: ui.tp }}>
          {t.full_name}
        </div>
        <div className="text-[11px] font-medium truncate" style={{ color: ui.ts }}>
          {t.subject || t.title}
        </div>
      </div>
      <span
        className="text-[10px] font-bold uppercase tracking-[0.1em]"
        style={{ color: STATUS_META[t.status].color }}
      >
        {STATUS_META[t.status].label}
      </span>
    </motion.button>
  );
}

/* ───────────────────────── Yardımcılar ───────────────────────── */

function nextLessonOf(lessons: Lesson[]): { label: string } | null {
  if (!lessons.length) return null;
  const now = new Date();
  const dow = now.getDay() === 0 ? 7 : now.getDay();
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const sorted = [...lessons].sort((a, b) =>
    a.day_of_week !== b.day_of_week ? a.day_of_week - b.day_of_week : a.start_time.localeCompare(b.start_time)
  );
  const upcoming =
    sorted.find((l) => l.day_of_week === dow && l.start_time > hhmm) ||
    sorted.find((l) => l.day_of_week > dow) ||
    sorted[0];
  const dayLabel = upcoming.day_of_week === dow ? 'Bugün' : DAY_NAMES[upcoming.day_of_week].slice(0, 3);
  return { label: `${dayLabel} ${upcoming.start_time}` };
}

type DetailTab = 'ders' | 'iletisim';

/* ───────────────────────── Detay paneli ───────────────────────── */

function TeacherDetail({
  t,
  ui,
  isClassTeacher,
  initialTab,
  onClose,
  onMessage,
}: {
  t: Teacher;
  ui: OgretmenlerUi;
  isClassTeacher: boolean;
  initialTab: DetailTab;
  onClose: () => void;
  onMessage: () => void;
}) {
  const [tab, setTab] = useState<DetailTab>(isClassTeacher ? initialTab : 'iletisim');

  const tabs: { id: DetailTab; label: string; icon: React.ReactNode }[] = [
    ...(isClassTeacher ? [{ id: 'ders' as DetailTab, label: 'Ders Bilgileri', icon: <BookOpen size={14} /> }] : []),
    { id: 'iletisim', label: 'İletişim', icon: <Mail size={14} /> },
  ];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const byDay = useMemo(() => {
    const map: Record<number, Lesson[]> = {};
    t.lessons.forEach((l) => (map[l.day_of_week] = [...(map[l.day_of_week] || []), l]));
    return Object.entries(map)
      .map(([d, ls]) => [Number(d), ls.sort((a, b) => a.start_time.localeCompare(b.start_time))] as [number, Lesson[]])
      .sort((a, b) => a[0] - b[0]);
  }, [t.lessons]);

  const todayDow = new Date().getDay() === 0 ? 7 : new Date().getDay();

  return (
    <motion.div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div
        className="absolute inset-0"
        style={{ background: ui.isDark ? 'rgba(8,17,27,0.72)' : 'rgba(13,27,42,0.35)', backdropFilter: 'blur(6px)' }}
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 320, damping: 30 }}
        className="group relative w-full max-w-[640px] max-h-[88vh] rounded-[26px] overflow-hidden flex flex-col"
        style={{
          ...ui.glass,
          background: ui.isDark
            ? 'linear-gradient(135deg, rgba(16,30,47,0.96) 0%, rgba(13,27,42,0.96) 100%)'
            : 'linear-gradient(135deg, rgba(255,255,255,0.98) 0%, rgba(248,245,231,0.96) 100%)',
        }}
      >
        <BorderBeam isDark={ui.isDark} />
        <div className="relative z-10 flex flex-col min-h-0">
          {/* Başlık */}
          <div className="flex items-start gap-4 p-6 pb-4">
            <Avatar t={t} size={64} ui={ui} />
            <div className="min-w-0 flex-1">
              <h2 className="text-[19px] font-black tracking-tight leading-tight" style={{ color: ui.tp }}>
                {t.full_name}
              </h2>
              <p className="text-[12px] font-medium mt-0.5" style={{ color: ui.ts }}>
                {t.title}
                {t.subject ? ` · ${t.subject}` : ''}
              </p>
              <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                <StatusPill t={t} ui={ui} />
                {isClassTeacher && <SubjectChip text="Sınıf Öğretmenin" ui={ui} />}
              </div>
            </div>
            <button
              onClick={onClose}
              aria-label="Kapat"
              className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              style={{ background: ui.soft, color: ui.ts }}
            >
              <X size={16} />
            </button>
          </div>

          {/* Sekmeler + Mesaj butonu */}
          <div className="px-6 flex items-center justify-between gap-3 flex-wrap">
            <div className="inline-flex p-1 rounded-full gap-1" style={{ background: ui.soft }}>
              {tabs.map((x) => {
                const active = tab === x.id;
                return (
                  <button
                    key={x.id}
                    onClick={() => setTab(x.id)}
                    className="h-8 px-3.5 rounded-full text-[12px] font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer"
                    style={{
                      color: active ? '#fff' : ui.ts,
                      background: active ? 'linear-gradient(135deg, #3A5170 0%, #52708F 100%)' : 'transparent',
                      boxShadow: active ? '0 6px 16px -6px rgba(65,90,119,0.7)' : 'none',
                    }}
                  >
                    {x.icon}
                    {x.label}
                  </button>
                );
              })}
            </div>
            {t.can_ask && (
              <button
                onClick={onMessage}
                className="h-9 px-4 rounded-full text-[12px] font-bold text-white inline-flex items-center gap-1.5 cursor-pointer transition-transform hover:scale-[1.03] active:scale-95"
                style={{
                  background: 'linear-gradient(135deg, #6A5228 0%, #8B7346 100%)',
                  boxShadow: '0 8px 20px -8px rgba(183,154,102,0.7)',
                }}
              >
                <MessageSquareText size={14} /> Mesaj Gönder
              </button>
            )}
          </div>

          {/* İçerik */}
          <div className="p-6 pt-5 overflow-y-auto [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full">
            {tab === 'ders' && isClassTeacher && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { k: 'Ders', v: t.subjects.join(', ') || t.subject || '—' },
                    { k: 'Haftalık', v: `${t.weekly_hours} saat` },
                    { k: 'Gün', v: `${byDay.length} gün` },
                  ].map((x) => (
                    <div key={x.k} className="rounded-2xl px-3 py-2.5" style={{ background: ui.soft }}>
                      <div className="text-[9.5px] font-bold uppercase tracking-[0.14em]" style={{ color: ui.tm }}>
                        {x.k}
                      </div>
                      <div className="text-[13px] font-extrabold mt-0.5 truncate" style={{ color: ui.tp }}>
                        {x.v}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="space-y-2">
                  {byDay.map(([d, ls]) => (
                    <div
                      key={d}
                      className="flex items-start gap-3 rounded-2xl px-3.5 py-3"
                      style={{
                        background: d === todayDow ? 'rgba(183,154,102,0.08)' : ui.soft,
                        border: `1px solid ${d === todayDow ? 'rgba(183,154,102,0.3)' : 'transparent'}`,
                      }}
                    >
                      <div className="w-20 shrink-0 text-[12px] font-extrabold" style={{ color: d === todayDow ? CORAL : ui.tp }}>
                        {DAY_NAMES[d]}
                        {d === todayDow && <div className="text-[9px] font-bold uppercase tracking-[0.14em]">Bugün</div>}
                      </div>
                      <div className="flex-1 flex flex-wrap gap-1.5">
                        {ls.map((l) => (
                          <span
                            key={`${l.day_of_week}-${l.slot_number}`}
                            className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[11px] font-semibold"
                            style={{ color: ui.tp, background: ui.isDark ? 'rgba(255,255,255,0.06)' : '#fff', border: `1px solid ${ui.line}` }}
                          >
                            <Clock size={11} style={{ color: ui.ts }} />
                            {l.start_time}–{l.end_time}
                            {l.classroom ? <span style={{ color: ui.ts }}>· {l.classroom}</span> : null}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                  {byDay.length === 0 && (
                    <p className="text-[12.5px] font-medium" style={{ color: ui.ts }}>
                      Bu öğretmen için ders programı bulunamadı.
                    </p>
                  )}
                </div>
              </div>
            )}

            {tab === 'iletisim' && (
              <div className="space-y-3">
                <div className="flex items-center gap-3 rounded-2xl px-4 py-3.5" style={{ background: ui.soft }}>
                  <Mail size={16} style={{ color: 'var(--steel-ink)' }} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[9.5px] font-bold uppercase tracking-[0.14em]" style={{ color: ui.tm }}>
                      E-posta
                    </div>
                    <div className="text-[13px] font-bold truncate" style={{ color: ui.tp }}>
                      {t.email || 'Paylaşılmadı'}
                    </div>
                  </div>
                  {t.email && (
                    <a
                      href={`mailto:${t.email}`}
                      className="h-8 px-3.5 rounded-full text-[11.5px] font-bold inline-flex items-center"
                      style={{ color: ui.tp, border: `1px solid ${ui.line}` }}
                    >
                      Yaz
                    </a>
                  )}
                </div>
                <div className="flex items-center gap-3 rounded-2xl px-4 py-3.5" style={{ background: ui.soft }}>
                  <Sparkles size={16} style={{ color: 'var(--sand-ink)' }} />
                  <p className="text-[12.5px] font-medium" style={{ color: ui.ts }}>
                    En hızlı yanıt için <b style={{ color: ui.tp }}>Mesaj Gönder</b>'i kullan; metin, fotoğraf, video veya ses kaydı paylaşabilirsin.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ───────────────────────── Sayfa ───────────────────────── */

export default function OltviaStudentOgretmenlerView({ ui }: { ui: OgretmenlerUi }) {
  const [data, setData] = useState<TeachersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<{ t: Teacher; classTeacher: boolean; tab: DetailTab } | null>(null);
  const [view, setView] = useState<'list' | 'inbox'>('list');
  const [focusThread, setFocusThread] = useState<string | null>(null);
  const [unread, setUnread] = useState(0);
  const [chatError, setChatError] = useState<string | null>(null);

  // Okunmamış mesaj rozeti (gelen kutusu açık değilken de güncel kalsın)
  useEffect(() => {
    let alive = true;
    const tick = () =>
      authFetch(`${BACKEND_URL}/api/v1/messaging/unread-count`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => alive && d && setUnread(d.unread || 0))
        .catch(() => {});
    tick();
    const id = setInterval(() => document.visibilityState === 'visible' && tick(), 10000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  const openChat = async (t: Teacher) => {
    if (!t.id) return;
    setChatError(null);
    try {
      const res = await authFetch(`${BACKEND_URL}/api/v1/messaging/threads`, {
        method: 'POST',
        body: JSON.stringify({ peer_user_id: t.id }),
      });
      if (!res.ok) throw new Error('thread');
      const th = await res.json();
      setFocusThread(th.id);
      setOpen(null);
      setView('inbox');
    } catch {
      setChatError('Sohbet başlatılamadı. Lütfen tekrar dene.');
    }
  };

  const load = async () => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await authFetch(`${BACKEND_URL}/api/v1/student/teachers`);
      if (!res.ok) throw new Error('load');
      setData(await res.json());
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const match = (t: Teacher) => {
    const q = query.trim().toLocaleLowerCase('tr-TR');
    if (!q) return true;
    return (t.full_name + ' ' + t.subject + ' ' + t.subjects.join(' ')).toLocaleLowerCase('tr-TR').includes(q);
  };

  const classTeachers = (data?.class_teachers || []).filter(match);
  const others = (data?.other_teachers || []).filter(match);
  const all = [...(data?.class_teachers || []), ...(data?.other_teachers || [])];
  const availableCount = all.filter((t) => t.status === 'available').length;

  return (
    <div className="space-y-7 pb-16">
      {/* Başlık */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight" style={{ color: ui.tp }}>
            Öğretmenler
          </h1>
          <p className="text-xs sm:text-sm font-medium mt-1 max-w-2xl" style={{ color: ui.ts }}>
            Sınıfına giren öğretmenlere mesaj yaz, ders bilgilerine bak; okuldaki diğer branşları keşfet.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0 flex-wrap">
          <div className="inline-flex p-1 rounded-full gap-1" style={{ background: ui.soft }}>
            {([
              { id: 'list', label: 'Öğretmenler', icon: <Users size={14} /> },
              { id: 'inbox', label: 'Mesajlarım', icon: <MessageSquareText size={14} /> },
            ] as const).map((x) => {
              const active = view === x.id;
              return (
                <button
                  key={x.id}
                  onClick={() => setView(x.id)}
                  className="relative h-9 px-4 rounded-full text-[12px] font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer"
                  style={{
                    color: active ? '#fff' : ui.ts,
                    background: active ? 'linear-gradient(135deg, #3A5170 0%, #52708F 100%)' : 'transparent',
                    boxShadow: active ? '0 6px 16px -6px rgba(65,90,119,0.7)' : 'none',
                  }}
                >
                  {x.icon}
                  {x.label}
                  {x.id === 'inbox' && unread > 0 && (
                    <span
                      className="min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-black text-[#0D1B2A] inline-flex items-center justify-center"
                      style={{ background: CORAL, boxShadow: '0 3px 8px -2px rgba(183,154,102,0.8)' }}
                    >
                      {unread}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div
            className="relative flex items-center gap-3 pl-2.5 pr-4 py-2 rounded-full select-none overflow-hidden"
            style={ui.glass}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{ background: 'radial-gradient(60% 120% at 14% 50%, rgba(183,154,102,0.16) 0%, transparent 70%)' }}
            />
            <div
              className="relative z-10 w-8 h-8 rounded-full flex items-center justify-center shrink-0"
              style={{ background: 'rgba(183,154,102,0.14)', border: '1px solid rgba(183,154,102,0.34)', boxShadow: '0 0 14px -2px rgba(183,154,102,0.45)' }}
            >
              <GraduationCap size={15} strokeWidth={2.2} style={{ color: 'var(--sand-ink)' }} />
            </div>
            <div className="relative z-10 text-left leading-tight">
              <span className="text-[9.5px] font-bold uppercase tracking-[0.14em] block" style={{ color: ui.ts }}>
                Şu An Müsait
              </span>
              <strong className="text-[13px] font-black tabular-nums block mt-0.5" style={{ color: ui.tp }}>
                {availableCount} / {all.length} Öğretmen
              </strong>
            </div>
          </div>
        </div>
      </div>

      {chatError && (
        <p className="text-[12px] font-bold" style={{ color: 'var(--sand-ink)' }}>
          {chatError}
        </p>
      )}

      {view === 'inbox' ? (
        <OltviaMessagesInbox ui={ui} viewer="student" focusThreadId={focusThread} onUnreadChange={setUnread} />
      ) : (
      <>
      {/* Arama */}
      <div
        className="flex items-center gap-2.5 h-11 px-4 rounded-full max-w-md"
        style={{ background: ui.soft, border: `1px solid ${ui.line}` }}
      >
        <Search size={15} style={{ color: ui.ts }} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Öğretmen veya branş ara…"
          className="flex-1 bg-transparent outline-none text-[13px] font-medium"
          style={{ color: ui.tp }}
        />
        {query && (
          <button onClick={() => setQuery('')} className="cursor-pointer" style={{ color: ui.ts }} aria-label="Temizle">
            <X size={14} />
          </button>
        )}
      </div>

      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[230px] rounded-[22px] animate-pulse" style={{ background: ui.soft }} />
          ))}
        </div>
      )}

      {!loading && failed && (
        <div className="relative rounded-[22px] p-8 text-center" style={ui.glass}>
          <p className="text-[13.5px] font-bold" style={{ color: ui.tp }}>
            Öğretmen listesi yüklenemedi.
          </p>
          <button
            onClick={load}
            className="mt-4 h-9 px-5 rounded-full text-[12px] font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
            style={{ background: 'linear-gradient(135deg, #3A5170 0%, #52708F 100%)' }}
          >
            <RefreshCw size={13} /> Tekrar Dene
          </button>
        </div>
      )}

      {!loading && !failed && data && (
        <>
          {/* Sınıf öğretmenleri */}
          <section>
            <SectionHeader
              ui={ui}
              icon={<Users size={16} />}
              title={data.branch?.name ? `${data.branch.name} Sınıf Öğretmenlerin` : 'Sınıf Öğretmenlerin'}
              sub="Dersine giren öğretmenler"
              count={classTeachers.length}
            />
            {classTeachers.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {classTeachers.map((t, i) => (
                  <ClassTeacherCard
                    key={t.id || t.full_name}
                    t={t}
                    ui={ui}
                    index={i}
                    onOpen={(tab) => setOpen({ t, classTeacher: true, tab })}
                    onMessage={() => openChat(t)}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-[22px] p-8 text-center text-[13px] font-medium" style={{ ...ui.glass, color: ui.ts }}>
                {query ? 'Aramanla eşleşen sınıf öğretmeni yok.' : 'Sınıfın için henüz ders programı tanımlanmamış.'}
              </div>
            )}
          </section>

          {/* Diğer branşlar */}
          {(others.length > 0 || !query) && (
            <section>
              <SectionHeader
                ui={ui}
                icon={<CalendarDays size={16} />}
                title="Okuldaki Diğer Branşlar"
                sub="Sınıfına girmeyen ama okulunda görev yapan öğretmenler"
                count={others.length}
              />
              {others.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {others.map((t, i) => (
                    <OtherTeacherRow
                      key={t.id || t.full_name}
                      t={t}
                      ui={ui}
                      index={i}
                      onOpen={() => setOpen({ t, classTeacher: false, tab: 'iletisim' })}
                    />
                  ))}
                </div>
              ) : (
                <div className="rounded-[22px] p-6 text-center text-[13px] font-medium" style={{ background: ui.soft, color: ui.ts }}>
                  Okulunda başka branş öğretmeni bulunmuyor.
                </div>
              )}
            </section>
          )}
        </>
      )}
      </>
      )}

      <AnimatePresence>
        {open && (
          <TeacherDetail
            key={open.t.id || open.t.full_name}
            t={open.t}
            ui={ui}
            isClassTeacher={open.classTeacher}
            initialTab={open.tab}
            onClose={() => setOpen(null)}
            onMessage={() => openChat(open.t)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
