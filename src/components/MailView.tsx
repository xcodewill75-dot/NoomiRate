import React, { useState } from 'react';
import { Loader2, Mail, Send } from 'lucide-react';
import type { AdminMail, PlayerProfile } from '../types/noomi';
import { formatShortTime } from '../lib/upload';

interface MailViewProps {
  currentUser: PlayerProfile | null;
  myMails: AdminMail[];
  onSendMail: (payload: {
    category: AdminMail['category'];
    subject: string;
    message: string;
  }) => Promise<void>;
  onSignInPrompt: () => void;
}

const CATEGORY_LABELS: Record<AdminMail['category'], string> = {
  add: 'Что добавить',
  remove: 'Что убрать',
  review: 'О самом сайте',
  other: 'Другое',
};

export const MailView: React.FC<MailViewProps> = ({
  currentUser,
  myMails,
  onSendMail,
  onSignInPrompt,
}) => {
  const [category, setCategory] = useState<AdminMail['category']>('add');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onSignInPrompt();
      return;
    }
    if (!subject.trim() || !message.trim()) {
      setFeedback({ type: 'err', text: 'Заполните тему и текст письма.' });
      return;
    }
    setSending(true);
    setFeedback(null);
    try {
      await onSendMail({
        category,
        subject: subject.trim(),
        message: message.trim(),
      });
      setSubject('');
      setMessage('');
      setFeedback({ type: 'ok', text: 'Письмо отправлено администраторам NoomiRate!' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Не удалось отправить письмо.',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form onSubmit={handleSubmit} className="lg:col-span-6 nr-panel-glow rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Mail className="w-5 h-5 text-[var(--nr-accent-bright)]" />
          <h2 className="text-xl font-display font-bold">Почта админу</h2>
        </div>
        <p className="text-xs text-[var(--nr-text-muted)]">
          Напишите, что добавить или убрать на сайте, либо поделитесь мнением о NoomiRate.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(Object.keys(CATEGORY_LABELS) as AdminMail['category'][]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                category === cat
                  ? 'bg-[var(--nr-accent)] border-[var(--nr-accent)] text-white'
                  : 'border-white/10 bg-black/35 text-neutral-300 hover:border-white/30'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        <div>
          <label className="block text-xs text-neutral-300 mb-1.5">Тема письма</label>
          <input
            type="text"
            maxLength={100}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Например: Новая рамка для дуэлей"
            className="w-full px-3.5 py-2.5 rounded-lg bg-black/45 border border-white/15 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[var(--nr-accent-bright)]"
          />
        </div>

        <div>
          <label className="block text-xs text-neutral-300 mb-1.5">Сообщение</label>
          <textarea
            rows={5}
            maxLength={1500}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Опишите идею или отзыв..."
            className="w-full px-3.5 py-2.5 rounded-lg bg-black/45 border border-white/15 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[var(--nr-accent-bright)] resize-none"
          />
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
          disabled={sending}
          className="nr-btn-primary w-full py-2.5 px-5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          {currentUser ? 'Отправить письмо' : 'Войти через Google'}
        </button>
      </form>

      <div className="lg:col-span-6 space-y-4">
        <h3 className="text-lg font-display font-bold">Мои отправленные письма</h3>
        {!currentUser ? (
          <div className="nr-panel rounded-2xl p-6 text-sm text-neutral-400">
            Войдите через Google, чтобы отправлять письма и видеть ответы администраторов.
          </div>
        ) : myMails.length === 0 ? (
          <div className="nr-panel rounded-2xl p-6 text-sm text-neutral-400">
            Вы ещё не отправляли писем.
          </div>
        ) : (
          <div className="space-y-3">
            {myMails.map((mail) => (
              <article key={mail.id} className="nr-panel rounded-2xl p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-semibold text-sm">{mail.subject}</h4>
                  <span className="text-xs text-neutral-400">
                    {CATEGORY_LABELS[mail.category]} · {formatShortTime(mail.createdAt)}
                  </span>
                </div>
                <p className="text-xs text-neutral-300 whitespace-pre-wrap">{mail.message}</p>
                {mail.adminReply ? (
                  <div className="mt-2 rounded-lg border border-emerald-500/30 bg-emerald-950/30 px-3.5 py-2.5 text-xs space-y-1">
                    <div className="font-semibold text-emerald-300">
                      Ответ ({mail.repliedByName}):
                    </div>
                    <p className="text-neutral-100 whitespace-pre-wrap">{mail.adminReply}</p>
                  </div>
                ) : (
                  <div className="text-[11px] text-neutral-500">Ожидает ответа администратора</div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
