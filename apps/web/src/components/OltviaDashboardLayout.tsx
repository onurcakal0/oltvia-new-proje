"use client";
import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import OltviaStudentSidebar, { PortalRole, SidebarTheme } from './OltviaStudentSidebar';
import OltviaStudentHeader from './OltviaStudentHeader';
import OltviaStudentDashboardView from './OltviaStudentDashboardView';
import OltviaSchoolAdminDashboardView from './OltviaSchoolAdminDashboardView';
import OltviaTeacherDashboardView from './OltviaTeacherDashboardView';
import OltviaParentDashboardView from './OltviaParentDashboardView';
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
  if (!theme) return <div className="h-screen bg-[#EBF1F7] dark:bg-[#0D1B2A]" />;

  const isDark = theme === 'dark';

  return (
    <div
      className="oltvia-dashboard-numerals relative w-full h-screen overflow-hidden font-sans antialiased transition-colors duration-300"
      style={{
        backgroundColor: isDark ? '#0D1B2A' : '#EBF1F7',
        backgroundImage: isDark
          ? undefined
          : 'radial-gradient(ellipse 65% 55% at 12% 8%, rgba(44,88,134,0.18), transparent 62%), radial-gradient(ellipse 55% 50% at 88% 22%, rgba(64,122,152,0.14), transparent 58%), radial-gradient(ellipse 60% 50% at 74% 92%, rgba(162,121,53,0.10), transparent 58%)',
      }}
    >
      <div className="oltvia-wave absolute inset-0" aria-hidden="true" />

      <OltviaPanelTools role={role} isDark={isDark} onFocusChange={setFocused} />

      {/* Odak modunda menüler ve panel gizlenir; durumları korunur. */}
      <div className="w-full h-full" style={{ visibility: focused ? 'hidden' : undefined }}>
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
        <main
          data-oltvia-scroller="true"
          className={`absolute top-[84px] bottom-0 left-0 right-0 z-10 overflow-y-auto overflow-x-hidden pt-4 pb-10 ${isExpanded ? 'pl-[332px]' : 'pl-[116px]'} pr-8 transition-all duration-300`}
        >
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
      ) : role === 'veli' ? (
        <OltviaParentDashboardView
          activeTab={activeTab}
          theme={theme}
          isExpanded={isExpanded}
        />
      ) : role === 'yonetim' || role === 'idare' ? (
        <main
          data-oltvia-scroller="true"
          className={`absolute top-[84px] bottom-0 left-0 right-0 z-10 overflow-y-auto overflow-x-hidden pt-4 pb-10 ${isExpanded ? 'pl-[332px]' : 'pl-[116px]'} pr-8 transition-all duration-300`}
        >
          <OltviaSchoolAdminDashboardView />
        </main>
      ) : null}
      </div>
    </div>
  );
}

export default function OltviaDashboardLayout(props: OltviaDashboardLayoutProps) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0D1B2A]" />}>
      <DashboardLayoutContent {...props} />
    </Suspense>
  );
}
