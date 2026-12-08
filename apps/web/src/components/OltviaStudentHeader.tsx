"use client";
import React, { useEffect, useRef, useState, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { authFetch } from '@/lib/authFetch';
import {
  Bell,
  ChevronDown,
  Search,
  CheckCheck,
  Sparkles,
  BookOpen,
  Clock,
  CalendarDays,
  Building2,
  User,
  FileText,
  X,
  ExternalLink,
  CheckCircle2,
  Layers,
  GraduationCap,
  Flame,
  Target,
  Palette,
  Trophy,
  LogOut,
  Settings,
  ChevronRight,
  Award
} from 'lucide-react';
import { PortalRole, ROLE_CONFIGS, SidebarTheme } from './OltviaStudentSidebar';
import { recordStudentLogin, getEquippedAvatarFrame, MILESTONES } from '../lib/streakManager';

/**
 * Öğrencinin kazandığı emojileri profil kartının arkasında
 * filigran şeklinde orta soluklukta akışkan olarak kaydıran animasyon.
 */
function ProfileWatermarkStream({ emojis, isDark, compact }: { emojis: string[]; isDark: boolean; compact?: boolean }) {
  if (!emojis || emojis.length === 0) return null;

  // Kesintisiz döngü için listeyi genişlet
  let fullList = [...emojis];
  while (fullList.length < 16) {
    fullList = [...fullList, ...emojis];
  }

  if (compact) {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden select-none z-0 rounded-full">
        {/* Tek Şerit Akış: Arka planda orta soluklukta hafifçe kayar */}
        <div className="absolute inset-y-0 -left-12 w-[350%] flex items-center opacity-30 dark:opacity-45 pointer-events-none">
          <motion.div
            animate={{ x: ['0%', '-50%'] }}
            transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
            className="flex items-center gap-4 whitespace-nowrap"
          >
            {[...fullList, ...fullList].map((emoji, idx) => (
              <span
                key={`compact-${idx}`}
                className="text-sm select-none filter blur-[0.2px] drop-shadow-[0_1px_3px_rgba(0,0,0,0.2)]"
              >
                {emoji}
              </span>
            ))}
          </motion.div>
        </div>
        {/* Okunurluk Koruyucu Degrade */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: isDark
              ? 'linear-gradient(to right, rgba(20, 23, 31, 0.45) 0%, rgba(20, 23, 31, 0.15) 50%, rgba(20, 23, 31, 0.45) 100%)'
              : 'linear-gradient(to right, rgba(255, 255, 255, 0.55) 0%, rgba(255, 255, 255, 0.25) 50%, rgba(255, 255, 255, 0.55) 100%)',
          }}
        />
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden select-none z-0">
      {/* Üst Şerit: Hafif çapraz açıyla sağa doğru akışkan kayma */}
      <div className="absolute -top-3.5 -left-20 w-[270%] opacity-35 dark:opacity-45 rotate-[-5deg]">
        <motion.div
          animate={{ x: ['0%', '-50%'] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
          className="flex items-center gap-6 whitespace-nowrap"
        >
          {[...fullList, ...fullList].map((emoji, idx) => (
            <span
              key={`top-${idx}`}
              className="text-2xl sm:text-3xl select-none filter drop-shadow-[0_2px_6px_rgba(0,0,0,0.22)]"
            >
              {emoji}
            </span>
          ))}
        </motion.div>
      </div>

      {/* Alt Şerit: Ters açıyla sola doğru akışkan kayma */}
      <div className="absolute -bottom-3.5 -left-24 w-[270%] opacity-28 dark:opacity-35 rotate-[-3deg]">
        <motion.div
          animate={{ x: ['-50%', '0%'] }}
          transition={{ duration: 23, repeat: Infinity, ease: 'linear' }}
          className="flex items-center gap-7 whitespace-nowrap"
        >
          {[...fullList, ...fullList].reverse().map((emoji, idx) => (
            <span
              key={`bot-${idx}`}
              className="text-xl sm:text-2xl select-none filter drop-shadow-[0_2px_6px_rgba(0,0,0,0.18)]"
            >
              {emoji}
            </span>
          ))}
        </motion.div>
      </div>

      {/* Ortam Yumuşatıcı ve Okunurluk Koruyucu Degrade */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: isDark
            ? 'linear-gradient(to right, rgba(22, 17, 40, 0.40) 0%, rgba(22, 17, 40, 0.15) 50%, rgba(22, 17, 40, 0.40) 100%)'
            : 'linear-gradient(to right, rgba(255, 255, 255, 0.45) 0%, rgba(255, 255, 255, 0.20) 50%, rgba(255, 255, 255, 0.45) 100%)',
        }}
      />
    </div>
  );
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  sender_type: "system" | "admin" | "teacher";
  sender_name: string;
  category: "exam" | "lesson" | "assignment" | "announcement" | "system";
  action_url?: string;
  action_label?: string;
  priority: "normal" | "high" | "urgent";
  is_read: boolean;
  created_at: string;
  time_ago: string;
}

interface OltviaStudentHeaderProps {
  theme: SidebarTheme;
  onThemeChange?: (theme: SidebarTheme) => void;
  isExpanded?: boolean;
  role?: PortalRole;
  onTabChange?: (tab: string) => void;
}

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8001";

export default function OltviaStudentHeader({
  theme,
  onThemeChange,
  isExpanded = false,
  role = 'ogrenci',
  onTabChange,
}: OltviaStudentHeaderProps) {
  const isDark = theme === 'dark';
  const inputRef = useRef<HTMLInputElement>(null);
  const notifDropdownRef = useRef<HTMLDivElement>(null);
  const profileDropdownRef = useRef<HTMLDivElement>(null);

  const [searchValue, setSearchValue] = useState('');
  const [isOpenNotifications, setIsOpenNotifications] = useState(false);
  const [isOpenProfile, setIsOpenProfile] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loadingNotifications, setLoadingNotifications] = useState<boolean>(false);
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread'>('all');

  const roleKey: 'ogrenci' | 'ogretmen' | 'veli' | 'yonetim' =
    role === 'idare' ? 'yonetim' : (role || 'ogrenci');
  const roleConfig = ROLE_CONFIGS[roleKey] || ROLE_CONFIGS.ogrenci;

  const [userName, setUserName] = useState(roleConfig.userName);
  const [userSubtitle, setUserSubtitle] = useState(roleConfig.userSubtitle);
  const [userInitials, setUserInitials] = useState(roleConfig.userInitials);
  const [streakCount, setStreakCount] = useState<number>(5);
  const [equippedFrame, setEquippedFrame] = useState<string>('spark_bronze');

  // Çerçeve stilini belirle
  const getAvatarFrameStyle = (frameId: string) => {
    switch (frameId) {
      case 'spark_bronze':
        return 'ring-2 ring-amber-600 shadow-[0_0_8px_rgba(205,127,50,0.7)]';
      case 'flame_amber':
        return 'ring-2 ring-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.8)]';
      case 'fire_starter':
        return 'ring-2 ring-orange-500 shadow-[0_0_10px_rgba(234,88,12,0.8)]';
      case 'momentum_spark':
        return 'ring-2 ring-yellow-400 shadow-[0_0_10px_rgba(234,179,8,0.8)]';
      case 'rhythm_purple':
        return 'ring-2 ring-purple-500 shadow-[0_0_10px_rgba(168,85,247,0.8)]';
      case 'aura_indigo':
        return 'ring-2 ring-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.8)]';
      case 'fire_ring':
        return 'ring-2 ring-orange-500 shadow-[0_0_12px_rgba(249,115,22,0.9)] animate-pulse';
      case 'shield_emerald':
        return 'ring-2 ring-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.8)]';
      case 'steel_will':
        return 'ring-2 ring-slate-300 dark:ring-white shadow-[0_0_10px_rgba(255,255,255,0.8)]';
      case 'legend_crown':
        return 'ring-2 ring-yellow-400 shadow-[0_0_12px_rgba(234,179,8,1)]';
      case 'century_gold':
        return 'ring-2 ring-amber-300 shadow-[0_0_14px_rgba(251,191,36,1)] animate-pulse';
      case 'titan_lightning':
        return 'ring-2 ring-rose-500 shadow-[0_0_14px_rgba(244,63,94,1)]';
      default:
        return 'ring-2 ring-amber-500/50';
    }
  };

  // Öğrenci zincir kırma serisini ve profil çerçevesini takip et
  useEffect(() => {
    if (role === 'ogrenci') {
      const streak = recordStudentLogin();
      setStreakCount(streak.currentStreak);
      setEquippedFrame(getEquippedAvatarFrame());

      const handleStreak = (e: any) => {
        if (e.detail?.currentStreak) {
          setStreakCount(e.detail.currentStreak);
        }
      };
      const handleFrame = (e: any) => {
        if (e.detail?.frameId) {
          setEquippedFrame(e.detail.frameId);
        }
      };

      window.addEventListener('oltvia_streak_updated', handleStreak);
      window.addEventListener('oltvia_frame_updated', handleFrame);
      return () => {
        window.removeEventListener('oltvia_streak_updated', handleStreak);
        window.removeEventListener('oltvia_frame_updated', handleFrame);
      };
    }
  }, [role]);

  // Öğrencinin kazandığı tüm emojiler (ve kuşanılan çerçevenin emojisi)
  const earnedEmojis = useMemo(() => {
    const list = MILESTONES.filter(m => m.days <= (streakCount || 1)).map(m => m.icon);
    const equipped = MILESTONES.find(m => m.frameId === equippedFrame);
    if (equipped && !list.includes(equipped.icon)) {
      list.unshift(equipped.icon);
    }
    return list.length > 0 ? list : ['🌱', '🕯️', '🔥', '⚡', '🎯'];
  }, [streakCount, equippedFrame]);

  // Bildirimleri backend'den çek
  const fetchNotifications = async () => {
    try {
      setLoadingNotifications(true);
      const activeSchoolCode =
        (typeof window !== "undefined" && localStorage.getItem("oltvia_active_school_code")) || "IST-101";

      const res = await authFetch(
        `${BACKEND_URL}/api/v1/student/notifications?school_code=${encodeURIComponent(activeSchoolCode)}&role=${role}`
      );
      if (res.ok) {
        const data = await res.json();
        if (data.notifications) {
          setNotifications(data.notifications);
          setUnreadCount(data.unread_count || 0);
        }
      }
    } catch (err) {
      console.error("Bildirimler yüklenirken hata:", err);
    } finally {
      setLoadingNotifications(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    // 60 saniyede bir bildirimleri arka planda güncelle
    const timer = setInterval(fetchNotifications, 60000);
    return () => clearInterval(timer);
  }, [role]);

  // Tek bildirimi okundu olarak işaretle
  const handleMarkAsRead = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));

      await authFetch(`${BACKEND_URL}/api/v1/student/notifications/${id}/read`, {
        method: "POST",
      });
    } catch (err) {
      console.error("Okundu işaretleme hatası:", err);
    }
  };

  // Tümünü okundu yap
  const handleMarkAllAsRead = async () => {
    try {
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);

      const activeSchoolCode =
        (typeof window !== "undefined" && localStorage.getItem("oltvia_active_school_code")) || "IST-101";

      await authFetch(
        `${BACKEND_URL}/api/v1/student/notifications/read-all?school_code=${encodeURIComponent(activeSchoolCode)}`,
        { method: "POST" }
      );
    } catch (err) {
      console.error("Tümünü okundu işaretleme hatası:", err);
    }
  };

  // Bildirim aksiyonuna tıklandığında ilgili sekmeye git
  const handleNotificationAction = (item: NotificationItem) => {
    handleMarkAsRead(item.id);
    setIsOpenNotifications(false);

    if (item.action_url) {
      if (onTabChange) {
        onTabChange(item.action_url);
      } else {
        window.dispatchEvent(
          new CustomEvent('oltvia_switch_tab', { detail: { tab: item.action_url } })
        );
      }
    }
  };

  // Dışarı tıklanınca bildirim ve profil popover'ını kapat
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        notifDropdownRef.current &&
        !notifDropdownRef.current.contains(e.target as Node)
      ) {
        setIsOpenNotifications(false);
      }
      if (
        profileDropdownRef.current &&
        !profileDropdownRef.current.contains(e.target as Node)
      ) {
        setIsOpenProfile(false);
      }
    };
    if (isOpenNotifications || isOpenProfile) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isOpenNotifications, isOpenProfile]);

  useEffect(() => {
    setUserName(roleConfig.userName);
    setUserSubtitle(roleConfig.userSubtitle);
    setUserInitials(roleConfig.userInitials);

    try {
      const raw = localStorage.getItem('oltvia_user');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.full_name && (parsed.role === role || (!parsed.role && role === 'ogrenci'))) {
          setUserName(parsed.full_name);
          const parts = parsed.full_name.trim().split(/\s+/);
          const initials = parts.length >= 2
            ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
            : parsed.full_name.slice(0, 2).toUpperCase();
          setUserInitials(initials);
        }
      }
    } catch {
      // ignore
    }
  }, [role, roleConfig]);

  // ⌘K veya Ctrl+K kısayolu ile arama çubuğuna odaklanma
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const toggleTheme = () => {
    const next = isDark ? 'light' : 'dark';
    if (onThemeChange) onThemeChange(next);
  };

  // Filtrelenmiş bildirimler
  const filteredNotifications = useMemo(() => {
    if (notifFilter === 'unread') {
      return notifications.filter((n) => !n.is_read);
    }
    return notifications;
  }, [notifications, notifFilter]);

  // Bildirim Kategorisi İkonu ve Rengi
  const getCategoryMeta = (cat: NotificationItem['category'], priority: string) => {
    switch (cat) {
      case 'exam':
        return {
          icon: BookOpen,
          bg: isDark ? 'rgba(245, 158, 11, 0.18)' : 'rgba(245, 158, 11, 0.12)',
          border: 'rgba(245, 158, 11, 0.35)',
          color: isDark ? '#FCD34D' : '#B45309',
          label: 'Sınav / Deneme',
        };
      case 'lesson':
        return {
          icon: Clock,
          bg: isDark ? 'rgba(168, 85, 247, 0.18)' : 'rgba(168, 85, 247, 0.12)',
          border: 'rgba(168, 85, 247, 0.35)',
          color: isDark ? '#D8B4FE' : '#7E22CE',
          label: 'Ders Hatırlatma',
        };
      case 'assignment':
        return {
          icon: FileText,
          bg: isDark ? 'rgba(99, 102, 241, 0.18)' : 'rgba(99, 102, 241, 0.12)',
          border: 'rgba(99, 102, 241, 0.35)',
          color: isDark ? '#A5B4FC' : '#3730A3',
          label: 'Ödev & Görev',
        };
      case 'announcement':
        return {
          icon: Building2,
          bg: isDark ? 'rgba(16, 185, 129, 0.18)' : 'rgba(16, 185, 129, 0.12)',
          border: 'rgba(16, 185, 129, 0.35)',
          color: isDark ? '#6EE7B7' : '#047857',
          label: 'Okul İdaresi',
        };
      case 'system':
      default:
        return {
          icon: Sparkles,
          bg: isDark ? 'rgba(6, 182, 212, 0.18)' : 'rgba(6, 182, 212, 0.12)',
          border: 'rgba(6, 182, 212, 0.35)',
          color: isDark ? '#67E8F9' : '#0E7490',
          label: 'OLTVIA Asistan',
        };
    }
  };

  return (
    <header
      className="fixed top-[31px] left-0 right-0 h-11 z-50 pointer-events-none select-none flex items-center justify-between px-3 md:px-5"
    >
      {/* Sol taraf: Menü logosu ve OLTVIΛ yazısı OltviaStudentSidebar içindedir */}
      <div className="w-12 shrink-0 pointer-events-none" />

      {/* ───────── ORTA: Liquid Glass Arama Çubuğu (Logo ile Kusursuz Hizada) ───────── */}
      <div className="pointer-events-auto absolute left-1/2 top-0 -translate-x-1/2 h-full flex items-center justify-center w-full max-w-[340px] sm:max-w-[440px] md:max-w-[520px] lg:max-w-[600px] px-2">
        <div
          className="relative w-full h-11 rounded-full flex items-center px-4 gap-3 transition-all duration-200 group"
          style={{
            background: isDark
              ? 'linear-gradient(135deg, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.04) 100%)'
              : 'linear-gradient(135deg, rgba(255,255,255,0.74) 0%, rgba(255,255,255,0.40) 100%)',
            border: isDark
              ? '1px solid rgba(255,255,255,0.14)'
              : '1px solid rgba(255,255,255,0.85)',
            boxShadow: isDark
              ? '0 8px 30px -8px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.22), inset 0 0 16px rgba(255,255,255,0.03)'
              : '0 8px 30px -8px rgba(26,29,36,0.08), inset 0 1px 0 rgba(255,255,255,1), inset 0 0 16px rgba(255,255,255,0.4)',
            backdropFilter: 'blur(28px) saturate(190%)',
            WebkitBackdropFilter: 'blur(28px) saturate(190%)',
          }}
        >
          <Search
            size={17}
            strokeWidth={2.2}
            className="shrink-0 transition-colors duration-150"
            style={{
              color: isDark ? 'rgba(255,255,255,0.55)' : 'rgba(26,29,36,0.55)',
            }}
          />

          <input
            ref={inputRef}
            type="text"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            placeholder={roleConfig.searchPlaceholder}
            className="w-full bg-transparent border-none outline-none text-xs sm:text-sm font-medium tracking-tight placeholder:transition-opacity"
            style={{
              color: isDark ? '#F3F5F8' : '#1A1D24',
            }}
          />

          <div
            className="shrink-0 flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wider select-none"
            style={{
              background: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(26,29,36,0.06)',
              color: isDark ? 'rgba(255,255,255,0.65)' : 'rgba(26,29,36,0.6)',
              border: isDark
                ? '1px solid rgba(255,255,255,0.12)'
                : '1px solid rgba(26,29,36,0.08)',
            }}
          >
            <span className="text-[10px]">⌘</span>
            <span>K</span>
          </div>
        </div>
      </div>

      {/* ───────── SAĞ: Eclipse Butonu + Yuvarlak Bildirimler + Profil ───────── */}
      <div className="pointer-events-auto h-full flex items-center gap-2.5 shrink-0 pr-1 relative">
        {/* 1. Yaratıcı Eclipse (Güneş & Ay Tutulması) Butonu */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Aydınlık Moda Geç (Güneş)' : 'Karanlık Moda Geç (Güneş Tutulması)'}
          title={isDark ? 'Aydınlık Moda Geç' : 'Karanlık Moda Geç (Tutulma)'}
          className={
            'relative w-11 h-11 rounded-full border transition-all duration-300 hover:scale-105 flex items-center justify-center overflow-hidden ' +
            (isDark
              ? 'bg-[#140B25]/85 border-white/15 hover:border-[#FF5A4D]/50 text-[#E2E8F0] shadow-[0_0_15px_rgba(255,90,77,0.15)]'
              : 'bg-white/80 border-white hover:border-[#F59E0B]/60 text-[#1A1D24] shadow-sm hover:shadow-md')
          }
          style={{
            backdropFilter: 'blur(20px) saturate(180%)',
            WebkitBackdropFilter: 'blur(20px) saturate(180%)',
          }}
        >
          <div className="relative w-6 h-6 flex items-center justify-center pointer-events-none">
            {/* Güneş Işınları */}
            <div
              className={
                'absolute inset-0 transition-all duration-500 ' +
                (!isDark ? 'opacity-100 scale-100 rotate-45' : 'opacity-0 scale-50 rotate-0')
              }
            >
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                <span
                  key={deg}
                  style={{ transform: 'rotate(' + deg + 'deg) translateY(-9px)' }}
                  className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-0.5 h-1.5 rounded-full bg-amber-500"
                />
              ))}
            </div>

            {/* Güneş Çemberi */}
            <div
              className={
                'w-4 h-4 rounded-full transition-all duration-500 relative z-10 ' +
                (isDark
                  ? 'bg-gradient-to-tr from-[#FF5A4D] to-[#8B6CFF] shadow-[0_0_12px_rgba(255,90,77,0.8)]'
                  : 'bg-gradient-to-tr from-amber-400 to-orange-500 shadow-[0_0_12px_rgba(245,158,11,0.9)]')
              }
            >
              {isDark && (
                <span className="absolute -top-0.5 -right-0.5 w-1 h-1 rounded-full bg-white shadow-[0_0_6px_#fff]" />
              )}
            </div>

            {/* Siyah Ay Diski */}
            <div
              className={
                'absolute w-4 h-4 rounded-full z-20 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ' +
                (isDark
                  ? 'translate-x-0 bg-[#080411] border border-[#FF5A4D]/50 shadow-[inset_-2px_-2px_4px_rgba(255,255,255,0.2)]'
                  : 'translate-x-6 opacity-0 bg-[#1A1D24]')
              }
            />
          </div>
        </button>

        {/* 2. Yuvarlak Bildirimler Butonu (Liquid Glass) */}
        <div ref={notifDropdownRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setIsOpenNotifications((prev) => !prev);
              if (!isOpenNotifications) {
                fetchNotifications();
              }
            }}
            aria-label="Bildirimler"
            title="Bildirimler"
            className="relative w-11 h-11 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 focus:outline-none cursor-pointer"
            style={{
              background: isDark
                ? 'linear-gradient(135deg, rgba(255,255,255,0.11) 0%, rgba(255,255,255,0.05) 100%)'
                : 'linear-gradient(135deg, rgba(255,255,255,0.78) 0%, rgba(255,255,255,0.42) 100%)',
              border: isDark
                ? '1px solid rgba(255,255,255,0.16)'
                : '1px solid rgba(255,255,255,0.85)',
              boxShadow: isDark
                ? '0 6px 20px -6px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.25)'
                : '0 6px 20px -6px rgba(26,29,36,0.1), inset 0 1px 0 rgba(255,255,255,1)',
              backdropFilter: 'blur(24px) saturate(180%)',
              WebkitBackdropFilter: 'blur(24px) saturate(180%)',
              color: isDark ? '#F3F5F8' : '#1A1D24',
            }}
          >
            <Bell size={19} strokeWidth={2.1} />

            {/* Okunmamış Bildirim Sayacı Rozeti */}
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-gradient-to-r from-purple-600 via-indigo-600 to-rose-500 text-[10.5px] font-black text-white shadow-[0_0_12px_rgba(168,85,247,0.7)] animate-in zoom-in-75 duration-200">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {/* ───────── BİLDİRİMLER AÇILIR PANELİ (LIQUID GLASS POPOVER) ───────── */}
          <AnimatePresence>
            {isOpenNotifications && (
              <motion.div
                initial={{ opacity: 0, y: 12, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.95 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="absolute top-14 right-0 w-[360px] sm:w-[430px] rounded-3xl p-4 sm:p-5 shadow-2xl z-50 select-text overflow-hidden"
                style={{
                  background: isDark
                    ? 'linear-gradient(145deg, rgba(22,25,35,0.96) 0%, rgba(13,15,22,0.98) 100%)'
                    : 'linear-gradient(145deg, rgba(255,255,255,0.96) 0%, rgba(246,243,240,0.97) 100%)',
                  border: isDark
                    ? '1px solid rgba(255,255,255,0.16)'
                    : '1px solid rgba(255,255,255,0.95)',
                  boxShadow: isDark
                    ? '0 24px 60px -12px rgba(0,0,0,0.75), inset 0 1px 0 rgba(255,255,255,0.22)'
                    : '0 24px 50px -12px rgba(26,29,36,0.16), inset 0 1px 0 rgba(255,255,255,1)',
                  backdropFilter: 'blur(32px) saturate(200%)',
                  WebkitBackdropFilter: 'blur(32px) saturate(200%)',
                }}
              >
                {/* Popover Üst Başlık */}
                <div className="flex items-center justify-between pb-3.5 border-b" style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)' }}>
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center"
                      style={{
                        backgroundColor: isDark ? 'rgba(168, 85, 247, 0.2)' : 'rgba(168, 85, 247, 0.12)',
                        color: isDark ? '#D8B4FE' : '#7E22CE',
                      }}
                    >
                      <Bell size={16} strokeWidth={2.4} />
                    </div>
                    <div>
                      <h3
                        className="text-sm font-extrabold tracking-tight"
                        style={{ color: isDark ? '#F3F5F8' : '#1A1D24' }}
                      >
                        Bildirimler
                      </h3>
                      <p className="text-[10.5px] font-medium" style={{ color: isDark ? 'rgba(243,245,248,0.5)' : 'rgba(26,29,36,0.5)' }}>
                        İdare, öğretmen ve sınav duyuruları
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllAsRead}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer"
                        style={{
                          backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
                          color: isDark ? '#C4B5FD' : '#6D28D9',
                        }}
                        title="Tümünü okundu yap"
                      >
                        <CheckCheck size={13} />
                        <span>Tümü Okundu</span>
                      </button>
                    )}
                    <button
                      onClick={() => setIsOpenNotifications(false)}
                      className="p-1 rounded-lg transition-colors cursor-pointer"
                      style={{ color: isDark ? 'rgba(255,255,255,0.5)' : 'rgba(26,29,36,0.5)' }}
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>

                {/* Filtre Sekmeleri: Tümü & Okunmamış */}
                <div className="flex items-center gap-2 pt-3 pb-2">
                  <button
                    onClick={() => setNotifFilter('all')}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      notifFilter === 'all'
                        ? 'bg-purple-600 text-white shadow-sm shadow-purple-600/30'
                        : 'hover:bg-purple-500/10'
                    }`}
                    style={
                      notifFilter !== 'all'
                        ? {
                            color: isDark ? 'rgba(243,245,248,0.6)' : 'rgba(26,29,36,0.6)',
                            backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)',
                          }
                        : undefined
                    }
                  >
                    Tümü ({notifications.length})
                  </button>
                  <button
                    onClick={() => setNotifFilter('unread')}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      notifFilter === 'unread'
                        ? 'bg-purple-600 text-white shadow-sm shadow-purple-600/30'
                        : 'hover:bg-purple-500/10'
                    }`}
                    style={
                      notifFilter !== 'unread'
                        ? {
                            color: isDark ? 'rgba(243,245,248,0.6)' : 'rgba(26,29,36,0.6)',
                            backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)',
                          }
                        : undefined
                    }
                  >
                    <span>Okunmamış</span>
                    {unreadCount > 0 && (
                      <span className="w-4 h-4 rounded-full bg-rose-500 text-white text-[9.5px] font-bold flex items-center justify-center">
                        {unreadCount}
                      </span>
                    )}
                  </button>
                </div>

                {/* Bildirim Kartları Listesi */}
                <div
                  className="mt-1 space-y-2.5 max-h-[380px] overflow-y-auto pr-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full"
                  style={{
                    scrollbarColor: isDark ? 'rgba(255,255,255,0.15) transparent' : 'rgba(0,0,0,0.12) transparent',
                  }}
                >
                  {filteredNotifications.length === 0 ? (
                    <div className="py-12 flex flex-col items-center justify-center text-center">
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center mb-2.5"
                        style={{
                          backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)',
                          color: isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.3)',
                        }}
                      >
                        <Sparkles size={24} />
                      </div>
                      <p className="text-xs font-bold" style={{ color: isDark ? '#F3F5F8' : '#1A1D24' }}>
                        {notifFilter === 'unread' ? 'Okunmamış bildiriminiz yok.' : 'Henüz bildirim bulunmuyor.'}
                      </p>
                      <p className="text-[11px] mt-0.5" style={{ color: isDark ? 'rgba(243,245,248,0.45)' : 'rgba(26,29,36,0.45)' }}>
                        Sınav sonuçları ve ders uyarıları burada görünür.
                      </p>
                    </div>
                  ) : (
                    filteredNotifications.map((n) => {
                      const meta = getCategoryMeta(n.category, n.priority);
                      const IconComponent = meta.icon;

                      return (
                        <div
                          key={n.id}
                          onClick={() => handleMarkAsRead(n.id)}
                          className={`relative p-3.5 rounded-2xl border transition-all cursor-pointer group ${
                            !n.is_read
                              ? isDark
                                ? 'bg-purple-900/15 border-purple-500/30'
                                : 'bg-purple-50/70 border-purple-200'
                              : isDark
                              ? 'bg-white/[0.03] border-white/[0.06] hover:bg-white/[0.06]'
                              : 'bg-white/80 border-black/[0.06] hover:bg-white'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            {/* Kategori İkonu */}
                            <div
                              className="w-9 h-9 rounded-xl shrink-0 flex items-center justify-center shadow-sm"
                              style={{
                                backgroundColor: meta.bg,
                                borderColor: meta.border,
                                color: meta.color,
                              }}
                            >
                              <IconComponent size={16} strokeWidth={2.2} />
                            </div>

                            {/* İçerik */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <span
                                  className="text-[10px] font-bold px-1.5 py-0.5 rounded-md"
                                  style={{
                                    backgroundColor: meta.bg,
                                    color: meta.color,
                                  }}
                                >
                                  {n.sender_name}
                                </span>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span
                                    className="text-[10px] font-mono font-medium"
                                    style={{ color: isDark ? 'rgba(243,245,248,0.45)' : 'rgba(26,29,36,0.45)' }}
                                  >
                                    {n.time_ago}
                                  </span>
                                  {!n.is_read && (
                                    <span className="w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.8)]" />
                                  )}
                                </div>
                              </div>

                              <h4
                                className="text-xs font-bold tracking-tight line-clamp-1"
                                style={{ color: isDark ? '#F3F5F8' : '#1A1D24' }}
                              >
                                {n.title}
                              </h4>

                              <p
                                className="text-[11px] leading-relaxed mt-1 line-clamp-2"
                                style={{ color: isDark ? 'rgba(243,245,248,0.7)' : 'rgba(26,29,36,0.7)' }}
                              >
                                {n.message}
                              </p>

                              {/* Aksiyon Butonu */}
                              {n.action_url && (
                                <div className="mt-2.5 pt-2 border-t flex items-center justify-between" style={{ borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }}>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleNotificationAction(n);
                                    }}
                                    className="inline-flex items-center gap-1.5 text-[11px] font-bold text-purple-600 dark:text-purple-300 hover:underline cursor-pointer"
                                  >
                                    <span>{n.action_label || 'Detayları İncele'}</span>
                                    <ExternalLink size={11} />
                                  </button>

                                  {!n.is_read && (
                                    <button
                                      onClick={(e) => handleMarkAsRead(n.id, e)}
                                      className="text-[10px] text-slate-400 hover:text-emerald-500 font-semibold"
                                      title="Okundu say"
                                    >
                                      Okundu
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Alt Çubuk */}
                <div
                  className="mt-3 pt-2.5 border-t text-[10px] text-center font-medium flex items-center justify-center gap-1"
                  style={{
                    borderColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)',
                    color: isDark ? 'rgba(243,245,248,0.4)' : 'rgba(26,29,36,0.4)',
                  }}
                >
                  <Sparkles size={11} className="text-purple-400" />
                  <span>OLTVIA Akıllı Bildirim & Duyuru Ağı</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 3. Profil Kapsülü ve Açılır / Sürüklenen Menü Alanı */}
        <div className="relative" ref={profileDropdownRef}>
          <div
            onClick={() => setIsOpenProfile((prev) => !prev)}
            className="relative overflow-hidden flex items-center gap-2.5 h-11 pl-1.5 pr-3.5 rounded-full cursor-pointer transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] select-none"
            title="Öğrenci Profil Menüsü"
            style={{
              background: isDark
                ? 'linear-gradient(135deg, rgba(255,255,255,0.11) 0%, rgba(255,255,255,0.05) 100%)'
                : 'linear-gradient(135deg, rgba(255,255,255,0.78) 0%, rgba(255,255,255,0.42) 100%)',
              border: isDark
                ? '1px solid rgba(255,255,255,0.16)'
                : '1px solid rgba(255,255,255,0.85)',
              boxShadow: isDark
                ? '0 6px 20px -6px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.25)'
                : '0 6px 20px -6px rgba(26,29,36,0.1), inset 0 1px 0 rgba(255,255,255,1)',
              backdropFilter: 'blur(24px) saturate(180%)',
              WebkitBackdropFilter: 'blur(24px) saturate(180%)',
            }}
          >
            {/* Arka planda filigran şeklinde orta soluklukta kayan emojiler (menü kapalıyken de kesintisiz görünür) */}
            <ProfileWatermarkStream emojis={earnedEmojis} isDark={isDark} compact />

            {/* Avatar (AK) + Çevrimiçi Göstergesi */}
            <div className="relative z-10">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs tracking-tight transition-all duration-300 ${getAvatarFrameStyle(equippedFrame)}`}
                style={{
                  backgroundColor: isDark ? '#14171F' : '#1A1D24',
                  color: '#FFFFFF',
                  boxShadow: isDark
                    ? '0 0 0 1px rgba(255,255,255,0.2), 0 2px 6px rgba(0,0,0,0.4)'
                    : '0 2px 6px rgba(26,29,36,0.25)',
                }}
              >
                {userInitials}
              </div>
              {/* Çevrimiçi yeşil nokta */}
              <span
                className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.8)]"
                style={{
                  boxShadow: isDark ? '0 0 0 1.5px #0D0F14' : '0 0 0 1.5px #FFFFFF',
                }}
              />
            </div>

            {/* İsim ve Ünvan/Sınıf Bilgisi */}
            <div className="hidden sm:flex flex-col text-left leading-tight relative z-10">
              <span
                className="text-[13px] font-bold tracking-tight"
                style={{ color: isDark ? '#F3F5F8' : '#1A1D24' }}
              >
                {userName}
              </span>
              <span
                className="text-[10.5px] font-medium"
                style={{ color: isDark ? 'rgba(243,245,248,0.55)' : 'rgba(26,29,36,0.55)' }}
              >
                {userSubtitle}
              </span>
            </div>

            <ChevronDown
              size={14}
              strokeWidth={2.4}
              className={`transition-transform duration-200 relative z-10 ${isOpenProfile ? 'rotate-180 text-purple-500' : ''}`}
              style={{
                color: isDark ? 'rgba(243,245,248,0.5)' : 'rgba(26,29,36,0.5)',
              }}
            />
          </div>

          {/* Açılır / Sürüklenen Öğrenci Menü Alanı */}
          <AnimatePresence>
            {isOpenProfile && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                className="absolute right-0 top-14 w-80 sm:w-84 rounded-3xl p-4 border shadow-2xl z-50 select-none overflow-hidden"
                style={{
                  background: isDark
                    ? 'linear-gradient(135deg, rgba(22, 17, 40, 0.98) 0%, rgba(13, 10, 24, 0.99) 100%)'
                    : '#FFFFFF',
                  borderColor: isDark ? 'rgba(168, 85, 247, 0.3)' : 'rgba(226, 232, 240, 0.9)',
                  boxShadow: isDark
                    ? '0 25px 50px -12px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(168, 85, 247, 0.2)'
                    : '0 25px 50px -12px rgba(0, 0, 0, 0.2), 0 0 0 1px rgba(0, 0, 0, 0.06)',
                }}
              >
                {/* 1. Üst Öğrenci Kimlik Kartı Özeti (Arkadan Filigran Şeklinde Kayan Emojiler) */}
                <div
                  className="p-3.5 rounded-2xl border mb-3 flex items-center gap-3.5 relative overflow-hidden group shadow-sm"
                  style={{
                    backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(248, 250, 252, 0.9)',
                    borderColor: isDark ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.06)',
                  }}
                >
                  {/* Filigran Şeklinde Orta Soluklukta Kayan Emojiler */}
                  <ProfileWatermarkStream emojis={earnedEmojis} isDark={isDark} />

                  <div className="relative z-10 flex items-center gap-3.5 w-full min-w-0">
                    <div className="relative shrink-0">
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-sm shadow-md transition-all duration-300 ${getAvatarFrameStyle(equippedFrame)}`}
                        style={{
                          background: 'linear-gradient(135deg, #7C3AED 0%, #4F46E5 100%)',
                          color: '#FFFFFF',
                        }}
                      >
                        {userInitials}
                      </div>
                      <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-950" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h4
                          className="text-sm font-black tracking-tight truncate drop-shadow-sm"
                          style={{ color: isDark ? '#F3F5F8' : '#1A1D24' }}
                        >
                          {userName}
                        </h4>
                        <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-purple-500/15 text-purple-600 dark:text-purple-300">
                          Öğrenci
                        </span>
                      </div>
                      <p
                        className="text-xs font-semibold truncate mt-0.5"
                        style={{ color: isDark ? 'rgba(243,245,248,0.7)' : 'rgba(26,29,36,0.7)' }}
                      >
                        {userSubtitle}
                      </p>
                    </div>
                  </div>
                </div>

                {/* 2. Kullanıcının İstediği 3 Temel Bağımsız Menü Öğesi */}
                <div className="space-y-1.5">
                  {/* Menü 1: Profilim */}
                  <div
                    onClick={() => {
                      setIsOpenProfile(false);
                      if (onTabChange) onTabChange('profilim');
                      window.dispatchEvent(new CustomEvent('oltvia_switch_tab', { detail: { tab: 'profilim' } }));
                    }}
                    className="p-3 rounded-2xl border transition-all duration-200 hover:scale-[1.01] cursor-pointer flex items-center justify-between group"
                    style={{
                      backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.8)',
                      borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)',
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/30 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <User size={18} strokeWidth={2.4} />
                      </div>
                      <div>
                        <div className="text-xs font-black group-hover:text-purple-500 transition-colors" style={{ color: isDark ? '#F3F5F8' : '#1A1D24' }}>
                          Profilim
                        </div>
                        <div className="text-[11px] font-medium text-slate-400">
                          Kişisel & Akademik Kayıtlarım
                        </div>
                      </div>
                    </div>
                    <ChevronRight size={15} className="text-slate-400 group-hover:text-purple-500 group-hover:translate-x-0.5 transition-all" />
                  </div>

                  {/* Menü 2: Günlük Zincir Kırma ve Hedef */}
                  <div
                    onClick={() => {
                      setIsOpenProfile(false);
                      if (onTabChange) onTabChange('zincir-ve-hedef');
                      window.dispatchEvent(new CustomEvent('oltvia_switch_tab', { detail: { tab: 'zincir-ve-hedef' } }));
                    }}
                    className="p-3 rounded-2xl border transition-all duration-200 hover:scale-[1.01] cursor-pointer flex items-center justify-between group"
                    style={{
                      backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.8)',
                      borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)',
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-500 border border-amber-500/30 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <Flame size={18} strokeWidth={2.4} />
                      </div>
                      <div>
                        <div className="text-xs font-black group-hover:text-amber-500 transition-colors" style={{ color: isDark ? '#F3F5F8' : '#1A1D24' }}>
                          Günlük Zincir Kırma ve Hedef
                        </div>
                        <div className="text-[11px] font-medium text-slate-400">
                          Çalışma Serisi & Soru Hedefleri
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 border border-amber-500/30 shrink-0">
                      🔥 {streakCount} Gün
                    </span>
                  </div>

                  {/* Menü 3: Sıralamam */}
                  <div
                    onClick={() => {
                      setIsOpenProfile(false);
                      if (onTabChange) onTabChange('siralamam');
                      window.dispatchEvent(new CustomEvent('oltvia_switch_tab', { detail: { tab: 'siralamam' } }));
                    }}
                    className="p-3 rounded-2xl border transition-all duration-200 hover:scale-[1.01] cursor-pointer flex items-center justify-between group"
                    style={{
                      backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.8)',
                      borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)',
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <Trophy size={18} strokeWidth={2.4} />
                      </div>
                      <div>
                        <div className="text-xs font-black group-hover:text-emerald-500 transition-colors" style={{ color: isDark ? '#F3F5F8' : '#1A1D24' }}>
                          Sıralamam
                        </div>
                        <div className="text-[11px] font-medium text-slate-400">
                          YKS & Şube Başarı Sıralaması
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 shrink-0">
                      #12. Sırada
                    </span>
                  </div>
                </div>

                {/* 3. Alt Kısım: Çıkış ve Hızlı Ayarlar */}
                <div
                  className="mt-3 pt-2.5 border-t flex items-center justify-between px-1"
                  style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }}
                >
                  <button
                    onClick={() => {
                      setIsOpenProfile(false);
                      if (onTabChange) onTabChange('ayarlar');
                      window.dispatchEvent(new CustomEvent('oltvia_switch_tab', { detail: { tab: 'ayarlar' } }));
                    }}
                    className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 hover:text-purple-500 transition-colors cursor-pointer"
                  >
                    <Settings size={13} />
                    <span>Ayarlar</span>
                  </button>

                  <button
                    onClick={() => {
                      setIsOpenProfile(false);
                      if (typeof window !== "undefined") {
                        localStorage.removeItem("oltvia_token");
                        localStorage.removeItem("oltvia_user");
                        window.location.href = "/giris";
                      }
                    }}
                    className="flex items-center gap-1.5 text-[11px] font-bold text-rose-500 hover:text-rose-400 transition-colors cursor-pointer"
                  >
                    <LogOut size={13} />
                    <span>Çıkış Yap</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
