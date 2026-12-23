"use client";
import React from 'react';

export type BeamColor = 'purple' | 'coral';

/** Kart çerçevesinde dönen LED ışığı (landing page BorderBeam ile aynı mantık). Üst öğe `group relative` olmalıdır. */
export default function OltviaBorderBeam({
  isDark,
  color = 'purple',
  duration = '14s',
  delay = '0s',
}: {
  isDark: boolean;
  color?: BeamColor;
  duration?: string;
  delay?: string;
}) {
  const gradient =
    color === 'coral'
      ? isDark
        ? 'conic-gradient(from 0deg, transparent 0deg, transparent 260deg, rgba(183,154,102,0.05) 280deg, rgba(183,154,102,0.35) 315deg, rgba(183,154,102,0.85) 340deg, #FFFFFF 352deg, rgba(255,255,255,0.7) 357deg, transparent 360deg)'
        : 'conic-gradient(from 0deg, transparent 0deg, transparent 260deg, rgba(183,154,102,0.05) 280deg, rgba(183,154,102,0.3) 315deg, rgba(183,154,102,0.7) 340deg, #B79A66 352deg, rgba(183,154,102,0.6) 357deg, transparent 360deg)'
      : isDark
      ? 'conic-gradient(from 0deg, transparent 0deg, transparent 260deg, rgba(65,90,119,0.05) 280deg, rgba(65,90,119,0.35) 315deg, rgba(107,133,159,0.85) 340deg, #FFFFFF 352deg, rgba(255,255,255,0.7) 357deg, transparent 360deg)'
      : 'conic-gradient(from 0deg, transparent 0deg, transparent 260deg, rgba(65,90,119,0.05) 280deg, rgba(65,90,119,0.3) 315deg, rgba(107,133,159,0.7) 340deg, #415A77 352deg, rgba(65,90,119,0.6) 357deg, transparent 360deg)';

  return (
    <div
      className="pointer-events-none absolute inset-0 rounded-[inherit] p-[1.5px] overflow-hidden z-0"
      style={{
        maskImage: 'linear-gradient(#fff 0 0), linear-gradient(#fff 0 0)',
        maskClip: 'content-box, border-box',
        maskComposite: 'exclude',
        WebkitMaskImage: 'linear-gradient(#fff 0 0), linear-gradient(#fff 0 0)',
        WebkitMaskClip: 'content-box, border-box',
        WebkitMaskComposite: 'xor',
      }}
    >
      <div
        className="absolute -inset-[150%] animate-border-beam opacity-80 group-hover:opacity-100 transition-opacity duration-500"
        style={{
          animationDuration: duration,
          animationDelay: delay,
          background: gradient,
          filter: isDark
            ? `drop-shadow(0 0 6px ${color === 'coral' ? 'rgba(183,154,102,0.55)' : 'rgba(107,133,159,0.5)'})`
            : `drop-shadow(0 0 4px ${color === 'coral' ? 'rgba(183,154,102,0.35)' : 'rgba(65,90,119,0.3)'})`,
        }}
      />
    </div>
  );
}
