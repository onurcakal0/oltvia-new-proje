"use client";
import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Loader2, Send, X } from 'lucide-react';
import { authFetch } from '@/lib/authFetch';
import type { InterventionKind, InterventionTarget } from '@/lib/panelTools';
import type { AiCardUi } from './OltviaAiChatCard';

export interface TeacherStudent {
  id: string;
  full_name: string;
  student_number: string;
  branch_id: string;
  branch_name: string;
}

const KINDS: Array<{ id: InterventionKind; label: string; send: string; sent: string }> = [
  { id: 'message', label: 'Mesaj', send: 'Mesajı gönder', sent: 'Mesaj gönderildi' },
  { id: 'etut', label: 'Etüt', send: 'Etüde davet et', sent: 'Etüt daveti gönderildi' },
  { id: 'test', label: 'Tekrar testi', send: 'Testi ata', sent: 'Tekrar testi atandı' },
];

interface Draft { title: string; text: string }

function drafts({ studentName, topic }: InterventionTarget): Record<InterventionKind, Draft> {
  const hello = studentName ? `Merhaba ${studentName.split(' ')[0]}, ` : 'Merhaba, ';
  return {
    message: { title: `${topic} hakkında`, text: `${hello}son çalışmalarını inceledim. ${topic} konusunda sana nasıl destek olabileceğimi konuşalım mı?` },
    etut: { title: `Etüt: ${topic}`, text: `${hello}${topic} çalışmak için seni etüde bekliyorum. Takıldığın soruları yanında getir.` },
    test: { title: `Tekrar testi: ${topic}`, text: `${hello}${topic} için 12 soruluk tekrar testini çöz ve yanlışlarını işaretle. Sonucu derste birlikte değerlendirelim.` },
  };
}

/** Yarın 15.30, `datetime-local` biçiminde. */
function defaultSlot(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T15:30`;
}

const formatSlot = (v: string) =>
  new Date(v).toLocaleString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long', hour: '2-digit', minute: '2-digit' });

/** Öğretmenin seçili öğrenciye veya sınıfa mesaj, etüt daveti ya da tekrar testi göndermesi. */
export default function OltviaInterventionForm({
  ui,
  target,
  students,
  onClose,
}: {
  ui: AiCardUi;
  target: InterventionTarget;
  /** `null`: liste henüz yüklenmedi veya alınamadı. */
  students: TeacherStudent[] | null;
  onClose: () => void;
}) {
  const [kind, setKind] = useState(target.kind);
  const [byKind, setByKind] = useState(() => drafts(target));
  const [slot, setSlot] = useState(defaultSlot);
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setKind(target.kind);
    setByKind(drafts(target));
    setState('idle');
    setError(null);
  }, [target]);

  const recipients = useMemo(
    () => (students ?? []).filter((s) => s.branch_name === target.branch && (!target.studentName || s.full_name === target.studentName)),
    [students, target],
  );
  const meta = KINDS.find((k) => k.id === kind)!;
  const draft = byKind[kind];
  const edit = (patch: Partial<Draft>) => {
    setState('idle');
    setByKind((prev) => ({ ...prev, [kind]: { ...prev[kind], ...patch } }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state === 'sending' || recipients.length === 0) return;
    setState('sending');
    setError(null);
    try {
      const res = await authFetch('/api/v1/teacher/interventions', {
        method: 'POST',
        body: JSON.stringify({
          student_user_ids: recipients.map((s) => s.id),
          kind,
          title: draft.title,
          text: kind === 'etut' ? `${draft.text}\nZaman: ${formatSlot(slot)}` : draft.text,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(typeof body?.detail === 'string' ? body.detail : `Sunucu ${res.status} döndürdü.`);
      }
      setState('sent');
      if (target.studentName) {
        const record = {
          kind,
          label: meta.sent,
          time: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
        };
        try {
          const prev = JSON.parse(sessionStorage.getItem('oltvia_risk_actions_v1') || '{}');
          prev[target.studentName] = record;
          sessionStorage.setItem('oltvia_risk_actions_v1', JSON.stringify(prev));
        } catch {
          // ignore
        }
        window.dispatchEvent(
          new CustomEvent('oltvia_intervention_sent', {
            detail: { studentName: target.studentName, ...record },
          }),
        );
      }
    } catch (err) {
      setState('idle');
      setError(err instanceof Error && err.message !== 'Failed to fetch' ? err.message : 'Sunucuya ulaşılamadı.');
    }
  };

  const field = 'w-full rounded-2xl px-4 py-3 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-[#6B859F]';
  const fieldStyle = { color: ui.tp, background: ui.soft, border: `1px solid ${ui.line}`, colorScheme: ui.isDark ? 'dark' : 'light' } as React.CSSProperties;

  return (
    <form onSubmit={submit} className="h-full flex flex-col p-6 overflow-y-auto">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-[22px] font-bold tracking-tight" style={{ color: ui.tp }}>{target.studentName ?? `${target.branch} sınıfı`}</h2>
          <p className="text-[14px] mt-1" style={{ color: ui.ts }}>
            {target.studentName ? target.branch : students ? `${recipients.length} öğrenci` : 'Öğrenciler yükleniyor'}
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label="Kapat" className="w-9 h-9 rounded-full grid place-items-center active:scale-95 transition-transform" style={{ color: ui.tp, background: ui.soft }}><X size={16} /></button>
      </div>

      <div role="group" aria-label="Gönderim türü" className="mt-6 grid grid-cols-3 p-1 rounded-2xl" style={{ background: ui.soft }}>
        {KINDS.map((k) => (
          <button
            key={k.id}
            type="button"
            aria-pressed={k.id === kind}
            onClick={() => { setKind(k.id); setState('idle'); setError(null); }}
            className="h-10 rounded-xl text-[14px] font-semibold transition-colors"
            style={k.id === kind ? { background: 'var(--c-action)', color: '#fff' } : { color: ui.tp }}
          >
            {k.label}
          </button>
        ))}
      </div>

      <label className="mt-5 block text-[14px] font-semibold" style={{ color: ui.tp }}>
        Başlık
        <input required minLength={3} maxLength={120} value={draft.title} onChange={(e) => edit({ title: e.target.value })} className={field + ' mt-2 font-normal'} style={fieldStyle} />
      </label>
      {kind === 'etut' && (
        <label className="mt-4 block text-[14px] font-semibold" style={{ color: ui.tp }}>
          Gün ve saat
          <input required type="datetime-local" value={slot} onChange={(e) => { setSlot(e.target.value); setState('idle'); }} className={field + ' mt-2 font-normal'} style={fieldStyle} />
        </label>
      )}
      <label className="mt-4 block text-[14px] font-semibold" style={{ color: ui.tp }}>
        Metin
        <textarea required minLength={3} maxLength={1800} rows={6} value={draft.text} onChange={(e) => edit({ text: e.target.value })} className={field + ' mt-2 font-normal leading-relaxed resize-none'} style={fieldStyle} />
      </label>

      <div className="mt-auto pt-6">
        <p role="status" className="min-h-6 mb-3 text-[14px] font-medium flex items-center gap-2" style={{ color: state === 'sent' ? (ui.isDark ? 'var(--c-sage)' : '#576C5B') : ui.isDark ? '#E3B4A5' : '#9A4A36' }}>
          {state === 'sent' && <><CheckCircle2 size={17} /> {meta.sent}{recipients.length > 1 ? `: ${recipients.length} öğrenci` : ''}</>}
          {error}
          {!error && students && recipients.length === 0 && 'Bu öğrenci sınıf listenizde yok; gönderim yapılamaz.'}
        </p>
        <button
          type="submit"
          disabled={state !== 'idle' || recipients.length === 0}
          className="w-full h-12 rounded-2xl inline-flex items-center justify-center gap-2 text-[15px] font-semibold text-white disabled:opacity-50 active:scale-[0.99] transition-transform"
          style={{ background: 'var(--c-action)' }}
        >
          {state === 'sending' ? <Loader2 size={17} className="animate-spin" /> : <Send size={16} />} {meta.send}
        </button>
      </div>
    </form>
  );
}
