import React from 'react';
import type { VerifiedBadgeColor } from '../types/noomi';

interface VerifiedBadgeProps {
  color?: VerifiedBadgeColor;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  title?: string;
}

const SOLID_COLOR_HEX: Record<Exclude<VerifiedBadgeColor, 'rainbow'>, { fill: string; glow: string }> = {
  blue: { fill: '#38bdf8', glow: 'rgba(56, 189, 248, 0.55)' },
  red: { fill: '#ef4444', glow: 'rgba(239, 68, 68, 0.55)' },
  crimson: { fill: '#e11d48', glow: 'rgba(225, 29, 72, 0.6)' },
  gold: { fill: '#facc15', glow: 'rgba(250, 204, 21, 0.6)' },
  orange: { fill: '#fb923c', glow: 'rgba(251, 146, 60, 0.55)' },
  emerald: { fill: '#10b981', glow: 'rgba(16, 185, 129, 0.55)' },
  cyan: { fill: '#22d3ee', glow: 'rgba(34, 211, 238, 0.58)' },
  ice: { fill: '#bae6fd', glow: 'rgba(186, 230, 253, 0.7)' },
  purple: { fill: '#a855f7', glow: 'rgba(168, 85, 247, 0.58)' },
  pink: { fill: '#f472b6', glow: 'rgba(244, 114, 182, 0.58)' },
  lime: { fill: '#84cc16', glow: 'rgba(132, 204, 22, 0.55)' },
  white: { fill: '#f8fafc', glow: 'rgba(248, 250, 252, 0.55)' },
};

const SIZE_PX: Record<NonNullable<VerifiedBadgeProps['size']>, string> = {
  xs: 'w-3.5 h-3.5',
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-6 h-6',
};

export const VerifiedBadge: React.FC<VerifiedBadgeProps> = ({
  color = 'blue',
  size = 'sm',
  title = 'Главный админ NoomiRate',
}) => {
  const gradId = React.useId();
  const sizeClass = SIZE_PX[size];

  if (color === 'rainbow') {
    return (
      <span
        title={title}
        aria-label={title}
        className={`inline-flex items-center justify-center shrink-0 align-middle ${sizeClass} verified-rainbow`}
      >
        <svg viewBox="0 0 24 24" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ff3b30" />
              <stop offset="22%" stopColor="#ff9500" />
              <stop offset="44%" stopColor="#ffd60a" />
              <stop offset="62%" stopColor="#30d158" />
              <stop offset="80%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#a855f7" />
            </linearGradient>
          </defs>
          <path
            fill={`url(#${gradId})`}
            d="M12 2l2.4 1.8 3-.2 1.2 2.8 2.7 1.4-.4 3 1.4 2.7-2.2 2 .2 3-3 .6-1.8 2.4-2.8-1-2.8 1-1.8-2.4-3-.6.2-3-2.2-2 1.4-2.7-.4-3 2.7-1.4 1.2-2.8 3 .2L12 2z"
          />
          <path
            d="M8.5 12.4l2.3 2.3 4.8-5.1"
            fill="none"
            stroke="#0b0b0e"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    );
  }

  const palette = SOLID_COLOR_HEX[color] || SOLID_COLOR_HEX.blue;

  return (
    <span
      title={title}
      aria-label={title}
      className={`inline-flex items-center justify-center shrink-0 align-middle ${sizeClass}`}
      style={{ filter: `drop-shadow(0 0 6px ${palette.glow})` }}
    >
      <svg viewBox="0 0 24 24" className="w-full h-full" aria-hidden="true">
        <path
          fill={palette.fill}
          d="M12 2l2.4 1.8 3-.2 1.2 2.8 2.7 1.4-.4 3 1.4 2.7-2.2 2 .2 3-3 .6-1.8 2.4-2.8-1-2.8 1-1.8-2.4-3-.6.2-3-2.2-2 1.4-2.7-.4-3 2.7-1.4 1.2-2.8 3 .2L12 2z"
        />
        <path
          d="M8.5 12.4l2.3 2.3 4.8-5.1"
          fill="none"
          stroke="#071018"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
};
