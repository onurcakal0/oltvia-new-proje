"use client";
import React, { useRef } from 'react';
import { motion, useScroll, useTransform, type MotionValue } from 'framer-motion';

export const EASE = [0.23, 1, 0.32, 1] as const;

export type Seg = { t: string; c?: string };

/** Kelimeleri maskeden yükselen başlık. */
export function Rise({ parts, className = 'lp-h2', as = 'h2' }: { parts: Seg[]; className?: string; as?: 'h2' | 'h3' }) {
  const Tag = as === 'h3' ? motion.h3 : motion.h2;
  const words = parts.flatMap((p) => p.t.split(' ').filter(Boolean).map((w) => ({ w, c: p.c })));
  return (
    <Tag className={className} initial="off" whileInView="on" viewport={{ once: true, amount: 0.4 }} transition={{ staggerChildren: 0.05 }}>
      {words.map(({ w, c }, i) => (
        <React.Fragment key={i}>
          <span className="inline-block overflow-hidden align-bottom pb-[0.18em] -mb-[0.18em] pt-[0.12em] -mt-[0.12em]">
            <motion.span
              className="inline-block"
              style={{ color: c }}
              variants={{ off: { y: '120%', rotate: 5 }, on: { y: 0, rotate: 0, transition: { duration: 0.9, ease: EASE } } }}
            >
              {w}
            </motion.span>
          </span>{' '}
        </React.Fragment>
      ))}
    </Tag>
  );
}

export function FadeUp({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.8, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

function LitWord({ p, range, children }: { p: MotionValue<number>; range: [number, number]; children: string }) {
  const opacity = useTransform(p, range, [0.22, 1]);
  return <motion.span style={{ opacity }}>{children} </motion.span>;
}

/** Kaydırdıkça kelime kelime aydınlanan metin. */
export function LitText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.5'] });
  const words = text.split(' ');
  return (
    <p ref={ref} className={className}>
      {words.map((w, i) => (
        <LitWord key={i} p={scrollYProgress} range={[i / words.length, Math.min(1, (i + 3) / words.length)]}>{w}</LitWord>
      ))}
    </p>
  );
}

export function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" aria-hidden="true" className="shrink-0">
      <path d="M 78 28 A 36 36 0 1 0 78 72" stroke="var(--ink)" strokeWidth="16" />
      <circle cx="78" cy="28" r="8" fill="var(--violet)" />
      <circle cx="78" cy="72" r="8" fill="var(--c-sand)" />
      <circle cx="45" cy="40" r="10" fill="var(--ink)" />
      <path d="M 25 68 A 20 20 0 0 1 65 68 Z" fill="var(--ink)" />
    </svg>
  );
}
