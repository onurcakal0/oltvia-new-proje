"use client";
import React, { useRef, useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flame,
  GraduationCap,
  Mail,
  MapPin,
  Plus,
  Send,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { SidebarTheme } from './OltviaStudentSidebar';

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
      fetch(`${backendUrl}/api/v1/auth/me`, {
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
  };

  return (
    <div
      className="absolute top-[84px] bottom-0 left-0 right-0 overflow-y-auto overflow-x-hidden pt-4 pb-10 transition-all duration-300 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full"
      style={{
        paddingLeft: isExpanded ? '304px' : '89px',
        paddingRight: '28px',
        scrollbarColor: isDark ? 'rgba(255,255,255,0.15) transparent' : 'rgba(0,0,0,0.12) transparent',
      }}
    >
      <div className="max-w-[1360px] w-full">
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
   2. DERS PROGRAMI
   ═══════════════════════════════════════════════════════════════════════════ */
function DersProgrami({ ui }: { ui: Ui }) {
  return (
    <>
      <PageHeader ui={ui} title="Ders Programı" sub="12-A Sayısal • 2026-2027 Güz Dönemi" right={<Pill ui={ui} tone="green">12-A Sayısal</Pill>} />
    </>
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
  return (
    <>
      <PageHeader ui={ui} title="Sınav Sonuçları" sub="Son denemelerinin TYT / AYT net dökümü ve sıralamaların" right={<Pill ui={ui} tone="green">Aktif Dönem</Pill>} />
    </>
  );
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
   9. OKULUM
   ═══════════════════════════════════════════════════════════════════════════ */
function Okulum({ ui }: { ui: Ui }) {
  return (
    <>
      <PageHeader ui={ui} title="Okulum" sub="Okul duyuruları, akademik takvim ve etkinlikler" right={<Pill ui={ui} tone="neutral">Okul Portalı</Pill>} />
    </>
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
  return (
    <>
      <PageHeader ui={ui} title="Rehberlik & PDR" sub="Psikolojik danışmanın ve çalışma stratejisi desteğin" right={<Pill ui={ui} tone="neutral">PDR Servisi</Pill>} />
    </>
  );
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
