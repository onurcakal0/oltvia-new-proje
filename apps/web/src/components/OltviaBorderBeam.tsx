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
        ? 'conic-gradient(from 0deg, transparent 0deg, transparent 260deg, rgba(255,90,77,0.05) 280deg, rgba(255,90,77,0.35) 315deg, rgba(255,90,77,0.85) 340deg, #ffffff 352deg, rgba(255,255,255,0.7) 357deg, transparent 360deg)'
        : 'conic-gradient(from 0deg, transparent 0deg, transparent 260deg, rgba(255,90,77,0.05) 280deg, rgba(255,90,77,0.3) 315deg, rgba(255,90,77,0.7) 340deg, #FF5A4D 352deg, rgba(255,90,77,0.6) 357deg, transparent 360deg)'
      : isDark
      ? 'conic-gradient(from 0deg, transparent 0deg, transparent 260deg, rgba(91,63,217,0.05) 280deg, rgba(91,63,217,0.35) 315deg, rgba(139,92,246,0.85) 340deg, #ffffff 352deg, rgba(255,255,255,0.7) 357deg, transparent 360deg)'
      : 'conic-gradient(from 0deg, transparent 0deg, transparent 260deg, rgba(91,63,217,0.05) 280deg, rgba(91,63,217,0.3) 315deg, rgba(139,92,246,0.7) 340deg, #5B3FD9 352deg, rgba(91,63,217,0.6) 357deg, transparent 360deg)';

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
            ? `drop-shadow(0 0 6px ${color === 'coral' ? 'rgba(255,90,77,0.55)' : 'rgba(139,92,246,0.5)'})`
            : `drop-shadow(0 0 4px ${color === 'coral' ? 'rgba(255,90,77,0.35)' : 'rgba(91,63,217,0.3)'})`,
        }}
      />
    </div>
  );
}
