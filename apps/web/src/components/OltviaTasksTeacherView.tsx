"use client";
import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  Users,
} from 'lucide-react';
import { connectProgressSocket } from '@/lib/progressApi';
import {
  createTeacherTask,
  deleteTeacherTask,
  fetchTeacherTasks,
  gradeStudentTask,
  type TaskPriority,
  type TaskStatus,
  type TaskType,
  type TeacherTasksOverview,
} from '@/lib/tasksApi';
import type { ProgressPanelUi } from './OltviaDailyProgressPanel';

const SUBJECTS = ['Matematik', 'Geometri', 'Fizik', 'Kimya', 'Biyoloji', 'Türkçe', 'Tarih', 'Coğrafya', 'İngilizce'];

const TYPE_LABEL: Record<TaskType, string> = {
  odev: 'Ödev',
  gorev: 'Görev',
  proje: 'Proje',
  tekrar_testi: 'Tekrar Testi',
};

const STATUS_BADGE: Record<TaskStatus, { label: string; tone: string; ink: string }> = {
  pending: { label: 'Bekliyor', tone: 'var(--c-steel)', ink: 'var(--steel-ink)' },
  in_progress: { label: 'Çalışıyor', tone: 'var(--c-ochre)', ink: 'var(--ochre-ink)' },
  submitted: { label: 'Teslim Etti', tone: 'var(--c-sand)', ink: 'var(--sand-ink)' },
  graded: { label: 'Puanlandı', tone: 'var(--c-sage)', ink: 'var(--sage-ink)' },
  revision: { label: 'Revizyon', tone: 'var(--c-clay)', ink: 'var(--clay-ink)' },
};

function defaultDueInput(): string {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T18:00`;
}

export default function OltviaTasksTeacherView({ ui }: { ui: ProgressPanelUi }) {
  const [data, setData] = useState<TeacherTasksOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wsStatus, setWsStatus] = useState<'connecting' | 'live' | 'offline'>('connecting');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  // Yeni ödev/görev oluşturma formu
  const [showForm, setShowForm] = useState(false);
  const [targetScope, setTargetScope] = useState<'branch' | 'student'>('branch');
  const [branchId, setBranchId] = useState('');
  const [studentId, setStudentId] = useState('');
  const [taskType, setTaskType] = useState<TaskType>('odev');
  const [subject, setSubject] = useState('Matematik');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('normal');
  const [estimatedMin, setEstimatedMin] = useState('45');
  const [dueDate, setDueDate] = useState(defaultDueInput);
  const [creating, setCreating] = useState(false);

  // Öğrenci puanlama state'i
  const [gradeInputs, setGradeInputs] = useState<Record<string, { score: string; feedback: string }>>({});
  const [gradingKey, setGradingKey] = useState<string | null>(null);

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await fetchTeacherTasks();
      setData(res);
      setBranchId((prev) => prev || res.branches[0]?.id || '');
      setStudentId((prev) => prev || res.students[0]?.id || '');
      setSelectedTaskId((prev) => prev || res.tasks[0]?.id || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ödev verileri yüklenemedi.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  useEffect(() => {
    const disconnect = connectProgressSocket({
      scope: 'overview',
      onStatus: setWsStatus,
      onEvent: (ev) => {
        if (ev.type === 'connected') return;
        if (ev.type.startsWith('task_')) {
          void loadData(true);
        }
      },
    });
    return disconnect;
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const updated = await createTeacherTask({
        target_scope: targetScope,
        branch_id: targetScope === 'branch' ? branchId : undefined,
        target_student_id: targetScope === 'student' ? studentId : undefined,
        task_type: taskType,
        subject_name: subject,
        title: title.trim(),
        description: description.trim(),
        priority,
        estimated_min: Math.max(5, parseInt(estimatedMin || '45', 10) || 45),
        due_date: new Date(dueDate).toISOString(),
      });
      setData(updated);
      setSelectedTaskId(updated.tasks[0]?.id ?? null);
      setTitle('');
      setDescription('');
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ödev oluşturulamadı.');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (taskId: string) => {
    try {
      const updated = await deleteTeacherTask(taskId);
      setData(updated);
      if (selectedTaskId === taskId) {
        setSelectedTaskId(updated.tasks[0]?.id ?? null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ödev silinemedi.');
    }
  };

  const handleGrade = async (taskId: string, stId: string, status: 'graded' | 'revision') => {
    const key = `${taskId}:${stId}`;
    const entry = gradeInputs[key] || { score: '90', feedback: '' };
    setGradingKey(key);
    try {
      const parsedScore = entry.score.trim() ? Math.min(100, Math.max(0, Number(entry.score))) : undefined;
      const updated = await gradeStudentTask(taskId, stId, {
        status,
        score: status === 'graded' ? parsedScore : undefined,
        teacher_feedback: entry.feedback.trim() || undefined,
      });
      setData(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Değerlendirme kaydedilemedi.');
    } finally {
      setGradingKey(null);
    }
  };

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
          Ödev ve görev yönetim paneli yükleniyor...
        </p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="liquid-glass rounded-[28px] p-10 text-center space-y-3" style={ui.glass}>
        <p className="text-[15px] font-bold" style={{ color: ui.tp }}>Veriler alınamadı</p>
        <p className="text-[12.5px]" style={{ color: ui.ts }}>{error}</p>
        <button
          type="button"
          onClick={() => void loadData(false)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[12.5px] font-semibold text-white cursor-pointer"
          style={{ background: 'var(--c-action)' }}
        >
          <RefreshCw size={14} /> Tekrar Dene
        </button>
      </div>
    );
  }

  if (!data) return null;

  const selectedTask = data.tasks.find((t) => t.id === selectedTaskId) ?? data.tasks[0] ?? null;

  return (
    <div className="space-y-5 pb-6">
      {/* Üst Başlık */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[26px] sm:text-[30px] font-black tracking-[-0.02em]" style={{ color: ui.tp }}>
            Ödev &amp; Görev Takibi
          </h2>
          <p className="text-[13px] mt-0.5" style={{ color: ui.ts }}>
            Şubeye veya bireysel öğrenciye ödev/görev ata; teslim ve değerlendirmeler öğrenci ile veliye anında yansır.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[11.5px] font-semibold"
            style={{
              color: wsStatus === 'live' ? 'var(--sage-ink)' : ui.tm,
              background: wsStatus === 'live' ? 'color-mix(in srgb, var(--c-sage) 14%, transparent)' : ui.soft,
              border: `1px solid ${wsStatus === 'live' ? 'color-mix(in srgb, var(--c-sage) 30%, transparent)' : ui.line}`,
            }}
          >
            <span
              className={`w-2 h-2 rounded-full ${wsStatus === 'live' ? 'animate-pulse' : ''}`}
              style={{ backgroundColor: wsStatus === 'live' ? 'var(--c-sage)' : ui.tm }}
            />
            <span>{wsStatus === 'live' ? 'Canlı Senkron' : 'Bağlanıyor...'}</span>
          </div>

          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[12.5px] font-semibold text-white cursor-pointer active:scale-[0.98]"
            style={{ background: 'var(--c-action)' }}
          >
            <Plus size={15} /> Yeni Ödev / Görev Ata
          </button>
        </div>
      </div>

      {/* Yeni Ödev / Görev Atama Formu */}
      <AnimatePresence>
        {showForm && (
          <motion.form
            onSubmit={handleCreate}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="liquid-glass rounded-[26px] p-5 sm:p-6 space-y-4"
            style={ui.glass}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-[15px] font-bold" style={{ color: ui.tp }}>
                Yeni Ödev / Görev Oluştur
              </h3>
              <div className="inline-flex p-1 rounded-full" style={{ background: ui.soft, border: `1px solid ${ui.line}` }}>
                <button
                  type="button"
                  onClick={() => setTargetScope('branch')}
                  className="px-3.5 py-1 rounded-full text-[11.5px] font-semibold cursor-pointer"
                  style={targetScope === 'branch' ? { background: 'var(--c-action)', color: '#FFFFFF' } : { color: ui.ts }}
                >
                  Tüm Şube
                </button>
                <button
                  type="button"
                  onClick={() => setTargetScope('student')}
                  className="px-3.5 py-1 rounded-full text-[11.5px] font-semibold cursor-pointer"
                  style={targetScope === 'student' ? { background: 'var(--c-action)', color: '#FFFFFF' } : { color: ui.ts }}
                >
                  Bireysel Öğrenci
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {targetScope === 'branch' ? (
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider mb-1" style={{ color: ui.tm }}>
                    Hedef Şube
                  </label>
                  <select
                    value={branchId}
                    onChange={(e) => setBranchId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl text-[13px] outline-none"
                    style={inputStyle}
                  >
                    {data.branches.map((b) => (
                      <option key={b.id} value={b.id} style={{ color: '#0D1B2A' }}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider mb-1" style={{ color: ui.tm }}>
                    Hedef Öğrenci
                  </label>
                  <select
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl text-[13px] outline-none"
                    style={inputStyle}
                  >
                    {data.students.map((s) => (
                      <option key={s.id} value={s.id} style={{ color: '#0D1B2A' }}>
                        {s.full_name} ({s.branch_name})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1" style={{ color: ui.tm }}>
                  Tür
                </label>
                <select
                  value={taskType}
                  onChange={(e) => setTaskType(e.target.value as TaskType)}
                  className="w-full px-3 py-2.5 rounded-xl text-[13px] outline-none"
                  style={inputStyle}
                >
                  {(Object.keys(TYPE_LABEL) as TaskType[]).map((k) => (
                    <option key={k} value={k} style={{ color: '#0D1B2A' }}>
                      {TYPE_LABEL[k]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1" style={{ color: ui.tm }}>
                  Ders
                </label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl text-[13px] outline-none"
                  style={inputStyle}
                >
                  {SUBJECTS.map((s) => (
                    <option key={s} value={s} style={{ color: '#0D1B2A' }}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1" style={{ color: ui.tm }}>
                  Son Teslim Tarihi
                </label>
                <input
                  type="datetime-local"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl text-[13px] outline-none"
                  style={{ ...inputStyle, colorScheme: ui.isDark ? 'dark' : 'light' }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr_1fr] gap-3.5">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1" style={{ color: ui.tm }}>
                  Başlık
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  placeholder="Örn: Türev Uygulamaları 30 Soru Testi"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl text-[13px] outline-none"
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1" style={{ color: ui.tm }}>
                  Öncelik
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  className="w-full px-3 py-2.5 rounded-xl text-[13px] outline-none"
                  style={inputStyle}
                >
                  <option value="low" style={{ color: '#0D1B2A' }}>Düşük</option>
                  <option value="normal" style={{ color: '#0D1B2A' }}>Normal</option>
                  <option value="high" style={{ color: '#0D1B2A' }}>Yüksek</option>
                  <option value="critical" style={{ color: '#0D1B2A' }}>Kritik</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1" style={{ color: ui.tm }}>
                  Tahmini Süre (dk)
                </label>
                <input
                  type="number"
                  min={5}
                  max={480}
                  value={estimatedMin}
                  onChange={(e) => setEstimatedMin(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl text-[13px] outline-none tabular-nums"
                  style={inputStyle}
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider mb-1" style={{ color: ui.tm }}>
                Açıklama / Yönerge
              </label>
              <textarea
                rows={2}
                placeholder="Öğrencinin dikkat etmesi gereken sayfalar veya hedefler..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-[13px] outline-none resize-none"
                style={inputStyle}
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-xl text-[12.5px] font-semibold cursor-pointer"
                style={{ color: ui.ts, background: ui.soft }}
              >
                İptal
              </button>
              <button
                type="submit"
                disabled={creating}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-[12.5px] font-semibold text-white cursor-pointer disabled:opacity-50"
                style={{ background: 'var(--c-action)' }}
              >
                {creating ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                Ata &amp; Anlık Yayınla
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* 4 Özet Kartı */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="liquid-glass rounded-[22px] p-4" style={ui.glass}>
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider" style={{ color: ui.tm }}>
            <span>AKTİF ÖDEV</span>
            <ClipboardCheck size={14} style={{ color: 'var(--c-steel)' }} />
          </div>
          <div className="text-[26px] font-black mt-2 tabular-nums" style={{ color: ui.tp }}>
            {data.stats.total_tasks}
          </div>
          <div className="text-[11.5px] mt-0.5" style={{ color: ui.ts }}>
            {data.stats.total_assigned} öğrenci ataması
          </div>
        </div>

        <div className="liquid-glass rounded-[22px] p-4" style={ui.glass}>
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider" style={{ color: ui.tm }}>
            <span>TESLİM ORANI</span>
            <CheckCircle2 size={14} style={{ color: 'var(--c-sage)' }} />
          </div>
          <div className="text-[26px] font-black mt-2 tabular-nums" style={{ color: 'var(--sage-ink)' }}>
            %{data.stats.submission_rate}
          </div>
          <div className="text-[11.5px] mt-0.5" style={{ color: ui.ts }}>
            {data.stats.submitted_count} / {data.stats.total_assigned} teslim
          </div>
        </div>

        <div className="liquid-glass rounded-[22px] p-4" style={ui.glass}>
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider" style={{ color: ui.tm }}>
            <span>DEĞERLENDİRİLEN</span>
            <Users size={14} style={{ color: 'var(--c-sand)' }} />
          </div>
          <div className="text-[26px] font-black mt-2 tabular-nums" style={{ color: 'var(--sand-ink)' }}>
            {data.stats.graded_count}
          </div>
          <div className="text-[11.5px] mt-0.5" style={{ color: ui.ts }}>
            Not &amp; geri bildirim girildi
          </div>
        </div>

        <div className="liquid-glass rounded-[22px] p-4" style={ui.glass}>
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider" style={{ color: ui.tm }}>
            <span>GECİKEN</span>
            <AlertTriangle size={14} style={{ color: 'var(--c-clay)' }} />
          </div>
          <div className="text-[26px] font-black mt-2 tabular-nums" style={{ color: data.stats.overdue_count > 0 ? 'var(--clay-ink)' : ui.tp }}>
            {data.stats.overdue_count}
          </div>
          <div className="text-[11.5px] mt-0.5" style={{ color: ui.ts }}>
            Takip gerektiren teslim
          </div>
        </div>
      </div>

      {/* 2 Sütun: Sol Ödev Listesi + Sağ Öğrenci Teslim & Notlandırma Matrisi */}
      <div className="grid grid-cols-1 lg:grid-cols-[0.95fr_1.35fr] gap-5 items-start">
        {/* Sol: Verilen Ödevler */}
        <div className="liquid-glass rounded-[26px] p-4 space-y-2.5" style={ui.glass}>
          <div className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider" style={{ color: ui.tm }}>
            Atanan Ödevler &amp; Görevler ({data.tasks.length})
          </div>
          {data.tasks.length === 0 ? (
            <p className="p-6 text-center text-[13px]" style={{ color: ui.tm }}>
              Henüz ödev atamadınız. Yukarıdan yeni bir ödev oluşturabilirsiniz.
            </p>
          ) : (
            data.tasks.map((t) => {
              const active = selectedTask?.id === t.id;
              return (
                <div
                  key={t.id}
                  onClick={() => setSelectedTaskId(t.id)}
                  className="rounded-2xl p-3.5 cursor-pointer transition-all"
                  style={{
                    background: active
                      ? `linear-gradient(135deg, color-mix(in srgb, var(--c-steel) ${ui.isDark ? '20%' : '14%'}, transparent), ${ui.isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.65)'})`
                      : ui.isDark
                      ? 'rgba(255,255,255,0.025)'
                      : 'rgba(255,255,255,0.45)',
                    border: `1px solid ${active ? 'color-mix(in srgb, var(--c-steel) 42%, transparent)' : ui.line}`,
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider" style={{ color: 'var(--steel-ink)' }}>
                        <span>{TYPE_LABEL[t.task_type]}</span>
                        <span>·</span>
                        <span>{t.subject_name}</span>
                        <span>·</span>
                        <span>{t.target_scope === 'student' ? 'Bireysel' : t.branch_name}</span>
                      </div>
                      <div className="text-[13.5px] font-bold mt-1 truncate" style={{ color: ui.tp }}>
                        {t.title}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleDelete(t.id);
                      }}
                      className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 cursor-pointer hover:opacity-75"
                      style={{ color: 'var(--clay-ink)', background: ui.soft }}
                      title="Ödevi Sil"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between mt-2.5 text-[11px] tabular-nums" style={{ color: ui.ts }}>
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays size={11.5} /> {new Date(t.due_date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}
                    </span>
                    <span className="font-semibold" style={{ color: 'var(--sage-ink)' }}>
                      {t.submitted_count}/{t.total_assigned} teslim
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Sağ: Seçili Ödevin Canlı Öğrenci Teslim Matrisi */}
        <div className="liquid-glass rounded-[26px] p-5 space-y-4" style={ui.glass}>
          {!selectedTask ? (
            <p className="p-8 text-center text-[13px]" style={{ color: ui.tm }}>
              Teslimleri görmek için soldan bir ödev seçin.
            </p>
          ) : (
            <>
              <div className="pb-3" style={{ borderBottom: `1px solid ${ui.line}` }}>
                <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--sand-ink)' }}>
                  {selectedTask.subject_name} · {selectedTask.branch_name}
                </div>
                <h3 className="text-[17px] font-bold mt-0.5" style={{ color: ui.tp }}>
                  {selectedTask.title}
                </h3>
                {selectedTask.description && (
                  <p className="text-[12.5px] mt-1" style={{ color: ui.ts }}>
                    {selectedTask.description}
                  </p>
                )}
              </div>

              <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
                {selectedTask.submissions.map((sub) => {
                  const badge = sub.is_overdue
                    ? { label: 'Gecikti', tone: 'var(--c-clay)', ink: 'var(--clay-ink)' }
                    : STATUS_BADGE[sub.status] || STATUS_BADGE.pending;
                  const gKey = `${selectedTask.id}:${sub.student_id}`;
                  const gVal = gradeInputs[gKey] || {
                    score: sub.score !== null ? String(sub.score) : '90',
                    feedback: sub.teacher_feedback || '',
                  };
                  const busy = gradingKey === gKey;

                  return (
                    <div
                      key={sub.submission_id}
                      className="rounded-2xl p-3.5 space-y-2.5"
                      style={{
                        background: ui.isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.58)',
                        border: `1px solid ${ui.line}`,
                      }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-[13.5px] font-bold" style={{ color: ui.tp }}>
                            {sub.student_name}
                          </span>
                          <span className="text-[11.5px] ml-2 tabular-nums" style={{ color: ui.tm }}>
                            #{sub.student_number} · {sub.branch_name}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {sub.score !== null && (
                            <span className="text-[13px] font-black tabular-nums" style={{ color: 'var(--sage-ink)' }}>
                              {sub.score}/100
                            </span>
                          )}
                          <span
                            className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold"
                            style={{
                              color: badge.ink,
                              background: `color-mix(in srgb, ${badge.tone} 16%, transparent)`,
                            }}
                          >
                            {badge.label}
                          </span>
                        </div>
                      </div>

                      {sub.student_note && (
                        <div className="text-[12px] rounded-xl px-3 py-1.5" style={{ background: ui.soft, color: ui.ts }}>
                          <strong style={{ color: ui.tp }}>Teslim Notu:</strong> {sub.student_note}
                        </div>
                      )}

                      {/* Hızlı Puanlama & Geri Bildirim Satırı */}
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          placeholder="Puan"
                          value={gVal.score}
                          onChange={(e) =>
                            setGradeInputs((prev) => ({
                              ...prev,
                              [gKey]: { ...gVal, score: e.target.value },
                            }))
                          }
                          className="w-20 px-2.5 py-1.5 rounded-xl text-[12px] font-bold tabular-nums outline-none"
                          style={inputStyle}
                        />
                        <input
                          type="text"
                          placeholder="Öğrenci ve veliye kısa geri bildirim..."
                          value={gVal.feedback}
                          onChange={(e) =>
                            setGradeInputs((prev) => ({
                              ...prev,
                              [gKey]: { ...gVal, feedback: e.target.value },
                            }))
                          }
                          className="flex-1 min-w-[160px] px-3 py-1.5 rounded-xl text-[12px] outline-none"
                          style={inputStyle}
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleGrade(selectedTask.id, sub.student_id, 'graded')}
                          className="px-3 py-1.5 rounded-xl text-[11.5px] font-semibold text-white cursor-pointer disabled:opacity-50"
                          style={{ background: 'var(--c-sage)' }}
                        >
                          Onayla
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleGrade(selectedTask.id, sub.student_id, 'revision')}
                          className="px-3 py-1.5 rounded-xl text-[11.5px] font-semibold cursor-pointer disabled:opacity-50"
                          style={{
                            color: 'var(--clay-ink)',
                            background: 'color-mix(in srgb, var(--c-clay) 15%, transparent)',
                          }}
                        >
                          Revizyon
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
