export type UserRole = 'super_admin' | 'admin' | 'junior_admin' | 'player';

export type ThemeId =
  | 'crimson'
  | 'emerald'
  | 'amber'
  | 'violet'
  | 'slate'
  | 'cobalt'
  | 'rainbow'
  | 'noomifroz'
  | 'newyear';

export type VerifiedBadgeColor =
  | 'blue'
  | 'rainbow'
  | 'red'
  | 'crimson'
  | 'gold'
  | 'orange'
  | 'emerald'
  | 'cyan'
  | 'ice'
  | 'purple'
  | 'pink'
  | 'lime'
  | 'white';

export type FrameId =
  | 'none'
  | 'bronze'
  | 'silver'
  | 'gold'
  | 'cyan_glow'
  | 'junior_red'
  | 'admin_red_glow'
  | 'super_rainbow'
  | 'ice'
  | 'icicles'
  | 'magma'
  | 'candy_frame'
  | 'crystal'
  | 'plasma'
  | 'obsidian_diamond'
  | 'custom';

export type FrameTextureId =
  | 'solid'
  | 'shiny'
  | 'glow'
  | 'ice_glow'
  | 'fire_shiny'
  | 'gradient'
  | 'rainbow'
  | 'metallic'
  | 'frost'
  | 'sparkle';

export type FrameBaseShape =
  | 'rounded'
  | 'square'
  | 'circle'
  | 'hexagon'
  | 'diamond';

export type FrameDecorType =
  | 'circle'
  | 'square'
  | 'triangle'
  | 'diamond'
  | 'star'
  | 'hexagon'
  | 'heart'
  | 'lightning'
  | 'crown'
  | 'ring'
  | 'emoji';

export type FrameDecorPosition =
  | 'top-left'
  | 'top'
  | 'top-right'
  | 'left'
  | 'right'
  | 'bottom-left'
  | 'bottom'
  | 'bottom-right';

export interface FrameDecorItem {
  id: string;
  type: FrameDecorType;
  position: FrameDecorPosition;
  x?: number; // -25..125 percent
  y?: number; // -25..125 percent
  rotation?: number; // 0..360 deg
  flipX?: boolean;
  flipY?: boolean;
  color: string;
  texture: FrameTextureId;
  emoji?: string;
  size: 'sm' | 'md' | 'lg';
}

export interface CustomFrameConfig {
  name: string;
  baseShape: FrameBaseShape;
  borderColor: string;
  secondaryColor: string;
  texture: FrameTextureId;
  thickness: number;
  items: FrameDecorItem[];
}

export interface MarketFrame {
  id: string;
  name: string;
  creatorUid: string;
  creatorName: string;
  creatorAvatar: string;
  price: number;
  frameJson: string;
  purchases: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WeeklyAward {
  id: string; // weekKey YYYY-MM-DD (Monday UTC)
  weekLabel: string;
  firstUid: string;
  firstName: string;
  firstPoints: number;
  secondUid: string;
  secondName: string;
  secondPoints: number;
  thirdUid: string;
  thirdName: string;
  thirdPoints: number;
  awardedByName: string;
  createdAt?: unknown;
}

export type SkinId =
  | 'default'
  | 'gold_tier'
  | 'candy'
  | 'lava'
  | 'nebula'
  | 'frost_skin'
  | 'royal_gold'
  | 'emerald_blade'
  | 'crimson_flux'
  | 'sakura';

export type FrameMaterialTextureId =
  | 'none'
  | 'tex_wood'
  | 'tex_grass'
  | 'tex_paper'
  | 'tex_water'
  | 'tex_ice'
  | 'tex_galaxy';

export interface PlayerProfile {
  uid: string;
  nickname: string;
  customTag: string;
  avatarUrl: string;
  points: number;
  tokens: number;
  hardestTrick: string;
  elo: number;
  role: UserRole;
  activeFrame: FrameId;
  activeSkin: SkinId;
  activeTexture?: FrameMaterialTextureId;
  ownedFrames: FrameId[];
  ownedSkins: SkinId[];
  ownedTextures?: FrameMaterialTextureId[];
  unlockedThemes: ThemeId[];
  activeTheme: ThemeId;
  verifiedColor?: VerifiedBadgeColor;
  customFrameJson?: string;
  medalsGold?: number;
  medalsSilver?: number;
  medalsBronze?: number;
  wins: number;
  losses: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TrickSubmission {
  id: string;
  ownerUid: string;
  ownerName: string;
  ownerAvatar: string;
  trickName: string;
  description: string;
  videoUrl: string;
  videoSource: 'url' | 'upload';
  status: 'pending' | 'approved' | 'rejected';
  pointsAwarded: number;
  tokensAwarded: number;
  reviewedByName: string;
  reviewNote: string;
  autoRatedByAi: boolean;
  aiConfidence: number;
  aiReason: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TrickTemplate {
  id: string;
  trickName: string;
  normalizedName: string;
  points: number;
  notes: string;
  createdByUid: string;
  createdByName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Duel {
  id: string;
  challengerUid: string;
  challengerName: string;
  challengerAvatar: string;
  opponentUid: string;
  opponentName: string;
  opponentAvatar: string;
  status: 'pending' | 'accepted' | 'declined' | 'ready' | 'completed';
  title: string;
  challengerVideoUrl: string;
  challengerVideoSource: 'url' | 'upload';
  opponentVideoUrl: string;
  opponentVideoSource: 'url' | 'upload';
  winnerUid: string;
  winnerName: string;
  pointsAwarded: number;
  eloAwarded: number;
  resolvedByName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface KeyRequest {
  id: string;
  requesterUid: string;
  requesterName: string;
  theme: 'rainbow';
  status: 'pending' | 'approved' | 'rejected';
  issuedKey: string;
  aiNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ThemeKey {
  id: string;
  keyCode: string;
  theme: 'rainbow';
  targetUid: string;
  targetName: string;
  used: boolean;
  usedByUid: string;
  aiNote: string;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminMail {
  id: string;
  senderUid: string;
  senderName: string;
  category: 'add' | 'remove' | 'review' | 'other';
  subject: string;
  message: string;
  status: 'open' | 'replied' | 'closed';
  adminReply: string;
  repliedByName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessage {
  id: string;
  senderUid: string;
  senderName: string;
  senderAvatar: string;
  senderTag: string;
  senderRole: UserRole;
  senderFrame: FrameId;
  senderElo: number;
  text: string;
  mediaUrl: string;
  mediaKind: 'none' | 'image' | 'video';
  replyToName: string;
  replyToText: string;
  createdAt?: unknown;
}

export interface AppNotification {
  id: string;
  targetUid: string; // uid or 'admins'
  title: string;
  body: string;
  kind: 'trick' | 'key' | 'duel' | 'gift' | 'mail' | 'ai' | 'medal';
  read: boolean;
  createdAt?: unknown;
}

// ==========================================
// Domain Rules & Exact Reward Formulas
// ==========================================

export const HEAD_ADMIN_EMAIL = 'xcodewill75@gmail.com';

export const DEFAULT_AVATARS = [
  '/src/assets/images/avatar_noomi_pro_1798675398860.jpg',
  '/src/assets/images/avatar_ice_rider_1798675400063.jpg',
];

export const HERO_BANNER_URL = '/src/assets/images/hero_arena_banner_1798675398479.jpg';
export const NOOMIFROZ_BG_URL = '/src/assets/images/noomifroz_backdrop_1798675398584.jpg';

export function calculateNoomiTokens(points: number): number {
  if (points >= 350) return 40;
  if (points >= 201) return 20;
  if (points >= 101) return 10;
  if (points >= 51) return 5;
  if (points >= 10) return 1;
  return 0;
}

export interface EloLevelInfo {
  level: 1 | 2 | 3;
  label: string;
  min: number;
  max: number;
  clampedElo: number;
  progressPct: number;
}

export function getNoomiFaceLevel(elo: number): EloLevelInfo {
  const clampedElo = Math.max(0, Math.min(120, Math.floor(elo)));
  if (clampedElo >= 81) {
    return {
      level: 3,
      label: '3 уровень NoomiFace',
      min: 81,
      max: 120,
      clampedElo,
      progressPct: Math.round(((clampedElo - 80) / 40) * 100),
    };
  }
  if (clampedElo >= 41) {
    return {
      level: 2,
      label: '2 уровень NoomiFace',
      min: 41,
      max: 80,
      clampedElo,
      progressPct: Math.round(((clampedElo - 40) / 40) * 100),
    };
  }
  return {
    level: 1,
    label: '1 уровень NoomiFace',
    min: 0,
    max: 40,
    clampedElo,
    progressPct: Math.round((clampedElo / 40) * 100),
  };
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case 'super_admin':
      return 'Главный админ';
    case 'admin':
      return 'Админ';
    case 'junior_admin':
      return 'Мл. админ';
    default:
      return 'Игрок';
  }
}

export function canReviewTricks(role: UserRole): boolean {
  return role === 'super_admin' || role === 'admin' || role === 'junior_admin';
}

export function canManageDuelsAndMail(role: UserRole): boolean {
  return role === 'super_admin' || role === 'admin';
}

export function getUnlockedScoreFrames(points: number): FrameId[] {
  const list: FrameId[] = [];
  if (points >= 1000) list.push('bronze');
  if (points >= 2500) list.push('silver');
  if (points >= 5000) list.push('gold');
  if (points >= 7500) list.push('cyan_glow');
  return list;
}

export function getRoleFrame(role: UserRole): FrameId | null {
  if (role === 'super_admin') return 'super_rainbow';
  if (role === 'admin') return 'admin_red_glow';
  if (role === 'junior_admin') return 'junior_red';
  return null;
}

export function isFrameUnlockedForPlayer(
  frameId: FrameId,
  player: Pick<PlayerProfile, 'role' | 'points' | 'ownedFrames'> | null,
): boolean {
  if (frameId === 'none' || frameId === 'custom') return true;
  if (!player) return false;
  if (player.role === 'super_admin') return true;
  const scoreFrames = getUnlockedScoreFrames(player.points);
  const roleFrame = getRoleFrame(player.role);
  return (
    player.ownedFrames.includes(frameId) ||
    scoreFrames.includes(frameId) ||
    roleFrame === frameId
  );
}

export function getDefaultFrameForPlayer(
  player: Pick<PlayerProfile, 'role' | 'points' | 'activeFrame' | 'ownedFrames'>,
): FrameId {
  if (player.activeFrame && player.activeFrame !== 'none') {
    if (isFrameUnlockedForPlayer(player.activeFrame, player)) {
      return player.activeFrame;
    }
  }
  const roleFrame = getRoleFrame(player.role);
  if (roleFrame) return roleFrame;
  if (player.points >= 7500) return 'cyan_glow';
  if (player.points >= 5000) return 'gold';
  if (player.points >= 2500) return 'silver';
  if (player.points >= 1000) return 'bronze';
  return 'none';
}

export const FRAME_TEXTURES: Array<{ id: FrameTextureId; label: string; description: string }> = [
  { id: 'solid', label: 'Обычный', description: 'Ровный матовый цвет' },
  { id: 'shiny', label: 'Блестящий', description: 'Глянцевый отблеск и перелив' },
  { id: 'glow', label: 'Светящийся', description: 'Яркое неоновое сияние' },
  { id: 'ice_glow', label: 'Светящийся лёд', description: 'Морозное голубое свечение' },
  { id: 'fire_shiny', label: 'Блестящий огонь', description: 'Горячий янтарно-алый блеск' },
  { id: 'gradient', label: 'Градиент', description: 'Плавный переход двух цветов' },
  { id: 'rainbow', label: 'Радужный', description: 'Живой перелив всех цветов' },
  { id: 'metallic', label: 'Металлик', description: 'Полированный металл с бликом' },
  { id: 'frost', label: 'Морозный иней', description: 'Хрустальный ледяной контур' },
  { id: 'sparkle', label: 'Искры', description: 'Мерцающий эффект глиттера' },
];

export const FRAME_BASE_SHAPES: Array<{ id: FrameBaseShape; label: string }> = [
  { id: 'rounded', label: 'Стандарт' },
  { id: 'square', label: 'Квадрат' },
  { id: 'circle', label: 'Круг' },
  { id: 'hexagon', label: 'Шестиугольник' },
  { id: 'diamond', label: 'Ромб' },
];

export const FRAME_DECOR_TYPES: Array<{ id: FrameDecorType; label: string }> = [
  { id: 'circle', label: 'Круг' },
  { id: 'square', label: 'Квадрат' },
  { id: 'triangle', label: 'Треугольник' },
  { id: 'diamond', label: 'Ромб' },
  { id: 'star', label: 'Звезда' },
  { id: 'hexagon', label: '6-угольник' },
  { id: 'heart', label: 'Сердце' },
  { id: 'lightning', label: 'Молния' },
  { id: 'crown', label: 'Корона' },
  { id: 'ring', label: 'Кольцо' },
  { id: 'emoji', label: 'Смайлик' },
];

export const FRAME_POSITIONS: Array<{ id: FrameDecorPosition; label: string }> = [
  { id: 'top-left', label: 'Лев. верх' },
  { id: 'top', label: 'Верх' },
  { id: 'top-right', label: 'Прав. верх' },
  { id: 'left', label: 'Лево' },
  { id: 'right', label: 'Право' },
  { id: 'bottom-left', label: 'Лев. низ' },
  { id: 'bottom', label: 'Низ' },
  { id: 'bottom-right', label: 'Прав. низ' },
];

export const DEFAULT_CUSTOM_FRAME: CustomFrameConfig = {
  name: 'Моя рамка',
  baseShape: 'rounded',
  borderColor: '#ffffff',
  secondaryColor: '#38bdf8',
  texture: 'solid',
  thickness: 3,
  items: [],
};

const VALID_TEXTURES = new Set<string>(FRAME_TEXTURES.map((t) => t.id));
const VALID_SHAPES = new Set<string>(FRAME_BASE_SHAPES.map((s) => s.id));
const VALID_DECOR_TYPES = new Set<string>(FRAME_DECOR_TYPES.map((d) => d.id));
const VALID_POSITIONS = new Set<string>(FRAME_POSITIONS.map((p) => p.id));
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function safeHex(val: unknown, fallback: string): string {
  return typeof val === 'string' && HEX_COLOR_RE.test(val) ? val : fallback;
}

export const POSITION_PRESET_COORDS: Record<FrameDecorPosition, { x: number; y: number }> = {
  'top-left': { x: 4, y: 4 },
  top: { x: 50, y: 0 },
  'top-right': { x: 96, y: 4 },
  left: { x: 0, y: 50 },
  right: { x: 100, y: 50 },
  'bottom-left': { x: 4, y: 96 },
  bottom: { x: 50, y: 100 },
  'bottom-right': { x: 96, y: 96 },
};

export function getDecorCoords(item: Pick<FrameDecorItem, 'position' | 'x' | 'y'>): { x: number; y: number } {
  if (typeof item.x === 'number' && Number.isFinite(item.x) && typeof item.y === 'number' && Number.isFinite(item.y)) {
    return {
      x: Math.max(-25, Math.min(125, item.x)),
      y: Math.max(-25, Math.min(125, item.y)),
    };
  }
  return POSITION_PRESET_COORDS[item.position] || { x: 96, y: 4 };
}

export function getWeekStartUtc(date: Date = new Date()): Date {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay() || 7; // Monday = 1 .. Sunday = 7
  d.setUTCDate(d.getUTCDate() - (day - 1));
  return d;
}

export function formatWeekKey(monday: Date): string {
  const y = monday.getUTCFullYear();
  const m = String(monday.getUTCMonth() + 1).padStart(2, '0');
  const d = String(monday.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatWeekLabel(monday: Date): string {
  const sunday = new Date(monday.getTime());
  sunday.setUTCDate(sunday.getUTCDate() + 6);
  const fmt = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  return `${fmt.format(monday)} – ${fmt.format(sunday)}`;
}

export function getCurrentWeekInfo(now: Date = new Date()): {
  weekKey: string;
  weekLabel: string;
  prevWeekKey: string;
  prevWeekLabel: string;
  daysUntilNext: number;
} {
  const currentMonday = getWeekStartUtc(now);
  const prevMonday = new Date(currentMonday.getTime());
  prevMonday.setUTCDate(prevMonday.getUTCDate() - 7);
  const nextMonday = new Date(currentMonday.getTime());
  nextMonday.setUTCDate(nextMonday.getUTCDate() + 7);
  const msLeft = Math.max(0, nextMonday.getTime() - now.getTime());
  const daysUntilNext = Math.ceil(msLeft / (1000 * 60 * 60 * 24));
  return {
    weekKey: formatWeekKey(currentMonday),
    weekLabel: formatWeekLabel(currentMonday),
    prevWeekKey: formatWeekKey(prevMonday),
    prevWeekLabel: formatWeekLabel(prevMonday),
    daysUntilNext,
  };
}

export function parseCustomFrame(json?: string | null): CustomFrameConfig | null {
  if (!json || typeof json !== 'string') return null;
  try {
    const raw = JSON.parse(json) as Partial<CustomFrameConfig>;
    if (!raw || typeof raw !== 'object') return null;
    const rawItems: unknown[] = Array.isArray(raw.items) ? raw.items.slice(0, 8) : [];
    const items: FrameDecorItem[] = rawItems
      .filter((it): it is Partial<FrameDecorItem> => Boolean(it) && typeof it === 'object')
      .map((it, idx) => {
        const position = VALID_POSITIONS.has(String(it.position))
          ? (it.position as FrameDecorPosition)
          : 'top-right';
        const coords = getDecorCoords({ position, x: it.x, y: it.y });
        return {
          id: typeof it.id === 'string' && it.id.length <= 24 ? it.id : `d${idx}`,
          type: VALID_DECOR_TYPES.has(String(it.type)) ? (it.type as FrameDecorType) : 'star',
          position,
          x: Math.round(coords.x),
          y: Math.round(coords.y),
          rotation:
            typeof it.rotation === 'number' && Number.isFinite(it.rotation)
              ? ((Math.round(it.rotation) % 360) + 360) % 360
              : 0,
          flipX: Boolean(it.flipX),
          flipY: Boolean(it.flipY),
          color: safeHex(it.color, '#facc15'),
          texture: VALID_TEXTURES.has(String(it.texture)) ? (it.texture as FrameTextureId) : 'solid',
          emoji: typeof it.emoji === 'string' ? Array.from(it.emoji).slice(0, 2).join('') : '🔥',
          size: it.size === 'sm' || it.size === 'lg' ? it.size : 'md',
        };
      });

    return {
      name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 32) : 'Моя рамка',
      baseShape: VALID_SHAPES.has(String(raw.baseShape))
        ? (raw.baseShape as FrameBaseShape)
        : 'rounded',
      borderColor: safeHex(raw.borderColor, '#ffffff'),
      secondaryColor: safeHex(raw.secondaryColor, '#38bdf8'),
      texture: VALID_TEXTURES.has(String(raw.texture)) ? (raw.texture as FrameTextureId) : 'solid',
      thickness:
        typeof raw.thickness === 'number' && Number.isFinite(raw.thickness)
          ? Math.max(2, Math.min(6, Math.round(raw.thickness)))
          : 3,
      items,
    };
  } catch {
    return null;
  }
}

export function serializeCustomFrame(cfg: CustomFrameConfig): string {
  const clean: CustomFrameConfig = {
    name: (cfg.name || 'Моя рамка').trim().slice(0, 32),
    baseShape: VALID_SHAPES.has(cfg.baseShape) ? cfg.baseShape : 'rounded',
    borderColor: safeHex(cfg.borderColor, '#ffffff'),
    secondaryColor: safeHex(cfg.secondaryColor, '#38bdf8'),
    texture: VALID_TEXTURES.has(cfg.texture) ? cfg.texture : 'solid',
    thickness: Math.max(2, Math.min(6, Math.round(cfg.thickness || 3))),
    items: (cfg.items || []).slice(0, 8).map((it, idx) => {
      const position = VALID_POSITIONS.has(it.position) ? it.position : 'top-right';
      const coords = getDecorCoords({ position, x: it.x, y: it.y });
      return {
        id: (it.id || `d${idx}`).slice(0, 24),
        type: VALID_DECOR_TYPES.has(it.type) ? it.type : 'star',
        position,
        x: Math.round(coords.x),
        y: Math.round(coords.y),
        rotation: ((Math.round(it.rotation || 0) % 360) + 360) % 360,
        ...(it.flipX ? { flipX: true } : {}),
        ...(it.flipY ? { flipY: true } : {}),
        color: safeHex(it.color, '#facc15'),
        texture: VALID_TEXTURES.has(it.texture) ? it.texture : 'solid',
        ...(it.type === 'emoji' ? { emoji: Array.from(it.emoji || '🔥').slice(0, 2).join('') } : {}),
        size: it.size === 'sm' || it.size === 'lg' ? it.size : 'md',
      };
    }),
  };
  return JSON.stringify(clean).slice(0, 3000);
}

export function normalizeTrickName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

export interface FrameCatalogItem {
  id: FrameId;
  name: string;
  description: string;
  price: number;
  category: 'score' | 'role' | 'shop';
  requirement?: string;
}

export const FRAME_CATALOG: FrameCatalogItem[] = [
  { id: 'bronze', name: 'Бронзовая', description: 'Выдаётся за 1 000+ баллов', price: 0, category: 'score', requirement: '1 000+ баллов' },
  { id: 'silver', name: 'Серебряная', description: 'Выдаётся за 2 500+ баллов', price: 0, category: 'score', requirement: '2 500+ баллов' },
  { id: 'gold', name: 'Золотая', description: 'Выдаётся за 5 000+ баллов', price: 0, category: 'score', requirement: '5 000+ баллов' },
  { id: 'cyan_glow', name: 'Голубое сияние', description: 'Светящаяся голубая рамка за 7 500+ баллов', price: 0, category: 'score', requirement: '7 500+ баллов' },
  { id: 'junior_red', name: 'Красная (Мл. админ)', description: 'Знак младшего администратора', price: 0, category: 'role', requirement: 'Младший админ' },
  { id: 'admin_red_glow', name: 'Красное сияние (Админ)', description: 'Светящаяся красная рамка админа', price: 0, category: 'role', requirement: 'Админ' },
  { id: 'super_rainbow', name: 'Радужная (Гл. админ)', description: 'Переливающаяся рамка главного админа', price: 0, category: 'role', requirement: 'Главный админ' },
  { id: 'ice', name: 'Ледяная рамка', description: 'Лимитированный ледниковый контур с морозным блеском', price: 35, category: 'shop' },
  { id: 'icicles', name: 'Сосульки и лёд', description: 'Лимитированная рамка с ледяными сосульками по краям', price: 65, category: 'shop' },
  { id: 'magma', name: 'Адское пламя', description: 'Огненно-лавовая окантовка с угольным жаром', price: 50, category: 'shop' },
  { id: 'candy_frame', name: 'Конфетный вихрь', description: 'Яркая карамельная рамка с глянцевым отблеском', price: 40, category: 'shop' },
  { id: 'crystal', name: 'Хрустальное сияние', description: 'Гранёная алмазная рамка с холодным свечением', price: 55, category: 'shop' },
  { id: 'plasma', name: 'Неоновая плазма', description: 'Живой электрический ореол вокруг аватара', price: 75, category: 'shop' },
  { id: 'obsidian_diamond', name: 'Тёмный алмаз', description: 'Редкая чёрно-белая оправа с острым блеском', price: 95, category: 'shop' },
];

export interface FrameMaterialCatalogItem {
  id: Exclude<FrameMaterialTextureId, 'none'>;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  secret?: boolean;
}

export const TEXTURE_CATALOG: FrameMaterialCatalogItem[] = [
  {
    id: 'tex_wood',
    name: 'Дерево',
    description: 'Натуральная текстура тёмного дерева на контур рамки',
    price: 20,
    imageUrl: '/assets/aistudio/IMG_2182_3460e534.jpeg',
  },
  {
    id: 'tex_grass',
    name: 'Трава',
    description: 'Сочная изумрудная трава для твоей рамки аватара',
    price: 30,
    imageUrl: '/assets/aistudio/IMG_2183_6532019e.jpeg',
  },
  {
    id: 'tex_paper',
    name: 'Бумага',
    description: 'Стильная фактура мятой белой бумаги',
    price: 35,
    imageUrl: '/assets/aistudio/IMG_2184_cf04841c.jpeg',
  },
  {
    id: 'tex_water',
    name: 'Вода',
    description: 'Чистая морская рябь с глубоким синим оттенком',
    price: 45,
    imageUrl: '/assets/aistudio/IMG_2181_9cf80f04.jpeg',
  },
  {
    id: 'tex_ice',
    name: 'Лёд',
    description: 'Царапанный морозный лёд и арктический холод',
    price: 75,
    imageUrl: '/assets/aistudio/IMG_2180_37eac2e2.jpeg',
  },
  {
    id: 'tex_galaxy',
    name: 'Галактика',
    description: 'Секретная космическая текстура главного админа — можно получить только в подарок',
    price: 0,
    imageUrl: '/assets/aistudio/IMG_2179_756bf317.jpeg',
    secret: true,
  },
];

export function isTextureUnlockedForPlayer(
  textureId: FrameMaterialTextureId,
  player: Pick<PlayerProfile, 'role' | 'ownedTextures'> | null,
): boolean {
  if (!textureId || textureId === 'none') return true;
  if (!player) return false;
  if (player.role === 'super_admin') return true;
  return Boolean(player.ownedTextures?.includes(textureId));
}

export function isTextureVisibleToPlayer(
  item: FrameMaterialCatalogItem,
  player: Pick<PlayerProfile, 'role' | 'ownedTextures'> | null,
): boolean {
  if (!item.secret) return true;
  if (!player) return false;
  if (player.role === 'super_admin') return true;
  return Boolean(player.ownedTextures?.includes(item.id));
}

export function getActiveTextureForPlayer(
  player: Pick<PlayerProfile, 'role' | 'activeTexture' | 'ownedTextures'> | null | undefined,
): FrameMaterialTextureId {
  if (!player || !player.activeTexture || player.activeTexture === 'none') return 'none';
  if (isTextureUnlockedForPlayer(player.activeTexture, player)) {
    return player.activeTexture;
  }
  return 'none';
}

export function getTextureMeta(
  textureId?: FrameMaterialTextureId | null,
): FrameMaterialCatalogItem | null {
  if (!textureId || textureId === 'none') return null;
  return TEXTURE_CATALOG.find((t) => t.id === textureId) || null;
}

export interface SkinCatalogItem {
  id: SkinId;
  name: string;
  description: string;
  price: number;
  previewClass: string;
  requiredPoints?: number;
  superAdminInstant?: boolean;
}

export function isSkinUnlockedForPlayer(
  skin: SkinCatalogItem,
  player: Pick<PlayerProfile, 'role' | 'points' | 'ownedSkins'> | null,
): boolean {
  if (skin.id === 'default') return true;
  if (!player) return false;
  if (player.role === 'super_admin') return true;
  if (skin.requiredPoints && player.points >= skin.requiredPoints) return true;
  return player.ownedSkins.includes(skin.id);
}

export function isNewYearThemeAvailable(now: Date = new Date()): boolean {
  const month = now.getMonth(); // 0 = Jan, 11 = Dec
  const day = now.getDate();
  // Available through January 31 (and every December holiday season)
  if (month === 0 && day <= 31) return true;
  if (month === 11) return true;
  return false;
}

export interface VerifiedColorOption {
  id: VerifiedBadgeColor;
  label: string;
  swatch: string;
}

export const VERIFIED_BADGE_COLORS: VerifiedColorOption[] = [
  { id: 'blue', label: 'Синяя', swatch: '#38bdf8' },
  { id: 'rainbow', label: 'Радужная', swatch: 'linear-gradient(120deg,#ff3b30,#ff9500,#ffd60a,#30d158,#38bdf8,#a855f7)' },
  { id: 'red', label: 'Красная', swatch: '#ef4444' },
  { id: 'crimson', label: 'Алая', swatch: '#e11d48' },
  { id: 'gold', label: 'Золотая', swatch: '#facc15' },
  { id: 'orange', label: 'Оранжевая', swatch: '#fb923c' },
  { id: 'emerald', label: 'Изумрудная', swatch: '#10b981' },
  { id: 'cyan', label: 'Бирюзовая', swatch: '#22d3ee' },
  { id: 'ice', label: 'Ледяная', swatch: '#bae6fd' },
  { id: 'purple', label: 'Фиолетовая', swatch: '#a855f7' },
  { id: 'pink', label: 'Розовая', swatch: '#f472b6' },
  { id: 'lime', label: 'Лайм', swatch: '#84cc16' },
  { id: 'white', label: 'Белая', swatch: '#f8fafc' },
];

export const SKIN_CATALOG: SkinCatalogItem[] = [
  {
    id: 'default',
    name: 'Стандарт (Металл)',
    description: 'Бронза, серебро и золото на подиуме и графит в списке',
    price: 0,
    previewClass: 'skin-default-preview',
  },
  {
    id: 'gold_tier',
    name: 'Золотая вкладка',
    description: 'Сияющая золотая вкладка твоего места. Гл. админу — сразу, игрокам — за 5 000+ очков',
    price: 0,
    requiredPoints: 5000,
    superAdminInstant: true,
    previewClass: 'skin-gold_tier',
  },
  {
    id: 'candy',
    name: 'Конфетная',
    description: 'Яркий розово-мятный карамельный фон вместо стандартной вкладки',
    price: 25,
    previewClass: 'skin-candy',
  },
  {
    id: 'lava',
    name: 'Лава',
    description: 'Раскалённая магма и чёрный базальт',
    price: 35,
    previewClass: 'skin-lava',
  },
  {
    id: 'frost_skin',
    name: 'Ледяной кристалл',
    description: 'Морозное стекло и северное свечение',
    price: 40,
    previewClass: 'skin-frost_skin',
  },
  {
    id: 'nebula',
    name: 'Галактика',
    description: 'Глубокий космос с переливами звёздной туманности',
    price: 45,
    previewClass: 'skin-nebula',
  },
  {
    id: 'royal_gold',
    name: 'Королевское золото',
    description: 'Матовый обсидиан с жидким золотым отливом',
    price: 60,
    previewClass: 'skin-royal_gold',
  },
  {
    id: 'emerald_blade',
    name: 'Изумрудный клинок',
    description: 'Тёмный нефрит и острое изумрудное сияние',
    price: 30,
    previewClass: 'skin-emerald_blade',
  },
  {
    id: 'crimson_flux',
    name: 'Алый шторм',
    description: 'Усиленный рубиновый градиент с сияющим отливом',
    price: 35,
    previewClass: 'skin-crimson_flux',
  },
  {
    id: 'sakura',
    name: 'Ночная сакура',
    description: 'Сумеречный графит и лепестковые оттенки',
    price: 45,
    previewClass: 'skin-sakura',
  },
];

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  swatch: string;
  description: string;
  lockedByKey?: boolean;
  special?: boolean;
}

export const REGULAR_THEMES: ThemeMeta[] = [
  { id: 'crimson', name: 'Красный обсидиан', swatch: '#dc2626', description: 'Классическая чёрно-красная тема с сиянием' },
  {
    id: 'newyear',
    name: 'Новогодняя (до 31 января)',
    swatch: 'linear-gradient(135deg,#0f3d2e 0%,#dc2626 55%,#facc15 100%)',
    description: 'Бесплатная праздничная тема: ёлка, рубиновые огни, золотые искры и снег',
  },
  { id: 'emerald', name: 'Изумрудная тень', swatch: '#10b981', description: 'Тёмный графит и нефритовое свечение' },
  { id: 'amber', name: 'Янтарный закат', swatch: '#f59e0b', description: 'Угольная база и тёплый золотой акцент' },
  { id: 'violet', name: 'Фиолетовая ночь', swatch: '#a855f7', description: 'Глубокий чёрный и аметистовое сияние' },
  { id: 'cobalt', name: 'Кобальт', swatch: '#3b82f6', description: 'Холодный сланец и электрический синий' },
  { id: 'slate', name: 'Графитовая сталь', swatch: '#94a3b8', description: 'Строгий монохром без лишних красок' },
  {
    id: 'rainbow',
    name: 'Радужная',
    swatch: 'linear-gradient(90deg,#ff3b30,#ff9500,#ffcc00,#34c759,#007aff,#af52de)',
    description: 'Переливающиеся цвета по всему сайту (нужен одноразовый ИИ-ключ)',
    lockedByKey: true,
  },
];

export const NOOMIFROZ_THEME: ThemeMeta = {
  id: 'noomifroz',
  name: 'NoomiFroz',
  swatch: '#7dd3fc',
  description: 'Снежная тема во льду с падающими снежинками',
  special: true,
};
