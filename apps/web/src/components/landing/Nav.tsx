"use client";
import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useScroll } from 'framer-motion';
import { ArrowRight, Building2, Network, Rocket, Shield } from 'lucide-react';
import { EASE, Logo } from './motion';

export const NAV = [
  { id: 'home', label: 'Ana Sayfa' },
  { id: 'girisler', label: 'Portallar' },
  { id: 'ozellikler', label: 'Özellikler' },
  { id: 'misyonumuz', label: 'Misyonumuz' },
  { id: 'sss', label: 'S.S.S' },
  { id: 'iletisim', label: 'İletişim' },
];

export const PORTALS = [
  { title: 'Öğrenci', role: 'ogrenci', icon: Rocket },
  { title: 'Öğretmen', role: 'ogretmen', icon: Network },
  { title: 'Veli', role: 'veli', icon: Shield },
  { title: 'Okul İdaresi', role: 'kurumsal', icon: Building2 },
];

export function goTo(id: string) {
  if (id === 'home') window.scrollTo({ top: 0, behavior: 'smooth' });
  else document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
}

export default function Nav({ dark, onToggleTheme }: { dark: boolean; onToggleTheme: (e: React.MouseEvent) => void }) {
  const [active, setActive] = useState('home');
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const root = useRef<HTMLElement>(null);
  const lock = useRef(0);
  const { scrollYProgress } = useScroll();

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      setSolid(window.scrollY > 24);
      if (Date.now() < lock.current) return;
      let cur = 'home';
      for (const { id } of NAV.slice(1)) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 260) cur = id;
      }
      setActive(cur);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
  }, []);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    const down = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener('keydown', key);
    window.addEventListener('pointerdown', down);
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('pointerdown', down); };
  }, [open]);

  const pick = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    lock.current = Date.now() + 1000;
    setActive(id);
    setOpen(false);
    goTo(id);
  };

  const card = (i: number) => ({
    initial: { opacity: 0, y: -18, scale: 0.96 },
    animate: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.4, ease: EASE, delay: i * 0.05 } },
    exit: { opacity: 0, y: -10, scale: 0.98, transition: { duration: 0.16 } },
  });

  return (
    <header ref={root} className="fixed top-3 sm:top-4 inset-x-0 z-50 px-3 sm:px-6">
      <div className="lp-bar relative max-w-7xl mx-auto h-16 rounded-full pl-5 pr-2.5 flex lg:grid lg:grid-cols-[1fr_auto_1fr] items-center justify-between gap-3" data-solid={solid}>
        {/* Sayfada ne kadar ilerlendiğini gösteren ince çizgi */}
        <span className="absolute inset-x-9 bottom-0 h-[2px] rounded-full overflow-hidden" aria-hidden="true">
          <motion.span className="block h-full origin-left bg-gradient-to-r from-[#B79A66] to-[#758EA7]" style={{ scaleX: scrollYProgress }} />
        </span>
        <Link href="/" onClick={pick('home')} aria-label="OLTVIA, Ana Sayfa" className="flex items-center gap-3 lg:justify-self-start">
          <Logo size={32} />
          <span className="font-sans text-xl font-black tracking-widest whitespace-nowrap">OLTVIΛ</span>
        </Link>

        {/* Ana Sayfa bağlantısı geniş ekranda logodur. */}
        <nav aria-label="Bölümler" className="hidden lg:flex items-center gap-1">
          {NAV.slice(1).map((n) => {
            const on = active === n.id;
            return (
              <a
                key={n.id}
                href={'#' + n.id}
                onClick={pick(n.id)}
                aria-current={on ? 'location' : undefined}
                className={'relative px-4 py-2 rounded-full text-[15px] font-semibold whitespace-nowrap transition-colors duration-200 hover:text-[var(--ink)] ' + (on ? 'text-[var(--ink)]' : 'text-[var(--muted)]')}
              >
                {on && <motion.span layoutId="nav-pill" className="lp-pill absolute inset-0 rounded-full" transition={{ type: 'spring', duration: 0.5, bounce: 0.15 }} />}
                <span className="relative">{n.label}</span>
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-1 sm:gap-3 lg:justify-self-end">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={dark ? 'Aydınlık Moda Geç (Güneş)' : 'Karanlık Moda Geç (Güneş Tutulması)'}
            title={dark ? 'Aydınlık Moda Geç' : 'Karanlık Moda Geç (Tutulma)'}
            className="relative w-11 h-11 rounded-full grid place-items-center overflow-hidden shrink-0 active:scale-95 transition-transform"
          >
            <span className={'absolute inset-0 transition-all duration-500 ' + (dark ? 'opacity-0 scale-50' : 'opacity-100 rotate-45')}>
              {[0, 45, 90, 135, 180, 225, 270, 315].map((d) => (
                <span key={d} className="absolute top-1/2 left-1/2 w-[3px] h-2 -ml-[1.5px] -mt-1 rounded-full bg-amber-500" style={{ transform: `rotate(${d}deg) translateY(-15px)` }} />
              ))}
            </span>
            <span className={'w-5 h-5 rounded-full bg-gradient-to-tr ' + (dark ? 'from-[#B79A66] to-[#758EA7] shadow-[0_0_16px_rgba(183,154,102,0.9)]' : 'from-amber-400 to-orange-500')} />
            <span className={'absolute w-5 h-5 rounded-full bg-[#0D1B2A] transition-all duration-500 ' + (dark ? 'translate-x-[3px] -translate-y-[2px]' : 'translate-x-9 opacity-0')} />
          </button>
          <Link href="/giris?rol=ogrenci" className="lp-btn max-sm:!hidden h-11 px-6 text-base">Giriş Yap</Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={open ? 'Kapat' : 'Menü'}
            className="lg:hidden w-12 h-12 -mr-2 grid place-items-center active:scale-95 transition-transform"
          >
            <span className="relative w-7 h-3" aria-hidden="true">
              <i className={'absolute inset-x-0 top-0 h-[2.5px] rounded-full bg-[var(--ink)] transition-transform duration-300 ' + (open ? 'translate-y-[5px] rotate-45' : '')} />
              <i className={'absolute inset-x-0 bottom-0 h-[2.5px] rounded-full bg-[var(--ink)] transition-transform duration-300 ' + (open ? '-translate-y-[5px] -rotate-45' : '')} />
            </span>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <div id="site-menu" className="lg:hidden absolute right-4 sm:right-8 top-[4.75rem] w-[min(27rem,calc(100vw-2rem))] max-h-[calc(100svh-6.5rem)] overflow-y-auto flex flex-col gap-2">
            <motion.nav {...card(0)} aria-label="Menü" className="lp-card rounded-3xl p-3">
              {NAV.map((n) => (
                <a key={n.id} href={'#' + (n.id === 'home' ? '' : n.id)} onClick={pick(n.id)} className="group flex items-center justify-between px-4 py-2.5 rounded-2xl text-xl leading-tight font-bold tracking-tight hover:bg-[var(--tint)] transition-colors">
                  <span className="transition-transform duration-300 group-hover:translate-x-2">{n.label}</span>
                  <span className="w-2.5 h-2.5 rounded-full bg-[var(--coral)] transition-transform" style={{ transform: active === n.id ? 'scale(1)' : 'scale(0)' }} />
                </a>
              ))}
            </motion.nav>
            <motion.div {...card(1)} className="lp-card rounded-3xl p-3 grid grid-cols-2 gap-2">
              {PORTALS.map((p) => (
                <Link key={p.role} href={'/giris?rol=' + p.role} className="flex items-center gap-3 p-3.5 rounded-2xl bg-[var(--tint)] font-bold text-[1.0625rem]">
                  <p.icon size={22} className="lp-ico shrink-0" /> {p.title}
                </Link>
              ))}
            </motion.div>
            <motion.div {...card(2)}>
              <Link href="/giris?rol=ogrenci" className="lp-btn w-full !rounded-3xl !justify-between px-7 py-5 text-xl">Giriş Yap <ArrowRight /></Link>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </header>
  );
}
