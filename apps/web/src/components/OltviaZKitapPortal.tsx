"use client";
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  X,
  Sparkles,
  Search,
  Clock,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  ChevronRight,
  ChevronLeft,
  Bookmark,
  Award,
  Filter,
  Download,
  Play,
  RotateCcw,
  Check,
  HelpCircle,
  Maximize2,
  Minimize2,
  Flame,
  Layers,
  GraduationCap,
  Calendar,
  FileText,
  User,
  ArrowRight,
  TrendingUp,
  Sun,
  Moon,
  Edit3,
  Highlighter,
  Eraser,
  Circle,
  Square,
  ArrowUpRight,
  Send,
  Timer,
  Pause,
  Coffee,
  Undo2,
  Trash2,
  ZoomIn,
  ZoomOut,
  Maximize,
} from 'lucide-react';
import { SidebarTheme } from './OltviaStudentSidebar';

// ============================================================================
// TYPES & DATA STRUCTURES
// ============================================================================

export type GradeLevel = 'all' | '9' | '10' | '11' | '12' | 'tyt' | 'ayt' | 'stats';
export type ResourceType = 'all' | 'deneme' | 'soru-bankasi' | 'fasikul';
export type DrawTool = 'none' | 'pen' | 'highlighter' | 'eraser' | 'circle' | 'rect' | 'arrow';

export interface QuestionItem {
  id: number;
  questionNumber: number;
  subject: string;
  topic: string;
  text: string;
  svgGraphic?: string; // Geometri veya grafik çizimi
  options: {
    key: 'A' | 'B' | 'C' | 'D' | 'E';
    text: string;
  }[];
  correctAnswer: 'A' | 'B' | 'C' | 'D' | 'E';
  explanation: string;
}

export interface LibraryResource {
  id: string;
  title: string;
  grade: '9' | '10' | '11' | '12' | 'tyt' | 'ayt';
  gradeBadge: string;
  type: ResourceType;
  typeBadge: string;
  subject: string;
  subjectColor: string;
  author: string;
  teacherEmail: string;
  pages: number;
  questionCount: number;
  defaultDurationMinutes: number;
  downloads: number;
  description: string;
  questions: QuestionItem[];
}

export interface SolvedTestRecord {
  id: string;
  resourceId: string;
  resourceTitle: string;
  subject: string;
  gradeBadge: string;
  date: string;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  emptyCount: number;
  netScore: number;
  timeSpentSeconds: number;
  topicBreakdown: {
    topic: string;
    total: number;
    correct: number;
    wrong: number;
  }[];
  questionDurations: Record<number, number>; // soru başına harcanan saniye
  userAnswers: Record<number, 'A' | 'B' | 'C' | 'D' | 'E'>;
}

// ============================================================================
// DEFAULT MOCK QUESTIONS & RESOURCES (MEB / ÖSYM MÜFREDATINA UYGUN)
// ============================================================================

const SAMPLE_AYT_MATH_QUESTIONS: QuestionItem[] = [
  {
    id: 1,
    questionNumber: 1,
    subject: 'Matematik',
    topic: 'Türevde Teğet Eğimi & Geometrik Yorum',
    text: 'f(x) = x³ - 3x² + 4 fonksiyonunun grafiğine üzerindeki x = 2 apsisli noktasından çizilen teğet doğrusunun denklemi aşağıdakilerden hangisidir?',
    svgGraphic: 'cubic_tangent',
    options: [
      { key: 'A', text: 'y = 3x - 6' },
      { key: 'B', text: 'y = -3x + 6' },
      { key: 'C', text: 'y = 3' },
      { key: 'D', text: 'y = 0' },
      { key: 'E', text: 'y = 2x - 4' },
    ],
    correctAnswer: 'D',
    explanation: "f'(x) = 3x² - 6x. x = 2 için eğim m = f'(2) = 3(4) - 6(2) = 0. f(2) = 8 - 12 + 4 = 0. Eğim 0 ve nokta (2,0) olduğundan y - 0 = 0*(x-2) => y = 0 doğrusudur.",
  },
  {
    id: 2,
    questionNumber: 2,
    subject: 'Matematik',
    topic: 'Belirli İntegral & Alan Hesabı',
    text: 'f(x) = 4 - x² parabolü ile x-ekseni arasında kalan kapalı bölgenin alanı kaç birimkaredir?',
    svgGraphic: 'integral_area',
    options: [
      { key: 'A', text: '16/3' },
      { key: 'B', text: '32/3' },
      { key: 'C', text: '8' },
      { key: 'D', text: '64/3' },
      { key: 'E', text: '12' },
    ],
    correctAnswer: 'B',
    explanation: "Parabolün kökleri 4 - x² = 0 => x = -2 ve x = 2. Alan = ∫[-2, 2] (4 - x²) dx = 2 * [4x - x³/3] (0'dan 2'ye) = 2 * (8 - 8/3) = 32/3 br².",
  },
  {
    id: 3,
    questionNumber: 3,
    subject: 'Matematik',
    topic: 'Logaritma Fonksiyonu & Denklemler',
    text: 'log₂(x - 3) + log₂(x + 1) = 5 denklemini sağlayan x gerçek sayısı kaçtır?',
    options: [
      { key: 'A', text: '5' },
      { key: 'B', text: '6' },
      { key: 'C', text: '7' },
      { key: 'D', text: '8' },
      { key: 'E', text: '9' },
    ],
    correctAnswer: 'C',
    explanation: "log₂((x - 3)(x + 1)) = 5 => (x - 3)(x + 1) = 32 => x² - 2x - 35 = 0 => (x - 7)(x + 5) = 0. Tanım aralığı x > 3 gerektirdiğinden x = 7.",
  },
  {
    id: 4,
    questionNumber: 4,
    subject: 'Matematik',
    topic: 'Trigonometri & Yarım Açı',
    text: 'cos(2x) = sin(x) denkleminin [0, 2π) aralığındaki kökler toplamı kaç radyandır?',
    options: [
      { key: 'A', text: 'π' },
      { key: 'B', text: '3π/2' },
      { key: 'C', text: '2π' },
      { key: 'D', text: '5π/2' },
      { key: 'E', text: '3π' },
    ],
    correctAnswer: 'D',
    explanation: "1 - 2sin²(x) = sin(x) => 2sin²(x) + sin(x) - 1 = 0 => (2sin(x) - 1)(sin(x) + 1) = 0. sin(x) = 1/2 (x = π/6, 5π/6) veya sin(x) = -1 (x = 3π/2). Toplam = 5π/2.",
  },
  {
    id: 5,
    questionNumber: 5,
    subject: 'Matematik',
    topic: 'Diziler & Aritmetik Dizi Toplamı',
    text: 'İlk terimi 4 ve ortak farkı 3 olan bir aritmetik dizinin ilk 10 teriminin toplamı (S₁₀) kaçtır?',
    options: [
      { key: 'A', text: '165' },
      { key: 'B', text: '175' },
      { key: 'C', text: '185' },
      { key: 'D', text: '195' },
      { key: 'E', text: '205' },
    ],
    correctAnswer: 'B',
    explanation: "S₁₀ = (10/2) * (2*4 + 9*3) = 5 * (8 + 27) = 5 * 35 = 175.",
  },
];

const INITIAL_RESOURCES: LibraryResource[] = [
  {
    id: 'res-ayt-mat-1',
    title: '2026-2027 YKS AYT Matematik: Türev, İntegral & Limit Özel Deneme Sınavı',
    grade: 'ayt',
    gradeBadge: 'AYT',
    type: 'deneme',
    typeBadge: 'Kurumsal Deneme',
    subject: 'Matematik',
    subjectColor: '#7C3AED',
    author: 'OLTVIA Matematik Zümresi (Burak Aksoy)',
    teacherEmail: 'burak.aksoy@oltvia.k12.tr',
    pages: 18,
    questionCount: 5,
    defaultDurationMinutes: 25,
    downloads: 1420,
    description: 'ÖSYM yeni nesil sınav formatına %100 uyumlu, analiz gerektiren türev, integral ve limit sorularından oluşan ölçme sınavı.',
    questions: SAMPLE_AYT_MATH_QUESTIONS,
  },
  {
    id: 'res-tyt-turkce-1',
    title: 'TYT Türkçe Paragraf & Anlam Bilgisi Hız Denemesi',
    grade: 'tyt',
    gradeBadge: 'TYT',
    type: 'deneme',
    typeBadge: 'Hız Denemesi',
    subject: 'Türkçe',
    subjectColor: '#EC4899',
    author: 'Türk Dili & Edebiyatı Bölümü (Mehmet Hoca)',
    teacherEmail: 'mehmet.hoca@oltvia.k12.tr',
    pages: 12,
    questionCount: 4,
    defaultDurationMinutes: 15,
    downloads: 2150,
    description: 'Paragraf çözümleme stratejileri, hız ve odaklanma geliştiren kurumsal mini deneme.',
    questions: SAMPLE_AYT_MATH_QUESTIONS.slice(0, 4),
  },
  {
    id: 'res-12-fizik-1',
    title: '12. Sınıf Fizik: Çembersel Hareket, Basit Harmonik & Dalga Mekaniği',
    grade: '12',
    gradeBadge: '12. Sınıf',
    type: 'soru-bankasi',
    typeBadge: 'Z-Soru Bankası',
    subject: 'Fizik',
    subjectColor: '#0EA5E9',
    author: 'Fizik Zümresi (Selin Demir)',
    teacherEmail: 'selin.demir@oltvia.k12.tr',
    pages: 48,
    questionCount: 5,
    defaultDurationMinutes: 30,
    downloads: 980,
    description: 'Konu pekiştirme testleri, adım adım çözümlü örnekler ve optik form desteğiyle interaktif soru bankası.',
    questions: SAMPLE_AYT_MATH_QUESTIONS,
  },
  {
    id: 'res-11-kimya-1',
    title: '11. Sınıf Kimya: Gazlar, Sıvı Çözeltiler & Kimyasal Denge Soru Fasikülü',
    grade: '11',
    gradeBadge: '11. Sınıf',
    type: 'fasikul',
    typeBadge: 'Konu Fasikülü',
    subject: 'Kimya',
    subjectColor: '#10B981',
    author: 'Kimya Zümresi (Emre Can)',
    teacherEmail: 'emre.can@oltvia.k12.tr',
    pages: 36,
    questionCount: 4,
    defaultDurationMinutes: 20,
    downloads: 740,
    description: 'Yazılılara ve AYT temeline hazırlayan, açıklamalı formüller ve kazanım değerlendirme testleri.',
    questions: SAMPLE_AYT_MATH_QUESTIONS.slice(0, 4),
  },
  {
    id: 'res-10-biyo-1',
    title: '10. Sınıf Biyoloji: Hücre Bölünmeleri & Kalıtımın Genel İlkeleri',
    grade: '10',
    gradeBadge: '10. Sınıf',
    type: 'soru-bankasi',
    typeBadge: 'Z-Soru Bankası',
    subject: 'Biyoloji',
    subjectColor: '#14B8A6',
    author: 'Biyoloji Zümresi (Ayşe Öztürk)',
    teacherEmail: 'ayse.ozturk@oltvia.k12.tr',
    pages: 28,
    questionCount: 4,
    defaultDurationMinutes: 20,
    downloads: 620,
    description: 'Şematik anlatımlar, çaprazlama problemleri ve interaktif işaretlemeli testler.',
    questions: SAMPLE_AYT_MATH_QUESTIONS.slice(0, 4),
  },
  {
    id: 'res-9-mat-1',
    title: '9. Sınıf Temel Matematik: Kümeler, Mantık & Denklem-Eşitsizlikler',
    grade: '9',
    gradeBadge: '9. Sınıf',
    type: 'deneme',
    typeBadge: 'Yazılıya Hazırlık',
    subject: 'Matematik',
    subjectColor: '#6366F1',
    author: 'Ölçme & Değerlendirme Merkezi',
    teacherEmail: 'olçme@oltvia.k12.tr',
    pages: 22,
    questionCount: 5,
    defaultDurationMinutes: 25,
    downloads: 1120,
    description: 'Lise 1 müfredatını tam kavratan MEB ortak yazılı provası ve kazanım testleri.',
    questions: SAMPLE_AYT_MATH_QUESTIONS,
  },
];

// ============================================================================
// OLTVIA LOGO EMBLEM (SIDEBAR İLE BİREBİR AYNI VEKTÖR)
// ============================================================================

function OltviaEmblemLarge({ isDark = true }: { isDark?: boolean }) {
  const ink = isDark ? '#FFFFFF' : '#0F172A';
  return (
    <svg width="100%" height="100%" viewBox="0 0 100 100" fill="none" aria-hidden="true">
      <path d="M 78 28 A 36 36 0 1 0 78 72" stroke={ink} strokeWidth="14" strokeLinecap="round" />
      <circle cx="78" cy="28" r="9.5" fill="#7C3AED" />
      <circle cx="78" cy="72" r="9.5" fill="#FF5A4D" />
      <circle cx="45" cy="40" r="11" fill={ink} />
      <path d="M 25 68 A 20 20 0 0 1 65 68 Z" fill={ink} />
    </svg>
  );
}

// ============================================================================
// MAIN Z-KİTAP PORTAL COMPONENT
// ============================================================================

interface OltviaZKitapPortalProps {
  isOpen: boolean;
  onClose: () => void;
  theme?: SidebarTheme;
  initialResourceId?: string | null;
}

export default function OltviaZKitapPortal({
  isOpen,
  onClose,
  theme = 'dark',
  initialResourceId = null,
}: OltviaZKitapPortalProps) {
  // Bağımsız Light / Dark Modu
  const [portalTheme, setPortalTheme] = useState<'dark' | 'light'>((theme as 'dark' | 'light') || 'dark');
  const isDark = portalTheme === 'dark';

  // Splash animation state:
  const [splashState, setSplashState] = useState<'initial-glow' | 'sliding' | 'content-ready'>('initial-glow');
  const [showSplash, setShowSplash] = useState(true);

  // Filter & Search states
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel>('all');
  const [selectedType, setSelectedType] = useState<ResourceType>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Active Test / Solver Mode state
  const [activeTestResource, setActiveTestResource] = useState<LibraryResource | null>(null);
  const [activeQuestionIdx, setActiveQuestionIdx] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, 'A' | 'B' | 'C' | 'D' | 'E'>>({});
  const [flaggedQuestions, setFlaggedQuestions] = useState<Record<number, boolean>>({});

  // Soru bazlı süre takibi (her soruda kaç saniye duruldu)
  const [questionDurations, setQuestionDurations] = useState<Record<number, number>>({});
  const [currentQuestionSeconds, setCurrentQuestionSeconds] = useState<number>(0);

  // Süre & Pomodoro Yönetimi
  const [timerMode, setTimerMode] = useState<'standard' | 'custom' | 'pomodoro'>('standard');
  const [secondsLeft, setSecondsLeft] = useState<number>(1500);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [customMinutesInput, setCustomMinutesInput] = useState<number>(30);
  const [pomodoroPhase, setPomodoroPhase] = useState<'work' | 'break'>('work');
  const [pomodoroCount, setPomodoroCount] = useState<number>(1);
  const [showTimerModal, setShowTimerModal] = useState<boolean>(false);

  // Çizim & Kalem Araç Çubuğu (Drawing Canvas Tooling)
  const [drawTool, setDrawTool] = useState<DrawTool>('none');
  const [penColor, setPenColor] = useState<string>('#A855F7'); // mor
  const [penSize, setPenSize] = useState<number>(3);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawings, setHasDrawings] = useState(false);

  // Öğretmene Gönder Modal State
  const [showSendModal, setShowSendModal] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState<string>('Burak Aksoy (Matematik)');
  const [teacherNote, setTeacherNote] = useState<string>('');
  const [sendSuccessToast, setSendSuccessToast] = useState<string | null>(null);

  // Zoom / Görünüm Ayarı
  const [zoomLevel, setZoomLevel] = useState<number>(100);

  // Test Results state
  const [testResult, setTestResult] = useState<SolvedTestRecord | null>(null);

  // History & Statistics stored in localStorage
  const [solvedHistory, setSolvedHistory] = useState<SolvedTestRecord[]>([]);

  // Load history from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('oltvia_zkitap_history');
      if (saved) {
        setSolvedHistory(JSON.parse(saved));
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  // Splash Screen Trigger whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setShowSplash(true);
      setSplashState('initial-glow');

      // 1. Aşama: Merkezde parlama (0 - 700ms)
      const t1 = setTimeout(() => {
        setSplashState('sliding');
      }, 700);

      // 2. Aşama: Logo ve yazı yan yana geldikten sonra ana kütüphaneyi aç (2000ms)
      const t2 = setTimeout(() => {
        setSplashState('content-ready');
        setShowSplash(false);
      }, 2100);

      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [isOpen]);

  // Initial resource launch
  useEffect(() => {
    if (initialResourceId && isOpen && !showSplash) {
      const match = INITIAL_RESOURCES.find((r) => r.id === initialResourceId);
      if (match) {
        startTest(match);
      }
    }
  }, [initialResourceId, isOpen, showSplash]);

  // Timer interval & Soru süresi sayacı
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (activeTestResource && isTimerRunning) {
      interval = setInterval(() => {
        // Toplam kalan süre
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            if (timerMode === 'pomodoro') {
              // Pomodoro geçişi
              if (pomodoroPhase === 'work') {
                setPomodoroPhase('break');
                return 5 * 60; // 5 dk mola
              } else {
                setPomodoroPhase('work');
                setPomodoroCount((c) => c + 1);
                return 25 * 60; // 25 dk çalışma
              }
            } else {
              clearInterval(interval);
              finishTest();
              return 0;
            }
          }
          return prev - 1;
        });

        // Aktif soru için harcanan saniye
        setCurrentQuestionSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [activeTestResource, isTimerRunning, timerMode, pomodoroPhase]);

  // Soru değiştiğinde soru süresini kaydet
  const switchQuestion = (newIdx: number) => {
    if (!activeTestResource) return;
    const currentQNum = activeTestResource.questions[activeQuestionIdx]?.questionNumber;
    if (currentQNum) {
      setQuestionDurations((prev) => ({
        ...prev,
        [currentQNum]: (prev[currentQNum] || 0) + currentQuestionSeconds,
      }));
    }
    setCurrentQuestionSeconds(0);
    setActiveQuestionIdx(newIdx);
  };

  // Format seconds to MM:SS or HH:MM:SS
  const formatTimer = (totalSeconds: number) => {
    const hours = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    if (hours > 0) {
      return `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Start a test or Z-Kitap
  const startTest = (resource: LibraryResource) => {
    setActiveTestResource(resource);
    setActiveQuestionIdx(0);
    setUserAnswers({});
    setFlaggedQuestions({});
    setQuestionDurations({});
    setCurrentQuestionSeconds(0);
    setSecondsLeft(resource.defaultDurationMinutes * 60);
    setIsTimerRunning(true);
    setTimerMode('standard');
    setTestResult(null);
    clearCanvas();
  };

  // Custom süre başlat
  const applyCustomTimer = (minutes: number) => {
    setSecondsLeft(minutes * 60);
    setTimerMode('custom');
    setIsTimerRunning(true);
    setShowTimerModal(false);
  };

  // Pomodoro başlat
  const applyPomodoro = () => {
    setSecondsLeft(25 * 60);
    setTimerMode('pomodoro');
    setPomodoroPhase('work');
    setPomodoroCount(1);
    setIsTimerRunning(true);
    setShowTimerModal(false);
  };

  // Canvas Çizim Boyutu ve Koordinat Senkronizasyonu
  const syncCanvasSize = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const targetW = Math.round(rect.width);
      const targetH = Math.round(rect.height);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = canvas.width;
        tempCanvas.height = canvas.height;
        const tempCtx = tempCanvas.getContext('2d');
        if (tempCtx && canvas.width > 0 && canvas.height > 0) {
          tempCtx.drawImage(canvas, 0, 0);
        }

        canvas.width = targetW;
        canvas.height = targetH;

        const ctx = canvas.getContext('2d');
        if (ctx && tempCanvas.width > 0 && tempCanvas.height > 0) {
          ctx.drawImage(tempCanvas, 0, 0, targetW, targetH);
        }
      }
    }
  };

  useEffect(() => {
    if (activeTestResource) {
      const timer = setTimeout(() => {
        syncCanvasSize();
      }, 60);
      window.addEventListener('resize', syncCanvasSize);
      return () => {
        clearTimeout(timer);
        window.removeEventListener('resize', syncCanvasSize);
      };
    }
  }, [activeTestResource, activeQuestionIdx, zoomLevel]);

  // Fare imlecinin ("ok") ucu ile çizilen yer arasındaki uyuşmazlığı sıfırlayan koordinat hesaplayıcı
  const getCoordinates = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  // Canvas Drawing Handlers
  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawings(false);
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (drawTool === 'none') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    syncCanvasSize();
    const { x, y } = getCoordinates(e);

    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
    setHasDrawings(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || drawTool === 'none') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e);

    if (drawTool === 'eraser') {
      ctx.clearRect(x - 14, y - 14, 28, 28);
    } else if (drawTool === 'highlighter') {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)'; // fosforlu sarı
      ctx.lineWidth = 16;
      ctx.lineCap = 'square';
      ctx.lineTo(x, y);
      ctx.stroke();
    } else if (drawTool === 'pen') {
      ctx.strokeStyle = penColor;
      ctx.lineWidth = penSize;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  // Handle option selection on optical sheet or question view
  const handleSelectAnswer = (qNumber: number, optionKey: 'A' | 'B' | 'C' | 'D' | 'E') => {
    setUserAnswers((prev) => {
      if (prev[qNumber] === optionKey) {
        const next = { ...prev };
        delete next[qNumber];
        return next;
      }
      return { ...prev, [qNumber]: optionKey };
    });
  };

  const toggleFlagQuestion = (qNumber: number) => {
    setFlaggedQuestions((prev) => ({
      ...prev,
      [qNumber]: !prev[qNumber],
    }));
  };

  // Öğretmene çözümlü PDF gönderme simülasyonu
  const handleSendToTeacher = () => {
    setShowSendModal(false);
    setSendSuccessToast(`Çözümleriniz ve çizimleriniz ${selectedTeacher} öğretmenine başarıyla iletildi.`);
    setTimeout(() => {
      setSendSuccessToast(null);
    }, 4500);
  };

  // Finish test and calculate analytical report
  const finishTest = () => {
    if (!activeTestResource) return;
    setIsTimerRunning(false);

    // Son sorunun süresini ekle
    const currentQNum = activeTestResource.questions[activeQuestionIdx]?.questionNumber;
    const updatedQuestionDurations = {
      ...questionDurations,
      [currentQNum]: (questionDurations[currentQNum] || 0) + currentQuestionSeconds,
    };

    let correct = 0;
    let wrong = 0;
    let empty = 0;

    const topicMap: Record<string, { total: number; correct: number; wrong: number }> = {};

    activeTestResource.questions.forEach((q) => {
      if (!topicMap[q.topic]) {
        topicMap[q.topic] = { total: 0, correct: 0, wrong: 0 };
      }
      topicMap[q.topic].total += 1;

      const userChoice = userAnswers[q.questionNumber];
      if (!userChoice) {
        empty += 1;
      } else if (userChoice === q.correctAnswer) {
        correct += 1;
        topicMap[q.topic].correct += 1;
      } else {
        wrong += 1;
        topicMap[q.topic].wrong += 1;
      }
    });

    const net = Math.max(0, Number((correct - wrong / 4).toFixed(2)));
    const totalTimeSpent = Object.values(updatedQuestionDurations).reduce((a, b) => a + b, 0);

    const record: SolvedTestRecord = {
      id: 'solv-' + Date.now(),
      resourceId: activeTestResource.id,
      resourceTitle: activeTestResource.title,
      subject: activeTestResource.subject,
      gradeBadge: activeTestResource.gradeBadge,
      date: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }),
      totalQuestions: activeTestResource.questions.length,
      correctCount: correct,
      wrongCount: wrong,
      emptyCount: empty,
      netScore: net,
      timeSpentSeconds: totalTimeSpent || 120,
      topicBreakdown: Object.entries(topicMap).map(([topic, stat]) => ({
        topic,
        ...stat,
      })),
      questionDurations: updatedQuestionDurations,
      userAnswers: { ...userAnswers },
    };

    setTestResult(record);

    // Save to history & localStorage
    const updatedHistory = [record, ...solvedHistory];
    setSolvedHistory(updatedHistory);
    try {
      localStorage.setItem('oltvia_zkitap_history', JSON.stringify(updatedHistory));
      window.dispatchEvent(
        new CustomEvent('oltvia_test_completed', {
          detail: record,
        })
      );
    } catch (e) {
      console.error(e);
    }
  };

  const exitSolver = () => {
    setActiveTestResource(null);
    setTestResult(null);
    setIsTimerRunning(false);
    clearCanvas();
  };

  // Filtered resources
  const filteredResources = INITIAL_RESOURCES.filter((res) => {
    const matchGrade = selectedGrade === 'all' || res.grade === selectedGrade;
    const matchType = selectedType === 'all' || res.type === selectedType;
    const matchQuery =
      searchQuery.trim() === '' ||
      res.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      res.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      res.author.toLowerCase().includes(searchQuery.toLowerCase());
    return matchGrade && matchType && matchQuery;
  });

  // Calculate aggregated stats
  const totalQuestionsSolved = solvedHistory.reduce((acc, cur) => acc + (cur.correctCount + cur.wrongCount), 0);
  const totalCorrect = solvedHistory.reduce((acc, cur) => acc + cur.correctCount, 0);
  const totalWrong = solvedHistory.reduce((acc, cur) => acc + cur.wrongCount, 0);
  const overallSuccess =
    totalQuestionsSolved > 0 ? Math.round((totalCorrect / totalQuestionsSolved) * 100) : 0;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden">
      {/* Arka plan karartması */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/80 backdrop-blur-xl"
        onClick={() => {
          if (!activeTestResource) onClose();
        }}
      />

      {/* ====================================================================
          1. Z-KİTAP AÇILIŞ ANİMASYONU (ÇAKIŞMAYAN ŞIK FLEX DÜZENİ)
          "başlangıçta açılan logo ve yazı animasyonunda oltvia logosu yazının üstüne geliyor onu da düzelt"
          ==================================================================== */}
      <AnimatePresence>
        {showSplash && (
          <motion.div
            key="zkitap-splash"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            transition={{ duration: 0.35 }}
            className="absolute inset-0 z-50 flex flex-col items-center justify-center select-none overflow-hidden"
            style={{
              background: isDark
                ? 'radial-gradient(circle at center, #1E1B4B 0%, #0B0D17 65%, #05060A 100%)'
                : 'radial-gradient(circle at center, #EDE9FE 0%, #F8FAFC 65%, #F1F5F9 100%)',
            }}
          >
            {/* Ambient ışık (GPU-dostu saf radial-gradient) */}
            <div
              className="absolute w-[620px] h-[620px] rounded-full pointer-events-none animate-pulse"
              style={{ background: 'radial-gradient(circle, rgba(147,51,234,0.22) 0%, rgba(147,51,234,0.05) 45%, transparent 72%)' }}
            />

            {/* Yan Yana Duran, Asla Üst Üste Binmeyen Flex Sahnesi */}
            <div className="relative flex items-center justify-center gap-5 sm:gap-7 px-4">
              {/* Amblem: Başta merkezde, sonra sola doğru zarifçe hizalanır */}
              <motion.div
                initial={{ scale: 0.7, opacity: 0 }}
                animate={
                  splashState === 'initial-glow'
                    ? { scale: [0.7, 1.25, 1.1], opacity: 1 }
                    : { scale: 1, opacity: 1 }
                }
                transition={{
                  duration: 0.65,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="w-20 h-20 sm:w-28 sm:h-28 drop-shadow-[0_0_40px_rgba(124,58,237,0.6)] shrink-0"
              >
                <OltviaEmblemLarge isDark={isDark} />
              </motion.div>

              {/* OLTVIA Tipografisi: Logonun hemen sağında pürüzsüzce açılır */}
              <AnimatePresence>
                {(splashState === 'sliding' || splashState === 'content-ready') && (
                  <motion.div
                    initial={{ opacity: 0, x: -20, filter: 'blur(8px)' }}
                    animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.55, ease: 'easeOut' }}
                    className="flex flex-col items-start text-left whitespace-nowrap"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="text-3xl sm:text-5xl font-black tracking-[0.25em]"
                        style={{ color: isDark ? '#FFFFFF' : '#0F172A' }}
                      >
                        OLTVIA
                      </span>
                      <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase bg-purple-600 text-white shadow-md">
                        Z-Kitap
                      </span>
                    </div>
                    <span className="text-xs sm:text-sm font-semibold tracking-wider text-purple-400 mt-1 uppercase">
                      Açık Dijital Kütüphane & Sınav Portalı
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Alt Yükleniyor Göstergesi */}
            <motion.div
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="mt-14 flex flex-col items-center gap-3 text-center"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
                <span className="w-2 h-2 rounded-full bg-purple-500 animate-ping" />
                <span>Akıllı Z-Kitap ortamı ve optik form hazırlanıyor...</span>
              </div>
              <button
                onClick={() => {
                  setSplashState('content-ready');
                  setShowSplash(false);
                }}
                className="text-[11px] font-semibold text-slate-500 hover:text-purple-400 underline underline-offset-4 cursor-pointer mt-2"
              >
                Animasyonu Geç
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          2. ANA Z-KİTAP PENCERESİ
          ==================================================================== */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.28 }}
        className="relative w-full h-full max-w-[1500px] max-h-[95vh] m-2 sm:m-4 rounded-3xl overflow-hidden shadow-2xl flex flex-col border"
        style={{
          backgroundColor: isDark ? '#0D0F17' : '#FFFFFF',
          borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)',
        }}
      >
        {/* Toast Bildirimi */}
        <AnimatePresence>
          {sendSuccessToast && (
            <motion.div
              initial={{ opacity: 0, y: -40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -40 }}
              className="absolute top-20 left-1/2 -translate-x-1/2 z-[100] px-5 py-3 rounded-2xl bg-emerald-600 text-white font-bold text-xs shadow-2xl flex items-center gap-2.5 border border-emerald-400/30"
            >
              <CheckCircle2 size={18} />
              <span>{sendSuccessToast}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── ÜST BAŞLIK & TOOLBAR ── */}
        <div
          className="h-16 px-6 border-b flex items-center justify-between shrink-0 select-none"
          style={{
            borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
            backgroundColor: isDark ? 'rgba(20,24,38,0.7)' : 'rgba(248,250,252,0.95)',
          }}
        >
          {/* Sol: Logo & Başlık */}
          <div className="flex items-center gap-3.5">
            <div className="w-8 h-8 drop-shadow-md shrink-0">
              <OltviaEmblemLarge isDark={isDark} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-black tracking-tight" style={{ color: isDark ? '#FFFFFF' : '#0F172A' }}>
                  OLTVIA Kütüphane
                </span>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-purple-100 dark:bg-purple-500/15 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-500/30">
                  Z-Kitap & Sınav
                </span>
              </div>
              <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 hidden sm:block">
                Herkese açık fasiküller, optik işaretleme, akıllı çizim ve Pomodoro istasyonu
              </p>
            </div>
          </div>

          {/* Orta / Sağ Aksiyonlar */}
          <div className="flex items-center gap-3">
            {/* AKTİF TEST VARSA: Süre & Pomodoro & Çizim & Gönder Butonları */}
            {activeTestResource && !testResult && (
              <>
                {/* Süre & Pomodoro Butonu */}
                <button
                  onClick={() => setShowTimerModal(true)}
                  className="px-3.5 py-1.5 rounded-xl border flex items-center gap-2 cursor-pointer hover:border-purple-400 transition-all"
                  style={{
                    backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)',
                    borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
                  }}
                  title="Süreyi Özelleştir veya Pomodoro Başlat"
                >
                  {timerMode === 'pomodoro' ? (
                    <Coffee size={15} className="text-amber-500 dark:text-amber-400 animate-pulse" />
                  ) : (
                    <Clock size={15} className={secondsLeft < 300 ? 'text-rose-500 animate-pulse' : 'text-purple-600 dark:text-purple-400'} />
                  )}
                  <span className="font-mono font-black text-xs sm:text-sm" style={{ color: secondsLeft < 300 ? '#F43F5E' : (isDark ? '#FFF' : '#0F172A') }}>
                    {formatTimer(secondsLeft)}
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-400 uppercase hidden md:inline">
                    {timerMode === 'pomodoro' ? `Pomo #${pomodoroCount} (${pomodoroPhase === 'work' ? 'Ders' : 'Mola'})` : 'Süre'}
                  </span>
                </button>

                {/* Çizim / Kalem Butonları */}
                <div
                  className="hidden md:flex items-center gap-1 p-1 rounded-xl border"
                  style={{
                    backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)',
                    borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
                  }}
                >
                  <button
                    onClick={() => setDrawTool(drawTool === 'pen' ? 'none' : 'pen')}
                    className={`p-1.5 rounded-lg transition-all ${
                      drawTool === 'pen' ? 'bg-purple-600 text-white shadow-md' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                    title="Kurşun Kalem"
                  >
                    <Edit3 size={15} />
                  </button>

                  <button
                    onClick={() => setDrawTool(drawTool === 'highlighter' ? 'none' : 'highlighter')}
                    className={`p-1.5 rounded-lg transition-all ${
                      drawTool === 'highlighter' ? 'bg-amber-500 text-black shadow-md' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                    title="Fosforlu Alt Çizme Kalemi"
                  >
                    <Highlighter size={15} />
                  </button>

                  <button
                    onClick={() => setDrawTool(drawTool === 'eraser' ? 'none' : 'eraser')}
                    className={`p-1.5 rounded-lg transition-all ${
                      drawTool === 'eraser' ? 'bg-rose-500 text-white shadow-md' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                    title="Silgi"
                  >
                    <Eraser size={15} />
                  </button>

                  {hasDrawings && (
                    <button
                      onClick={clearCanvas}
                      className="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                      title="Tüm Çizimleri Temizle"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>

                {/* Öğretmene Gönder Butonu */}
                <button
                  onClick={() => setShowSendModal(true)}
                  className="px-3 py-1.5 rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/10 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-400 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all"
                  title="PDF ve Çizimleri Öğretmene Gönder"
                >
                  <Send size={13} />
                  <span className="hidden sm:inline">Öğretmene Gönder</span>
                </button>

                {/* Optiği Bitir Butonu */}
                <button
                  onClick={finishTest}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-md shadow-emerald-600/30 transition-all hover:scale-105 cursor-pointer flex items-center gap-1.5"
                >
                  <Check size={14} strokeWidth={3} />
                  <span>Bitir & Kaydet</span>
                </button>
              </>
            )}

            {/* Tema Değiştirme Butonu (Light / Dark Mode) */}
            <button
              onClick={() => setPortalTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              className="p-2 rounded-xl border flex items-center justify-center transition-all cursor-pointer hover:border-purple-400"
              style={{
                backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)',
                borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
                color: isDark ? '#F59E0B' : '#6366F1',
              }}
              title={isDark ? 'Aydınlık Moda Geç' : 'Karanlık Moda Geç'}
            >
              {isDark ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            {/* Kapat Butonu */}
            <button
              onClick={activeTestResource ? exitSolver : onClose}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
              title={activeTestResource ? 'Testten Çık' : 'Kütüphaneyi Kapat'}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* ── GÖVDE ALANI ── */}
        <div className="flex-1 flex overflow-hidden relative">
          {/* ================================================================
              DURUM A: Z-KİTAP SORU SAHNESİ & İNTERAKTİF ÇİZİM & OPTİK
              ================================================================ */}
          {activeTestResource && !testResult && (
            <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
              {/* SOL BÖLGE: Soru Sahnesi & Çizilebilir Canvas */}
              <div
                className="flex-1 flex flex-col border-r overflow-y-auto p-5 sm:p-8 relative select-none"
                style={{
                  borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                  backgroundColor: isDark ? '#0D0F17' : '#FAF5FF/20',
                }}
              >
                {/* HTML5 Çizim Katmanı (Canvas Overlay) */}
                <canvas
                  ref={canvasRef}
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  className={`absolute inset-0 z-20 ${
                    drawTool === 'none' ? 'pointer-events-none cursor-default' : 'pointer-events-auto cursor-crosshair'
                  }`}
                  style={{ width: '100%', height: '100%' }}
                />

                {/* Soru Üst Başlığı & Soru Süresi */}
                <div className="flex items-center justify-between gap-4 pb-4 border-b mb-6 relative z-10" style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }}>
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-xl bg-purple-600 text-white font-black text-sm flex items-center justify-center shadow-md">
                      #{activeTestResource.questions[activeQuestionIdx].questionNumber}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black uppercase text-purple-700 dark:text-purple-400">
                          {activeTestResource.questions[activeQuestionIdx].subject}
                        </span>
                        <span className="text-slate-400 dark:text-slate-500">•</span>
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                          {activeTestResource.questions[activeQuestionIdx].topic}
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                        Bu Soru Süresi: <strong className="text-purple-700 dark:text-purple-400 font-mono font-black">{formatTimer(currentQuestionSeconds)}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Zoom Kontrolü */}
                    <button
                      onClick={() => setZoomLevel((z) => Math.min(150, z + 15))}
                      className="p-1.5 rounded-lg border text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10"
                      style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' }}
                      title="Yakınlaştır"
                    >
                      <ZoomIn size={15} />
                    </button>
                    <button
                      onClick={() => setZoomLevel((z) => Math.max(85, z - 15))}
                      className="p-1.5 rounded-lg border text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10"
                      style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' }}
                      title="Uzaklaştır"
                    >
                      <ZoomOut size={15} />
                    </button>

                    <button
                      onClick={() => toggleFlagQuestion(activeTestResource.questions[activeQuestionIdx].questionNumber)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all cursor-pointer ${
                        flaggedQuestions[activeTestResource.questions[activeQuestionIdx].questionNumber]
                          ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-400 border-amber-300 dark:border-amber-500/40'
                          : 'text-slate-700 dark:text-slate-400 border-transparent hover:bg-black/5 dark:hover:bg-white/5'
                      }`}
                    >
                      <Bookmark size={14} />
                      <span>İncele</span>
                    </button>
                  </div>
                </div>

                {/* Soru İçeriği (Zoom Seviyesine Göre Ölçeklenir) */}
                <div
                  className="flex-1 flex flex-col justify-between max-w-3xl relative z-10 transition-transform origin-top-left"
                  style={{ transform: `scale(${zoomLevel / 100})` }}
                >
                  <div>
                    {/* Soru Metni */}
                    <div
                      className="text-base sm:text-lg font-bold leading-relaxed mb-6 select-text"
                      style={{ color: isDark ? '#F1F5F9' : '#0F172A' }}
                    >
                      {activeTestResource.questions[activeQuestionIdx].text}
                    </div>

                    {/* 1. Soru İçin Kübik Fonksiyon ve Teğet Doğrusu Şekli */}
                    {activeTestResource.questions[activeQuestionIdx].svgGraphic === 'cubic_tangent' && (
                      <div
                        className="my-4 p-4 rounded-2xl border flex flex-col items-center justify-center max-w-md mx-auto"
                        style={{
                          backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)',
                          borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                        }}
                      >
                        <svg width="280" height="150" viewBox="0 0 280 150">
                          {/* x ve y eksenleri */}
                          <line x1="20" y1="110" x2="260" y2="110" stroke={isDark ? '#64748B' : '#94A3B8'} strokeWidth="1.5" />
                          <polygon points="260,107 266,110 260,113" fill={isDark ? '#64748B' : '#94A3B8'} />
                          <text x="260" y="125" fill={isDark ? '#94A3B8' : '#64748B'} fontSize="11" fontWeight="bold">x</text>

                          <line x1="90" y1="140" x2="90" y2="15" stroke={isDark ? '#64748B' : '#94A3B8'} strokeWidth="1.5" />
                          <polygon points="87,15 90,9 93,15" fill={isDark ? '#64748B' : '#94A3B8'} />
                          <text x="75" y="22" fill={isDark ? '#94A3B8' : '#64748B'} fontSize="11" fontWeight="bold">y</text>

                          {/* f(x) = x³ - 3x² + 4 Kübik Fonksiyon Eğrisi */}
                          <path
                            d="M 30 145 C 60 125, 75 40, 90 40 C 115 40, 160 110, 190 110 C 215 110, 235 70, 250 25"
                            fill="none"
                            stroke="#A855F7"
                            strokeWidth="3.5"
                          />

                          {/* Yerel maksimum noktası (0, 4) */}
                          <circle cx="90" cy="40" r="4.5" fill="#EC4899" />
                          <text x="98" y="44" fill={isDark ? '#FFF' : '#0F172A'} fontSize="11" fontWeight="black">(0, 4)</text>

                          {/* x = 2 apsisli teğet noktası (2, 0) */}
                          <circle cx="190" cy="110" r="5" fill="#10B981" />
                          <text x="184" y="127" fill={isDark ? '#FFF' : '#0F172A'} fontSize="11" fontWeight="black">x = 2</text>

                          {/* Teğet Doğrusu (y = 0, yatay teğet d doğrusu) */}
                          <line x1="140" y1="110" x2="240" y2="110" stroke="#10B981" strokeWidth="2.5" strokeDasharray="4 3" />
                          <text x="200" y="103" fill="#10B981" fontSize="10.5" fontWeight="black">d: y = 0 (teğet)</text>

                          {/* x = -1 kökü */}
                          <circle cx="50" cy="110" r="3" fill={isDark ? '#94A3B8' : '#64748B'} />
                          <text x="44" y="125" fill={isDark ? '#94A3B8' : '#64748B'} fontSize="10">-1</text>
                        </svg>
                        <span className="text-[11px] font-semibold text-slate-400 mt-2">
                          Şekil 1: f(x) = x³ - 3x² + 4 grafiği ve x = 2 noktasındaki yatay d teğet doğrusu
                        </span>
                      </div>
                    )}

                    {/* 2. Soru İçin Parabol ve Alan Şekli */}
                    {activeTestResource.questions[activeQuestionIdx].svgGraphic === 'integral_area' && (
                      <div
                        className="my-4 p-4 rounded-2xl border flex flex-col items-center justify-center max-w-md mx-auto"
                        style={{
                          backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)',
                          borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                        }}
                      >
                        <svg width="280" height="150" viewBox="0 0 280 150">
                          <line x1="20" y1="120" x2="260" y2="120" stroke={isDark ? '#64748B' : '#94A3B8'} strokeWidth="1.5" />
                          <line x1="140" y1="140" x2="140" y2="20" stroke={isDark ? '#64748B' : '#94A3B8'} strokeWidth="1.5" />
                          {/* Taranan Alan */}
                          <path
                            d="M 60 120 Q 140 20 220 120 Z"
                            fill="rgba(168, 85, 247, 0.2)"
                            stroke="#A855F7"
                            strokeWidth="3"
                          />
                          <circle cx="140" cy="30" r="4" fill="#EC4899" />
                          <text x="148" y="34" fill={isDark ? '#FFF' : '#0F172A'} fontSize="11" fontWeight="black">T(0, 4)</text>
                          <text x="52" y="135" fill={isDark ? '#94A3B8' : '#64748B'} fontSize="10.5" fontWeight="bold">-2</text>
                          <text x="215" y="135" fill={isDark ? '#94A3B8' : '#64748B'} fontSize="10.5" fontWeight="bold">2</text>
                          <text x="125" y="85" fill="#A855F7" fontSize="12" fontWeight="black">Alan = ?</text>
                        </svg>
                        <span className="text-[11px] font-semibold text-slate-400 mt-2">
                          Şekil 2: f(x) = 4 - x² parabolü ve x-ekseni arasında kalan kapalı boyalı alan
                        </span>
                      </div>
                    )}

                    {/* Şıklar Listesi */}
                    <div className="space-y-3 my-6">
                      {activeTestResource.questions[activeQuestionIdx].options.map((opt) => {
                        const isSelected =
                          userAnswers[activeTestResource.questions[activeQuestionIdx].questionNumber] === opt.key;
                        return (
                          <button
                            key={opt.key}
                            onClick={() =>
                              handleSelectAnswer(
                                activeTestResource.questions[activeQuestionIdx].questionNumber,
                                opt.key
                              )
                            }
                            className={`w-full p-4 rounded-2xl border text-left flex items-center gap-4 transition-all duration-200 cursor-pointer ${
                              isSelected
                                ? 'bg-purple-600/20 border-purple-500 shadow-md scale-[1.01]'
                                : 'hover:bg-white/5 border-transparent'
                            }`}
                            style={{
                              backgroundColor: isSelected
                                ? undefined
                                : isDark
                                ? 'rgba(255,255,255,0.03)'
                                : 'rgba(0,0,0,0.02)',
                              borderColor: isSelected
                                ? undefined
                                : isDark
                                ? 'rgba(255,255,255,0.08)'
                                : 'rgba(0,0,0,0.06)',
                            }}
                          >
                            <span
                              className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-sm shrink-0 border transition-all ${
                                isSelected
                                  ? 'bg-purple-600 text-white border-purple-400 shadow-md'
                                  : 'border-slate-500 text-slate-400'
                              }`}
                            >
                              {opt.key}
                            </span>
                            <span
                              className="text-sm sm:text-base font-semibold"
                              style={{ color: isDark ? '#E2E8F0' : '#1E293B' }}
                            >
                              {opt.text}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Soru İleri / Geri Navigasyonu */}
                  <div className="flex items-center justify-between pt-6 border-t mt-8" style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }}>
                    <button
                      onClick={() => switchQuestion(Math.max(0, activeQuestionIdx - 1))}
                      disabled={activeQuestionIdx === 0}
                      className="px-4 py-2 rounded-xl text-xs font-black border flex items-center gap-2 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white/5"
                      style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' }}
                    >
                      <ChevronLeft size={16} />
                      <span>Önceki Soru</span>
                    </button>

                    <span className="text-xs font-bold text-slate-400">
                      Soru {activeQuestionIdx + 1} / {activeTestResource.questions.length}
                    </span>

                    <button
                      onClick={() =>
                        switchQuestion(
                          Math.min(activeTestResource.questions.length - 1, activeQuestionIdx + 1)
                        )
                      }
                      disabled={activeQuestionIdx === activeTestResource.questions.length - 1}
                      className="px-4 py-2 rounded-xl text-xs font-black bg-purple-600 hover:bg-purple-500 text-white flex items-center gap-2 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed shadow-md shadow-purple-600/30"
                    >
                      <span>Sonraki Soru</span>
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              </div>

              {/* SAĞ BÖLGE: İNTERAKTİF OPTİK FORM (OPTICAL ANSWER SHEET) */}
              <div
                className="w-full lg:w-80 shrink-0 p-5 overflow-y-auto select-none border-t lg:border-t-0 flex flex-col justify-between"
                style={{
                  backgroundColor: isDark ? 'rgba(15,18,28,0.7)' : 'rgba(248,250,252,0.95)',
                  borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                }}
              >
                <div>
                  <div className="flex items-center justify-between pb-3 border-b mb-4" style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }}>
                    <div className="flex items-center gap-2">
                      <Layers size={16} className="text-purple-600 dark:text-purple-400" />
                      <span className="text-xs font-black uppercase tracking-wider" style={{ color: isDark ? '#FFF' : '#0F172A' }}>
                        Optik Form
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-purple-700 dark:text-purple-400">
                      {Object.keys(userAnswers).length} / {activeTestResource.questions.length} İşaretli
                    </span>
                  </div>

                  {/* Optik Doldurma Satırları */}
                  <div className="space-y-2.5">
                    {activeTestResource.questions.map((q, idx) => {
                      const isCurrent = activeQuestionIdx === idx;
                      const answered = userAnswers[q.questionNumber];
                      const isFlagged = flaggedQuestions[q.questionNumber];

                      return (
                        <div
                          key={q.id}
                          onClick={() => switchQuestion(idx)}
                          className={`p-2 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                            isCurrent
                              ? 'bg-purple-100/70 dark:bg-purple-500/15 border-purple-500 shadow-sm'
                              : 'border-transparent hover:bg-black/5 dark:hover:bg-white/5'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-black w-5 text-slate-700 dark:text-slate-400">
                              {q.questionNumber < 10 ? `0${q.questionNumber}` : q.questionNumber}
                            </span>
                            {isFlagged && <Bookmark size={12} className="text-amber-500 fill-amber-500" />}
                          </div>

                          {/* Optik Yuvarlaklar (A B C D E) */}
                          <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                            {(['A', 'B', 'C', 'D', 'E'] as const).map((optKey) => {
                              const isChecked = answered === optKey;
                              return (
                                <button
                                  key={optKey}
                                  onClick={() => handleSelectAnswer(q.questionNumber, optKey)}
                                  title={`Soru ${q.questionNumber} - ${optKey}`}
                                  className={`w-6 h-6 rounded-full border text-[10px] font-black flex items-center justify-center transition-all cursor-pointer ${
                                    isChecked
                                      ? 'bg-purple-600 text-white border-purple-300 shadow-[0_0_10px_rgba(124,58,237,0.8)] scale-110'
                                      : 'border-slate-300 dark:border-slate-500/50 text-slate-700 dark:text-slate-400 hover:border-purple-500'
                                  }`}
                                  style={{
                                    backgroundColor: isChecked ? undefined : isDark ? '#141824' : '#FFFFFF',
                                  }}
                                >
                                  {optKey}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Alt Kısım: Hızlı Durum Açıklaması */}
                <div className="pt-4 border-t mt-4 text-[11px] text-slate-600 dark:text-slate-400 font-semibold flex flex-col gap-1.5" style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }}>
                  <div className="flex items-center justify-between">
                    <span>Toplam İşaretlenen:</span>
                    <strong className="text-purple-700 dark:text-purple-400 font-black">{Object.keys(userAnswers).length}</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Boş Bırakılan:</span>
                    <strong className="text-slate-700 dark:text-slate-300 font-black">
                      {activeTestResource.questions.length - Object.keys(userAnswers).length}
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              DURUM B: TEST SONUÇ VE KAZANIM ANALİZ RAPORU
              ================================================================ */}
          {activeTestResource && testResult && (
            <div className="flex-1 overflow-y-auto p-6 sm:p-10 select-none">
              <div className="max-w-4xl mx-auto space-y-6">
                {/* Sonuç Kartı Başlığı */}
                <div
                  className="rounded-3xl p-6 sm:p-8 border shadow-xl relative overflow-hidden"
                  style={{
                    background: isDark
                      ? 'linear-gradient(135deg, rgba(30, 27, 75, 0.8) 0%, rgba(15, 23, 42, 0.95) 100%)'
                      : 'linear-gradient(135deg, rgba(238, 242, 255, 0.9) 0%, rgba(248, 250, 252, 0.95) 100%)',
                    borderColor: isDark ? 'rgba(124, 58, 237, 0.35)' : 'rgba(124, 58, 237, 0.2)',
                  }}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                    <div>
                      <span className="px-3 py-1 rounded-full text-xs font-black bg-purple-100 dark:bg-purple-500/20 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-500/30 uppercase tracking-wider">
                        Optik Değerlendirme Tamamlandı
                      </span>
                      <h2 className="text-xl sm:text-2xl font-black mt-2" style={{ color: isDark ? '#FFF' : '#0F172A' }}>
                        {testResult.resourceTitle}
                      </h2>
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-400 mt-1">
                        Tarih: {testResult.date} • Süre: {Math.round(testResult.timeSpentSeconds / 60)} dk kullanıldı
                      </p>
                    </div>

                    {/* Net Skoru */}
                    <div className="p-4 rounded-2xl bg-purple-600 text-white flex flex-col items-center justify-center shrink-0 min-w-[150px] shadow-lg shadow-purple-600/30">
                      <span className="text-[11px] font-bold uppercase tracking-wider opacity-90">Net Puanı</span>
                      <span className="text-3xl font-black">{testResult.netScore}</span>
                      <span className="text-[10px] font-medium opacity-80 mt-0.5">
                        {testResult.totalQuestions} Soruda
                      </span>
                    </div>
                  </div>

                  {/* 4'lü İstatistik Metrikleri */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t" style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)' }}>
                    <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-center">
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-400 block">Doğru</span>
                      <span className="text-xl font-black text-emerald-700 dark:text-emerald-400">{testResult.correctCount}</span>
                    </div>
                    <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-center">
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-400 block">Yanlış</span>
                      <span className="text-xl font-black text-rose-700 dark:text-rose-400">{testResult.wrongCount}</span>
                    </div>
                    <div className="p-3 rounded-2xl bg-slate-500/10 border border-slate-500/20 text-center">
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-400 block">Boş</span>
                      <span className="text-xl font-black text-slate-700 dark:text-slate-300">{testResult.emptyCount}</span>
                    </div>
                    <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-center">
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-400 block">Başarı Oranı</span>
                      <span className="text-xl font-black text-amber-700 dark:text-amber-400">
                        %{Math.round((testResult.correctCount / testResult.totalQuestions) * 100)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Soru Başına Harcanan Süreler Karnesi */}
                <div
                  className="rounded-3xl p-6 border shadow-sm"
                  style={{
                    backgroundColor: isDark ? '#141824' : '#FFFFFF',
                    borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                  }}
                >
                  <h3 className="text-sm font-black uppercase tracking-wider mb-4 pb-3 border-b" style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)', color: isDark ? '#FFF' : '#0F172A' }}>
                    ⏱️ Soru Başına Çözüm Hızı (ÖSYM Hız Analizi)
                  </h3>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {activeTestResource.questions.map((q) => {
                      const dur = testResult.questionDurations[q.questionNumber] || 0;
                      return (
                        <div
                          key={q.id}
                          className="p-3 rounded-xl border text-center"
                          style={{
                            backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)',
                            borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)',
                          }}
                        >
                          <span className="text-[11px] font-bold text-slate-700 dark:text-slate-400 block">Soru #{q.questionNumber}</span>
                          <span className="text-base font-black text-purple-700 dark:text-purple-400 font-mono mt-1 block">
                            {formatTimer(dur)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Konu & Kazanım Analizi */}
                <div
                  className="rounded-3xl p-6 border shadow-sm"
                  style={{
                    backgroundColor: isDark ? '#141824' : '#FFFFFF',
                    borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                  }}
                >
                  <div className="flex items-center gap-2 mb-4 pb-3 border-b" style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }}>
                    <BarChart3 size={18} className="text-purple-600 dark:text-purple-400" />
                    <h3 className="text-sm font-black uppercase tracking-wider" style={{ color: isDark ? '#FFF' : '#0F172A' }}>
                      Kazanım & Konu Analizi (Gelişim Raporu)
                    </h3>
                  </div>

                  <div className="space-y-3">
                    {testResult.topicBreakdown.map((t, idx) => {
                      const pct = Math.round((t.correct / t.total) * 100);
                      const isWeak = t.wrong > 0 || pct < 60;

                      return (
                        <div
                          key={idx}
                          className="p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          style={{
                            backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)',
                            borderColor: isWeak
                              ? 'rgba(244, 63, 94, 0.3)'
                              : isDark
                              ? 'rgba(255,255,255,0.06)'
                              : 'rgba(0,0,0,0.05)',
                          }}
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-xs" style={{ color: isDark ? '#FFF' : '#0F172A' }}>
                                {t.topic}
                              </span>
                              {isWeak && (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30">
                                  Tekrar Önerilir
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-600 dark:text-slate-400 font-semibold">
                              {t.total} Soruda {t.correct} Doğru, {t.wrong} Yanlış
                            </span>
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="w-28 bg-black/10 dark:bg-white/10 h-2.5 rounded-full overflow-hidden p-0.5">
                              <div
                                className={`h-full rounded-full ${
                                  pct >= 75 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-500' : 'bg-rose-500'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-xs font-mono font-black w-10 text-right text-slate-800 dark:text-slate-200">%{pct}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Butonlar */}
                <div className="flex items-center justify-end gap-3 pt-4">
                  <button
                    onClick={exitSolver}
                    className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black text-xs shadow-lg shadow-purple-600/30 cursor-pointer transition-all hover:scale-105"
                  >
                    Kütüphaneye Geri Dön
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              DURUM C: KÜTÜPHANE KATALOĞU (SOL MENÜ 9, 10, 11, 12, TYT, AYT)
              ================================================================ */}
          {!activeTestResource && (
            <div className="flex-1 flex overflow-hidden">
              {/* SOL MENÜ */}
              <div
                className="w-56 sm:w-64 shrink-0 border-r p-4 overflow-y-auto select-none flex flex-col justify-between"
                style={{
                  backgroundColor: isDark ? 'rgba(15,18,28,0.6)' : 'rgba(248,250,252,0.85)',
                  borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                }}
              >
                <div className="space-y-1">
                  <div className="px-3 py-2 text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Sınıf & Sınav Düzeyi
                  </div>

                  {[
                    { id: 'all', label: 'Tüm Kaynaklar', icon: BookOpen, badge: INITIAL_RESOURCES.length },
                    { id: '9', label: '9. Sınıf', icon: GraduationCap, badge: 'Lise 1' },
                    { id: '10', label: '10. Sınıf', icon: GraduationCap, badge: 'Lise 2' },
                    { id: '11', label: '11. Sınıf', icon: GraduationCap, badge: 'Lise 3' },
                    { id: '12', label: '12. Sınıf', icon: GraduationCap, badge: 'YKS Adayı' },
                    { id: 'tyt', label: 'TYT Deneme & Soru', icon: Flame, badge: 'Temel' },
                    { id: 'ayt', label: 'AYT Deneme & Soru', icon: Sparkles, badge: 'Alan' },
                  ].map((item) => {
                    const isSelected = selectedGrade === item.id;
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        onClick={() => setSelectedGrade(item.id as GradeLevel)}
                        className={`w-full px-3.5 py-2.5 rounded-2xl text-left flex items-center justify-between text-xs font-bold transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                            : 'text-slate-700 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon size={16} />
                          <span>{item.label}</span>
                        </div>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-lg font-mono font-bold ${
                            isSelected ? 'bg-white/20 text-white' : 'bg-black/5 dark:bg-white/10 text-slate-700 dark:text-slate-400'
                          }`}
                        >
                          {item.badge}
                        </span>
                      </button>
                    );
                  })}

                  {/* Analiz & Çözüm Geçmişi */}
                  <div className="pt-4 mt-4 border-t" style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }}>
                    <button
                      onClick={() => setSelectedGrade('stats')}
                      className={`w-full px-3.5 py-2.5 rounded-2xl text-left flex items-center justify-between text-xs font-bold transition-all cursor-pointer ${
                        selectedGrade === 'stats'
                          ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                          : 'text-slate-700 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <BarChart3 size={16} />
                        <span>Çözüm Geçmişim & Karne</span>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded-lg bg-black/5 dark:bg-white/10 font-mono font-bold text-slate-700 dark:text-slate-400">
                        {solvedHistory.length}
                      </span>
                    </button>
                  </div>
                </div>

                <div
                  className="p-3 rounded-2xl border text-[11px] text-slate-700 dark:text-slate-400 mt-4"
                  style={{
                    backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)',
                    borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)',
                  }}
                >
                  <p className="font-semibold leading-relaxed">
                    💡 İpucu: PDF üzerine çizim yapabilir, çözümlerinizi doğrudan öğretmeninize gönderebilirsiniz.
                  </p>
                </div>
              </div>

              {/* SAĞ İÇERİK LİSTESİ */}
              <div className="flex-1 overflow-y-auto p-5 sm:p-7">
                {selectedGrade === 'stats' ? (
                  <div className="max-w-4xl space-y-6">
                    <div className="flex items-center justify-between pb-4 border-b" style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }}>
                      <div>
                        <h2 className="text-xl font-black" style={{ color: isDark ? '#FFF' : '#0F172A' }}>
                          Kütüphane Çözüm Geçmişi & Başarı Karnem
                        </h2>
                        <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                          Z-Kitap üzerinden çözdüğünüz deneme ve soru kayıtları
                        </p>
                      </div>
                      <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-100 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-500/30">
                        {solvedHistory.length} Kayıtlı Aktivite
                      </span>
                    </div>

                    {/* Özet Kartları */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="p-5 rounded-2xl border bg-purple-50 dark:bg-purple-500/10 border-purple-200 dark:border-purple-500/20">
                        <span className="text-xs font-bold text-slate-600 dark:text-slate-400 block">Toplam Çözülen Soru</span>
                        <span className="text-3xl font-black text-purple-700 dark:text-purple-400 mt-1 block">{totalQuestionsSolved}</span>
                        <span className="text-[11px] text-slate-600 dark:text-slate-400 font-semibold mt-1 block">{totalCorrect} Doğru • {totalWrong} Yanlış</span>
                      </div>
                      <div className="p-5 rounded-2xl border bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20">
                        <span className="text-xs font-bold text-slate-600 dark:text-slate-400 block">Genel Başarı Oranı</span>
                        <span className="text-3xl font-black text-emerald-700 dark:text-emerald-400 mt-1 block">%{overallSuccess}</span>
                        <span className="text-[11px] text-slate-600 dark:text-slate-400 font-semibold mt-1 block">Tüm dersler ortalaması</span>
                      </div>
                      <div className="p-5 rounded-2xl border bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/20">
                        <span className="text-xs font-bold text-slate-600 dark:text-slate-400 block">Tamamlanan Deneme</span>
                        <span className="text-3xl font-black text-amber-700 dark:text-amber-400 mt-1 block">{solvedHistory.length}</span>
                        <span className="text-[11px] text-slate-600 dark:text-slate-400 font-semibold mt-1 block">Süreli optik sınavlar</span>
                      </div>
                    </div>

                    {/* Son Çözülenler */}
                    <div className="space-y-3">
                      <h3 className="text-sm font-black text-slate-700 dark:text-slate-400 uppercase tracking-wider">
                        Son Çözülen Sınavlar & Karneler
                      </h3>

                      {solvedHistory.length === 0 ? (
                        <div className="p-8 rounded-2xl border border-dashed text-center text-slate-400 text-xs" style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' }}>
                          Henüz çözülmüş bir deneme kaydı yok. Sol menüden bir Z-Kitap seçip hemen başlayabilirsiniz!
                        </div>
                      ) : (
                        solvedHistory.map((rec) => (
                          <div
                            key={rec.id}
                            className="p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all"
                            style={{
                              backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)',
                              borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                            }}
                          >
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-purple-600 text-white">
                                  {rec.gradeBadge}
                                </span>
                                <h4 className="text-sm font-black" style={{ color: isDark ? '#FFF' : '#0F172A' }}>
                                  {rec.resourceTitle}
                                </h4>
                              </div>
                              <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                                {rec.date} • {rec.totalQuestions} Soru • Doğru: {rec.correctCount} • Yanlış: {rec.wrongCount} • Boş: {rec.emptyCount}
                              </p>
                            </div>

                            <div className="flex items-center gap-3">
                              <div className="text-right">
                                <span className="text-xs font-bold text-slate-600 dark:text-slate-400 block">Net Skoru</span>
                                <span className="text-xl font-black text-purple-700 dark:text-purple-400">{rec.netScore} Net</span>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Üst Arama & Tip Filtresi */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b" style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }}>
                      <div
                        className="relative flex-1 max-w-md flex items-center rounded-2xl border px-3.5 py-2"
                        style={{
                          backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)',
                          borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                        }}
                      >
                        <Search size={16} className="text-slate-500 dark:text-slate-400 shrink-0 mr-2.5" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Deneme, konu, soru veya yazar ara..."
                          className="bg-transparent text-xs sm:text-sm font-semibold outline-none w-full"
                          style={{ color: isDark ? '#FFF' : '#0F172A' }}
                        />
                        {searchQuery && (
                          <button onClick={() => setSearchQuery('')} className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white">
                            <X size={14} />
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
                        {[
                          { id: 'all', label: 'Tümü' },
                          { id: 'deneme', label: '📝 Denemeler' },
                          { id: 'soru-bankasi', label: '📚 Soru Bankası' },
                          { id: 'fasikul', label: '📑 Fasiküller' },
                        ].map((btn) => (
                          <button
                            key={btn.id}
                            onClick={() => setSelectedType(btn.id as ResourceType)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer whitespace-nowrap ${
                              selectedType === btn.id
                                ? 'bg-purple-600 text-white border-purple-500 shadow-sm'
                                : 'text-slate-700 dark:text-slate-400 border-transparent hover:bg-black/5 dark:hover:bg-white/5'
                            }`}
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Kaynak Kartları */}
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                      {filteredResources.map((item) => (
                        <div
                          key={item.id}
                          className="p-5 rounded-3xl border flex flex-col justify-between transition-all duration-200 hover:scale-[1.01] shadow-sm group"
                          style={{
                            backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : '#FFFFFF',
                            borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
                          }}
                        >
                          <div>
                            <div className="flex items-center justify-between text-xs mb-3 font-bold">
                              <div className="flex items-center gap-2">
                                <span
                                  className="px-2.5 py-1 rounded-xl text-[10px] font-black text-white uppercase shadow-sm"
                                  style={{ backgroundColor: item.subjectColor }}
                                >
                                  {item.subject}
                                </span>
                                <span className="px-2 py-0.5 rounded-lg text-[10px] font-black uppercase bg-purple-100 dark:bg-purple-500/15 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-500/25">
                                  {item.gradeBadge}
                                </span>
                              </div>
                              <span className="text-[11px] font-mono font-semibold text-slate-600 dark:text-slate-400">
                                {item.pages} Sayfa • {item.questionCount} Soru
                              </span>
                            </div>

                            <h3
                              className="text-sm font-black leading-snug line-clamp-2 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors"
                              style={{ color: isDark ? '#FFF' : '#0F172A' }}
                            >
                              {item.title}
                            </h3>

                            <p className="text-xs text-slate-700 dark:text-slate-300 font-medium line-clamp-2 mt-2 leading-relaxed">
                              {item.description}
                            </p>

                            <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 mt-3 truncate">
                              ✍️ Hazırlayan: {item.author}
                            </p>
                          </div>

                          <div className="mt-5 pt-3.5 border-t flex items-center justify-between gap-2" style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }}>
                            <button
                              onClick={() => alert(`"${item.title}" PDF fasikülü indirildi.`)}
                              className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5 border border-transparent hover:border-slate-300 dark:hover:border-white/10 flex items-center gap-1.5 transition-all cursor-pointer"
                              title="PDF Olarak İndir"
                            >
                              <Download size={13} />
                              <span className="hidden sm:inline">PDF</span>
                            </button>

                            <button
                              onClick={() => startTest(item)}
                              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black text-xs flex items-center gap-2 cursor-pointer shadow-md shadow-purple-600/30 transition-all hover:scale-105"
                            >
                              <Play size={13} fill="currentColor" />
                              <span>Z-Kitap Aç & Çöz</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </motion.div>

      {/* ====================================================================
          MODAL 1: ÖZEL SÜRE VE POMODORO ZAMANLAYICI MODALI
          ==================================================================== */}
      <AnimatePresence>
        {showTimerModal && (
          <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md rounded-3xl p-6 sm:p-7 border shadow-2xl space-y-5"
              style={{
                backgroundColor: isDark ? '#141824' : '#FFFFFF',
                borderColor: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.1)',
              }}
            >
              <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)' }}>
                <div className="flex items-center gap-2.5">
                  <Timer className="text-purple-600 dark:text-purple-400" size={20} />
                  <h3 className="text-base font-black" style={{ color: isDark ? '#FFF' : '#0F172A' }}>
                    Süre & Pomodoro İstasyonu
                  </h3>
                </div>
                <button onClick={() => setShowTimerModal(false)} className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors">
                  <X size={18} />
                </button>
              </div>

              {/* Seçenek 1: Pomodoro Modu (25 dk Ders + 5 dk Mola) */}
              <div
                onClick={applyPomodoro}
                className="p-4 rounded-2xl border cursor-pointer hover:border-purple-500 transition-all flex items-center justify-between"
                style={{
                  backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
                  borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
                }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-500 flex items-center justify-center text-xl shrink-0">
                    🍅
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-black" style={{ color: isDark ? '#FFF' : '#0F172A' }}>
                      Pomodoro Tekniği (25 dk + 5 dk)
                    </h4>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 font-medium">
                      25 dakika kesintisiz soru çözümü, ardından 5 dakika dinlenme molası.
                    </p>
                  </div>
                </div>
                <ChevronRight size={16} className="text-slate-600 dark:text-slate-400" />
              </div>

              {/* Seçenek 2: Özel Dakika Belirle */}
              <div
                className="p-4 rounded-2xl border space-y-3"
                style={{
                  backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
                  borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black" style={{ color: isDark ? '#FFF' : '#0F172A' }}>
                    Özel Sınav / Test Süresi (Dakika)
                  </span>
                  <span className="text-sm font-mono font-black text-purple-700 dark:text-purple-400">
                    {customMinutesInput} dk
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {[15, 25, 40, 60, 90, 135].map((m) => (
                    <button
                      key={m}
                      onClick={() => setCustomMinutesInput(m)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                        customMinutesInput === m
                          ? 'bg-purple-600 text-white border-purple-400 shadow-sm'
                          : 'border-slate-300 dark:border-slate-500/30 text-slate-700 dark:text-slate-400 hover:bg-black/5 dark:hover:bg-white/5'
                      }`}
                    >
                      {m} dk
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => applyCustomTimer(customMinutesInput)}
                  className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black text-xs shadow-md shadow-purple-600/30 transition-all cursor-pointer"
                >
                  Özel Süreyi Başlat ({customMinutesInput} Dakika)
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 2: ÇÖZÜMLÜ PDF'İ ÖĞRETMENE GÖNDERME MODALI
          "öğretmene kaydedilmiş halini gönderebilsin"
          ==================================================================== */}
      <AnimatePresence>
        {showSendModal && (
          <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md rounded-3xl p-6 sm:p-7 border shadow-2xl space-y-5"
              style={{
                backgroundColor: isDark ? '#141824' : '#FFFFFF',
                borderColor: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.1)',
              }}
            >
              <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)' }}>
                <div className="flex items-center gap-2.5">
                  <Send className="text-purple-600 dark:text-purple-400" size={20} />
                  <h3 className="text-base font-black" style={{ color: isDark ? '#FFF' : '#0F172A' }}>
                    Çözümü Öğretmene İlet
                  </h3>
                </div>
                <button onClick={() => setShowSendModal(false)} className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors">
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-400 block mb-1.5">Öğretmen Seçimi:</label>
                  <select
                    value={selectedTeacher}
                    onChange={(e) => setSelectedTeacher(e.target.value)}
                    className="w-full p-3 rounded-xl border outline-none font-semibold"
                    style={{
                      backgroundColor: isDark ? '#0D0F17' : '#F1F5F9',
                      borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.1)',
                      color: isDark ? '#FFF' : '#0F172A',
                    }}
                  >
                    <option value="Burak Aksoy (Matematik)">Burak Aksoy — Matematik Zümre Başkanı</option>
                    <option value="Selin Demir (Fizik)">Selin Demir — Fizik Öğretmeni</option>
                    <option value="Emre Can (Kimya)">Emre Can — Kimya Öğretmeni</option>
                    <option value="Ayşe Öztürk (Biyoloji)">Ayşe Öztürk — Biyoloji Öğretmeni</option>
                    <option value="Mehmet Hoca (Türkçe)">Mehmet Hoca — Türk Dili & Edebiyatı</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-400 block mb-1.5">Öğretmene Notun (İsteğe Bağlı):</label>
                  <textarea
                    rows={3}
                    value={teacherNote}
                    onChange={(e) => setTeacherNote(e.target.value)}
                    placeholder="Örn: Hocam 2. ve 4. sorunun teğet ve integral çözüm adımlarını PDF üzerine çizdim, bakar mısınız?"
                    className="w-full p-3 rounded-xl border outline-none font-medium resize-none text-xs"
                    style={{
                      backgroundColor: isDark ? '#0D0F17' : '#F1F5F9',
                      borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.1)',
                      color: isDark ? '#FFF' : '#0F172A',
                    }}
                  />
                </div>

                <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-300 text-[11px] leading-relaxed">
                  ✓ PDF üzerindeki tüm kurşun kalem, fosforlu alt çizgi ve optik işaretlemeleriniz otomatik olarak dijital dosya olarak paketlenecektir.
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  onClick={() => setShowSendModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white"
                >
                  Vazgeç
                </button>
                <button
                  onClick={handleSendToTeacher}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black text-xs shadow-lg shadow-purple-600/30 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Send size={13} />
                  <span>Öğretmene Gönder</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
