import React, { useMemo } from 'react';

const SNOWFLAKES = Array.from({ length: 34 }, (_, i) => ({
  id: i,
  left: `${(i * 29 + 7) % 98}%`,
  size: `${10 + (i % 5) * 4}px`,
  duration: `${7 + (i % 7) * 1.8}s`,
  delay: `-${(i * 1.3) % 10}s`,
  glyph: i % 3 === 0 ? '❄' : i % 3 === 1 ? '❅' : '•',
}));

const NEWYEAR_PARTICLES = Array.from({ length: 32 }, (_, i) => ({
  id: i,
  left: `${(i * 31 + 5) % 98}%`,
  size: `${11 + (i % 4) * 4}px`,
  duration: `${8 + (i % 6) * 1.9}s`,
  delay: `-${(i * 1.5) % 10}s`,
  glyph: i % 4 === 0 ? '❄' : i % 4 === 1 ? '✦' : i % 4 === 2 ? '✨' : '•',
  color:
    i % 3 === 0
      ? 'rgba(250, 204, 21, 0.92)'
      : i % 3 === 1
        ? 'rgba(254, 249, 195, 0.9)'
        : 'rgba(248, 113, 113, 0.85)',
}));

export const SnowOverlay: React.FC<{ active: boolean; mode?: 'ice' | 'newyear' }> = ({
  active,
  mode = 'ice',
}) => {
  const flakes = useMemo(() => (mode === 'newyear' ? NEWYEAR_PARTICLES : SNOWFLAKES), [mode]);
  if (!active) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-40">
      {flakes.map((f) => (
        <span
          key={f.id}
          className="nr-snowflake"
          style={{
            left: f.left,
            fontSize: f.size,
            animationDuration: f.duration,
            animationDelay: f.delay,
            color: 'color' in f ? (f as { color: string }).color : undefined,
            textShadow:
              mode === 'newyear'
                ? '0 0 10px rgba(250, 204, 21, 0.6)'
                : undefined,
          }}
        >
          {f.glyph}
        </span>
      ))}
    </div>
  );
};
