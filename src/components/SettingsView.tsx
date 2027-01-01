import React, { useRef, useState } from 'react';
import { Bell, Check, KeyRound, Loader2, Lock, Palette, Snowflake, Upload, User } from 'lucide-react';
import {
  DEFAULT_AVATARS,
  NOOMIFROZ_THEME,
  REGULAR_THEMES,
  getActiveTextureForPlayer,
  getDefaultFrameForPlayer,
  isNewYearThemeAvailable,
  parseCustomFrame,
  type KeyRequest,
  type PlayerProfile,
  type ThemeId,
} from '../types/noomi';
import { stretchImageToSquareJpeg, uploadMediaFile } from '../lib/upload';
import { AvatarBox } from './AvatarBox';

interface SettingsViewProps {
  currentUser: PlayerProfile | null;
  activeTheme: ThemeId;
  myKeyRequests: KeyRequest[];
  onChangeTheme: (theme: ThemeId) => Promise<void>;
  onSaveProfile: (payload: {
    nickname: string;
    customTag: string;
    avatarUrl: string;
  }) => Promise<void>;
  onRequestRainbowKey: () => Promise<void>;
  onActivateRainbowKey: (keyCode: string) => Promise<void>;
  onSignInPrompt: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  currentUser,
  activeTheme,
  myKeyRequests,
  onChangeTheme,
  onSaveProfile,
  onRequestRainbowKey,
  onActivateRainbowKey,
  onSignInPrompt,
}) => {
  const [subTab, setSubTab] = useState<'themes' | 'profile'>('themes');
  const [nickname, setNickname] = useState(currentUser?.nickname || '');
  const [customTag, setCustomTag] = useState(currentUser?.customTag || '');
  const [avatarUrl, setAvatarUrl] = useState(currentUser?.avatarUrl || DEFAULT_AVATARS[0]);
  const [keyInput, setKeyInput] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (currentUser) {
      setNickname(currentUser.nickname);
      setCustomTag(currentUser.customTag);
      setAvatarUrl(currentUser.avatarUrl || DEFAULT_AVATARS[0]);
    }
  }, [currentUser]);

  const rainbowUnlocked =
    currentUser?.role === 'super_admin' ||
    (currentUser?.unlockedThemes.includes('rainbow') ?? false);

  const pendingKeyRequest = myKeyRequests.find((r) => r.status === 'pending');
  const latestApprovedKey = myKeyRequests.find((r) => r.status === 'approved' && r.issuedKey);

  const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type && !file.type.startsWith('image/')) {
      setMsg({ type: 'err', text: 'Пожалуйста, выберите фото из галереи.' });
      return;
    }
    setUploadingAvatar(true);
    setMsg(null);
    try {
      let fileToUpload: File = file;
      try {
        fileToUpload = await stretchImageToSquareJpeg(file, 256);
      } catch {
        // Fallback to original file if canvas decode fails
      }
      const res = await uploadMediaFile(fileToUpload);
      setAvatarUrl(res.url);

      if (currentUser) {
        await onSaveProfile({
          nickname: (nickname || currentUser.nickname).trim() || currentUser.nickname,
          customTag: customTag.trim(),
          avatarUrl: res.url,
        });
        setMsg({ type: 'ok', text: 'Аватарка из галереи загружена, растянута до 1×1 и сразу сохранена!' });
      } else {
        setMsg({ type: 'ok', text: 'Аватарка загружена (гостевой режим — войдите через Google для сохранения).' });
      }
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Ошибка загрузки аватарки.' });
    } finally {
      setUploadingAvatar(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onSignInPrompt();
      return;
    }
    if (!nickname.trim()) {
      setMsg({ type: 'err', text: 'Никнейм не может быть пустым.' });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      await onSaveProfile({
        nickname: nickname.trim(),
        customTag: customTag.trim(),
        avatarUrl: avatarUrl.trim(),
      });
      setMsg({ type: 'ok', text: 'Профиль сохранён!' });
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Ошибка сохранения профиля.' });
    } finally {
      setBusy(false);
    }
  };

  const handleActivateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onSignInPrompt();
      return;
    }
    if (!keyInput.trim()) return;
    setBusy(true);
    setMsg(null);
    try {
      await onActivateRainbowKey(keyInput.trim().toUpperCase());
      setKeyInput('');
      setMsg({ type: 'ok', text: 'Радужная тема успешно разблокирована и активирована!' });
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Ключ не подходит или уже использован.' });
    } finally {
      setBusy(false);
    }
  };

  const enablePushPermission = async () => {
    if (!('Notification' in window)) {
      setMsg({ type: 'err', text: 'Ваш браузер не поддерживает push-уведомления.' });
      return;
    }
    const perm = await Notification.requestPermission();
    setMsg({
      type: perm === 'granted' ? 'ok' : 'err',
      text: perm === 'granted' ? 'Push-уведомления включены!' : 'Уведомления отклонены браузером.',
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Bar: Themes Tab + Special Standalone NoomiFroz Theme Button RIGHT NEXT TO IT + Profile Tab */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--nr-surface)] border border-white/10">
          <button
            type="button"
            onClick={() => setSubTab('themes')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 whitespace-nowrap ${
              subTab === 'themes' ? 'bg-[var(--nr-accent)] text-white' : 'text-neutral-300 hover:text-white'
            }`}
          >
            <Palette className="w-4 h-4" />
            Темы оформления
          </button>
          <button
            type="button"
            onClick={() => setSubTab('profile')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 whitespace-nowrap ${
              subTab === 'profile' ? 'bg-[var(--nr-accent)] text-white' : 'text-neutral-300 hover:text-white'
            }`}
          >
            <User className="w-4 h-4" />
            Профиль и аватарка
          </button>
        </div>

        {/* Special standalone NoomiFroz theme right next to the regular Themes tab */}
        <button
          type="button"
          onClick={() => void onChangeTheme('noomifroz')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all whitespace-nowrap ${
            activeTheme === 'noomifroz'
              ? 'border-sky-300 bg-sky-500/25 text-sky-100 shadow-[0_0_24px_rgba(125,211,252,0.45)]'
              : 'border-sky-400/40 bg-sky-950/50 text-sky-200 hover:bg-sky-900/60 hover:border-sky-300'
          }`}
        >
          <Snowflake className="w-4 h-4 text-sky-300" />
          NoomiFroz🧊
        </button>

        <button
          type="button"
          onClick={enablePushPermission}
          className="ml-auto px-3.5 py-2 rounded-lg border border-white/15 bg-black/35 text-xs text-neutral-300 hover:text-white flex items-center gap-1.5 whitespace-nowrap"
        >
          <Bell className="w-3.5 h-3.5" />
          Push-уведомления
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

      {subTab === 'themes' ? (
        <div className="space-y-6">
          {/* Special NoomiFroz Highlight Note */}
          <div className="rounded-2xl p-5 border border-sky-400/40 bg-gradient-to-r from-sky-950/70 via-slate-900/70 to-sky-950/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-base font-display font-bold text-sky-100 flex items-center gap-2">
                <Snowflake className="w-4 h-4 text-sky-300" />
                Особая тема «{NOOMIFROZ_THEME.name}🧊»
              </h3>
              <p className="text-xs text-sky-200/80">{NOOMIFROZ_THEME.description}</p>
            </div>
            <button
              type="button"
              onClick={() => void onChangeTheme(activeTheme === 'noomifroz' ? 'crimson' : 'noomifroz')}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-sky-500/25 border border-sky-300/60 text-sky-100 hover:bg-sky-400/30 whitespace-nowrap"
            >
              {activeTheme === 'noomifroz' ? 'Вернуть стандартную' : 'Включить лёд и снег'}
            </button>
          </div>

          {/* Free New Year Holiday Banner */}
          {isNewYearThemeAvailable() && (
            <div className="rounded-2xl p-5 border border-yellow-400/45 bg-gradient-to-r from-emerald-950/80 via-red-950/55 to-amber-950/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-base font-display font-bold text-yellow-200">
                  Бесплатная новогодняя тема · до 31 января
                </h3>
                <p className="text-xs text-amber-100/85">
                  Праздничное сочетание хвои, рубиновых огней и золотых искр доступно всем бесплатно до 31 января.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void onChangeTheme(activeTheme === 'newyear' ? 'crimson' : 'newyear')}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-red-600/85 border border-yellow-300/60 text-white hover:bg-red-500 whitespace-nowrap"
              >
                {activeTheme === 'newyear' ? 'Выключить новогоднюю' : 'Включить бесплатно'}
              </button>
            </div>
          )}

          {/* Regular Color Themes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {REGULAR_THEMES.filter((t) => t.id !== 'newyear' || isNewYearThemeAvailable()).map((theme) => {
              const isSelected = activeTheme === theme.id;
              const isLocked = Boolean(theme.lockedByKey) && !rainbowUnlocked;

              return (
                <div
                  key={theme.id}
                  className={`nr-panel rounded-2xl p-5 flex flex-col justify-between gap-4 ${
                    theme.id === 'rainbow' && isSelected ? 'nr-rainbow-border border-2' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className="w-10 h-10 rounded-xl shrink-0 border border-white/20"
                      style={{ background: theme.swatch }}
                    />
                    <div className="min-w-0">
                      <h4 className={`font-display font-bold text-sm ${theme.id === 'rainbow' ? 'nr-rainbow-text' : ''}`}>
                        {theme.name}
                      </h4>
                      <p className="text-xs text-[var(--nr-text-muted)] mt-0.5">{theme.description}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isLocked || isSelected}
                    onClick={() => void onChangeTheme(theme.id)}
                    className={`w-full py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60 ${
                      isSelected
                        ? 'bg-emerald-600/30 border border-emerald-500/50 text-emerald-200'
                        : isLocked
                          ? 'bg-black/40 border border-white/10 text-neutral-400'
                          : 'border border-white/15 bg-black/40 text-white hover:border-[var(--nr-accent-bright)]'
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Активна
                      </>
                    ) : isLocked ? (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        Нужен одноразовый ключ
                      </>
                    ) : (
                      'Выбрать тему'
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Rainbow Theme Key Request & Activation */}
          <div className="nr-panel-glow rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-[var(--nr-accent-bright)]" />
              <h3 className="text-lg font-display font-bold">
                Ключ к радужной теме (одноразовый ИИ-ключ)
              </h3>
            </div>
            <p className="text-xs text-[var(--nr-text-muted)]">
              Каждый ключ уникален, генерируется ИИ по разрешению главного админа и работает строго на 1 активацию.
            </p>

            {rainbowUnlocked ? (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/35 px-4 py-3 text-xs text-emerald-200">
                Радужная тема уже открыта на вашем аккаунте! Вы можете включать её в любое время.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-3">
                  <button
                    type="button"
                    disabled={busy || Boolean(pendingKeyRequest)}
                    onClick={async () => {
                      if (!currentUser) {
                        onSignInPrompt();
                        return;
                      }
                      setBusy(true);
                      setMsg(null);
                      try {
                        await onRequestRainbowKey();
                        setMsg({ type: 'ok', text: 'Запрос на ключ отправлен главному админу!' });
                      } catch (err) {
                        setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Ошибка запроса.' });
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="nr-btn-primary w-full py-2.5 px-4 rounded-lg text-xs font-semibold disabled:opacity-50"
                  >
                    {pendingKeyRequest
                      ? 'Запрос на проверке у главного админа'
                      : 'Попросить ключ у главного админа'}
                  </button>

                  {latestApprovedKey && (
                    <div className="rounded-lg border border-amber-400/40 bg-amber-950/35 px-3.5 py-2.5 text-xs space-y-1">
                      <div className="text-amber-300 font-semibold">Главный админ выдал вам ключ:</div>
                      <div className="font-mono-num text-sm text-white select-all break-all">
                        {latestApprovedKey.issuedKey}
                      </div>
                      {latestApprovedKey.aiNote && (
                        <div className="text-neutral-300">{latestApprovedKey.aiNote}</div>
                      )}
                    </div>
                  )}
                </div>

                <form onSubmit={handleActivateKey} className="space-y-2.5">
                  <label className="block text-xs text-neutral-300">
                    Введите ваш одноразовый ключ
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={keyInput}
                      onChange={(e) => setKeyInput(e.target.value)}
                      placeholder="NR-PRISM-XXXX-XXXX"
                      className="flex-1 px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-xs font-mono-num text-white focus:outline-none focus:border-[var(--nr-accent-bright)]"
                    />
                    <button
                      type="submit"
                      disabled={busy || !keyInput.trim()}
                      className="px-4 py-2 rounded-lg border border-[var(--nr-border)] bg-[var(--nr-accent-soft)] text-xs font-semibold text-white hover:brightness-110 disabled:opacity-40 whitespace-nowrap"
                    >
                      Активировать
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      ) : (
        <form onSubmit={handleSave} className="nr-panel-glow rounded-2xl p-6 max-w-2xl space-y-5">
          <h3 className="text-lg font-display font-bold">Профиль игрока и растяжка аватарки 1×1</h3>
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <AvatarBox
              src={avatarUrl}
              alt={nickname || 'Аватар'}
              frame={currentUser ? getDefaultFrameForPlayer(currentUser) : 'none'}
              customFrame={parseCustomFrame(currentUser?.customFrameJson)}
              texture={getActiveTextureForPlayer(currentUser)}
              size="xl"
            />
            <div className="space-y-2 text-xs text-neutral-300 flex-1 w-full">
              <p>
                Любая аватарка всегда автоматически <strong className="text-white">растягивается ровно до 1×1</strong> (без обрезки).
              </p>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarFile}
                className="hidden"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={uploadingAvatar}
                  onClick={() => fileRef.current?.click()}
                  className="nr-btn-primary px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
                >
                  {uploadingAvatar ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  {uploadingAvatar ? 'Загрузка...' : 'Выбрать из галереи'}
                </button>
                {DEFAULT_AVATARS.map((preset, i) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={async () => {
                      setAvatarUrl(preset);
                      if (currentUser) {
                        await onSaveProfile({
                          nickname: (nickname || currentUser.nickname).trim() || currentUser.nickname,
                          customTag: customTag.trim(),
                          avatarUrl: preset,
                        });
                        setMsg({ type: 'ok', text: `Аватарка «Арт #${i + 1}» сохранена!` });
                      }
                    }}
                    className="px-3 py-2 rounded-lg border border-white/15 bg-black/35 text-xs text-neutral-300 hover:text-white"
                  >
                    Арт #{i + 1}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-neutral-400">
                Поддерживаются любые фото из галереи — URL-ссылка больше не нужна.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-neutral-300 mb-1.5">Никнейм</label>
              <input
                type="text"
                maxLength={40}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-black/45 border border-white/15 text-sm text-white focus:outline-none focus:border-[var(--nr-accent-bright)]"
              />
            </div>
            <div>
              <label className="block text-xs text-neutral-300 mb-1.5">
                Свой тег (например: Pro, FlipMaster)
              </label>
              <input
                type="text"
                maxLength={24}
                value={customTag}
                onChange={(e) => setCustomTag(e.target.value)}
                placeholder="Ваш тег..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-black/45 border border-white/15 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[var(--nr-accent-bright)]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy || uploadingAvatar}
            className="nr-btn-primary px-5 py-2.5 rounded-lg text-sm font-semibold disabled:opacity-50"
          >
            {currentUser ? 'Сохранить профиль' : 'Войти через Google'}
          </button>
        </form>
      )}
    </div>
  );
};
