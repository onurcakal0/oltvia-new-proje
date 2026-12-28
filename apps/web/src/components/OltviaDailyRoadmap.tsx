"use client";
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Check, Play, Plus } from 'lucide-react';
import { getTodayStr } from '@/lib/streakManager';
import { onTool, openTool } from '@/lib/panelTools';
import { useUserState } from '@/lib/useUserState';

/**
 * Günlük İlerleme Yol Haritası (OltviaDailyRoadmap)
 * ──────────────────────────────────────────────────────────────────────────────
 * • Çerçevesiz sahne: Doğrudan ana zemin üzerinde yüzer (İstikrar Serisi ile uyumlu).
 * • 6 minimal Liquid Glass durak + SVG maskeli kesintisiz kıvrımlı ip (ip yuvarlakların
 *   arkasından asla görünmez; tam dış çember kenarında sonlanır).
 * • Tamamlanan/aktif rotada İstikrar Serisi'ndeki aynı akan mercan LED ışık hüzmesi
 *   (`oltvia-roadmap-flow`) süzülür.
 * • Sayfa ilk açıldığında (`scrollTop = 0`) OLTVIA logosu 1. duraktadır; aşağı
 *   kaydırıldıkça 120fps GPU `translate3d` ile ip üzerinden aktif durağa (örn. 3. durak)
 *   pürüzsüzce gider.
 * • Sağdaki bilgi kutusu, İlerleme Kaydı (`OltviaStudyRhythm`) detay kartıyla birebir
 *   aynı editoryal tipografi ve Liquid Glass dilinde senkronizedir.
 */

export interface RoadmapUi {
  isDark: boolean;
  glass: React.CSSProperties;
  tp: string;
  ts: string;
  tm: string;
  line: string;
  soft: string;
}

interface RoadmapStep {
  id: number;
  title: string;
  note: string;
  durationMin: number;
  completed: boolean;
}

const CORAL = 'var(--c-sand)';
const CORAL_SOFT = 'var(--c-sand-soft)';
const VIOLET = 'var(--c-steel)';
const EMERALD = 'var(--c-sage)';

const DEFAULT_STEPS: RoadmapStep[] = [
  { id: 1, title: 'Paragraf — 25 Soru', note: 'Sabah ısınma rutini', durationMin: 20, completed: true },
  { id: 2, title: 'Fizik: Dalga Mekaniği', note: 'Kazanım özeti + 15 soru', durationMin: 35, completed: true },
  { id: 3, title: 'İleri Matematik: İntegral', note: '2 test çöz, yanlışları işaretle', durationMin: 45, completed: false },
  { id: 4, title: '', note: '', durationMin: 30, completed: false },
  { id: 5, title: '', note: '', durationMin: 30, completed: false },
  { id: 6, title: '', note: '', durationMin: 25, completed: false },
];

interface DailyRoadmapState {
  date: string;
  steps: RoadmapStep[];
}

function parseRoadmap(raw: unknown): DailyRoadmapState | null {
  const r = raw as DailyRoadmapState | null;
  return r && typeof r.date === 'string' && Array.isArray(r.steps) && r.steps.length >= 2 ? r : null;
}

function stepsForToday(state: DailyRoadmapState | null): RoadmapStep[] {
  return state?.date === getTodayStr() ? state.steps : DEFAULT_STEPS;
}

// Dinamik organik durak geometrisi (eklendikçe sağa doğru genişler)
const VB_H = 260;
const PAD_X = 58;
const STEP_X = 116;
const NODE_CUTOUT_R = 30; // SVG maske yarıçapı — ip yuvarlağın tam dış çeperinde biter
const Y_WAVE = [188, 76, 158, 66, 196, 92];

function buildSegmentPath(a: { x: number; y: number }, b: { x: number; y: number }): string {
  const dx = (b.x - a.x) * 0.48;
  return `M ${a.x} ${a.y} C ${(a.x + dx).toFixed(1)} ${a.y}, ${(b.x - dx).toFixed(1)} ${b.y}, ${b.x} ${b.y}`;
}

function buildWindingPath(pts: Array<{ x: number; y: number }>): string {
  if (pts.length < 2) return '';
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const dx = (b.x - a.x) * 0.48;
    d += ` C ${(a.x + dx).toFixed(1)} ${a.y}, ${(b.x - dx).toFixed(1)} ${b.y}, ${b.x} ${b.y}`;
  }
  return d;
}

function findScrollParent(el: HTMLElement | null): HTMLElement | Window {
  let cur = el?.parentElement ?? null;
  while (cur) {
    const oy = getComputedStyle(cur).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && cur.scrollHeight > cur.clientHeight) {
      return cur;
    }
    cur = cur.parentElement;
  }
  return window;
}

/** Saf OLTVIA amblemi — sade Liquid Glass üzerinde rafine logo */
function OltviaTravelerEmblem({ isDark }: { isDark: boolean }) {
  const stroke = isDark ? '#FFFFFF' : '#0D1B2A';
  return (
    <div
      className="w-11 h-11 rounded-full flex items-center justify-center relative"
      style={{
        background: isDark
          ? 'linear-gradient(145deg, rgba(13,27,42,0.96) 0%, rgba(13,27,42,0.98) 100%)'
          : 'linear-gradient(145deg, #FFFFFF 0%, #F6F4E4 100%)',
        border: isDark ? '1px solid rgba(255,255,255,0.22)' : '1px solid rgba(13,27,42,0.14)',
        boxShadow: isDark
          ? `0 0 24px rgba(183,154,102,0.38), 0 8px 20px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.28)`
          : `0 0 18px rgba(183,154,102,0.24), 0 8px 18px rgba(13,27,42,0.14), inset 0 1px 0 #FFFFFF`,
      }}
    >
      <svg width="21" height="21" viewBox="0 0 100 100" fill="none" aria-hidden="true">
        <path d="M 78 28 A 36 36 0 1 0 78 72" stroke={stroke} strokeWidth="14" strokeLinecap="round" />
        <circle cx="78" cy="28" r="8" fill={VIOLET} />
        <circle cx="78" cy="72" r="8" fill={CORAL} />
        <circle cx="45" cy="40" r="9.5" fill={stroke} />
        <path d="M 27 68 A 18 18 0 0 1 63 68 Z" fill={stroke} />
      </svg>
    </div>
  );
}

export type { RoadmapStep };

export default function OltviaDailyRoadmap({
  ui,
  rightSlot,
  fixedSteps,
  eyebrow = 'GÜNLÜK ROTA',
  heading = 'Günlük İlerleme Durumu',
  arrowTab = 'gunluk-ilerleme',
}: {
  ui: RoadmapUi;
  rightSlot?: React.ReactNode;
  /** Verilirse rota bu başlangıç duraklarıyla çizilir (öğretmen akışı gibi). */
  fixedSteps?: RoadmapStep[];
  eyebrow?: string;
  heading?: string;
  arrowTab?: string;
}) {
  const { isDark } = ui;
  const [roadmap, updateRoadmap] = useUserState<DailyRoadmapState | null>('daily_roadmap', null, parseRoadmap);
  const [localSteps, setLocalSteps] = useState<RoadmapStep[]>(fixedSteps ?? DEFAULT_STEPS);
  // Rota günlüktür: fixedSteps verilmediyse kayıt bugüne ait değilse yeni gün varsayılan duraklarla başlar
  const steps = fixedSteps ? localSteps : stepsForToday(roadmap);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const sectionRef = useRef<HTMLElement>(null);
  const scrollXRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const fullPathRef = useRef<SVGPathElement>(null);
  const litBasePathRef = useRef<SVGPathElement>(null);
  const litGlowPathRef = useRef<SVGPathElement>(null);
  const travelerRef = useRef<HTMLDivElement>(null);

  // Aktif hedef durak: ilk tamamlanmamış adım
  const activeGoalIdx = useMemo(() => {
    const idx = steps.findIndex((s) => !s.completed);
    return idx === -1 ? steps.length - 1 : idx;
  }, [steps]);

  const nodes = useMemo(
    () => steps.map((_, i) => ({ x: PAD_X + i * STEP_X, y: Y_WAVE[i % Y_WAVE.length] })),
    [steps]
  );

  const vbW = useMemo(
    () => Math.max(680, PAD_X * 2 + Math.max(0, steps.length - 1) * STEP_X),
    [steps.length]
  );

  const fullPathD = useMemo(() => buildWindingPath(nodes), [nodes]);
  const segments = useMemo(
    () => nodes.slice(0, -1).map((a, i) => ({ d: buildSegmentPath(a, nodes[i + 1]), index: i })),
    [nodes]
  );

  const setCompleted = (idx: number, completed: boolean) => {
    if (fixedSteps) {
      setLocalSteps((prev) =>
        prev.map((s, i) => (i === idx ? { ...s, completed } : s))
      );
      return;
    }
    updateRoadmap((prev) => ({
      date: getTodayStr(),
      steps: stepsForToday(prev).map((s, i) =>
        i === idx ? { ...s, title: s.title.trim() || `${idx + 1}. Günlük Görev`, completed } : s
      ),
    }));
  };

  // Öğrenci tarafında bekleyen durak odak modunu açar; öğretmen tarafında tıklama durumu değiştirir.
  const openStep = (idx: number) => {
    const step = steps[idx];
    if (fixedSteps) {
      setCompleted(idx, !step.completed);
      return;
    }
    if (step.completed) setCompleted(idx, false);
    else openTool('focus', { title: step.title.trim() || `${idx + 1}. Günlük Görev`, note: step.note || `${step.durationMin} dakika`, stepIndex: idx });
  };
  const allDone = steps.every((s) => s.completed);

  const handleAddStop = () => {
    const nextId = steps.length + 1;
    const label = fixedSteps ? `${nextId}. Etkinlik` : `${nextId}. Günlük Görev`;
    const newStep: RoadmapStep = { id: nextId, title: label, note: '', durationMin: 30, completed: false };
    if (fixedSteps) {
      setLocalSteps((prev) => [...prev, newStep]);
    } else {
      updateRoadmap((prev) => ({
        date: getTodayStr(),
        steps: [...stepsForToday(prev), newStep],
      }));
    }
    requestAnimationFrame(() => {
      if (scrollXRef.current) {
        scrollXRef.current.scrollTo({ left: scrollXRef.current.scrollWidth, behavior: 'smooth' });
      }
    });
  };

  // Odak modunda "Durağı tamamla" denince durak burada işaretlenir.
  const setCompletedRef = useRef(setCompleted);
  setCompletedRef.current = setCompleted;
  useEffect(() => onTool('focus-done', (idx) => setCompletedRef.current(idx, true)), []);

  // ── 120fps SVG Yol Üzerinde OLTVIA Logo & Mercan İp Motoru ───────────────────
  // İlk açılışta (scrollTop = 0) logo tam 1. durakta oturur; aşağı kaydırıldıkça
  // 0 → 1 interpolasyonu ile aktif durağa (örn. 3. durak) pürüzsüzce süzülür.
  const animRef = useRef({
    currentLen: 0,
    targetLen: 0,
    totalLen: 1,
    nodeLens: [0, 0, 0, 0, 0, 0] as number[],
    rafId: 0,
    running: false,
  });

  useEffect(() => {
    const pathEl = fullPathRef.current;
    if (!pathEl) return;
    const total = pathEl.getTotalLength();
    const samples = Math.max(260, nodes.length * 60);
    const nodeLens = nodes.map((n, idx) => {
      if (idx === 0) return 0;
      if (idx === nodes.length - 1) return total;
      let bestL = 0;
      let bestDist = Infinity;
      for (let s = 0; s <= samples; s++) {
        const l = (s / samples) * total;
        const p = pathEl.getPointAtLength(l);
        const dist = (p.x - n.x) ** 2 + (p.y - n.y) ** 2;
        if (dist < bestDist) {
          bestDist = dist;
          bestL = l;
        }
      }
      return bestL;
    });

    animRef.current.totalLen = total;
    animRef.current.nodeLens = nodeLens;

    if (litBasePathRef.current) litBasePathRef.current.style.strokeDasharray = `${total}`;
    if (litGlowPathRef.current) litGlowPathRef.current.style.strokeDasharray = `${total}`;
  }, [fullPathD, nodes]);

  useEffect(() => {
    const el = sectionRef.current;
    const pathEl = fullPathRef.current;
    if (!el || !pathEl) return;

    const scroller = findScrollParent(el);
    const st = animRef.current;

    const applyVisual = (len: number) => {
      const clamped = Math.max(0, Math.min(st.totalLen, len));
      const dashOffset = Math.max(0, st.totalLen - clamped);
      if (litBasePathRef.current) litBasePathRef.current.style.strokeDashoffset = dashOffset.toFixed(2);
      if (litGlowPathRef.current) litGlowPathRef.current.style.strokeDashoffset = dashOffset.toFixed(2);

      if (travelerRef.current && stageRef.current) {
        const pt = pathEl.getPointAtLength(clamped);
        const rect = stageRef.current.getBoundingClientRect();
        const pxX = (pt.x / vbW) * rect.width;
        const pxY = (pt.y / VB_H) * rect.height;
        travelerRef.current.style.transform = `translate3d(${pxX.toFixed(2)}px, ${pxY.toFixed(2)}px, 0) translate(-50%, -50%)`;
      }
    };

    const readScrollProgress = (): number => {
      const scrollTop = scroller instanceof Window ? window.scrollY : scroller.scrollTop;
      // scrollTop === 0 iken kesinlikle 0 (logo 1. yuvarlakta); 180px aşağı inince 1 (aktif 3. yuvarlakta)
      return Math.max(0, Math.min(1, scrollTop / 180));
    };

    const tick = () => {
      const diff = st.targetLen - st.currentLen;
      if (Math.abs(diff) < 0.35) {
        st.currentLen = st.targetLen;
        applyVisual(st.currentLen);
        st.running = false;
        return;
      }
      st.currentLen += diff * 0.13;
      applyVisual(st.currentLen);
      st.rafId = requestAnimationFrame(tick);
    };

    const syncTarget = (immediate = false) => {
      const goalLen = st.nodeLens[activeGoalIdx] ?? 0;
      const factor = readScrollProgress();
      st.targetLen = goalLen * factor;
      if (immediate) {
        st.currentLen = st.targetLen;
        applyVisual(st.currentLen);
        return;
      }
      if (!st.running) {
        st.running = true;
        st.rafId = requestAnimationFrame(tick);
      }
    };

    // İlk yüklemede anında doğru konum (scrollTop=0 → 1. durak)
    syncTarget(true);

    const onScroll = () => syncTarget(false);
    const onResize = () => applyVisual(st.currentLen);

    scroller.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(st.rafId);
      st.running = false;
      scroller.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, [activeGoalIdx, vbW, fullPathD]);

  return (
    <motion.section
      ref={sectionRef}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
      className="relative py-4 sm:py-6"
    >
      {/* Kayan mercan LED akışı için keyframe (İstikrar Serisi ile aynı akıcı hız) */}
      <style>{`
        @keyframes oltvia-roadmap-flow {
          from { stroke-dashoffset: 0.24; }
          to   { stroke-dashoffset: -1.16; }
        }
        @media (prefers-reduced-motion: reduce) {
          .oltvia-roadmap-pulse { animation: none !important; opacity: 0 !important; }
        }
      `}</style>

      {/* 2 Sütun: Sol (Başlık + Çerçevesiz Dalgalı Rota) + Sağ (GÜNLÜK ROTA ile üstten-alttan tam hizalı Kart) */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.72fr_1fr] gap-8 items-stretch">
        {/* ── SOL: BAŞLIK + SAĞA KAYDIRILABİLİR ÇERÇEVESİZ MİNİMAL YOL HARİTASI ── */}
        <div className="flex flex-col justify-between min-w-0">
          <div className="mb-3 px-1 flex items-start justify-between gap-3">
            <div>
              <div className="text-[10.5px] font-bold uppercase tracking-[0.2em]" style={{ color: ui.tm }}>
                {eyebrow}
              </div>
              <h2 className="text-[18px] font-bold tracking-tight mt-0.5" style={{ color: ui.tp }}>
                {heading}
              </h2>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {!fixedSteps && !allDone && (
                <button
                  type="button"
                  onClick={() => openStep(activeGoalIdx)}
                  title={`Odak modu: ${steps[activeGoalIdx].title || `${activeGoalIdx + 1}. Günlük Görev`}`}
                  className="h-9 px-4 rounded-full inline-flex items-center gap-1.5 text-[13px] font-semibold text-white cursor-pointer active:scale-[0.98] transition-transform"
                  style={{ background: 'var(--c-action)', boxShadow: '0 10px 26px -12px rgba(65,90,119,0.9), inset 0 1px 0 rgba(255,255,255,0.22)' }}
                >
                  <Play size={13} fill="currentColor" /> Şimdi Başla
                </button>
              )}
              <button
                type="button"
                onClick={handleAddStop}
                aria-label="Yeni durak ekle"
                title="Yeni durak ekle"
                className="h-7 px-2.5 rounded-full inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer transition-all duration-200 hover:scale-[1.03] active:scale-95 focus:outline-none"
                style={{
                  color: ui.ts,
                  background: ui.soft,
                  border: `1px solid ${ui.line}`,
                }}
              >
                <Plus size={12.5} strokeWidth={2.3} />
                <span>Ekle</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  window.dispatchEvent(new CustomEvent('oltvia_switch_tab', { detail: { tab: arrowTab } }))
                }
                aria-label={`${heading} sayfasını aç`}
                title={heading}
                className="p-1 cursor-pointer transition-all duration-200 opacity-70 hover:opacity-100 hover:translate-x-0.5 hover:-translate-y-0.5 focus:outline-none shrink-0"
                style={{ color: ui.ts }}
              >
                <ArrowUpRight size={18} strokeWidth={2.1} />
              </button>
            </div>
          </div>

          <div
            ref={scrollXRef}
            className="w-full overflow-x-auto overflow-y-visible pb-2 [&::-webkit-scrollbar]:h-1 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-white/15"
            style={{
              scrollbarWidth: 'thin',
              scrollbarColor: isDark ? 'rgba(244,241,222,0.18) transparent' : 'rgba(13,27,42,0.18) transparent',
            }}
          >
            <div
              ref={stageRef}
              className="relative select-none"
              style={{
                width: steps.length > 6 ? `${vbW}px` : '100%',
                minWidth: '100%',
                height: `${VB_H}px`,
              }}
            >
            {/* SVG İpler: <mask> ile yuvarlakların arkasından geçmesi %100 engellenir */}
            <svg
              viewBox={`0 0 ${vbW} ${VB_H}`}
              className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
              preserveAspectRatio="none"
            >
              <defs>
                <mask id="oltviaRoadmapCutout">
                  <rect x="-40" y="-40" width={vbW + 80} height={VB_H + 80} fill="white" />
                  {nodes.map((n, i) => (
                    <circle key={i} cx={n.x} cy={n.y} r={NODE_CUTOUT_R} fill="black" />
                  ))}
                </mask>
              </defs>

            {/* Ölçüm için görünmez tam yol */}
            <path ref={fullPathRef} d={fullPathD} fill="none" stroke="none" />

            <g mask="url(#oltviaRoadmapCutout)">
              {/* 1. Pasif saç teli zemin ipi */}
              <path
                d={fullPathD}
                fill="none"
                stroke={isDark ? 'rgba(255,255,255,0.12)' : 'rgba(13,27,42,0.13)'}
                strokeWidth="1.4"
                strokeLinecap="round"
              />

              {/* 2. Scroll/ilerlemeye bağlı yanan mercan temel ipi + yumuşak parıltı */}
              <path
                ref={litGlowPathRef}
                d={fullPathD}
                fill="none"
                stroke={CORAL}
                strokeOpacity={isDark ? '0.36' : '0.24'}
                strokeWidth="4"
                strokeLinecap="round"
                style={{ filter: 'blur(3px)' }}
              />
              <path
                ref={litBasePathRef}
                d={fullPathD}
                fill="none"
                stroke={CORAL}
                strokeOpacity={isDark ? '0.52' : '0.45'}
                strokeWidth="1.6"
                strokeLinecap="round"
              />

              {/* 3. Tamamlanmış / aktif segmentler boyunca kayan mercan ışık hüzmesi (2. görsel) */}
              {segments.map((seg) => {
                const isLitSeg = seg.index < activeGoalIdx;
                if (!isLitSeg) return null;
                return (
                  <path
                    key={seg.index}
                    d={seg.d}
                    fill="none"
                    stroke={CORAL_SOFT}
                    strokeWidth="2.3"
                    strokeLinecap="round"
                    pathLength={1}
                    strokeDasharray="0.22 1.2"
                    className="oltvia-roadmap-pulse"
                    style={{
                      filter: `drop-shadow(0 0 5px ${CORAL})`,
                      animation: `oltvia-roadmap-flow 2.8s linear ${-(seg.index * 0.65).toFixed(2)}s infinite`,
                    }}
                  />
                );
              })}
            </g>
          </svg>

          {/* Dinamik Minimal Liquid Glass Duraklar */}
          {nodes.map((pt, idx) => {
            const step = steps[idx];
            if (!step) return null;
            const isHovered = hoveredIdx === idx;
            const isDone = step.completed;
            const isCurrentGoal = idx === activeGoalIdx && !isDone;
            const leftPct = `${(pt.x / vbW) * 100}%`;
            const topPct = `${(pt.y / VB_H) * 100}%`;

            return (
              <button
                key={step.id}
                type="button"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onFocus={() => setHoveredIdx(idx)}
                onBlur={() => setHoveredIdx(null)}
                onClick={() => openStep(idx)}
                aria-label={`${step.title || `${step.id}. Günlük Görev`}: ${isDone ? 'tamamlandı, işareti geri al' : 'odak modunda başla'}`}
                className="absolute -translate-x-1/2 -translate-y-1/2 group cursor-pointer focus:outline-none z-10"
                style={{ left: leftPct, top: topPct }}
              >
                {/* Aktif/hover durakta çok ince konsantrik kronograf halkası */}
                {(isHovered || isCurrentGoal) && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-2 rounded-full transition-opacity duration-300"
                    style={{
                      border: isDark
                        ? '1px dashed rgba(255,255,255,0.20)'
                        : '1px dashed rgba(13,27,42,0.18)',
                    }}
                  />
                )}

                {/* Saf Nötr Liquid Glass Dairesi */}
                <div
                  className="w-12 h-12 sm:w-[54px] sm:h-[54px] rounded-full flex items-center justify-center relative transition-all duration-300 group-hover:scale-105"
                  style={{
                    background: isDark
                      ? isHovered
                        ? 'linear-gradient(145deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.04) 100%)'
                        : 'linear-gradient(145deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.02) 100%)'
                      : isHovered
                      ? 'linear-gradient(145deg, #FFFFFF 0%, rgba(249,246,234,0.92) 100%)'
                      : 'linear-gradient(145deg, rgba(255,255,255,0.90) 0%, rgba(249,246,234,0.72) 100%)',
                    border: isHovered
                      ? isDark
                        ? '1px solid rgba(255,255,255,0.34)'
                        : '1px solid rgba(13,27,42,0.28)'
                      : isDark
                      ? '1px solid rgba(255,255,255,0.12)'
                      : '1px solid rgba(13,27,42,0.10)',
                    boxShadow: isHovered
                      ? isDark
                        ? '0 12px 28px -8px rgba(0,0,0,0.72), inset 0 1px 0 rgba(255,255,255,0.30)'
                        : '0 10px 24px -8px rgba(13,27,42,0.18), inset 0 1px 0 #FFFFFF'
                      : isDark
                      ? '0 8px 20px -8px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.14)'
                      : '0 6px 16px -6px rgba(13,27,42,0.10), inset 0 1px 0 #FFFFFF',
                  }}
                >
                  {isDone ? (
                    <Check size={17} strokeWidth={2.4} style={{ color: isDark ? '#F4F1DE' : '#0D1B2A' }} />
                  ) : (
                    <span
                      className="text-[12.5px] font-semibold tabular-nums tracking-tight"
                      style={{ color: isHovered || isCurrentGoal ? ui.tp : ui.ts }}
                    >
                      {String(step.id).padStart(2, '0')}
                    </span>
                  )}

                  {/* Minimal durum mikro noktası (tamamlanan veya aktif durakta) */}
                  {(isDone || isCurrentGoal) && (
                    <span
                      className="absolute -bottom-0.5 right-1 w-2 h-2 rounded-full"
                      style={{
                        backgroundColor: isDone ? EMERALD : CORAL,
                        boxShadow: `0 0 8px ${isDone ? EMERALD : CORAL}`,
                        border: `1.5px solid ${isDark ? '#0D1B2A' : '#FFFFFF'}`,
                      }}
                    />
                  )}
                </div>

                {/* Durak altı ince etiket */}
                <div
                  className="absolute left-1/2 -translate-x-1/2 top-full mt-2 whitespace-nowrap text-[10px] font-medium tracking-tight transition-colors"
                  style={{ color: isHovered ? ui.tp : ui.tm }}
                >
                  {step.title ? (step.title.length > 16 ? `${step.title.slice(0, 15)}…` : step.title) : `Görev ${String(step.id).padStart(2, '0')}`}
                </div>
              </button>
            );
          })}

          {/* İp Üzerinde Süzülen OLTVIA Logosu */}
          <div
            ref={travelerRef}
            className="absolute top-0 left-0 z-20 pointer-events-none"
            style={{ willChange: 'transform' }}
          >
            <OltviaTravelerEmblem isDark={isDark} />
          </div>
          </div>
          </div>
        </div>

        {/* ── SAĞ: DIŞARIDAN ENJEKTE EDİLEN KART (GÜNLÜK ROTA İLE TAM HİZALI) ── */}
        {rightSlot && <div className="flex flex-col h-full">{rightSlot}</div>}
      </div>
    </motion.section>
  );
}
