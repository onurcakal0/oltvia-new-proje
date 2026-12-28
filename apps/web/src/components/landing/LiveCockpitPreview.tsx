"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, CheckCircle2, Sparkles, TrendingDown } from 'lucide-react';

type Mode = 'student' | 'teacher';

export default function LiveCockpitPreview({ dark }: { dark: boolean }) {
  const [mode, setMode] = useState<Mode>('student');

  const ink = dark ? '#F4F1DE' : '#0D1B2A';
  const sub = dark ? '#B8C7D6' : '#3E556E';
  const meta = dark ? '#8296AB' : '#6A8096';
  const line = dark ? 'rgba(255,255,255,0.09)' : 'rgba(13,27,42,0.09)';
  const soft = dark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.68)';

  return (
    <section
      aria-label="Canlı OLTVIA kokpit önizlemesi"
      className="max-w-6xl mx-auto px-6 -mt-8 mb-32 relative z-10 reveal-on-scroll"
    >
      {/* Üst başlık + Rol değiştirici */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-2.5">
          <span
            className="w-2 h-2 rounded-full animate-pulse"
            style={{ backgroundColor: 'var(--c-sage)' }}
          />
          <span
            className="text-xs font-bold uppercase tracking-[0.22em]"
            style={{ color: meta }}
          >
            Canlı Ürün Önizlemesi · Liquid Glass Kokpit
          </span>
        </div>

        <div
          className="inline-flex p-1 rounded-full liquid-glass"
          role="tablist"
          aria-label="Kokpit görünümü seç"
        >
          {(
            [
              { id: 'student', label: 'Öğrenci Kokpiti' },
              { id: 'teacher', label: 'Öğretmen Kokpiti' },
            ] as const
          ).map((t) => {
            const active = mode === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMode(t.id)}
                className="px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer"
                style={
                  active
                    ? {
                        background: 'var(--c-action)',
                        color: '#FFFFFF',
                        boxShadow: '0 6px 16px -6px rgba(44,88,134,0.45)',
                      }
                    : { color: sub }
                }
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Ana Liquid Glass Kokpit Çerçevesi */}
      <div className="liquid-glass rounded-[32px] p-5 sm:p-7 overflow-hidden">
        {/* Mini üst pencere çubuğu */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5"
          style={{ borderBottom: `1px solid ${line}` }}
        >
          <div className="flex items-center gap-3">
            <span
              className="text-sm font-black tracking-[0.18em] font-sans"
              style={{ color: ink }}
            >
              OLTVIΛ
            </span>
            <span
              className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full"
              style={{
                color: 'var(--steel-ink)',
                background: 'color-mix(in srgb, var(--c-steel) 14%, transparent)',
                border: '1px solid color-mix(in srgb, var(--c-steel) 26%, transparent)',
              }}
            >
              {mode === 'student' ? 'Arda Kılıç · 12-A Sayısal' : 'Burak Hoca · Matematik Zümresi'}
            </span>
          </div>

          <Link
            href={mode === 'student' ? '/giris?rol=ogrenci' : '/giris?rol=ogretmen'}
            className="inline-flex items-center gap-1.5 text-xs font-semibold hover:opacity-75 transition-opacity"
            style={{ color: 'var(--steel-ink)' }}
          >
            <span>{mode === 'student' ? 'Öğrenci panelini aç' : 'Öğretmen panelini aç'}</span>
            <ArrowUpRight size={14} />
          </Link>
        </div>

        {mode === 'student' ? (
          <div className="grid grid-cols-1 lg:grid-cols-[0.9fr_1.5fr_1fr] gap-5 items-stretch">
            {/* Sol: YKS Geri Sayım & İvme */}
            <div
              className="rounded-2xl p-5 flex flex-col justify-between"
              style={{ background: soft, border: `1px solid ${line}` }}
            >
              <div className="text-[10.5px] font-bold uppercase tracking-[0.18em]" style={{ color: meta }}>
                YKS 2027 · 19 HAZİRAN
              </div>
              <div className="my-4">
                <div className="flex items-end gap-2">
                  <span className="font-numeral text-5xl font-bold leading-none" style={{ color: ink }}>
                    182
                  </span>
                  <span className="text-xs font-semibold pb-1" style={{ color: sub }}>
                    gün kaldı
                  </span>
                </div>
                <div
                  className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold"
                  style={{
                    color: 'var(--sage-ink)',
                    background: 'color-mix(in srgb, var(--c-sage) 14%, transparent)',
                    border: '1px solid color-mix(in srgb, var(--c-sage) 28%, transparent)',
                  }}
                >
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--c-sage)' }} />
                  Son denemede +3.75 TYT ivmesi
                </div>
              </div>
              <div className="flex items-center gap-5 pt-3" style={{ borderTop: `1px solid ${line}` }}>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: meta }}>
                    SON TYT
                  </div>
                  <div className="text-base font-bold tabular-nums" style={{ color: ink }}>
                    94,50 <span className="text-[11px] font-normal" style={{ color: meta }}>/ 105</span>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: meta }}>
                    SON AYT
                  </div>
                  <div className="text-base font-bold tabular-nums" style={{ color: ink }}>
                    64,25 <span className="text-[11px] font-normal" style={{ color: meta }}>/ 72</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Orta: TYT · AYT Net Eğrisi */}
            <div
              className="rounded-2xl p-5 flex flex-col justify-between"
              style={{ background: soft, border: `1px solid ${line}` }}
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: ink }}>
                  TYT · AYT DENEMELERİ
                </span>
                <div className="flex items-center gap-3 text-[11px] font-medium" style={{ color: sub }}>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full" style={{ background: ink }} />
                    TYT
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full" style={{ background: 'var(--c-steel)' }} />
                    AYT
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 border-t border-dashed" style={{ borderColor: 'var(--c-sand)' }} />
                    Hedef
                  </span>
                </div>
              </div>

              <svg viewBox="0 0 380 124" className="w-full h-32 overflow-visible" aria-hidden="true">
                <defs>
                  <linearGradient id="lpCockpitArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={ink} stopOpacity={dark ? '0.14' : '0.12'} />
                    <stop offset="100%" stopColor={ink} stopOpacity="0" />
                  </linearGradient>
                </defs>
                <line x1="0" y1="22" x2="380" y2="22" stroke="var(--c-sand)" strokeWidth="1.4" strokeDasharray="4 5" opacity="0.7" />
                <path
                  d="M 10 82 C 75 76, 125 60, 190 52 C 255 44, 310 38, 370 28 L 370 116 L 10 116 Z"
                  fill="url(#lpCockpitArea)"
                />
                <path
                  d="M 10 82 C 75 76, 125 60, 190 52 C 255 44, 310 38, 370 28"
                  fill="none"
                  stroke={ink}
                  strokeWidth={dark ? '2.2' : '2.5'}
                  strokeLinecap="round"
                />
                <path
                  d="M 10 104 C 75 98, 125 88, 190 79 C 255 72, 310 66, 370 58"
                  fill="none"
                  stroke="var(--c-steel)"
                  strokeWidth={dark ? '2' : '2.3'}
                  strokeLinecap="round"
                />
                {[
                  { x: 10, y: 82 },
                  { x: 190, y: 52 },
                  { x: 370, y: 28 },
                ].map((pt, i) => (
                  <circle
                    key={i}
                    cx={pt.x}
                    cy={pt.y}
                    r={i === 2 ? 4.5 : 3}
                    fill={dark ? '#0D1B2A' : '#FFFFFF'}
                    stroke={ink}
                    strokeWidth="2"
                  />
                ))}
              </svg>

              <div className="flex justify-between text-[10.5px] font-medium pt-1" style={{ color: meta }}>
                <span>Deneme 1</span>
                <span>Deneme 3</span>
                <span>Deneme 5</span>
                <span style={{ color: ink, fontWeight: 700 }}>Deneme 6 · 94.50</span>
              </div>
            </div>

            {/* Sağ: OLTVAI Sokratik Öneri */}
            <div
              className="rounded-2xl p-5 flex flex-col justify-between"
              style={{
                background: `linear-gradient(145deg, color-mix(in srgb, var(--c-steel) ${dark ? '16%' : '10%'}, transparent), ${soft})`,
                border: `1px solid color-mix(in srgb, var(--c-steel) ${dark ? '30%' : '22%'}, transparent)`,
              }}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--steel-ink)' }}>
                  <Sparkles size={14} /> OLTVAI Mentör
                </span>
                <span className="text-[10.5px] font-semibold" style={{ color: meta }}>
                  Sokratik Mod
                </span>
              </div>
              <p className="text-[13px] leading-relaxed my-3 font-medium" style={{ color: ink }}>
                “İntegralde değişken değiştirme adımında sınırları dönüştürmeyi unuttuğun 2 soru var. Önce iç fonksiyonu birlikte seçelim mi?”
              </p>
              <div className="flex items-center justify-between text-[11px] font-semibold pt-2" style={{ borderTop: `1px solid ${line}`, color: 'var(--sage-ink)' }}>
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 size={13} /> Günlük 3/6 görev tamamlandı
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
            {/* Sol: Şube Sıralaması */}
            <div
              className="rounded-2xl p-5 flex flex-col justify-between space-y-3"
              style={{ background: soft, border: `1px solid ${line}` }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold" style={{ color: ink }}>Şube Sıralaması</div>
                  <div className="text-[11px]" style={{ color: meta }}>Matematik neti · TYT Deneme 8</div>
                </div>
                <span className="text-xs font-semibold" style={{ color: 'var(--steel-ink)' }}>12. Sınıflar</span>
              </div>

              <div
                className="rounded-xl px-3.5 py-2.5 flex items-center justify-between"
                style={{
                  background: `linear-gradient(135deg, color-mix(in srgb, var(--c-sand) ${dark ? '14%' : '13%'}, transparent), transparent)`,
                  border: `1px solid color-mix(in srgb, var(--c-sand) 32%, transparent)`,
                }}
              >
                <div>
                  <div className="text-xs font-bold" style={{ color: ink }}>1 · 12-A Şubesi</div>
                  <div className="text-[11px]" style={{ color: meta }}>32 öğrenci</div>
                </div>
                <div className="text-right">
                  <div className="font-numeral text-lg font-bold leading-none" style={{ color: ink }}>28,50</div>
                  <div className="text-[11px] font-semibold" style={{ color: 'var(--sage-ink)' }}>+3.75</div>
                </div>
              </div>

              <div
                className="rounded-xl px-3.5 py-2 flex items-center justify-between"
                style={{
                  background: `color-mix(in srgb, var(--c-sage) ${dark ? '13%' : '10%'}, transparent)`,
                  border: `1px solid color-mix(in srgb, var(--c-sage) 26%, transparent)`,
                }}
              >
                <span className="text-xs font-semibold" style={{ color: ink }}>Temel Kavramlar · Güçlü</span>
                <span className="text-xs font-bold" style={{ color: 'var(--sage-ink)' }}>%86</span>
              </div>
            </div>

            {/* Orta: Risk Altındaki Öğrenciler */}
            <div
              className="rounded-2xl p-5 flex flex-col justify-between space-y-2.5"
              style={{ background: soft, border: `1px solid ${line}` }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold" style={{ color: ink }}>Erken Uyarı Sistemi</div>
                  <div className="text-[11px]" style={{ color: meta }}>Tek tıkla etüt, mesaj veya test ata</div>
                </div>
                <span className="text-[11px] font-bold" style={{ color: 'var(--clay-ink)' }}>4 Uyarı</span>
              </div>

              {[
                { name: 'Elif Demir', cls: '12-A', note: 'Türev 3 denemedir düşüyor', delta: '-14%', c: 'var(--c-clay)', inkC: 'var(--clay-ink)' },
                { name: 'Kerem Yıldız', cls: '11-C', note: 'Son 2 ödev teslim edilmedi', delta: '-11%', c: 'var(--c-ochre)', inkC: 'var(--ochre-ink)' },
              ].map((s) => (
                <div
                  key={s.name}
                  className="rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2"
                  style={{
                    background: `color-mix(in srgb, ${s.c} ${dark ? '13%' : '10%'}, transparent)`,
                    border: `1px solid color-mix(in srgb, ${s.c} 26%, transparent)`,
                  }}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate" style={{ color: ink }}>
                      {s.name} <span className="font-normal" style={{ color: meta }}>· {s.cls}</span>
                    </div>
                    <div className="text-[11px] truncate" style={{ color: sub }}>{s.note}</div>
                  </div>
                  <span className="inline-flex items-center gap-0.5 text-xs font-bold shrink-0" style={{ color: s.inkC }}>
                    <TrendingDown size={12} /> {s.delta}
                  </span>
                </div>
              ))}
            </div>

            {/* Sağ: Kapalı Döngü Aksiyon & OLTVAI */}
            <div
              className="rounded-2xl p-5 flex flex-col justify-between"
              style={{
                background: `linear-gradient(145deg, color-mix(in srgb, var(--c-steel) ${dark ? '16%' : '10%'}, transparent), ${soft})`,
                border: `1px solid color-mix(in srgb, var(--c-steel) ${dark ? '30%' : '22%'}, transparent)`,
              }}
            >
              <div className="text-xs font-bold" style={{ color: 'var(--steel-ink)' }}>
                OLTVAI Zümre Özeti
              </div>
              <p className="text-[13px] leading-relaxed my-3 font-medium" style={{ color: ink }}>
                “12-A şubesi 3.75 net artışla zirvede. Problemler — Hız konusunda %64 hata oranı var; 12 soruluk telafi testi hazır.”
              </p>
              <div className="flex flex-wrap gap-1.5">
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold"
                  style={{
                    color: 'var(--sage-ink)',
                    background: 'color-mix(in srgb, var(--c-sage) 14%, transparent)',
                    border: '1px solid color-mix(in srgb, var(--c-sage) 28%, transparent)',
                  }}
                >
                  <CheckCircle2 size={11} /> Etüt daveti gönderildi
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
