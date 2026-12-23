"use client";
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion, useTime, useTransform } from 'framer-motion';
import { EASE, Logo } from './motion';

const QUESTION = "Hocam, L'Hopital kuralını kullanmadan sin(x)/x'in 0'daki limitinin 1 olduğunu geometrik olarak nasıl ispatlarız?";
const ANSWER: { t: string; b?: boolean }[] = [
  { t: 'Harika bir soru! L\'Hopital bazen ezbere kaçabilir. Birim çember üzerinde çok küçük bir' },
  { t: 'x açısı', b: true }, { t: 'çizdiğini hayal et. Sence bu açının gördüğü' }, { t: 'yay uzunluğu (x)', b: true },
  { t: 'ile üçgenin yüksekliği' }, { t: '(sin x)', b: true }, { t: 'birbirine nasıl yaklaşır?' },
];

/** Açı küçüldükçe yay (x) ile yüksekliğin (sin x) birbirine yaklaşmasını gösterir. */
function UnitCircle() {
  const t = useTime();
  const a = useTransform(t, (ms) => 0.62 + 0.46 * Math.cos(ms / 1700));
  const X = (v: number) => 14 + 120 * Math.cos(v), Y = (v: number) => 128 - 120 * Math.sin(v);
  const ray = useTransform(a, (v) => `M14 128 L${X(v)} ${Y(v)}`);
  const arc = useTransform(a, (v) => `M134 128 A120 120 0 0 0 ${X(v)} ${Y(v)}`);
  const sin = useTransform(a, (v) => `M${X(v)} 128 L${X(v)} ${Y(v)}`);
  return (
    <svg viewBox="0 0 150 140" className="w-36 sm:w-40 shrink-0 mx-auto" role="img" aria-label="Açı küçüldükçe yay uzunluğu x ile yükseklik sin x birbirine yaklaşır" fill="none" strokeLinecap="round">
      <path d="M14 128 H142 M14 128 V6" stroke="var(--line)" strokeWidth="2" />
      <path d="M134 128 A120 120 0 0 0 14 8" stroke="var(--line)" strokeWidth="2" />
      <motion.path d={ray} stroke="var(--ink)" strokeWidth="2.5" />
      <motion.path d={arc} stroke="var(--violet)" strokeWidth="5" />
      <motion.path d={sin} stroke="var(--c-sand)" strokeWidth="5" />
    </svg>
  );
}

/** Soru, düşünme ve cevap döngüsü; cevabın yanında canlı birim çember çizilir. */
export default function SocraticChat() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const reduce = useReducedMotion();
  const [stage, setStage] = useState(0); // 0 boş, 1 soru, 2 yazıyor, 3 cevap
  useEffect(() => {
    if (reduce) { setStage(3); return; }
    if (!inView) return;
    const wait = [500, 1500, 1700, 9500][stage];
    const id = setTimeout(() => setStage((s) => (s + 1) % 4), wait);
    return () => clearTimeout(id);
  }, [stage, inView, reduce]);
  const words = useMemo(() => ANSWER.flatMap((s) => s.t.split(' ').map((w) => ({ w, b: s.b }))), []);

  return (
    <div ref={ref} className="lp-beam lp-card rounded-3xl p-5 sm:p-7">
      <div className="flex items-center gap-4 pb-5 border-b border-[var(--line)]">
        <Logo size={36} />
        <div>
          <span className="block font-serif text-2xl font-bold">Oltvia Zeka</span>
          <span className="block text-[15px] font-semibold text-[var(--violet-t)]">12. Sınıf İleri Matematik - Limit</span>
        </div>
      </div>
      <div className="pt-6 space-y-4">
        <motion.p
          initial={false}
          animate={{ opacity: stage >= 1 ? 1 : 0, y: stage >= 1 ? 0 : 24, scale: stage >= 1 ? 1 : 0.96 }}
          transition={{ duration: 0.5, ease: EASE }}
          className="ml-auto w-[92%] origin-bottom-right rounded-3xl rounded-tr-md p-4 sm:p-5 bg-[var(--tint)] border border-[var(--line)] font-medium leading-relaxed"
        >
          {QUESTION}
        </motion.p>
        <div className="relative">
          <motion.div initial={false} animate={{ opacity: stage === 2 ? 1 : 0 }} transition={{ duration: 0.2 }} className="absolute top-0 left-0 flex gap-2 rounded-full px-5 py-4 bg-[var(--card)] border border-[var(--line)]" aria-hidden="true">
            {[0, 0.2, 0.4].map((d) => <i key={d} className="lp-dot w-2.5 h-2.5 rounded-full bg-[var(--violet)]" style={{ animationDelay: d + 's' }} />)}
          </motion.div>
          <motion.div initial={false} animate={{ opacity: stage === 3 ? 1 : 0, y: stage === 3 ? 0 : 16 }} transition={{ duration: 0.4, ease: EASE }} className="lp-answer rounded-3xl rounded-tl-md p-4 sm:p-5 border flex flex-col sm:flex-row gap-5 sm:items-center">
            <p className="font-medium leading-relaxed">
              {words.map(({ w, b }, i) => (
                <motion.span key={i} initial={false} animate={{ opacity: stage === 3 ? 1 : 0 }} transition={{ duration: 0.25, delay: stage === 3 && !reduce ? 0.1 + i * 0.06 : 0 }} className={b ? 'font-bold text-[var(--violet-t)]' : ''}>{w} </motion.span>
              ))}
            </p>
            <div className="shrink-0 text-center text-[13px] font-semibold">
              <UnitCircle />
              <p className="mt-1 flex justify-center gap-4"><span className="text-[var(--violet-t)]">yay x</span><span className="text-[var(--coral-t)]">sin x</span></p>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
