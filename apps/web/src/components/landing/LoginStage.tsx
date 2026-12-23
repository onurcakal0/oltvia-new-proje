"use client";
import React from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { EASE, Logo } from './motion';

type Preview = {
  screen: string;
  promise: string;
  stats: { value: string; label: string }[];
  chart: { label: string; points: number[] };
  rows: { title: string; note: string; tag: string }[];
};

/** Her rolün kendi panelindeki ekranların küçük örneği. Sıra: öğrenci, öğretmen, veli, idare. */
const PREVIEWS: Preview[] = [
  {
    screen: 'Öğrenci Paneli', promise: 'Bugün ne çalışacağını bilerek başla.',
    stats: [{ value: '88', label: 'TYT neti' }, { value: '12', label: 'günlük seri' }, { value: '4/6', label: 'günlük rota' }],
    chart: { label: 'TYT net gelişimi', points: [54, 58, 63, 61, 70, 76, 82, 88] },
    rows: [
      { title: 'İleri Matematik: İntegral', note: '25 dk odak', tag: 'Sıradaki' },
      { title: 'Fizik: Elektrik ve Manyetizma', note: '40 dk', tag: 'Bugün' },
      { title: 'Paragraf Rutini', note: '20 soru', tag: 'Bitti' },
    ],
  },
  {
    screen: 'Öğretmen Paneli', promise: 'Desteğe ihtiyacı olan öğrenciyi ilk siz görün.',
    stats: [{ value: '64', label: 'sınıf ortalaması' }, { value: '%92', label: 'ödev teslimi' }, { value: '4', label: 'riskli öğrenci' }],
    chart: { label: '12-A matematik ortalaması', points: [52, 55, 54, 58, 60, 59, 62, 64] },
    rows: [
      { title: 'Türev kazanımı', note: '12-A', tag: 'Tekrar öneriliyor' },
      { title: 'Limit ve Süreklilik ödevi', note: '18 teslim', tag: 'Değerlendir' },
      { title: 'Etüt: İntegral', note: '15.30', tag: 'Bugün' },
    ],
  },
  {
    screen: 'Veli Paneli', promise: 'Çocuğunuzun gelişimini tahmin etmeyin, görün.',
    stats: [{ value: '%96', label: 'devam' }, { value: '88', label: 'son TYT neti' }, { value: '+6', label: 'net artışı' }],
    chart: { label: 'Son sekiz deneme', points: [54, 58, 63, 61, 70, 76, 82, 88] },
    rows: [
      { title: 'Matematik ödevi teslim edildi', note: 'Bugün', tag: 'Tamam' },
      { title: 'Rehberlik görüşmesi', note: 'Perşembe', tag: 'Planlandı' },
      { title: 'Deneme sonucu açıklandı', note: 'TYT', tag: 'İncele' },
    ],
  },
  {
    screen: 'Kurum Paneli', promise: 'Tüm şubeler, tek ekranda.',
    stats: [{ value: '24', label: 'şube' }, { value: '%94', label: 'devam' }, { value: '71', label: 'kurum ortalaması' }],
    chart: { label: 'Kurum net ortalaması', points: [58, 60, 61, 64, 65, 67, 70, 71] },
    rows: [
      { title: '12. sınıflar', note: '6 şube', tag: 'Hedefin üstünde' },
      { title: '11. sınıflar', note: '6 şube', tag: 'Hedefte' },
      { title: 'Lisans kullanımı', note: '1.180 öğrenci', tag: 'Etkin' },
    ],
  },
];

/** 0–100 arası puanları 400 × 96'lık alana çizer. */
function linePath(points: number[]) {
  const lo = Math.min(...points) - 4, hi = Math.max(...points) + 4;
  return points.map((p, i) => `${i ? 'L' : 'M'}${((i / (points.length - 1)) * 400).toFixed(1)} ${(96 - ((p - lo) / (hi - lo)) * 96).toFixed(1)}`).join(' ');
}

/** Giriş ekranının sol yarısı: seçilen rolün panelinden sade bir ürün önizlemesi. */
export default function LoginStage({ role }: { role: number }) {
  const p = PREVIEWS[role];
  const d = linePath(p.chart.points);
  return (
    <aside className="ls-stage relative isolate w-full lg:w-[52%] shrink-0 lg:sticky lg:top-0 lg:h-screen flex flex-col justify-between overflow-hidden px-6 py-6 sm:px-10 sm:py-8">
      <div className="flex items-center justify-between">
        <Link href="/" aria-label="OLTVIA, ana sayfa" className="flex items-center gap-3">
          <Logo size={36} />
          <span className="text-[1.35rem] font-black tracking-widest whitespace-nowrap">OLTVIΛ</span>
        </Link>
        <Link href="/" className="group inline-flex items-center gap-2 text-[15px] font-semibold py-2">
          <ArrowLeft size={18} className="transition-transform duration-200 group-hover:-translate-x-1" /> Ana Sayfaya Dön
        </Link>
      </div>

      <div className="hidden lg:block my-auto w-full max-w-[35rem] mx-auto">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={role}
            initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{ duration: 0.4, ease: EASE }}
          >
            <h2 className="text-[clamp(2rem,3vw,2.75rem)] leading-[1.12] font-bold tracking-tight text-balance">{p.promise}</h2>

            <figure className="lp-card mt-8 rounded-3xl p-6" aria-label={p.screen + ' örnek görünümü'}>
              <figcaption className="flex items-center justify-between text-sm font-semibold">
                <span>{p.screen}</span>
                <span className="text-[var(--muted)]">Örnek görünüm</span>
              </figcaption>

              <dl className="mt-5 grid grid-cols-3">
                {p.stats.map((s, i) => (
                  <div key={s.label} className={'flex flex-col-reverse ' + (i ? 'pl-5 border-l border-[var(--line)]' : '')}>
                    <dt className="text-sm text-[var(--muted)]">{s.label}</dt>
                    <dd className="font-numeral text-[2rem] leading-tight font-bold">{s.value}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-5 pt-5 border-t border-[var(--line)]">
                <p className="text-sm text-[var(--muted)]">{p.chart.label}</p>
                <motion.svg initial={{ clipPath: 'inset(-10% 100% -10% 0)' }} animate={{ clipPath: 'inset(-10% -2% -10% 0)' }} transition={{ duration: 0.9, ease: EASE }} viewBox="0 0 400 100" preserveAspectRatio="none" className="mt-3 w-full h-20 overflow-visible" fill="none" aria-hidden="true">
                  <path d={d + ' L400 100 L0 100 Z'} fill="var(--violet)" opacity="0.1" />
                  <path d={d} stroke="var(--violet)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
                </motion.svg>
              </div>

              <ul className="mt-4 divide-y divide-[var(--line)]">
                {p.rows.map((r) => (
                  <li key={r.title} className="flex items-center justify-between gap-4 py-3 text-[15px]">
                    <span className="min-w-0 truncate font-semibold">{r.title} <span className="ml-1.5 font-normal text-[var(--muted)] tabular-nums">{r.note}</span></span>
                    <span className="shrink-0 text-sm font-semibold text-[var(--violet-t)]">{r.tag}</span>
                  </li>
                ))}
              </ul>
            </figure>
          </motion.div>
        </AnimatePresence>
      </div>

      <p className="hidden lg:block text-sm text-[var(--muted)]">Beyond Learning. Beyond What You Know.</p>
    </aside>
  );
}
