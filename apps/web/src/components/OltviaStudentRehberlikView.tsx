"use client";
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HeartHandshake,
  Calendar,
  Clock,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  FileText,
  Download,
  Mail,
  User,
  Coffee,
  Play,
  Pause,
  RotateCcw,
  Wind,
  Smile,
  ShieldCheck,
  ChevronRight,
  ChevronLeft,
  X,
  Send,
  MessageSquare,
  Bookmark,
  Compass,
  Award,
  ExternalLink,
  Volume2,
  VolumeX,
} from 'lucide-react';
import OltviaPdrTechniquesWorkshop from './OltviaPdrTechniquesWorkshop';

export interface RehberlikUi {
  isDark: boolean;
  tp: string;
  ts: string;
  card?: string;
  line: string;
  soft: string;
  glass?: React.CSSProperties;
}

export interface PdrDocument {
  id: string;
  title: string;
  category: 'program' | 'not' | 'evrak' | 'rehber';
  categoryBadge: string;
  date: string;
  author: string;
  fileSize: string;
  description: string;
  isImportant?: boolean;
}

export interface AppointmentSlot {
  time: string;
  isAvailable: boolean;
  room: string;
}

export interface ActiveAppointment {
  id: string;
  counselorName: string;
  date: string;
  time: string;
  topic: string;
  room: string;
  status: 'onaylandi' | 'beklemede';
  note?: string;
}

const INITIAL_DOCUMENTS: PdrDocument[] = [
  {
    id: 'doc-1',
    title: '12. Sınıf TYT-AYT Kişiselleştirilmiş Haftalık Çalışma Takvimi',
    category: 'program',
    categoryBadge: 'Haftalık Program',
    date: '27 Kas 2026',
    author: 'Uzm. Psk. Dan. Zeynep Kaya',
    fileSize: '2.4 MB PDF',
    description: 'Arda için özel olarak hazırlanan, matematik netlerini artırmaya yönelik blok çalışma ve deneme dağılım çizelgesi.',
    isImportant: true,
  },
  {
    id: 'doc-2',
    title: 'Sınav Kaygısı, Dikkat Hataları ve Zihinsel Odaklanma Rehberi',
    category: 'rehber',
    categoryBadge: 'Strateji Rehberi',
    date: '25 Kas 2026',
    author: 'OLTVIA PDR Zümresi',
    fileSize: '3.8 MB PDF',
    description: 'Sınav anında kalp atışını dengeleme, turlama tekniği ve çeldirici şıklarla başa çıkma stratejileri.',
    isImportant: false,
  },
  {
    id: 'doc-3',
    title: 'YKS 2027 Hedef Belirleme & Üniversite Bölüm Analiz Formu',
    category: 'evrak',
    categoryBadge: 'Resmi Form',
    date: '20 Kas 2026',
    author: 'Rehberlik Koordinatörlüğü',
    fileSize: '1.2 MB PDF',
    description: 'Öğrencinin hedeflediği tıp/mühendislik programları için gereken tahmini net ve başarı sıralaması tablosu.',
    isImportant: false,
  },
  {
    id: 'doc-4',
    title: 'Son Kurumsal Deneme PDR Bireysel Değerlendirme Notu',
    category: 'not',
    categoryBadge: 'Özel Not',
    date: '18 Kas 2026',
    author: 'Uzm. Psk. Dan. Zeynep Kaya',
    fileSize: '850 KB PDF',
    description: 'Fen bilimlerindeki istikrarlı artış analizi ve Türkçe paragraf hızını artırmaya dair tavsiyeler.',
    isImportant: true,
  },
];

const AVAILABLE_DAYS = [
  { date: '2026-11-30', label: '30 Kasım Pazartesi', slotsCount: 3 },
  { date: '2026-12-01', label: '1 Aralık Salı', slotsCount: 4 },
  { date: '2026-12-02', label: '2 Aralık Çarşamba', slotsCount: 2 },
  { date: '2026-12-03', label: '3 Aralık Perşembe', slotsCount: 5 },
  { date: '2026-12-04', label: '4 Aralık Cuma', slotsCount: 3 },
];

const DAY_SLOTS: Record<string, AppointmentSlot[]> = {
  '2026-11-30': [
    { time: '09:30 - 10:10', isAvailable: true, room: 'PDR Ofisi 204' },
    { time: '11:15 - 11:55', isAvailable: false, room: 'PDR Ofisi 204' },
    { time: '13:30 - 14:10', isAvailable: true, room: 'PDR Ofisi 204' },
    { time: '15:00 - 15:40', isAvailable: true, room: 'PDR Ofisi 204' },
  ],
  '2026-12-01': [
    { time: '10:00 - 10:40', isAvailable: true, room: 'PDR Ofisi 204' },
    { time: '11:00 - 11:40', isAvailable: true, room: 'PDR Ofisi 204' },
    { time: '14:00 - 14:40', isAvailable: true, room: 'PDR Ofisi 204' },
    { time: '15:30 - 16:10', isAvailable: true, room: 'PDR Ofisi 204' },
  ],
  '2026-12-02': [
    { time: '09:30 - 10:10', isAvailable: true, room: 'PDR Ofisi 204' },
    { time: '13:30 - 14:10', isAvailable: false, room: 'PDR Ofisi 204' },
    { time: '14:30 - 15:10', isAvailable: true, room: 'PDR Ofisi 204' },
  ],
  '2026-12-03': [
    { time: '10:00 - 10:40', isAvailable: true, room: 'PDR Ofisi 204' },
    { time: '11:15 - 11:55', isAvailable: true, room: 'PDR Ofisi 204' },
    { time: '13:30 - 14:10', isAvailable: true, room: 'PDR Ofisi 204' },
    { time: '14:30 - 15:10', isAvailable: true, room: 'PDR Ofisi 204' },
    { time: '16:00 - 16:40', isAvailable: true, room: 'PDR Ofisi 204' },
  ],
  '2026-12-04': [
    { time: '09:30 - 10:10', isAvailable: true, room: 'PDR Ofisi 204' },
    { time: '11:00 - 11:40', isAvailable: false, room: 'PDR Ofisi 204' },
    { time: '14:00 - 14:40', isAvailable: true, room: 'PDR Ofisi 204' },
  ],
};

const TOPIC_OPTIONS = [
  '🎯 YKS / TYT-AYT Bireysel Çalışma Programı',
  '🧘 Sınav Kaygısı & Motivasyon Yönetimi',
  '🎓 Üniversite ve Meslek Tercihi Danışmanlığı',
  '⏱️ Deneme Sınavlarında Süre & Strateji Yönetimi',
  '🤝 Bireysel Görüşme & Akademik Takip',
];

export default function OltviaStudentRehberlikView({ ui }: { ui: RehberlikUi }) {
  const isDark = ui.isDark;
  const cardBg = ui.card || (isDark ? 'rgba(20, 24, 38, 0.85)' : 'rgba(255, 255, 255, 0.85)');

  // Sub Tab Navigation
  const [activeTab, setActiveTab] = useState<'overview' | 'atolye' | 'randevu' | 'inbox' | 'breathing' | 'pomodoro'>('overview');

  // Mood / Ruh Hali Check-in
  const [selectedMood, setSelectedMood] = useState<string | null>(null);

  // --------------------------------------------------------------------------
  // KUTU NEFESİ EGZERSİZİ (4-4-4-4 Box Breathing)
  // --------------------------------------------------------------------------
  const [isBreathingRunning, setIsBreathingRunning] = useState<boolean>(false);
  const [breathingPhase, setBreathingPhase] = useState<'inhale' | 'hold' | 'exhale' | 'rest'>('inhale');
  const [phaseSeconds, setPhaseSeconds] = useState<number>(4);
  const [completedCycles, setCompletedCycles] = useState<number>(0);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isBreathingRunning) {
      interval = setInterval(() => {
        setPhaseSeconds((prev) => {
          if (prev <= 1) {
            // Bir sonraki faza geç
            if (breathingPhase === 'inhale') {
              setBreathingPhase('hold');
              return 4;
            } else if (breathingPhase === 'hold') {
              setBreathingPhase('exhale');
              return 4;
            } else if (breathingPhase === 'exhale') {
              setBreathingPhase('rest');
              return 4;
            } else {
              setBreathingPhase('inhale');
              setCompletedCycles((c) => c + 1);
              return 4;
            }
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isBreathingRunning, breathingPhase]);

  const toggleBreathing = () => {
    if (!isBreathingRunning) {
      setBreathingPhase('inhale');
      setPhaseSeconds(4);
    }
    setIsBreathingRunning((v) => !v);
  };

  const resetBreathing = () => {
    setIsBreathingRunning(false);
    setBreathingPhase('inhale');
    setPhaseSeconds(4);
    setCompletedCycles(0);
  };

  // --------------------------------------------------------------------------
  // PDR POMODORO ÇALIŞMA SAYACI
  // --------------------------------------------------------------------------
  const [pomoActive, setPomoActive] = useState<boolean>(false);
  const [pomoMode, setPomoMode] = useState<'work' | 'break'>('work');
  const [pomoSecondsLeft, setPomoSecondsLeft] = useState<number>(25 * 60);
  const [pomoCycleCount, setPomoCycleCount] = useState<number>(1);
  const [pomoAmbience, setPomoAmbience] = useState<boolean>(false);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (pomoActive && pomoSecondsLeft > 0) {
      interval = setInterval(() => {
        setPomoSecondsLeft((prev) => {
          if (prev <= 1) {
            if (pomoMode === 'work') {
              setPomoMode('break');
              return 5 * 60; // 5 dk mola
            } else {
              setPomoMode('work');
              setPomoCycleCount((c) => c + 1);
              return 25 * 60; // 25 dk çalışma
            }
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [pomoActive, pomoSecondsLeft, pomoMode]);

  const formatPomoTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // --------------------------------------------------------------------------
  // RANDEVU ALMA SİSTEMİ
  // --------------------------------------------------------------------------
  const [selectedDate, setSelectedDate] = useState<string>('2026-11-30');
  const [selectedSlot, setSelectedSlot] = useState<string>('09:30 - 10:10');
  const [selectedTopic, setSelectedTopic] = useState<string>(TOPIC_OPTIONS[0]);
  const [studentNote, setStudentNote] = useState<string>('');
  const [activeAppointments, setActiveAppointments] = useState<ActiveAppointment[]>([
    {
      id: 'app-1',
      counselorName: 'Uzm. Psk. Dan. Zeynep Kaya',
      date: '30 Kasım 2026',
      time: '09:30 - 10:10',
      topic: 'YKS / TYT-AYT Bireysel Çalışma Programı',
      room: 'PDR Ofisi 204',
      status: 'onaylandi',
      note: 'Matematik süre stratejisi ve kaynak dağılımı planlaması.',
    },
  ]);
  const [bookingToast, setBookingToast] = useState<string | null>(null);

  const handleBookAppointment = () => {
    const dayObj = AVAILABLE_DAYS.find((d) => d.date === selectedDate);
    const newApp: ActiveAppointment = {
      id: 'app-' + Date.now(),
      counselorName: 'Uzm. Psk. Dan. Zeynep Kaya',
      date: dayObj ? dayObj.label : selectedDate,
      time: selectedSlot,
      topic: selectedTopic,
      room: 'PDR Ofisi 204',
      status: 'onaylandi',
      note: studentNote || 'Öğrenci randevu talebi onaylandı.',
    };

    setActiveAppointments([newApp, ...activeAppointments]);
    setStudentNote('');
    setBookingToast(`${newApp.date} saat ${newApp.time} randevunuz başarıyla oluşturuldu.`);
    setTimeout(() => setBookingToast(null), 4500);
  };

  // --------------------------------------------------------------------------
  // GELEN KUTUSU & BELGE GÖRÜNTÜLEME
  // --------------------------------------------------------------------------
  const [selectedDoc, setSelectedDoc] = useState<PdrDocument | null>(null);

  return (
    <div className="space-y-6 pb-16 select-none">
      {/* Toast Bildirimi */}
      <AnimatePresence>
        {bookingToast && (
          <motion.div
            initial={{ opacity: 0, y: -30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -30 }}
            className="fixed top-24 right-8 z-[100] px-5 py-3.5 rounded-2xl bg-emerald-600 text-white font-bold text-xs shadow-2xl flex items-center gap-2.5 border border-emerald-400/30"
          >
            <CheckCircle2 size={18} />
            <span>{bookingToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── ÜST BAŞLIK VE HIZLI SEKMELER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-black uppercase tracking-wider bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/25">
              Öğrenci Destek & PDR
            </span>
            <span className="text-xs font-bold text-slate-600 dark:text-slate-400">• Psikolojik Danışmanlık & Zihin Sağlığı</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight" style={{ color: ui.tp }}>
            Rehberlik & Psikolojik Danışmanlık (PDR)
          </h2>
        </div>

        {/* Sekme Butonları */}
        <div
          className="flex items-center gap-1.5 p-1 rounded-2xl border overflow-x-auto"
          style={{ backgroundColor: ui.soft, borderColor: ui.line }}
        >
          {[
            { id: 'overview', label: 'Genel Bakış', icon: HeartHandshake },
            { id: 'atolye', label: 'Psikolojik Teknikler & Atölye', icon: Sparkles, badge: '11 Teknik' },
            { id: 'randevu', label: 'Randevu Al', icon: Calendar },
            { id: 'inbox', label: 'PDR Gelen Kutusu', icon: Mail, badge: INITIAL_DOCUMENTS.length },
            { id: 'breathing', label: 'Nefes Egzersizi', icon: Wind },
            { id: 'pomodoro', label: 'PDR Pomodoro', icon: Coffee },
          ].map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                      isSelected ? 'bg-white/25 text-white' : 'bg-purple-500/20 text-purple-700 dark:text-purple-300'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ====================================================================
          1. GÜNÜN MOTİVASYON SÖZÜ & ZİHİN DURUMU KARTI
          ==================================================================== */}
      <div
        className="rounded-3xl p-6 sm:p-8 border shadow-xl relative overflow-hidden"
        style={{
          background: isDark
            ? 'linear-gradient(135deg, rgba(30, 27, 75, 0.75) 0%, rgba(15, 23, 42, 0.95) 100%)'
            : 'linear-gradient(135deg, rgba(238, 242, 255, 0.9) 0%, rgba(248, 250, 252, 0.98) 100%)',
          borderColor: isDark ? 'rgba(124, 58, 237, 0.35)' : 'rgba(124, 58, 237, 0.2)',
        }}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-purple-500 animate-ping" />
              <span className="text-xs font-black uppercase tracking-wider text-purple-700 dark:text-purple-400">
                Günün Motivasyon Sözü • 27 Kasım 2026
              </span>
            </div>
            <p
              className="text-lg sm:text-xl font-black italic tracking-tight leading-relaxed"
              style={{ color: ui.tp }}
            >
              "Büyük başarılar, her gün atılan ve kimsenin görmediği küçük, sakin ve sabırlı adımların sonucudur. Zorlandığın an, zihninin yeni bir sınır aştığı andır."
            </p>
            <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
              — Uzm. Psk. Dan. Zeynep Kaya (PDR Zümre Başkanı)
            </p>
          </div>

          {/* Ruh Hali Check-in */}
          <div
            className="p-4 rounded-2xl border flex flex-col gap-2.5 shrink-0"
            style={{ backgroundColor: ui.soft, borderColor: ui.line }}
          >
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">Bugün zihnin nasıl hissediyor?</span>
            <div className="flex items-center gap-2">
              {[
                { emoji: '🔥', label: 'Enerjik' },
                { emoji: '🧘', label: 'Dingin' },
                { emoji: '🤯', label: 'Yoğun' },
                { emoji: '😴', label: 'Yorgun' },
              ].map((m) => (
                <button
                  key={m.label}
                  onClick={() => setSelectedMood(m.label)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                    selectedMood === m.label
                      ? 'bg-purple-600 text-white border-purple-400 shadow-md'
                      : 'border-slate-200 dark:border-transparent text-slate-700 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                  style={{
                    backgroundColor: selectedMood === m.label ? undefined : isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
                  }}
                >
                  <span>{m.emoji}</span>
                  <span className="hidden sm:inline">{m.label}</span>
                </button>
              ))}
            </div>
            {selectedMood && (
              <span className="text-[10.5px] font-bold text-emerald-700 dark:text-emerald-400">
                ✓ Ruh halin rehberlik takibine kaydedildi.
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ── PSİKOLOJİK TEKNİKLER & ATÖLYE BANNER KARTI (GENEL BAKIŞ MODU) ── */}
      {activeTab === 'overview' && (
        <div
          onClick={() => setActiveTab('atolye')}
          className="p-6 sm:p-7 rounded-3xl border shadow-lg relative overflow-hidden cursor-pointer group transition-all duration-300 hover:scale-[1.01]"
          style={{
            background: isDark
              ? 'linear-gradient(135deg, rgba(88, 28, 135, 0.45) 0%, rgba(15, 23, 42, 0.95) 100%)'
              : 'linear-gradient(135deg, rgba(243, 232, 255, 0.95) 0%, rgba(255, 255, 255, 0.98) 100%)',
            borderColor: isDark ? 'rgba(168, 85, 247, 0.35)' : 'rgba(168, 85, 247, 0.25)',
          }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 relative z-10">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-purple-600 text-white flex items-center justify-center font-black text-2xl shadow-xl shadow-purple-600/30 shrink-0 group-hover:rotate-6 transition-transform">
                🧠
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-purple-600 text-white shadow-sm">
                    11 Bilimsel Teknik
                  </span>
                  <span className="text-xs font-bold text-purple-700 dark:text-purple-400">
                    Nefes • Topraklama • Bilişsel Ayrışma • Gestalt
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black tracking-tight" style={{ color: ui.tp }}>
                  Psikolojik Teknikler & İnteraktif Uygulama Atölyesi
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 font-medium max-w-xl mt-0.5">
                  Kutu Nefesi, 4-7-8, Diyafram, PMR Kas Gevşetme, 5-4-3-2-1 Topraklama, ABC Düşünce Kaydı, STOP, Bilişsel Ayrışma, Endişe Saati, Boş Sandalye ve Mucize Soru modülleri.
                </p>
              </div>
            </div>

            <button
              onClick={() => setActiveTab('atolye')}
              className="px-5 py-3 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-black text-xs flex items-center gap-2 shadow-lg shadow-purple-600/30 group-hover:scale-105 transition-all shrink-0 cursor-pointer"
            >
              <span>Atölyeye Gir & Uygula</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* ── PSİKOLOJİK TEKNİKLER & ATÖLYE TAM SAYFA MODÜLÜ ── */}
      {activeTab === 'atolye' && (
        <OltviaPdrTechniquesWorkshop ui={ui} />
      )}

      {/* ====================================================================
          2. GENEL BAKIŞ & REHBERLİK DANIŞMAN PROFİLİ + YAN KARTLAR
          ==================================================================== */}
      {(activeTab === 'overview' || activeTab === 'randevu') && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Danışman Profil Kartı */}
          <div
            className="lg:col-span-1 rounded-3xl p-6 sm:p-7 border shadow-sm flex flex-col justify-between"
            style={{ backgroundColor: cardBg, borderColor: ui.line }}
          >
            <div>
              <div className="flex items-center gap-4 mb-4 pb-4 border-b" style={{ borderColor: ui.line }}>
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center font-black text-xl text-white shadow-lg shrink-0"
                  style={{ background: 'linear-gradient(135deg, #A855F7 0%, #6366F1 100%)' }}
                >
                  ZK
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-black" style={{ color: ui.tp }}>
                      Zeynep Kaya
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-400 border border-purple-200 dark:border-purple-500/25">
                      PDR
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Uzm. Psikolojik Danışman & YKS Koçu
                  </p>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-500 mt-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Ofisinde • Görüşmeye Açık</span>
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between py-1 border-b" style={{ borderColor: ui.line }}>
                  <span className="text-slate-600 dark:text-slate-400 font-medium">Ofis / Oda:</span>
                  <span className="font-bold" style={{ color: ui.tp }}>PDR Binası Kat 2 • No: 204</span>
                </div>
                <div className="flex items-center justify-between py-1 border-b" style={{ borderColor: ui.line }}>
                  <span className="text-slate-600 dark:text-slate-400 font-medium">E-posta:</span>
                  <span className="font-bold text-purple-700 dark:text-purple-400">zeynep.kaya@oltvia.k12.tr</span>
                </div>
                <div className="flex items-center justify-between py-1 border-b" style={{ borderColor: ui.line }}>
                  <span className="text-slate-600 dark:text-slate-400 font-medium">Dahili Telefon:</span>
                  <span className="font-bold font-mono" style={{ color: ui.tp }}>142</span>
                </div>
                <div className="flex items-center justify-between py-1">
                  <span className="text-slate-600 dark:text-slate-400 font-medium">Danışmanlık Şubesi:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-500">12. Sınıflar (YKS Sayısal)</span>
                </div>
              </div>

              {/* Danışmanın Notu */}
              <div
                className="mt-5 p-3.5 rounded-2xl border text-xs leading-relaxed"
                style={{ backgroundColor: ui.soft, borderColor: ui.line }}
              >
                <span className="font-bold text-purple-700 dark:text-purple-400 block mb-1">💬 Zeynep Hocanın Sana Notu:</span>
                <p className="text-slate-700 dark:text-slate-300 font-medium">
                  "Arda, son kurumsal denemedeki fen netlerin harika gidiyor. Matematikte süre kaybını önlemek için hazırladığım kişisel turlama stratejisi föyünü gelen kutuna ekledim."
                </p>
              </div>
            </div>

            <button
              onClick={() => setActiveTab('randevu')}
              className="mt-6 w-full py-3 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-black text-xs shadow-md shadow-purple-600/30 transition-all hover:scale-[1.02] cursor-pointer flex items-center justify-center gap-2"
            >
              <Calendar size={15} />
              <span>Görüşme Randevusu Al</span>
            </button>
          </div>

          {/* Aktif Randevular & Takvim Alanı */}
          <div
            className="lg:col-span-2 rounded-3xl p-6 sm:p-7 border shadow-sm flex flex-col justify-between"
            style={{ backgroundColor: cardBg, borderColor: ui.line }}
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b mb-5" style={{ borderColor: ui.line }}>
                <div className="flex items-center gap-2.5">
                  <Calendar className="text-purple-600 dark:text-purple-400" size={18} />
                  <h3 className="text-base font-black" style={{ color: ui.tp }}>
                    Rehberlik Randevu Takvimi
                  </h3>
                </div>
                <span className="text-xs font-bold text-purple-700 dark:text-purple-400">
                  {AVAILABLE_DAYS.length} Gün Randevuya Açık
                </span>
              </div>

              {/* Gün Seçimi */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mb-5">
                {AVAILABLE_DAYS.map((day) => (
                  <button
                    key={day.date}
                    onClick={() => {
                      setSelectedDate(day.date);
                      const firstSlot = DAY_SLOTS[day.date]?.find((s) => s.isAvailable)?.time;
                      if (firstSlot) setSelectedSlot(firstSlot);
                    }}
                    className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                      selectedDate === day.date
                        ? 'bg-purple-600 text-white border-purple-400 shadow-md'
                        : 'text-slate-700 dark:text-slate-400 hover:bg-black/5 dark:hover:bg-white/5'
                    }`}
                    style={{
                      borderColor: selectedDate === day.date ? undefined : ui.line,
                      backgroundColor: selectedDate === day.date ? undefined : ui.soft,
                    }}
                  >
                    <span className="text-[11px] font-black block">{day.label.split(' ')[0]} {day.label.split(' ')[1]}</span>
                    <span className="text-[10px] font-semibold opacity-80 block mt-0.5">{day.label.split(' ')[2]}</span>
                    <span className="text-[9.5px] font-bold text-emerald-600 dark:text-emerald-400 block mt-1">{day.slotsCount} Boş Slot</span>
                  </button>
                ))}
              </div>

              {/* Saat Slotları */}
              <div className="space-y-2 mb-5">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-400 block mb-2">Müsait Saat Dilimleri:</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {(DAY_SLOTS[selectedDate] || []).map((slot, i) => (
                    <button
                      key={i}
                      disabled={!slot.isAvailable}
                      onClick={() => setSelectedSlot(slot.time)}
                      className={`p-2.5 rounded-xl border text-xs font-mono font-bold transition-all ${
                        !slot.isAvailable
                          ? 'opacity-30 cursor-not-allowed border-dashed'
                          : selectedSlot === slot.time
                          ? 'bg-emerald-600 text-white border-emerald-400 shadow-sm'
                          : 'hover:border-purple-400 cursor-pointer'
                      }`}
                      style={{
                        borderColor: selectedSlot === slot.time ? undefined : ui.line,
                        backgroundColor: selectedSlot === slot.time ? undefined : ui.soft,
                        color: selectedSlot === slot.time ? '#FFF' : ui.tp,
                      }}
                    >
                      <span>{slot.time}</span>
                      <span className="block text-[9.5px] font-sans font-medium text-slate-600 dark:text-slate-400 mt-0.5">
                        {slot.isAvailable ? '✓ Müsait' : '✗ Dolu'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Randevu Konusu Seçimi */}
              <div className="space-y-3">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-400 block">Görüşme Konusu:</span>
                <div className="flex flex-wrap gap-2">
                  {TOPIC_OPTIONS.map((t) => (
                    <button
                      key={t}
                      onClick={() => setSelectedTopic(t)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        selectedTopic === t
                          ? 'bg-purple-600 text-white border-purple-400 shadow-sm'
                          : 'border-transparent text-slate-700 dark:text-slate-400 hover:bg-black/5 dark:hover:bg-white/5'
                      }`}
                      style={{
                        backgroundColor: selectedTopic === t ? undefined : ui.soft,
                        borderColor: selectedTopic === t ? undefined : ui.line,
                      }}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={studentNote}
                  onChange={(e) => setStudentNote(e.target.value)}
                  placeholder="Danışmanına eklemek istediğin bir not var mı? (İsteğe bağlı)..."
                  className="w-full p-3 rounded-xl border text-xs font-semibold outline-none mt-2"
                  style={{ backgroundColor: ui.soft, borderColor: ui.line, color: ui.tp }}
                />
              </div>
            </div>

            {/* Randevu Onay & Aktif Randevum Barı */}
            <div className="mt-6 pt-5 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-4" style={{ borderColor: ui.line }}>
              {activeAppointments.length > 0 && (
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                    <CheckCircle2 size={18} />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase text-emerald-600 dark:text-emerald-500">Yaklaşan Randevun:</span>
                    <p className="text-xs font-black" style={{ color: ui.tp }}>
                      {activeAppointments[0].date} • {activeAppointments[0].time}
                    </p>
                    <span className="text-[10.5px] text-slate-600 dark:text-slate-400 font-medium">{activeAppointments[0].room}</span>
                  </div>
                </div>
              )}

              <button
                onClick={handleBookAppointment}
                className="px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-lg shadow-emerald-600/30 transition-all hover:scale-105 cursor-pointer flex items-center justify-center gap-2"
              >
                <CheckCircle2 size={16} />
                <span>Randevuyu Kesinleştir</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          3. PDR GELEN KUTUSU (NOTLAR, PDF'LER, EVRAKLAR)
          ==================================================================== */}
      {(activeTab === 'overview' || activeTab === 'inbox') && (
        <div
          className="rounded-3xl p-6 sm:p-7 border shadow-sm space-y-5"
          style={{ backgroundColor: cardBg, borderColor: ui.line }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b" style={{ borderColor: ui.line }}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                <Mail size={18} />
              </div>
              <div>
                <h3 className="text-base font-black tracking-tight" style={{ color: ui.tp }}>
                  PDR Gelen Kutusu & Rehberlik Evrakları
                </h3>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Rehberlik servisinin sana özel gönderdiği çalışma föyleri, değerlendirme formları ve resmi evraklar
                </p>
              </div>
            </div>

            <span className="px-3 py-1 rounded-full text-xs font-black bg-purple-100 dark:bg-purple-500/15 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-500/25">
              {INITIAL_DOCUMENTS.length} Doküman Mevcut
            </span>
          </div>

          {/* Doküman Listesi */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {INITIAL_DOCUMENTS.map((doc) => (
              <div
                key={doc.id}
                className="p-5 rounded-2xl border flex flex-col justify-between transition-all hover:scale-[1.01] shadow-sm"
                style={{ backgroundColor: ui.soft, borderColor: ui.line }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase bg-purple-600 text-white">
                      {doc.categoryBadge}
                    </span>
                    <span className="text-[11px] font-mono font-semibold text-slate-600 dark:text-slate-400">
                      {doc.date} • {doc.fileSize}
                    </span>
                  </div>

                  <h4 className="text-sm font-black line-clamp-2" style={{ color: ui.tp }}>
                    {doc.title}
                  </h4>

                  <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-2 mt-2 leading-relaxed font-medium">
                    {doc.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t flex items-center justify-between gap-2" style={{ borderColor: ui.line }}>
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 truncate">
                    ✍️ {doc.author}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSelectedDoc(doc)}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold border hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
                      style={{ borderColor: ui.line, color: ui.tp }}
                    >
                      İncele
                    </button>
                    <button
                      onClick={() => alert(`"${doc.title}" başarıyla indirildi.`)}
                      className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer transition-transform hover:scale-105"
                    >
                      <Download size={13} />
                      <span>İndir</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ====================================================================
          4. İNTERAKTİF NEFES ALMA & VERME EGZERSİZİ (KUTU NEFESİ)
          ==================================================================== */}
      {(activeTab === 'overview' || activeTab === 'breathing') && (
        <div
          className="rounded-3xl p-6 sm:p-8 border shadow-sm relative overflow-hidden"
          style={{
            background: isDark
              ? 'radial-gradient(ellipse at 50% 50%, rgba(30, 27, 75, 0.9) 0%, rgba(13, 15, 23, 0.98) 100%)'
              : 'radial-gradient(ellipse at 50% 50%, rgba(243, 232, 255, 0.8) 0%, rgba(255, 255, 255, 1) 100%)',
            borderColor: ui.line,
          }}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b" style={{ borderColor: ui.line }}>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
                  Sakinleşme & Odak
                </span>
                <span className="text-xs font-bold text-slate-600 dark:text-slate-400">• Kutu Nefesi (4-4-4-4 Tekniği)</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-black tracking-tight" style={{ color: ui.tp }}>
                Zihinsel Dinginlik & Nefes Egzersizi
              </h3>
              <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400 mt-1 max-w-xl">
                Sınav öncesi kaygıyı düşüren, kalp atış ritmini dengeleyen ve parasempatik sinir sistemini aktive eden 4 saniyelik nefes egzersizi.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="px-3.5 py-1.5 rounded-2xl border text-xs font-bold flex items-center gap-2" style={{ backgroundColor: ui.soft, borderColor: ui.line, color: ui.tp }}>
                <span className="text-slate-700 dark:text-slate-300">Tamamlanan Döngü:</span>
                <strong className="text-emerald-600 dark:text-emerald-400 font-mono text-sm">{completedCycles}</strong>
              </span>

              <button
                onClick={toggleBreathing}
                className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-lg shadow-emerald-600/30 transition-all hover:scale-105 cursor-pointer flex items-center gap-2"
              >
                {isBreathingRunning ? <Pause size={14} /> : <Play size={14} fill="currentColor" />}
                <span>{isBreathingRunning ? 'Duraklat' : 'Egzersizi Başlat'}</span>
              </button>

              {completedCycles > 0 && (
                <button
                  onClick={resetBreathing}
                  className="p-2.5 rounded-2xl border text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  style={{ borderColor: ui.line }}
                  title="Sıfırla"
                >
                  <RotateCcw size={15} />
                </button>
              )}
            </div>
          </div>

          {/* Nefes Animasyonu Görsel Sahnesi */}
          <div className="py-10 flex flex-col items-center justify-center relative select-none">
            {/* Genişleyen & Daralan Dinamik Balon */}
            <div className="relative w-64 h-64 flex items-center justify-center">
              {/* Dış Işık Halkası */}
              <motion.div
                animate={{
                  scale:
                    breathingPhase === 'inhale'
                      ? 1.35
                      : breathingPhase === 'hold'
                      ? 1.35
                      : 0.95,
                  opacity: isBreathingRunning ? [0.4, 0.8, 0.4] : 0.2,
                }}
                transition={{
                  duration: 4,
                  ease: 'easeInOut',
                }}
                className="absolute inset-0 rounded-full bg-emerald-500/20 blur-2xl pointer-events-none"
              />

              {/* Ana Sıvı Küre */}
              <motion.div
                animate={{
                  scale:
                    breathingPhase === 'inhale'
                      ? 1.25
                      : breathingPhase === 'hold'
                      ? 1.25
                      : 0.85,
                }}
                transition={{
                  duration: 4,
                  ease: 'easeInOut',
                }}
                className="w-48 h-48 rounded-full flex flex-col items-center justify-center shadow-2xl border-2 transition-colors relative z-10"
                style={{
                  background:
                    breathingPhase === 'inhale'
                      ? 'linear-gradient(135deg, #10B981 0%, #059669 100%)'
                      : breathingPhase === 'hold'
                      ? 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)'
                      : breathingPhase === 'exhale'
                      ? 'linear-gradient(135deg, #A855F7 0%, #7C3AED 100%)'
                      : 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)',
                  borderColor: 'rgba(255,255,255,0.4)',
                  boxShadow: '0 20px 50px rgba(16, 185, 129, 0.3)',
                }}
              >
                <span className="text-3xl font-black text-white font-mono">
                  {phaseSeconds}s
                </span>
                <span className="text-xs font-black uppercase tracking-wider text-white/90 mt-1">
                  {breathingPhase === 'inhale'
                    ? 'Nefes Al'
                    : breathingPhase === 'hold'
                    ? 'Nefesini Tut'
                    : breathingPhase === 'exhale'
                    ? 'Yavaşça Ver'
                    : 'Dingin Kal'}
                </span>
              </motion.div>
            </div>

            {/* Faz Açıklaması */}
            <div className="mt-6 text-center space-y-1">
              <span className="text-sm font-black" style={{ color: ui.tp }}>
                {breathingPhase === 'inhale' && 'Burnundan derin ve sakin bir nefes al...'}
                {breathingPhase === 'hold' && 'Akciğerlerini doldur, nefesini sakin bir şekilde tut...'}
                {breathingPhase === 'exhale' && 'Ağzından yavaşça tüm gerginliği dışarı bırak...'}
                {breathingPhase === 'rest' && 'Bir an dur ve bedenindeki gevşemeyi hisset...'}
              </span>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Günde 3-5 dakika bu egzersizi uygulamak odaklanma netliğini %28 artırır.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          5. PDR POMODORO ÇALIŞMA SAYACI
          ==================================================================== */}
      {(activeTab === 'overview' || activeTab === 'pomodoro') && (
        <div
          className="rounded-3xl p-6 sm:p-7 border shadow-sm"
          style={{ backgroundColor: cardBg, borderColor: ui.line }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b mb-6" style={{ borderColor: ui.line }}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center text-xl">
                🍅
              </div>
              <div>
                <h3 className="text-base font-black tracking-tight" style={{ color: ui.tp }}>
                  PDR Destekli Pomodoro İstasyonu
                </h3>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  25 dk odaklı blok ders çalışması + 5 dk zihin dinlendirme molası
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-black bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/25">
                Tur #{pomoCycleCount} • {pomoMode === 'work' ? 'Ders Çalışma' : 'Mola'}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 p-6 rounded-2xl border" style={{ backgroundColor: ui.soft, borderColor: ui.line }}>
            <div className="flex items-center gap-6">
              <div className="font-mono text-4xl sm:text-5xl font-black text-amber-600 dark:text-amber-500 tracking-tight">
                {formatPomoTime(pomoSecondsLeft)}
              </div>
              <div className="space-y-1">
                <span className="text-sm font-black" style={{ color: ui.tp }}>
                  {pomoMode === 'work' ? '🎯 Odaklanma Zamanı' : '☕ Zihin Dinlenme Molası'}
                </span>
                <p className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                  {pomoMode === 'work'
                    ? 'Telefonu uzaklaştır, sadece belirlediğin konuya veya teste odaklan.'
                    : 'Gözlerini ekrandan ayır, su iç ve kısa bir esneme hareketi yap.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setPomoActive((v) => !v)}
                className="px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs shadow-lg shadow-amber-500/30 transition-all hover:scale-105 cursor-pointer flex items-center gap-2"
              >
                {pomoActive ? <Pause size={15} /> : <Play size={15} fill="currentColor" />}
                <span>{pomoActive ? 'Durdur' : 'Sayacı Başlat'}</span>
              </button>

              <button
                onClick={() => {
                  setPomoActive(false);
                  setPomoSecondsLeft(25 * 60);
                  setPomoMode('work');
                }}
                className="p-3 rounded-2xl border text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
                style={{ borderColor: ui.line }}
                title="Sıfırla"
              >
                <RotateCcw size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL: DOKÜMAN İNCELEME MODALI
          ==================================================================== */}
      <AnimatePresence>
        {selectedDoc && (
          <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg rounded-3xl p-6 sm:p-7 border shadow-2xl space-y-5"
              style={{
                backgroundColor: isDark ? '#141824' : '#FFFFFF',
                borderColor: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.1)',
              }}
            >
              <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)' }}>
                <div className="flex items-center gap-2.5">
                  <FileText className="text-purple-600 dark:text-purple-400" size={20} />
                  <span className="text-xs font-black uppercase text-purple-600 dark:text-purple-400 tracking-wider">
                    {selectedDoc.categoryBadge}
                  </span>
                </div>
                <button
                  onClick={() => setSelectedDoc(null)}
                  className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <div>
                <h3 className="text-base sm:text-lg font-black" style={{ color: isDark ? '#FFF' : '#0F172A' }}>
                  {selectedDoc.title}
                </h3>
                <p className="text-xs text-slate-700 dark:text-slate-400 mt-1.5 font-semibold">
                  Yazar: <span className="text-slate-900 dark:text-slate-200">{selectedDoc.author}</span> • Tarih: {selectedDoc.date} • Boyut: {selectedDoc.fileSize}
                </p>
              </div>

              <div
                className="p-4 rounded-2xl border text-xs sm:text-sm leading-relaxed font-medium"
                style={{
                  backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)',
                  borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
                  color: isDark ? '#E2E8F0' : '#1E293B',
                }}
              >
                <p className="text-slate-800 dark:text-slate-200 leading-relaxed">
                  {selectedDoc.description}
                </p>
                <div className="mt-4 p-3 rounded-xl bg-purple-50 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/20 text-purple-900 dark:text-purple-300 text-xs font-semibold">
                  ✓ Bu doküman rehberlik servisi tarafından öğrencinin bireysel akademik gelişimini desteklemek amacıyla yüklenmiştir.
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  onClick={() => setSelectedDoc(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 dark:bg-transparent dark:text-slate-400 dark:hover:text-white transition-colors"
                >
                  Kapat
                </button>
                <button
                  onClick={() => {
                    alert(`"${selectedDoc.title}" başarıyla indirildi.`);
                    setSelectedDoc(null);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black text-xs shadow-md shadow-purple-600/30 flex items-center gap-1.5"
                >
                  <Download size={14} />
                  <span>PDF Olarak İndir</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
