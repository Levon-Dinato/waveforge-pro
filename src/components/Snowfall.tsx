// src/components/Snowfall.tsx
// Ambiance Noël : flocons de neige qui tombent en continu sur tout le site.
// Purement décoratif : pointer-events désactivés, ne gêne aucune interaction.
import React, { useMemo } from 'react';

const FLAKE_COUNT = 50;

export const Snowfall: React.FC = () => {
  const flakes = useMemo(
    () =>
      Array.from({ length: FLAKE_COUNT }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        size: 6 + Math.random() * 12,
        duration: 9 + Math.random() * 11,
        delay: -Math.random() * 22,
        opacity: 0.35 + Math.random() * 0.5,
      })),
    []
  );

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 9999,
        overflow: 'hidden',
      }}
    >
      <style>{`
        @keyframes elek-snow {
          0% { transform: translate3d(0, -10vh, 0); }
          50% { transform: translate3d(24px, 50vh, 0); }
          100% { transform: translate3d(-12px, 110vh, 0); }
        }
      `}</style>
      {flakes.map((f) => (
        <span
          key={f.id}
          style={{
            position: 'absolute',
            top: '-10vh',
            left: `${f.left}%`,
            fontSize: f.size,
            opacity: f.opacity,
            color: '#ffffff',
            lineHeight: 1,
            textShadow: '0 0 6px rgba(255,255,255,0.85)',
            animation: `elek-snow ${f.duration}s linear ${f.delay}s infinite`,
          }}
        >
          ❄
        </span>
      ))}
    </div>
  );
};
