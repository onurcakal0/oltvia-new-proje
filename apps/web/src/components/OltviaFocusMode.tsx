"use client";
import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Pause, Play, RotateCcw, X } from 'lucide-react';
import { focusContext, openTool, type FocusTask } from '@/lib/panelTools';
import { userKey } from '@/lib/session';
import OltviaAiChatCard, { type AiCardUi } from './OltviaAiChatCard';

const WORK_MS = 25 * 60_000;
const BREAK_MS = 5 * 60_000;
const STORAGE_KEY = 'oltvia_focus_session';

type Phase = 'work' | 'break';

/** `endsAt` doluysa sayaç çalışıyordur; duraklatılınca kalan süre `leftMs` içinde durur. */
export interface FocusSession {
  task: FocusTask;
  phase: Phase;
  endsAt: number | null;
  leftMs: number;
}

export function newFocusSession(task: FocusTask): FocusSession {
  return { task, phase: 'work', endsAt: Date.now() + WORK_MS, leftMs: WORK_MS };
}

/** Sayfa yenilenirse oturum kaldığı yerden sürer. */
export function loadFocusSession(): FocusSession | null {
  try {
    const s = JSON.parse(localStorage.getItem(userKey(STORAGE_KEY)) || 'null');
    return s && typeof s.task?.title === 'string' && typeof s.leftMs === 'number' ? s : null;
  } catch {
    return null;
  }
}

export function saveFocusSession(s: FocusSession | null): void {
  try {
    if (s) localStorage.setItem(userKey(STORAGE_KEY), JSON.stringify(s));
    else localStorage.removeItem(userKey(STORAGE_KEY));
  } catch {
    // Depolama kapalıysa oturum yalnızca bu sayfada yaşar
  }
}

const mmss = (ms: number) => {
  const total = Math.ceil(ms / 1000);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

/** Tam ekran odak oturumu: solda 25 dakikalık sayaç, sağda konuya bağlı OLTVAI. */
export default function OltviaFocusMode({
  ui,
  session,
  onChange,
  onExit,
}: {
  ui: AiCardUi;
  session: FocusSession;
  onChange: (next: FocusSession) => void;
  onExit: () => void;
}) {
  const { task, phase, endsAt } = session;
  const length = phase === 'work' ? WORK_MS : BREAK_MS;
  const [now, setNow] = useState(() => Date.now());
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Süre saatten hesaplanır; sekme arka planda yavaşlasa da sayaç şaşmaz.
  const left = endsAt === null ? session.leftMs : Math.max(0, endsAt - now);
  const running = endsAt !== null && left > 0;
  const finished = left === 0;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => { headingRef.current?.focus(); }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onExit(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onExit]);

  const start = (next: Phase, ms: number) => {
    setNow(Date.now());
    onChange({ ...session, phase: next, endsAt: Date.now() + ms, leftMs: ms });
  };
  const toggle = () => (running ? onChange({ ...session, endsAt: null, leftMs: left }) : start(phase, left));

  const complete = () => {
    if (task.stepIndex !== undefined) openTool('focus-done', task.stepIndex);
    onExit();
  };

  const secondary = { color: ui.tp, background: ui.soft, border: `1px solid ${ui.line}` };
  const button = 'h-12 px-5 rounded-full inline-flex items-center gap-2 text-[15px] font-semibold active:scale-[0.98] transition-transform';

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`Odak modu: ${task.title}`}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}
      className="fixed inset-0 z-[60] overflow-y-auto lg:overflow-hidden grid lg:grid-cols-[1fr_minmax(24rem,30rem)]"
      style={{
        background: ui.isDark
          ? 'radial-gradient(60% 70% at 30% 40%, rgba(91,63,217,0.20), transparent 72%), #0D0F14'
          : 'radial-gradient(60% 70% at 30% 40%, rgba(91,63,217,0.10), transparent 72%), #F1EDEA',
      }}
    >
      <section className="flex flex-col px-6 py-6 sm:px-12 sm:py-9 min-h-[34rem]">
        <div className="flex items-center justify-between">
          <span className="text-[15px] font-semibold" style={{ color: ui.ts }}>Odak Modu</span>
          <button type="button" onClick={onExit} className={button} style={secondary}><X size={17} /> Çık</button>
        </div>

        <div className="my-auto text-center">
          <h1 ref={headingRef} tabIndex={-1} className="outline-none text-[clamp(1.6rem,3vw,2.4rem)] font-bold tracking-tight text-balance" style={{ color: ui.tp }}>
            {phase === 'work' ? task.title : 'Mola'}
          </h1>
          <p className="mt-2 text-[16px]" style={{ color: ui.ts }}>
            {phase === 'work' ? task.note : 'Ekrandan uzaklaş, biraz su iç.'}
          </p>

          <p role="timer" className="font-numeral mt-8 text-[clamp(5.5rem,14vw,11rem)] leading-none font-bold tabular-nums" style={{ color: ui.tp }}>{mmss(left)}</p>
          <div className="mt-8 mx-auto w-full max-w-md h-1.5 rounded-full overflow-hidden" style={{ background: ui.soft }}>
            <div className="h-full w-full origin-left rounded-full transition-transform duration-500 ease-linear" style={{ background: '#FF5A4D', transform: `scaleX(${1 - left / length})` }} />
          </div>
          <p className="mt-4 text-[15px] min-h-6" style={{ color: ui.ts }} aria-live="polite">
            {finished ? (phase === 'work' ? '25 dakika tamam. Mola ver ya da durağı bitir.' : 'Mola bitti.') : running ? '' : 'Duraklatıldı'}
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {finished ? (
              <button type="button" onClick={() => (phase === 'work' ? start('break', BREAK_MS) : start('work', WORK_MS))} className={button} style={secondary}>
                <Play size={17} /> {phase === 'work' ? '5 dakika mola' : 'Yeni 25 dakika'}
              </button>
            ) : (
              <>
                <button type="button" onClick={toggle} className={button} style={secondary}>
                  {running ? <Pause size={17} /> : <Play size={17} />} {running ? 'Duraklat' : 'Devam et'}
                </button>
                <button type="button" onClick={() => start(phase, length)} className={button} style={secondary}><RotateCcw size={16} /> Baştan başlat</button>
              </>
            )}
            <button type="button" onClick={complete} className={button + ' text-white'} style={{ background: '#5B3FD9' }}><Check size={18} /> {task.stepIndex === undefined ? 'Bitirdim' : 'Durağı tamamla'}</button>
          </div>
        </div>
      </section>

      <aside aria-label="OLTVAI" className="min-h-[32rem] lg:h-screen p-3 sm:p-5 lg:pl-0">
        <div className="h-full rounded-[28px] overflow-hidden" style={ui.glass}>
          <OltviaAiChatCard ui={ui} variant="panel" context={focusContext(task)} />
        </div>
      </aside>
    </motion.div>
  );
}
