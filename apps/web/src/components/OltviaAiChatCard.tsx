"use client";
import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUp, ArrowUpRight, RotateCcw, X } from 'lucide-react';
import { userKey } from '@/lib/session';
import type { AssistantContext } from '@/lib/panelTools';

export interface AiCardUi {
  isDark: boolean;
  glass: React.CSSProperties;
  tp: string;
  ts: string;
  tm: string;
  line: string;
  soft: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

const STORAGE_KEY = 'oltvia_oltvai_chat_v1';
const VIOLET = 'var(--c-steel)';
const CORAL = 'var(--c-sand)';

const QUICK_PROMPTS_COMPACT = [
  'Dalga Mekaniği formül özeti',
  'İntegral alan sorusu ipucu',
  'TYT net artırma planı',
];

const QUICK_PROMPTS_FULL = [
  'Dalga Mekaniği kırınım ve girişim farkı',
  'İntegralde değişken değiştirme adımları',
  'TYT netimi hedefime taşıma stratejisi',
  'Asit-Baz titrasyon grafiği nasıl yorumlanır?',
];

function buildSocraticReply(question: string): string {
  const q = question.toLowerCase();
  if (q.includes('dalga') || q.includes('fizik') || q.includes('kırınım') || q.includes('girişim')) {
    return 'Harika bir başlangıç. Önce şunu düşünelim: Bir su dalgası dar bir aralıktan geçerken dalga boyu (λ) yarık genişliğinden (w) büyükse nasıl bir bükülme görürsün? İlk adımı sen söyle, formülü birlikte çıkaralım.';
  }
  if (q.includes('integral') || q.includes('matematik') || q.includes('limit') || q.includes('türev')) {
    return 'İntegralde doğrudan sonuca atlamak yerine fonksiyonun türevini içeride arayalım: Verilen ifadede türevi hemen yanında duran iç fonksiyon hangisi? Onu u seçtiğimizde sınırlar nasıl dönüşür?';
  }
  if (q.includes('asit') || q.includes('baz') || q.includes('kimya') || q.includes('titrasyon')) {
    return 'Titrasyon eğrisinde ilk bakacağımız nokta eşdeğerlik noktasıdır. Kuvvetli bir asit üzerine kuvvetli baz eklediğinde eşdeğerlik noktasında pH kaç olur ve dönüm noktası eğride kendini nasıl belli eder?';
  }
  if (q.includes('tyt') || q.includes('ayt') || q.includes('net') || q.includes('plan') || q.includes('strateji')) {
    return 'Hedefine ulaşmak için en hızlı kaldıraç yanlış analizi. Son denemede en çok hangi dersten zaman veya dikkat kaynaklı soru kaçırdığını yaz, bu haftanın odak planını birlikte kuralım.';
  }
  return 'Güzel bir soru. Cevabı doğrudan ezberlemek yerine adım adım çözelim: Bu konuda elimizdeki temel veriler neler ve ilk hangi bağlantıyı kurmayı denersin?';
}

/** Saf OLTVIA amblemi — başlık yüksekliğine göre ölçekli */
export function OltviaLogoMark({ isDark, size }: { isDark: boolean; size: number }) {
  const stroke = isDark ? '#F7F4E6' : '#0D1B2A';
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" aria-hidden="true" className="shrink-0">
      <path d="M 78 28 A 36 36 0 1 0 78 72" stroke={stroke} strokeWidth="14" strokeLinecap="round" />
      <circle cx="78" cy="28" r="8" fill={VIOLET} />
      <circle cx="78" cy="72" r="8" fill={CORAL} />
      <circle cx="45" cy="40" r="9.5" fill={stroke} />
      <path d="M 27 68 A 18 18 0 0 1 63 68 Z" fill={stroke} />
    </svg>
  );
}

/** Web sitesindeki imza animasyon: sayfa açılışında 1 kez OLTVIΛ → OLTVΛI olur ve öyle kalır */
export function AnimatedOltvaiWordmark({ isDark, size = 'md' }: { isDark: boolean; size?: 'md' | 'lg' }) {
  const sizeClass =
    size === 'lg'
      ? 'text-[28px] sm:text-[34px] tracking-[0.03em]'
      : 'text-[21px] sm:text-[24px] tracking-[0.03em]';

  const baseColor = isDark ? '#F4F1DE' : '#0D1B2A';
  const aiColor = isDark ? 'var(--c-steel-soft)' : 'var(--c-steel)';
  const aiGlow = isDark
    ? '0 0 18px color-mix(in srgb, var(--c-steel) 68%, transparent)'
    : '0 0 14px color-mix(in srgb, var(--c-steel) 32%, transparent)';

  return (
    <span
      className={`inline-flex items-center font-sans font-black select-none leading-none ${sizeClass}`}
      style={{ color: baseColor }}
    >
      <style>{`
        @keyframes oltvai-settle-i {
          0%, 32% { transform: translateX(0); color: ${baseColor}; text-shadow: none; }
          100%    { transform: translateX(0.84em); color: ${aiColor}; text-shadow: ${aiGlow}; }
        }
        @keyframes oltvai-settle-a {
          0%, 32% { transform: translateX(0); color: ${baseColor}; text-shadow: none; }
          100%    { transform: translateX(-0.26em); color: ${aiColor}; text-shadow: ${aiGlow}; }
        }
      `}</style>
      <span>OLTV</span>
      <span className="inline-flex items-center relative ml-[0.04em] pr-[0.12em]">
        <span
          className="inline-block relative z-10"
          style={{
            animation: 'oltvai-settle-i 1.65s cubic-bezier(0.22, 1, 0.36, 1) 0.35s 1 forwards',
          }}
        >
          I
        </span>
        <span
          className="inline-block relative"
          style={{
            animation: 'oltvai-settle-a 1.65s cubic-bezier(0.22, 1, 0.36, 1) 0.35s 1 forwards',
          }}
        >
          Λ
        </span>
      </span>
    </span>
  );
}

export default function OltviaAiChatCard({
  ui,
  variant = 'compact',
  onOpenFull,
  context,
  onClose,
}: {
  ui: AiCardUi;
  variant?: 'compact' | 'full' | 'panel';
  onOpenFull?: () => void;
  /** Verilirse sohbet bu konuya bağlanır ve geçmişi ayrı tutulur. */
  context?: AssistantContext;
  onClose?: () => void;
}) {
  const isFull = variant === 'full';
  const isPanel = variant === 'panel';
  const storageKey = context ? `${STORAGE_KEY}:${context.id}` : STORAGE_KEY;
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const parsed = JSON.parse(sessionStorage.getItem(userKey(storageKey)) || '[]');
      setMessages(Array.isArray(parsed) ? parsed : []);
    } catch {
      setMessages([]);
    }
  }, [storageKey]);

  useEffect(() => {
    if (!scrollRef.current) return;
    if (messages.length > 0 || isThinking) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    } else {
      scrollRef.current.scrollTop = 0;
    }
  }, [messages, isThinking]);

  const persist = (next: ChatMessage[]) => {
    setMessages(next);
    try {
      sessionStorage.setItem(userKey(storageKey), JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const replyTo = (text: string, turn: number): string => {
    if (!context) return buildSocraticReply(text);
    return (
      context.prompts.find((p) => p.label === text)?.reply ??
      context.steps[turn] ??
      'Bu konu için hazır adımlar bu kadar. Konuşmayı baştan okuyup açık kalan noktayı tek cümleyle yazmak, sıradaki adımı netleştirir.'
    );
  };

  const handleSend = (overrideText?: string) => {
    const text = (overrideText ?? draft).trim();
    if (!text || isThinking) return;
    setDraft('');
    const userMsg: ChatMessage = { id: `u_${Date.now()}`, role: 'user', text };
    const nextWithUser = [...messages, userMsg];
    persist(nextWithUser);
    setIsThinking(true);

    window.setTimeout(() => {
      const reply: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        text: replyTo(text, messages.filter((m) => m.role === 'user').length),
      };
      persist([...nextWithUser, reply]);
      setIsThinking(false);
    }, 480);
  };

  const handleClear = () => {
    persist([]);
    setIsThinking(false);
  };

  const prompts = context ? context.prompts.map((p) => p.label) : isFull ? QUICK_PROMPTS_FULL : QUICK_PROMPTS_COMPACT;

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden ${
        isFull ? 'min-h-[calc(100vh-210px)] p-6 sm:p-8' : isPanel ? 'h-full p-5 sm:p-6' : 'h-full min-h-[296px] p-5 sm:p-6'
      }`}
      style={{
        ...ui.glass,
        borderRadius: 28,
        contain: 'layout paint',
        ...(isPanel ? { background: 'transparent', border: 'none', boxShadow: 'none', backdropFilter: 'none', WebkitBackdropFilter: 'none', borderRadius: 0 } : null),
      }}
    >
      {/* ── ÜST: Ortalanmış Animasyonlu OLTVIΛ ⇄ OLTVΛI Başlığı + Sağ Aksiyon ── */}
      <div className="relative flex items-center justify-center pb-4 shrink-0" style={{ borderBottom: `1px solid ${ui.line}` }}>
        {/* Sol: ölçekli OLTVIA logosu */}
        <div className="absolute left-0 flex items-center gap-2.5">
          <OltviaLogoMark isDark={ui.isDark} size={isFull ? 26 : 22} />
          {isFull && (
            <span className="hidden sm:inline text-[11px] font-semibold tracking-wide" style={{ color: ui.ts }}>
              Sokratik Asistan
            </span>
          )}
        </div>

        {/* Orta: Web sitesindeki animasyonlu OLTVIΛ -> OLTVΛI */}
        <div className="flex flex-col items-center">
          <AnimatedOltvaiWordmark isDark={ui.isDark} size={isFull ? 'lg' : 'md'} />
          {isFull && (
            <span className="text-[11px] font-medium mt-1.5 tracking-wide" style={{ color: ui.tm }}>
              Kişisel Akademik Yapay Zeka Mentörün
            </span>
          )}
        </div>

        {/* Sağ: Sohbeti sıfırla veya Tam Ekran Aç */}
        <div className="absolute right-0 flex items-center gap-1.5">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Sohbeti temizle"
              title="Sohbeti temizle"
              className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-transform duration-200 hover:scale-105 active:scale-95"
              style={{
                color: ui.ts,
                background: ui.soft,
                border: `1px solid ${ui.line}`,
              }}
            >
              <RotateCcw size={13} strokeWidth={2.1} />
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="OLTVAI panelini kapat"
              className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
              style={{ color: ui.tp, background: ui.soft, border: `1px solid ${ui.line}` }}
            >
              <X size={15} strokeWidth={2.2} />
            </button>
          )}
          {!isFull && onOpenFull && (
            <button
              type="button"
              onClick={onOpenFull}
              aria-label="OLTVAI tam ekran aç"
              title="OLTVAI sekmesini aç"
              className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-transform duration-200 hover:scale-105 active:scale-95"
              style={{
                color: ui.ts,
                background: ui.soft,
                border: `1px solid ${ui.line}`,
              }}
            >
              <ArrowUpRight size={14} strokeWidth={2.2} />
            </button>
          )}
        </div>
      </div>

      {/* ── ORTA: Mesaj Akışı veya Temiz Başlangıç Önerileri ── */}
      <div
        ref={scrollRef}
        className={`flex-1 overflow-y-auto my-4 pr-1 space-y-3 ${
          isFull ? 'max-h-[calc(100vh-390px)]' : isPanel || context ? 'min-h-0' : 'max-h-[176px]'
        }`}
        aria-live="polite"
      >
        {context && (
          <div className="pb-1">
            <h3 className="text-[17px] font-bold tracking-tight leading-snug" style={{ color: ui.tp }}>{context.title}</h3>
            <p className="text-[12.5px] mt-1" style={{ color: ui.ts }}>{context.meta}</p>
            <p
              className="mt-3.5 rounded-2xl rounded-tl-sm px-4 py-3 text-[13.5px] leading-relaxed whitespace-pre-line"
              style={{
                color: ui.isDark ? '#E9EFF5' : '#0D1B2A',
                background: ui.isDark
                  ? 'linear-gradient(135deg, color-mix(in srgb, var(--c-steel) 18%, transparent), rgba(255,255,255,0.03))'
                  : 'linear-gradient(135deg, color-mix(in srgb, var(--c-steel) 11%, transparent), rgba(255,255,255,0.62))',
                border: `1px solid color-mix(in srgb, var(--c-steel) ${ui.isDark ? '34%' : '22%'}, transparent)`,
              }}
            >
              {context.opening}
            </p>
            {messages.length === 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {prompts.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handleSend(p)}
                    className="px-3.5 py-2 rounded-full text-[12.5px] font-medium cursor-pointer active:scale-[0.98] transition-all hover:brightness-110"
                    style={{
                      color: ui.tp,
                      background: `color-mix(in srgb, var(--c-steel) ${ui.isDark ? '14%' : '8%'}, transparent)`,
                      border: `1px solid color-mix(in srgb, var(--c-steel) ${ui.isDark ? '28%' : '20%'}, transparent)`,
                    }}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        {messages.length === 0 ? (!context && (
          <div className="h-full flex flex-col items-center justify-center text-center py-3">
            <p
              className={`${isFull ? 'text-[14px] max-w-md' : 'text-[12.5px] max-w-sm'} font-medium leading-relaxed mb-4`}
              style={{ color: ui.ts }}
            >
              Takıldığın konuyu veya soruyu yaz; cevabı ezberletmeden adım adım birlikte çözelim.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 max-w-xl">
              {prompts.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handleSend(p)}
                  className="px-3 py-1.5 rounded-full text-[11.5px] font-medium cursor-pointer transition-colors duration-200 hover:opacity-100 opacity-85"
                  style={{
                    color: ui.tp,
                    background: ui.isDark ? 'rgba(255,255,255,0.045)' : 'rgba(13,27,42,0.04)',
                    border: `1px solid ${ui.line}`,
                  }}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )) : (
          <>
            {messages.map((m) => (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`rounded-2xl px-3.5 py-2.5 ${isPanel ? 'text-[14px]' : 'text-[12.5px]'} leading-relaxed font-medium ${
                    m.role === 'user' ? 'max-w-[82%] rounded-tr-sm' : 'max-w-[88%] rounded-tl-sm'
                  }`}
                  style={
                    m.role === 'user'
                      ? {
                          color: ui.tp,
                          background: ui.isDark ? 'rgba(255,255,255,0.07)' : 'rgba(13,27,42,0.06)',
                          border: `1px solid ${ui.line}`,
                        }
                      : {
                          color: ui.isDark ? '#E4E9ED' : '#0D1B2A',
                          background: ui.isDark ? 'rgba(107,133,159,0.12)' : 'rgba(65,90,119,0.08)',
                          border: ui.isDark
                            ? '1px solid rgba(107,133,159,0.26)'
                            : '1px solid rgba(65,90,119,0.18)',
                        }
                  }
                >
                  {m.text}
                </div>
              </motion.div>
            ))}

            {isThinking && (
              <div className="flex justify-start">
                <div
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl rounded-tl-sm"
                  style={{
                    background: ui.isDark ? 'rgba(107,133,159,0.10)' : 'rgba(65,90,119,0.08)',
                    border: ui.isDark
                      ? '1px solid rgba(107,133,159,0.22)'
                      : '1px solid rgba(65,90,119,0.16)',
                  }}
                >
                  <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: 'var(--c-action)' }} />
                  <span
                    className="w-1.5 h-1.5 rounded-full animate-pulse"
                    style={{ backgroundColor: 'var(--c-action)', animationDelay: '150ms' }}
                  />
                  <span
                    className="w-1.5 h-1.5 rounded-full animate-pulse"
                    style={{ backgroundColor: CORAL, animationDelay: '300ms' }}
                  />
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* ── ALT: Liquid Glass Chat Giriş Çubuğu ── */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="relative flex items-center gap-2 rounded-2xl px-3.5 py-2 shrink-0"
        style={{
          background: ui.isDark
            ? 'linear-gradient(145deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.025) 100%)'
            : 'linear-gradient(145deg, rgba(255,255,255,0.92) 0%, rgba(250,248,237,0.85) 100%)',
          border: ui.isDark ? '1px solid rgba(255,255,255,0.13)' : '1px solid rgba(13,27,42,0.10)',
          boxShadow: ui.isDark ? 'inset 0 1px 0 rgba(255,255,255,0.12)' : 'inset 0 1px 0 #FFFFFF',
        }}
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="OLTVAI'a bir soru sor..."
          className="flex-1 bg-transparent border-none outline-none text-[13px] font-medium placeholder:opacity-80 py-1"
          style={{ color: ui.tp }}
        />
        <button
          type="submit"
          disabled={!draft.trim() || isThinking}
          aria-label="Gönder"
          className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-all duration-200 hover:scale-105 active:scale-95 disabled:opacity-35 disabled:hover:scale-100"
          style={{
            background: draft.trim()
              ? 'var(--c-action)'
              : ui.soft,
            color: draft.trim() ? '#FFFFFF' : ui.ts,
            border: draft.trim() ? '1px solid rgba(255,255,255,0.22)' : `1px solid ${ui.line}`,
          }}
        >
          <ArrowUp size={15} strokeWidth={2.4} />
        </button>
      </form>
    </div>
  );
}
