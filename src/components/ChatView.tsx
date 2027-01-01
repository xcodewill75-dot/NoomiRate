import React, { useEffect, useRef, useState } from 'react';
import { Image as ImageIcon, Loader2, Reply, Send, Trash2, Video, X } from 'lucide-react';
import {
  canManageDuelsAndMail,
  getActiveTextureForPlayer,
  getDefaultFrameForPlayer,
  getNoomiFaceLevel,
  getRoleLabel,
  parseCustomFrame,
  type ChatMessage,
  type PlayerProfile,
} from '../types/noomi';
import { formatShortTime, uploadMediaFile } from '../lib/upload';
import { AvatarBox } from './AvatarBox';
import { MediaPlayer } from './MediaPlayer';

import { VerifiedBadge } from './VerifiedBadge';

interface ChatViewProps {
  currentUser: PlayerProfile | null;
  players: PlayerProfile[];
  messages: ChatMessage[];
  onSendMessage: (payload: {
    text: string;
    mediaUrl: string;
    mediaKind: 'none' | 'image' | 'video';
    replyToName: string;
    replyToText: string;
  }) => Promise<void>;
  onDeleteMessage: (msgId: string) => Promise<void>;
  onSignInPrompt: () => void;
}

const QUICK_EMOJIS = ['🔥', '🧊', '🏆', '👑', '⚡', '🎯', '👏', '😂'];

export const ChatView: React.FC<ChatViewProps> = ({
  currentUser,
  players,
  messages,
  onSendMessage,
  onDeleteMessage,
  onSignInPrompt,
}) => {
  const [text, setText] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaKind, setMediaKind] = useState<'none' | 'image' | 'video'>('none');
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const isAdmin = currentUser ? canManageDuelsAndMail(currentUser.role) : false;

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const res = await uploadMediaFile(file);
      setMediaUrl(res.url);
      setMediaKind(res.kind);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки файла.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onSignInPrompt();
      return;
    }
    if (!text.trim() && !mediaUrl) return;
    setSending(true);
    setError(null);
    try {
      await onSendMessage({
        text: text.trim(),
        mediaUrl,
        mediaKind,
        replyToName: replyTo?.senderName || '',
        replyToText: replyTo ? (replyTo.text || '[Медиа]').slice(0, 120) : '',
      });
      setText('');
      setMediaUrl('');
      setMediaKind('none');
      setReplyTo(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось отправить сообщение.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="nr-panel-glow rounded-2xl overflow-hidden flex flex-col h-[calc(100vh-190px)] min-h-[540px]">
      {/* Chat Header */}
      <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-display font-bold">Главный чат NoomiRate</h2>
          <p className="text-xs text-[var(--nr-text-muted)]">
            Общайтесь, кидайте фото, видео трюков и обсуждайте дуэли
          </p>
        </div>
        <span className="text-xs font-mono-num text-[var(--nr-text-muted)]">
          {messages.length} сообщений
        </span>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-sm text-neutral-400">
            Чат пока пуст. Напишите первое сообщение!
          </div>
        ) : (
          messages.map((m) => {
            const isMine = currentUser?.uid === m.senderUid;
            const eloInfo = getNoomiFaceLevel(m.senderElo);
            const liveSender = players.find((p) => p.uid === m.senderUid);
            const isSuperSender = (liveSender?.role || m.senderRole) === 'super_admin';

            return (
              <div
                key={m.id}
                className={`flex gap-3 group ${isMine ? 'flex-row-reverse' : 'flex-row'}`}
              >
                <AvatarBox
                  src={liveSender?.avatarUrl || m.senderAvatar}
                  alt={m.senderName}
                  frame={liveSender ? getDefaultFrameForPlayer(liveSender) : m.senderFrame}
                  customFrame={parseCustomFrame(liveSender?.customFrameJson)}
                  texture={getActiveTextureForPlayer(liveSender)}
                  size="sm"
                />
                <div className={`max-w-[78%] space-y-1 ${isMine ? 'items-end flex flex-col' : ''}`}>
                  <div className={`flex flex-wrap items-center gap-1.5 text-xs ${isMine ? 'justify-end' : ''}`}>
                    <span className="font-semibold text-white inline-flex items-center gap-1">
                      {m.senderName}
                      {isSuperSender && (
                        <VerifiedBadge color={liveSender?.verifiedColor || 'blue'} size="xs" />
                      )}
                    </span>
                    {m.senderTag && (
                      <span className="text-[var(--nr-accent-bright)]">{m.senderTag}</span>
                    )}
                    <span className="text-neutral-500">·</span>
                    <span className="text-neutral-400">{getRoleLabel(m.senderRole)}</span>
                    <span className="text-neutral-500">·</span>
                    <span className="text-neutral-400 font-mono-num">Ур.{eloInfo.level}</span>
                    <span className="text-neutral-500">{formatShortTime(m.createdAt)}</span>
                  </div>

                  <div
                    className={`rounded-2xl px-4 py-2.5 space-y-2 border ${
                      isMine
                        ? 'bg-[var(--nr-accent-soft)] border-[var(--nr-border)] text-white'
                        : 'bg-black/40 border-white/10 text-neutral-100'
                    }`}
                  >
                    {m.replyToName && (
                      <div className="text-[11px] text-neutral-300 bg-black/35 rounded-lg px-2.5 py-1.5 border border-white/10">
                        <span className="font-semibold text-[var(--nr-accent-bright)]">
                          {m.replyToName}:
                        </span>{' '}
                        {m.replyToText}
                      </div>
                    )}

                    {m.text && <p className="text-sm whitespace-pre-wrap break-words">{m.text}</p>}

                    {m.mediaUrl && m.mediaKind === 'image' && (
                      <img
                        src={m.mediaUrl}
                        alt="Вложение"
                        referrerPolicy="no-referrer"
                        className="max-h-72 rounded-lg object-contain border border-white/10"
                      />
                    )}

                    {m.mediaUrl && m.mediaKind === 'video' && (
                      <div className="w-full min-w-[240px] max-w-sm">
                        <MediaPlayer url={m.mediaUrl} title={`Видео от ${m.senderName}`} compact />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                    {currentUser && (
                      <button
                        type="button"
                        onClick={() => setReplyTo(m)}
                        className="text-[11px] text-neutral-400 hover:text-white flex items-center gap-1"
                      >
                        <Reply className="w-3 h-3" />
                        Ответить
                      </button>
                    )}
                    {(isMine || isAdmin) && (
                      <button
                        type="button"
                        onClick={() => onDeleteMessage(m.id)}
                        className="text-[11px] text-neutral-400 hover:text-red-400 flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        Удалить
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      {/* Composer */}
      <form onSubmit={handleSend} className="p-4 border-t border-white/10 bg-black/30 space-y-3">
        {replyTo && (
          <div className="flex items-center justify-between gap-2 text-xs bg-black/45 rounded-lg px-3 py-2 border border-white/10">
            <span className="truncate text-neutral-300">
              Ответ для <strong className="text-white">{replyTo.senderName}</strong>: {replyTo.text || '[Медиа]'}
            </span>
            <button type="button" onClick={() => setReplyTo(null)} className="text-neutral-400 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {mediaUrl && (
          <div className="flex items-center justify-between gap-3 bg-black/45 rounded-lg px-3 py-2 border border-[var(--nr-border)] text-xs">
            <span className="truncate flex items-center gap-2 text-neutral-200">
              {mediaKind === 'image' ? <ImageIcon className="w-4 h-4" /> : <Video className="w-4 h-4" />}
              Вложение готово к отправке
            </span>
            <button
              type="button"
              onClick={() => {
                setMediaUrl('');
                setMediaKind('none');
              }}
              className="text-neutral-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {error && <div className="text-xs text-red-400">{error}</div>}

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {QUICK_EMOJIS.map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => setText((prev) => `${prev}${em}`)}
              className="px-2 py-1 rounded-md bg-white/5 hover:bg-white/15 text-sm shrink-0"
            >
              {em}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/*,video/mp4,video/webm,video/quicktime,video/ogg"
            onChange={handleUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading || !currentUser}
            onClick={() => fileRef.current?.click()}
            title="Прикрепить фото или видео"
            className="p-2.5 rounded-lg border border-white/15 bg-black/40 text-neutral-300 hover:text-white hover:border-[var(--nr-accent-bright)] shrink-0 disabled:opacity-40"
          >
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4" />}
          </button>

          <input
            type="text"
            value={text}
            maxLength={1000}
            onChange={(e) => setText(e.target.value)}
            placeholder={
              currentUser ? 'Написать сообщение...' : 'Войдите через Google, чтобы писать в чат'
            }
            className="flex-1 px-3.5 py-2.5 rounded-lg bg-black/45 border border-white/15 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[var(--nr-accent-bright)]"
          />

          <button
            type="submit"
            disabled={sending || uploading || (!text.trim() && !mediaUrl && Boolean(currentUser))}
            className="nr-btn-primary px-4 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-1.5 shrink-0 disabled:opacity-40"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span className="hidden sm:inline">{currentUser ? 'Отправить' : 'Войти'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
