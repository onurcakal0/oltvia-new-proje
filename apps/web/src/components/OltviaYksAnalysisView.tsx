"use client";
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Loader2,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { connectProgressSocket } from '@/lib/progressApi';
import {
  addMyYksTrial,
  addStudentYksTrial,
  fetchMyYksAnalytics,
  fetchStudentYksAnalytics,
  updateMyYksTargets,
  updateStudentYksTargets,
  type StudentYksAnalytics,
} from '@/lib/yksApi';
import type { ProgressPanelUi } from './OltviaDailyProgressPanel';

const TYT_FORM_SECTIONS = [
  { code: 'turkce', label: 'Türkçe', max: 40 },
  { code: 'sosyal', label: 'Sosyal Bilimler', max: 20 },
  { code: 'matematik', label: 'Temel Matematik', max: 40 },
  { code: 'fen', label: 'Fen Bilimleri', max: 20 },
];

const AYT_FORM_SECTIONS = [
  { code: 'matematik', label: 'AYT Matematik', max: 40 },
  { code: 'fizik', label: 'Fizik', max: 14 },
  { code: 'kimya', label: 'Kimya', max: 13 },
  { code: 'biyoloji', label: 'Biyoloji', max: 13 },
];

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

function buildSmoothPath(pts: { x: number; y: number }[]) {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const mx = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${mx} ${p0.y.toFixed(1)}, ${mx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

function fmtNet(v: number | null | undefined): string {
  if (v === null || v === undefined) return '—';
  return v.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtDate(iso: string): string {
  const dt = new Date(`${iso}T00:00:00`);
  return dt.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
}

export default function OltviaYksAnalysisView({
  ui,
  mode,
  studentId,
}: {
  ui: ProgressPanelUi;
  mode: 'student' | 'teacher' | 'parent' | 'admin';
  studentId?: string;
}) {
  const [data, setData] = useState<StudentYksAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wsStatus, setWsStatus] = useState<'connecting' | 'live' | 'offline'>('connecting');
  const [liveFlash, setLiveFlash] = useState<string | null>(null);

  // Grafik & sekme kontrolleri
  const [chartMode, setChartMode] = useState<'both' | 'tyt' | 'ayt'>('both');
  const [sectionTab, setSectionTab] = useState<'tyt' | 'ayt'>('tyt');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  // Canlı Net Simülatörü (What-If)
  const [simTytAdd, setSimTytAdd] = useState(0);
  const [simAytAdd, setSimAytAdd] = useState(0);

  // Hedef düzenleme
  const [showTargetForm, setShowTargetForm] = useState(false);
  const [targetMajor, setTargetMajor] = useState('');
  const [tytTargetInput, setTytTargetInput] = useState('100');
  const [aytTargetInput, setAytTargetInput] = useState('65');
  const [savingTargets, setSavingTargets] = useState(false);

  // Yeni Deneme Girme
  const [showExamForm, setShowExamForm] = useState(false);
  const [examType, setExamType] = useState<'TYT' | 'AYT'>('TYT');
  const [examName, setExamName] = useState('');
  const [examPublisher, setExamPublisher] = useState('OLTVIA Yayınları');
  const [sectionInputs, setSectionInputs] = useState<Record<string, { c: string; w: string }>>({
    turkce: { c: '32', w: '4' },
    sosyal: { c: '15', w: '2' },
    matematik: { c: '30', w: '4' },
    fen: { c: '14', w: '2' },
    fizik: { c: '10', w: '2' },
    kimya: { c: '10', w: '1' },
    biyoloji: { c: '10', w: '1' },
  });
  const [savingExam, setSavingExam] = useState(false);

  const loadAnalytics = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const res =
          mode === 'student'
            ? await fetchMyYksAnalytics()
            : studentId
            ? await fetchStudentYksAnalytics(studentId)
            : null;
        if (res) {
          setData(res);
          setTargetMajor(res.targets.target_major);
          setTytTargetInput(String(res.targets.tyt_target));
          setAytTargetInput(String(res.targets.ayt_target));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'YKS analiz verileri alınamadı.');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [mode, studentId],
  );

  useEffect(() => {
    void loadAnalytics(false);
  }, [loadAnalytics]);

  useEffect(() => {
    if (mode !== 'student' && !studentId) return;
    const disconnect = connectProgressSocket({
      scope: 'student',
      studentId: mode === 'student' ? undefined : studentId,
      onStatus: setWsStatus,
      onEvent: (ev) => {
        if (ev.type === 'connected') return;
        if (ev.type.startsWith('yks_')) {
          setLiveFlash(ev.type === 'yks_exam_added' ? 'Yeni deneme eklendi · Grafikler güncellendi' : 'YKS hedefleri güncellendi');
          window.setTimeout(() => setLiveFlash(null), 2800);
          void loadAnalytics(true);
        }
      },
    });
    return disconnect;
  }, [mode, studentId, loadAnalytics]);

  const handleSaveTargets = async (e: React.FormEvent) => {
    e.preventDefault();
    const tytT = Math.min(120, Math.max(10, Number(tytTargetInput) || 100));
    const aytT = Math.min(80, Math.max(5, Number(aytTargetInput) || 65));
    setSavingTargets(true);
    try {
      const updated =
        mode === 'student'
          ? await updateMyYksTargets({ target_major: targetMajor, tyt_target: tytT, ayt_target: aytT })
          : studentId
          ? await updateStudentYksTargets(studentId, { target_major: targetMajor, tyt_target: tytT, ayt_target: aytT })
          : null;
      if (updated) setData(updated);
      setShowTargetForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Hedef güncellenemedi.');
    } finally {
      setSavingTargets(false);
    }
  };

  const handleAddExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examName.trim()) return;
    const list = examType === 'TYT' ? TYT_FORM_SECTIONS : AYT_FORM_SECTIONS;
    const sections = list.map((s) => {
      const inp = sectionInputs[s.code] || { c: '0', w: '0' };
      const c = Math.min(s.max, Math.max(0, parseInt(inp.c || '0', 10) || 0));
      const w = Math.min(s.max - c, Math.max(0, parseInt(inp.w || '0', 10) || 0));
      return { section_code: s.code, correct_count: c, wrong_count: w };
    });
    setSavingExam(true);
    try {
      const payload = {
        exam_type: examType,
        name: examName.trim(),
        publisher: examPublisher.trim() || undefined,
        sections,
      };
      const updated =
        mode === 'student'
          ? await addMyYksTrial(payload)
          : studentId
          ? await addStudentYksTrial(studentId, payload)
          : null;
      if (updated) setData(updated);
      setExamName('');
      setShowExamForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Deneme kaydedilemedi.');
    } finally {
      setSavingExam(false);
    }
  };

  // Grafik geometrisi
  const chartData = useMemo(() => {
    const tyt = data?.tyt_series ?? [];
    const ayt = data?.ayt_series ?? [];
    const count = Math.max(tyt.length, ayt.length);
    const points = Array.from({ length: count }, (_, i) => ({
      idx: i,
      label: `Deneme ${i + 1}`,
      tyt: tyt[i] ?? null,
      ayt: ayt[i] ?? null,
    }));

    const vals: number[] = [];
    if (chartMode !== 'ayt') {
      vals.push(...tyt.map((x) => x.total_net));
      if (data?.targets.tyt_target) vals.push(data.targets.tyt_target);
    }
    if (chartMode !== 'tyt') {
      vals.push(...ayt.map((x) => x.total_net));
      if (data?.targets.ayt_target) vals.push(data.targets.ayt_target);
    }

    const minV = vals.length ? Math.max(0, Math.floor((Math.min(...vals) - 8) / 10) * 10) : 0;
    const maxV = vals.length ? Math.min(120, Math.ceil((Math.max(...vals) + 6) / 10) * 10) : 120;
    return { points, minV, maxV };
  }, [data, chartMode]);

  const inputStyle: React.CSSProperties = {
    color: ui.tp,
    background: ui.isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.75)',
    border: `1px solid ${ui.line}`,
  };

  const formLiveNet = useMemo(() => {
    const list = examType === 'TYT' ? TYT_FORM_SECTIONS : AYT_FORM_SECTIONS;
    return list.reduce((acc, s) => {
      const inp = sectionInputs[s.code] || { c: '0', w: '0' };
      const c = Math.min(s.max, Math.max(0, parseInt(inp.c || '0', 10) || 0));
      const w = Math.min(s.max - c, Math.max(0, parseInt(inp.w || '0', 10) || 0));
      return acc + (c - w / 4);
    }, 0);
  }, [examType, sectionInputs]);

  if (loading && !data) {
    return (
      <div className="liquid-glass rounded-[28px] p-12 flex flex-col items-center justify-center gap-3" style={ui.glass}>
        <Loader2 size={24} className="animate-spin" style={{ color: 'var(--c-steel)' }} />
        <p className="text-[13px] font-medium" style={{ color: ui.ts }}>
          YKS not ve hedef analizleri hesaplanıyor...
        </p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="liquid-glass rounded-[28px] p-10 text-center space-y-3" style={ui.glass}>
        <p className="text-[15px] font-bold" style={{ color: ui.tp }}>YKS analizi yüklenemedi</p>
        <p className="text-[12.5px]" style={{ color: ui.ts }}>{error}</p>
        <button
          type="button"
          onClick={() => void loadAnalytics(false)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[12.5px] font-semibold text-white cursor-pointer"
          style={{ background: 'var(--c-action)' }}
        >
          <RefreshCw size={14} /> Tekrar Dene
        </button>
      </div>
    );
  }

  if (!data) return null;

  const canEdit = mode === 'student' || mode === 'teacher' || mode === 'admin';
  const W = 720;
  const H = 220;
  const padL = 34;
  const padR = 18;
  const padT = 16;
  const padB = 26;
  const baseY = H - padB;
  const mapX = (i: number) =>
    padL + (chartData.points.length > 1 ? (i / (chartData.points.length - 1)) * (W - padL - padR) : (W - padL - padR) / 2);
  const mapY = (v: number) =>
    padT + ((chartData.maxV - v) / Math.max(1, chartData.maxV - chartData.minV)) * (baseY - padT);

  const tytPts = chartData.points.flatMap((p, i) => (p.tyt ? [{ x: mapX(i), y: mapY(p.tyt.total_net) }] : []));
  const aytPts = chartData.points.flatMap((p, i) => (p.ayt ? [{ x: mapX(i), y: mapY(p.ayt.total_net) }] : []));
  const tytPath = buildSmoothPath(tytPts);
  const aytPath = buildSmoothPath(aytPts);
  const tytArea = tytPts.length ? `${tytPath} L ${tytPts[tytPts.length - 1].x.toFixed(1)} ${baseY} L ${tytPts[0].x.toFixed(1)} ${baseY} Z` : '';

  const tytColor = ui.isDark ? '#F4F1DE' : '#0D1B2A';
  const aytColor = ui.isDark ? 'var(--c-steel-soft)' : 'var(--c-steel)';

  const simTytNet = Math.min(120, (data.summary.tyt.last ?? 0) + simTytAdd);
  const simAytNet = Math.min(80, (data.summary.ayt.last ?? 0) + simAytAdd);
  const simScore = Math.min(500, 100 + simTytNet * 1.32 + simAytNet * 3.02);
  const activeSections = sectionTab === 'tyt' ? data.sections.tyt : data.sections.ayt;
  const allExamsSorted = [...data.tyt_series, ...data.ayt_series].sort((a, b) => b.exam_date.localeCompare(a.exam_date));

  return (
    <div className="space-y-5 pb-6">
      {/* ── Üst Başlık & Canlı Senkron Kontrolleri ── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-[26px] sm:text-[30px] font-black tracking-[-0.02em]" style={{ color: ui.tp }}>
              {mode === 'student' ? 'YKS Not Analizi' : `${data.student.full_name} · YKS Analizi`}
            </h2>
            <span
              className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
              style={{
                color: 'var(--steel-ink)',
                background: 'color-mix(in srgb, var(--c-steel) 14%, transparent)',
                border: '1px solid color-mix(in srgb, var(--c-steel) 28%, transparent)',
              }}
            >
              {data.student.branch_name}
            </span>
          </div>
          <p className="text-[13px] mt-0.5" style={{ color: ui.ts }}>
            Hedef ve net analiz grafikleri sisteme girilen sınavlarla otomatik güncellenir.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
            <span>{liveFlash || (wsStatus === 'live' ? 'Otomatik Canlı Senkron' : 'Bağlanıyor...')}</span>
          </div>

          {canEdit && (
            <>
              <button
                type="button"
                onClick={() => { setShowTargetForm(false); setShowExamForm((v) => !v); }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[12.5px] font-semibold text-white cursor-pointer active:scale-[0.98]"
                style={{ background: 'var(--c-action)' }}
              >
                <Plus size={15} /> Deneme Gir
              </button>
              <button
                type="button"
                onClick={() => { setShowExamForm(false); setShowTargetForm((v) => !v); }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[12px] font-semibold cursor-pointer liquid-glass"
                style={{ ...ui.glass, color: ui.tp }}
              >
                <SlidersHorizontal size={13.5} /> Hedefleri Düzenle
              </button>
            </>
          )}
        </div>
      </div>

      {/* ── Hedef Düzenleme Formu ── */}
      <AnimatePresence>
        {canEdit && showTargetForm && (
          <motion.form
            onSubmit={handleSaveTargets}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: EASE }}
            className="liquid-glass rounded-[24px] p-5 flex flex-wrap items-end gap-4"
            style={ui.glass}
          >
            <div className="flex-[1.5] min-w-[200px]">
              <label className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: ui.tm }}>
                Hedef Bölüm / Üniversite
              </label>
              <input
                type="text"
                value={targetMajor}
                onChange={(e) => setTargetMajor(e.target.value)}
                placeholder="Örn: İTÜ · Bilgisayar Mühendisliği"
                className="w-full px-3.5 py-2 rounded-xl text-[13px] outline-none"
                style={inputStyle}
              />
            </div>
            <div className="flex-1 min-w-[130px]">
              <label className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: ui.tm }}>
                TYT Hedef Net (max 120)
              </label>
              <input
                type="number"
                step="0.5"
                min={10}
                max={120}
                value={tytTargetInput}
                onChange={(e) => setTytTargetInput(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl text-[13px] font-bold tabular-nums outline-none"
                style={inputStyle}
              />
            </div>
            <div className="flex-1 min-w-[130px]">
              <label className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: ui.tm }}>
                AYT Hedef Net (max 80)
              </label>
              <input
                type="number"
                step="0.5"
                min={5}
                max={80}
                value={aytTargetInput}
                onChange={(e) => setAytTargetInput(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl text-[13px] font-bold tabular-nums outline-none"
                style={inputStyle}
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowTargetForm(false)}
                className="px-4 py-2 rounded-xl text-[12.5px] font-semibold cursor-pointer"
                style={{ color: ui.ts, background: ui.soft }}
              >
                İptal
              </button>
              <button
                type="submit"
                disabled={savingTargets}
                className="px-4 py-2 rounded-xl text-[12.5px] font-semibold text-white cursor-pointer disabled:opacity-50"
                style={{ background: 'var(--c-action)' }}
              >
                {savingTargets ? 'Kaydediliyor...' : 'Hedefi Kaydet'}
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* ── Yeni TYT / AYT Deneme Giriş Formu ── */}
      <AnimatePresence>
        {canEdit && showExamForm && (
          <motion.form
            onSubmit={handleAddExam}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: EASE }}
            className="liquid-glass rounded-[26px] p-5 sm:p-6 space-y-4"
            style={ui.glass}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-[15px] font-bold" style={{ color: ui.tp }}>
                  Yeni Deneme Sonucu Gir (ÖSYM 4 Yanlış 1 Doğru)
                </h3>
                <p className="text-[11.5px]" style={{ color: ui.tm }}>
                  Kaydettiğin anda YKS grafikleri, ana sayfa özeti, öğretmen ve veli ekranları otomatik güncellenir.
                </p>
              </div>
              <div className="inline-flex p-1 rounded-full" style={{ background: ui.soft, border: `1px solid ${ui.line}` }}>
                {(['TYT', 'AYT'] as const).map((et) => (
                  <button
                    key={et}
                    type="button"
                    onClick={() => setExamType(et)}
                    className="px-4 py-1 rounded-full text-[12px] font-bold cursor-pointer"
                    style={examType === et ? { background: 'var(--c-action)', color: '#FFFFFF' } : { color: ui.ts }}
                  >
                    {et}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1" style={{ color: ui.tm }}>
                  Deneme Adı
                </label>
                <input
                  type="text"
                  required
                  placeholder={examType === 'TYT' ? 'Örn: TYT Deneme 7' : 'Örn: AYT Deneme 5'}
                  value={examName}
                  onChange={(e) => setExamName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl text-[13px] outline-none"
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1" style={{ color: ui.tm }}>
                  Yayın / Kurum
                </label>
                <input
                  type="text"
                  value={examPublisher}
                  onChange={(e) => setExamPublisher(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl text-[13px] outline-none"
                  style={inputStyle}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {(examType === 'TYT' ? TYT_FORM_SECTIONS : AYT_FORM_SECTIONS).map((sec) => {
                const inp = sectionInputs[sec.code] || { c: '0', w: '0' };
                const c = Math.min(sec.max, Math.max(0, parseInt(inp.c || '0', 10) || 0));
                const w = Math.min(sec.max - c, Math.max(0, parseInt(inp.w || '0', 10) || 0));
                const net = (c - w / 4).toFixed(2);
                return (
                  <div key={sec.code} className="rounded-2xl p-3 space-y-2" style={{ background: ui.soft, border: `1px solid ${ui.line}` }}>
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-bold" style={{ color: ui.tp }}>{sec.label}</span>
                      <span className="font-bold tabular-nums" style={{ color: 'var(--sage-ink)' }}>{net} net</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="block text-[10px] mb-0.5" style={{ color: ui.tm }}>Doğru (/{sec.max})</span>
                        <input
                          type="number"
                          min={0}
                          max={sec.max}
                          value={inp.c}
                          onChange={(e) =>
                            setSectionInputs((prev) => ({
                              ...prev,
                              [sec.code]: { ...inp, c: e.target.value },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg text-[12.5px] font-bold tabular-nums outline-none"
                          style={inputStyle}
                        />
                      </div>
                      <div>
                        <span className="block text-[10px] mb-0.5" style={{ color: ui.tm }}>Yanlış</span>
                        <input
                          type="number"
                          min={0}
                          max={sec.max}
                          value={inp.w}
                          onChange={(e) =>
                            setSectionInputs((prev) => ({
                              ...prev,
                              [sec.code]: { ...inp, w: e.target.value },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg text-[12.5px] font-bold tabular-nums outline-none"
                          style={inputStyle}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="text-[13px] font-semibold tabular-nums" style={{ color: ui.ts }}>
                Hesaplanan Toplam {examType} Neti:{' '}
                <strong className="text-[16px]" style={{ color: 'var(--sand-ink)' }}>
                  {formLiveNet.toFixed(2)}
                </strong>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowExamForm(false)}
                  className="px-4 py-2 rounded-xl text-[12.5px] font-semibold cursor-pointer"
                  style={{ color: ui.ts, background: ui.soft }}
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  disabled={savingExam}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-[12.5px] font-semibold text-white cursor-pointer disabled:opacity-50"
                  style={{ background: 'var(--c-action)' }}
                >
                  {savingExam ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                  Sınavı Kaydet &amp; Grafikleri Güncelle
                </button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* ── 4 Executive KPI Kartı ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Son TYT */}
        <div className="liquid-glass rounded-[24px] p-5 flex flex-col justify-between" style={ui.glass}>
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: ui.tm }}>
            <span>SON TYT NETİ</span>
            <Target size={14} style={{ color: 'var(--c-sand)' }} />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-[30px] font-black leading-none tabular-nums" style={{ color: ui.tp }}>
              {fmtNet(data.summary.tyt.last)}
            </span>
            <span className="text-[12px] font-medium tabular-nums" style={{ color: ui.tm }}>
              / {data.targets.tyt_target}
            </span>
          </div>
          <div className="mt-3 space-y-1.5">
            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: ui.soft }}>
              <div className="h-full rounded-full" style={{ width: `${data.summary.tyt.progress_pct}%`, background: 'var(--c-sand)' }} />
            </div>
            <div className="flex justify-between text-[11px] tabular-nums">
              <span style={{ color: (data.summary.tyt.delta ?? 0) >= 0 ? 'var(--sage-ink)' : 'var(--clay-ink)', fontWeight: 600 }}>
                {data.summary.tyt.delta !== null ? `${data.summary.tyt.delta >= 0 ? '+' : ''}${data.summary.tyt.delta.toFixed(2)} önceki` : 'İlk ölçüm'}
              </span>
              <span style={{ color: ui.tm }}>Kalan: {data.summary.tyt.gap.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Son AYT */}
        <div className="liquid-glass rounded-[24px] p-5 flex flex-col justify-between" style={ui.glass}>
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: ui.tm }}>
            <span>SON AYT NETİ</span>
            <BarChart3 size={14} style={{ color: 'var(--c-steel)' }} />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-[30px] font-black leading-none tabular-nums" style={{ color: ui.tp }}>
              {fmtNet(data.summary.ayt.last)}
            </span>
            <span className="text-[12px] font-medium tabular-nums" style={{ color: ui.tm }}>
              / {data.targets.ayt_target}
            </span>
          </div>
          <div className="mt-3 space-y-1.5">
            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: ui.soft }}>
              <div className="h-full rounded-full" style={{ width: `${data.summary.ayt.progress_pct}%`, background: 'var(--c-steel)' }} />
            </div>
            <div className="flex justify-between text-[11px] tabular-nums">
              <span style={{ color: (data.summary.ayt.delta ?? 0) >= 0 ? 'var(--sage-ink)' : 'var(--clay-ink)', fontWeight: 600 }}>
                {data.summary.ayt.delta !== null ? `${data.summary.ayt.delta >= 0 ? '+' : ''}${data.summary.ayt.delta.toFixed(2)} önceki` : 'İlk ölçüm'}
              </span>
              <span style={{ color: ui.tm }}>Kalan: {data.summary.ayt.gap.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Tahmini YKS Puanı & Sıralama */}
        <div className="liquid-glass rounded-[24px] p-5 flex flex-col justify-between" style={ui.glass}>
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: ui.tm }}>
            <span>TAHMİNİ YKS PUANI</span>
            <Award size={14} style={{ color: 'var(--c-sage)' }} />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-[30px] font-black leading-none tabular-nums" style={{ color: 'var(--sage-ink)' }}>
              {data.summary.estimated_ayt_score.toFixed(1)}
            </span>
            <span className="text-[12px] font-medium" style={{ color: ui.tm }}>
              / 500
            </span>
          </div>
          <div className="mt-3 text-[11.5px] tabular-nums" style={{ color: ui.ts }}>
            Tahmini Sıralama: <strong style={{ color: ui.tp }}>~{data.summary.estimated_rank.toLocaleString('tr-TR')}.</strong>
          </div>
        </div>

        {/* Hedef Bölüm & Toplam Deneme */}
        <div className="liquid-glass rounded-[24px] p-5 flex flex-col justify-between" style={ui.glass}>
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: ui.tm }}>
            <span>HEDEF &amp; DENEMELER</span>
            <Sparkles size={14} style={{ color: 'var(--c-ochre)' }} />
          </div>
          <div className="mt-2.5 text-[16px] font-bold leading-snug truncate" style={{ color: ui.tp }}>
            {data.targets.target_major}
          </div>
          <div className="mt-3 text-[11.5px] tabular-nums" style={{ color: ui.ts }}>
            Toplam <strong style={{ color: ui.tp }}>{data.summary.total_trials}</strong> deneme ({data.tyt_series.length} TYT · {data.ayt_series.length} AYT)
          </div>
        </div>
      </div>

      {/* ── Ana Grafik + Net Simülatörü (2 Sütun) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_0.85fr] gap-5 items-stretch">
        {/* Sol: TYT & AYT Hedef-Net Grafiği */}
        <div className="liquid-glass rounded-[28px] p-5 sm:p-6 flex flex-col justify-between" style={ui.glass}>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div>
              <h3 className="text-[15px] font-bold" style={{ color: ui.tp }}>
                TYT · AYT Net &amp; Hedef Gelişim Grafiği
              </h3>
              <p className="text-[12px]" style={{ color: ui.tm }}>
                {hoveredIdx !== null && chartData.points[hoveredIdx]
                  ? `${chartData.points[hoveredIdx].label} · ${
                      chartData.points[hoveredIdx].tyt ? `TYT ${fmtNet(chartData.points[hoveredIdx].tyt?.total_net)}` : ''
                    } ${chartData.points[hoveredIdx].ayt ? `· AYT ${fmtNet(chartData.points[hoveredIdx].ayt?.total_net)}` : ''}`
                  : 'Kesikli şampanya çizgileri kişisel TYT ve AYT hedeflerini gösterir'}
              </p>
            </div>
            <div className="inline-flex p-1 rounded-full" style={{ background: ui.soft, border: `1px solid ${ui.line}` }}>
              {(
                [
                  { id: 'both', label: 'Birleşik' },
                  { id: 'tyt', label: 'TYT' },
                  { id: 'ayt', label: 'AYT' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setChartMode(m.id)}
                  className="px-3 py-1 rounded-full text-[11.5px] font-semibold cursor-pointer"
                  style={chartMode === m.id ? { background: 'var(--c-action)', color: '#FFFFFF' } : { color: ui.ts }}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative mt-2" onMouseLeave={() => setHoveredIdx(null)}>
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[220px] overflow-visible">
              <defs>
                <linearGradient id="yksAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={tytColor} stopOpacity={ui.isDark ? '0.13' : '0.12'} />
                  <stop offset="100%" stopColor={tytColor} stopOpacity="0" />
                </linearGradient>
              </defs>

              {[0, 0.33, 0.66, 1].map((r, idx) => {
                const v = Math.round(chartData.minV + (chartData.maxV - chartData.minV) * r);
                const y = mapY(v);
                return (
                  <g key={idx}>
                    <line x1={padL} y1={y} x2={W - padR} y2={y} stroke={ui.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(13,27,42,0.07)'} strokeDasharray="2 5" />
                    <text x={padL - 8} y={y + 3.5} textAnchor="end" fontSize="10.5" fill={ui.tm} data-numeral="true">
                      {v}
                    </text>
                  </g>
                );
              })}

              {chartMode !== 'ayt' && (
                <line
                  x1={padL}
                  y1={mapY(data.targets.tyt_target)}
                  x2={W - padR}
                  y2={mapY(data.targets.tyt_target)}
                  stroke="var(--c-sand)"
                  strokeWidth="1.5"
                  strokeDasharray="5 5"
                  opacity="0.78"
                />
              )}
              {chartMode !== 'tyt' && (
                <line
                  x1={padL}
                  y1={mapY(data.targets.ayt_target)}
                  x2={W - padR}
                  y2={mapY(data.targets.ayt_target)}
                  stroke="var(--c-sand)"
                  strokeWidth="1.2"
                  strokeDasharray="3 5"
                  opacity="0.52"
                />
              )}

              {chartMode !== 'ayt' && tytPath && (
                <>
                  <path d={tytArea} fill="url(#yksAreaGrad)" />
                  <path d={tytPath} fill="none" stroke={tytColor} strokeWidth={ui.isDark ? '2.4' : '2.7'} strokeLinecap="round" />
                </>
              )}
              {chartMode !== 'tyt' && aytPath && (
                <path d={aytPath} fill="none" stroke={aytColor} strokeWidth={ui.isDark ? '2.2' : '2.5'} strokeLinecap="round" />
              )}

              {chartData.points.map((pt, i) => {
                const x = mapX(i);
                const focused = hoveredIdx === i;
                return (
                  <g key={pt.label} className="cursor-pointer" onMouseEnter={() => setHoveredIdx(i)}>
                    <rect x={x - 32} y={padT} width={64} height={baseY - padT + 18} fill="transparent" />
                    {chartMode !== 'ayt' && pt.tyt && (
                      <circle cx={x} cy={mapY(pt.tyt.total_net)} r={focused ? 5 : 3.5} fill={ui.isDark ? '#0D1B2A' : '#FFFFFF'} stroke={tytColor} strokeWidth="2" />
                    )}
                    {chartMode !== 'tyt' && pt.ayt && (
                      <circle cx={x} cy={mapY(pt.ayt.total_net)} r={focused ? 4.5 : 3} fill={ui.isDark ? '#0D1B2A' : '#FFFFFF'} stroke={aytColor} strokeWidth="2" />
                    )}
                    <text x={x} y={H - 4} textAnchor="middle" fontSize="10.5" fill={focused ? ui.tp : ui.tm} fontWeight={focused ? '700' : '500'}>
                      D{i + 1}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Sağ: Canlı Net Simülatörü */}
        <div className="liquid-glass rounded-[28px] p-5 sm:p-6 flex flex-col justify-between space-y-4" style={ui.glass}>
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold" style={{ color: ui.tp }}>
                Hedef &amp; Net Simülatörü
              </h3>
              <Sparkles size={15} style={{ color: 'var(--c-sand)' }} />
            </div>
            <p className="text-[12px] mt-0.5" style={{ color: ui.tm }}>
              Önümüzdeki denemelerde net artışının puanına etkisini anlık gör.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-[12px] mb-1.5 tabular-nums">
                <span style={{ color: ui.ts }}>TYT Artış Simülasyonu</span>
                <span className="font-bold" style={{ color: 'var(--sand-ink)' }}>
                  +{simTytAdd} net → {simTytNet.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={20}
                step={0.5}
                value={simTytAdd}
                onChange={(e) => setSimTytAdd(Number(e.target.value))}
                className="w-full accent-[#7DA3C9] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-[12px] mb-1.5 tabular-nums">
                <span style={{ color: ui.ts }}>AYT Artış Simülasyonu</span>
                <span className="font-bold" style={{ color: 'var(--steel-ink)' }}>
                  +{simAytAdd} net → {simAytNet.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={15}
                step={0.5}
                value={simAytAdd}
                onChange={(e) => setSimAytAdd(Number(e.target.value))}
                className="w-full accent-[#DEC292] cursor-pointer"
              />
            </div>
          </div>

          <div
            className="rounded-2xl p-4 space-y-1.5"
            style={{
              background: 'color-mix(in srgb, var(--c-sage) 12%, transparent)',
              border: '1px solid color-mix(in srgb, var(--c-sage) 28%, transparent)',
            }}
          >
            <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--sage-ink)' }}>
              Simüle Edilen YKS Puanı
            </div>
            <div className="flex items-baseline justify-between tabular-nums">
              <span className="text-[28px] font-black leading-none" style={{ color: ui.tp }}>
                {simScore.toFixed(1)}
              </span>
              <span className="text-[12px] font-bold" style={{ color: 'var(--sage-ink)' }}>
                +{(simScore - data.summary.estimated_ayt_score).toFixed(1)} puan
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Alt 2 Sütun: Ders Bazlı Analiz + Öncelikli Konu Açıkları ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Sol: Ders Bazlı Net & Sınıf Ortalaması */}
        <div className="liquid-glass rounded-[28px] p-5 sm:p-6 space-y-4" style={ui.glass}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen size={15} style={{ color: 'var(--c-steel)' }} />
              <h3 className="text-[15px] font-bold" style={{ color: ui.tp }}>
                Ders Bazlı Net Analizi
              </h3>
            </div>
            <div className="inline-flex p-0.5 rounded-full" style={{ background: ui.soft, border: `1px solid ${ui.line}` }}>
              {(['tyt', 'ayt'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSectionTab(t)}
                  className="px-3 py-1 rounded-full text-[11px] font-bold uppercase cursor-pointer"
                  style={sectionTab === t ? { background: 'var(--c-action)', color: '#FFFFFF' } : { color: ui.ts }}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {activeSections.length === 0 ? (
            <p className="text-[12.5px] py-4" style={{ color: ui.tm }}>
              Bu sınav türü için henüz ders bazlı sonuç girilmemiş.
            </p>
          ) : (
            <div className="space-y-3">
              {activeSections.map((sec) => (
                <div key={sec.section_code} className="rounded-2xl p-3.5 space-y-2" style={{ background: ui.soft, border: `1px solid ${ui.line}` }}>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[13.5px] font-bold" style={{ color: ui.tp }}>{sec.section_name}</span>
                      <span className="text-[11px] ml-2 tabular-nums" style={{ color: ui.tm }}>
                        {sec.latest_correct}D · {sec.latest_wrong}Y · {sec.latest_blank}B
                      </span>
                    </div>
                    <div className="flex items-center gap-2 tabular-nums">
                      {sec.delta !== null && (
                        <span
                          className="inline-flex items-center gap-0.5 text-[11px] font-bold"
                          style={{ color: sec.delta >= 0 ? 'var(--sage-ink)' : 'var(--clay-ink)' }}
                        >
                          {sec.delta >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                          {sec.delta >= 0 ? '+' : ''}{sec.delta.toFixed(2)}
                        </span>
                      )}
                      <span className="text-[14px] font-black" style={{ color: ui.tp }}>
                        {sec.latest_net.toFixed(2)} <span className="text-[11px] font-normal" style={{ color: ui.tm }}>/ {sec.total_questions}</span>
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: ui.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(13,27,42,0.08)' }}>
                    <div className="h-full rounded-full" style={{ width: `${sec.pct}%`, background: sec.pct >= 75 ? 'var(--c-sage)' : 'var(--c-steel)' }} />
                  </div>
                  <div className="flex justify-between text-[11px] tabular-nums" style={{ color: ui.tm }}>
                    <span>Genel Ort: {sec.avg_net.toFixed(2)} net</span>
                    {sec.class_avg_net !== null && <span>Sınıf Ort: {sec.class_avg_net.toFixed(2)} net</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sağ: Öncelikli Konu Açıkları + Deneme Geçmişi */}
        <div className="space-y-5">
          <div className="liquid-glass rounded-[28px] p-5 sm:p-6 space-y-3.5" style={ui.glass}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle size={15} style={{ color: 'var(--c-clay)' }} />
                <h3 className="text-[15px] font-bold" style={{ color: ui.tp }}>
                  En Çok Net Kaybedilen Konular
                </h3>
              </div>
              <span className="text-[11px]" style={{ color: ui.tm }}>Otomatik kazanım analizi</span>
            </div>

            {data.weak_topics.length === 0 ? (
              <p className="text-[12.5px]" style={{ color: ui.tm }}>
                Kayıtlı konu bazlı yanlış verisi bulunmuyor.
              </p>
            ) : (
              <div className="space-y-2">
                {data.weak_topics.slice(0, 5).map((wt) => (
                  <div
                    key={`${wt.subject}-${wt.topic}`}
                    className="rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3"
                    style={{
                      background: 'color-mix(in srgb, var(--c-clay) 10%, transparent)',
                      border: '1px solid color-mix(in srgb, var(--c-clay) 24%, transparent)',
                    }}
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-bold truncate" style={{ color: ui.tp }}>{wt.topic}</div>
                      <div className="text-[11px]" style={{ color: ui.ts }}>{wt.subject} · {wt.exam_count} denemede</div>
                    </div>
                    <div className="text-right text-[12px] font-bold tabular-nums shrink-0" style={{ color: 'var(--clay-ink)' }}>
                      {wt.wrong_total}Y · {wt.blank_total}B
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="liquid-glass rounded-[28px] p-5 sm:p-6 space-y-3" style={ui.glass}>
            <h3 className="text-[15px] font-bold" style={{ color: ui.tp }}>
              Sisteme Girilen Son Denemeler
            </h3>
            <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
              {allExamsSorted.map((ex) => (
                <div
                  key={ex.result_id}
                  className="rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3 text-[12.5px]"
                  style={{ background: ui.soft, border: `1px solid ${ui.line}` }}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="px-2 py-0.5 rounded-md text-[10px] font-bold"
                        style={{
                          color: ex.exam_type === 'TYT' ? 'var(--sand-ink)' : 'var(--steel-ink)',
                          background: ex.exam_type === 'TYT' ? 'color-mix(in srgb, var(--c-sand) 16%, transparent)' : 'color-mix(in srgb, var(--c-steel) 16%, transparent)',
                        }}
                      >
                        {ex.exam_type}
                      </span>
                      <span className="font-semibold truncate" style={{ color: ui.tp }}>{ex.name}</span>
                    </div>
                    <div className="text-[11px] mt-0.5" style={{ color: ui.tm }}>
                      {ex.publisher} · {fmtDate(ex.exam_date)}
                    </div>
                  </div>
                  <div className="text-right tabular-nums shrink-0">
                    <div className="font-black" style={{ color: ui.tp }}>{ex.total_net.toFixed(2)} net</div>
                    {ex.rank_class && (
                      <div className="text-[10.5px]" style={{ color: 'var(--sage-ink)' }}>
                        Sınıf {ex.rank_class}/{ex.rank_class_total}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
