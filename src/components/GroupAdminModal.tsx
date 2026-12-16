import React, { useState } from 'react';
import {
  BadgeCheck,
  BarChart2,
  BellOff,
  Camera,
  Check,
  Copy,
  History,
  Link2,
  MessageCircle,
  MessageSquare,
  Palette,
  Plus,
  QrCode,
  Radio,
  Shield,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { Language, ServerThread, ThemePalette } from '../types';
import { apiFetch } from '../utils/api';

interface GroupAdminModalProps {
  open: boolean;
  mode: 'group' | 'channel';
  theme: ThemePalette;
  lang: Language;
  thread: ServerThread;
  allThreads: ServerThread[];
  onSelectThread: (id: string) => void;
  onThreadUpdated: (updated: ServerThread) => void;
  onClose: () => void;
}

const CHANNEL_ACCENT_SWATCHES = [
  '#3390ec',
  '#8b5cf6',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#06b6d4',
];

const CHANNEL_WALLPAPERS = [
  { id: 'doodle-dark', labelFa: 'الگوی تلگرام', labelEn: 'Telegram Doodle', bg: '#0c141d' },
  { id: 'midnight-emerald', labelFa: 'زمردی شب', labelEn: 'Midnight Emerald', bg: '#0a1914' },
  { id: 'velvet-indigo', labelFa: 'نیلی مخملی', labelEn: 'Velvet Indigo', bg: '#131126' },
  { id: 'sunset-bronze', labelFa: 'برنزی غروب', labelEn: 'Sunset Bronze', bg: '#1c1412' },
];

export const GroupAdminModal: React.FC<GroupAdminModalProps> = ({
  open,
  mode,
  theme,
  lang,
  thread,
  allThreads,
  onSelectThread,
  onThreadUpdated,
  onClose,
}) => {
  const [tab, setTab] = useState<'general' | 'topics' | 'links' | 'members' | 'logs'>('general');
  const [channelTab, setChannelTab] = useState<'overview' | 'appearance' | 'analytics'>('overview');
  const [topicTitle, setTopicTitle] = useState('');
  const [topicIcon, setTopicIcon] = useState('💡');
  const [linkLabel, setLinkLabel] = useState('VIP Invite');
  const [linkMaxUses, setLinkMaxUses] = useState('');
  const [rulesDraft, setRulesDraft] = useState(thread.groupAdmin?.rules || '');
  const [welcomeDraft, setWelcomeDraft] = useState(thread.groupAdmin?.welcomeMessage || '');
  const [bannedWordsDraft, setBannedWordsDraft] = useState(
    (thread.groupAdmin?.bannedWords || []).join(', ')
  );
  const [slowModeSec, setSlowModeSec] = useState(thread.groupAdmin?.slowModeSec || 0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [channelNotice, setChannelNotice] = useState('');
  const [boostsCount, setBoostsCount] = useState(48);

  if (!open) return null;
  const isFa = lang === 'fa';

  const runAdminAction = async (action: string, payload?: Record<string, unknown>) => {
    setBusy(true);
    try {
      const res = await apiFetch<{ thread: ServerThread }>(`/api/threads/${thread.id}/admin`, {
        method: 'POST',
        json: { action, payload },
      });
      onThreadUpdated(res.thread);
    } finally {
      setBusy(false);
    }
  };

  const toggleChannelProp = async (patch: Record<string, unknown>) => {
    setBusy(true);
    try {
      const res = await apiFetch<{ thread: ServerThread }>(`/api/threads/${thread.id}`, {
        method: 'PATCH',
        json: patch,
      });
      onThreadUpdated(res.thread);
    } finally {
      setBusy(false);
    }
  };

  const showNotice = (msg: string) => {
    setChannelNotice(msg);
    setTimeout(() => setChannelNotice(''), 2000);
  };

  if (mode === 'channel') {
    const cs = thread.channelStats || {
      viewsTotal: 14200,
      growthPercent: 18.4,
      engagementRate: 64,
      starsEarned: 420,
      signMessages: true,
    };
    const similarChannels = allThreads.filter(
      (t) => t.kind === 'channel' && t.id !== thread.id
    );
    const activeAccent = thread.customTheme?.bubbleColor || theme.accent;
    const activeWallpaper = thread.customTheme?.wallpaper || 'doodle-dark';
    const inviteUrl = `https://nokso.t.me/${thread.username || thread.id}`;

    return (
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 sm:items-center sm:p-4">
        <div
          className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl shadow-2xl sm:rounded-3xl"
          style={{
            backgroundColor: theme.windowBg,
            color: theme.textPrimary,
            border: `1px solid ${theme.divider}`,
          }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between px-5 py-3.5"
            style={{ borderBottom: `1px solid ${theme.divider}` }}
          >
            <div className="flex items-center gap-2">
              <Sparkles size={18} style={{ color: activeAccent }} />
              <h3 className="text-sm font-bold">
                {isFa ? 'پروفایل و مدیریت کانال' : 'Channel Profile & Boosts'}
              </h3>
            </div>
            <button type="button" onClick={onClose} className="cursor-pointer">
              <X size={19} />
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
            {/* Channel Hero Profile */}
            <div className="flex flex-col items-center text-center">
              <div
                className="flex h-[72px] w-[72px] items-center justify-center rounded-full text-2xl font-extrabold text-white shadow-xl"
                style={{ backgroundColor: thread.avatarColor }}
              >
                {thread.initials}
              </div>
              <div className="mt-2.5 flex items-center gap-1.5 text-lg font-extrabold">
                <span>{thread.title}</span>
                {thread.verified && <BadgeCheck size={17} className="text-sky-400" />}
              </div>
              <div className="text-xs" style={{ color: theme.textSecondary }}>
                {(thread.membersCount || 12400).toLocaleString()} {isFa ? 'مشترک' : 'subscribers'} · @
                {thread.username || 'channel'}
              </div>

              {/* 4 Horizontal Quick Action Pills (matching video) */}
              <div className="mt-3.5 grid w-full grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    showNotice(isFa ? 'استوری جدید کانال آماده انتشار است ✓' : 'Channel story ready ✓')
                  }
                  className="flex flex-col items-center gap-1 rounded-2xl py-2.5 font-semibold cursor-pointer"
                  style={{ backgroundColor: theme.surfaceSecondary, color: activeAccent }}
                >
                  <Camera size={16} />
                  <span className="text-[10px]">{isFa ? 'افزودن استوری' : 'Story'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const grp = allThreads.find((t) => t.kind === 'group');
                    if (grp) onSelectThread(grp.id);
                    else showNotice(isFa ? 'گروه گفت‌وگو متصل است' : 'Discussion group linked');
                  }}
                  className="flex flex-col items-center gap-1 rounded-2xl py-2.5 font-semibold cursor-pointer"
                  style={{ backgroundColor: theme.surfaceSecondary, color: activeAccent }}
                >
                  <MessageCircle size={16} />
                  <span className="text-[10px]">{isFa ? 'بحث کردن' : 'Discuss'}</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => toggleChannelProp({ muted: !thread.muted })}
                  className="flex flex-col items-center gap-1 rounded-2xl py-2.5 font-semibold cursor-pointer"
                  style={{ backgroundColor: theme.surfaceSecondary, color: activeAccent }}
                >
                  <BellOff size={16} />
                  <span className="text-[10px]">
                    {thread.muted ? (isFa ? 'باصدا کردن' : 'Unmute') : isFa ? 'بی‌صدا کردن' : 'Mute'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    showNotice(isFa ? 'پخش زنده کانال شروع شد 🔴' : 'Channel Livestream started 🔴')
                  }
                  className="flex flex-col items-center gap-1 rounded-2xl py-2.5 font-semibold cursor-pointer"
                  style={{ backgroundColor: theme.surfaceSecondary, color: '#f43f5e' }}
                >
                  <Radio size={16} />
                  <span className="text-[10px]">{isFa ? 'پخش زنده' : 'Live'}</span>
                </button>
              </div>
            </div>

            {channelNotice && (
              <div className="rounded-xl bg-emerald-500/20 px-3 py-2 text-center font-semibold text-emerald-300">
                {channelNotice}
              </div>
            )}

            {/* Channel Subtabs */}
            <div className="grid grid-cols-3 gap-1 rounded-2xl p-1" style={{ backgroundColor: theme.surfaceSecondary }}>
              {(
                [
                  { id: 'overview', label: isFa ? 'اطلاعات و بوست' : 'Info & Boosts' },
                  { id: 'appearance', label: isFa ? 'ظاهر کانال (پرمیم)' : 'Appearance' },
                  { id: 'analytics', label: isFa ? 'آمار و درآمد' : 'Analytics' },
                ] as const
              ).map((ct) => (
                <button
                  key={ct.id}
                  type="button"
                  onClick={() => setChannelTab(ct.id)}
                  className="min-h-[36px] rounded-xl text-[11px] font-bold cursor-pointer"
                  style={{
                    backgroundColor: channelTab === ct.id ? theme.windowBg : 'transparent',
                    color: channelTab === ct.id ? activeAccent : theme.textSecondary,
                  }}
                >
                  {ct.label}
                </button>
              ))}
            </div>

            {channelTab === 'overview' && (
              <div className="space-y-3">
                {/* Invite Link Card */}
                <div
                  className="flex items-center justify-between rounded-2xl px-3.5 py-3"
                  style={{ backgroundColor: theme.surfaceSecondary }}
                >
                  <div className="min-w-0">
                    <div className="text-[11px]" style={{ color: theme.textSecondary }}>
                      {isFa ? 'لینک دعوت کانال' : 'Invite Link'}
                    </div>
                    <div className="truncate font-mono text-xs font-semibold" style={{ color: activeAccent }}>
                      {inviteUrl}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(inviteUrl);
                        setCopiedId('ch-link');
                        setTimeout(() => setCopiedId(null), 1500);
                      }}
                      className="rounded-lg bg-white/10 p-2 cursor-pointer"
                    >
                      {copiedId === 'ch-link' ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => showNotice(inviteUrl)}
                      className="rounded-lg bg-white/10 p-2 cursor-pointer"
                      style={{ color: activeAccent }}
                    >
                      <QrCode size={14} />
                    </button>
                  </div>
                </div>

                {/* Boosts Level 10 Card (Unlocked Immediately) */}
                <div
                  className="space-y-2.5 rounded-2xl p-3.5"
                  style={{ backgroundColor: theme.surfaceSecondary }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-bold">
                      <Zap size={15} className="text-violet-400" />
                      <span>{isFa ? 'سطح ۱۰ — همه امکانات فعال است' : 'Level 10 · All Perks Unlocked'}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setBoostsCount((b) => b + 1);
                        showNotice(isFa ? 'بوست کانال ثبت شد ⚡' : 'Channel Boosted ⚡');
                      }}
                      className="rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 px-3 py-1 text-[11px] font-bold text-white cursor-pointer"
                    >
                      + {isFa ? 'بوست کانال' : 'Boost'} ({boostsCount})
                    </button>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-black/30">
                    <div className="h-full w-full rounded-full bg-gradient-to-r from-sky-400 via-indigo-400 to-purple-500" />
                  </div>
                  <p className="text-[11px]" style={{ color: theme.textSecondary }}>
                    {isFa
                      ? 'تمامی رنگ‌های پاسخ، کاغذدیواری اختصاصی، استیکر و استوری کانال بدون محدودیت باز است.'
                      : 'Custom reply colors, channel wallpapers, custom reactions & unlimited stories are active.'}
                  </p>
                </div>

                {/* Admin toggles */}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => toggleChannelProp({ signMessages: !cs.signMessages })}
                  className="flex min-h-[42px] w-full items-center justify-between rounded-2xl px-3.5 py-2 cursor-pointer"
                  style={{ backgroundColor: theme.surfaceSecondary }}
                >
                  <span>{isFa ? 'نمایش امضای ادمین روی پست‌ها' : 'Sign Channel Posts'}</span>
                  <span className="font-bold" style={{ color: activeAccent }}>
                    {cs.signMessages ? 'ON' : 'OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => toggleChannelProp({ protectContent: !thread.protectContent })}
                  className="flex min-h-[42px] w-full items-center justify-between rounded-2xl px-3.5 py-2 cursor-pointer"
                  style={{ backgroundColor: theme.surfaceSecondary }}
                >
                  <span>{isFa ? 'محافظت از محتوا (جلوگیری از فوروارد)' : 'Protect Content'}</span>
                  <span className="font-bold" style={{ color: activeAccent }}>
                    {thread.protectContent ? 'ON' : 'OFF'}
                  </span>
                </button>

                {/* Similar Channels */}
                {similarChannels.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <div className="font-bold" style={{ color: theme.textSecondary }}>
                      {isFa ? 'کانال‌های مشابه' : 'Similar Channels'}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {similarChannels.slice(0, 4).map((ch) => (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => onSelectThread(ch.id)}
                          className="flex items-center gap-2.5 rounded-2xl p-2.5 text-start cursor-pointer"
                          style={{ backgroundColor: theme.surfaceSecondary }}
                        >
                          <div
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                            style={{ backgroundColor: ch.avatarColor }}
                          >
                            {ch.initials}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate font-bold">{ch.title}</div>
                            <div className="text-[10px]" style={{ color: theme.textSecondary }}>
                              {(ch.membersCount || 4200).toLocaleString()} {isFa ? 'عضو' : 'subs'}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Channel Appearance Customizer (Video 05:31) */}
            {channelTab === 'appearance' && (
              <div className="space-y-3">
                {/* Live Reply Badge Preview */}
                <div
                  className="rounded-2xl p-4"
                  style={{
                    backgroundColor:
                      CHANNEL_WALLPAPERS.find((w) => w.id === activeWallpaper)?.bg || '#0c141d',
                    border: `1px solid ${theme.divider}`,
                  }}
                >
                  <div
                    className="rounded-2xl p-3"
                    style={{ backgroundColor: theme.inBubble }}
                  >
                    <div
                      className="mb-1.5 rounded-lg border-s-4 px-2.5 py-1 text-[11px]"
                      style={{
                        borderColor: activeAccent,
                        backgroundColor: `${activeAccent}22`,
                      }}
                    >
                      <div className="font-bold" style={{ color: activeAccent }}>
                        {thread.title}
                      </div>
                      <div className="truncate opacity-80">
                        {isFa ? 'پیش‌نمایش رنگ پاسخ و نقل‌قول اختصاصی کانال' : 'Channel reply accent preview'}
                      </div>
                    </div>
                    <div className="text-xs">
                      {isFa ? 'ظاهر جدید با بوست سطح ۱۰ اعمال شد ✨' : 'Custom Boost Level 10 appearance ✨'}
                    </div>
                  </div>
                </div>

                {/* Reply Accent Color Swatches */}
                <div className="rounded-2xl p-3.5" style={{ backgroundColor: theme.surfaceSecondary }}>
                  <div className="mb-2.5 flex items-center gap-1.5 font-bold">
                    <Palette size={15} style={{ color: activeAccent }} />
                    <span>{isFa ? 'رنگ پیام و نقل‌قول (Reply Color)' : 'Reply Accent Color'}</span>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    {CHANNEL_ACCENT_SWATCHES.map((col) => (
                      <button
                        key={col}
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          toggleChannelProp({
                            customTheme: {
                              ...thread.customTheme,
                              bubbleColor: col,
                            },
                          })
                        }
                        className="flex h-9 w-9 items-center justify-center rounded-full cursor-pointer"
                        style={{
                          backgroundColor: col,
                          border: activeAccent === col ? '3px solid #fff' : '2px solid transparent',
                        }}
                      >
                        {activeAccent === col && <Check size={14} className="text-white" />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Channel Wallpaper Presets */}
                <div className="rounded-2xl p-3.5" style={{ backgroundColor: theme.surfaceSecondary }}>
                  <div className="mb-2.5 font-bold">
                    {isFa ? 'کاغذدیواری اختصاصی کانال' : 'Channel Wallpaper'}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {CHANNEL_WALLPAPERS.map((wp) => (
                      <button
                        key={wp.id}
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          toggleChannelProp({
                            customTheme: {
                              ...thread.customTheme,
                              wallpaper: wp.id,
                            },
                          })
                        }
                        className="flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold text-white cursor-pointer"
                        style={{
                          backgroundColor: wp.bg,
                          border:
                            activeWallpaper === wp.id
                              ? `2px solid ${activeAccent}`
                              : `1px solid ${theme.divider}`,
                        }}
                      >
                        <span>{isFa ? wp.labelFa : wp.labelEn}</span>
                        {activeWallpaper === wp.id && <Check size={14} style={{ color: activeAccent }} />}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Analytics */}
            {channelTab === 'analytics' && (
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl p-3.5" style={{ backgroundColor: theme.surfaceSecondary }}>
                  <div className="flex items-center gap-1.5 text-[11px]" style={{ color: theme.textSecondary }}>
                    <BarChart2 size={13} /> {isFa ? 'کل بازدیدها' : 'Total Views'}
                  </div>
                  <div className="mt-1 text-xl font-extrabold tabular-nums">
                    {cs.viewsTotal.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-2xl p-3.5" style={{ backgroundColor: theme.surfaceSecondary }}>
                  <div className="text-[11px]" style={{ color: theme.textSecondary }}>
                    {isFa ? 'نرخ رشد' : 'Growth'}
                  </div>
                  <div className="mt-1 text-xl font-extrabold text-emerald-400 tabular-nums">
                    +{cs.growthPercent}%
                  </div>
                </div>
                <div className="rounded-2xl p-3.5" style={{ backgroundColor: theme.surfaceSecondary }}>
                  <div className="text-[11px]" style={{ color: theme.textSecondary }}>
                    {isFa ? 'نرخ تعامل' : 'Engagement'}
                  </div>
                  <div className="mt-1 text-xl font-extrabold tabular-nums" style={{ color: activeAccent }}>
                    {cs.engagementRate}%
                  </div>
                </div>
                <div className="rounded-2xl p-3.5" style={{ backgroundColor: theme.surfaceSecondary }}>
                  <div className="text-[11px]" style={{ color: theme.textSecondary }}>
                    {isFa ? 'درآمد ستاره' : 'Stars Earned'}
                  </div>
                  <div className="mt-1 text-xl font-extrabold text-amber-400 tabular-nums">
                    {cs.starsEarned.toLocaleString()} ⭐
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const ga = thread.groupAdmin;
  if (!ga) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 sm:items-center sm:p-3">
      <div
        className="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl shadow-2xl sm:rounded-3xl"
        style={{
          backgroundColor: theme.windowBg,
          color: theme.textPrimary,
          border: `1px solid ${theme.divider}`,
        }}
      >
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: `1px solid ${theme.divider}` }}
        >
          <div className="flex items-center gap-2">
            <Shield size={20} style={{ color: theme.accent }} />
            <h3 className="text-base font-bold">
              {isFa ? `پنل مدیریت ${thread.title}` : `${thread.title} Admin`}
            </h3>
          </div>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X size={19} />
          </button>
        </div>

        {/* Subtabs */}
        <div
          className="flex gap-1 overflow-x-auto px-3 py-2 no-scrollbar"
          style={{ borderBottom: `1px solid ${theme.divider}` }}
        >
          {(
            [
              { id: 'general', label: isFa ? 'قوانین و ضداسپم' : 'Moderation' },
              { id: 'topics', label: isFa ? 'تاپیک‌ها' : 'Topics' },
              { id: 'links', label: isFa ? 'لینک و درخواست‌ها' : 'Links & Requests' },
              { id: 'members', label: isFa ? 'اعضا و ادمین‌ها' : 'Members' },
              { id: 'logs', label: isFa ? 'لاگ ادمین' : 'Logs' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className="shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: tab === t.id ? `${theme.accent}28` : theme.surfaceSecondary,
                color: tab === t.id ? theme.accent : theme.textSecondary,
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
          {tab === 'general' && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAdminAction('updateRules', { antiSpamEnabled: !ga.antiSpamEnabled })
                }
                className="flex min-h-[42px] w-full items-center justify-between rounded-2xl px-3.5 py-2 cursor-pointer"
                style={{ backgroundColor: theme.surfaceSecondary }}
              >
                <span>{isFa ? 'فیلتر هوشمند ضد اسپم' : 'Anti-Spam Filter'}</span>
                <span className="font-bold" style={{ color: theme.accent }}>
                  {ga.antiSpamEnabled ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAdminAction('updateRules', { protectContent: !ga.protectContent })
                }
                className="flex min-h-[42px] w-full items-center justify-between rounded-2xl px-3.5 py-2 cursor-pointer"
                style={{ backgroundColor: theme.surfaceSecondary }}
              >
                <span>{isFa ? 'ممنوعیت فوروارد و ذخیره محتوا' : 'Protect Content (No Forward)'}</span>
                <span className="font-bold" style={{ color: theme.accent }}>
                  {ga.protectContent ? 'ON' : 'OFF'}
                </span>
              </button>

              <div className="rounded-2xl p-3" style={{ backgroundColor: theme.surfaceSecondary }}>
                <label className="mb-1 block font-semibold">
                  {isFa ? 'کلمات ممنوعه (جداشده با کاما):' : 'Banned Words (comma separated):'}
                </label>
                <input
                  type="text"
                  value={bannedWordsDraft}
                  onChange={(e) => setBannedWordsDraft(e.target.value)}
                  className="w-full rounded-xl px-2.5 py-2 outline-none"
                  style={{ backgroundColor: theme.windowBg }}
                />
              </div>

              <div className="rounded-2xl p-3" style={{ backgroundColor: theme.surfaceSecondary }}>
                <label className="mb-1 block font-semibold">
                  {isFa ? 'حالت آرام (Slow Mode):' : 'Slow Mode Interval:'}
                </label>
                <select
                  value={slowModeSec}
                  onChange={(e) => setSlowModeSec(Number(e.target.value))}
                  className="w-full rounded-xl px-2.5 py-2 outline-none"
                  style={{ backgroundColor: theme.windowBg }}
                >
                  <option value={0}>Off</option>
                  <option value={10}>10s</option>
                  <option value={30}>30s</option>
                  <option value={60}>1m</option>
                  <option value={300}>5m</option>
                </select>
              </div>

              <div className="rounded-2xl p-3" style={{ backgroundColor: theme.surfaceSecondary }}>
                <label className="mb-1 block font-semibold">
                  {isFa ? 'پیام خوشامدگویی:' : 'Welcome Message:'}
                </label>
                <input
                  type="text"
                  value={welcomeDraft}
                  onChange={(e) => setWelcomeDraft(e.target.value)}
                  className="w-full rounded-xl px-2.5 py-2 outline-none"
                  style={{ backgroundColor: theme.windowBg }}
                />
              </div>

              <div className="rounded-2xl p-3" style={{ backgroundColor: theme.surfaceSecondary }}>
                <label className="mb-1 block font-semibold">
                  {isFa ? 'قوانین گروه:' : 'Group Rules:'}
                </label>
                <textarea
                  rows={2}
                  value={rulesDraft}
                  onChange={(e) => setRulesDraft(e.target.value)}
                  className="w-full rounded-xl px-2.5 py-2 outline-none"
                  style={{ backgroundColor: theme.windowBg }}
                />
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAdminAction('updateRules', {
                    rules: rulesDraft,
                    welcomeMessage: welcomeDraft,
                    slowModeSec,
                    bannedWords: bannedWordsDraft
                      .split(',')
                      .map((w) => w.trim())
                      .filter(Boolean),
                  })
                }
                className="min-h-[42px] w-full rounded-2xl font-bold text-white cursor-pointer"
                style={{ backgroundColor: theme.accent }}
              >
                {isFa ? 'ذخیره تنظیمات گروه' : 'Save Group Settings'}
              </button>
            </>
          )}

          {tab === 'topics' && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => runAdminAction('toggleTopics')}
                className="flex min-h-[44px] w-full items-center justify-between rounded-2xl px-3.5 py-2 cursor-pointer"
                style={{ backgroundColor: theme.surfaceSecondary }}
              >
                <span className="flex items-center gap-2 font-semibold">
                  <MessageSquare size={15} />{' '}
                  {isFa ? 'فعال‌سازی تاپیک‌ها (Forum Topics)' : 'Enable Forum Topics'}
                </span>
                <span className="font-bold" style={{ color: theme.accent }}>
                  {ga.topicsEnabled ? 'ON' : 'OFF'}
                </span>
              </button>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={topicIcon}
                  onChange={(e) => setTopicIcon(e.target.value)}
                  className="w-12 rounded-xl px-2 py-2 text-center text-base outline-none"
                  style={{ backgroundColor: theme.surfaceSecondary }}
                />
                <input
                  type="text"
                  value={topicTitle}
                  onChange={(e) => setTopicTitle(e.target.value)}
                  placeholder={isFa ? 'عنوان تاپیک جدید...' : 'New topic title...'}
                  className="flex-1 rounded-xl px-3 py-2 outline-none"
                  style={{ backgroundColor: theme.surfaceSecondary }}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!topicTitle.trim()) return;
                    runAdminAction('addTopic', { title: topicTitle.trim(), icon: topicIcon });
                    setTopicTitle('');
                  }}
                  className="flex items-center gap-1 rounded-xl px-3 py-2 font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: theme.accent }}
                >
                  <Plus size={14} /> {isFa ? 'افزودن' : 'Add'}
                </button>
              </div>

              <div className="space-y-1.5">
                {ga.topics.map((tp) => (
                  <div
                    key={tp.id}
                    className="flex items-center justify-between rounded-xl px-3 py-2"
                    style={{ backgroundColor: theme.surfaceSecondary }}
                  >
                    <span className="font-semibold">
                      {tp.icon} {tp.title}
                    </span>
                    <span style={{ color: theme.textSecondary }}>Active</span>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'links' && (
            <>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={linkLabel}
                  onChange={(e) => setLinkLabel(e.target.value)}
                  placeholder="Link label"
                  className="flex-1 rounded-xl px-3 py-2 outline-none"
                  style={{ backgroundColor: theme.surfaceSecondary }}
                />
                <input
                  type="number"
                  value={linkMaxUses}
                  onChange={(e) => setLinkMaxUses(e.target.value)}
                  placeholder="Max uses"
                  className="w-24 rounded-xl px-2.5 py-2 outline-none"
                  style={{ backgroundColor: theme.surfaceSecondary }}
                />
                <button
                  type="button"
                  onClick={() =>
                    runAdminAction('addInviteLink', {
                      label: linkLabel,
                      maxUses: linkMaxUses ? Number(linkMaxUses) : undefined,
                      expiresHours: 48,
                    })
                  }
                  className="flex items-center gap-1 rounded-xl px-3 py-2 font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: theme.accent }}
                >
                  <Link2 size={14} /> +
                </button>
              </div>

              <div className="space-y-2">
                {ga.inviteLinks.map((lk) => (
                  <div
                    key={lk.id}
                    className="flex items-center justify-between rounded-xl p-2.5"
                    style={{ backgroundColor: theme.surfaceSecondary }}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold">{lk.label}</div>
                      <div className="truncate font-mono text-[11px]" style={{ color: theme.accent }}>
                        {lk.url}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(lk.url);
                          setCopiedId(lk.id);
                          setTimeout(() => setCopiedId(null), 1500);
                        }}
                        className="rounded-lg bg-white/10 p-1.5 cursor-pointer"
                      >
                        {copiedId === lk.id ? <Check size={13} /> : <Copy size={13} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => runAdminAction('revokeInviteLink', { linkId: lk.id })}
                        className="rounded-lg bg-rose-500/20 p-1.5 text-rose-400 cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2 font-semibold" style={{ color: theme.textSecondary }}>
                {isFa ? 'درخواست‌های عضویت' : 'Pending Join Requests'} ({ga.joinRequests.length})
              </div>
              {ga.joinRequests.map((jr) => (
                <div
                  key={jr.id}
                  className="flex items-center justify-between rounded-xl p-2.5"
                  style={{ backgroundColor: theme.surfaceSecondary }}
                >
                  <div>
                    <div className="font-semibold">{jr.name}</div>
                    <div style={{ color: theme.textSecondary }}>@{jr.username}</div>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        runAdminAction('resolveJoinRequest', { requestId: jr.id, approve: true })
                      }
                      className="rounded-lg bg-emerald-500/20 px-2.5 py-1 font-semibold text-emerald-300 cursor-pointer"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        runAdminAction('resolveJoinRequest', { requestId: jr.id, approve: false })
                      }
                      className="rounded-lg bg-rose-500/20 px-2.5 py-1 font-semibold text-rose-300 cursor-pointer"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))}
            </>
          )}

          {tab === 'members' && (
            <div className="space-y-2">
              {ga.members.map((m) => (
                <div
                  key={m.userId}
                  className="flex items-center justify-between rounded-xl p-2.5"
                  style={{ backgroundColor: theme.surfaceSecondary }}
                >
                  <div>
                    <div className="flex items-center gap-1.5 font-semibold">
                      <Users size={13} style={{ color: theme.accent }} />
                      <span>{m.name}</span>
                      <span
                        className="rounded px-1.5 py-0.5 text-[10px]"
                        style={{ backgroundColor: `${theme.accent}25`, color: theme.accent }}
                      >
                        {m.role}
                      </span>
                    </div>
                    <div style={{ color: theme.textSecondary }}>
                      @{m.username} {m.customTitle ? `· ${m.customTitle}` : ''}
                      {m.banned ? ' · BANNED' : ''}
                    </div>
                  </div>
                  {m.role !== 'owner' && (
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          runAdminAction('updateMember', {
                            userId: m.userId,
                            role: m.role === 'admin' ? 'member' : 'admin',
                            customTitle: m.role === 'admin' ? '' : 'Moderator',
                          })
                        }
                        className="rounded-lg bg-white/10 px-2 py-1 cursor-pointer"
                        title="Toggle Admin"
                      >
                        <UserCheck size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runAdminAction('updateMember', {
                            userId: m.userId,
                            banned: !m.banned,
                          })
                        }
                        className="rounded-lg bg-rose-500/20 px-2 py-1 text-rose-400 cursor-pointer"
                      >
                        {m.banned ? 'Unban' : 'Ban'}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {tab === 'logs' && (
            <div className="space-y-2">
              {ga.adminLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-start gap-2 rounded-xl p-2.5"
                  style={{ backgroundColor: theme.surfaceSecondary }}
                >
                  <History size={14} className="mt-0.5 shrink-0" style={{ color: theme.accent }} />
                  <div>
                    <div>
                      <strong>{log.actor}</strong> — {log.action}
                    </div>
                    <div style={{ color: theme.textSecondary }}>
                      {new Date(log.timestamp).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
