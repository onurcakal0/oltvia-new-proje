"use client";
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  CheckCheck,
  Image as ImageIcon,
  Loader2,
  MessageSquareText,
  Mic,
  Paperclip,
  Pause,
  Play,
  Search,
  Send,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { authFetch } from '@/lib/authFetch';

/* ═══════════════════════════════════════════════════════════════════════════
   ÖĞRETMEN ↔ ÖĞRENCİ MESAJLAŞMA
   Gelen kutusu + sohbet (metin, fotoğraf, video, ses kaydı)
   ═══════════════════════════════════════════════════════════════════════════ */

export interface MessagingUi {
  isDark: boolean;
  glass: React.CSSProperties;
  tp: string;
  ts: string;
  tm: string;
  line: string;
  soft: string;
}

export type Viewer = 'student' | 'teacher';

export interface ThreadPeer {
  id: string | null;
  full_name: string;
  role: string;
  subtitle: string;
  avatar_url?: string | null;
}

export interface ThreadItem {
  id: string;
  peer: ThreadPeer;
  last_message_at: string | null;
  last_message_preview: string;
  unread: number;
}

interface Attachment {
  kind: 'image' | 'video' | 'audio';
  name: string;
  mime: string;
  size: number;
  duration: number | null;
  url: string;
}

interface Msg {
  id: string;
  mine: boolean;
  sender_role: string;
  topic: string;
  body: string;
  attachment: Attachment | null;
  created_at: string;
  read: boolean;
}

const CORAL = 'var(--c-sand)';
const PURPLE_GRAD = 'linear-gradient(135deg, #3A5170 0%, #52708F 100%)';
const MAX_BYTES = 25 * 1024 * 1024;
const TOPICS = ['Ders konusu', 'Ödev', 'Sınav', 'Genel'];

const AVATAR_GRADIENTS = [
  ['#3A5170', '#52708F'],
  ['#6A5228', '#8F7547'],
  ['#4C6150', '#5F7763'],
  ['#1B263B', '#415A77'],
  ['#6E4D1C', '#93682A'],
  ['#7D3B2B', '#A9523B'],
];

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toLocaleUpperCase('tr-TR');
  return (parts[0][0] + parts[parts.length - 1][0]).toLocaleUpperCase('tr-TR');
}

function gradientFor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_GRADIENTS[h % AVATAR_GRADIENTS.length];
}

export function PeerAvatar({ peer, size = 44 }: { peer: ThreadPeer; size?: number }) {
  const [g1, g2] = gradientFor(peer.full_name);
  return (
    <div
      className="rounded-full flex items-center justify-center overflow-hidden font-black text-white select-none shrink-0"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.34,
        background: `linear-gradient(135deg, ${g1} 0%, ${g2} 100%)`,
        boxShadow: `0 8px 20px -8px color-mix(in srgb, ${g1} 60%, transparent), inset 0 1px 0 rgba(255,255,255,0.35)`,
      }}
    >
      {peer.avatar_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={peer.avatar_url} alt={peer.full_name} className="w-full h-full object-cover" />
      ) : (
        initialsOf(peer.full_name)
      )}
    </div>
  );
}

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}

function fmtDayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yest = new Date();
  yest.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Bugün';
  if (d.toDateString() === yest.toDateString()) return 'Dün';
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
}

function fmtListTime(iso: string | null) {
  if (!iso) return '';
  const d = new Date(iso);
  if (d.toDateString() === new Date().toDateString()) return fmtTime(iso);
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
}

function fmtDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function fmtSize(b: number) {
  return b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
}

function kindOfFile(f: File): 'image' | 'video' | 'audio' | null {
  if (f.type.startsWith('image/')) return 'image';
  if (f.type.startsWith('video/')) return 'video';
  if (f.type.startsWith('audio/')) return 'audio';
  return null;
}

/* ───────────────────────── Ek (blob) yükleme ───────────────────────── */

/** Kimlik doğrulamalı ek dosyasını blob URL'ye çevirir (img/video src Authorization gönderemez). */
function useBlobUrl(url: string | null, enabled: boolean) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!url || !enabled) return;
    let alive = true;
    let obj: string | null = null;
    authFetch(url)
      .then((r) => (r.ok ? r.blob() : Promise.reject()))
      .then((b) => {
        if (!alive) return;
        obj = URL.createObjectURL(b);
        setSrc(obj);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      if (obj) URL.revokeObjectURL(obj);
    };
  }, [url, enabled]);
  return { src, failed };
}

function ImageAttachment({ att, onOpen }: { att: Attachment; onOpen: (src: string) => void }) {
  const { src, failed } = useBlobUrl(att.url, true);
  if (failed) return <div className="text-[11px] opacity-70 px-1">Fotoğraf yüklenemedi</div>;
  if (!src) return <div className="w-[220px] h-[150px] rounded-2xl animate-pulse bg-black/10" />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={att.name}
      onClick={() => onOpen(src)}
      className="max-w-[260px] max-h-[300px] rounded-2xl object-cover cursor-zoom-in"
    />
  );
}

function VideoAttachment({ att }: { att: Attachment }) {
  const [wanted, setWanted] = useState(false);
  const { src, failed } = useBlobUrl(att.url, wanted);
  if (src) {
    return <video src={src} controls autoPlay playsInline className="max-w-[300px] max-h-[320px] rounded-2xl bg-black" />;
  }
  return (
    <button
      type="button"
      onClick={() => setWanted(true)}
      className="relative w-[240px] h-[150px] rounded-2xl overflow-hidden flex items-center justify-center cursor-pointer"
      style={{ background: 'linear-gradient(135deg,#122133 0%,#2A3D54 100%)' }}
    >
      <span className="w-12 h-12 rounded-full bg-white/20 backdrop-blur flex items-center justify-center text-white">
        {wanted && !failed ? <Loader2 size={20} className="animate-spin" /> : <Play size={20} fill="white" />}
      </span>
      <span className="absolute bottom-2 left-3 right-3 flex justify-between text-[10.5px] font-semibold text-white/80">
        <span className="truncate">{failed ? 'Video yüklenemedi' : att.name}</span>
        <span>{att.duration ? fmtDuration(att.duration) : fmtSize(att.size)}</span>
      </span>
    </button>
  );
}

const BARS = [4, 9, 6, 13, 8, 16, 10, 6, 14, 9, 5, 12, 7, 15, 10, 6, 11, 8, 13, 5, 9, 12, 7, 10];

function AudioAttachment({ att, mine }: { att: Attachment; mine: boolean }) {
  const { src, failed } = useBlobUrl(att.url, true);
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [dur, setDur] = useState(att.duration || 0);

  const toggle = () => {
    const a = ref.current;
    if (!a) return;
    if (a.paused) a.play();
    else a.pause();
  };

  const fg = mine ? '#fff' : CORAL;
  return (
    <div className="flex items-center gap-3 min-w-[210px]">
      <button
        type="button"
        onClick={toggle}
        disabled={!src}
        className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50"
        style={{ background: mine ? 'rgba(255,255,255,0.22)' : 'rgba(183,154,102,0.14)', color: fg }}
        aria-label={playing ? 'Duraklat' : 'Oynat'}
      >
        {!src && !failed ? <Loader2 size={16} className="animate-spin" /> : playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
      </button>
      <div className="flex-1">
        <div className="flex items-center gap-[3px] h-5">
          {BARS.map((h, i) => (
            <span
              key={i}
              className="w-[3px] rounded-full"
              style={{
                height: h,
                background: fg,
                opacity: i / BARS.length <= progress ? 1 : 0.35,
              }}
            />
          ))}
        </div>
        <div className="text-[10.5px] font-semibold mt-0.5 opacity-80">
          {failed ? 'Ses yüklenemedi' : fmtDuration(playing || progress > 0 ? (progress * dur) : dur)}
        </div>
      </div>
      {src && (
        <audio
          ref={ref}
          src={src}
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setPlaying(false);
            setProgress(0);
          }}
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (isFinite(d) && d > 0) setDur(d);
          }}
          onTimeUpdate={(e) => {
            const a = e.currentTarget;
            const d = isFinite(a.duration) && a.duration > 0 ? a.duration : dur;
            if (d) setProgress(a.currentTime / d);
          }}
        />
      )}
    </div>
  );
}

/* ───────────────────────── Sohbet ───────────────────────── */

function Bubble({ m, ui, onImage }: { m: Msg; ui: MessagingUi; onImage: (src: string) => void }) {
  const mine = m.mine;
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div
        className="max-w-[78%] px-3.5 py-2.5 text-[13px] font-medium leading-relaxed"
        style={{
          color: mine ? '#fff' : ui.tp,
          background: mine ? PURPLE_GRAD : ui.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(13,27,42,0.06)',
          borderRadius: mine ? '20px 20px 6px 20px' : '20px 20px 20px 6px',
          boxShadow: mine ? '0 8px 22px -10px rgba(65,90,119,0.7)' : 'none',
        }}
      >
        {m.topic && (
          <div
            className="inline-block text-[9.5px] font-bold uppercase tracking-[0.12em] px-2 py-0.5 rounded-full mb-1.5"
            style={{ background: mine ? 'rgba(255,255,255,0.2)' : 'rgba(107,133,159,0.16)', color: mine ? '#fff' : 'var(--c-steel)' }}
          >
            {m.topic}
          </div>
        )}
        {m.attachment && (
          <div className={m.body ? 'mb-2' : ''}>
            {m.attachment.kind === 'image' && <ImageAttachment att={m.attachment} onOpen={onImage} />}
            {m.attachment.kind === 'video' && <VideoAttachment att={m.attachment} />}
            {m.attachment.kind === 'audio' && <AudioAttachment att={m.attachment} mine={mine} />}
          </div>
        )}
        {m.body && <p className="whitespace-pre-wrap break-words">{m.body}</p>}
        <div className="flex items-center justify-end gap-1 mt-1 text-[10px] font-semibold" style={{ opacity: 0.7 }}>
          {fmtTime(m.created_at)}
          {mine && (m.read ? <CheckCheck size={13} /> : <Check size={13} />)}
        </div>
      </div>
    </div>
  );
}

interface Pending {
  file: File;
  kind: 'image' | 'video' | 'audio';
  preview: string | null;
  duration?: number;
}

export function ChatPanel({
  ui,
  thread,
  viewer,
  onBack,
  onActivity,
}: {
  ui: MessagingUi;
  thread: ThreadItem;
  viewer: Viewer;
  onBack?: () => void;
  onActivity?: () => void;
}) {
  const [msgs, setMsgs] = useState<Msg[] | null>(null);
  const [text, setText] = useState('');
  const [topic, setTopic] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [rec, setRec] = useState<{ seconds: number } | null>(null);

  const scroller = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const lastSig = useRef('');
  const stickBottom = useRef(true);
  const recorder = useRef<MediaRecorder | null>(null);
  const recChunks = useRef<Blob[]>([]);
  const recTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const recCancelled = useRef(false);
  const recSeconds = useRef(0);

  const load = useCallback(async () => {
    try {
      const res = await authFetch(`/api/v1/messaging/threads/${thread.id}/messages`);
      if (!res.ok) return;
      const data = await res.json();
      const list: Msg[] = data.messages || [];
      const sig = list.map((m) => m.id + (m.read ? 'r' : 'u')).join('|');
      if (sig !== lastSig.current) {
        lastSig.current = sig;
        setMsgs(list);
        onActivity?.();
      } else if (msgs === null) {
        setMsgs(list);
      }
    } catch {
      /* ağ hatası: sonraki turda tekrar denenir */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [thread.id]);

  useEffect(() => {
    setMsgs(null);
    lastSig.current = '';
    setText('');
    setPending(null);
    setTopic(null);
    setError(null);
    stickBottom.current = true;
    load();
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') load();
    }, 4000);
    return () => clearInterval(id);
  }, [thread.id, load]);

  useEffect(() => {
    const el = scroller.current;
    if (el && stickBottom.current) el.scrollTop = el.scrollHeight;
  }, [msgs]);

  // Sohbet kapanırken kayıt/önizleme kaynaklarını bırak
  useEffect(() => {
    return () => {
      recCancelled.current = true;
      recorder.current?.state === 'recording' && recorder.current.stop();
      if (recTimer.current) clearInterval(recTimer.current);
    };
  }, [thread.id]);

  const setFile = (f: File | null | undefined) => {
    if (!f) return;
    const kind = kindOfFile(f);
    if (!kind) {
      setError('Yalnızca fotoğraf, video veya ses dosyası gönderebilirsin.');
      return;
    }
    if (f.size > MAX_BYTES) {
      setError('Dosya en fazla 25 MB olabilir.');
      return;
    }
    setError(null);
    setPending((p) => {
      if (p?.preview) URL.revokeObjectURL(p.preview);
      return { file: f, kind, preview: kind === 'image' ? URL.createObjectURL(f) : null };
    });
  };

  const clearPending = () =>
    setPending((p) => {
      if (p?.preview) URL.revokeObjectURL(p.preview);
      return null;
    });

  const startRecording = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Bu tarayıcı ses kaydını desteklemiyor.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find((m) =>
        MediaRecorder.isTypeSupported(m)
      );
      const mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      recChunks.current = [];
      recCancelled.current = false;
      recSeconds.current = 0;
      mr.ondataavailable = (e) => e.data.size && recChunks.current.push(e.data);
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (recTimer.current) clearInterval(recTimer.current);
        setRec(null);
        if (recCancelled.current || recChunks.current.length === 0) return;
        const type = (mr.mimeType || mime || 'audio/webm').split(';')[0];
        const ext = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm';
        const blob = new Blob(recChunks.current, { type });
        const file = new File([blob], `ses-kaydi.${ext}`, { type });
        setPending({ file, kind: 'audio', preview: null, duration: recSeconds.current });
      };
      mr.start();
      recorder.current = mr;
      setRec({ seconds: 0 });
      recTimer.current = setInterval(() => {
        recSeconds.current += 1;
        setRec({ seconds: recSeconds.current });
        if (recSeconds.current >= 300 && mr.state === 'recording') mr.stop();
      }, 1000);
    } catch {
      setError('Mikrofona erişilemedi. Tarayıcı iznini kontrol et.');
    }
  };

  const stopRecording = (cancel: boolean) => {
    recCancelled.current = cancel;
    if (recorder.current?.state === 'recording') recorder.current.stop();
  };

  const canSend = (text.trim().length > 0 || !!pending) && !sending;

  const send = async () => {
    if (!canSend) return;
    setSending(true);
    setError(null);
    try {
      const fd = new FormData();
      if (text.trim()) fd.append('body', text.trim());
      if (topic && (msgs?.length ?? 0) === 0) fd.append('topic', topic);
      if (pending) {
        fd.append('file', pending.file, pending.file.name);
        if (pending.duration) fd.append('duration', String(pending.duration));
      }
      const res = await authFetch(`/api/v1/messaging/threads/${thread.id}/messages`, { method: 'POST', body: fd });
      if (!res.ok) {
        let detail = 'Mesaj gönderilemedi. Lütfen tekrar dene.';
        try {
          const j = await res.json();
          if (j?.detail) detail = j.detail;
        } catch {
          /* yoksay */
        }
        throw new Error(detail);
      }
      const m: Msg = await res.json();
      stickBottom.current = true;
      lastSig.current = '';
      setMsgs((cur) => [...(cur || []), m]);
      setText('');
      clearPending();
      onActivity?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Mesaj gönderilemedi.');
    } finally {
      setSending(false);
    }
  };

  // Gün ayraçları ile mesajlar
  const rows = useMemo(() => {
    const out: ({ type: 'day'; label: string; key: string } | { type: 'msg'; m: Msg })[] = [];
    let lastDay = '';
    (msgs || []).forEach((m) => {
      const day = new Date(m.created_at).toDateString();
      if (day !== lastDay) {
        lastDay = day;
        out.push({ type: 'day', label: fmtDayLabel(m.created_at), key: day });
      }
      out.push({ type: 'msg', m });
    });
    return out;
  }, [msgs]);

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Başlık */}
      <div className="flex items-center gap-3 px-5 py-4 shrink-0" style={{ borderBottom: `1px solid ${ui.line}` }}>
        {onBack && (
          <button
            onClick={onBack}
            className="lg:hidden w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
            style={{ background: ui.soft, color: ui.tp }}
            aria-label="Geri"
          >
            <ArrowLeft size={16} />
          </button>
        )}
        <PeerAvatar peer={thread.peer} size={44} />
        <div className="min-w-0">
          <div className="text-[14.5px] font-extrabold tracking-tight truncate" style={{ color: ui.tp }}>
            {thread.peer.full_name}
          </div>
          <div className="text-[11.5px] font-medium truncate" style={{ color: ui.ts }}>
            {thread.peer.subtitle}
          </div>
        </div>
      </div>

      {/* Mesajlar */}
      <div
        ref={scroller}
        onScroll={(e) => {
          const el = e.currentTarget;
          stickBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-2.5 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full"
      >
        {msgs === null && (
          <div className="flex justify-center py-10" style={{ color: ui.ts }}>
            <Loader2 size={18} className="animate-spin" />
          </div>
        )}
        {msgs !== null && msgs.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center gap-2 py-10">
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center"
              style={{ background: 'rgba(183,154,102,0.12)', color: 'var(--sand-ink)' }}
            >
              <MessageSquareText size={22} />
            </div>
            <p className="text-[13px] font-bold" style={{ color: ui.tp }}>
              {viewer === 'student' ? 'İlk mesajını yaz' : 'Henüz mesaj yok'}
            </p>
            <p className="text-[11.5px] font-medium max-w-[260px]" style={{ color: ui.ts }}>
              Metin, fotoğraf, video veya ses kaydı gönderebilirsin.
            </p>
          </div>
        )}
        {rows.map((r) =>
          r.type === 'day' ? (
            <div key={r.key} className="flex justify-center py-1">
              <span
                className="text-[10px] font-bold uppercase tracking-[0.14em] px-3 h-6 inline-flex items-center rounded-full"
                style={{ background: ui.soft, color: ui.ts }}
              >
                {r.label}
              </span>
            </div>
          ) : (
            <Bubble key={r.m.id} m={r.m} ui={ui} onImage={setLightbox} />
          )
        )}
      </div>

      {/* Yazma alanı */}
      <div className="px-4 pb-4 pt-2 shrink-0 space-y-2">
        {viewer === 'student' && (msgs?.length ?? 1) === 0 && (
          <div className="flex flex-wrap gap-1.5">
            {TOPICS.map((t) => (
              <button
                key={t}
                onClick={() => setTopic(topic === t ? null : t)}
                className="h-7 px-3 rounded-full text-[11px] font-bold cursor-pointer"
                style={{
                  color: topic === t ? '#fff' : ui.ts,
                  background: topic === t ? PURPLE_GRAD : 'transparent',
                  border: `1px solid ${topic === t ? 'transparent' : ui.line}`,
                }}
              >
                {t}
              </button>
            ))}
          </div>
        )}

        <AnimatePresence>
          {pending && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-3 rounded-2xl p-2.5"
              style={{ background: ui.soft }}
            >
              {pending.kind === 'image' && pending.preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={pending.preview} alt="" className="w-12 h-12 rounded-xl object-cover" />
              ) : (
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center"
                  style={{ background: 'rgba(107,133,159,0.16)', color: 'var(--steel-ink)' }}
                >
                  {pending.kind === 'video' ? <Video size={20} /> : <Mic size={20} />}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="text-[12px] font-bold truncate" style={{ color: ui.tp }}>
                  {pending.kind === 'audio' && pending.duration ? `Ses kaydı · ${fmtDuration(pending.duration)}` : pending.file.name}
                </div>
                <div className="text-[10.5px] font-medium" style={{ color: ui.ts }}>
                  {fmtSize(pending.file.size)}
                </div>
              </div>
              <button onClick={clearPending} className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer" style={{ color: ui.ts }} aria-label="Eki kaldır">
                <X size={15} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {error && (
          <p className="text-[11.5px] font-bold px-1" style={{ color: 'var(--sand-ink)' }}>
            {error}
          </p>
        )}

        {rec ? (
          <div className="flex items-center gap-3 h-12 px-3 rounded-full" style={{ background: ui.soft, border: `1px solid ${ui.line}` }}>
            <button
              onClick={() => stopRecording(true)}
              className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
              style={{ color: ui.ts }}
              aria-label="Kaydı iptal et"
            >
              <Trash2 size={16} />
            </button>
            <span className="w-2.5 h-2.5 rounded-full animate-pulse" style={{ background: CORAL, boxShadow: `0 0 10px ${CORAL}` }} />
            <span className="text-[13px] font-black tabular-nums" style={{ color: ui.tp }}>
              {fmtDuration(rec.seconds)}
            </span>
            <span className="flex-1 text-[11.5px] font-medium" style={{ color: ui.ts }}>
              Kaydediliyor…
            </span>
            <button
              onClick={() => stopRecording(false)}
              className="h-9 px-4 rounded-full text-[12px] font-bold text-white cursor-pointer"
              style={{ background: 'var(--c-action)' }}
            >
              Bitir
            </button>
          </div>
        ) : (
          <div
            className="flex items-end gap-1.5 rounded-[26px] pl-2 pr-2 py-2"
            style={{ background: ui.soft, border: `1px solid ${ui.line}` }}
          >
            <input
              ref={fileInput}
              type="file"
              accept="image/*,video/*,audio/*"
              className="hidden"
              onChange={(e) => {
                setFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button
              onClick={() => fileInput.current?.click()}
              className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
              style={{ color: ui.ts }}
              aria-label="Fotoğraf, video veya ses ekle"
              title="Fotoğraf / video / ses ekle"
            >
              <Paperclip size={18} />
            </button>
            <textarea
              value={text}
              rows={1}
              onChange={(e) => {
                setText(e.target.value.slice(0, 4000));
                e.target.style.height = 'auto';
                e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              onPaste={(e) => {
                const f = Array.from(e.clipboardData.files)[0];
                if (f) {
                  e.preventDefault();
                  setFile(f);
                }
              }}
              placeholder="Mesaj yaz…"
              className="flex-1 bg-transparent resize-none outline-none py-2 text-[13px] font-medium max-h-[120px]"
              style={{ color: ui.tp }}
            />
            {canSend ? (
              <button
                onClick={send}
                className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-white cursor-pointer transition-transform hover:scale-105 active:scale-95"
                style={{ background: PURPLE_GRAD, boxShadow: '0 6px 16px -6px rgba(65,90,119,0.8)' }}
                aria-label="Gönder"
              >
                <Send size={15} />
              </button>
            ) : sending ? (
              <span className="w-9 h-9 flex items-center justify-center" style={{ color: ui.ts }}>
                <Loader2 size={16} className="animate-spin" />
              </span>
            ) : (
              <button
                onClick={startRecording}
                className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
                style={{ color: 'var(--sand-ink)', background: 'rgba(183,154,102,0.12)' }}
                aria-label="Ses kaydı al"
                title="Ses kaydı al"
              >
                <Mic size={17} />
              </button>
            )}
          </div>
        )}
      </div>

      <AnimatePresence>
        {lightbox && (
          <motion.div
            className="fixed inset-0 z-[90] flex items-center justify-center p-6 cursor-zoom-out"
            style={{ background: 'rgba(13,27,42,0.88)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightbox(null)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={lightbox} alt="" className="max-w-full max-h-full rounded-2xl" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ───────────────────────── Gelen kutusu ───────────────────────── */

export default function OltviaMessagesInbox({
  ui,
  viewer,
  focusThreadId,
  onUnreadChange,
}: {
  ui: MessagingUi;
  viewer: Viewer;
  focusThreadId?: string | null;
  onUnreadChange?: (n: number) => void;
}) {
  const [threads, setThreads] = useState<ThreadItem[] | null>(null);
  const [selected, setSelected] = useState<string | null>(focusThreadId || null);
  const [query, setQuery] = useState('');

  const loadThreads = useCallback(async () => {
    try {
      const res = await authFetch('/api/v1/messaging/threads');
      if (!res.ok) return;
      const list: ThreadItem[] = await res.json();
      setThreads(list);
      onUnreadChange?.(list.reduce((a, t) => a + (t.unread || 0), 0));
    } catch {
      /* sonraki turda tekrar */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadThreads();
    const id = setInterval(() => document.visibilityState === 'visible' && loadThreads(), 6000);
    return () => clearInterval(id);
  }, [loadThreads]);

  useEffect(() => {
    if (focusThreadId) setSelected(focusThreadId);
  }, [focusThreadId]);

  const filtered = (threads || []).filter((t) =>
    query.trim() ? t.peer.full_name.toLocaleLowerCase('tr-TR').includes(query.trim().toLocaleLowerCase('tr-TR')) : true
  );
  const current = (threads || []).find((t) => t.id === selected) || null;

  return (
    <div
      className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-5"
      style={{ height: 'calc(100vh - 250px)', minHeight: 520 }}
    >
      {/* Konuşma listesi */}
      <div className={`group relative rounded-[22px] flex flex-col min-h-0 overflow-hidden ${current ? 'hidden lg:flex' : 'flex'}`} style={ui.glass}>
        <div className="p-4 shrink-0">
          <div className="flex items-center gap-2.5 h-10 px-3.5 rounded-full" style={{ background: ui.soft, border: `1px solid ${ui.line}` }}>
            <Search size={14} style={{ color: ui.ts }} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={viewer === 'teacher' ? 'Öğrenci ara…' : 'Öğretmen ara…'}
              className="flex-1 bg-transparent outline-none text-[12.5px] font-medium"
              style={{ color: ui.tp }}
            />
          </div>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto px-2 pb-3 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full">
          {threads === null && (
            <div className="flex justify-center py-10" style={{ color: ui.ts }}>
              <Loader2 size={18} className="animate-spin" />
            </div>
          )}
          {threads !== null && filtered.length === 0 && (
            <div className="text-center px-6 py-12">
              <div className="w-12 h-12 mx-auto rounded-full flex items-center justify-center mb-3" style={{ background: 'rgba(183,154,102,0.12)', color: 'var(--sand-ink)' }}>
                <MessageSquareText size={20} />
              </div>
              <p className="text-[13px] font-bold" style={{ color: ui.tp }}>
                {query ? 'Eşleşen konuşma yok' : viewer === 'student' ? 'Henüz mesajın yok' : 'Gelen kutun boş'}
              </p>
              <p className="text-[11.5px] font-medium mt-1" style={{ color: ui.ts }}>
                {viewer === 'student'
                  ? 'Öğretmenler sekmesinden bir öğretmene mesaj başlat.'
                  : 'Öğrenciler sana yazdığında burada görünür.'}
              </p>
            </div>
          )}
          {filtered.map((t) => {
            const active = t.id === selected;
            return (
              <button
                key={t.id}
                onClick={() => setSelected(t.id)}
                className="w-full flex items-center gap-3 text-left rounded-2xl px-3 py-3 transition-colors cursor-pointer"
                style={{
                  background: active ? (ui.isDark ? 'rgba(107,133,159,0.18)' : 'rgba(65,90,119,0.09)') : 'transparent',
                }}
              >
                <PeerAvatar peer={t.peer} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-extrabold truncate" style={{ color: ui.tp }}>
                      {t.peer.full_name}
                    </span>
                    <span className="text-[10.5px] font-semibold shrink-0" style={{ color: t.unread ? CORAL : ui.tm }}>
                      {fmtListTime(t.last_message_at)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <span className="text-[11.5px] font-medium truncate" style={{ color: t.unread ? ui.tp : ui.ts }}>
                      {t.last_message_preview || t.peer.subtitle}
                    </span>
                    {t.unread > 0 && (
                      <span
                        className="min-w-[20px] h-5 px-1.5 rounded-full text-[10.5px] font-black text-[#0D1B2A] inline-flex items-center justify-center shrink-0"
                        style={{ background: CORAL, boxShadow: '0 4px 10px -3px rgba(183,154,102,0.7)' }}
                      >
                        {t.unread}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sohbet */}
      <div className={`group relative rounded-[22px] min-h-0 overflow-hidden ${current ? 'block' : 'hidden lg:block'}`} style={ui.glass}>
        {current ? (
          <ChatPanel
            key={current.id}
            ui={ui}
            thread={current}
            viewer={viewer}
            onBack={() => setSelected(null)}
            onActivity={loadThreads}
          />
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center gap-3 px-8">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center"
              style={{ background: 'rgba(107,133,159,0.14)', color: 'var(--steel-ink)' }}
            >
              <ImageIcon size={26} />
            </div>
            <p className="text-[14px] font-extrabold" style={{ color: ui.tp }}>
              Bir konuşma seç
            </p>
            <p className="text-[12px] font-medium max-w-[280px]" style={{ color: ui.ts }}>
              Mesajlarında metin, fotoğraf, video ve ses kaydı paylaşabilirsin.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
