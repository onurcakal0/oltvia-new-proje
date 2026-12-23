"use client";
import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, CalendarDays, GraduationCap, MessageCircle, Search, Send, Timer, User, type LucideIcon } from 'lucide-react';
import { authFetchJson } from '@/lib/authFetch';
import { focusContext, goTab, openTool } from '@/lib/panelTools';
import type { AiCardUi } from './OltviaAiChatCard';
import type { TeacherStudent } from './OltviaInterventionForm';
import { ROLE_CONFIGS } from './OltviaStudentSidebar';

export interface PaletteItem {
  id: string;
  group: string;
  label: string;
  detail?: string;
  /** Etikette geçmeyen ama aranabilecek sözcükler. */
  keywords?: string;
  icon: React.ElementType | LucideIcon;
  run: () => void;
}

/** Türkçe karakter ve büyük/küçük harf farkını yok sayar: "TÜREV" ile "turev" eşleşir. */
const fold = (s: string) =>
  s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');

/** Bütün sözcükler geçmelidir. Etiketin başındaki eşleşme öne alınır. */
function search(items: PaletteItem[], query: string): PaletteItem[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return items.filter((i) => i.group !== 'Öğrenciler').slice(0, 14);
  return items
    .map((item, order) => {
      const label = fold(item.label);
      const all = `${label} ${fold(item.detail ?? '')} ${fold(item.keywords ?? '')}`;
      if (!words.every((w) => all.includes(w))) return null;
      const score = label.startsWith(words[0]) ? 0 : words.every((w) => label.includes(w)) ? 1 : 2;
      return { item, score, order };
    })
    .filter((r): r is { item: PaletteItem; score: number; order: number } => r !== null)
    .sort((a, b) => a.score - b.score || a.order - b.order)
    .map((r) => r.item)
    .slice(0, 24);
}

export type PaletteRole = keyof typeof ROLE_CONFIGS;

/** Rolün menüsü, sınıfları, öğrencileri, dersleri ve ödevlerinden aranabilir liste kurar. */
export function usePaletteItems(role: PaletteRole, open: boolean, students: TeacherStudent[] | null): PaletteItem[] {
  const [remote, setRemote] = useState<PaletteItem[]>([]);

  useEffect(() => {
    if (!open) return;
    let stale = false;
    const load = async () => {
      if (role === 'ogretmen') {
        const hws = await authFetchJson<Array<{ id: string; title: string; due_date: string }>>('/api/v1/teacher/homeworks');
        return (hws ?? []).map((h) => ({
          id: `odev:${h.id}`, group: 'Ödevler', label: h.title, icon: BookOpen,
          detail: `Son teslim ${new Date(h.due_date).toLocaleDateString('tr-TR')}`, run: () => goTab('odev-takip'),
        }));
      }
      if (role !== 'ogrenci') return [];
      const [plan, staff] = await Promise.all([
        authFetchJson<{ schedule: Array<{ subject_name: string; teacher_name: string | null }> }>('/api/v1/student/timetable'),
        authFetchJson<{ class_teachers: Array<{ id: string; full_name: string; subject: string }> }>('/api/v1/student/teachers'),
      ]);
      const lessons = new Map((plan?.schedule ?? []).map((l) => [l.subject_name, l.teacher_name]));
      return [
        ...Array.from(lessons, ([name, teacher]) => ({
          id: `ders:${name}`, group: 'Dersler', label: name, detail: teacher ?? undefined, icon: BookOpen, run: () => goTab('ders-programi'),
        })),
        ...(staff?.class_teachers ?? []).map((t) => ({
          id: `ogretmen:${t.id}`, group: 'Öğretmenler', label: t.full_name, detail: t.subject, keywords: 'mesaj soru sor', icon: User, run: () => goTab('ogretmenler'),
        })),
      ];
    };
    load().then((items) => { if (!stale) setRemote(items); });
    return () => { stale = true; };
  }, [role, open]);

  return useMemo(() => {
    const pages: PaletteItem[] = ROLE_CONFIGS[role].navItems.map((n) => ({
      id: `sayfa:${n.id}`, group: 'Sayfalar', label: n.label, icon: n.icon, run: () => goTab(n.id),
    }));

    if (role === 'ogrenci') {
      const integral = { title: 'İleri Matematik: İntegral', note: '2 test çöz, yanlışları işaretle', stepIndex: 2 };
      return [
        { id: 'odak', group: 'İşlemler', label: 'Odak modunu başlat', detail: integral.title, keywords: 'pomodoro 25 dakika çalış şimdi başla', icon: Timer, run: () => openTool('focus', integral) },
        { id: 'sor', group: 'İşlemler', label: "OLTVAI'a sor", detail: 'İntegral', keywords: 'yapay zeka soru ipucu', icon: MessageCircle, run: () => openTool('assistant', focusContext(integral)) },
        ...['Dalga Mekaniği Soru Seti', 'Asit-Baz Çalışma Föyü'].map((t) => ({
          id: `gorev:${t}`, group: 'Ödevler', label: t, keywords: 'ödev görev fizik kimya', icon: BookOpen, run: () => goTab('gorevler-odevler'),
        })),
        ...pages, ...remote,
      ];
    }
    if (role !== 'ogretmen') return pages;

    const branches = Array.from(new Set((students ?? []).map((s) => s.branch_name)));
    return [
      ...branches.flatMap((b): PaletteItem[] => [
        { id: `sinif:${b}`, group: 'Sınıflar', label: `${b} sınıfına mesaj gönder`, detail: `${(students ?? []).filter((s) => s.branch_name === b).length} öğrenci`, keywords: 'şube duyuru', icon: Send, run: () => openTool('intervention', { branch: b, topic: 'Matematik', kind: 'message' }) },
        // Yoklama ekranı henüz yok; arayan öğretmen sınıfın ders programına yönlenir.
        { id: `program:${b}`, group: 'Sınıflar', label: `${b} ders programı`, keywords: 'yoklama ders saat', icon: CalendarDays, run: () => goTab('ders-programi') },
        { id: `test:${b}`, group: 'Ödevler', label: `${b} için Türev tekrar testi`, detail: 'Sınıfa ata', keywords: 'ödev ödevi gönder', icon: BookOpen, run: () => openTool('intervention', { branch: b, topic: 'Türev', kind: 'test' }) },
      ]),
      ...(students ?? []).map((s): PaletteItem => ({
        id: `ogrenci:${s.id}`, group: 'Öğrenciler', label: s.full_name, detail: `${s.branch_name} · ${s.student_number}`, keywords: 'profil öğrenci mesaj etüt', icon: GraduationCap,
        run: () => openTool('intervention', { studentName: s.full_name, branch: s.branch_name, topic: 'Matematik', kind: 'message' }),
      })),
      ...pages, ...remote,
    ];
  }, [role, students, remote]);
}

export default function OltviaCommandPalette({ ui, items, placeholder, onClose }: { ui: AiCardUi; items: PaletteItem[]; placeholder: string; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const returnTo = useRef<Element | null>(null);
  const uid = useId();
  const results = useMemo(() => search(items, query), [items, query]);
  // Aynı grup bir arada kalsın diye sonuçlar grubun ilk göründüğü sıraya dizilir.
  const ordered = useMemo(() => {
    const groups = Array.from(new Set(results.map((r) => r.group)));
    return groups.flatMap((g) => results.filter((r) => r.group === g));
  }, [results]);

  useEffect(() => {
    returnTo.current = document.activeElement;
    return () => { if (returnTo.current instanceof HTMLElement) returnTo.current.focus({ preventScroll: true }); };
  }, []);
  useEffect(() => { setActive(0); }, [query]);
  useEffect(() => { listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }); }, [active, ordered]);

  const run = (item: PaletteItem | undefined) => {
    if (!item) return;
    returnTo.current = null;
    onClose();
    item.run();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); onClose(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (ordered.length) setActive((i) => (i + (e.key === 'ArrowDown' ? 1 : -1) + ordered.length) % ordered.length);
    } else if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); run(ordered[active]); }
    else if (e.key === 'Tab') e.preventDefault();
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[12vh]" style={{ background: ui.isDark ? 'rgba(5,6,10,0.6)' : 'rgba(26,29,36,0.28)' }} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <motion.div
        role="dialog" aria-modal="true" aria-label="Ara ve git"
        initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.14 }}
        className="w-full max-w-[40rem] rounded-[24px] overflow-hidden"
        style={{ ...ui.glass, background: ui.isDark ? 'rgba(20,22,31,0.97)' : 'rgba(255,255,255,0.98)', border: `1px solid ${ui.line}`, boxShadow: '0 40px 90px -24px rgba(0,0,0,0.5)' }}
        onKeyDown={onKeyDown}
      >
        <div className="flex items-center gap-3 px-5 h-[60px]" style={{ borderBottom: `1px solid ${ui.line}` }}>
          <Search size={19} style={{ color: ui.ts }} />
          <input
            autoFocus
            role="combobox" aria-expanded="true" aria-controls={uid} aria-activedescendant={ordered[active] ? `${uid}-${active}` : undefined}
            value={query} onChange={(e) => setQuery(e.target.value)} placeholder={placeholder}
            className="flex-1 bg-transparent outline-none text-[17px]" style={{ color: ui.tp }}
          />
          <kbd className="text-[12px] font-semibold px-2 py-1 rounded-md" style={{ color: ui.ts, background: ui.soft }}>Esc</kbd>
        </div>
        <div ref={listRef} id={uid} role="listbox" aria-label="Sonuçlar" className="max-h-[min(26rem,60vh)] overflow-y-auto p-2">
          {ordered.length === 0 && <p className="px-4 py-8 text-center text-[15px]" style={{ color: ui.ts }}>“{query}” için sonuç yok.</p>}
          {ordered.map((item, i) => (
            <React.Fragment key={item.id}>
              {item.group !== ordered[i - 1]?.group && <p role="presentation" className="px-3 pt-3 pb-1.5 text-[13px] font-semibold" style={{ color: ui.ts }}>{item.group}</p>}
              <div
                role="option" id={`${uid}-${i}`} aria-selected={i === active}
                onMouseMove={() => setActive(i)} onClick={() => run(item)}
                className="flex items-center gap-3 px-3 h-11 rounded-xl cursor-pointer"
                style={{ background: i === active ? (ui.isDark ? 'rgba(139,92,246,0.22)' : 'rgba(91,63,217,0.10)') : 'transparent' }}
              >
                <item.icon size={18} strokeWidth={1.9} style={{ color: ui.ts }} />
                <span className="text-[15px] font-medium truncate" style={{ color: ui.tp }}>{item.label}</span>
                {item.detail && <span className="ml-auto pl-3 text-[13px] truncate tabular-nums" style={{ color: ui.ts }}>{item.detail}</span>}
              </div>
            </React.Fragment>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
