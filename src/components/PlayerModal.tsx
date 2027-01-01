import React, { useState } from 'react';
import { Check, Coins, Flame, Gift, Layers, Palette, Shield, Sparkles, Swords, Trophy, X, Zap } from 'lucide-react';
import {
  FRAME_CATALOG,
  SKIN_CATALOG,
  TEXTURE_CATALOG,
  getActiveTextureForPlayer,
  getDefaultFrameForPlayer,
  getNoomiFaceLevel,
  getRoleLabel,
  isSkinUnlockedForPlayer,
  parseCustomFrame,
  type FrameId,
  type FrameMaterialTextureId,
  type PlayerProfile,
  type SkinId,
} from '../types/noomi';
import { AvatarBox } from './AvatarBox';
import { VerifiedBadge } from './VerifiedBadge';

interface PlayerModalProps {
  player: PlayerProfile | null;
  currentUser: PlayerProfile | null;
  onClose: () => void;
  onChallenge: (player: PlayerProfile) => void;
  onViewTricks: (player: PlayerProfile) => void;
  onGiftFrame: (player: PlayerProfile, frameId: FrameId) => Promise<void>;
  onGiftSkin: (player: PlayerProfile, skinId: SkinId) => Promise<void>;
  onGiftTexture: (player: PlayerProfile, textureId: Exclude<FrameMaterialTextureId, 'none'>) => Promise<void>;
  onRevokeTexture?: (player: PlayerProfile, textureId: Exclude<FrameMaterialTextureId, 'none'>) => Promise<void>;
  onAdjustTokens: (player: PlayerProfile, delta: number) => Promise<void>;
  onAdjustElo: (player: PlayerProfile, nextElo: number) => Promise<void>;
}

export const PlayerModal: React.FC<PlayerModalProps> = ({
  player,
  currentUser,
  onClose,
  onChallenge,
  onViewTricks,
  onGiftFrame,
  onGiftSkin,
  onGiftTexture,
  onRevokeTexture,
  onAdjustTokens,
  onAdjustElo,
}) => {
  const [giftMenuOpen, setGiftMenuOpen] = useState(false);
  const [giftTab, setGiftTab] = useState<'textures' | 'frames' | 'skins'>('textures');
  const [tokenAmount, setTokenAmount] = useState('100');
  const [eloInput, setEloInput] = useState('');
  const [busyGift, setBusyGift] = useState<string | null>(null);
  const [adminMsg, setAdminMsg] = useState('');

  if (!player) return null;

  const elo = getNoomiFaceLevel(player.elo);
  const frame = getDefaultFrameForPlayer(player);
  const texture = getActiveTextureForPlayer(player);
  const activeSkinMeta = SKIN_CATALOG.find((s) => s.id === player.activeSkin);
  const skinClass =
    player.activeSkin &&
    player.activeSkin !== 'default' &&
    activeSkinMeta &&
    isSkinUnlockedForPlayer(activeSkinMeta, player)
      ? `skin-${player.activeSkin}`
      : 'nr-panel-glow';

  const isSuper = currentUser?.role === 'super_admin';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
    >
      <div
        className={`${skinClass} rounded-2xl max-w-md w-full p-6 space-y-5 relative my-auto`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-neutral-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-4">
          <AvatarBox
            src={player.avatarUrl}
            alt={player.nickname}
            frame={frame}
            customFrame={parseCustomFrame(player.customFrameJson)}
            texture={texture}
            size="xl"
          />
          <div className="min-w-0 space-y-1">
            <h3 className="text-2xl font-display font-bold flex items-center gap-1.5 min-w-0">
              <span className="truncate">{player.nickname}</span>
              {player.role === 'super_admin' && (
                <VerifiedBadge color={player.verifiedColor || 'blue'} size="md" />
              )}
            </h3>
            <div className="text-xs text-neutral-300">
              {player.customTag ? `${player.customTag} · ` : ''}
              {getRoleLabel(player.role)}
            </div>
            <div className="text-xs font-mono-num text-amber-300">{player.tokens} NoomiTokens</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs border-y border-white/10 py-4">
          <div>
            <div className="text-neutral-400">Баллы</div>
            <div className="text-xl font-mono-num font-bold text-white mt-0.5">
              {player.points.toLocaleString('ru-RU')}
            </div>
          </div>
          <div>
            <div className="text-neutral-400">Хардест</div>
            <div className="text-sm font-semibold text-white mt-1 truncate">
              {player.hardestTrick || '—'}
            </div>
          </div>
          <div>
            <div className="text-neutral-400">NoomiFace Эло</div>
            <div className="text-sm font-semibold text-white mt-0.5 font-mono-num">
              Ур. {elo.level} · {elo.clampedElo}/120
            </div>
          </div>
          <div>
            <div className="text-neutral-400">Дуэли</div>
            <div className="text-sm font-semibold text-white mt-0.5 flex items-center gap-1 font-mono-num">
              <Trophy className="w-3.5 h-3.5 text-yellow-400" />
              {player.wins}W / {player.losses}L
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs px-3 py-2.5 rounded-xl bg-black/35 border border-white/10">
          <span className="text-neutral-300 font-medium">Медали недели</span>
          <span className="flex items-center gap-3 font-mono-num font-bold">
            <span className="text-yellow-300">🥇 {player.medalsGold || 0}</span>
            <span className="text-slate-200">🥈 {player.medalsSilver || 0}</span>
            <span className="text-amber-500">🥉 {player.medalsBronze || 0}</span>
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              onViewTricks(player);
              onClose();
            }}
            className="flex-1 py-2.5 px-4 rounded-lg border border-white/15 bg-black/40 text-xs font-semibold text-white hover:border-[var(--nr-accent-bright)] flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Flame className="w-4 h-4 text-[var(--nr-accent-bright)]" />
            Смотреть трюки
          </button>
          {currentUser && currentUser.uid !== player.uid && (
            <button
              type="button"
              onClick={() => {
                onChallenge(player);
                onClose();
              }}
              className="nr-btn-primary flex-1 py-2.5 px-4 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Swords className="w-4 h-4" />
              Вызвать на дуэль
            </button>
          )}
        </div>

        {isSuper && (
          <div className="pt-3 border-t border-white/10 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs text-neutral-300 font-semibold flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-[var(--nr-accent-bright)]" />
                Инструменты главного админа
              </div>
              <button
                type="button"
                onClick={() => {
                  setGiftMenuOpen((prev) => !prev);
                  setAdminMsg('');
                }}
                className="nr-btn-primary px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
              >
                <Gift className="w-3.5 h-3.5" />
                {giftMenuOpen ? 'Скрыть меню' : 'Выдать'}
              </button>
            </div>

            {giftMenuOpen && (
              <div className="rounded-xl border border-white/15 bg-black/55 p-3 space-y-3">
                <div className="flex gap-1 p-1 rounded-lg bg-black/50 border border-white/10">
                  <button
                    type="button"
                    onClick={() => setGiftTab('textures')}
                    className={`flex-1 py-1.5 px-2 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1 ${
                      giftTab === 'textures' ? 'bg-[var(--nr-accent)] text-white' : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    <Layers className="w-3 h-3" />
                    Текстуры
                  </button>
                  <button
                    type="button"
                    onClick={() => setGiftTab('frames')}
                    className={`flex-1 py-1.5 px-2 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1 ${
                      giftTab === 'frames' ? 'bg-[var(--nr-accent)] text-white' : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    <Sparkles className="w-3 h-3" />
                    Рамки
                  </button>
                  <button
                    type="button"
                    onClick={() => setGiftTab('skins')}
                    className={`flex-1 py-1.5 px-2 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1 ${
                      giftTab === 'skins' ? 'bg-[var(--nr-accent)] text-white' : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    <Palette className="w-3 h-3" />
                    Вкладки
                  </button>
                </div>

                <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                  {giftTab === 'textures' &&
                    TEXTURE_CATALOG.map((tex) => {
                      const alreadyHas =
                        player.role === 'super_admin' ||
                        Boolean(player.ownedTextures?.includes(tex.id));
                      return (
                        <div
                          key={tex.id}
                          className={`flex items-center justify-between gap-2 p-2 rounded-lg border ${
                            tex.secret
                              ? 'border-purple-400/50 bg-purple-950/30'
                              : 'border-white/10 bg-white/[0.03]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-8 h-8 rounded-md shrink-0 border border-white/20"
                              style={{
                                backgroundImage: `url(${tex.imageUrl})`,
                                backgroundSize: 'cover',
                                backgroundPosition: 'center',
                              }}
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-white truncate flex items-center gap-1.5">
                                {tex.name}
                                {tex.secret && (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/40 text-purple-100 uppercase">
                                    Секрет
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-neutral-400">
                                {alreadyHas ? 'Уже открыта' : tex.secret ? 'Скрыта у игроков' : `${tex.price} NT`}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {tex.secret && alreadyHas && player.role !== 'super_admin' && onRevokeTexture && (
                              <button
                                type="button"
                                disabled={busyGift === tex.id}
                                onClick={async () => {
                                  setBusyGift(tex.id);
                                  try {
                                    await onRevokeTexture(player, tex.id);
                                    setAdminMsg(`Доступ к «${tex.name}» отозван.`);
                                  } finally {
                                    setBusyGift(null);
                                  }
                                }}
                                className="px-2 py-1 rounded-md border border-red-400/40 text-[10px] text-red-200 hover:bg-red-500/20"
                              >
                                Забрать
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busyGift === tex.id}
                              onClick={async () => {
                                setBusyGift(tex.id);
                                try {
                                  await onGiftTexture(player, tex.id);
                                  setAdminMsg(`Подарена текстура «${tex.name}»! Пуш-уведомление отправлено.`);
                                } finally {
                                  setBusyGift(null);
                                }
                              }}
                              className="px-2.5 py-1 rounded-md bg-[var(--nr-accent)] text-[11px] font-semibold text-white flex items-center gap-1"
                            >
                              {alreadyHas ? <Check className="w-3 h-3" /> : <Gift className="w-3 h-3" />}
                              {alreadyHas ? 'Надеть' : 'Подарить'}
                            </button>
                          </div>
                        </div>
                      );
                    })}

                  {giftTab === 'frames' &&
                    FRAME_CATALOG.map((f) => {
                      const alreadyHas =
                        player.role === 'super_admin' || player.ownedFrames.includes(f.id);
                      return (
                        <div
                          key={f.id}
                          className="flex items-center justify-between gap-2 p-2 rounded-lg border border-white/10 bg-white/[0.03]"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <AvatarBox src={player.avatarUrl} alt={f.name} frame={f.id} size="xs" />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-white truncate">{f.name}</div>
                              <div className="text-[10px] text-neutral-400">
                                {alreadyHas ? 'Уже есть' : f.category === 'shop' ? `${f.price} NT` : f.requirement}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={busyGift === f.id}
                            onClick={async () => {
                              setBusyGift(f.id);
                              try {
                                await onGiftFrame(player, f.id);
                                setAdminMsg(`Подарена рамка «${f.name}»! Пуш-уведомление отправлено.`);
                              } finally {
                                setBusyGift(null);
                              }
                            }}
                            className="px-2.5 py-1 rounded-md bg-[var(--nr-accent)] text-[11px] font-semibold text-white shrink-0"
                          >
                            {alreadyHas ? 'Надеть' : 'Подарить'}
                          </button>
                        </div>
                      );
                    })}

                  {giftTab === 'skins' &&
                    SKIN_CATALOG.filter((s) => s.id !== 'default').map((s) => {
                      const alreadyHas = isSkinUnlockedForPlayer(s, player);
                      return (
                        <div
                          key={s.id}
                          className="flex items-center justify-between gap-2 p-2 rounded-lg border border-white/10 bg-white/[0.03]"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className={`w-8 h-8 rounded-md shrink-0 ${s.previewClass}`} />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-white truncate">{s.name}</div>
                              <div className="text-[10px] text-neutral-400">
                                {alreadyHas ? 'Уже открыта' : s.requiredPoints ? `${s.requiredPoints}+ очков` : `${s.price} NT`}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={busyGift === s.id}
                            onClick={async () => {
                              setBusyGift(s.id);
                              try {
                                await onGiftSkin(player, s.id);
                                setAdminMsg(`Подарена вкладка «${s.name}»! Пуш-уведомление отправлено.`);
                              } finally {
                                setBusyGift(null);
                              }
                            }}
                            className="px-2.5 py-1 rounded-md bg-[var(--nr-accent)] text-[11px] font-semibold text-white shrink-0"
                          >
                            {alreadyHas ? 'Надеть' : 'Подарить'}
                          </button>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* Give Tokens */}
            <div className="flex items-center gap-2">
              <Coins className="w-4 h-4 text-amber-300 shrink-0" />
              <input
                type="number"
                min={1}
                max={100000}
                value={tokenAmount}
                onChange={(e) => setTokenAmount(e.target.value)}
                placeholder="NT"
                className="w-24 px-2.5 py-1.5 rounded-lg bg-black/50 border border-white/15 text-xs font-mono-num text-white"
              />
              <button
                type="button"
                onClick={async () => {
                  const amt = Math.max(1, Math.floor(Number(tokenAmount) || 0));
                  await onAdjustTokens(player, amt);
                  setAdminMsg(`Выдано +${amt} NT игроку ${player.nickname}!`);
                }}
                className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/40 text-xs font-semibold text-amber-200 hover:bg-amber-500/30 whitespace-nowrap"
              >
                + Монеты
              </button>
              <button
                type="button"
                onClick={async () => {
                  const amt = Math.max(1, Math.floor(Number(tokenAmount) || 0));
                  await onAdjustTokens(player, -amt);
                  setAdminMsg(`Снято -${amt} NT у игрока ${player.nickname}.`);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-white/15 text-xs text-neutral-300 hover:text-white whitespace-nowrap"
              >
                −
              </button>
            </div>

            {/* Give Elo */}
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-sky-300 shrink-0" />
              <input
                type="number"
                min={0}
                max={120}
                value={eloInput}
                onChange={(e) => setEloInput(e.target.value)}
                placeholder={`Эло (${elo.clampedElo})`}
                className="w-24 px-2.5 py-1.5 rounded-lg bg-black/50 border border-white/15 text-xs font-mono-num text-white"
              />
              <button
                type="button"
                onClick={async () => {
                  const next = Math.max(0, Math.min(120, Math.floor(Number(eloInput || elo.clampedElo + 20))));
                  await onAdjustElo(player, next);
                  setAdminMsg(`Эло игрока ${player.nickname} установлено: ${next}/120.`);
                }}
                className="px-3 py-1.5 rounded-lg bg-sky-500/20 border border-sky-400/40 text-xs font-semibold text-sky-200 hover:bg-sky-500/30 whitespace-nowrap"
              >
                Задать Эло
              </button>
              <button
                type="button"
                onClick={async () => {
                  const next = Math.min(120, elo.clampedElo + 20);
                  await onAdjustElo(player, next);
                  setAdminMsg(`Выдано +20 эло (теперь ${next}/120).`);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-sky-400/30 text-xs text-sky-200 hover:bg-sky-500/20 whitespace-nowrap"
              >
                +20
              </button>
            </div>

            {adminMsg && <div className="text-xs text-emerald-300">{adminMsg}</div>}
          </div>
        )}
      </div>
    </div>
  );
};
