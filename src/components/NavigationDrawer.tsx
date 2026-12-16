import React, { useState } from 'react';
import {
  BadgeCheck,
  Bookmark,
  Bot,
  ChevronDown,
  ChevronUp,
  Crown,
  Gift,
  Globe,
  HardDrive,
  Languages,
  Lock,
  Megaphone,
  Moon,
  Phone,
  Plus,
  Settings,
  ShieldAlert,
  Star,
  Sun,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  AccountVaultEntry,
  ActiveSection,
  ChatKind,
  Language,
  ServerUser,
  ThemePalette,
} from '../types';
import { createTranslator } from '../utils/i18n';

interface NavigationDrawerProps {
  open: boolean;
  onClose: () => void;
  appName: string;
  theme: ThemePalette;
  lang: Language;
  currentUser: ServerUser;
  accountsVault: AccountVaultEntry[];
  onSwitchVaultAccount: (entry: AccountVaultEntry) => void;
  onOpenAuthModal: () => void;
  onToggleDark: () => void;
  onToggleLang: () => void;
  onNavigate: (section: ActiveSection) => void;
  onOpenSaved: () => void;
  onOpenNewChat: (kind: ChatKind) => void;
  onOpenPremium: () => void;
  onOpenStars: () => void;
  onOpenGiftsMarket: () => void;
  onOpenBotStudio: () => void;
  onOpenBrowser: () => void;
  onOpenProxyStorage: () => void;
  onOpenAdminMaster: () => void;
}

export const NavigationDrawer: React.FC<NavigationDrawerProps> = ({
  open,
  onClose,
  appName,
  theme,
  lang,
  currentUser,
  accountsVault,
  onSwitchVaultAccount,
  onOpenAuthModal,
  onToggleDark,
  onToggleLang,
  onNavigate,
  onOpenSaved,
  onOpenNewChat,
  onOpenPremium,
  onOpenStars,
  onOpenGiftsMarket,
  onOpenBotStudio,
  onOpenBrowser,
  onOpenProxyStorage,
  onOpenAdminMaster,
}) => {
  const [accountsExpanded, setAccountsExpanded] = useState(false);

  if (!open) return null;

  const t = createTranslator(lang);
  const initials =
    `${currentUser.firstName[0] || ''}${currentUser.lastName[0] || ''}`.toUpperCase() || 'U';

  const menuItems: {
    label: string;
    icon: React.ReactNode;
    badge?: string;
    accent?: boolean;
    hidden?: boolean;
    onClick: () => void;
  }[] = [
    {
      label: t('myProfile'),
      icon: <User size={20} />,
      badge: `★ ${currentUser.rating}`,
      onClick: () => {
        onNavigate('profile');
        onClose();
      },
    },
    {
      label: t('newGroup'),
      icon: <Users size={20} />,
      onClick: () => {
        onOpenNewChat('group');
        onClose();
      },
    },
    {
      label: t('newChannel'),
      icon: <Megaphone size={20} />,
      onClick: () => {
        onOpenNewChat('channel');
        onClose();
      },
    },
    {
      label: t('newSecretChat'),
      icon: <Lock size={20} className="text-emerald-400" />,
      onClick: () => {
        onOpenNewChat('secret');
        onClose();
      },
    },
    {
      label: t('contacts'),
      icon: <Users size={20} />,
      onClick: () => {
        onNavigate('contacts');
        onClose();
      },
    },
    {
      label: t('calls'),
      icon: <Phone size={20} />,
      onClick: () => {
        onNavigate('calls');
        onClose();
      },
    },
    {
      label: t('savedMessages'),
      icon: <Bookmark size={20} />,
      onClick: () => {
        onOpenSaved();
        onClose();
      },
    },
    {
      label: `${appName} ${t('premium')}`,
      icon: <Crown size={20} className="text-violet-400" />,
      badge: currentUser.isPremium ? t('active') : t('upgrade'),
      accent: true,
      onClick: () => {
        onOpenPremium();
        onClose();
      },
    },
    {
      label: t('stars'),
      icon: <Star size={20} className="fill-amber-400 text-amber-400" />,
      badge: `${(currentUser.starsBalance ?? 0).toLocaleString()} ⭐`,
      onClick: () => {
        onOpenStars();
        onClose();
      },
    },
    {
      label: t('giftsMarket'),
      icon: <Gift size={20} className="text-pink-400" />,
      onClick: () => {
        onOpenGiftsMarket();
        onClose();
      },
    },
    {
      label: t('wallet'),
      icon: <Wallet size={20} />,
      badge: `${(currentUser.tonBalance ?? 0).toFixed(1)} TON`,
      onClick: () => {
        onNavigate('wallet');
        onClose();
      },
    },
    {
      label: t('botStudio'),
      icon: <Bot size={20} className="text-sky-400" />,
      onClick: () => {
        onOpenBotStudio();
        onClose();
      },
    },
    {
      label: t('browser'),
      icon: <Globe size={20} />,
      onClick: () => {
        onOpenBrowser();
        onClose();
      },
    },
    {
      label: t('proxyDownloads'),
      icon: <HardDrive size={20} />,
      onClick: () => {
        onOpenProxyStorage();
        onClose();
      },
    },
    {
      label: t('adminPanel'),
      icon: <ShieldAlert size={20} className="text-rose-400" />,
      hidden: currentUser.role !== 'admin',
      onClick: () => {
        onOpenAdminMaster();
        onClose();
      },
    },
    {
      label: t('settings'),
      icon: <Settings size={20} />,
      onClick: () => {
        onNavigate('settings');
        onClose();
      },
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className="relative z-10 flex h-full w-[305px] max-w-[85vw] flex-col overflow-y-auto shadow-2xl"
        style={{
          backgroundColor: theme.sidebarBg,
          color: theme.textPrimary,
        }}
      >
        {/* Drawer Header Cover */}
        <div
          className="px-4 pt-5 pb-3"
          style={{
            background: theme.isDark
              ? `linear-gradient(155deg, ${theme.actionBarBg}, ${theme.surfaceSecondary})`
              : `linear-gradient(155deg, ${theme.accent}, #3c7dc2)`,
            color: '#ffffff',
          }}
        >
          <div className="flex items-start justify-between">
            <button
              type="button"
              onClick={() => {
                onNavigate('profile');
                onClose();
              }}
              className="flex h-14 w-14 items-center justify-center rounded-full text-lg font-bold text-white shadow-inner cursor-pointer"
              style={{ backgroundColor: currentUser.avatarColor }}
            >
              {initials}
            </button>

            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={onToggleLang}
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-xs font-bold hover:bg-white/15 cursor-pointer"
                title={t('languageLabel')}
              >
                <Languages size={18} />
              </button>
              <button
                type="button"
                onClick={onToggleDark}
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full hover:bg-white/15 cursor-pointer"
                title={theme.isDark ? t('lightMode') : t('darkMode')}
              >
                {theme.isDark ? <Sun size={18} /> : <Moon size={18} />}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full hover:bg-white/15 cursor-pointer"
                aria-label="Close drawer"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAccountsExpanded((p) => !p)}
            className="mt-3 flex w-full items-center justify-between text-start cursor-pointer"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-base font-semibold">
                  {currentUser.firstName} {currentUser.lastName}
                </span>
                {currentUser.verified && <BadgeCheck size={16} className="text-sky-300" />}
                {currentUser.isPremium && (
                  <span title="Premium" className="text-sm">
                    {currentUser.emojiStatus || '💎'}
                  </span>
                )}
              </div>
              <div className="mt-0.5 text-xs text-white/80">
                @{currentUser.username} · +{currentUser.phone}
              </div>
            </div>
            {accountsExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>

          {accountsExpanded && (
            <div className="mt-3 space-y-1.5 border-t border-white/15 pt-2.5">
              {accountsVault.map((acc) => (
                <button
                  key={acc.userId}
                  type="button"
                  onClick={() => {
                    onSwitchVaultAccount(acc);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs hover:bg-white/10 cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white"
                      style={{ backgroundColor: acc.avatarColor }}
                    >
                      {acc.firstName[0]}
                    </span>
                    <span className="font-medium">
                      {acc.firstName} {acc.lastName}
                    </span>
                  </div>
                  {acc.userId === currentUser.id && <span className="text-sky-300">●</span>}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  onOpenAuthModal();
                  onClose();
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-sky-300 hover:bg-white/10 cursor-pointer"
              >
                <Plus size={15} />
                <span>{t('addAccount')}</span>
              </button>
            </div>
          )}
        </div>

        {/* Menu Items */}
        <div className="flex-1 py-1.5">
          {menuItems
            .filter((i) => !i.hidden)
            .map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className="flex min-h-[46px] w-full items-center justify-between px-4 py-2 text-start transition-colors hover:bg-white/5 cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  <span style={{ color: item.accent ? '#a78bfa' : theme.textSecondary }}>
                    {item.icon}
                  </span>
                  <span className="text-sm font-medium">{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className="text-xs font-semibold tabular-nums"
                    style={{ color: theme.accent }}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
        </div>

        <div
          className="border-t px-4 py-3 text-xs"
          style={{ borderColor: theme.divider, color: theme.textSecondary }}
        >
          {appName} · {lang === 'fa' ? 'نسخه کامل فارسی/انگلیسی' : 'Full Telegram Web Edition'}
        </div>
      </aside>
    </div>
  );
};
