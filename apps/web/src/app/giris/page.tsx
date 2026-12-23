"use client";
import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  ArrowRight, ArrowLeft, Eye, EyeOff,
  Sparkles, Loader2, CheckCircle2, AlertCircle, Building2, Lock, User,
  Mail, Smartphone, ShieldCheck, Check
} from 'lucide-react';
import '../landing.css';
import LoginStage from '@/components/landing/LoginStage';
import { EASE } from '@/components/landing/motion';
import { clearSession } from '@/lib/session';

type RoleType = 'ogrenci' | 'ogretmen' | 'veli' | 'idare';

interface RoleConfig {
  id: RoleType;
  tabLabel: string;
  heading: string;
  subheading: string;
  buttonText: string;
  accentColor: string;
  defaultCode: string;
  defaultIdentity: string;
  identityPlaceholder: string;
  identityLabel: string;
  identityType: string;
  hasSchoolCode: boolean;
}

const ROLES: Record<RoleType, RoleConfig> = {
  ogrenci: {
    id: 'ogrenci',
    tabLabel: 'Öğrenci',
    heading: 'Öğrenci Girişi',
    subheading: 'Derslerinize ve hedeflerinize erişmek için bilgilerinizi girin.',
    buttonText: 'Giriş Yap',
    accentColor: '#5B3FD9',
    defaultCode: 'IST-101',
    defaultIdentity: '1094',
    identityLabel: 'Öğrenci Numarası, Kullanıcı Adı veya E-Posta',
    identityPlaceholder: 'Örn: 1094, arda veya arda.yilmaz@istanbul.oltvia.com',
    identityType: 'text',
    hasSchoolCode: true,
  },
  ogretmen: {
    id: 'ogretmen',
    tabLabel: 'Öğretmen',
    heading: 'Öğretmen Girişi',
    subheading: 'Sınıflarınızı ve ders içeriklerinizi yönetmek için oturum açın.',
    buttonText: 'Giriş Yap',
    accentColor: '#5B3FD9',
    defaultCode: 'IST-101',
    defaultIdentity: 'burak.aksoy@istanbul.oltvia.com',
    identityLabel: 'Kurumsal E-Posta Adresi veya Kullanıcı Adı',
    identityPlaceholder: 'Örn: burak.aksoy@istanbul.oltvia.com',
    identityType: 'text',
    hasSchoolCode: true,
  },
  veli: {
    id: 'veli',
    tabLabel: 'Veli',
    heading: 'Veli Girişi',
    subheading: 'Öğrencinizin gelişim durumunu ve ders takibini anlık izleyin.',
    buttonText: 'Giriş Yap',
    accentColor: '#5B3FD9',
    defaultCode: 'IST-101',
    defaultIdentity: '05551234567',
    identityLabel: 'Kayıtlı Telefon Numarası veya E-Posta',
    identityPlaceholder: '05551234567 veya mehmet.yilmaz@gmail.com',
    identityType: 'text',
    hasSchoolCode: true,
  },
  idare: {
    id: 'idare',
    tabLabel: 'Okul İdaresi',
    heading: 'Okul İdaresi Girişi',
    subheading: 'Okul lisansları ve kurum ayarlarını yönetmek için giriş yapın.',
    buttonText: 'Giriş Yap',
    accentColor: '#5B3FD9',
    defaultCode: 'IST-101',
    defaultIdentity: 'okuladmin',
    identityLabel: 'Yönetici E-Postası veya Kullanıcı Adı',
    identityPlaceholder: 'Örn: okuladmin veya admin@istanbul.oltvia.com',
    identityType: 'text',
    hasSchoolCode: true,
  },
};

const ROLE_KEYS = Object.keys(ROLES) as RoleType[];

/** Etiket boşken alanın içinde durur; yazınca üste küçülür ve örnek metin görünür. */
function Field({ label, icon: Icon, className = '', ...rest }: { label: string; icon: typeof User } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="ls-field">
      <Icon size={21} aria-hidden="true" />
      <input {...rest} placeholder={rest.placeholder || ' '} className={'lp-field ' + className} />
      <span>{label}</span>
    </label>
  );
}

function PasswordField({ label, shown, onToggle, ...rest }: { label: string; shown: boolean; onToggle: () => void } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      <Field {...rest} icon={Lock} label={label} type={shown ? 'text' : 'password'} className="pr-14" />
      <button
        type="button"
        onClick={onToggle}
        aria-label={shown ? 'Şifreyi gizle' : 'Şifreyi göster'}
        className="absolute right-2 top-1/2 -translate-y-1/2 w-11 h-11 grid place-items-center rounded-xl text-[var(--muted)] hover:text-[var(--ink)]"
      >
        {shown ? <EyeOff size={22} /> : <Eye size={22} />}
      </button>
    </div>
  );
}

function Submit({ busy, busyText, icon: Icon = ArrowRight, children, ...rest }: { busy?: boolean; busyText?: string; icon?: typeof ArrowRight } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...rest} disabled={busy} className="lp-submit group">
      <span className="relative flex items-center justify-center gap-3">
        {busy ? <Loader2 size={22} className="animate-spin" /> : <Icon size={22} className="transition-transform duration-300 group-hover:translate-x-1" />}
        {busy ? busyText : children}
      </span>
    </button>
  );
}

function DemoFill({ color, onClick, children }: { color: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="mx-auto flex items-center gap-2 py-1 text-base font-semibold text-[var(--muted)] hover:text-[var(--ink)] transition-colors">
      <Sparkles size={18} className="shrink-0" style={{ color }} /> {children}
    </button>
  );
}

function Title({ children, lead }: { children: string; lead: React.ReactNode }) {
  return (
    <div>
      <h1 className="font-serif text-[2.4rem] leading-[1.1] font-bold tracking-tight">{children}</h1>
      <p className="mt-2 text-[1.0625rem] leading-normal text-balance font-medium text-[var(--muted)]">{lead}</p>
    </div>
  );
}

// Inner Content
function GirisContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  // URL param can be ogrenci, ogretmen, veli, kurumsal/idare
  const roleParam = searchParams.get('rol');
  const mappedRole: RoleType = 
    roleParam === 'ogretmen' ? 'ogretmen' :
    roleParam === 'veli' ? 'veli' :
    (roleParam === 'kurumsal' || roleParam === 'idare') ? 'idare' : 'ogrenci';

  const [activeRole, setActiveRole] = useState<RoleType>(mappedRole);
  const [schoolCode, setSchoolCode] = useState('');
  const [identity, setIdentity] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // View mode: 'login' | 'forgot'
  const [viewMode, setViewMode] = useState<'login' | 'forgot'>('login');

  // Forgot password flow states
  const [forgotStep, setForgotStep] = useState<1 | 2 | 3 | 4>(1);
  const [resetMethod, setResetMethod] = useState<'email' | 'phone'>('email');
  const [resetContact, setResetContact] = useState('');
  const [resetSchoolCode, setResetSchoolCode] = useState('');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [resetToken, setResetToken] = useState<string>('');
  const [demoOtpCode, setDemoOtpCode] = useState<string>('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [timer, setTimer] = useState(120);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);


  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [dark, setDark] = useState(false);

  // Ana sayfada seçilen tema burada da geçerlidir.
  useEffect(() => {
    const isDark = localStorage.getItem('oltvia-theme') === 'dark';
    setDark(isDark);
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.classList.toggle('light', !isDark);
    document.documentElement.classList.remove('theme-pending');
  }, []);

  // Countdown timer for OTP
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isTimerRunning && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    } else if (timer === 0) {
      setIsTimerRunning(false);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, timer]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    if (roleParam) {
      if (roleParam === 'ogretmen') setActiveRole('ogretmen');
      else if (roleParam === 'veli') setActiveRole('veli');
      else if (roleParam === 'kurumsal' || roleParam === 'idare') setActiveRole('idare');
      else setActiveRole('ogrenci');
    }
    const savedCode = 
      searchParams.get('kod') || 
      searchParams.get('school_code') || 
      (typeof window !== 'undefined' ? localStorage.getItem('oltvia_active_school_code') : null);
    if (savedCode) {
      setSchoolCode(savedCode.toUpperCase());
    }
  }, [roleParam, searchParams]);

  const config = ROLES[activeRole];

  const pickRole = (r: RoleType) => {
    setActiveRole(r);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  // OTP handlers
  const handleOtpChange = (index: number, val: string) => {
    if (!/^\d*$/.test(val)) return;
    const nextDigits = [...otpDigits];
    nextDigits[index] = val.slice(-1);
    setOtpDigits(nextDigits);

    if (val && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const nextDigits = [...otpDigits];
    for (let i = 0; i < pasted.length; i++) {
      nextDigits[i] = pasted[i];
    }
    setOtpDigits(nextDigits);
    const nextIdx = Math.min(pasted.length, 5);
    otpRefs.current[nextIdx]?.focus();
  };

  // Backend adresi: .env.local'deki NEXT_PUBLIC_API_URL öncelikli. Yoksa sayfanın açıldığı
  // host'u (localhost, 127.0.0.1 veya ağ IP'si) kullanıp 8001 portuna bağlanır.
  const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_URL ||
    `http://${typeof window !== 'undefined' ? window.location.hostname : 'localhost'}:8001/api/v1/auth`;

  // Ağ hatalarını (backend kapalı / yanlış port) anlaşılır bir mesaja çevirir.
  const explainError = (err: any, fallback: string) => {
    const msg = String(err?.message || '');
    const isNetworkError =
      err instanceof TypeError || /failed to fetch|networkerror|load failed|fetch/i.test(msg);
    if (isNetworkError) {
      return `Sunucuya ulaşılamıyor. Backend'in çalıştığından emin olun (${API_BASE_URL.replace('/api/v1/auth', '')}). Başlatmak için: apps/backend klasöründe "python run.py"`;
    }
    return msg || fallback;
  };

  // Forgot password flow submit handlers
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (config.hasSchoolCode && !resetSchoolCode.trim()) {
      setErrorMsg('Lütfen okul / kurum kodunuzu giriniz.');
      return;
    }
    if (!resetContact.trim()) {
      setErrorMsg(resetMethod === 'email' ? 'Lütfen kayıtlı e-posta adresinizi giriniz.' : 'Lütfen kayıtlı telefon numaranızı giriniz.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/forgot-password/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method: resetMethod,
          contact: resetContact.trim(),
          school_code: resetSchoolCode.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || 'Doğrulama kodu gönderilemedi. Lütfen bilgilerinizi kontrol ediniz.');
      }

      if (data.demo_code) {
        setDemoOtpCode(data.demo_code);
      }

      setForgotStep(2);
      setTimer(data.expires_in_seconds || 120);
      setIsTimerRunning(true);
      setSuccessMsg(data.message || `${resetContact} adresinize 6 haneli doğrulama kodu gönderildi.`);
    } catch (err: any) {
      setErrorMsg(explainError(err, 'Sunucuya bağlanırken bir sorun oluştu.'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const fullCode = otpDigits.join('');
    if (fullCode.length < 6) {
      setErrorMsg('Lütfen 6 haneli doğrulama kodunu eksiksiz giriniz.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/forgot-password/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contact: resetContact.trim(),
          code: fullCode,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || 'Doğrulama kodu geçersiz veya süresi dolmuş.');
      }

      setResetToken(data.reset_token);
      setForgotStep(3);
      setSuccessMsg(data.message || 'Kimliğiniz başarıyla doğrulandı. Lütfen yeni şifrenizi belirleyin.');
    } catch (err: any) {
      setErrorMsg(explainError(err, 'Kod doğrulanamadı.'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (timer > 0) return;
    setErrorMsg(null);
    try {
      const res = await fetch(`${API_BASE_URL}/forgot-password/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method: resetMethod,
          contact: resetContact.trim(),
          school_code: resetSchoolCode.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || 'Yeni kod gönderilemedi.');
      }

      if (data.demo_code) {
        setDemoOtpCode(data.demo_code);
      }

      setSuccessMsg(data.message || 'Yeni doğrulama kodu başarıyla iletildi.');
      setTimer(data.expires_in_seconds || 120);
      setIsTimerRunning(true);
      setOtpDigits(['', '', '', '', '', '']);
      otpRefs.current[0]?.focus();
    } catch (err: any) {
      setErrorMsg(explainError(err, 'Yeni kod gönderilirken hata oluştu.'));
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (newPassword.length < 6) {
      setErrorMsg('Şifreniz en az 6 karakter uzunluğunda olmalıdır.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Girdiğiniz şifreler birbiriyle eşleşmiyor.');
      return;
    }
    if (!resetToken) {
      setErrorMsg('Doğrulama anahtarı bulunamadı. Lütfen işlemi baştan başlatın.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/forgot-password/reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reset_token: resetToken,
          new_password: newPassword,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || 'Şifre güncellenemedi.');
      }

      setForgotStep(4);
      setSuccessMsg(data.message || 'Şifreniz başarıyla güncellendi!');
    } catch (err: any) {
      setErrorMsg(explainError(err, 'Şifre sıfırlanırken hata oluştu.'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleFinishReset = () => {
    setViewMode('login');
    setForgotStep(1);
    setResetContact('');
    setResetSchoolCode('');
    setOtpDigits(['', '', '', '', '', '']);
    setPassword(newPassword);
    setSuccessMsg('Şifreniz başarıyla güncellendi! Yeni şifrenizle hemen giriş yapabilirsiniz.');
  };

  const handleFillDemoForgot = () => {
    if (forgotStep === 1) {
      setResetSchoolCode(config.defaultCode);
      setResetContact(resetMethod === 'email' ? config.defaultIdentity : '05321234567');
      setErrorMsg(null);
    } else if (forgotStep === 2) {
      const codeToFill = demoOtpCode || '482916';
      setOtpDigits(codeToFill.split('').slice(0, 6));
      setErrorMsg(null);
    } else if (forgotStep === 3) {
      setNewPassword('oltvia2026');
      setConfirmPassword('oltvia2026');
      setErrorMsg(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (config.hasSchoolCode && !schoolCode.trim()) {
      setErrorMsg('Lütfen okul veya kurum kodunuzu giriniz.');
      return;
    }
    if (!identity.trim()) {
      setErrorMsg('Lütfen giriş kimlik bilginizi giriniz.');
      return;
    }
    if (!password.trim()) {
      setErrorMsg('Lütfen şifrenizi giriniz.');
      return;
    }

    setIsLoading(true);

    try {
      const rawEnvBackend = process.env.NEXT_PUBLIC_BACKEND_URL;
      const rawEnvApi = process.env.NEXT_PUBLIC_API_URL;
      const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';

      // 8001 portu FastAPI backend'imizin sabit ana portudur
      const candidateBases = [
        rawEnvBackend,
        rawEnvApi ? rawEnvApi.replace(/\/api\/v1(\/auth)?\/?$/, '') : null,
        `http://${host}:8001`,
        `http://${host}:8000`,
      ].filter(Boolean) as string[];

      const uniqueBases = Array.from(new Set(candidateBases));
      const endpoints = uniqueBases.map((b) => `${b.replace(/\/+$/, '')}/api/v1/auth/login`);

      let res: Response | null = null;
      let networkError = false;

      for (const endpoint of endpoints) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000);
        try {
          const candidate = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            signal: controller.signal,
            body: JSON.stringify({
              role: activeRole,
              school_code: schoolCode.trim(),
              identifier: identity.trim(),
              password: password,
            }),
          });
          clearTimeout(timeoutId);
          res = candidate;
          if (candidate.status !== 404) {
            break;
          }
        } catch {
          clearTimeout(timeoutId);
          networkError = true;
        }
      }

      if (res && res.ok) {
        const data = await res.json();
        // data: { access_token, token_type, user: { id, full_name, role, email, tenant_name, tenant_code, schema_name } }
        if (typeof window !== 'undefined') {
          clearSession();
          localStorage.setItem('oltvia_token', data.access_token);
          localStorage.setItem('edux_token', data.access_token);
          localStorage.setItem('oltvia_user', JSON.stringify(data.user));
          if (data.user?.tenant_code) {
            localStorage.setItem('oltvia_active_school_code', data.user.tenant_code);
          }
        }

        const displayName = data.user?.full_name || identity.trim();
        const schoolInfo = data.user?.tenant_name ? ` (${data.user.tenant_name})` : '';
        setSuccessMsg(`Hoş geldiniz, ${displayName}${schoolInfo}! Giriş başarılı. Yönlendiriliyorsunuz...`);

        setTimeout(() => {
          if (activeRole === 'ogrenci') {
            router.push('/ogrenci');
          } else if (activeRole === 'ogretmen') {
            router.push('/ogretmen');
          } else if (activeRole === 'veli') {
            router.push('/veli');
          } else {
            router.push('/yonetim');
          }
        }, 500);
        return;
      }

      if (res && !res.ok) {
        let errorDetail = 'Giriş yapılamadı.';
        try {
          const errData = await res.json();
          errorDetail = errData.detail || errorDetail;
        } catch {
          errorDetail = `Giriş işlemi başarısız oldu (Hata kodu: ${res.status}).`;
        }
        setErrorMsg(errorDetail);
        return;
      }

      if (networkError || !res) {
        // Backend'e ulaşılamadı.
        //
        // Burada eskiden "çevrimdışı demo girişi" vardı: parola 'oltvia2026'
        // ise ya da kimlik 'admin' / 'veli' / 'ogretmen' gibi bir metin
        // içeriyorsa, backend hiç devrede olmadan uydurma bir kullanıcı ve
        // 'demo-token-offline' localStorage'a yazılıyordu. Bu yüzden her
        // makinede farklı (ve gerçekte var olmayan) hesaplarla giriş yapılmış
        // gibi görünüyor, ekip ortak giriş bilgilerinde buluşamıyordu.
        // Sahte oturum üretmek yerine gerçek sebep gösterilir.
        // Backend sunucusuna ulaşılamadıysa
        setErrorMsg('Kimlik doğrulama sunucusuna ulaşılamadı. Lütfen FastAPI backend servisinin (port 8000/8001) çalıştığından emin olunuz.');
      }
    } catch (err: any) {
      setErrorMsg(explainError(err, 'Giriş yapılırken bir hata oluştu. Lütfen tekrar deneyiniz.'));
    } finally {
      setIsLoading(false);
    }
  };


  const accent = config.accentColor;

  return (
    <MotionConfig reducedMotion="user">
      <main className="lp min-h-screen w-full flex flex-col lg:flex-row">
        <LoginStage role={ROLE_KEYS.indexOf(activeRole)} />

        <section aria-label={config.heading} className="flex-1 min-w-0 flex flex-col justify-between bg-[var(--card)] lg:border-l border-[var(--line)] px-6 py-6 sm:px-10 sm:py-8">
                <span className="self-end hidden lg:flex items-center gap-2 text-[15px] font-semibold text-[var(--emerald-t)]">
                  <ShieldCheck size={18} /> Güvenli Giriş
                </span>

                <div
                  className="my-auto py-8 w-full max-w-[28rem] mx-auto"
                >
                  {errorMsg && (
                    <div role="alert" key={errorMsg} className="lp-shake mb-4 p-4 rounded-2xl border-2 border-[var(--coral)] text-base font-semibold flex items-start gap-3" style={{ background: 'color-mix(in srgb, var(--coral) 10%, var(--card))' }}>
                      <AlertCircle size={22} className="shrink-0 text-[var(--coral-t)]" />
                      <span>{errorMsg}</span>
                    </div>
                  )}
                  {successMsg && (
                    <motion.div role="status" initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} className="mb-4 p-4 rounded-2xl border-2 border-[var(--emerald)] text-base font-semibold flex items-start gap-3" style={{ background: 'color-mix(in srgb, var(--emerald) 12%, var(--card))' }}>
                      <CheckCircle2 size={22} className="shrink-0 text-[var(--emerald-t)]" />
                      <span>{successMsg}</span>
                    </motion.div>
                  )}

                  {viewMode === 'login' ? (
                    <motion.div key="login" initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.45, ease: EASE }}>
                      <div role="group" aria-label="Rol seçimi" className="mb-7 p-1.5 rounded-2xl bg-[var(--tint)] border border-[var(--line)] flex">
                        {ROLE_KEYS.map((rKey) => {
                          const on = activeRole === rKey;
                          return (
                            <button
                              key={rKey}
                              type="button"
                              aria-pressed={on}
                              onClick={() => pickRole(rKey)}
                              className={`relative grow px-1.5 sm:px-3 h-11 rounded-xl text-[0.9rem] sm:text-[15px] font-semibold whitespace-nowrap transition-colors duration-200 ${on ? 'text-white' : 'text-[var(--muted)] hover:text-[var(--ink)]'}`}
                            >
                              {on && <motion.span layoutId="rolePill" className="absolute inset-0 rounded-xl" style={{ background: accent }} transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
                              <span className="relative">{ROLES[rKey].tabLabel}</span>
                            </button>
                          );
                        })}
                      </div>

                      <div key={activeRole} className="mb-6"><Title lead={config.subheading}>{config.heading}</Title></div>

                      <form onSubmit={handleSubmit} className="space-y-4">
                        {config.hasSchoolCode && (
                          <Field icon={Building2} label="Okul / Kurum Kodu" type="text" required autoComplete="organization" value={schoolCode} onChange={(e) => setSchoolCode(e.target.value)} placeholder="Örn: IST-101 veya ANK-102" />
                        )}
                        <Field icon={User} label={config.identityLabel} type={config.identityType} required autoComplete="username" value={identity} onChange={(e) => setIdentity(e.target.value)} placeholder={config.identityPlaceholder} />
                        <PasswordField label="Şifre" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} shown={showPassword} onToggle={() => setShowPassword(!showPassword)} />

                        <div className="flex items-center justify-between gap-3 text-base font-semibold">
                          <label className="flex items-center gap-2.5 cursor-pointer select-none">
                            <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} className="w-5 h-5 accent-[#5B3FD9] cursor-pointer" />
                            Beni hatırla
                          </label>
                          <button
                            type="button"
                            onClick={() => { setViewMode('forgot'); setForgotStep(1); setErrorMsg(null); setSuccessMsg(null); }}
                            className="font-bold text-[var(--coral-t)] hover:underline underline-offset-4"
                          >
                            Şifremi unuttum?
                          </button>
                        </div>

                        <Submit type="submit" busy={isLoading} busyText="Giriş Yapılıyor...">{config.buttonText}</Submit>
                      </form>
                    </motion.div>
                  ) : (
                    <motion.div key="forgot" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.45, ease: EASE }} className="space-y-5">
                      <button
                        type="button"
                        onClick={() => { setViewMode('login'); setErrorMsg(null); setSuccessMsg(null); }}
                        className="group inline-flex items-center gap-2 text-base font-bold"
                      >
                        <ArrowLeft size={20} className="transition-transform duration-200 group-hover:-translate-x-1" /> Giriş Yap&apos;a Dön
                      </button>

                      <ol className="grid grid-cols-3 gap-2">
                        {['1. Doğrulama', '2. Kod', '3. Yeni Şifre'].map((s, i) => {
                          const done = forgotStep > i;
                          return (
                            <li key={s} aria-current={Math.min(forgotStep, 3) === i + 1 ? 'step' : undefined} className={`text-[0.95rem] font-bold ${done ? '' : 'text-[var(--muted)]'}`}>
                              <span className="block h-1.5 mb-2 rounded-full bg-[var(--line)] overflow-hidden">
                                <motion.span className="block h-full rounded-full origin-left" style={{ background: accent }} initial={false} animate={{ scaleX: done ? 1 : 0 }} transition={{ duration: 0.6, ease: EASE }} />
                              </span>
                              {s}
                            </li>
                          );
                        })}
                      </ol>

                      <AnimatePresence mode="wait" initial={false}>
                        <motion.div key={forgotStep} initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20, transition: { duration: 0.15 } }} transition={{ duration: 0.4, ease: EASE }}>
                          {forgotStep === 1 && (
                            <form onSubmit={handleSendOtp} className="space-y-4">
                              <Title lead="Hesabınızı doğrulamak ve şifrenizi sıfırlamak için tercih ettiğiniz yöntemi seçin.">Şifrenizi mi Unuttunuz?</Title>
                              <div className="grid grid-cols-2 p-1.5 rounded-2xl bg-[var(--tint)] border border-[var(--line)]">
                                {([['email', Mail, 'E-Posta ile'], ['phone', Smartphone, 'Telefon ile']] as const).map(([m, Icon, label]) => {
                                  const on = resetMethod === m;
                                  return (
                                    <button key={m} type="button" aria-pressed={on} onClick={() => { setResetMethod(m); setResetContact(''); setErrorMsg(null); }} className={`relative h-12 rounded-xl text-base font-bold transition-colors ${on ? 'text-white' : 'text-[var(--muted)]'}`}>
                                      {on && <motion.span layoutId="methodPill" className="absolute inset-0 rounded-xl" style={{ background: accent }} transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
                                      <span className="relative flex items-center justify-center gap-2"><Icon size={20} /> {label}</span>
                                    </button>
                                  );
                                })}
                              </div>
                              {config.hasSchoolCode && (
                                <Field icon={Building2} label="Okul / Kurum Kodu" type="text" required value={resetSchoolCode} onChange={(e) => setResetSchoolCode(e.target.value.toUpperCase())} placeholder="Örn: IST-101 veya ANK-102" />
                              )}
                              <Field
                                icon={resetMethod === 'email' ? Mail : Smartphone}
                                label={resetMethod === 'email' ? 'Kayıtlı Kurumsal / Şahsi E-Postanız' : 'Kayıtlı Cep Telefonu'}
                                type={resetMethod === 'email' ? 'email' : 'tel'}
                                required
                                value={resetContact}
                                onChange={(e) => setResetContact(e.target.value)}
                                placeholder={resetMethod === 'email' ? 'ornek@okul.com' : '05XX XXX XX XX'}
                              />
                              <Submit type="submit" busy={isLoading} busyText="Kod Gönderiliyor...">Doğrulama Kodu Gönder</Submit>
                              <DemoFill color={accent} onClick={handleFillDemoForgot}>Örnek {resetMethod === 'email' ? 'e-posta' : 'telefon'} ile otomatik doldur</DemoFill>
                            </form>
                          )}

                          {forgotStep === 2 && (
                            <form onSubmit={handleVerifyOtp} className="space-y-5">
                              <Title lead={<><b className="text-[var(--ink)]">{resetContact}</b> {resetMethod === 'email' ? 'e-posta adresinize' : 'telefonunuza'} gönderilen 6 haneli güvenlik kodunu girin.</>}>Doğrulama Kodu</Title>
                              <div className="grid grid-cols-6 gap-2">
                                {otpDigits.map((digit, idx) => (
                                  <input
                                    key={idx}
                                    ref={(el) => { otpRefs.current[idx] = el; }}
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={1}
                                    aria-label={`${idx + 1}. hane`}
                                    value={digit}
                                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                                    onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                                    onPaste={handleOtpPaste}
                                    className="lp-field !px-0 h-16 text-center !text-2xl !font-extrabold"
                                    style={{ borderColor: digit ? accent : undefined }}
                                  />
                                ))}
                              </div>
                              <div className="flex items-center justify-between text-base font-semibold">
                                <span>Kalan Süre: <b>{formatTimer(timer)}</b></span>
                                <button type="button" disabled={timer > 0} onClick={handleResendOtp} className="font-bold text-[var(--coral-t)] hover:underline underline-offset-4 disabled:opacity-50 disabled:no-underline">Kodu Tekrar Gönder</button>
                              </div>
                              <Submit type="submit" busy={isLoading} busyText="Doğrulanıyor..." icon={ShieldCheck}>Kodu Doğrula ve Devam Et</Submit>
                              <DemoFill color={accent} onClick={handleFillDemoForgot}>Test kodunu doldur ({demoOtpCode || '482916'})</DemoFill>
                            </form>
                          )}

                          {forgotStep === 3 && (
                            <form onSubmit={handleResetPassword} className="space-y-4">
                              <Title lead="Hesabınız için güçlü ve yeni bir şifre tanımlayın.">Yeni Şifre Belirleyin</Title>
                              <PasswordField label="Yeni Şifre" required autoComplete="new-password" placeholder="En az 8 karakter" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} shown={showNewPassword} onToggle={() => setShowNewPassword(!showNewPassword)} />
                              <PasswordField label="Yeni Şifreyi Tekrar Girin" required autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} shown={showConfirmPassword} onToggle={() => setShowConfirmPassword(!showConfirmPassword)} />
                              <div className="p-4 rounded-2xl bg-[var(--tint)] border border-[var(--line)] text-base font-semibold">
                                <div className="flex items-center justify-between">
                                  <span>Şifre Güvenliği:</span>
                                  <b className={newPassword.length >= 8 ? 'text-[var(--emerald-t)]' : 'text-[var(--amber-t)]'}>{newPassword.length >= 8 ? 'Güçlü' : newPassword.length > 0 ? 'Orta' : 'Belirtilmedi'}</b>
                                </div>
                                <div className="mt-2.5 h-2 rounded-full bg-[var(--line)] overflow-hidden">
                                  <div className="h-full w-full rounded-full origin-left transition-[transform,background-color] duration-300" style={{ transform: `scaleX(${newPassword.length >= 8 ? 1 : newPassword.length > 3 ? 0.5 : 0})`, background: newPassword.length >= 8 ? 'var(--emerald)' : 'var(--amber)' }} />
                                </div>
                              </div>
                              <Submit type="submit" busy={isLoading} busyText="Güncelleniyor..." icon={Check}>Şifreyi Güncelle</Submit>
                              <DemoFill color={accent} onClick={handleFillDemoForgot}>Örnek güçlü şifre doldur (oltvia2026)</DemoFill>
                            </form>
                          )}

                          {forgotStep === 4 && (
                            <div className="space-y-6 text-center">
                              <motion.div initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 15 }} className="w-20 h-20 mx-auto rounded-full bg-[var(--emerald)] text-[#07060b] grid place-items-center">
                                <CheckCircle2 size={44} />
                              </motion.div>
                              <Title lead="Yeni şifreniz başarıyla kaydedildi. Artık güncel şifrenizle sisteminize giriş yapabilirsiniz.">Şifreniz Değiştirildi!</Title>
                              <Submit type="button" onClick={handleFinishReset}>Giriş Ekranına Dön</Submit>
                            </div>
                          )}
                        </motion.div>
                      </AnimatePresence>
                    </motion.div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 text-[0.95rem] font-semibold text-[var(--muted)]">
                  <span>© 2026 OLTVIA Inc.</span>
                  <div className="flex flex-wrap gap-x-5 gap-y-2">
                    <Link href="/#iletisim" className="hover:text-[var(--ink)] transition-colors">Bize Ulaşın</Link>
                    <Link href="/kullanim-sartlari" className="hover:text-[var(--ink)] transition-colors">Kullanım Şartları</Link>
                    <Link href="/gizlilik" className="hover:text-[var(--ink)] transition-colors">Gizlilik</Link>
                  </div>
                </div>
        </section>
      </main>
    </MotionConfig>
  );
}

export default function GirisPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center font-sans">
        <div className="flex items-center gap-3">
          <Loader2 className="animate-spin text-[#FF5A4D]" size={24} />
          <span className="text-sm font-medium tracking-wide">Yükleniyor...</span>
        </div>
      </div>
    }>
      <GirisContent />
    </Suspense>
  );
}
