"use client";
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ChevronRight,
  Clock,
  Flame,
  Loader2,
  RefreshCw,
  Search,
  Target,
  Users,
} from 'lucide-react';
import {
  connectProgressSocket,
  fetchAdminLiveOverview,
  fetchTeacherLiveOverview,
  type StudentsLiveOverview,
} from '@/lib/progressApi';
import OltviaDailyProgressPanel, { type ProgressPanelUi } from './OltviaDailyProgressPanel';

export default function OltviaLiveStudentsDirectory({
  ui,
  mode,
  initialStudentId,
}: {
  ui: ProgressPanelUi;
  mode: 'teacher' | 'admin';
  initialStudentId?: string | null;
}) {
  const [overview, setOverview] = useState<StudentsLiveOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wsStatus, setWsStatus] = useState<'connecting' | 'live' | 'offline'>('connecting');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(initialStudentId ?? null);
  const [branchFilter, setBranchFilter] = useState<string>('ALL');
  const [activityFilter, setActivityFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (initialStudentId) setSelectedStudentId(initialStudentId);
  }, [initialStudentId]);

  const loadOverview = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const res = mode === 'teacher' ? await fetchTeacherLiveOverview() : await fetchAdminLiveOverview();
        setOverview(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Canlı öğrenci listesi yüklenemedi.');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [mode],
  );

  useEffect(() => {
    void loadOverview(false);
  }, [loadOverview]);

  useEffect(() => {
    const disconnect = connectProgressSocket({
      scope: 'overview',
      onStatus: setWsStatus,
      onEvent: (ev) => {
        if (ev.type === 'connected') return;
        void loadOverview(true);
      },
    });
    return disconnect;
  }, [loadOverview]);

  const filteredStudents = useMemo(() => {
    const list = overview?.students ?? [];
    const q = search.trim().toLowerCase();
    return list.filter((s) => {
      if (branchFilter !== 'ALL' && s.branch_name !== branchFilter) return false;
      if (activityFilter === 'active' && !s.is_active_today) return false;
      if (activityFilter === 'inactive' && s.is_active_today) return false;
      if (q && !`${s.full_name} ${s.student_number} ${s.branch_name}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [overview, branchFilter, activityFilter, search]);

  if (selectedStudentId) {
    return (
      <OltviaDailyProgressPanel
        ui={ui}
        mode={mode}
        studentId={selectedStudentId}
        onBack={() => setSelectedStudentId(null)}
      />
    );
  }

  if (loading && !overview) {
    return (
      <div className="liquid-glass rounded-[28px] p-12 flex flex-col items-center justify-center gap-3" style={ui.glass}>
        <Loader2 size={24} className="animate-spin" style={{ color: 'var(--c-steel)' }} />
        <p className="text-[13px] font-medium" style={{ color: ui.ts }}>
          Canlı şube ve öğrenci ilerlemeleri yükleniyor...
        </p>
      </div>
    );
  }

  if (error && !overview) {
    return (
      <div className="liquid-glass rounded-[28px] p-10 text-center space-y-3" style={ui.glass}>
        <p className="text-[15px] font-bold" style={{ color: ui.tp }}>
          Veriler yüklenemedi
        </p>
        <p className="text-[12.5px]" style={{ color: ui.ts }}>
          {error}
        </p>
        <button
          type="button"
          onClick={() => void loadOverview(false)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[12.5px] font-semibold text-white cursor-pointer"
          style={{ background: 'var(--c-action)' }}
        >
          <RefreshCw size={14} /> Tekrar Dene
        </button>
      </div>
    );
  }

  if (!overview) return null;

  return (
    <div className="space-y-5 pb-6">
      {/* Üst Başlık */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[26px] sm:text-[30px] font-black tracking-[-0.02em]" style={{ color: ui.tp }}>
            {mode === 'teacher' ? 'Sınıflarım & Canlı Öğrenci İlerlemesi' : 'Okul Geneli Canlı Günlük İlerleme'}
          </h2>
          <p className="text-[13px] mt-0.5" style={{ color: ui.ts }}>
            Bir öğrenciye tıkladığında günlük çalışma oturumlarını, hedeflerini ve görevlerini gecikmesiz canlı görürsün.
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
          <span>{wsStatus === 'live' ? 'Eş Zamanlı Akış Aktif' : 'Bağlanıyor...'}</span>
        </div>
      </div>

      {/* 4 Özet Kartı */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="liquid-glass rounded-[22px] p-4" style={ui.glass}>
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider" style={{ color: ui.tm }}>
            <span>ÖĞRENCİ</span>
            <Users size={14} style={{ color: 'var(--c-steel)' }} />
          </div>
          <div className="text-[26px] font-black mt-2 tabular-nums" style={{ color: ui.tp }}>
            {overview.stats.total_students}
          </div>
          <div className="text-[11.5px] mt-0.5" style={{ color: ui.ts }}>
            {overview.branches.length} şube
          </div>
        </div>

        <div className="liquid-glass rounded-[22px] p-4" style={ui.glass}>
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider" style={{ color: ui.tm }}>
            <span>BUGÜN AKTİF</span>
            <Activity size={14} style={{ color: 'var(--c-sage)' }} />
          </div>
          <div className="text-[26px] font-black mt-2 tabular-nums" style={{ color: 'var(--sage-ink)' }}>
            {overview.stats.active_today}
          </div>
          <div className="text-[11.5px] mt-0.5" style={{ color: ui.ts }}>
            {overview.stats.inactive_today} henüz kayıt girmedi
          </div>
        </div>

        <div className="liquid-glass rounded-[22px] p-4" style={ui.glass}>
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider" style={{ color: ui.tm }}>
            <span>TOPLAM SORU</span>
            <Target size={14} style={{ color: 'var(--c-sand)' }} />
          </div>
          <div className="text-[26px] font-black mt-2 tabular-nums" style={{ color: ui.tp }}>
            {overview.stats.total_questions_today}
          </div>
          <div className="text-[11.5px] mt-0.5" style={{ color: ui.ts }}>
            Aktif ort: {overview.stats.avg_questions_active} soru
          </div>
        </div>

        <div className="liquid-glass rounded-[22px] p-4" style={ui.glass}>
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider" style={{ color: ui.tm }}>
            <span>TOPLAM SÜRE</span>
            <Clock size={14} style={{ color: 'var(--c-ochre)' }} />
          </div>
          <div className="text-[26px] font-black mt-2 tabular-nums" style={{ color: ui.tp }}>
            {overview.stats.total_duration_min_today} <span className="text-[13px] font-semibold" style={{ color: ui.tm }}>dk</span>
          </div>
          <div className="text-[11.5px] mt-0.5" style={{ color: ui.ts }}>
            Bugünkü toplam çalışma
          </div>
        </div>
      </div>

      {/* Filtre ve Arama Çubuğu */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setBranchFilter('ALL')}
            className="px-3 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer"
            style={
              branchFilter === 'ALL'
                ? { background: 'var(--c-action)', color: '#FFFFFF' }
                : { color: ui.ts, background: ui.soft, border: `1px solid ${ui.line}` }
            }
          >
            Tüm Şubeler
          </button>
          {overview.branches.map((b) => (
            <button
              key={b.branch_name}
              type="button"
              onClick={() => setBranchFilter(b.branch_name)}
              className="px-3 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer"
              style={
                branchFilter === b.branch_name
                  ? { background: 'var(--c-action)', color: '#FFFFFF' }
                  : { color: ui.ts, background: ui.soft, border: `1px solid ${ui.line}` }
              }
            >
              {b.branch_name} ({b.active_today}/{b.students_count})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-0.5 rounded-full" style={{ background: ui.soft, border: `1px solid ${ui.line}` }}>
            {(
              [
                { id: 'all', label: 'Tümü' },
                { id: 'active', label: 'Aktif' },
                { id: 'inactive', label: 'Kayıtsız' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setActivityFilter(f.id)}
                className="px-2.5 py-1 rounded-full text-[11.5px] font-semibold cursor-pointer"
                style={
                  activityFilter === f.id
                    ? { background: 'var(--c-action)', color: '#FFFFFF' }
                    : { color: ui.ts }
                }
              >
                {f.label}
              </button>
            ))}
          </div>

          <div
            className="flex items-center gap-2 px-3 py-1.5 rounded-full"
            style={{ background: ui.soft, border: `1px solid ${ui.line}` }}
          >
            <Search size={14} style={{ color: ui.tm }} />
            <input
              type="text"
              placeholder="Öğrenci veya no ara..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-transparent text-[12.5px] outline-none w-40"
              style={{ color: ui.tp }}
            />
          </div>
        </div>
      </div>

      {/* Canlı Öğrenci Listesi */}
      <div className="liquid-glass rounded-[28px] p-4 sm:p-5 space-y-2" style={ui.glass}>
        {filteredStudents.length === 0 ? (
          <div className="p-8 text-center text-[13px]" style={{ color: ui.tm }}>
            Seçili filtrede öğrenci bulunamadı.
          </div>
        ) : (
          filteredStudents.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setSelectedStudentId(st.id)}
              className="w-full text-left rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-4 cursor-pointer transition-all hover:translate-x-0.5"
              style={{
                background: st.is_active_today
                  ? `linear-gradient(135deg, color-mix(in srgb, var(--c-sage) ${ui.isDark ? '11%' : '8%'}, transparent), ${ui.isDark ? 'rgba(255,255,255,0.025)' : 'rgba(255,255,255,0.58)'})`
                  : ui.isDark
                  ? 'rgba(255,255,255,0.02)'
                  : 'rgba(255,255,255,0.42)',
                border: `1px solid ${st.is_active_today ? 'color-mix(in srgb, var(--c-sage) 26%, transparent)' : ui.line}`,
              }}
            >
              <div className="flex items-center gap-3 min-w-[210px] flex-1">
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[11.5px] font-bold shrink-0"
                  style={{
                    background: st.is_active_today
                      ? 'color-mix(in srgb, var(--c-sage) 20%, transparent)'
                      : ui.soft,
                    border: `1px solid ${st.is_active_today ? 'color-mix(in srgb, var(--c-sage) 36%, transparent)' : ui.line}`,
                    color: st.is_active_today ? 'var(--sage-ink)' : ui.ts,
                  }}
                >
                  {st.full_name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[13.5px] font-bold truncate" style={{ color: ui.tp }}>
                      {st.full_name}
                    </span>
                    <span
                      className="text-[10.5px] font-semibold px-1.5 py-0.5 rounded-md"
                      style={{ color: ui.ts, background: ui.soft }}
                    >
                      {st.branch_name}
                    </span>
                    <span className="text-[11px] tabular-nums" style={{ color: ui.tm }}>
                      #{st.student_number}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-0.5 text-[11.5px]" style={{ color: ui.tm }}>
                    <span className="inline-flex items-center gap-1" style={{ color: st.is_active_today ? 'var(--sage-ink)' : ui.tm }}>
                      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: st.is_active_today ? 'var(--c-sage)' : ui.tm }} />
                      {st.is_active_today ? 'Bugün aktif' : 'Henüz kayıt yok'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Flame size={11} style={{ color: 'var(--c-sand)' }} /> {st.streak_count} gün
                    </span>
                    {st.roadmap_total > 0 && (
                      <span>
                        Görev: {st.roadmap_done}/{st.roadmap_total}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-5 shrink-0">
                <div className="w-28 hidden sm:block">
                  <div className="flex justify-between text-[10.5px] mb-1 tabular-nums" style={{ color: ui.tm }}>
                    <span>Hedef</span>
                    <span style={{ color: ui.tp }}>%{st.goal_pct}</span>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: ui.soft }}>
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${st.goal_pct}%`,
                        background: st.goal_pct >= 100 ? 'var(--c-sage)' : 'var(--c-steel)',
                      }}
                    />
                  </div>
                </div>

                <div className="text-right tabular-nums min-w-[96px]">
                  <div className="text-[14px] font-bold" style={{ color: ui.tp }}>
                    {st.questions_today} <span className="text-[11px] font-normal" style={{ color: ui.tm }}>soru</span>
                  </div>
                  <div className="text-[11px]" style={{ color: ui.ts }}>
                    {st.duration_min_today} dk {st.questions_today > 0 ? `· %${st.accuracy_pct}` : ''}
                  </div>
                </div>

                <ChevronRight size={16} style={{ color: ui.tm }} />
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
