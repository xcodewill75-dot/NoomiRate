import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bot, CheckCircle2, Clock, Link2, Loader2, Search, Upload, X, XCircle } from 'lucide-react';
import {
  calculateNoomiTokens,
  getActiveTextureForPlayer,
  getDefaultFrameForPlayer,
  parseCustomFrame,
  type PlayerProfile,
  type TrickSubmission,
  type TrickTemplate,
} from '../types/noomi';
import { formatShortTime, uploadMediaFile } from '../lib/upload';
import { AvatarBox } from './AvatarBox';
import { MediaPlayer } from './MediaPlayer';
import { VerifiedBadge } from './VerifiedBadge';

interface TricksViewProps {
  currentUser: PlayerProfile | null;
  players: PlayerProfile[];
  tricks: TrickSubmission[];
  templates: TrickTemplate[];
  initialPlayerUid?: string;
  onClearInitialPlayer?: () => void;
  onInspectPlayer?: (player: PlayerProfile) => void;
  onSubmitTrick: (payload: {
    trickName: string;
    description: string;
    videoUrl: string;
    videoSource: 'url' | 'upload';
  }) => Promise<{ autoRated: boolean; message: string }>;
  onSignInPrompt: () => void;
}

export const TricksView: React.FC<TricksViewProps> = ({
  currentUser,
  players,
  tricks,
  templates,
  initialPlayerUid = '',
  onClearInitialPlayer,
  onInspectPlayer,
  onSubmitTrick,
  onSignInPrompt,
}) => {
  const [trickName, setTrickName] = useState('');
  const [description, setDescription] = useState('');
  const [sourceMode, setSourceMode] = useState<'upload' | 'url'>('upload');
  const [videoUrl, setVideoUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [filter, setFilter] = useState<'all' | 'others' | 'mine' | 'pending' | 'approved'>('all');
  const [selectedPlayerUid, setSelectedPlayerUid] = useState<string>(initialPlayerUid);
  const [searchQuery, setSearchQuery] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialPlayerUid) {
      setSelectedPlayerUid(initialPlayerUid);
      setFilter('all');
    }
  }, [initialPlayerUid]);

  const authorsList = useMemo(() => {
    const map = new Map<string, { uid: string; name: string; count: number }>();
    for (const t of tricks) {
      const existing = map.get(t.ownerUid);
      if (existing) {
        existing.count += 1;
      } else {
        const live = players.find((p) => p.uid === t.ownerUid);
        map.set(t.ownerUid, {
          uid: t.ownerUid,
          name: live?.nickname || t.ownerName,
          count: 1,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'ru'));
  }, [tricks, players]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      setFeedback({ type: 'err', text: 'Пожалуйста, выберите видеофайл (MP4, WebM, MOV).' });
      return;
    }
    setUploading(true);
    setFeedback(null);
    try {
      const res = await uploadMediaFile(file);
      setVideoUrl(res.url);
      setFeedback({ type: 'ok', text: `Видео загружено (${(res.size / (1024 * 1024)).toFixed(1)} МБ).` });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Ошибка загрузки видео.',
      });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onSignInPrompt();
      return;
    }
    if (!trickName.trim()) {
      setFeedback({ type: 'err', text: 'Укажите название трюка.' });
      return;
    }
    if (!videoUrl.trim()) {
      setFeedback({ type: 'err', text: 'Прикрепите видеофайл или вставьте ссылку на ролик.' });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const result = await onSubmitTrick({
        trickName: trickName.trim(),
        description: description.trim(),
        videoUrl: videoUrl.trim(),
        videoSource: sourceMode,
      });
      setFeedback({ type: 'ok', text: result.message });
      setTrickName('');
      setDescription('');
      setVideoUrl('');
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Не удалось отправить трюк.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const visibleTricks = tricks.filter((t) => {
    if (selectedPlayerUid && t.ownerUid !== selectedPlayerUid) return false;
    if (filter === 'mine' && (!currentUser || t.ownerUid !== currentUser.uid)) return false;
    if (filter === 'others' && currentUser && t.ownerUid === currentUser.uid) return false;
    if (filter === 'pending' && t.status !== 'pending') return false;
    if (filter === 'approved' && t.status !== 'approved') return false;
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const live = players.find((p) => p.uid === t.ownerUid);
      const matchTrick = t.trickName.toLowerCase().includes(q);
      const matchOwner = (live?.nickname || t.ownerName).toLowerCase().includes(q);
      const matchDesc = (t.description || '').toLowerCase().includes(q);
      if (!matchTrick && !matchOwner && !matchDesc) return false;
    }
    return true;
  });

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Submit Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 nr-panel-glow rounded-2xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-display font-bold">Отправить трюк на оценку</h2>
              <p className="text-xs text-[var(--nr-text-muted)] mt-1">
                Прикрепите видео или ссылку. Если такой трюк уже оценил админ, ИИ проверит видео и начислит баллы сразу.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                Название трюка
              </label>
              <input
                type="text"
                value={trickName}
                maxLength={120}
                onChange={(e) => setTrickName(e.target.value)}
                placeholder="Например: 1620, Double Backflip, Quad Cork..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-black/45 border border-white/15 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[var(--nr-accent-bright)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                Видео трюка
              </label>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-black/45 border border-white/10 w-fit mb-3">
                <button
                  type="button"
                  onClick={() => {
                    setSourceMode('upload');
                    setVideoUrl('');
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 whitespace-nowrap ${
                    sourceMode === 'upload'
                      ? 'bg-[var(--nr-accent)] text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  Загрузить видео
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSourceMode('url');
                    setVideoUrl('');
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 whitespace-nowrap ${
                    sourceMode === 'url'
                      ? 'bg-[var(--nr-accent)] text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5" />
                  Ссылка на ролик
                </button>
              </div>

              {sourceMode === 'upload' ? (
                <div className="space-y-3">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime,video/ogg"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileRef.current?.click()}
                    className="w-full py-4 px-4 rounded-xl border border-dashed border-[var(--nr-border)] bg-black/30 hover:bg-black/50 transition-colors flex items-center justify-center gap-2 text-sm text-neutral-200 disabled:opacity-50"
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Загрузка видео...
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4 text-[var(--nr-accent-bright)]" />
                        {videoUrl ? 'Заменить видеофайл' : 'Выбрать видеофайл (MP4, WebM, MOV до 25 МБ)'}
                      </>
                    )}
                  </button>
                  {videoUrl && <MediaPlayer url={videoUrl} title="Предпросмотр" compact />}
                </div>
              ) : (
                <input
                  type="url"
                  value={videoUrl}
                  maxLength={600}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://youtube.com/... или прямая ссылка на видео"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-black/45 border border-white/15 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[var(--nr-accent-bright)]"
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                Комментарий (необязательно)
              </label>
              <textarea
                rows={2}
                maxLength={500}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Подробности выполнения, таймкод или карта..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-black/45 border border-white/15 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[var(--nr-accent-bright)] resize-none"
              />
            </div>
          </div>

          {feedback && (
            <div
              className={`rounded-lg px-3.5 py-2.5 text-xs border ${
                feedback.type === 'ok'
                  ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                  : 'border-red-500/40 bg-red-950/40 text-red-200'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || uploading}
            className="nr-btn-primary w-full py-2.5 px-5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Проверка ИИ и отправка...
              </>
            ) : currentUser ? (
              'Отправить на проверку'
            ) : (
              'Войти через Google, чтобы отправить'
            )}
          </button>
        </form>

        {/* Reference Table & Token Rewards */}
        <div className="lg:col-span-5 space-y-5">
          <div className="nr-panel rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-display font-bold">Награда в NoomiTokens</h3>
            <div className="divide-y divide-white/10 text-xs">
              {[
                ['10 – 50 баллов', '1 монета NT'],
                ['51 – 100 баллов', '5 монет NT'],
                ['101 – 200 баллов', '10 монет NT'],
                ['201 – 350 баллов', '20 монет NT'],
                ['350+ баллов', '40 монет NT'],
              ].map(([range, coins]) => (
                <div key={range} className="flex items-center justify-between py-2">
                  <span className="text-neutral-300 font-mono-num">{range}</span>
                  <span className="font-semibold text-amber-300 font-mono-num">{coins}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="nr-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-[var(--nr-accent-bright)]" />
              <h3 className="text-base font-display font-bold">Эталоны ИИ-судьи</h3>
            </div>
            <p className="text-xs text-[var(--nr-text-muted)]">
              Трюки, которым главный админ уже обучил ИИ. Повторные видео оцениваются автоматически.
            </p>
            {templates.length === 0 ? (
              <p className="text-xs text-neutral-500 py-2">
                Пока нет сохранённых эталонов. После первой оценки админом трюк появится здесь.
              </p>
            ) : (
              <div className="divide-y divide-white/10 max-h-56 overflow-y-auto">
                {templates.map((tpl) => (
                  <div key={tpl.id} className="flex items-center justify-between py-2 gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-white truncate">{tpl.trickName}</div>
                      {tpl.notes && <div className="text-neutral-400 truncate">{tpl.notes}</div>}
                    </div>
                    <div className="text-right shrink-0 font-mono-num">
                      <div className="font-bold text-white">{tpl.points} б.</div>
                      <div className="text-amber-300">+{calculateNoomiTokens(tpl.points)} NT</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Submissions Feed */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-display font-bold">Все трюки игроков</h3>
              <p className="text-xs text-[var(--nr-text-muted)]">
                Смотри трюки других участников, фильтруй по игроку или ищи по названию трюка
              </p>
            </div>
            <span className="text-xs font-mono-num text-[var(--nr-text-muted)]">
              Показано: {visibleTricks.length} из {tricks.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[var(--nr-surface)] border border-white/10">
              {(
                [
                  { id: 'all', label: 'Все' },
                  { id: 'others', label: 'Других игроков' },
                  { id: 'mine', label: 'Мои' },
                  { id: 'pending', label: 'На проверке' },
                  { id: 'approved', label: 'Оценённые' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                    filter === tab.id ? 'bg-[var(--nr-accent)] text-white' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <select
              value={selectedPlayerUid}
              onChange={(e) => {
                setSelectedPlayerUid(e.target.value);
                if (!e.target.value && onClearInitialPlayer) onClearInitialPlayer();
              }}
              className="px-3 py-2 rounded-lg bg-[var(--nr-surface)] border border-white/10 text-xs text-white focus:outline-none focus:border-[var(--nr-accent-bright)]"
            >
              <option value="">Все игроки ({authorsList.length})</option>
              {authorsList.map((a) => (
                <option key={a.uid} value={a.uid}>
                  {a.name} ({a.count})
                </option>
              ))}
            </select>

            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Поиск трюка или игрока..."
                className="w-full pl-8 pr-8 py-2 rounded-lg bg-[var(--nr-surface)] border border-white/10 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-[var(--nr-accent-bright)]"
              />
              {(searchQuery || selectedPlayerUid) && (
                <button
                  type="button"
                  aria-label="Сбросить фильтры"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedPlayerUid('');
                    if (onClearInitialPlayer) onClearInitialPlayer();
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {visibleTricks.length === 0 ? (
          <div className="nr-panel rounded-2xl p-8 text-center text-sm text-neutral-400">
            По этому фильтру трюки не найдены.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleTricks.map((t) => {
              const liveOwner = players.find((p) => p.uid === t.ownerUid);
              const ownerFrame = liveOwner ? getDefaultFrameForPlayer(liveOwner) : 'none';
              const ownerCustomFrame = parseCustomFrame(liveOwner?.customFrameJson);
              const ownerName = liveOwner?.nickname || t.ownerName;

              return (
                <article key={t.id} className="nr-panel rounded-2xl p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        if (liveOwner && onInspectPlayer) onInspectPlayer(liveOwner);
                      }}
                      className="flex items-center gap-3 min-w-0 text-left group"
                    >
                      <AvatarBox
                        src={liveOwner?.avatarUrl || t.ownerAvatar}
                        alt={ownerName}
                        frame={ownerFrame}
                        customFrame={ownerCustomFrame}
                        texture={getActiveTextureForPlayer(liveOwner)}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <h4 className="font-display font-bold text-base truncate group-hover:text-[var(--nr-accent-bright)] transition-colors">
                          {t.trickName}
                        </h4>
                        <div className="text-xs text-neutral-400 mt-0.5 flex flex-wrap items-center gap-1.5">
                          <span className="text-neutral-200 font-medium inline-flex items-center gap-1">
                            {ownerName}
                            {liveOwner?.role === 'super_admin' && (
                              <VerifiedBadge color={liveOwner.verifiedColor || 'blue'} size="xs" />
                            )}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatShortTime(t.createdAt)}</span>
                        </div>
                      </div>
                    </button>
                    <div className="text-xs font-medium shrink-0 flex items-center gap-1.5">
                      {t.status === 'approved' && (
                        <span className="text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          +{t.pointsAwarded} б.
                        </span>
                      )}
                      {t.status === 'pending' && (
                        <span className="text-amber-300 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          На проверке
                        </span>
                      )}
                      {t.status === 'rejected' && (
                        <span className="text-red-400 flex items-center gap-1">
                          <XCircle className="w-3.5 h-3.5" />
                          Отклонено
                        </span>
                      )}
                    </div>
                  </div>

                  <MediaPlayer url={t.videoUrl} title={t.trickName} compact />

                  {t.description && <p className="text-xs text-neutral-300">{t.description}</p>}

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400 pt-2 border-t border-white/10">
                    <span>
                      {t.autoRatedByAi
                        ? 'Оценено ИИ автоматически'
                        : t.reviewedByName
                          ? `Проверил: ${t.reviewedByName}`
                          : 'Ожидает проверки админа'}
                    </span>
                    {t.tokensAwarded > 0 && (
                      <span className="text-amber-300 font-mono-num">+{t.tokensAwarded} NT</span>
                    )}
                  </div>
                  {(t.aiReason || t.reviewNote) && (
                    <p className="text-xs text-neutral-300 bg-black/30 rounded-lg px-3 py-2 border border-white/5">
                      {t.reviewNote || t.aiReason}
                    </p>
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
