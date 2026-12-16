import React, { useEffect, useState } from 'react';
import {
  Archive,
  BadgeCheck,
  Briefcase,
  Cake,
  Camera,
  Check,
  Copy,
  Crown,
  Edit3,
  Gift,
  KeyRound,
  Laptop,
  Lock,
  LogOut,
  Music,
  QrCode,
  Search,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Tag,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { PREMIUM_STATUS_EMOJIS } from '../data/emojis';
import {
  GiftItem,
  Language,
  ServerSession,
  ServerStory,
  ServerUser,
  ThemePalette,
} from '../types';
import { apiFetch } from '../utils/api';

interface ProfileViewProps {
  theme: ThemePalette;
  lang: Language;
  currentUser: ServerUser;
  gifts: GiftItem[];
  stories: ServerStory[];
  onUpdateProfile: (patch: Record<string, unknown>) => Promise<void>;
  onRefreshBootstrap: () => Promise<void>;
  onOpenGiftsMarket: () => void;
  onOpenAuthModal: () => void;
  onOpenSettings: () => void;
  onOpenStars: () => void;
}

const AVATAR_SWATCHES = [
  '#3390ec',
  '#8b5cf6',
  '#ec4899',
  '#10b981',
  '#f59e0b',
  '#06b6d4',
  '#e17076',
  '#6366f1',
];

const STATUS_PACKS = [
  { id: 'collectibles', labelFa: 'کلکسیونی‌ها', labelEn: 'Collectibles', emojis: ['💎', '❄️', '👑', '⚡', '🔥', '🚀', '🦄', '🌟'] },
  { id: 'emojigram', labelFa: '@emojigram', labelEn: '@emojigram', emojis: ['😎', '🫶', '✨', '🎯', '🏆', '🎭', '🛸', '💫'] },
  { id: 'iran', labelFa: '@iran', labelEn: '@iran', emojis: ['🦁', '🌹', '🕌', '☕', '🎧', '💻', '🎮', '📚'] },
];

function getGiftBackdropGradient(backdrop?: string, rarity?: string): string {
  const key = (backdrop || rarity || '').toLowerCase();
  if (key.includes('cobalt') || key.includes('blue') || key.includes('ocean')) {
    return 'linear-gradient(145deg, rgba(37,99,235,0.42), rgba(14,165,233,0.22))';
  }
  if (key.includes('indigo') || key.includes('velvet') || key.includes('epic')) {
    return 'linear-gradient(145deg, rgba(139,92,246,0.42), rgba(236,72,153,0.22))';
  }
  if (key.includes('amber') || key.includes('solar') || key.includes('legend')) {
    return 'linear-gradient(145deg, rgba(245,158,11,0.42), rgba(234,88,12,0.22))';
  }
  if (key.includes('cyan') || key.includes('aurora') || key.includes('mint')) {
    return 'linear-gradient(145deg, rgba(16,185,129,0.40), rgba(6,182,212,0.22))';
  }
  return 'linear-gradient(145deg, rgba(59,130,246,0.28), rgba(99,102,241,0.22))';
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  theme,
  lang,
  currentUser,
  gifts,
  stories,
  onUpdateProfile,
  onRefreshBootstrap,
  onOpenGiftsMarket,
  onOpenAuthModal,
  onOpenSettings,
  onOpenStars,
}) => {
  const isFa = lang === 'fa';
  const [bottomTab, setBottomTab] = useState<'gifts' | 'stories' | 'security'>(
    currentUser.defaultProfileTab === 'stories' ? 'stories' : 'gifts'
  );

  // Modals & Popovers
  const [statusPopoverOpen, setStatusPopoverOpen] = useState(false);
  const [statusSearch, setStatusSearch] = useState('');
  const [statusPack, setStatusPack] = useState(STATUS_PACKS[0].id);
  const [ratingModalOpen, setRatingModalOpen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [inspectGift, setInspectGift] = useState<GiftItem | null>(null);
  const [sellPriceDraft, setSellPriceDraft] = useState('200');
  const [busyGiftId, setBusyGiftId] = useState<string | null>(null);

  // Edit profile form
  const [firstName, setFirstName] = useState(currentUser.firstName);
  const [lastName, setLastName] = useState(currentUser.lastName);
  const [username, setUsername] = useState(currentUser.username);
  const [bio, setBio] = useState(currentUser.bio);
  const [birthday, setBirthday] = useState(currentUser.birthday || '');
  const [profileMusic, setProfileMusic] = useState(currentUser.profileMusic || '');
  const [defaultTab, setDefaultTab] = useState<'gifts' | 'stories' | 'media'>(
    currentUser.defaultProfileTab
  );

  // Security / 2FA / Sessions / Business
  const [twoFaPass, setTwoFaPass] = useState('');
  const [twoFaHint, setTwoFaHint] = useState(currentUser.twoFactorHint || '');
  const [sessions, setSessions] = useState<ServerSession[]>([]);
  const [bizEnabled, setBizEnabled] = useState(currentUser.business.enabled);
  const [bizHours, setBizHours] = useState(currentUser.business.hours);
  const [bizLocation, setBizLocation] = useState(currentUser.business.location);
  const [bizGreeting, setBizGreeting] = useState(currentUser.business.greetingMessage);
  const [bizAway, setBizAway] = useState(currentUser.business.awayMessage);

  const [statusMsg, setStatusMsg] = useState('');
  const [copiedUser, setCopiedUser] = useState(false);

  const myGifts = gifts.filter((g) => g.ownerId === currentUser.id);
  const myStories = stories.filter((s) => s.authorId === currentUser.id);
  const archiveStories = myStories.length > 0 ? myStories : stories;

  useEffect(() => {
    setFirstName(currentUser.firstName);
    setLastName(currentUser.lastName);
    setUsername(currentUser.username);
    setBio(currentUser.bio);
    setBirthday(currentUser.birthday || '');
    setProfileMusic(currentUser.profileMusic || '');
    setDefaultTab(currentUser.defaultProfileTab);
  }, [currentUser]);

  const loadSessions = async () => {
    try {
      const res = await apiFetch<{ sessions: ServerSession[] }>('/api/sessions');
      setSessions(res.sessions);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (bottomTab === 'security') {
      loadSessions();
    }
  }, [bottomTab]);

  const flash = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 2200);
  };

  const handleSaveInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateProfile({
      firstName,
      lastName,
      username,
      bio,
      birthday,
      profileMusic,
      defaultProfileTab: defaultTab,
    });
    setEditModalOpen(false);
    flash(isFa ? 'اطلاعات پروفایل ذخیره شد ✓' : 'Profile updated ✓');
  };

  const handleSave2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/profile/2fa', {
      method: 'POST',
      json: { password: twoFaPass, hint: twoFaHint },
    });
    setTwoFaPass('');
    await onRefreshBootstrap();
    flash(twoFaPass ? (isFa ? 'رمز دومرحله‌ای فعال شد ✓' : '2FA Enabled ✓') : (isFa ? 'رمز دومرحله‌ای غیرفعال شد' : '2FA Disabled'));
  };

  const handleSaveBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateProfile({
      business: {
        ...currentUser.business,
        enabled: bizEnabled,
        hours: bizHours,
        location: bizLocation,
        greetingMessage: bizGreeting,
        awayMessage: bizAway,
      },
    });
    flash(isFa ? 'تنظیمات کسب‌وکار ذخیره شد ✓' : 'Business settings saved ✓');
  };

  const handleToggleGiftSale = async (gift: GiftItem) => {
    setBusyGiftId(gift.id);
    try {
      const nextPrice = gift.forSalePriceStars ? 0 : Math.max(10, Number(sellPriceDraft) || gift.starsValue || 200);
      const res = await apiFetch<{ gift: GiftItem }>(`/api/gifts/${gift.id}/list`, {
        method: 'POST',
        json: { priceStars: nextPrice },
      });
      setInspectGift(res.gift);
      await onRefreshBootstrap();
      flash(
        nextPrice > 0
          ? isFa
            ? `هدیه با قیمت ${nextPrice} ⭐ برای فروش گذاشته شد`
            : `Listed for ${nextPrice} ⭐`
          : isFa
            ? 'از لیست فروش خارج شد'
            : 'Removed from sale'
      );
    } finally {
      setBusyGiftId(null);
    }
  };

  const handleUpgradeGift = async (gift: GiftItem) => {
    setBusyGiftId(gift.id);
    try {
      const res = await apiFetch<{ gift: GiftItem }>(`/api/gifts/${gift.id}/upgrade`, {
        method: 'POST',
      });
      setInspectGift(res.gift);
      await onRefreshBootstrap();
      flash(isFa ? 'هدیه به کلکسیونی ارتقا یافت 💎' : 'Upgraded to Collectible 💎');
    } finally {
      setBusyGiftId(null);
    }
  };

  const ratingLevel = Math.max(1, Math.round(currentUser.rating / 12));

  return (
    <div
      className="flex h-full flex-1 flex-col overflow-y-auto"
      style={{ backgroundColor: theme.windowBg, color: theme.textPrimary }}
    >
      {/* Top Action Strip */}
      <header
        className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between px-4 backdrop-blur-xl"
        style={{
          backgroundColor: theme.isDark ? 'rgba(13, 21, 32, 0.86)' : 'rgba(255,255,255,0.88)',
          borderBottom: `1px solid ${theme.divider}`,
        }}
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setQrModalOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-full cursor-pointer"
            style={{ backgroundColor: theme.surfaceSecondary, color: theme.accent }}
            title="QR Code"
          >
            <QrCode size={18} />
          </button>
          <button
            type="button"
            onClick={onOpenStars}
            className="flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-400 cursor-pointer"
          >
            <Star size={13} className="fill-amber-400" />
            <span className="tabular-nums">{(currentUser.starsBalance ?? 0).toLocaleString()}</span>
          </button>
        </div>

        <h2 className="text-sm font-bold">{isFa ? 'پروفایل' : 'My Profile'}</h2>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenAuthModal}
            className="rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: theme.surfaceSecondary, color: theme.accent }}
          >
            {isFa ? 'تغییر حساب' : 'Switch'}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex h-9 w-9 items-center justify-center rounded-full cursor-pointer"
            style={{ backgroundColor: theme.surfaceSecondary }}
            title={isFa ? 'تنظیمات' : 'Settings'}
          >
            <Settings size={17} />
          </button>
        </div>
      </header>

      <div className="mx-auto w-full max-w-xl space-y-4 px-4 pt-5 pb-28">
        {/* Centered Hero Avatar + Name + Animated Status + Level Pill */}
        <div className="relative flex flex-col items-center text-center">
          <div className="relative">
            <div
              className="flex h-[88px] w-[88px] items-center justify-center rounded-full text-3xl font-extrabold text-white shadow-xl"
              style={{
                backgroundColor: currentUser.avatarColor,
                boxShadow: `0 12px 32px ${currentUser.avatarColor}55`,
              }}
            >
              {currentUser.firstName[0]}
              {currentUser.lastName[0] || ''}
            </div>
            <button
              type="button"
              onClick={() => setAvatarPickerOpen((p) => !p)}
              className="absolute -bottom-1 -end-1 flex h-8 w-8 items-center justify-center rounded-full text-white shadow-md cursor-pointer"
              style={{ backgroundColor: theme.accent, border: `2px solid ${theme.windowBg}` }}
              title={isFa ? 'تغییر رنگ آواتار' : 'Change Photo Color'}
            >
              <Camera size={14} />
            </button>
          </div>

          {avatarPickerOpen && (
            <div
              className="mt-3 flex flex-wrap justify-center gap-2 rounded-2xl p-2.5"
              style={{ backgroundColor: theme.surfaceSecondary, border: `1px solid ${theme.divider}` }}
            >
              {AVATAR_SWATCHES.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={async () => {
                    await onUpdateProfile({ avatarColor: col });
                    setAvatarPickerOpen(false);
                    flash(isFa ? 'رنگ پروفایل تغییر کرد ✓' : 'Avatar updated ✓');
                  }}
                  className="flex h-7 w-7 items-center justify-center rounded-full cursor-pointer"
                  style={{ backgroundColor: col }}
                >
                  {currentUser.avatarColor === col && <Check size={13} className="text-white" />}
                </button>
              ))}
            </div>
          )}

          <div className="mt-3 flex items-center justify-center gap-1.5 text-xl font-extrabold">
            <span>
              {currentUser.firstName} {currentUser.lastName}
            </span>
            {currentUser.verified && <BadgeCheck size={19} className="text-sky-400" />}
            <button
              type="button"
              onClick={() => setStatusPopoverOpen((p) => !p)}
              className="anim-emoji-pulse flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-lg cursor-pointer"
              title={isFa ? 'تغییر ایموجی وضعیت' : 'Change Emoji Status'}
            >
              {currentUser.emojiStatus || '💎'}
            </button>
          </div>

          <div className="mt-1 flex items-center gap-2 text-xs">
            <span className="font-medium text-sky-400">
              {isFa ? 'آنلاین' : 'online'}
            </span>
            <span style={{ color: theme.textSecondary }}>·</span>
            <button
              type="button"
              onClick={() => setRatingModalOpen(true)}
              className="flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-0.5 font-bold text-sky-400 cursor-pointer"
            >
              <Sparkles size={11} />
              <span>
                {isFa ? `سطح ${ratingLevel} · ★ ${currentUser.rating}` : `Lvl ${ratingLevel} · ★ ${currentUser.rating}`}
              </span>
            </button>
          </div>

          {/* Collectible Emoji Status Popover (Video 02:51) */}
          {statusPopoverOpen && (
            <div
              className="mt-3 w-full rounded-3xl p-3.5 text-start shadow-2xl"
              style={{
                backgroundColor: theme.surfaceSecondary,
                border: `1px solid ${theme.divider}`,
              }}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold">
                  {isFa ? 'تنظیم وضعیت ایموجی کلکسیونی' : 'Set Emoji Status'}
                </span>
                <button
                  type="button"
                  onClick={() => setStatusPopoverOpen(false)}
                  className="cursor-pointer"
                  style={{ color: theme.textSecondary }}
                >
                  <X size={16} />
                </button>
              </div>
              <div
                className="mb-2.5 flex items-center gap-2 rounded-xl px-3 py-1.5"
                style={{ backgroundColor: theme.windowBg }}
              >
                <Search size={14} style={{ color: theme.textSecondary }} />
                <input
                  type="text"
                  value={statusSearch}
                  onChange={(e) => setStatusSearch(e.target.value)}
                  placeholder={isFa ? 'جست‌وجوی پک ایموجی...' : 'Search emoji pack...'}
                  className="w-full bg-transparent text-xs outline-none"
                />
              </div>
              <div className="mb-2.5 flex gap-1.5 overflow-x-auto no-scrollbar">
                {STATUS_PACKS.map((pk) => (
                  <button
                    key={pk.id}
                    type="button"
                    onClick={() => setStatusPack(pk.id)}
                    className="shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer"
                    style={{
                      backgroundColor: statusPack === pk.id ? theme.accent : theme.windowBg,
                      color: statusPack === pk.id ? '#fff' : theme.textSecondary,
                    }}
                  >
                    {isFa ? pk.labelFa : pk.labelEn}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-8 gap-1.5">
                {Array.from(
                  new Set([
                    ...(STATUS_PACKS.find((p) => p.id === statusPack)?.emojis || []),
                    ...PREMIUM_STATUS_EMOJIS,
                  ])
                )
                  .filter((em) => !statusSearch.trim() || em.includes(statusSearch))
                  .slice(0, 16)
                  .map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={async () => {
                        await onUpdateProfile({ emojiStatus: em });
                        setStatusPopoverOpen(false);
                        flash(isFa ? `وضعیت ${em} تنظیم شد` : `Status set to ${em}`);
                      }}
                      className="flex h-10 items-center justify-center rounded-xl text-xl transition-transform active:scale-90 cursor-pointer"
                      style={{
                        backgroundColor:
                          currentUser.emojiStatus === em ? `${theme.accent}33` : theme.windowBg,
                      }}
                    >
                      {em}
                    </button>
                  ))}
              </div>
            </div>
          )}

          {/* 3 Horizontal Quick Action Pills (Set Photo, Edit Info, Settings) */}
          <div className="mt-4 grid w-full grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setAvatarPickerOpen((p) => !p)}
              className="flex flex-col items-center justify-center gap-1 rounded-2xl py-2.5 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: theme.surfaceSecondary,
                color: theme.accent,
              }}
            >
              <Camera size={17} />
              <span>{isFa ? 'تنظیم عکس' : 'Set Photo'}</span>
            </button>
            <button
              type="button"
              onClick={() => setEditModalOpen(true)}
              className="flex flex-col items-center justify-center gap-1 rounded-2xl py-2.5 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: theme.surfaceSecondary,
                color: theme.accent,
              }}
            >
              <Edit3 size={17} />
              <span>{isFa ? 'ویرایش اطلاعات' : 'Edit Info'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="flex flex-col items-center justify-center gap-1 rounded-2xl py-2.5 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: theme.surfaceSecondary,
                color: theme.accent,
              }}
            >
              <Settings size={17} />
              <span>{isFa ? 'تنظیمات' : 'Settings'}</span>
            </button>
          </div>
        </div>

        {statusMsg && (
          <div className="rounded-2xl bg-emerald-500/20 px-4 py-2 text-center text-xs font-semibold text-emerald-300">
            {statusMsg}
          </div>
        )}

        {/* Telegram Grouped Dark Info Card */}
        <div
          className="divide-y rounded-3xl text-xs"
          style={{
            backgroundColor: theme.surfaceSecondary,
            borderColor: theme.divider,
          }}
        >
          <div className="flex items-center justify-between px-4 py-3" style={{ borderColor: theme.divider }}>
            <div>
              <div className="text-sm font-medium tabular-nums" dir="ltr">
                +{currentUser.phone}
              </div>
              <div className="text-[11px]" style={{ color: theme.textSecondary }}>
                {isFa ? 'شماره تلفن' : 'Mobile'}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between px-4 py-3" style={{ borderColor: theme.divider }}>
            <div>
              <div className="text-sm font-medium" style={{ color: theme.accent }}>
                @{currentUser.username}
              </div>
              <div className="text-[11px]" style={{ color: theme.textSecondary }}>
                {isFa ? 'نام کاربری' : 'Username'}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(`@${currentUser.username}`);
                  setCopiedUser(true);
                  setTimeout(() => setCopiedUser(false), 1500);
                }}
                className="rounded-lg bg-white/10 p-2 cursor-pointer"
              >
                {copiedUser ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
              </button>
              <button
                type="button"
                onClick={() => setQrModalOpen(true)}
                className="rounded-lg bg-white/10 p-2 cursor-pointer"
                style={{ color: theme.accent }}
              >
                <QrCode size={14} />
              </button>
            </div>
          </div>

          <div className="px-4 py-3" style={{ borderColor: theme.divider }}>
            <div className="text-sm">{currentUser.bio || (isFa ? 'بدون بیوگرافی' : 'No bio yet')}</div>
            <div className="text-[11px]" style={{ color: theme.textSecondary }}>
              {isFa ? 'بیوگرافی' : 'Bio'}
            </div>
          </div>

          {(currentUser.birthday || currentUser.profileMusic) && (
            <div className="flex flex-wrap gap-4 px-4 py-3" style={{ borderColor: theme.divider }}>
              {currentUser.birthday && (
                <div className="flex items-center gap-2">
                  <Cake size={15} className="text-pink-400" />
                  <span>{currentUser.birthday}</span>
                </div>
              )}
              {currentUser.profileMusic && (
                <div className="flex items-center gap-2">
                  <Music size={15} style={{ color: theme.accent }} />
                  <span>{currentUser.profileMusic}</span>
                </div>
              )}
            </div>
          )}

          {currentUser.collectibleUsernames.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 px-4 py-3" style={{ borderColor: theme.divider }}>
              <span className="text-[11px]" style={{ color: theme.textSecondary }}>
                {isFa ? 'آیدی‌های کلکسیونی:' : 'Collectibles:'}
              </span>
              {currentUser.collectibleUsernames.map((cu) => (
                <span
                  key={cu}
                  className="rounded-full bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky-400"
                >
                  💎 {cu}
                </span>
              ))}
            </div>
          )}

          {currentUser.business.enabled && (
            <div className="flex items-center justify-between px-4 py-3" style={{ borderColor: theme.divider }}>
              <div className="flex items-center gap-2">
                <Briefcase size={15} className="text-emerald-400" />
                <span>{currentUser.business.hours || '09:00 - 21:00'}</span>
              </div>
              <span className="text-[11px] text-emerald-400">
                {currentUser.business.location || (isFa ? 'حساب تجاری فعال' : 'Business Active')}
              </span>
            </div>
          )}
        </div>

        {/* Profile Bottom Tabs (Gifts | Stories Archive | Security & Sessions) */}
        <div
          className="grid grid-cols-3 rounded-2xl p-1"
          style={{ backgroundColor: theme.surfaceSecondary }}
        >
          {(
            [
              { id: 'gifts', label: isFa ? `هدیه‌ها (${myGifts.length})` : `Gifts (${myGifts.length})`, icon: Gift },
              { id: 'stories', label: isFa ? 'بایگانی استوری' : 'Archived Posts', icon: Archive },
              { id: 'security', label: isFa ? 'امنیت و نشست‌ها' : 'Security & Devices', icon: ShieldCheck },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = bottomTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setBottomTab(t.id)}
                className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold transition-all cursor-pointer"
                style={{
                  backgroundColor: active ? theme.windowBg : 'transparent',
                  color: active ? theme.accent : theme.textSecondary,
                }}
              >
                <Icon size={14} />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* 3-Column Square Collectible Gifts Grid (Video 04:16 - 04:29) */}
        {bottomTab === 'gifts' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold" style={{ color: theme.textSecondary }}>
                {isFa ? 'کلکسیون هدایای پروفایل' : 'Profile Gifts Showcase'}
              </span>
              <button
                type="button"
                onClick={onOpenGiftsMarket}
                className="flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold text-white cursor-pointer"
                style={{ backgroundColor: theme.accent }}
              >
                <Gift size={13} />
                <span>{isFa ? 'ارسال / بازار هدیه' : 'Gift Market'}</span>
              </button>
            </div>

            {myGifts.length === 0 ? (
              <div
                className="rounded-3xl p-8 text-center text-xs"
                style={{ backgroundColor: theme.surfaceSecondary, color: theme.textSecondary }}
              >
                {isFa ? 'هنوز هدیه‌ای ندارید — از بازار کلکسیونی هدیه بخرید' : 'No gifts yet — explore the Collectibles Market'}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2.5">
                {myGifts.map((g, idx) => {
                  const serial = g.modelTrait?.match(/#\d+/)?.[0] || `#${121 + idx}`;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        setInspectGift(g);
                        setSellPriceDraft(String(g.forSalePriceStars || Math.max(100, g.starsValue)));
                      }}
                      className="relative flex aspect-square flex-col items-center justify-center overflow-hidden rounded-2xl p-2 text-center transition-transform active:scale-95 cursor-pointer"
                      style={{
                        background: getGiftBackdropGradient(g.backdropTrait, g.rarity),
                        border: `1px solid ${theme.divider}`,
                      }}
                    >
                      {/* Diagonal Green Sale Ribbon like Telegram 12 video */}
                      {g.forSalePriceStars && (
                        <div className="absolute -start-7 top-3 -rotate-45 bg-emerald-500 px-7 py-0.5 text-[9px] font-extrabold text-white shadow">
                          ★ {g.forSalePriceStars}
                        </div>
                      )}
                      <span className="anim-emoji-float text-4xl drop-shadow">{g.emoji}</span>
                      <span className="mt-1.5 line-clamp-1 text-[11px] font-bold text-white">
                        {g.name}
                      </span>
                      <span className="text-[10px] font-semibold text-white/75 tabular-nums">
                        {serial} · {g.rarity || `${g.starsValue} ⭐`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Archived Posts / Stories Grid */}
        {bottomTab === 'stories' && (
          <div className="grid grid-cols-3 gap-2.5">
            {archiveStories.map((st) => (
              <div
                key={st.id}
                className="flex aspect-[3/4] flex-col justify-between rounded-2xl p-3 text-white shadow"
                style={{ background: st.bgGradient || 'linear-gradient(145deg,#1d4ed8,#7c3aed)' }}
              >
                <div className="flex items-center justify-between text-[10px] text-white/85">
                  <span>{st.emoji}</span>
                  <span>👁 {st.viewerIds.length}</span>
                </div>
                <div className="line-clamp-3 text-[11px] font-semibold leading-snug">
                  {st.caption || st.authorName}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Security, 2FA, Active Devices & Business Suite */}
        {bottomTab === 'security' && (
          <div className="space-y-3 text-xs">
            {/* 2FA Form */}
            <form
              onSubmit={handleSave2FA}
              className="space-y-2.5 rounded-3xl p-4"
              style={{ backgroundColor: theme.surfaceSecondary }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold">
                  <KeyRound size={17} style={{ color: theme.accent }} />
                  <span>{isFa ? 'رمز عبور دو مرحله‌ای (2FA)' : 'Two-Step Verification'}</span>
                </div>
                <span className="text-[11px] font-bold text-emerald-400">
                  {currentUser.hasTwoFactor ? (isFa ? 'فعال' : 'Active') : (isFa ? 'خاموش' : 'Off')}
                </span>
              </div>
              <input
                type="password"
                value={twoFaPass}
                onChange={(e) => setTwoFaPass(e.target.value)}
                placeholder={isFa ? 'رمز جدید (خالی بگذارید = غیرفعال)' : 'New password (empty to disable)'}
                className="w-full rounded-xl px-3 py-2.5 outline-none"
                style={{ backgroundColor: theme.windowBg }}
              />
              <input
                type="text"
                value={twoFaHint}
                onChange={(e) => setTwoFaHint(e.target.value)}
                placeholder={isFa ? 'راهنمای رمز (اختیاری)' : 'Password hint'}
                className="w-full rounded-xl px-3 py-2.5 outline-none"
                style={{ backgroundColor: theme.windowBg }}
              />
              <button
                type="submit"
                className="min-h-[42px] w-full rounded-xl font-bold text-white cursor-pointer"
                style={{ backgroundColor: theme.accent }}
              >
                {isFa ? 'به‌روزرسانی رمز دومرحله‌ای' : 'Update 2FA'}
              </button>
            </form>

            {/* Passkey & Auto-Delete */}
            <div className="space-y-2 rounded-3xl p-4" style={{ backgroundColor: theme.surfaceSecondary }}>
              <button
                type="button"
                onClick={() => onUpdateProfile({ passkeyEnabled: !currentUser.passkeyEnabled })}
                className="flex min-h-[42px] w-full items-center justify-between rounded-xl px-3 py-2 cursor-pointer"
                style={{ backgroundColor: theme.windowBg }}
              >
                <span className="flex items-center gap-2 font-semibold">
                  <ShieldCheck size={15} style={{ color: theme.accent }} />
                  {isFa ? 'ورود با Passkey / اثر انگشت' : 'Passkey / Biometric Login'}
                </span>
                <span className="font-bold" style={{ color: theme.accent }}>
                  {currentUser.passkeyEnabled ? 'ON' : 'OFF'}
                </span>
              </button>

              <div
                className="flex items-center justify-between rounded-xl px-3 py-2"
                style={{ backgroundColor: theme.windowBg }}
              >
                <span className="flex items-center gap-2 font-semibold">
                  <Lock size={15} style={{ color: theme.accent }} />
                  {isFa ? 'حذف خودکار حساب در عدم فعالیت:' : 'If Away for:'}
                </span>
                <select
                  value={currentUser.autoDeleteMonths}
                  onChange={(e) => onUpdateProfile({ autoDeleteMonths: Number(e.target.value) })}
                  className="rounded-lg bg-black/25 px-2.5 py-1 outline-none"
                >
                  <option value={1}>1 Month</option>
                  <option value={6}>6 Months</option>
                  <option value={12}>12 Months</option>
                  <option value={24}>24 Months</option>
                </select>
              </div>
            </div>

            {/* Active Sessions */}
            <div className="space-y-2 rounded-3xl p-4" style={{ backgroundColor: theme.surfaceSecondary }}>
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold">
                  {isFa ? 'نشست‌های فعال و دستگاه‌ها' : 'Active Devices'}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch('/api/sessions/others', { method: 'DELETE' });
                    loadSessions();
                  }}
                  className="flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-1 font-semibold text-rose-400 cursor-pointer"
                >
                  <LogOut size={12} /> {isFa ? 'خروج بقیه' : 'Terminate Others'}
                </button>
              </div>
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-xl p-2.5"
                  style={{ backgroundColor: theme.windowBg }}
                >
                  <div className="flex items-center gap-2.5">
                    {s.platform.toLowerCase().includes('mobile') ? (
                      <Smartphone size={18} style={{ color: theme.accent }} />
                    ) : (
                      <Laptop size={18} style={{ color: theme.accent }} />
                    )}
                    <div>
                      <div className="font-semibold">
                        {s.deviceName}{' '}
                        {s.current && <span className="text-[10px] text-emerald-400">(Current)</span>}
                      </div>
                      <div style={{ color: theme.textSecondary }}>
                        {s.platform} · {s.location}
                      </div>
                    </div>
                  </div>
                  {!s.current && (
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/sessions/${s.id}`, { method: 'DELETE' });
                        loadSessions();
                      }}
                      className="rounded-lg bg-rose-500/20 p-1.5 text-rose-400 cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Business Settings */}
            <form
              onSubmit={handleSaveBusiness}
              className="space-y-2.5 rounded-3xl p-4"
              style={{ backgroundColor: theme.surfaceSecondary }}
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-bold">
                  <Briefcase size={16} style={{ color: theme.accent }} />
                  <span>{isFa ? 'امکانات حساب تجاری' : 'Business Suite'}</span>
                </span>
                <input
                  type="checkbox"
                  checked={bizEnabled}
                  onChange={(e) => setBizEnabled(e.target.checked)}
                />
              </div>
              <input
                type="text"
                value={bizHours}
                onChange={(e) => setBizHours(e.target.value)}
                placeholder={isFa ? 'ساعات کاری (مثلاً 09:00 - 21:00)' : 'Business Hours'}
                className="w-full rounded-xl px-3 py-2 outline-none"
                style={{ backgroundColor: theme.windowBg }}
              />
              <input
                type="text"
                value={bizLocation}
                onChange={(e) => setBizLocation(e.target.value)}
                placeholder={isFa ? 'آدرس یا شهر' : 'Location'}
                className="w-full rounded-xl px-3 py-2 outline-none"
                style={{ backgroundColor: theme.windowBg }}
              />
              <input
                type="text"
                value={bizGreeting}
                onChange={(e) => setBizGreeting(e.target.value)}
                placeholder={isFa ? 'پیام خوشامدگویی خودکار' : 'Greeting Message'}
                className="w-full rounded-xl px-3 py-2 outline-none"
                style={{ backgroundColor: theme.windowBg }}
              />
              <input
                type="text"
                value={bizAway}
                onChange={(e) => setBizAway(e.target.value)}
                placeholder={isFa ? 'پیام نبودن (Away)' : 'Away Message'}
                className="w-full rounded-xl px-3 py-2 outline-none"
                style={{ backgroundColor: theme.windowBg }}
              />
              <button
                type="submit"
                className="min-h-[40px] w-full rounded-xl font-bold text-white cursor-pointer"
                style={{ backgroundColor: theme.accent }}
              >
                {isFa ? 'ذخیره تنظیمات تجاری' : 'Save Business'}
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Gift Inspect Sheet Modal (Video 03:12) */}
      {inspectGift && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 sm:items-center sm:p-4">
          <div
            className="w-full max-w-md overflow-hidden rounded-t-3xl shadow-2xl sm:rounded-3xl"
            style={{ backgroundColor: theme.windowBg, border: `1px solid ${theme.divider}` }}
          >
            <div
              className="relative flex flex-col items-center p-6 text-center text-white"
              style={{ background: getGiftBackdropGradient(inspectGift.backdropTrait, inspectGift.rarity) }}
            >
              <button
                type="button"
                onClick={() => setInspectGift(null)}
                className="absolute end-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-black/35 text-white cursor-pointer"
              >
                <X size={16} />
              </button>
              <div className="anim-emoji-bounce text-6xl drop-shadow-xl">{inspectGift.emoji}</div>
              <h3 className="mt-3 text-lg font-extrabold">{inspectGift.name}</h3>
              <div className="mt-1 flex items-center gap-2 text-xs text-white/85">
                {inspectGift.rarity && (
                  <span className="rounded-full bg-black/30 px-2.5 py-0.5 font-bold">
                    💎 {inspectGift.rarity}
                  </span>
                )}
                <span>★ {inspectGift.starsValue} Stars</span>
              </div>
            </div>

            <div className="space-y-3 p-4 text-xs">
              <div
                className="divide-y rounded-2xl"
                style={{ backgroundColor: theme.surfaceSecondary, borderColor: theme.divider }}
              >
                <div className="flex justify-between px-3.5 py-2.5" style={{ borderColor: theme.divider }}>
                  <span style={{ color: theme.textSecondary }}>{isFa ? 'هدیه از طرف' : 'From'}</span>
                  <span className="font-semibold">{inspectGift.fromName}</span>
                </div>
                {inspectGift.modelTrait && (
                  <div className="flex justify-between px-3.5 py-2.5" style={{ borderColor: theme.divider }}>
                    <span style={{ color: theme.textSecondary }}>{isFa ? 'مدل' : 'Model'}</span>
                    <span className="font-semibold text-sky-400">{inspectGift.modelTrait}</span>
                  </div>
                )}
                {inspectGift.backdropTrait && (
                  <div className="flex justify-between px-3.5 py-2.5" style={{ borderColor: theme.divider }}>
                    <span style={{ color: theme.textSecondary }}>{isFa ? 'پس‌زمینه' : 'Backdrop'}</span>
                    <span className="font-semibold text-violet-400">{inspectGift.backdropTrait}</span>
                  </div>
                )}
                {inspectGift.comment && (
                  <div className="px-3.5 py-2.5 italic" style={{ color: theme.textSecondary }}>
                    “{inspectGift.comment}”
                  </div>
                )}
              </div>

              {!inspectGift.isCollectible && (
                <button
                  type="button"
                  disabled={busyGiftId === inspectGift.id}
                  onClick={() => handleUpgradeGift(inspectGift)}
                  className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-500 to-purple-500 font-bold text-white cursor-pointer"
                >
                  <Sparkles size={15} />
                  <span>{isFa ? 'ارتقا به هدیه کلکسیونی' : 'Upgrade to Collectible'}</span>
                </button>
              )}

              <div className="flex items-center gap-2">
                {!inspectGift.forSalePriceStars && (
                  <input
                    type="number"
                    min={10}
                    value={sellPriceDraft}
                    onChange={(e) => setSellPriceDraft(e.target.value)}
                    className="w-24 rounded-2xl px-3 py-2.5 text-center font-bold outline-none"
                    style={{ backgroundColor: theme.surfaceSecondary }}
                  />
                )}
                <button
                  type="button"
                  disabled={busyGiftId === inspectGift.id}
                  onClick={() => handleToggleGiftSale(inspectGift)}
                  className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-2xl font-bold text-white cursor-pointer"
                  style={{
                    backgroundColor: inspectGift.forSalePriceStars ? '#e11d48' : '#10b981',
                  }}
                >
                  <Tag size={14} />
                  <span>
                    {inspectGift.forSalePriceStars
                      ? isFa
                        ? `لغو فروش (★ ${inspectGift.forSalePriceStars})`
                        : `Unlist (★ ${inspectGift.forSalePriceStars})`
                      : isFa
                        ? `گذاشتن برای فروش (★ ${sellPriceDraft})`
                        : `List for Sale (★ ${sellPriceDraft})`}
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setInspectGift(null);
                  onOpenGiftsMarket();
                }}
                className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-2xl font-bold text-white cursor-pointer"
                style={{ backgroundColor: theme.accent }}
              >
                <Gift size={15} />
                <span>{isFa ? 'ارسال هدیه به دوستان و بازار' : 'Send Gift to Friends'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rating Breakdown Modal (Video 02:47) */}
      {ratingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div
            className="w-full max-w-sm space-y-4 rounded-3xl p-5 shadow-2xl"
            style={{ backgroundColor: theme.windowBg, border: `1px solid ${theme.divider}` }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Crown size={19} className="text-amber-400" />
                <h3 className="text-sm font-bold">
                  {isFa ? `امتیاز پروفایل · سطح ${ratingLevel}` : `Profile Rating · Level ${ratingLevel}`}
                </h3>
              </div>
              <button type="button" onClick={() => setRatingModalOpen(false)} className="cursor-pointer">
                <X size={17} />
              </button>
            </div>
            <div className="rounded-2xl bg-sky-500/15 p-4 text-center">
              <div className="text-3xl font-extrabold text-sky-400 tabular-nums">
                ★ {currentUser.rating}
              </div>
              <div className="mt-1 text-xs" style={{ color: theme.textSecondary }}>
                {isFa ? 'امتیاز بر اساس ستاره‌ها، هدایا و اعتبار حساب' : 'Based on Stars, Collectible Gifts & Verification'}
              </div>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between rounded-xl px-3 py-2" style={{ backgroundColor: theme.surfaceSecondary }}>
                <span>{isFa ? 'هدیه‌های کلکسیونی پروفایل' : 'Collectible Gifts'}</span>
                <span className="font-bold text-emerald-400">+{myGifts.length * 10} ★</span>
              </div>
              <div className="flex justify-between rounded-xl px-3 py-2" style={{ backgroundColor: theme.surfaceSecondary }}>
                <span>{isFa ? 'نشان تأیید و پرمیوم' : 'Verified & Premium'}</span>
                <span className="font-bold text-sky-400">+38 ★</span>
              </div>
              <div className="flex justify-between rounded-xl px-3 py-2" style={{ backgroundColor: theme.surfaceSecondary }}>
                <span>{isFa ? 'تعامل و استوری‌ها' : 'Stories & Activity'}</span>
                <span className="font-bold text-amber-400">+{Math.max(12, archiveStories.length * 6)} ★</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QR Code Modal */}
      {qrModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div
            className="w-full max-w-xs space-y-4 rounded-3xl p-6 text-center shadow-2xl"
            style={{ backgroundColor: theme.windowBg, border: `1px solid ${theme.divider}` }}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold">{isFa ? 'کد QR پروفایل' : 'Profile QR'}</span>
              <button type="button" onClick={() => setQrModalOpen(false)} className="cursor-pointer">
                <X size={17} />
              </button>
            </div>
            <div className="mx-auto flex h-44 w-44 flex-col items-center justify-center rounded-3xl bg-white p-4 text-slate-900 shadow-inner">
              <QrCode size={120} strokeWidth={1.6} />
            </div>
            <div className="text-sm font-bold" style={{ color: theme.accent }}>
              @{currentUser.username}
            </div>
          </div>
        </div>
      )}

      {/* Edit Profile Info Modal */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 sm:items-center sm:p-4">
          <form
            onSubmit={handleSaveInfo}
            className="w-full max-w-md space-y-3 rounded-t-3xl p-5 shadow-2xl sm:rounded-3xl"
            style={{ backgroundColor: theme.windowBg, border: `1px solid ${theme.divider}` }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">{isFa ? 'ویرایش اطلاعات پروفایل' : 'Edit Profile'}</h3>
              <button type="button" onClick={() => setEditModalOpen(false)} className="cursor-pointer">
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder={isFa ? 'نام' : 'First name'}
                className="rounded-xl px-3 py-2.5 text-sm outline-none"
                style={{ backgroundColor: theme.surfaceSecondary }}
              />
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder={isFa ? 'نام خانوادگی' : 'Last name'}
                className="rounded-xl px-3 py-2.5 text-sm outline-none"
                style={{ backgroundColor: theme.surfaceSecondary }}
              />
            </div>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value.replace(/^@/, ''))}
              placeholder={isFa ? 'نام کاربری' : 'Username'}
              className="w-full rounded-xl px-3 py-2.5 text-sm outline-none"
              style={{ backgroundColor: theme.surfaceSecondary }}
            />
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={isFa ? 'بیوگرافی' : 'Bio'}
              className="w-full rounded-xl px-3 py-2 text-sm outline-none"
              style={{ backgroundColor: theme.surfaceSecondary }}
            />
            <div className="grid grid-cols-2 gap-2 text-xs">
              <input
                type="date"
                value={birthday}
                onChange={(e) => setBirthday(e.target.value)}
                className="rounded-xl px-3 py-2 outline-none"
                style={{ backgroundColor: theme.surfaceSecondary }}
              />
              <input
                type="text"
                value={profileMusic}
                onChange={(e) => setProfileMusic(e.target.value)}
                placeholder={isFa ? 'موزیک پروفایل' : 'Profile Music'}
                className="rounded-xl px-3 py-2 outline-none"
                style={{ backgroundColor: theme.surfaceSecondary }}
              />
            </div>
            <div className="flex items-center justify-between text-xs">
              <span>{isFa ? 'تب پیش‌فرض پروفایل:' : 'Default Profile Tab:'}</span>
              <select
                value={defaultTab}
                onChange={(e) => setDefaultTab(e.target.value as 'gifts' | 'stories' | 'media')}
                className="rounded-lg px-2.5 py-1.5 outline-none"
                style={{ backgroundColor: theme.surfaceSecondary }}
              >
                <option value="gifts">{isFa ? 'هدیه‌ها' : 'Gifts'}</option>
                <option value="stories">{isFa ? 'استوری‌ها' : 'Stories'}</option>
                <option value="media">{isFa ? 'رسانه' : 'Media'}</option>
              </select>
            </div>
            <button
              type="submit"
              className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-2xl text-sm font-bold text-white cursor-pointer"
              style={{ backgroundColor: theme.accent }}
            >
              <UserCheck size={16} />
              <span>{isFa ? 'ذخیره تغییرات' : 'Save Changes'}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
