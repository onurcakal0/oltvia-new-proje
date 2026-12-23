"use client";
/**
 * OLTVIA — Sınav Sonuçları.
 *
 * Üç sekme:
 *   1. Okul Sınavları — dönem başına 2 yazılı + 2 ders içi performans notu,
 *      sınıf ortalaması karşılaştırması, dönem ortalaması ve belge durumu.
 *   2. TYT  — deneme listesi ve seçili denemenin tam analizi.
 *   3. AYT  — aynı analiz, AYT ders havuzuyla.
 *
 * Analiz içeriği: ders bazlı net dökümü, beş kademeli sıralama
 * (sınıf / kurum / ilçe / il / Türkiye), konu-kazanım bazlı yanlış analizi,
 * en çok yanlış ve en çok doğru yapılan konular, net gelişim eğrisi ve
 * sınavın risk durumu. PDF çıktısı OLTVIA başlıklı yazdırma düzeniyle alınır.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  Download,
  FileText,
  GraduationCap,
  Loader2,
  Minus,
  Printer,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
  XCircle,
} from "lucide-react";
import { authFetch } from "@/lib/authFetch";
import { openTool, topicContext } from "@/lib/panelTools";

/* ═══════════════════════════════════════════════════════════════════════════
   Tipler
   ═══════════════════════════════════════════════════════════════════════════ */

export interface ExamUi {
  isDark: boolean;
  glass: React.CSSProperties;
  tp: string;
  ts: string;
  tm: string;
  line: string;
  soft: string;
}

interface ExamEntry {
  exam_id: string;
  sequence: number;
  label: string;
  title: string | null;
  exam_date: string | null;
  max_score: number;
  score: number | null;
  is_absent: boolean;
  class_average: number | null;
  delta_to_class: number | null;
}

interface SubjectRow {
  subject_name: string;
  written: ExamEntry[];
  performance: ExamEntry[];
  subject_average: number | null;
  class_average: number | null;
}

interface Certificate {
  code: "takdir" | "tesekkur" | "yok";
  label: string;
  eligible: boolean;
  reason: string;
}

interface TermBlock {
  term: number;
  label: string;
  subjects: SubjectRow[];
  term_average: number | null;
  class_average: number | null;
  certificate: Certificate;
}

interface ReportCard {
  academic_year: string;
  terms: TermBlock[];
  overall_average: number | null;
}

interface TrialListItem {
  result_id: string;
  exam_id: string;
  name: string;
  publisher: string | null;
  exam_date: string;
  total_net: number;
  score: number | null;
  rank_class: number | null;
  rank_school: number | null;
  rank_country: number | null;
  rank_country_total: number | null;
}

interface TrialSummary {
  count: number;
  best_net: number | null;
  last_net: number | null;
  average_net: number | null;
  trend: number | null;
}

interface SectionRow {
  section_code: string;
  section_name: string;
  total_questions: number;
  correct_count: number;
  wrong_count: number;
  blank_count: number;
  net: number;
  max_net: number;
  class_avg_net: number | null;
  delta_to_class: number | null;
  accuracy: number;
}

interface TopicRow {
  section_code: string;
  section_name: string;
  topic_name: string;
  outcome_code: string | null;
  outcome_description: string | null;
  total_questions: number;
  correct_count: number;
  wrong_count: number;
  blank_count: number;
  accuracy: number;
}

interface RankBlock {
  label: string;
  rank: number | null;
  total: number | null;
  percentile: number | null;
}

interface RiskBlock {
  level: "low" | "medium" | "high";
  label: string;
  score: number;
  signals: string[];
}

interface TrialAnalysis {
  exam: { id: string; name: string; exam_type: string; publisher: string | null; exam_date: string };
  totals: { total_questions: number; correct_count: number; wrong_count: number; blank_count: number; net: number };
  score: number | null;
  sections: SectionRow[];
  rankings: Record<"class" | "school" | "district" | "province" | "country", RankBlock>;
  topics: TopicRow[];
  most_wrong_topics: TopicRow[];
  most_correct_topics: TopicRow[];
  risk: RiskBlock;
  net_trend: number[];
}

type TabKey = "okul" | "TYT" | "AYT";

/* ═══════════════════════════════════════════════════════════════════════════
   Ortak küçük bileşenler
   ═══════════════════════════════════════════════════════════════════════════ */

function Panel({
  ui,
  children,
  className = "",
  style,
}: {
  ui: ExamUi;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div className={"rounded-[22px] " + className} style={{ ...ui.glass, ...style }}>
      {children}
    </div>
  );
}

function SectionTitle({
  ui,
  icon: Icon,
  title,
  sub,
  right,
}: {
  ui: ExamUi;
  icon?: React.ElementType;
  title: string;
  sub?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 mb-4">
      <div className="flex items-start gap-2.5 min-w-0">
        {Icon && (
          <span
            className="grid place-items-center w-8 h-8 rounded-xl shrink-0"
            style={{ background: ui.soft, color: ui.isDark ? "#B5C3D0" : "var(--c-steel)" }}
          >
            <Icon size={16} />
          </span>
        )}
        <div className="min-w-0">
          <h3 className="text-[15px] font-bold tracking-tight" style={{ color: ui.tp }}>
            {title}
          </h3>
          {sub && (
            <p className="text-[12px] mt-0.5 leading-snug" style={{ color: ui.ts }}>
              {sub}
            </p>
          )}
        </div>
      </div>
      {right}
    </div>
  );
}

function Tag({
  ui,
  children,
  tone = "neutral",
}: {
  ui: ExamUi;
  children: React.ReactNode;
  tone?: "purple" | "green" | "amber" | "red" | "neutral";
}) {
  // Açık temada kontrast korunur: soluk gri metinden kaçınılır.
  const map = {
    purple: { bg: ui.isDark ? "rgba(107,133,159,0.20)" : "rgba(65,90,119,0.12)", fg: ui.isDark ? "#B5C3D0" : "#3F5773" },
    green: { bg: ui.isDark ? "rgba(143,164,145,0.20)" : "rgba(112,134,115,0.12)", fg: ui.isDark ? "var(--c-sage)" : "#576C5B" },
    amber: { bg: ui.isDark ? "rgba(209,174,116,0.20)" : "rgba(147,107,47,0.12)", fg: ui.isDark ? "var(--c-ochre)" : "#8D4331" },
    red: { bg: ui.isDark ? "rgba(196,114,91,0.20)" : "rgba(179,94,71,0.12)", fg: ui.isDark ? "#E3B4A5" : "#9A4A36" },
    neutral: { bg: ui.soft, fg: ui.isDark ? ui.ts : "#0D1B2A" },
  }[tone];
  return (
    <span
      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap"
      style={{ background: map.bg, color: map.fg }}
    >
      {children}
    </span>
  );
}

function StatTile({
  ui,
  label,
  value,
  hint,
  tone = "neutral",
  icon: Icon,
}: {
  ui: ExamUi;
  label: string;
  value: React.ReactNode;
  hint?: string;
  tone?: "purple" | "green" | "amber" | "red" | "neutral";
  icon?: React.ElementType;
}) {
  const accent = {
    purple: ui.isDark ? "#B5C3D0" : "#3F5773",
    green: ui.isDark ? "var(--c-sage)" : "#576C5B",
    amber: ui.isDark ? "var(--c-ochre)" : "#8D4331",
    red: ui.isDark ? "#E3B4A5" : "#9A4A36",
    neutral: ui.tp,
  }[tone];
  return (
    <Panel ui={ui} className="p-4">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="text-[11px] font-bold uppercase tracking-wide" style={{ color: ui.ts }}>
          {label}
        </span>
        {Icon && <Icon size={15} style={{ color: accent }} />}
      </div>
      <div className="text-[24px] font-black leading-none tabular-nums" style={{ color: accent }}>
        {value}
      </div>
      {hint && (
        <div className="text-[11px] mt-1.5 leading-snug" style={{ color: ui.ts }}>
          {hint}
        </div>
      )}
    </Panel>
  );
}

/** Yatay oran çubuğu. */
function Bar({
  ui,
  ratio,
  color,
  height = 8,
}: {
  ui: ExamUi;
  ratio: number;
  color: string;
  height?: number;
}) {
  const pct = Math.max(0, Math.min(100, ratio * 100));
  return (
    <div className="w-full rounded-full overflow-hidden" style={{ background: ui.soft, height }}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        style={{ height: "100%", background: color, borderRadius: 999 }}
      />
    </div>
  );
}

/** Net gelişim eğrisi — bağımlılık eklemeden inline SVG. */
function TrendChart({ ui, values, label }: { ui: ExamUi; values: number[]; label: string }) {
  if (values.length < 2) {
    return (
      <div className="text-[12px] py-8 text-center" style={{ color: ui.ts }}>
        Eğilim grafiği için en az iki deneme gerekir.
      </div>
    );
  }
  const w = 560;
  const h = 150;
  const pad = 18;
  const max = Math.max(...values) * 1.08;
  const min = Math.min(...values) * 0.9;
  const span = max - min || 1;
  const pts = values.map((v, i) => {
    const x = pad + (i * (w - pad * 2)) / (values.length - 1);
    const y = h - pad - ((v - min) / span) * (h - pad * 2);
    return [x, y] as const;
  });
  const line = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${line} L${pts[pts.length - 1][0].toFixed(1)},${h - pad} L${pts[0][0].toFixed(1)},${h - pad} Z`;
  const stroke = ui.isDark ? "var(--c-steel-soft)" : "var(--c-steel)";

  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" style={{ height: 150 }} role="img" aria-label={label}>
        <defs>
          <linearGradient id="netFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stroke} stopOpacity={ui.isDark ? 0.34 : 0.22} />
            <stop offset="100%" stopColor={stroke} stopOpacity={0} />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((t) => (
          <line
            key={t}
            x1={pad}
            x2={w - pad}
            y1={pad + t * (h - pad * 2)}
            y2={pad + t * (h - pad * 2)}
            stroke={ui.line}
            strokeWidth={1}
          />
        ))}
        <path d={area} fill="url(#netFill)" />
        <path d={line} fill="none" stroke={stroke} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        {pts.map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r={4} fill={stroke} />
            <text
              x={x}
              y={y - 9}
              textAnchor="middle"
              fontSize={10}
              fontWeight={700}
              fill={ui.isDark ? "#F4F1DE" : "#0D1B2A"}
            >
              {values[i].toFixed(1)}
            </text>
          </g>
        ))}
      </svg>
      <div className="flex justify-between px-4 text-[10px] font-semibold" style={{ color: ui.ts }}>
        {values.map((_, i) => (
          <span key={i}>{i + 1}. deneme</span>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   1. OKUL SINAVLARI
   ═══════════════════════════════════════════════════════════════════════════ */

function ScoreChip({ ui, entry }: { ui: ExamUi; entry: ExamEntry | undefined }) {
  if (!entry) {
    return (
      <span className="inline-grid place-items-center w-[52px] h-8 rounded-lg text-[12px] font-bold" style={{ background: ui.soft, color: ui.ts }}>
        —
      </span>
    );
  }
  if (entry.is_absent || entry.score === null) {
    return (
      <span className="inline-grid place-items-center w-[52px] h-8 rounded-lg text-[11px] font-bold"
        style={{ background: ui.isDark ? "rgba(196,114,91,0.16)" : "rgba(179,94,71,0.10)", color: ui.isDark ? "#E3B4A5" : "#9A4A36" }}>
        G/M
      </span>
    );
  }
  const s = entry.score;
  const tone =
    s >= 85 ? { bg: ui.isDark ? "rgba(143,164,145,0.20)" : "rgba(112,134,115,0.12)", fg: ui.isDark ? "var(--c-sage)" : "#576C5B" }
      : s >= 70 ? { bg: ui.isDark ? "rgba(107,133,159,0.20)" : "rgba(65,90,119,0.12)", fg: ui.isDark ? "#B5C3D0" : "#3F5773" }
      : s >= 50 ? { bg: ui.isDark ? "rgba(209,174,116,0.20)" : "rgba(147,107,47,0.12)", fg: ui.isDark ? "var(--c-ochre)" : "#8D4331" }
      : { bg: ui.isDark ? "rgba(196,114,91,0.20)" : "rgba(179,94,71,0.12)", fg: ui.isDark ? "#E3B4A5" : "#9A4A36" };
  return (
    <span
      className="inline-grid place-items-center w-[52px] h-8 rounded-lg text-[13px] font-black tabular-nums"
      style={{ background: tone.bg, color: tone.fg }}
      title={`${entry.label}${entry.class_average !== null ? ` • Sınıf ort. ${entry.class_average}` : ""}`}
    >
      {s.toFixed(0)}
    </span>
  );
}

function CertificateCard({ ui, cert, average }: { ui: ExamUi; cert: Certificate; average: number | null }) {
  const tone = cert.code === "takdir" ? "green" : cert.code === "tesekkur" ? "purple" : "amber";
  const accent = cert.code === "takdir" ? (ui.isDark ? "var(--c-sage)" : "#576C5B")
    : cert.code === "tesekkur" ? (ui.isDark ? "#B5C3D0" : "#3F5773")
    : (ui.isDark ? "var(--c-ochre)" : "#8D4331");
  return (
    <Panel ui={ui} className="p-5">
      <div className="flex items-start gap-3">
        <span className="grid place-items-center w-11 h-11 rounded-2xl shrink-0" style={{ background: ui.soft, color: accent }}>
          <Award size={21} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[16px] font-black" style={{ color: accent }}>{cert.label}</span>
            <Tag ui={ui} tone={tone as "green"}>{average !== null ? `Ort. ${average.toFixed(2)}` : "Ortalama yok"}</Tag>
          </div>
          <p className="text-[12px] mt-1.5 leading-relaxed" style={{ color: ui.ts }}>{cert.reason}</p>
          <p className="text-[11px] mt-2 leading-relaxed" style={{ color: ui.tm }}>
            MEB Ortaöğretim Yönetmeliği m.57: 70,00–84,99 Teşekkür, 85,00 ve üzeri Takdir.
            Her iki belge için de tüm derslerden geçer not şartı aranır.
          </p>
        </div>
      </div>
    </Panel>
  );
}

function OkulSinavlari({ ui, data, loading }: { ui: ExamUi; data: ReportCard | null; loading: boolean }) {
  const [activeTerm, setActiveTerm] = useState<number>(1);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-[13px]" style={{ color: ui.ts }}>
        <Loader2 size={16} className="animate-spin" /> Karne yükleniyor…
      </div>
    );
  }
  if (!data || data.terms.length === 0) {
    return (
      <Panel ui={ui} className="p-10 text-center">
        <BookOpenCheck size={28} className="mx-auto mb-3" style={{ color: ui.ts }} />
        <p className="text-[14px] font-bold" style={{ color: ui.tp }}>Henüz okul sınavı notu girilmemiş</p>
        <p className="text-[12px] mt-1" style={{ color: ui.ts }}>
          Öğretmenleriniz yazılı ve performans notlarını girdikçe karneniz burada oluşur.
        </p>
      </Panel>
    );
  }

  const term = data.terms.find((t) => t.term === activeTerm) ?? data.terms[0];

  return (
    <div className="space-y-5">
      {/* Dönem seçimi */}
      <div className="flex items-center gap-2 flex-wrap">
        {data.terms.map((t) => {
          const active = t.term === term.term;
          return (
            <button
              key={t.term}
              type="button"
              onClick={() => setActiveTerm(t.term)}
              className="px-4 py-2 rounded-xl text-[13px] font-bold transition-all"
              style={{
                background: active ? (ui.isDark ? "rgba(107,133,159,0.26)" : "var(--c-steel)") : ui.soft,
                color: active ? (ui.isDark ? "#F1EDD9" : "#FFFFFF") : ui.tp,
              }}
            >
              {t.label}
            </button>
          );
        })}
        <span className="text-[12px] ml-1" style={{ color: ui.ts }}>{data.academic_year} öğretim yılı</span>
      </div>

      {/* Özet */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile ui={ui} label="Dönem Ortalaman" value={term.term_average?.toFixed(2) ?? "—"} tone="purple" icon={Target} />
        <StatTile ui={ui} label="Sınıf Ortalaması" value={term.class_average?.toFixed(2) ?? "—"} tone="neutral" icon={BarChart3}
          hint={term.term_average !== null && term.class_average !== null
            ? `${term.term_average >= term.class_average ? "+" : ""}${(term.term_average - term.class_average).toFixed(2)} fark`
            : undefined} />
        <StatTile ui={ui} label="Yıl Geneli" value={data.overall_average?.toFixed(2) ?? "—"} tone="green" icon={TrendingUp} />
        <StatTile ui={ui} label="Ders Sayısı" value={term.subjects.length} tone="neutral" icon={BookOpenCheck} />
      </div>

      <CertificateCard ui={ui} cert={term.certificate} average={term.term_average} />

      {/* Not tablosu */}
      <Panel ui={ui} className="p-5">
        <SectionTitle
          ui={ui}
          icon={FileText}
          title={`${term.label} Not Çizelgesi`}
          sub="Her ders için 2 yazılı ve 2 ders içi performans notu; sınıf ortalamasıyla karşılaştırmalı."
        />
        <div className="overflow-x-auto -mx-1 px-1">
          <table className="w-full border-collapse" style={{ minWidth: 720 }}>
            <thead>
              <tr>
                <th className="text-left text-[11px] font-bold uppercase tracking-wide pb-2 pr-3" style={{ color: ui.ts }}>Ders</th>
                <th className="text-center text-[11px] font-bold uppercase tracking-wide pb-2 px-1" style={{ color: ui.ts }} colSpan={2}>Yazılı</th>
                <th className="text-center text-[11px] font-bold uppercase tracking-wide pb-2 px-1" style={{ color: ui.ts }} colSpan={2}>Performans</th>
                <th className="text-center text-[11px] font-bold uppercase tracking-wide pb-2 px-2" style={{ color: ui.ts }}>Ders Ort.</th>
                <th className="text-center text-[11px] font-bold uppercase tracking-wide pb-2 px-2" style={{ color: ui.ts }}>Sınıf Ort.</th>
                <th className="text-center text-[11px] font-bold uppercase tracking-wide pb-2 pl-2" style={{ color: ui.ts }}>Fark</th>
              </tr>
            </thead>
            <tbody>
              {term.subjects.map((s) => {
                const delta =
                  s.subject_average !== null && s.class_average !== null
                    ? Number((s.subject_average - s.class_average).toFixed(2))
                    : null;
                return (
                  <tr key={s.subject_name} style={{ borderTop: `1px solid ${ui.line}` }}>
                    <td className="py-2.5 pr-3 text-[13px] font-bold" style={{ color: ui.tp }}>{s.subject_name}</td>
                    {[0, 1].map((i) => (
                      <td key={`w${i}`} className="py-2.5 px-1 text-center"><ScoreChip ui={ui} entry={s.written[i]} /></td>
                    ))}
                    {[0, 1].map((i) => (
                      <td key={`p${i}`} className="py-2.5 px-1 text-center"><ScoreChip ui={ui} entry={s.performance[i]} /></td>
                    ))}
                    <td className="py-2.5 px-2 text-center text-[14px] font-black tabular-nums" style={{ color: ui.tp }}>
                      {s.subject_average?.toFixed(2) ?? "—"}
                    </td>
                    <td className="py-2.5 px-2 text-center text-[13px] font-semibold tabular-nums" style={{ color: ui.ts }}>
                      {s.class_average?.toFixed(2) ?? "—"}
                    </td>
                    <td className="py-2.5 pl-2 text-center">
                      {delta === null ? (
                        <span style={{ color: ui.ts }}>—</span>
                      ) : (
                        <Tag ui={ui} tone={delta >= 0 ? "green" : "red"}>
                          {delta >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                          {delta >= 0 ? "+" : ""}{delta.toFixed(2)}
                        </Tag>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] mt-3" style={{ color: ui.tm }}>
          G/M: girmedi. Ders ortalaması yazılı ve performans notlarının aritmetik ortalamasıdır.
        </p>
      </Panel>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   2. DENEME ANALİZİ (TYT / AYT)
   ═══════════════════════════════════════════════════════════════════════════ */

function RankCard({ ui, block }: { ui: ExamUi; block: RankBlock }) {
  const pct = block.percentile;
  const tone = pct === null ? "neutral" : pct <= 5 ? "green" : pct <= 20 ? "purple" : pct <= 50 ? "amber" : "red";
  const accent = { green: ui.isDark ? "var(--c-sage)" : "#576C5B", purple: ui.isDark ? "#B5C3D0" : "#3F5773",
    amber: ui.isDark ? "var(--c-ochre)" : "#8D4331", red: ui.isDark ? "#E3B4A5" : "#9A4A36", neutral: ui.tp }[tone];
  return (
    <Panel ui={ui} className="p-4">
      <div className="text-[11px] font-bold uppercase tracking-wide mb-1" style={{ color: ui.ts }}>{block.label}</div>
      <div className="text-[22px] font-black leading-none tabular-nums" style={{ color: accent }}>
        {block.rank !== null ? block.rank.toLocaleString("tr-TR") : "—"}
      </div>
      <div className="text-[11px] mt-1" style={{ color: ui.ts }}>
        {block.total !== null ? `${block.total.toLocaleString("tr-TR")} kişi içinde` : "—"}
      </div>
      {pct !== null && (
        <div className="mt-2">
          <Bar ui={ui} ratio={Math.min(1, pct / 100)} color={accent} height={5} />
          <div className="text-[10px] font-bold mt-1" style={{ color: accent }}>İlk %{pct.toFixed(2)}</div>
        </div>
      )}
    </Panel>
  );
}

function RiskCard({ ui, risk }: { ui: ExamUi; risk: RiskBlock }) {
  const tone = risk.level === "low" ? "green" : risk.level === "medium" ? "amber" : "red";
  const accent = { green: ui.isDark ? "var(--c-sage)" : "#576C5B", amber: ui.isDark ? "var(--c-ochre)" : "#8D4331", red: ui.isDark ? "#E3B4A5" : "#9A4A36" }[tone];
  return (
    <Panel ui={ui} className="p-5">
      <SectionTitle
        ui={ui}
        icon={ShieldAlert}
        title="Sınav Risk Durumu"
        sub="Yanlış oranı, boş bırakma ve net eğiliminden hesaplanır."
        right={<Tag ui={ui} tone={tone as "green"}>{risk.label}</Tag>}
      />
      <ul className="space-y-2">
        {risk.signals.map((s, i) => (
          <li key={i} className="flex items-start gap-2 text-[12.5px] leading-relaxed" style={{ color: ui.tp }}>
            <span className="mt-[6px] w-1.5 h-1.5 rounded-full shrink-0" style={{ background: accent }} />
            {s}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/** Satırın konusunu OLTVAI çekmecesinde açar. */
function InspectButton({ ui, topic }: { ui: ExamUi; topic: TopicRow }) {
  return (
    <button
      type="button"
      onClick={() => openTool("assistant", topicContext(topic))}
      aria-label={`${topic.topic_name} konusunu OLTVAI ile incele`}
      className="h-8 px-3 rounded-full text-[12.5px] font-semibold whitespace-nowrap cursor-pointer active:scale-[0.98] transition-transform"
      style={{
        color: ui.isDark ? "#B5C3D0" : "#3F5773",
        background: ui.isDark ? "rgba(107,133,159,0.14)" : "rgba(65,90,119,0.07)",
        border: `1px solid ${ui.isDark ? "rgba(107,133,159,0.32)" : "rgba(65,90,119,0.22)"}`,
      }}
    >
      OLTVAI ile İncele
    </button>
  );
}

function TopicTable({
  ui,
  rows,
  variant,
}: {
  ui: ExamUi;
  rows: TopicRow[];
  variant: "wrong" | "correct";
}) {
  if (rows.length === 0) {
    return <p className="text-[12px] py-4" style={{ color: ui.ts }}>Kayıt yok.</p>;
  }
  const accent = variant === "wrong" ? (ui.isDark ? "#E3B4A5" : "#9A4A36") : (ui.isDark ? "var(--c-sage)" : "#576C5B");
  return (
    <div className="space-y-2.5">
      {rows.map((t, i) => (
        <div key={`${t.topic_name}-${i}`} className="rounded-xl p-3" style={{ background: ui.soft }}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[13px] font-bold truncate" style={{ color: ui.tp }}>{t.topic_name}</div>
              <div className="text-[11px] mt-0.5" style={{ color: ui.ts }}>
                {t.section_name}
                {t.outcome_code && <> • <span className="font-mono">{t.outcome_code}</span></>}
              </div>
            </div>
            <Tag ui={ui} tone={variant === "wrong" ? "red" : "green"}>
              {variant === "wrong" ? <XCircle size={11} /> : <CheckCircle2 size={11} />}
              {variant === "wrong" ? `${t.wrong_count} yanlış` : `${t.correct_count} doğru`}
            </Tag>
          </div>
          {t.outcome_description && (
            <p className="text-[11.5px] mt-1.5 leading-relaxed" style={{ color: ui.ts }}>{t.outcome_description}</p>
          )}
          <div className="mt-2 flex items-center gap-2">
            <Bar ui={ui} ratio={t.accuracy / 100} color={accent} height={5} />
            <span className="text-[11px] font-bold tabular-nums shrink-0" style={{ color: accent }}>%{t.accuracy}</span>
            {variant === "wrong" && <InspectButton ui={ui} topic={t} />}
          </div>
        </div>
      ))}
    </div>
  );
}

function DenemeAnalizi({
  ui,
  examType,
  items,
  summary,
  analysis,
  selectedId,
  onSelect,
  loading,
  analysisLoading,
  onPrint,
}: {
  ui: ExamUi;
  examType: "TYT" | "AYT";
  items: TrialListItem[];
  summary: TrialSummary | null;
  analysis: TrialAnalysis | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
  loading: boolean;
  analysisLoading: boolean;
  onPrint: () => void;
}) {
  const [showAllTopics, setShowAllTopics] = useState(false);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-[13px]" style={{ color: ui.ts }}>
        <Loader2 size={16} className="animate-spin" /> {examType} denemeleri yükleniyor…
      </div>
    );
  }
  if (items.length === 0) {
    return (
      <Panel ui={ui} className="p-10 text-center">
        <GraduationCap size={28} className="mx-auto mb-3" style={{ color: ui.ts }} />
        <p className="text-[14px] font-bold" style={{ color: ui.tp }}>Henüz {examType} denemesi yok</p>
        <p className="text-[12px] mt-1" style={{ color: ui.ts }}>Okulun optik okuması tamamlandıkça sonuçların burada listelenir.</p>
      </Panel>
    );
  }

  const trendTone = summary?.trend == null ? "neutral" : summary.trend > 0 ? "green" : summary.trend < 0 ? "red" : "neutral";

  return (
    <div className="space-y-5">
      {/* Özet */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile ui={ui} label="Son Net" value={summary?.last_net?.toFixed(2) ?? "—"} tone="purple" icon={Target} />
        <StatTile ui={ui} label="En İyi Net" value={summary?.best_net?.toFixed(2) ?? "—"} tone="green" icon={Trophy} />
        <StatTile ui={ui} label="Ortalama Net" value={summary?.average_net?.toFixed(2) ?? "—"} tone="neutral" icon={BarChart3} />
        <StatTile
          ui={ui}
          label="Son Değişim"
          value={summary?.trend == null ? "—" : `${summary.trend > 0 ? "+" : ""}${summary.trend.toFixed(2)}`}
          tone={trendTone as "green"}
          icon={summary?.trend == null ? Minus : summary.trend >= 0 ? TrendingUp : TrendingDown}
          hint="Bir önceki denemeye göre"
        />
      </div>

      {/* Deneme seçimi */}
      <Panel ui={ui} className="p-5">
        <SectionTitle ui={ui} icon={FileText} title={`${examType} Denemelerin`} sub="Analizini görmek istediğin denemeyi seç." />
        <div className="flex gap-2.5 overflow-x-auto pb-1 -mx-1 px-1">
          {items.map((it) => {
            const active = it.result_id === selectedId;
            return (
              <button
                key={it.result_id}
                type="button"
                onClick={() => onSelect(it.result_id)}
                className="shrink-0 text-left rounded-2xl p-3.5 transition-all"
                style={{
                  minWidth: 182,
                  background: active ? (ui.isDark ? "rgba(107,133,159,0.22)" : "rgba(65,90,119,0.10)") : ui.soft,
                  border: `1.5px solid ${active ? (ui.isDark ? "rgba(143,164,184,0.65)" : "var(--c-steel)") : "transparent"}`,
                }}
              >
                <div className="text-[12.5px] font-bold truncate" style={{ color: ui.tp }}>{it.name}</div>
                <div className="text-[10.5px] mt-0.5 truncate" style={{ color: ui.ts }}>
                  {new Date(it.exam_date).toLocaleDateString("tr-TR")} • {it.publisher ?? "—"}
                </div>
                <div className="text-[20px] font-black mt-1.5 tabular-nums" style={{ color: ui.isDark ? "#B5C3D0" : "#3F5773" }}>
                  {it.total_net.toFixed(2)}
                  <span className="text-[11px] font-bold ml-1" style={{ color: ui.ts }}>net</span>
                </div>
              </button>
            );
          })}
        </div>
      </Panel>

      {analysisLoading && (
        <div className="flex items-center justify-center gap-2 py-10 text-[13px]" style={{ color: ui.ts }}>
          <Loader2 size={16} className="animate-spin" /> Analiz hazırlanıyor…
        </div>
      )}

      {analysis && !analysisLoading && (
        <>
          {/* Genel sonuç */}
          <Panel ui={ui} className="p-5">
            <SectionTitle
              ui={ui}
              icon={Sparkles}
              title={analysis.exam.name}
              sub={`${new Date(analysis.exam.exam_date).toLocaleDateString("tr-TR")} • ${analysis.exam.publisher ?? "—"}`}
              right={
                <button
                  type="button"
                  onClick={onPrint}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12px] font-bold transition-all hover:opacity-85"
                  style={{ background: ui.isDark ? "rgba(107,133,159,0.26)" : "var(--c-steel)", color: ui.isDark ? "#F1EDD9" : "#FFFFFF" }}
                >
                  <Printer size={14} /> PDF Oluştur
                </button>
              }
            />
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              <StatTile ui={ui} label="Toplam Net" value={analysis.totals.net.toFixed(2)} tone="purple" />
              <StatTile ui={ui} label="Doğru" value={analysis.totals.correct_count} tone="green" />
              <StatTile ui={ui} label="Yanlış" value={analysis.totals.wrong_count} tone="red" />
              <StatTile ui={ui} label="Boş" value={analysis.totals.blank_count} tone="amber" />
              <StatTile ui={ui} label="Puan" value={analysis.score?.toFixed(2) ?? "—"} tone="neutral" />
            </div>
          </Panel>

          {/* Sıralamalar */}
          <Panel ui={ui} className="p-5">
            <SectionTitle ui={ui} icon={Trophy} title="Sıralamaların" sub="Sınıf, kurum, ilçe, il ve Türkiye geneli." />
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              {(["class", "school", "district", "province", "country"] as const).map((k) => (
                <RankCard key={k} ui={ui} block={analysis.rankings[k]} />
              ))}
            </div>
          </Panel>

          {/* Ders bazlı net */}
          <Panel ui={ui} className="p-5">
            <SectionTitle ui={ui} icon={BarChart3} title="Ders Bazlı Net Dökümü" sub="Sınıf ortalamasıyla karşılaştırmalı." />
            <div className="space-y-3.5">
              {analysis.sections.map((s) => (
                <div key={s.section_code}>
                  <div className="flex items-center justify-between gap-3 mb-1.5 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-bold" style={{ color: ui.tp }}>{s.section_name}</span>
                      <span className="text-[11px] tabular-nums" style={{ color: ui.ts }}>
                        {s.correct_count}D · {s.wrong_count}Y · {s.blank_count}B / {s.total_questions}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-black tabular-nums" style={{ color: ui.isDark ? "#B5C3D0" : "#3F5773" }}>
                        {s.net.toFixed(2)}
                      </span>
                      {s.delta_to_class !== null && (
                        <Tag ui={ui} tone={s.delta_to_class >= 0 ? "green" : "red"}>
                          {s.delta_to_class >= 0 ? "+" : ""}{s.delta_to_class.toFixed(2)} / sınıf
                        </Tag>
                      )}
                    </div>
                  </div>
                  <Bar ui={ui} ratio={s.max_net ? s.net / s.max_net : 0} color={ui.isDark ? "var(--c-steel-soft)" : "var(--c-steel)"} />
                </div>
              ))}
            </div>
          </Panel>

          {/* Net gelişimi */}
          <Panel ui={ui} className="p-5">
            <SectionTitle ui={ui} icon={TrendingUp} title="Net Gelişimin" sub={`${examType} denemelerinde zaman içindeki değişim.`} />
            <TrendChart ui={ui} values={analysis.net_trend} label={`${examType} net gelişim grafiği`} />
          </Panel>

          <RiskCard ui={ui} risk={analysis.risk} />

          {/* En çok yanlış / doğru */}
          <div className="grid lg:grid-cols-2 gap-4">
            <Panel ui={ui} className="p-5">
              <SectionTitle ui={ui} icon={XCircle} title="En Çok Yanlış Yaptığın Konular" sub="Önce bunları tekrar et." />
              <TopicTable ui={ui} rows={analysis.most_wrong_topics} variant="wrong" />
            </Panel>
            <Panel ui={ui} className="p-5">
              <SectionTitle ui={ui} icon={CheckCircle2} title="En Güçlü Olduğun Konular" sub="Bu konulardaki hâkimiyetini koru." />
              <TopicTable ui={ui} rows={analysis.most_correct_topics} variant="correct" />
            </Panel>
          </div>

          {/* Kazanım dökümü */}
          <Panel ui={ui} className="p-5">
            <SectionTitle
              ui={ui}
              icon={BookOpenCheck}
              title="Konu ve Kazanım Bazlı Döküm"
              sub="Her kazanımda kaç soru çıktı, kaçını doğru yaptın."
              right={
                <button
                  type="button"
                  onClick={() => setShowAllTopics((v) => !v)}
                  className="px-3 py-1.5 rounded-lg text-[11.5px] font-bold"
                  style={{ background: ui.soft, color: ui.tp }}
                >
                  {showAllTopics ? "Daralt" : `Tümünü gör (${analysis.topics.length})`}
                </button>
              }
            />
            <div className="overflow-x-auto -mx-1 px-1">
              <table className="w-full border-collapse" style={{ minWidth: 760 }}>
                <thead>
                  <tr>
                    {["Ders", "Konu", "Kazanım", "Soru", "D", "Y", "B", "Başarı", ""].map((h) => (
                      <th key={h} className="text-left text-[11px] font-bold uppercase tracking-wide pb-2 pr-3" style={{ color: ui.ts }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(showAllTopics ? analysis.topics : analysis.topics.slice(0, 10)).map((t, i) => (
                    <tr key={`${t.topic_name}-${i}`} style={{ borderTop: `1px solid ${ui.line}` }}>
                      <td className="py-2 pr-3 text-[12px]" style={{ color: ui.ts }}>{t.section_name}</td>
                      <td className="py-2 pr-3 text-[12.5px] font-semibold" style={{ color: ui.tp }}>{t.topic_name}</td>
                      <td className="py-2 pr-3 text-[11px] font-mono" style={{ color: ui.ts }}>{t.outcome_code ?? "—"}</td>
                      <td className="py-2 pr-3 text-[12px] tabular-nums" style={{ color: ui.tp }}>{t.total_questions}</td>
                      <td className="py-2 pr-3 text-[12px] font-bold tabular-nums" style={{ color: ui.isDark ? "var(--c-sage)" : "#576C5B" }}>{t.correct_count}</td>
                      <td className="py-2 pr-3 text-[12px] font-bold tabular-nums" style={{ color: ui.isDark ? "#E3B4A5" : "#9A4A36" }}>{t.wrong_count}</td>
                      <td className="py-2 pr-3 text-[12px] font-bold tabular-nums" style={{ color: ui.isDark ? "var(--c-ochre)" : "#8D4331" }}>{t.blank_count}</td>
                      <td className="py-2 pr-3 text-[12px] font-bold tabular-nums" style={{ color: ui.tp }}>%{t.accuracy}</td>
                      <td className="py-2 text-right">{(t.wrong_count > 0 || t.blank_count > 0) && <InspectButton ui={ui} topic={t} />}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   3. PDF / YAZDIRMA DÜZENİ
   ═══════════════════════════════════════════════════════════════════════════ */

interface PrintPayload {
  student: { full_name: string; student_number: string | null; grade_level: number | null; branch: string | null };
  school: { name: string; code: string };
  report_card: ReportCard;
  trial: TrialAnalysis | null;
}

/**
 * Yazdırma düzeni. Ekranda gizlidir; yalnızca `@media print` içinde görünür.
 * Tarayıcının "PDF olarak kaydet" seçeneği bu düzeni OLTVIA başlığıyla basar.
 */
function PrintableReport({ payload }: { payload: PrintPayload }) {
  const { student, school, report_card, trial } = payload;
  const today = new Date().toLocaleDateString("tr-TR", { day: "2-digit", month: "long", year: "numeric" });

  return (
    <div id="oltvia-print-root" aria-hidden>
      <div className="op-head">
        <div className="op-brand">
          <span className="op-logo">OLTVIΛ</span>
          <span className="op-tagline">BEYOND LEARNING</span>
        </div>
        <div className="op-meta">
          <div><strong>{school.name}</strong> ({school.code})</div>
          <div>Rapor tarihi: {today}</div>
        </div>
      </div>

      <h1 className="op-title">Sınav Sonuç Raporu</h1>

      <table className="op-ident">
        <tbody>
          <tr>
            <td><span>Öğrenci</span><strong>{student.full_name}</strong></td>
            <td><span>Okul No</span><strong>{student.student_number ?? "—"}</strong></td>
            <td><span>Sınıf / Şube</span><strong>{student.grade_level ?? "—"} / {student.branch ?? "—"}</strong></td>
            <td><span>Öğretim Yılı</span><strong>{report_card.academic_year}</strong></td>
          </tr>
        </tbody>
      </table>

      {/* Okul karnesi */}
      {report_card.terms.map((term) => (
        <section className="op-section" key={term.term}>
          <h2>{term.label} — Okul Sınavları</h2>
          <table className="op-table">
            <thead>
              <tr>
                <th>Ders</th><th>1. Yazılı</th><th>2. Yazılı</th><th>1. Perf.</th><th>2. Perf.</th>
                <th>Ders Ort.</th><th>Sınıf Ort.</th>
              </tr>
            </thead>
            <tbody>
              {term.subjects.map((s) => (
                <tr key={s.subject_name}>
                  <td className="op-left">{s.subject_name}</td>
                  <td>{s.written[0]?.score?.toFixed(0) ?? "—"}</td>
                  <td>{s.written[1]?.score?.toFixed(0) ?? "—"}</td>
                  <td>{s.performance[0]?.score?.toFixed(0) ?? "—"}</td>
                  <td>{s.performance[1]?.score?.toFixed(0) ?? "—"}</td>
                  <td><strong>{s.subject_average?.toFixed(2) ?? "—"}</strong></td>
                  <td>{s.class_average?.toFixed(2) ?? "—"}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td className="op-left" colSpan={5}>Dönem Ortalaması</td>
                <td><strong>{term.term_average?.toFixed(2) ?? "—"}</strong></td>
                <td>{term.class_average?.toFixed(2) ?? "—"}</td>
              </tr>
            </tfoot>
          </table>
          <p className="op-note"><strong>Belge Durumu:</strong> {term.certificate.label} — {term.certificate.reason}</p>
        </section>
      ))}

      {/* Deneme analizi */}
      {trial && (
        <section className="op-section op-break">
          <h2>{trial.exam.name} — {trial.exam.exam_type} Analizi</h2>
          <p className="op-note">
            {new Date(trial.exam.exam_date).toLocaleDateString("tr-TR")} • {trial.exam.publisher ?? "—"} •
            Toplam Net: <strong>{trial.totals.net.toFixed(2)}</strong> •
            Puan: <strong>{trial.score?.toFixed(2) ?? "—"}</strong>
          </p>

          <h3>Ders Bazlı Net Dökümü</h3>
          <table className="op-table">
            <thead>
              <tr><th>Ders</th><th>Soru</th><th>Doğru</th><th>Yanlış</th><th>Boş</th><th>Net</th><th>Sınıf Ort.</th></tr>
            </thead>
            <tbody>
              {trial.sections.map((s) => (
                <tr key={s.section_code}>
                  <td className="op-left">{s.section_name}</td>
                  <td>{s.total_questions}</td><td>{s.correct_count}</td><td>{s.wrong_count}</td><td>{s.blank_count}</td>
                  <td><strong>{s.net.toFixed(2)}</strong></td>
                  <td>{s.class_avg_net?.toFixed(2) ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h3>Sıralamalar</h3>
          <table className="op-table">
            <thead><tr><th>Kademe</th><th>Sıra</th><th>Katılımcı</th><th>Dilim</th></tr></thead>
            <tbody>
              {(["class", "school", "district", "province", "country"] as const).map((k) => {
                const r = trial.rankings[k];
                return (
                  <tr key={k}>
                    <td className="op-left">{r.label}</td>
                    <td>{r.rank?.toLocaleString("tr-TR") ?? "—"}</td>
                    <td>{r.total?.toLocaleString("tr-TR") ?? "—"}</td>
                    <td>{r.percentile !== null ? `İlk %${r.percentile.toFixed(2)}` : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <h3>Risk Durumu: {trial.risk.label}</h3>
          <ul className="op-list">
            {trial.risk.signals.map((s, i) => <li key={i}>{s}</li>)}
          </ul>

          <h3>En Çok Yanlış Yapılan Konular</h3>
          <table className="op-table">
            <thead><tr><th>Ders</th><th>Konu</th><th>Kazanım</th><th>Yanlış</th><th>Başarı</th></tr></thead>
            <tbody>
              {trial.most_wrong_topics.map((t, i) => (
                <tr key={i}>
                  <td className="op-left">{t.section_name}</td>
                  <td className="op-left">{t.topic_name}</td>
                  <td>{t.outcome_code ?? "—"}</td>
                  <td>{t.wrong_count}</td>
                  <td>%{t.accuracy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <div className="op-foot">
        OLTVIA Eğitim Ekosistemi • Bu rapor {today} tarihinde {school.name} verileriyle otomatik oluşturulmuştur.
      </div>
    </div>
  );
}

/** Yazdırma düzeninin stili — ekranda gizli, baskıda A4. */
const PRINT_STYLES = `
#oltvia-print-root { display: none; }
@media print {
  body > *:not(#oltvia-print-portal) { display: none !important; }
  #oltvia-print-portal, #oltvia-print-root { display: block !important; }
  @page { size: A4; margin: 14mm 12mm; }
  #oltvia-print-root {
    font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
    color: #0D1B2A; background: #fff; font-size: 10.5pt; line-height: 1.45;
  }
  #oltvia-print-root .op-head {
    display: flex; justify-content: space-between; align-items: flex-start;
    border-bottom: 2.5pt solid #415A77; padding-bottom: 7pt; margin-bottom: 14pt;
  }
  #oltvia-print-root .op-logo {
    display: block; font-size: 21pt; font-weight: 900; letter-spacing: 2pt; color: #415A77;
  }
  #oltvia-print-root .op-tagline {
    display: block; font-size: 6.5pt; font-weight: 700; letter-spacing: 2.6pt; color: #677381; margin-top: 1pt;
  }
  #oltvia-print-root .op-meta { text-align: right; font-size: 8.5pt; color: #2E425A; }
  #oltvia-print-root .op-title { font-size: 15pt; font-weight: 800; margin: 0 0 10pt; color: #0D1B2A; }
  #oltvia-print-root .op-ident { width: 100%; border-collapse: collapse; margin-bottom: 14pt; }
  #oltvia-print-root .op-ident td {
    border: 0.75pt solid #DBD5C0; padding: 5pt 7pt; width: 25%; vertical-align: top;
  }
  #oltvia-print-root .op-ident span {
    display: block; font-size: 7pt; text-transform: uppercase; letter-spacing: 0.6pt; color: #677381; margin-bottom: 1.5pt;
  }
  #oltvia-print-root .op-ident strong { font-size: 10pt; }
  #oltvia-print-root .op-section { margin-bottom: 15pt; break-inside: avoid; }
  #oltvia-print-root .op-break { break-before: page; }
  #oltvia-print-root h2 {
    font-size: 11.5pt; font-weight: 800; margin: 0 0 6pt; padding-bottom: 3pt;
    border-bottom: 1pt solid #ECE7D3; color: #415A77;
  }
  #oltvia-print-root h3 { font-size: 10pt; font-weight: 700; margin: 11pt 0 4pt; color: #0D1B2A; }
  #oltvia-print-root .op-table { width: 100%; border-collapse: collapse; font-size: 9pt; }
  #oltvia-print-root .op-table th {
    background: #F7F5E6; border: 0.75pt solid #DBD5C0; padding: 4pt 5pt; font-weight: 700; text-align: center;
  }
  #oltvia-print-root .op-table td {
    border: 0.75pt solid #DBD5C0; padding: 3.5pt 5pt; text-align: center;
  }
  #oltvia-print-root .op-table .op-left { text-align: left; }
  #oltvia-print-root .op-table tfoot td { background: #FBF9F0; font-weight: 700; }
  #oltvia-print-root .op-note { font-size: 9pt; margin: 6pt 0 0; }
  #oltvia-print-root .op-list { font-size: 9pt; margin: 4pt 0 0 14pt; padding: 0; }
  #oltvia-print-root .op-foot {
    margin-top: 16pt; padding-top: 6pt; border-top: 0.75pt solid #ECE7D3;
    font-size: 7.5pt; color: #677381; text-align: center;
  }
}
`;

/* ═══════════════════════════════════════════════════════════════════════════
   Ana bileşen
   ═══════════════════════════════════════════════════════════════════════════ */

export default function OltviaStudentSinavSonuclariView({ ui }: { ui: ExamUi }) {
  const [tab, setTab] = useState<TabKey>("okul");

  const [reportCard, setReportCard] = useState<ReportCard | null>(null);
  const [cardLoading, setCardLoading] = useState(true);

  const [trials, setTrials] = useState<Record<"TYT" | "AYT", TrialListItem[]>>({ TYT: [], AYT: [] });
  const [summaries, setSummaries] = useState<Record<"TYT" | "AYT", TrialSummary | null>>({ TYT: null, AYT: null });
  const [trialsLoading, setTrialsLoading] = useState<Record<"TYT" | "AYT", boolean>>({ TYT: true, AYT: true });

  const [selected, setSelected] = useState<Record<"TYT" | "AYT", string | null>>({ TYT: null, AYT: null });
  const [analyses, setAnalyses] = useState<Record<string, TrialAnalysis>>({});
  const [analysisLoading, setAnalysisLoading] = useState(false);

  const [printPayload, setPrintPayload] = useState<PrintPayload | null>(null);
  const [printing, setPrinting] = useState(false);
  const printRequested = useRef(false);

  // İstek 401/403 döndüğünde "veri yok" göstermek yanıltıcıdır: oturum
  // sorununu ayrı bir durum olarak tutup kullanıcıya doğru nedeni söyleriz.
  const [sessionExpired, setSessionExpired] = useState(false);

  // document.body sunucu tarafında yok; portal yalnızca tarayıcıda kurulur.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  /* ---------------------------------------------------------------- veri */

  const loadReportCard = useCallback(async () => {
    setCardLoading(true);
    try {
      const res = await authFetch("/api/v1/student/exams/school");
      if (res.status === 401 || res.status === 403) {
        setSessionExpired(true);
        return;
      }
      if (res.ok) setReportCard(await res.json());
    } finally {
      setCardLoading(false);
    }
  }, []);

  const loadTrials = useCallback(async (type: "TYT" | "AYT") => {
    setTrialsLoading((p) => ({ ...p, [type]: true }));
    try {
      const res = await authFetch(`/api/v1/student/exams/trials?exam_type=${type}`);
      if (res.status === 401 || res.status === 403) {
        setSessionExpired(true);
        return;
      }
      if (res.ok) {
        const d = await res.json();
        setTrials((p) => ({ ...p, [type]: d.items ?? [] }));
        setSummaries((p) => ({ ...p, [type]: d.summary ?? null }));
        // Varsayılan seçim: en son girilen deneme.
        const last = d.items?.[d.items.length - 1];
        if (last) setSelected((p) => (p[type] ? p : { ...p, [type]: last.result_id }));
      }
    } finally {
      setTrialsLoading((p) => ({ ...p, [type]: false }));
    }
  }, []);

  const loadAnalysis = useCallback(async (resultId: string) => {
    if (analyses[resultId]) return;
    setAnalysisLoading(true);
    try {
      const res = await authFetch(`/api/v1/student/exams/trials/${resultId}`);
      if (res.status === 401 || res.status === 403) {
        setSessionExpired(true);
        return;
      }
      if (res.ok) {
        const d = (await res.json()) as TrialAnalysis;
        setAnalyses((p) => ({ ...p, [resultId]: d }));
      }
    } finally {
      setAnalysisLoading(false);
    }
  }, [analyses]);

  const reloadAll = useCallback(() => {
    setSessionExpired(false);
    setAnalyses({});
    loadReportCard();
    loadTrials("TYT");
    loadTrials("AYT");
  }, [loadReportCard, loadTrials]);

  useEffect(() => {
    loadReportCard();
    loadTrials("TYT");
    loadTrials("AYT");
  }, [loadReportCard, loadTrials]);

  useEffect(() => {
    if (tab === "okul") return;
    const id = selected[tab];
    if (id) loadAnalysis(id);
  }, [tab, selected, loadAnalysis]);

  /* ---------------------------------------------------------------- PDF */

  const handlePrint = useCallback(async () => {
    setPrinting(true);
    try {
      const activeType = tab === "okul" ? null : tab;
      const resultId = activeType ? selected[activeType] : null;
      const qs = resultId ? `?result_id=${resultId}` : "";
      const res = await authFetch(`/api/v1/student/exams/report${qs}`);
      if (!res.ok) return;
      const d = await res.json();
      setPrintPayload({
        student: d.student,
        school: d.school,
        report_card: d.report_card,
        trial: d.trial ?? null,
      });
      printRequested.current = true;
    } finally {
      setPrinting(false);
    }
  }, [tab, selected]);

  // Yazdırma düzeni DOM'a girdikten sonra bir kare bekleyip basılır.
  useEffect(() => {
    if (!printPayload || !printRequested.current) return;
    printRequested.current = false;
    const t = window.setTimeout(() => window.print(), 180);
    return () => window.clearTimeout(t);
  }, [printPayload]);

  /* ---------------------------------------------------------------- görünüm */

  const tabs: { key: TabKey; label: string; icon: React.ElementType }[] = useMemo(
    () => [
      { key: "okul", label: "Okul Sınavları", icon: BookOpenCheck },
      { key: "TYT", label: "TYT Denemeleri", icon: Target },
      { key: "AYT", label: "AYT Denemeleri", icon: GraduationCap },
    ],
    [],
  );

  const activeTrialType = tab === "okul" ? null : tab;
  const activeAnalysis = activeTrialType && selected[activeTrialType] ? analyses[selected[activeTrialType]!] ?? null : null;

  return (
    <>
      <style>{PRINT_STYLES}</style>

      {/* Başlık */}
      <div className="flex items-end justify-between flex-wrap gap-3 mb-5">
        <div>
          <h1 className="text-[26px] font-black tracking-tight leading-tight" style={{ color: ui.tp }}>
            Sınav Sonuçları
          </h1>
          <p className="text-[13px] mt-1" style={{ color: ui.ts }}>
            Okul karnen, TYT / AYT net dökümün, sıralamaların ve kazanım bazlı analizin
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={reloadAll}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12px] font-bold"
            style={{ background: ui.soft, color: ui.tp }}
          >
            <RefreshCw size={14} /> Yenile
          </button>
          <button
            type="button"
            onClick={handlePrint}
            disabled={printing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12px] font-bold transition-all hover:opacity-85 disabled:opacity-60"
            style={{ background: ui.isDark ? "rgba(107,133,159,0.26)" : "var(--c-steel)", color: ui.isDark ? "#F1EDD9" : "#FFFFFF" }}
          >
            {printing ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            Sınav Analizi Çıkar (PDF)
          </button>
        </div>
      </div>

      {/* Sekmeler */}
      <div className="flex items-center gap-2 mb-5 flex-wrap">
        {tabs.map((t) => {
          const active = t.key === tab;
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-bold transition-all"
              style={{
                background: active ? (ui.isDark ? "rgba(107,133,159,0.26)" : "var(--c-steel)") : ui.soft,
                color: active ? (ui.isDark ? "#F1EDD9" : "#FFFFFF") : ui.tp,
              }}
            >
              <Icon size={15} /> {t.label}
            </button>
          );
        })}
      </div>

      {sessionExpired && (
        <Panel ui={ui} className="p-10 text-center">
          <ShieldAlert size={28} className="mx-auto mb-3" style={{ color: ui.isDark ? "var(--c-ochre)" : "#8D4331" }} />
          <p className="text-[15px] font-bold" style={{ color: ui.tp }}>Oturumunun süresi doldu</p>
          <p className="text-[12.5px] mt-1.5 leading-relaxed" style={{ color: ui.ts }}>
            Sonuçların duruyor, ancak görüntülemek için yeniden giriş yapman gerekiyor.
            Güvenlik gereği oturum anahtarı 15 dakikada bir yenilenir.
          </p>
          <div className="flex items-center justify-center gap-2 mt-4">
            <button
              type="button"
              onClick={reloadAll}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[12.5px] font-bold"
              style={{ background: ui.soft, color: ui.tp }}
            >
              <RefreshCw size={14} /> Tekrar dene
            </button>
            <a
              href="/giris?rol=ogrenci"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[12.5px] font-bold"
              style={{ background: ui.isDark ? "rgba(107,133,159,0.26)" : "var(--c-steel)", color: ui.isDark ? "#F1EDD9" : "#FFFFFF" }}
            >
              Giriş yap
            </a>
          </div>
        </Panel>
      )}

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22 }}
          style={{ display: sessionExpired ? "none" : undefined }}
        >
          {tab === "okul" ? (
            <OkulSinavlari ui={ui} data={reportCard} loading={cardLoading} />
          ) : (
            <DenemeAnalizi
              ui={ui}
              examType={tab}
              items={trials[tab]}
              summary={summaries[tab]}
              analysis={activeAnalysis}
              selectedId={selected[tab]}
              onSelect={(id) => setSelected((p) => ({ ...p, [tab]: id }))}
              loading={trialsLoading[tab]}
              analysisLoading={analysisLoading && !activeAnalysis}
              onPrint={handlePrint}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/*
        Yazdırma düzeni — ekranda görünmez.
        DOĞRUDAN document.body'ye portal edilir: yazdırma CSS'i
        `body > *:not(#oltvia-print-portal)` ile uygulamanın geri kalanını
        gizliyor, bu da portal'ın body'nin doğrudan çocuğu olmasını gerektirir.
        React ağacının içinde kalsaydı kendisi de gizlenir ve çıktı boş olurdu.
      */}
      {printPayload && mounted
        ? createPortal(
            <div id="oltvia-print-portal">
              <PrintableReport payload={printPayload} />
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
