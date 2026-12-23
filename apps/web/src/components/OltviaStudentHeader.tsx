"use client";
import React, { useEffect, useRef, useState, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { openTool } from '@/lib/panelTools';
import { authFetch } from '@/lib/authFetch';
import { OltviaFramedAvatar } from './OltviaMilestoneArcCarousel';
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
  Award,
  Users,
  CheckSquare,
  MessageSquareText,
  BarChart3,
  TrendingUp,
  School
} from 'lucide-react';
import { PortalRole, ROLE_CONFIGS, SidebarTheme } from './OltviaStudentSidebar';
import { recordStudentLogin,
  syncStreakFromBackend, getEquippedAvatarFrame, MILESTONES } from '../lib/streakManager';
import { logout } from '@/lib/session';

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
              ? 'linear-gradient(to right, rgba(13, 27, 42, 0.45) 0%, rgba(13, 27, 42, 0.15) 50%, rgba(13, 27, 42, 0.45) 100%)'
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
            ? 'linear-gradient(to right, rgba(13, 27, 42, 0.40) 0%, rgba(13, 27, 42, 0.15) 50%, rgba(13, 27, 42, 0.40) 100%)'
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
  const notifDropdownRef = useRef<HTMLDivElement>(null);
  const profileDropdownRef = useRef<HTMLDivElement>(null);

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
  const [streakCount, setStreakCount] = useState<number>(0);
  const [studentRank, setStudentRank] = useState<number | null>(null);
  const [teacherBranchCount, setTeacherBranchCount] = useState<number | null>(null);
  const [teacherHomeworkCount, setTeacherHomeworkCount] = useState<number | null>(null);
  const [equippedFrame, setEquippedFrame] = useState<string>('spark_bronze');

  // Çerçeve stilini belirle
  const getAvatarFrameStyle = (frameId: string) => {
    switch (frameId) {
      case 'spark_bronze':
        return 'ring-2 ring-amber-600 shadow-[0_0_8px_rgba(184,139,70,0.7)]';
      case 'flame_amber':
        return 'ring-2 ring-amber-500 shadow-[0_0_10px_rgba(209,174,116,0.8)]';
      case 'fire_starter':
        return 'ring-2 ring-orange-500 shadow-[0_0_10px_rgba(198,117,95,0.8)]';
      case 'momentum_spark':
        return 'ring-2 ring-yellow-400 shadow-[0_0_10px_rgba(215,183,130,0.8)]';
      case 'rhythm_purple':
        return 'ring-2 ring-purple-500 shadow-[0_0_10px_rgba(114,139,164,0.8)]';
      case 'aura_indigo':
        return 'ring-2 ring-indigo-500 shadow-[0_0_10px_rgba(100,127,154,0.8)]';
      case 'fire_ring':
        return 'ring-2 ring-orange-500 shadow-[0_0_12px_rgba(211,139,119,0.9)] animate-pulse';
      case 'shield_emerald':
        return 'ring-2 ring-emerald-500 shadow-[0_0_10px_rgba(143,164,145,0.8)]';
      case 'steel_will':
        return 'ring-2 ring-slate-300 dark:ring-white shadow-[0_0_10px_rgba(255,255,255,0.8)]';
      case 'legend_crown':
        return 'ring-2 ring-yellow-400 shadow-[0_0_12px_rgba(215,183,130,1)]';
      case 'century_gold':
        return 'ring-2 ring-amber-300 shadow-[0_0_14px_rgba(224,198,152,1)] animate-pulse';
      case 'titan_lightning':
        return 'ring-2 ring-rose-500 shadow-[0_0_14px_rgba(198,117,94,1)]';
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
      // Yerel kopya hızlı açılış içindir; asıl seri hesaptan gelir
      void syncStreakFromBackend();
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

  // Rol eşleştirme yardımcısı (backend İngilizce rolleri ↔ frontend Türkçe rolleri)
  const matchesRole = (backendRole: string | undefined | null, targetRole: string): boolean => {
    if (!backendRole) return targetRole === 'ogrenci';
    const r = backendRole.toLowerCase();
    if (targetRole === 'ogrenci') return r === 'student' || r === 'ogrenci';
    if (targetRole === 'ogretmen') return r === 'teacher' || r === 'ogretmen';
    if (targetRole === 'veli') return r === 'parent' || r === 'veli';
    if (targetRole === 'yonetim' || targetRole === 'idare') {
      return r === 'school_admin' || r === 'admin' || r === 'yonetim' || r === 'idare' || r === 'superadmin';
    }
    return false;
  };

  // Gerçek kullanıcı bilgisi + role özel canlı backend metrikleri
  useEffect(() => {
    let cancelled = false;
    setUserName(roleConfig.userName);
    setUserSubtitle(roleConfig.userSubtitle);
    setUserInitials(roleConfig.userInitials);

    const applyName = (fullName: string, subtitle?: string) => {
      const clean = fullName.trim();
      if (!clean) return;
      setUserName(clean);
      const parts = clean.split(/\s+/);
      const initials =
        parts.length >= 2
          ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
          : clean.slice(0, 2).toUpperCase();
      setUserInitials(initials);
      if (subtitle) setUserSubtitle(subtitle);
    };

    try {
      const raw = localStorage.getItem('oltvia_user');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.full_name && matchesRole(parsed.role, roleKey)) {
          const sub =
            parsed.class_name && parsed.tenant_name
              ? `${parsed.class_name} • ${parsed.tenant_name}`
              : parsed.tenant_name || roleConfig.userSubtitle;
          applyName(parsed.full_name, sub);
        }
      }
    } catch {
      // ignore
    }

    const fetchRoleBackendData = async () => {
      try {
        // 1. Canlı oturum kullanıcısını çek (/api/v1/auth/me)
        const meRes = await authFetch(`${BACKEND_URL}/api/v1/auth/me`);
        if (!cancelled && meRes.ok) {
          const meData = await meRes.json();
          const u = meData?.user || meData;
          if (u?.full_name && matchesRole(u.role, roleKey)) {
            const roleLabel =
              roleKey === 'ogretmen'
                ? 'Öğretmen'
                : roleKey === 'veli'
                ? 'Veli'
                : roleKey === 'yonetim'
                ? 'Okul İdaresi'
                : 'Öğrenci';
            const sub = u.tenant_name ? `${roleLabel} • ${u.tenant_name}` : roleConfig.userSubtitle;
            applyName(u.full_name, sub);
          }
        }

        // 2. Role özel canlı profil menü metrikleri
        if (roleKey === 'ogrenci') {
          const [streakRes, rankRes] = await Promise.all([
            authFetch(`${BACKEND_URL}/api/v1/student/streak`).catch(() => null),
            authFetch(`${BACKEND_URL}/api/v1/student/rankings`).catch(() => null),
          ]);
          if (!cancelled && streakRes?.ok) {
            const sData = await streakRes.json();
            if (typeof sData?.current_streak === 'number') setStreakCount(sData.current_streak);
            if (typeof sData?.equipped_avatar_frame === 'string') setEquippedFrame(sData.equipped_avatar_frame);
          }
          if (!cancelled && rankRes?.ok) {
            const rData = await rankRes.json();
            const myRow = Array.isArray(rData?.class_leaderboard)
              ? rData.class_leaderboard.find((x: any) => x?.is_current_user)
              : null;
            const rankVal = myRow?.rank ?? rData?.summary?.class_rank ?? rData?.class_rank ?? null;
            if (typeof rankVal === 'number') setStudentRank(rankVal);
          }
        } else if (roleKey === 'ogretmen') {
          const [branchRes, hwRes] = await Promise.all([
            authFetch(`${BACKEND_URL}/api/v1/teacher/branches`).catch(() => null),
            authFetch(`${BACKEND_URL}/api/v1/teacher/homeworks`).catch(() => null),
          ]);
          if (!cancelled && branchRes?.ok) {
            const branches = await branchRes.json();
            if (Array.isArray(branches)) setTeacherBranchCount(branches.length);
          }
          if (!cancelled && hwRes?.ok) {
            const hws = await hwRes.json();
            if (Array.isArray(hws)) setTeacherHomeworkCount(hws.length);
          }
        }
      } catch {
        // Backend erişilemezse mevcut değerlerle sessizce devam et
      }
    };

    fetchRoleBackendData();
    return () => {
      cancelled = true;
    };
  }, [roleKey, roleConfig]);

  const renderRoleAvatar = (size: number) => {
    if (roleKey === 'ogrenci') {
      return (
        <OltviaFramedAvatar
          frameId={equippedFrame}
          initials={userInitials}
          size={size}
          isDark={isDark}
          showOnlineDot
        />
      );
    }
    return (
      <div
        className="relative rounded-full flex items-center justify-center shrink-0 select-none font-bold tracking-tight"
        style={{
          width: size,
          height: size,
          fontSize: size >= 44 ? 15 : 12,
          background: isDark
            ? 'linear-gradient(145deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.04) 100%)'
            : 'linear-gradient(145deg, rgba(255,255,255,0.96) 0%, rgba(242,239,219,0.85) 100%)',
          border: isDark ? '1px solid rgba(255,255,255,0.20)' : '1px solid rgba(13,27,42,0.12)',
          boxShadow: isDark
            ? 'inset 0 1px 0 rgba(255,255,255,0.22), 0 4px 12px -4px rgba(0,0,0,0.55)'
            : 'inset 0 1px 0 #FFFFFF, 0 4px 12px -4px rgba(13,27,42,0.12)',
          color: isDark ? '#F4F1DE' : '#0D1B2A',
        }}
      >
        {userInitials}
        <span
          className="absolute -bottom-0.5 -right-0.5 rounded-full"
          style={{
            width: size >= 44 ? 11 : 9,
            height: size >= 44 ? 11 : 9,
            backgroundColor: 'var(--c-sage)',
            border: `2px solid ${isDark ? '#0D1B2A' : '#FFFFFF'}`,
            boxShadow: '0 0 6px rgba(143,164,145,0.55)',
          }}
        />
      </div>
    );
  };

  type ProfileMenuItem = {
    tab: string;
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ size?: number | string; strokeWidth?: number | string }>;
    accent?: 'neutral' | 'coral' | 'emerald' | 'violet' | 'amber';
    badge?: string | null;
  };

  const profileMenuItems: ProfileMenuItem[] = useMemo(() => {
    if (roleKey === 'ogrenci') {
      return [
        {
          tab: 'profilim',
          title: 'Profilim',
          subtitle: 'Kişisel & akademik kayıtlarım',
          icon: User,
          accent: 'neutral',
        },
        {
          tab: 'zincir-ve-hedef',
          title: 'İstikrar Serisi',
          subtitle: 'Çalışma serisi & profil çerçeveleri',
          icon: Flame,
          accent: 'coral',
          badge: `${streakCount} Gün`,
        },
        {
          tab: 'siralamam',
          title: 'Sıralamam',
          subtitle: 'YKS & şube başarı sıralaması',
          icon: Trophy,
          accent: 'emerald',
          badge: studentRank !== null ? `#${studentRank}` : null,
        },
      ];
    }
    if (roleKey === 'ogretmen') {
      return [
        {
          tab: 'siniflarim',
          title: 'Sınıflarım & Öğrenciler',
          subtitle: 'Atandığın şubeler ve öğrenci listesi',
          icon: Users,
          accent: 'violet',
          badge: teacherBranchCount !== null ? `${teacherBranchCount} Şube` : null,
        },
        {
          tab: 'odev-takip',
          title: 'Ödev & Görev Takibi',
          subtitle: 'Verilen ödevler ve teslim durumu',
          icon: CheckSquare,
          accent: 'amber',
          badge: teacherHomeworkCount !== null ? `${teacherHomeworkCount} Ödev` : null,
        },
        {
          tab: 'mesajlar',
          title: 'Mesajlar',
          subtitle: 'Öğrenci ve veli iletişim kutusu',
          icon: MessageSquareText,
          accent: 'neutral',
        },
      ];
    }
    if (roleKey === 'veli') {
      return [
        {
          tab: 'gunluk-takip',
          title: 'Günlük İlerleme & Takip',
          subtitle: 'Öğrencinin günlük çalışma ritmi',
          icon: TrendingUp,
          accent: 'emerald',
        },
        {
          tab: 'sinav-sonuclari',
          title: 'Sınav & Deneme Sonuçları',
          subtitle: 'Yazılı notları ve TYT/AYT analizi',
          icon: GraduationCap,
          accent: 'violet',
        },
        {
          tab: 'ogretmen-iletisim',
          title: 'Öğretmen İletişim',
          subtitle: 'Branş öğretmenleri ile görüşme',
          icon: MessageSquareText,
          accent: 'neutral',
        },
      ];
    }
    return [
      {
        tab: 'kurumsal-genel-bakis',
        title: 'Kurumsal Genel Bakış',
        subtitle: 'Okul geneli performans ve özet',
        icon: BarChart3,
        accent: 'violet',
      },
      {
        tab: 'siniflar-subeler',
        title: 'Sınıflar & Şubeler',
        subtitle: 'Şube yapısı ve öğrenci dağılımı',
        icon: School,
        accent: 'emerald',
      },
      {
        tab: 'ogretmen-zumre-takip',
        title: 'Öğretmen & Zümre Takibi',
        subtitle: 'Branş kadrosu ve müfredat ilerlemesi',
        icon: Users,
        accent: 'neutral',
      },
    ];
  }, [roleKey, streakCount, studentRank, teacherBranchCount, teacherHomeworkCount]);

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
          bg: isDark ? 'rgba(209, 174, 116, 0.18)' : 'rgba(209, 174, 116, 0.12)',
          border: 'rgba(209, 174, 116, 0.35)',
          color: isDark ? '#E8D5AF' : '#936B2F',
          label: 'Sınav / Deneme',
        };
      case 'lesson':
        return {
          icon: Clock,
          bg: isDark ? 'rgba(114, 139, 164, 0.18)' : 'rgba(114, 139, 164, 0.12)',
          border: 'rgba(114, 139, 164, 0.35)',
          color: isDark ? '#BBC8D4' : '#4A6481',
          label: 'Ders Hatırlatma',
        };
      case 'assignment':
        return {
          icon: FileText,
          bg: isDark ? 'rgba(100, 127, 154, 0.18)' : 'rgba(100, 127, 154, 0.12)',
          border: 'rgba(100, 127, 154, 0.35)',
          color: isDark ? '#ACBBCA' : '#334962',
          label: 'Ödev & Görev',
        };
      case 'announcement':
        return {
          icon: Building2,
          bg: isDark ? 'rgba(143, 164, 145, 0.18)' : 'rgba(143, 164, 145, 0.12)',
          border: 'rgba(143, 164, 145, 0.35)',
          color: isDark ? '#C4D0C4' : '#576C5B',
          label: 'Okul İdaresi',
        };
      case 'system':
      default:
        return {
          icon: Sparkles,
          bg: isDark ? 'rgba(145, 166, 185, 0.18)' : 'rgba(145, 166, 185, 0.12)',
          border: 'rgba(145, 166, 185, 0.35)',
          color: isDark ? '#CAD4DD' : '#516B88',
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
      <div data-oltvia-header-search="true" className="pointer-events-auto absolute left-1/2 top-0 -translate-x-1/2 h-full flex items-center justify-center w-full max-w-[340px] sm:max-w-[440px] md:max-w-[520px] lg:max-w-[600px] px-2">
        <button
          type="button"
          onClick={() => openTool('palette', null)}
          aria-label="Ara ve git"
          aria-keyshortcuts="Meta+K Control+K"
          className="relative w-full h-11 rounded-full flex items-center px-4 gap-3 cursor-pointer active:scale-[0.99] transition-transform duration-200"
          style={{
            background: 'var(--glass-bg)',
            border: 'var(--glass-border)',
            boxShadow: 'var(--glass-shadow)',
            backdropFilter: 'var(--glass-filter)',
            WebkitBackdropFilter: 'var(--glass-filter)',
          }}
        >
          <Search
            size={17}
            strokeWidth={2.2}
            className="shrink-0 transition-colors duration-150"
            style={{
              color: isDark ? 'rgba(255,255,255,0.68)' : 'rgba(13,27,42,0.68)',
            }}
          />

          <span className="flex-1 text-left truncate text-sm font-medium tracking-tight" style={{ color: isDark ? 'rgba(244,241,222,0.72)' : 'rgba(13,27,42,0.72)' }}>
            {roleConfig.searchPlaceholder}
          </span>

          <div
            className="shrink-0 flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wider select-none"
            style={{
              background: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(13,27,42,0.06)',
              color: isDark ? 'rgba(255,255,255,0.68)' : 'rgba(13,27,42,0.68)',
              border: isDark
                ? '1px solid rgba(255,255,255,0.12)'
                : '1px solid rgba(13,27,42,0.08)',
            }}
          >
            <span className="text-[10px]">⌘</span>
            <span>K</span>
          </div>
        </button>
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
              ? 'text-[#F4F1DE]'
              : 'text-[#0D1B2A]')
          }
          style={{
            background: 'var(--glass-bg)',
            border: 'var(--glass-border)',
            boxShadow: 'var(--glass-shadow)',
            backdropFilter: 'var(--glass-filter)',
            WebkitBackdropFilter: 'var(--glass-filter)',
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
                  ? 'bg-gradient-to-tr from-[#B79A66] to-[#758EA7] shadow-[0_0_12px_rgba(183,154,102,0.8)]'
                  : 'bg-gradient-to-tr from-amber-400 to-orange-500 shadow-[0_0_12px_rgba(209,174,116,0.9)]')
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
                  ? 'translate-x-0 bg-[#0D1B2A] border border-[#B79A66]/50 shadow-[inset_-2px_-2px_4px_rgba(255,255,255,0.2)]'
                  : 'translate-x-6 opacity-0 bg-[#0D1B2A]')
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
              background: 'var(--glass-bg)',
              border: 'var(--glass-border)',
              boxShadow: 'var(--glass-shadow)',
              backdropFilter: 'var(--glass-filter)',
              WebkitBackdropFilter: 'var(--glass-filter)',
              color: isDark ? '#F4F1DE' : '#0D1B2A',
            }}
          >
            <Bell size={19} strokeWidth={2.1} />

            {/* Okunmamış Bildirim Sayacı Rozeti */}
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-gradient-to-r from-purple-600 via-indigo-600 to-rose-500 text-[10.5px] font-black text-white shadow-[0_0_12px_rgba(114,139,164,0.7)] animate-in zoom-in-75 duration-200">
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
                  background: 'var(--glass-bg-solid)',
                  border: 'var(--glass-border)',
                  boxShadow: 'var(--glass-shadow)',
                  backdropFilter: 'var(--glass-filter)',
                  WebkitBackdropFilter: 'var(--glass-filter)',
                }}
              >
                {/* Popover Üst Başlık */}
                <div className="flex items-center justify-between pb-3.5 border-b" style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)' }}>
                  <div className="flex items-center gap-3">
                    <div
                      className="w-9 h-9 rounded-2xl flex items-center justify-center relative"
                      style={{
                        background: isDark
                          ? 'linear-gradient(145deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.03) 100%)'
                          : 'linear-gradient(145deg, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.62) 100%)',
                        border: isDark ? '1px solid rgba(255,255,255,0.16)' : '1px solid rgba(13,27,42,0.08)',
                        boxShadow: isDark
                          ? 'inset 0 1px 0 rgba(255,255,255,0.24), 0 6px 16px -6px rgba(0,0,0,0.55)'
                          : 'inset 0 1px 0 #FFFFFF, 0 6px 14px -6px rgba(13,27,42,0.12)',
                        color: isDark ? '#F4F1DE' : '#0D1B2A',
                      }}
                    >
                      <Bell size={16} strokeWidth={2.2} />
                      {unreadCount > 0 && (
                        <span
                          className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: 'var(--c-sand)', boxShadow: '0 0 6px #B79A66' }}
                        />
                      )}
                    </div>
                    <div>
                      <h3
                        className="text-sm font-extrabold tracking-tight"
                        style={{ color: isDark ? '#F4F1DE' : '#0D1B2A' }}
                      >
                        Bildirimler
                      </h3>
                      <p className="text-[10.5px] font-medium" style={{ color: isDark ? 'rgba(244,241,222,0.68)' : 'rgba(13,27,42,0.68)' }}>
                        İdare, öğretmen ve sınav duyuruları
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllAsRead}
                        className="px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer hover:opacity-90"
                        style={{
                          background: isDark
                            ? 'linear-gradient(135deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.04) 100%)'
                            : 'linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.6) 100%)',
                          border: isDark ? '1px solid rgba(255,255,255,0.14)' : '1px solid rgba(13,27,42,0.08)',
                          color: isDark ? '#F4F1DE' : '#0D1B2A',
                        }}
                        title="Tümünü okundu yap"
                      >
                        <CheckCheck size={13} />
                        <span>Tümü Okundu</span>
                      </button>
                    )}
                    <button
                      onClick={() => setIsOpenNotifications(false)}
                      className="p-1.5 rounded-full transition-colors cursor-pointer hover:bg-white/10"
                      style={{ color: isDark ? 'rgba(255,255,255,0.68)' : 'rgba(13,27,42,0.68)' }}
                    >
                      <X size={15} />
                    </button>
                  </div>
                </div>

                {/* Filtre Sekmeleri: Tümü & Okunmamış (Liquid Glass Segmented Pill) */}
                <div className="pt-3 pb-2">
                  <div
                    className="inline-flex items-center p-1 rounded-full gap-1"
                    style={{
                      background: isDark
                        ? 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.02) 100%)'
                        : 'rgba(13,27,42,0.05)',
                      border: isDark ? '1px solid rgba(255,255,255,0.09)' : '1px solid rgba(13,27,42,0.07)',
                      boxShadow: isDark ? 'inset 0 1px 2px rgba(0,0,0,0.35)' : 'inset 0 1px 2px rgba(0,0,0,0.04)',
                    }}
                  >
                    <button
                      onClick={() => setNotifFilter('all')}
                      className="relative px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer"
                      style={{
                        color:
                          notifFilter === 'all'
                            ? isDark
                              ? '#FFFFFF'
                              : '#0D1B2A'
                            : isDark
                            ? 'rgba(244,241,222,0.55)'
                            : 'rgba(13,27,42,0.55)',
                      }}
                    >
                      {notifFilter === 'all' && (
                        <motion.span
                          layoutId="notifFilterGlassPill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-full"
                          style={{
                            background: isDark
                              ? 'linear-gradient(135deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.06) 100%)'
                              : 'linear-gradient(135deg, rgba(255,255,255,0.98) 0%, rgba(255,255,255,0.82) 100%)',
                            border: isDark ? '1px solid rgba(255,255,255,0.22)' : '1px solid rgba(255,255,255,1)',
                            boxShadow: isDark
                              ? 'inset 0 1px 0 rgba(255,255,255,0.28), 0 4px 12px -4px rgba(0,0,0,0.55)'
                              : 'inset 0 1px 0 #FFFFFF, 0 3px 10px -3px rgba(13,27,42,0.14)',
                          }}
                        />
                      )}
                      <span className="relative z-10">Tümü ({notifications.length})</span>
                    </button>

                    <button
                      onClick={() => setNotifFilter('unread')}
                      className="relative px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5"
                      style={{
                        color:
                          notifFilter === 'unread'
                            ? isDark
                              ? '#FFFFFF'
                              : '#0D1B2A'
                            : isDark
                            ? 'rgba(244,241,222,0.55)'
                            : 'rgba(13,27,42,0.55)',
                      }}
                    >
                      {notifFilter === 'unread' && (
                        <motion.span
                          layoutId="notifFilterGlassPill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-full"
                          style={{
                            background: isDark
                              ? 'linear-gradient(135deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.06) 100%)'
                              : 'linear-gradient(135deg, rgba(255,255,255,0.98) 0%, rgba(255,255,255,0.82) 100%)',
                            border: isDark ? '1px solid rgba(255,255,255,0.22)' : '1px solid rgba(255,255,255,1)',
                            boxShadow: isDark
                              ? 'inset 0 1px 0 rgba(255,255,255,0.28), 0 4px 12px -4px rgba(0,0,0,0.55)'
                              : 'inset 0 1px 0 #FFFFFF, 0 3px 10px -3px rgba(13,27,42,0.14)',
                          }}
                        />
                      )}
                      <span className="relative z-10">Okunmamış</span>
                      {unreadCount > 0 && (
                        <span
                          className="relative z-10 min-w-[16px] h-4 px-1 rounded-full text-white text-[9.5px] font-bold flex items-center justify-center"
                          style={{ backgroundColor: 'var(--c-sand)', boxShadow: '0 0 8px rgba(183,154,102,0.55)' }}
                        >
                          {unreadCount}
                        </span>
                      )}
                    </button>
                  </div>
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
                          color: isDark ? 'rgba(255,255,255,0.68)' : 'rgba(0,0,0,0.68)',
                        }}
                      >
                        <Sparkles size={24} />
                      </div>
                      <p className="text-xs font-bold" style={{ color: isDark ? '#F4F1DE' : '#0D1B2A' }}>
                        {notifFilter === 'unread' ? 'Okunmamış bildiriminiz yok.' : 'Henüz bildirim bulunmuyor.'}
                      </p>
                      <p className="text-[11px] mt-0.5" style={{ color: isDark ? 'rgba(244,241,222,0.68)' : 'rgba(13,27,42,0.68)' }}>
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
                                    style={{ color: isDark ? 'rgba(244,241,222,0.68)' : 'rgba(13,27,42,0.68)' }}
                                  >
                                    {n.time_ago}
                                  </span>
                                  {!n.is_read && (
                                    <span className="w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_6px_rgba(198,117,94,0.8)]" />
                                  )}
                                </div>
                              </div>

                              <h4
                                className="text-xs font-bold tracking-tight line-clamp-1"
                                style={{ color: isDark ? '#F4F1DE' : '#0D1B2A' }}
                              >
                                {n.title}
                              </h4>

                              <p
                                className="text-[11px] leading-relaxed mt-1 line-clamp-2"
                                style={{ color: isDark ? 'rgba(244,241,222,0.7)' : 'rgba(13,27,42,0.7)' }}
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
                    color: isDark ? 'rgba(244,241,222,0.68)' : 'rgba(13,27,42,0.68)',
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
              background: 'var(--glass-bg)',
              border: 'var(--glass-border)',
              boxShadow: 'var(--glass-shadow)',
              backdropFilter: 'var(--glass-filter)',
              WebkitBackdropFilter: 'var(--glass-filter)',
            }}
          >
            {/* Avatar + Çevrimiçi Göstergesi (Öğrencide çerçeveli, diğer rollerde saf cam) */}
            <div className="relative z-10">{renderRoleAvatar(34)}</div>

            {/* İsim ve Ünvan/Sınıf Bilgisi */}
            <div className="hidden sm:flex flex-col text-left leading-tight relative z-10">
              <span
                className="text-[13px] font-bold tracking-tight"
                style={{ color: isDark ? '#F4F1DE' : '#0D1B2A' }}
              >
                {userName}
              </span>
              <span
                className="text-[10.5px] font-medium"
                style={{ color: isDark ? 'rgba(244,241,222,0.68)' : 'rgba(13,27,42,0.68)' }}
              >
                {userSubtitle}
              </span>
            </div>

            <ChevronDown
              size={14}
              strokeWidth={2.4}
              className={`transition-transform duration-200 relative z-10 ${isOpenProfile ? 'rotate-180 text-purple-500' : ''}`}
              style={{
                color: isDark ? 'rgba(244,241,222,0.68)' : 'rgba(13,27,42,0.68)',
              }}
            />
          </div>

          {/* Açılır Role Duyarlı Liquid Glass Profil Menüsü */}
          <AnimatePresence>
            {isOpenProfile && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="absolute right-0 top-14 w-[312px] sm:w-[328px] rounded-[26px] p-3 z-50 select-none overflow-hidden"
                style={{
                  background: 'var(--glass-bg-solid)',
                  border: 'var(--glass-border)',
                  boxShadow: 'var(--glass-shadow)',
                  backdropFilter: 'var(--glass-filter)',
                  WebkitBackdropFilter: 'var(--glass-filter)',
                }}
              >
                {/* 1. Üst Kimlik Kartı (Saf Liquid Glass) */}
                <div
                  className="p-3.5 rounded-[20px] mb-2.5 flex items-center gap-3.5 relative overflow-hidden"
                  style={{
                    background: isDark
                      ? 'linear-gradient(135deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.025) 100%)'
                      : 'linear-gradient(135deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.62) 100%)',
                    border: isDark ? '1px solid rgba(255,255,255,0.10)' : '1px solid rgba(13,27,42,0.07)',
                    boxShadow: isDark ? 'inset 0 1px 0 rgba(255,255,255,0.16)' : 'inset 0 1px 0 #FFFFFF',
                  }}
                >
                  {renderRoleAvatar(48)}

                  <div className="flex-1 min-w-0">
                    <h4
                      className="text-[14.5px] font-bold tracking-tight truncate"
                      style={{ color: isDark ? '#F4F1DE' : '#0D1B2A' }}
                    >
                      {userName}
                    </h4>
                    <p
                      className="text-[11.5px] font-medium truncate mt-0.5"
                      style={{ color: isDark ? 'rgba(244,241,222,0.68)' : 'rgba(13,27,42,0.68)' }}
                    >
                      {userSubtitle}
                    </p>
                  </div>
                </div>

                {/* 2. Role Duyarlı Minimal Liquid Glass Menü Öğeleri */}
                <div className="space-y-1">
                  {profileMenuItems.map((item) => {
                    const Icon = item.icon;
                    const accentStyles = {
                      neutral: {
                        bg: isDark
                          ? 'linear-gradient(145deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.03) 100%)'
                          : 'linear-gradient(145deg, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.65) 100%)',
                        border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(13,27,42,0.08)',
                        color: isDark ? '#F4F1DE' : '#0D1B2A',
                        dot: '#90A4B8',
                        badgeText: isDark ? '#F4F1DE' : '#0D1B2A',
                        badgeBg: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(13,27,42,0.06)',
                        badgeBorder: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(13,27,42,0.10)',
                      },
                      coral: {
                        bg: isDark
                          ? 'linear-gradient(145deg, rgba(183,154,102,0.16) 0%, rgba(255,255,255,0.03) 100%)'
                          : 'linear-gradient(145deg, rgba(183,154,102,0.12) 0%, rgba(255,255,255,0.75) 100%)',
                        border: '1px solid rgba(183,154,102,0.28)',
                        color: 'var(--sand-ink)',
                        dot: 'var(--c-sand)',
                        badgeText: isDark ? '#E6D9BF' : '#9A4A36',
                        badgeBg: isDark ? 'rgba(183,154,102,0.12)' : 'rgba(183,154,102,0.08)',
                        badgeBorder: 'rgba(183,154,102,0.28)',
                      },
                      emerald: {
                        bg: isDark
                          ? 'linear-gradient(145deg, rgba(169,187,170,0.16) 0%, rgba(255,255,255,0.03) 100%)'
                          : 'linear-gradient(145deg, rgba(143,164,145,0.12) 0%, rgba(255,255,255,0.75) 100%)',
                        border: '1px solid rgba(169,187,170,0.28)',
                        color: isDark ? 'var(--c-sage)' : '#708673',
                        dot: 'var(--c-sage)',
                        badgeText: isDark ? '#ECF0EA' : '#435647',
                        badgeBg: isDark ? 'rgba(143,164,145,0.12)' : 'rgba(143,164,145,0.08)',
                        badgeBorder: 'rgba(169,187,170,0.28)',
                      },
                      violet: {
                        bg: isDark
                          ? 'linear-gradient(145deg, rgba(107,133,159,0.18) 0%, rgba(255,255,255,0.03) 100%)'
                          : 'linear-gradient(145deg, rgba(65,90,119,0.10) 0%, rgba(255,255,255,0.75) 100%)',
                        border: isDark ? '1px solid rgba(143,164,184,0.30)' : '1px solid rgba(65,90,119,0.22)',
                        color: isDark ? '#B5C3D0' : 'var(--c-steel)',
                        dot: 'var(--c-steel-soft)',
                        badgeText: isDark ? '#F1EDD9' : '#2F445C',
                        badgeBg: isDark ? 'rgba(107,133,159,0.14)' : 'rgba(65,90,119,0.08)',
                        badgeBorder: isDark ? 'rgba(143,164,184,0.30)' : 'rgba(65,90,119,0.22)',
                      },
                      amber: {
                        bg: isDark
                          ? 'linear-gradient(145deg, rgba(209,174,116,0.18) 0%, rgba(255,255,255,0.03) 100%)'
                          : 'linear-gradient(145deg, rgba(209,174,116,0.12) 0%, rgba(255,255,255,0.75) 100%)',
                        border: '1px solid rgba(224,198,152,0.30)',
                        color: isDark ? 'var(--c-ochre)' : '#936B2F',
                        dot: 'var(--c-ochre)',
                        badgeText: isDark ? '#F5EBD6' : '#8D4331',
                        badgeBg: isDark ? 'rgba(209,174,116,0.14)' : 'rgba(209,174,116,0.08)',
                        badgeBorder: 'rgba(224,198,152,0.30)',
                      },
                    }[item.accent || 'neutral'];

                    return (
                      <button
                        key={item.tab}
                        type="button"
                        onClick={() => {
                          setIsOpenProfile(false);
                          if (onTabChange) onTabChange(item.tab);
                          window.dispatchEvent(new CustomEvent('oltvia_switch_tab', { detail: { tab: item.tab } }));
                        }}
                        className="w-full p-2.5 rounded-2xl transition-all duration-200 cursor-pointer flex items-center justify-between gap-3 group text-left hover:bg-white/[0.06] dark:hover:bg-white/[0.06]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105"
                            style={{
                              background: accentStyles.bg,
                              border: accentStyles.border,
                              boxShadow: isDark ? 'inset 0 1px 0 rgba(255,255,255,0.16)' : 'inset 0 1px 0 #FFFFFF',
                              color: accentStyles.color,
                            }}
                          >
                            <Icon size={16} strokeWidth={2.1} />
                          </div>
                          <div className="min-w-0">
                            <div
                              className="text-[13px] font-semibold tracking-tight truncate"
                              style={{ color: isDark ? '#F4F1DE' : '#0D1B2A' }}
                            >
                              {item.title}
                            </div>
                            <div
                              className="text-[11px] font-medium truncate"
                              style={{ color: isDark ? 'rgba(244,241,222,0.68)' : 'rgba(13,27,42,0.68)' }}
                            >
                              {item.subtitle}
                            </div>
                          </div>
                        </div>

                        {item.badge ? (
                          <span
                            className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-[10.5px] font-semibold tabular-nums shrink-0"
                            style={{
                              color: accentStyles.badgeText,
                              background: accentStyles.badgeBg,
                              border: `1px solid ${accentStyles.badgeBorder}`,
                            }}
                          >
                            <span
                              className="w-1.5 h-1.5 rounded-full"
                              style={{ backgroundColor: accentStyles.dot, boxShadow: `0 0 6px ${accentStyles.dot}` }}
                            />
                            {item.badge}
                          </span>
                        ) : (
                          <ChevronRight
                            size={15}
                            className="shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                            style={{ color: isDark ? 'rgba(244,241,222,0.68)' : 'rgba(13,27,42,0.68)' }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* 3. Alt Kısım: Ayarlar & Çıkış Yap */}
                <div
                  className="mt-2.5 pt-2.5 border-t flex items-center justify-between gap-2 px-1"
                  style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(13,27,42,0.07)' }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpenProfile(false);
                      if (onTabChange) onTabChange('ayarlar');
                      window.dispatchEvent(new CustomEvent('oltvia_switch_tab', { detail: { tab: 'ayarlar' } }));
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11.5px] font-semibold transition-colors cursor-pointer hover:bg-white/[0.07]"
                    style={{ color: isDark ? 'rgba(244,241,222,0.72)' : 'rgba(13,27,42,0.72)' }}
                  >
                    <Settings size={13} />
                    <span>Ayarlar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsOpenProfile(false);
                      logout();
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11.5px] font-semibold transition-colors cursor-pointer hover:bg-[#B79A66]/15"
                    style={{ color: 'var(--sand-ink)' }}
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
