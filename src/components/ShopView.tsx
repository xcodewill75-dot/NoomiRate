import React, { useState } from 'react';
import { Check, Coins, Lock, ShoppingBag, Sparkles } from 'lucide-react';
import {
  FRAME_CATALOG,
  SKIN_CATALOG,
  isFrameUnlockedForPlayer,
  isSkinUnlockedForPlayer,
  parseCustomFrame,
  type FrameId,
  type PlayerProfile,
  type SkinId,
} from '../types/noomi';
import { AvatarBox } from './AvatarBox';

interface ShopViewProps {
  currentUser: PlayerProfile | null;
  onBuyFrame: (frameId: FrameId, price: number) => Promise<void>;
  onEquipFrame: (frameId: FrameId) => Promise<void>;
  onBuySkin: (skinId: SkinId, price: number) => Promise<void>;
  onEquipSkin: (skinId: SkinId) => Promise<void>;
  onOpenFrameCreator?: () => void;
  onSignInPrompt: () => void;
}

export const ShopView: React.FC<ShopViewProps> = ({
  currentUser,
  onBuyFrame,
  onEquipFrame,
  onBuySkin,
  onEquipSkin,
  onOpenFrameCreator,
  onSignInPrompt,
}) => {
  const [section, setSection] = useState<'skins' | 'frames'>('skins');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const tokens = currentUser?.tokens ?? 0;
  const isSuper = currentUser?.role === 'super_admin';
  const myCustomFrame = parseCustomFrame(currentUser?.customFrameJson);

  const isFrameOwned = (frameId: FrameId): boolean => {
    return isFrameUnlockedForPlayer(frameId, currentUser);
  };

  const handleFrameAction = async (frameId: FrameId, price: number, owned: boolean) => {
    if (!currentUser) {
      onSignInPrompt();
      return;
    }
    setBusyId(frameId);
    setMsg(null);
    try {
      if (owned) {
        await onEquipFrame(frameId);
        setMsg({ type: 'ok', text: 'Рамка надета на ваш профиль!' });
      } else {
        await onBuyFrame(frameId, price);
        setMsg({ type: 'ok', text: 'Рамка куплена и активирована!' });
      }
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Ошибка покупки.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleSkinAction = async (skinId: SkinId, price: number, owned: boolean) => {
    if (!currentUser) {
      onSignInPrompt();
      return;
    }
    setBusyId(skinId);
    setMsg(null);
    try {
      if (owned) {
        await onEquipSkin(skinId);
        setMsg({ type: 'ok', text: 'Скин карточки профиля активирован!' });
      } else {
        await onBuySkin(skinId, price);
        setMsg({ type: 'ok', text: 'Скин куплен и установлен на вашу вкладку в тир-листе!' });
      }
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Ошибка покупки.' });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header & Balance */}
      <div className="nr-panel-glow rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-display font-bold flex items-center gap-2">
            <ShoppingBag className="w-6 h-6 text-[var(--nr-accent-bright)]" />
            Магазин NoomiTokens
          </h2>
          <p className="text-xs text-[var(--nr-text-muted)]">
            Меняй цвет своей вкладки на подиуме и открывай лимитированные ледяные и сияющие рамки.
          </p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black/45 border border-amber-400/35 shrink-0">
          <Coins className="w-5 h-5 text-amber-300" />
          <div>
            <div className="text-[11px] text-neutral-400 leading-none">Баланс</div>
            <div className="text-lg font-mono-num font-bold text-amber-300 leading-tight">
              {tokens} NT
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--nr-surface)] border border-white/10 w-fit">
        <button
          type="button"
          onClick={() => setSection('skins')}
          className={`px-4 py-2 rounded-md text-xs font-semibold whitespace-nowrap ${
            section === 'skins' ? 'bg-[var(--nr-accent)] text-white' : 'text-neutral-400 hover:text-white'
          }`}
        >
          Скины вкладок ({SKIN_CATALOG.length})
        </button>
        <button
          type="button"
          onClick={() => setSection('frames')}
          className={`px-4 py-2 rounded-md text-xs font-semibold whitespace-nowrap ${
            section === 'frames' ? 'bg-[var(--nr-accent)] text-white' : 'text-neutral-400 hover:text-white'
          }`}
        >
          Рамки аватара ({FRAME_CATALOG.length})
        </button>
      </div>

      {msg && (
        <div
          className={`rounded-lg px-4 py-2.5 text-xs border ${
            msg.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
              : 'border-red-500/40 bg-red-950/40 text-red-200'
          }`}
        >
          {msg.text}
        </div>
      )}

      {section === 'skins' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {SKIN_CATALOG.map((skin) => {
            const owned = isSkinUnlockedForPlayer(skin, currentUser);
            const active = (currentUser?.activeSkin || 'default') === skin.id;
            const isPointsGated = Boolean(skin.requiredPoints);
            const canAfford = !isPointsGated && tokens >= skin.price;

            const priceLabel = isSuper
              ? 'Открыто (Гл. админ)'
              : isPointsGated
                ? `${skin.requiredPoints?.toLocaleString('ru-RU')}+ очков`
                : skin.price === 0
                  ? 'Бесплатно'
                  : `${skin.price} NT`;

            return (
              <div key={skin.id} className="nr-panel rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className={`h-28 rounded-xl p-4 flex items-end justify-between ${skin.previewClass}`}>
                    <div className="text-sm font-display font-bold text-white drop-shadow">
                      {currentUser?.nickname || 'Игрок'}
                    </div>
                    <div className="text-xs font-mono-num text-white/90">
                      #1
                    </div>
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-base">{skin.name}</h3>
                    <p className="text-xs text-[var(--nr-text-muted)] mt-1">{skin.description}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/10">
                  <span className="text-xs font-mono-num text-amber-300 font-semibold">
                    {priceLabel}
                  </span>
                  {owned ? (
                    <button
                      type="button"
                      disabled={busyId === skin.id || active}
                      onClick={() => handleSkinAction(skin.id, 0, true)}
                      className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60 ${
                        active
                          ? 'bg-emerald-600/30 border border-emerald-500/50 text-emerald-200'
                          : 'border border-white/15 bg-black/40 text-white hover:border-[var(--nr-accent-bright)]'
                      }`}
                    >
                      {active ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Надето
                        </>
                      ) : (
                        'Выбрать'
                      )}
                    </button>
                  ) : isPointsGated ? (
                    <span className="text-xs text-neutral-400 flex items-center gap-1 whitespace-nowrap font-mono-num">
                      <Lock className="w-3.5 h-3.5" />
                      {currentUser ? `${currentUser.points.toLocaleString('ru-RU')} / ${skin.requiredPoints?.toLocaleString('ru-RU')}` : 'Закрыто'}
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === skin.id || (!canAfford && Boolean(currentUser))}
                      onClick={() => handleSkinAction(skin.id, skin.price, false)}
                      className="nr-btn-primary px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
                    >
                      Купить
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Player's Custom Created Frame Card */}
          <div className="nr-panel-glow rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center gap-4">
              <AvatarBox
                src={currentUser?.avatarUrl}
                alt="Моя рамка"
                frame="custom"
                customFrame={myCustomFrame || {
                  name: 'Своя рамка',
                  baseShape: 'rounded',
                  borderColor: '#f97316',
                  secondaryColor: '#38bdf8',
                  texture: 'shiny',
                  thickness: 3,
                  items: [],
                }}
                size="lg"
              />
              <div className="min-w-0 space-y-1">
                <div className="text-[11px] text-[var(--nr-accent-bright)] font-medium">
                  Своя рамка
                </div>
                <h3 className="font-display font-bold text-base truncate">
                  {myCustomFrame?.name || 'Создай свою рамку'}
                </h3>
                <p className="text-xs text-[var(--nr-text-muted)]">
                  Выбирай фигуры, смайлики, цвета и текстуры в редакторе
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/10">
              {myCustomFrame && currentUser ? (
                <button
                  type="button"
                  disabled={currentUser.activeFrame === 'custom' || busyId === 'custom'}
                  onClick={() => handleFrameAction('custom', 0, true)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap ${
                    currentUser.activeFrame === 'custom'
                      ? 'bg-emerald-600/30 border border-emerald-500/50 text-emerald-200'
                      : 'border border-white/15 bg-black/40 text-white hover:border-[var(--nr-accent-bright)]'
                  }`}
                >
                  {currentUser.activeFrame === 'custom' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Надето
                    </>
                  ) : (
                    'Надеть'
                  )}
                </button>
              ) : (
                <span className="text-xs text-emerald-300 font-medium">Бесплатно</span>
              )}
              {onOpenFrameCreator && (
                <button
                  type="button"
                  onClick={onOpenFrameCreator}
                  className="nr-btn-primary px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap"
                >
                  Открыть редактор
                </button>
              )}
            </div>
          </div>

          {FRAME_CATALOG.map((frame) => {
            const owned = isFrameOwned(frame.id);
            const active = currentUser?.activeFrame === frame.id;
            const isShop = frame.category === 'shop';
            const canAfford = tokens >= frame.price;

            return (
              <div key={frame.id} className="nr-panel rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div className="flex items-center gap-4">
                  <AvatarBox
                    src={currentUser?.avatarUrl}
                    alt={frame.name}
                    frame={frame.id}
                    size="lg"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="text-[11px] text-[var(--nr-accent-bright)] font-medium">
                      {frame.category === 'shop'
                        ? 'Лимитированная'
                        : frame.category === 'role'
                          ? 'За роль'
                          : 'За баллы'}
                    </div>
                    <h3 className="font-display font-bold text-base truncate">{frame.name}</h3>
                    <p className="text-xs text-[var(--nr-text-muted)]">{frame.description}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/10">
                  <span className="text-xs font-mono-num text-amber-300 font-semibold">
                    {isSuper ? 'Открыто (Гл. админ)' : isShop ? `${frame.price} NT` : frame.requirement}
                  </span>
                  {owned ? (
                    <button
                      type="button"
                      disabled={active || busyId === frame.id}
                      onClick={() => handleFrameAction(frame.id, 0, true)}
                      className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap ${
                        active
                          ? 'bg-emerald-600/30 border border-emerald-500/50 text-emerald-200'
                          : 'border border-white/15 bg-black/40 text-white hover:border-[var(--nr-accent-bright)]'
                      }`}
                    >
                      {active ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Надето
                        </>
                      ) : (
                        'Надеть'
                      )}
                    </button>
                  ) : isShop ? (
                    <button
                      type="button"
                      disabled={busyId === frame.id || (!canAfford && Boolean(currentUser))}
                      onClick={() => handleFrameAction(frame.id, frame.price, false)}
                      className="nr-btn-primary px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Купить
                    </button>
                  ) : (
                    <span className="text-xs text-neutral-500 flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" />
                      Закрыто
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
