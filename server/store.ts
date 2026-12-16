import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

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
  starsBalance: number;
  tonBalance: number;
  role: 'user' | 'admin';
  twoFactorSalt?: string;
  twoFactorHash?: string;
  twoFactorHint?: string;
  passkeyEnabled: boolean;
  autoDeleteMonths: number;
  collectibleUsernames: string[];
  defaultProfileTab: 'gifts' | 'stories' | 'media';
  privacy: {
    phone: 'everybody' | 'contacts' | 'nobody';
    lastSeen: 'everybody' | 'contacts' | 'nobody';
    profilePhoto: 'everybody' | 'contacts' | 'nobody';
    bio: 'everybody' | 'contacts' | 'nobody';
    calls: 'everybody' | 'contacts' | 'nobody';
    groups: 'everybody' | 'contacts' | 'nobody';
    forwards: 'everybody' | 'contacts' | 'nobody';
  };
  business: {
    enabled: boolean;
    hours: string;
    location: string;
    greetingMessage: string;
    awayMessage: string;
    quickReplies: { shortcut: string; text: string }[];
  };
  blockedIds: string[];
  trustedIds: string[];
  contactNotes: Record<string, string>;
}

export interface ServerSession {
  id: string;
  userId: string;
  tokenHash: string;
  deviceName: string;
  platform: string;
  location: string;
  createdAt: number;
  lastActive: number;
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
  kind: 'private' | 'group' | 'channel' | 'saved' | 'bot' | 'secret';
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

export interface ChatFolderConfig {
  id: string;
  name: string;
  icon: string;
  includeKinds: ('private' | 'group' | 'channel' | 'bot' | 'saved' | 'secret')[];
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

export interface DatabaseState {
  appName: string;
  adminClaimHash?: string;
  adminClaimSalt?: string;
  users: ServerUser[];
  sessions: ServerSession[];
  threads: ServerThread[];
  messages: ServerMessage[];
  folders: ChatFolderConfig[];
  stories: ServerStory[];
  calls: ServerCallRecord[];
  gifts: GiftItem[];
  starsTransactions: StarsTransaction[];
  bots: BotConfig[];
  reports: ReportItem[];
  auditLogs: AuditLogItem[];
  proxies: { id: string; type: 'MTProto' | 'SOCKS5'; host: string; port: number; secret?: string; pingMs: number; active: boolean }[];
}

const DATA_DIR = path.resolve(process.env.NOKSO_DATA_DIR || path.join(process.cwd(), 'data'));
const DB_FILE = path.join(DATA_DIR, 'nokso-db.json');

export function hashSecret(secret: string, salt?: string): { salt: string; hash: string } {
  const s = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(secret, s, 32).toString('hex');
  return { salt: s, hash };
}

export function verifySecret(secret: string, salt: string, expectedHash: string): boolean {
  const computed = crypto.scryptSync(secret, salt, 32).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(computed, 'hex'), Buffer.from(expectedHash, 'hex'));
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function buildInitialState(): DatabaseState {
  const now = Date.now();
  const min = 60_000;

  const users: ServerUser[] = [
    {
      id: 'u-arad',
      phone: '989123456789',
      username: 'arad_dev',
      firstName: 'Arad',
      lastName: 'Dev',
      bio: 'Building نکسو Mobile & Web Messenger',
      birthday: '1999-04-12',
      profileMusic: 'M83 — Midnight City',
      avatarColor: '#3390ec',
      isPremium: true,
      emojiStatus: '💎',
      verified: true,
      rating: 98,
      starsBalance: 2450,
      tonBalance: 185.5,
      role: 'admin',
      passkeyEnabled: true,
      autoDeleteMonths: 12,
      collectibleUsernames: ['arad.ton', 'noksodev.t.me'],
      defaultProfileTab: 'gifts',
      privacy: {
        phone: 'contacts',
        lastSeen: 'everybody',
        profilePhoto: 'everybody',
        bio: 'everybody',
        calls: 'everybody',
        groups: 'everybody',
        forwards: 'everybody',
      },
      business: {
        enabled: true,
        hours: '09:00 – 21:00',
        location: 'Tehran / Remote',
        greetingMessage: 'Welcome to نکسو! How can I help you today?',
        awayMessage: 'Currently away from keyboard — will reply soon.',
        quickReplies: [
          { shortcut: '/hello', text: 'Hey! Thanks for reaching out on نکسو.' },
          { shortcut: '/docs', text: 'Check our developer Bot & Mini Apps API tab!' },
        ],
      },
      blockedIds: [],
      trustedIds: ['u-elena', 'u-sofia'],
      contactNotes: { 'u-elena': 'Lead UI & Theme Designer' },
    },
    {
      id: 'u-elena',
      phone: '14158902314',
      username: 'elena_v',
      firstName: 'Elena',
      lastName: 'Vance',
      bio: 'UI Systems & Mobile Design',
      birthday: '1997-08-22',
      profileMusic: 'Daft Punk — Veridis Quo',
      avatarColor: '#e17076',
      isPremium: true,
      emojiStatus: '🔥',
      verified: true,
      rating: 94,
      starsBalance: 1600,
      tonBalance: 92.0,
      role: 'user',
      passkeyEnabled: false,
      autoDeleteMonths: 6,
      collectibleUsernames: ['elena.t.me'],
      defaultProfileTab: 'stories',
      privacy: {
        phone: 'contacts',
        lastSeen: 'everybody',
        profilePhoto: 'everybody',
        bio: 'everybody',
        calls: 'everybody',
        groups: 'everybody',
        forwards: 'everybody',
      },
      business: {
        enabled: false,
        hours: '10:00 – 18:00',
        location: 'San Francisco',
        greetingMessage: '',
        awayMessage: '',
        quickReplies: [],
      },
      blockedIds: [],
      trustedIds: ['u-arad'],
      contactNotes: {},
    },
    {
      id: 'u-marcus',
      phone: '447700900412',
      username: 'mchen_dev',
      firstName: 'Marcus',
      lastName: 'Chen',
      bio: 'WebRTC Calls & Audio Engine',
      birthday: '1995-11-03',
      avatarColor: '#faa774',
      isPremium: false,
      emojiStatus: '🎧',
      verified: false,
      rating: 86,
      starsBalance: 420,
      tonBalance: 40.0,
      role: 'user',
      passkeyEnabled: false,
      autoDeleteMonths: 12,
      collectibleUsernames: [],
      defaultProfileTab: 'media',
      privacy: {
        phone: 'nobody',
        lastSeen: 'contacts',
        profilePhoto: 'everybody',
        bio: 'everybody',
        calls: 'contacts',
        groups: 'everybody',
        forwards: 'everybody',
      },
      business: {
        enabled: false,
        hours: '',
        location: '',
        greetingMessage: '',
        awayMessage: '',
        quickReplies: [],
      },
      blockedIds: [],
      trustedIds: [],
      contactNotes: {},
    },
    {
      id: 'u-sofia',
      phone: '46701234567',
      username: 'sofia_l',
      firstName: 'Sofia',
      lastName: 'Lindqvist',
      bio: 'Localization, RTL & 3D Stickers',
      birthday: '1998-02-14',
      avatarColor: '#a695e7',
      isPremium: true,
      emojiStatus: '✨',
      verified: true,
      rating: 91,
      starsBalance: 980,
      tonBalance: 64.0,
      role: 'user',
      passkeyEnabled: true,
      autoDeleteMonths: 12,
      collectibleUsernames: [],
      defaultProfileTab: 'gifts',
      privacy: {
        phone: 'contacts',
        lastSeen: 'everybody',
        profilePhoto: 'everybody',
        bio: 'everybody',
        calls: 'everybody',
        groups: 'everybody',
        forwards: 'everybody',
      },
      business: {
        enabled: false,
        hours: '',
        location: '',
        greetingMessage: '',
        awayMessage: '',
        quickReplies: [],
      },
      blockedIds: [],
      trustedIds: [],
      contactNotes: {},
    },
  ];

  const threads: ServerThread[] = [
    {
      id: 'saved',
      kind: 'saved',
      title: 'Saved Messages',
      bio: 'Personal cloud vault for notes, links, files, and forwarded messages',
      avatarColor: '#3390ec',
      initials: '★',
      participantIds: ['u-arad'],
      pinned: true,
      pinnedMessageIds: [],
      createdAt: now - 300 * min,
    },
    {
      id: 'chat-elena',
      kind: 'private',
      title: 'Elena Vance',
      username: 'elena_v',
      bio: 'UI Systems & Mobile Design',
      avatarColor: '#e17076',
      initials: 'EV',
      participantIds: ['u-arad', 'u-elena'],
      pinned: true,
      pinnedMessageIds: [],
      createdAt: now - 200 * min,
    },
    {
      id: 'chat-group-dev',
      kind: 'group',
      title: 'نکسو Core Group',
      username: 'noksocore_chat',
      bio: 'Topics, Polls, Anti-Spam, Admin Panel, and Real-Time Sync',
      avatarColor: '#56b870',
      initials: 'NC',
      participantIds: ['u-arad', 'u-elena', 'u-marcus', 'u-sofia'],
      ownerId: 'u-arad',
      membersCount: 148,
      pinned: true,
      pinnedMessageIds: ['m-grp-1'],
      groupAdmin: {
        topicsEnabled: true,
        topics: [
          { id: 'topic-general', title: 'General', icon: '💬', unread: 2 },
          { id: 'topic-design', title: 'UI & 3D Stickers', icon: '🎨', unread: 1 },
          { id: 'topic-security', title: 'E2EE & Security', icon: '🔐', unread: 0 },
        ],
        inviteLinks: [
          {
            id: 'inv-1',
            url: 'https://nokso.t.me/+CoreBuilder2026',
            label: 'Main Public Invite',
            uses: 42,
          },
        ],
        joinRequests: [
          {
            id: 'jr-1',
            userId: 'u-guest-1',
            name: 'Kian Rezaei',
            username: 'kian_r',
            requestedAt: now - 25 * min,
          },
        ],
        bannedWords: ['spamlink', 'scamcoin'],
        antiSpamEnabled: true,
        slowModeSec: 0,
        welcomeMessage: 'Welcome to نکسو Core! Check the pinned rules and Topics.',
        rules: '1. Be respectful\n2. No spam links\n3. Use Topics for focused feedback',
        protectContent: false,
        members: [
          {
            userId: 'u-arad',
            name: 'Arad Dev',
            username: 'arad_dev',
            role: 'owner',
            customTitle: 'Founder',
            permissions: {
              deleteMessages: true,
              banUsers: true,
              pinMessages: true,
              manageTopics: true,
              manageLinks: true,
            },
          },
          {
            userId: 'u-elena',
            name: 'Elena Vance',
            username: 'elena_v',
            role: 'admin',
            customTitle: 'Design Lead',
            permissions: {
              deleteMessages: true,
              banUsers: false,
              pinMessages: true,
              manageTopics: true,
              manageLinks: true,
            },
          },
          { userId: 'u-marcus', name: 'Marcus Chen', username: 'mchen_dev', role: 'member' },
          { userId: 'u-sofia', name: 'Sofia Lindqvist', username: 'sofia_l', role: 'member' },
        ],
        adminLogs: [
          { id: 'alog-1', actor: 'Arad Dev', action: 'Enabled Topics mode & Anti-Spam filter', timestamp: now - 120 * min },
        ],
      },
      createdAt: now - 180 * min,
    },
    {
      id: 'chat-channel-news',
      kind: 'channel',
      title: 'نکسو Official Channel',
      username: 'noksochannel',
      bio: 'Official announcements, Stars giveaways, polls, and live updates',
      avatarColor: '#3390ec',
      initials: 'NO',
      participantIds: ['u-arad', 'u-elena', 'u-marcus', 'u-sofia'],
      ownerId: 'u-arad',
      verified: true,
      membersCount: 18420,
      pinnedMessageIds: [],
      channelStats: {
        viewsTotal: 21170,
        growthPercent: 14.8,
        engagementRate: 28.4,
        starsEarned: 460,
        signMessages: true,
      },
      createdAt: now - 160 * min,
    },
    {
      id: 'chat-bot-father',
      kind: 'bot',
      title: 'BotFather & Mini Apps',
      username: 'BotFather',
      bio: 'Create bots, manage tokens, commands, and launch Mini Apps',
      avatarColor: '#4fa8e8',
      initials: 'BF',
      participantIds: ['u-arad'],
      verified: true,
      pinnedMessageIds: [],
      createdAt: now - 140 * min,
    },
    {
      id: 'chat-secret-elena',
      kind: 'secret',
      title: 'Elena Vance (Secret)',
      username: 'elena_v',
      bio: 'End-to-End Encrypted Secret Chat (ECDH P-256 + AES-256-GCM)',
      avatarColor: '#2ea043',
      initials: '🔒',
      participantIds: ['u-arad', 'u-elena'],
      pinnedMessageIds: [],
      secretMeta: {
        keyFingerprint: '9F4A 22C1 8E0B 77D3',
        peerUserId: 'u-elena',
        selfDestructSec: 30,
      },
      createdAt: now - 90 * min,
    },
    {
      id: 'chat-marcus',
      kind: 'private',
      title: 'Marcus Chen',
      username: 'mchen_dev',
      bio: 'WebRTC Calls & Audio Engine',
      avatarColor: '#faa774',
      initials: 'MC',
      participantIds: ['u-arad', 'u-marcus'],
      pinnedMessageIds: [],
      createdAt: now - 80 * min,
    },
  ];

  const messages: ServerMessage[] = [
    {
      id: 'm-saved-1',
      chatId: 'saved',
      senderId: 'u-arad',
      senderName: 'Arad Dev',
      text: '**نکسو Cloud Vault**: Store formatted notes (`Markdown`), ||spoilers||, files, and forwarded posts here.',
      format: 'markdown',
      timestamp: '09:15',
      createdAt: now - 180 * min,
      readBy: ['u-arad'],
      reactions: [{ emoji: '📌', userIds: ['u-arad'] }],
    },
    {
      id: 'm-elena-1',
      chatId: 'chat-elena',
      senderId: 'u-elena',
      senderName: 'Elena Vance',
      senderPremium: true,
      text: 'Hey! Real-time WebSockets, Secret Chat E2EE, Groups Admin Panel, and Stars Gifts are all connected to the live server now.',
      timestamp: '10:30',
      createdAt: now - 40 * min,
      readBy: ['u-elena'],
      reactions: [{ emoji: '🔥', userIds: ['u-arad'] }],
    },
    {
      id: 'm-elena-2',
      chatId: 'chat-elena',
      senderId: 'u-elena',
      senderName: 'Elena Vance',
      senderPremium: true,
      text: '3D Diamond',
      sticker3dId: 's3d-diamond',
      timestamp: '10:31',
      createdAt: now - 38 * min,
      readBy: ['u-elena'],
      reactions: [],
    },
    {
      id: 'm-elena-3',
      chatId: 'chat-elena',
      senderId: 'u-elena',
      senderName: 'Elena Vance',
      senderPremium: true,
      text: '',
      voiceNote: {
        durationSec: 12,
        transcript: 'Try playing this voice message at 1.5x or 2x speed, or tap →A for Premium speech-to-text!',
      },
      timestamp: '10:35',
      createdAt: now - 25 * min,
      readBy: ['u-elena'],
      reactions: [],
    },
    {
      id: 'm-grp-1',
      chatId: 'chat-group-dev',
      topicId: 'topic-general',
      senderId: 'u-arad',
      senderName: 'Arad Dev',
      senderRole: 'owner',
      senderPremium: true,
      text: '**Pinned**: Topics, Anti-Spam word filter, Join Requests, and Invite Links are live in Group Admin Panel.',
      format: 'markdown',
      timestamp: '09:00',
      createdAt: now - 120 * min,
      readBy: ['u-arad', 'u-elena'],
      reactions: [{ emoji: '👍', userIds: ['u-elena', 'u-marcus'] }],
    },
    {
      id: 'm-grp-2',
      chatId: 'chat-group-dev',
      topicId: 'topic-general',
      senderId: 'u-marcus',
      senderName: 'Marcus Chen',
      senderRole: 'admin',
      text: 'Vote on our release milestone:',
      poll: {
        question: 'Which نکسو module should we spotlight first?',
        isQuiz: false,
        options: [
          { id: 'opt-1', text: 'Real-Time WebSocket & E2EE Secret Chat', voterIds: ['u-elena', 'u-sofia'] },
          { id: 'opt-2', text: 'Stars Economy, Collectible Gifts & Premium', voterIds: ['u-marcus'] },
          { id: 'opt-3', text: 'Bot Studio & Interactive Mini Apps', voterIds: [] },
        ],
      },
      timestamp: '09:42',
      createdAt: now - 65 * min,
      readBy: ['u-marcus'],
      reactions: [],
    },
    {
      id: 'm-grp-3',
      chatId: 'chat-group-dev',
      topicId: 'topic-design',
      senderId: 'u-sofia',
      senderName: 'Sofia Lindqvist',
      senderPremium: true,
      text: 'Check our release readiness checklist:',
      checklist: {
        title: 'نکسو Launch Checklist',
        items: [
          { id: 'ck-1', text: 'Dark Mode default + RTL Persian support', done: true },
          { id: 'ck-2', text: 'WebCrypto ECDH + AES-GCM Secret Chat', done: true },
          { id: 'ck-3', text: 'Mini Apps & BotFather Studio', done: true },
        ],
      },
      timestamp: '10:15',
      createdAt: now - 30 * min,
      readBy: ['u-sofia'],
      reactions: [{ emoji: '🎉', userIds: ['u-elena'] }],
    },
    {
      id: 'm-chan-1',
      chatId: 'chat-channel-news',
      senderId: 'u-arad',
      senderName: 'نکسو Official Channel',
      text: '**نکسو Full Release**: Real-time messaging, End-to-End Encrypted Secret Chats, Voice/Video Calls, BotFather Studio, Mini Apps, and Collectible Star Gifts are live!\n\nTap ⭐ below to support the channel or open Comments to discuss.',
      format: 'markdown',
      timestamp: '09:10',
      createdAt: now - 110 * min,
      readBy: ['u-arad'],
      viewsCount: 14280,
      starsCount: 340,
      starredBy: [],
      reactions: [
        { emoji: '🔥', userIds: ['u-elena', 'u-sofia'] },
        { emoji: '❤️', userIds: ['u-marcus'] },
      ],
      comments: [
        {
          id: 'cm-1',
          author: 'Elena Vance',
          avatarColor: '#e17076',
          text: 'The Persian RTL mode and Dark theme look indistinguishable from Telegram!',
          timestamp: '09:18',
        },
      ],
      inlineButtons: [
        { label: '🚀 Launch Mini App Store', action: 'miniapp:store' },
        { label: '⭐ Send Star Gift', action: 'open:gifts' },
      ],
    },
    {
      id: 'm-bot-1',
      chatId: 'chat-bot-father',
      senderId: 'bot-father',
      senderName: 'BotFather & Mini Apps',
      text: 'Welcome to **BotFather**! Send `/start`, `/newbot`, `/stars`, or `/miniapp` — or tap **Bot Studio** to build and run your own custom bots & Mini Apps.',
      format: 'markdown',
      timestamp: '08:50',
      createdAt: now - 140 * min,
      readBy: ['u-arad'],
      inlineButtons: [
        { label: '🤖 Open Bot Studio', action: 'open:bots' },
        { label: '🧩 Open Mini Apps', action: 'open:miniapps' },
      ],
      reactions: [],
    },
    {
      id: 'm-marcus-1',
      chatId: 'chat-marcus',
      senderId: 'u-marcus',
      senderName: 'Marcus Chen',
      text: 'Ready for a WebRTC voice or video call whenever you tap the call icon above.',
      timestamp: 'Yesterday',
      createdAt: now - 1200 * min,
      readBy: ['u-marcus'],
      reactions: [],
    },
  ];

  const folders: ChatFolderConfig[] = [
    { id: 'all', name: 'All Chats', icon: '💬', includeKinds: ['private', 'group', 'channel', 'bot', 'saved', 'secret'] },
    { id: 'personal', name: 'Personal', icon: '👤', includeKinds: ['private', 'saved', 'secret'] },
    { id: 'groups', name: 'Groups', icon: '👥', includeKinds: ['group'] },
    { id: 'channels', name: 'Channels', icon: '📣', includeKinds: ['channel'] },
    { id: 'bots', name: 'Bots', icon: '🤖', includeKinds: ['bot'] },
    { id: 'unread', name: 'Unread', icon: '🔵', includeKinds: ['private', 'group', 'channel', 'bot'], unreadOnly: true },
  ];

  const stories: ServerStory[] = [
    {
      id: 'st-elena',
      authorId: 'u-elena',
      authorName: 'Elena',
      initials: 'EV',
      avatarColor: '#e17076',
      caption: 'Dark Blue Telegram UI + 3D Stickers & Collectible Gifts live!',
      bgGradient: 'linear-gradient(160deg, #1b2838 0%, #2d5a88 60%, #e17076 100%)',
      emoji: '💎',
      musicTitle: 'Midnight City — M83',
      audience: 'everyone',
      viewerIds: [],
      likedByIds: ['u-arad'],
      starsReceived: 25,
      createdAt: now - 12 * min,
    },
    {
      id: 'st-sofia',
      authorId: 'u-sofia',
      authorName: 'Sofia',
      initials: 'SL',
      avatarColor: '#a695e7',
      caption: 'Try switching to فارسی (RTL) in Settings or the Drawer!',
      bgGradient: 'linear-gradient(160deg, #2a1b3d 0%, #5a3f99 65%, #a695e7 100%)',
      emoji: '✨',
      audience: 'everyone',
      viewerIds: [],
      likedByIds: [],
      starsReceived: 15,
      createdAt: now - 60 * min,
    },
    {
      id: 'st-marcus',
      authorId: 'u-marcus',
      authorName: 'Marcus',
      initials: 'MC',
      avatarColor: '#faa774',
      caption: 'Real WebRTC calls + Voice 0.5x/1x/1.5x/2x playback ready.',
      bgGradient: 'linear-gradient(160deg, #1e2a38 0%, #2b5278 65%, #faa774 100%)',
      emoji: '🎧',
      audience: 'contacts',
      viewerIds: ['u-arad'],
      likedByIds: [],
      starsReceived: 5,
      createdAt: now - 180 * min,
    },
  ];

  const calls: ServerCallRecord[] = [
    {
      id: 'call-1',
      callerId: 'u-elena',
      calleeId: 'u-arad',
      contactName: 'Elena Vance',
      initials: 'EV',
      avatarColor: '#e17076',
      type: 'video',
      direction: 'incoming',
      duration: '12m 40s',
      encrypted: true,
      timestamp: 'Today, 09:45',
    },
    {
      id: 'call-2',
      callerId: 'u-arad',
      calleeId: 'u-marcus',
      contactName: 'Marcus Chen',
      initials: 'MC',
      avatarColor: '#faa774',
      type: 'voice',
      direction: 'outgoing',
      duration: '4m 18s',
      encrypted: true,
      timestamp: 'Yesterday, 19:20',
    },
    {
      id: 'call-3',
      callerId: 'u-sofia',
      calleeId: 'u-arad',
      contactName: 'Sofia Lindqvist',
      initials: 'SL',
      avatarColor: '#a695e7',
      type: 'voice',
      direction: 'missed',
      duration: 'Missed',
      encrypted: true,
      timestamp: 'Dec 13, 16:05',
    },
  ];

  const gifts: GiftItem[] = [
    {
      id: 'g-1',
      ownerId: 'u-arad',
      fromName: 'Elena Vance',
      giftTypeId: 'gift-diamond',
      name: 'Blue Diamond',
      emoji: '💎',
      starsValue: 250,
      isCollectible: true,
      rarity: 'Epic',
      modelTrait: 'Sapphire Prism #121',
      backdropTrait: 'Midnight Cobalt',
      forSalePriceStars: 200,
      visibleOnProfile: true,
      comment: 'Happy نکسو launch!',
      createdAt: now - 1000 * min,
    },
    {
      id: 'g-3',
      ownerId: 'u-arad',
      fromName: 'Sofia Lindqvist',
      giftTypeId: 'gift-crown',
      name: 'Crystal Star',
      emoji: '🌟',
      starsValue: 300,
      isCollectible: true,
      rarity: 'Legendary',
      modelTrait: 'Aurora Gold #122',
      backdropTrait: 'Emerald Neon',
      forSalePriceStars: 350,
      visibleOnProfile: true,
      comment: 'Top Creator Award',
      createdAt: now - 950 * min,
    },
    {
      id: 'g-4',
      ownerId: 'u-arad',
      fromName: 'Marcus Chen',
      giftTypeId: 'gift-rocket',
      name: 'Cyber Rocket',
      emoji: '🚀',
      starsValue: 180,
      isCollectible: true,
      rarity: 'Rare',
      modelTrait: 'Orbital Blue #123',
      backdropTrait: 'Deep Indigo',
      visibleOnProfile: true,
      comment: 'To the moon!',
      createdAt: now - 920 * min,
    },
    {
      id: 'g-5',
      ownerId: 'u-arad',
      fromName: 'Elena Vance',
      giftTypeId: 'gift-pepe',
      name: 'Plush Pepe',
      emoji: '🐸',
      starsValue: 500,
      isCollectible: true,
      rarity: 'Legendary',
      modelTrait: 'Emerald Mint #124',
      backdropTrait: 'Forest Teal',
      forSalePriceStars: 600,
      visibleOnProfile: true,
      comment: 'Rare Telegram Collectible',
      createdAt: now - 880 * min,
    },
    {
      id: 'g-6',
      ownerId: 'u-arad',
      fromName: 'Sofia Lindqvist',
      giftTypeId: 'gift-rose',
      name: 'Velvet Heart',
      emoji: '❤️‍🔥',
      starsValue: 150,
      isCollectible: true,
      rarity: 'Rare',
      modelTrait: 'Crimson Glow #125',
      backdropTrait: 'Rose Noir',
      visibleOnProfile: true,
      comment: 'Limited Drops',
      createdAt: now - 840 * min,
    },
    {
      id: 'g-7',
      ownerId: 'u-arad',
      fromName: 'Arad Dev',
      giftTypeId: 'gift-trophy',
      name: 'Golden Trophy',
      emoji: '🏆',
      starsValue: 400,
      isCollectible: true,
      rarity: 'Epic',
      modelTrait: 'Champion #126',
      backdropTrait: 'Amber Dusk',
      forSalePriceStars: 450,
      visibleOnProfile: true,
      comment: 'Founder Trophy',
      createdAt: now - 800 * min,
    },
    {
      id: 'g-2',
      ownerId: 'u-elena',
      fromName: 'Sofia Lindqvist',
      giftTypeId: 'gift-crown',
      name: 'Royal Crown',
      emoji: '👑',
      starsValue: 500,
      isCollectible: true,
      rarity: 'Legendary',
      modelTrait: 'Imperial Gold #019',
      backdropTrait: 'Obsidian Velvet',
      forSalePriceStars: 620,
      visibleOnProfile: true,
      comment: 'Limited Collectible Edition',
      createdAt: now - 900 * min,
    },
  ];

  const starsTransactions: StarsTransaction[] = [
    {
      id: 'stx-1',
      userId: 'u-arad',
      type: 'topup',
      amount: 2500,
      description: 'Initial Stars Wallet Allocation',
      timestamp: now - 2000 * min,
    },
    {
      id: 'stx-2',
      userId: 'u-arad',
      type: 'star_reaction',
      amount: -50,
      description: 'Star Reactions on نکسو Official Channel',
      timestamp: now - 500 * min,
    },
  ];

  const bots: BotConfig[] = [
    {
      id: 'bot-father',
      ownerId: 'u-arad',
      name: 'BotFather & Mini Apps',
      username: 'BotFather',
      token: '',
      description: 'Create and manage custom bots, commands, inline keyboards, and Mini Apps.',
      avatarColor: '#4fa8e8',
      commands: [
        { command: '/start', description: 'Show welcome & bot capabilities', reply: 'BotFather is active! Try /stars, /status, or open Bot Studio.' },
        { command: '/stars', description: 'Check your Stars & Premium status', reply: 'You can top up Stars, upgrade Collectible Gifts, and launch Mini Apps directly inside نکسو.' },
        { command: '/status', description: 'Check real-time connection info', reply: 'WebSocket + WebCrypto E2EE + Scheduled Publisher are online.' },
      ],
      inlineButtons: [
        { label: 'Launch Mini App', callbackData: 'open_miniapp', reply: 'Launching Mini App sandbox...' },
      ],
      autoReplyEnabled: true,
      miniAppTitle: 'نکسو Mini App Hub',
      active: true,
      createdAt: now - 2400 * min,
    },
  ];

  const proxies = [
    { id: 'px-1', type: 'MTProto' as const, host: 'mt1.nokso-relay.net', port: 443, pingMs: 38, active: true },
    { id: 'px-2', type: 'SOCKS5' as const, host: 'eu-west.nokso-proxy.org', port: 1080, pingMs: 64, active: false },
  ];

  return {
    appName: 'نکسو',
    users,
    sessions: [],
    threads,
    messages,
    folders,
    stories,
    calls,
    gifts,
    starsTransactions,
    bots,
    reports: [],
    auditLogs: [
      {
        id: 'aud-1',
        actorId: 'u-arad',
        actorName: 'Arad Dev',
        action: 'SYSTEM_INIT',
        details: 'Initialized نکسو persistent multi-user server store',
        timestamp: now,
      },
    ],
    proxies,
  };
}

class PersistentStore {
  private state: DatabaseState;

  constructor() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf8');
        this.state = JSON.parse(raw) as DatabaseState;
        if (this.state.appName === 'Nexo') {
          this.state.appName = 'نکسو';
        }
        const initial = buildInitialState();
        for (const g of initial.gifts) {
          if (!this.state.gifts.some((existing) => existing.id === g.id)) {
            this.state.gifts.push(g);
          }
        }
        this.save();
      } catch {
        this.state = buildInitialState();
        this.save();
      }
    } else {
      this.state = buildInitialState();
      this.save();
    }
  }

  get(): DatabaseState {
    return this.state;
  }

  save(): void {
    const tmp = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.state, null, 2), 'utf8');
    fs.renameSync(tmp, DB_FILE);
  }

  reset(): DatabaseState {
    this.state = buildInitialState();
    this.save();
    return this.state;
  }

  addAudit(actorId: string, actorName: string, action: string, details: string): void {
    this.state.auditLogs.unshift({
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actorId,
      actorName,
      action,
      details,
      timestamp: Date.now(),
    });
    if (this.state.auditLogs.length > 200) {
      this.state.auditLogs = this.state.auditLogs.slice(0, 200);
    }
  }
}

export const db = new PersistentStore();
