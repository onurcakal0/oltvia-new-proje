"use client";
import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  Brain,
  Check,
  Compass,
  Crown,
  Flame,
  Gauge,
  Gem,
  Hexagon,
  Link2,
  Lock,
  LucideIcon,
  Mountain,
  Orbit,
  Shield,
  Sparkles,
  Sprout,
  Sun,
  Swords,
  Target,
  TrendingUp,
  Wind,
  Zap,
} from 'lucide-react';
import { MILESTONES, MilestoneItem } from '../lib/streakManager';

/**
 * Yarım Ay Yörünge Profil Çerçeveleri Karuseli — Koleksiyon Tasarımı
 * ──────────────────────────────────────────────────────────────────
 * 4 prestij katmanında (Temel, Ritim, Ustalık, Zirve) 20 özgün çerçeve:
 * - Abartılı neon yerine fırçalanmış metal, safir, platin, sedef ve kronograf
 *   saat bezeli estetiğinden ilham alan minimal ve arzu uyandıran tasarımlar.
 * - 120fps açısal rAF motoru: hızlı kaydırmada sıfır bozulma, dengeli hassasiyet.
 * - Kilitli çerçeveler de gerçek tasarımlarıyla tam önizlenebilir.
 */

interface ArcUi {
  isDark: boolean;
  tp: string;
  ts: string;
  line: string;
  soft: string;
}

interface Props {
  ui: ArcUi;
  milestones: MilestoneItem[];
  currentStreak: number;
  equippedFrame: string;
  onEquip: (m: MilestoneItem) => void;
}

const STEP_DEG = 21;
const STEP_RAD = (STEP_DEG * Math.PI) / 180;
const CIRCLE_SIZE = 96;

const FRAME_ICONS: Record<string, LucideIcon> = {
  spark_bronze: Sprout,
  flame_amber: Flame,
  fire_starter: Zap,
  momentum_spark: TrendingUp,
  rhythm_purple: Target,
  aura_indigo: Compass,
  fire_ring: Orbit,
  shield_emerald: Shield,
  steel_will: Swords,
  storm_rider: Wind,
  mind_flow: Brain,
  silver_chain: Link2,
  legend_crown: Crown,
  solar_flare: Sun,
  starlight_nova: Sparkles,
  marathon_flame: Gauge,
  mountain_peak: Mountain,
  diamond_crystal: Gem,
  century_gold: Award,
  titan_lightning: Hexagon,
};

interface FrameDesign {
  tierLabel: string;
  gradient: string;
  accent: string;
  duration: string;
  thickness: number;
  glow: string;
  tint: string;
}

// 20 Haftanın her biri için rafine, materyal odaklı koleksiyon çerçevesi
const FRAME_DESIGNS: FrameDesign[] = [
  // ── BÖLÜM I: TEMEL (1–5. Hafta) — Fırçalanmış Sıcak Metaller ──
  {
    // 1. Hafta — Fırçalanmış Bronz
    tierLabel: 'Başlangıç',
    gradient: 'conic-gradient(from 20deg, #563E1C55 0deg, #9B703299 110deg, #DBBE8CE6 165deg, #F8F5E7F2 182deg, #9B703288 210deg, #563E1C55 360deg)',
    accent: '#CBA364',
    duration: '14s',
    thickness: 2,
    glow: '0 0 22px -6px rgba(203,163,100,0.55)',
    tint: 'rgba(203,163,100,0.08)',
  },
  {
    // 2. Hafta — Sıcak Kehribar
    tierLabel: 'Başlangıç',
    gradient: 'conic-gradient(from 0deg, #74372844 0deg, #B88B46BB 130deg, #E8D5AFF0 178deg, #FBF9F0F5 192deg, #936B2F99 225deg, #74372844 360deg)',
    accent: 'var(--c-ochre)',
    duration: '13s',
    thickness: 2,
    glow: '0 0 22px -6px rgba(209,174,116,0.55)',
    tint: 'rgba(209,174,116,0.08)',
  },
  {
    // 3. Hafta — OLTVIA Mercan İmzası
    tierLabel: 'Başlangıç',
    gradient: 'conic-gradient(from 0deg, #6D342644 0deg, #B79A66CC 125deg, #DCCDB2F2 175deg, #FFFFFFF0 190deg, #B79A6688 225deg, #6D342644 360deg)',
    accent: 'var(--c-sand)',
    duration: '12s',
    thickness: 2.2,
    glow: '0 0 24px -5px rgba(183,154,102,0.6)',
    tint: 'rgba(183,154,102,0.08)',
  },
  {
    // 4. Hafta — Mat Şampanya Altın
    tierLabel: 'Başlangıç',
    gradient: 'conic-gradient(from 0deg, #63481F44 0deg, #BC904DBB 115deg, #F5EBD6F0 170deg, #FFFFFFFA 186deg, #D7B78299 220deg, #63481F44 360deg)',
    accent: '#D7B782',
    duration: '11.5s',
    thickness: 2.2,
    glow: '0 0 24px -5px rgba(215,183,130,0.58)',
    tint: 'rgba(215,183,130,0.08)',
  },
  {
    // 5. Hafta — Saten Ametist
    tierLabel: 'Başlangıç',
    gradient: 'conic-gradient(from 0deg, #2F445C44 0deg, #5B7693CC 120deg, #BBC8D4F0 174deg, #FFFFFFF2 188deg, #4A648199 225deg, #2F445C44 360deg)',
    accent: '#728BA4',
    duration: '11s',
    thickness: 2.25,
    glow: '0 0 24px -5px rgba(114,139,164,0.6)',
    tint: 'rgba(114,139,164,0.08)',
  },

  // ── BÖLÜM II: RİTİM & DİSİPLİN (6–10. Hafta) — Hassas Saat Kadranları ──
  {
    // 6. Hafta — Gece Safiri (Çift Işık)
    tierLabel: 'Disiplin',
    gradient: 'conic-gradient(from 0deg, #2B3E5544 0deg, #647F9ADD 70deg, #E3E9EDF5 88deg, #40597644 115deg, #2B3E5544 180deg, #849BB1CC 250deg, #FFFFFFE6 268deg, #2B3E5544 300deg)',
    accent: '#849BB1',
    duration: '11s',
    thickness: 2.3,
    glow: '0 0 26px -5px rgba(100,127,154,0.6)',
    tint: 'rgba(100,127,154,0.09)',
  },
  {
    // 7. Hafta — Bakır Yörünge
    tierLabel: 'Disiplin',
    gradient: 'conic-gradient(from 0deg, #72362844 0deg, #D38B77DD 75deg, #F5EBD6F5 92deg, #C6755F33 125deg, #72362844 180deg, #CFAA6ECC 255deg, #FFFFFFE6 272deg, #72362844 305deg)',
    accent: '#CFAA6E',
    duration: '10.5s',
    thickness: 2.35,
    glow: '0 0 26px -5px rgba(211,139,119,0.62)',
    tint: 'rgba(211,139,119,0.09)',
  },
  {
    // 8. Hafta — Zümrüt Kalkan
    tierLabel: 'Disiplin',
    gradient: 'conic-gradient(from 0deg, #37463B44 0deg, #8FA491DD 70deg, #ECF0EAF5 90deg, #70867344 125deg, #37463B44 180deg, #A9BBAACC 252deg, #FFFFFFE6 270deg, #37463B44 305deg)',
    accent: 'var(--c-sage)',
    duration: '10.5s',
    thickness: 2.4,
    glow: '0 0 26px -5px rgba(143,164,145,0.6)',
    tint: 'rgba(143,164,145,0.09)',
  },
  {
    // 9. Hafta — Fırçalanmış Titanyum Platin
    tierLabel: 'Disiplin',
    gradient: 'conic-gradient(from 0deg, #2E425955 0deg, #DBD4BFDD 65deg, #FFFFFFFA 88deg, #5B769355 120deg, #2E425955 180deg, #F4F1DEDD 248deg, #FFFFFFF0 268deg, #2E425955 305deg)',
    accent: '#F4F1DE',
    duration: '10s',
    thickness: 2.45,
    glow: '0 0 26px -5px rgba(244,241,222,0.52)',
    tint: 'rgba(244,241,222,0.07)',
  },
  {
    // 10. Hafta — Buzul Turkuaz
    tierLabel: 'Disiplin',
    gradient: 'conic-gradient(from 0deg, #33496244 0deg, #91A6B9DD 68deg, #EEF1F3F5 88deg, #6C86A044 120deg, #33496244 180deg, #B0BFCDCC 250deg, #FFFFFFEA 268deg, #33496244 305deg)',
    accent: '#B0BFCD',
    duration: '10s',
    thickness: 2.45,
    glow: '0 0 26px -5px rgba(145,166,185,0.62)',
    tint: 'rgba(145,166,185,0.09)',
  },

  // ── BÖLÜM III: USTALIK (11–15. Hafta) — Mimari Geometri & Değerli Taşlar ──
  {
    // 11. Hafta — Gül Kuvarsı
    tierLabel: 'Ustalık',
    gradient: 'conic-gradient(from 0deg, #72362844 0deg, #C97962CC 65deg, #F2EFDBF5 92deg, #D6938055 130deg, #72362844 195deg, #E6BAABDD 265deg, #FFFFFFEE 285deg, #72362844 325deg)',
    accent: '#D69380',
    duration: '9.5s',
    thickness: 2.5,
    glow: '0 0 28px -4px rgba(201,121,98,0.6)',
    tint: 'rgba(201,121,98,0.09)',
  },
  {
    // 12. Hafta — Ay Taşı Gümüş (3 Aylık Eşik)
    tierLabel: 'Ustalık',
    gradient: 'conic-gradient(from 0deg, #3E567255 0deg, #90A4B8CC 50deg, #FFFFFFFA 85deg, #D8E0E6AA 125deg, #3E567244 180deg, #F4F1DEDD 245deg, #FFFFFFF5 275deg, #3E567255 320deg)',
    accent: '#DBD4BF',
    duration: '9.5s',
    thickness: 2.55,
    glow: '0 0 28px -4px rgba(219,212,191,0.58)',
    tint: 'rgba(219,212,191,0.08)',
  },
  {
    // 13. Hafta — 18K Şampanya Altın & 4 Elmas İşaret
    tierLabel: 'Ustalık',
    gradient: 'conic-gradient(from 0deg, #74372855 0deg, #B88B46CC 70deg, #F5EBD6F5 112deg, #FFFFFFFA 130deg, #936B2F99 175deg, #74372844 235deg, #E0C698DD 305deg, #74372855 360deg)',
    accent: 'var(--c-ochre)',
    duration: '9.5s',
    thickness: 2.6,
    glow: '0 0 30px -4px rgba(224,198,152,0.65)',
    tint: 'rgba(224,198,152,0.09)',
  },
  {
    // 14. Hafta — Solar Kronograf (24 Güneş Çentiği)
    tierLabel: 'Ustalık',
    gradient: 'conic-gradient(from 0deg, #8B423044 0deg, #D1AE74DD 60deg, #F5EBD6F5 92deg, #C6755F55 135deg, #8B423044 190deg, #CFAA6EDD 252deg, #FFFFFFF0 274deg, #8B423044 320deg)',
    accent: 'var(--c-ochre)',
    duration: '9s',
    thickness: 2.5,
    glow: '0 0 30px -4px rgba(209,174,116,0.66)',
    tint: 'rgba(209,174,116,0.09)',
  },
  {
    // 15. Hafta — Derin Nebula (Mor-Safir Çift Uydu Yörüngesi)
    tierLabel: 'Ustalık',
    gradient: 'conic-gradient(from 0deg, #1F2C4155 0deg, #6B859FDD 75deg, #BCC8D4F5 140deg, #FFFFFFF2 162deg, #647F9AAA 210deg, #1F2C4144 285deg, #1F2C4155 360deg)',
    accent: 'var(--c-steel-soft)',
    duration: '9s',
    thickness: 2.55,
    glow: '0 0 30px -4px rgba(107,133,159,0.68)',
    tint: 'rgba(107,133,159,0.10)',
  },

  // ── BÖLÜM IV: ZİRVE KOLEKSİYON (16–20. Hafta) — Sınırlı Prestij Serisi ──
  {
    // 16. Hafta — Bordo-Mercan İsviçre Takimetre (4 Segmentli)
    tierLabel: 'Zirve',
    gradient: 'conic-gradient(from 0deg, #803D2C44 0deg, #C4725BEE 38deg, #E3B4A5FA 54deg, transparent 66deg, transparent 90deg, #803D2C44 90deg, #B79A66EE 128deg, #FFFFFFF0 144deg, transparent 156deg, transparent 180deg, #803D2C44 180deg, #C4725BEE 218deg, #E3B4A5FA 234deg, transparent 246deg, transparent 270deg, #803D2C44 270deg, #B79A66EE 308deg, #FFFFFFF0 324deg, transparent 336deg, transparent 360deg)',
    accent: '#D48D79',
    duration: '8.5s',
    thickness: 2.7,
    glow: '0 0 32px -4px rgba(196,114,91,0.65)',
    tint: 'rgba(196,114,91,0.09)',
  },
  {
    // 17. Hafta — Kutup Safiri (12-Kenarlı Elmas Kesim)
    tierLabel: 'Zirve',
    gradient: 'conic-gradient(from 0deg, #32475F55 0deg, #A0B1C2DD 65deg, #FFFFFFFA 98deg, #D8E0E6DD 135deg, #657F9B55 190deg, #F3F0DCF5 268deg, #A0B1C2CC 312deg, #32475F55 360deg)',
    accent: '#A0B1C2',
    duration: '9s',
    thickness: 2.65,
    glow: '0 0 32px -4px rgba(160,177,194,0.68)',
    tint: 'rgba(160,177,194,0.09)',
  },
  {
    // 18. Hafta — Sedef İridyum (Düşük Doygunluklu İnci Spektrumu)
    tierLabel: 'Zirve',
    gradient: 'conic-gradient(from 0deg, #D5DDE4E6 0deg, #D8E0E6E6 72deg, #ECF0EADD 144deg, #F5EBD6E6 216deg, #F2EFDBE6 288deg, #FFFFFFFA 332deg, #D5DDE4E6 360deg)',
    accent: '#D5DDE4',
    duration: '9.5s',
    thickness: 2.65,
    glow: '0 0 32px -4px rgba(181,195,208,0.65)',
    tint: 'rgba(213,221,228,0.09)',
  },
  {
    // 19. Hafta — Kraliyet Altın & Obsidyen (12 Mücevher Kadranı)
    tierLabel: 'Zirve',
    gradient: 'conic-gradient(from 0deg, #42211A66 0deg, #D1AE74EE 55deg, #F5EBD6FA 88deg, #57728FBB 145deg, #2B3E5555 195deg, #E0C698EE 255deg, #FFFFFFFA 288deg, #6B859FCC 330deg, #42211A66 360deg)',
    accent: 'var(--c-ochre)',
    duration: '8.5s',
    thickness: 2.75,
    glow: '0 0 34px -3px rgba(224,198,152,0.7)',
    tint: 'rgba(224,198,152,0.10)',
  },
  {
    // 20. Hafta — OLTVIA Grandmaster (Marka İmzası: Mor–Mercan–İnci + 48 Çentikli Kronograf)
    tierLabel: 'Efsane',
    gradient: 'conic-gradient(from 0deg, #415A77EE 0deg, #8FA4B8FA 58deg, #FFFFFFFA 92deg, #A0B1C2DD 142deg, #E0C698EE 208deg, #B79A66FA 268deg, #FFFFFFF5 304deg, #415A77EE 360deg)',
    accent: '#B5C3D0',
    duration: '7.5s',
    thickness: 2.9,
    glow: '0 0 38px -2px rgba(107,133,159,0.75)',
    tint: 'rgba(107,133,159,0.12)',
  },
];

// Her çerçeve seviyesine özel hassas mimari / saat bezeli SVG detayı
function BezelDetail({ index, accent, isDark }: { index: number; accent: string; isDark: boolean }) {
  const hairline = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(13,27,42,0.18)';

  // 1–5. Hafta (Başlangıç): Saat 12 yönünde minimal tek çentik + ince iç hat
  if (index < 5) {
    return (
      <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 w-full h-full z-10" aria-hidden="true">
        <line x1="50" y1="3.5" x2="50" y2="7.5" stroke={accent} strokeOpacity="0.85" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  // 6–10. Hafta (Disiplin): 4 ana yönde hassas kadran işaretleri + ince iç halka
  if (index < 10) {
    return (
      <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 w-full h-full z-10" aria-hidden="true">
        <circle cx="50" cy="50" r="44.5" fill="none" stroke={hairline} strokeWidth="0.7" />
        {[0, 90, 180, 270].map((deg) => (
          <line
            key={deg}
            x1="50"
            y1="3.5"
            x2="50"
            y2="7.2"
            stroke={accent}
            strokeOpacity="0.85"
            strokeWidth="1.4"
            strokeLinecap="round"
            transform={`rotate(${deg} 50 50)`}
          />
        ))}
      </svg>
    );
  }

  // 11. Hafta — Gül Kuvarsı: 8 köşeli ince yıldız işaretleri
  if (index === 10) {
    return (
      <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[3px] w-[calc(100%+6px)] h-[calc(100%+6px)] z-10" aria-hidden="true">
        {Array.from({ length: 8 }).map((_, i) => (
          <circle
            key={i}
            cx="50"
            cy="2.8"
            r={i % 2 === 0 ? '1.6' : '1'}
            fill={accent}
            fillOpacity={i % 2 === 0 ? '0.9' : '0.5'}
            transform={`rotate(${i * 45} 50 50)`}
          />
        ))}
      </svg>
    );
  }

  // 12. Hafta — Ay Taşı Gümüş: Çift karşıt ince yaylar
  if (index === 11) {
    return (
      <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[4px] w-[calc(100%+8px)] h-[calc(100%+8px)] z-10 oltvia-ring-anim" style={{ animation: 'oltvia-ring-spin-rev 22s linear infinite' }} aria-hidden="true">
        <circle cx="50" cy="50" r="47.8" fill="none" stroke={accent} strokeOpacity="0.45" strokeWidth="1" strokeDasharray="24 51" strokeLinecap="round" />
      </svg>
    );
  }

  // 13. Hafta — 18K Altın: 4 ana yönde elmas baklava işaretleri
  if (index === 12) {
    return (
      <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[3px] w-[calc(100%+6px)] h-[calc(100%+6px)] z-10" aria-hidden="true">
        {[0, 90, 180, 270].map((deg) => (
          <rect
            key={deg}
            x="48.2"
            y="1.8"
            width="3.6"
            height="3.6"
            rx="0.5"
            fill="#F5EBD6"
            transform={`rotate(${deg} 50 50) rotate(45 50 3.6)`}
          />
        ))}
      </svg>
    );
  }

  // 14. Hafta — Solar Kronograf: 24 ince güneş çentiği
  if (index === 13) {
    return (
      <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[5px] w-[calc(100%+10px)] h-[calc(100%+10px)] z-10 oltvia-ring-anim" style={{ animation: 'oltvia-ring-spin-rev 32s linear infinite' }} aria-hidden="true">
        {Array.from({ length: 24 }).map((_, i) => (
          <line
            key={i}
            x1="50"
            y1="1.6"
            x2="50"
            y2={i % 2 === 0 ? '4.8' : '3.4'}
            stroke={i % 2 === 0 ? '#F5EBD6' : accent}
            strokeOpacity={i % 2 === 0 ? '0.85' : '0.45'}
            strokeWidth="1.1"
            strokeLinecap="round"
            transform={`rotate(${i * 15} 50 50)`}
          />
        ))}
      </svg>
    );
  }

  // 15. Hafta — Derin Nebula: Ters dönen kesikli yörünge + 2 uydu noktası
  if (index === 14) {
    return (
      <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[5px] w-[calc(100%+10px)] h-[calc(100%+10px)] z-10 oltvia-ring-anim" style={{ animation: 'oltvia-ring-spin-rev 16s linear infinite' }} aria-hidden="true">
        <circle cx="50" cy="50" r="47.6" fill="none" stroke={accent} strokeOpacity="0.38" strokeWidth="0.9" strokeDasharray="3 5" />
        <circle cx="50" cy="2.4" r="2.1" fill="#F3F0DC" />
        <circle cx="50" cy="97.6" r="1.7" fill="#B5C3D0" />
      </svg>
    );
  }

  // 16. Hafta — Kızıl Takimetre: İç kesikli yarış kadranı
  if (index === 15) {
    return (
      <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-[4px] w-[calc(100%-8px)] h-[calc(100%-8px)] z-10 oltvia-ring-anim" style={{ animation: 'oltvia-ring-spin-rev 20s linear infinite' }} aria-hidden="true">
        <circle cx="50" cy="50" r="45.5" fill="none" stroke="#E3B4A5" strokeOpacity="0.52" strokeWidth="1.1" strokeDasharray="10 6 2 6" strokeLinecap="round" />
      </svg>
    );
  }

  // 17. Hafta — Kutup Safiri: 12-kenarlı mimari elmas kesim
  if (index === 16) {
    const pts = Array.from({ length: 12 }, (_, i) => {
      const a = (i * 30 - 15) * (Math.PI / 180);
      return `${(50 + 43.8 * Math.cos(a)).toFixed(1)},${(50 + 43.8 * Math.sin(a)).toFixed(1)}`;
    }).join(' ');
    return (
      <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 w-full h-full z-10" aria-hidden="true">
        <polygon points={pts} fill="none" stroke="#D8E0E6" strokeOpacity="0.58" strokeWidth="1.1" />
      </svg>
    );
  }

  // 18. Hafta — Sedef İridyum: Çift ince inci yörüngesi
  if (index === 17) {
    return (
      <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[4px] w-[calc(100%+8px)] h-[calc(100%+8px)] z-10 oltvia-ring-anim" style={{ animation: 'oltvia-ring-spin-rev 18s linear infinite' }} aria-hidden="true">
        <circle cx="50" cy="50" r="47.6" fill="none" stroke="#FFFFFF" strokeOpacity="0.48" strokeWidth="0.9" strokeDasharray="20 18" strokeLinecap="round" />
        <circle cx="50" cy="50" r="42.5" fill="none" stroke={hairline} strokeWidth="0.75" />
      </svg>
    );
  }

  // 19. Hafta — Kraliyet Altın: 12 saat yönünde mücevher kadranı + iç altın halka
  if (index === 18) {
    return (
      <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[4px] w-[calc(100%+8px)] h-[calc(100%+8px)] z-10" aria-hidden="true">
        <circle cx="50" cy="50" r="43" fill="none" stroke="#F1E5CB" strokeOpacity="0.32" strokeWidth="0.9" />
        {Array.from({ length: 12 }).map((_, i) => {
          const a = (i * 30 - 90) * (Math.PI / 180);
          const x = 50 + 47.6 * Math.cos(a);
          const y = 50 + 47.6 * Math.sin(a);
          return (
            <circle
              key={i}
              cx={x.toFixed(1)}
              cy={y.toFixed(1)}
              r={i % 3 === 0 ? '1.8' : '1.05'}
              fill={i % 3 === 0 ? '#F5EBD6' : '#B5C3D0'}
            />
          );
        })}
      </svg>
    );
  }

  // 20. Hafta — OLTVIA Grandmaster: 48 hassas kronograf çentiği + saat 12 elmas taç işareti
  return (
    <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[6px] w-[calc(100%+12px)] h-[calc(100%+12px)] z-10 oltvia-ring-anim" style={{ animation: 'oltvia-ring-spin-rev 26s linear infinite' }} aria-hidden="true">
      {Array.from({ length: 48 }).map((_, i) => {
        const isMajor = i % 12 === 0;
        return (
          <line
            key={i}
            x1="50"
            y1="1.6"
            x2="50"
            y2={isMajor ? '5.4' : '3.4'}
            stroke={isMajor ? '#FFFFFF' : i % 2 === 0 ? 'var(--c-steel-soft)' : 'var(--c-sand-soft)'}
            strokeOpacity={isMajor ? '0.95' : '0.52'}
            strokeWidth={isMajor ? '1.5' : '0.9'}
            strokeLinecap="round"
            transform={`rotate(${i * 7.5} 50 50)`}
          />
        );
      })}
    </svg>
  );
}

function shortestDelta(idx: number, center: number, total: number) {
  let d = (idx - center) % total;
  const half = total / 2;
  if (d > half) d -= total;
  if (d < -half) d += total;
  return d;
}

function wrapIndex(idx: number, total: number) {
  return ((idx % total) + total) % total;
}

/**
 * Seçilen koleksiyon çerçevesini profil avatarına (header kapsülü, açılır menü vb.)
 * birebir senkronize şekilde uygulayan yuvarlak Liquid Glass avatar bileşeni.
 */
export function OltviaFramedAvatar({
  frameId,
  initials,
  size = 46,
  isDark = true,
  showOnlineDot = true,
}: {
  frameId: string;
  initials: string;
  size?: number;
  isDark?: boolean;
  showOnlineDot?: boolean;
}) {
  const idx = MILESTONES.findIndex((m) => m.frameId === frameId);
  const design = idx >= 0 ? FRAME_DESIGNS[idx] ?? FRAME_DESIGNS[0] : null;
  const ringThickness = design ? Math.max(2, Math.round((design.thickness / 96) * size * 1.15)) : 1.5;
  const dotSize = size >= 44 ? 11 : 9;

  return (
    <div
      className="relative shrink-0 rounded-full flex items-center justify-center select-none"
      style={{
        width: size,
        height: size,
        boxShadow: design
          ? design.glow
          : isDark
          ? '0 0 0 1px rgba(255,255,255,0.2), 0 2px 6px rgba(0,0,0,0.4)'
          : '0 2px 6px rgba(13,27,42,0.2)',
      }}
    >
      {/* 1. Seçili koleksiyon çerçevesinin dönen ışık/materyal halkası */}
      {design && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full overflow-hidden"
          style={{
            padding: ringThickness,
            maskImage: 'linear-gradient(#fff 0 0), linear-gradient(#fff 0 0)',
            maskClip: 'content-box, border-box',
            maskComposite: 'exclude',
            WebkitMaskImage: 'linear-gradient(#fff 0 0), linear-gradient(#fff 0 0)',
            WebkitMaskClip: 'content-box, border-box',
            WebkitMaskComposite: 'xor',
          }}
        >
          <div
            className="oltvia-ring-anim absolute -inset-[45%]"
            style={{
              background: design.gradient,
              animation: `oltvia-ring-spin ${design.duration} linear infinite`,
            }}
          />
        </div>
      )}

      {/* 2. Seçili seviyenin hassas saat bezeli / geometrik SVG detayı */}
      {design && idx >= 0 && <BezelDetail index={idx} accent={design.accent} isDark={isDark} />}

      {/* 3. İç yuvarlak Liquid Glass avatar diski */}
      <div
        className="relative rounded-full flex items-center justify-center font-black tracking-tight overflow-hidden"
        style={{
          width: `calc(100% - ${ringThickness * 2}px)`,
          height: `calc(100% - ${ringThickness * 2}px)`,
          fontSize: size >= 44 ? 14 : 11.5,
          color: '#FFFFFF',
          background: design
            ? isDark
              ? `radial-gradient(circle at 35% 30%, ${design.tint}, transparent 72%), linear-gradient(145deg, #142336 0%, #0D1B2A 100%)`
              : `radial-gradient(circle at 35% 30%, ${design.tint}, transparent 72%), linear-gradient(145deg, #1F2C41 0%, #0D1B2B 100%)`
            : isDark
            ? '#0D1B2A'
            : '#0D1B2A',
          boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.25)',
        }}
      >
        <span className="relative z-10">{initials}</span>
      </div>

      {/* Çevrimiçi göstergesi */}
      {showOnlineDot && (
        <span
          className="absolute -bottom-0.5 -right-0.5 z-20 rounded-full bg-emerald-500"
          style={{
            width: dotSize,
            height: dotSize,
            boxShadow: isDark
              ? '0 0 0 1.8px #0D1B2A, 0 0 6px rgba(143,164,145,0.8)'
              : '0 0 0 1.8px #FFFFFF, 0 0 6px rgba(143,164,145,0.7)',
          }}
        />
      )}
    </div>
  );
}

export default function OltviaMilestoneArcCarousel({
  ui,
  milestones,
  currentStreak,
  equippedFrame,
  onEquip,
}: Props) {
  const { isDark } = ui;
  const stageRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [stageW, setStageW] = useState(0);
  const total = milestones.length;

  const initialIdx = Math.max(
    0,
    milestones.findIndex((m) => m.frameId === equippedFrame)
  );
  const [activeIndex, setActiveIndex] = useState(initialIdx);

  // ── 120fps sürekli açısal fizik durumu ──
  const animRef = useRef({
    currentPos: initialIdx,
    targetPos: initialIdx,
    rafId: 0,
    running: false,
    lastReportedIdx: initialIdx,
  });

  const dragRef = useRef({
    active: false,
    startX: 0,
    startTarget: initialIdx,
    moved: false,
  });

  const wheelSnapRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    setStageW(el.clientWidth);
    const ro = new ResizeObserver(([entry]) => setStageW(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const w = stageW || 920;
  const isCompact = w < 640;
  const radius = isCompact ? Math.max(195, w * 0.48) : Math.min(370, Math.max(260, w * 0.36));
  const cx = w / 2;
  const topZenithY = isCompact ? 68 : 78;
  const cy = topZenithY + radius;
  const stageH = isCompact ? 412 : 394;

  const layoutItemsRef = useRef<(pos: number) => void>(() => {});
  layoutItemsRef.current = (pos: number) => {
    for (let i = 0; i < total; i++) {
      const node = itemRefs.current[i];
      if (!node) continue;

      const delta = shortestDelta(i, pos, total);
      const absDelta = Math.abs(delta);

      if (absDelta > 4.35) {
        node.style.opacity = '0';
        node.style.pointerEvents = 'none';
        node.style.visibility = 'hidden';
        continue;
      }

      const angleRad = delta * STEP_RAD;
      const x = cx + radius * Math.sin(angleRad) - CIRCLE_SIZE / 2;
      const y = cy - radius * Math.cos(angleRad) - CIRCLE_SIZE / 2;
      const scale = Math.max(0.62, 1.2 - absDelta * 0.16);
      const opacity = Math.max(0, 1 - Math.pow(absDelta / 4.2, 1.55));
      const zIndex = Math.round(40 - absDelta * 8);

      node.style.visibility = 'visible';
      node.style.pointerEvents = absDelta < 3.6 ? 'auto' : 'none';
      node.style.opacity = opacity.toFixed(3);
      node.style.zIndex = String(zIndex);
      node.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
    }
  };

  const ensureLoop = useRef<() => void>(() => {});
  ensureLoop.current = () => {
    const st = animRef.current;
    if (st.running) return;
    st.running = true;

    const step = () => {
      const diff = st.targetPos - st.currentPos;
      if (Math.abs(diff) < 0.0015 && !dragRef.current.active) {
        st.currentPos = st.targetPos;
        layoutItemsRef.current(st.currentPos);
        const snapped = wrapIndex(Math.round(st.currentPos), total);
        if (snapped !== st.lastReportedIdx) {
          st.lastReportedIdx = snapped;
          setActiveIndex(snapped);
        }
        st.running = false;
        return;
      }

      const ease = dragRef.current.active ? 0.28 : 0.14;
      st.currentPos += diff * ease;
      layoutItemsRef.current(st.currentPos);

      const nearest = wrapIndex(Math.round(st.currentPos), total);
      if (nearest !== st.lastReportedIdx) {
        st.lastReportedIdx = nearest;
        setActiveIndex(nearest);
      }

      st.rafId = requestAnimationFrame(step);
    };

    st.rafId = requestAnimationFrame(step);
  };

  useEffect(() => {
    layoutItemsRef.current(animRef.current.currentPos);
  }, [w, radius, cx, cy, total]);

  useEffect(() => {
    const st = animRef.current;
    return () => {
      cancelAnimationFrame(st.rafId);
      if (wheelSnapRef.current) clearTimeout(wheelSnapRef.current);
    };
  }, []);

  const goToIndex = (idx: number) => {
    const st = animRef.current;
    const d = shortestDelta(idx, st.targetPos, total);
    st.targetPos += d;
    ensureLoop.current();
  };

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      // Sadece belirgin yatay kaydırmada (veya Shift+tekerlek) çarkı çevir; dikey kaydırmaya asla direnme
      const isStrongHorizontal =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.6 && Math.abs(e.deltaX) > 4;
      const horiz = isStrongHorizontal ? e.deltaX : e.shiftKey ? e.deltaY : 0;
      if (horiz === 0) return;

      e.preventDefault();
      const deltaSteps = Math.max(-0.42, Math.min(0.42, horiz / 165));
      animRef.current.targetPos += deltaSteps;
      ensureLoop.current();

      if (wheelSnapRef.current) clearTimeout(wheelSnapRef.current);
      wheelSnapRef.current = setTimeout(() => {
        animRef.current.targetPos = Math.round(animRef.current.targetPos);
        ensureLoop.current();
      }, 120);
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
      if (wheelSnapRef.current) clearTimeout(wheelSnapRef.current);
    };
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button[data-no-drag="true"]')) return;
    if (wheelSnapRef.current) clearTimeout(wheelSnapRef.current);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startTarget: animRef.current.targetPos,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    if (Math.abs(dx) > 5) dragRef.current.moved = true;
    animRef.current.targetPos = dragRef.current.startTarget - dx / 125;
    ensureLoop.current();
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    animRef.current.targetPos = Math.round(animRef.current.targetPos);
    ensureLoop.current();
  };

  const unlockedCount = milestones.filter((m) => currentStreak >= m.days).length;
  const active = milestones[activeIndex] ?? milestones[0];
  const activeDesign = FRAME_DESIGNS[activeIndex] ?? FRAME_DESIGNS[0];
  const activeWeek = Math.round(active.days / 7);
  const activeUnlocked = currentStreak >= active.days;
  const activeEquipped = equippedFrame === active.frameId;

  return (
    <section className="relative w-full pt-4 pb-2 select-none">
      <style>{`
        @keyframes oltvia-ring-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes oltvia-ring-spin-rev {
          from { transform: rotate(360deg); }
          to { transform: rotate(0deg); }
        }
        @media (prefers-reduced-motion: reduce) {
          .oltvia-ring-anim { animation: none !important; }
        }
      `}</style>

      {/* ── SADE ÜST BAŞLIK ── */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 mb-2 px-1">
        <div className="flex items-center gap-3 flex-wrap">
          <h3 className="text-[17px] font-bold tracking-tight" style={{ color: ui.tp }}>
            Profil Çerçeveleri
          </h3>
          <span
            className="inline-flex items-center justify-center gap-2 h-7 px-3 rounded-full text-[11.5px] font-semibold tabular-nums select-none"
            style={{
              color: isDark ? '#F4F1DE' : '#0D1B2A',
              background: 'var(--glass-bg)',
              border: 'var(--glass-border)',
              boxShadow: 'var(--glass-shadow)',
              backdropFilter: 'var(--glass-filter)',
              WebkitBackdropFilter: 'var(--glass-filter)',
            }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{
                backgroundColor: 'var(--c-steel-soft)',
                boxShadow: '0 0 8px #8FA4B8',
              }}
            />
            <span>{unlockedCount} / {total} Kazanıldı</span>
          </span>
        </div>

        <span className="text-[11.5px] font-medium tabular-nums" style={{ color: ui.ts }}>
          Kaydırarak incele • {String(activeIndex + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
        </span>
      </div>

      {/* ── YARIM AY YÖRÜNGE SAHNESİ ── */}
      <div
        ref={stageRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="relative w-full overflow-hidden cursor-grab active:cursor-grabbing touch-pan-y"
        style={{ height: stageH }}
      >
        {/* İnce kesikli yarım ay kılavuz yayı */}
        <svg
          width={w}
          height={stageH}
          viewBox={`0 0 ${w} ${stageH}`}
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
        >
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke={isDark ? 'rgba(255,255,255,0.07)' : 'rgba(13,27,42,0.08)'}
            strokeWidth="1"
            strokeDasharray="4 6"
          />
        </svg>

        {/* 20 Koleksiyon Liquid Glass Çerçevesi */}
        {milestones.map((m, idx) => {
          const isCenter = idx === activeIndex;
          const isUnlocked = currentStreak >= m.days;
          const isEquipped = equippedFrame === m.frameId;
          const weekNum = Math.round(m.days / 7);
          const IconComp = FRAME_ICONS[m.frameId] || Sparkles;
          const design = FRAME_DESIGNS[idx] ?? FRAME_DESIGNS[0];

          return (
            <button
              key={m.frameId}
              ref={(node) => {
                itemRefs.current[idx] = node;
              }}
              type="button"
              onClick={() => {
                if (!dragRef.current.moved) goToIndex(idx);
              }}
              aria-label={`${m.title} — ${weekNum}. Hafta`}
              style={{
                width: CIRCLE_SIZE,
                height: CIRCLE_SIZE,
                position: 'absolute',
                left: 0,
                top: 0,
                opacity: 0,
                visibility: 'hidden',
                willChange: 'transform, opacity',
                boxShadow: isCenter ? design.glow : '0 14px 30px -12px rgba(0,0,0,0.52)',
              }}
              className="rounded-full flex flex-col items-center justify-center cursor-pointer focus:outline-none"
            >
              {/* 1. Materyal & ışık taramalı dış bezel halkası */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full overflow-hidden"
                style={{
                  padding: design.thickness,
                  opacity: isUnlocked ? 1 : 0.88,
                  maskImage: 'linear-gradient(#fff 0 0), linear-gradient(#fff 0 0)',
                  maskClip: 'content-box, border-box',
                  maskComposite: 'exclude',
                  WebkitMaskImage: 'linear-gradient(#fff 0 0), linear-gradient(#fff 0 0)',
                  WebkitMaskClip: 'content-box, border-box',
                  WebkitMaskComposite: 'xor',
                }}
              >
                <div
                  className="oltvia-ring-anim absolute -inset-[45%]"
                  style={{
                    background: design.gradient,
                    animation: `oltvia-ring-spin ${design.duration} linear infinite`,
                  }}
                />
              </div>

              {/* 2. Her seviyeye özgü hassas mimari / saat bezeli detayı */}
              <BezelDetail index={idx} accent={design.accent} isDark={isDark} />

              {/* 3. İç Liquid Glass yuvarlak disk */}
              <div
                className="relative rounded-full flex flex-col items-center justify-center overflow-hidden"
                style={{
                  width: `calc(100% - ${design.thickness * 2}px)`,
                  height: `calc(100% - ${design.thickness * 2}px)`,
                  background: `radial-gradient(circle at 50% 35%, ${design.tint}, transparent 70%), var(--glass-bg)`,
                  boxShadow: 'var(--glass-shadow)',
                  backdropFilter: 'var(--glass-filter)',
                  WebkitBackdropFilter: 'var(--glass-filter)',
                }}
              >
                {/* Diyagonal cam yansıması */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full"
                  style={{
                    background: `radial-gradient(78% 52% at 28% 18%, rgba(255,255,255,${isDark ? '0.18' : '0.65'}) 0%, transparent 65%)`,
                  }}
                />

                {/* Tonal madalyon içinde minimal vektör ikon */}
                <div
                  className="relative z-10 w-10 h-10 rounded-full flex items-center justify-center"
                  style={{
                    background: isDark ? `color-mix(in srgb, ${design.accent} 9%, transparent)` : `color-mix(in srgb, ${design.accent} 8%, transparent)`,
                    border: `1px solid color-mix(in srgb, ${design.accent} 21%, transparent)`,
                  }}
                >
                  <IconComp
                    size={21}
                    strokeWidth={1.9}
                    style={{
                      color: design.accent,
                      filter: isCenter ? `drop-shadow(0 0 8px color-mix(in srgb, ${design.accent} 53%, transparent))` : 'none',
                    }}
                  />
                </div>

                {/* Hafta etiketi */}
                <span
                  className="relative z-10 mt-1 text-[9px] font-bold tabular-nums tracking-wide"
                  style={{ color: isCenter ? ui.tp : ui.ts }}
                >
                  {weekNum}. Hafta
                </span>
              </div>

              {/* Kuşanıldı rozeti */}
              {isEquipped && (
                <span
                  className="absolute -top-0.5 -right-0.5 z-20 w-6 h-6 rounded-full flex items-center justify-center text-[#0D1B2A] shadow-md"
                  style={{ background: 'var(--c-sage)', border: `2px solid ${isDark ? '#0D1B2A' : '#F4F1DE'}` }}
                  title="Kuşanıldı"
                >
                  <Check size={12} strokeWidth={3} />
                </span>
              )}

              {/* Kilitli rozeti */}
              {!isUnlocked && (
                <span
                  className="absolute -bottom-0.5 -right-0.5 z-20 w-6 h-6 rounded-full flex items-center justify-center"
                  style={{
                    background: isDark ? 'rgba(13,27,42,0.92)' : 'rgba(255,255,255,0.95)',
                    border: `1.5px solid ${ui.line}`,
                    color: ui.ts,
                  }}
                  title="Henüz açılmadı"
                >
                  <Lock size={11} />
                </span>
              )}
            </button>
          );
        })}

        {/* ── YARIM AY KEMERİNİN İÇİNDEKİ DETAY ALANI ── */}
        <div
          className="absolute left-1/2 -translate-x-1/2 z-30 w-full max-w-[390px] px-4 text-center pointer-events-none"
          style={{ top: isCompact ? 174 : 184 }}
        >
          <motion.div
            key={active.frameId}
            initial={{ opacity: 0.25, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center pointer-events-auto"
          >
            {/* Seri Katmanı + Hafta & Gün Rozeti */}
            <div className="inline-flex items-center gap-2 mb-2 flex-wrap justify-center">
              <span
                className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest"
                style={{
                  color: ui.ts,
                  background: ui.soft,
                  border: `1px solid ${ui.line}`,
                }}
              >
                {activeDesign.tierLabel}
              </span>
              <span
                className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold uppercase tracking-wider"
                style={{
                  color: 'var(--steel-ink)',
                  background: `color-mix(in srgb, ${activeDesign.accent} 9%, transparent)`,
                  border: `1px solid color-mix(in srgb, ${activeDesign.accent} 26%, transparent)`,
                }}
              >
                {activeWeek}. Hafta • {active.days} Gün
              </span>
              {activeEquipped && (
                <span
                  className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold uppercase tracking-wider"
                  style={{
                    color: 'var(--sage-ink)',
                    background: 'rgba(143,164,145,0.14)',
                    border: '1px solid rgba(143,164,145,0.32)',
                  }}
                >
                  Kuşanıldı
                </span>
              )}
            </div>

            {/* Başlık & Açıklama */}
            <h4 className="text-[20px] font-black tracking-tight leading-tight" style={{ color: ui.tp }}>
              {active.title}
            </h4>
            <p className="text-[12.5px] font-medium mt-1 leading-relaxed" style={{ color: ui.ts }}>
              {active.desc}
            </p>

            {/* Çerçeve Adı */}
            <div
              className="mt-2 inline-flex items-center gap-1.5 text-[11.5px] font-semibold"
              style={{ color: isDark ? '#F4F1DE' : '#2E4259' }}
            >
              <Sparkles size={12} style={{ color: activeDesign.accent }} />
              <span>{active.frameName}</span>
            </div>

            {/* Aksiyon Butonu */}
            <div className="mt-4">
              {activeUnlocked ? (
                <button
                  type="button"
                  data-no-drag="true"
                  onClick={() => onEquip(active)}
                  className="px-5 py-2 rounded-full text-[12px] font-bold transition-all cursor-pointer hover:scale-[1.03] active:scale-[0.98] inline-flex items-center gap-1.5"
                  style={
                    activeEquipped
                      ? {
                          background: 'rgba(143,164,145,0.16)',
                          color: 'var(--sage-ink)',
                          border: '1px solid rgba(143,164,145,0.4)',
                        }
                      : {
                          background: 'linear-gradient(135deg, #3A5170, #52708F)',
                          color: '#FFFFFF',
                          boxShadow: '0 8px 22px -6px rgba(65,90,119,0.65)',
                        }
                  }
                >
                  {activeEquipped ? (
                    <>
                      <Check size={13} strokeWidth={2.8} />
                      <span>Profilde Kuşanıldı</span>
                    </>
                  ) : (
                    <span>Çerçeveyi Kuşan</span>
                  )}
                </button>
              ) : (
                <div
                  className="px-4 py-1.5 rounded-full text-[11.5px] font-semibold inline-flex items-center gap-1.5"
                  style={{
                    background: ui.soft,
                    border: `1px solid ${ui.line}`,
                    color: ui.ts,
                  }}
                >
                  <Lock size={12} />
                  <span>{active.days - currentStreak} gün sonra açılır</span>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </div>

      {/* ── ALT MİNİMAL KONUM GÖSTERGESİ (20 HAFTA) ── */}
      <div className="relative z-20 mt-1 flex items-center justify-center gap-1.5 flex-wrap">
        {milestones.map((m, idx) => {
          const isCurrent = idx === activeIndex;
          const isUnlocked = currentStreak >= m.days;
          const d = FRAME_DESIGNS[idx] ?? FRAME_DESIGNS[0];
          return (
            <button
              key={m.frameId}
              type="button"
              data-no-drag="true"
              onClick={() => goToIndex(idx)}
              title={`${Math.round(m.days / 7)}. Hafta (${m.days} Gün) — ${m.title}`}
              className="h-1.5 rounded-full transition-all duration-300 cursor-pointer focus:outline-none"
              style={{
                width: isCurrent ? 24 : 7,
                background: isCurrent
                  ? d.accent
                  : isUnlocked
                  ? isDark
                    ? 'rgba(255,255,255,0.32)'
                    : 'rgba(13,27,42,0.28)'
                  : isDark
                  ? 'rgba(255,255,255,0.12)'
                  : 'rgba(13,27,42,0.12)',
                boxShadow: isCurrent ? `0 0 10px color-mix(in srgb, ${d.accent} 56%, transparent)` : 'none',
              }}
            />
          );
        })}
      </div>
    </section>
  );
}
