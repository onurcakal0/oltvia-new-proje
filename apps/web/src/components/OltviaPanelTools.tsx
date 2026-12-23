"use client";
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { authFetchJson } from '@/lib/authFetch';
import { onTool, type AssistantContext, type InterventionTarget } from '@/lib/panelTools';
import OltviaAiChatCard, { type AiCardUi } from './OltviaAiChatCard';
import OltviaCommandPalette, { usePaletteItems, type PaletteRole } from './OltviaCommandPalette';
import OltviaFocusMode, { loadFocusSession, newFocusSession, saveFocusSession, type FocusSession } from './OltviaFocusMode';
import OltviaInterventionForm, { type TeacherStudent } from './OltviaInterventionForm';
import { ROLE_CONFIGS, type PortalRole } from './OltviaStudentSidebar';

type Drawer = { kind: 'assistant'; context: AssistantContext } | { kind: 'intervention'; target: InterventionTarget };

/** Panelin ortak araçlarını tek yerde açar: OLTVAI çekmecesi, müdahale formu, komut paleti ve odak modu. */
export default function OltviaPanelTools({ role, isDark, onFocusChange }: { role: PortalRole; isDark: boolean; onFocusChange: (focused: boolean) => void }) {
  const [drawer, setDrawer] = useState<Drawer | null>(null);
  const [palette, setPalette] = useState(false);
  const [focus, setFocus] = useState<FocusSession | null>(null);
  const [students, setStudents] = useState<TeacherStudent[] | null>(null);
  const panelRef = useRef<HTMLElement>(null);
  const roleKey: PaletteRole = role === 'idare' ? 'yonetim' : (role as PaletteRole);
  const items = usePaletteItems(roleKey, palette, students);

  const ui = useMemo<AiCardUi>(() => ({
    isDark,
    glass: {
      background: isDark ? 'rgba(20,22,31,0.94)' : 'rgba(255,255,255,0.95)',
      border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(26,29,36,0.10)',
      boxShadow: isDark ? '0 30px 80px -20px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.14)' : '0 30px 80px -24px rgba(26,29,36,0.32), inset 0 1px 0 #fff',
      backdropFilter: 'blur(24px) saturate(160%)',
      WebkitBackdropFilter: 'blur(24px) saturate(160%)',
    },
    tp: isDark ? '#F3F5F8' : '#1A1D24',
    ts: isDark ? 'rgba(243,245,248,0.72)' : 'rgba(26,29,36,0.72)',
    tm: isDark ? 'rgba(243,245,248,0.62)' : 'rgba(26,29,36,0.65)',
    line: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(26,29,36,0.10)',
    soft: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(26,29,36,0.055)',
  }), [isDark]);

  const changeFocus = useCallback((next: FocusSession | null) => {
    setFocus(next);
    saveFocusSession(next);
    onFocusChange(next !== null);
  }, [onFocusChange]);

  useEffect(() => {
    const offs = [
      onTool('assistant', (context) => setDrawer({ kind: 'assistant', context })),
      onTool('intervention', (target) => setDrawer({ kind: 'intervention', target })),
      onTool('palette', () => setPalette(true)),
      onTool('focus', (task) => { setDrawer(null); changeFocus(newFocusSession(task)); }),
    ];
    return () => offs.forEach((off) => off());
  }, [changeFocus]);

  useEffect(() => {
    const saved = role === 'ogrenci' ? loadFocusSession() : null;
    if (saved) changeFocus(saved);
  }, [role, changeFocus]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (!focus) setPalette((v) => !v);
      } else if (e.key === 'Escape' && !palette) setDrawer(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focus, palette]);

  // Öğrenci listesi ilk gerektiğinde yüklenir; alınamadıysa bir sonraki açılışta yeniden denenir.
  const needsStudents = role === 'ogretmen' && students === null && (palette || drawer?.kind === 'intervention');
  useEffect(() => {
    if (!needsStudents) return;
    let stale = false;
    authFetchJson<TeacherStudent[]>('/api/v1/teacher/students').then((list) => { if (!stale && list) setStudents(list); });
    return () => { stale = true; };
  }, [needsStudents]);

  useEffect(() => { if (drawer) panelRef.current?.focus(); }, [drawer]);

  return (
    <>
      <AnimatePresence>
        {drawer && (
          <motion.aside
            key="drawer"
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-label={drawer.kind === 'assistant' ? `OLTVAI: ${drawer.context.title}` : 'Öğrenciye gönder'}
            initial={{ x: '105%' }} animate={{ x: 0 }} exit={{ x: '105%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 36 }}
            className="fixed z-[70] top-3 bottom-3 right-3 w-[min(27.5rem,calc(100vw-1.5rem))] rounded-[28px] overflow-hidden outline-none"
            style={ui.glass}
          >
            {drawer.kind === 'assistant' ? (
              <OltviaAiChatCard key={drawer.context.id} ui={ui} variant="panel" context={drawer.context} onClose={() => setDrawer(null)} />
            ) : (
              <OltviaInterventionForm ui={ui} target={drawer.target} students={students} onClose={() => setDrawer(null)} />
            )}
          </motion.aside>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {focus && <OltviaFocusMode key={focus.task.title} ui={ui} session={focus} onChange={changeFocus} onExit={() => changeFocus(null)} />}
      </AnimatePresence>
      {palette && <OltviaCommandPalette ui={ui} items={items} placeholder={ROLE_CONFIGS[roleKey].searchPlaceholder} onClose={() => setPalette(false)} />}
    </>
  );
}
