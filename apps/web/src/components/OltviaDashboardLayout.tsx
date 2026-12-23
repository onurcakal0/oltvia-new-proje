"use client";
import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import OltviaStudentSidebar, { PortalRole, SidebarTheme } from './OltviaStudentSidebar';
import OltviaStudentHeader from './OltviaStudentHeader';
import OltviaStudentDashboardView from './OltviaStudentDashboardView';
import OltviaSchoolAdminDashboardView from './OltviaSchoolAdminDashboardView';
import OltviaTeacherDashboardView from './OltviaTeacherDashboardView';
import OltviaPanelTools from './OltviaPanelTools';

interface OltviaDashboardLayoutProps {
  role: PortalRole;
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  children?: React.ReactNode;
}

function DashboardLayoutContent({
  role,
  activeTab: controlledActiveTab,
  onTabChange,
  children,
}: OltviaDashboardLayoutProps) {
  const [theme, setTheme] = useState<SidebarTheme | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [focused, setFocused] = useState(false);
  const [internalActiveTab, setInternalActiveTab] = useState('ana-sayfa');

  const activeTab = controlledActiveTab !== undefined ? controlledActiveTab : internalActiveTab;
  const handleTabChange = (next: string) => {
    if (onTabChange) onTabChange(next);
    else setInternalActiveTab(next);
  };

  useEffect(() => {
    const saved = localStorage.getItem('oltvia-theme');
    const initial: SidebarTheme = saved === 'dark' ? 'dark' : 'light';
    setTheme(initial);
    document.documentElement.classList.toggle('dark', initial === 'dark');
    document.documentElement.classList.toggle('light', initial === 'light');

    const handleSwitch = (e: any) => {
      if (e.detail?.tab) {
        handleTabChange(e.detail.tab);
      }
    };
    window.addEventListener('oltvia_switch_tab', handleSwitch);
    return () => window.removeEventListener('oltvia_switch_tab', handleSwitch);
  }, []);

  const handleThemeChange = (next: SidebarTheme) => {
    setTheme(next);
    localStorage.setItem('oltvia-theme', next);
    document.documentElement.classList.toggle('dark', next === 'dark');
    document.documentElement.classList.toggle('light', next === 'light');
  };

  // Kayıtlı tema okunmadan panel çizilmez; koyu temada açık renkli bir an görünmesin.
  if (!theme) return <div className="h-screen bg-[#E9E3DE] dark:bg-[#0D0F14]" />;

  const isDark = theme === 'dark';

  return (
    <div
      className="oltvia-dashboard-numerals relative w-full h-screen overflow-hidden font-sans antialiased transition-colors duration-300"
      style={{ backgroundColor: isDark ? '#0D0F14' : '#E9E3DE' }}
    >
      {/* Cam ve liquid glass efektinin derinlik kazanması için atmosfer ışıkları (GPU blur kırpılması olmadan saf radial-gradient) */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        aria-hidden="true"
        style={{
          backgroundImage: [
            `radial-gradient(58rem 58rem at 55% 10%, rgba(91, 63, 217, ${isDark ? '0.16' : '0.10'}) 0%, rgba(91, 63, 217, ${isDark ? '0.06' : '0.04'}) 38%, transparent 72%)`,
            `radial-gradient(54rem 54rem at 88% 92%, rgba(255, 90, 77, ${isDark ? '0.12' : '0.09'}) 0%, rgba(255, 90, 77, ${isDark ? '0.04' : '0.03'}) 40%, transparent 72%)`,
          ].join(', '),
        }}
      />

      <OltviaPanelTools role={role} isDark={isDark} onFocusChange={setFocused} />

      {/* Odak modunda menüler ve panel gizlenir; durumları korunur. */}
      <div style={{ visibility: focused ? 'hidden' : undefined }}>
      {/* Üst Header Bar */}
      <OltviaStudentHeader
        theme={theme}
        onThemeChange={handleThemeChange}
        isExpanded={isExpanded}
        role={role}
        onTabChange={handleTabChange}
      />

      {/* Sol Yüzen Menü Sidebar */}
      <OltviaStudentSidebar
        theme={theme}
        onThemeChange={handleThemeChange}
        isExpanded={isExpanded}
        onExpandChange={setIsExpanded}
        role={role}
        activeTab={activeTab}
        onTabChange={handleTabChange}
      />

      {children ? (
        <main className={`relative z-10 w-full h-full pt-[88px] ${isExpanded ? 'pl-[332px]' : 'pl-[116px]'} pr-8 pb-6 overflow-y-auto transition-all duration-300`}>
          {children}
        </main>
      ) : role === 'ogrenci' ? (
        <OltviaStudentDashboardView
          activeTab={activeTab}
          theme={theme}
          isExpanded={isExpanded}
        />
      ) : role === 'ogretmen' ? (
        <OltviaTeacherDashboardView
          activeTab={activeTab}
          theme={theme}
          isExpanded={isExpanded}
        />
      ) : role === 'yonetim' || role === 'idare' ? (
        <main className={`relative z-10 w-full h-full pt-[88px] ${isExpanded ? 'pl-[332px]' : 'pl-[116px]'} pr-8 pb-6 overflow-y-auto transition-all duration-300`}>
          <OltviaSchoolAdminDashboardView />
        </main>
      ) : null}
      </div>
    </div>
  );
}

export default function OltviaDashboardLayout(props: OltviaDashboardLayoutProps) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0D0F14]" />}>
      <DashboardLayoutContent {...props} />
    </Suspense>
  );
}
