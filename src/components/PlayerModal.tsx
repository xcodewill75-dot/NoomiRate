import React, { useState } from 'react';
import { Coins, Flame, Gift, Swords, Trophy, X, Zap } from 'lucide-react';
import {
  FRAME_CATALOG,
  SKIN_CATALOG,
  getDefaultFrameForPlayer,
  getNoomiFaceLevel,
  getRoleLabel,
  isSkinUnlockedForPlayer,
  parseCustomFrame,
  type FrameId,
  type PlayerProfile,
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
  onAdjustTokens,
  onAdjustElo,
}) => {
  const [giftFrame, setGiftFrame] = useState<FrameId>('icicles');
  const [tokenAmount, setTokenAmount] = useState('100');
  const [eloInput, setEloInput] = useState('');
  const [adminMsg, setAdminMsg] = useState('');

  if (!player) return null;

  const elo = getNoomiFaceLevel(player.elo);
  const frame = getDefaultFrameForPlayer(player);
  const activeSkinMeta = SKIN_CATALOG.find((s) => s.id === player.activeSkin);
  const skinClass =
    player.activeSkin &&
    player.activeSkin !== 'default' &&
    activeSkinMeta &&
    isSkinUnlockedForPlayer(activeSkinMeta, player)
      ? `skin-${player.activeSkin}`
      : 'nr-panel-glow';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={`${skinClass} rounded-2xl max-w-md w-full p-6 space-y-5 relative`}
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

        {currentUser?.role === 'super_admin' && (
          <div className="pt-3 border-t border-white/10 space-y-3">
            <div className="text-xs text-neutral-300 font-semibold">Инструменты главного админа</div>

            {/* Gift frame */}
            <div className="flex gap-2">
              <select
                value={giftFrame}
                onChange={(e) => setGiftFrame(e.target.value as FrameId)}
                className="flex-1 px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
              >
                {FRAME_CATALOG.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={async () => {
                  await onGiftFrame(player, giftFrame);
                  setAdminMsg('Рамка подарена!');
                }}
                className="px-3.5 py-2 rounded-lg border border-[var(--nr-border)] bg-[var(--nr-accent-soft)] text-xs font-semibold text-white flex items-center gap-1.5 whitespace-nowrap"
              >
                <Gift className="w-3.5 h-3.5" />
                Подарить
              </button>
            </div>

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
