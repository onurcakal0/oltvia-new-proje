"use client";
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Loader2,
  MessageSquareText,
  Plus,
  RefreshCw,
  Send,
  SlidersHorizontal,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  connectProgressSocket,
  createStudySession,
  deleteStudySession,
  fetchMyProgress,
  fetchStudentProgress,
  postStudentFeedback,
  updateMyGoals,
  updateStudentGoalsByStaff,
  type ProgressActivityType,
  type StudentProgressSnapshot,
} from '@/lib/progressApi';

export interface ProgressPanelUi {
  isDark: boolean;
  glass: React.CSSProperties;
  tp: string;
  ts: string;
  tm: string;
  line: string;
  soft: string;
}

const SUBJECT_PRESETS = [
  'Matematik',
  'Geometri',
  'Fizik',
  'Kimya',
  'Biyoloji',
  'Türkçe',
  'Tarih',
  'Coğrafya',
  'Felsefe',
  'İngilizce',
];

const ACTIVITY_LABELS: Record<ProgressActivityType, { label: string; tone: string; ink: string }> = {
  soru_cozumu: { label: 'Soru Çözümü', tone: 'var(--c-steel)', ink: 'var(--steel-ink)' },
  konu_calismasi: { label: 'Konu Çalışması', tone: 'var(--c-sand)', ink: 'var(--sand-ink)' },
  deneme: { label: 'Deneme', tone: 'var(--c-sage)', ink: 'var(--sage-ink)' },
  tekrar: { label: 'Tekrar', tone: 'var(--c-ochre)', ink: 'var(--ochre-ink)' },
};

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

function todayIso(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function shiftIsoDate(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}`;
}

function formatTrShortDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
}

function formatTrFullDate(iso: string): string {
  if (iso === todayIso()) return 'Bugün';
  if (iso === shiftIsoDate(todayIso(), -1)) return 'Dün';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'short' });
}

export default function OltviaDailyProgressPanel({
  ui,
  mode,
  studentId,
  onBack,
}: {
  ui: ProgressPanelUi;
  mode: 'student' | 'teacher' | 'parent' | 'admin';
  studentId?: string;
  onBack?: () => void;
}) {
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [data, setData] = useState<StudentProgressSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wsStatus, setWsStatus] = useState<'connecting' | 'live' | 'offline'>('connecting');
  const [liveFlash, setLiveFlash] = useState<string | null>(null);
  const [chartMetric, setChartMetric] = useState<'questions' | 'duration'>('questions');
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  // Öğrenci: Yeni çalışma oturumu formu
  const [showAddForm, setShowAddForm] = useState(false);
  const [subject, setSubject] = useState('Matematik');
  const [topic, setTopic] = useState('');
  const [activityType, setActivityType] = useState<ProgressActivityType>('soru_cozumu');
  const [durationMin, setDurationMin] = useState('45');
  const [questions, setQuestions] = useState('30');
  const [correct, setCorrect] = useState('26');
  const [wrong, setWrong] = useState('3');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Hedef düzenleme (Öğrenci veya Öğretmen/İdare)
  const [showGoalEditor, setShowGoalEditor] = useState(false);
  const [goalQuestions, setGoalQuestions] = useState('120');
  const [goalDuration, setGoalDuration] = useState('150');
  const [savingGoals, setSavingGoals] = useState(false);

  // Öğretmen / İdare: Koçluk & onay notu
  const [fbKind, setFbKind] = useState<'praise' | 'coaching'>('coaching');
  const [fbMessage, setFbMessage] = useState('');
  const [sendingFb, setSendingFb] = useState(false);

  const loadSnapshot = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const snap =
          mode === 'student'
            ? await fetchMyProgress(selectedDate)
            : studentId
            ? await fetchStudentProgress(studentId, selectedDate)
            : null;
        if (snap) {
          setData(snap);
          setGoalQuestions(String(snap.goals.daily_questions));
          setGoalDuration(String(snap.goals.daily_duration_min));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'İlerleme verileri yüklenemedi.');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [mode, studentId, selectedDate],
  );

  useEffect(() => {
    void loadSnapshot(false);
  }, [loadSnapshot]);

  // Gerçek zamanlı WebSocket aboneliği (0 ms gecikmeli 4 rol senkronu)
  useEffect(() => {
    if (mode !== 'student' && !studentId) return;
    const disconnect = connectProgressSocket({
      scope: 'student',
      studentId: mode === 'student' ? undefined : studentId,
      onStatus: setWsStatus,
      onEvent: (ev) => {
        if (ev.type === 'connected') return;
        const labels: Record<string, string> = {
          session_added: 'Yeni çalışma kaydı eklendi',
          session_deleted: 'Çalışma kaydı güncellendi',
          goal_updated: 'Günlük hedef güncellendi',
          roadmap_updated: 'Günlük görev durumu güncellendi',
          feedback_added: 'Yeni öğretmen geri bildirimi',
        };
        setLiveFlash(labels[ev.type] || 'Canlı güncellendi');
        window.setTimeout(() => setLiveFlash(null), 2600);
        void loadSnapshot(true);
      },
    });
    return disconnect;
  }, [mode, studentId, loadSnapshot]);

  const handleAddSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const q = Math.max(0, parseInt(questions || '0', 10) || 0);
    const c = Math.max(0, parseInt(correct || '0', 10) || 0);
    const w = Math.max(0, parseInt(wrong || '0', 10) || 0);
    const dur = Math.max(1, parseInt(durationMin || '0', 10) || 0);

    if (c + w > q) {
      setFormError('Doğru ve yanlış toplamı, çözülen toplam soru sayısını aşamaz.');
      return;
    }
    if (q > 300 || dur > 360) {
      setFormError('Tek oturumda en fazla 300 soru ve 360 dakika girilebilir.');
      return;
    }

    setSubmitting(true);
    try {
      const updated = await createStudySession({
        date: selectedDate,
        subject_name: subject,
        topic_name: topic,
        activity_type: activityType,
        questions_solved: q,
        correct_count: c,
        wrong_count: w,
        study_duration_min: dur,
        note: note || undefined,
      });
      setData(updated);
      setTopic('');
      setNote('');
      setShowAddForm(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Kayıt eklenemedi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    try {
      const updated = await deleteStudySession(sessionId);
      setData(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kayıt silinemedi.');
    }
  };

  const handleSaveGoals = async (e: React.FormEvent) => {
    e.preventDefault();
    const dq = Math.min(600, Math.max(10, parseInt(goalQuestions || '120', 10) || 120));
    const dd = Math.min(720, Math.max(15, parseInt(goalDuration || '150', 10) || 150));
    setSavingGoals(true);
    try {
      const updated =
        mode === 'student'
          ? await updateMyGoals({ daily_questions: dq, daily_duration_min: dd })
          : studentId
          ? await updateStudentGoalsByStaff(studentId, { daily_questions: dq, daily_duration_min: dd })
          : null;
      if (updated) setData(updated);
      setShowGoalEditor(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Hedef güncellenemedi.');
    } finally {
      setSavingGoals(false);
    }
  };

  const handleSendFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId || !fbMessage.trim()) return;
    setSendingFb(true);
    try {
      const updated = await postStudentFeedback(studentId, {
        kind: fbKind,
        message: fbMessage.trim(),
        date: selectedDate,
      });
      setData(updated);
      setFbMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Not gönderilemedi.');
    } finally {
      setSendingFb(false);
    }
  };

  const chartStats = useMemo(() => {
    const hist = data?.history ?? [];
    const goalVal =
      chartMetric === 'questions'
        ? data?.goals.daily_questions ?? 120
        : data?.goals.daily_duration_min ?? 150;
    const maxVal = Math.max(
      goalVal,
      ...hist.map((h) => (chartMetric === 'questions' ? h.questions_solved : h.study_duration_min)),
      20,
    );
    return { hist, goalVal, maxVal };
  }, [data, chartMetric]);

  const inputStyle: React.CSSProperties = {
    color: ui.tp,
    background: ui.isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.75)',
    border: `1px solid ${ui.line}`,
  };

  if (loading && !data) {
    return (
      <div className="liquid-glass rounded-[28px] p-12 flex flex-col items-center justify-center gap-3" style={ui.glass}>
        <Loader2 size={24} className="animate-spin" style={{ color: 'var(--c-steel)' }} />
        <p className="text-[13px] font-medium" style={{ color: ui.ts }}>
          Canlı ilerleme verileri yükleniyor...
        </p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="liquid-glass rounded-[28px] p-10 text-center space-y-3" style={ui.glass}>
        <p className="text-[15px] font-bold" style={{ color: ui.tp }}>
          İlerleme verileri alınamadı
        </p>
        <p className="text-[12.5px]" style={{ color: ui.ts }}>
          {error}
        </p>
        <div className="flex items-center justify-center gap-2 pt-2">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="px-4 py-2 rounded-full text-[12.5px] font-semibold cursor-pointer"
              style={{ color: ui.tp, background: ui.soft, border: `1px solid ${ui.line}` }}
            >
              Geri Dön
            </button>
          )}
          <button
            type="button"
            onClick={() => void loadSnapshot(false)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[12.5px] font-semibold text-white cursor-pointer"
            style={{ background: 'var(--c-action)' }}
          >
            <RefreshCw size={14} /> Tekrar Dene
          </button>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const qPct = Math.min(100, Math.round((data.today.questions_solved / Math.max(1, data.goals.daily_questions)) * 100));
  const dPct = Math.min(100, Math.round((data.today.study_duration_min / Math.max(1, data.goals.daily_duration_min)) * 100));
  const isToday = selectedDate === todayIso();

  return (
    <div className="space-y-5 pb-6">
      {/* ── Üst Başlık, Öğrenci Kimliği, Tarih Seçici & Canlı Senkron Rozeti ── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Listeye dön"
              className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-transform hover:scale-105 active:scale-95"
              style={{ ...ui.glass, color: ui.tp }}
            >
              <ArrowLeft size={16} />
            </button>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-[24px] sm:text-[28px] font-black tracking-[-0.02em] truncate" style={{ color: ui.tp }}>
                {mode === 'student' ? 'Günlük İlerleme Durumu' : data.student.full_name}
              </h2>
              <span
                className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                style={{
                  color: 'var(--steel-ink)',
                  background: 'color-mix(in srgb, var(--c-steel) 14%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--c-steel) 28%, transparent)',
                }}
              >
                {data.student.branch_name} · #{data.student.student_number}
              </span>
              <span
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                style={{
                  color: 'var(--sand-ink)',
                  background: 'color-mix(in srgb, var(--c-sand) 14%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--c-sand) 28%, transparent)',
                }}
              >
                <Flame size={12} /> {data.student.streak_count} gün seri · {data.student.xp_total} XP
              </span>
            </div>
            <p className="text-[12.5px] mt-0.5" style={{ color: ui.ts }}>
              {mode === 'student'
                ? 'Çalışma kayıtların öğretmenin, velin ve okul idaresiyle anlık senkronize olur.'
                : mode === 'teacher'
                ? 'Öğrencinin gerçek zamanlı çalışma takibi — koçluk notu ve hedef önerisi anında iletilir.'
                : mode === 'parent'
                ? 'Çocuğunuzun günlük soru, süre ve görev ilerlemesi gecikmesiz canlı akışla güncellenir.'
                : 'Kurumsal canlı öğrenci ilerleme izleme görünümü.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Canlı WebSocket Durum Rozeti */}
          <div
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[11.5px] font-semibold"
            style={{
              color: wsStatus === 'live' ? 'var(--sage-ink)' : ui.tm,
              background:
                wsStatus === 'live'
                  ? 'color-mix(in srgb, var(--c-sage) 14%, transparent)'
                  : ui.soft,
              border: `1px solid ${
                wsStatus === 'live'
                  ? 'color-mix(in srgb, var(--c-sage) 30%, transparent)'
                  : ui.line
              }`,
            }}
          >
            <span
              className={`w-2 h-2 rounded-full ${wsStatus === 'live' ? 'animate-pulse' : ''}`}
              style={{ backgroundColor: wsStatus === 'live' ? 'var(--c-sage)' : ui.tm }}
            />
            <span>{liveFlash || (wsStatus === 'live' ? 'Canlı Senkron' : 'Bağlanıyor...')}</span>
          </div>

          {/* Tarih Gezinme */}
          <div className="inline-flex items-center rounded-full p-1 liquid-glass" style={ui.glass}>
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftIsoDate(d, -1))}
              className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer hover:opacity-75"
              style={{ color: ui.tp }}
              aria-label="Önceki gün"
            >
              <ChevronLeft size={15} />
            </button>
            <span className="px-2.5 text-[12px] font-semibold min-w-[78px] text-center" style={{ color: ui.tp }}>
              {formatTrFullDate(selectedDate)}
            </span>
            <button
              type="button"
              disabled={isToday}
              onClick={() => setSelectedDate((d) => shiftIsoDate(d, 1))}
              className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer disabled:opacity-30 hover:opacity-75"
              style={{ color: ui.tp }}
              aria-label="Sonraki gün"
            >
              <ChevronRight size={15} />
            </button>
          </div>

          {/* Öğrenci Aksiyon Butonları */}
          {mode === 'student' && (
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[12.5px] font-semibold text-white cursor-pointer transition-transform active:scale-[0.98]"
              style={{ background: 'var(--c-action)' }}
            >
              <Plus size={15} /> Çalışma Ekle
            </button>
          )}

          {(mode === 'student' || mode === 'teacher' || mode === 'admin') && (
            <button
              type="button"
              onClick={() => setShowGoalEditor((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[12px] font-semibold cursor-pointer liquid-glass"
              style={{ ...ui.glass, color: ui.tp }}
            >
              <SlidersHorizontal size={13.5} /> {mode === 'student' ? 'Hedefim' : 'Hedef Öner'}
            </button>
          )}
        </div>
      </div>

      {/* ── Inline Hedef Düzenleyici ── */}
      <AnimatePresence>
        {showGoalEditor && (
          <motion.form
            onSubmit={handleSaveGoals}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: EASE }}
            className="liquid-glass rounded-[22px] p-5 flex flex-wrap items-end gap-4"
            style={ui.glass}
          >
            <div className="flex-1 min-w-[160px]">
              <label className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: ui.tm }}>
                Günlük Soru Hedefi
              </label>
              <input
                type="number"
                min={10}
                max={600}
                value={goalQuestions}
                onChange={(e) => setGoalQuestions(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl text-[13.5px] font-semibold outline-none"
                style={inputStyle}
              />
            </div>
            <div className="flex-1 min-w-[160px]">
              <label className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: ui.tm }}>
                Günlük Çalışma Süresi (dk)
              </label>
              <input
                type="number"
                min={15}
                max={720}
                value={goalDuration}
                onChange={(e) => setGoalDuration(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl text-[13.5px] font-semibold outline-none"
                style={inputStyle}
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowGoalEditor(false)}
                className="px-4 py-2 rounded-xl text-[12.5px] font-semibold cursor-pointer"
                style={{ color: ui.ts, background: ui.soft }}
              >
                İptal
              </button>
              <button
                type="submit"
                disabled={savingGoals}
                className="px-4 py-2 rounded-xl text-[12.5px] font-semibold text-white cursor-pointer disabled:opacity-50"
                style={{ background: 'var(--c-action)' }}
              >
                {savingGoals ? 'Kaydediliyor...' : 'Hedefi Kaydet'}
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* ── Öğrenci: Yeni Çalışma Oturumu Formu ── */}
      <AnimatePresence>
        {mode === 'student' && showAddForm && (
          <motion.form
            onSubmit={handleAddSession}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: EASE }}
            className="liquid-glass rounded-[24px] p-5 sm:p-6 space-y-4"
            style={ui.glass}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold" style={{ color: ui.tp }}>
                Yeni Çalışma Kaydı ({formatTrFullDate(selectedDate)})
              </h3>
              <span className="text-[11.5px]" style={{ color: ui.tm }}>
                Kaydettiğin anda öğretmen, veli ve idare ekranı güncellenir
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1" style={{ color: ui.tm }}>
                  Ders
                </label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl text-[13px] font-medium outline-none"
                  style={inputStyle}
                >
                  {SUBJECT_PRESETS.map((s) => (
                    <option key={s} value={s} style={{ color: '#0D1B2A' }}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1" style={{ color: ui.tm }}>
                  Konu
                </label>
                <input
                  type="text"
                  placeholder="Örn: Türev Uygulamaları"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl text-[13px] outline-none"
                  style={inputStyle}
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1" style={{ color: ui.tm }}>
                  Çalışma Türü
                </label>
                <select
                  value={activityType}
                  onChange={(e) => setActivityType(e.target.value as ProgressActivityType)}
                  className="w-full px-3 py-2.5 rounded-xl text-[13px] font-medium outline-none"
                  style={inputStyle}
                >
                  {(Object.keys(ACTIVITY_LABELS) as ProgressActivityType[]).map((k) => (
                    <option key={k} value={k} style={{ color: '#0D1B2A' }}>
                      {ACTIVITY_LABELS[k].label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1" style={{ color: ui.tm }}>
                  Süre (dk)
                </label>
                <input
                  type="number"
                  min={1}
                  max={360}
                  required
                  value={durationMin}
                  onChange={(e) => setDurationMin(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl text-[13px] font-semibold outline-none tabular-nums"
                  style={inputStyle}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1" style={{ color: ui.tm }}>
                  Toplam Soru
                </label>
                <input
                  type="number"
                  min={0}
                  max={300}
                  value={questions}
                  onChange={(e) => setQuestions(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl text-[13px] font-semibold outline-none tabular-nums"
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1" style={{ color: ui.tm }}>
                  Doğru
                </label>
                <input
                  type="number"
                  min={0}
                  max={300}
                  value={correct}
                  onChange={(e) => setCorrect(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl text-[13px] font-semibold outline-none tabular-nums"
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1" style={{ color: ui.tm }}>
                  Yanlış
                </label>
                <input
                  type="number"
                  min={0}
                  max={300}
                  value={wrong}
                  onChange={(e) => setWrong(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl text-[13px] font-semibold outline-none tabular-nums"
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1" style={{ color: ui.tm }}>
                  Kısa Not (Opsiyonel)
                </label>
                <input
                  type="text"
                  placeholder="Takıldığın kısım veya kaynak..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl text-[13px] outline-none"
                  style={inputStyle}
                />
              </div>
            </div>

            {formError && (
              <p className="text-[12.5px] font-semibold" style={{ color: 'var(--clay-ink)' }}>
                {formError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 rounded-xl text-[12.5px] font-semibold cursor-pointer"
                style={{ color: ui.ts, background: ui.soft }}
              >
                Vazgeç
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-[12.5px] font-semibold text-white cursor-pointer disabled:opacity-50"
                style={{ background: 'var(--c-action)' }}
              >
                {submitting ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                Kaydet &amp; Senkronize Et
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* ── 4 Canlı KPI Kartı ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Çözülen Soru */}
        <div className="liquid-glass rounded-[24px] p-5 flex flex-col justify-between" style={ui.glass}>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: ui.tm }}>
              ÇÖZÜLEN SORU
            </span>
            <Target size={15} style={{ color: 'var(--c-sand)' }} />
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-[30px] font-black leading-none tabular-nums" style={{ color: ui.tp }}>
              {data.today.questions_solved}
            </span>
            <span className="text-[12.5px] font-medium tabular-nums" style={{ color: ui.tm }}>
              / {data.goals.daily_questions}
            </span>
          </div>
          <div className="mt-3 space-y-1">
            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: ui.soft }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${qPct}%`, background: 'var(--c-sand)' }}
              />
            </div>
            <div className="flex justify-between text-[11px]" style={{ color: ui.ts }}>
              <span>Günlük hedef %{qPct}</span>
              <span style={{ color: 'var(--sand-ink)' }}>+{data.today.xp_earned} XP</span>
            </div>
          </div>
        </div>

        {/* 2. Çalışma Süresi */}
        <div className="liquid-glass rounded-[24px] p-5 flex flex-col justify-between" style={ui.glass}>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: ui.tm }}>
              ÇALIŞMA SÜRESİ
            </span>
            <Clock size={15} style={{ color: 'var(--c-steel)' }} />
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-[30px] font-black leading-none tabular-nums" style={{ color: ui.tp }}>
              {data.today.study_duration_min}
            </span>
            <span className="text-[12.5px] font-medium tabular-nums" style={{ color: ui.tm }}>
              dk / {data.goals.daily_duration_min} dk
            </span>
          </div>
          <div className="mt-3 space-y-1">
            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: ui.soft }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${dPct}%`, background: 'var(--c-steel)' }}
              />
            </div>
            <div className="flex justify-between text-[11px]" style={{ color: ui.ts }}>
              <span>Hedef %{dPct}</span>
              <span>{data.today.sessions_count} oturum</span>
            </div>
          </div>
        </div>

        {/* 3. Doğruluk & Net */}
        <div className="liquid-glass rounded-[24px] p-5 flex flex-col justify-between" style={ui.glass}>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: ui.tm }}>
              DOĞRULUK &amp; NET
            </span>
            <TrendingUp size={15} style={{ color: 'var(--c-sage)' }} />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-[30px] font-black leading-none tabular-nums" style={{ color: ui.tp }}>
              %{data.today.accuracy_pct.toFixed(0)}
            </span>
            <span className="text-[13px] font-bold tabular-nums" style={{ color: 'var(--sage-ink)' }}>
              {data.today.net_score.toFixed(2)} net
            </span>
          </div>
          <div className="mt-3 flex items-center gap-3 text-[11.5px] tabular-nums" style={{ color: ui.ts }}>
            <span style={{ color: 'var(--sage-ink)' }}>{data.today.correct_count}D</span>
            <span style={{ color: 'var(--clay-ink)' }}>{data.today.wrong_count}Y</span>
            <span>{data.today.blank_count}B</span>
          </div>
        </div>

        {/* 4. Günlük Görevler (Yol Haritası Senkronu) */}
        <div className="liquid-glass rounded-[24px] p-5 flex flex-col justify-between" style={ui.glass}>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: ui.tm }}>
              GÜNLÜK GÖREVLER
            </span>
            <CheckCircle2 size={15} style={{ color: 'var(--c-ochre)' }} />
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-[30px] font-black leading-none tabular-nums" style={{ color: ui.tp }}>
              {data.roadmap.completed}
            </span>
            <span className="text-[12.5px] font-medium tabular-nums" style={{ color: ui.tm }}>
              / {data.roadmap.total || 6} durak
            </span>
          </div>
          <div className="mt-3 text-[11.5px]" style={{ color: ui.ts }}>
            Ana sayfa yol haritasıyla eş zamanlı bağlı
          </div>
        </div>
      </div>

      {/* ── Ana 2 Sütunlu İçerik Alanı ── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_0.95fr] gap-5 items-start">
        {/* SOL SÜTUN: 14 Günlük Grafik + Bugünkü Çalışma Oturumları */}
        <div className="space-y-5">
          {/* 14 Günlük Performans Grafiği */}
          <div className="liquid-glass rounded-[28px] p-5 sm:p-6" style={ui.glass}>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-[15px] font-bold" style={{ color: ui.tp }}>
                  Son 14 Günlük İlerleme
                </h3>
                <p className="text-[12px]" style={{ color: ui.tm }}>
                  {hoveredDay !== null && chartStats.hist[hoveredDay]
                    ? `${formatTrShortDate(chartStats.hist[hoveredDay].date)}: ${chartStats.hist[hoveredDay].questions_solved} soru · ${chartStats.hist[hoveredDay].study_duration_min} dk`
                    : 'Günlük soru sayısı ve çalışma süresi trendi'}
                </p>
              </div>
              <div className="inline-flex p-1 rounded-full" style={{ background: ui.soft, border: `1px solid ${ui.line}` }}>
                <button
                  type="button"
                  onClick={() => setChartMetric('questions')}
                  className="px-3 py-1 rounded-full text-[11.5px] font-semibold cursor-pointer transition-colors"
                  style={
                    chartMetric === 'questions'
                      ? { background: 'var(--c-action)', color: '#FFFFFF' }
                      : { color: ui.ts }
                  }
                >
                  Soru
                </button>
                <button
                  type="button"
                  onClick={() => setChartMetric('duration')}
                  className="px-3 py-1 rounded-full text-[11.5px] font-semibold cursor-pointer transition-colors"
                  style={
                    chartMetric === 'duration'
                      ? { background: 'var(--c-action)', color: '#FFFFFF' }
                      : { color: ui.ts }
                  }
                >
                  Süre (dk)
                </button>
              </div>
            </div>

            <div className="relative pt-2" onMouseLeave={() => setHoveredDay(null)}>
              <div className="grid grid-cols-14 gap-1.5 items-end h-[156px]" style={{ gridTemplateColumns: `repeat(${Math.max(1, chartStats.hist.length)}, minmax(0, 1fr))` }}>
                {chartStats.hist.map((dayItem, idx) => {
                  const val = chartMetric === 'questions' ? dayItem.questions_solved : dayItem.study_duration_min;
                  const pct = Math.max(val > 0 ? 8 : 3, Math.round((val / chartStats.maxVal) * 100));
                  const isSel = dayItem.date === selectedDate;
                  const reached = val >= chartStats.goalVal;
                  return (
                    <button
                      key={dayItem.date}
                      type="button"
                      onMouseEnter={() => setHoveredDay(idx)}
                      onClick={() => setSelectedDate(dayItem.date)}
                      className="flex flex-col items-center justify-end h-full gap-1.5 group cursor-pointer focus:outline-none"
                    >
                      <div className="w-full flex-1 flex items-end justify-center">
                        <div
                          className="w-full max-w-[26px] rounded-t-lg transition-all duration-300"
                          style={{
                            height: `${pct}%`,
                            background: isSel
                              ? 'var(--c-sand)'
                              : reached
                              ? 'var(--c-sage)'
                              : val > 0
                              ? 'color-mix(in srgb, var(--c-steel) 72%, transparent)'
                              : ui.soft,
                            border: isSel ? '1px solid var(--c-sand-soft)' : 'none',
                          }}
                        />
                      </div>
                      <span
                        className="text-[10px] tabular-nums leading-none"
                        style={{ color: isSel ? ui.tp : ui.tm, fontWeight: isSel ? 700 : 500 }}
                      >
                        {dayItem.date.slice(8)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bugünkü Çalışma Oturumları Listesi */}
          <div className="liquid-glass rounded-[28px] p-5 sm:p-6" style={ui.glass}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <BookOpen size={16} style={{ color: 'var(--c-steel)' }} />
                <h3 className="text-[15px] font-bold" style={{ color: ui.tp }}>
                  Çalışma Oturumları ({formatTrFullDate(selectedDate)})
                </h3>
              </div>
              <span className="text-[12px] font-semibold tabular-nums" style={{ color: ui.tm }}>
                {data.sessions.length} kayıt
              </span>
            </div>

            {data.sessions.length === 0 ? (
              <div className="rounded-2xl p-6 text-center" style={{ background: ui.soft, border: `1px solid ${ui.line}` }}>
                <p className="text-[13px] font-semibold" style={{ color: ui.tp }}>
                  Bu gün için henüz çalışma kaydı girilmemiş.
                </p>
                <p className="text-[12px] mt-1" style={{ color: ui.ts }}>
                  {mode === 'student'
                    ? 'Yukarıdaki "Çalışma Ekle" butonundan ilk oturumunu kaydedebilirsin.'
                    : 'Öğrenci çalışma eklediğinde bu liste sayfa yenilenmeden anında güncellenir.'}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {data.sessions.map((s) => {
                  const meta = ACTIVITY_LABELS[s.activity_type] || ACTIVITY_LABELS.soru_cozumu;
                  return (
                    <div
                      key={s.id}
                      className="rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                      style={{
                        background: `linear-gradient(135deg, color-mix(in srgb, ${meta.tone} ${ui.isDark ? '11%' : '9%'}, transparent), ${ui.isDark ? 'rgba(255,255,255,0.025)' : 'rgba(255,255,255,0.58)'})`,
                        border: `1px solid color-mix(in srgb, ${meta.tone} 24%, transparent)`,
                      }}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[13.5px] font-bold" style={{ color: ui.tp }}>
                            {s.subject_name}
                          </span>
                          {s.topic_name && (
                            <span className="text-[12.5px] truncate" style={{ color: ui.ts }}>
                              · {s.topic_name}
                            </span>
                          )}
                          <span
                            className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
                            style={{
                              color: meta.ink,
                              background: `color-mix(in srgb, ${meta.tone} 15%, transparent)`,
                            }}
                          >
                            {meta.label}
                          </span>
                        </div>
                        {s.note && (
                          <p className="text-[11.5px] mt-1" style={{ color: ui.tm }}>
                            {s.note}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right tabular-nums">
                          <div className="text-[13px] font-bold" style={{ color: ui.tp }}>
                            {s.questions_solved > 0 ? `${s.questions_solved} soru` : 'Konu'} · {s.study_duration_min} dk
                          </div>
                          {s.questions_solved > 0 && (
                            <div className="text-[11px]" style={{ color: ui.ts }}>
                              <span style={{ color: 'var(--sage-ink)' }}>{s.correct_count}D</span> ·{' '}
                              <span style={{ color: 'var(--clay-ink)' }}>{s.wrong_count}Y</span> · {s.blank_count}B
                            </div>
                          )}
                        </div>
                        {mode === 'student' && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteSession(s.id)}
                            aria-label="Kaydı sil"
                            className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer hover:opacity-75"
                            style={{ color: 'var(--clay-ink)', background: ui.soft }}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* SAĞ SÜTUN: Ders Dağılımı + Günlük Görevler + Öğretmen Geri Bildirimleri */}
        <div className="space-y-5">
          {/* Ders Bazlı Dağılım (Son 7 Gün) */}
          <div className="liquid-glass rounded-[28px] p-5 sm:p-6" style={ui.glass}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[15px] font-bold" style={{ color: ui.tp }}>
                Ders Bazlı Dağılım (7 Gün)
              </h3>
              <Sparkles size={15} style={{ color: 'var(--c-sand)' }} />
            </div>

            {data.subject_breakdown.length === 0 ? (
              <p className="text-[12.5px]" style={{ color: ui.tm }}>
                Son 7 günde ders bazlı kayıt henüz oluşmadı.
              </p>
            ) : (
              <div className="space-y-3">
                {data.subject_breakdown.slice(0, 6).map((item, idx) => (
                  <div key={item.subject} className="space-y-1">
                    <div className="flex items-center justify-between text-[12.5px]">
                      <span className="font-semibold" style={{ color: ui.tp }}>
                        {item.subject}
                      </span>
                      <span className="tabular-nums font-semibold" style={{ color: ui.ts }}>
                        {item.questions} soru · {item.duration_min} dk{' '}
                        {item.questions > 0 && (
                          <span style={{ color: 'var(--sage-ink)' }}>(%{item.accuracy_pct})</span>
                        )}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: ui.soft }}>
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(100, Math.round((item.questions / Math.max(1, data.subject_breakdown[0].questions)) * 100))}%`,
                          background: idx === 0 ? 'var(--c-sand)' : 'var(--c-steel)',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Günlük Görevler (Ana Sayfa Yol Haritası Senkronu) */}
          <div className="liquid-glass rounded-[28px] p-5 sm:p-6" style={ui.glass}>
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2">
                <CalendarDays size={15} style={{ color: 'var(--c-sage)' }} />
                <h3 className="text-[15px] font-bold" style={{ color: ui.tp }}>
                  Günlük Görevler (Yol Haritası)
                </h3>
              </div>
              <span className="text-[12px] font-bold tabular-nums" style={{ color: 'var(--sage-ink)' }}>
                {data.roadmap.completed}/{data.roadmap.total}
              </span>
            </div>

            {data.roadmap.steps.length === 0 ? (
              <p className="text-[12.5px]" style={{ color: ui.tm }}>
                Bugün için ana sayfa yol haritasında işaretli görev bulunmuyor.
              </p>
            ) : (
              <div className="space-y-2">
                {data.roadmap.steps.map((st, idx) => (
                  <div
                    key={`${st.id}-${idx}`}
                    className="flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-[12.5px]"
                    style={{
                      background: st.completed
                        ? 'color-mix(in srgb, var(--c-sage) 12%, transparent)'
                        : ui.soft,
                      border: `1px solid ${st.completed ? 'color-mix(in srgb, var(--c-sage) 26%, transparent)' : ui.line}`,
                    }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle2
                        size={14}
                        style={{ color: st.completed ? 'var(--sage-ink)' : ui.tm }}
                        className="shrink-0"
                      />
                      <span
                        className={`truncate font-medium ${st.completed ? 'line-through opacity-80' : ''}`}
                        style={{ color: ui.tp }}
                      >
                        {st.title || `${idx + 1}. Görev`}
                      </span>
                    </div>
                    <span className="text-[11px] tabular-nums shrink-0" style={{ color: ui.tm }}>
                      {st.duration_min} dk
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Öğretmen / İdare Koçluk & Geri Bildirim Akışı */}
          <div className="liquid-glass rounded-[28px] p-5 sm:p-6 space-y-4" style={ui.glass}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquareText size={15} style={{ color: 'var(--c-sand)' }} />
                <h3 className="text-[15px] font-bold" style={{ color: ui.tp }}>
                  Öğretmen &amp; Kurum Notları
                </h3>
              </div>
              <span className="text-[11.5px]" style={{ color: ui.tm }}>
                {data.feedbacks.length} not
              </span>
            </div>

            {(mode === 'teacher' || mode === 'admin') && (
              <form onSubmit={handleSendFeedback} className="space-y-2.5">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFbKind('coaching')}
                    className="px-3 py-1 rounded-full text-[11px] font-semibold cursor-pointer"
                    style={
                      fbKind === 'coaching'
                        ? { background: 'var(--c-action)', color: '#FFFFFF' }
                        : { color: ui.ts, background: ui.soft }
                    }
                  >
                    Koçluk Notu
                  </button>
                  <button
                    type="button"
                    onClick={() => setFbKind('praise')}
                    className="px-3 py-1 rounded-full text-[11px] font-semibold cursor-pointer"
                    style={
                      fbKind === 'praise'
                        ? { background: 'var(--c-sage)', color: '#FFFFFF' }
                        : { color: ui.ts, background: ui.soft }
                    }
                  >
                    Tebrik / Onay
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Öğrenci ve veliye anlık yansıyacak not yaz..."
                    value={fbMessage}
                    onChange={(e) => setFbMessage(e.target.value)}
                    className="flex-1 px-3.5 py-2 rounded-xl text-[12.5px] outline-none"
                    style={inputStyle}
                  />
                  <button
                    type="submit"
                    disabled={sendingFb || !fbMessage.trim()}
                    className="px-3.5 py-2 rounded-xl text-white cursor-pointer disabled:opacity-40 flex items-center justify-center"
                    style={{ background: 'var(--c-action)' }}
                    aria-label="Not gönder"
                  >
                    {sendingFb ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                  </button>
                </div>
              </form>
            )}

            {data.feedbacks.length === 0 ? (
              <p className="text-[12.5px]" style={{ color: ui.tm }}>
                Henüz koçluk veya onay notu bırakılmamış.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[240px] overflow-y-auto pr-1">
                {data.feedbacks.map((fb) => {
                  const tone =
                    fb.kind === 'praise'
                      ? 'var(--c-sage)'
                      : fb.kind === 'goal_update'
                      ? 'var(--c-sand)'
                      : 'var(--c-steel)';
                  const ink =
                    fb.kind === 'praise'
                      ? 'var(--sage-ink)'
                      : fb.kind === 'goal_update'
                      ? 'var(--sand-ink)'
                      : 'var(--steel-ink)';
                  return (
                    <div
                      key={fb.id}
                      className="rounded-2xl px-3.5 py-2.5"
                      style={{
                        background: `color-mix(in srgb, ${tone} ${ui.isDark ? '11%' : '9%'}, transparent)`,
                        border: `1px solid color-mix(in srgb, ${tone} 24%, transparent)`,
                      }}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold" style={{ color: ink }}>
                          {fb.author_name}
                        </span>
                        <span style={{ color: ui.tm }}>{formatTrShortDate(fb.date)}</span>
                      </div>
                      <p className="text-[12.5px] mt-1 leading-relaxed" style={{ color: ui.tp }}>
                        {fb.message}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
