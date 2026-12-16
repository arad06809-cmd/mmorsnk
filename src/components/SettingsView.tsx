import React, { useMemo, useState } from 'react';
import {
  BadgeCheck,
  Bot,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Crown,
  Edit3,
  Gift,
  Languages,
  Lock,
  Palette,
  Phone,
  PhoneCall,
  RotateCcw,
  Star,
  User,
  UserPlus,
  Wallet,
  Wifi,
} from 'lucide-react';
import { THEMES } from '../data/themes';
import {
  CountryInfo,
  Language,
  PrivacyLevel,
  ServerUser,
  ThemeId,
  ThemePalette,
} from '../types';
import { formatPhoneWithCountries } from '../utils/phoneFormat';

interface SettingsViewProps {
  appName: string;
  theme: ThemePalette;
  themeId: ThemeId;
  lang: Language;
  onSelectTheme: (id: ThemeId) => void;
  onToggleLang: () => void;
  currentUser: ServerUser;
  onUpdateProfile: (patch: Record<string, unknown>) => Promise<void>;
  onOpenProfile: () => void;
  onOpenPremium: () => void;
  onOpenStars: () => void;
  onOpenGiftsMarket: () => void;
  onOpenProxyStorage: () => void;
  onOpenBotStudio: () => void;
  onOpenCalls: () => void;
  onOpenWallet: () => void;
  onOpenAuthModal: () => void;
  countries: CountryInfo[];
  onResetWorkspace: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  appName,
  theme,
  themeId,
  lang,
  onSelectTheme,
  onToggleLang,
  currentUser,
  onUpdateProfile,
  onOpenProfile,
  onOpenPremium,
  onOpenStars,
  onOpenGiftsMarket,
  onOpenProxyStorage,
  onOpenBotStudio,
  onOpenCalls,
  onOpenWallet,
  onOpenAuthModal,
  countries,
  onResetWorkspace,
}) => {
  const isFa = lang === 'fa';
  const [samplePhone, setSamplePhone] = useState(currentUser.phone);
  const [appNameDraft, setAppNameDraft] = useState(appName);
  const [savedToast, setSavedToast] = useState(false);
  const [openThemes, setOpenThemes] = useState(true);
  const [openPrivacy, setOpenPrivacy] = useState(false);
  const [openPhoneTester, setOpenPhoneTester] = useState(false);

  const formattedPhone = useMemo(
    () => formatPhoneWithCountries(samplePhone, countries),
    [samplePhone, countries]
  );

  const DisclosureIcon = isFa ? ChevronLeft : ChevronRight;

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appNameDraft.trim()) return;
    await onUpdateProfile({ appName: appNameDraft.trim() });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const privacyFields: { key: keyof NonNullable<ServerUser['privacy']>; label: string }[] = [
    { key: 'phone', label: isFa ? 'شماره تلفن' : 'Phone Number' },
    { key: 'lastSeen', label: isFa ? 'آخرین بازدید و آنلاین' : 'Last Seen & Online' },
    { key: 'profilePhoto', label: isFa ? 'تصویر پروفایل' : 'Profile Photos' },
    { key: 'bio', label: isFa ? 'بیوگرافی' : 'Bio' },
    { key: 'calls', label: isFa ? 'تماس‌ها' : 'Calls' },
    { key: 'groups', label: isFa ? 'دعوت به گروه‌ها و کانال‌ها' : 'Groups & Channels' },
    { key: 'forwards', label: isFa ? 'لینک پیام‌های فورواردشده' : 'Forwarded Messages' },
  ];

  return (
    <div
      className="flex h-full flex-1 flex-col overflow-y-auto"
      style={{ backgroundColor: theme.windowBg, color: theme.textPrimary }}
    >
      {/* Top Bar */}
      <header
        className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between px-4 backdrop-blur-xl sm:px-6"
        style={{
          backgroundColor: theme.isDark ? 'rgba(13, 21, 32, 0.86)' : 'rgba(255,255,255,0.88)',
          borderBottom: `1px solid ${theme.divider}`,
        }}
      >
        <h2 className="text-base font-bold">{isFa ? 'تنظیمات' : 'Settings'}</h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenAuthModal}
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: theme.surfaceSecondary, color: theme.accent }}
          >
            <UserPlus size={14} />
            <span>{isFa ? 'حساب‌ها' : 'Accounts'}</span>
          </button>
          <button
            type="button"
            onClick={onResetWorkspace}
            className="flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: theme.surfaceSecondary, color: theme.textSecondary }}
          >
            <RotateCcw size={13} />
            <span>{isFa ? 'بازنشانی' : 'Reset'}</span>
          </button>
        </div>
      </header>

      <div className="mx-auto w-full max-w-xl space-y-4 px-4 pt-4 pb-28">
        {/* Profile Summary Card */}
        <button
          type="button"
          onClick={onOpenProfile}
          className="flex w-full items-center justify-between rounded-3xl p-4 text-start transition-transform active:scale-[0.99] cursor-pointer"
          style={{
            backgroundColor: theme.surfaceSecondary,
            border: `1px solid ${theme.divider}`,
          }}
        >
          <div className="flex items-center gap-3.5">
            <div
              className="flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-full text-xl font-extrabold text-white shadow-md"
              style={{ backgroundColor: currentUser.avatarColor }}
            >
              {currentUser.firstName[0]}
              {currentUser.lastName[0] || ''}
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-base font-bold">
                <span>
                  {currentUser.firstName} {currentUser.lastName}
                </span>
                {currentUser.verified && <BadgeCheck size={16} className="text-sky-400" />}
                {currentUser.emojiStatus && <span className="text-sm">{currentUser.emojiStatus}</span>}
              </div>
              <div className="mt-0.5 text-xs" style={{ color: theme.textSecondary }} dir="ltr">
                +{currentUser.phone} · @{currentUser.username}
              </div>
            </div>
          </div>
          <DisclosureIcon size={18} style={{ color: theme.textSecondary }} />
        </button>

        {/* Custom App Name Rename Card */}
        <section
          className="rounded-3xl p-4"
          style={{
            backgroundColor: theme.surfaceSecondary,
            border: `1px solid ${theme.divider}`,
          }}
        >
          <div className="mb-2.5 flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500 text-white">
              <Edit3 size={16} />
            </span>
            <div>
              <h3 className="text-xs font-bold">
                {isFa ? 'نام اختصاصی پیام‌رسان' : 'Messenger Name'}
              </h3>
              <p className="text-[11px]" style={{ color: theme.textSecondary }}>
                {isFa ? 'پیش‌فرض نکسو با قابلیت تغییر نام' : 'Default نکسو — rename anytime'}
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveName} className="flex gap-2">
            <input
              type="text"
              value={appNameDraft}
              onChange={(e) => setAppNameDraft(e.target.value)}
              placeholder="نکسو"
              className="flex-1 rounded-2xl px-3.5 py-2 text-sm outline-none"
              style={{
                backgroundColor: theme.windowBg,
                color: theme.textPrimary,
                border: `1px solid ${theme.divider}`,
              }}
            />
            <button
              type="submit"
              className="min-h-[40px] rounded-2xl px-4 text-xs font-bold text-white cursor-pointer"
              style={{ backgroundColor: theme.accent }}
            >
              {savedToast ? '✓' : isFa ? 'تغییر نام' : 'Rename'}
            </button>
          </form>
        </section>

        {/* Card 1: Telegram 12 Grouped Settings List */}
        <div
          className="divide-y overflow-hidden rounded-3xl text-sm"
          style={{
            backgroundColor: theme.surfaceSecondary,
            borderColor: theme.divider,
            borderWidth: '1px',
          }}
        >
          {/* Profile */}
          <button
            type="button"
            onClick={onOpenProfile}
            className="flex min-h-[54px] w-full items-center justify-between px-4 py-2.5 cursor-pointer"
            style={{ borderColor: theme.divider }}
          >
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-500 text-white">
                <User size={16} />
              </span>
              <span className="font-medium">{isFa ? 'حساب کاربری و پروفایل' : 'My Profile'}</span>
            </div>
            <DisclosureIcon size={17} style={{ color: theme.textSecondary }} />
          </button>

          {/* Chat Settings & Themes */}
          <div style={{ borderColor: theme.divider }}>
            <button
              type="button"
              onClick={() => setOpenThemes((p) => !p)}
              className="flex min-h-[54px] w-full items-center justify-between px-4 py-2.5 cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyan-500 text-white">
                  <Palette size={16} />
                </span>
                <span className="font-medium">
                  {isFa ? 'تنظیمات گفتگو و تم‌ها' : 'Chat Settings & Themes'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs" style={{ color: theme.textSecondary }}>
                <span>{THEMES[themeId].name}</span>
                {openThemes ? <ChevronDown size={16} /> : <DisclosureIcon size={16} />}
              </div>
            </button>

            {openThemes && (
              <div className="grid grid-cols-2 gap-2 px-4 pb-4 sm:grid-cols-3">
                {Object.values(THEMES).map((preset) => {
                  const active = preset.id === themeId;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectTheme(preset.id)}
                      className="flex flex-col rounded-2xl p-2.5 text-start transition-all cursor-pointer"
                      style={{
                        backgroundColor: preset.windowBg,
                        color: preset.textPrimary,
                        border: active
                          ? `2px solid ${preset.accent}`
                          : `1px solid ${theme.divider}`,
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="truncate text-[11px] font-bold">{preset.name}</span>
                        {active && (
                          <span
                            className="flex h-4 w-4 items-center justify-center rounded-full text-white"
                            style={{ backgroundColor: preset.accent }}
                          >
                            <Check size={10} />
                          </span>
                        )}
                      </div>
                      <div
                        className="mt-2 flex flex-col gap-1 rounded-xl p-1.5"
                        style={{ backgroundColor: preset.chatWallpaper }}
                      >
                        <div
                          className="h-2 w-3/4 self-start rounded-full"
                          style={{ backgroundColor: preset.inBubble }}
                        />
                        <div
                          className="h-2 w-2/3 self-end rounded-full"
                          style={{ backgroundColor: preset.outBubble }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Privacy & Security */}
          <div style={{ borderColor: theme.divider }}>
            <button
              type="button"
              onClick={() => setOpenPrivacy((p) => !p)}
              className="flex min-h-[54px] w-full items-center justify-between px-4 py-2.5 cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500 text-white">
                  <Lock size={16} />
                </span>
                <span className="font-medium">
                  {isFa ? 'حریم خصوصی و امنیت' : 'Privacy & Security'}
                </span>
              </div>
              {openPrivacy ? (
                <ChevronDown size={16} style={{ color: theme.textSecondary }} />
              ) : (
                <DisclosureIcon size={17} style={{ color: theme.textSecondary }} />
              )}
            </button>

            {openPrivacy && currentUser.privacy && (
              <div className="space-y-1.5 px-4 pb-4 text-xs">
                {privacyFields.map((pf) => (
                  <div
                    key={pf.key}
                    className="flex items-center justify-between rounded-xl px-3 py-2"
                    style={{ backgroundColor: theme.windowBg }}
                  >
                    <span>{pf.label}</span>
                    <select
                      value={currentUser.privacy![pf.key]}
                      onChange={(e) =>
                        onUpdateProfile({
                          privacy: {
                            ...currentUser.privacy,
                            [pf.key]: e.target.value as PrivacyLevel,
                          },
                        })
                      }
                      className="rounded-lg bg-black/25 px-2.5 py-1 outline-none"
                      style={{ color: theme.accent }}
                    >
                      <option value="everybody">{isFa ? 'همه' : 'Everybody'}</option>
                      <option value="contacts">{isFa ? 'مخاطبین' : 'Contacts'}</option>
                      <option value="nobody">{isFa ? 'هیچ‌کس' : 'Nobody'}</option>
                    </select>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Proxy, Network & Power Saving */}
          <button
            type="button"
            onClick={onOpenProxyStorage}
            className="flex min-h-[54px] w-full items-center justify-between px-4 py-2.5 cursor-pointer"
            style={{ borderColor: theme.divider }}
          >
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500 text-white">
                <Wifi size={16} />
              </span>
              <span className="font-medium">
                {isFa ? 'پروکسی، شبکه و ذخیره انرژی' : 'Proxy, Data & Power'}
              </span>
            </div>
            <DisclosureIcon size={17} style={{ color: theme.textSecondary }} />
          </button>

          {/* Bots & Mini Apps */}
          <button
            type="button"
            onClick={onOpenBotStudio}
            className="flex min-h-[54px] w-full items-center justify-between px-4 py-2.5 cursor-pointer"
            style={{ borderColor: theme.divider }}
          >
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500 text-white">
                <Bot size={16} />
              </span>
              <span className="font-medium">
                {isFa ? 'ربات‌ها و مینی‌اپ‌ها' : 'Bot Studio & Mini Apps'}
              </span>
            </div>
            <DisclosureIcon size={17} style={{ color: theme.textSecondary }} />
          </button>

          {/* Calls History */}
          <button
            type="button"
            onClick={onOpenCalls}
            className="flex min-h-[54px] w-full items-center justify-between px-4 py-2.5 cursor-pointer"
            style={{ borderColor: theme.divider }}
          >
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-500 text-white">
                <PhoneCall size={16} />
              </span>
              <span className="font-medium">{isFa ? 'تاریخچه تماس‌ها' : 'Recent Calls'}</span>
            </div>
            <DisclosureIcon size={17} style={{ color: theme.textSecondary }} />
          </button>

          {/* TON Wallet */}
          <button
            type="button"
            onClick={onOpenWallet}
            className="flex min-h-[54px] w-full items-center justify-between px-4 py-2.5 cursor-pointer"
            style={{ borderColor: theme.divider }}
          >
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500 text-white">
                <Wallet size={16} />
              </span>
              <span className="font-medium">{isFa ? 'کیف‌پول TON' : 'TON Wallet'}</span>
            </div>
            <DisclosureIcon size={17} style={{ color: theme.textSecondary }} />
          </button>

          {/* Language */}
          <button
            type="button"
            onClick={onToggleLang}
            className="flex min-h-[54px] w-full items-center justify-between px-4 py-2.5 cursor-pointer"
            style={{ borderColor: theme.divider }}
          >
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-500 text-white">
                <Languages size={16} />
              </span>
              <span className="font-medium">{isFa ? 'زبان برنامه' : 'Language'}</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: theme.accent }}>
              <span>{isFa ? 'فارسی' : 'English'}</span>
              <DisclosureIcon size={16} style={{ color: theme.textSecondary }} />
            </div>
          </button>
        </div>

        {/* Card 2: Premium, Stars & Collectible Gifts */}
        <div
          className="divide-y overflow-hidden rounded-3xl text-sm"
          style={{
            backgroundColor: theme.surfaceSecondary,
            borderColor: theme.divider,
            borderWidth: '1px',
          }}
        >
          <button
            type="button"
            onClick={onOpenPremium}
            className="flex min-h-[56px] w-full items-center justify-between px-4 py-2.5 cursor-pointer"
            style={{ borderColor: theme.divider }}
          >
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-pink-500 text-white">
                <Crown size={16} />
              </span>
              <span className="font-semibold">{appName} پرمیوم</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-violet-400">
              <span>{currentUser.isPremium ? (isFa ? 'فعال' : 'Active') : '2X'}</span>
              <DisclosureIcon size={16} style={{ color: theme.textSecondary }} />
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenStars}
            className="flex min-h-[56px] w-full items-center justify-between px-4 py-2.5 cursor-pointer"
            style={{ borderColor: theme.divider }}
          >
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500 text-white">
                <Star size={16} className="fill-white" />
              </span>
              <span className="font-semibold">{isFa ? 'ستاره‌های من' : 'My Stars'}</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400 tabular-nums">
              <span>{(currentUser.starsBalance ?? 0).toLocaleString()} ⭐</span>
              <DisclosureIcon size={16} style={{ color: theme.textSecondary }} />
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenGiftsMarket}
            className="flex min-h-[56px] w-full items-center justify-between px-4 py-2.5 cursor-pointer"
            style={{ borderColor: theme.divider }}
          >
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-500 text-white">
                <Gift size={16} />
              </span>
              <span className="font-semibold">
                {isFa ? 'ارسال هدیه و بازار کلکسیونی' : 'Send Gift & Market'}
              </span>
            </div>
            <DisclosureIcon size={16} style={{ color: theme.textSecondary }} />
          </button>
        </div>

        {/* Card 3: Phone Formatter Tool */}
        <div
          className="overflow-hidden rounded-3xl"
          style={{
            backgroundColor: theme.surfaceSecondary,
            border: `1px solid ${theme.divider}`,
          }}
        >
          <button
            type="button"
            onClick={() => setOpenPhoneTester((p) => !p)}
            className="flex min-h-[52px] w-full items-center justify-between px-4 py-2.5 text-sm cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-600 text-white">
                <Phone size={15} />
              </span>
              <span className="font-medium">
                {isFa ? 'ابزار فرمت شماره بین‌المللی' : 'International Phone Formatter'}
              </span>
            </div>
            {openPhoneTester ? (
              <ChevronDown size={16} style={{ color: theme.textSecondary }} />
            ) : (
              <DisclosureIcon size={16} style={{ color: theme.textSecondary }} />
            )}
          </button>

          {openPhoneTester && (
            <div className="flex flex-col gap-2 px-4 pb-4 text-xs sm:flex-row">
              <input
                type="text"
                value={samplePhone}
                onChange={(e) => setSamplePhone(e.target.value)}
                dir="ltr"
                className="flex-1 rounded-xl px-3 py-2 text-sm outline-none"
                style={{ backgroundColor: theme.windowBg, border: `1px solid ${theme.divider}` }}
              />
              <div
                className="rounded-xl px-3 py-2 text-sm font-medium"
                style={{ backgroundColor: theme.windowBg, border: `1px solid ${theme.divider}` }}
              >
                {formattedPhone.formatted || '—'}{' '}
                {formattedPhone.country && (
                  <span className="text-xs" style={{ color: theme.accent }}>
                    ({formattedPhone.country.name})
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
