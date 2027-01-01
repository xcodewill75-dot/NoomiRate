import React, { useRef, useState } from 'react';
import { Check, Loader2, Swords, Trophy, Upload, X } from 'lucide-react';
import {
  canManageDuelsAndMail,
  getActiveTextureForPlayer,
  getDefaultFrameForPlayer,
  getNoomiFaceLevel,
  parseCustomFrame,
  type Duel,
  type PlayerProfile,
} from '../types/noomi';
import { formatShortTime, uploadMediaFile } from '../lib/upload';
import { AvatarBox } from './AvatarBox';
import { MediaPlayer } from './MediaPlayer';
import { VerifiedBadge } from './VerifiedBadge';

interface DuelsViewProps {
  currentUser: PlayerProfile | null;
  players: PlayerProfile[];
  duels: Duel[];
  preselectedOpponent: PlayerProfile | null;
  onClearPreselected: () => void;
  onCreateDuel: (opponent: PlayerProfile, title: string) => Promise<void>;
  onRespondDuel: (duel: Duel, accept: boolean) => Promise<void>;
  onSubmitDuelVideo: (duel: Duel, videoUrl: string, source: 'url' | 'upload') => Promise<void>;
  onResolveDuel: (duel: Duel, winnerUid: string, pointsAwarded: number) => Promise<void>;
  onSignInPrompt: () => void;
}

export const DuelsView: React.FC<DuelsViewProps> = ({
  currentUser,
  players,
  duels,
  preselectedOpponent,
  onClearPreselected,
  onCreateDuel,
  onRespondDuel,
  onSubmitDuelVideo,
  onResolveDuel,
  onSignInPrompt,
}) => {
  const [opponentUid, setOpponentUid] = useState(preselectedOpponent?.uid || '');
  const [title, setTitle] = useState('Батл на лучший трюк');
  const [creating, setCreating] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [videoInputs, setVideoInputs] = useState<Record<string, string>>({});
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [adminPoints, setAdminPoints] = useState<Record<string, string>>({});
  const fileRef = useRef<HTMLInputElement>(null);
  const activeUploadDuelRef = useRef<Duel | null>(null);

  React.useEffect(() => {
    if (preselectedOpponent) {
      setOpponentUid(preselectedOpponent.uid);
    }
  }, [preselectedOpponent]);

  const opponents = players.filter((p) => !currentUser || p.uid !== currentUser.uid);
  const isAdmin = currentUser ? canManageDuelsAndMail(currentUser.role) : false;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onSignInPrompt();
      return;
    }
    const target = opponents.find((o) => o.uid === opponentUid);
    if (!target) {
      setStatusMsg('Выберите соперника для дуэли.');
      return;
    }
    setCreating(true);
    setStatusMsg(null);
    try {
      await onCreateDuel(target, title.trim() || 'Батл на лучший трюк');
      setStatusMsg(`Вызов отправлен игроку ${target.nickname}!`);
      onClearPreselected();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Ошибка создания дуэли.');
    } finally {
      setCreating(false);
    }
  };

  const handleUploadDuelVideo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const duel = activeUploadDuelRef.current;
    if (!file || !duel) return;
    setUploadingId(duel.id);
    try {
      const res = await uploadMediaFile(file);
      await onSubmitDuelVideo(duel, res.url, 'upload');
      setStatusMsg('Видео для дуэли загружено!');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Ошибка загрузки видео.');
    } finally {
      setUploadingId(null);
      activeUploadDuelRef.current = null;
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const myElo = currentUser ? getNoomiFaceLevel(currentUser.elo) : getNoomiFaceLevel(0);

  return (
    <div className="space-y-8">
      <input
        ref={fileRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime,video/ogg"
        onChange={handleUploadDuelVideo}
        className="hidden"
      />

      {/* Elo Overview + Challenge Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <form onSubmit={handleCreate} className="lg:col-span-7 nr-panel-glow rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Swords className="w-5 h-5 text-[var(--nr-accent-bright)]" />
            <h2 className="text-xl font-display font-bold">Бросить вызов на дуэль</h2>
          </div>
          <p className="text-xs text-[var(--nr-text-muted)]">
            Соперник принимает батл, оба загружают видео трюков. Админ выбирает победителя, начисляет баллы и +20 эло.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-neutral-300 mb-1.5">Соперник</label>
              <select
                value={opponentUid}
                onChange={(e) => setOpponentUid(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-[var(--nr-accent-bright)]"
              >
                <option value="">Выберите игрока</option>
                {opponents.map((op) => (
                  <option key={op.uid} value={op.uid}>
                    {op.nickname} ({op.elo} эло)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-neutral-300 mb-1.5">Условие / название</label>
              <input
                type="text"
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-[var(--nr-accent-bright)]"
              />
            </div>
          </div>

          {statusMsg && (
            <div className="text-xs rounded-lg px-3 py-2 bg-black/40 border border-white/10 text-neutral-200">
              {statusMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={creating}
            className="nr-btn-primary px-5 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-2 disabled:opacity-50"
          >
            {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Swords className="w-4 h-4" />}
            {currentUser ? 'Кинуть дуэль' : 'Войти через Google'}
          </button>
        </form>

        <div className="lg:col-span-5 nr-panel rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <h3 className="text-base font-display font-bold">Уровни NoomiFace (Эло)</h3>
            <p className="text-xs text-[var(--nr-text-muted)]">
              За каждую победу в дуэли игрок получает +20 эло. Максимум — 120 эло.
            </p>
          </div>
          <div className="space-y-2 text-xs">
            {[
              { lvl: '1 уровень «NoomiFace»', range: '0 – 40 эло', active: myElo.level === 1 },
              { lvl: '2 уровень «NoomiFace»', range: '41 – 80 эло', active: myElo.level === 2 },
              { lvl: '3 уровень «NoomiFace»', range: '81 – 120 эло (макс.)', active: myElo.level === 3 },
            ].map((row) => (
              <div
                key={row.lvl}
                className={`flex items-center justify-between px-3 py-2.5 rounded-lg border ${
                  row.active
                    ? 'border-[var(--nr-accent-bright)] bg-[var(--nr-accent-soft)] text-white'
                    : 'border-white/10 bg-black/25 text-neutral-300'
                }`}
              >
                <span className="font-medium">{row.lvl}</span>
                <span className="font-mono-num">{row.range}</span>
              </div>
            ))}
          </div>
          {currentUser && (
            <div className="space-y-1.5 pt-2 border-t border-white/10">
              <div className="flex justify-between text-xs">
                <span className="text-neutral-300">Ваш прогресс: {myElo.label}</span>
                <span className="font-mono-num font-bold">{myElo.clampedElo} / 120</span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-[var(--nr-accent-bright)] transition-all"
                  style={{ width: `${Math.min(100, Math.round((myElo.clampedElo / 120) * 100))}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Duels List */}
      <section className="space-y-4">
        <h3 className="text-lg font-display font-bold">Активные и завершённые дуэли</h3>
        {duels.length === 0 ? (
          <div className="nr-panel rounded-2xl p-8 text-center text-sm text-neutral-400">
            Дуэлей пока нет. Вызовите любого игрока из тир-листа!
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5">
            {duels.map((d) => {
              const isChallenger = currentUser?.uid === d.challengerUid;
              const isOpponent = currentUser?.uid === d.opponentUid;
              const chPlayer = players.find((p) => p.uid === d.challengerUid);
              const opPlayer = players.find((p) => p.uid === d.opponentUid);
              const canSendMyVideo =
                (d.status === 'accepted' || d.status === 'ready') && (isChallenger || isOpponent);

              const statusLabel =
                d.status === 'pending'
                  ? 'Ожидает ответа'
                  : d.status === 'accepted'
                    ? 'Принята · ждут видео'
                    : d.status === 'ready'
                      ? 'Оба видео загружены · ждёт судью'
                      : d.status === 'declined'
                        ? 'Отклонена'
                        : `Завершена · Победил ${d.winnerName}`;

              return (
                <article key={d.id} className="nr-panel rounded-2xl p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                    <div>
                      <h4 className="font-display font-bold text-lg">{d.title}</h4>
                      <div className="text-xs text-neutral-400 mt-0.5">
                        {statusLabel} · {formatShortTime(d.createdAt)}
                      </div>
                    </div>
                    {d.status === 'completed' && (
                      <div className="text-xs font-mono-num text-emerald-300 flex items-center gap-1.5">
                        <Trophy className="w-4 h-4 text-yellow-400" />
                        +{d.pointsAwarded} б. · +{d.eloAwarded} эло
                      </div>
                    )}
                  </div>

                  {/* VS Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {[
                      {
                        uid: d.challengerUid,
                        name: d.challengerName,
                        avatar: d.challengerAvatar,
                        video: d.challengerVideoUrl,
                        player: chPlayer,
                        roleTag: 'Инициатор',
                      },
                      {
                        uid: d.opponentUid,
                        name: d.opponentName,
                        avatar: d.opponentAvatar,
                        video: d.opponentVideoUrl,
                        player: opPlayer,
                        roleTag: 'Соперник',
                      },
                    ].map((side) => {
                      const isWinner = d.status === 'completed' && d.winnerUid === side.uid;
                      return (
                        <div
                          key={side.uid}
                          className={`rounded-xl p-4 space-y-3 border ${
                            isWinner
                              ? 'border-yellow-400/60 bg-yellow-500/10'
                              : 'border-white/10 bg-black/30'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <AvatarBox
                                src={side.player?.avatarUrl || side.avatar}
                                alt={side.name}
                                frame={side.player ? getDefaultFrameForPlayer(side.player) : 'none'}
                                customFrame={parseCustomFrame(side.player?.customFrameJson)}
                                texture={getActiveTextureForPlayer(side.player)}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <div className="font-semibold text-sm flex items-center gap-1.5 min-w-0">
                                  <span className="truncate">{side.name}</span>
                                  {side.player?.role === 'super_admin' && (
                                    <VerifiedBadge color={side.player.verifiedColor || 'blue'} size="xs" />
                                  )}
                                  {isWinner && <Trophy className="w-3.5 h-3.5 text-yellow-400 shrink-0" />}
                                </div>
                                <div className="text-xs text-neutral-400">{side.roleTag}</div>
                              </div>
                            </div>
                          </div>
                          <MediaPlayer url={side.video} title={`${side.name} — ${d.title}`} compact />
                        </div>
                      );
                    })}
                  </div>

                  {/* Opponent Accept/Decline */}
                  {isOpponent && d.status === 'pending' && (
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => onRespondDuel(d, true)}
                        className="nr-btn-primary px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5"
                      >
                        <Check className="w-4 h-4" />
                        Принять дуэль
                      </button>
                      <button
                        type="button"
                        onClick={() => onRespondDuel(d, false)}
                        className="px-4 py-2 rounded-lg border border-white/15 text-xs font-medium text-neutral-300 hover:text-white flex items-center gap-1.5"
                      >
                        <X className="w-4 h-4" />
                        Отклонить
                      </button>
                    </div>
                  )}

                  {/* Submit Video */}
                  {canSendMyVideo && (
                    <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-white/10">
                      <input
                        type="url"
                        value={videoInputs[d.id] || ''}
                        onChange={(e) => setVideoInputs((prev) => ({ ...prev, [d.id]: e.target.value }))}
                        placeholder="Вставьте ссылку на ваше видео трюка..."
                        className="flex-1 px-3 py-2 rounded-lg bg-black/45 border border-white/15 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-[var(--nr-accent-bright)]"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          const url = (videoInputs[d.id] || '').trim();
                          if (!url) return;
                          await onSubmitDuelVideo(d, url, 'url');
                          setVideoInputs((prev) => ({ ...prev, [d.id]: '' }));
                        }}
                        className="px-4 py-2 rounded-lg border border-white/15 bg-black/40 text-xs font-medium hover:border-[var(--nr-accent-bright)] whitespace-nowrap"
                      >
                        Сохранить ссылку
                      </button>
                      <button
                        type="button"
                        disabled={uploadingId === d.id}
                        onClick={() => {
                          activeUploadDuelRef.current = d;
                          fileRef.current?.click();
                        }}
                        className="nr-btn-primary px-4 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-50"
                      >
                        {uploadingId === d.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        Загрузить видео
                      </button>
                    </div>
                  )}

                  {/* Admin Resolve */}
                  {isAdmin && (d.status === 'accepted' || d.status === 'ready') && (
                    <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-white/10">
                      <span className="text-xs text-neutral-300">Решение судьи (баллы победителю):</span>
                      <input
                        type="number"
                        min={0}
                        max={10000}
                        placeholder="Баллы (напр. 150)"
                        value={adminPoints[d.id] ?? '150'}
                        onChange={(e) => setAdminPoints((prev) => ({ ...prev, [d.id]: e.target.value }))}
                        className="w-32 px-3 py-1.5 rounded-lg bg-black/50 border border-white/15 text-xs font-mono-num text-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onResolveDuel(d, d.challengerUid, Math.max(0, Number(adminPoints[d.id] ?? 150) || 0))
                        }
                        className="px-3 py-1.5 rounded-lg bg-emerald-600/80 hover:bg-emerald-500 text-xs font-semibold text-white"
                      >
                        Победа: {d.challengerName}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onResolveDuel(d, d.opponentUid, Math.max(0, Number(adminPoints[d.id] ?? 150) || 0))
                        }
                        className="px-3 py-1.5 rounded-lg bg-emerald-600/80 hover:bg-emerald-500 text-xs font-semibold text-white"
                      >
                        Победа: {d.opponentName}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
