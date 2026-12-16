import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Lock,
  MessageCircle,
  Download,
  Mic,
  MicOff,
  MonitorUp,
  Phone,
  PhoneOff,
  Settings,
  User,
  Users,
  Video,
  Volume2,
  Wallet,
} from 'lucide-react';
import { AdminMasterModal } from './components/AdminMasterModal';
import { AuthModal } from './components/AuthModal';
import { BotMiniAppModal } from './components/BotMiniAppModal';
import { CallsView } from './components/CallsView';
import { ChatList } from './components/ChatList';
import { ChatView } from './components/ChatView';
import { ContactsView } from './components/ContactsView';
import { GiftsMarketModal } from './components/GiftsMarketModal';
import { GroupAdminModal } from './components/GroupAdminModal';
import { InAppBrowserModal } from './components/InAppBrowserModal';
import { NavigationDrawer } from './components/NavigationDrawer';
import { NetworkStorageModal } from './components/NetworkStorageModal';
import { NewChatModal } from './components/NewChatModal';
import { PremiumModal } from './components/PremiumModal';
import { ProfileView } from './components/ProfileView';
import { SettingsView } from './components/SettingsView';
import { StarsModal } from './components/StarsModal';
import { WalletView } from './components/WalletView';
import { SEED_TRANSACTIONS } from './data/seedData';
import { THEMES } from './data/themes';
import {
  AccountVaultEntry,
  ActiveSection,
  AuditLogItem,
  BootstrapPayload,
  BotConfig,
  ChatFolderConfig,
  ChatFolderId,
  ChatKind,
  CountryInfo,
  CurrencySpec,
  GiftItem,
  Language,
  ProxyConfig,
  ReportItem,
  ServerCallRecord,
  ServerMessage,
  ServerStory,
  ServerThread,
  ServerUser,
  StarsTransaction,
  ThemeId,
  WalletTransaction,
} from './types';
import { apiFetch, connectWs, getAuthToken, setAuthToken, WsConnection } from './utils/api';
import { createTranslator } from './utils/i18n';
import { parseCountriesTxt } from './utils/phoneFormat';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function App() {
  const [themeId, setThemeId] = useState<ThemeId>(() => {
    try {
      return (localStorage.getItem('nokso_theme') as ThemeId) || 'darkblue';
    } catch {
      return 'darkblue';
    }
  });
  const [lang, setLang] = useState<Language>(() => {
    try {
      return (localStorage.getItem('nokso_lang') as Language) || 'fa';
    } catch {
      return 'fa';
    }
  });

  const [bootLoading, setBootLoading] = useState(true);
  const [appName, setAppName] = useState('نکسو');
  const [currentUser, setCurrentUser] = useState<ServerUser | null>(null);
  const [users, setUsers] = useState<ServerUser[]>([]);
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);
  const [threads, setThreads] = useState<ServerThread[]>([]);
  const [messages, setMessages] = useState<ServerMessage[]>([]);
  const [folders, setFolders] = useState<ChatFolderConfig[]>([]);
  const [stories, setStories] = useState<ServerStory[]>([]);
  const [calls, setCalls] = useState<ServerCallRecord[]>([]);
  const [gifts, setGifts] = useState<GiftItem[]>([]);
  const [starsTransactions, setStarsTransactions] = useState<StarsTransaction[]>([]);
  const [bots, setBots] = useState<BotConfig[]>([]);
  const [proxies, setProxies] = useState<ProxyConfig[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [walletTxs, setWalletTxs] = useState<WalletTransaction[]>(SEED_TRANSACTIONS);

  // In-memory account vault (never stored in localStorage)
  const [accountsVault, setAccountsVault] = useState<AccountVaultEntry[]>([]);

  const [section, setSection] = useState<ActiveSection>('chats');
  const [activeChatId, setActiveChatId] = useState<string>('chat-elena');
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFolder, setActiveFolder] = useState<ChatFolderId>('all');
  const [typingMap, setTypingMap] = useState<Record<string, string>>({});

  // Modals
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [newChatModal, setNewChatModal] = useState<{ open: boolean; kind: ChatKind }>({
    open: false,
    kind: 'private',
  });
  const [groupAdminModal, setGroupAdminModal] = useState<{ open: boolean; mode: 'group' | 'channel' }>({
    open: false,
    mode: 'group',
  });
  const [botStudioModal, setBotStudioModal] = useState<{ open: boolean; tab: 'studio' | 'miniapp' }>({
    open: false,
    tab: 'studio',
  });
  const [giftsMarketOpen, setGiftsMarketOpen] = useState(false);
  const [browserModal, setBrowserModal] = useState<{ open: boolean; url?: string }>({ open: false });
  const [proxyStorageOpen, setProxyStorageOpen] = useState(false);
  const [adminMasterOpen, setAdminMasterOpen] = useState(false);
  const [premiumOpen, setPremiumOpen] = useState(false);
  const [starsOpen, setStarsOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [phoneOtpEnabled, setPhoneOtpEnabled] = useState(false);
  const [phoneOtpMode, setPhoneOtpMode] = useState<'demo' | 'disabled'>('disabled');

  // Live Call Overlay + Real MediaStream
  const [activeCall, setActiveCall] = useState<{
    name: string;
    type: 'voice' | 'video' | 'group_voice' | 'livestream';
    seconds: number;
    muted: boolean;
    videoOn: boolean;
    screenSharing: boolean;
    reaction?: string;
  } | null>(null);
  const callVideoRef = useRef<HTMLVideoElement | null>(null);
  const callStreamRef = useRef<MediaStream | null>(null);

  const [countries, setCountries] = useState<CountryInfo[]>([]);
  const [currencies, setCurrencies] = useState<Record<string, CurrencySpec>>({});
  const wsRef = useRef<WsConnection | null>(null);

  const theme = THEMES[themeId] || THEMES.darkblue;
  const t = createTranslator(lang);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2400);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme.isDark);
    document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    document.title = `${appName} — Mobile Messenger`;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.windowBg);
  }, [theme.isDark, theme.windowBg, lang, appName]);

  useEffect(() => {
    const installed = window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
    setIsInstalled(installed);

    const onInstallAvailable = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstallPrompt(null);
      setIsInstalled(true);
    };

    window.addEventListener('beforeinstallprompt', onInstallAvailable);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onInstallAvailable);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') setIsInstalled(true);
      setInstallPrompt(null);
    } catch (error) {
      console.error('Nokso installation prompt failed:', error);
      showToast(lang === 'fa' ? 'نصب برنامه انجام نشد' : 'App installation was not completed');
    }
  };

  const installControl = installPrompt && !isInstalled ? (
    <button
      type="button"
      onClick={handleInstall}
      className="fixed end-3 top-3 z-[70] flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold text-white shadow-xl"
      style={{
        top: 'calc(env(safe-area-inset-top, 0px) + 0.75rem)',
        backgroundColor: theme.accent,
      }}
    >
      <Download size={17} />
      {lang === 'fa' ? 'نصب نکسو' : 'Install Nokso'}
    </button>
  ) : null;

  useEffect(() => {
    try {
      localStorage.setItem('nokso_theme', themeId);
      localStorage.setItem('nokso_lang', lang);
    } catch {
      // ignore storage failure
    }
  }, [themeId, lang]);

  useEffect(() => {
    fetch('/data/countries.txt')
      .then((r) => r.text())
      .then((txt) => setCountries(parseCountriesTxt(txt)))
      .catch(() => {});

    fetch('/data/currencies.json')
      .then((r) => r.json())
      .then((json) => setCurrencies(json as Record<string, CurrencySpec>))
      .catch(() => {});
  }, []);

  const loadBootstrap = useCallback(async () => {
    const data = await apiFetch<BootstrapPayload>('/api/bootstrap');
    setAppName(data.appName);
    setCurrentUser(data.currentUser);
    setUsers(data.users);
    setOnlineUserIds(data.onlineUserIds);
    setThreads(data.threads);
    setMessages(data.messages);
    setFolders(data.folders);
    setStories(data.stories);
    setCalls(data.calls);
    setGifts(data.gifts);
    setStarsTransactions(data.starsTransactions);
    setBots(data.bots);
    setProxies(data.proxies);
    setReports(data.reports);
    setAuditLogs(data.auditLogs);
  }, []);

  const bindSession = useCallback(
    async (token: string, userObj: ServerUser) => {
      setAuthToken(token);
      setAccountsVault((prev) => {
        const filtered = prev.filter((a) => a.userId !== userObj.id);
        return [
          {
            userId: userObj.id,
            token,
            firstName: userObj.firstName,
            lastName: userObj.lastName,
            username: userObj.username,
            avatarColor: userObj.avatarColor,
            isPremium: userObj.isPremium,
          },
          ...filtered,
        ];
      });
      await loadBootstrap();

      wsRef.current?.close();
      wsRef.current = connectWs(token, (event, payload) => {
        if (event === 'presence:update' && Array.isArray(payload.onlineUserIds)) {
          setOnlineUserIds(payload.onlineUserIds as string[]);
        } else if (event === 'chat:activity') {
          const cid = String(payload.chatId || '');
          const act = String(payload.activity || 'typing');
          const uname = String(payload.userName || '');
          if (cid && payload.userId !== userObj.id) {
            setTypingMap((prev) => ({ ...prev, [cid]: `${uname}: ${act}...` }));
            setTimeout(() => {
              setTypingMap((prev) => {
                const copy = { ...prev };
                delete copy[cid];
                return copy;
              });
            }, 2500);
          }
        } else if (event === 'message:created') {
          const msg = payload as unknown as ServerMessage;
          setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        } else if (event === 'message:updated') {
          const msg = payload as unknown as ServerMessage;
          setMessages((prev) => prev.map((m) => (m.id === msg.id ? msg : m)));
        } else if (event === 'message:deleted') {
          const id = String(payload.id || '');
          setMessages((prev) => prev.filter((m) => m.id !== id));
        } else if (event === 'thread:created') {
          const th = payload as unknown as ServerThread;
          setThreads((prev) => (prev.some((x) => x.id === th.id) ? prev : [th, ...prev]));
        } else if (event === 'thread:updated') {
          const th = payload as unknown as ServerThread;
          setThreads((prev) => prev.map((x) => (x.id === th.id ? th : x)));
        } else if (event === 'thread:cleared') {
          const cid = String(payload.chatId || '');
          setMessages((prev) => prev.filter((m) => m.chatId !== cid));
        } else if (event === 'story:created') {
          const st = payload as unknown as ServerStory;
          setStories((prev) => (prev.some((x) => x.id === st.id) ? prev : [st, ...prev]));
        } else if (event === 'user:updated') {
          const u = payload as unknown as ServerUser;
          setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, ...u } : x)));
          setCurrentUser((cur) => (cur && cur.id === u.id ? { ...cur, ...u } : cur));
        }
      });
    },
    [loadBootstrap]
  );

  // Initial seamless auto-demo authentication
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const authConfig = await apiFetch<{
          quickDemoAllowed: boolean;
          phoneOtpEnabled: boolean;
          phoneOtpMode: 'demo' | 'disabled';
        }>(
          '/api/auth/config'
        );
        if (active) {
          setPhoneOtpEnabled(authConfig.phoneOtpEnabled);
          setPhoneOtpMode(authConfig.phoneOtpMode);
        }

        const existingToken = getAuthToken();
        if (existingToken) {
          try {
            const data = await apiFetch<BootstrapPayload>('/api/bootstrap');
            if (active) await bindSession(existingToken, data.currentUser);
            return;
          } catch {
            setAuthToken(null);
          }
        }

        if (!authConfig.quickDemoAllowed) {
          if (active) setAuthModalOpen(true);
          return;
        }

        const res = await apiFetch<{ token: string; user: ServerUser }>('/api/auth/quick-demo', {
          method: 'POST',
          json: { userId: 'u-arad', deviceName: 'نکسو Mobile Web' },
        });
        if (active) await bindSession(res.token, res.user);
      } catch {
        if (active) setAuthModalOpen(true);
      } finally {
        if (active) setBootLoading(false);
      }
    })();
    return () => {
      active = false;
      wsRef.current?.close();
    };
  }, [bindSession]);

  // Call timer + real media cleanup
  useEffect(() => {
    if (!activeCall) {
      callStreamRef.current?.getTracks().forEach((tr) => tr.stop());
      callStreamRef.current = null;
      return;
    }
    const timer = setInterval(() => {
      setActiveCall((prev) => (prev ? { ...prev, seconds: prev.seconds + 1 } : null));
    }, 1000);
    return () => clearInterval(timer);
  }, [Boolean(activeCall)]);

  const messagesByChat = useMemo(() => {
    const map: Record<string, ServerMessage[]> = {};
    for (const m of messages) {
      if (!map[m.chatId]) map[m.chatId] = [];
      map[m.chatId].push(m);
    }
    return map;
  }, [messages]);

  const activeThread = threads.find((th) => th.id === activeChatId) || threads[0];

  const handleSelectChat = (chatId: string) => {
    setActiveChatId(chatId);
    setMobileShowThread(true);
    setThreads((prev) =>
      prev.map((th) => (th.id === chatId ? { ...th, unreadCount: 0, markUnread: false } : th))
    );
  };

  const handleUpdateProfile = async (patch: Record<string, unknown>) => {
    const res = await apiFetch<{ appName: string; user: ServerUser }>('/api/profile', {
      method: 'PATCH',
      json: patch,
    });
    setAppName(res.appName);
    setCurrentUser(res.user);
  };

  const handleStartCall = async (
    name: string,
    type: 'voice' | 'video' | 'group_voice' | 'livestream'
  ) => {
    setActiveCall({
      name,
      type,
      seconds: 0,
      muted: false,
      videoOn: type === 'video' || type === 'livestream',
      screenSharing: false,
    });
    if (type === 'video' || type === 'livestream') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        callStreamRef.current = stream;
        if (callVideoRef.current) {
          callVideoRef.current.srcObject = stream;
        }
      } catch {
        // camera permission unavailable in sandbox/iframe
      }
    }
  };

  const handleToggleScreenShare = async () => {
    if (!activeCall) return;
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      callStreamRef.current?.getTracks().forEach((tr) => tr.stop());
      callStreamRef.current = stream;
      if (callVideoRef.current) {
        callVideoRef.current.srcObject = stream;
      }
      setActiveCall((p) => (p ? { ...p, screenSharing: true, videoOn: true } : null));
    } catch {
      showToast(lang === 'fa' ? 'اشتراک‌گذاری صفحه در دسترس نیست' : 'Screen share unavailable');
    }
  };

  const handleEndCall = () => {
    if (!activeCall || !currentUser) return;
    const mins = Math.floor(activeCall.seconds / 60);
    const secs = activeCall.seconds % 60;
    const dur = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
    setCalls((prev) => [
      {
        id: `call-${Date.now()}`,
        callerId: currentUser.id,
        calleeId: 'peer',
        contactName: activeCall.name,
        initials: activeCall.name
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase() || '')
          .join(''),
        avatarColor: theme.accent,
        type: activeCall.type,
        direction: 'outgoing',
        duration: dur,
        encrypted: true,
        timestamp: 'Just now',
      },
      ...prev,
    ]);
    setActiveCall(null);
  };

  if (bootLoading) {
    return (
      <div
        className="flex h-[100dvh] w-screen flex-col items-center justify-center gap-3"
        style={{ backgroundColor: theme.windowBg, color: theme.textPrimary }}
      >
        <div
          className="flex h-16 w-16 animate-pulse items-center justify-center rounded-3xl text-2xl font-bold text-white shadow-xl"
          style={{ backgroundColor: theme.accent }}
        >
          N
        </div>
        <p className="text-sm font-semibold opacity-80">Connecting to {appName}...</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div
        className="nokso-auth-page relative flex min-h-[100dvh] w-screen items-center justify-center overflow-x-hidden overflow-y-auto px-4 py-10 sm:px-8"
        style={{ color: theme.textPrimary }}
      >
        {installControl}
        <div className="relative z-10 grid w-full max-w-5xl items-center gap-8 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-16">
          <section className="hidden text-start lg:block">
            <div className="mb-10 flex items-center gap-3">
              <img src="/icon-192.png" alt="" className="h-14 w-14 rounded-2xl shadow-2xl" />
              <div>
                <p className="text-xl font-black tracking-tight">نکسو</p>
                <p className="text-xs opacity-60">همیشه نزدیک، همیشه همراه</p>
              </div>
            </div>
            <p className="mb-3 text-sm font-bold tracking-widest text-sky-300">YOUR SPACE. YOUR PEOPLE.</p>
            <h1 className="max-w-xl text-5xl font-black leading-[1.35] tracking-tight">
              گفت‌وگوهایت
              <br />
              <span className="bg-gradient-to-l from-sky-300 to-blue-500 bg-clip-text text-transparent">
                یک قدم نزدیک‌تر
              </span>
            </h1>
            <p className="mt-5 max-w-md text-base leading-8 opacity-65">
              پیام بده، گروه بساز و با آدم‌های مهم زندگی‌ات در ارتباط بمان؛ در فضایی سریع، ساده و برای موبایل ساخته‌شده.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              {[
                ['✦', 'چت و کانال'],
                ['◉', 'تماس و استوری'],
                ['⌘', 'همگام روی دستگاه‌ها'],
              ].map(([icon, label]) => (
                <span key={label} className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-medium text-white/75 backdrop-blur-xl">
                  <span className="me-2 text-sky-300">{icon}</span>
                  {label}
                </span>
              ))}
            </div>
          </section>

          <section className="w-full">
            <div className="mb-6 text-center lg:hidden">
              <img
                src="/icon-192.png"
                alt="نکسو"
                className="mx-auto mb-4 h-[76px] w-[76px] rounded-[26px] shadow-2xl shadow-blue-500/25"
              />
              <p className="text-[11px] font-bold tracking-[0.3em] text-sky-300">YOUR SPACE. YOUR PEOPLE.</p>
              <h1 className="mt-2 text-3xl font-black tracking-tight">نکسو</h1>
              <p className="mt-1 text-sm opacity-60">گفت‌وگوهایت، همیشه همراهت</p>
            </div>
            <AuthModal
              open={authModalOpen}
              canClose={false}
              theme={theme}
              lang={lang}
              phoneOtpEnabled={phoneOtpEnabled}
              phoneOtpMode={phoneOtpMode}
              countries={countries}
              accountsVault={accountsVault}
              onAuthenticated={async (token, user) => {
                await bindSession(token, user as ServerUser);
                setAuthModalOpen(false);
              }}
              onSwitchVaultAccount={async (entry) => {
                const account = users.find((user) => user.id === entry.userId);
                if (account) await bindSession(entry.token, account);
              }}
              onClose={() => setAuthModalOpen(false)}
            />
            <p className="mt-5 text-center text-[11px] leading-6 text-white/40">
              با ادامه، شرایط استفاده و حریم خصوصی نکسو را می‌پذیری.
            </p>
          </section>
        </div>
      </div>
    );
  }

  if (!activeThread) {
    return (
      <div className="flex h-[100dvh] w-screen items-center justify-center" style={{ backgroundColor: theme.windowBg }}>
        <p style={{ color: theme.textPrimary }}>
          {lang === 'fa' ? 'گفتگویی برای نمایش وجود ندارد' : 'No conversations are available'}
        </p>
      </div>
    );
  }

  const totalUnread = threads.reduce(
    (sum, th) => sum + (th.unreadCount || (th.markUnread ? 1 : 0)),
    0
  );
  const showBottomMobileNav = !(section === 'chats' && mobileShowThread);

  return (
    <div
      className="flex h-[100dvh] w-screen flex-col overflow-hidden lg:flex-row"
      style={{ backgroundColor: theme.windowBg, color: theme.textPrimary }}
    >
      {installControl}
      {/* Desktop Left Navigation Rail */}
      <nav
        className="hidden w-16 shrink-0 flex-col items-center justify-between py-3 select-none lg:flex"
        style={{
          backgroundColor: theme.surfaceSecondary,
          borderInlineEnd: `1px solid ${theme.divider}`,
        }}
      >
        <div className="flex flex-col items-center gap-2">
          {(
            [
              { id: 'chats', icon: MessageCircle, label: t('chats'), badge: totalUnread },
              { id: 'contacts', icon: Users, label: t('contacts'), badge: 0 },
              { id: 'calls', icon: Phone, label: t('calls'), badge: 0 },
              { id: 'wallet', icon: Wallet, label: t('wallet'), badge: 0 },
              { id: 'profile', icon: User, label: t('profile'), badge: 0 },
              { id: 'settings', icon: Settings, label: t('settings'), badge: 0 },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                title={item.label}
                className="relative flex h-12 w-12 items-center justify-center rounded-xl transition-colors cursor-pointer"
                style={{
                  backgroundColor: active ? `${theme.accent}25` : 'transparent',
                  color: active ? theme.accent : theme.textSecondary,
                }}
              >
                <Icon size={21} />
                {item.badge > 0 && (
                  <span
                    className="absolute top-1 end-1 min-w-4 rounded-full px-1 text-center text-[10px] font-bold text-white"
                    style={{ backgroundColor: theme.unreadBadge }}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Workspace */}
      <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
        {section === 'chats' && (
          <div className="flex min-w-0 flex-1 overflow-hidden">
            <div
              className={`h-full w-full shrink-0 lg:block lg:w-96 ${
                mobileShowThread ? 'hidden' : 'block'
              }`}
            >
              <ChatList
                appName={appName}
                theme={theme}
                lang={lang}
                currentUser={currentUser}
                onlineUserIds={onlineUserIds}
                threads={threads}
                messagesByChat={messagesByChat}
                folders={folders}
                stories={stories}
                activeChatId={activeThread.id}
                typingMap={typingMap}
                hasActiveProxy={proxies.some((p) => p.active)}
                onSelectChat={handleSelectChat}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                activeFolder={activeFolder}
                onFolderChange={setActiveFolder}
                onCreateFolder={async (name, icon, includeKinds, unreadOnly) => {
                  const res = await apiFetch<{ folders: ChatFolderConfig[] }>('/api/folders', {
                    method: 'POST',
                    json: { name, icon, includeKinds, unreadOnly },
                  });
                  setFolders(res.folders);
                }}
                onToggleThreadProp={async (threadId, patch) => {
                  if (patch.markUnread !== undefined) {
                    setThreads((prev) =>
                      prev.map((th) =>
                        th.id === threadId ? { ...th, markUnread: patch.markUnread } : th
                      )
                    );
                    return;
                  }
                  const res = await apiFetch<{ thread: ServerThread }>(`/api/threads/${threadId}`, {
                    method: 'PATCH',
                    json: patch,
                  });
                  setThreads((prev) => prev.map((th) => (th.id === threadId ? res.thread : th)));
                }}
                onOpenDrawer={() => setDrawerOpen(true)}
                onOpenProxyStorage={() => setProxyStorageOpen(true)}
                onOpenPremium={() => setPremiumOpen(true)}
                onComposeClick={(kind) =>
                  setNewChatModal({ open: true, kind: kind || 'private' })
                }
                onOpenSaved={() => handleSelectChat('saved')}
                onViewStory={async (id) => {
                  const res = await apiFetch<{ story: ServerStory }>(`/api/stories/${id}/react`, {
                    method: 'POST',
                    json: { view: true },
                  });
                  setStories((prev) => prev.map((s) => (s.id === id ? res.story : s)));
                }}
                onAddStory={async (payload) => {
                  const res = await apiFetch<{ story: ServerStory }>('/api/stories', {
                    method: 'POST',
                    json: payload,
                  });
                  setStories((prev) =>
                    prev.some((s) => s.id === res.story.id) ? prev : [res.story, ...prev]
                  );
                }}
                onLikeStory={async (id) => {
                  const res = await apiFetch<{ story: ServerStory }>(`/api/stories/${id}/react`, {
                    method: 'POST',
                    json: { like: true },
                  });
                  setStories((prev) => prev.map((s) => (s.id === id ? res.story : s)));
                }}
                onStarStory={async (id) => {
                  const res = await apiFetch<{ story: ServerStory }>(`/api/stories/${id}/react`, {
                    method: 'POST',
                    json: { star: true },
                  });
                  setStories((prev) => prev.map((s) => (s.id === id ? res.story : s)));
                  await loadBootstrap();
                }}
                onOpenLink={(url) => setBrowserModal({ open: true, url })}
              />
            </div>

            <div className={`h-full min-w-0 flex-1 lg:flex ${mobileShowThread ? 'flex' : 'hidden'}`}>
              <ChatView
                theme={theme}
                lang={lang}
                currentUser={currentUser}
                users={users}
                onlineUserIds={onlineUserIds}
                thread={activeThread}
                allThreads={threads}
                messages={messagesByChat[activeThread.id] || []}
                typingActivity={typingMap[activeThread.id]}
                onTypingSignal={(activity) =>
                  wsRef.current?.send('chat:activity', { chatId: activeThread.id, activity })
                }
                onSendMessage={async (payload) => {
                  try {
                    const res = await apiFetch<{ message: ServerMessage; botReply?: ServerMessage }>(
                      '/api/messages',
                      { method: 'POST', json: payload }
                    );
                    setMessages((prev) => {
                      const next = prev.some((m) => m.id === res.message.id)
                        ? prev
                        : [...prev, res.message];
                      if (res.botReply && !next.some((m) => m.id === res.botReply!.id)) {
                        next.push(res.botReply);
                      }
                      return next;
                    });
                    if (payload.scheduledFor) {
                      showToast(lang === 'fa' ? 'پیام زمان‌بندی شد ✓' : 'Message scheduled ✓');
                    }
                  } catch (err) {
                    showToast((err as Error).message);
                  }
                }}
                onEditMessage={async (messageId, newText) => {
                  const res = await apiFetch<{ message: ServerMessage }>(
                    `/api/messages/${messageId}`,
                    { method: 'PATCH', json: { text: newText } }
                  );
                  setMessages((prev) => prev.map((m) => (m.id === messageId ? res.message : m)));
                }}
                onUpdateChecklist={async (messageId, checklist) => {
                  const res = await apiFetch<{ message: ServerMessage }>(
                    `/api/messages/${messageId}`,
                    { method: 'PATCH', json: { checklist } }
                  );
                  setMessages((prev) => prev.map((m) => (m.id === messageId ? res.message : m)));
                }}
                onDeleteMessage={async (messageId) => {
                  await apiFetch(`/api/messages/${messageId}`, { method: 'DELETE' });
                  setMessages((prev) => prev.filter((m) => m.id !== messageId));
                }}
                onBatchMessages={async (ids, action, targetChatId, hideSender) => {
                  await apiFetch('/api/messages/batch', {
                    method: 'POST',
                    json: { ids, action, targetChatId, hideSender },
                  });
                  await loadBootstrap();
                  showToast(action === 'forward' ? 'Forwarded ✓' : 'Deleted ✓');
                }}
                onToggleReaction={async (messageId, emoji) => {
                  const res = await apiFetch<{ message: ServerMessage }>(
                    `/api/messages/${messageId}/react`,
                    { method: 'POST', json: { emoji } }
                  );
                  setMessages((prev) => prev.map((m) => (m.id === messageId ? res.message : m)));
                }}
                onVotePoll={async (messageId, optionId) => {
                  const res = await apiFetch<{ message: ServerMessage }>(
                    `/api/messages/${messageId}/vote`,
                    { method: 'POST', json: { optionId } }
                  );
                  setMessages((prev) => prev.map((m) => (m.id === messageId ? res.message : m)));
                }}
                onStarMessage={async (messageId) => {
                  try {
                    const res = await apiFetch<{ message: ServerMessage; starsBalance: number }>(
                      `/api/messages/${messageId}/star`,
                      { method: 'POST', json: { amount: 1 } }
                    );
                    setMessages((prev) => prev.map((m) => (m.id === messageId ? res.message : m)));
                    setCurrentUser((u) => (u ? { ...u, starsBalance: res.starsBalance } : u));
                  } catch (err) {
                    showToast((err as Error).message);
                  }
                }}
                onAddComment={async (messageId, text) => {
                  const res = await apiFetch<{ message: ServerMessage }>(
                    `/api/messages/${messageId}/comments`,
                    { method: 'POST', json: { text } }
                  );
                  setMessages((prev) => prev.map((m) => (m.id === messageId ? res.message : m)));
                }}
                onPinMessage={async (messageId, pin) => {
                  await apiFetch(`/api/messages/${messageId}`, {
                    method: 'PATCH',
                    json: { pin },
                  });
                  await loadBootstrap();
                }}
                onToggleThreadProp={async (threadId, patch) => {
                  const res = await apiFetch<{ thread: ServerThread }>(`/api/threads/${threadId}`, {
                    method: 'PATCH',
                    json: patch,
                  });
                  setThreads((prev) => prev.map((th) => (th.id === threadId ? res.thread : th)));
                }}
                onClearHistory={async (threadId) => {
                  await apiFetch(`/api/threads/${threadId}?clearHistory=true`, { method: 'DELETE' });
                  setMessages((prev) => prev.filter((m) => m.chatId !== threadId));
                }}
                onDraftChange={(draft) =>
                  setThreads((prev) =>
                    prev.map((th) =>
                      th.id === activeThread.id ? { ...th, draft: draft || undefined } : th
                    )
                  )
                }
                onStartCall={(type) => handleStartCall(activeThread.title, type)}
                onOpenGroupAdmin={() => setGroupAdminModal({ open: true, mode: 'group' })}
                onOpenChannelStats={() => setGroupAdminModal({ open: true, mode: 'channel' })}
                onOpenMiniApp={() => setBotStudioModal({ open: true, tab: 'miniapp' })}
                onOpenLink={(url) => setBrowserModal({ open: true, url })}
                onReportContent={async (targetType, targetId, targetTitle) => {
                  await apiFetch('/api/reports', {
                    method: 'POST',
                    json: { targetType, targetId, targetTitle, reason: 'User moderation report' },
                  });
                  await loadBootstrap();
                  showToast(lang === 'fa' ? 'گزارش برای ادمین ارسال شد ✓' : 'Report submitted ✓');
                }}
                onBackMobile={() => setMobileShowThread(false)}
              />
            </div>
          </div>
        )}

        {section === 'contacts' && (
          <ContactsView
            theme={theme}
            lang={lang}
            currentUser={currentUser}
            contacts={users}
            onlineUserIds={onlineUserIds}
            countries={countries}
            onStartChat={async (contact) => {
              const res = await apiFetch<{ thread: ServerThread }>('/api/threads', {
                method: 'POST',
                json: { kind: 'private', peerUserId: contact.id },
              });
              setThreads((prev) =>
                prev.some((x) => x.id === res.thread.id) ? prev : [res.thread, ...prev]
              );
              setSection('chats');
              handleSelectChat(res.thread.id);
            }}
            onAddContact={async (payload) => {
              const res = await apiFetch<{ contact: ServerUser }>('/api/contacts', {
                method: 'POST',
                json: payload,
              });
              setUsers((prev) => [...prev, res.contact]);
            }}
            onContactRelation={async (targetId, action, note) => {
              const res = await apiFetch<{ user: ServerUser }>(
                `/api/contacts/${targetId}/relation`,
                { method: 'POST', json: { action, note } }
              );
              setCurrentUser(res.user);
            }}
          />
        )}

        {section === 'calls' && (
          <CallsView theme={theme} lang={lang} calls={calls} onStartCall={handleStartCall} />
        )}

        {section === 'wallet' && (
          <WalletView
            theme={theme}
            currencies={currencies}
            transactions={walletTxs}
            onSendTransfer={(recipient, amountTon, note) =>
              setWalletTxs((prev) => [
                {
                  id: `tx-${Date.now()}`,
                  type: 'out',
                  counterparty: recipient,
                  amount: amountTon,
                  currency: 'TON',
                  timestamp: 'Just now',
                  note,
                },
                ...prev,
              ])
            }
          />
        )}

        {section === 'profile' && (
          <ProfileView
            theme={theme}
            lang={lang}
            currentUser={currentUser}
            gifts={gifts}
            stories={stories}
            onUpdateProfile={handleUpdateProfile}
            onRefreshBootstrap={loadBootstrap}
            onOpenGiftsMarket={() => setGiftsMarketOpen(true)}
            onOpenAuthModal={() => setAuthModalOpen(true)}
            onOpenSettings={() => setSection('settings')}
            onOpenStars={() => setStarsOpen(true)}
          />
        )}

        {section === 'settings' && (
          <SettingsView
            appName={appName}
            theme={theme}
            themeId={themeId}
            lang={lang}
            onSelectTheme={setThemeId}
            onToggleLang={() => setLang((l) => (l === 'fa' ? 'en' : 'fa'))}
            currentUser={currentUser}
            onUpdateProfile={handleUpdateProfile}
            onOpenProfile={() => setSection('profile')}
            onOpenPremium={() => setPremiumOpen(true)}
            onOpenStars={() => setStarsOpen(true)}
            onOpenGiftsMarket={() => setGiftsMarketOpen(true)}
            onOpenProxyStorage={() => setProxyStorageOpen(true)}
            onOpenBotStudio={() => setBotStudioModal({ open: true, tab: 'studio' })}
            onOpenCalls={() => setSection('calls')}
            onOpenWallet={() => setSection('wallet')}
            onOpenAuthModal={() => setAuthModalOpen(true)}
            countries={countries}
            onResetWorkspace={async () => {
              await apiFetch('/api/reset-demo', { method: 'POST' });
              await loadBootstrap();
              showToast('Demo Reset ✓');
            }}
          />
        )}
      </div>

      {/* Exact 4-Tab Floating Liquid Glass Pill Bottom Bar (from video) */}
      {showBottomMobileNav && (
        <nav
          className="pointer-events-none fixed inset-x-3 z-30 mx-auto max-w-md select-none lg:hidden"
          style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 0.75rem)' }}
        >
          <div
            className={`pointer-events-auto grid h-[64px] grid-cols-4 items-center gap-1 rounded-full px-1.5 ${
              theme.isDark ? 'tg-glass-pill' : 'tg-glass-light'
            }`}
          >
            {(
              [
                { id: 'chats', icon: MessageCircle, label: t('chats'), badge: totalUnread },
                { id: 'contacts', icon: Users, label: t('contacts'), badge: 0 },
                { id: 'settings', icon: Settings, label: t('settings'), badge: 0 },
                { id: 'profile', icon: User, label: t('profile'), badge: 0 },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id);
                    setMobileShowThread(false);
                  }}
                  className="relative flex h-[50px] flex-col items-center justify-center gap-0.5 rounded-full transition-all cursor-pointer"
                  style={{
                    backgroundColor: active
                      ? theme.isDark
                        ? 'rgba(255, 255, 255, 0.11)'
                        : `${theme.accent}18`
                      : 'transparent',
                    color: active ? '#50a8eb' : theme.textSecondary,
                  }}
                >
                  <div className="relative">
                    <Icon size={20} strokeWidth={active ? 2.4 : 1.9} />
                    {item.badge > 0 && (
                      <span
                        className="absolute -top-1.5 -end-3 min-w-4 rounded-full px-1 text-center text-[9px] font-bold text-white tabular-nums"
                        style={{ backgroundColor: theme.unreadBadge }}
                      >
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <span className={`text-[10px] ${active ? 'font-bold' : 'font-medium'}`}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Slide-out Telegram Drawer */}
      <NavigationDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        appName={appName}
        theme={theme}
        lang={lang}
        currentUser={currentUser}
        accountsVault={accountsVault}
        onSwitchVaultAccount={async (entry) => {
          const account = users.find((u) => u.id === entry.userId);
          if (account) {
            await bindSession(entry.token, account);
          } else {
            setAuthToken(entry.token);
            wsRef.current?.close();
            await loadBootstrap();
          }
        }}
        onOpenAuthModal={() => setAuthModalOpen(true)}
        onToggleDark={() => setThemeId(theme.isDark ? 'day' : 'darkblue')}
        onToggleLang={() => setLang((l) => (l === 'fa' ? 'en' : 'fa'))}
        onNavigate={(sec) => {
          setSection(sec);
          setMobileShowThread(false);
        }}
        onOpenSaved={() => {
          setSection('chats');
          handleSelectChat('saved');
        }}
        onOpenNewChat={(kind) => setNewChatModal({ open: true, kind })}
        onOpenPremium={() => setPremiumOpen(true)}
        onOpenStars={() => setStarsOpen(true)}
        onOpenGiftsMarket={() => setGiftsMarketOpen(true)}
        onOpenBotStudio={() => setBotStudioModal({ open: true, tab: 'studio' })}
        onOpenBrowser={() => setBrowserModal({ open: true })}
        onOpenProxyStorage={() => setProxyStorageOpen(true)}
        onOpenAdminMaster={() => setAdminMasterOpen(true)}
      />

      {/* Modals */}
      <AuthModal
        open={authModalOpen}
        canClose={Boolean(currentUser)}
        theme={theme}
        lang={lang}
        phoneOtpEnabled={phoneOtpEnabled}
        phoneOtpMode={phoneOtpMode}
        countries={countries}
        accountsVault={accountsVault}
        activeUserId={currentUser.id}
        onAuthenticated={async (token, user) => {
          await bindSession(token, user as ServerUser);
          setAuthModalOpen(false);
        }}
        onSwitchVaultAccount={async (entry) => {
          const account = users.find((u) => u.id === entry.userId);
          if (account) {
            await bindSession(entry.token, account);
          } else {
            setAuthToken(entry.token);
            wsRef.current?.close();
            await loadBootstrap();
          }
          setAuthModalOpen(false);
        }}
        onClose={() => setAuthModalOpen(false)}
      />

      {newChatModal.open && (
        <NewChatModal
          theme={theme}
          lang={lang}
          initialKind={newChatModal.kind}
          users={users}
          currentUserId={currentUser.id}
          onClose={() => setNewChatModal({ open: false, kind: 'private' })}
          onCreate={async (payload) => {
            const res = await apiFetch<{ thread: ServerThread }>('/api/threads', {
              method: 'POST',
              json: payload,
            });
            setThreads((prev) =>
              prev.some((x) => x.id === res.thread.id) ? prev : [res.thread, ...prev]
            );
            setSection('chats');
            handleSelectChat(res.thread.id);
          }}
        />
      )}

      <GroupAdminModal
        open={groupAdminModal.open}
        mode={groupAdminModal.mode}
        theme={theme}
        lang={lang}
        thread={activeThread}
        allThreads={threads}
        onSelectThread={(id) => {
          setGroupAdminModal({ open: false, mode: 'channel' });
          handleSelectChat(id);
        }}
        onThreadUpdated={(updated) =>
          setThreads((prev) => prev.map((th) => (th.id === updated.id ? updated : th)))
        }
        onClose={() => setGroupAdminModal({ open: false, mode: 'group' })}
      />

      <BotMiniAppModal
        open={botStudioModal.open}
        initialTab={botStudioModal.tab}
        theme={theme}
        lang={lang}
        bots={bots}
        starsBalance={currentUser.starsBalance ?? 0}
        onBotCreated={async (bot) => {
          setBots((prev) => [bot, ...prev]);
          await loadBootstrap();
        }}
        onTopUpStars={async (amount) => {
          const res = await apiFetch<{ starsBalance: number }>('/api/stars/topup', {
            method: 'POST',
            json: { amount },
          });
          setCurrentUser((u) => (u ? { ...u, starsBalance: res.starsBalance } : u));
          showToast(`+${amount} ⭐ Claimed!`);
        }}
        onOpenBotChat={(botId) => {
          setSection('chats');
          handleSelectChat(botId);
        }}
        onClose={() => setBotStudioModal({ open: false, tab: 'studio' })}
      />

      <GiftsMarketModal
        open={giftsMarketOpen}
        theme={theme}
        lang={lang}
        currentUser={currentUser}
        users={users}
        gifts={gifts}
        transactions={starsTransactions}
        onRefreshBootstrap={loadBootstrap}
        onClose={() => setGiftsMarketOpen(false)}
      />

      <InAppBrowserModal
        open={browserModal.open}
        initialUrl={browserModal.url}
        theme={theme}
        lang={lang}
        onClose={() => setBrowserModal({ open: false })}
      />

      <NetworkStorageModal
        open={proxyStorageOpen}
        theme={theme}
        lang={lang}
        proxies={proxies}
        onProxiesUpdated={setProxies}
        onClose={() => setProxyStorageOpen(false)}
      />

      <AdminMasterModal
        open={adminMasterOpen}
        theme={theme}
        lang={lang}
        reports={reports}
        users={users}
        auditLogs={auditLogs}
        onRefreshBootstrap={loadBootstrap}
        onClose={() => setAdminMasterOpen(false)}
      />

      {premiumOpen && (
        <PremiumModal
          appName={appName}
          theme={theme}
          lang={lang}
          currentUser={currentUser}
          onClose={() => setPremiumOpen(false)}
          onTogglePremium={async () => {
            const res = await apiFetch<{ user: ServerUser }>('/api/premium/toggle', {
              method: 'POST',
            });
            setCurrentUser(res.user);
          }}
          onSelectEmojiStatus={(em) => handleUpdateProfile({ emojiStatus: em })}
        />
      )}

      {starsOpen && (
        <StarsModal
          theme={theme}
          lang={lang}
          currentUser={currentUser}
          transactions={starsTransactions}
          onClose={() => setStarsOpen(false)}
          onAddStars={async (amount) => {
            const res = await apiFetch<{ starsBalance: number; transactions: StarsTransaction[] }>(
              '/api/stars/topup',
              { method: 'POST', json: { amount } }
            );
            setCurrentUser((u) => (u ? { ...u, starsBalance: res.starsBalance } : u));
            setStarsTransactions(res.transactions);
          }}
        />
      )}

      {/* Live WebRTC / MediaStream Call Overlay */}
      {activeCall && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-between p-6 text-white"
          style={{
            background: 'linear-gradient(170deg, #16222f 0%, #0d1520 60%, #1d3557 100%)',
          }}
        >
          <div className="mt-4 flex flex-col items-center text-center">
            <div className="mb-3 flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Lock size={12} /> <span>E2EE Call · 🔐 🔑 🛡️ ⭐</span>
            </div>

            {activeCall.videoOn ? (
              <video
                ref={callVideoRef}
                autoPlay
                playsInline
                muted
                className="h-56 w-72 rounded-3xl border border-white/20 bg-black/40 object-cover shadow-2xl"
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-sky-500/30 text-2xl font-bold">
                {activeCall.name
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((w) => w[0]?.toUpperCase() || '')
                  .join('')}
              </div>
            )}

            <h3 className="mt-4 text-2xl font-bold">{activeCall.name}</h3>
            <p className="mt-1 text-sm text-sky-300 tabular-nums">
              {activeCall.type} · {Math.floor(activeCall.seconds / 60)}:
              {(activeCall.seconds % 60).toString().padStart(2, '0')}
            </p>

            {activeCall.reaction && (
              <div className="anim-emoji-bounce mt-2 text-4xl">{activeCall.reaction}</div>
            )}

            <div className="mt-4 flex gap-2">
              {['👍', '❤️', '🔥', '👏'].map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setActiveCall((p) => (p ? { ...p, reaction: em } : null))}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-lg cursor-pointer"
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-6 flex items-center gap-4">
            <button
              type="button"
              onClick={() =>
                setActiveCall((prev) => (prev ? { ...prev, muted: !prev.muted } : null))
              }
              className="flex h-13 w-13 items-center justify-center rounded-full bg-white/15 cursor-pointer"
              title="Mute"
            >
              {activeCall.muted ? <MicOff size={21} /> : <Mic size={21} />}
            </button>
            <button
              type="button"
              onClick={handleToggleScreenShare}
              className="flex h-13 w-13 items-center justify-center rounded-full bg-white/15 cursor-pointer"
              title="Share Screen"
            >
              <MonitorUp size={21} />
            </button>
            <button
              type="button"
              onClick={handleEndCall}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-rose-500 shadow-lg cursor-pointer"
              title="End Call"
            >
              <PhoneOff size={24} />
            </button>
            <button
              type="button"
              onClick={() =>
                setActiveCall((prev) => (prev ? { ...prev, videoOn: !prev.videoOn } : null))
              }
              className="flex h-13 w-13 items-center justify-center rounded-full bg-white/15 cursor-pointer"
              title="Video / Speaker"
            >
              {activeCall.videoOn ? <Video size={21} /> : <Volume2 size={21} />}
            </button>
          </div>
        </div>
      )}

      {/* Non-blocking Toast */}
      {toast && (
        <div
          className="fixed bottom-16 left-1/2 z-50 -translate-x-1/2 rounded-full px-4 py-2 text-xs font-semibold text-white shadow-xl"
          style={{ backgroundColor: theme.accent }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
