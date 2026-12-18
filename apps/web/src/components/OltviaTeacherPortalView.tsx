"use client";
import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageSquareText } from 'lucide-react';
import OltviaMessagesInbox, { MessagingUi } from './OltviaMessaging';
import { SidebarTheme } from './OltviaStudentSidebar';

/**
 * Öğretmen portalı içerik alanı.
 * Şimdilik yalnızca "Mesajlar" (öğrenci gelen kutusu) tasarlandı; diğer sekmeler sırayla eklenecek.
 */
export default function OltviaTeacherPortalView({
  activeTab,
  theme,
  isExpanded,
}: {
  activeTab: string;
  theme: SidebarTheme;
  isExpanded: boolean;
}) {
  const isDark = theme === 'dark';

  const ui: MessagingUi = {
    isDark,
    glass: {
      background: isDark
        ? 'linear-gradient(135deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0.025) 100%)'
        : 'linear-gradient(135deg, rgba(255,255,255,0.86) 0%, rgba(255,255,255,0.58) 100%)',
      border: isDark ? '1px solid rgba(255,255,255,0.10)' : '1px solid rgba(255,255,255,0.95)',
      boxShadow: isDark
        ? '0 12px 36px -8px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.14)'
        : '0 10px 30px -8px rgba(26,29,36,0.09), inset 0 1px 0 rgba(255,255,255,1)',
      backdropFilter: 'blur(14px) saturate(145%)',
      WebkitBackdropFilter: 'blur(14px) saturate(145%)',
    },
    tp: isDark ? '#F3F5F8' : '#1A1D24',
    ts: isDark ? 'rgba(243,245,248,0.58)' : 'rgba(26,29,36,0.58)',
    tm: isDark ? 'rgba(243,245,248,0.38)' : 'rgba(26,29,36,0.40)',
    line: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(26,29,36,0.08)',
    soft: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(26,29,36,0.06)',
  };

  const isMessages = activeTab === 'mesajlar';

  return (
    <div
      className="absolute top-[84px] bottom-0 left-0 right-0 overflow-y-auto overflow-x-hidden pt-4 pb-10 transition-all duration-300 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full"
      style={{
        paddingLeft: isExpanded ? '332px' : '116px',
        paddingRight: isExpanded ? '48px' : '36px',
      }}
    >
      <div className="max-w-[1360px] mx-auto w-full px-2 sm:px-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            {isMessages ? (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight" style={{ color: ui.tp }}>
                    Mesajlar
                  </h1>
                  <p className="text-xs sm:text-sm font-medium mt-1 max-w-2xl" style={{ color: ui.ts }}>
                    Öğrencilerinden gelen soruları yanıtla. Fotoğraf, video ve ses kaydı da gönderebilirsin.
                  </p>
                </div>
                <OltviaMessagesInbox ui={ui} viewer="teacher" />
              </div>
            ) : (
              <div className="rounded-[22px] p-10 text-center" style={ui.glass}>
                <div
                  className="w-14 h-14 mx-auto rounded-full flex items-center justify-center mb-4"
                  style={{ background: 'rgba(255,90,77,0.12)', color: '#FF5A4D' }}
                >
                  <MessageSquareText size={22} />
                </div>
                <p className="text-[14px] font-extrabold" style={{ color: ui.tp }}>
                  Bu bölüm henüz hazır değil
                </p>
                <p className="text-[12px] font-medium mt-1" style={{ color: ui.ts }}>
                  Şimdilik sol menüden <b>Mesajlar</b> sekmesini kullanabilirsin.
                </p>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
