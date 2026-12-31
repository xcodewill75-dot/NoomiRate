import React, { useEffect, useState } from 'react';
import { User } from 'lucide-react';
import type { FrameId } from '../types/noomi';

interface AvatarBoxProps {
  src?: string;
  alt: string;
  frame?: FrameId;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarBoxProps['size']>, string> = {
  xs: 'w-7 h-7 rounded-md',
  sm: 'w-9 h-9 rounded-lg',
  md: 'w-12 h-12 rounded-xl',
  lg: 'w-20 h-20 rounded-xl',
  xl: 'w-28 h-28 rounded-2xl',
};

export const AvatarBox: React.FC<AvatarBoxProps> = ({
  src,
  alt,
  frame = 'none',
  size = 'md',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const frameClass = `frame-${frame}`;
  const sizeClass = SIZE_CLASSES[size];

  return (
    <div
      className={`relative shrink-0 aspect-square overflow-visible ${sizeClass} ${className}`}
    >
      <div
        className={`w-full h-full aspect-square overflow-hidden bg-neutral-900 ${sizeClass} ${frameClass}`}
      >
        {src && !failed ? (
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            /* Explicitly stretched 1x1 (object-fill) per product requirement */
            className="w-full h-full object-fill block"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-neutral-800 to-neutral-950 text-neutral-400">
            <User className={size === 'xl' ? 'w-12 h-12' : size === 'lg' ? 'w-8 h-8' : 'w-4 h-4'} />
          </div>
        )}
      </div>

      {/* Custom jagged ice & icicles overlay for the limited "icicles" frame */}
      {frame === 'icicles' && (
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          className="pointer-events-none absolute -inset-1 w-[calc(100%+8px)] h-[calc(100%+8px)]"
        >
          <path
            d="M4,6 L14,6 L11,19 L18,6 L29,6 L26,24 L35,6 L49,6 L46,16 L54,6 L68,6 L65,22 L73,6 L85,6 L81,18 L92,6 L96,6 L96,10 L4,10 Z"
            fill="rgba(224,242,254,0.92)"
          />
          <path
            d="M10,94 L16,94 L14,84 Z M32,94 L40,94 L36,80 Z M62,94 L70,94 L66,83 Z M84,94 L90,94 L87,86 Z"
            fill="rgba(186,230,253,0.8)"
          />
          <path
            d="M4,10 L10,16 L4,28 Z M96,10 L90,18 L96,30 Z"
            fill="rgba(125,211,252,0.85)"
          />
        </svg>
      )}
    </div>
  );
};
