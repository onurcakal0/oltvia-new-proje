"use client";
import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, useInView, useMotionValue, useReducedMotion, useTransform, type MotionValue } from 'framer-motion';
import { Activity, Brain, CheckCircle2, Flame, Pause, Play, Target } from 'lucide-react';
import { EASE, Logo } from './motion';

const MODULES = [
  { step: '01', title: 'Bireysel Veri Analizi', badge: 'Bilişsel Telemetri', color: '#758EA7', text: 'var(--violet-t)', icon: Activity, metric: '50+ Bilişsel Parametre',
    detail: 'Öğrencinin anlık anlama hızı, bilişsel eğrisi ve soru çözme paternlerini mikro düzeyde analiz ederek benzersiz bir zihinsel profil oluşturur.' },
  { step: '02', title: 'Akıllı Müfredat', badge: 'Dinamik Sokratik AI', color: 'var(--sand-ink)', text: 'var(--coral-t)', icon: Brain, metric: 'Kişiye Özel Rota',
    detail: 'Ezberci kalıpları yıkar; eksik kazanımlara göre adapte olan, doğrudan cevap yerine doğru sorularla kavratan Sokratik bir içerik hattı sunar.' },
  { step: '03', title: 'Disiplin Takibi', badge: 'Oyunlaştırılmış Rutin', color: 'var(--ochre-ink)', text: 'var(--amber-t)', icon: Flame, metric: '%100 Odak ve Süreklilik',
    detail: 'Öğrenme motivasyonunu anlık heveslere bırakmaz; streak sayaçları, odak kilitleri ve ritim analizleriyle kırılmaz bir çalışma disiplini inşa eder.' },
  { step: '04', title: 'Hedef Odaklı Çıktı', badge: 'Sıfır Sapma ile Sonuç', color: 'var(--sage-ink)', text: 'var(--emerald-t)', icon: Target, metric: 'Maksimum Net & Derece',
    detail: 'Bireysel hedefleri ve sınav netlerini tesadüflere değil; baştan sona veriyle beslenen 360° ekosistemin kaçınılmaz ve ölçülebilir zaferine dönüştürür.' },
];
const HOLD = 5000;
const R = 38; // yörünge yarıçapı, sahnenin yüzdesi

function Node({ i, rot, active, onPick }: { i: number; rot: MotionValue<number>; active: boolean; onPick: () => void }) {
  const m = MODULES[i];
  const rad = (r: number) => ((r + i * 90) * Math.PI) / 180;
  const left = useTransform(rot, (r) => 50 + Math.cos(rad(r)) * R + '%');
  const top = useTransform(rot, (r) => 50 + Math.sin(rad(r)) * R + '%');
  return (
    <motion.button
      type="button"
      onClick={onPick}
      aria-pressed={active}
      className="absolute w-0 h-0 grid place-items-center z-20"
      style={{ left, top }}
    >
      <span className="absolute flex flex-col items-center gap-2 w-max">
        <motion.span
          className="grid place-items-center rounded-full border-[1.5px]"
          animate={{ width: active ? 92 : 64, height: active ? 92 : 64, backgroundColor: 'var(--card)', borderColor: active ? m.color : 'rgba(117,142,167,0.22)', color: active ? m.text : 'var(--muted)', boxShadow: active ? `0 12px 40px -10px ${m.color}` : `0 0 0px 0px ${m.color}` }}
          transition={{ type: 'spring', duration: 0.7, bounce: 0.25 }}
        >
          <m.icon className={'lp-line ' + (active ? 'w-9 h-9' : 'w-7 h-7')} />
        </motion.span>
        <span className="hidden sm:block text-[15px] font-semibold px-3 py-1 rounded-full bg-[var(--card)] border border-[var(--line)]">{m.title}</span>
      </span>
    </motion.button>
  );
}

/** Logo etrafında adım adım dönen, her durakta bir özelliği tanıtan çark. */
export default function Flywheel() {
  const stage = useRef<HTMLDivElement>(null);
  const inView = useInView(stage, { amount: 0.35 });
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0); // sürekli artar; çark hep aynı yöne döner
  const [paused, setPaused] = useState(false);
  const [dock, setDock] = useState(0); // seçilen simgenin duracağı açı: masaüstünde sağ, mobilde alt
  const rot = useMotionValue(0);
  const bar = useMotionValue(0);
  const width = useTransform(bar, (v) => v * 100 + '%');
  const idx = ((step % 4) + 4) % 4;
  const m = MODULES[idx];
  const running = inView && !paused && !reduce;

  useEffect(() => {
    const q = window.matchMedia('(min-width: 1024px)');
    const f = () => setDock(q.matches ? 0 : 90);
    f();
    q.addEventListener('change', f);
    return () => q.removeEventListener('change', f);
  }, []);

  useEffect(() => {
    const c = animate(rot, dock - step * 90, reduce ? { duration: 0 } : { type: 'spring', stiffness: 38, damping: 11, mass: 1 });
    return () => c.stop();
  }, [step, dock, rot, reduce]);

  useEffect(() => { bar.set(0); }, [step, bar]);
  useEffect(() => {
    if (!running) return;
    const c = animate(bar, 1, { duration: ((1 - bar.get()) * HOLD) / 1000, ease: 'linear', onComplete: () => setStep((s) => s + 1) });
    return () => c.stop();
  }, [running, step, bar]);

  const pick = (i: number) => setStep((s) => { const d = (((i - s) % 4) + 4) % 4; return s + (d === 3 ? -1 : d); });

  return (
    <div
      ref={stage}
      className="lp-card relative overflow-hidden rounded-[2rem] grid lg:grid-cols-[1.15fr_1fr] items-center gap-4 lg:gap-0 p-5 sm:p-10"
    >
      <motion.div aria-hidden="true" className="absolute inset-0 opacity-[0.12]" animate={{ background: `radial-gradient(60% 90% at 32% 50%, ${m.color}, color-mix(in srgb, ${m.color} 0%, transparent))` }} transition={{ duration: 0.9 }} />

      <div className="relative w-full max-w-[34rem] mx-auto aspect-square">
        <svg viewBox="0 0 400 400" className="absolute inset-0 w-full h-full overflow-visible" aria-hidden="true">
          <circle cx="200" cy="200" r="152" fill="none" stroke="var(--line)" strokeWidth="2" />
          <circle cx="200" cy="200" r="104" fill="none" stroke="var(--line)" strokeWidth="1.5" strokeDasharray="2 9" strokeLinecap="round" />
          <g className="lp-comet" style={{ transformOrigin: '200px 200px' }}>
            {Array.from({ length: 22 }, (_, k) => (
              <circle key={k} cx="200" cy="200" r="152" fill="none" stroke={k > 11 ? 'var(--c-sand)' : '#758EA7'} strokeWidth={1 + k * 0.17} strokeOpacity={k / 22} strokeDasharray={`${955 / 100} ${955 - 955 / 100}`} transform={`rotate(${k * 3.6} 200 200)`} />
            ))}
          </g>
          <motion.line
            key={step + '-' + dock}
            x1={dock ? 200 : 262} y1={dock ? 262 : 200} x2={dock ? 200 : 322} y2={dock ? 322 : 200}
            stroke={m.color} strokeWidth="4" strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ delay: 0.55, duration: 0.5, ease: EASE }}
          />
        </svg>

        <motion.div
          className="absolute left-1/2 top-1/2 -ml-[17%] -mt-[17%] w-[34%] h-[34%] rounded-[28%] grid place-items-center border border-[var(--line)] bg-[var(--card)]"
          animate={{ boxShadow: `0 24px 70px -24px ${m.color}, inset 0 1px 0 rgba(255,255,255,0.35)` }}
          transition={{ duration: 0.8 }}
        >
          <motion.div key={step} initial={{ scale: 0.88 }} animate={{ scale: 1 }} transition={{ type: 'spring', duration: 0.8, bounce: 0.4 }} className="w-[62%] [&>svg]:w-full [&>svg]:h-auto"><Logo size={120} /></motion.div>
        </motion.div>

        {MODULES.map((_, i) => <Node key={i} i={i} rot={rot} active={i === idx} onPick={() => pick(i)} />)}
      </div>

      <div className="relative lg:pl-12">
        <div className="min-h-[23rem] sm:min-h-[21rem] flex flex-col justify-center" aria-live={paused ? 'polite' : 'off'}>
          <AnimatePresence mode="wait">
            <motion.div key={idx} initial="off" animate="on" exit="out" transition={{ staggerChildren: 0.06 }}>
              {[
                <p key="b" className="text-lg font-bold flex items-center gap-3" style={{ color: m.text }}><span>{m.step}</span><span className="w-8 h-[3px] rounded-full" style={{ background: m.color }} />{m.badge}</p>,
                <h3 key="t" className="mt-4 text-4xl md:text-5xl leading-[1.05] font-bold tracking-tight">{m.title}</h3>,
                <p key="d" className="lp-lead mt-5">{m.detail}</p>,
                <p key="m" className="mt-6 inline-flex items-center gap-3 text-xl font-bold"><CheckCircle2 size={26} style={{ color: m.text }} />{m.metric}</p>,
              ].map((el, k) => (
                <motion.div key={k} variants={{ off: { opacity: 0, y: 26, filter: 'blur(8px)' }, on: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.55, ease: EASE } }, out: { opacity: 0, y: -12, transition: { duration: 0.16 } } }}>{el}</motion.div>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="mt-6 flex items-center gap-3">
          <div className="flex items-center gap-1 h-14 px-4 rounded-full bg-[var(--tint)] border border-[var(--line)]">
            {MODULES.map((x, i) => (
              <button key={i} type="button" aria-label={x.title} onClick={() => pick(i)} className="h-full px-1.5 grid place-items-center">
                <motion.span className="block h-2.5 rounded-full overflow-hidden bg-[var(--muted)]/40" style={{ backgroundColor: 'color-mix(in srgb, var(--muted) 40%, transparent)' }} animate={{ width: i === idx ? 56 : 10 }} transition={{ duration: 0.4, ease: EASE }}>
                  {i === idx && <motion.span className="block h-full rounded-full" style={{ width, background: m.color }} />}
                </motion.span>
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setPaused((v) => !v)} aria-label={paused ? 'Oynat' : 'Duraklat'} className="w-14 h-14 rounded-full bg-[var(--tint)] border border-[var(--line)] grid place-items-center active:scale-95 transition-transform">
            {paused ? <Play size={20} fill="currentColor" /> : <Pause size={20} fill="currentColor" />}
          </button>
        </div>
      </div>
    </div>
  );
}
