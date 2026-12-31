import React, { useMemo } from 'react';

const SNOWFLAKES = Array.from({ length: 34 }, (_, i) => ({
  id: i,
  left: `${(i * 29 + 7) % 98}%`,
  size: `${10 + (i % 5) * 4}px`,
  duration: `${7 + (i % 7) * 1.8}s`,
  delay: `-${(i * 1.3) % 10}s`,
  glyph: i % 3 === 0 ? '❄' : i % 3 === 1 ? '❅' : '•',
}));

export const SnowOverlay: React.FC<{ active: boolean }> = ({ active }) => {
  const flakes = useMemo(() => SNOWFLAKES, []);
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
          }}
        >
          {f.glyph}
        </span>
      ))}
    </div>
  );
};
