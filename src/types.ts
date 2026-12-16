export type ThemeId = 'darkblue' | 'night' | 'day' | 'arctic' | 'bluebubbles';
export type Language = 'fa' | 'en';
export type PrivacyLevel = 'everybody' | 'contacts' | 'nobody';

export interface ThemePalette {
  id: ThemeId;
  name: string;
  isDark: boolean;
  windowBg: string;
  sidebarBg: string;
  surfaceSecondary: string;
  actionBarBg: string;
  actionBarText: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  divider: string;
  chatWallpaper: string;
  inBubble: string;
  inText: string;
  outBubble: string;
  outText: string;
  unreadBadge: string;
  messagePanelBg: string;
}

export type ChatKind = 'private' | 'group' | 'channel' | 'saved' | 'bot' | 'secret';
export type ChatFolderId = string;

export interface ServerUser {
  id: string;
  phone: string;
  username: string;
  firstName: string;
  lastName: string;
  bio: string;
  birthday?: string;
  profileMusic?: string;
  avatarColor: string;
  isPremium: boolean;
  emojiStatus: string;
  verified: boolean;
  rating: number;
  starsBalance?: number;
  tonBalance?: number;
  role: 'user' | 'admin';
  hasTwoFactor?: boolean;
  twoFactorHint?: string;
  passkeyEnabled: boolean;
  autoDeleteMonths: number;
  collectibleUsernames: string[];
  defaultProfileTab: 'gifts' | 'stories' | 'media';
  privacy?: {
    phone: PrivacyLevel;
    lastSeen: PrivacyLevel;
    profilePhoto: PrivacyLevel;
    bio: PrivacyLevel;
    calls: PrivacyLevel;
    groups: PrivacyLevel;
    forwards: PrivacyLevel;
  };
  business: {
    enabled: boolean;
    hours: string;
    location: string;
    greetingMessage: string;
    awayMessage: string;
    quickReplies: { shortcut: string; text: string }[];
  };
  blockedIds?: string[];
  trustedIds?: string[];
  contactNotes?: Record<string, string>;
}

export interface ServerSession {
  id: string;
  deviceName: string;
  platform: string;
  location: string;
  createdAt: number;
  lastActive: number;
  current: boolean;
}

export interface GroupAdminSettings {
  topicsEnabled: boolean;
  topics: { id: string; title: string; icon: string; unread: number }[];
  inviteLinks: { id: string; url: string; label: string; expiresAt?: number; maxUses?: number; uses: number }[];
  joinRequests: { id: string; userId: string; name: string; username: string; requestedAt: number }[];
  bannedWords: string[];
  antiSpamEnabled: boolean;
  slowModeSec: number;
  welcomeMessage: string;
  rules: string;
  protectContent: boolean;
  members: {
    userId: string;
    name: string;
    username: string;
    role: 'owner' | 'admin' | 'member';
    customTitle?: string;
    mutedUntil?: number;
    banned?: boolean;
    permissions?: {
      deleteMessages: boolean;
      banUsers: boolean;
      pinMessages: boolean;
      manageTopics: boolean;
      manageLinks: boolean;
    };
  }[];
  adminLogs: { id: string; actor: string; action: string; timestamp: number }[];
}

export interface ServerThread {
  id: string;
  kind: ChatKind;
  title: string;
  username?: string;
  bio?: string;
  avatarColor: string;
  initials: string;
  participantIds: string[];
  ownerId?: string;
  verified?: boolean;
  membersCount?: number;
  pinned?: boolean;
  pinnedMessageIds: string[];
  muted?: boolean;
  archived?: boolean;
  protectContent?: boolean;
  customTheme?: {
    bubbleColor?: string;
    wallpaper?: string;
  };
  autoDeleteSec?: number;
  linkedChannelId?: string;
  groupAdmin?: GroupAdminSettings;
  channelStats?: {
    viewsTotal: number;
    growthPercent: number;
    engagementRate: number;
    starsEarned: number;
    signMessages: boolean;
    paidSubscriptionStars?: number;
  };
  secretMeta?: {
    keyFingerprint: string;
    peerUserId: string;
    selfDestructSec: number;
  };
  createdAt: number;
  // Client local helpers
  unreadCount?: number;
  markUnread?: boolean;
  draft?: string;
}

export interface ServerMessage {
  id: string;
  chatId: string;
  topicId?: string;
  senderId: string;
  senderName: string;
  senderRole?: 'owner' | 'admin';
  senderPremium?: boolean;
  text: string;
  format?: 'plain' | 'markdown' | 'html';
  timestamp: string;
  createdAt: number;
  scheduledFor?: number;
  repeatIntervalSec?: number;
  silent?: boolean;
  edited?: boolean;
  readBy: string[];
  replyToId?: string;
  replyQuoteText?: string;
  forwardedFrom?: string;
  viewsCount?: number;
  starsCount?: number;
  starredBy?: string[];
  comments?: { id: string; author: string; avatarColor: string; text: string; timestamp: string }[];
  animatedEmoji?: { emoji: string; animClass: string };
  sticker3dId?: string;
  gifUrl?: string;
  poll?: {
    question: string;
    isQuiz?: boolean;
    correctOptionId?: string;
    explanation?: string;
    options: { id: string; text: string; voterIds: string[] }[];
  };
  checklist?: {
    title: string;
    items: { id: string; text: string; done: boolean }[];
  };
  voiceNote?: {
    durationSec: number;
    audioUrl?: string;
    transcript: string;
  };
  videoNote?: {
    durationSec: number;
    caption?: string;
  };
  location?: {
    lat: number;
    lng: number;
    label: string;
  };
  sharedContact?: {
    name: string;
    phone: string;
  };
  inlineButtons?: { label: string; action: string; url?: string }[];
  attachment?: {
    type: 'image' | 'video' | 'audio' | 'file' | 'transfer';
    name: string;
    size?: string;
    url?: string;
    mime?: string;
    amount?: string;
    currency?: string;
  };
  reactions: { emoji: string; userIds: string[] }[];
  encryptedPayload?: {
    iv: string;
    ciphertext: string;
    senderPubKey: string;
  };
  expiresAt?: number;
}

export interface ChatFolderConfig {
  id: string;
  name: string;
  icon: string;
  includeKinds: ChatKind[];
  unreadOnly?: boolean;
  chatIds?: string[];
}

export interface ServerStory {
  id: string;
  authorId: string;
  authorName: string;
  initials: string;
  avatarColor: string;
  caption: string;
  bgGradient: string;
  emoji: string;
  musicTitle?: string;
  linkUrl?: string;
  locationLabel?: string;
  audience: 'everyone' | 'contacts' | 'close_friends';
  viewerIds: string[];
  likedByIds: string[];
  starsReceived: number;
  createdAt: number;
}

export interface ServerCallRecord {
  id: string;
  callerId: string;
  calleeId: string;
  contactName: string;
  initials: string;
  avatarColor: string;
  type: 'voice' | 'video' | 'group_voice' | 'livestream';
  direction: 'incoming' | 'outgoing' | 'missed';
  duration: string;
  encrypted: boolean;
  timestamp: string;
}

export interface GiftItem {
  id: string;
  ownerId: string;
  fromName: string;
  giftTypeId: string;
  name: string;
  emoji: string;
  starsValue: number;
  isCollectible: boolean;
  rarity?: 'Common' | 'Rare' | 'Epic' | 'Legendary';
  modelTrait?: string;
  backdropTrait?: string;
  forSalePriceStars?: number;
  visibleOnProfile: boolean;
  comment?: string;
  createdAt: number;
}

export interface StarsTransaction {
  id: string;
  userId: string;
  type: 'topup' | 'gift_sent' | 'gift_received' | 'star_reaction' | 'market_buy' | 'market_sell' | 'bot_payment';
  amount: number;
  description: string;
  timestamp: number;
}

export interface BotConfig {
  id: string;
  ownerId: string;
  name: string;
  username: string;
  token: string;
  description: string;
  avatarColor: string;
  commands: { command: string; description: string; reply: string }[];
  inlineButtons: { label: string; callbackData: string; reply: string }[];
  autoReplyEnabled: boolean;
  miniAppUrl?: string;
  miniAppTitle?: string;
  active: boolean;
  createdAt: number;
}

export interface ProxyConfig {
  id: string;
  type: 'MTProto' | 'SOCKS5';
  host: string;
  port: number;
  secret?: string;
  pingMs: number;
  active: boolean;
}

export interface ReportItem {
  id: string;
  reporterId: string;
  reporterName: string;
  targetType: 'user' | 'message' | 'group' | 'channel';
  targetId: string;
  targetTitle: string;
  reason: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt: number;
}

export interface AuditLogItem {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  details: string;
  timestamp: number;
}

export interface BootstrapPayload {
  appName: string;
  currentUser: ServerUser;
  users: ServerUser[];
  onlineUserIds: string[];
  threads: ServerThread[];
  messages: ServerMessage[];
  folders: ChatFolderConfig[];
  stories: ServerStory[];
  calls: ServerCallRecord[];
  gifts: GiftItem[];
  starsTransactions: StarsTransaction[];
  bots: BotConfig[];
  proxies: ProxyConfig[];
  reports: ReportItem[];
  auditLogs: AuditLogItem[];
}

export interface CountryInfo {
  callingCode: string;
  isoCode: string;
  name: string;
  pattern: string;
}

export interface CurrencySpec {
  code: string;
  title: string;
  symbol: string;
  native: string;
  thousands_sep: string;
  decimal_sep: string;
  symbol_left: boolean;
  space_between: boolean;
  drop_zeros: boolean;
  exp: number;
  min_amount: string;
  max_amount: string;
}

export interface WalletTransaction {
  id: string;
  type: 'in' | 'out';
  counterparty: string;
  amount: number;
  currency: string;
  timestamp: string;
  note: string;
}

export interface AccountVaultEntry {
  userId: string;
  token: string;
  firstName: string;
  lastName: string;
  username: string;
  avatarColor: string;
  isPremium: boolean;
}

export type ActiveSection = 'chats' | 'contacts' | 'calls' | 'wallet' | 'settings' | 'profile';
