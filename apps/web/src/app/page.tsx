"use client";
import './landing.css';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowRight, Brain, Building2, Check, ChevronDown, ChevronRight, FileText, Flame,
  Gamepad2, LineChart, Lock, Mail, MapPin, Phone, Shield, Target, Trophy,
} from 'lucide-react';
import Nav, { PORTALS, goTo } from '../components/landing/Nav';
import SocraticChat from '../components/landing/SocraticChat';
import Flywheel from '../components/landing/Flywheel';
import Faq from '../components/landing/Faq';
import Segmented from '../components/landing/Segmented';

// Animated Traveling Border Light Beam Component
function BorderBeam({ 
  theme, 
  duration = '16s', 
  delay = '0s', 
  className = '', 
  glowColor = 'coral' 
}: { 
  theme: string; 
  duration?: string; 
  delay?: string; 
  className?: string;
  glowColor?: 'coral' | 'amber' | 'purple' | 'emerald';
}) {
  const isDark = theme === 'dark';
  
  // Smoothly tapered gradient with NO sharp cutoff at 360°/0°, preventing any harsh radial shadow lines
  const getGradient = () => {
    if (glowColor === 'amber') {
      return isDark
        ? 'conic-gradient(from 0deg, transparent 0deg, transparent 260deg, rgba(245,158,11,0.05) 280deg, rgba(245,158,11,0.35) 315deg, rgba(255,90,77,0.85) 340deg, #ffffff 352deg, rgba(255,255,255,0.7) 357deg, transparent 360deg)'
        : 'conic-gradient(from 0deg, transparent 0deg, transparent 260deg, rgba(245,158,11,0.05) 280deg, rgba(245,158,11,0.3) 315deg, rgba(255,90,77,0.7) 340deg, #F59E0B 352deg, rgba(245,158,11,0.6) 357deg, transparent 360deg)';
    }
    if (glowColor === 'purple') {
      return isDark
        ? 'conic-gradient(from 0deg, transparent 0deg, transparent 260deg, rgba(91,63,217,0.05) 280deg, rgba(91,63,217,0.35) 315deg, rgba(139,92,246,0.85) 340deg, #ffffff 352deg, rgba(255,255,255,0.7) 357deg, transparent 360deg)'
        : 'conic-gradient(from 0deg, transparent 0deg, transparent 260deg, rgba(91,63,217,0.05) 280deg, rgba(91,63,217,0.3) 315deg, rgba(139,92,246,0.7) 340deg, #5B3FD9 352deg, rgba(91,63,217,0.6) 357deg, transparent 360deg)';
    }
    return isDark
      ? 'conic-gradient(from 0deg, transparent 0deg, transparent 260deg, rgba(139,92,246,0.05) 280deg, rgba(139,92,246,0.35) 315deg, rgba(255,90,77,0.85) 340deg, #ffffff 352deg, rgba(255,255,255,0.7) 357deg, transparent 360deg)'
      : 'conic-gradient(from 0deg, transparent 0deg, transparent 260deg, rgba(91,63,217,0.05) 280deg, rgba(91,63,217,0.3) 315deg, rgba(255,90,77,0.7) 340deg, #5B3FD9 352deg, rgba(91,63,217,0.6) 357deg, transparent 360deg)';
  };

  const getFilter = () => {
    if (glowColor === 'amber') {
      return isDark ? 'drop-shadow(0 0 6px rgba(245,158,11,0.5))' : 'drop-shadow(0 0 4px rgba(245,158,11,0.3))';
    }
    if (glowColor === 'purple') {
      return isDark ? 'drop-shadow(0 0 6px rgba(139,92,246,0.5))' : 'drop-shadow(0 0 4px rgba(91,63,217,0.3))';
    }
    return isDark ? 'drop-shadow(0 0 6px rgba(255,90,77,0.5))' : 'drop-shadow(0 0 4px rgba(91,63,217,0.3))';
  };

  return (
    <div 
      className="pointer-events-none absolute inset-0 rounded-[inherit] p-[1.5px] overflow-hidden z-0"
      style={{
        maskImage: 'linear-gradient(#fff 0 0), linear-gradient(#fff 0 0)',
        maskClip: 'content-box, border-box',
        maskComposite: 'exclude',
        WebkitMaskImage: 'linear-gradient(#fff 0 0), linear-gradient(#fff 0 0)',
        WebkitMaskClip: 'content-box, border-box',
        WebkitMaskComposite: 'xor',
      }}
    >
      <div 
        className={"absolute -inset-[150%] animate-border-beam opacity-90 group-hover:opacity-100 transition-opacity duration-500 " + className}
        style={{
          animationDuration: duration,
          animationDelay: delay,
          background: getGradient(),
          willChange: 'transform',
        }}
      />
    </div>
  );
}

export default function OltivaLandingPage() {
  const [theme, setTheme] = useState<'dark' | 'light'>('light');
  const [contactSubmitted, setContactSubmitted] = useState(false);
  const [contactForm, setContactForm] = useState({ 
    institution: '', 
    name: '', 
    email: '', 
    phone: '', 
    institutionType: 'Özel Okul', 
    capacity: '500 - 1500 Öğrenci', 
    message: '' 
  });
  const [legalTab, setLegalTab] = useState<'terms' | 'conditions' | 'privacy'>('terms');
  useEffect(() => {
    // Kayıtlı tercih yoksa site açık temada açılır (kurumsal ziyaretçinin ilk izlenimi).
    const next = localStorage.getItem('oltvia-theme') === 'dark' ? 'dark' : 'light';
    setTheme(next);
    // Doğru temanın sınıfları çizildikten sonra sayfayı göster.
    requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove('theme-pending')));
    document.documentElement.classList.toggle('dark', next === 'dark');
    document.documentElement.classList.toggle('light', next === 'light');
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    localStorage.setItem('oltvia-theme', nextTheme);
    document.documentElement.classList.toggle('dark', nextTheme === 'dark');
    document.documentElement.classList.toggle('light', nextTheme === 'light');
  };

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.setAttribute('data-revealed', 'true');
          entry.target.classList.add('revealed');
          observer.unobserve(entry.target);
        }
      });
    }, { 
      threshold: 0.01, 
      rootMargin: '60px 0px 60px 0px' 
    });

    // Açılışta görünür olanları hemen aç, geri kalanını observer'a devret.
    // Bu yalnızca BİR kez çalışır; eskiden aynı iş her scroll olayında
    // tekrarlanıyordu (querySelectorAll + her elemanda getBoundingClientRect),
    // yani observer'ın zaten yaptığı işi tekrar ederek her karede gereksiz
    // layout hesabı tetikliyordu. Açılma animasyonu aynen korunur.
    document.querySelectorAll('.reveal-on-scroll').forEach((el) => {
      if (el.getAttribute('data-revealed') === 'true') {
        el.classList.add('revealed');
        return;
      }
      if (el.getBoundingClientRect().top < window.innerHeight + 80) {
        el.setAttribute('data-revealed', 'true');
        el.classList.add('revealed');
      } else {
        observer.observe(el);
      }
    });

    return () => observer.disconnect();
  }, []);

  return (
    <div className={"lp min-h-screen selection:bg-[#FF5A4D]/30 overflow-x-hidden transition-colors duration-300 " + (theme === 'dark' ? "bg-[#080411] text-[#E2E8F0]" : "bg-white text-[#1A1D24]")}>

      {/* Arka plan: derin minimalist ışıklandırma ve kenardan ortaya süzülen geometrik çizgiler */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
        {theme === 'dark' ? (
          <>
            {/* 1. Atmosferik Işıklandırma (GPU-dostu saf radial-gradient — kenarsız, yumuşak geçiş) */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                backgroundImage: [
                  'radial-gradient(62vw 62vw at 12% 96%, rgba(139,92,246,0.28) 0%, rgba(91,63,217,0.14) 38%, transparent 72%)',
                  'radial-gradient(58vw 58vw at 90% 8%, rgba(124,58,237,0.24) 0%, rgba(76,29,149,0.11) 42%, transparent 72%)',
                  'radial-gradient(46vw 40vw at 24% 40%, rgba(99,102,241,0.13) 0%, transparent 70%)',
                  'radial-gradient(36vw 36vw at 86% 56%, rgba(255,90,77,0.11) 0%, transparent 70%)',
                ].join(', '),
              }}
            />

            {/* Üst kenardan yumuşak kristal aydınlatma gradyanı */}
            <div className="absolute inset-x-0 top-0 h-[45vh]" style={{ background: 'linear-gradient(to bottom, rgba(255,255,255,0.03), transparent)' }} />

            {/* Köşeleri ve tabanı doğal olarak eriten sinematik vinyet */}
            <div 
              className="absolute inset-0 pointer-events-none" 
              style={{ background: 'radial-gradient(ellipse at center, transparent 40%, rgba(8,4,17,0.45) 85%, #080411 100%)' }} 
            />
          </>
        ) : (
          <>
            {/* Açık mod için uyarlanmış zemin ışıkları (GPU-dostu saf radial-gradient) */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                backgroundImage: [
                  'radial-gradient(56vw 56vw at 88% 8%, rgba(91,63,217,0.12) 0%, transparent 68%)',
                  'radial-gradient(52vw 52vw at 10% 96%, rgba(255,90,77,0.10) 0%, transparent 68%)',
                  'radial-gradient(24vw 24vw at 90% 45%, rgba(91,63,217,0.06) 0%, transparent 68%)',
                ].join(', '),
              }}
            />
            <div className="absolute inset-x-0 top-0 h-[40vh]" style={{ background: 'linear-gradient(to bottom, rgba(255,255,255,0.4), transparent)' }} />
          </>
        )}
      </div>

      <Nav dark={theme === 'dark'} onToggleTheme={toggleTheme} />

      <main className="relative z-10">
        
        {/* HERO SECTION - Always visible on initial screen */}
        <section className="min-h-screen max-w-7xl mx-auto px-6 py-6 text-center grid grid-rows-[minmax(5rem,1fr)_auto_minmax(11rem,1fr)] justify-items-center">
          
          {/* Üzerine gelince başlık bulanıklaşıp çekilir, tanıtım cümlesi arkasından çıkar */}
          <div className="lp-reveal row-start-2 w-full max-w-5xl cursor-default">
            <h1 className="w-full max-w-4xl px-2 select-none">
              <img src="/beyond-learning.svg" alt="Beyond Learning" className="w-full h-auto max-h-[140px] sm:max-h-[170px] object-contain pointer-events-none" />
              <span className="block text-sm md:text-base font-semibold uppercase tracking-[0.35em] text-[var(--muted)] mt-4">BEYOND WHAT YOU KNOW</span>
            </h1>
            <p className="max-w-5xl px-4 text-xl md:text-3xl lg:text-4xl leading-relaxed md:leading-relaxed lg:leading-relaxed font-serif tracking-wide text-[var(--ink)]">
              OLTVIA, yapay zeka gücüyle öğrencinin hızına, hislerine ve hedeflerine anında adapte olan yenilikçi bir ekosistemdir.
            </p>
          </div>
          {/* Düğme, başlık ile Keşfet arasındaki boşluğun tam ortasında durur */}
          <div className="row-start-3 flex flex-col items-center">
            <button type="button" onClick={() => goTo('iletisim')} className="lp-btn lp-btn-calm my-auto h-14 px-8 text-[17px]">Kurumsal Demo Al <ArrowRight size={19} /></button>
            <a
              href="#girisler"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById('girisler')?.scrollIntoView({ behavior: 'smooth' });
              }}
              aria-label="Aşağı kaydır"
              className="flex flex-col items-center gap-1.5 text-[13px] tracking-widest uppercase cursor-pointer"
            >
              <span className={theme === 'dark' ? "text-[#A59BB8]" : "text-gray-500"}>Keşfet</span>
              <ChevronDown className="w-4 h-4 animate-bounce text-[var(--coral-t)]" />
            </a>
          </div>

        </section>

        {/* 4 ENTRY PORTALS (Revealed upon scroll) */}
        <section id="girisler" className="scroll-mt-24 max-w-7xl mx-auto px-6 mb-40 relative reveal-on-scroll">
          <div id="portal-cards" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {PORTALS.map((portal, idx) => (
              <div 
                key={idx} 
                className={"lp-portal group relative rounded-[2rem] p-[1.5px] overflow-hidden transition-all duration-500 hover:-translate-y-2 " + (
                  theme === 'dark' ? "bg-white/[0.05]" : "bg-[#E3E6EB] shadow-sm"
                )} 
                style={{ '--c': '#8B6CFF' } as React.CSSProperties}
              >
                <BorderBeam theme={theme} duration="16s" delay={`-${idx * 4}s`} />
                <Link 
                  href={'/giris?rol=' + portal.role} 
                  className={"relative z-10 w-full h-full flex flex-col items-center justify-between p-8 sm:p-10 backdrop-blur-md rounded-[calc(2rem-1.5px)] text-center specular-top " + (theme === 'dark' ? "bg-[#130B24] border border-white/[0.08]" : "bg-white shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-[#E3E6EB]")}>
                  <div className="flex flex-col items-center">
                    <div className="lp-tile w-20 h-20 rounded-2xl mb-6">
                      <portal.icon size={36} className="lp-ico" />
                    </div>
                    <h3 className={"text-xl font-bold " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>{portal.title}</h3>
                  </div>

                  <div className="mt-8 flex items-center gap-1.5 text-base font-bold text-[var(--violet-t)]">
                    <span>Portala Giriş Yap</span>
                    <ChevronRight size={16} className="transform group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* FEATURE SHOWCASE */}
        <section id="ozellikler" className="scroll-mt-28 max-w-7xl mx-auto px-6 space-y-40 mb-40">
          
          {/* Feature 1 */}
          <div className="flex flex-col lg:flex-row items-center gap-20 reveal-on-scroll">
            <div className="flex-1 space-y-8">
              <div className="lp-tile lp-tone w-16 h-16 rounded-2xl mb-6" style={{ '--c': '#8B6CFF' } as React.CSSProperties}>
                <Brain size={30} className="lp-ico" />
              </div>
              <h2 className="text-4xl md:text-5xl font-black tracking-tight flex items-center flex-wrap gap-2">
                <span className={theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]"}>Sokratik</span>
                <span className={(theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]") + " flex items-center relative font-sans font-black tracking-wide"}>
                  OLTV
                  <span className="inline-flex items-center relative ml-[1px]">
                    <span className={(theme === 'dark' ? "animate-[swap-i-dark_8s_infinite]" : "animate-[swap-i-light_8s_infinite]") + " inline-block relative z-10"}>I</span>
                    <span className={(theme === 'dark' ? "animate-[swap-a-dark_8s_infinite]" : "animate-[swap-a-light_8s_infinite]") + " inline-block relative"}>Λ</span>
                  </span>
                </span>
              </h2>
              <p className={(theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C]") + " text-lg leading-relaxed font-medium"}>
                Klasik yapay zeka araçlarının aksine OLTVIA, ezberci cevaplar yerine öğrencinin bilişsel hızına göre şekillenen Sokratik diyaloglar kurarak kalıcı öğrenmeyi ve eleştirel düşünmeyi tetikler.
              </p>
            </div>
            
            <div className="flex-1 w-full">
              <SocraticChat />
            </div>
          </div>

          {/* Feature 2: Başarı Eğrisi */}
          <div className="flex flex-col lg:flex-row-reverse items-center gap-20 reveal-on-scroll">
            <div className="flex-1 space-y-8">
              <div className="lp-tile lp-tone w-16 h-16 rounded-2xl mb-6" style={{ '--c': '#FF5A4D' } as React.CSSProperties}>
                <LineChart size={30} className="lp-ico" />
              </div>
              <h2 className={"text-4xl md:text-5xl font-black tracking-tight " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>
                Sıfır Sapma ile <span className="text-[var(--coral-t)]">Hedef Rotası</span>
              </h2>
              <p className={(theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C]") + " text-lg leading-relaxed font-medium"}>
                Öğrencinin mevcut TYT-AYT netleri ile hayalindeki üniversitenin gerektirdiği net eğrisi arasındaki farkı milimetrik olarak analiz eder. Sistemin tek bir amacı vardır: Eksikleri anında tespit ederek bu iki eğriyi kusursuzca birleştirmek.
              </p>
            </div>
            
            <div className="flex-1 w-full flex items-center justify-center">
              <div className="relative w-full h-[400px] flex flex-col justify-center items-center group cursor-crosshair">
                <div className="absolute inset-0 -z-10 rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(139,108,255,0.14) 0%, transparent 68%)' }} />
                
                {/* Header */}
                <div className="absolute top-0 left-4 right-4 flex items-center z-20 transition-opacity duration-500 group-hover:opacity-0">
                   <div className="flex items-center gap-3">
                     <div className="w-3 h-3 rounded-full bg-[#FF5A4D] animate-pulse shadow-[0_0_10px_#FF5A4D]"></div>
                     <span className={"text-sm font-bold tracking-wide " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>TYT/AYT Gelişim Grafiği</span>
                   </div>
                </div>

                {/* Graph Container (Zooms in on hover) */}
                <div className="absolute inset-0 pt-16 pb-8 px-4 transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.12] group-hover:-translate-y-2">
                  
                  {/* Y-Axis Labels */}
                  <div className={"absolute left-0 top-14 bottom-8 flex flex-col justify-between text-[13px] font-numeral font-bold transition-opacity duration-500 group-hover:opacity-0 " + (theme === 'dark' ? "text-white/40" : "text-[#4A4F5C]")}>
                    <span>120</span>
                    <span>90</span>
                    <span>60</span>
                    <span>30</span>
                  </div>

                  <div className="relative w-full h-full mt-4 pl-8">
                    <svg className="w-full h-full overflow-visible" viewBox="0 0 400 200" preserveAspectRatio="none">
                      {/* Grid Lines */}
                      <line x1="0" y1="0" x2="400" y2="0" stroke={theme === 'dark' ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.08)"} strokeWidth="1" />
                      <line x1="0" y1="66" x2="400" y2="66" stroke={theme === 'dark' ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.08)"} strokeWidth="1" />
                      <line x1="0" y1="133" x2="400" y2="133" stroke={theme === 'dark' ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.08)"} strokeWidth="1" />
                      <line x1="0" y1="200" x2="400" y2="200" stroke={theme === 'dark' ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.08)"} strokeWidth="1" />
                      
                      {/* Target Curve (Dashed Coral) */}
                      <path d="M 0 150 C 100 120, 200 80, 400 30" fill="none" stroke="#FF5A4D" strokeWidth="3" strokeDasharray="6 6" className="opacity-70" />
                      
                      {/* Current Curve (Solid Purple) */}
                      <path d="M 0 170 C 100 160, 200 130, 300 110" fill="none" stroke="#8B6CFF" strokeWidth="4" />
                      <path d="M 300 110 C 350 100, 380 90, 400 30" fill="none" stroke="rgba(139,92,246,0.4)" strokeWidth="4" strokeDasharray="4 4" />
                      
                      {/* Glow under solid purple curve */}
                      <path d="M 0 170 C 100 160, 200 130, 300 110 L 300 200 L 0 200 Z" fill="url(#purpleGlow)" opacity="0.25" />

                      {/* Defs for gradients */}
                      <defs>
                        <linearGradient id="purpleGlow" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#8B6CFF" />
                          <stop offset="100%" stopColor="transparent" />
                        </linearGradient>
                      </defs>

                      {/* Data Point 1: Current vs Target (October) */}
                      <g className="transition-all duration-700 opacity-0 group-hover:opacity-100" style={{ transitionDelay: '300ms' }}>
                        <line x1="150" y1="100" x2="150" y2="145" stroke={theme === 'dark' ? "rgba(255,255,255,0.3)" : "rgba(0,0,0,0.3)"} strokeWidth="1" strokeDasharray="3 3" />
                        {/* Target Node */}
                        <circle cx="150" cy="100" r="5" fill={theme === 'dark' ? "#130B24" : "#FFFFFF"} stroke="#FF5A4D" strokeWidth="2" />
                        <rect x="90" y="60" width="120" height="30" rx="6" fill="#FF5A4D" opacity={theme === 'dark' ? "0.2" : "0.25"} />
                        <text x="150" y="80" fill="#FF5A4D" fontSize="12" fontWeight="bold" textAnchor="middle" style={{ fontFamily: "'Cormorant Garamond', 'Cinzel', serif" }}>Hedef: 85 Net</text>
                        {/* Current Node */}
                        <circle cx="150" cy="145" r="5" fill="#8B6CFF" stroke="#fff" strokeWidth="2" filter="drop-shadow(0 0 6px #8B6CFF)" />
                        <rect x="90" y="160" width="120" height="30" rx="6" fill="#8B6CFF" opacity={theme === 'dark' ? "0.2" : "0.25"} />
                        <text x="150" y="180" fill={theme === 'dark' ? "#E9D5FF" : "#5B3FD9"} fontSize="12" fontWeight="bold" textAnchor="middle" style={{ fontFamily: "'Cormorant Garamond', 'Cinzel', serif" }}>Gerçekleşen: 65 Net</text>
                      </g>

                      {/* Data Point 2: The Future Convergence (May) */}
                      <g className="transition-all duration-700 opacity-0 group-hover:opacity-100" style={{ transitionDelay: '500ms' }}>
                        <circle cx="350" cy="55" r="5" fill={theme === 'dark' ? "#130B24" : "#FFFFFF"} stroke="#FF5A4D" strokeWidth="2" />
                        <rect x="290" y="15" width="120" height="30" rx="6" fill="#FF5A4D" opacity={theme === 'dark' ? "0.2" : "0.25"} />
                        <text x="350" y="35" fill="#FF5A4D" fontSize="12" fontWeight="bold" textAnchor="middle" style={{ fontFamily: "'Cormorant Garamond', 'Cinzel', serif" }}>YKS Hedefi: 110 Net</text>
                      </g>
                    </svg>
                  </div>

                  {/* X-Axis Labels */}
                  <div className={"absolute bottom-0 left-12 right-4 flex justify-between text-[11px] font-bold transition-opacity duration-500 group-hover:opacity-0 uppercase tracking-widest " + (theme === 'dark' ? "text-white/40" : "text-[#4A4F5C]")}>
                    <span>Eyl</span>
                    <span>Kas</span>
                    <span>Oca</span>
                    <span>Mar</span>
                    <span>May</span>
                  </div>

                </div>
              </div>
            </div>
          </div>
        
        
          {/* Feature 3: OLTVIA 360° Performans Çarkı (System Flywheel) */}
          <div className="reveal-on-scroll max-w-4xl">
            
            {/* Sol: Açıklama ve Stratejik Vizyon Metni */}
            <div className="flex-1 space-y-8">
              <div className="mb-4 inline-flex items-center">
                <div className="liquid-glass-badge">
                  <span className="liquid-glass-title text-base sm:text-lg md:text-xl">
                    OLTVIA <span className="font-numeral font-bold">360°</span> Sistem Mimarisi
                  </span>
                </div>
              </div>

              <h2 className={"text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-[1.18] transition-colors duration-300 " + (
                theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]"
              )}>
                Sınırları Aşan Öğrenciler İçin{" "}
                <span className="bg-gradient-to-r from-[#FF5A4D] via-[#FF8075] to-[#5B3FD9] bg-clip-text text-transparent box-decoration-clone">
                  Yeni Nesil Eğitim Ekosistemi
                </span>
              </h2>

              <p className={"text-base sm:text-lg leading-relaxed font-normal transition-colors duration-300 " + (
                theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C]"
              )}>
                <strong className={"font-semibold " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>OLTVIA;</strong> disiplin, adanmışlık ve yapay zeka teknolojisini tek bir yapıda buluşturarak öğrenme süreçlerini veriye dayalı bir kesinliğe dönüştürür. Geleneksel müfredatın sınırlarını aşan bu ekosistem, her öğrenciyi potansiyelini zirveye taşıyacak stratejik hedeflere odaklar. Çünkü OLTVIA'da başarı bir tesadüf değil, kusursuz kurgulanmış bir sistemin kaçınılmaz sonucudur.
              </p>
            </div>
            
          </div>
          <div className="!mt-14"><Flywheel /></div>

          {/* Feature 4: Oyunlaştırma & Streak */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 items-center reveal-on-scroll mt-40">
            
            {/* Left: Streak Animation */}
            <div className="col-span-1">
              <div className="relative rounded-[24px] p-[1.5px] overflow-hidden group">
                <BorderBeam theme={theme} duration="16s" delay="-2s" glowColor="coral" />
                <div className={"border rounded-[calc(1.5rem-1.5px)] p-8 h-[420px] flex flex-col justify-center items-center shadow-2xl relative z-10 overflow-hidden cursor-crosshair specular-top " + (theme === 'dark' ? "bg-[#130B24] border-white/[0.08] backdrop-blur-md" : "bg-white shadow-[0_4px_24px_rgba(0,0,0,0.06)] border-[#E3E6EB]")}>
                <div className="absolute inset-0 bg-gradient-to-t from-[#FF5A4D]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-1000"></div>
                
                <div className={"text-sm sm:text-base font-sans font-black tracking-[0.25em] uppercase mb-8 z-10 " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>Günlük Seri</div>
                
                <div className="flex items-center gap-2 md:gap-3 z-10">
                  {["Pzt", "Sal", "Çar", "Per"].map((d, i) => (
                    <div key={i} className="flex flex-col items-center gap-3">
                       <Flame size={24} className="text-[var(--coral-t)] drop-shadow-[0_0_8px_rgba(255,90,95,0.8)]" />
                       <span className={"text-[13px] font-sans font-bold uppercase " + (theme === 'dark' ? "text-white/60" : "text-[#4A4F5C]")}>{d}</span>
                    </div>
                  ))}
                  
                  {/* Today (Animates on hover) */}
                  <div className="flex flex-col items-center gap-3 relative">
                     <div className="absolute inset-0 bg-[#FF5A4D] blur-xl opacity-0 group-hover:opacity-30 transition-opacity duration-1000 delay-300 rounded-full scale-150"></div>
                     <Flame size={28} className={"group-hover:text-[var(--coral-t)] group-hover:drop-shadow-[0_0_15px_rgba(255,90,95,1)] transition-colors duration-1000 delay-300 relative z-10 group-hover:scale-110 " + (theme === 'dark' ? "text-white/10" : "text-[#4A4F5C]/30")} />
                     <span className={"text-[13px] font-sans font-black group-hover:text-[var(--coral-t)] transition-colors duration-1000 delay-300 uppercase " + (theme === 'dark' ? "text-white/70" : "text-[#4A4F5C]")}>Cum</span>
                  </div>
                  
                  {["Cmt", "Paz"].map((d, i) => (
                    <div key={i} className="flex flex-col items-center gap-3">
                       <Flame size={24} className={theme === 'dark' ? "text-white/10" : "text-[#E3E6EB]"} />
                       <span className={"text-[13px] font-sans font-bold uppercase " + (theme === 'dark' ? "text-white/30" : "text-[#4A4F5C]/40")}>{d}</span>
                    </div>
                  ))}
                </div>
                
                <div className="mt-10 text-center z-10">
                  <div className="text-[6.5rem] font-numeral font-black leading-none relative flex justify-center items-center h-[110px] overflow-hidden tracking-tight">
                    <span className={"absolute text-transparent bg-clip-text group-hover:-translate-y-full group-hover:opacity-0 transition-all duration-[800ms] delay-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] " + (theme === 'dark' ? "bg-gradient-to-b from-[#E2E8F0] to-white/40" : "bg-gradient-to-b from-[#1A1D24] to-[#4A5568]")}>12</span>
                    <span className="absolute translate-y-full opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-[800ms] delay-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] text-[var(--coral-t)] drop-shadow-[0_0_30px_rgba(255,90,95,0.4)]">13</span>
                  </div>
                  <div className="text-[var(--coral-t)] font-sans font-black tracking-widest mt-4 uppercase text-sm animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-1000 delay-[1200ms]">Gündür İlerliyorsun</div>
                </div>
              </div>
              </div>
            </div>

            {/* Center: Text Content */}
            <div className="col-span-1 flex flex-col justify-center text-center px-4">
              <div className="lp-tile lp-tone w-16 h-16 rounded-2xl mx-auto mb-6" style={{ '--c': '#F59E0B' } as React.CSSProperties}>
                <Gamepad2 size={30} className="lp-ico" />
              </div>
              <h2 className={"text-4xl md:text-5xl font-black tracking-tight mb-6 " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>
                Oyunlaştırılmış <span className="text-[var(--amber-t)]">Eğitim</span>
              </h2>
              <p className={(theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C]") + " text-lg leading-relaxed font-medium"}>
                Öğrenmeyi sıkıcı bir zorunluluk olmaktan çıkarıp, keşfetme tutkusunu tetikleyen sürükleyici bir serüvene dönüştürüyoruz. Günlük çalışma serilerini <span className="text-[var(--coral-t)] font-bold">(Streak)</span> koruyarak disiplinini güçlendir, sınıfının liderlik tablosunda zirveye oynayarak rekabetin heyecanını yaşa!
              </p>
            </div>

            {/* Right: Leaderboard Animation */}
            <div className="col-span-1">
              <div className="relative rounded-[24px] p-[1.5px] overflow-hidden group">
                <BorderBeam theme={theme} duration="16s" delay="-8s" glowColor="amber" />
                <div className={"border rounded-[calc(1.5rem-1.5px)] p-8 h-[420px] flex flex-col justify-center shadow-2xl relative z-10 overflow-hidden cursor-crosshair specular-top " + (theme === 'dark' ? "bg-[#130B24] border-white/[0.08] backdrop-blur-md" : "bg-white shadow-[0_4px_24px_rgba(0,0,0,0.06)] border-[#E3E6EB]")}>
                <div className="absolute inset-0 bg-gradient-to-t from-[#F59E0B]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-1000"></div>

                <div className={"flex justify-between items-center mb-8 border-b pb-4 z-10 " + (theme === 'dark' ? "border-white/5" : "border-[#E3E6EB]")}>
                  <span className={"text-sm sm:text-base font-sans font-black tracking-[0.22em] uppercase " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>SINIF LİDERLERİ</span>
                  <Trophy className="text-[var(--amber-t)] w-5 h-5 drop-shadow-[0_0_10px_rgba(245,158,11,0.5)] flex-shrink-0" />
                </div>

                <div className="relative h-56 w-full z-10">
                   {/* Row 1 (Drops from rank 1 to rank 2) */}
                   <div className={"absolute top-0 w-full flex items-center justify-between p-4 rounded-xl border transition-all duration-[1000ms] delay-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:top-[4.5rem] " + (theme === 'dark' ? "bg-white/5 border-white/5" : "bg-[#F6F4FB] border-[#E3E6EB]")}>
                     <div className="flex items-center gap-4">
                        <div className="relative w-5 h-5 flex items-center justify-center font-numeral font-bold text-base">
                          <span className={"absolute transition-all duration-500 group-hover:opacity-0 group-hover:-translate-y-2 " + (theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C]")}>1</span>
                          <span className={"absolute opacity-0 translate-y-2 transition-all duration-500 delay-[800ms] group-hover:opacity-100 group-hover:translate-y-0 " + (theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C]")}>2</span>
                        </div>
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-[#5B3FD9] flex items-center justify-center text-[13px] font-bold text-white">DK</div>
                        <span className={"font-semibold text-base " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>Deniz K.</span>
                     </div>
                     <span className="text-[var(--violet-t)] font-numeral font-bold text-base">1450 XP</span>
                   </div>

                   {/* Row 2 (Drops from rank 2 to rank 3) */}
                   <div className={"absolute top-[4.5rem] w-full flex items-center justify-between p-4 rounded-xl border transition-all duration-[1000ms] delay-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:top-[9rem] " + (theme === 'dark' ? "bg-white/5 border-white/5" : "bg-[#F6F4FB] border-[#E3E6EB]")}>
                     <div className="flex items-center gap-4">
                        <div className="relative w-5 h-5 flex items-center justify-center font-numeral font-bold text-base">
                          <span className={"absolute transition-all duration-500 group-hover:opacity-0 group-hover:-translate-y-2 " + (theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C]")}>2</span>
                          <span className={"absolute opacity-0 translate-y-2 transition-all duration-500 delay-[800ms] group-hover:opacity-100 group-hover:translate-y-0 " + (theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C]")}>3</span>
                        </div>
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-400 to-cyan-500 flex items-center justify-center text-[13px] font-bold text-white">AD</div>
                        <span className={"font-semibold text-base " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>Ayşe D.</span>
                     </div>
                     <span className="text-[var(--violet-t)] font-numeral font-bold text-base">1320 XP</span>
                   </div>

                   {/* Row 3 (User rises from rank 3 to rank 1) */}
                   <div className={"absolute top-[9rem] w-full flex items-center justify-between p-4 rounded-xl transition-all duration-[1000ms] delay-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:top-0 " + (theme === 'dark' ? "bg-[#FF5A4D]/10 border border-[#FF5A4D]/30 group-hover:bg-[#F59E0B]/20 group-hover:border-[#F59E0B]/50 shadow-[0_0_15px_rgba(255,90,95,0.1)] group-hover:shadow-[0_0_30px_rgba(245,158,11,0.4)]" : "bg-[#FF5A4D]/10 border border-[#FF5A4D]/40 group-hover:bg-[#F59E0B]/15 group-hover:border-[#F59E0B]/50 shadow-sm")}>
                     <div className="flex items-center gap-4">
                        <div className="relative w-5 h-5 flex items-center justify-center font-numeral font-bold text-base text-[var(--coral-t)] group-hover:text-[var(--amber-t)] transition-colors duration-500">
                          <span className="absolute transition-all duration-500 group-hover:opacity-0 group-hover:-translate-y-2">3</span>
                          <span className="absolute opacity-0 translate-y-2 transition-all duration-500 delay-[800ms] group-hover:opacity-100 group-hover:translate-y-0">1</span>
                        </div>
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#FF5A4D] to-[#F59E0B] flex items-center justify-center text-[13px] font-bold text-white shadow-inner border border-white/20">SEN</div>
                        <span className={"font-bold text-base " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>Sen</span>
                     </div>
                     <div className="relative flex items-center justify-end w-20">
                        <span className="text-[var(--coral-t)] font-numeral font-bold text-base absolute group-hover:opacity-0 transition-opacity duration-300">1280 XP</span>
                        {/* Point counting up effect */}
                        <span className="text-[var(--amber-t)] font-numeral font-bold text-base absolute opacity-0 group-hover:opacity-100 transition-opacity duration-500 delay-[1200ms] drop-shadow-[0_0_10px_rgba(245,158,11,0.8)]">+1500 XP</span>
                     </div>
                   </div>
                </div>
              </div>
              </div>
            </div>

          </div>

        </section>
              {/* 1. MISYONUMUZ SECTION */}
        <section id="misyonumuz" className="scroll-mt-28 max-w-7xl mx-auto px-6 mb-44 relative reveal-on-scroll">
          <div className={"relative rounded-3xl border p-8 md:p-16 overflow-hidden shadow-2xl transition-colors duration-300 specular-top " + (theme === 'dark' ? "bg-gradient-to-b from-[#130B24] via-[#0E061B] to-[#130B24] border-white/[0.08] backdrop-blur-md" : "bg-white shadow-[0_4px_24px_rgba(0,0,0,0.06)] border-[#E3E6EB]")}>
            <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(255,90,77,0.12) 0%, transparent 68%)' }} />
            <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(139,108,255,0.12) 0%, transparent 68%)' }} />

            <div className="text-center max-w-3xl mx-auto mb-16 relative z-10">
              <div className="mb-6 flex items-center justify-center">
                <div className="liquid-glass-badge">
                  <span className="liquid-glass-title text-base sm:text-lg md:text-xl">
                    Misyonumuz & Vizyonumuz
                  </span>
                </div>
              </div>
              <h2 className={"text-4xl md:text-5xl font-black tracking-tight leading-tight mb-6 " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>
                Sınırların Ötesinde Bir <span className="bg-gradient-to-r from-[#FF5A4D] to-[#5B3FD9] bg-clip-text text-transparent box-decoration-clone">Eğitim Devrimi</span>
              </h2>
              <p className={"text-lg md:text-xl leading-relaxed font-normal " + (theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C]")}>
                Ezbere dayalı, tek tip ve pasif eğitim modellerini geride bırakıyoruz. OLTVIA; yapay zekanın analitik gücünü insan odaklı pedagoji ve Sokratik sorgulama ile birleştirerek her öğrencinin benzersiz potansiyelini açığa çıkarır.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative z-10 mb-12">
              <div className="relative rounded-2xl p-[1.5px] overflow-hidden group transition-all duration-500 hover:-translate-y-2">
                <BorderBeam theme={theme} duration="18s" delay="0s" glowColor="coral" />
                <div className={"p-8 rounded-[calc(1rem-1.5px)] border h-full relative z-10 " + (theme === 'dark' ? "bg-[#160D2A] border-white/[0.08] backdrop-blur-xl" : "bg-white border-[#E3E6EB] shadow-[0_2px_12px_rgba(0,0,0,0.03)]")}>
                  <div className="lp-tile lp-tone w-14 h-14 rounded-xl mb-6" style={{ '--c': '#FF5A4D' } as React.CSSProperties}>
                    <Brain className="lp-ico w-7 h-7" />
                  </div>
                  <h3 className={"text-xl sm:text-2xl font-bold mb-3 " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>Sokratik Bilişsel Mentörlük</h3>
                  <p className={(theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C]") + " text-base sm:text-[17px] leading-relaxed font-normal"}>
                    Cevapları hazır sunmak yerine, zihni açan doğru sorular ve analojilerle öğrencinin mantık yürütmesini sağlarız. Ezber değil, kalıcı ve derin kavrayış inşa ederiz.
                  </p>
                </div>
              </div>

              <div className="relative rounded-2xl p-[1.5px] overflow-hidden group transition-all duration-500 hover:-translate-y-2">
                <BorderBeam theme={theme} duration="18s" delay="-6s" glowColor="purple" />
                <div className={"p-8 rounded-[calc(1rem-1.5px)] border h-full relative z-10 " + (theme === 'dark' ? "bg-[#160D2A] border-white/[0.08] backdrop-blur-xl" : "bg-white border-[#E3E6EB] shadow-[0_2px_12px_rgba(0,0,0,0.03)]")}>
                  <div className="lp-tile lp-tone w-14 h-14 rounded-xl mb-6" style={{ '--c': '#8B6CFF' } as React.CSSProperties}>
                    <Target className="lp-ico w-7 h-7" />
                  </div>
                  <h3 className={"text-xl sm:text-2xl font-bold mb-3 " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>Sıfır Sapma ile Hedef Rotası</h3>
                  <p className={(theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C]") + " text-base sm:text-[17px] leading-relaxed font-normal"}>
                    Her deneme ve soruyu analiz eden algoritmamız, öğrencinin bilişsel zayıf noktalarını milimetrik hassasiyetle tespit ederek hedefe giden en optimize rotayı çizer.
                  </p>
                </div>
              </div>

              <div className="relative rounded-2xl p-[1.5px] overflow-hidden group transition-all duration-500 hover:-translate-y-2">
                <BorderBeam theme={theme} duration="18s" delay="-12s" glowColor="amber" />
                <div className={"p-8 rounded-[calc(1rem-1.5px)] border h-full relative z-10 " + (theme === 'dark' ? "bg-[#160D2A] border-white/[0.08] backdrop-blur-xl" : "bg-white border-[#E3E6EB] shadow-[0_2px_12px_rgba(0,0,0,0.03)]")}>
                  <div className="lp-tile lp-tone w-14 h-14 rounded-xl mb-6" style={{ '--c': '#F59E0B' } as React.CSSProperties}>
                    <Flame className="lp-ico w-7 h-7" />
                  </div>
                  <h3 className={"text-xl sm:text-2xl font-bold mb-3 " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>Bütünleşik & Canlı Ekosistem</h3>
                  <p className={(theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C]") + " text-base sm:text-[17px] leading-relaxed font-normal"}>
                    Öğrenci, öğretmen, veli ve okulu tek bir şeffaf veri ağında birleştirir; streak ve seviye sistemleriyle çalışma disiplinini bağımlılık yaratan bir tutkuya dönüştürürüz.
                  </p>
                </div>
              </div>
            </div>

            {/* Manifesto Callout Box */}
            <div className={"p-8 rounded-2xl border text-center max-w-4xl mx-auto " + (theme === 'dark' ? "bg-gradient-to-r from-[#FF5A4D]/10 via-[#8B6CFF]/10 to-transparent border-white/[0.1]" : "bg-[#F6F4FB] border-[#E3E6EB] shadow-xs")}>
              <h4 className={"text-lg sm:text-xl font-bold mb-2 " + (theme === 'dark' ? "text-white" : "text-[#1A1D24]")}>Eğitim Manifestomuz</h4>
              <p className={(theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C]") + " text-base sm:text-[17px] leading-relaxed italic font-normal"}>
                "Hiçbir öğrenci yeteneksiz değildir; yalnızca kendi hızına ve zihinsel ritmine uygun bir yol göstericiye ihtiyaç duyar. OLTVIA, her öğrencinin öğrenme ritmine kusursuzca uyum sağlayarak imkânsız sanılan hedefleri ulaşılabilir bir gerçeğe dönüştürmek için tasarlandı."
              </p>
            </div>
          </div>
        </section>

        <Faq />

        {/* 3. YASAL VE GUVENLIK ILKELERI (SARTLAR, KOSULLAR, GIZLILIK) */}
        <section id="yasal" className="scroll-mt-28 max-w-5xl mx-auto px-6 mb-44 relative reveal-on-scroll">
          <div className="text-center mb-12">
            <div className="mb-4 flex items-center justify-center">
              <div className="liquid-glass-badge">
                <span className="liquid-glass-title text-base sm:text-lg md:text-xl">
                  Yasal & Güvenlik Esasları
                </span>
              </div>
            </div>
            <h2 className={"text-4xl md:text-5xl font-black tracking-tight mb-4 " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>
              Şartlar, Koşullar ve Gizlilik
            </h2>
            <p className={(theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C]") + " text-base md:text-lg max-w-2xl mx-auto"}>
              Şeffaflık, güvenilirlik ve veri koruma standartlarımız; tüm platform kullanımınızı yasal güvence altına alır.
            </p>
          </div>

          <div className={"rounded-3xl border overflow-hidden shadow-2xl backdrop-blur-md transition-colors duration-300 specular-top " + (theme === 'dark' ? "bg-[#130B24]/80 border-white/[0.08]" : "bg-white shadow-[0_4px_24px_rgba(0,0,0,0.06)] border-[#E3E6EB]")}>
            {/* Interactive Tab Switcher */}
            <div className={"flex border-b overflow-x-auto " + (theme === 'dark' ? "border-white/[0.08] bg-[#0E061B]/80" : "border-[#E3E6EB] bg-[#F6F4FB]")}>
              <button
                onClick={() => setLegalTab('terms')}
                className={`py-4 px-6 text-[13px] md:text-sm font-bold uppercase tracking-wider transition-all border-b-2 whitespace-nowrap flex items-center gap-2 ${
                  legalTab === 'terms' 
                    ? (theme === 'dark' ? 'border-[#FF5A4D] text-[var(--coral-t)] bg-white/[0.04]' : 'border-[#FF5A4D] text-[var(--coral-t)] bg-[#FF5A4D]/10 font-bold') 
                    : (theme === 'dark' ? 'border-transparent text-[#B9B3C9] hover:text-[#E2E8F0]' : 'border-transparent text-[#4A4F5C] hover:text-[#1A1D24]')
                }`}
              >
                <FileText className="w-4 h-4" /> Kullanım Şartları
              </button>
              <button
                onClick={() => setLegalTab('conditions')}
                className={`py-4 px-6 text-[13px] md:text-sm font-bold uppercase tracking-wider transition-all border-b-2 whitespace-nowrap flex items-center gap-2 ${
                  legalTab === 'conditions' 
                    ? (theme === 'dark' ? 'border-[#8B6CFF] text-[var(--violet-t)] bg-white/[0.04]' : 'border-[#5B3FD9] text-[var(--violet-t)] bg-[#5B3FD9]/10 font-bold') 
                    : (theme === 'dark' ? 'border-transparent text-[#B9B3C9] hover:text-[#E2E8F0]' : 'border-transparent text-[#4A4F5C] hover:text-[#1A1D24]')
                }`}
              >
                <Check className="w-4 h-4" /> Şartlar ve Koşullar
              </button>
              <button
                onClick={() => setLegalTab('privacy')}
                className={`py-4 px-6 text-[13px] md:text-sm font-bold uppercase tracking-wider transition-all border-b-2 whitespace-nowrap flex items-center gap-2 ${
                  legalTab === 'privacy' 
                    ? (theme === 'dark' ? 'border-[#8B6CFF] text-[var(--violet-t)] bg-white/[0.04]' : 'border-[#5B3FD9] text-[var(--violet-t)] bg-[#5B3FD9]/10 font-bold') 
                    : (theme === 'dark' ? 'border-transparent text-[#B9B3C9] hover:text-[#E2E8F0]' : 'border-transparent text-[#4A4F5C] hover:text-[#1A1D24]')
                }`}
              >
                <Lock className="w-4 h-4" /> Gizlilik & KVKK
              </button>
            </div>

            {/* Active Tab Content Area */}
            <div className={"p-8 md:p-12 text-base md:text-lg leading-relaxed space-y-6 " + (theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C]")}>
              
              {legalTab === 'terms' && (
                <div className="space-y-6 animate-fade-in">
                  <div className={"flex items-center justify-between pb-4 border-b " + (theme === 'dark' ? "border-white/[0.06]" : "border-[#E3E6EB]")}>
                    <div>
                      <h3 className={"text-xl md:text-2xl font-bold " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>Kullanım Şartları Sözleşmesi</h3>
                      <p className={"text-[13px] sm:text-sm mt-1 " + (theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C] font-medium")}>Son Güncelleme: 13 Ekim 2026 • Versiyon 2.4</p>
                    </div>
                    <span className="text-[13px] font-mono text-[var(--coral-t)] px-3 py-1 rounded bg-[#FF5A4D]/10">RESMİ SÖZLEŞME</span>
                  </div>

                  <div className="space-y-5">
                    <div>
                      <h4 className={"font-bold text-lg mb-1.5 " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>1. Taraflar ve Hizmetin Tanımı</h4>
                      <p className={theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C] font-normal"}>
                        İşbu Kullanım Şartları, OLTVIA Eğitim Teknolojileri A.Ş. ("OLTVIA") tarafından sunulan internet sitesi, mobil uygulamalar, Sokratik yapay zeka ders asistanı ve kurumsal yönetim panellerini kapsar. Platforma kaydolan veya içeriklerden faydalanan her gerçek ve tüzel kişi ("Kullanıcı"), işbu şartları peşinen kabul etmiş sayılır.
                      </p>
                    </div>

                    <div>
                      <h4 className={"font-bold text-lg mb-1.5 " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>2. Hesap Güvenliği ve Tekil Kullanım İlkesi</h4>
                      <p className={theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C] font-normal"}>
                        Kullanıcı, oluşturduğu hesabın kullanıcı adı ve şifre güvenliğinden bizzat sorumludur. Hesabın üçüncü kişilere devredilmesi, satılması veya eşzamanlı olarak yetkisiz kişilerce paylaşılması yasaktır. OLTVIA, tek hesap üzerinden olağandışı çoklu IP erişimi veya şüpheli aktivite tespit etmesi halinde hesabı geçici veya kalıcı olarak askıya alma hakkını saklı tutar.
                      </p>
                    </div>

                    <div>
                      <h4 className={"font-bold text-lg mb-1.5 " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>3. Kabul Edilebilir Kullanım ve Yasak Faaliyetler</h4>
                      <p className={theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C] font-normal"}>
                        Kullanıcılar; platform üzerindeki soru havuzlarını, yapay zeka yanıt modellerini, algoritmik gelişim eğrilerini veya arayüz tasarımlarını kazıma (scraping), tersine mühendislik (reverse engineering) veya bot yazılımlar vasıtasıyla kopyalayamaz. Ayrıca hileli yöntemlerle XP, puan veya seri (Streak) artışı üretmek kesinlikle yasaktır.
                      </p>
                    </div>

                    <div>
                      <h4 className={"font-bold text-lg mb-1.5 " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>4. Fikri Mülkiyet Hakları</h4>
                      <p className={theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C] font-normal"}>
                        Platformda yer alan tüm yazılımlar, Sokratik AI istem mühendisliği (prompt engineering) modelleri, logolar, grafikler ve özgün eğitim içerikleri OLTVIA'nın münhasır mülkiyetindedir ve 5846 sayılı Fikir ve Sanat Eserleri Kanunu ile korunmaktadır.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {legalTab === 'conditions' && (
                <div className="space-y-6 animate-fade-in">
                  <div className={"flex items-center justify-between pb-4 border-b " + (theme === 'dark' ? "border-white/[0.06]" : "border-[#E3E6EB]")}>
                    <div>
                      <h3 className={"text-xl md:text-2xl font-bold " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>Şartlar ve Koşullar (Abonelik Esasları)</h3>
                      <p className={"text-[13px] sm:text-sm mt-1 " + (theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C] font-medium")}>Yürürlük Tarihi: 13 Ekim 2026</p>
                    </div>
                    <span className="text-[13px] font-mono text-[var(--violet-t)] px-3 py-1 rounded bg-[#5B3FD9]/10">HİZMET POLİTİKASI</span>
                  </div>

                  <div className="space-y-5">
                    <div>
                      <h4 className={"font-bold text-lg mb-1.5 " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>1. Abonelik Paketleri ve Ödeme Koşulları</h4>
                      <p className={theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C] font-normal"}>
                        OLTVIA, bireysel öğrencilere yönelik aylık/yıllık B2C abonelikler ile okullara ve kurs merkezlerine yönelik çoklu lisanslı B2B kurumsal paketler sunar. Abonelik bedelleri, kayıt esnasında belirtilen periyotlarla kredi kartı veya kurumsal faturalandırma kanalıyla peşin tahsil edilir. Fiyat değişiklikleri en az 30 gün önceden kullanıcılara bildirilir.
                      </p>
                    </div>

                    <div>
                      <h4 className={"font-bold text-lg mb-1.5 " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>2. Cayma Hakkı ve İade Politikası</h4>
                      <p className={theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C] font-normal"}>
                        Tüketicinin Korunması Hakkında Kanun ve Mesafeli Sözleşmeler Yönetmeliği uyarınca; anında ifa edilen dijital hizmetler ve elektronik ortamda teslim edilen yapay zeka eğitim yazılımlarında, kullanıcı hizmeti aktif olarak kullanmaya başladıktan sonra cayma hakkı istisna kapsamındadır. Bununla birlikte, teknik arızalardan kaynaklanan ve 72 saat içinde giderilemeyen aksaklıklarda orantılı iade süreci işletilir.
                      </p>
                    </div>

                    <div>
                      <h4 className={"font-bold text-lg mb-1.5 " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>3. Yapay Zeka Çıktıları ve Pedagojik Sorumluluk Sınırı</h4>
                      <p className={theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C] font-normal"}>
                        OLTVIA'nın sunduğu Sokratik Yapay Zeka asistanı, öğrencinin zihinsel gelişimine rehberlik etmek üzere tasarlanmış ileri düzey bir pedagojik araçtır. Yapay zekanın sağladığı ipuçları ve yönlendirmeler resmi sınav başarısını doğrudan garanti eden bir taahhüt niteliğinde olmayıp, öğrencinin bireysel çalışma disiplinini destekleme amacı taşır.
                      </p>
                    </div>

                    <div>
                      <h4 className={"font-bold text-lg mb-1.5 " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>4. Uyuşmazlıkların Çözümü ve Yetkili Mahkeme</h4>
                      <p className={theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C] font-normal"}>
                        İşbu sözleşmeden doğabilecek her türlü ihtilafın çözümünde Türk Hukuku uygulanacak olup, İstanbul (Çağlayan) Mahkemeleri ve İcra Daireleri münhasıran yetkilidir.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {legalTab === 'privacy' && (
                <div className="space-y-6 animate-fade-in">
                  <div className={"flex items-center justify-between pb-4 border-b " + (theme === 'dark' ? "border-white/[0.06]" : "border-[#E3E6EB]")}>
                    <div>
                      <h3 className={"text-xl md:text-2xl font-bold " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>Gizlilik Politikası ve KVKK Aydınlatma Metni</h3>
                      <p className={"text-[13px] sm:text-sm mt-1 " + (theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C] font-medium")}>6698 sayılı KVKK ve Uluslararası GDPR Uyumlu</p>
                    </div>
                    <span className="text-[13px] font-mono text-[var(--emerald-t)] px-3 py-1 rounded bg-[#10B981]/10">VERİ GÜVENCESİ</span>
                  </div>

                  <div className="space-y-5">
                    <div>
                      <h4 className={"font-bold text-lg mb-1.5 " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>1. Veri Sorumlusu ve Kapsam</h4>
                      <p className={theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C] font-normal"}>
                        6698 sayılı KVKK uyarınca, OLTVIA Eğitim Teknolojileri A.Ş. veri sorumlusu sıfatıyla hareket etmektedir. Kişisel verileriniz; hukuka ve dürüstlük kurallarına uygun, doğru ve güncel olarak, pedagojik analiz ve kişiselleştirilmiş öğrenme amacıyla sınırlı şekilde işlenmektedir.
                      </p>
                    </div>

                    <div>
                      <h4 className={"font-bold text-lg mb-1.5 " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>2. İşlenen Kişisel Veri Kategorileri</h4>
                      <ul className={"list-disc pl-5 space-y-2 text-base md:text-lg " + (theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C]")}>
                        <li><strong className={theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]"}>Kimlik ve İletişim Bilgileri:</strong> Ad, soyad, e-posta adresi, telefon numarası, sınıf düzeyi.</li>
                        <li><strong className={theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]"}>Akademik ve Bilişsel Veriler:</strong> Çözülen deneme netleri, soru çözüm süreleri, yanlış yapılan konu haritaları, yapay zeka mentörlük diyalogları.</li>
                        <li><strong className={theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]"}>İşlem ve Güvenlik Logları:</strong> IP adresi, cihaz bilgisi, oturum açma süreleri ve Streak serisi kayıtları.</li>
                      </ul>
                    </div>

                    <div>
                      <h4 className={"font-bold text-lg mb-1.5 " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>3. Veri Güvenliği ve Şifreleme İlkeleri</h4>
                      <p className={theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C] font-normal"}>
                        Platformumuzda saklanan tüm hassas öğrenci verileri AES-256 standardıyla şifrelenir. Ağ üzerindeki tüm iletişim TLS 1.3 güvenlik protokolü ile korunur. OLTVIA, öğrenci verilerini reklam ağlarıyla asla paylaşmaz ve hiçbir ticari kuruluşa satmaz.
                      </p>
                    </div>

                    <div>
                      <h4 className={"font-bold text-lg mb-1.5 " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>4. KVKK Madde 11 Kapsamındaki Haklarınız</h4>
                      <p className={theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C] font-normal"}>
                        Veri sahibi olarak; verilerinizin işlenip işlenmediğini öğrenme, işlenmişse buna ilişkin bilgi talep etme, eksik veya yanlış işlenmişse düzeltilmesini isteme ve silinmesini talep etme hakkına sahipsiniz. Başvurularınızı <span className={"font-mono font-bold " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>kvkk@oltvia.com</span> adresine iletebilirsiniz.
                      </p>
                    </div>
                  </div>
                </div>
              )}

            </div>
          </div>
        </section>

        {/* 4. BIZE ULASIN (KURUMSAL ILETISIM) SECTION */}
        <section id="iletisim" className="scroll-mt-28 max-w-7xl mx-auto px-6 mb-32 relative reveal-on-scroll">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            
            {/* Left Info Column */}
            <div className="lg:col-span-5 space-y-8">
              <div>
                <h2 className={"text-4xl md:text-5xl font-black tracking-tight mb-4 transition-colors duration-300 " + (
                  theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]"
                )}>
                  Yeni Nesil Eğitim Serüvenine <span className="bg-gradient-to-r from-[#FF5A4D] to-[#5B3FD9] bg-clip-text text-transparent box-decoration-clone">Birlikte Başlayalım</span>
                </h2>
                <p className={"text-base leading-relaxed transition-colors duration-300 " + (
                  theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C]"
                )}>
                  Özel okullar, kurs merkezleri ve devlet okulları için yapay zeka destekli, kuruma özel Sokratik öğrenme ekosistemi. Kurumunuza özel canlı demo sunumu, ücretsiz pilot uygulama ve toplu lisanslama seçenekleri için eğitim teknolojileri ekibimizle hemen iletişime geçin.
                </p>
              </div>

              <div className="space-y-4">
                <div className={"flex items-start gap-4 p-5 rounded-2xl border transition-colors duration-300 " + (
                  theme === 'dark' ? "bg-[#130B24]/70 border-white/[0.08] backdrop-blur-xl" : "bg-white border-[#E3E6EB] shadow-[0_2px_12px_rgba(0,0,0,0.03)]"
                )}>
                  <div className="lp-tile lp-tone w-12 h-12 rounded-xl" style={{ '--c': '#8B6CFF' } as React.CSSProperties}>
                    <MapPin size={21} className="lp-ico" />
                  </div>
                  <div>
                    <h4 className={"text-base md:text-lg font-bold mb-1 " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>Genel Merkez & Ar-Ge</h4>
                    <p className={"text-sm sm:text-base leading-relaxed " + (theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C]")}>Büyükdere Caddesi No: 195, Kanyon Ofis Kuleleri, Levent / İstanbul</p>
                  </div>
                </div>

                <div className={"flex items-start gap-4 p-5 rounded-2xl border transition-colors duration-300 " + (
                  theme === 'dark' ? "bg-[#130B24]/70 border-white/[0.08] backdrop-blur-xl" : "bg-white border-[#E3E6EB] shadow-[0_2px_12px_rgba(0,0,0,0.03)]"
                )}>
                  <div className="lp-tile lp-tone w-12 h-12 rounded-xl" style={{ '--c': '#FF5A4D' } as React.CSSProperties}>
                    <Mail size={21} className="lp-ico" />
                  </div>
                  <div>
                    <h4 className={"text-base md:text-lg font-bold mb-1 " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>Kurumsal E-Posta Masası</h4>
                    <p className={"text-sm sm:text-base " + (theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C]")}>Kurumsal Demo & Lisanslama: <span className={"font-semibold " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>kurumsal@oltvia.com</span></p>
                    <p className={"text-sm sm:text-base mt-1 " + (theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C]")}>Okul Entegrasyon Destek: <span className={"font-semibold " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>okul@oltvia.com</span></p>
                  </div>
                </div>

                <div className={"flex items-start gap-4 p-5 rounded-2xl border transition-colors duration-300 " + (
                  theme === 'dark' ? "bg-[#130B24]/70 border-white/[0.08] backdrop-blur-xl" : "bg-white border-[#E3E6EB] shadow-[0_2px_12px_rgba(0,0,0,0.03)]"
                )}>
                  <div className="lp-tile lp-tone w-12 h-12 rounded-xl" style={{ '--c': '#8B6CFF' } as React.CSSProperties}>
                    <Phone size={21} className="lp-ico" />
                  </div>
                  <div>
                    <h4 className={"text-base md:text-lg font-bold mb-1 " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>Kurumsal Danışma & Destek Hattı</h4>
                    <p className={"text-sm sm:text-base " + (theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C]")}>
                      <span className="font-numeral font-bold tracking-wider text-base">+90 (212) 800 12 12</span> • Hafta içi <span className="font-numeral font-bold">09:00 - 18:30</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Corporate Contact Form Column */}
            <div className="lg:col-span-7">
              <div className="relative rounded-3xl p-[1.5px] overflow-hidden group shadow-2xl">
                <BorderBeam theme={theme} duration="20s" />
                <div className={"p-8 md:p-12 rounded-[calc(1.5rem-1.5px)] border relative z-10 transition-colors duration-300 specular-top " + (
                  theme === 'dark' ? "bg-[#130B24] border-white/[0.08] backdrop-blur-md" : "bg-white shadow-[0_4px_24px_rgba(0,0,0,0.06)] border-[#E3E6EB]"
                )}>
                {contactSubmitted ? (
                  <div className="text-center py-12 space-y-4">
                    <div className="w-16 h-16 rounded-full bg-[#10B981]/10 border border-[#10B981]/30 text-[var(--emerald-t)] flex items-center justify-center mx-auto">
                      <Check className="w-8 h-8" />
                    </div>
                    <h3 className={"text-2xl font-bold " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>Kurumsal Talebiniz Başarıyla Alındı!</h3>
                    <p className={"text-sm max-w-md mx-auto " + (theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C]")}>
                      Kurumunuza özel demo takvimi ve teknik entegrasyon bilgilendirmesi için eğitim teknolojileri direktörümüz en geç 2 iş saati içinde yetkili e-posta adresinizden sizinle iletişime geçecektir.
                    </p>
                    <button
                      onClick={() => {
                        setContactSubmitted(false);
                        setContactForm({ institution: '', name: '', email: '', phone: '', institutionType: 'Özel Okul', capacity: '500 - 1500 Öğrenci', message: '' });
                      }}
                      className={"mt-6 px-6 py-2.5 rounded-xl text-[13px] font-bold uppercase tracking-widest transition-colors " + (
                        theme === 'dark' ? "bg-white/10 hover:bg-white/20 text-[#E2E8F0]" : "bg-[#5B3FD9]/10 hover:bg-[#5B3FD9]/20 text-[var(--violet-t)]"
                      )}
                    >
                      Yeni Talep Gönder
                    </button>
                  </div>
                ) : (
                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      setContactSubmitted(true);
                    }}
                    className="space-y-5"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div>
                        <label className={"block text-[13px] font-bold uppercase tracking-wider mb-2 " + (theme === 'dark' ? "text-[#B9B3C9]" : "text-[#1A1D24]")}>
                          Kurum Adı
                        </label>
                        <input
                          type="text"
                          required
                          value={contactForm.institution}
                          onChange={(e) => setContactForm({ ...contactForm, institution: e.target.value })}
                          placeholder="Örn: Bilge Koleji / Özel Fen Lisesi"
                          className={"w-full px-4 py-3.5 rounded-xl border transition-colors font-medium text-base focus:outline-none " + (
                            theme === 'dark' 
                              ? "bg-[#150C2C]/80 border-white/10 text-[#E2E8F0] placeholder-white/55 focus:border-[#FF5A4D] focus:ring-2 focus:ring-[#FF5A4D]/20" 
                              : "bg-[#F6F4FB] border-[#E3E6EB] text-[#1A1D24] placeholder-[#68707D]/70 focus:border-[#FF5A4D]"
                          )}
                        />
                      </div>
                      <div>
                        <label className={"block text-[13px] font-bold uppercase tracking-wider mb-2 " + (theme === 'dark' ? "text-[#B9B3C9]" : "text-[#1A1D24]")}>
                          Yetkili Adı Soyadı
                        </label>
                        <input
                          type="text"
                          required
                          value={contactForm.name}
                          onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                          placeholder="Örn: Dr. Ahmet Yılmaz (Kurucu / Müdür)"
                          className={"w-full px-4 py-3.5 rounded-xl border transition-colors font-medium text-base focus:outline-none " + (
                            theme === 'dark' 
                              ? "bg-[#150C2C]/80 border-white/10 text-[#E2E8F0] placeholder-white/55 focus:border-[#FF5A4D] focus:ring-2 focus:ring-[#FF5A4D]/20" 
                              : "bg-[#F6F4FB] border-[#E3E6EB] text-[#1A1D24] placeholder-[#68707D]/70 focus:border-[#FF5A4D]"
                          )}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div>
                        <label className={"block text-[13px] font-bold uppercase tracking-wider mb-2 " + (theme === 'dark' ? "text-[#B9B3C9]" : "text-[#1A1D24]")}>
                          Kurumsal E-Posta Adresi
                        </label>
                        <input
                          type="email"
                          required
                          value={contactForm.email}
                          onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                          placeholder="yonetim@kolej.k12.tr"
                          className={"w-full px-4 py-3.5 rounded-xl border transition-colors font-medium text-base focus:outline-none " + (
                            theme === 'dark' 
                              ? "bg-[#150C2C]/80 border-white/10 text-[#E2E8F0] placeholder-white/55 focus:border-[#FF5A4D] focus:ring-2 focus:ring-[#FF5A4D]/20" 
                              : "bg-[#F6F4FB] border-[#E3E6EB] text-[#1A1D24] placeholder-[#68707D]/70 focus:border-[#FF5A4D]"
                          )}
                        />
                      </div>
                      <div>
                        <label className={"block text-[13px] font-bold uppercase tracking-wider mb-2 " + (theme === 'dark' ? "text-[#B9B3C9]" : "text-[#1A1D24]")}>
                          İletişim / Telefon Numarası
                        </label>
                        <input
                          type="tel"
                          required
                          value={contactForm.phone}
                          onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                          placeholder="+90 (5XX) XXX XX XX"
                          className={"w-full px-4 py-3.5 rounded-xl border transition-colors font-medium text-base tracking-wide focus:outline-none " + (
                            theme === 'dark' 
                              ? "bg-[#150C2C]/80 border-white/10 text-[#E2E8F0] placeholder-white/55 focus:border-[#FF5A4D] focus:ring-2 focus:ring-[#FF5A4D]/20" 
                              : "bg-[#F6F4FB] border-[#E3E6EB] text-[#1A1D24] placeholder-[#68707D]/70 focus:border-[#FF5A4D]"
                          )}
                        />
                      </div>
                    </div>

                    <div>
                      <label className={"block text-[13px] font-bold uppercase tracking-wider mb-2 " + (theme === 'dark' ? "text-[#B9B3C9]" : "text-[#1A1D24]")}>
                        Kurum Türü
                      </label>
                      <Segmented id="tur" options={['Özel Okul', 'Dershane', 'Devlet Okulu']} value={contactForm.institutionType} onPick={(v) => setContactForm({ ...contactForm, institutionType: v })} />
                    </div>

                    <div>
                      <label className={"block text-[13px] font-bold uppercase tracking-wider mb-2 " + (theme === 'dark' ? "text-[#B9B3C9]" : "text-[#1A1D24]")}>
                        Tahmini Öğrenci / Lisans Kapasitesi
                      </label>
                      <Segmented id="kapasite" options={['100 - 500 Öğrenci', '500 - 1500 Öğrenci', '1500+ Öğrenci']} value={contactForm.capacity} onPick={(v) => setContactForm({ ...contactForm, capacity: v })} />
                    </div>

                    <div>
                      <label className={"block text-[13px] font-bold uppercase tracking-wider mb-2 " + (theme === 'dark' ? "text-[#B9B3C9]" : "text-[#1A1D24]")}>
                        Kurumsal Talep / Mesajınız
                      </label>
                      <textarea
                        required
                        rows={3}
                        value={contactForm.message}
                        onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                        placeholder="Kurumunuz için demo takvimi, pilot çalışma planı veya müfredat entegrasyonu talebinizi paylaşın..."
                        className={"w-full px-4 py-3.5 rounded-xl border transition-colors font-medium text-base focus:outline-none " + (
                          theme === 'dark' 
                            ? "bg-[#150C2C]/80 border-white/10 text-[#E2E8F0] placeholder-white/55 focus:border-[#8B6CFF] focus:ring-2 focus:ring-[#8B6CFF]/20" 
                            : "bg-[#F6F4FB] border-[#E3E6EB] text-[#1A1D24] placeholder-[#68707D]/70 focus:border-[#5B3FD9]"
                        )}
                      />
                    </div>

                    <button
                      type="submit"
                      className="relative group/btn overflow-hidden w-full py-4 rounded-full text-white font-bold text-sm uppercase tracking-widest flex items-center justify-center gap-2.5 transition-all duration-300 hover:scale-[1.01] active:scale-[0.99] bg-gradient-to-r from-[#120826] via-[#2D1254] to-[#140828] border border-[#8B5CF6]/50 hover:border-[#C084FC] shadow-[0_8px_30px_rgba(139,92,246,0.35)] hover:shadow-[0_12px_40px_rgba(168,85,247,0.65)]"
                    >
                      <div className="absolute inset-0 bg-radial-gradient from-[#8B5CF6]/20 via-transparent to-transparent opacity-70 group-hover/btn:opacity-100 transition-opacity pointer-events-none" />
                      <div className="absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/btn:translate-x-[250%] transition-transform duration-1000 ease-out pointer-events-none" />
                      <Building2 size={18} className="transition-transform duration-300 group-hover/btn:scale-110 text-purple-300 relative z-10" />
                      <span className="relative z-10 tracking-wider text-[#E2E8F0] group-hover/btn:text-white font-bold">Kurumsal Demo ve Bilgi Talebi Oluştur</span>
                    </button>
                  </form>
                )}
              </div>
              </div>
            </div>

          </div>
        </section>

      </main>

      {/* FOOTER */}
      <footer className={"border-t pt-20 pb-12 relative z-10 reveal-on-scroll " + (theme === 'dark' ? "border-white/[0.08] bg-[#0A0515]/95 backdrop-blur-md" : "border-[#E3E6EB] bg-white shadow-sm")}>
        <div className="max-w-7xl mx-auto px-6">
          <div className={"grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12 pb-16 border-b " + (theme === 'dark' ? "border-white/[0.06]" : "border-[#E3E6EB]")}>
            
            {/* Col 1: Brand & Bio */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center gap-3">
                <svg width="36" height="36" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M 78 28 A 36 36 0 1 0 78 72" stroke={theme === 'dark' ? "#E2E8F0" : "#1A1D24"} strokeWidth="16" />
                  <circle cx="78" cy="28" r="8" fill="#5B3FD9" />
                  <circle cx="78" cy="72" r="8" fill="#FF5A4D" />
                  <circle cx="45" cy="40" r="10" fill={theme === 'dark' ? "#E2E8F0" : "#1A1D24"} />
                  <path d="M 25 68 A 20 20 0 0 1 65 68 Z" fill={theme === 'dark' ? "#E2E8F0" : "#1A1D24"} />
                </svg>
                <span className={"text-2xl font-black tracking-widest font-sans " + (theme === 'dark' ? "text-[#E2E8F0]" : "text-[#1A1D24]")}>OLTVIΛ</span>
              </div>
              <p className={(theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C]") + " text-base max-w-md leading-relaxed"}>
                Yapay zekanın bilişsel gücüyle her öğrenciye özel Sokratik eğitim ekosistemi. Sıfır sapma, yüksek motivasyon ve hedefe tam odaklanma.
              </p>
              <div className="pt-2 text-[13px] font-mono text-[var(--violet-t)] tracking-widest uppercase">
                BEYOND WHAT YOU KNOW
              </div>
            </div>

            {/* Col 2: Platform Links */}
            <div>
              <h4 className={"text-[13px] font-bold uppercase tracking-[0.25em] mb-4 " + (theme === 'dark' ? "text-white" : "text-[#1A1D24]")}>Platform</h4>
              <ul className={"space-y-3 text-[15px] " + (theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C]")}>
                <li><a href="#ozellikler" className="hover:text-[var(--coral-t)] transition-colors">Sokratik Mentör</a></li>
                <li><a href="#ozellikler" className="hover:text-[var(--coral-t)] transition-colors">Hedef Rotası Analizi</a></li>
                <li><a href="#ozellikler" className="hover:text-[var(--coral-t)] transition-colors">Performans Çarkı (Flywheel)</a></li>
                <li><a href="#ozellikler" className="hover:text-[var(--coral-t)] transition-colors">Streak & Liderlik Tablosu</a></li>
                <li><a href="#girisler" className="hover:text-[var(--coral-t)] transition-colors">Giriş Portalları</a></li>
              </ul>
            </div>

            {/* Col 3: Kurumsal Links */}
            <div>
              <h4 className={"text-[13px] font-bold uppercase tracking-[0.25em] mb-4 " + (theme === 'dark' ? "text-white" : "text-[#1A1D24]")}>Kurumsal</h4>
              <ul className={"space-y-3 text-[15px] " + (theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C]")}>
                <li><a href="#misyonumuz" className="hover:text-[var(--violet-t)] transition-colors">Misyonumuz</a></li>
                <li><a href="#sss" className="hover:text-[var(--violet-t)] transition-colors">Sıkça Sorulan Sorular</a></li>
                <li><a href="#yasal" className="hover:text-[var(--violet-t)] transition-colors">Yasal İlkeler</a></li>
                <li><a href="#iletisim" className="hover:text-[var(--violet-t)] transition-colors">Bize Ulaşın</a></li>
                <li><a href="#girisler" className="hover:text-[var(--violet-t)] transition-colors">Kurumsal Yönetici Paneli</a></li>
              </ul>
            </div>

            {/* Col 4: Yasal & Güvenlik Links */}
            <div>
              <h4 className={"text-[13px] font-bold uppercase tracking-[0.25em] mb-4 " + (theme === 'dark' ? "text-white" : "text-[#1A1D24]")}>Yasal & Güvenlik</h4>
              <ul className={"space-y-3 text-[15px] " + (theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C]")}>
                <li>
                  <button 
                    onClick={() => {
                      setLegalTab('terms');
                      document.getElementById('yasal')?.scrollIntoView({ behavior: 'smooth' });
                    }} 
                    className={(theme === 'dark' ? "hover:text-[#E2E8F0]" : "hover:text-[#1A1D24]") + " transition-colors text-left"}
                  >
                    Kullanım Şartları
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => {
                      setLegalTab('conditions');
                      document.getElementById('yasal')?.scrollIntoView({ behavior: 'smooth' });
                    }} 
                    className={(theme === 'dark' ? "hover:text-[#E2E8F0]" : "hover:text-[#1A1D24]") + " transition-colors text-left"}
                  >
                    Şartlar ve Koşullar
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => {
                      setLegalTab('privacy');
                      document.getElementById('yasal')?.scrollIntoView({ behavior: 'smooth' });
                    }} 
                    className={(theme === 'dark' ? "hover:text-[#E2E8F0]" : "hover:text-[#1A1D24]") + " transition-colors text-left"}
                  >
                    Gizlilik Politikası
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => {
                      setLegalTab('privacy');
                      document.getElementById('yasal')?.scrollIntoView({ behavior: 'smooth' });
                    }} 
                    className={(theme === 'dark' ? "hover:text-[#E2E8F0]" : "hover:text-[#1A1D24]") + " transition-colors text-left"}
                  >
                    KVKK Aydınlatma Metni
                  </button>
                </li>
              </ul>
            </div>

          </div>

          <div className={"pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-[13px] " + (theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C] font-medium")}>
            <div>
              © {new Date().getFullYear()} OLTVIA INC. TÜM HAKLARI SAKLIDIR.
            </div>
            <div className="flex items-center gap-6">
              <span className="flex items-center gap-1.5 text-[var(--emerald-t)]">
                <Shield className="w-3.5 h-3.5" /> KVKK & GDPR Uyumlu
              </span>
              <span className={theme === 'dark' ? "text-[#B9B3C9]" : "text-[#4A4F5C]"}>256-Bit Uçtan Uca Şifreleme</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}