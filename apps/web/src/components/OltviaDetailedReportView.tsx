"use client";
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Award,
  BookOpen,
  CheckCircle2,
  Flame,
  Loader2,
  Printer,
  RefreshCw,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { connectProgressSocket } from '@/lib/progressApi';
import { openTool, type AssistantContext } from '@/lib/panelTools';
import {
  fetchMyDetailedReport,
  fetchStudentDetailedReport,
  type AiRecommendationItem,
  type MasteryLevel,
  type StudentDetailedReport,
} from '@/lib/reportsApi';
import type { ProgressPanelUi } from './OltviaDailyProgressPanel';

const LEVEL_STYLE: Record<MasteryLevel, { tone: string; ink: string }> = {
  strong: { tone: 'var(--c-sage)', ink: 'var(--sage-ink)' },
  developing: { tone: 'var(--c-steel)', ink: 'var(--steel-ink)' },
  moderate: { tone: 'var(--c-ochre)', ink: 'var(--ochre-ink)' },
  critical: { tone: 'var(--c-clay)', ink: 'var(--clay-ink)' },
};

const REC_STYLE: Record<AiRecommendationItem['priority'], { tone: string; ink: string }> = {
  critical: { tone: 'var(--c-clay)', ink: 'var(--clay-ink)' },
  high: { tone: 'var(--c-ochre)', ink: 'var(--ochre-ink)' },
  medium: { tone: 'var(--c-steel)', ink: 'var(--steel-ink)' },
  positive: { tone: 'var(--c-sage)', ink: 'var(--sage-ink)' },
};

function goTab(tab: string) {
  window.dispatchEvent(new CustomEvent('oltvia_switch_tab', { detail: { tab } }));
}

function buildTopicAiContext(rec: AiRecommendationItem, studentName: string): AssistantContext {
  const topic = rec.topic || rec.title;
  const subject = rec.subject || 'YKS';
  return {
    id: `report-${rec.id}`,
    title: `${subject} · ${topic}`,
    meta: `${studentName} · Detaylı Rapor OLTVAI Odak Planı`,
    opening: `${rec.rationale}\n\nHazırsan bu konuda en sık yapılan 1. hata tipinden başlayalım: Bu konudaki sorularda genelde işlem hatası mı, yoksa formül/yorum kurma aşamasında mı takılıyorsun?`,
    prompts: [
      {
        label: 'Konunun 3 kritik püf noktası',
        reply: `${topic} için en hızlı net kazandıran 3 nokta:\n1. Soruyu okumadan önce istenen değişkeni tek satırda yaz.\n2. Ara adımları zihinden değil, kısa şema ile kur.\n3. Her 5 sorudan sonra yanlış nedenini (bilgi / dikkat / süre) işaretle. İlk örnek soruyu birlikte çözelim mi?`,
      },
      {
        label: '25 dakikalık mikro çalışma planı',
        reply: `25 dakikalık odak planı:\n• 0–7 dk: Temel kavram özeti ve 2 çözümlü örnek\n• 7–20 dk: Orta seviyede 12 zamanlı soru\n• 20–25 dk: Yanlış yapılan soruların kök neden analizi. Başlamaya hazır mısın?`,
      },
      {
        label: 'Bana Sokratik bir soru sor',
        reply: `Harika! ${topic} konusunda temel mantığı ölçelim: Bir soruda verilen iki farklı durumun ortak sınır koşulunu nasıl tespit edersin? İlk adımını tek cümleyle yaz, birlikte ilerleyelim.`,
      },
    ],
    steps: [
      `Güzel yaklaşım. Şimdi ${topic} içindeki ikinci kritik bağlantıyı kuralım: Süre baskısı altında hangi adımı sadeleştirebilirsin?`,
      'Çok iyi. Bu stratejiyi bugünkü Günlük İlerleme oturumuna 20 soruluk bir mini test olarak ekleyip sonucu birlikte ölçelim.',
    ],
  };
}

export default function OltviaDetailedReportView({
  ui,
  mode,
  studentId,
}: {
  ui: ProgressPanelUi;
  mode: 'student' | 'teacher' | 'parent' | 'admin';
  studentId?: string;
}) {
  const [data, setData] = useState<StudentDetailedReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wsStatus, setWsStatus] = useState<'connecting' | 'live' | 'offline'>('connecting');
  const [liveFlash, setLiveFlash] = useState(false);

  const [levelFilter, setLevelFilter] = useState<'all' | MasteryLevel>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');

  const loadReport = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const res =
          mode === 'student'
            ? await fetchMyDetailedReport()
            : studentId
            ? await fetchStudentDetailedReport(studentId)
            : null;
        if (res) setData(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Detaylı rapor yüklenemedi.');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [mode, studentId],
  );

  useEffect(() => {
    void loadReport(false);
  }, [loadReport]);

  useEffect(() => {
    if (mode !== 'student' && !studentId) return;
    const disconnect = connectProgressSocket({
      scope: 'student',
      studentId: mode === 'student' ? undefined : studentId,
      onStatus: setWsStatus,
      onEvent: (ev) => {
        if (ev.type === 'connected') return;
        setLiveFlash(true);
        window.setTimeout(() => setLiveFlash(false), 2400);
        void loadReport(true);
      },
    });
    return disconnect;
  }, [mode, studentId, loadReport]);

  const topicSubjects = useMemo(() => {
    const set = new Set<string>();
    (data?.topic_mastery ?? []).forEach((t) => set.add(t.subject));
    return Array.from(set).sort();
  }, [data]);

  const filteredTopics = useMemo(() => {
    const list = data?.topic_mastery ?? [];
    return list.filter((t) => {
      if (levelFilter !== 'all' && t.level !== levelFilter) return false;
      if (subjectFilter !== 'ALL' && t.subject !== subjectFilter) return false;
      return true;
    });
  }, [data, levelFilter, subjectFilter]);

  if (loading && !data) {
    return (
      <div className="liquid-glass rounded-[28px] p-12 flex flex-col items-center justify-center gap-3" style={ui.glass}>
        <Loader2 size={24} className="animate-spin" style={{ color: 'var(--c-steel)' }} />
        <p className="text-[13px] font-medium" style={{ color: ui.ts }}>
          360° konu hâkimiyeti ve OLTVAI önerileri hesaplanıyor...
        </p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="liquid-glass rounded-[28px] p-10 text-center space-y-3" style={ui.glass}>
        <p className="text-[15px] font-bold" style={{ color: ui.tp }}>Detaylı rapor alınamadı</p>
        <p className="text-[12.5px]" style={{ color: ui.ts }}>{error}</p>
        <button
          type="button"
          onClick={() => void loadReport(false)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[12.5px] font-semibold text-white cursor-pointer"
          style={{ background: 'var(--c-action)' }}
        >
          <RefreshCw size={14} /> Tekrar Dene
        </button>
      </div>
    );
  }

  if (!data) return null;

  const { overview } = data;

  return (
    <div className="space-y-5 pb-6">
      {/* ── Üst Başlık & Canlı Senkron + Yazdır ── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-[26px] sm:text-[30px] font-black tracking-[-0.02em]" style={{ color: ui.tp }}>
              {mode === 'student' ? 'Detaylı Rapor' : `${data.student.full_name} · Detaylı Rapor`}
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
          </div>
          <p className="text-[13px] mt-0.5" style={{ color: ui.ts }}>
            Konu bazlı hâkimiyet düzeyin ve yapay zekâ önerileri — sınav, çalışma ve ödev verilerinle anlık güncellenir.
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
            <span>{liveFlash ? 'Rapor Güncellendi' : wsStatus === 'live' ? 'Canlı 360° Senkron' : 'Bağlanıyor...'}</span>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[12px] font-semibold cursor-pointer liquid-glass"
            style={{ ...ui.glass, color: ui.tp }}
          >
            <Printer size={13.5} /> Raporu Yazdır / PDF
          </button>
        </div>
      </div>

      {/* ── 4 Executive 360° KPI Kartı ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. 360° Akademik Skor */}
        <div className="liquid-glass rounded-[24px] p-5 flex flex-col justify-between" style={ui.glass}>
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: ui.tm }}>
            <span>360° AKADEMİK SKOR</span>
            <Award size={14} style={{ color: 'var(--c-sand)' }} />
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <span className="text-[32px] font-black leading-none tabular-nums" style={{ color: ui.tp }}>
              {overview.overall_index}
            </span>
            <span className="text-[12.5px] font-medium" style={{ color: ui.tm }}>/ 100</span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-1 text-[10.5px] tabular-nums" style={{ color: ui.ts }}>
            <span>Sınav: %{overview.breakdown.exam_mastery.toFixed(0)}</span>
            <span>İstikrar: %{overview.breakdown.consistency.toFixed(0)}</span>
            <span>Ödev: %{overview.breakdown.homework_rate.toFixed(0)}</span>
            <span>İvme: %{overview.breakdown.trend_score.toFixed(0)}</span>
          </div>
        </div>

        {/* 2. Konu Hâkimiyet Dağılımı */}
        <div className="liquid-glass rounded-[24px] p-5 flex flex-col justify-between" style={ui.glass}>
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: ui.tm }}>
            <span>KONU HÂKİMİYETİ</span>
            <Target size={14} style={{ color: 'var(--c-sage)' }} />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-[32px] font-black leading-none tabular-nums" style={{ color: 'var(--sage-ink)' }}>
              {overview.level_counts.strong}
            </span>
            <span className="text-[12.5px] font-semibold" style={{ color: ui.ts }}>güçlü konu</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-semibold tabular-nums">
            <span style={{ color: 'var(--steel-ink)' }}>{overview.level_counts.developing} gelişiyor</span>
            <span style={{ color: 'var(--ochre-ink)' }}>{overview.level_counts.moderate} tekrar</span>
            <span style={{ color: 'var(--clay-ink)' }}>{overview.level_counts.critical} kritik</span>
          </div>
        </div>

        {/* 3. 30 Günlük Çalışma & Ödev */}
        <div className="liquid-glass rounded-[24px] p-5 flex flex-col justify-between" style={ui.glass}>
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: ui.tm }}>
            <span>30 GÜN PRATİK &amp; ÖDEV</span>
            <Flame size={14} style={{ color: 'var(--c-ochre)' }} />
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <span className="text-[30px] font-black leading-none tabular-nums" style={{ color: ui.tp }}>
              {overview.questions_30d}
            </span>
            <span className="text-[12px] font-medium" style={{ color: ui.tm }}>soru · {overview.duration_30d} dk</span>
          </div>
          <div className="mt-3 flex justify-between text-[11.5px] tabular-nums" style={{ color: ui.ts }}>
            <span>Ödev: %{overview.homework_completion_rate}</span>
            <span>Son 14g: {overview.active_days_14d} gün aktif</span>
          </div>
        </div>

        {/* 4. YKS & Okul Ortalaması */}
        <div className="liquid-glass rounded-[24px] p-5 flex flex-col justify-between" style={ui.glass}>
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: ui.tm }}>
            <span>YKS &amp; OKUL KARNESİ</span>
            <CheckCircle2 size={14} style={{ color: 'var(--c-steel)' }} />
          </div>
          <div className="mt-2.5 space-y-1 tabular-nums">
            <div className="text-[15px] font-bold" style={{ color: ui.tp }}>
              TYT {overview.tyt_last !== null ? overview.tyt_last.toFixed(2) : '—'}{' '}
              <span className="text-[11.5px] font-normal" style={{ color: ui.tm }}>/ {overview.tyt_target}</span>
            </div>
            <div className="text-[15px] font-bold" style={{ color: 'var(--steel-ink)' }}>
              AYT {overview.ayt_last !== null ? overview.ayt_last.toFixed(2) : '—'}{' '}
              <span className="text-[11.5px] font-normal" style={{ color: ui.tm }}>/ {overview.ayt_target}</span>
            </div>
          </div>
          <div className="mt-2 text-[11.5px] tabular-nums" style={{ color: ui.ts }}>
            Okul Yazılı Ort: <strong style={{ color: ui.tp }}>{overview.school_exam_avg !== null ? overview.school_exam_avg.toFixed(1) : '—'}</strong>
          </div>
        </div>
      </div>

      {/* ── OLTVAI Kişiselleştirilmiş Yapay Zekâ Önerileri ── */}
      <section className="liquid-glass rounded-[28px] p-5 sm:p-6 space-y-4" style={ui.glass}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{
                background: 'color-mix(in srgb, var(--c-steel) 18%, transparent)',
                border: '1px solid color-mix(in srgb, var(--c-steel) 32%, transparent)',
              }}
            >
              <Sparkles size={16} style={{ color: 'var(--steel-ink)' }} />
            </div>
            <div>
              <h3 className="text-[16px] font-bold" style={{ color: ui.tp }}>
                OLTVAI Kişiselleştirilmiş Yapay Zekâ Önerileri
              </h3>
              <p className="text-[12px]" style={{ color: ui.tm }}>
                Gerçek deneme, ödev ve çalışma verilerinden üretilen öncelikli aksiyon planı
              </p>
            </div>
          </div>
          <span className="text-[11.5px] font-semibold" style={{ color: 'var(--sand-ink)' }}>
            {data.ai_recommendations.length} canlı öneri
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {data.ai_recommendations.map((rec) => {
            const st = REC_STYLE[rec.priority];
            return (
              <div
                key={rec.id}
                className="rounded-2xl p-4 flex flex-col justify-between gap-3"
                style={{
                  background: `linear-gradient(135deg, color-mix(in srgb, ${st.tone} ${ui.isDark ? '13%' : '10%'}, transparent), ${ui.isDark ? 'rgba(255,255,255,0.025)' : 'rgba(255,255,255,0.62)'})`,
                  border: `1px solid color-mix(in srgb, ${st.tone} 28%, transparent)`,
                }}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em]"
                      style={{ color: st.ink }}
                    >
                      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: st.tone }} />
                      {rec.badge}
                    </span>
                    <span className="text-[11px] font-bold tabular-nums" style={{ color: st.ink }}>
                      {rec.impact}
                    </span>
                  </div>
                  <h4 className="text-[14.5px] font-bold" style={{ color: ui.tp }}>
                    {rec.title}
                  </h4>
                  <p className="text-[12.5px] leading-relaxed" style={{ color: ui.ts }}>
                    {rec.rationale}
                  </p>
                </div>

                {mode === 'student' && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (rec.action_kind === 'assistant') {
                          openTool('assistant', buildTopicAiContext(rec, data.student.full_name));
                        } else if (rec.action_tab) {
                          goTab(rec.action_tab);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11.5px] font-semibold cursor-pointer transition-transform active:scale-[0.98]"
                      style={{
                        color: st.ink,
                        background: `color-mix(in srgb, ${st.tone} 16%, transparent)`,
                        border: `1px solid color-mix(in srgb, ${st.tone} 32%, transparent)`,
                      }}
                    >
                      {rec.action_label} <ArrowUpRight size={13} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Alt 2 Sütun: Konu Bazlı Hâkimiyet Haritası + Ders Bazlı 360° Matris ── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-5 items-start">
        {/* Sol: Konu Bazlı Hâkimiyet Haritası */}
        <div className="liquid-glass rounded-[28px] p-5 sm:p-6 space-y-4" style={ui.glass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[15.5px] font-bold" style={{ color: ui.tp }}>
              Konu Bazlı Hâkimiyet Düzeyi ({filteredTopics.length})
            </h3>
            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  { id: 'all', label: 'Tümü' },
                  { id: 'critical', label: 'Kritik' },
                  { id: 'moderate', label: 'Tekrar' },
                  { id: 'developing', label: 'Gelişiyor' },
                  { id: 'strong', label: 'Güçlü' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setLevelFilter(f.id)}
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer"
                  style={
                    levelFilter === f.id
                      ? { background: 'var(--c-action)', color: '#FFFFFF' }
                      : { color: ui.ts, background: ui.soft }
                  }
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {topicSubjects.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSubjectFilter('ALL')}
                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer"
                style={
                  subjectFilter === 'ALL'
                    ? { background: 'color-mix(in srgb, var(--c-steel) 22%, transparent)', color: ui.tp }
                    : { color: ui.tm, background: ui.soft }
                }
              >
                Tüm Dersler
              </button>
              {topicSubjects.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSubjectFilter(s)}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer"
                  style={
                    subjectFilter === s
                      ? { background: 'color-mix(in srgb, var(--c-steel) 22%, transparent)', color: ui.tp }
                      : { color: ui.tm, background: ui.soft }
                  }
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {filteredTopics.length === 0 ? (
            <p className="text-[12.5px] py-6 text-center" style={{ color: ui.tm }}>
              Bu filtrede konu kaydı bulunmuyor.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
              {filteredTopics.map((t) => {
                const ls = LEVEL_STYLE[t.level];
                return (
                  <div
                    key={t.id}
                    className="rounded-2xl p-3.5 space-y-2"
                    style={{
                      background: `linear-gradient(135deg, color-mix(in srgb, ${ls.tone} ${ui.isDark ? '11%' : '8%'}, transparent), ${ui.isDark ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.55)'})`,
                      border: `1px solid color-mix(in srgb, ${ls.tone} 24%, transparent)`,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-bold truncate" style={{ color: ui.tp }}>
                          {t.topic}
                        </div>
                        <div className="text-[11px]" style={{ color: ui.ts }}>
                          {t.subject} · {t.source === 'deneme' ? `${t.exam_count} deneme` : 'Çalışma oturumu'} · {t.wrong_total}Y {t.blank_total}B
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-[15px] font-black tabular-nums" style={{ color: ls.ink }}>
                          %{t.mastery_pct.toFixed(0)}
                        </div>
                        <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: ls.ink }}>
                          {t.level_label}
                        </div>
                      </div>
                    </div>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: ui.soft }}>
                      <div className="h-full rounded-full" style={{ width: `${t.mastery_pct}%`, background: ls.tone }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sağ: Ders Bazlı 360° Hâkimiyet Matrisi */}
        <div className="liquid-glass rounded-[28px] p-5 sm:p-6 space-y-3.5" style={ui.glass}>
          <div className="flex items-center gap-2">
            <BookOpen size={15} style={{ color: 'var(--c-sand)' }} />
            <h3 className="text-[15.5px] font-bold" style={{ color: ui.tp }}>
              Ders Bazlı 360° Hâkimiyet
            </h3>
          </div>

          <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
            {data.subject_mastery.map((sm) => {
              const ls = LEVEL_STYLE[sm.level];
              return (
                <div
                  key={sm.id}
                  className="rounded-2xl px-3.5 py-3 space-y-1.5"
                  style={{ background: ui.soft, border: `1px solid ${ui.line}` }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0"
                        style={{
                          color: sm.exam_kind === 'TYT' ? 'var(--sand-ink)' : 'var(--steel-ink)',
                          background: sm.exam_kind === 'TYT' ? 'color-mix(in srgb, var(--c-sand) 16%, transparent)' : 'color-mix(in srgb, var(--c-steel) 16%, transparent)',
                        }}
                      >
                        {sm.exam_kind}
                      </span>
                      <span className="text-[13px] font-bold truncate" style={{ color: ui.tp }}>
                        {sm.subject}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 tabular-nums">
                      {sm.delta !== null && (
                        <span
                          className="inline-flex items-center gap-0.5 text-[11px] font-bold"
                          style={{ color: sm.delta >= 0 ? 'var(--sage-ink)' : 'var(--clay-ink)' }}
                        >
                          {sm.delta >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                          {sm.delta >= 0 ? '+' : ''}{sm.delta.toFixed(2)}
                        </span>
                      )}
                      <span className="text-[13.5px] font-black" style={{ color: ls.ink }}>
                        %{sm.mastery_pct.toFixed(0)}
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: ui.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(13,27,42,0.08)' }}>
                    <div className="h-full rounded-full" style={{ width: `${sm.mastery_pct}%`, background: ls.tone }} />
                  </div>
                  <div className="flex justify-between text-[11px] tabular-nums" style={{ color: ui.tm }}>
                    <span>Son: {sm.latest_net.toFixed(2)}/{sm.max_questions} net</span>
                    <span>30g pratik: {sm.practice_questions_30d} soru</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
