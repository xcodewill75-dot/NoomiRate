import React, { useMemo, useState } from 'react';
import { Award, Crown, Flame, Medal, Search, Swords, Trophy } from 'lucide-react';
import {
  HERO_BANNER_URL,
  NOOMIFROZ_BG_URL,
  SKIN_CATALOG,
  getActiveTextureForPlayer,
  getCurrentWeekInfo,
  getDefaultFrameForPlayer,
  getNoomiFaceLevel,
  getRoleLabel,
  isSkinUnlockedForPlayer,
  parseCustomFrame,
  type PlayerProfile,
  type ThemeId,
  type WeeklyAward,
} from '../types/noomi';
import { AvatarBox } from './AvatarBox';
import { VerifiedBadge } from './VerifiedBadge';

function MedalChips({ player }: { player: PlayerProfile }) {
  const g = player.medalsGold || 0;
  const s = player.medalsSilver || 0;
  const b = player.medalsBronze || 0;
  if (g === 0 && s === 0 && b === 0) return null;
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono-num">
      {g > 0 && <span className="text-yellow-300" title="Золотые медали (1 место недели)">🥇{g}</span>}
      {s > 0 && <span className="text-slate-200" title="Серебряные медали (2 место недели)">🥈{s}</span>}
      {b > 0 && <span className="text-amber-500" title="Бронзовые медали (3 место недели)">🥉{b}</span>}
    </span>
  );
}

interface TierListViewProps {
  players: PlayerProfile[];
  currentUser: PlayerProfile | null;
  activeTheme: ThemeId;
  weeklyAwards: WeeklyAward[];
  onAwardWeeklyMedals?: (weekKey: string, weekLabel: string) => Promise<void>;
  onChallengePlayer: (opponent: PlayerProfile) => void;
  onOpenSubmitTrick: () => void;
  onInspectPlayer: (player: PlayerProfile) => void;
  onSignInPrompt: () => void;
}

function canUseActiveSkin(player: PlayerProfile): boolean {
  if (!player.activeSkin || player.activeSkin === 'default') return false;
  const meta = SKIN_CATALOG.find((s) => s.id === player.activeSkin);
  if (!meta) return false;
  return isSkinUnlockedForPlayer(meta, player);
}

function getCardSkinClass(player: PlayerProfile, rank: number): string {
  if (canUseActiveSkin(player)) {
    return `skin-${player.activeSkin}`;
  }
  if (rank === 1) return 'skin-podium-1';
  if (rank === 2) return 'skin-podium-2';
  if (rank === 3) return 'skin-podium-3';
  return 'nr-panel';
}

export const TierListView: React.FC<TierListViewProps> = ({
  players,
  currentUser,
  activeTheme,
  weeklyAwards,
  onAwardWeeklyMedals,
  onChallengePlayer,
  onOpenSubmitTrick,
  onInspectPlayer,
  onSignInPrompt,
}) => {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'staff' | 'players'>('all');
  const [awarding, setAwarding] = useState(false);
  const weekInfo = useMemo(() => getCurrentWeekInfo(), []);
  const currentWeekAwarded = weeklyAwards.some((w) => w.id === weekInfo.weekKey);

  const sorted = useMemo(() => {
    return [...players].sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.elo !== a.elo) return b.elo - a.elo;
      return a.nickname.localeCompare(b.nickname, 'ru');
    });
  }, [players]);

  // Podium strictly displays 3rd (bronze), 2nd (silver), 1st (gold) in big cards
  const podiumOrder = useMemo(() => {
    const p1 = sorted[0] || null;
    const p2 = sorted[1] || null;
    const p3 = sorted[2] || null;
    return [
      p3 ? { player: p3, rank: 3, label: '3 место · Бронза', accent: 'text-amber-500' } : null,
      p2 ? { player: p2, rank: 2, label: '2 место · Серебро', accent: 'text-slate-200' } : null,
      p1 ? { player: p1, rank: 1, label: '1 место · Золото', accent: 'text-yellow-300' } : null,
    ].filter((x): x is { player: PlayerProfile; rank: number; label: string; accent: string } => x !== null);
  }, [sorted]);

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sorted
      .map((player, idx) => ({ player, rank: idx + 1 }))
      .filter(({ player }) => {
        if (roleFilter === 'staff' && player.role === 'player') return false;
        if (roleFilter === 'players' && player.role !== 'player') return false;
        if (!q) return true;
        return (
          player.nickname.toLowerCase().includes(q) ||
          player.customTag.toLowerCase().includes(q) ||
          player.hardestTrick.toLowerCase().includes(q)
        );
      });
  }, [sorted, search, roleFilter]);

  const heroImage = activeTheme === 'noomifroz' ? NOOMIFROZ_BG_URL : HERO_BANNER_URL;

  return (
    <div className="space-y-10">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[var(--nr-border)] min-h-[260px] flex items-end">
        <img
          src={heroImage}
          alt="Арена NoomiRate"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          className={`absolute inset-0 ${
            activeTheme === 'noomifroz'
              ? 'bg-gradient-to-t from-[#07131e] via-[#07131e]/75 to-[#07131e]/30'
              : 'bg-gradient-to-t from-[#070506] via-[#070506]/70 to-[#070506]/25'
          }`}
        />
        <div className="relative z-10 w-full p-6 md:p-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-[var(--nr-accent-bright)]">
              Официальный тир-лист NoomiClone
            </p>
            <h1 className="text-3xl md:text-5xl font-display font-extrabold tracking-tight leading-[1.08] text-balance">
              {activeTheme === 'rainbow' ? (
                <span className="nr-rainbow-text">Рейтинг лучших игроков NoomiRate</span>
              ) : (
                <span>Рейтинг лучших игроков NoomiRate</span>
              )}
            </h1>
            <p className="text-sm md:text-base text-neutral-300 max-w-xl">
              Загружай видео трюков, побеждай в дуэлях, копи NoomiTokens и открывай уникальные рамки и скины профиля.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={currentUser ? onOpenSubmitTrick : onSignInPrompt}
              className="nr-btn-primary px-5 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 flex items-center gap-2"
            >
              <Flame className="w-4 h-4" />
              {currentUser ? 'Добавить трюк' : 'Войти через Google'}
            </button>
          </div>
        </div>
      </section>

      {/* Big Podium (3rd -> 2nd -> 1st) */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4 border-b border-white/10 pb-3">
          <div>
            <h2 className="text-xl md:text-2xl font-display font-bold flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[var(--nr-accent-bright)]" />
              Подиум лидеров
            </h2>
            <p className="text-xs text-[var(--nr-text-muted)] mt-0.5">
              Бронза · Серебро · Золото — игроки с купленными скинами показывают свой стиль
            </p>
          </div>
          <span className="text-xs font-mono-num text-[var(--nr-text-muted)]">
            {sorted.length} игроков
          </span>
        </div>

        {podiumOrder.length === 0 ? (
          <div className="nr-panel rounded-2xl p-10 text-center space-y-3">
            <Crown className="w-8 h-8 mx-auto text-[var(--nr-accent-bright)]" />
            <h3 className="text-lg font-display font-semibold">Тир-лист пока пуст</h3>
            <p className="text-sm text-[var(--nr-text-muted)] max-w-md mx-auto">
              Войдите через Google, чтобы появиться на подиуме NoomiRate и отправить свой первый трюк.
            </p>
            <button
              type="button"
              onClick={onSignInPrompt}
              className="nr-btn-primary px-5 py-2.5 rounded-lg text-sm font-semibold"
            >
              Войти через Google
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
            {podiumOrder.map(({ player, rank, label, accent }) => {
              const eloInfo = getNoomiFaceLevel(player.elo);
              const frame = getDefaultFrameForPlayer(player);
              const skinClass = getCardSkinClass(player, rank);

              return (
                <div
                  key={player.uid}
                  className={`${skinClass} rounded-2xl p-6 flex flex-col justify-between gap-6 transition-transform duration-200 hover:-translate-y-0.5 cursor-pointer`}
                  onClick={() => onInspectPlayer(player)}
                >
                  <div className="space-y-5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className={`font-semibold ${accent}`}>{label}</span>
                      <span className="text-neutral-300">{getRoleLabel(player.role)}</span>
                    </div>

                    <div className="flex items-center gap-4">
                      <AvatarBox
                        src={player.avatarUrl}
                        alt={player.nickname}
                        frame={frame}
                        customFrame={parseCustomFrame(player.customFrameJson)}
                        texture={getActiveTextureForPlayer(player)}
                        size="xl"
                      />
                      <div className="min-w-0 space-y-1">
                        <h3 className="text-2xl font-display font-bold flex items-center gap-1.5 min-w-0">
                          <span className="truncate">{player.nickname}</span>
                          {player.role === 'super_admin' && (
                            <VerifiedBadge color={player.verifiedColor || 'blue'} size="md" />
                          )}
                        </h3>
                        <div className="text-xs text-neutral-300 flex flex-wrap items-center gap-1.5">
                          {player.customTag && (
                            <>
                              <span className="text-[var(--nr-accent-bright)] font-medium">
                                {player.customTag}
                              </span>
                              <span aria-hidden="true">·</span>
                            </>
                          )}
                          <span>{eloInfo.label}</span>
                        </div>
                        <div className="text-xs font-mono-num text-neutral-300 flex flex-wrap items-center gap-2">
                          <span>{eloInfo.clampedElo} эло · {player.tokens} NT</span>
                          <MedalChips player={player} />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/10">
                      <div className="min-w-0">
                        <div className="text-xs text-neutral-400">Хардест</div>
                        <div className="text-sm font-semibold text-white truncate mt-0.5">
                          {player.hardestTrick || 'Пока не указан'}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-neutral-400">Баллы</div>
                        <div className="text-2xl font-mono-num font-bold text-white leading-tight">
                          {player.points.toLocaleString('ru-RU')}
                        </div>
                      </div>
                    </div>
                  </div>

                  {currentUser && currentUser.uid !== player.uid && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onChallengePlayer(player);
                      }}
                      className="w-full py-2.5 px-4 rounded-lg border border-white/15 bg-black/35 text-xs font-semibold text-white hover:border-[var(--nr-accent-bright)] hover:bg-black/55 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
                    >
                      <Swords className="w-3.5 h-3.5" />
                      Вызвать на дуэль
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Weekly Podium Medals Strip */}
      <section className="nr-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h3 className="text-base font-display font-bold flex items-center gap-2">
              <Medal className="w-5 h-5 text-yellow-300" />
              Еженедельные медали за 1, 2 и 3 места
            </h3>
            <p className="text-xs text-[var(--nr-text-muted)]">
              Текущая неделя: {weekInfo.weekLabel} · следующая раздача через {weekInfo.daysUntilNext} дн.
              (🥇 1 место, 🥈 2 место, 🥉 3 место)
            </p>
          </div>
          {currentUser?.role === 'super_admin' && onAwardWeeklyMedals && (
            <button
              type="button"
              disabled={awarding || currentWeekAwarded || sorted.length === 0}
              onClick={async () => {
                setAwarding(true);
                try {
                  await onAwardWeeklyMedals(weekInfo.weekKey, weekInfo.weekLabel);
                } finally {
                  setAwarding(false);
                }
              }}
              className="px-3.5 py-2 rounded-lg border border-yellow-400/50 bg-yellow-500/15 hover:bg-yellow-500/25 text-xs font-semibold text-yellow-200 disabled:opacity-50 whitespace-nowrap"
            >
              {currentWeekAwarded ? 'За эту неделю уже выдано' : 'Выдать медали недели сейчас'}
            </button>
          )}
        </div>

        {weeklyAwards.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 border-t border-white/10">
            {weeklyAwards.slice(0, 6).map((w) => (
              <div key={w.id} className="rounded-xl bg-black/35 border border-white/10 p-3 text-xs space-y-1">
                <div className="font-semibold text-neutral-300">{w.weekLabel}</div>
                {w.firstName && (
                  <div className="flex justify-between gap-2">
                    <span className="truncate text-yellow-200">🥇 {w.firstName}</span>
                    <span className="font-mono-num text-neutral-400">{w.firstPoints} б.</span>
                  </div>
                )}
                {w.secondName && (
                  <div className="flex justify-between gap-2">
                    <span className="truncate text-slate-200">🥈 {w.secondName}</span>
                    <span className="font-mono-num text-neutral-400">{w.secondPoints} б.</span>
                  </div>
                )}
                {w.thirdName && (
                  <div className="flex justify-between gap-2">
                    <span className="truncate text-amber-400">🥉 {w.thirdName}</span>
                    <span className="font-mono-num text-neutral-400">{w.thirdPoints} б.</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Full Tier List Table */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-xl font-display font-bold flex items-center gap-2">
            <Award className="w-5 h-5 text-[var(--nr-accent-bright)]" />
            Полная таблица игроков
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Поиск по нику, тегу, трюку..."
                className="pl-9 pr-3 py-2 text-xs rounded-lg bg-[var(--nr-surface)] border border-white/10 text-white placeholder:text-neutral-500 focus:outline-none focus:border-[var(--nr-accent-bright)] w-60"
              />
            </div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--nr-surface)] border border-white/10">
              {(
                [
                  { id: 'all', label: 'Все' },
                  { id: 'staff', label: 'Админы' },
                  { id: 'players', label: 'Игроки' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRoleFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                    roleFilter === tab.id
                      ? 'bg-[var(--nr-accent)] text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="nr-panel rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-xs text-neutral-400">
                  <th className="py-3 px-4 font-medium w-16">#</th>
                  <th className="py-3 px-4 font-medium">Игрок</th>
                  <th className="py-3 px-4 font-medium">Хардест</th>
                  <th className="py-3 px-4 font-medium">NoomiFace</th>
                  <th className="py-3 px-4 font-medium text-right">Монеты</th>
                  <th className="py-3 px-4 font-medium text-right">Баллы</th>
                  <th className="py-3 px-4 font-medium text-right w-32">Действие</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-sm">
                {filteredList.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sm text-neutral-400">
                      Ничего не найдено по вашему фильтру.
                    </td>
                  </tr>
                ) : (
                  filteredList.map(({ player, rank }) => {
                    const eloInfo = getNoomiFaceLevel(player.elo);
                    const frame = getDefaultFrameForPlayer(player);
                    const hasSkin = canUseActiveSkin(player);

                    return (
                      <tr
                        key={player.uid}
                        onClick={() => onInspectPlayer(player)}
                        className={`hover:bg-white/[0.04] transition-colors cursor-pointer ${
                          hasSkin ? `skin-${player.activeSkin}` : ''
                        }`}
                      >
                        <td className="py-3 px-4 font-mono-num font-bold text-neutral-300">
                          {rank}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3 min-w-0">
                            <AvatarBox
                              src={player.avatarUrl}
                              alt={player.nickname}
                              frame={frame}
                              customFrame={parseCustomFrame(player.customFrameJson)}
                              texture={getActiveTextureForPlayer(player)}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="font-semibold text-white flex items-center gap-1.5 min-w-0">
                                <span className="truncate">{player.nickname}</span>
                                {player.role === 'super_admin' && (
                                  <VerifiedBadge color={player.verifiedColor || 'blue'} size="xs" />
                                )}
                              </div>
                              <div className="text-xs text-neutral-400 truncate flex flex-wrap items-center gap-1.5">
                                <span>
                                  {player.customTag ? `${player.customTag} · ` : ''}
                                  {getRoleLabel(player.role)}
                                </span>
                                <MedalChips player={player} />
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-neutral-200 max-w-[200px] truncate">
                          {player.hardestTrick || '—'}
                        </td>
                        <td className="py-3 px-4 text-xs text-neutral-300 whitespace-nowrap">
                          <span>Ур. {eloInfo.level}</span>
                          <span className="text-neutral-500"> · </span>
                          <span className="font-mono-num">{eloInfo.clampedElo} эло</span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num text-amber-300 whitespace-nowrap">
                          {player.tokens} NT
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num font-bold text-white whitespace-nowrap">
                          {player.points.toLocaleString('ru-RU')}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {currentUser && currentUser.uid !== player.uid ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onChallengePlayer(player);
                              }}
                              className="px-3 py-1.5 rounded-md border border-white/15 bg-black/30 text-xs font-medium hover:border-[var(--nr-accent-bright)] whitespace-nowrap"
                            >
                              Дуэль
                            </button>
                          ) : (
                            <span className="text-xs text-neutral-500">
                              {currentUser?.uid === player.uid ? 'Вы' : '—'}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
