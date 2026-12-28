"use client";
import React from 'react';
import { ArrowUpRight } from 'lucide-react';

/**
 * Günün ders programı kartı (Holst Liquid Glass)
 * ──────────────────────────────────────────────────────────────────────────────
 * Varsayılan: silver/cream hologram gün adı + ders sayısı.
 * Hover / klavye odağı: gün kapağı yukarı çekilir, günün tam ders programı belirir.
 * Tüm geçişler saf CSS opacity + transform (React re-render yok, GPU kompozit).
 */

export interface TodayHoverUi {
  isDark: boolean;
  tp: string;
  ts: string;
  tm: string;
  line: string;
}

export interface TodayHoverRow {
  id: string;
  time: string;
  title: string;
  meta: string;
  badge: string;
  tone: 'emerald' | 'violet' | 'coral' | 'amber';
}

const CORAL = 'var(--c-sand)';
const VIOLET = 'var(--c-steel)';
const EMERALD = 'var(--c-sage)';
const AMBER = 'var(--c-ochre)';

function Badge({ ui, tone, children }: { ui: TodayHoverUi; tone: TodayHoverRow['tone']; children: React.ReactNode }) {
  const color = { coral: CORAL, amber: AMBER, emerald: EMERALD, violet: VIOLET }[tone];
  const ink = {
    coral: 'var(--sand-ink)',
    amber: 'var(--ochre-ink)',
    emerald: 'var(--sage-ink)',
    violet: 'var(--steel-ink)',
  }[tone];

  return (
    <span
      className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-[10.5px] font-semibold tabular-nums shrink-0"
      style={{
        color: ui.isDark ? ink : ink,
        background: `color-mix(in srgb, ${color} 12%, transparent)`,
        border: `1px solid color-mix(in srgb, ${color} 30%, transparent)`,
      }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />
      {children}
    </span>
  );
}

export default function OltviaTodayHoverCard({
  ui,
  shortDay,
  fullDay,
  countLabel,
  rows,
  onOpen,
  openLabel = 'Programı Aç',
}: {
  ui: TodayHoverUi;
  shortDay: string;
  fullDay: string;
  countLabel: React.ReactNode;
  rows: TodayHoverRow[];
  onOpen: () => void;
  openLabel?: string;
}) {
  const accent = ui.isDark ? '#DCCDB2' : '#6A5228';

  return (
    <div
      tabIndex={0}
      className="group relative w-full h-full min-h-[300px] rounded-[24px] p-6 flex flex-col justify-between text-left focus:outline-none overflow-hidden"
      style={{
        background:
          'radial-gradient(115% 65% at 50% 100%, color-mix(in srgb, var(--c-sand) 20%, transparent) 0%, transparent 66%), var(--glass-bg)',
        border: 'var(--glass-border-sand)',
        boxShadow: 'var(--glass-shadow)',
        backdropFilter: 'var(--glass-filter)',
        WebkitBackdropFilter: 'var(--glass-filter)',
        contain: 'layout paint',
      }}
    >
      {/* Üst satır: kısa gün kodu */}
      <div className="flex items-center justify-between gap-2 w-full shrink-0">
        <span className="text-[10.5px] font-bold uppercase tracking-[0.16em]" style={{ color: accent }}>
          {shortDay}
        </span>
      </div>

      {/* Orta sahne: saf GPU opacity + transform crossfade */}
      <div className="relative flex-1 my-3 min-h-[182px] w-full">
        {/* Katman 1 (varsayılan): krem/gümüş hologram gün adı */}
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
            {fullDay}
          </h3>
          <p className="text-[12.5px] font-medium mt-2 tracking-wide" style={{ color: ui.ts }}>
            {countLabel}
          </p>
        </div>

        {/* Katman 2 (hover): günün tam ders programı */}
        <div
          className="absolute inset-0 overflow-y-auto pr-1 space-y-2 transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] opacity-0 translate-y-3 pointer-events-none group-hover:opacity-100 group-hover:translate-y-0 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:translate-y-0 group-focus-within:pointer-events-auto"
          style={{ willChange: 'transform, opacity' }}
        >
          {rows.map((l) => (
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
              <Badge ui={ui} tone={l.tone}>
                {l.badge}
              </Badge>
            </div>
          ))}
        </div>
      </div>

      {/* Alt satır: ince ayraç + Programı Aç ↗ */}
      <button
        type="button"
        onClick={onOpen}
        className="pt-3.5 flex items-center justify-between text-[11.5px] font-semibold w-full shrink-0 cursor-pointer"
        style={{ borderTop: `1px solid ${ui.line}`, color: accent }}
      >
        <span className="transition-opacity duration-200 group-hover:opacity-100 opacity-85">{openLabel}</span>
        <ArrowUpRight
          size={14}
          strokeWidth={2.2}
          className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        />
      </button>
    </div>
  );
}
