"use client";
import React from 'react';
import { motion } from 'framer-motion';

/** Seçili parçanın zemini kayarak yer değiştiren üçlü seçici. */
export default function Segmented({ id, options, value, onPick }: { id: string; options: string[]; value: string; onPick: (v: string) => void }) {
  return (
    <div className="grid sm:grid-cols-3 gap-1 p-1 rounded-2xl bg-[var(--tint)] border border-[var(--line)]">
      {options.map((o) => (
        <button key={o} type="button" aria-pressed={value === o} onClick={() => onPick(o)} className="relative py-3 px-2 rounded-xl text-[15px] font-semibold whitespace-nowrap transition-colors duration-200" style={{ color: value === o ? '#fff' : 'var(--ink)' }}>
          {value === o && <motion.span layoutId={'segment-' + id} className="absolute inset-0 rounded-xl bg-[#415A77]" transition={{ type: 'spring', duration: 0.45, bounce: 0.15 }} />}
          <span className="relative">{o}</span>
        </button>
      ))}
    </div>
  );
}
