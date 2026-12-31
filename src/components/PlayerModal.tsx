import React, { useState } from 'react';
import { Gift, Swords, Trophy, X } from 'lucide-react';
import {
  FRAME_CATALOG,
  SKIN_CATALOG,
  getDefaultFrameForPlayer,
  getNoomiFaceLevel,
  getRoleLabel,
  isSkinUnlockedForPlayer,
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
  onGiftFrame: (player: PlayerProfile, frameId: FrameId) => Promise<void>;
}

export const PlayerModal: React.FC<PlayerModalProps> = ({
  player,
  currentUser,
  onClose,
  onChallenge,
  onGiftFrame,
}) => {
  const [giftFrame, setGiftFrame] = useState<FrameId>('icicles');
  const [giftedMsg, setGiftedMsg] = useState('');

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
          <AvatarBox src={player.avatarUrl} alt={player.nickname} frame={frame} size="xl" />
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

        {currentUser && currentUser.uid !== player.uid && (
          <button
            type="button"
            onClick={() => {
              onChallenge(player);
              onClose();
            }}
            className="nr-btn-primary w-full py-2.5 px-4 rounded-lg text-sm font-semibold flex items-center justify-center gap-2"
          >
            <Swords className="w-4 h-4" />
            Вызвать на дуэль
          </button>
        )}

        {currentUser?.role === 'super_admin' && (
          <div className="pt-3 border-t border-white/10 space-y-2">
            <div className="text-xs text-neutral-300 font-medium">Подарок от главного админа</div>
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
                  setGiftedMsg('Рамка подарена!');
                }}
                className="px-3.5 py-2 rounded-lg border border-[var(--nr-border)] bg-[var(--nr-accent-soft)] text-xs font-semibold text-white flex items-center gap-1.5"
              >
                <Gift className="w-3.5 h-3.5" />
                Подарить
              </button>
            </div>
            {giftedMsg && <div className="text-xs text-emerald-300">{giftedMsg}</div>}
          </div>
        )}
      </div>
    </div>
  );
};
