import React, { useState } from 'react';
import { Check, Coins, Layers, Lock, ShoppingBag, Sparkles, Store, Trash2 } from 'lucide-react';
import {
  FRAME_CATALOG,
  SKIN_CATALOG,
  TEXTURE_CATALOG,
  getActiveTextureForPlayer,
  isFrameUnlockedForPlayer,
  isSkinUnlockedForPlayer,
  isTextureUnlockedForPlayer,
  isTextureVisibleToPlayer,
  parseCustomFrame,
  type FrameId,
  type FrameMaterialTextureId,
  type MarketFrame,
  type PlayerProfile,
  type SkinId,
} from '../types/noomi';
import { AvatarBox } from './AvatarBox';

interface ShopViewProps {
  currentUser: PlayerProfile | null;
  marketFrames: MarketFrame[];
  onBuyFrame: (frameId: FrameId, price: number) => Promise<void>;
  onEquipFrame: (frameId: FrameId) => Promise<void>;
  onBuySkin: (skinId: SkinId, price: number) => Promise<void>;
  onEquipSkin: (skinId: SkinId) => Promise<void>;
  onBuyTexture: (textureId: Exclude<FrameMaterialTextureId, 'none'>, price: number) => Promise<void>;
  onEquipTexture: (textureId: FrameMaterialTextureId) => Promise<void>;
  onBuyMarketFrame: (item: MarketFrame) => Promise<void>;
  onEquipMarketFrame: (item: MarketFrame) => Promise<void>;
  onDeleteMarketFrame: (item: MarketFrame) => Promise<void>;
  onOpenFrameCreator?: () => void;
  onSignInPrompt: () => void;
}

export const ShopView: React.FC<ShopViewProps> = ({
  currentUser,
  marketFrames,
  onBuyFrame,
  onEquipFrame,
  onBuySkin,
  onEquipSkin,
  onBuyTexture,
  onEquipTexture,
  onBuyMarketFrame,
  onEquipMarketFrame,
  onDeleteMarketFrame,
  onOpenFrameCreator,
  onSignInPrompt,
}) => {
  const [section, setSection] = useState<'skins' | 'frames' | 'textures' | 'community'>('skins');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const visibleTextures = TEXTURE_CATALOG.filter((t) => isTextureVisibleToPlayer(t, currentUser));
  const activeTexture = getActiveTextureForPlayer(currentUser);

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
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[var(--nr-surface)] border border-white/10 w-fit">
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
        <button
          type="button"
          onClick={() => setSection('textures')}
          className={`px-4 py-2 rounded-md text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 ${
            section === 'textures' ? 'bg-[var(--nr-accent)] text-white' : 'text-neutral-400 hover:text-white'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          Текстуры ({visibleTextures.length})
        </button>
        <button
          type="button"
          onClick={() => setSection('community')}
          className={`px-4 py-2 rounded-md text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 ${
            section === 'community' ? 'bg-[var(--nr-accent)] text-white' : 'text-neutral-400 hover:text-white'
          }`}
        >
          <Store className="w-3.5 h-3.5" />
          Общий магазин ({marketFrames.length})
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

      {section === 'textures' ? (
        <div className="space-y-5">
          <div className="nr-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-display font-bold flex items-center gap-2">
                <Layers className="w-5 h-5 text-[var(--nr-accent-bright)]" />
                Текстуры для рамки аватара
              </h3>
              <p className="text-xs text-[var(--nr-text-muted)] mt-0.5">
                Купи текстуру и надень её прямо поверх любой рамки — дерево, трава, бумага, вода или лёд.
              </p>
            </div>
            {currentUser && activeTexture !== 'none' && (
              <button
                type="button"
                disabled={busyId === 'tex_none'}
                onClick={async () => {
                  setBusyId('tex_none');
                  setMsg(null);
                  try {
                    await onEquipTexture('none');
                    setMsg({ type: 'ok', text: 'Текстура снята с рамки.' });
                  } catch (err) {
                    setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Ошибка.' });
                  } finally {
                    setBusyId(null);
                  }
                }}
                className="px-3.5 py-2 rounded-lg border border-white/15 bg-black/40 text-xs font-semibold text-neutral-200 hover:text-white hover:border-[var(--nr-accent-bright)] whitespace-nowrap"
              >
                Снять текстуру
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleTextures.map((tex) => {
              const owned = isTextureUnlockedForPlayer(tex.id, currentUser);
              const active = activeTexture === tex.id;
              const canAfford = tokens >= tex.price;

              return (
                <div
                  key={tex.id}
                  className={`rounded-2xl overflow-hidden flex flex-col justify-between ${
                    tex.secret ? 'nr-panel-glow border border-purple-400/50' : 'nr-panel'
                  }`}
                >
                  <div>
                    <div
                      className="h-28 w-full relative overflow-hidden"
                      style={{
                        backgroundImage: `url(${tex.imageUrl})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                      }}
                    >
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                      {tex.secret && (
                        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-purple-600/85 border border-purple-300/40 text-[10px] font-bold uppercase tracking-wide text-white">
                          Секретная
                        </span>
                      )}
                      <div className="absolute bottom-3 left-4 flex items-center gap-3">
                        <AvatarBox
                          src={currentUser?.avatarUrl}
                          alt={tex.name}
                          frame="none"
                          texture={tex.id}
                          size="md"
                        />
                        <div>
                          <div className="font-display font-bold text-base text-white drop-shadow">
                            {tex.name}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="p-4">
                      <p className="text-xs text-[var(--nr-text-muted)]">{tex.description}</p>
                    </div>
                  </div>

                  <div className="px-4 pb-4 pt-3 border-t border-white/10 flex items-center justify-between gap-3">
                    <span className="text-xs font-mono-num text-amber-300 font-semibold">
                      {tex.secret
                        ? isSuper
                          ? 'Только у гл. админа'
                          : 'Подарок от гл. админа'
                        : `${tex.price} NT`}
                    </span>

                    {owned ? (
                      <button
                        type="button"
                        disabled={busyId === tex.id || active}
                        onClick={async () => {
                          if (!currentUser) {
                            onSignInPrompt();
                            return;
                          }
                          setBusyId(tex.id);
                          setMsg(null);
                          try {
                            await onEquipTexture(tex.id);
                            setMsg({ type: 'ok', text: `Текстура «${tex.name}» надета на вашу рамку!` });
                          } catch (err) {
                            setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Ошибка.' });
                          } finally {
                            setBusyId(null);
                          }
                        }}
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
                          'Надеть на рамку'
                        )}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === tex.id || (!canAfford && Boolean(currentUser))}
                        onClick={async () => {
                          if (!currentUser) {
                            onSignInPrompt();
                            return;
                          }
                          setBusyId(tex.id);
                          setMsg(null);
                          try {
                            await onBuyTexture(tex.id, tex.price);
                            setMsg({ type: 'ok', text: `Текстура «${tex.name}» куплена и надета на вашу рамку!` });
                          } catch (err) {
                            setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Ошибка покупки.' });
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="nr-btn-primary px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Купить
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : section === 'community' ? (
        <div className="space-y-5">
          <div className="nr-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-display font-bold flex items-center gap-2">
                <Store className="w-5 h-5 text-amber-300" />
                Общий магазин рамок от игроков
              </h3>
              <p className="text-xs text-[var(--nr-text-muted)] mt-0.5">
                Покупай рамки, созданные другими участниками, или создай свою и выложи её с любой ценой.
              </p>
            </div>
            {onOpenFrameCreator && (
              <button
                type="button"
                onClick={onOpenFrameCreator}
                className="nr-btn-primary px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap"
              >
                Создать и выложить рамку
              </button>
            )}
          </div>

          {marketFrames.length === 0 ? (
            <div className="nr-panel rounded-2xl p-10 text-center space-y-3">
              <Store className="w-8 h-8 mx-auto text-neutral-500" />
              <div className="text-sm font-semibold text-neutral-200">Общий магазин пока пуст</div>
              <p className="text-xs text-neutral-400 max-w-md mx-auto">
                Зайди во вкладку «Создание рамок», собери свой дизайн, укажи цену и нажми «Выложить в магазин»!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {marketFrames.map((item) => {
                const parsed = parseCustomFrame(item.frameJson);
                const isCreator = currentUser?.uid === item.creatorUid;
                const canDelete = isCreator || isSuper || currentUser?.role === 'admin';
                const alreadyOwned =
                  isCreator ||
                  isSuper ||
                  (currentUser?.ownedFrames.includes(`mkt_${item.id}` as FrameId) ?? false);
                const canAfford = tokens >= item.price;

                return (
                  <div key={item.id} className="nr-panel rounded-2xl p-5 flex flex-col justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <AvatarBox
                        src={currentUser?.avatarUrl || item.creatorAvatar}
                        alt={item.name}
                        frame="custom"
                        customFrame={parsed}
                        size="lg"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="text-[11px] text-amber-300 font-medium">
                          От: {item.creatorName}
                        </div>
                        <h3 className="font-display font-bold text-base truncate">{item.name}</h3>
                        <div className="text-xs text-neutral-400 font-mono-num">
                          Куплено: {item.purchases}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/10">
                      <span className="text-xs font-mono-num text-amber-300 font-semibold">
                        {item.price === 0 ? 'Бесплатно' : `${item.price} NT`}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {canDelete && (
                          <button
                            type="button"
                            title="Удалить из магазина"
                            disabled={busyId === item.id}
                            onClick={async () => {
                              setBusyId(item.id);
                              try {
                                await onDeleteMarketFrame(item);
                                setMsg({ type: 'ok', text: `Рамка «${item.name}» удалена из общего магазина.` });
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="p-2 rounded-lg border border-white/10 text-neutral-400 hover:text-red-400 hover:border-red-400/40"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {alreadyOwned || item.price === 0 ? (
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={async () => {
                              if (!currentUser) {
                                onSignInPrompt();
                                return;
                              }
                              setBusyId(item.id);
                              setMsg(null);
                              try {
                                await onEquipMarketFrame(item);
                                setMsg({ type: 'ok', text: `Рамка «${item.name}» надета на ваш профиль!` });
                              } catch (err) {
                                setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Ошибка.' });
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="px-3.5 py-2 rounded-lg border border-white/15 bg-black/40 text-xs font-semibold text-white hover:border-[var(--nr-accent-bright)] whitespace-nowrap"
                          >
                            {item.price === 0 && !alreadyOwned ? 'Забрать и надеть' : 'Надеть'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === item.id || (!canAfford && Boolean(currentUser))}
                            onClick={async () => {
                              if (!currentUser) {
                                onSignInPrompt();
                                return;
                              }
                              setBusyId(item.id);
                              setMsg(null);
                              try {
                                await onBuyMarketFrame(item);
                                setMsg({ type: 'ok', text: `Вы купили и надели рамку «${item.name}»!` });
                              } catch (err) {
                                setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Ошибка покупки.' });
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="nr-btn-primary px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap disabled:opacity-50"
                          >
                            Купить ({item.price} NT)
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : section === 'skins' ? (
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
