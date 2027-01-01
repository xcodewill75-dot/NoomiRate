import React, { useState } from 'react';
import { Bot, Check, Coins, Gift, KeyRound, Loader2, Mail, Shield, Trash2, Users, X, Zap } from 'lucide-react';
import {
  FRAME_CATALOG,
  VERIFIED_BADGE_COLORS,
  calculateNoomiTokens,
  getActiveTextureForPlayer,
  getDefaultFrameForPlayer,
  getNoomiFaceLevel,
  getRoleLabel,
  parseCustomFrame,
  type AdminMail,
  type FrameId,
  type KeyRequest,
  type PlayerProfile,
  type TrickSubmission,
  type TrickTemplate,
  type UserRole,
  type VerifiedBadgeColor,
} from '../types/noomi';
import { formatShortTime } from '../lib/upload';
import { AvatarBox } from './AvatarBox';
import { MediaPlayer } from './MediaPlayer';
import { VerifiedBadge } from './VerifiedBadge';

interface AdminViewProps {
  currentUser: PlayerProfile;
  players: PlayerProfile[];
  tricks: TrickSubmission[];
  templates: TrickTemplate[];
  keyRequests: KeyRequest[];
  mails: AdminMail[];
  onApproveTrick: (trick: TrickSubmission, points: number, note: string, saveTemplate: boolean) => Promise<void>;
  onRejectTrick: (trick: TrickSubmission, note: string) => Promise<void>;
  onChangeRole: (target: PlayerProfile, newRole: UserRole) => Promise<void>;
  onGiftFrame: (target: PlayerProfile, frameId: FrameId) => Promise<void>;
  onSaveTemplate: (trickName: string, points: number, notes: string) => Promise<void>;
  onDeleteTemplate: (templateId: string) => Promise<void>;
  onApproveKeyRequest: (req: KeyRequest) => Promise<string>;
  onRejectKeyRequest: (req: KeyRequest) => Promise<void>;
  onReplyMail: (mail: AdminMail, reply: string) => Promise<void>;
  onChangeVerifiedColor: (color: VerifiedBadgeColor) => Promise<void>;
  onAdjustTokens: (target: PlayerProfile, delta: number) => Promise<void>;
  onAdjustElo: (target: PlayerProfile, nextElo: number) => Promise<void>;
}

export const AdminView: React.FC<AdminViewProps> = ({
  currentUser,
  players,
  tricks,
  templates,
  keyRequests,
  mails,
  onApproveTrick,
  onRejectTrick,
  onChangeRole,
  onGiftFrame,
  onSaveTemplate,
  onDeleteTemplate,
  onApproveKeyRequest,
  onRejectKeyRequest,
  onReplyMail,
  onChangeVerifiedColor,
  onAdjustTokens,
  onAdjustElo,
}) => {
  const isSuper = currentUser.role === 'super_admin';
  const isFullAdmin = isSuper || currentUser.role === 'admin';

  const [tab, setTab] = useState<'tricks' | 'players' | 'ai' | 'keys' | 'mail'>('tricks');
  const [trickPoints, setTrickPoints] = useState<Record<string, string>>({});
  const [trickNotes, setTrickNotes] = useState<Record<string, string>>({});
  const [saveAsTemplate, setSaveAsTemplate] = useState<Record<string, boolean>>({});
  const [giftSelect, setGiftSelect] = useState<Record<string, FrameId>>({});
  const [tokenInputs, setTokenInputs] = useState<Record<string, string>>({});
  const [eloInputs, setEloInputs] = useState<Record<string, string>>({});
  const [selfTokenAmt, setSelfTokenAmt] = useState('500');
  const [selfEloAmt, setSelfEloAmt] = useState('120');
  const [mailReplies, setMailReplies] = useState<Record<string, string>>({});
  const [tplName, setTplName] = useState('');
  const [tplPoints, setTplPoints] = useState('150');
  const [tplNotes, setTplNotes] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const pendingTricks = tricks.filter((t) => t.status === 'pending');
  const pendingKeys = keyRequests.filter((k) => k.status === 'pending');
  const openMails = mails.filter((m) => m.status === 'open');

  return (
    <div className="space-y-6">
      <div className="nr-panel-glow rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-display font-bold flex items-center gap-2">
              <Shield className="w-6 h-6 text-[var(--nr-accent-bright)]" />
              <span>Панель управления ({getRoleLabel(currentUser.role)})</span>
              {isSuper && (
                <VerifiedBadge color={currentUser.verifiedColor || 'blue'} size="md" />
              )}
            </h2>
            <p className="text-xs text-[var(--nr-text-muted)] mt-1">
              Оценка трюков, обучение ИИ-судьи, назначение младших админов, подарки рамок, ключи и почта.
            </p>
          </div>
        </div>

        {/* Head Admin Verified Checkmark Color Picker */}
        {isSuper && (
          <div className="pt-4 border-t border-white/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-white flex items-center gap-2">
                <span>Цвет галочки главного админа:</span>
                <span className="inline-flex items-center gap-1.5 text-neutral-300">
                  {currentUser.nickname}
                  <VerifiedBadge color={currentUser.verifiedColor || 'blue'} size="sm" />
                </span>
              </div>
              <span className="text-[11px] text-neutral-400">
                По умолчанию синяя — можно сменить на радужную и другие цвета
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {VERIFIED_BADGE_COLORS.map((opt) => {
                const active = (currentUser.verifiedColor || 'blue') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={async () => {
                      await onChangeVerifiedColor(opt.id);
                      setStatusMsg(`Цвет галочки изменён на «${opt.label}».`);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-all whitespace-nowrap ${
                      active
                        ? 'border-white bg-white/15 text-white'
                        : 'border-white/10 bg-black/35 text-neutral-300 hover:border-white/35 hover:text-white'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full shrink-0 border border-white/25"
                      style={{ background: opt.swatch }}
                    />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Head Admin Quick Self-Grant: Coins & Elo */}
        {isSuper && (
          <div className="pt-4 border-t border-white/10 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl bg-black/35 border border-amber-400/25 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-amber-200 flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-amber-300" />
                  Выдать себе монеты (NoomiTokens)
                </span>
                <span className="font-mono-num text-amber-300 font-bold">{currentUser.tokens} NT</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={100000}
                  value={selfTokenAmt}
                  onChange={(e) => setSelfTokenAmt(e.target.value)}
                  className="w-24 px-2.5 py-1.5 rounded-lg bg-black/50 border border-white/15 text-xs font-mono-num text-white"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const amt = Math.max(1, Math.floor(Number(selfTokenAmt) || 0));
                    await onAdjustTokens(currentUser, amt);
                    setStatusMsg(`Себе выдано +${amt} NT!`);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-500/25 border border-amber-400/45 text-xs font-semibold text-amber-100 hover:bg-amber-500/35"
                >
                  + Выдать
                </button>
                {[100, 500, 1000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={async () => {
                      await onAdjustTokens(currentUser, preset);
                      setStatusMsg(`Себе выдано +${preset} NT!`);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-white/10 bg-white/5 text-[11px] font-mono-num text-neutral-200 hover:text-white hover:border-amber-400/40"
                  >
                    +{preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-black/35 border border-sky-400/25 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-sky-200 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-sky-300" />
                  Выдать себе Эло (NoomiFace)
                </span>
                <span className="font-mono-num text-sky-300 font-bold">
                  {currentUser.elo}/120 (Ур. {getNoomiFaceLevel(currentUser.elo).level})
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={selfEloAmt}
                  onChange={(e) => setSelfEloAmt(e.target.value)}
                  className="w-20 px-2.5 py-1.5 rounded-lg bg-black/50 border border-white/15 text-xs font-mono-num text-white"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const next = Math.max(0, Math.min(120, Math.floor(Number(selfEloAmt) || 0)));
                    await onAdjustElo(currentUser, next);
                    setStatusMsg(`Ваше Эло обновлено: ${next}/120.`);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-sky-500/25 border border-sky-400/45 text-xs font-semibold text-sky-100 hover:bg-sky-500/35"
                >
                  Задать Эло
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const next = Math.min(120, currentUser.elo + 20);
                    await onAdjustElo(currentUser, next);
                    setStatusMsg(`Себе выдано +20 эло (${next}/120).`);
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-white/10 bg-white/5 text-[11px] font-mono-num text-neutral-200 hover:text-white hover:border-sky-400/40"
                >
                  +20
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await onAdjustElo(currentUser, 120);
                    setStatusMsg('Установлено максимальное Эло: 120/120!');
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-white/10 bg-white/5 text-[11px] font-mono-num text-neutral-200 hover:text-white hover:border-sky-400/40"
                >
                  Макс 120
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--nr-surface)] border border-white/10 w-fit">
        <button
          type="button"
          onClick={() => setTab('tricks')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap ${
            tab === 'tricks' ? 'bg-[var(--nr-accent)] text-white' : 'text-neutral-300 hover:text-white'
          }`}
        >
          Трюки ({pendingTricks.length})
        </button>
        {isFullAdmin && (
          <button
            type="button"
            onClick={() => setTab('players')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 ${
              tab === 'players' ? 'bg-[var(--nr-accent)] text-white' : 'text-neutral-300 hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Игроки и роли
          </button>
        )}
        <button
          type="button"
          onClick={() => setTab('ai')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 ${
            tab === 'ai' ? 'bg-[var(--nr-accent)] text-white' : 'text-neutral-300 hover:text-white'
          }`}
        >
          <Bot className="w-3.5 h-3.5" />
          Обучение ИИ ({templates.length})
        </button>
        {isSuper && (
          <button
            type="button"
            onClick={() => setTab('keys')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 ${
              tab === 'keys' ? 'bg-[var(--nr-accent)] text-white' : 'text-neutral-300 hover:text-white'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            Ключи ({pendingKeys.length})
          </button>
        )}
        {isFullAdmin && (
          <button
            type="button"
            onClick={() => setTab('mail')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 ${
              tab === 'mail' ? 'bg-[var(--nr-accent)] text-white' : 'text-neutral-300 hover:text-white'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            Почта ({openMails.length})
          </button>
        )}
      </div>

      {statusMsg && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-4 py-2.5 text-xs text-emerald-200">
          {statusMsg}
        </div>
      )}

      {/* TAB: TRICKS REVIEW */}
      {tab === 'tricks' && (
        <div className="space-y-4">
          {pendingTricks.length === 0 ? (
            <div className="nr-panel rounded-2xl p-8 text-center text-sm text-neutral-400">
              Все трюки проверены! Новые заявки появятся здесь и пришлют push-уведомление.
            </div>
          ) : (
            pendingTricks.map((t) => {
              const pts = Math.max(0, Number(trickPoints[t.id] ?? '100') || 0);
              const tokens = calculateNoomiTokens(pts);
              const teachAi = saveAsTemplate[t.id] ?? true;

              return (
                <article key={t.id} className="nr-panel rounded-2xl p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display font-bold text-lg">{t.trickName}</h3>
                      <div className="text-xs text-neutral-400">
                        Игрок: <strong className="text-white">{t.ownerName}</strong> · {formatShortTime(t.createdAt)}
                      </div>
                    </div>
                    <span className="text-xs font-mono-num text-amber-300">
                      К выдаче: +{pts} б. · +{tokens} NT
                    </span>
                  </div>

                  <MediaPlayer url={t.videoUrl} title={t.trickName} compact />

                  {t.aiReason && (
                    <div className="rounded-lg bg-black/35 border border-white/10 px-3 py-2 text-xs text-neutral-300">
                      <span className="font-semibold text-[var(--nr-accent-bright)]">Заметка ИИ:</span> {t.aiReason}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <input
                      type="number"
                      min={0}
                      max={50000}
                      value={trickPoints[t.id] ?? '100'}
                      onChange={(e) => setTrickPoints((p) => ({ ...p, [t.id]: e.target.value }))}
                      placeholder="Баллы"
                      className="px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-xs font-mono-num text-white"
                    />
                    <input
                      type="text"
                      maxLength={400}
                      value={trickNotes[t.id] || ''}
                      onChange={(e) => setTrickNotes((p) => ({ ...p, [t.id]: e.target.value }))}
                      placeholder="Комментарий к оценке..."
                      className="md:col-span-2 px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
                    />
                  </div>

                  <label className="flex items-center gap-2 text-xs text-neutral-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={teachAi}
                      onChange={(e) => setSaveAsTemplate((p) => ({ ...p, [t.id]: e.target.checked }))}
                    />
                    Запомнить как эталон для ИИ (повторные видео этого трюка ИИ оценит сам)
                  </label>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={busyId === t.id}
                      onClick={async () => {
                        setBusyId(t.id);
                        try {
                          await onApproveTrick(t, pts, trickNotes[t.id] || '', teachAi);
                          setStatusMsg(`Трюк «${t.trickName}» оценён на ${pts} б. (+${tokens} NT).`);
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="nr-btn-primary px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Одобрить (+{pts} б.)
                    </button>
                    <button
                      type="button"
                      disabled={busyId === t.id}
                      onClick={async () => {
                        setBusyId(t.id);
                        try {
                          await onRejectTrick(t, trickNotes[t.id] || 'Отклонено администратором.');
                          setStatusMsg(`Трюк «${t.trickName}» отклонён.`);
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="px-4 py-2 rounded-lg border border-red-500/40 text-xs font-medium text-red-300 hover:bg-red-950/40 flex items-center gap-1.5"
                    >
                      <X className="w-3.5 h-3.5" />
                      Отклонить
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* TAB: PLAYERS, ROLES & GIFT FRAMES */}
      {tab === 'players' && isFullAdmin && (
        <div className="nr-panel rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 text-neutral-400">
                  <th className="py-3 px-4 font-medium">Игрок</th>
                  <th className="py-3 px-4 font-medium">Статистика</th>
                  <th className="py-3 px-4 font-medium">Роль</th>
                  {isSuper && <th className="py-3 px-4 font-medium">Монеты (NT)</th>}
                  {isSuper && <th className="py-3 px-4 font-medium">Эло (0–120)</th>}
                  {isSuper && <th className="py-3 px-4 font-medium">Подарить рамку</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {players.map((p) => (
                  <tr key={p.uid} className="hover:bg-white/[0.03]">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <AvatarBox
                          src={p.avatarUrl}
                          alt={p.nickname}
                          frame={getDefaultFrameForPlayer(p)}
                          customFrame={parseCustomFrame(p.customFrameJson)}
                          texture={getActiveTextureForPlayer(p)}
                          size="sm"
                        />
                        <div>
                          <div className="font-semibold text-white flex items-center gap-1">
                            <span>{p.nickname}</span>
                            {p.role === 'super_admin' && (
                              <VerifiedBadge color={p.verifiedColor || 'blue'} size="xs" />
                            )}
                          </div>
                          <div className="text-neutral-400">{p.customTag || getRoleLabel(p.role)}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono-num whitespace-nowrap">
                      <div>{p.points} б. · <span className="text-amber-300">{p.tokens} NT</span></div>
                      <div className="text-sky-300 text-[11px]">
                        {p.elo}/120 эло · Ур.{getNoomiFaceLevel(p.elo).level}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {p.role === 'super_admin' ? (
                        <span className="nr-rainbow-text font-semibold">Главный админ</span>
                      ) : (
                        <select
                          value={p.role}
                          onChange={async (e) => {
                            const role = e.target.value as UserRole;
                            await onChangeRole(p, role);
                            setStatusMsg(`Роль игрока ${p.nickname} обновлена: ${getRoleLabel(role)}.`);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
                        >
                          <option value="player">Игрок</option>
                          <option value="junior_admin">Младший админ</option>
                          {isSuper && <option value="admin">Обычный админ</option>}
                        </select>
                      )}
                    </td>
                    {isSuper && (
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={1}
                            max={100000}
                            value={tokenInputs[p.uid] ?? '100'}
                            onChange={(e) =>
                              setTokenInputs((prev) => ({ ...prev, [p.uid]: e.target.value }))
                            }
                            className="w-16 px-2 py-1 rounded-lg bg-black/50 border border-white/15 text-xs font-mono-num text-white"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              const amt = Math.max(1, Math.floor(Number(tokenInputs[p.uid] ?? '100') || 0));
                              await onAdjustTokens(p, amt);
                              setStatusMsg(`Игроку ${p.nickname} выдано +${amt} NT!`);
                            }}
                            className="px-2 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 hover:bg-amber-500/30 font-semibold whitespace-nowrap"
                          >
                            +NT
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const amt = Math.max(1, Math.floor(Number(tokenInputs[p.uid] ?? '100') || 0));
                              await onAdjustTokens(p, -amt);
                              setStatusMsg(`У игрока ${p.nickname} снято -${amt} NT.`);
                            }}
                            className="px-2 py-1 rounded-lg border border-white/15 text-neutral-300 hover:text-white"
                          >
                            −
                          </button>
                        </div>
                      </td>
                    )}
                    {isSuper && (
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={0}
                            max={120}
                            value={eloInputs[p.uid] ?? String(Math.min(120, p.elo + 20))}
                            onChange={(e) =>
                              setEloInputs((prev) => ({ ...prev, [p.uid]: e.target.value }))
                            }
                            className="w-14 px-2 py-1 rounded-lg bg-black/50 border border-white/15 text-xs font-mono-num text-white"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              const next = Math.max(
                                0,
                                Math.min(120, Math.floor(Number(eloInputs[p.uid] ?? p.elo + 20) || 0)),
                              );
                              await onAdjustElo(p, next);
                              setStatusMsg(`Эло игрока ${p.nickname} установлено: ${next}/120.`);
                            }}
                            className="px-2 py-1 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-200 hover:bg-sky-500/30 font-semibold whitespace-nowrap"
                          >
                            ОК
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const next = Math.min(120, p.elo + 20);
                              await onAdjustElo(p, next);
                              setStatusMsg(`Игроку ${p.nickname} выдано +20 эло (${next}/120).`);
                            }}
                            className="px-2 py-1 rounded-lg border border-sky-400/30 text-sky-200 hover:bg-sky-500/20 whitespace-nowrap"
                          >
                            +20
                          </button>
                        </div>
                      </td>
                    )}
                    {isSuper && (
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <select
                            value={giftSelect[p.uid] || 'icicles'}
                            onChange={(e) =>
                              setGiftSelect((prev) => ({ ...prev, [p.uid]: e.target.value as FrameId }))
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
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
                              const fId = giftSelect[p.uid] || 'icicles';
                              await onGiftFrame(p, fId);
                              setStatusMsg(`Рамка подарена игроку ${p.nickname}!`);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[var(--nr-accent-soft)] border border-[var(--nr-border)] text-white hover:brightness-110 flex items-center gap-1 whitespace-nowrap"
                          >
                            <Gift className="w-3.5 h-3.5" />
                            Подарить
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: AI TRAINING TEMPLATES */}
      {tab === 'ai' && (
        <div className="space-y-5">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!tplName.trim()) return;
              await onSaveTemplate(tplName.trim(), Math.max(0, Number(tplPoints) || 0), tplNotes.trim());
              setTplName('');
              setTplNotes('');
              setStatusMsg('Эталон трюка добавлен для ИИ!');
            }}
            className="nr-panel rounded-2xl p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
          >
            <div className="md:col-span-4">
              <label className="block text-xs text-neutral-300 mb-1">Трюк (напр. 1620)</label>
              <input
                type="text"
                value={tplName}
                onChange={(e) => setTplName(e.target.value)}
                placeholder="1620"
                className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs text-neutral-300 mb-1">Баллы</label>
              <input
                type="number"
                min={0}
                max={50000}
                value={tplPoints}
                onChange={(e) => setTplPoints(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-xs font-mono-num text-white"
              />
            </div>
            <div className="md:col-span-4">
              <label className="block text-xs text-neutral-300 mb-1">Критерии для ИИ</label>
              <input
                type="text"
                value={tplNotes}
                onChange={(e) => setTplNotes(e.target.value)}
                placeholder="Чистое приземление..."
                className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
              />
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                className="nr-btn-primary w-full py-2 px-3 rounded-lg text-xs font-semibold"
              >
                Добавить
              </button>
            </div>
          </form>

          <div className="nr-panel rounded-2xl divide-y divide-white/10">
            {templates.length === 0 ? (
              <div className="p-6 text-center text-xs text-neutral-400">
                Эталонов пока нет.
              </div>
            ) : (
              templates.map((tpl) => (
                <div key={tpl.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-white">{tpl.trickName}</div>
                    <div className="text-neutral-400">{tpl.notes || 'Без заметок'}</div>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="font-mono-num font-bold text-white">
                      {tpl.points} б. · +{calculateNoomiTokens(tpl.points)} NT
                    </span>
                    {isFullAdmin && (
                      <button
                        type="button"
                        onClick={() => onDeleteTemplate(tpl.id)}
                        className="text-neutral-500 hover:text-red-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB: AI KEY REQUESTS (HEAD ADMIN) */}
      {tab === 'keys' && isSuper && (
        <div className="space-y-3">
          {keyRequests.length === 0 ? (
            <div className="nr-panel rounded-2xl p-8 text-center text-sm text-neutral-400">
              Запросов на радужные ключи пока нет.
            </div>
          ) : (
            keyRequests.map((kr) => (
              <div key={kr.id} className="nr-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="font-semibold text-sm">{kr.requesterName}</div>
                  <div className="text-xs text-neutral-400">
                    Радужная тема · {kr.status === 'pending' ? 'Ожидает решения' : kr.status === 'approved' ? 'Ключ выдан' : 'Отклонён'} · {formatShortTime(kr.createdAt)}
                  </div>
                  {kr.issuedKey && (
                    <div className="text-xs font-mono-num text-amber-300 mt-1 select-all">
                      {kr.issuedKey}
                    </div>
                  )}
                </div>
                {kr.status === 'pending' && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === kr.id}
                      onClick={async () => {
                        setBusyId(kr.id);
                        try {
                          const generated = await onApproveKeyRequest(kr);
                          setStatusMsg(`Создан уникальный ИИ-ключ: ${generated}`);
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="nr-btn-primary px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5"
                    >
                      {busyId === kr.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <KeyRound className="w-3.5 h-3.5" />}
                      Разрешить и создать ИИ-ключ
                    </button>
                    <button
                      type="button"
                      onClick={() => onRejectKeyRequest(kr)}
                      className="px-3 py-2 rounded-lg border border-white/15 text-xs text-neutral-300 hover:text-white"
                    >
                      Отклонить
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: PLAYER MAIL */}
      {tab === 'mail' && isFullAdmin && (
        <div className="space-y-4">
          {mails.length === 0 ? (
            <div className="nr-panel rounded-2xl p-8 text-center text-sm text-neutral-400">
              Входящих писем пока нет.
            </div>
          ) : (
            mails.map((mail) => (
              <article key={mail.id} className="nr-panel rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="font-semibold text-sm">{mail.subject}</h4>
                    <div className="text-xs text-neutral-400">
                      От: {mail.senderName} · {formatShortTime(mail.createdAt)}
                    </div>
                  </div>
                  <span className="text-xs text-neutral-300">
                    {mail.status === 'open' ? 'Открыто' : 'Есть ответ'}
                  </span>
                </div>
                <p className="text-xs text-neutral-200 whitespace-pre-wrap">{mail.message}</p>
                {mail.adminReply && (
                  <div className="rounded-lg bg-emerald-950/35 border border-emerald-500/30 px-3 py-2 text-xs text-emerald-100">
                    <strong>Ваш ответ:</strong> {mail.adminReply}
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={mailReplies[mail.id] || ''}
                    onChange={(e) => setMailReplies((prev) => ({ ...prev, [mail.id]: e.target.value }))}
                    placeholder="Написать ответ игроку..."
                    className="flex-1 px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const reply = (mailReplies[mail.id] || '').trim();
                      if (!reply) return;
                      await onReplyMail(mail, reply);
                      setMailReplies((prev) => ({ ...prev, [mail.id]: '' }));
                      setStatusMsg('Ответ отправлен игроку.');
                    }}
                    className="nr-btn-primary px-4 py-2 rounded-lg text-xs font-semibold"
                  >
                    Ответить
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      )}
    </div>
  );
};
