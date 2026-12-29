"use client";
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  Loader2,
  MessageSquareText,
  Play,
  RefreshCw,
  Send,
} from 'lucide-react';
import { connectProgressSocket } from '@/lib/progressApi';
import {
  fetchMyTasks,
  fetchStudentTasks,
  updateMyTaskStatus,
  type StudentTaskItem,
  type StudentTasksSnapshot,
  type TaskPriority,
  type TaskStatus,
  type TaskType,
} from '@/lib/tasksApi';
import type { ProgressPanelUi } from './OltviaDailyProgressPanel';

const TYPE_META: Record<TaskType, { label: string; tone: string; ink: string }> = {
  odev: { label: 'Ödev', tone: 'var(--c-steel)', ink: 'var(--steel-ink)' },
  gorev: { label: 'Görev', tone: 'var(--c-sand)', ink: 'var(--sand-ink)' },
  proje: { label: 'Proje', tone: 'var(--c-ochre)', ink: 'var(--ochre-ink)' },
  tekrar_testi: { label: 'Tekrar Testi', tone: 'var(--c-clay)', ink: 'var(--clay-ink)' },
};

const STATUS_META: Record<TaskStatus, { label: string; tone: string; ink: string }> = {
  pending: { label: 'Bekliyor', tone: 'var(--c-steel)', ink: 'var(--steel-ink)' },
  in_progress: { label: 'Devam Ediyor', tone: 'var(--c-ochre)', ink: 'var(--ochre-ink)' },
  submitted: { label: 'Teslim Edildi', tone: 'var(--c-sand)', ink: 'var(--sand-ink)' },
  graded: { label: 'Değerlendirildi', tone: 'var(--c-sage)', ink: 'var(--sage-ink)' },
  revision: { label: 'Revizyon İstendi', tone: 'var(--c-clay)', ink: 'var(--clay-ink)' },
};

const PRIORITY_LABEL: Record<TaskPriority, string> = {
  low: 'Düşük',
  normal: 'Normal',
  high: 'Yüksek',
  critical: 'Kritik',
};

function formatDue(iso: string): string {
  const dt = new Date(iso);
  return dt.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export default function OltviaTasksStudentParentView({
  ui,
  mode,
  studentId,
}: {
  ui: ProgressPanelUi;
  mode: 'student' | 'parent';
  studentId?: string;
}) {
  const [data, setData] = useState<StudentTasksSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wsStatus, setWsStatus] = useState<'connecting' | 'live' | 'offline'>('connecting');
  const [liveFlash, setLiveFlash] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'active' | 'done' | 'overdue'>('all');

  // Öğrenci teslim kutusu state'i
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [noteByTask, setNoteByTask] = useState<Record<string, string>>({});
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);

  const loadTasks = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const snap =
          mode === 'student'
            ? await fetchMyTasks()
            : studentId
            ? await fetchStudentTasks(studentId)
            : null;
        if (snap) setData(snap);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Görev ve ödevler yüklenemedi.');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [mode, studentId],
  );

  useEffect(() => {
    void loadTasks(false);
  }, [loadTasks]);

  useEffect(() => {
    if (mode === 'parent' && !studentId) return;
    const disconnect = connectProgressSocket({
      scope: 'student',
      studentId: mode === 'student' ? undefined : studentId,
      onStatus: setWsStatus,
      onEvent: (ev) => {
        if (ev.type === 'connected') return;
        if (ev.type.startsWith('task_')) {
          const msgs: Record<string, string> = {
            task_created: 'Yeni ödev / görev atandı',
            task_graded: 'Öğretmen ödevi değerlendirdi',
            task_status_updated: 'Ödev durumu güncellendi',
            task_deleted: 'Ödev listesi güncellendi',
          };
          setLiveFlash(msgs[ev.type] || 'Canlı güncellendi');
          window.setTimeout(() => setLiveFlash(null), 2600);
          void loadTasks(true);
        }
      },
    });
    return disconnect;
  }, [mode, studentId, loadTasks]);

  const handleStatusChange = async (
    task: StudentTaskItem,
    nextStatus: 'in_progress' | 'submitted',
  ) => {
    setBusyTaskId(task.task_id);
    try {
      const noteText = nextStatus === 'submitted' ? (noteByTask[task.task_id] ?? task.student_note ?? '') : undefined;
      const updated = await updateMyTaskStatus(task.task_id, {
        status: nextStatus,
        student_note: noteText,
      });
      setData(updated);
      setSubmittingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Durum güncellenemedi.');
    } finally {
      setBusyTaskId(null);
    }
  };

  const filteredTasks = useMemo(() => {
    const list = data?.tasks ?? [];
    return list.filter((t) => {
      if (filter === 'active') return t.status === 'pending' || t.status === 'in_progress' || t.status === 'revision';
      if (filter === 'done') return t.status === 'submitted' || t.status === 'graded';
      if (filter === 'overdue') return t.is_overdue;
      return true;
    });
  }, [data, filter]);

  if (loading && !data) {
    return (
      <div className="liquid-glass rounded-[28px] p-12 flex flex-col items-center justify-center gap-3" style={ui.glass}>
        <Loader2 size={24} className="animate-spin" style={{ color: 'var(--c-steel)' }} />
        <p className="text-[13px] font-medium" style={{ color: ui.ts }}>
          Görevler ve ödevler yükleniyor...
        </p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="liquid-glass rounded-[28px] p-10 text-center space-y-3" style={ui.glass}>
        <p className="text-[15px] font-bold" style={{ color: ui.tp }}>
          Görevler alınamadı
        </p>
        <p className="text-[12.5px]" style={{ color: ui.ts }}>
          {error}
        </p>
        <button
          type="button"
          onClick={() => void loadTasks(false)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[12.5px] font-semibold text-white cursor-pointer"
          style={{ background: 'var(--c-action)' }}
        >
          <RefreshCw size={14} /> Tekrar Dene
        </button>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-5 pb-6">
      {/* Üst Başlık & Canlı Rozet */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[26px] sm:text-[30px] font-black tracking-[-0.02em]" style={{ color: ui.tp }}>
            {mode === 'student' ? 'Görevler & Ödevler' : `${data.student.full_name} · Ödev & Görev Takibi`}
          </h2>
          <p className="text-[13px] mt-0.5" style={{ color: ui.ts }}>
            {mode === 'student'
              ? 'Öğretmenlerinin atadığı tüm ödev ve görevler anlık güncellenir; teslim ettiğinde öğretmenin ve velin hemen görür.'
              : 'Çocuğunuza atanan ödev, görev ve öğretmen değerlendirmelerini gecikmesiz canlı takip edin.'}
          </p>
        </div>

        <div
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[12px] font-semibold"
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
          <span>{liveFlash || (wsStatus === 'live' ? 'Canlı Senkron' : 'Bağlanıyor...')}</span>
        </div>
      </div>

      {/* 4 KPI Kartı */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="liquid-glass rounded-[22px] p-4" style={ui.glass}>
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider" style={{ color: ui.tm }}>
            <span>BEKLEYEN</span>
            <Clock size={14} style={{ color: 'var(--c-steel)' }} />
          </div>
          <div className="text-[28px] font-black mt-2 tabular-nums" style={{ color: ui.tp }}>
            {data.stats.pending + data.stats.in_progress}
          </div>
          <div className="text-[11.5px] mt-0.5" style={{ color: ui.ts }}>
            {data.stats.in_progress} devam ediyor
          </div>
        </div>

        <div className="liquid-glass rounded-[22px] p-4" style={ui.glass}>
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider" style={{ color: ui.tm }}>
            <span>TAMAMLANAN</span>
            <CheckCircle2 size={14} style={{ color: 'var(--c-sage)' }} />
          </div>
          <div className="text-[28px] font-black mt-2 tabular-nums" style={{ color: 'var(--sage-ink)' }}>
            {data.stats.completed} <span className="text-[13px] font-semibold" style={{ color: ui.tm }}>/ {data.stats.total}</span>
          </div>
          <div className="text-[11.5px] mt-0.5" style={{ color: ui.ts }}>
            Teslim oranı %{data.stats.completion_rate}
          </div>
        </div>

        <div className="liquid-glass rounded-[22px] p-4" style={ui.glass}>
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider" style={{ color: ui.tm }}>
            <span>GECİKEN</span>
            <AlertTriangle size={14} style={{ color: 'var(--c-clay)' }} />
          </div>
          <div
            className="text-[28px] font-black mt-2 tabular-nums"
            style={{ color: data.stats.overdue > 0 ? 'var(--clay-ink)' : ui.tp }}
          >
            {data.stats.overdue}
          </div>
          <div className="text-[11.5px] mt-0.5" style={{ color: ui.ts }}>
            {data.stats.overdue > 0 ? 'Öncelikli tamamlanmalı' : 'Geciken ödev yok'}
          </div>
        </div>

        <div className="liquid-glass rounded-[22px] p-4" style={ui.glass}>
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider" style={{ color: ui.tm }}>
            <span>ORTALAMA PUAN</span>
            <Award size={14} style={{ color: 'var(--c-sand)' }} />
          </div>
          <div className="text-[28px] font-black mt-2 tabular-nums" style={{ color: 'var(--sand-ink)' }}>
            {data.stats.avg_score !== null ? data.stats.avg_score : '—'}
          </div>
          <div className="text-[11.5px] mt-0.5" style={{ color: ui.ts }}>
            Değerlendirilen ödevler
          </div>
        </div>
      </div>

      {/* Filtre Şeridi */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: 'all', label: `Tümü (${data.stats.total})` },
            { id: 'active', label: `Aktif (${data.stats.pending + data.stats.in_progress})` },
            { id: 'done', label: `Teslim / Onaylı (${data.stats.completed})` },
            { id: 'overdue', label: `Geciken (${data.stats.overdue})` },
          ] as const
        ).map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className="px-3.5 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer transition-colors"
            style={
              filter === f.id
                ? { background: 'var(--c-action)', color: '#FFFFFF' }
                : { color: ui.ts, background: ui.soft, border: `1px solid ${ui.line}` }
            }
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Görev & Ödev Kartları */}
      <div className="space-y-3">
        {filteredTasks.length === 0 ? (
          <div className="liquid-glass rounded-[24px] p-10 text-center" style={ui.glass}>
            <p className="text-[14px] font-semibold" style={{ color: ui.tp }}>
              Bu filtrede görev veya ödev bulunmuyor.
            </p>
          </div>
        ) : (
          filteredTasks.map((t) => {
            const typeMeta = TYPE_META[t.task_type] || TYPE_META.odev;
            const stMeta = t.is_overdue
              ? { label: 'Gecikti', tone: 'var(--c-clay)', ink: 'var(--clay-ink)' }
              : STATUS_META[t.status] || STATUS_META.pending;
            const isBusy = busyTaskId === t.task_id;
            const isSubmitOpen = submittingId === t.task_id;

            return (
              <div
                key={t.task_id}
                className="liquid-glass rounded-[24px] p-5 space-y-3"
                style={{
                  ...ui.glass,
                  border: t.is_overdue
                    ? '1px solid color-mix(in srgb, var(--c-clay) 42%, transparent)'
                    : ui.glass.border,
                }}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold uppercase tracking-wider"
                        style={{
                          color: typeMeta.ink,
                          background: `color-mix(in srgb, ${typeMeta.tone} 16%, transparent)`,
                        }}
                      >
                        {typeMeta.label}
                      </span>
                      <span
                        className="px-2 py-0.5 rounded-md text-[11px] font-semibold"
                        style={{ color: ui.tp, background: ui.soft }}
                      >
                        {t.subject_name}
                      </span>
                      {t.target_scope === 'student' && (
                        <span
                          className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold"
                          style={{
                            color: 'var(--sand-ink)',
                            background: 'color-mix(in srgb, var(--c-sand) 15%, transparent)',
                          }}
                        >
                          Bireysel Atama
                        </span>
                      )}
                      <span className="text-[11px]" style={{ color: ui.tm }}>
                        Öncelik: {PRIORITY_LABEL[t.priority]}
                      </span>
                    </div>

                    <h3 className="text-[16px] font-bold" style={{ color: ui.tp }}>
                      {t.title}
                    </h3>
                    {t.description && (
                      <p className="text-[13px] leading-relaxed" style={{ color: ui.ts }}>
                        {t.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 pt-1 text-[11.5px]" style={{ color: ui.tm }}>
                      <span className="inline-flex items-center gap-1">
                        <BookOpen size={12.5} /> {t.teacher_name}
                      </span>
                      <span className="inline-flex items-center gap-1" style={{ color: t.is_overdue ? 'var(--clay-ink)' : ui.tm }}>
                        <CalendarDays size={12.5} /> Son teslim: {formatDue(t.due_date)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock size={12.5} /> ~{t.estimated_min} dk
                      </span>
                    </div>
                  </div>

                  {/* Sağ Durum + Puan + Öğrenci Aksiyonları */}
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <span
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11.5px] font-bold"
                      style={{
                        color: stMeta.ink,
                        background: `color-mix(in srgb, ${stMeta.tone} 16%, transparent)`,
                        border: `1px solid color-mix(in srgb, ${stMeta.tone} 30%, transparent)`,
                      }}
                    >
                      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: stMeta.tone }} />
                      {stMeta.label}
                    </span>

                    {t.score !== null && (
                      <span className="text-[16px] font-black tabular-nums" style={{ color: 'var(--sage-ink)' }}>
                        {t.score} / 100
                      </span>
                    )}

                    {mode === 'student' && (t.status === 'pending' || t.status === 'in_progress' || t.status === 'revision') && (
                      <div className="flex items-center gap-2 pt-1">
                        {t.status === 'pending' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleStatusChange(t, 'in_progress')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer disabled:opacity-50"
                            style={{ color: ui.tp, background: ui.soft, border: `1px solid ${ui.line}` }}
                          >
                            <Play size={12} /> Başladım
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setSubmittingId(isSubmitOpen ? null : t.task_id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] font-semibold text-white cursor-pointer disabled:opacity-50"
                          style={{ background: 'var(--c-action)' }}
                        >
                          <Send size={12} /> {t.status === 'revision' ? 'Yeniden Teslim Et' : 'Teslim Et'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Öğrenci Teslim Notu Formu */}
                {mode === 'student' && isSubmitOpen && (
                  <div
                    className="pt-3 mt-2 flex flex-col sm:flex-row gap-2.5"
                    style={{ borderTop: `1px solid ${ui.line}` }}
                  >
                    <input
                      type="text"
                      placeholder="Teslim notun (örn: Tüm sorular bitti, 14. soruyu derste soracağım)..."
                      value={noteByTask[t.task_id] ?? t.student_note ?? ''}
                      onChange={(e) => setNoteByTask((prev) => ({ ...prev, [t.task_id]: e.target.value }))}
                      className="flex-1 px-3.5 py-2 rounded-xl text-[12.5px] outline-none"
                      style={{
                        color: ui.tp,
                        background: ui.isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.75)',
                        border: `1px solid ${ui.line}`,
                      }}
                    />
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleStatusChange(t, 'submitted')}
                      className="px-4 py-2 rounded-xl text-[12.5px] font-semibold text-white cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
                      style={{ background: 'var(--c-sage)' }}
                    >
                      {isBusy ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={13} />}
                      Teslimi Onayla
                    </button>
                  </div>
                )}

                {/* Öğrenci Notu & Öğretmen Değerlendirmesi */}
                {(t.student_note || t.teacher_feedback) && (
                  <div
                    className="pt-3 grid grid-cols-1 md:grid-cols-2 gap-2.5 text-[12px]"
                    style={{ borderTop: `1px solid ${ui.line}` }}
                  >
                    {t.student_note && (
                      <div className="rounded-xl px-3.5 py-2" style={{ background: ui.soft }}>
                        <span className="font-bold" style={{ color: ui.tp }}>Öğrenci Notu: </span>
                        <span style={{ color: ui.ts }}>{t.student_note}</span>
                      </div>
                    )}
                    {t.teacher_feedback && (
                      <div
                        className="rounded-xl px-3.5 py-2 flex items-start gap-2"
                        style={{
                          background: 'color-mix(in srgb, var(--c-sage) 12%, transparent)',
                          border: '1px solid color-mix(in srgb, var(--c-sage) 26%, transparent)',
                        }}
                      >
                        <MessageSquareText size={13.5} className="shrink-0 mt-0.5" style={{ color: 'var(--sage-ink)' }} />
                        <div>
                          <span className="font-bold" style={{ color: 'var(--sage-ink)' }}>Öğretmen Notu: </span>
                          <span style={{ color: ui.tp }}>{t.teacher_feedback}</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
