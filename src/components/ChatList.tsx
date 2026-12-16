import React, { useMemo, useState } from 'react';
import {
  Archive,
  BadgeCheck,
  Bookmark,
  Bot,
  Camera,
  CheckCheck,
  Edit,
  FolderPlus,
  Lock,
  Mail,
  Megaphone,
  Menu,
  MoreVertical,
  Pin,
  Plus,
  Search,
  ShieldCheck,
  Users,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ChatFolderConfig,
  ChatFolderId,
  ChatKind,
  Language,
  ServerMessage,
  ServerStory,
  ServerThread,
  ServerUser,
  ThemePalette,
} from '../types';
import { createTranslator } from '../utils/i18n';
import { StoriesBar } from './StoriesBar';

interface ChatListProps {
  appName: string;
  theme: ThemePalette;
  lang: Language;
  currentUser: ServerUser;
  onlineUserIds: string[];
  threads: ServerThread[];
  messagesByChat: Record<string, ServerMessage[]>;
  folders: ChatFolderConfig[];
  stories: ServerStory[];
  activeChatId: string;
  typingMap: Record<string, string>;
  hasActiveProxy?: boolean;
  onSelectChat: (chatId: string) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  activeFolder: ChatFolderId;
  onFolderChange: (folder: ChatFolderId) => void;
  onCreateFolder: (name: string, icon: string, includeKinds: ChatKind[], unreadOnly: boolean) => void;
  onToggleThreadProp: (threadId: string, patch: Partial<ServerThread>) => void;
  onOpenDrawer: () => void;
  onOpenProxyStorage: () => void;
  onOpenPremium: () => void;
  onComposeClick: (kind?: ChatKind) => void;
  onOpenSaved: () => void;
  onViewStory: (storyId: string) => void;
  onAddStory: (payload: {
    caption: string;
    emoji: string;
    bgGradient: string;
    musicTitle?: string;
    linkUrl?: string;
    locationLabel?: string;
    audience: 'everyone' | 'contacts' | 'close_friends';
  }) => void;
  onLikeStory: (storyId: string) => void;
  onStarStory: (storyId: string) => void;
  onOpenLink?: (url: string) => void;
}

export const ChatList: React.FC<ChatListProps> = ({
  appName,
  theme,
  lang,
  currentUser,
  onlineUserIds,
  threads,
  messagesByChat,
  folders,
  stories,
  activeChatId,
  typingMap,
  hasActiveProxy,
  onSelectChat,
  searchQuery,
  onSearchChange,
  activeFolder,
  onFolderChange,
  onCreateFolder,
  onToggleThreadProp,
  onOpenDrawer,
  onOpenProxyStorage,
  onOpenPremium,
  onComposeClick,
  onOpenSaved,
  onViewStory,
  onAddStory,
  onLikeStory,
  onStarStory,
  onOpenLink,
}) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [contextThreadId, setContextThreadId] = useState<string | null>(null);
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderIcon, setNewFolderIcon] = useState('📁');
  const [newFolderKinds, setNewFolderKinds] = useState<ChatKind[]>(['private', 'group']);
  const [newFolderUnreadOnly, setNewFolderUnreadOnly] = useState(false);
  const [storyTrigger, setStoryTrigger] = useState(0);

  const t = createTranslator(lang);
  const isFa = lang === 'fa';

  const archivedThreads = useMemo(() => threads.filter((th) => th.archived), [threads]);

  const matchesFolder = (th: ServerThread, folderId: string): boolean => {
    if (folderId === 'all') return true;
    if (folderId === 'unread') return (th.unreadCount || 0) > 0 || Boolean(th.markUnread);
    if (folderId === 'personal') return th.kind === 'private' || th.kind === 'saved' || th.kind === 'secret';
    if (folderId === 'groups') return th.kind === 'group';
    if (folderId === 'channels') return th.kind === 'channel';
    if (folderId === 'bots') return th.kind === 'bot';
    const cfg = folders.find((f) => f.id === folderId);
    if (cfg) {
      if (cfg.unreadOnly && !(th.unreadCount || th.markUnread)) return false;
      return cfg.includeKinds.includes(th.kind);
    }
    return true;
  };

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return threads
      .filter((th) => (showArchived ? Boolean(th.archived) : !th.archived))
      .filter((th) => matchesFolder(th, activeFolder))
      .filter((th) => {
        if (!q) return true;
        if (th.title.toLowerCase().includes(q)) return true;
        if (th.username?.toLowerCase().includes(q)) return true;
        const msgs = messagesByChat[th.id] || [];
        return msgs.some(
          (m) =>
            m.text.toLowerCase().includes(q) ||
            m.attachment?.name.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        const lastA = (messagesByChat[a.id] || []).slice(-1)[0]?.createdAt ?? a.createdAt ?? 0;
        const lastB = (messagesByChat[b.id] || []).slice(-1)[0]?.createdAt ?? b.createdAt ?? 0;
        return lastB - lastA;
      });
  }, [threads, messagesByChat, searchQuery, activeFolder, folders, showArchived]);

  const builtinTabs = useMemo(() => {
    const raw = [
      { id: 'all', label: t('allChats') },
      { id: 'personal', label: t('personal') },
      { id: 'groups', label: t('groups') },
      { id: 'channels', label: t('channels') },
      { id: 'bots', label: t('bots') },
      { id: 'unread', label: t('unread') },
      ...folders
        .filter((f) => !['all', 'personal', 'groups', 'channels', 'bots', 'unread'].includes(f.id))
        .map((f) => ({ id: f.id, label: `${f.icon} ${f.name}` })),
    ];
    return raw.map((tab) => ({
      ...tab,
      count: threads.filter((th) => !th.archived && matchesFolder(th, tab.id)).length,
    }));
  }, [folders, threads, lang]);

  const handleSaveFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    onCreateFolder(newFolderName.trim(), newFolderIcon, newFolderKinds, newFolderUnreadOnly);
    setNewFolderName('');
    setFolderModalOpen(false);
  };

  return (
    <div
      className="relative flex h-full flex-col select-none"
      style={{
        backgroundColor: theme.sidebarBg,
        borderInlineEnd: `1px solid ${theme.divider}`,
        color: theme.textPrimary,
      }}
    >
      {/* Telegram 12 Top Header */}
      <header
        className="relative z-20 flex h-14 shrink-0 items-center justify-between px-2"
        style={{
          backgroundColor: theme.sidebarBg,
          color: theme.textPrimary,
        }}
      >
        {searchOpen ? (
          <div
            className="mx-1 flex flex-1 items-center gap-2 rounded-full px-3 py-1.5"
            style={{ backgroundColor: theme.surfaceSecondary }}
          >
            <Search size={17} style={{ color: theme.textSecondary }} />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full bg-transparent text-sm outline-none"
              style={{ color: theme.textPrimary }}
            />
            <button
              type="button"
              onClick={() => {
                setSearchOpen(false);
                onSearchChange('');
              }}
              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
              aria-label="Close search"
            >
              <X size={18} />
            </button>
          </div>
        ) : (
          <>
            <div className="flex min-w-0 items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenDrawer}
                className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
                aria-label="Open menu"
              >
                <Menu size={21} />
              </button>

              <div className="flex min-w-0 items-center gap-1.5">
                <h1 className="truncate text-[19px] font-extrabold tracking-tight">
                  {appName}
                </h1>
                {currentUser.verified && (
                  <BadgeCheck size={17} className="shrink-0 text-[#50a8eb]" />
                )}
                <button
                  type="button"
                  onClick={onOpenPremium}
                  className="anim-emoji-bounce flex h-7 w-7 items-center justify-center rounded-full text-base hover:bg-white/10 cursor-pointer"
                  title={isFa ? 'تغییر ایموجی وضعیت پرمیوم' : 'Change Emoji Status'}
                >
                  {currentUser.emojiStatus || '💎'}
                </button>
              </div>
            </div>

            <div className="flex items-center">
              <button
                type="button"
                onClick={onOpenProxyStorage}
                className="relative flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
                title={isFa ? 'پروکسی و اتصال امن' : 'Proxy & Network'}
              >
                <ShieldCheck
                  size={19}
                  style={{ color: hasActiveProxy ? '#4dcd5e' : theme.textSecondary }}
                />
              </button>

              <button
                type="button"
                onClick={() => setStoryTrigger((n) => n + 1)}
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
                title={isFa ? 'افزودن استوری' : 'Add Story'}
              >
                <Camera size={19} />
              </button>

              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
                aria-label="Search"
              >
                <Search size={19} />
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMoreMenuOpen((o) => !o)}
                  className="flex min-h-[40px] min-w-[38px] items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
                  aria-label="More options"
                >
                  <MoreVertical size={19} />
                </button>

                {moreMenuOpen && (
                  <div
                    className="tg-glass-pill absolute top-11 end-1 z-40 w-48 rounded-2xl py-1.5 text-xs shadow-2xl"
                    style={{ color: theme.textPrimary }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onComposeClick('group');
                      }}
                      className="flex w-full items-center gap-2.5 px-3.5 py-2.5 hover:bg-white/10 cursor-pointer"
                    >
                      <Users size={15} className="text-[#50a8eb]" /> {t('newGroup')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onComposeClick('channel');
                      }}
                      className="flex w-full items-center gap-2.5 px-3.5 py-2.5 hover:bg-white/10 cursor-pointer"
                    >
                      <Megaphone size={15} className="text-[#50a8eb]" /> {t('newChannel')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onOpenSaved();
                      }}
                      className="flex w-full items-center gap-2.5 px-3.5 py-2.5 hover:bg-white/10 cursor-pointer"
                    >
                      <Bookmark size={15} className="text-[#50a8eb]" /> {t('savedMessages')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        setFolderModalOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 px-3.5 py-2.5 hover:bg-white/10 cursor-pointer"
                    >
                      <FolderPlus size={15} className="text-[#50a8eb]" /> {t('folderManager')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </header>

      {/* Stories Tray */}
      <StoriesBar
        theme={theme}
        lang={lang}
        currentUserId={currentUser.id}
        stories={stories}
        externalCreateSignal={storyTrigger}
        onViewStory={onViewStory}
        onAddStory={onAddStory}
        onLikeStory={onLikeStory}
        onStarStory={onStarStory}
        onOpenLink={onOpenLink}
      />

      {/* Telegram 12 Capsule Pill Folder Tabs */}
      <div
        className="flex items-center gap-1.5 overflow-x-auto px-3 py-2 no-scrollbar"
        style={{
          backgroundColor: theme.sidebarBg,
          borderBottom: `1px solid ${theme.divider}`,
        }}
      >
        {builtinTabs.map((folder) => {
          const active = activeFolder === folder.id;
          return (
            <button
              key={folder.id}
              type="button"
              onClick={() => {
                onFolderChange(folder.id);
                setShowArchived(false);
              }}
              className="flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold whitespace-nowrap transition-all cursor-pointer"
              style={{
                backgroundColor: active
                  ? theme.isDark
                    ? '#243447'
                    : `${theme.accent}20`
                  : 'transparent',
                color: active ? (theme.isDark ? '#ffffff' : theme.accent) : theme.textSecondary,
              }}
            >
              <span>{folder.label}</span>
              {folder.count > 0 && (
                <span
                  className="rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums"
                  style={{
                    backgroundColor: active
                      ? theme.accent
                      : theme.isDark
                        ? 'rgba(255,255,255,0.1)'
                        : 'rgba(15,23,42,0.08)',
                    color: active ? '#ffffff' : theme.textSecondary,
                  }}
                >
                  {folder.count}
                </span>
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setFolderModalOpen(true)}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
          style={{ color: theme.textSecondary }}
          title={t('folderManager')}
        >
          <Plus size={15} />
        </button>
      </div>

      {/* Archived Banner */}
      {archivedThreads.length > 0 && (
        <button
          type="button"
          onClick={() => setShowArchived((s) => !s)}
          className="flex min-h-[44px] w-full items-center justify-between px-4 py-2 text-xs font-semibold cursor-pointer"
          style={{
            backgroundColor: theme.surfaceSecondary,
            borderBottom: `1px solid ${theme.divider}`,
          }}
        >
          <span className="flex items-center gap-2">
            <Archive size={15} style={{ color: theme.accent }} />
            {showArchived
              ? isFa
                ? 'بازگشت به گفتگوهای اصلی'
                : 'Back to Main Chats'
              : `${t('archivedChats')} (${archivedThreads.length})`}
          </span>
          <span style={{ color: theme.textSecondary }}>{showArchived ? '↑' : '↓'}</span>
        </button>
      )}

      {/* Chat Rows */}
      <div className="flex-1 overflow-y-auto pb-28 lg:pb-20">
        {filteredThreads.length === 0 ? (
          <div
            className="flex h-44 flex-col items-center justify-center px-6 text-center text-sm"
            style={{ color: theme.textSecondary }}
          >
            <p className="font-medium">{t('noChats')}</p>
          </div>
        ) : (
          filteredThreads.map((thread) => {
            const msgs = messagesByChat[thread.id] || [];
            const lastMsg = msgs[msgs.length - 1];
            const isSelected = thread.id === activeChatId;
            const liveActivity = typingMap[thread.id];

            const peerId =
              thread.kind === 'private' || thread.kind === 'secret'
                ? thread.participantIds.find((id) => id !== currentUser.id)
                : undefined;
            const isPeerOnline = peerId ? onlineUserIds.includes(peerId) : false;

            const previewText = liveActivity
              ? liveActivity
              : thread.draft
                ? thread.draft
                : lastMsg?.encryptedPayload
                  ? isFa
                    ? '🔒 پیام رمزنگاری‌شده'
                    : '🔒 Encrypted Message'
                  : lastMsg?.sticker3dId
                    ? isFa
                      ? 'استیکر سه‌بعدی'
                      : '3D Sticker'
                    : lastMsg?.gifUrl
                      ? isFa
                        ? 'گیف'
                        : 'GIF'
                      : lastMsg?.voiceNote
                        ? isFa
                          ? `🎤 پیام صوتی (${lastMsg.voiceNote.durationSec} ثانیه)`
                          : `🎤 Voice (${lastMsg.voiceNote.durationSec}s)`
                        : lastMsg?.videoNote
                          ? isFa
                            ? `⭕ پیام ویدئویی (${lastMsg.videoNote.durationSec} ثانیه)`
                            : `⭕ Video Circle (${lastMsg.videoNote.durationSec}s)`
                          : lastMsg?.poll
                            ? `📊 ${lastMsg.poll.question}`
                            : lastMsg?.checklist
                              ? `☑️ ${lastMsg.checklist.title}`
                              : lastMsg?.location
                                ? `📍 ${lastMsg.location.label}`
                                : lastMsg?.attachment
                                  ? `📎 ${lastMsg.attachment.name}`
                                  : lastMsg?.text || '';

            const unreadVal = thread.unreadCount || (thread.markUnread ? 1 : 0);

            return (
              <div
                key={thread.id}
                className="relative mx-2 my-1 flex min-h-[72px] w-[calc(100%-1rem)] items-center gap-2 rounded-2xl border px-3 py-2 transition-all duration-200 hover:-translate-y-px hover:bg-white/[0.035]"
                style={{
                  backgroundColor: isSelected ? `${theme.accent}12` : 'transparent',
                  borderColor: isSelected ? `${theme.accent}38` : 'transparent',
                }}
              >
                <button
                  type="button"
                  onClick={() => onSelectChat(thread.id)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-start cursor-pointer"
                >
                  <div className="relative shrink-0">
                    <div
                      className="flex h-[54px] w-[54px] items-center justify-center rounded-full text-base font-bold text-white shadow-sm"
                      style={{ backgroundColor: thread.avatarColor }}
                    >
                      {thread.kind === 'saved' ? (
                        <Bookmark size={22} />
                      ) : thread.kind === 'secret' ? (
                        <Lock size={21} />
                      ) : (
                        thread.initials
                      )}
                    </div>
                    {isPeerOnline && (
                      <span
                        className="absolute end-0 bottom-0 h-3.5 w-3.5 rounded-full border-2"
                        style={{
                          backgroundColor: '#4dcd5e',
                          borderColor: theme.sidebarBg,
                        }}
                      />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1">
                        {thread.kind === 'group' && (
                          <Users size={14} className="shrink-0" style={{ color: theme.accent }} />
                        )}
                        {thread.kind === 'channel' && (
                          <Megaphone size={14} className="shrink-0" style={{ color: theme.accent }} />
                        )}
                        {thread.kind === 'bot' && (
                          <Bot size={14} className="shrink-0" style={{ color: theme.accent }} />
                        )}
                        {thread.kind === 'secret' && (
                          <Lock size={13} className="shrink-0 text-emerald-400" />
                        )}
                        <span
                          className={`truncate text-[15px] font-bold ${
                            thread.kind === 'secret' ? 'text-emerald-400' : ''
                          }`}
                        >
                          {thread.title}
                        </span>
                        {thread.verified && (
                          <BadgeCheck size={15} className="shrink-0 text-[#50a8eb]" />
                        )}
                        {thread.muted && (
                          <VolumeX size={13} className="shrink-0" style={{ color: theme.textSecondary }} />
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        {lastMsg?.senderId === currentUser.id && (
                          <CheckCheck
                            size={14}
                            style={{
                              color: lastMsg.readBy.length > 1 ? '#50a8eb' : theme.textSecondary,
                            }}
                          />
                        )}
                        <span className="text-[11px] tabular-nums" style={{ color: theme.textSecondary }}>
                          {lastMsg?.timestamp || ''}
                        </span>
                      </div>
                    </div>

                    <div className="mt-1 flex items-center justify-between gap-2">
                      <p
                        className="truncate text-[13px]"
                        style={{ color: liveActivity ? '#50a8eb' : theme.textSecondary }}
                      >
                        {thread.draft ? (
                          <>
                            <span className="font-semibold text-rose-400">
                              {isFa ? 'پیش‌نویس: ' : 'Draft: '}
                            </span>
                            {thread.draft}
                          </>
                        ) : (
                          previewText
                        )}
                      </p>

                      <div className="flex shrink-0 items-center gap-1">
                        {thread.pinned && unreadVal === 0 && (
                          <Pin size={13} style={{ color: theme.textSecondary }} />
                        )}
                        {unreadVal > 0 && (
                          <span
                            className="min-w-5 rounded-full px-1.5 py-0.5 text-center text-[11px] font-bold text-white tabular-nums"
                            style={{
                              backgroundColor: thread.muted ? theme.textSecondary : theme.unreadBadge,
                            }}
                          >
                            {unreadVal}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setContextThreadId((cur) => (cur === thread.id ? null : thread.id))
                  }
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
                  style={{ color: theme.textSecondary }}
                >
                  <MoreVertical size={15} />
                </button>

                {contextThreadId === thread.id && (
                  <div
                    className="tg-glass-pill absolute top-12 end-3 z-30 w-44 rounded-2xl py-1 shadow-xl"
                    style={{ color: theme.textPrimary }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onToggleThreadProp(thread.id, { pinned: !thread.pinned });
                        setContextThreadId(null);
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-xs hover:bg-white/10 cursor-pointer"
                    >
                      <Pin size={13} /> {thread.pinned ? t('unpin') : t('pin')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onToggleThreadProp(thread.id, { muted: !thread.muted });
                        setContextThreadId(null);
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-xs hover:bg-white/10 cursor-pointer"
                    >
                      <VolumeX size={13} /> {thread.muted ? t('unmute') : t('mute')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onToggleThreadProp(thread.id, { markUnread: !thread.markUnread });
                        setContextThreadId(null);
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-xs hover:bg-white/10 cursor-pointer"
                    >
                      <Mail size={13} /> {t('markUnread')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onToggleThreadProp(thread.id, { archived: !thread.archived });
                        setContextThreadId(null);
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-xs hover:bg-white/10 cursor-pointer"
                    >
                      <Archive size={13} /> {thread.archived ? t('unarchive') : t('archive')}
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Floating Story Camera + Compose FAB (matching video 02:37) */}
      <div className="absolute end-4 bottom-24 z-20 flex flex-col items-center gap-2.5 lg:bottom-5">
        <button
          type="button"
          onClick={() => setStoryTrigger((n) => n + 1)}
          aria-label="Quick Story Camera"
          className="tg-glass-pill flex h-11 w-11 items-center justify-center rounded-full text-white shadow-lg transition-transform active:scale-95 cursor-pointer"
          title={isFa ? 'ثبت استوری سریع' : 'Quick Story'}
        >
          <Camera size={18} />
        </button>

        <button
          type="button"
          onClick={() => onComposeClick('private')}
          aria-label="New message, group, or channel"
          className="flex h-14 w-14 items-center justify-center rounded-full text-white shadow-2xl transition-transform active:scale-95 cursor-pointer"
          style={{ backgroundColor: '#3390ec' }}
        >
          <Edit size={22} />
        </button>
      </div>

      {/* Folder Creator Modal */}
      {folderModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveFolder}
            className="w-full max-w-sm space-y-3 rounded-3xl p-5 shadow-2xl"
            style={{
              backgroundColor: theme.windowBg,
              color: theme.textPrimary,
              border: `1px solid ${theme.divider}`,
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">{t('folderManager')}</h3>
              <button
                type="button"
                onClick={() => setFolderModalOpen(false)}
                className="p-1 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newFolderIcon}
                onChange={(e) => setNewFolderIcon(e.target.value)}
                className="w-12 rounded-xl px-2 py-2 text-center text-base outline-none"
                style={{ backgroundColor: theme.surfaceSecondary }}
              />
              <input
                type="text"
                required
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder={isFa ? 'نام پوشه (مثلا کاری)' : 'Folder Name (e.g. Work)'}
                className="flex-1 rounded-xl px-3 py-2 text-sm outline-none"
                style={{ backgroundColor: theme.surfaceSecondary }}
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(['private', 'group', 'channel', 'bot', 'secret'] as ChatKind[]).map((k) => {
                const active = newFolderKinds.includes(k);
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() =>
                      setNewFolderKinds((prev) =>
                        prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k]
                      )
                    }
                    className="rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer"
                    style={{
                      backgroundColor: active ? `${theme.accent}30` : theme.surfaceSecondary,
                      color: active ? theme.accent : theme.textSecondary,
                    }}
                  >
                    {k}
                  </button>
                );
              })}
            </div>

            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={newFolderUnreadOnly}
                onChange={(e) => setNewFolderUnreadOnly(e.target.checked)}
              />
              <span>{isFa ? 'فقط چت‌های خوانده‌نشده' : 'Unread chats only'}</span>
            </label>

            <button
              type="submit"
              className="min-h-[44px] w-full rounded-xl text-sm font-semibold text-white cursor-pointer"
              style={{ backgroundColor: theme.accent }}
            >
              {isFa ? 'ایجاد پوشه' : 'Create Folder'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
