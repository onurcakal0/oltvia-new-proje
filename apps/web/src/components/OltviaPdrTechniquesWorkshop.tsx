"use client";
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Wind,
  Compass,
  Brain,
  MessageSquare,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Sparkles,
  Shield,
  HelpCircle,
  Eye,
  Hand,
  Volume2,
  Flame,
  ArrowRight,
  Send,
  Lock,
  Unlock,
  Smile,
  AlertTriangle,
  Feather,
  ChevronRight,
  Maximize2,
  X,
  BookOpen,
  Plus,
  Check,
} from 'lucide-react';
import { RehberlikUi } from './OltviaStudentRehberlikView';

// ============================================================================
// TYPES
// ============================================================================

export type TechniqueCategory = 'relaxation' | 'grounding' | 'cognitive' | 'dialogue';

export interface TechniqueItem {
  id: string;
  category: TechniqueCategory;
  categoryName: string;
  title: string;
  subtitle: string;
  badge: string;
  badgeColor: string;
  icon: any;
  purpose: string;
  howItWorks: string[];
  scientificBase: string;
  practiceType:
    | 'breathing_box'
    | 'breathing_478'
    | 'diaphragm'
    | 'pmr'
    | 'grounding_54321'
    | 'safe_place'
    | 'abc_model'
    | 'stop_technique'
    | 'defusion'
    | 'worry_time'
    | 'empty_chair'
    | 'miracle_question';
}

// ============================================================================
// TECHNIQUES DATA (11 KLİNİK PSİKOLOJİK TEKNİK)
// ============================================================================

export const TECHNIQUES: TechniqueItem[] = [
  // ── 1. NEFES VE BEDENSEL GEVŞEME ──
  {
    id: 'box_breathing',
    category: 'relaxation',
    categoryName: 'Nefes ve Bedensel Gevşeme',
    title: 'Kutu Nefesi (4-4-4-4 Tekniği)',
    subtitle: 'Otonom sinir sistemini dengeleyen ritmik solunum döngüsü',
    badge: 'Navy SEAL Protokolü',
    badgeColor: '#10B981',
    icon: Wind,
    purpose: 'Sınav öncesi aşırı uyarılmayı, taşikardiyi (hızlı kalp atışı) ve panik tepkisini 2 dakika içinde durdurmak.',
    howItWorks: [
      '4 saniye boyunca burnundan derin bir nefes al.',
      '4 saniye boyunca akciğerlerini dolu tut.',
      '4 saniye boyunca ağzından yavaşça nefes ver.',
      '4 saniye boyunca ciğerlerin boş şekilde bekle.',
    ],
    scientificBase: 'Vagus sinirini uyararak parasempatik (dinlen ve sindir) sinir sistemini aktive eder, kortizol seviyesini hızla düşürür.',
    practiceType: 'breathing_box',
  },
  {
    id: 'breathing_478',
    category: 'relaxation',
    categoryName: 'Nefes ve Bedensel Gevşeme',
    title: '4-7-8 Nefes Tekniği',
    subtitle: 'Derin gevşeme, yoğun kaygı ve uykuya geçiş kürü',
    badge: 'Dr. Andrew Weil Tekniği',
    badgeColor: '#6366F1',
    icon: Wind,
    purpose: 'Yoğun sınav kaygısı, gece düşüncelerden uyuyamama ve panik anında bedeni doğal bir sakinleştiriciye sokmak.',
    howItWorks: [
      '4 saniye boyunca burnundan sessizce nefes al.',
      '7 saniye boyunca nefesini tut ve zihnini dinginleştir.',
      '8 saniye boyunca dudaklarını büzerek ıslık sesi gibi yavaşça ver.',
    ],
    scientificBase: 'Uzun süreli nefes verme evresi (8 saniye), kalp atış hızını biyomekanik olarak yavaşlatır ve zihinsel alarm durumunu kapatır.',
    practiceType: 'breathing_478',
  },
  {
    id: 'diaphragm',
    category: 'relaxation',
    categoryName: 'Nefes ve Bedensel Gevşeme',
    title: 'Diyafram Nefesi',
    subtitle: 'Göğüs yerine karın solunumu ile oksijen kapasitesini artırma',
    badge: 'Doğal Fizyoloji',
    badgeColor: '#0EA5E9',
    icon: Feather,
    purpose: 'Sığ göğüs nefesinin tetiklediği panik hissini ortadan kaldırmak ve tüm vücuda tam oksijenlenme sağlamak.',
    howItWorks: [
      'Bir elini göğsüne, diğer elini karnına koy.',
      'Nefes alırken göğsün neredeyse hiç hareket etmesin, sadece karnın bir balon gibi şişsin.',
      'Nefes verirken karnın içeri doğru yavaşça insin.',
    ],
    scientificBase: 'Diyafram kası tam hareket ettiğinde akciğer tabanındaki kılcal damarlar maksimum oksijen alır, beyne güven sinyali gider.',
    practiceType: 'diaphragm',
  },
  {
    id: 'pmr',
    category: 'relaxation',
    categoryName: 'Nefes ve Bedensel Gevşeme',
    title: 'Progresif (Aşamalı) Kas Gevşetme (PMR)',
    subtitle: 'Ayak parmaklarından yüz kaslarına kadar gerginliği boşaltma',
    badge: 'Jacobson Protokolü',
    badgeColor: '#8B5CF6',
    icon: Shield,
    purpose: 'Stresin vücutta kilitlediği kas gerginliğini, boyun, çene ve omuz ağrılarını fark edip serbest bırakmak.',
    howItWorks: [
      'Belirlenen kas grubunu 5 saniye boyunca tüm gücünle sık ve kas.',
      'Ani bir nefes verişle kasları tamamen serbest bırak (10 saniye gevşeme).',
      'Gerginlik ile gevşeme arasındaki sıcaklık ve hafiflik farkını hisset.',
    ],
    scientificBase: 'Bir kas maksimum kasıldıktan hemen sonra fizyolojik olarak daha derin bir gevşeme eşiğine ulaşır.',
    practiceType: 'pmr',
  },

  // ── 2. TOPRAKLAMA (GROUNDING) TEKNİKLERİ ──
  {
    id: 'grounding_54321',
    category: 'grounding',
    categoryName: 'Topraklama (Grounding)',
    title: '5-4-3-2-1 Duyusal Farkındalık Tekniği',
    subtitle: 'Zihindeki felaket senaryolarından "şimdi ve burada"ya dönüş',
    badge: 'Panik Önleme Çapası',
    badgeColor: '#EC4899',
    icon: Compass,
    purpose: 'Deneme sınavında veya panik anında kopan gerçeklik algısını duyular yoluyla anında mevcut ana sabitlemek.',
    howItWorks: [
      'Etrafında GÖREBİLDİĞİN 5 nesneyi fark et.',
      'DOKUNABİLDİĞİN 4 farklı dokuyu hisset (masanın kenarı, kalemin, kıyafetin).',
      'DUYABİLDİĞİN 3 farklı sesi dinle (saat tıkırtısı, uzaktaki uğultu, nefesin).',
      'KOKLAYABİLDİĞİN 2 kokuyu fark et.',
      'Ağzındaki 1 TADIN farkına var.',
    ],
    scientificBase: 'Duyusal girdiler beynin amigdala (korku merkezi) aktivitesini baskılayıp prefrontal korteksi (mantık merkezi) geri açar.',
    practiceType: 'grounding_54321',
  },
  {
    id: 'safe_place',
    category: 'grounding',
    categoryName: 'Topraklama (Grounding)',
    title: 'Güvenli Yer (Safe Place) İmgelemesi',
    subtitle: 'Zihinde sığınılacak dingin ve dokunulmaz bir liman inşa etme',
    badge: 'EMDR & İmgeleme',
    badgeColor: '#F59E0B',
    icon: Sparkles,
    purpose: 'Duygusal bunalma veya sınav stresinde zihnin güvende hissettiği içsel bir sığınakla sinir sistemini regüle etmek.',
    howItWorks: [
      'Kendini tamamen rahat, korunmuş ve huzurlu hissettiğin bir yer seç (orman gölü, sakin bir kumsal, kütüphane köşesi).',
      'O yerin renklerini, kokusunu, sıcaklığını ve seslerini tüm duyularınla zihninde canlandır.',
      'Bedenine yayılan güven hissini sabitle.',
    ],
    scientificBase: 'Beyin canlı olarak hayal edilen pozitif mekanları gerçek deneyim gibi algılar ve endorfin/oksitosin salgılar.',
    practiceType: 'safe_place',
  },

  // ── 3. BİLİŞSEL VE DUYGUSAL DÜZENLEME ──
  {
    id: 'abc_model',
    category: 'cognitive',
    categoryName: 'Bilişsel & Duygusal Düzenleme',
    title: 'ABC Modeli ve Düşünce Kaydı',
    subtitle: 'Otomatik felaket düşüncelerini rasyonel kanıtlarla yeniden çerçeveleme',
    badge: 'Bilişsel Davranışçı Terapi (CBT)',
    badgeColor: '#3B82F6',
    icon: Brain,
    purpose: '"Sınavım berbat geçecek, hiçbir şey bilmiyorum" gibi çarpık inançları çürütüp rasyonel alternatif geliştirmek.',
    howItWorks: [
      'A (Activating Event): Seni tetikleyen olayı yaz (Örn: Matematikte ilk 3 soruyu çözemedim).',
      'B (Beliefs): Zihninden geçen otomatik olumsuz düşünce (Örn: Ben aptalım, sınav bitti).',
      'C (Consequences): Hissettiğin duygu ve şiddeti (Örn: Panik, çaresizlik %90).',
      'D (Disputation): Bu düşünceye mantıksal itiraz ve kanıt (Örn: 37 soru daha var ve sınav anında zor sorular herkese zor gelir).',
      'E (Effective New Belief): Yeni dengeli düşünce ve duygu.',
    ],
    scientificBase: 'Bizi üzen veya korkutan olayların kendisi değil, o olaylara yüklediğimiz çarpıtılmış anlamlardır.',
    practiceType: 'abc_model',
  },
  {
    id: 'stop_technique',
    category: 'cognitive',
    categoryName: 'Bilişsel & Duygusal Düzenleme',
    title: 'Düşünce Durdurma (STOP Tekniği)',
    subtitle: 'Zihindeki felaket döngüsüne anında "Fren Basma"',
    badge: 'Kriz Müdahalesi',
    badgeColor: '#EF4444',
    icon: AlertTriangle,
    purpose: 'Kafanın içinde dönüp duran "ya kazanamazsam", "ya rezil olursam" girdabını tek bir refleksle kırmak.',
    howItWorks: [
      'S (Stop): Zihninde veya fısıltıyla "DUR!" de.',
      'T (Take a breath): Derin bir diyafram nefesi al.',
      'O (Observe): Bedenindeki gerginliği ve düşünceni yargılamadan izle.',
      'P (Proceed): Şimdi yapman gereken tek küçük eyleme geri dön.',
    ],
    scientificBase: 'Ruminasyon (geviş getiren düşünce) döngüsünü ani bir dikkat kesintisi ile sonlandırır.',
    practiceType: 'stop_technique',
  },
  {
    id: 'defusion',
    category: 'cognitive',
    categoryName: 'Bilişsel & Duygusal Düzenleme',
    title: 'Bilişsel Ayrışma (Cognitive Defusion)',
    subtitle: '"Düşünce sensin demek değildir; sadece zihninden geçen bir hava durumudur"',
    badge: 'Kabul ve Kararlılık (ACT)',
    badgeColor: '#14B8A6',
    icon: Feather,
    purpose: 'Olumsuz inançlarla kavga etmek yerine onlarla arana sağlıklı bir mesafe koymak.',
    howItWorks: [
      '"Ben yetersizim" demek yerine:',
      '"Şu anda yetersiz olduğuma dair bir düşünceye SAHİBİM" de.',
      'Düşünceyi gökyüzünden geçen bir bulut gibi izle; senin kimliğin gökyüzüdür, bulut değil.',
    ],
    scientificBase: 'Düşüncelerle özdeşleşmeyi kırarak bilişsel esnekliği ve psikolojik dayanıklılığı maksimize eder.',
    practiceType: 'defusion',
  },
  {
    id: 'worry_time',
    category: 'cognitive',
    categoryName: 'Bilişsel & Duygusal Düzenleme',
    title: 'Endişe Saati (Worry Time)',
    subtitle: 'Kaygıları gün boyu taşımak yerine 15 dakikalık "randevu kasası"na kilitleme',
    badge: 'Zaman Kısıtlama Protokolü',
    badgeColor: '#F97316',
    icon: Lock,
    purpose: 'Ders çalışırken akla gelen "gelecek kaygıları"nı erteleyip ders odaklanmasını korumak.',
    howItWorks: [
      'Ders çalışırken aklına bir kaygı geldiğinde onu hemen "Endişe Kasası"na yaz.',
      '"Bu konuyu saat 17:30\'daki 15 dakikalık Endişe Saatime erteliyorum" de ve dersine dön.',
      'Günü gelince o 15 dakikada endişeleri masaya yatır (çoğunun etkisini kaybettiğini göreceksin).',
    ],
    scientificBase: 'Kaygıyı bastırmak yerine kontrollü bir zaman dilimine hapsetmek bilinçaltının direnç üretmesini engeller.',
    practiceType: 'worry_time',
  },

  // ── 4. KONUŞMA VE ROL OYNAMA TEKNİKLERİ ──
  {
    id: 'empty_chair',
    category: 'dialogue',
    categoryName: 'Konuşma ve Rol Oynama',
    title: 'Boş Sandalye Tekniği (Empty Chair)',
    subtitle: 'İçindeki mükemmeliyetçi veya kaygılı parçayla yüzleşme ve diyalog',
    badge: 'Gestalt Terapisi',
    badgeColor: '#8B5CF6',
    icon: MessageSquare,
    purpose: 'Kendine acımasızca yüklenen "iç ses" ile şefkatli "yetişkin benlik" arasında barış ve uzlaşma sağlamak.',
    howItWorks: [
      'Karşındaki boş sandalyede seni sürekli eleştiren sesinin oturduğunu hayal et.',
      'O ses ne diyor? "Daha çok çalışmalısın, bu netler yetersiz!"',
      'Şimdi kendi yerine oturup ona yetişkin benliğinle cevap ver: "Elimden gelenin en iyisini yapıyorum ve dinlenmeye de hakkım var."',
    ],
    scientificBase: 'Bölünmüş benlik parçalarını dışsallaştırarak katarsis (duygusal boşalım) ve içsel bütünleşme sağlar.',
    practiceType: 'empty_chair',
  },
  {
    id: 'miracle_question',
    category: 'dialogue',
    categoryName: 'Konuşma ve Rol Oynama',
    title: 'Mucize Soru (The Miracle Question)',
    subtitle: 'Sorun odaklı kilitlenmeden çözüm ve vizyon odaklı zihne sıçrama',
    badge: 'Çözüm Odaklı Terapi (SFBT)',
    badgeColor: '#10B981',
    icon: Sparkles,
    purpose: '"Tıkandım, ne yapacağımı bilmiyorum" hissini kırıp başarıya giden ilk somut adımı keşfetmek.',
    howItWorks: [
      '"Bu gece uyuduğunda bir mucize olsa ve YKS/hayatla ilgili tüm sorunların çözülse..."',
      '"Sabah uyandığında bu mucizenin gerçekleştiğini ilk nerede ve ne yaparak anlardın?"',
      'Cevabındaki ilk küçük eylemi bugünün çalışma hedefine dönüştür.',
    ],
    scientificBase: 'Beynin problem odaklı savunma mekanizmasını atlatarak hedef ve eylem odaklı nöral yolları uyarır.',
    practiceType: 'miracle_question',
  },
];

// ============================================================================
// COMPONENT: PSIKOLOJİK TEKNİKLER ATÖLYESİ (HEM AÇIKLAYAN HEM UYGULATAN)
// ============================================================================

export default function OltviaPdrTechniquesWorkshop({ ui }: { ui: RehberlikUi }) {
  const isDark = ui.isDark;
  const [selectedCategory, setSelectedCategory] = useState<TechniqueCategory | 'all'>('all');
  const [activePracticeTechnique, setActivePracticeTechnique] = useState<TechniqueItem | null>(null);

  // ── KALICI SAYAÇ & YAPILDI / YAPILMADI SİSTEMİ ──
  const [techniqueCounts, setTechniqueCounts] = useState<Record<string, number>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('oltvia_pdr_technique_counts');
      if (saved) {
        setTechniqueCounts(JSON.parse(saved));
      }
    } catch (e) {
      console.error('PDR counts could not be read from localStorage:', e);
    }
  }, []);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const markTechniqueCompleted = (techId: string, delta = 1, showSuccessToast = true) => {
    setTechniqueCounts((prev) => {
      const current = prev[techId] || 0;
      const nextCount = Math.max(0, current + delta);
      const next = { ...prev, [techId]: nextCount };
      try {
        localStorage.setItem('oltvia_pdr_technique_counts', JSON.stringify(next));
      } catch (e) {
        console.error('PDR counts could not be saved:', e);
      }
      return next;
    });

    if (showSuccessToast) {
      const tech = TECHNIQUES.find((t) => t.id === techId);
      const title = tech ? tech.title : 'Teknik';
      triggerToast(`✓ "${title}" başarıyla kaydedildi!`);
    }
  };

  const toggleTechniqueStatus = (techId: string) => {
    const current = techniqueCounts[techId] || 0;
    if (current > 0) {
      // Sıfırla
      markTechniqueCompleted(techId, -current, false);
      triggerToast('Teknik "Yapılmadı" olarak işaretlendi.');
    } else {
      // 1 yap
      markTechniqueCompleted(techId, 1, true);
    }
  };

  // İstatistikler
  const uniqueCompletedCount = TECHNIQUES.filter((t) => (techniqueCounts[t.id] || 0) > 0).length;
  const totalPracticeCount = Object.values(techniqueCounts).reduce((a, b) => a + b, 0);

  // ── Practice State 1: 4-7-8 Breathing ──
  const [running478, setRunning478] = useState(false);
  const [phase478, setPhase478] = useState<'inhale' | 'hold' | 'exhale'>('inhale');
  const [seconds478, setSeconds478] = useState(4);
  const [cycles478, setCycles478] = useState(0);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (running478) {
      interval = setInterval(() => {
        setSeconds478((prev) => {
          if (prev <= 1) {
            if (phase478 === 'inhale') {
              setPhase478('hold');
              return 7;
            } else if (phase478 === 'hold') {
              setPhase478('exhale');
              return 8;
            } else {
              setPhase478('inhale');
              setCycles478((c) => c + 1);
              return 4;
            }
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [running478, phase478]);

  // ── Practice State 2: PMR Kas Gevşetme ──
  const [pmrStep, setPmrStep] = useState(0);
  const [pmrTimer, setPmrTimer] = useState(5);
  const [pmrMode, setPmrMode] = useState<'tense' | 'relax'>('tense');
  const [pmrRunning, setPmrRunning] = useState(false);
  const PMR_STEPS = [
    { title: 'Ayaklar & Parmaklar', desc: 'Ayak parmaklarını kıvırıp tüm gücünle sık...' },
    { title: 'Baldırlar & Bacaklar', desc: 'Bacaklarını öne ger ve baldırlarını kilitlercesine kas...' },
    { title: 'Karın & Mide Bölgesi', desc: 'Karnını taş gibi içeri çek ve kaslarını sık...' },
    { title: 'Omuzlar & Boyun', desc: 'Omuzlarını kulaklarına doğru çek, gerginliği topla...' },
    { title: 'Yüz & Çene Kasları', desc: 'Gözlerini ve çeneni sımsıkı kapat, tüm yüzünü kas...' },
  ];

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (pmrRunning) {
      interval = setInterval(() => {
        setPmrTimer((prev) => {
          if (prev <= 1) {
            if (pmrMode === 'tense') {
              setPmrMode('relax');
              return 10; // 10 saniye gevşeme
            } else {
              if (pmrStep < PMR_STEPS.length - 1) {
                setPmrStep((s) => s + 1);
                setPmrMode('tense');
                return 5;
              } else {
                setPmrRunning(false);
                return 0;
              }
            }
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [pmrRunning, pmrMode, pmrStep]);

  // ── Practice State 3: 5-4-3-2-1 Grounding ──
  const [groundingStep, setGroundingStep] = useState(5);
  const [groundingInputs, setGroundingInputs] = useState<Record<number, string[]>>({
    5: ['', '', '', '', ''],
    4: ['', '', '', ''],
    3: ['', '', ''],
    2: ['', ''],
    1: [''],
  });

  // ── Practice State 4: ABC Düşünce Kaydı ──
  const [abcA, setAbcA] = useState('');
  const [abcB, setAbcB] = useState('');
  const [abcC, setAbcC] = useState('');
  const [abcD, setAbcD] = useState('');
  const [abcSavedToast, setAbcSavedToast] = useState(false);

  // ── Practice State 5: STOP Tekniği ──
  const [stopPhase, setStopPhase] = useState<'idle' | 'stopped' | 'breathing' | 'observing' | 'proceeding'>('idle');

  // ── Practice State 6: Bilişsel Ayrışma (Defusion) ──
  const [defusionInput, setDefusionInput] = useState('');
  const [defusionTransformed, setDefusionTransformed] = useState(false);

  // ── Practice State 7: Endişe Saati Kasası ──
  const [worryInput, setWorryInput] = useState('');
  const [worryList, setWorryList] = useState<string[]>([
    'Tarih denemesindeki netlerimin yetişememesi korkusu',
    'Matematikte süre baskısı altında formülleri unutma kaygısı',
  ]);

  // ── Practice State 8: Mucize Soru ──
  const [miracleInput, setMiracleInput] = useState('');
  const [miracleAction, setMiracleAction] = useState('');
  const [miracleSaved, setMiracleSaved] = useState(false);

  // Filtered List
  const filteredTechniques = TECHNIQUES.filter((t) =>
    selectedCategory === 'all' ? true : t.category === selectedCategory
  );

  return (
    <div className="space-y-6">
      {/* Toast Bildirimi */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-6 right-6 z-[10001] px-4 py-3 rounded-2xl bg-emerald-600 text-white font-bold text-xs shadow-2xl flex items-center gap-2 border border-emerald-400"
          >
            <CheckCircle2 size={16} />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── ÜST BAŞLIK VE KATEGORİ FİLTRELERİ ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-black uppercase tracking-wider bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/25">
              Klinik & Kanıta Dayalı Teknikler
            </span>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              • Psikolojik Sağlamlık & Öz-Düzenleme
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
              ✓ {uniqueCompletedCount}/11 Teknik Uygulandı ({totalPracticeCount} Seans)
            </span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black tracking-tight" style={{ color: ui.tp }}>
            Psikolojik Teknikler & İnteraktif Uygulama Atölyesi
          </h3>
          <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Kaygıyı yönetmek, zihni dinginleştirmek ve odaklanmayı artırmak için kullanılan 11 bilimsel tekniği hem öğrenin hem de adım adım uygulayın.
          </p>
        </div>

        {/* Kategori Filtre Butonları */}
        <div
          className="flex items-center gap-1.5 p-1 rounded-2xl border overflow-x-auto shrink-0"
          style={{ backgroundColor: ui.soft, borderColor: ui.line }}
        >
          {[
            { id: 'all', label: 'Tümü (11)' },
            { id: 'relaxation', label: '🌬️ Gevşeme (4)' },
            { id: 'grounding', label: '🌍 Topraklama (2)' },
            { id: 'cognitive', label: '🧠 Bilişsel (4)' },
            { id: 'dialogue', label: '🎭 Konuşma (2)' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                selectedCategory === cat.id
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── 11 TEKNİK KARTLARI IZGARASI ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filteredTechniques.map((tech) => {
          const Icon = tech.icon;
          const count = techniqueCounts[tech.id] || 0;
          const isDone = count > 0;

          return (
            <div
              key={tech.id}
              className="p-5 sm:p-6 rounded-3xl border flex flex-col justify-between transition-all duration-300 hover:scale-[1.01] shadow-sm group relative overflow-hidden"
              style={{
                backgroundColor: isDark ? 'rgba(20, 24, 38, 0.7)' : '#FFFFFF',
                borderColor: isDark ? ui.line : 'rgba(0, 0, 0, 0.08)',
                boxShadow: isDark ? 'none' : '0 4px 20px -2px rgba(0, 0, 0, 0.05)',
              }}
            >
              <div>
                {/* KARTIN ÜSTÜNDEKİ SAYAÇ & DURUM BİLGİSİ (KULLANICININ İSTEDİĞİ KUTUCUĞUN ÜSTÜNE KAYDETME) */}
                <div className="flex items-center justify-between gap-2 mb-3.5 pb-2.5 border-b" style={{ borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }}>
                  <div className="flex items-center gap-1.5">
                    <span
                      className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase text-white shadow-sm"
                      style={{ backgroundColor: tech.badgeColor }}
                    >
                      {tech.badge}
                    </span>
                  </div>

                  {/* Yapıldı / Yapılmadı Butonu ve Sayacı */}
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleTechniqueStatus(tech.id);
                      }}
                      title={isDone ? 'Durumu değiştir / Yapılmadı yap' : 'Yapıldı olarak işaretle'}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-black transition-all flex items-center gap-1.5 border cursor-pointer ${
                        isDone
                          ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/25'
                          : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-white/10 hover:border-purple-400 hover:text-purple-600 dark:hover:text-purple-300'
                      }`}
                    >
                      {isDone ? (
                        <>
                          <CheckCircle2 size={13} className="stroke-[2.5] text-emerald-600 dark:text-emerald-400" />
                          <span>Yapıldı • {count} Kez</span>
                        </>
                      ) : (
                        <>
                          <span className="w-2 h-2 rounded-full border border-slate-400 dark:border-slate-500"></span>
                          <span>Henüz Yapılmadı</span>
                        </>
                      )}
                    </button>

                    {/* Hızlı +1 Kez Yap Butonu */}
                    {isDone && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          markTechniqueCompleted(tech.id, 1);
                        }}
                        title="Tekrar uyguladım (+1 Kez)"
                        className="h-6 px-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 flex items-center justify-center text-[11px] font-black transition-all cursor-pointer"
                      >
                        +1
                      </button>
                    )}
                  </div>
                </div>

                {/* Kart İkonu & Başlığı */}
                <div className="flex items-start gap-3">
                  <div
                    className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-md shrink-0 mt-0.5"
                    style={{ backgroundColor: tech.badgeColor }}
                  >
                    <Icon size={20} />
                  </div>
                  <div>
                    <h4
                      className="text-base font-black tracking-tight group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors"
                      style={{ color: ui.tp }}
                    >
                      {tech.title}
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-400 font-medium mt-0.5 leading-snug">
                      {tech.subtitle}
                    </p>
                  </div>
                </div>

                {/* Ne İşe Yarar / Amacı */}
                <div
                  className="my-3.5 p-3 rounded-2xl border text-xs leading-relaxed"
                  style={{
                    backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC',
                    borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0',
                  }}
                >
                  <span className="font-bold text-purple-700 dark:text-purple-400 block mb-0.5">
                    🎯 Ne İşe Yarar?
                  </span>
                  <p className="text-slate-700 dark:text-slate-300 font-medium">{tech.purpose}</p>
                </div>

                {/* Bilimsel Altyapı */}
                <div className="text-[11px] text-slate-600 dark:text-slate-400 font-medium leading-relaxed">
                  🧬 <strong className="text-slate-800 dark:text-slate-200">Nörobiyoloji:</strong>{' '}
                  {tech.scientificBase}
                </div>
              </div>

              {/* Buton: Hemen Uygula / İnteraktif Modül */}
              <div
                className="mt-5 pt-3.5 border-t flex items-center justify-between"
                style={{ borderColor: isDark ? ui.line : 'rgba(0,0,0,0.06)' }}
              >
                <span className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
                  {tech.practiceType === 'diaphragm' ||
                  tech.practiceType === 'safe_place' ||
                  tech.practiceType === 'empty_chair' ||
                  tech.practiceType === 'breathing_box'
                    ? 'Rehberli Uygulama'
                    : 'İnteraktif Modül'}
                </span>

                <button
                  onClick={() => setActivePracticeTechnique(tech)}
                  className="px-4 py-2 rounded-xl text-white font-black text-xs shadow-md transition-all hover:scale-105 cursor-pointer flex items-center gap-1.5"
                  style={{ backgroundColor: tech.badgeColor }}
                >
                  <Play size={12} fill="currentColor" />
                  <span>Aç & Uygula</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* ====================================================================
          İNTERAKTİF UYGULAMA MODALI (HER TEKNİK İÇİN ÖZEL DENEYİM)
          ==================================================================== */}
      <AnimatePresence>
        {activePracticeTechnique && (
          <div className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-md select-none overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 20 }}
              className="w-full max-w-2xl rounded-3xl p-6 sm:p-8 border shadow-2xl space-y-6 relative max-h-[92vh] overflow-y-auto"
              style={{
                backgroundColor: isDark ? '#141824' : '#FFFFFF',
                borderColor: isDark ? 'rgba(255,255,255,0.15)' : '#E2E8F0',
                color: isDark ? '#F8FAFC' : '#0F172A',
              }}
            >
              {/* Modal Başlığı */}
              <div
                className="flex items-center justify-between pb-4 border-b"
                style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0' }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-md shrink-0"
                    style={{ backgroundColor: activePracticeTechnique.badgeColor }}
                  >
                    {React.createElement(activePracticeTechnique.icon, { size: 20 })}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="px-2 py-0.5 rounded text-[10px] font-black uppercase text-white shadow-sm"
                        style={{ backgroundColor: activePracticeTechnique.badgeColor }}
                      >
                        {activePracticeTechnique.badge}
                      </span>
                      {/* Modal İçi Sayaç Rozeti */}
                      {(techniqueCounts[activePracticeTechnique.id] || 0) > 0 ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-800 dark:text-emerald-400 border border-emerald-500/30">
                          ✓ {techniqueCounts[activePracticeTechnique.id]} Kez Yapıldı
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 border border-slate-300 dark:border-white/10">
                          ○ Henüz Yapılmadı
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-black mt-0.5 text-slate-900 dark:text-white">
                      {activePracticeTechnique.title}
                    </h3>
                  </div>
                </div>

                <button
                  onClick={() => setActivePracticeTechnique(null)}
                  className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {/* ─────────────────────────────────────────────────────────────
                  UYGULAMA 1: 4-7-8 NEFES TEKNİĞİ
                  ───────────────────────────────────────────────────────────── */}
              {activePracticeTechnique.practiceType === 'breathing_478' && (
                <div className="flex flex-col items-center justify-center py-6 text-center space-y-6">
                  <div className="relative w-52 h-52 flex items-center justify-center">
                    <motion.div
                      animate={{
                        scale: phase478 === 'inhale' ? 1.35 : phase478 === 'hold' ? 1.35 : 0.85,
                      }}
                      transition={{
                        duration: phase478 === 'inhale' ? 4 : phase478 === 'hold' ? 7 : 8,
                        ease: 'easeInOut',
                      }}
                      className="w-44 h-44 rounded-full flex flex-col items-center justify-center shadow-2xl border-2 transition-colors"
                      style={{
                        background:
                          phase478 === 'inhale'
                            ? 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)'
                            : phase478 === 'hold'
                            ? 'linear-gradient(135deg, #8B5CF6 0%, #7C3AED 100%)'
                            : 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                        borderColor: 'rgba(255,255,255,0.4)',
                      }}
                    >
                      <span className="text-4xl font-black text-white font-mono">{seconds478}s</span>
                      <span className="text-xs font-black uppercase text-white/90 mt-1">
                        {phase478 === 'inhale'
                          ? 'Nefes Al (4s)'
                          : phase478 === 'hold'
                          ? 'Nefesi Tut (7s)'
                          : 'Yavaşça Ver (8s)'}
                      </span>
                    </motion.div>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      onClick={() => setRunning478((v) => !v)}
                      className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs shadow-md transition-transform hover:scale-105 cursor-pointer flex items-center gap-2"
                    >
                      {running478 ? <Pause size={14} /> : <Play size={14} fill="currentColor" />}
                      <span>{running478 ? 'Durdur' : 'Başlat'}</span>
                    </button>

                    <button
                      onClick={() => {
                        markTechniqueCompleted(activePracticeTechnique.id, 1);
                        setActivePracticeTechnique(null);
                      }}
                      className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <CheckCircle2 size={14} />
                      <span>Seansı Tamamla (+1 Kez Kaydet)</span>
                    </button>
                  </div>

                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Tamamlanan Döngü: {cycles478} • Toplam Kayıtlı: {techniqueCounts[activePracticeTechnique.id] || 0} Kez
                  </span>
                </div>
              )}

              {/* ─────────────────────────────────────────────────────────────
                  UYGULAMA 2: PROGRESİF KAS GEVŞETME (PMR)
                  ───────────────────────────────────────────────────────────── */}
              {activePracticeTechnique.practiceType === 'pmr' && (
                <div className="space-y-6 py-2">
                  <div
                    className="p-6 rounded-3xl border text-center space-y-3"
                    style={{
                      backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC',
                      borderColor: pmrMode === 'tense' ? '#EF4444' : '#10B981',
                    }}
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                      <span>Adım {pmrStep + 1} / {PMR_STEPS.length}</span>
                      <span
                        className="font-mono text-xl font-black"
                        style={{ color: pmrMode === 'tense' ? '#DC2626' : '#059669' }}
                      >
                        {pmrTimer}s Kalan
                      </span>
                    </div>

                    <h4 className="text-xl font-black text-slate-900 dark:text-white">
                      {PMR_STEPS[pmrStep].title}
                    </h4>

                    <p
                      className="text-sm font-bold"
                      style={{ color: pmrMode === 'tense' ? '#DC2626' : '#059669' }}
                    >
                      {pmrMode === 'tense'
                        ? `🔥 TÜM GÜCÜNLE KAS: ${PMR_STEPS[pmrStep].desc}`
                        : '🌿 ŞİMDİ DERİNCE BIRAK: Tüm gerginliğin aktığını hisset...'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      onClick={() => setPmrRunning((v) => !v)}
                      className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black text-xs shadow-md cursor-pointer transition-transform hover:scale-105"
                    >
                      {pmrRunning ? 'Durdur' : 'PMR Egzersizini Başlat'}
                    </button>
                    <button
                      onClick={() => {
                        setPmrRunning(false);
                        setPmrStep(0);
                        setPmrTimer(5);
                        setPmrMode('tense');
                      }}
                      className="p-2.5 rounded-xl border border-slate-300 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    >
                      <RotateCcw size={15} />
                    </button>
                    <button
                      onClick={() => {
                        markTechniqueCompleted(activePracticeTechnique.id, 1);
                        setActivePracticeTechnique(null);
                      }}
                      className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <CheckCircle2 size={14} />
                      <span>Tamamlandı Olarak Kaydet (+1)</span>
                    </button>
                  </div>
                </div>
              )}

              {/* ─────────────────────────────────────────────────────────────
                  UYGULAMA 3: 5-4-3-2-1 GROUNDING
                  ───────────────────────────────────────────────────────────── */}
              {activePracticeTechnique.practiceType === 'grounding_54321' && (
                <div className="space-y-4">
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-semibold">
                    Etrafındaki duyusal uyaranları fark ederek zihnini anksiyeteden kurtarıp "şimdi ve burada"ya sabitle.
                  </p>

                  <div className="space-y-3">
                    {[
                      { step: 5, label: 'GÖREBİLDİĞİN 5 ŞEY', icon: Eye, color: '#2563EB', darkColor: '#60A5FA', placeholder: '1. Kalemim, 2. Duvar saati, 3. Kitap...' },
                      { step: 4, label: 'DOKUNABİLDİĞİN 4 ŞEY', icon: Hand, color: '#059669', darkColor: '#34D399', placeholder: '1. Masanın soğuk ahşabı, 2. Kazak kumaşı...' },
                      { step: 3, label: 'DUYABİLDİĞİN 3 SES', icon: Volume2, color: '#7C3AED', darkColor: '#A78BFA', placeholder: '1. Saatin tıkırtısı, 2. Dışarıdaki rüzgar...' },
                      { step: 2, label: 'KOKLAYABİLDİĞİN 2 KOKU', icon: Feather, color: '#D97706', darkColor: '#FBBF24', placeholder: '1. Çay/kahve kokusu, 2. Kağıt kokusu...' },
                      { step: 1, label: 'TADINI ALDIĞIN 1 ŞEY', icon: Smile, color: '#DB2777', darkColor: '#F472B6', placeholder: '1. Ağzımdaki nane tadı veya su...' },
                    ].map((item) => (
                      <div
                        key={item.step}
                        className="p-3.5 rounded-2xl border bg-slate-50 dark:bg-white/[0.02] border-slate-200 dark:border-white/[0.08]"
                      >
                        <div
                          className="flex items-center gap-2 mb-2 font-black text-xs"
                          style={{ color: isDark ? item.darkColor : item.color }}
                        >
                          {React.createElement(item.icon, { size: 15 })}
                          <span>{item.label}</span>
                        </div>
                        <input
                          type="text"
                          placeholder={item.placeholder}
                          className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D0F17] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs outline-none font-semibold focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                        />
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => {
                      markTechniqueCompleted(activePracticeTechnique.id, 1);
                      setActivePracticeTechnique(null);
                    }}
                    className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 size={16} />
                    <span>Topraklama Egzersizini Tamamla (+1 Kez Kaydet)</span>
                  </button>
                </div>
              )}

              {/* ─────────────────────────────────────────────────────────────
                  UYGULAMA 4: ABC MODELİ VE DÜŞÜNCE KAYDI
                  ───────────────────────────────────────────────────────────── */}
              {activePracticeTechnique.practiceType === 'abc_model' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="font-bold text-slate-800 dark:text-slate-300 block mb-1">
                        A • Olay (Tetikleyici):
                      </label>
                      <input
                        type="text"
                        value={abcA}
                        onChange={(e) => setAbcA(e.target.value)}
                        placeholder="Örn: Denemede 3 soruyu art arda boş bıraktım"
                        className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-white/10 bg-slate-50 dark:bg-[#0D0F17] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 font-semibold outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-800 dark:text-slate-300 block mb-1">
                        B • Otomatik Düşünce:
                      </label>
                      <input
                        type="text"
                        value={abcB}
                        onChange={(e) => setAbcB(e.target.value)}
                        placeholder="Örn: Sınavı asla kazanamayacağım"
                        className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-white/10 bg-slate-50 dark:bg-[#0D0F17] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 font-semibold outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div className="text-xs">
                    <label className="font-bold text-slate-800 dark:text-slate-300 block mb-1">
                      C • Duygu & Şiddeti:
                    </label>
                    <input
                      type="text"
                      value={abcC}
                      onChange={(e) => setAbcC(e.target.value)}
                      placeholder="Örn: Çaresizlik, kaygı (%85)"
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-white/10 bg-slate-50 dark:bg-[#0D0F17] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 font-semibold outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="text-xs">
                    <label className="font-bold text-purple-800 dark:text-purple-300 block mb-1">
                      D • Mantıksal Kanıt & Yeniden Çerçeveleme (İtiraz):
                    </label>
                    <textarea
                      rows={2}
                      value={abcD}
                      onChange={(e) => setAbcD(e.target.value)}
                      placeholder="Örn: 3 soru boş bırakmak sınavın bittiği anlamına gelmez. 37 soru daha var ve sınav anında zor sorular herkese zor gelir."
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-white/10 bg-slate-50 dark:bg-[#0D0F17] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 font-semibold outline-none resize-none focus:border-purple-500"
                    />
                  </div>

                  <button
                    onClick={() => {
                      setAbcSavedToast(true);
                      markTechniqueCompleted(activePracticeTechnique.id, 1, false);
                      setTimeout(() => {
                        setAbcSavedToast(false);
                        setActivePracticeTechnique(null);
                        triggerToast('✓ Düşünce Kaydı Tamamlandı & Kaydedildi!');
                      }, 1200);
                    }}
                    className="w-full py-3 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 size={16} />
                    <span>{abcSavedToast ? '✓ Kaydedildi!' : 'Düşünce Kaydını Tamamla & Kaydet (+1 Kez)'}</span>
                  </button>
                </div>
              )}

              {/* ─────────────────────────────────────────────────────────────
                  UYGULAMA 5: STOP TEKNİĞİ
                  ───────────────────────────────────────────────────────────── */}
              {activePracticeTechnique.practiceType === 'stop_technique' && (
                <div className="flex flex-col items-center justify-center py-6 text-center space-y-6">
                  {stopPhase === 'idle' && (
                    <button
                      onClick={() => setStopPhase('stopped')}
                      className="w-36 h-36 rounded-full bg-rose-600 hover:bg-rose-500 text-white font-black text-3xl shadow-2xl flex items-center justify-center border-4 border-rose-400 cursor-pointer animate-pulse transition-transform hover:scale-110"
                    >
                      DUR!
                    </button>
                  )}

                  {stopPhase === 'stopped' && (
                    <div className="space-y-4 max-w-md">
                      <span className="px-3 py-1 rounded-full text-xs font-black bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-500/30">
                        1. Adım: Durdun
                      </span>
                      <h4 className="text-xl font-black text-slate-900 dark:text-white">
                        Zihnindeki felaket senaryosunu şu anda dondurdun.
                      </h4>
                      <p className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                        Şimdi derin bir nefes al ve 2. adıma geç.
                      </p>
                      <button
                        onClick={() => setStopPhase('proceeding')}
                        className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black text-xs cursor-pointer shadow-md"
                      >
                        Derin Nefes Aldım, Devam Et
                      </button>
                    </div>
                  )}

                  {stopPhase === 'proceeding' && (
                    <div className="space-y-4 max-w-md">
                      <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-500/30">
                        3. Adım: Şimdi Eyleme Dön
                      </span>
                      <h4 className="text-xl font-black text-emerald-700 dark:text-emerald-400">
                        Zihnindeki düşünce bir gerçeklik değil, sadece geçici bir alarmdı.
                      </h4>
                      <p className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                        Şimdi önündeki soruya veya yapman gereken tek işe sakin bir şekilde odaklan.
                      </p>
                      <button
                        onClick={() => {
                          setStopPhase('idle');
                          markTechniqueCompleted(activePracticeTechnique.id, 1);
                          setActivePracticeTechnique(null);
                        }}
                        className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs cursor-pointer shadow-md"
                      >
                        Tamamlandı, Masama Dönüyorum (+1 Kez)
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* ─────────────────────────────────────────────────────────────
                  UYGULAMA 6: BİLİŞSEL AYRIŞMA (DEFUSION)
                  ───────────────────────────────────────────────────────────── */}
              {activePracticeTechnique.practiceType === 'defusion' && (
                <div className="space-y-5 text-center py-4">
                  <p className="text-xs text-slate-700 dark:text-slate-300 font-semibold max-w-md mx-auto">
                    Aklına gelen olumsuz inancı yaz. ACT tekniğiyle düşünceyi benliğinden ayırıp bir bulutun üzerine koyacağız.
                  </p>

                  <div className="flex items-center gap-2 max-w-md mx-auto">
                    <input
                      type="text"
                      value={defusionInput}
                      onChange={(e) => setDefusionInput(e.target.value)}
                      placeholder="Örn: Ben hiçbir zaman başaramayacağım..."
                      className="flex-1 p-3 rounded-xl border border-slate-300 dark:border-white/10 bg-slate-50 dark:bg-[#0D0F17] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs font-semibold outline-none focus:border-teal-500"
                    />
                    <button
                      onClick={() => setDefusionTransformed(true)}
                      className="px-4 py-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-black text-xs cursor-pointer shadow-md shrink-0"
                    >
                      Ayrıştır
                    </button>
                  </div>

                  {defusionTransformed && defusionInput && (
                    <motion.div
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-5 rounded-2xl border bg-teal-50 dark:bg-teal-500/10 border-teal-300 dark:border-teal-500/20 text-teal-950 dark:text-teal-300 space-y-2 max-w-md mx-auto text-left"
                    >
                      <span className="text-[10.5px] font-bold text-teal-900 dark:text-teal-400 block">
                        Dönüştürülmüş ACT Cümlesi:
                      </span>
                      <p className="text-sm font-black text-slate-900 dark:text-white leading-relaxed">
                        "Şu anda zihnimde <span className="text-teal-800 dark:text-teal-400 italic">'{defusionInput}'</span> şeklinde bir düşünce olduğuna dair bir farkındalığa sahibim."
                      </p>
                      <span className="text-[11px] text-slate-700 dark:text-slate-400 block font-medium">
                        ✓ Sen bu düşünce değilsin. Sen bu düşünceyi gözlemleyen dingin gökyüzüsün.
                      </span>

                      <div className="pt-2">
                        <button
                          onClick={() => {
                            markTechniqueCompleted(activePracticeTechnique.id, 1);
                            setActivePracticeTechnique(null);
                          }}
                          className="w-full py-2.5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-black text-xs shadow-md cursor-pointer"
                        >
                          Bilişsel Ayrışmayı Tamamladım (+1 Kez)
                        </button>
                      </div>
                    </motion.div>
                  )}
                </div>
              )}

              {/* ─────────────────────────────────────────────────────────────
                  UYGULAMA 7: ENDİŞE SAATİ (WORRY TIME)
                  ───────────────────────────────────────────────────────────── */}
              {activePracticeTechnique.practiceType === 'worry_time' && (
                <div className="space-y-4">
                  <p className="text-xs text-slate-700 dark:text-slate-300 font-semibold">
                    Aklını kurcalayan endişeleri ders çalışırken kafanda taşımak yerine bu kasaya kilitle. Bugün saat 17:30'daki 15 dakikalık "Endişe Saati"nde açılacaktır.
                  </p>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={worryInput}
                      onChange={(e) => setWorryInput(e.target.value)}
                      placeholder="Seni kaygılandıran düşünceyi buraya yaz..."
                      className="flex-1 p-3 rounded-xl border border-slate-300 dark:border-white/10 bg-slate-50 dark:bg-[#0D0F17] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs font-semibold outline-none focus:border-orange-500"
                    />
                    <button
                      onClick={() => {
                        if (worryInput.trim()) {
                          setWorryList([worryInput.trim(), ...worryList]);
                          setWorryInput('');
                          markTechniqueCompleted(activePracticeTechnique.id, 1);
                        }
                      }}
                      className="px-4 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-black text-xs shrink-0 flex items-center gap-1.5 cursor-pointer shadow-md"
                    >
                      <Lock size={14} />
                      <span>Kasaya Kilitle (+1)</span>
                    </button>
                  </div>

                  <div className="space-y-2 pt-2">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-300 block">
                      🔒 Kilitli Endişeler ({worryList.length}):
                    </span>
                    {worryList.map((w, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl border border-slate-200 dark:border-white/[0.06] bg-slate-50 dark:bg-white/[0.02] text-xs flex items-center justify-between"
                      >
                        <span className="font-semibold text-slate-800 dark:text-slate-200">"{w}"</span>
                        <span className="text-[10px] text-orange-800 dark:text-orange-400 bg-orange-100 dark:bg-orange-500/15 border border-orange-300 dark:border-orange-500/30 px-2 py-0.5 rounded-md font-bold">
                          17:30'a Ertelendi
                        </span>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => setActivePracticeTechnique(null)}
                    className="w-full py-2.5 rounded-xl border border-slate-300 dark:border-white/10 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
                  >
                    Kapat & Dersime Dön
                  </button>
                </div>
              )}

              {/* ─────────────────────────────────────────────────────────────
                  UYGULAMA 8: MUCİZE SORU (LIGHT MODE KONTRASTI TAMAMEN DÜZELTİLDİ)
                  ───────────────────────────────────────────────────────────── */}
              {activePracticeTechnique.practiceType === 'miracle_question' && (
                <div className="space-y-4 text-xs">
                  {/* Belirginleştirilmiş Alıntı Kutusu */}
                  <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-300 dark:border-emerald-500/20 text-emerald-950 dark:text-emerald-300 leading-relaxed font-bold text-sm shadow-sm">
                    ✨ "Bu gece bir mucize olsa ve YKS/hayatındaki tüm tıkanıklıklar çözülse; sabah uyandığında neyin farklı olduğunu ilk nerede fark ederdin?"
                  </div>

                  <div>
                    <label className="font-bold text-slate-800 dark:text-slate-300 block mb-1">
                      Sabahki Vizyonun:
                    </label>
                    <textarea
                      rows={2}
                      value={miracleInput}
                      onChange={(e) => setMiracleInput(e.target.value)}
                      placeholder="Örn: Sabah yataktan telaşsız kalkardım, masama sakinlikle oturup denememi güvenle çözerdim..."
                      className="w-full p-3 rounded-xl border border-slate-300 dark:border-white/10 bg-slate-50 dark:bg-[#0D0F17] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 font-semibold outline-none resize-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-purple-800 dark:text-purple-300 block mb-1">
                      Bu Vizyona Yaklaşmak İçin Bugün Atabileceğin Tek Küçük Eylem:
                    </label>
                    <input
                      type="text"
                      value={miracleAction}
                      onChange={(e) => setMiracleAction(e.target.value)}
                      placeholder="Örn: Bugün sadece 1 test paragrafı sakinlikle çözmek..."
                      className="w-full p-3 rounded-xl border border-slate-300 dark:border-white/10 bg-slate-50 dark:bg-[#0D0F17] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 font-semibold outline-none focus:border-purple-500"
                    />
                  </div>

                  <button
                    onClick={() => {
                      setMiracleSaved(true);
                      markTechniqueCompleted(activePracticeTechnique.id, 1, false);
                      setTimeout(() => {
                        setMiracleSaved(false);
                        setActivePracticeTechnique(null);
                        triggerToast('✓ Mucize Eylem Planı Kaydedildi!');
                      }, 1200);
                    }}
                    className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 size={16} />
                    <span>
                      {miracleSaved
                        ? '✓ Mucize Eylem Planı Kaydedildi!'
                        : 'Eylem Planımı Kaydet & Yapıldı Olarak İşaretle (+1 Kez)'}
                    </span>
                  </button>
                </div>
              )}

              {/* ─────────────────────────────────────────────────────────────
                  DİĞER TEKNİKLER İÇİN REHBERLİ ADIMLAR (SADECE OKUDUM YAPACAĞIM OLAN ETKİNLİKLER)
                  ───────────────────────────────────────────────────────────── */}
              {(activePracticeTechnique.practiceType === 'diaphragm' ||
                activePracticeTechnique.practiceType === 'safe_place' ||
                activePracticeTechnique.practiceType === 'empty_chair' ||
                activePracticeTechnique.practiceType === 'breathing_box') && (
                <div className="space-y-4">
                  <div className="space-y-2.5">
                    <span className="text-xs font-bold text-purple-800 dark:text-purple-300 uppercase tracking-wider block">
                      Adım Adım Uygulama Yönergesi:
                    </span>
                    {activePracticeTechnique.howItWorks.map((step, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.02] text-xs flex items-start gap-3 shadow-xs"
                      >
                        <span
                          className="w-6 h-6 rounded-full flex items-center justify-center font-black text-xs text-white shrink-0 mt-0.5"
                          style={{ backgroundColor: activePracticeTechnique.badgeColor }}
                        >
                          {idx + 1}
                        </span>
                        <p className="text-slate-800 dark:text-slate-200 font-semibold leading-relaxed">
                          {step}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* KULLANICININ İSTEDİĞİ: SADECE OKUDUM YAPACAĞIM ETKİNLİKLERİ YAPILDI / YAPILMADI İŞARETLE VE SAYACINI ARTIR */}
                  <div className="pt-2 space-y-2">
                    <button
                      onClick={() => {
                        markTechniqueCompleted(activePracticeTechnique.id, 1);
                        setActivePracticeTechnique(null);
                      }}
                      className="w-full py-3.5 rounded-2xl text-white font-black text-xs shadow-md transition-all hover:scale-[1.01] cursor-pointer flex items-center justify-center gap-2"
                      style={{ backgroundColor: activePracticeTechnique.badgeColor }}
                    >
                      <CheckCircle2 size={16} />
                      <span>✓ Okudum ve Uyguladım (Yapıldı Olarak İşaretle • +1 Kez)</span>
                    </button>

                    <div className="flex items-center justify-between text-xs px-1 text-slate-600 dark:text-slate-400">
                      <span>
                        Şu anki kayıt: <strong>{techniqueCounts[activePracticeTechnique.id] || 0} Kez</strong>
                      </span>
                      {(techniqueCounts[activePracticeTechnique.id] || 0) > 0 && (
                        <button
                          onClick={() => {
                            toggleTechniqueStatus(activePracticeTechnique.id);
                          }}
                          className="text-rose-600 dark:text-rose-400 font-bold hover:underline cursor-pointer"
                        >
                          Sıfırla (Yapılmadı Yap)
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
