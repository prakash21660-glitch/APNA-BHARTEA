import { Bell, Check, CheckCheck, MailOpen, Send, Trash2 } from 'lucide-react';
import React, { memo, useMemo, useState } from 'react';
import { NotificationItem } from '../types';
import { useSectionAdminConfig } from '../utils/sectionAdminStore';

interface NotificationsViewProps {
  notifications: NotificationItem[];
  onSendNotification: (title: string, message: string) => void;
  onSetNotificationRead: (id: string, read: boolean) => void;
  onMarkAllRead: () => void;
  onDeleteNotification: (id: string) => void;
}

function formatNotificationTime(iso: string): string {
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return 'Just now';
    return dt.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Just now';
  }
}

export const NotificationsView: React.FC<NotificationsViewProps> = memo(
  ({
    notifications,
    onSendNotification,
    onSetNotificationRead,
    onMarkAllRead,
    onDeleteNotification,
  }) => {
    const notifAdmin = useSectionAdminConfig('notifications');
    const [title, setTitle] = useState('');
    const [message, setMessage] = useState('');
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [sentNotice, setSentNotice] = useState(false);

    const unreadCount = useMemo(
      () => notifications.filter((n) => !n.read).length,
      [notifications]
    );

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      const trimmedMessage = message.trim();
      if (!trimmedMessage) return;
      const trimmedTitle = title.trim() || 'New Notification';
      onSendNotification(trimmedTitle, trimmedMessage);
      setTitle('');
      setMessage('');
      setSentNotice(true);
      window.setTimeout(() => setSentNotice(false), 2400);
    };

    const handleOpenNotification = (item: NotificationItem) => {
      setSelectedId((prev) => (prev === item.id ? null : item.id));
      if (!item.read) {
        onSetNotificationRead(item.id, true);
      }
    };

    return (
      <main className="w-full max-w-3xl mx-auto px-3 sm:px-6 pt-4 pb-14 space-y-5">
        {/* Status Summary Bar */}
        <section className="rounded-2xl bg-[#0D1428] border border-amber-400/25 p-4 flex flex-wrap items-center justify-between gap-3 shadow-[0_10px_30px_rgba(0,0,0,0.45)]">
          <div className="flex items-center gap-3">
            <div className="relative w-11 h-11 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" aria-hidden="true" />
              {unreadCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-[#0D1428] shadow-[0_0_8px_rgba(52,211,153,0.9)]"
                />
              )}
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white">
                {notifAdmin.notifHeaderTitle || 'Notification Center'}
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                {unreadCount > 0 ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-300 font-semibold">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                    {unreadCount} unread{' '}
                    {unreadCount === 1 ? 'message' : 'messages'}
                  </span>
                ) : (
                  'All caught up — no unread messages'
                )}
              </p>
            </div>
          </div>

          {unreadCount > 0 && notifAdmin.notifShowMarkAllBtn && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/45 text-emerald-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <CheckCheck className="w-4 h-4" aria-hidden="true" />
              <span>Mark All Read</span>
            </button>
          )}
        </section>

        {/* Send Notification Composer */}
        {notifAdmin.notifShowComposer && (
        <section
          aria-label="Send Notification Message"
          className="rounded-2xl bg-[#111933] border border-cyan-400/35 p-4 sm:p-5 space-y-3.5 shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-cyan-200 tracking-wide uppercase">
              Send Notification
            </h3>
            {sentNotice && (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-[11px] font-bold text-emerald-200">
                Sent with Green Dot Alert
              </span>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title (optional, e.g. Class Update or Test Alert)"
              maxLength={80}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#080D1B] border border-white/15 focus:border-cyan-400/70 text-sm text-white placeholder:text-slate-400 focus:outline-none"
            />

            <textarea
              required
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your notification message..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D1B] border border-white/15 focus:border-cyan-400/70 text-sm text-white placeholder:text-slate-400 focus:outline-none resize-y"
            />

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!message.trim()}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer transition-colors shadow-[0_6px_18px_rgba(52,211,153,0.3)]"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>Send Notification</span>
              </button>
            </div>
          </form>
        </section>
        )}

        {/* Notifications Message List */}
        <section aria-label="Messages List" className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
              Messages ({notifications.length})
            </h3>
          </div>

          {notifications.length === 0 ? (
            <div className="rounded-2xl bg-[#0B1020] border border-white/10 p-8 text-center space-y-2">
              <MailOpen
                className="w-9 h-9 text-slate-500 mx-auto"
                aria-hidden="true"
              />
              <div className="text-sm font-bold text-slate-200">
                No Notifications Yet
              </div>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Send a message above and a green dot will appear on the
                notification bell icon on screen 1001.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {notifications.map((item) => {
                const isExpanded = selectedId === item.id;
                return (
                  <article
                    key={item.id}
                    className={`rounded-2xl border transition-colors overflow-hidden ${
                      !item.read
                        ? 'bg-[#101D38] border-emerald-400/60 shadow-[0_6px_20px_rgba(16,185,129,0.12)]'
                        : 'bg-[#0B1020] border-white/10'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenNotification(item)}
                      className="w-full p-4 text-left flex items-start gap-3 cursor-pointer hover:bg-white/[0.03] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                    >
                      <span
                        aria-label={item.read ? 'Read' : 'Unread'}
                        className={`mt-1.5 w-2.5 h-2.5 rounded-full shrink-0 ${
                          !item.read
                            ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
                            : 'bg-slate-600'
                        }`}
                      />

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-sm font-bold text-white truncate">
                            {item.title}
                          </h4>
                          <span className="text-[11px] font-mono-tabular text-slate-400 shrink-0">
                            {formatNotificationTime(item.createdAt)}
                          </span>
                        </div>
                        <p
                          className={`text-xs sm:text-sm text-slate-200/90 whitespace-pre-wrap break-words ${
                            isExpanded ? '' : 'line-clamp-2'
                          }`}
                        >
                          {item.message}
                        </p>
                      </div>
                    </button>

                    <div className="px-4 pb-3 pt-1 flex items-center justify-end gap-2 border-t border-white/5">
                      <button
                        type="button"
                        onClick={() =>
                          onSetNotificationRead(item.id, !item.read)
                        }
                        className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5 text-emerald-300" />
                        <span>
                          {item.read ? 'Mark Unread' : 'Mark Read'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteNotification(item.id)}
                        aria-label={`Delete notification ${item.title}`}
                        className="px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-400/25 text-[11px] font-semibold text-rose-200 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    );
  }
);

NotificationsView.displayName = 'NotificationsView';
