"use client";
import React, { useEffect, useRef, useState } from 'react';
import { Flame, Lock } from 'lucide-react';
import OltviaBorderBeam from './OltviaBorderBeam';

/**
 * Haftalık Zincir Ağacı + GPU-Hızlandırmalı OLTVIA Yükleme Halkası
 * ────────────────────────────────────────────────────────────────
 * Son 7 gün; liquid glass kutular halinde hafif kavisli bir yay üzerinde dizilir.
 * Her kutudan OLTVIA mercan kırmızısı (#FF5A4D) LED çizgiler çıkar ve alttaki
 * 72 kısa çizgiden oluşan açık halkada birleşir.
 * Sayfa aşağı kaydırıldıkça saf OLTVIA logosu GPU transform + rAF interpolasyonu
 * ile takılmadan halkanın tam merkezine süzülür; yaklaşırken 72 kısa çizgi saat
 * yönünde dolar ve logo tam oturduğunda tüm çizgiler eksiksiz mor renge bürünür.
 */

const CORAL = '#FF5A4D';
const CORAL_SOFT = '#FF8A7E';
const PURPLE = '#5B3FD9';
const PURPLE_BRIGHT = '#8B5CF6';
const PURPLE_HEAD = '#A78BFA';
const TICK_COUNT = 72;

export interface ChainDay {
  iso: string;
  fullName: string;
  dateLabel: string;
  isToday: boolean;
  isCompleted: boolean;
  questions: number;
}

interface ChainUi {
  isDark: boolean;
  tp: string;
  ts: string;
  soft: string;
  line: string;
}

interface Props {
  ui: ChainUi;
  days: ChainDay[];
  streak: number;
}

// ── Geometri sabitleri (4px grid) ─────────────────────────────────────────────
const BOX_H = 152;
const BOX_TOP_PAD = 12;
const BOX_DROP = [0, 24, 44, 52, 44, 24, 0]; // ∩ yay: merkez en aşağıda
const HUB_R = 72; // 144px çaplı 72 kısa çizgili açık halka
const LINE_END_R = 84; // LED çizgilerin halka çevresinde bittiği yarıçap
const LINE_GAP = 140; // orta kutu ile halka arası süzülme kanalı
const MOBILE_BREAKPOINT = 760;

// 72 çentiğin sabit geometrisi (render dışı ön hesaplama)
const TICKS = Array.from({ length: TICK_COUNT }, (_, i) => {
  const angle = -Math.PI / 2 + (i / TICK_COUNT) * Math.PI * 2;
  const rInner = HUB_R - 14;
  const rOuter = HUB_R - 3;
  return {
    x1: (HUB_R + rInner * Math.cos(angle)).toFixed(2),
    y1: (HUB_R + rInner * Math.sin(angle)).toFixed(2),
    x2: (HUB_R + rOuter * Math.cos(angle)).toFixed(2),
    y2: (HUB_R + rOuter * Math.sin(angle)).toFixed(2),
  };
});

function statusLabel(d: ChainDay) {
  if (!d.isCompleted) return 'Bekliyor';
  return d.questions > 0 ? `${d.questions} soru` : 'Giriş yapıldı';
}

function findScrollParent(el: HTMLElement | null): HTMLElement | Window {
  let cur = el?.parentElement ?? null;
  while (cur) {
    const style = window.getComputedStyle(cur);
    if (/(auto|scroll)/.test(style.overflowY)) {
      return cur;
    }
    cur = cur.parentElement;
  }
  return window;
}

/* ═════════════════════════ Saf OLTVIA Amblemi ═════════════════════════ */
function OltviaEmblem({ size = 44, isDark = true }: { size?: number; isDark?: boolean }) {
  const ink = isDark ? '#FFFFFF' : '#1A1D24';
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" aria-hidden="true">
      <path d="M 78 28 A 36 36 0 1 0 78 72" stroke={ink} strokeWidth="15" strokeLinecap="round" />
      <circle cx="78" cy="28" r="8.5" fill={PURPLE} />
      <circle cx="78" cy="72" r="8.5" fill={CORAL} />
      <circle cx="45" cy="40" r="10" fill={ink} />
      <path d="M 25 68 A 20 20 0 0 1 65 68 Z" fill={ink} />
    </svg>
  );
}

/* ═════════════════════════ Gün kutusu (liquid glass) ═════════════════════════ */
function DayBox({
  ui,
  day,
  index,
  width,
  height,
  compact = false,
}: {
  ui: ChainUi;
  day: ChainDay;
  index: number;
  width?: number;
  height?: number;
  compact?: boolean;
}) {
  const { isDark } = ui;
  const done = day.isCompleted;

  const glass: React.CSSProperties = {
    background: isDark
      ? 'linear-gradient(135deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0.025) 100%)'
      : 'linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.6) 100%)',
    border: isDark ? '1px solid rgba(255,255,255,0.10)' : '1px solid rgba(255,255,255,0.95)',
    boxShadow: day.isToday
      ? `0 12px 32px -10px rgba(255,90,77,${isDark ? 0.32 : 0.24}), inset 0 1px 0 ${isDark ? 'rgba(255,255,255,0.14)' : '#fff'}`
      : isDark
      ? '0 12px 32px -10px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.12)'
      : '0 10px 28px -10px rgba(26,29,36,0.12), inset 0 1px 0 #fff',
    backdropFilter: 'blur(26px) saturate(180%)',
    WebkitBackdropFilter: 'blur(26px) saturate(180%)',
  };

  const icon = (
    <div
      className="shrink-0 rounded-full flex items-center justify-center"
      style={{
        width: 40,
        height: 40,
        background: done ? 'rgba(255,90,77,0.14)' : ui.soft,
        border: done ? '1px solid rgba(255,90,77,0.4)' : `1px solid ${ui.line}`,
        boxShadow: done ? '0 0 18px -2px rgba(255,90,77,0.55)' : 'none',
      }}
    >
      {done ? (
        <Flame size={18} strokeWidth={2.2} style={{ color: CORAL }} fill={CORAL} fillOpacity={0.3} />
      ) : (
        <Lock size={15} strokeWidth={2} style={{ color: ui.ts, opacity: 0.7 }} />
      )}
    </div>
  );

  const statusColor = done ? (isDark ? CORAL_SOFT : '#E0483C') : ui.ts;

  return (
    <div
      className="group relative rounded-[20px] transition-transform duration-300 hover:-translate-y-0.5"
      style={{ width, height, ...glass, opacity: done || day.isToday ? 1 : 0.88 }}
    >
      <OltviaBorderBeam
        isDark={isDark}
        color={day.isToday ? 'coral' : 'purple'}
        delay={`-${index * 2}s`}
        duration={day.isToday ? '9s' : '14s'}
      />

      {day.isToday && (
        <span
          className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-[0.14em] text-white"
          style={{ background: CORAL, boxShadow: '0 4px 12px rgba(255,90,77,0.5)' }}
        >
          Bugün
        </span>
      )}

      {compact ? (
        <div className="relative z-10 flex items-center gap-3.5 px-4 py-3">
          {icon}
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: ui.tp }}>
              {day.fullName}
            </div>
            <div className="text-[11px] mt-0.5" style={{ color: ui.ts }}>
              {day.dateLabel}
            </div>
          </div>
          <span className="text-[11px] font-semibold" style={{ color: statusColor }}>
            {statusLabel(day)}
          </span>
        </div>
      ) : (
        <div className="relative z-10 h-full flex flex-col items-center justify-between py-4 px-2 text-center">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: ui.tp }}>
              {day.fullName}
            </div>
            <div className="text-[11px] mt-1" style={{ color: ui.ts }}>
              {day.dateLabel}
            </div>
          </div>
          {icon}
          <span className="text-[11px] font-semibold" style={{ color: statusColor }}>
            {statusLabel(day)}
          </span>
        </div>
      )}
    </div>
  );
}

/* ═════════════════════════════ Ana bileşen ═════════════════════════════ */
export default function OltviaWeeklyChainTree({ ui, days }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const emblemRef = useRef<HTMLDivElement>(null);
  const auraRef = useRef<HTMLDivElement>(null);
  const ringSvgRef = useRef<SVGSVGElement>(null);
  const tickRefs = useRef<(SVGLineElement | null)[]>([]);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const isMobile = width > 0 && width < MOBILE_BREAKPOINT;

  // ── Masaüstü geometrisi ──
  const boxW = Math.max(92, Math.min(136, (width - 48) / 7 - 14));
  const span = Math.max(0, width - boxW - 48);
  const xs = days.map((_, i) => boxW / 2 + 24 + (span * i) / 6);
  const tops = days.map((_, i) => BOX_TOP_PAD + (BOX_DROP[i] ?? 0));
  const hubX = width / 2;
  const hubY = BOX_TOP_PAD + Math.max(...BOX_DROP) + BOX_H + LINE_GAP + HUB_R;
  const totalH = hubY + HUB_R + 24;

  // Saf OLTVIA logosunun başlangıç (orta kutunun altı) ve bitiş (halkanın tam merkezi) Y mesafesi
  const emblemStartY = tops[3] + BOX_H + 34;
  const emblemTravel = hubY - emblemStartY;

  // ── 120fps GPU-Hızlandırmalı, React re-render'sız akıcı scroll animasyonu ──
  useEffect(() => {
    if (isMobile || width === 0) return;
    const el = wrapRef.current;
    if (!el) return;

    const scroller = findScrollParent(el);
    const dimColor = ui.isDark ? '#FFFFFF' : '#1A1D24';
    const dimOpacity = ui.isDark ? '0.14' : '0.13';

    let target = 0;
    let current = 0;
    let rafId = 0;
    let running = false;
    let lastLitCount = -1;
    let lastComplete = false;

    const readTarget = () => {
      const scrollTop = scroller instanceof Window ? window.scrollY : scroller.scrollTop;
      target = Math.max(0, Math.min(1, scrollTop / 210));
    };

    const applyFrame = (p: number) => {
      // 1. Logo pozisyonu: saf GPU translate3d + hafif ölçekleme (sıfır layout reflow)
      if (emblemRef.current) {
        const dy = p * emblemTravel;
        const scale = 0.88 + p * 0.22; // 0.88 → 1.10 (merkeze oturunca net ve dengeli)
        emblemRef.current.style.transform = `translate3d(-50%, ${dy.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      }

      // 2. Çentikli halka yükleme ilerlemesi (0.16 → 1.0)
      const load = Math.max(0, Math.min(1, (p - 0.16) / 0.84));
      const litCount = Math.round(load * TICK_COUNT);
      const isComplete = load >= 0.985;

      if (auraRef.current) {
        auraRef.current.style.opacity = (0.15 + load * 0.85).toFixed(3);
      }

      if (litCount !== lastLitCount || isComplete !== lastComplete) {
        lastLitCount = litCount;
        lastComplete = isComplete;

        if (ringSvgRef.current) {
          ringSvgRef.current.style.filter = isComplete
            ? 'drop-shadow(0 0 8px rgba(139,92,246,0.65))'
            : litCount > 0
            ? 'drop-shadow(0 0 5px rgba(139,92,246,0.45))'
            : 'none';
        }

        for (let i = 0; i < TICK_COUNT; i++) {
          const line = tickRefs.current[i];
          if (!line) continue;

          if (isComplete) {
            // Logo oturduğunda istisnasız tüm 72 kısa çizgi homojen canlı mor olur
            line.setAttribute('stroke', PURPLE_BRIGHT);
            line.setAttribute('stroke-opacity', '0.96');
            line.setAttribute('stroke-width', '2');
          } else if (i < litCount) {
            const distFromHead = litCount - 1 - i;
            line.setAttribute('stroke', distFromHead < 4 ? PURPLE_HEAD : PURPLE_BRIGHT);
            line.setAttribute('stroke-opacity', distFromHead < 4 ? '1' : '0.88');
            line.setAttribute('stroke-width', '2');
          } else {
            line.setAttribute('stroke', dimColor);
            line.setAttribute('stroke-opacity', dimOpacity);
            line.setAttribute('stroke-width', '1.5');
          }
        }
      }
    };

    const tick = () => {
      const diff = target - current;
      if (Math.abs(diff) < 0.001) {
        current = target;
        applyFrame(current);
        running = false;
        return;
      }
      current += diff * 0.16;
      applyFrame(current);
      rafId = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      readTarget();
      if (!running) {
        running = true;
        rafId = requestAnimationFrame(tick);
      }
    };

    // İlk kareyi anında uygula
    readTarget();
    current = target;
    applyFrame(current);

    scroller.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      scroller.removeEventListener('scroll', onScroll);
    };
  }, [isMobile, width, emblemTravel, ui.isDark]);

  const paths = days.map((_, i) => {
    const sx = xs[i];
    const sy = tops[i] + BOX_H + 6;
    const a = Math.PI * (1.1 + (0.8 * i) / 6);
    const ex = hubX + LINE_END_R * Math.cos(a);
    const ey = hubY + LINE_END_R * Math.sin(a);
    const k = 76;
    const c1x = sx;
    const c1y = sy + (ey - sy) * 0.55;
    const c2x = ex + Math.cos(a) * k;
    const c2y = ey + Math.sin(a) * k;
    return { d: `M ${sx} ${sy} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${ex} ${ey}`, sx, sy, ex, ey };
  });

  return (
    <section className="relative w-full overflow-visible pt-4 pb-2">
      <style>{`
        @keyframes oltvia-chain-flow { from { stroke-dashoffset: 0.16; } to { stroke-dashoffset: -1.02; } }
        @keyframes oltvia-chain-drop { 0% { top: 0%; opacity: 0; } 12% { opacity: 1; } 88% { opacity: 1; } 100% { top: 100%; opacity: 0; } }
        @media (prefers-reduced-motion: reduce) {
          .oltvia-chain-anim { animation: none !important; }
        }
      `}</style>

      <div ref={wrapRef} className="relative w-full">
        {width === 0 ? (
          <div style={{ height: 420 }} />
        ) : isMobile ? (
          /* ───────── MOBİL: açık mor çentikli halka + saf OLTVIA logosu, altta dikey zincir ───────── */
          <div className="flex flex-col items-center pt-6">
            <div className="relative flex items-center justify-center" style={{ width: HUB_R * 2, height: HUB_R * 2 }}>
              <div
                className="absolute inset-[-24px] rounded-full pointer-events-none"
                style={{
                  background: `radial-gradient(closest-side, rgba(139,92,246,${ui.isDark ? 0.22 : 0.14}), transparent 72%)`,
                }}
              />
              <svg
                viewBox={`0 0 ${HUB_R * 2} ${HUB_R * 2}`}
                width={HUB_R * 2}
                height={HUB_R * 2}
                className="absolute inset-0"
                style={{ filter: 'drop-shadow(0 0 7px rgba(139,92,246,0.55))' }}
                aria-hidden="true"
              >
                {TICKS.map((t, i) => (
                  <line
                    key={i}
                    x1={t.x1}
                    y1={t.y1}
                    x2={t.x2}
                    y2={t.y2}
                    stroke={PURPLE_BRIGHT}
                    strokeOpacity="0.96"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                ))}
              </svg>
              <div className="relative z-10">
                <OltviaEmblem size={46} isDark={ui.isDark} />
              </div>
            </div>

            <div className="relative w-full mt-10 pl-9">
              <div
                className="absolute left-[11px] -top-8 bottom-6 w-px"
                style={{ background: 'linear-gradient(180deg, rgba(255,90,77,0.5), rgba(255,90,77,0.12))' }}
              >
                <span
                  className="oltvia-chain-anim absolute -left-[2px] w-[5px] h-[5px] rounded-full"
                  style={{
                    background: CORAL_SOFT,
                    boxShadow: `0 0 10px 2px ${CORAL}`,
                    animation: 'oltvia-chain-drop 3.6s linear infinite',
                  }}
                />
              </div>

              <div className="flex flex-col gap-3">
                {days.map((d, i) => (
                  <div key={d.iso} className="relative">
                    <span
                      className="absolute -left-[28px] top-1/2 -translate-y-1/2 w-[7px] h-[7px] rounded-full"
                      style={{
                        background: d.isCompleted ? CORAL : ui.line,
                        boxShadow: d.isCompleted ? `0 0 10px ${CORAL}` : 'none',
                      }}
                    />
                    <span
                      className="absolute -left-[22px] top-1/2 w-[22px] h-px"
                      style={{ background: d.isCompleted ? 'rgba(255,90,77,0.55)' : ui.line }}
                    />
                    <DayBox ui={ui} day={d} index={i} compact />
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* ───────── MASAÜSTÜ: yay üzerinde kutular + LED çizgiler + açık çentikli halka + saf OLTVIA logosu ───────── */
          <div className="relative" style={{ height: totalH }}>
            <svg
              width={width}
              height={totalH}
              viewBox={`0 0 ${width} ${totalH}`}
              className="absolute inset-0 overflow-visible pointer-events-none"
              aria-hidden="true"
            >
              {paths.map((p, i) => {
                const done = days[i].isCompleted;
                return (
                  <g key={days[i].iso}>
                    <path
                      d={p.d}
                      fill="none"
                      stroke={CORAL}
                      strokeOpacity={done ? 0.42 : 0.14}
                      strokeWidth="1.25"
                      strokeLinecap="round"
                    />
                    {done && (
                      <>
                        <path
                          d={p.d}
                          fill="none"
                          stroke={CORAL}
                          strokeOpacity="0.4"
                          strokeWidth="3.5"
                          strokeLinecap="round"
                          style={{ filter: 'blur(3px)' }}
                        />
                        <path
                          d={p.d}
                          fill="none"
                          stroke={CORAL_SOFT}
                          strokeWidth="2.25"
                          strokeLinecap="round"
                          pathLength="1"
                          strokeDasharray="0.16 3"
                          className="oltvia-chain-anim"
                          style={{
                            filter: `drop-shadow(0 0 5px ${CORAL})`,
                            animation: `oltvia-chain-flow 3.4s linear ${-(i * 0.55).toFixed(2)}s infinite`,
                          }}
                        />
                      </>
                    )}
                    <circle
                      cx={p.sx}
                      cy={p.sy}
                      r="2.5"
                      fill={done ? CORAL : ui.line}
                      style={done ? { filter: `drop-shadow(0 0 4px ${CORAL})` } : undefined}
                    />
                    <circle
                      cx={p.ex}
                      cy={p.ey}
                      r="2.5"
                      fill={done ? CORAL : ui.line}
                      style={done ? { filter: `drop-shadow(0 0 4px ${CORAL})` } : undefined}
                    />
                  </g>
                );
              })}
            </svg>

            {/* 7 Gün Kutusu */}
            {days.map((d, i) => (
              <div key={d.iso} className="absolute" style={{ left: xs[i] - boxW / 2, top: tops[i] }}>
                <DayBox ui={ui} day={d} index={i} width={boxW} height={BOX_H} />
              </div>
            ))}

            {/* Yalnızca 72 kısa çizgiden oluşan açık halka (iç yuvarlak ve yazı yok) */}
            <div
              className="absolute pointer-events-none"
              style={{ left: hubX - HUB_R, top: hubY - HUB_R, width: HUB_R * 2, height: HUB_R * 2 }}
            >
              <div
                ref={auraRef}
                className="absolute inset-[-28px] rounded-full pointer-events-none"
                style={{
                  opacity: 0.15,
                  background: `radial-gradient(closest-side, rgba(139,92,246,${ui.isDark ? 0.24 : 0.14}) 0%, transparent 72%)`,
                }}
              />
              <svg
                ref={ringSvgRef}
                viewBox={`0 0 ${HUB_R * 2} ${HUB_R * 2}`}
                width={HUB_R * 2}
                height={HUB_R * 2}
                className="absolute inset-0 overflow-visible"
                aria-hidden="true"
              >
                {TICKS.map((t, i) => (
                  <line
                    key={i}
                    ref={(node) => {
                      tickRefs.current[i] = node;
                    }}
                    x1={t.x1}
                    y1={t.y1}
                    x2={t.x2}
                    y2={t.y2}
                    stroke={ui.isDark ? '#FFFFFF' : '#1A1D24'}
                    strokeOpacity={ui.isDark ? '0.14' : '0.13'}
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                ))}
              </svg>
            </div>

            {/* Çembersiz saf OLTVIA logosu — GPU transform ile takılmadan halkanın tam merkezine süzülür */}
            <div
              ref={emblemRef}
              className="absolute pointer-events-none z-20 will-change-transform flex items-center justify-center"
              style={{
                left: hubX,
                top: emblemStartY - 22,
                width: 44,
                height: 44,
                transform: 'translate3d(-50%, 0px, 0) scale(0.88)',
                filter: ui.isDark
                  ? 'drop-shadow(0 0 14px rgba(139,92,246,0.4))'
                  : 'drop-shadow(0 4px 10px rgba(91,63,217,0.22))',
              }}
            >
              <OltviaEmblem size={44} isDark={ui.isDark} />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
