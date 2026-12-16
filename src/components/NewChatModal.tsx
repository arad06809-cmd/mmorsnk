import React, { useEffect, useState } from 'react';
import { Lock, Megaphone, MessageCircle, Users, X } from 'lucide-react';
import { ChatKind, Language, ServerUser, ThemePalette } from '../types';

interface NewChatModalProps {
  theme: ThemePalette;
  lang: Language;
  initialKind?: ChatKind;
  users: ServerUser[];
  currentUserId: string;
  onClose: () => void;
  onCreate: (payload: {
    kind: ChatKind;
    title?: string;
    bio?: string;
    peerUserId?: string;
  }) => void;
}

export const NewChatModal: React.FC<NewChatModalProps> = ({
  theme,
  lang,
  initialKind = 'private',
  users,
  currentUserId,
  onClose,
  onCreate,
}) => {
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<ChatKind>(initialKind);
  const [bio, setBio] = useState('');
  const peers = users.filter((u) => u.id !== currentUserId);
  const [peerUserId, setPeerUserId] = useState(peers[0]?.id || '');

  useEffect(() => {
    setKind(initialKind);
  }, [initialKind]);

  const isFa = lang === 'fa';
  const needsPeer = kind === 'private' || kind === 'secret';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (needsPeer) {
      if (!peerUserId && !title.trim()) return;
      onCreate({ kind, peerUserId: peerUserId || undefined, title: title.trim() || undefined, bio: bio.trim() });
    } else {
      if (!title.trim()) return;
      onCreate({ kind, title: title.trim(), bio: bio.trim() });
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center sm:p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-t-3xl p-5 shadow-2xl sm:rounded-2xl"
        style={{
          backgroundColor: theme.windowBg,
          color: theme.textPrimary,
          border: `1px solid ${theme.divider}`,
        }}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold">
            {kind === 'group'
              ? isFa
                ? 'گروه جدید'
                : 'New Group'
              : kind === 'channel'
                ? isFa
                  ? 'کانال جدید'
                  : 'New Channel'
                : kind === 'secret'
                  ? isFa
                    ? 'چت مخفی جدید (رمزنگاری سرتاسری)'
                    : 'New Secret Chat (E2EE)'
                  : isFa
                    ? 'گفتگوی جدید'
                    : 'New Conversation'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 cursor-pointer"
            style={{ color: theme.textSecondary }}
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3 text-sm">
          <div className="grid grid-cols-4 gap-1.5">
            {(
              [
                { k: 'private', label: isFa ? 'شخصی' : 'Chat', icon: MessageCircle },
                { k: 'secret', label: isFa ? 'مخفی' : 'Secret', icon: Lock },
                { k: 'group', label: isFa ? 'گروه' : 'Group', icon: Users },
                { k: 'channel', label: isFa ? 'کانال' : 'Channel', icon: Megaphone },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = kind === item.k;
              return (
                <button
                  key={item.k}
                  type="button"
                  onClick={() => setKind(item.k)}
                  className="flex min-h-[42px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold cursor-pointer"
                  style={{
                    backgroundColor: active
                      ? item.k === 'secret'
                        ? '#10b981'
                        : theme.accent
                      : theme.surfaceSecondary,
                    color: active ? '#ffffff' : theme.textPrimary,
                  }}
                >
                  <Icon size={14} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {needsPeer ? (
            <div className="space-y-2">
              <label className="block text-xs" style={{ color: theme.textSecondary }}>
                {isFa ? 'انتخاب مخاطب:' : 'Select Contact:'}
              </label>
              <div className="max-h-48 space-y-1.5 overflow-y-auto">
                {peers.map((u) => {
                  const sel = peerUserId === u.id;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => setPeerUserId(u.id)}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-start cursor-pointer"
                      style={{
                        backgroundColor: sel ? `${theme.accent}25` : theme.surfaceSecondary,
                        border: `1px solid ${sel ? theme.accent : 'transparent'}`,
                      }}
                    >
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                        style={{ backgroundColor: u.avatarColor }}
                      >
                        {u.firstName[0]}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold">
                          {u.firstName} {u.lastName}
                        </div>
                        <div className="truncate text-xs" style={{ color: theme.textSecondary }}>
                          @{u.username}
                        </div>
                      </div>
                      {kind === 'secret' && <Lock size={14} className="text-emerald-400" />}
                    </button>
                  );
                })}
              </div>
              {kind === 'secret' && (
                <p className="rounded-xl bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-300">
                  {isFa
                    ? 'پیام‌های این چت با کلید رمزنگاری WebCrypto ECDH + AES-GCM رمزگذاری می‌شوند و دارای تایمر حذف خودکار هستند.'
                    : 'Messages use real WebCrypto ECDH + AES-GCM encryption with self-destruct timers and forward blocking.'}
                </p>
              )}
            </div>
          ) : (
            <>
              <input
                type="text"
                required
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  kind === 'group'
                    ? isFa
                      ? 'نام گروه'
                      : 'Group name'
                    : isFa
                      ? 'نام کانال'
                      : 'Channel name'
                }
                className="w-full rounded-xl px-3.5 py-2.5 outline-none"
                style={{ backgroundColor: theme.surfaceSecondary }}
              />

              <input
                type="text"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder={isFa ? 'توضیحات (اختیاری)' : 'Description (optional)'}
                className="w-full rounded-xl px-3.5 py-2.5 outline-none"
                style={{ backgroundColor: theme.surfaceSecondary }}
              />
            </>
          )}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl px-4 text-xs font-medium cursor-pointer"
            style={{ color: theme.textSecondary }}
          >
            {isFa ? 'لغو' : 'Cancel'}
          </button>
          <button
            type="submit"
            className="min-h-[44px] rounded-xl px-5 text-xs font-semibold text-white cursor-pointer"
            style={{ backgroundColor: kind === 'secret' ? '#10b981' : theme.accent }}
          >
            {isFa ? 'ایجاد' : 'Create'}
          </button>
        </div>
      </form>
    </div>
  );
};
