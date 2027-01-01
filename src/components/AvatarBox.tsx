import React, { useEffect, useId, useState } from 'react';
import { User } from 'lucide-react';
import {
  getDecorCoords,
  getTextureMeta,
  type CustomFrameConfig,
  type FrameDecorItem,
  type FrameId,
  type FrameMaterialTextureId,
  type FrameTextureId,
} from '../types/noomi';

interface AvatarBoxProps {
  src?: string;
  alt: string;
  frame?: FrameId;
  customFrame?: CustomFrameConfig | null;
  texture?: FrameMaterialTextureId | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
}

const TEXTURE_PAD_PX: Record<NonNullable<AvatarBoxProps['size']>, number> = {
  xs: 2,
  sm: 3,
  md: 4,
  lg: 6,
  xl: 7,
  '2xl': 10,
};

function getTextureRingGlow(textureId: FrameMaterialTextureId): string {
  switch (textureId) {
    case 'tex_galaxy':
      return '0 0 18px rgba(168, 85, 247, 0.72), 0 0 8px rgba(56, 189, 248, 0.45), inset 0 0 6px rgba(255,255,255,0.28)';
    case 'tex_ice':
      return '0 0 16px rgba(125, 211, 252, 0.62), inset 0 0 6px rgba(255,255,255,0.35)';
    case 'tex_water':
      return '0 0 14px rgba(56, 189, 248, 0.55), inset 0 0 5px rgba(224,242,254,0.3)';
    case 'tex_grass':
      return '0 0 12px rgba(34, 197, 94, 0.48), inset 0 0 4px rgba(0,0,0,0.25)';
    case 'tex_paper':
      return '0 0 12px rgba(248, 250, 252, 0.32), inset 0 0 4px rgba(0,0,0,0.2)';
    case 'tex_wood':
      return '0 0 12px rgba(120, 53, 15, 0.5), inset 0 0 4px rgba(0,0,0,0.35)';
    default:
      return 'none';
  }
}

const SIZE_CLASSES: Record<NonNullable<AvatarBoxProps['size']>, string> = {
  xs: 'w-7 h-7 rounded-md',
  sm: 'w-9 h-9 rounded-lg',
  md: 'w-12 h-12 rounded-xl',
  lg: 'w-20 h-20 rounded-xl',
  xl: 'w-28 h-28 rounded-2xl',
  '2xl': 'w-44 h-44 rounded-3xl',
};

const DECOR_PIXEL_SIZE: Record<NonNullable<AvatarBoxProps['size']>, { sm: number; md: number; lg: number }> = {
  xs: { sm: 9, md: 11, lg: 13 },
  sm: { sm: 11, md: 14, lg: 17 },
  md: { sm: 14, md: 18, lg: 22 },
  lg: { sm: 20, md: 25, lg: 31 },
  xl: { sm: 24, md: 31, lg: 38 },
  '2xl': { sm: 34, md: 44, lg: 54 },
};

function getRadiusClass(shape: CustomFrameConfig['baseShape'], size: NonNullable<AvatarBoxProps['size']>): string {
  if (shape === 'circle') return 'rounded-full';
  if (shape === 'square') return 'rounded-none';
  if (shape === 'hexagon') return 'nr-clip-hexagon';
  if (shape === 'diamond') return 'nr-clip-diamond';
  // rounded standard matches size preset
  if (size === '2xl') return 'rounded-3xl';
  if (size === 'xl') return 'rounded-2xl';
  if (size === 'xs') return 'rounded-md';
  if (size === 'sm') return 'rounded-lg';
  return 'rounded-xl';
}

function getFrameOuterStyle(cfg: CustomFrameConfig): React.CSSProperties {
  const { texture, borderColor, secondaryColor } = cfg;
  switch (texture) {
    case 'shiny':
      return {
        background: `linear-gradient(135deg, #ffffff 0%, ${borderColor} 28%, ${borderColor} 58%, #ffffff 74%, ${borderColor} 100%)`,
        boxShadow: `0 0 14px ${borderColor}66, inset 0 0 8px rgba(255,255,255,0.45)`,
      };
    case 'glow':
      return {
        background: borderColor,
        boxShadow: `0 0 22px ${borderColor}dd, 0 0 8px ${borderColor}`,
      };
    case 'ice_glow':
      return {
        background: `linear-gradient(135deg, #e0f2fe 0%, ${borderColor} 45%, #38bdf8 80%, #bae6fd 100%)`,
        boxShadow: `0 0 22px rgba(125,211,252,0.92), 0 0 8px rgba(224,242,254,0.9), inset 0 0 10px rgba(255,255,255,0.55)`,
      };
    case 'fire_shiny':
      return {
        background: `linear-gradient(135deg, #fef08a 0%, ${borderColor} 40%, #ea580c 72%, #dc2626 100%)`,
        boxShadow: `0 0 22px rgba(249,115,22,0.88), 0 0 8px rgba(254,240,138,0.65)`,
      };
    case 'gradient':
      return {
        background: `linear-gradient(135deg, ${borderColor} 0%, ${secondaryColor} 100%)`,
        boxShadow: `0 0 14px ${borderColor}55, 0 0 14px ${secondaryColor}55`,
      };
    case 'rainbow':
      return {
        boxShadow: '0 0 20px rgba(236,72,153,0.6), 0 0 10px rgba(56,189,248,0.55)',
      };
    case 'metallic':
      return {
        background: `linear-gradient(160deg, #f8fafc 0%, ${borderColor} 22%, #1e293b 50%, ${borderColor} 78%, #e2e8f0 100%)`,
        boxShadow: `0 0 10px rgba(255,255,255,0.28), inset 0 1px 0 rgba(255,255,255,0.6)`,
      };
    case 'frost':
      return {
        background: `linear-gradient(135deg, rgba(240,249,255,0.95) 0%, ${borderColor}cc 50%, rgba(186,230,253,0.9) 100%)`,
        boxShadow: `0 0 18px rgba(186,230,253,0.75), inset 0 0 8px rgba(255,255,255,0.65)`,
      };
    case 'sparkle':
      return {
        background: `radial-gradient(circle at 20% 20%, #ffffff 0%, ${borderColor} 35%, ${secondaryColor} 100%)`,
        boxShadow: `0 0 20px ${borderColor}aa, 0 0 8px #ffffff99`,
      };
    case 'solid':
    default:
      return {
        background: borderColor,
      };
  }
}

function getDecorFilter(texture: FrameTextureId, color: string): string {
  switch (texture) {
    case 'glow':
      return `drop-shadow(0 0 6px ${color}) drop-shadow(0 0 2px ${color})`;
    case 'ice_glow':
      return 'drop-shadow(0 0 7px rgba(125,211,252,0.95)) drop-shadow(0 0 3px #e0f2fe)';
    case 'fire_shiny':
      return 'drop-shadow(0 0 7px rgba(249,115,22,0.95)) drop-shadow(0 0 2px #fef08a)';
    case 'shiny':
      return `drop-shadow(0 0 4px rgba(255,255,255,0.85)) drop-shadow(0 1px 2px ${color}99)`;
    case 'frost':
      return 'drop-shadow(0 0 5px rgba(224,242,254,0.85))';
    case 'sparkle':
      return `drop-shadow(0 0 6px #ffffff) drop-shadow(0 0 4px ${color})`;
    case 'metallic':
      return 'drop-shadow(0 2px 3px rgba(0,0,0,0.65))';
    case 'rainbow':
      return 'drop-shadow(0 0 6px rgba(236,72,153,0.75))';
    case 'gradient':
      return `drop-shadow(0 0 4px ${color}88)`;
    default:
      return 'drop-shadow(0 1px 2px rgba(0,0,0,0.6))';
  }
}

const DecorGraphic: React.FC<{ item: FrameDecorItem; px: number; uid: string }> = ({
  item,
  px,
  uid,
}) => {
  const gradId = `dgrad-${uid}-${item.id}`;
  const isRainbow = item.texture === 'rainbow';
  const useGrad =
    item.texture === 'shiny' ||
    item.texture === 'ice_glow' ||
    item.texture === 'fire_shiny' ||
    item.texture === 'metallic' ||
    item.texture === 'frost' ||
    item.texture === 'gradient' ||
    item.texture === 'sparkle' ||
    item.texture === 'rainbow';

  if (item.type === 'emoji') {
    return (
      <span
        className={`leading-none select-none flex items-center justify-center ${
          item.texture === 'sparkle' ? 'nr-custom-sparkle' : ''
        } ${isRainbow ? 'verified-rainbow' : ''}`}
        style={{
          fontSize: `${Math.round(px * 0.92)}px`,
          filter: getDecorFilter(item.texture, item.color),
        }}
      >
        {item.emoji || '🔥'}
      </span>
    );
  }

  const fillVal = useGrad ? `url(#${gradId})` : item.color;
  const strokeVal =
    item.texture === 'shiny' || item.texture === 'frost' || item.texture === 'ice_glow'
      ? 'rgba(255,255,255,0.85)'
      : item.texture === 'metallic'
        ? '#e2e8f0'
        : 'rgba(0,0,0,0.4)';

  const renderShape = () => {
    switch (item.type) {
      case 'circle':
        return <circle cx="16" cy="16" r="12" fill={fillVal} stroke={strokeVal} strokeWidth="1.6" />;
      case 'ring':
        return (
          <circle
            cx="16"
            cy="16"
            r="11"
            fill="none"
            stroke={useGrad ? `url(#${gradId})` : item.color}
            strokeWidth="4.5"
          />
        );
      case 'square':
        return (
          <rect x="5" y="5" width="22" height="22" rx="3" fill={fillVal} stroke={strokeVal} strokeWidth="1.6" />
        );
      case 'triangle':
        return (
          <polygon
            points="16,3 29,27 3,27"
            fill={fillVal}
            stroke={strokeVal}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        );
      case 'diamond':
        return (
          <polygon
            points="16,2 29,16 16,30 3,16"
            fill={fillVal}
            stroke={strokeVal}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        );
      case 'hexagon':
        return (
          <polygon
            points="16,2 28,9 28,23 16,30 4,23 4,9"
            fill={fillVal}
            stroke={strokeVal}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        );
      case 'star':
        return (
          <polygon
            points="16,2 20.1,10.6 29.6,12 22.8,18.6 24.4,28 16,23.5 7.6,28 9.2,18.6 2.4,12 11.9,10.6"
            fill={fillVal}
            stroke={strokeVal}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        );
      case 'heart':
        return (
          <path
            d="M16 27.5 C16 27.5 4 19.6 4 11.6 C4 7.5 7.2 4.5 11.1 4.5 C13.4 4.5 15.1 5.8 16 7.4 C16.9 5.8 18.6 4.5 20.9 4.5 C24.8 4.5 28 7.5 28 11.6 C28 19.6 16 27.5 16 27.5 Z"
            fill={fillVal}
            stroke={strokeVal}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        );
      case 'lightning':
        return (
          <polygon
            points="18,2 6,17 15,17 13,30 26,14 17,14"
            fill={fillVal}
            stroke={strokeVal}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        );
      case 'crown':
      default:
        return (
          <path
            d="M3 24 L5 9 L11.5 15 L16 6 L20.5 15 L27 9 L29 24 Z"
            fill={fillVal}
            stroke={strokeVal}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        );
    }
  };

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={`overflow-visible ${item.texture === 'sparkle' ? 'nr-custom-sparkle' : ''} ${
        isRainbow ? 'verified-rainbow' : ''
      }`}
      style={{ filter: getDecorFilter(item.texture, item.color) }}
    >
      {useGrad && (
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            {item.texture === 'shiny' && (
              <>
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="32%" stopColor={item.color} />
                <stop offset="68%" stopColor={item.color} />
                <stop offset="100%" stopColor="#ffffff" />
              </>
            )}
            {item.texture === 'ice_glow' && (
              <>
                <stop offset="0%" stopColor="#f0f9ff" />
                <stop offset="48%" stopColor={item.color} />
                <stop offset="100%" stopColor="#0ea5e9" />
              </>
            )}
            {item.texture === 'fire_shiny' && (
              <>
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="45%" stopColor={item.color} />
                <stop offset="100%" stopColor="#dc2626" />
              </>
            )}
            {item.texture === 'metallic' && (
              <>
                <stop offset="0%" stopColor="#f8fafc" />
                <stop offset="28%" stopColor={item.color} />
                <stop offset="56%" stopColor="#1e293b" />
                <stop offset="100%" stopColor="#e2e8f0" />
              </>
            )}
            {item.texture === 'frost' && (
              <>
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="55%" stopColor={item.color} />
                <stop offset="100%" stopColor="#bae6fd" />
              </>
            )}
            {item.texture === 'gradient' && (
              <>
                <stop offset="0%" stopColor={item.color} />
                <stop offset="100%" stopColor="#a855f7" />
              </>
            )}
            {item.texture === 'sparkle' && (
              <>
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="42%" stopColor={item.color} />
                <stop offset="100%" stopColor="#fde047" />
              </>
            )}
            {item.texture === 'rainbow' && (
              <>
                <stop offset="0%" stopColor="#ff3b30" />
                <stop offset="25%" stopColor="#ffd60a" />
                <stop offset="50%" stopColor="#30d158" />
                <stop offset="75%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#a855f7" />
              </>
            )}
          </linearGradient>
        </defs>
      )}
      {renderShape()}
    </svg>
  );
};

export const AvatarBox: React.FC<AvatarBoxProps> = ({
  src,
  alt,
  frame = 'none',
  customFrame = null,
  texture = 'none',
  size = 'md',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);
  const reactId = useId().replace(/[^a-zA-Z0-9]/g, '');

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const sizeClass = SIZE_CLASSES[size];
  const textureMeta = getTextureMeta(texture);
  const textureRingStyle: React.CSSProperties | null = textureMeta
    ? {
        backgroundImage: `url(${textureMeta.imageUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        boxShadow: getTextureRingGlow(textureMeta.id),
      }
    : null;

  // Custom Frame created in «Создание рамок»
  if (frame === 'custom' && customFrame) {
    const radiusClass = getRadiusClass(customFrame.baseShape, size);
    const padScale = size === 'xs' ? 0.55 : size === 'sm' ? 0.7 : size === 'md' ? 0.85 : size === '2xl' ? 1.5 : 1;
    const borderPx = textureMeta
      ? Math.max(TEXTURE_PAD_PX[size], Math.round(customFrame.thickness * padScale))
      : Math.max(2, Math.round(customFrame.thickness * padScale));
    const isRainbow = !textureMeta && customFrame.texture === 'rainbow';
    const isSparkle = customFrame.texture === 'sparkle' || textureMeta?.id === 'tex_galaxy';
    const isShiny = customFrame.texture === 'shiny' || customFrame.texture === 'fire_shiny';
    const decorSizes = DECOR_PIXEL_SIZE[size];

    return (
      <div
        className={`relative shrink-0 aspect-square overflow-visible ${sizeClass} ${className}`}
      >
        <div
          className={`relative w-full h-full aspect-square ${radiusClass} ${
            isRainbow ? 'nr-custom-rainbow' : ''
          } ${isSparkle ? 'nr-custom-sparkle' : ''}`}
          style={{
            ...(textureRingStyle || getFrameOuterStyle(customFrame)),
            padding: `${borderPx}px`,
          }}
        >
          <div className={`w-full h-full aspect-square overflow-hidden bg-neutral-900 ${radiusClass}`}>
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
                <User
                  className={
                    size === '2xl'
                      ? 'w-16 h-16'
                      : size === 'xl'
                        ? 'w-12 h-12'
                        : size === 'lg'
                          ? 'w-8 h-8'
                          : 'w-4 h-4'
                  }
                />
              </div>
            )}
          </div>

          {isShiny && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 nr-custom-shiny-sweep opacity-35 ${radiusClass}`}
            />
          )}
        </div>

        {/* Custom geometric shapes & emojis around the frame */}
        {customFrame.items.map((item) => {
          const px = decorSizes[item.size] || decorSizes.md;
          const coords = getDecorCoords(item);
          const rot = item.rotation || 0;
          const sx = item.flipX ? -1 : 1;
          const sy = item.flipY ? -1 : 1;
          return (
            <span
              key={item.id}
              aria-hidden="true"
              className="pointer-events-none absolute z-10 flex items-center justify-center"
              style={{
                left: `${coords.x}%`,
                top: `${coords.y}%`,
                transform: `translate(-50%, -50%) rotate(${rot}deg) scaleX(${sx}) scaleY(${sy})`,
              }}
            >
              <DecorGraphic item={item} px={px} uid={reactId} />
            </span>
          );
        })}
      </div>
    );
  }

  const frameClass = frame === 'custom' ? 'frame-none' : `frame-${frame}`;
  const innerRadius =
    size === '2xl' ? 'rounded-[18px]' : size === 'xl' ? 'rounded-[11px]' : size === 'xs' ? 'rounded-[4px]' : size === 'sm' ? 'rounded-[6px]' : 'rounded-[8px]';

  return (
    <div
      className={`relative shrink-0 aspect-square overflow-visible ${sizeClass} ${className}`}
    >
      {textureRingStyle ? (
        <div
          className={`w-full h-full aspect-square ${sizeClass} ${
            textureMeta?.id === 'tex_galaxy' ? 'nr-custom-sparkle' : ''
          }`}
          style={{
            ...textureRingStyle,
            padding: `${TEXTURE_PAD_PX[size]}px`,
          }}
        >
          <div className={`w-full h-full aspect-square overflow-hidden bg-neutral-900 ${innerRadius}`}>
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
                <User
                  className={
                    size === '2xl'
                      ? 'w-16 h-16'
                      : size === 'xl'
                        ? 'w-12 h-12'
                        : size === 'lg'
                          ? 'w-8 h-8'
                          : 'w-4 h-4'
                  }
                />
              </div>
            )}
          </div>
        </div>
      ) : (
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
              <User
                className={
                  size === '2xl'
                    ? 'w-16 h-16'
                    : size === 'xl'
                      ? 'w-12 h-12'
                      : size === 'lg'
                        ? 'w-8 h-8'
                        : 'w-4 h-4'
                }
              />
            </div>
          )}
        </div>
      )}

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
