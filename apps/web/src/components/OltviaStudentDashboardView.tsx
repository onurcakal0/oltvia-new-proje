"use client";
import React, { useRef, useState, useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { authFetch } from '@/lib/authFetch';
import OltviaStudentSinavSonuclariView from '@/components/OltviaStudentSinavSonuclariView';
import {
  AlertCircle,
  Bell,
  BookOpen,
  Building,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Filter,
  Flame,
  GraduationCap,
  Layers,
  Mail,
  MapPin,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  User,
  X,
  Utensils,
  Phone,
  Bus,
  Star,
  Download,
  FileText,
  Award,
  Info,
  ExternalLink,
  Play,
} from 'lucide-react';
import { SidebarTheme } from './OltviaStudentSidebar';
import OltviaZKitapPortal from './OltviaZKitapPortal';
import OltviaStudentRehberlikView from './OltviaStudentRehberlikView';
import OltviaStudentZincirVeHedefView from './OltviaStudentZincirVeHedefView';
import OltviaStudentSiralamamView from './OltviaStudentSiralamamView';

/* ═══════════════════════════════════════════════════════════════════════════
   ORTAK TASARIM ALTYAPISI (Liquid Glass + Kayan Çerçeve Işığı)
   ═══════════════════════════════════════════════════════════════════════════ */

interface Ui {
  isDark: boolean;
  glass: React.CSSProperties;
  tp: string; // birincil metin
  ts: string; // ikincil metin
  tm: string; // soluk metin
  line: string; // ayraç / kılavuz çizgisi
  soft: string; // yumuşak zemin
}

type BeamColor = 'purple' | 'coral';

/** Ana sayfadaki kart çerçevesinde dönen LED ışığı (landing page BorderBeam ile aynı mantık) */
function BorderBeam({
  isDark,
  color = 'purple',
  duration = '14s',
  delay = '0s',
}: {
  isDark: boolean;
  color?: BeamColor;
  duration?: string;
  delay?: string;
}) {
  const gradient =
    color === 'coral'
      ? isDark
        ? 'conic-gradient(from 0deg, transparent 0deg, transparent 260deg, rgba(255,90,77,0.05) 280deg, rgba(255,90,77,0.35) 315deg, rgba(255,90,77,0.85) 340deg, #ffffff 352deg, rgba(255,255,255,0.7) 357deg, transparent 360deg)'
        : 'conic-gradient(from 0deg, transparent 0deg, transparent 260deg, rgba(255,90,77,0.05) 280deg, rgba(255,90,77,0.3) 315deg, rgba(255,90,77,0.7) 340deg, #FF5A4D 352deg, rgba(255,90,77,0.6) 357deg, transparent 360deg)'
      : isDark
      ? 'conic-gradient(from 0deg, transparent 0deg, transparent 260deg, rgba(91,63,217,0.05) 280deg, rgba(91,63,217,0.35) 315deg, rgba(139,92,246,0.85) 340deg, #ffffff 352deg, rgba(255,255,255,0.7) 357deg, transparent 360deg)'
      : 'conic-gradient(from 0deg, transparent 0deg, transparent 260deg, rgba(91,63,217,0.05) 280deg, rgba(91,63,217,0.3) 315deg, rgba(139,92,246,0.7) 340deg, #5B3FD9 352deg, rgba(91,63,217,0.6) 357deg, transparent 360deg)';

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
        className="absolute -inset-[150%] animate-border-beam opacity-80 group-hover:opacity-100 transition-opacity duration-500"
        style={{
          animationDuration: duration,
          animationDelay: delay,
          background: gradient,
          filter: isDark
            ? 'drop-shadow(0 0 6px rgba(139,92,246,0.5))'
            : 'drop-shadow(0 0 4px rgba(91,63,217,0.3))',
        }}
      />
    </div>
  );
}

function Card({
  ui,
  children,
  className = '',
  beam = 'purple',
  delay = '0s',
  style,
  onClick,
}: {
  ui: Ui;
  children: React.ReactNode;
  className?: string;
  beam?: BeamColor;
  delay?: string;
  style?: React.CSSProperties;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={'group relative rounded-[22px] ' + className}
      style={{ ...ui.glass, ...style }}
    >
      <BorderBeam isDark={ui.isDark} color={beam} delay={delay} />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

function CardTitle({
  ui,
  title,
  sub,
  right,
}: {
  ui: Ui;
  title: string;
  sub?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 mb-4">
      <div className="min-w-0">
        <h3 className="text-[15px] font-bold tracking-tight" style={{ color: ui.tp }}>
          {title}
        </h3>
        {sub && (
          <p className="text-[11.5px] font-medium mt-0.5" style={{ color: ui.ts }}>
            {sub}
          </p>
        )}
      </div>
      {right}
    </div>
  );
}

function Pill({
  ui,
  children,
  tone = 'purple',
}: {
  ui: Ui;
  children: React.ReactNode;
  tone?: 'purple' | 'coral' | 'green' | 'amber' | 'neutral';
}) {
  const map = {
    purple: { bg: ui.isDark ? 'rgba(139,92,246,0.18)' : 'rgba(91,63,217,0.10)', fg: ui.isDark ? '#C4B5FD' : '#5B3FD9' },
    coral: { bg: 'rgba(255,90,77,0.14)', fg: '#FF5A4D' },
    green: { bg: 'rgba(16,185,129,0.15)', fg: ui.isDark ? '#34D399' : '#059669' },
    amber: { bg: 'rgba(245,158,11,0.15)', fg: ui.isDark ? '#FBBF24' : '#B45309' },
    neutral: { bg: ui.soft, fg: ui.ts },
  }[tone];
  return (
    <span
      className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap"
      style={{ backgroundColor: map.bg, color: map.fg }}
    >
      {children}
    </span>
  );
}

function PageHeader({
  ui,
  title,
  sub,
  right,
}: {
  ui: Ui;
  title: string;
  sub: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex items-end justify-between flex-wrap gap-3 mb-5">
      <div>
        <h1 className="text-[26px] font-black tracking-tight leading-tight" style={{ color: ui.tp }}>
          {title}
        </h1>
        <p className="text-[13px] font-medium mt-1" style={{ color: ui.ts }}>
          {sub}
        </p>
      </div>
      {right}
    </div>
  );
}

function ProgressBar({ ui, value, from = '#5B3FD9', to = '#8B5CF6' }: { ui: Ui; value: number; from?: string; to?: string }) {
  return (
    <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: ui.soft }}>
      <div
        className="h-full rounded-full transition-all duration-700"
        style={{ width: Math.min(100, Math.max(0, value)) + '%', background: `linear-gradient(90deg, ${from} 0%, ${to} 100%)` }}
      />
    </div>
  );
}

/** Noktalardan yumuşak (bezier) yol üretir */
function smoothPath(pts: [number, number][]) {
  if (pts.length < 2) return '';
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2[0]} ${p2[1]}`;
  }
  return d;
}

function AreaChart({
  ui,
  values,
  labels,
  id,
  height = 170,
}: {
  ui: Ui;
  values: number[];
  labels: string[];
  id: string;
  height?: number;
}) {
  const W = 400;
  const H = 150;
  const max = Math.max(...values) * 1.15;
  const min = Math.min(...values) * 0.6;
  const pts: [number, number][] = values.map((v, i) => [
    10 + (i * (W - 20)) / (values.length - 1),
    H - ((v - min) / (max - min)) * (H - 20) - 5,
  ]);
  const line = smoothPath(pts);
  const peak = pts[values.indexOf(Math.max(...values))];
  return (
    <div className="relative w-full" style={{ height }}>
      <svg viewBox={`0 0 ${W} ${H + 10}`} className="w-full h-full overflow-visible" preserveAspectRatio="none">
        <defs>
          <linearGradient id={id + '-fill'} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#5B3FD9" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={id + '-stroke'} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#A78BFA" />
            <stop offset="55%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#C4B5FD" />
          </linearGradient>
        </defs>
        {[30, 70, 110].map((y) => (
          <line key={y} x1="0" y1={y} x2={W} y2={y} stroke={ui.line} strokeDasharray="3 4" />
        ))}
        <path d={`${line} L ${pts[pts.length - 1][0]} ${H} L ${pts[0][0]} ${H} Z`} fill={`url(#${id}-fill)`} />
        <path d={line} fill="none" stroke={`url(#${id}-stroke)`} strokeWidth="3" strokeLinecap="round" />
        <circle cx={peak[0]} cy={peak[1]} r="5" fill="#fff" stroke="#8B5CF6" strokeWidth="3" />
      </svg>
      <div className="absolute inset-x-0 bottom-0 flex justify-between px-1 text-[11px] font-semibold" style={{ color: ui.tm }}>
        {labels.map((l) => (
          <span key={l}>{l}</span>
        ))}
      </div>
    </div>
  );
}

function Ring({ ui, pct, color, size = 56, label }: { ui: Ui; pct: number; color: string; size?: number; label?: string }) {
  const r = size / 2 - 5;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke={ui.soft} strokeWidth="4.5" fill="transparent" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth="4.5"
          fill="transparent"
          strokeDasharray={c}
          strokeDashoffset={c - (pct / 100) * c}
          strokeLinecap="round"
          className="transition-all duration-700"
        />
      </svg>
      <span className="absolute text-[11px] font-bold" style={{ color: ui.tp }}>
        {label ?? pct + '%'}
      </span>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   ANA GÖRÜNÜM
   ═══════════════════════════════════════════════════════════════════════════ */

export interface StudentUser {
  id?: string;
  full_name?: string;
  student_number?: string;
  class_name?: string;
  grade?: string;
  email?: string;
  phone_number?: string;
  tenant_name?: string;
  tenant_code?: string;
  schema_name?: string;
}

interface OltviaStudentDashboardViewProps {
  activeTab: string;
  theme: SidebarTheme;
  isExpanded: boolean;
}

export default function OltviaStudentDashboardView({ activeTab, theme, isExpanded }: OltviaStudentDashboardViewProps) {
  const isDark = theme === 'dark';

  // Giriş yapan aktif öğrenci profili (Backend & LocalStorage)
  const [studentUser, setStudentUser] = useState<StudentUser | null>(null);

  useEffect(() => {
    // 1. Önbellekten anında yükle (gecikmesiz render)
    try {
      const raw = localStorage.getItem('oltvia_user');
      if (raw) {
        setStudentUser(JSON.parse(raw));
      }
    } catch {
      // ignore
    }

    // 2. Backend /api/v1/auth/me üzerinden güncel veriyi doğrula
    const token = localStorage.getItem('oltvia_token') || localStorage.getItem('edux_token');
    if (token) {
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8001';
      authFetch(`${backendUrl}/api/v1/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data && data.full_name) {
          setStudentUser(data);
          localStorage.setItem('oltvia_user', JSON.stringify(data));
        }
      })
      .catch(() => {
        // Ağ hatası durumunda önbellekteki veri kullanılır
      });
    }
  }, []);

  const ui: Ui = {
    isDark,
    glass: {
      background: isDark
        ? 'linear-gradient(135deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0.025) 100%)'
        : 'linear-gradient(135deg, rgba(255,255,255,0.86) 0%, rgba(255,255,255,0.58) 100%)',
      border: isDark ? '1px solid rgba(255,255,255,0.10)' : '1px solid rgba(255,255,255,0.95)',
      boxShadow: isDark
        ? '0 12px 36px -8px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.14)'
        : '0 10px 30px -8px rgba(26,29,36,0.09), inset 0 1px 0 rgba(255,255,255,1)',
      backdropFilter: 'blur(26px) saturate(180%)',
      WebkitBackdropFilter: 'blur(26px) saturate(180%)',
    },
    tp: isDark ? '#F3F5F8' : '#1A1D24',
    ts: isDark ? 'rgba(243,245,248,0.58)' : 'rgba(26,29,36,0.58)',
    tm: isDark ? 'rgba(243,245,248,0.38)' : 'rgba(26,29,36,0.40)',
    line: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(26,29,36,0.08)',
    soft: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(26,29,36,0.06)',
  };

  const views: Record<string, React.ReactNode> = {
    'ana-sayfa': <AnaSayfa ui={ui} user={studentUser} />,
    'ders-programi': <DersProgrami ui={ui} />,
    'gunluk-ilerleme': <GunlukIlerleme ui={ui} />,
    'gorevler-odevler': <GorevlerOdevler ui={ui} />,
    oltvia: <OltvaiAsistan ui={ui} />,
    'sinav-sonuclari': <SinavSonuclari ui={ui} />,
    'yks-not-analizi': <YksNotAnalizi ui={ui} />,
    'detayli-rapor': <DetayliRapor ui={ui} />,
    okulum: <Okulum ui={ui} />,
    ogretmenler: <Ogretmenler ui={ui} />,
    'rehberlik-pdr': <Rehberlik ui={ui} />,
    ayarlar: <Ayarlar ui={ui} />,
    // Profil menüsünden açılan 3 bağımsız yeni sekme
    profilim: <Profilim ui={ui} user={studentUser} />,
    'zincir-ve-hedef': <ZincirVeHedef ui={ui} />,
    siralamam: <Siralamam ui={ui} />,
  };

  return (
    <div
      className="absolute top-[84px] bottom-0 left-0 right-0 overflow-y-auto overflow-x-hidden pt-4 pb-10 transition-all duration-300 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full"
      style={{
        paddingLeft: isExpanded ? '332px' : '116px',
        paddingRight: isExpanded ? '48px' : '36px',
        scrollbarColor: isDark ? 'rgba(255,255,255,0.15) transparent' : 'rgba(0,0,0,0.12) transparent',
      }}
    >
      <div className="max-w-[1360px] mx-auto w-full px-2 sm:px-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            {views[activeTab] ?? views['ana-sayfa']}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   1. ANA SAYFA
   ═══════════════════════════════════════════════════════════════════════════ */
function AnaSayfa({ ui, user }: { ui: Ui; user: StudentUser | null }) {
  const rawFullName = user?.full_name?.trim() || 'Mustafa Onur Çakal';
  const formattedWords = rawFullName
    .split(/\s+/)
    .map(w => w.charAt(0).toLocaleUpperCase('tr-TR') + w.slice(1).toLocaleLowerCase('tr-TR'));
  const firstName = formattedWords[0] || 'Öğrenci';

  const className = user?.class_name || '12-A';
  const schoolName = user?.tenant_name || 'İstanbul Oltvia Lisesi';
  const onlineSubtitle = `● Çevrimiçi • ${className} • ${schoolName}`;

  return (
    <>
      <PageHeader
        ui={ui}
        title={`Hoş geldin, ${firstName} 👋`}
        sub="Bugün hedeflerine odaklanmaya hazırsın. Çalışmalarını ve derslerini buradan takip edebilirsin."
        right={<Pill ui={ui} tone="green">{onlineSubtitle}</Pill>}
      />
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   2. DERS PROGRAMI (7 Günlük Haftalık Çizelge 09:00 - 18:00)
   ═══════════════════════════════════════════════════════════════════════════ */
interface TimeSlot {
  slot_number: number;
  start_time: string;
  end_time: string;
  label: string;
}

interface DayInfo {
  day_number: number;
  name: string;
  short: string;
  is_weekend: boolean;
}

interface ScheduleEntry {
  id: string;
  day_of_week: number;
  slot_number: number;
  subject_name: string;
  teacher_name: string;
  classroom: string;
  lesson_type: string;
  color: string;
  notes?: string;
}

interface TimetableData {
  school: { name: string; code: string };
  branch: { name: string; grade_level: number };
  term: string;
  time_config: {
    start_hour: string;
    end_hour: string;
    lesson_duration_min: number;
    break_duration_min: number;
    lunch_break_duration_min: number;
    daily_lesson_count: number;
  };
  time_slots: TimeSlot[];
  days: DayInfo[];
  schedule: ScheduleEntry[];
  matrix: Record<string, Record<string, ScheduleEntry>>;
}

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8001";

function DersProgrami({ ui }: { ui: Ui }) {
  const isDark = ui.isDark;
  const [data, setData] = useState<TimetableData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<"day" | "week">("day"); // Lise öğrencisi için gün odaklı minimal akış
  const [filterType, setFilterType] = useState<"all" | "lecture" | "study" | "exam">("all");
  const [selectedLesson, setSelectedLesson] = useState<ScheduleEntry | null>(null);

  // Gün hesaplaması (1: Pazartesi ... 7: Pazar)
  const todayDay = useMemo(() => {
    const todayJs = new Date().getDay();
    return todayJs === 0 ? 7 : todayJs;
  }, []);

  const [selectedDay, setSelectedDay] = useState<number>(todayDay);

  const fetchTimetable = async () => {
    setLoading(true);
    try {
      const activeSchoolCode =
        (typeof window !== "undefined" && localStorage.getItem("oltvia_active_school_code")) || "IST-101";

      const urls = [
        `${BACKEND_URL}/api/v1/student/timetable?school_code=${encodeURIComponent(activeSchoolCode)}`,
        `${BACKEND_URL}/api/student/timetable?school_code=${encodeURIComponent(activeSchoolCode)}`,
      ];

      let resData: TimetableData | null = null;
      for (const url of urls) {
        try {
          const res = await authFetch(url);
          if (res.ok) {
            resData = await res.json();
            break;
          }
        } catch {
          // sonraki url
        }
      }

      if (resData && resData.time_slots) {
        setData(resData);
      }
    } catch (err) {
      console.error("Ders programı yüklenirken hata:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTimetable();
  }, []);

  const days: DayInfo[] = data?.days || [
    { day_number: 1, name: "Pazartesi", short: "Pzt", is_weekend: false },
    { day_number: 2, name: "Salı", short: "Sal", is_weekend: false },
    { day_number: 3, name: "Çarşamba", short: "Çar", is_weekend: false },
    { day_number: 4, name: "Perşembe", short: "Per", is_weekend: false },
    { day_number: 5, name: "Cuma", short: "Cum", is_weekend: false },
    { day_number: 6, name: "Cumartesi", short: "Cmt", is_weekend: true },
    { day_number: 7, name: "Pazar", short: "Paz", is_weekend: true },
  ];

  const timeSlots: TimeSlot[] = data?.time_slots || [
    { slot_number: 1, start_time: "09:00", end_time: "09:45", label: "1. Ders" },
    { slot_number: 2, start_time: "10:00", end_time: "10:45", label: "2. Ders" },
    { slot_number: 3, start_time: "11:00", end_time: "11:45", label: "3. Ders" },
    { slot_number: 4, start_time: "12:00", end_time: "12:45", label: "4. Ders" },
    { slot_number: 5, start_time: "13:30", end_time: "14:15", label: "5. Ders" },
    { slot_number: 6, start_time: "14:30", end_time: "15:15", label: "6. Ders" },
    { slot_number: 7, start_time: "15:30", end_time: "16:15", label: "7. Ders" },
    { slot_number: 8, start_time: "16:30", end_time: "17:15", label: "8. Ders" },
    { slot_number: 9, start_time: "17:30", end_time: "18:15", label: "9. Ders (Etüt)" },
  ];

  const branchTitle = data?.branch?.name || "12-A Sayısal";
  const schoolTitle = data?.school?.name || "İstanbul OLTVIA Koleji";
  const startHour = data?.time_config?.start_hour || "09:00";
  const endHour = data?.time_config?.end_hour || "18:00";

  // Renk Paleti - Lise Öğrencisi İçin Gözü Yormayan Modern Pastel & Canlı Tonlar
  const getSubjectColor = (colorName: string = "indigo") => {
    const palette: Record<string, {
      cardBg: string;
      accent: string;
      text: string;
      pillBg: string;
      border: string;
    }> = {
      indigo: {
        cardBg: isDark ? "rgba(99, 102, 241, 0.10)" : "#F5F7FF",
        accent: "#6366F1",
        text: isDark ? "#C7D2FE" : "#312E81",
        pillBg: isDark ? "rgba(99, 102, 241, 0.22)" : "#E0E7FF",
        border: isDark ? "rgba(99, 102, 241, 0.28)" : "#C7D2FE",
      },
      cyan: {
        cardBg: isDark ? "rgba(6, 182, 212, 0.10)" : "#F0FDFA",
        accent: "#06B6D4",
        text: isDark ? "#A5F3FC" : "#164E63",
        pillBg: isDark ? "rgba(6, 182, 212, 0.22)" : "#CCFBF1",
        border: isDark ? "rgba(6, 182, 212, 0.28)" : "#99F6E4",
      },
      emerald: {
        cardBg: isDark ? "rgba(16, 185, 129, 0.10)" : "#F0FDF4",
        accent: "#10B981",
        text: isDark ? "#A7F3D0" : "#064E3B",
        pillBg: isDark ? "rgba(16, 185, 129, 0.22)" : "#D1FAE5",
        border: isDark ? "rgba(16, 185, 129, 0.28)" : "#A7F3D0",
      },
      purple: {
        cardBg: isDark ? "rgba(168, 85, 247, 0.10)" : "#FAF5FF",
        accent: "#A855F7",
        text: isDark ? "#E9D5FF" : "#581C87",
        pillBg: isDark ? "rgba(168, 85, 247, 0.22)" : "#F3E8FF",
        border: isDark ? "rgba(168, 85, 247, 0.28)" : "#E9D5FF",
      },
      rose: {
        cardBg: isDark ? "rgba(244, 63, 94, 0.10)" : "#FFF1F2",
        accent: "#F43F5E",
        text: isDark ? "#FECDD3" : "#881337",
        pillBg: isDark ? "rgba(244, 63, 94, 0.22)" : "#FFE4E6",
        border: isDark ? "rgba(244, 63, 94, 0.28)" : "#FECDD3",
      },
      amber: {
        cardBg: isDark ? "rgba(245, 158, 11, 0.10)" : "#FFFBEB",
        accent: "#F59E0B",
        text: isDark ? "#FDE68A" : "#78350F",
        pillBg: isDark ? "rgba(245, 158, 11, 0.22)" : "#FEF3C7",
        border: isDark ? "rgba(245, 158, 11, 0.28)" : "#FDE68A",
      },
      blue: {
        cardBg: isDark ? "rgba(59, 130, 246, 0.10)" : "#EFF6FF",
        accent: "#3B82F6",
        text: isDark ? "#BFDBFE" : "#1E3A8A",
        pillBg: isDark ? "rgba(59, 130, 246, 0.22)" : "#DBEAFE",
        border: isDark ? "rgba(59, 130, 246, 0.28)" : "#BFDBFE",
      },
    };
    return palette[colorName] || palette.indigo;
  };

  const getLessonTypeBadge = (type: string) => {
    switch (type) {
      case "lecture":
        return { label: "Ders", bg: "bg-indigo-500/15", text: "text-indigo-600 dark:text-indigo-300" };
      case "lab":
        return { label: "Laboratuvar", bg: "bg-cyan-500/15", text: "text-cyan-600 dark:text-cyan-300" };
      case "study":
        return { label: "Etüt & Soru", bg: "bg-amber-500/15", text: "text-amber-600 dark:text-amber-300" };
      case "exam":
        return { label: "Deneme Sınavı", bg: "bg-rose-500/15", text: "text-rose-600 dark:text-rose-300" };
      default:
        return { label: "Etkinlik", bg: "bg-purple-500/15", text: "text-purple-600 dark:text-purple-300" };
    }
  };

  // Seçili günün dersleri
  const selectedDayInfo = days.find((d) => d.day_number === selectedDay) || days[0];
  const dayScheduleEntries = useMemo(() => {
    return timeSlots.map((slot) => {
      const cell = data?.matrix?.[String(selectedDay)]?.[String(slot.slot_number)];
      const match = !cell || filterType === "all" || cell.lesson_type === filterType;
      return {
        slot,
        lesson: match ? cell : null,
      };
    });
  }, [data, selectedDay, filterType, timeSlots]);

  const activeLessonCount = dayScheduleEntries.filter((item) => item.lesson).length;

  return (
    <div className="space-y-6 pb-12">
      {/* ── 1. ÜST BAŞLIK VE KONTROL MERKEZİ ── */}
      <PageHeader
        ui={ui}
        title="Ders Programı"
        sub={`${branchTitle} • ${schoolTitle} • ${data?.term || "2026-2027 Güz Dönemi"}`}
        right={
          <div className="flex items-center gap-2">
            <Pill ui={ui} tone="green">
              {branchTitle}
            </Pill>
            <Pill ui={ui} tone="purple">
              {startHour} - {endHour}
            </Pill>
          </div>
        }
      />

      {/* ── 2. AKILLI GÖRÜNÜM VE FİLTRE ÇUBUĞU ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-3xl border shadow-sm transition-all"
        style={{ backgroundColor: ui.soft, borderColor: ui.line }}
      >
        {/* Sol: Görünüm Modu Seçici (Günlük Akış vs Haftalık Tablo) */}
        <div className="flex items-center gap-2">
          <div className="p-1 rounded-2xl border flex items-center gap-1 bg-black/5 dark:bg-white/5" style={{ borderColor: ui.line }}>
            <button
              onClick={() => setViewMode("day")}
              className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                viewMode === "day"
                  ? "bg-purple-600 text-white shadow-md shadow-purple-600/30 scale-102"
                  : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <CalendarDays size={15} />
              <span>Günün Akışı</span>
            </button>
            <button
              onClick={() => setViewMode("week")}
              className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                viewMode === "week"
                  ? "bg-purple-600 text-white shadow-md shadow-purple-600/30 scale-102"
                  : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Layers size={15} />
              <span>Haftalık Genel Bakış</span>
            </button>
          </div>

          <button
            onClick={fetchTimetable}
            className="p-2.5 rounded-2xl border hover:bg-black/5 dark:hover:bg-white/5 transition-all cursor-pointer"
            style={{ borderColor: ui.line, color: ui.tp }}
            title="Ders Programını Yenile"
          >
            <RefreshCw size={14} className={loading ? "animate-spin text-purple-500" : "text-purple-500"} />
          </button>
        </div>

        {/* Sağ: Filtre Butonları */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-[11px] font-bold mr-1" style={{ color: ui.ts }}>
            Filtrele:
          </span>
          <button
            onClick={() => setFilterType("all")}
            className="px-3 py-1.5 rounded-xl font-black text-xs transition-all cursor-pointer shadow-sm hover:scale-102"
            style={
              filterType === "all"
                ? { backgroundColor: "#7C3AED", color: "#FFFFFF", boxShadow: "0 4px 14px rgba(124, 58, 237, 0.4)" }
                : { color: ui.ts, backgroundColor: ui.soft, border: `1px solid ${ui.line}` }
            }
          >
            Tümü
          </button>
          <button
            onClick={() => setFilterType("lecture")}
            className="px-3 py-1.5 rounded-xl font-black text-xs transition-all cursor-pointer shadow-sm hover:scale-102"
            style={
              filterType === "lecture"
                ? { backgroundColor: "#4F46E5", color: "#FFFFFF", boxShadow: "0 4px 14px rgba(79, 70, 229, 0.4)" }
                : { color: ui.ts, backgroundColor: ui.soft, border: `1px solid ${ui.line}` }
            }
          >
            Dersler
          </button>
          <button
            onClick={() => setFilterType("study")}
            className="px-3 py-1.5 rounded-xl font-black text-xs transition-all cursor-pointer shadow-sm hover:scale-102"
            style={
              filterType === "study"
                ? { backgroundColor: "#D97706", color: "#FFFFFF", boxShadow: "0 4px 14px rgba(217, 119, 6, 0.4)" }
                : { color: ui.ts, backgroundColor: ui.soft, border: `1px solid ${ui.line}` }
            }
          >
            Etüt & Soru
          </button>
          <button
            onClick={() => setFilterType("exam")}
            className="px-3 py-1.5 rounded-xl font-black text-xs transition-all cursor-pointer shadow-sm hover:scale-102"
            style={
              filterType === "exam"
                ? { backgroundColor: "#E11D48", color: "#FFFFFF", boxShadow: "0 4px 14px rgba(225, 29, 72, 0.4)" }
                : { color: ui.ts, backgroundColor: ui.soft, border: `1px solid ${ui.line}` }
            }
          >
            Denemeler
          </button>
        </div>
      </div>

      {/* ── 3. GÜNLÜK AKIŞ GÖRÜNÜMÜ (LİSE ÖĞRENCİSİNE ÖZEL RAHAT SEÇİLEBİLİR DİZAYN) ── */}
      {viewMode === "day" && (
        <div className="space-y-6">
          {/* Gün Seçim Şeridi (7 Günlük Minimal Kartlar) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {days.map((d) => {
              const isSelected = selectedDay === d.day_number;
              const isToday = todayDay === d.day_number;

              return (
                <button
                  key={d.day_number}
                  onClick={() => setSelectedDay(d.day_number)}
                  className={`p-3.5 rounded-2xl border text-center transition-all cursor-pointer relative overflow-hidden flex flex-col items-center justify-between gap-1.5 ${
                    isSelected
                      ? "scale-103 shadow-lg"
                      : "hover:scale-101 opacity-80 hover:opacity-100"
                  }`}
                  style={{
                    backgroundColor: isSelected
                      ? isDark
                        ? "rgba(124, 58, 237, 0.25)"
                        : "#EDE9FE"
                      : ui.soft,
                    borderColor: isSelected
                      ? isDark
                        ? "#8B5CF6"
                        : "#7C3AED"
                      : ui.line,
                  }}
                >
                  {isToday && (
                    <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-emerald-500 animate-pulse" title="Bugün" />
                  )}
                  <span className="text-[11px] font-black uppercase tracking-wider" style={{ color: isSelected ? (isDark ? "#D8B4FE" : "#6D28D9") : ui.ts }}>
                    {d.short}
                  </span>
                  <span className="text-sm font-black tracking-tight" style={{ color: ui.tp }}>
                    {d.name}
                  </span>
                  <span
                    className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                      d.is_weekend
                        ? "bg-rose-500/15 text-rose-500"
                        : isSelected
                        ? "bg-purple-500/20 text-purple-600 dark:text-purple-300"
                        : "text-slate-400"
                    }`}
                  >
                    {d.is_weekend ? "Deneme / Kamp" : `${timeSlots.length} Saat`}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Günlük Başlık & Durum Bannerı */}
          <div
            className="p-5 sm:p-6 rounded-3xl border shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            style={{
              background: isDark
                ? "linear-gradient(135deg, rgba(30, 20, 55, 0.6) 0%, rgba(15, 12, 28, 0.8) 100%)"
                : "linear-gradient(135deg, #FAF5FF 0%, #F5F3FF 100%)",
              borderColor: isDark ? "rgba(168, 85, 247, 0.3)" : "rgba(168, 85, 247, 0.2)",
            }}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-purple-600/20 text-purple-600 dark:text-purple-300 border border-purple-500/30 flex items-center justify-center shrink-0">
                <CalendarDays size={24} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-black tracking-tight" style={{ color: ui.tp }}>
                    {selectedDayInfo.name} Programı
                  </h3>
                  {selectedDay === todayDay && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-black bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                      Bugün
                    </span>
                  )}
                </div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                  Toplam {activeLessonCount} planlanmış ders/etüt • {startHour} - {endHour} arası
                </p>
              </div>
            </div>

            {selectedDay !== todayDay && (
              <button
                onClick={() => setSelectedDay(todayDay)}
                className="px-4 py-2 rounded-xl text-xs font-black bg-purple-600 text-white hover:bg-purple-500 transition-all cursor-pointer self-start sm:self-auto shadow-md shadow-purple-600/25"
              >
                Bugüne Dön ({days.find((d) => d.day_number === todayDay)?.short})
              </button>
            )}
          </div>

          {/* Günün Ders Kartları Listesi (Gözü Yormayan Ferah Tasarım) */}
          <div className="space-y-3.5">
            {dayScheduleEntries.map((item, idx) => {
              const { slot, lesson } = item;

              // Öğle Arası Bannerı (4. dersten sonra)
              const showLunchBreak = idx === 3;

              return (
                <React.Fragment key={slot.slot_number}>
                  {lesson ? (
                    (() => {
                      const theme = getSubjectColor(lesson.color || "indigo");
                      const badge = getLessonTypeBadge(lesson.lesson_type);

                      return (
                        <div
                          onClick={() => setSelectedLesson(lesson)}
                          className="p-4 sm:p-5 rounded-2xl border transition-all duration-200 hover:scale-[1.01] hover:shadow-md cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
                          style={{
                            backgroundColor: theme.cardBg,
                            borderColor: theme.border,
                            borderLeftWidth: "6px",
                            borderLeftColor: theme.accent,
                          }}
                        >
                          {/* Sol: Saat Dilimi ve Ders Sırası */}
                          <div className="flex items-center gap-4 shrink-0 sm:w-48">
                            <div
                              className="w-12 h-12 rounded-2xl flex flex-col items-center justify-center font-black text-sm shrink-0 shadow-sm"
                              style={{ backgroundColor: theme.pillBg, color: theme.text }}
                            >
                              <span className="text-[10px] uppercase font-bold opacity-75">Ders</span>
                              <span>{slot.slot_number}</span>
                            </div>
                            <div>
                              <span className="text-xs font-mono font-bold flex items-center gap-1.5" style={{ color: ui.tp }}>
                                <Clock size={13} className="text-purple-500" />
                                {slot.start_time} - {slot.end_time}
                              </span>
                              <span className="text-[11px] font-semibold text-slate-400 block mt-0.5">
                                45 Dakika
                              </span>
                            </div>
                          </div>

                          {/* Orta: Ders Adı ve Öğretmen */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="text-base font-black tracking-tight truncate group-hover:text-purple-500 transition-colors" style={{ color: ui.tp }}>
                                {lesson.subject_name}
                              </h4>
                              <span className={`px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase ${badge.bg} ${badge.text}`}>
                                {badge.label}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-400">
                              <span className="flex items-center gap-1.5">
                                <User size={13} className="text-indigo-400" />
                                <span style={{ color: ui.ts }}>{lesson.teacher_name || "Ders Öğretmeni"}</span>
                              </span>
                              <span>•</span>
                              <span className="flex items-center gap-1.5">
                                <Building size={13} className="text-emerald-400" />
                                <span style={{ color: ui.ts }}>{lesson.classroom || "Derslik -"}</span>
                              </span>
                            </div>
                          </div>

                          {/* Sağ: İncele Butonu */}
                          <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                            <span
                              className="px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5"
                              style={{ backgroundColor: theme.pillBg, color: theme.text }}
                            >
                              <span>Ders Detayı</span>
                              <ChevronRight size={14} />
                            </span>
                          </div>
                        </div>
                      );
                    })()
                  ) : (
                    <div
                      className="p-3.5 rounded-2xl border border-dashed flex items-center justify-between opacity-50 hover:opacity-80 transition-opacity"
                      style={{ borderColor: ui.line, backgroundColor: ui.soft }}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-xl bg-black/5 dark:bg-white/5 flex items-center justify-center text-xs font-mono font-bold text-slate-400">
                          {slot.slot_number}
                        </span>
                        <span className="text-xs font-mono font-medium text-slate-400">
                          {slot.start_time} - {slot.end_time}
                        </span>
                        <span className="text-xs font-semibold text-slate-400">
                          Serbest Çalışma & Bireysel Etüt
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Öğle Arası Ayıracı */}
                  {showLunchBreak && (
                    <div
                      className="p-3.5 rounded-2xl border flex items-center justify-between shadow-sm"
                      style={{
                        backgroundColor: isDark ? "rgba(245, 158, 11, 0.12)" : "#FEF3C7",
                        borderColor: isDark ? "rgba(245, 158, 11, 0.3)" : "#FDE68A",
                        color: isDark ? "#FCD34D" : "#92400E",
                      }}
                    >
                      <div className="flex items-center gap-2.5 font-black text-xs">
                        <Utensils size={16} />
                        <span>12:45 - 13:30 • Öğle Yemeği & Kampüs Dinlenme Arası (45 dk)</span>
                      </div>
                      <span className="text-[11px] font-bold opacity-80 hidden sm:inline">
                        Yemekhane Açık 🥣
                      </span>
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      )}

      {/* ── 4. HAFTALIK KOMPAKT TABLO GÖRÜNÜMÜ (GÖZ YORMAYAN MİNİMAL MATRİS) ── */}
      {viewMode === "week" && (
        <Card ui={ui} className="p-4 sm:p-6 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[900px]">
              <thead>
                <tr>
                  <th
                    className="p-3 text-left text-[11px] font-black uppercase tracking-wider w-[120px]"
                    style={{ color: ui.ts, borderBottom: `2px solid ${ui.line}` }}
                  >
                    Saat
                  </th>
                  {days.map((d) => {
                    const isToday = todayDay === d.day_number;
                    return (
                      <th
                        key={d.day_number}
                        className={`p-3 text-center text-xs font-black transition-all ${
                          isToday ? "rounded-t-xl" : ""
                        }`}
                        style={{
                          backgroundColor: isToday
                            ? isDark
                              ? "rgba(139, 92, 246, 0.15)"
                              : "#EDE9FE"
                            : undefined,
                          color: isToday
                            ? isDark
                              ? "#C4B5FD"
                              : "#6D28D9"
                            : ui.tp,
                          borderBottom: `2px solid ${isToday ? "#8B5CF6" : ui.line}`,
                        }}
                      >
                        <div className="flex flex-col items-center gap-0.5">
                          <span>{d.name}</span>
                          {isToday && (
                            <span className="text-[10px] font-bold text-emerald-500">● Bugün</span>
                          )}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {timeSlots.map((slot, sIdx) => (
                  <tr
                    key={slot.slot_number}
                    className="hover:bg-black/[0.015] dark:hover:bg-white/[0.015] transition-colors"
                    style={{ borderBottom: `1px solid ${ui.line}` }}
                  >
                    <td className="p-2.5 align-middle font-mono text-[11px] font-bold" style={{ color: ui.ts, borderRight: `1px solid ${ui.line}` }}>
                      <div>{slot.start_time}</div>
                      <div className="text-[10px] opacity-70">{slot.end_time}</div>
                    </td>

                    {days.map((d) => {
                      const cell = data?.matrix?.[String(d.day_number)]?.[String(slot.slot_number)];
                      const isMatchFilter = filterType === "all" || (cell && cell.lesson_type === filterType);
                      const isToday = todayDay === d.day_number;

                      if (!cell || !isMatchFilter) {
                        return (
                          <td
                            key={d.day_number}
                            className={`p-1.5 align-middle text-center ${
                              isToday ? (isDark ? "bg-purple-600/[0.04]" : "bg-purple-600/[0.02]") : ""
                            }`}
                            style={{ borderRight: `1px solid ${ui.line}` }}
                          >
                            <span className="text-[11px] text-slate-400 font-medium opacity-40">-</span>
                          </td>
                        );
                      }

                      const theme = getSubjectColor(cell.color || "indigo");

                      return (
                        <td
                          key={d.day_number}
                          className={`p-1.5 align-middle ${
                            isToday ? (isDark ? "bg-purple-600/[0.05]" : "bg-purple-600/[0.03]") : ""
                          }`}
                          style={{ borderRight: `1px solid ${ui.line}` }}
                        >
                          <div
                            onClick={() => setSelectedLesson(cell)}
                            className="p-2 rounded-xl transition-all duration-150 hover:scale-[1.03] hover:shadow-md cursor-pointer border flex flex-col justify-between"
                            style={{
                              backgroundColor: theme.cardBg,
                              borderColor: theme.border,
                              borderLeftWidth: "3.5px",
                              borderLeftColor: theme.accent,
                            }}
                          >
                            <span className="text-[11.5px] font-black truncate leading-tight" style={{ color: theme.text }}>
                              {cell.subject_name}
                            </span>
                            <div className="flex items-center justify-between text-[10px] mt-1 font-semibold text-slate-400">
                              <span>{cell.classroom}</span>
                              <span className="opacity-75">{getLessonTypeBadge(cell.lesson_type).label}</span>
                            </div>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ── 5. AÇILIR PENCERE (LİSE ÖĞRENCİSİNE ÖZEL MİNİMAL DERS DETAY MODALI) ── */}
      <AnimatePresence>
        {selectedLesson && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-md rounded-3xl p-6 sm:p-7 border shadow-2xl relative overflow-hidden"
              style={{
                background: isDark
                  ? "linear-gradient(135deg, rgba(30, 20, 55, 0.98) 0%, rgba(15, 12, 28, 0.98) 100%)"
                  : "#FFFFFF",
                borderColor: isDark ? "rgba(168, 85, 247, 0.35)" : "rgba(203, 213, 225, 0.85)",
                boxShadow: isDark
                  ? "0 25px 50px -12px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(168, 85, 247, 0.2)"
                  : "0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(0, 0, 0, 0.08)",
              }}
            >
              {/* Kapat Butonu */}
              <button
                onClick={() => setSelectedLesson(null)}
                className="absolute top-5 right-5 p-2 rounded-xl transition-colors cursor-pointer hover:bg-black/10 dark:hover:bg-white/10"
                style={{ color: ui.ts }}
              >
                <X size={18} />
              </button>

              {/* Üst Kısım: İkon ve Ders Başlığı */}
              <div className="flex items-center gap-3.5 mb-5">
                <div
                  className="w-13 h-13 rounded-2xl flex items-center justify-center shadow-md border shrink-0"
                  style={{
                    backgroundColor: isDark ? "rgba(168, 85, 247, 0.2)" : "#F3E8FF",
                    borderColor: isDark ? "rgba(168, 85, 247, 0.35)" : "#DDD6FE",
                    color: isDark ? "#D8B4FE" : "#7E22CE",
                  }}
                >
                  <BookOpen size={24} strokeWidth={2.4} />
                </div>
                <div>
                  <span className="text-[11px] font-mono font-black uppercase text-purple-600 dark:text-purple-400">
                    {getLessonTypeBadge(selectedLesson.lesson_type).label} • {branchTitle}
                  </span>
                  <h3 className="text-xl font-black tracking-tight" style={{ color: ui.tp }}>
                    {selectedLesson.subject_name}
                  </h3>
                </div>
              </div>

              {/* Bilgi Kutucukları */}
              <div className="space-y-2.5 py-1 text-xs">
                <div
                  className="flex items-center justify-between p-3.5 rounded-2xl border"
                  style={{ backgroundColor: ui.soft, borderColor: ui.line }}
                >
                  <span className="flex items-center gap-2 font-bold" style={{ color: ui.ts }}>
                    <Clock size={15} className="text-purple-500" />
                    Ders Saati:
                  </span>
                  <span
                    className="font-black font-mono text-xs px-3 py-1 rounded-lg"
                    style={{
                      backgroundColor: isDark ? "rgba(168, 85, 247, 0.2)" : "#EDE9FE",
                      color: isDark ? "#D8B4FE" : "#581C87",
                    }}
                  >
                    {selectedLesson.slot_number}. Ders (
                    {timeSlots.find((s) => s.slot_number === selectedLesson.slot_number)?.start_time} -{" "}
                    {timeSlots.find((s) => s.slot_number === selectedLesson.slot_number)?.end_time}
                    )
                  </span>
                </div>

                <div
                  className="flex items-center justify-between p-3.5 rounded-2xl border"
                  style={{ backgroundColor: ui.soft, borderColor: ui.line }}
                >
                  <span className="flex items-center gap-2 font-bold" style={{ color: ui.ts }}>
                    <User size={15} className="text-indigo-500" />
                    Öğretmen:
                  </span>
                  <span className="font-black text-sm" style={{ color: ui.tp }}>
                    {selectedLesson.teacher_name || "Belirtilmedi"}
                  </span>
                </div>

                <div
                  className="flex items-center justify-between p-3.5 rounded-2xl border"
                  style={{ backgroundColor: ui.soft, borderColor: ui.line }}
                >
                  <span className="flex items-center gap-2 font-bold" style={{ color: ui.ts }}>
                    <Building size={15} className="text-emerald-500" />
                    Derslik / Konum:
                  </span>
                  <span className="font-black text-sm text-emerald-600 dark:text-emerald-400">
                    {selectedLesson.classroom || "Derslik -"}
                  </span>
                </div>

                <div
                  className="flex items-center justify-between p-3.5 rounded-2xl border"
                  style={{ backgroundColor: ui.soft, borderColor: ui.line }}
                >
                  <span className="flex items-center gap-2 font-bold" style={{ color: ui.ts }}>
                    <CalendarDays size={15} className="text-cyan-500" />
                    Haftalık Gün:
                  </span>
                  <span className="font-black text-sm" style={{ color: ui.tp }}>
                    {days.find((d) => d.day_number === selectedLesson.day_of_week)?.name}
                  </span>
                </div>

                {/* Not Kutusu */}
                <div
                  className="p-3.5 rounded-2xl border text-[11.5px] leading-relaxed font-semibold mt-2"
                  style={{
                    backgroundColor: isDark ? "rgba(147, 51, 234, 0.12)" : "#FAF5FF",
                    borderColor: isDark ? "rgba(147, 51, 234, 0.25)" : "#E9D5FF",
                    color: isDark ? "#E9D5FF" : "#3B0764",
                  }}
                >
                  💡 Bu ders okul saat şablonuna ({startHour} - {endHour}) bağlı olarak merkezi olarak planlanmıştır. Sınav ve etüt durumunda bildirim gönderilir.
                </div>
              </div>

              {/* Alt Buton */}
              <div className="mt-5">
                <button
                  onClick={() => setSelectedLesson(null)}
                  className="w-full py-3 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-black text-xs shadow-lg shadow-purple-600/30 transition-all cursor-pointer hover:scale-101"
                >
                  Anladım / Kapat
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   3. GÜNLÜK İLERLEME DURUMU
   ═══════════════════════════════════════════════════════════════════════════ */
function GunlukIlerleme({ ui }: { ui: Ui }) {
  return (
    <>
      <PageHeader ui={ui} title="Günlük İlerleme Durumu" sub="Bugünkü çalışma performansın ve haftalık gidişatın" right={<Pill ui={ui}>Bugün</Pill>} />
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   4. GÖREVLER & ÖDEVLER
   ═══════════════════════════════════════════════════════════════════════════ */
function GorevlerOdevler({ ui }: { ui: Ui }) {
  return (
    <>
      <PageHeader ui={ui} title="Görevler & Ödevler" sub="Öğretmenleriniz tarafından atanan ödevler ve kişisel hedefler" right={<Pill ui={ui} tone="green">Aktif Dönem</Pill>} />
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   5. OLTVAI (Yapay zeka asistanı)
   ═══════════════════════════════════════════════════════════════════════════ */
function OltvaiAsistan({ ui }: { ui: Ui }) {
  return (
    <>
      <PageHeader
        ui={ui}
        title="OLTVAI Asistan"
        sub="Sokratik yöntemle çalışan kişisel akademik yapay zeka mentörün"
        right={<Pill ui={ui} tone="green">● Hazır</Pill>}
      />
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   6. SINAV SONUÇLARI
   ═══════════════════════════════════════════════════════════════════════════ */
function SinavSonuclari({ ui }: { ui: Ui }) {
  // Tam ekran: okul karnesi (yazılı + performans), TYT/AYT deneme analizi,
  // beş kademeli sıralama, kazanım bazlı yanlış dökümü ve PDF raporu.
  return <OltviaStudentSinavSonuclariView ui={ui} />;
}

/* ═══════════════════════════════════════════════════════════════════════════
   7. YKS NOT ANALİZİ
   ═══════════════════════════════════════════════════════════════════════════ */
function YksNotAnalizi({ ui }: { ui: Ui }) {
  return (
    <>
      <PageHeader ui={ui} title="YKS Not Analizi" sub="Hedef ve net analiz grafikleri sisteme girilen sınavlarla otomatik güncellenir" right={<Pill ui={ui} tone="purple">YKS Analiz</Pill>} />
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   8. DETAYLI RAPOR
   ═══════════════════════════════════════════════════════════════════════════ */
function DetayliRapor({ ui }: { ui: Ui }) {
  return (
    <>
      <PageHeader ui={ui} title="Detaylı Rapor" sub="Konu bazlı hâkimiyet düzeyin ve yapay zekâ önerileri" right={<Pill ui={ui}>Akademik Rapor</Pill>} />
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   9. OKULUM PORTALI (Kampüs Bilgisi, Yemekhane & Kalori, Duyurular, Servis, Kütüphane, Akademik Bilgi)
   ═══════════════════════════════════════════════════════════════════════════ */
interface SchoolPortalData {
  school: {
    name: string;
    campus_name: string;
    address: string;
    city: string;
    district: string;
    phone: string;
    email: string;
    opening_time: string;
    closing_time: string;
    is_open_now: boolean;
    status_message: string;
    principal_name: string;
    founded_year: number;
  };
  cafeteria: {
    today_menu: {
      id: string;
      menu_date: string;
      day_name: string;
      items: Array<{ name: string; calories: number; category: string; allergens?: string[] }>;
      total_calories: number;
      protein_g: number;
      carb_g: number;
      fat_g: number;
      rating_avg: number;
      rating_count: number;
    } | null;
    weekly_menus: Array<{
      id: string;
      menu_date: string;
      day_name: string;
      items: Array<{ name: string; calories: number; category: string; allergens?: string[] }>;
      total_calories: number;
      protein_g: number;
      carb_g: number;
      fat_g: number;
      rating_avg: number;
      rating_count: number;
    }>;
  };
  announcements: Array<{
    id: string;
    title: string;
    content: string;
    published_at: string;
  }>;
  events: Array<{
    id: string;
    title: string;
    category: string;
    description: string;
    location: string;
    event_date: string;
    start_time: string;
    end_time: string;
    organizer: string;
    status: string;
  }>;
  service: {
    route_name: string;
    plate_number: string;
    driver_name: string;
    driver_phone: string;
    hostess_name: string;
    morning_pickup_time: string;
    evening_dropoff_time: string;
    live_status: string;
  } | null;
  library: Array<{
    id: string;
    title: string;
    category: string;
    subject: string;
    file_type: string;
    file_size: string;
    page_count: number;
    author: string;
    download_count: number;
    download_url?: string;
  }>;
  academic_record: {
    student_number: string;
    student_name: string;
    school_code: string;
    school_name: string;
    class_name: string;
    grade_level: string;
    branch_track: string;
    enrollment_status: string;
    class_teacher: string;
    counselor_teacher: string;
    gpa: string;
    class_rank: string;
    absence_status: string;
  };
}

const DEFAULT_SCHOOL_PORTAL_DATA: SchoolPortalData = {
  school: {
    name: "İstanbul OLTVIA Koleji",
    campus_name: "Levent Kampüsü",
    address: "Büyükdere Caddesi No: 184/A, Levent / Beşiktaş, İstanbul",
    city: "İstanbul",
    district: "Beşiktaş",
    phone: "0212 380 40 00",
    email: "kampus@oltvia.k12.tr",
    opening_time: "08:30",
    closing_time: "18:30",
    is_open_now: true,
    status_message: "08:30 - 18:30 (Kampüs Açık & Güvenli Giriş)",
    principal_name: "Dr. Selim Tekin",
    founded_year: 2012,
  },
  cafeteria: {
    today_menu: {
      id: "menu-today",
      menu_date: "28 Kasım 2026",
      day_name: "Cuma",
      items: [
        { name: "Ezogelin Çorbası", calories: 135, category: "Çorba", allergens: ["Gluten"] },
        { name: "Fırında Piliç Rosto & Fırın Patates", calories: 380, category: "Ana Yemek", allergens: [] },
        { name: "Şehriyeli Pirinç Pilavı", calories: 215, category: "Garnitür", allergens: ["Gluten"] },
        { name: "Akdeniz Yeşillikleri & Çoban Salata", calories: 75, category: "Salata", allergens: [] },
        { name: "Fırın Sütlaç", calories: 185, category: "Tatlı", allergens: ["Süt / Laktoz"] },
      ],
      total_calories: 820,
      protein_g: 42,
      carb_g: 85,
      fat_g: 18,
      rating_avg: 4.8,
      rating_count: 342,
    },
    weekly_menus: [
      {
        id: "menu-mon",
        menu_date: "24 Kasım 2026",
        day_name: "Pazartesi",
        items: [
          { name: "Yayla Çorbası", calories: 140, category: "Çorba", allergens: ["Süt / Yoğurt"] },
          { name: "Dana Rosto & Patates Püresi", calories: 390, category: "Ana Yemek", allergens: [] },
          { name: "Sebzeli Bulgur Pilavı", calories: 210, category: "Garnitür", allergens: ["Gluten"] },
          { name: "Mevsim Salata", calories: 65, category: "Salata", allergens: [] },
          { name: "Mevsim Meyvesi (Amasya Elması)", calories: 75, category: "Meyve", allergens: [] },
        ],
        total_calories: 810,
        protein_g: 40,
        carb_g: 84,
        fat_g: 17,
        rating_avg: 4.7,
        rating_count: 289,
      },
      {
        id: "menu-tue",
        menu_date: "25 Kasım 2026",
        day_name: "Salı",
        items: [
          { name: "Süzme Kırmızı Mercimek Çorbası", calories: 130, category: "Çorba", allergens: [] },
          { name: "Tavuk Şinitzel & Fırın Baharatlı Patates", calories: 375, category: "Ana Yemek", allergens: ["Gluten"] },
          { name: "Kıymalı & Domatesli Spagetti", calories: 230, category: "Garnitür", allergens: ["Gluten"] },
          { name: "Yoğurtlu Havuç Tarator", calories: 85, category: "Salata", allergens: ["Süt / Yoğurt"] },
          { name: "Ayran", calories: 60, category: "Tatlı", allergens: ["Süt / Yoğurt"] },
        ],
        total_calories: 820,
        protein_g: 44,
        carb_g: 86,
        fat_g: 19,
        rating_avg: 4.9,
        rating_count: 312,
      },
      {
        id: "menu-wed",
        menu_date: "26 Kasım 2026",
        day_name: "Çarşamba",
        items: [
          { name: "Taze Domates Çorbası (Kaşarlı)", calories: 145, category: "Çorba", allergens: ["Süt"] },
          { name: "Geleneksel İzmir Köfte", calories: 385, category: "Ana Yemek", allergens: [] },
          { name: "Arpa Şehriyeli Tereyağlı Pilav", calories: 220, category: "Garnitür", allergens: ["Gluten"] },
          { name: "Çoban Salata", calories: 70, category: "Salata", allergens: [] },
          { name: "Kemalpaşa Tatlısı", calories: 170, category: "Tatlı", allergens: ["Gluten", "Süt"] },
        ],
        total_calories: 830,
        protein_g: 39,
        carb_g: 88,
        fat_g: 20,
        rating_avg: 4.8,
        rating_count: 304,
      },
      {
        id: "menu-thu",
        menu_date: "27 Kasım 2026",
        day_name: "Perşembe",
        items: [
          { name: "Ev Yapımı Tarhana Çorbası", calories: 125, category: "Çorba", allergens: ["Gluten"] },
          { name: "Mantarlı Dana Güveç", calories: 395, category: "Ana Yemek", allergens: [] },
          { name: "Nohutlu Pirinç Pilavı", calories: 225, category: "Garnitür", allergens: [] },
          { name: "Akdeniz Salatası", calories: 70, category: "Salata", allergens: [] },
          { name: "Geleneksel Kazandibi", calories: 165, category: "Tatlı", allergens: ["Süt"] },
        ],
        total_calories: 840,
        protein_g: 41,
        carb_g: 87,
        fat_g: 19,
        rating_avg: 4.6,
        rating_count: 278,
      },
      {
        id: "menu-fri",
        menu_date: "28 Kasım 2026",
        day_name: "Cuma",
        items: [
          { name: "Ezogelin Çorbası", calories: 135, category: "Çorba", allergens: ["Gluten"] },
          { name: "Fırında Piliç Rosto & Fırın Patates", calories: 380, category: "Ana Yemek", allergens: [] },
          { name: "Şehriyeli Pirinç Pilavı", calories: 215, category: "Garnitür", allergens: ["Gluten"] },
          { name: "Akdeniz Yeşillikleri & Çoban Salata", calories: 75, category: "Salata", allergens: [] },
          { name: "Fırın Sütlaç", calories: 185, category: "Tatlı", allergens: ["Süt / Laktoz"] },
        ],
        total_calories: 820,
        protein_g: 42,
        carb_g: 85,
        fat_g: 18,
        rating_avg: 4.8,
        rating_count: 342,
      },
    ],
  },
  announcements: [
    {
      id: "ann-1",
      title: "1. Dönem 2. Ortak Yazılı Sınav Takvimi ve Salon Dağılımları Açıklandı",
      content: "Değerli öğrencilerimiz, MEB müfredatına uygun ortak yazılı sınav takvimi panolara ve portalınıza yüklenmiştir. Sınavlara giriş yerlerinizi ve sınav saatlerini lütfen kontrol ediniz. Sınav haftası boyunca sabah etütleri saat 08:00'da başlayacaktır.",
      published_at: "27 Kasım 2026",
    },
    {
      id: "ann-2",
      title: "Hafta Sonu YKS ve TYT-AYT Türkiye Geneli Kurumsal Deneme Sınavı",
      content: "Cumartesi günü saat 10:00'da Türkiye Geneli Kurumsal TYT Denemesi, Pazar günü ise saat 10:00'da AYT Denemesi tüm şubelerimizde eşzamanlı olarak gerçekleştirilecektir. Optik formlar sınav salonunda imza karşılığı teslim edilecektir.",
      published_at: "26 Kasım 2026",
    },
    {
      id: "ann-3",
      title: "Üniversite ve Kariyer Tanıtım Günleri: İTÜ & Boğaziçi Kampüs Gezisi",
      content: "11 ve 12. sınıf öğrencilerimiz için PDR birimimiz koordinasyonunda İTÜ Ayazağa ve Boğaziçi Üniversitesi Güney Kampüsü tanıtım gezisi organize edilmiştir. Veli izin dilekçelerinin teslimi için son gün Çarşamba günüdür.",
      published_at: "24 Kasım 2026",
    },
    {
      id: "ann-4",
      title: "Kütüphane Gece Etüdü ve Branş Soru Çözüm İstasyonu Açılış Saatleri",
      content: "YKS hazırlık sürecinde kütüphanemiz ve sessiz etüt salonlarımız hafta içi her gün 20:30'a kadar nöbetçi matematik, fizik ve kimya öğretmenlerimiz eşliğinde öğrencilerimizin kullanımına açıktır.",
      published_at: "22 Kasım 2026",
    },
  ],
  events: [
    {
      id: "ev-1",
      title: "TÜBİTAK 2204-A Liseler Arası Bilim Fuarı Proje Sunumları",
      category: "Bilim & Teknoloji",
      description: "Öğrencilerimizin hazırlamış olduğu yapay zeka, biyoteknoloji ve robotik projeleri konferans salonunda jüri değerlendirmesine sunulacaktır.",
      location: "Ana Konferans Salonu - B Blok",
      event_date: "30 Kasım 2026",
      start_time: "10:00",
      end_time: "15:30",
      organizer: "Fen ve Bilişim Zümresi",
      status: "Yaklaşıyor",
    },
    {
      id: "ev-2",
      title: "YKS Son Düzlük: Zaman Yönetimi ve Turlama Tekniği Semineri",
      category: "Rehberlik & Kariyer",
      description: "PDR uzmanlarımız tarafından deneme sınavı analizleri, sınav anı kaygısı yönetimi ve net artırma taktikleri üzerine uygulamalı workshop verilecektir.",
      location: "Seminer Salonu 1",
      event_date: "3 Aralık 2026",
      start_time: "13:30",
      end_time: "15:00",
      organizer: "Psikolojik Danışmanlık ve Rehberlik",
      status: "Planlandı",
    },
    {
      id: "ev-3",
      title: "Geleneksel Dönem Ortası Satranç ve Zeka Oyunları Turnuvası",
      category: "Sosyal & Spor",
      description: "Tüm sınıflar arası bireysel ve takım satranç maçları kütüphane fuaye alanında başlayacaktır. Madalya ve ödül töreni turnuva bitiminde yapılacaktır.",
      location: "Kütüphane Etkinlik Alanı",
      event_date: "5 Aralık 2026",
      start_time: "14:00",
      end_time: "17:00",
      organizer: "Spor ve Satranç Kulübü",
      status: "Kayıt Açık",
    },
  ],
  service: {
    route_name: "S-14 Beşiktaş - Levent - Maslak Öğrenci Servis Hattı",
    plate_number: "34 LVT 402",
    driver_name: "Ahmet Yılmaz",
    driver_phone: "0532 555 12 34",
    hostess_name: "Fatma Hanım (0542 444 56 78)",
    morning_pickup_time: "07:45",
    evening_dropoff_time: "16:30",
    live_status: "Rota Güzergahında (Zamanında İlerliyor)",
  },
  library: [],
  academic_record: {
    student_number: "1428",
    student_name: "Arda Kılıç",
    school_code: "IST-101",
    school_name: "İstanbul OLTVIA Koleji",
    class_name: "12-A Sayısal",
    grade_level: "12. Sınıf",
    branch_track: "Sayısal (MF - Fen Bilimleri)",
    enrollment_status: "Aktif / Resmi Kayıtlı Öğrenci",
    class_teacher: "Burak Aksoy (Matematik Zümre Bşk.)",
    counselor_teacher: "Zeynep Doğan (PDR Uzmanı)",
    gpa: "94.8",
    class_rank: "3. Sıra (34 Kişi)",
    absence_status: "1.5 Gün Özürsüz / 3.0 Gün Özürlü",
  },
};

function Okulum({ ui }: { ui: Ui }) {
  const isDark = ui.isDark;
  const [portalData, setPortalData] = useState<SchoolPortalData>(DEFAULT_SCHOOL_PORTAL_DATA);
  const [loading, setLoading] = useState<boolean>(false);
  const [activeSection, setActiveSection] = useState<'all' | 'cafeteria' | 'announcements' | 'service' | 'library' | 'academic'>('all');
  const [cafeteriaView, setCafeteriaView] = useState<'today' | 'weekly'>('today');
  const [userRating, setUserRating] = useState<number | null>(null);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [voteToast, setVoteToast] = useState<string | null>(null);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<any>(null);
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [showAllAnnouncementsModal, setShowAllAnnouncementsModal] = useState<boolean>(false);
  const [showAllEventsModal, setShowAllEventsModal] = useState<boolean>(false);
  const [announcementSearch, setAnnouncementSearch] = useState<string>('');
  const [eventSearch, setEventSearch] = useState<string>('');
  const [isZKitapOpen, setIsZKitapOpen] = useState<boolean>(false);
  const [selectedZKitapId, setSelectedZKitapId] = useState<string | null>(null);

  const fetchPortalData = async () => {
    try {
      const activeSchoolCode =
        (typeof window !== "undefined" && localStorage.getItem("oltvia_active_school_code")) || "IST-101";

      const res = await authFetch(`${BACKEND_URL}/api/v1/student/school-portal?school_code=${encodeURIComponent(activeSchoolCode)}`);
      if (res.ok) {
        const d = await res.json();
        setPortalData({
          school: d.school || DEFAULT_SCHOOL_PORTAL_DATA.school,
          cafeteria: {
            today_menu: d.cafeteria?.today_menu || DEFAULT_SCHOOL_PORTAL_DATA.cafeteria.today_menu,
            weekly_menus: d.cafeteria?.weekly_menus?.length ? d.cafeteria.weekly_menus : DEFAULT_SCHOOL_PORTAL_DATA.cafeteria.weekly_menus,
          },
          announcements: d.announcements?.length ? d.announcements : DEFAULT_SCHOOL_PORTAL_DATA.announcements,
          events: d.events?.length ? d.events : DEFAULT_SCHOOL_PORTAL_DATA.events,
          service: d.service || DEFAULT_SCHOOL_PORTAL_DATA.service,
          library: d.library?.length ? d.library : DEFAULT_SCHOOL_PORTAL_DATA.library,
          academic_record: d.academic_record || DEFAULT_SCHOOL_PORTAL_DATA.academic_record,
        });
      }
    } catch (err) {
      console.warn("Okul portal verileri backend'den çekilemedi, yerel zengin veri seti kullanılıyor:", err);
    }
  };

  useEffect(() => {
    fetchPortalData();

    const handleOpenLibrary = (e: any) => {
      setSelectedZKitapId(e?.detail?.resourceId || null);
      setIsZKitapOpen(true);
    };
    window.addEventListener('oltvia_open_library', handleOpenLibrary);
    return () => window.removeEventListener('oltvia_open_library', handleOpenLibrary);
  }, []);

  const handleVote = async (stars: number) => {
    if (!portalData?.cafeteria?.today_menu?.id) return;
    setUserRating(stars);
    try {
      const activeSchoolCode =
        (typeof window !== "undefined" && localStorage.getItem("oltvia_active_school_code")) || "IST-101";

      const res = await authFetch(`${BACKEND_URL}/api/v1/student/cafeteria/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          menu_id: portalData.cafeteria.today_menu.id,
          rating: stars,
          school_code: activeSchoolCode,
        }),
      });
      const resJson = await res.json();
      if (res.ok && resJson.status === "success") {
        setVoteToast(resJson.message || "Oyunuz başarıyla kaydedildi!");
        setTimeout(() => setVoteToast(null), 4000);
        setPortalData((prev) => {
          if (!prev || !prev.cafeteria.today_menu) return prev;
          return {
            ...prev,
            cafeteria: {
              ...prev.cafeteria,
              today_menu: {
                ...prev.cafeteria.today_menu,
                rating_avg: resJson.new_rating_avg,
                rating_count: resJson.new_rating_count,
              },
            },
          };
        });
      }
    } catch (err) {
      console.error("Yemek oylama hatası:", err);
    }
  };

  const school = portalData?.school;
  const cafeteria = portalData?.cafeteria;
  const announcements = portalData?.announcements || [];
  const events = portalData?.events || [];
  const service = portalData?.service;
  const library = portalData?.library || [];
  const academic = portalData?.academic_record;

  return (
    <div className="space-y-7 pb-16">
      {/* ── 1. ÖĞRENCİ DOSTU HERO KAMPÜS KARTI ── */}
      <div
        className="relative rounded-3xl p-6 sm:p-8 border shadow-xl overflow-hidden transition-all duration-300"
        style={{
          background: isDark
            ? 'linear-gradient(135deg, rgba(30, 20, 55, 0.85) 0%, rgba(15, 12, 28, 0.95) 100%)'
            : 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(243, 238, 252, 0.90) 100%)',
          borderColor: isDark ? 'rgba(168, 85, 247, 0.28)' : 'rgba(168, 85, 247, 0.20)',
          boxShadow: isDark
            ? '0 20px 40px -15px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.15)'
            : '0 20px 40px -15px rgba(139, 92, 246, 0.12), inset 0 1px 0 rgba(255, 255, 255, 1)',
        }}
      >
        {/* Dekoratif Işık Efekti */}
        <div
          className="pointer-events-none absolute -right-20 -top-20 w-80 h-80 rounded-full blur-3xl opacity-30"
          style={{ backgroundColor: isDark ? '#8B5CF6' : '#C4B5FD' }}
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-5">
            <div
              className="w-20 h-20 rounded-3xl shrink-0 flex items-center justify-center shadow-2xl border transition-transform hover:scale-105"
              style={{
                background: isDark
                  ? 'linear-gradient(135deg, #7C3AED 0%, #4C1D95 100%)'
                  : 'linear-gradient(135deg, #8B5CF6 0%, #6D28D9 100%)',
                borderColor: 'rgba(255, 255, 255, 0.25)',
                color: '#FFFFFF',
              }}
            >
              <Building size={38} strokeWidth={2.4} />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
                <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-purple-500/20 text-purple-600 dark:text-purple-300 border border-purple-500/30">
                  Resmi Kampüsüm
                </span>
                <span className="text-xs font-bold" style={{ color: ui.ts }}>
                  {school?.campus_name || "Levent Kampüsü"}
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-black tracking-tight" style={{ color: ui.tp }}>
                {school?.name || "İstanbul OLTVIA Koleji"}
              </h2>

              <p className="text-xs sm:text-sm font-medium mt-1 flex items-center gap-1.5" style={{ color: ui.ts }}>
                <MapPin size={15} className="text-purple-500 shrink-0" />
                <span>{school?.address || "Büyükdere Caddesi No: 184/A, Levent / Beşiktaş, İstanbul"}</span>
              </p>
            </div>
          </div>

          {/* Canlı Kampüs Durumu (Öğrencinin anında göreceği büyük canlı rozet) */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
            <div
              className="px-5 py-3.5 rounded-2xl border flex items-center gap-3.5 shadow-md"
              style={{
                backgroundColor: isDark ? 'rgba(0,0,0,0.4)' : 'rgba(255,255,255,0.85)',
                borderColor: school?.is_open_now
                  ? 'rgba(16, 185, 129, 0.4)'
                  : 'rgba(244, 63, 94, 0.4)',
              }}
            >
              <div className="relative flex items-center justify-center">
                <span
                  className={`w-3.5 h-3.5 rounded-full ${
                    school?.is_open_now ? 'bg-emerald-500' : 'bg-rose-500'
                  }`}
                />
                <span
                  className={`absolute w-3.5 h-3.5 rounded-full animate-ping opacity-75 ${
                    school?.is_open_now ? 'bg-emerald-400' : 'bg-rose-400'
                  }`}
                />
              </div>

              <div>
                <span className="text-[10px] font-black uppercase tracking-wider block" style={{ color: ui.tm }}>
                  Kapı & Mesai Durumu
                </span>
                <span className="text-xs sm:text-sm font-black" style={{ color: ui.tp }}>
                  {school?.status_message || "08:30 - 18:30"}
                </span>
              </div>
            </div>

            <a
              href={`tel:${school?.phone}`}
              className="px-4 py-3.5 rounded-2xl font-bold text-xs flex items-center gap-2 transition-all hover:scale-105 cursor-pointer shadow-md text-white"
              style={{ background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)' }}
              title="Okul Santralini Ara"
            >
              <Phone size={15} />
              <span className="hidden sm:inline">Santrali Ara</span>
            </a>
          </div>
        </div>
      </div>

      {/* ── 2. LİSELİ DOSTU RENKLİ SEKME GEÇİŞLERİ ── */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'all', label: 'Tüm Kampüs', icon: Layers, color: '#8B5CF6' },
          { id: 'cafeteria', label: 'Yemekhane & Kalori', icon: Utensils, color: '#F59E0B' },
          { id: 'announcements', label: 'Duyurular & Geziler', icon: Bell, color: '#EC4899' },
          { id: 'service', label: 'Okul Servisim', icon: Bus, color: '#0EA5E9' },
          { id: 'library', label: 'Soru Bankası & PDF', icon: BookOpen, color: '#6366F1' },
          { id: 'academic', label: 'Öğrenci Kimliğim', icon: GraduationCap, color: '#10B981' },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSection(tab.id as any)}
              className="px-4 py-2.5 rounded-2xl text-xs font-black transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer hover:scale-105"
              style={
                isActive
                  ? {
                      backgroundColor: tab.color,
                      color: "#FFFFFF",
                      boxShadow: `0 8px 20px -4px ${tab.color}66`,
                    }
                  : {
                      color: ui.ts,
                      backgroundColor: ui.soft,
                      border: `1px solid ${ui.line}`,
                    }
              }
            >
              <Icon size={16} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ── 3. YEMEKHANE & KALORİ HESABI (YEMEK UYGULAMASI HİSSİ) ── */}
      {(activeSection === 'all' || activeSection === 'cafeteria') && (
        <Card ui={ui} className="p-6 sm:p-7 relative overflow-hidden">
          {/* Başlık ve Görünüm Seçimi */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b" style={{ borderColor: ui.line }}>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-500 border border-amber-500/30 flex items-center justify-center shadow-md">
                <Utensils size={22} strokeWidth={2.4} />
              </div>
              <div>
                <h3 className="text-lg font-black tracking-tight" style={{ color: ui.tp }}>
                  Günün Sıcak Yemek Menüsü
                </h3>
                <p className="text-xs font-semibold" style={{ color: ui.ts }}>
                  Diyetisyen ve gıda mühendisleri denetiminde dengeli okul menüsü
                </p>
              </div>
            </div>

            <div className="flex items-center p-1 rounded-2xl" style={{ backgroundColor: ui.soft, border: `1px solid ${ui.line}` }}>
              <button
                onClick={() => setCafeteriaView('today')}
                className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  cafeteriaView === 'today'
                    ? "bg-amber-500 text-white shadow-md shadow-amber-500/30"
                    : "hover:text-amber-500"
                }`}
                style={cafeteriaView !== 'today' ? { color: ui.ts } : undefined}
              >
                Günün Menüsü
              </button>
              <button
                onClick={() => setCafeteriaView('weekly')}
                className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  cafeteriaView === 'weekly'
                    ? "bg-amber-500 text-white shadow-md shadow-amber-500/30"
                    : "hover:text-amber-500"
                }`}
                style={cafeteriaView !== 'weekly' ? { color: ui.ts } : undefined}
              >
                Haftalık Liste
              </button>
            </div>
          </div>

          {voteToast && (
            <div className="mt-4 p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 size={18} />
              <span>{voteToast}</span>
            </div>
          )}

          {/* Günün Menüsü Görünümü */}
          {cafeteriaView === 'today' && cafeteria?.today_menu && (
            <div className="mt-6 space-y-6">
              {/* Kalori ve Besin Göstergesi (Büyük ve Görsel) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div
                  className="p-4 rounded-3xl border flex items-center gap-3.5"
                  style={{
                    background: isDark
                      ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.20) 0%, rgba(245, 158, 11, 0.05) 100%)'
                      : 'linear-gradient(135deg, rgba(245, 158, 11, 0.15) 0%, rgba(245, 158, 11, 0.05) 100%)',
                    borderColor: 'rgba(245, 158, 11, 0.35)',
                  }}
                >
                  <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-lg shadow-amber-500/30">
                    <Flame size={24} />
                  </div>
                  <div>
                    <span className="text-[10.5px] font-black uppercase tracking-wider text-amber-500 block">
                      Toplam Enerji
                    </span>
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-black text-amber-500">
                        {cafeteria.today_menu.total_calories}
                      </span>
                      <span className="text-xs font-bold text-amber-600/90">kcal</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-3xl border flex items-center gap-3.5" style={{ backgroundColor: ui.soft, borderColor: ui.line }}>
                  <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 text-indigo-500 border border-indigo-500/30 flex items-center justify-center shrink-0 font-black text-sm">
                    PRO
                  </div>
                  <div>
                    <span className="text-[10.5px] font-black uppercase tracking-wider text-indigo-500 block">
                      Protein
                    </span>
                    <span className="text-xl font-black" style={{ color: ui.tp }}>
                      {cafeteria.today_menu.protein_g} <small className="text-xs font-bold text-slate-400">gram</small>
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-3xl border flex items-center gap-3.5" style={{ backgroundColor: ui.soft, borderColor: ui.line }}>
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 flex items-center justify-center shrink-0 font-black text-sm">
                    KARB
                  </div>
                  <div>
                    <span className="text-[10.5px] font-black uppercase tracking-wider text-emerald-500 block">
                      Karbonhidrat
                    </span>
                    <span className="text-xl font-black" style={{ color: ui.tp }}>
                      {cafeteria.today_menu.carb_g} <small className="text-xs font-bold text-slate-400">gram</small>
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-3xl border flex items-center gap-3.5" style={{ backgroundColor: ui.soft, borderColor: ui.line }}>
                  <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-500 border border-rose-500/30 flex items-center justify-center shrink-0 font-black text-sm">
                    YAĞ
                  </div>
                  <div>
                    <span className="text-[10.5px] font-black uppercase tracking-wider text-rose-500 block">
                      Yağ Dengesi
                    </span>
                    <span className="text-xl font-black" style={{ color: ui.tp }}>
                      {cafeteria.today_menu.fat_g} <small className="text-xs font-bold text-slate-400">gram</small>
                    </span>
                  </div>
                </div>
              </div>

              {/* Yemek Kartları (Görsel ve Kolay Seçilebilir) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {cafeteria.today_menu.items.map((item, idx) => {
                  const icons: Record<string, string> = {
                    'Çorba': '🥣',
                    'Ana Yemek': '🍖',
                    'Garnitür': '🍚',
                    'Salata': '🥗',
                    'Tatlı': '🍮',
                    'Meyve': '🍎',
                  };
                  const emoji = icons[item.category] || '🍽️';

                  return (
                    <div
                      key={idx}
                      className="p-4 rounded-3xl border transition-all duration-200 hover:scale-[1.02] flex items-center justify-between gap-3 shadow-sm"
                      style={{
                        backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.85)',
                        borderColor: ui.line,
                      }}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span className="text-2xl shrink-0 p-2 rounded-2xl bg-black/5 dark:bg-white/5">{emoji}</span>
                        <div className="min-w-0">
                          <span
                            className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md inline-block mb-1"
                            style={{
                              backgroundColor: isDark ? 'rgba(168, 85, 247, 0.2)' : 'rgba(168, 85, 247, 0.12)',
                              color: isDark ? '#D8B4FE' : '#7E22CE',
                            }}
                          >
                            {item.category}
                          </span>
                          <h4 className="text-xs sm:text-sm font-black truncate" style={{ color: ui.tp }}>
                            {item.name}
                          </h4>
                          {item.allergens && item.allergens.length > 0 && (
                            <p className="text-[10px] text-amber-500 font-semibold mt-0.5 truncate">
                              ⚠️ {item.allergens.join(", ")}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="text-right shrink-0 pl-2">
                        <span className="text-base font-black text-amber-500 block">
                          {item.calories}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400">kcal</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Öğrenci Oylama Şeridi (Büyük ve Eğlenceli) */}
              <div
                className="p-5 rounded-3xl border flex flex-col md:flex-row md:items-center justify-between gap-4"
                style={{
                  background: isDark
                    ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.12) 0%, rgba(139, 92, 246, 0.08) 100%)'
                    : 'linear-gradient(135deg, rgba(245, 158, 11, 0.10) 0%, rgba(139, 92, 246, 0.05) 100%)',
                  borderColor: isDark ? 'rgba(245, 158, 11, 0.3)' : 'rgba(245, 158, 11, 0.25)',
                }}
              >
                <div>
                  <span className="text-xs sm:text-sm font-black flex items-center gap-2" style={{ color: ui.tp }}>
                    <span>⭐ Bugünün Menüsüne Puan Ver:</span>
                    {userRating && (
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-500 text-white">
                        {userRating} Yıldız Kaydedildi!
                      </span>
                    )}
                  </span>
                  <div className="flex items-center gap-1.5 mt-2">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const isFilled = (hoverRating || userRating || 0) >= star;
                      return (
                        <button
                          key={star}
                          onClick={() => handleVote(star)}
                          onMouseEnter={() => setHoverRating(star)}
                          onMouseLeave={() => setHoverRating(null)}
                          className="p-1 transition-transform hover:scale-130 active:scale-95 cursor-pointer text-amber-400"
                        >
                          <Star
                            size={26}
                            fill={isFilled ? "#F59E0B" : "none"}
                            stroke="#F59E0B"
                            strokeWidth={2.2}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-3 md:text-right">
                  <div>
                    <div className="flex items-center md:justify-end gap-1.5 text-xl font-black" style={{ color: ui.tp }}>
                      <Star size={20} fill="#F59E0B" stroke="#F59E0B" />
                      <span>{cafeteria.today_menu.rating_avg}</span>
                      <span className="text-xs font-normal text-slate-400">/ 5.0</span>
                    </div>
                    <span className="text-xs font-semibold" style={{ color: ui.ts }}>
                      {cafeteria.today_menu.rating_count} öğrenci oyladı
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Haftalık Menü Tablosu */}
          {cafeteriaView === 'weekly' && (
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {cafeteria?.weekly_menus.map((m) => (
                <div
                  key={m.id}
                  className="p-4 rounded-3xl border flex flex-col justify-between shadow-sm"
                  style={{ backgroundColor: ui.soft, borderColor: ui.line }}
                >
                  <div>
                    <div className="flex items-center justify-between pb-2.5 border-b mb-3" style={{ borderColor: ui.line }}>
                      <span className="text-sm font-black text-purple-600 dark:text-purple-400">{m.day_name}</span>
                      <span className="text-xs font-mono font-bold text-slate-400">{m.menu_date.slice(5)}</span>
                    </div>
                    <ul className="space-y-2.5 text-xs">
                      {m.items.map((it, iIdx) => (
                        <li key={iIdx} className="flex items-center justify-between gap-1">
                          <span className="truncate font-bold" style={{ color: ui.tp }}>
                            {it.name}
                          </span>
                          <span className="text-[10.5px] font-mono font-black text-amber-500 shrink-0">
                            {it.calories}k
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-4 pt-3 border-t flex items-center justify-between text-xs" style={{ borderColor: ui.line }}>
                    <span className="text-slate-400 font-bold">Toplam:</span>
                    <span className="font-black text-amber-500">{m.total_calories} kcal</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* ── 4. SERVİSİM NEREDE? (CANLI HARİTA & ROTA ÇİZELGESİ) ── */}
      {(activeSection === 'all' || activeSection === 'service') && service && (
        <Card ui={ui} className="p-6 sm:p-7 relative overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b" style={{ borderColor: ui.line }}>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-sky-500/15 text-sky-500 border border-sky-500/30 flex items-center justify-center shadow-md">
                <Bus size={22} strokeWidth={2.4} />
              </div>
              <div>
                <h3 className="text-lg font-black tracking-tight" style={{ color: ui.tp }}>
                  Okul Servis Bilgilerim
                </h3>
                <p className="text-xs font-semibold" style={{ color: ui.ts }}>
                  {service.route_name}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mt-6">
            {/* Araç Plakası */}
            <div
              className="p-5 rounded-3xl border flex flex-col justify-between"
              style={{ backgroundColor: ui.soft, borderColor: ui.line }}
            >
              <div>
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 block mb-2">
                  Servis Plakası
                </span>
                {/* Türk Plakası Görünümü */}
                <div className="inline-flex items-center border-2 border-black rounded-lg overflow-hidden bg-white shadow-md">
                  <div className="bg-blue-700 text-white font-black text-xs px-2 py-1.5 flex flex-col items-center">
                    <span className="text-[9px]">TR</span>
                  </div>
                  <span className="px-3 py-1 text-black font-mono font-black text-base tracking-widest">
                    {service.plate_number}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t flex items-center justify-between text-xs" style={{ borderColor: ui.line }}>
                <span className="font-bold text-slate-400">Servis Türü:</span>
                <span className="font-bold" style={{ color: ui.tp }}>Öğrenci Taşıma Servisi</span>
              </div>
            </div>

            {/* Şoför & Rehber Kartı */}
            <div
              className="p-5 rounded-3xl border flex flex-col justify-between"
              style={{ backgroundColor: ui.soft, borderColor: ui.line }}
            >
              <div>
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                  Şoför & İletişim
                </span>
                <h4 className="text-base font-black" style={{ color: ui.tp }}>
                  {service.driver_name}
                </h4>
                <p className="text-xs text-slate-400 mt-1">
                  Rehber: {service.hostess_name}
                </p>
              </div>

              <div className="mt-4 flex items-center gap-2">
                <a
                  href={`tel:${service.driver_phone}`}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/25 transition-all"
                >
                  <Phone size={14} />
                  <span>Şoförü Ara ({service.driver_phone})</span>
                </a>
              </div>
            </div>

            {/* Biniş & İniş Saatleri Çizelgesi */}
            <div
              className="p-5 rounded-3xl border flex flex-col justify-between"
              style={{ backgroundColor: ui.soft, borderColor: ui.line }}
            >
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 block mb-2">
                Zaman Çizelgesi
              </span>

              <div className="space-y-3">
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-black/5 dark:bg-white/5">
                  <span className="text-xs font-bold" style={{ color: ui.ts }}>Sabah Evden Biniş:</span>
                  <span className="text-sm font-mono font-black text-purple-500">{service.morning_pickup_time}</span>
                </div>
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-black/5 dark:bg-white/5">
                  <span className="text-xs font-bold" style={{ color: ui.ts }}>Akşam Okuldan Çıkış:</span>
                  <span className="text-sm font-mono font-black text-purple-500">{service.evening_dropoff_time}</span>
                </div>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* ── 5. DUYURULAR VE ETKİNLİKLER (AJANDA & KAMPÜSTE NELER OLUYOR) ── */}
      {(activeSection === 'all' || activeSection === 'announcements') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Sol Kolon: Okul Duyuruları */}
          <Card ui={ui} className="p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b mb-5" style={{ borderColor: ui.line }}>
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-purple-500/15 text-purple-500 border border-purple-500/30 flex items-center justify-center">
                    <Bell size={20} />
                  </div>
                  <div>
                    <h3 className="text-base font-black tracking-tight" style={{ color: ui.tp }}>
                      Okul Duyuruları ({announcements.length})
                    </h3>
                    <span className="text-[11px] font-semibold text-slate-400">Resmi İdare & Zümre</span>
                  </div>
                </div>

                <button
                  onClick={() => setShowAllAnnouncementsModal(true)}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer hover:scale-105 shadow-sm"
                  style={{
                    backgroundColor: isDark ? "rgba(168, 85, 247, 0.18)" : "rgba(147, 51, 234, 0.10)",
                    color: isDark ? "#D8B4FE" : "#6B21A8",
                    border: `1px solid ${isDark ? "rgba(168, 85, 247, 0.35)" : "rgba(147, 51, 234, 0.25)"}`,
                  }}
                  title="Tüm Duyuruları Gör"
                >
                  <span>Tümünü Gör</span>
                  <ChevronRight size={14} />
                </button>
              </div>

              <div className="space-y-3.5">
                {announcements.slice(0, 3).map((a, i) => (
                  <div
                    key={a.id}
                    onClick={() => setSelectedAnnouncement(a)}
                    className="p-4 rounded-3xl border transition-all duration-200 hover:scale-[1.01] cursor-pointer group"
                    style={{ backgroundColor: ui.soft, borderColor: ui.line }}
                  >
                    <div className="flex items-center justify-between text-[11px] mb-1.5 font-bold">
                      <span className="px-2 py-0.5 rounded-md bg-purple-600 text-white text-[10px]">
                        {i === 0 ? "YENİ DUYURU" : "DUYURU"}
                      </span>
                      <span className="text-slate-400 font-mono">{a.published_at}</span>
                    </div>
                    <h4 className="text-xs sm:text-sm font-black group-hover:text-purple-500 transition-colors line-clamp-1" style={{ color: ui.tp }}>
                      {a.title}
                    </h4>
                    <p className="text-xs mt-1.5 line-clamp-2 leading-relaxed" style={{ color: ui.ts }}>
                      {a.content}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {announcements.length > 3 && (
              <button
                onClick={() => setShowAllAnnouncementsModal(true)}
                className="w-full mt-4 py-2.5 rounded-2xl border text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.01] shadow-sm"
                style={{
                  backgroundColor: ui.soft,
                  borderColor: ui.line,
                  color: ui.tp,
                }}
              >
                <span>Tüm Okul Duyurularını Gör ({announcements.length})</span>
                <ChevronRight size={14} className="text-purple-500" />
              </button>
            )}
          </Card>

          {/* Sağ Kolon: Kampüs Etkinlikleri & Geziler */}
          <Card ui={ui} className="p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b mb-5" style={{ borderColor: ui.line }}>
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 flex items-center justify-center">
                    <CalendarDays size={20} />
                  </div>
                  <div>
                    <h3 className="text-base font-black tracking-tight" style={{ color: ui.tp }}>
                      Etkinlikler & Geziler ({events.length})
                    </h3>
                    <span className="text-[11px] font-semibold text-slate-400">Kariyer, Bilim & Sanat</span>
                  </div>
                </div>

                <button
                  onClick={() => setShowAllEventsModal(true)}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer hover:scale-105 shadow-sm"
                  style={{
                    backgroundColor: isDark ? "rgba(16, 185, 129, 0.18)" : "rgba(16, 185, 129, 0.10)",
                    color: isDark ? "#6EE7B7" : "#047857",
                    border: `1px solid ${isDark ? "rgba(16, 185, 129, 0.35)" : "rgba(16, 185, 129, 0.25)"}`,
                  }}
                  title="Tüm Etkinlikleri Gör"
                >
                  <span>Tümünü Gör</span>
                  <ChevronRight size={14} />
                </button>
              </div>

              <div className="space-y-3.5">
                {events.slice(0, 3).map((ev) => (
                  <div
                    key={ev.id}
                    onClick={() => setSelectedEvent(ev)}
                    className="p-4 rounded-3xl border flex items-start gap-4 transition-all duration-200 hover:scale-[1.01] cursor-pointer group"
                    style={{ backgroundColor: ui.soft, borderColor: ui.line }}
                  >
                    {/* Tarih Bloğu */}
                    <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 flex flex-col items-center justify-center shrink-0">
                      <span className="text-base font-black leading-none">{ev.event_date.slice(8)}</span>
                      <span className="text-[10px] font-extrabold uppercase mt-1">Kasım</span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-black/10 dark:bg-white/10" style={{ color: ui.tp }}>
                          {ev.category}
                        </span>
                        <span className="text-[11px] font-mono font-bold text-purple-500">
                          {ev.start_time} - {ev.end_time}
                        </span>
                      </div>

                      <h4 className="text-xs sm:text-sm font-black line-clamp-1 group-hover:text-emerald-500 transition-colors" style={{ color: ui.tp }}>
                        {ev.title}
                      </h4>
                      <p className="text-[11.5px] mt-1 line-clamp-1" style={{ color: ui.ts }}>
                        📍 {ev.location} • {ev.organizer}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {events.length > 3 && (
              <button
                onClick={() => setShowAllEventsModal(true)}
                className="w-full mt-4 py-2.5 rounded-2xl border text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.01] shadow-sm"
                style={{
                  backgroundColor: ui.soft,
                  borderColor: ui.line,
                  color: ui.tp,
                }}
              >
                <span>Tüm Kampüs Etkinliklerini Gör ({events.length})</span>
                <ChevronRight size={14} className="text-emerald-500" />
              </button>
            )}
          </Card>
        </div>
      )}

      {/* ── 6. DİJİTAL KÜTÜPHANE & Z-KİTAP GİRİŞ KAPISI ── */}
      {(activeSection === 'all' || activeSection === 'library') && (
        <div
          onClick={() => {
            setSelectedZKitapId(null);
            setIsZKitapOpen(true);
          }}
          className="group relative rounded-3xl p-7 sm:p-9 border shadow-2xl cursor-pointer overflow-hidden transition-all duration-300 hover:scale-[1.01] select-none"
          style={{
            background: isDark
              ? 'radial-gradient(ellipse at 20% 0%, rgba(124, 58, 237, 0.28) 0%, rgba(15, 23, 42, 0.95) 70%, rgba(8, 10, 18, 0.98) 100%)'
              : 'radial-gradient(ellipse at 20% 0%, rgba(224, 231, 255, 0.95) 0%, rgba(248, 250, 252, 0.98) 70%, rgba(255, 255, 255, 1) 100%)',
            borderColor: isDark ? 'rgba(139, 92, 246, 0.4)' : 'rgba(139, 92, 246, 0.25)',
          }}
        >
          {/* Ambient Arka Plan Parıltısı */}
          <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-purple-600/20 blur-[100px] pointer-events-none group-hover:scale-125 transition-transform duration-700" />
          <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-indigo-600/15 blur-[100px] pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            {/* Sol: Logo + Başlık + Detaylar */}
            <div className="flex items-start sm:items-center gap-5 sm:gap-6">
              <div
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl flex items-center justify-center text-3xl sm:text-4xl shadow-xl shrink-0 border transition-transform duration-500 group-hover:scale-105 group-hover:rotate-3"
                style={{
                  background: 'linear-gradient(135deg, #7C3AED 0%, #4F46E5 100%)',
                  borderColor: 'rgba(255,255,255,0.25)',
                  boxShadow: '0 12px 30px rgba(124, 58, 237, 0.4)',
                }}
              >
                📚
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="px-3 py-1 rounded-full text-[10.5px] font-black uppercase tracking-wider bg-purple-600 text-white shadow-md shadow-purple-600/30">
                    OLTVIA Z-Kitap
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Herkese Açık & Canlı</span>
                  </span>
                  <span className="text-xs font-semibold text-slate-400 hidden sm:inline">
                    • 140+ Orijinal Kaynak & Deneme
                  </span>
                </div>

                <h3 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight leading-tight" style={{ color: ui.tp }}>
                  OLTVIA Açık Z-Kütüphane & Sınav Portalı
                </h3>

                <p className="text-xs sm:text-sm font-medium text-slate-400 max-w-2xl leading-relaxed">
                  9, 10, 11, 12. Sınıf ve TYT-AYT fasikülleri; interaktif optik form, PDF üzerine kalemle çözüm ve çizim desteği, öğretmenle dosya paylaşımı ve özel Pomodoro zamanlayıcı ile tek tıkla açılır.
                </p>

                {/* Özellik Rozetleri */}
                <div className="flex flex-wrap items-center gap-2 pt-1.5">
                  <span className="px-3 py-1 rounded-xl text-[11px] font-bold border" style={{ backgroundColor: ui.soft, borderColor: ui.line, color: ui.tp }}>
                    📝 ÖSYM Optik Sınav
                  </span>
                  <span className="px-3 py-1 rounded-xl text-[11px] font-bold border" style={{ backgroundColor: ui.soft, borderColor: ui.line, color: ui.tp }}>
                    🖍️ PDF Üzerine Çizim & Kalem
                  </span>
                  <span className="px-3 py-1 rounded-xl text-[11px] font-bold border" style={{ backgroundColor: ui.soft, borderColor: ui.line, color: ui.tp }}>
                    ⏱️ Pomodoro & Özel Süre
                  </span>
                  <span className="px-3 py-1 rounded-xl text-[11px] font-bold border" style={{ backgroundColor: ui.soft, borderColor: ui.line, color: ui.tp }}>
                    📊 Otomatik Konu Analizi
                  </span>
                </div>
              </div>
            </div>

            {/* Sağ: Büyük Çekici Giriş Butonu */}
            <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end justify-between gap-3 shrink-0">
              <button
                type="button"
                className="w-full sm:w-auto px-7 py-4 rounded-2xl font-black text-sm text-white flex items-center justify-center gap-3 shadow-2xl transition-all duration-300 group-hover:scale-105 cursor-pointer"
                style={{
                  background: 'linear-gradient(135deg, #7C3AED 0%, #6366F1 50%, #4F46E5 100%)',
                  boxShadow: '0 10px 30px rgba(124, 58, 237, 0.45)',
                }}
              >
                <Sparkles size={18} className="animate-spin-slow" />
                <span>Kütüphaneye Giriş Yap</span>
                <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
              </button>

              <span className="text-[11px] font-bold text-slate-400">
                Tıkla ve Z-Kitap modunda anında çöz
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ── 7. ÖĞRENCİ DİJİTAL KİMLİK KARTI (AKADEMİK KAYIT MERKEZİ) ── */}
      {(activeSection === 'all' || activeSection === 'academic') && academic && (
        <div
          className="rounded-3xl p-6 sm:p-8 border shadow-xl relative overflow-hidden"
          style={{
            background: isDark
              ? 'linear-gradient(135deg, rgba(20, 24, 38, 0.95) 0%, rgba(13, 16, 26, 0.98) 100%)'
              : 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(246, 248, 252, 0.95) 100%)',
            borderColor: isDark ? 'rgba(16, 185, 129, 0.35)' : 'rgba(16, 185, 129, 0.25)',
          }}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b" style={{ borderColor: ui.line }}>
            {/* Öğrenci Kimlik Başlığı */}
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-white font-black text-2xl flex items-center justify-center shadow-lg shadow-emerald-500/30 shrink-0">
                AK
              </div>
              <div>
                <span className="text-[11px] font-black uppercase tracking-wider text-emerald-500 block">
                  Dijital Öğrenci Kimliği
                </span>
                <h3 className="text-xl sm:text-2xl font-black" style={{ color: ui.tp }}>
                  {academic.student_name}
                </h3>
                <p className="text-xs font-semibold" style={{ color: ui.ts }}>
                  {academic.class_name} • #{academic.student_number} • {academic.enrollment_status}
                </p>
              </div>
            </div>

            {/* Başarı & Derece Rozetleri */}
            <div className="flex items-center gap-3">
              <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-right">
                <span className="text-[10.5px] font-black uppercase text-emerald-500 block">Genel Başarı</span>
                <span className="text-xl font-black text-emerald-500">{academic.gpa}</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-purple-500/15 border border-purple-500/30 text-right">
                <span className="text-[10.5px] font-black uppercase text-purple-400 block">Şube Sırası</span>
                <span className="text-xl font-black text-purple-400">{academic.class_rank}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6 text-xs font-semibold">
            <div className="p-4 rounded-2xl border flex items-center gap-3" style={{ backgroundColor: ui.soft, borderColor: ui.line }}>
              <User size={20} className="text-indigo-400 shrink-0" />
              <div>
                <span className="text-[10.5px] text-slate-400 block">Sınıf Danışman Öğretmeni:</span>
                <span className="font-bold text-sm" style={{ color: ui.tp }}>{academic.class_teacher}</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl border flex items-center gap-3" style={{ backgroundColor: ui.soft, borderColor: ui.line }}>
              <Award size={20} className="text-cyan-400 shrink-0" />
              <div>
                <span className="text-[10.5px] text-slate-400 block">PDR & Rehberlik Danışmanı:</span>
                <span className="font-bold text-sm" style={{ color: ui.tp }}>{academic.counselor_teacher}</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl border flex items-center gap-3 sm:col-span-2 lg:col-span-1" style={{ backgroundColor: ui.soft, borderColor: ui.line }}>
              <Clock size={20} className="text-amber-400 shrink-0" />
              <div>
                <span className="text-[10.5px] text-slate-400 block">Devamsızlık Durumu:</span>
                <span className="font-bold text-sm text-amber-500">{academic.absence_status}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── DUYURU DETAY MODALI ── */}
      <AnimatePresence>
        {selectedAnnouncement && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg rounded-3xl p-6 sm:p-7 border shadow-2xl relative"
              style={{
                background: isDark
                  ? "linear-gradient(135deg, rgba(30, 20, 55, 0.98) 0%, rgba(15, 12, 28, 0.98) 100%)"
                  : "#FFFFFF",
                borderColor: isDark ? "rgba(168, 85, 247, 0.35)" : "rgba(203, 213, 225, 0.85)",
                boxShadow: isDark
                  ? "0 25px 50px -12px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(168, 85, 247, 0.2)"
                  : "0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(0, 0, 0, 0.08)",
              }}
            >
              <button
                onClick={() => setSelectedAnnouncement(null)}
                className="absolute top-5 right-5 p-2 rounded-xl transition-colors cursor-pointer hover:bg-black/10 dark:hover:bg-white/10"
                style={{ color: ui.ts }}
              >
                <X size={18} />
              </button>

              <div className="flex items-center gap-3.5 mb-5">
                <div className="w-12 h-12 rounded-2xl bg-purple-600/20 text-purple-400 border border-purple-500/30 flex items-center justify-center shrink-0">
                  <Bell size={24} />
                </div>
                <div>
                  <span className="text-[11px] font-mono text-purple-400 uppercase font-black">
                    Resmi Okul Duyurusu • {selectedAnnouncement.published_at}
                  </span>
                  <h3 className="text-base sm:text-lg font-black tracking-tight" style={{ color: ui.tp }}>
                    {selectedAnnouncement.title}
                  </h3>
                </div>
              </div>

              <div
                className="p-5 rounded-2xl border text-xs sm:text-sm leading-relaxed font-medium"
                style={{ backgroundColor: ui.soft, borderColor: ui.line, color: ui.tp }}
              >
                {selectedAnnouncement.content}
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setSelectedAnnouncement(null)}
                  className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black text-xs transition-all cursor-pointer shadow-lg shadow-purple-600/30 hover:scale-105"
                >
                  Kapat
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── TÜM DUYURULAR GENİŞ MODALI (TÜMÜNÜ GÖR) ── */}
      <AnimatePresence>
        {showAllAnnouncementsModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-2xl rounded-3xl p-6 sm:p-7 border shadow-2xl relative max-h-[85vh] flex flex-col"
              style={{
                background: isDark
                  ? "linear-gradient(135deg, rgba(30, 20, 55, 0.98) 0%, rgba(15, 12, 28, 0.98) 100%)"
                  : "#FFFFFF",
                borderColor: isDark ? "rgba(168, 85, 247, 0.35)" : "rgba(203, 213, 225, 0.85)",
                boxShadow: isDark
                  ? "0 25px 50px -12px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(168, 85, 247, 0.2)"
                  : "0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(0, 0, 0, 0.08)",
              }}
            >
              <div className="flex items-center justify-between pb-4 border-b shrink-0" style={{ borderColor: ui.line }}>
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-purple-600/20 text-purple-400 border border-purple-500/30 flex items-center justify-center shrink-0">
                    <Bell size={22} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black tracking-tight" style={{ color: ui.tp }}>
                      Tüm Okul Duyuruları ({announcements.length})
                    </h3>
                    <p className="text-xs text-slate-400 font-medium">Resmi Kurumsal Duyuru ve Bülten Arşivi</p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setShowAllAnnouncementsModal(false);
                    setAnnouncementSearch('');
                  }}
                  className="p-2 rounded-xl transition-colors cursor-pointer hover:bg-black/10 dark:hover:bg-white/10"
                  style={{ color: ui.ts }}
                >
                  <X size={18} />
                </button>
              </div>

              {/* Arama Çubuğu */}
              <div className="my-4 shrink-0">
                <input
                  type="text"
                  placeholder="Duyuru başlığı veya içeriğinde ara..."
                  value={announcementSearch}
                  onChange={(e) => setAnnouncementSearch(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                  style={{
                    backgroundColor: ui.soft,
                    borderColor: ui.line,
                    color: ui.tp,
                  }}
                />
              </div>

              {/* Duyurular Listesi */}
              <div className="overflow-y-auto space-y-3 pr-1.5 flex-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full">
                {announcements
                  .filter((a) => {
                    const q = announcementSearch.toLowerCase();
                    return !q || a.title.toLowerCase().includes(q) || a.content.toLowerCase().includes(q);
                  })
                  .map((a, i) => (
                    <div
                      key={a.id}
                      onClick={() => setSelectedAnnouncement(a)}
                      className="p-4 rounded-2xl border transition-all duration-200 hover:scale-[1.01] cursor-pointer group"
                      style={{ backgroundColor: ui.soft, borderColor: ui.line }}
                    >
                      <div className="flex items-center justify-between text-[11px] mb-1 font-bold">
                        <span className="px-2 py-0.5 rounded-md bg-purple-600 text-white text-[10px]">
                          {i === 0 ? "YENİ DUYURU" : "DUYURU"}
                        </span>
                        <span className="text-slate-400 font-mono">{a.published_at}</span>
                      </div>
                      <h4 className="text-xs sm:text-sm font-black group-hover:text-purple-500 transition-colors" style={{ color: ui.tp }}>
                        {a.title}
                      </h4>
                      <p className="text-xs mt-1 line-clamp-2 leading-relaxed" style={{ color: ui.ts }}>
                        {a.content}
                      </p>
                    </div>
                  ))}
              </div>

              <div className="mt-4 pt-3 border-t flex justify-end shrink-0" style={{ borderColor: ui.line }}>
                <button
                  onClick={() => {
                    setShowAllAnnouncementsModal(false);
                    setAnnouncementSearch('');
                  }}
                  className="px-6 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black text-xs transition-all cursor-pointer shadow-md shadow-purple-600/30"
                >
                  Kapat
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── TÜM ETKİNLİKLER & GEZİLER GENİŞ MODALI (TÜMÜNÜ GÖR) ── */}
      <AnimatePresence>
        {showAllEventsModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-2xl rounded-3xl p-6 sm:p-7 border shadow-2xl relative max-h-[85vh] flex flex-col"
              style={{
                background: isDark
                  ? "linear-gradient(135deg, rgba(30, 20, 55, 0.98) 0%, rgba(15, 12, 28, 0.98) 100%)"
                  : "#FFFFFF",
                borderColor: isDark ? "rgba(16, 185, 129, 0.35)" : "rgba(203, 213, 225, 0.85)",
                boxShadow: isDark
                  ? "0 25px 50px -12px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(16, 185, 129, 0.2)"
                  : "0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(0, 0, 0, 0.08)",
              }}
            >
              <div className="flex items-center justify-between pb-4 border-b shrink-0" style={{ borderColor: ui.line }}>
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
                    <CalendarDays size={22} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black tracking-tight" style={{ color: ui.tp }}>
                      Tüm Kampüs Etkinlikleri & Geziler ({events.length})
                    </h3>
                    <p className="text-xs text-slate-400 font-medium">Akademik, Bilimsel ve Sosyal Faaliyet Takvimi</p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setShowAllEventsModal(false);
                    setEventSearch('');
                  }}
                  className="p-2 rounded-xl transition-colors cursor-pointer hover:bg-black/10 dark:hover:bg-white/10"
                  style={{ color: ui.ts }}
                >
                  <X size={18} />
                </button>
              </div>

              {/* Arama Çubuğu */}
              <div className="my-4 shrink-0">
                <input
                  type="text"
                  placeholder="Etkinlik veya gezi ara (örn: İTÜ, Robotik, CERN, Deneme)..."
                  value={eventSearch}
                  onChange={(e) => setEventSearch(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                  style={{
                    backgroundColor: ui.soft,
                    borderColor: ui.line,
                    color: ui.tp,
                  }}
                />
              </div>

              {/* Etkinlikler Listesi */}
              <div className="overflow-y-auto space-y-3.5 pr-1.5 flex-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full">
                {events
                  .filter((ev) => {
                    const q = eventSearch.toLowerCase();
                    return !q || ev.title.toLowerCase().includes(q) || ev.category.toLowerCase().includes(q) || ev.location.toLowerCase().includes(q);
                  })
                  .map((ev) => (
                    <div
                      key={ev.id}
                      onClick={() => setSelectedEvent(ev)}
                      className="p-4 rounded-2xl border flex items-start gap-4 transition-all duration-200 hover:scale-[1.01] cursor-pointer group"
                      style={{ backgroundColor: ui.soft, borderColor: ui.line }}
                    >
                      <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 flex flex-col items-center justify-center shrink-0">
                        <span className="text-base font-black leading-none">{ev.event_date.slice(8)}</span>
                        <span className="text-[10px] font-extrabold uppercase mt-1">Kasım</span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                            {ev.category}
                          </span>
                          <span className="text-[11px] font-mono font-bold text-purple-500">
                            {ev.start_time} - {ev.end_time}
                          </span>
                        </div>

                        <h4 className="text-xs sm:text-sm font-black group-hover:text-emerald-500 transition-colors" style={{ color: ui.tp }}>
                          {ev.title}
                        </h4>
                        <p className="text-[11.5px] mt-1 line-clamp-2 leading-relaxed" style={{ color: ui.ts }}>
                          {ev.description}
                        </p>
                        <p className="text-[11px] mt-1.5 font-semibold text-slate-400">
                          📍 {ev.location} • {ev.organizer}
                        </p>
                      </div>
                    </div>
                  ))}
              </div>

              <div className="mt-4 pt-3 border-t flex justify-end shrink-0" style={{ borderColor: ui.line }}>
                <button
                  onClick={() => {
                    setShowAllEventsModal(false);
                    setEventSearch('');
                  }}
                  className="px-6 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs transition-all cursor-pointer shadow-md shadow-emerald-600/30"
                >
                  Kapat
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── TEKİL ETKİNLİK DETAY MODALI ── */}
      <AnimatePresence>
        {selectedEvent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg rounded-3xl p-6 sm:p-7 border shadow-2xl relative"
              style={{
                background: isDark
                  ? "linear-gradient(135deg, rgba(30, 20, 55, 0.98) 0%, rgba(15, 12, 28, 0.98) 100%)"
                  : "#FFFFFF",
                borderColor: isDark ? "rgba(16, 185, 129, 0.35)" : "rgba(203, 213, 225, 0.85)",
                boxShadow: isDark
                  ? "0 25px 50px -12px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(16, 185, 129, 0.2)"
                  : "0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(0, 0, 0, 0.08)",
              }}
            >
              <button
                onClick={() => setSelectedEvent(null)}
                className="absolute top-5 right-5 p-2 rounded-xl transition-colors cursor-pointer hover:bg-black/10 dark:hover:bg-white/10"
                style={{ color: ui.ts }}
              >
                <X size={18} />
              </button>

              <div className="flex items-center gap-3.5 mb-5">
                <div className="w-12 h-12 rounded-2xl bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
                  <CalendarDays size={24} />
                </div>
                <div>
                  <span className="text-[11px] font-mono text-emerald-500 uppercase font-black">
                    {selectedEvent.category} • {selectedEvent.event_date}
                  </span>
                  <h3 className="text-base sm:text-lg font-black tracking-tight" style={{ color: ui.tp }}>
                    {selectedEvent.title}
                  </h3>
                </div>
              </div>

              <div className="space-y-3 py-1 text-xs">
                <div className="flex items-center justify-between p-3 rounded-xl border" style={{ backgroundColor: ui.soft, borderColor: ui.line }}>
                  <span className="text-slate-400 font-bold">Saat:</span>
                  <span className="font-mono font-black text-purple-500">{selectedEvent.start_time} - {selectedEvent.end_time}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl border" style={{ backgroundColor: ui.soft, borderColor: ui.line }}>
                  <span className="text-slate-400 font-bold">Konum / Mekân:</span>
                  <span className="font-bold" style={{ color: ui.tp }}>{selectedEvent.location}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl border" style={{ backgroundColor: ui.soft, borderColor: ui.line }}>
                  <span className="text-slate-400 font-bold">Düzenleyen Birim:</span>
                  <span className="font-bold text-emerald-500">{selectedEvent.organizer}</span>
                </div>
              </div>

              <div
                className="mt-4 p-4 rounded-2xl border text-xs sm:text-sm leading-relaxed font-medium"
                style={{ backgroundColor: ui.soft, borderColor: ui.line, color: ui.tp }}
              >
                {selectedEvent.description || "Etkinlik detayları ve katılım koşulları ilgili okul zümresi tarafından belirlenmiştir."}
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setSelectedEvent(null)}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs transition-all cursor-pointer shadow-lg shadow-emerald-600/30 hover:scale-105"
                >
                  Tamam
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── 8. OLTVIA Z-KİTAP & İNTERAKTİF SINAV PORTALI ── */}
      <OltviaZKitapPortal
        isOpen={isZKitapOpen}
        onClose={() => {
          setIsZKitapOpen(false);
          setSelectedZKitapId(null);
        }}
        theme={isDark ? 'dark' : 'light'}
        initialResourceId={selectedZKitapId}
      />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   10. ÖĞRETMENLER
   ═══════════════════════════════════════════════════════════════════════════ */
function Ogretmenler({ ui }: { ui: Ui }) {
  return (
    <>
      <PageHeader ui={ui} title="Öğretmenler" sub="Ders öğretmenlerin, ofis saatleri ve iletişim" right={<Pill ui={ui} tone="green">Öğretmen Kadrosu</Pill>} />
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   11. REHBERLİK & PDR
   ═══════════════════════════════════════════════════════════════════════════ */
function Rehberlik({ ui }: { ui: Ui }) {
  return <OltviaStudentRehberlikView ui={ui} />;
}

/* ═══════════════════════════════════════════════════════════════════════════
   12. AYARLAR
   ═══════════════════════════════════════════════════════════════════════════ */
function Ayarlar({ ui }: { ui: Ui }) {
  return (
    <>
      <PageHeader ui={ui} title="Ayarlar" sub="Hesap, bildirim ve gizlilik tercihlerin" />
    </>
  );
}


/* ═══════════════════════════════════════════════════════════════════════════
   13. PROFİLİM (BOŞ ŞABLON - TEKER TEKER TASARLANACAK)
   ═══════════════════════════════════════════════════════════════════════════ */
function Profilim({ ui, user }: { ui: Ui; user: StudentUser | null }) {
  return <div className="min-h-[400px]" />;
}

/* ═══════════════════════════════════════════════════════════════════════════
   14. GÜNLÜK ZİNCİR KIRMA VE HEDEF (GERÇEK GİRİŞ SAYACI & ÇALIŞMA SERİSİ)
   ═══════════════════════════════════════════════════════════════════════════ */
function ZincirVeHedef({ ui }: { ui: Ui }) {
  return (
    <OltviaStudentZincirVeHedefView
      ui={{
        ...ui,
        bg: ui.isDark ? '#0D0F14' : '#E9E3DE',
        card: ui.isDark ? 'rgba(20, 24, 33, 0.75)' : '#FFFFFF',
        cardBorder: ui.line,
        hover: ui.isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.03)',
      }}
    />
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   15. SIRALAMAM (OYUNLAŞTIRILMIŞ VE FİZİKİ SIRALAMA PORTALİ)
   ═══════════════════════════════════════════════════════════════════════════ */
function Siralamam({ ui }: { ui: Ui }) {
  return (
    <OltviaStudentSiralamamView
      ui={{
        ...ui,
        bg: ui.isDark ? '#0D0F14' : '#E9E3DE',
        card: ui.isDark ? 'rgba(20, 24, 33, 0.75)' : '#FFFFFF',
        cardBorder: ui.line,
        hover: ui.isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.03)',
      }}
    />
  );
}
