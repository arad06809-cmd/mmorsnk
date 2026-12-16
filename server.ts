import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import {
  db,
  hashSecret,
  hashToken,
  verifySecret,
  type DatabaseState,
  type ServerMessage,
  type ServerThread,
  type ServerUser,
} from './server/store.ts';

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.env.NOKSO_DATA_DIR || path.join(process.cwd(), 'data'));
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Ephemeral OTP store in memory
const pendingCodes = new Map<string, { code: string; userId?: string; expiresAt: number }>();

interface AuthedRequest extends Request {
  user?: ServerUser;
  sessionId?: string;
}

function sanitizeUser(u: ServerUser, viewerId?: string) {
  const isSelf = viewerId === u.id;
  return {
    id: u.id,
    phone:
      isSelf || u.privacy.phone === 'everybody' || (u.privacy.phone === 'contacts' && viewerId)
        ? u.phone
        : 'Hidden',
    username: u.username,
    firstName: u.firstName,
    lastName: u.lastName,
    bio: isSelf || u.privacy.bio !== 'nobody' ? u.bio : '',
    birthday: u.birthday,
    profileMusic: u.profileMusic,
    avatarColor: u.avatarColor,
    isPremium: u.isPremium,
    emojiStatus: u.emojiStatus,
    verified: u.verified,
    rating: u.rating,
    starsBalance: isSelf ? u.starsBalance : undefined,
    tonBalance: isSelf ? u.tonBalance : undefined,
    role: u.role,
    hasTwoFactor: Boolean(u.twoFactorHash),
    twoFactorHint: isSelf ? u.twoFactorHint : undefined,
    passkeyEnabled: u.passkeyEnabled,
    autoDeleteMonths: u.autoDeleteMonths,
    collectibleUsernames: u.collectibleUsernames,
    defaultProfileTab: u.defaultProfileTab,
    privacy: isSelf ? u.privacy : undefined,
    business: u.business,
    blockedIds: isSelf ? u.blockedIds : undefined,
    trustedIds: isSelf ? u.trustedIds : undefined,
    contactNotes: isSelf ? u.contactNotes : undefined,
  };
}

function getSessionFromToken(token: string) {
  const hash = hashToken(token);
  const state = db.get();
  const session = state.sessions.find((s) => s.tokenHash === hash);
  if (!session) return null;
  const user = state.users.find((u) => u.id === session.userId);
  if (!user) return null;
  session.lastActive = Date.now();
  return { session, user };
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const resolved = getSessionFromToken(token);
  if (!resolved) {
    res.status(401).json({ error: 'Invalid or expired session' });
    return;
  }
  req.user = resolved.user;
  req.sessionId = resolved.session.id;
  next();
}

function isBlockedPrivateHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (lower === 'localhost' || lower === '127.0.0.1' || lower === '::1' || lower.endsWith('.local')) {
    return true;
  }
  if (/^(10\.|127\.|169\.254\.|192\.168\.)/.test(lower)) return true;
  const m172 = /^172\.(\d+)\./.exec(lower);
  if (m172) {
    const oct = Number(m172[1]);
    if (oct >= 16 && oct <= 31) return true;
  }
  return false;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));
  app.get('/healthz', (_req, res) => {
    db.get();
    res.json({ ok: true, service: 'نکسو' });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  // Connected WebSocket clients mapped to userId
  const clients = new Map<WebSocket, { userId: string; sessionId: string }>();

  function broadcastAll(event: string, payload: unknown) {
    const frame = JSON.stringify({ event, payload });
    for (const [ws] of clients) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(frame);
      }
    }
  }

  function broadcastToUsers(userIds: string[], event: string, payload: unknown) {
    const set = new Set(userIds);
    const frame = JSON.stringify({ event, payload });
    for (const [ws, info] of clients) {
      if (ws.readyState === WebSocket.OPEN && set.has(info.userId)) {
        ws.send(frame);
      }
    }
  }

  function broadcastMessageUpdate(state: DatabaseState, message: ServerMessage) {
    const thread = state.threads.find((t) => t.id === message.chatId);
    if (thread) broadcastToUsers(thread.participantIds, 'message:updated', message);
  }

  function getOnlineUserIds(): string[] {
    const ids = new Set<string>();
    for (const [, info] of clients) {
      ids.add(info.userId);
    }
    return Array.from(ids);
  }

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url || '/ws', 'http://localhost');
    const token = url.searchParams.get('token') || '';
    const resolved = token ? getSessionFromToken(token) : null;
    if (!resolved) {
      ws.close(4001, 'Unauthorized');
      return;
    }

    clients.set(ws, { userId: resolved.user.id, sessionId: resolved.session.id });
    broadcastAll('presence:update', { onlineUserIds: getOnlineUserIds() });

    ws.on('message', (raw) => {
      try {
        const data = JSON.parse(raw.toString()) as { event: string; payload: Record<string, unknown> };
        const state = db.get();

        if (data.event === 'chat:activity') {
          const chatId = String(data.payload?.chatId || '');
          const activity = String(data.payload?.activity || 'typing');
          const thread = state.threads.find((t) => t.id === chatId);
          if (thread) {
            broadcastToUsers(thread.participantIds, 'chat:activity', {
              chatId,
              userId: resolved.user.id,
              userName: resolved.user.firstName,
              activity,
            });
          }
        } else if (data.event === 'call:signal') {
          const targetUserId = String(data.payload?.targetUserId || '');
          if (targetUserId) {
            broadcastToUsers([targetUserId], 'call:signal', {
              ...data.payload,
              fromUserId: resolved.user.id,
              fromName: `${resolved.user.firstName} ${resolved.user.lastName}`.trim(),
            });
          }
        } else if (data.event === 'secret:key_exchange') {
          const targetUserId = String(data.payload?.targetUserId || '');
          if (targetUserId) {
            broadcastToUsers([targetUserId], 'secret:key_exchange', {
              ...data.payload,
              fromUserId: resolved.user.id,
            });
          }
        }
      } catch {
        // Ignore malformed WS frames
      }
    });

    ws.on('close', () => {
      clients.delete(ws);
      broadcastAll('presence:update', { onlineUserIds: getOnlineUserIds() });
    });
  });

  // Safe uploaded files route
  app.get('/uploads/:filename', (req, res) => {
    const safeName = path.basename(req.params.filename);
    const resolved = path.resolve(UPLOAD_DIR, safeName);
    if (!resolved.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'File not found' });
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'");
    res.sendFile(resolved);
  });

  // ================= AUTH & SESSIONS =================
  app.get('/api/auth/config', (_req, res) => {
    const isProduction = process.env.NODE_ENV === 'production';
    const demoPhone = (process.env.NOKSO_DEMO_OTP_PHONE || '').replace(/\D/g, '');
    const demoOtpReady = process.env.NOKSO_DEMO_OTP === 'true' && demoPhone.length >= 7;
    res.json({
      quickDemoAllowed: !isProduction && process.env.NOKSO_DEMO_AUTH === 'true',
      phoneOtpEnabled: !isProduction || demoOtpReady,
      phoneOtpMode: isProduction ? (demoOtpReady ? 'demo' : 'disabled') : 'demo',
    });
  });

  app.post('/api/auth/quick-demo', (req, res) => {
    if (process.env.NODE_ENV === 'production' || process.env.NOKSO_DEMO_AUTH !== 'true') {
      res.status(403).json({ error: 'Quick demo authentication is disabled in production' });
      return;
    }
    const state = db.get();
    const targetId = typeof req.body?.userId === 'string' ? req.body.userId : 'u-arad';
    const user = state.users.find((u) => u.id === targetId) || state.users[0];
    const token = crypto.randomBytes(32).toString('hex');
    const session = {
      id: `sess-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: user.id,
      tokenHash: hashToken(token),
      deviceName: String(req.body?.deviceName || 'نکسو Mobile Web'),
      platform: String(req.body?.platform || 'Web / Mobile'),
      location: 'Cloud Relay',
      createdAt: Date.now(),
      lastActive: Date.now(),
    };
    state.sessions.unshift(session);
    db.save();
    res.json({ token, sessionId: session.id, user: sanitizeUser(user, user.id) });
  });

  app.post('/api/auth/request-code', (req, res) => {
    const isProduction = process.env.NODE_ENV === 'production';
    const demoPhone = (process.env.NOKSO_DEMO_OTP_PHONE || '').replace(/\D/g, '');
    const demoOtpReady = process.env.NOKSO_DEMO_OTP === 'true' && demoPhone.length >= 7;
    if (isProduction && !demoOtpReady) {
      res.status(503).json({ error: 'Test OTP mode is not enabled for this deployment' });
      return;
    }
    const phone = String(req.body?.phone || '').replace(/\D/g, '');
    if (phone.length < 7) {
      res.status(400).json({ error: 'Valid phone number required' });
      return;
    }
    if (isProduction && phone !== demoPhone) {
      res.status(403).json({ error: 'Demo OTP is restricted to the configured test phone number' });
      return;
    }
    const code = String(crypto.randomInt(10000, 99999));
    const existing = db.get().users.find((u) => u.phone === phone);
    if (isProduction && existing?.role === 'admin') {
      res.status(403).json({ error: 'Choose a dedicated non-admin test account' });
      return;
    }
    pendingCodes.set(phone, {
      code,
      userId: existing?.id,
      expiresAt: Date.now() + 5 * 60_000,
    });
    res.json({ ok: true, devOtpCode: code, isNewUser: !existing, mode: 'demo' });
  });

  app.post('/api/auth/verify-code', (req, res) => {
    const phone = String(req.body?.phone || '').replace(/\D/g, '');
    const code = String(req.body?.code || '').trim();
    const pending = pendingCodes.get(phone);
    if (!pending || pending.expiresAt < Date.now() || pending.code !== code) {
      res.status(400).json({ error: 'Invalid or expired verification code' });
      return;
    }

    const state = db.get();
    let user = state.users.find((u) => u.phone === phone);
    if (!user) {
      const firstName = String(req.body?.firstName || 'Nexo').trim() || 'Nexo';
      const lastName = String(req.body?.lastName || 'User').trim();
      const username =
        String(req.body?.username || `user_${phone.slice(-4)}`).replace(/[^a-zA-Z0-9_]/g, '') ||
        `user_${Date.now().toString().slice(-4)}`;
      user = {
        id: `u-${Date.now()}`,
        phone,
        username,
        firstName,
        lastName,
        bio: 'Joined نکسو',
        avatarColor: '#3390ec',
        isPremium: false,
        emojiStatus: '💬',
        verified: false,
        rating: 50,
        starsBalance: 250,
        tonBalance: 10,
        role: 'user',
        passkeyEnabled: false,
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
      };
      state.users.push(user);
      // Add new user to Saved Messages & Official Channel
      const official = state.threads.find((t) => t.id === 'chat-channel-news');
      if (official && !official.participantIds.includes(user.id)) {
        official.participantIds.push(user.id);
      }
      const coreGroup = state.threads.find((t) => t.id === 'chat-group-dev');
      if (coreGroup && !coreGroup.participantIds.includes(user.id)) {
        coreGroup.participantIds.push(user.id);
      }
    }

    if (user.twoFactorHash && user.twoFactorSalt) {
      const pass = String(req.body?.password || '');
      if (!pass) {
        res.status(200).json({ requires2FA: true, hint: user.twoFactorHint || '' });
        return;
      }
      if (!verifySecret(pass, user.twoFactorSalt, user.twoFactorHash)) {
        res.status(401).json({ error: 'Incorrect 2FA password' });
        return;
      }
    }

    pendingCodes.delete(phone);
    const token = crypto.randomBytes(32).toString('hex');
    const session = {
      id: `sess-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: user.id,
      tokenHash: hashToken(token),
      deviceName: String(req.body?.deviceName || 'Web / Mobile Browser'),
      platform: 'Web',
      location: 'Verified Session',
      createdAt: Date.now(),
      lastActive: Date.now(),
    };
    state.sessions.unshift(session);
    db.addAudit(user.id, `${user.firstName} ${user.lastName}`, 'USER_LOGIN', `Logged in via phone OTP`);
    db.save();
    res.json({ token, sessionId: session.id, user: sanitizeUser(user, user.id) });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    state.sessions = state.sessions.filter((s) => s.id !== req.sessionId);
    db.save();
    res.json({ ok: true });
  });

  app.get('/api/sessions', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const list = state.sessions
      .filter((s) => s.userId === req.user!.id)
      .map((s) => ({
        id: s.id,
        deviceName: s.deviceName,
        platform: s.platform,
        location: s.location,
        createdAt: s.createdAt,
        lastActive: s.lastActive,
        current: s.id === req.sessionId,
      }));
    res.json({ sessions: list });
  });

  app.delete('/api/sessions/others', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    state.sessions = state.sessions.filter(
      (s) => s.userId !== req.user!.id || s.id === req.sessionId
    );
    db.save();
    res.json({ ok: true });
  });

  app.delete('/api/sessions/:id', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    state.sessions = state.sessions.filter(
      (s) => !(s.userId === req.user!.id && s.id === req.params.id)
    );
    db.save();
    res.json({ ok: true });
  });

  // ================= BOOTSTRAP =================
  app.get('/api/bootstrap', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const uid = req.user!.id;
    const now = Date.now();

    const visibleThreads = state.threads.filter(
      (t) =>
        t.participantIds.includes(uid) ||
        t.kind === 'channel' ||
        t.kind === 'group' ||
        t.kind === 'bot'
    );

    const threadIds = new Set(visibleThreads.map((t) => t.id));
    const visibleMessages = state.messages.filter(
      (m) =>
        threadIds.has(m.chatId) &&
        (!m.scheduledFor || m.scheduledFor <= now || m.senderId === uid)
    );

    res.json({
      appName: state.appName,
      currentUser: sanitizeUser(req.user!, uid),
      users: state.users.map((u) => sanitizeUser(u, uid)),
      onlineUserIds: getOnlineUserIds(),
      threads: visibleThreads,
      messages: visibleMessages,
      folders: state.folders,
      stories: state.stories,
      calls: state.calls,
      gifts: state.gifts,
      starsTransactions: state.starsTransactions.filter((t) => t.userId === uid),
      bots: state.bots.map((bot) => ({
        ...bot,
        token: undefined,
      })),
      proxies: state.proxies.map((proxy) => ({
        ...proxy,
        secret: undefined,
      })),
      reports: req.user!.role === 'admin' ? state.reports : state.reports.filter((r) => r.reporterId === uid),
      auditLogs: req.user!.role === 'admin' ? state.auditLogs : [],
    });
  });

  // ================= PROFILE, 2FA, PRIVACY, BUSINESS, CONTACTS =================
  app.patch('/api/profile', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const u = state.users.find((x) => x.id === req.user!.id);
    if (!u) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const body = req.body || {};
    if (typeof body.appName === 'string' && body.appName.trim()) {
      state.appName = body.appName.trim().slice(0, 32);
    }
    if (typeof body.firstName === 'string') u.firstName = body.firstName.trim() || u.firstName;
    if (typeof body.lastName === 'string') u.lastName = body.lastName.trim();
    if (typeof body.username === 'string' && body.username.trim()) {
      u.username = body.username.trim().replace(/^@/, '').slice(0, 32);
    }
    if (typeof body.bio === 'string') u.bio = body.bio.slice(0, 200);
    if (typeof body.birthday === 'string') u.birthday = body.birthday;
    if (typeof body.profileMusic === 'string') u.profileMusic = body.profileMusic;
    if (typeof body.phone === 'string' && body.phone.replace(/\D/g, '').length >= 7) {
      u.phone = body.phone.replace(/\D/g, '');
    }
    if (typeof body.emojiStatus === 'string') u.emojiStatus = body.emojiStatus;
    if (typeof body.avatarColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(body.avatarColor)) {
      u.avatarColor = body.avatarColor;
    }
    if (typeof body.passkeyEnabled === 'boolean') u.passkeyEnabled = body.passkeyEnabled;
    if (typeof body.autoDeleteMonths === 'number') u.autoDeleteMonths = body.autoDeleteMonths;
    if (
      body.defaultProfileTab === 'gifts' ||
      body.defaultProfileTab === 'stories' ||
      body.defaultProfileTab === 'media'
    ) {
      u.defaultProfileTab = body.defaultProfileTab;
    }
    if (body.privacy && typeof body.privacy === 'object') {
      u.privacy = { ...u.privacy, ...body.privacy };
    }
    if (body.business && typeof body.business === 'object') {
      u.business = { ...u.business, ...body.business };
    }

    db.save();
    broadcastAll('user:updated', sanitizeUser(u));
    res.json({ appName: state.appName, user: sanitizeUser(u, u.id) });
  });

  app.post('/api/profile/2fa', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const u = state.users.find((x) => x.id === req.user!.id)!;
    const password = String(req.body?.password || '');
    const hint = String(req.body?.hint || '');
    if (!password) {
      delete u.twoFactorHash;
      delete u.twoFactorSalt;
      delete u.twoFactorHint;
    } else {
      const { salt, hash } = hashSecret(password);
      u.twoFactorSalt = salt;
      u.twoFactorHash = hash;
      u.twoFactorHint = hint;
    }
    db.addAudit(u.id, u.firstName, '2FA_UPDATED', password ? 'Enabled 2FA password' : 'Disabled 2FA password');
    db.save();
    res.json({ user: sanitizeUser(u, u.id) });
  });

  app.post('/api/contacts', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const firstName = String(req.body?.firstName || '').trim();
    const phone = String(req.body?.phone || '').replace(/\D/g, '');
    if (!firstName || phone.length < 7) {
      res.status(400).json({ error: 'First name and valid phone required' });
      return;
    }
    const newUser: ServerUser = {
      id: `u-${Date.now()}`,
      phone,
      username:
        String(req.body?.username || `${firstName.toLowerCase()}_${phone.slice(-3)}`).replace(
          /[^a-zA-Z0-9_]/g,
          ''
        ),
      firstName,
      lastName: String(req.body?.lastName || '').trim(),
      bio: String(req.body?.bio || 'نکسو Contact'),
      birthday: typeof req.body?.birthday === 'string' ? req.body.birthday : undefined,
      avatarColor: ['#3390ec', '#e17076', '#56b870', '#faa774', '#a695e7'][
        state.users.length % 5
      ],
      isPremium: false,
      emojiStatus: '💬',
      verified: false,
      rating: 60,
      starsBalance: 100,
      tonBalance: 5,
      role: 'user',
      passkeyEnabled: false,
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
    };
    state.users.push(newUser);
    db.save();
    res.json({ contact: sanitizeUser(newUser, req.user!.id) });
  });

  app.post('/api/contacts/:id/relation', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const me = state.users.find((u) => u.id === req.user!.id)!;
    const targetId = String(req.params.id);
    const { action, note } = req.body || {};

    if (action === 'block') {
      if (!me.blockedIds.includes(targetId)) me.blockedIds.push(targetId);
    } else if (action === 'unblock') {
      me.blockedIds = me.blockedIds.filter((id) => id !== targetId);
    } else if (action === 'trust') {
      if (!me.trustedIds.includes(targetId)) me.trustedIds.push(targetId);
    } else if (action === 'untrust') {
      me.trustedIds = me.trustedIds.filter((id) => id !== targetId);
    } else if (action === 'note' && typeof note === 'string') {
      me.contactNotes[targetId] = note.slice(0, 140);
    }
    db.save();
    res.json({ user: sanitizeUser(me, me.id) });
  });

  // ================= THREADS, FOLDERS, GROUPS & CHANNELS =================
  app.post('/api/threads', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const { kind, title, bio, peerUserId, customTheme } = req.body || {};
    const me = req.user!;

    if (kind === 'private' || kind === 'secret') {
      const peer = state.users.find((u) => u.id === peerUserId);
      const threadTitle = peer ? `${peer.firstName} ${peer.lastName}`.trim() : String(title || 'New Chat');
      const existing = state.threads.find(
        (t) =>
          t.kind === kind &&
          peer &&
          t.participantIds.includes(me.id) &&
          t.participantIds.includes(peer.id)
      );
      if (existing) {
        res.json({ thread: existing });
        return;
      }

      const newThread: ServerThread = {
        id: `chat-${Date.now()}`,
        kind,
        title: kind === 'secret' ? `${threadTitle} (Secret)` : threadTitle,
        username: peer?.username,
        bio: peer?.bio || bio,
        avatarColor: kind === 'secret' ? '#2ea043' : peer?.avatarColor || '#3390ec',
        initials:
          kind === 'secret'
            ? '🔒'
            : threadTitle
                .split(/\s+/)
                .slice(0, 2)
                .map((w) => w[0]?.toUpperCase() || '')
                .join('') || 'CH',
        participantIds: peer ? [me.id, peer.id] : [me.id],
        pinnedMessageIds: [],
        customTheme,
        secretMeta:
          kind === 'secret'
            ? {
                keyFingerprint: crypto.randomBytes(8).toString('hex').toUpperCase().match(/.{1,4}/g)!.join(' '),
                peerUserId: peer?.id || me.id,
                selfDestructSec: 30,
              }
            : undefined,
        createdAt: Date.now(),
      };
      state.threads.unshift(newThread);
      db.save();
      broadcastToUsers(newThread.participantIds, 'thread:created', newThread);
      res.json({ thread: newThread });
      return;
    }

    const cleanTitle = String(title || '').trim();
    if (!cleanTitle) {
      res.status(400).json({ error: 'Title is required' });
      return;
    }

    const newThread: ServerThread = {
      id: `chat-${Date.now()}`,
      kind: kind === 'channel' ? 'channel' : 'group',
      title: cleanTitle,
      username: cleanTitle.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20) || undefined,
      bio: String(bio || ''),
      avatarColor: ['#56b870', '#3390ec', '#9b7be8', '#e17076'][state.threads.length % 4],
      initials:
        cleanTitle
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase() || '')
          .join('') || 'GR',
      participantIds: [me.id, 'u-elena', 'u-marcus', 'u-sofia'],
      ownerId: me.id,
      membersCount: kind === 'channel' ? 1 : 4,
      pinnedMessageIds: [],
      groupAdmin:
        kind === 'group'
          ? {
              topicsEnabled: false,
              topics: [{ id: 'topic-general', title: 'General', icon: '💬', unread: 0 }],
              inviteLinks: [
                {
                  id: `inv-${Date.now()}`,
                  url: `https://nokso.t.me/+${crypto.randomBytes(4).toString('hex')}`,
                  label: 'Primary Invite',
                  uses: 0,
                },
              ],
              joinRequests: [],
              bannedWords: [],
              antiSpamEnabled: true,
              slowModeSec: 0,
              welcomeMessage: `Welcome to ${cleanTitle}!`,
              rules: 'Be kind and follow community guidelines.',
              protectContent: false,
              members: [
                {
                  userId: me.id,
                  name: `${me.firstName} ${me.lastName}`.trim(),
                  username: me.username,
                  role: 'owner',
                  customTitle: 'Owner',
                  permissions: {
                    deleteMessages: true,
                    banUsers: true,
                    pinMessages: true,
                    manageTopics: true,
                    manageLinks: true,
                  },
                },
              ],
              adminLogs: [
                {
                  id: `alog-${Date.now()}`,
                  actor: me.firstName,
                  action: 'Created group',
                  timestamp: Date.now(),
                },
              ],
            }
          : undefined,
      channelStats:
        kind === 'channel'
          ? {
              viewsTotal: 1,
              growthPercent: 0,
              engagementRate: 100,
              starsEarned: 0,
              signMessages: true,
            }
          : undefined,
      createdAt: Date.now(),
    };

    state.threads.unshift(newThread);
    db.save();
    broadcastAll('thread:created', newThread);
    res.json({ thread: newThread });
  });

  app.patch('/api/threads/:id', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const thread = state.threads.find((t) => t.id === req.params.id);
    if (!thread) {
      res.status(404).json({ error: 'Thread not found' });
      return;
    }
    const isOwner = thread.ownerId === req.user!.id || thread.participantIds.includes(req.user!.id);
    if (!isOwner && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'You are not allowed to modify this chat' });
      return;
    }
    const b = req.body || {};
    if (typeof b.pinned === 'boolean') thread.pinned = b.pinned;
    if (typeof b.muted === 'boolean') thread.muted = b.muted;
    if (typeof b.archived === 'boolean') thread.archived = b.archived;
    if (typeof b.protectContent === 'boolean') thread.protectContent = b.protectContent;
    if (typeof b.autoDeleteSec === 'number') thread.autoDeleteSec = b.autoDeleteSec;
    if (b.customTheme && typeof b.customTheme === 'object') thread.customTheme = b.customTheme;
    if (thread.secretMeta && typeof b.selfDestructSec === 'number') {
      thread.secretMeta.selfDestructSec = b.selfDestructSec;
    }
    if (thread.channelStats && typeof b.signMessages === 'boolean') {
      thread.channelStats.signMessages = b.signMessages;
    }

    db.save();
    broadcastToUsers(thread.participantIds, 'thread:updated', thread);
    res.json({ thread });
  });

  app.delete('/api/threads/:id', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const thread = state.threads.find((t) => t.id === req.params.id);
    if (!thread) {
      res.status(404).json({ error: 'Thread not found' });
      return;
    }
    const isOwner = thread.ownerId === req.user!.id || thread.participantIds.includes(req.user!.id);
    if (!isOwner && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'You are not allowed to clear or delete this chat' });
      return;
    }
    const clearOnly = req.query.clearHistory === 'true';
    if (clearOnly) {
      state.messages = state.messages.filter((m) => m.chatId !== req.params.id);
      db.save();
      broadcastToUsers(thread.participantIds, 'thread:cleared', { chatId: req.params.id });
      res.json({ ok: true });
      return;
    }
    state.threads = state.threads.filter((t) => t.id !== req.params.id);
    state.messages = state.messages.filter((m) => m.chatId !== req.params.id);
    db.save();
    res.json({ ok: true });
  });

  // Group Admin Operations
  app.post('/api/threads/:id/admin', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const thread = state.threads.find((t) => t.id === req.params.id);
    if (!thread || !thread.groupAdmin) {
      res.status(404).json({ error: 'Group admin config not found' });
      return;
    }
    const member = thread.groupAdmin.members.find((m) => m.userId === req.user!.id);
    const canAdmin = req.user!.role === 'admin' || thread.ownerId === req.user!.id ||
      member?.role === 'owner' || member?.role === 'admin';
    if (!canAdmin) {
      res.status(403).json({ error: 'Group admin permission required' });
      return;
    }
    const ga = thread.groupAdmin;
    const { action, payload } = req.body || {};
    const actor = `${req.user!.firstName} ${req.user!.lastName}`.trim();

    if (action === 'toggleTopics') {
      ga.topicsEnabled = !ga.topicsEnabled;
      ga.adminLogs.unshift({ id: `alog-${Date.now()}`, actor, action: `${ga.topicsEnabled ? 'Enabled' : 'Disabled'} Topics`, timestamp: Date.now() });
    } else if (action === 'addTopic' && payload?.title) {
      ga.topics.push({
        id: `topic-${Date.now()}`,
        title: String(payload.title).slice(0, 32),
        icon: String(payload.icon || '💬'),
        unread: 0,
      });
      ga.adminLogs.unshift({ id: `alog-${Date.now()}`, actor, action: `Added topic "${payload.title}"`, timestamp: Date.now() });
    } else if (action === 'addInviteLink') {
      ga.inviteLinks.push({
        id: `inv-${Date.now()}`,
        url: `https://nokso.t.me/+${crypto.randomBytes(5).toString('hex')}`,
        label: String(payload?.label || 'Invite Link'),
        maxUses: payload?.maxUses ? Number(payload.maxUses) : undefined,
        expiresAt: payload?.expiresHours ? Date.now() + Number(payload.expiresHours) * 3600_000 : undefined,
        uses: 0,
      });
      ga.adminLogs.unshift({ id: `alog-${Date.now()}`, actor, action: 'Created new invite link', timestamp: Date.now() });
    } else if (action === 'revokeInviteLink') {
      ga.inviteLinks = ga.inviteLinks.filter((l) => l.id !== payload?.linkId);
      ga.adminLogs.unshift({ id: `alog-${Date.now()}`, actor, action: 'Revoked invite link', timestamp: Date.now() });
    } else if (action === 'resolveJoinRequest') {
      const jr = ga.joinRequests.find((r) => r.id === payload?.requestId);
      ga.joinRequests = ga.joinRequests.filter((r) => r.id !== payload?.requestId);
      if (jr && payload?.approve) {
        ga.members.push({ userId: jr.userId, name: jr.name, username: jr.username, role: 'member' });
        thread.membersCount = (thread.membersCount || ga.members.length) + 1;
      }
      ga.adminLogs.unshift({
        id: `alog-${Date.now()}`,
        actor,
        action: `${payload?.approve ? 'Approved' : 'Declined'} join request from ${jr?.name || 'user'}`,
        timestamp: Date.now(),
      });
    } else if (action === 'updateRules') {
      if (typeof payload?.rules === 'string') ga.rules = payload.rules;
      if (typeof payload?.welcomeMessage === 'string') ga.welcomeMessage = payload.welcomeMessage;
      if (typeof payload?.antiSpamEnabled === 'boolean') ga.antiSpamEnabled = payload.antiSpamEnabled;
      if (typeof payload?.slowModeSec === 'number') ga.slowModeSec = payload.slowModeSec;
      if (typeof payload?.protectContent === 'boolean') {
        ga.protectContent = payload.protectContent;
        thread.protectContent = payload.protectContent;
      }
      if (Array.isArray(payload?.bannedWords)) {
        ga.bannedWords = payload.bannedWords.map((w: unknown) => String(w).trim().toLowerCase()).filter(Boolean);
      }
      ga.adminLogs.unshift({ id: `alog-${Date.now()}`, actor, action: 'Updated group rules & moderation', timestamp: Date.now() });
    } else if (action === 'updateMember') {
      const member = ga.members.find((m) => m.userId === payload?.userId);
      if (member) {
        if (payload?.role) member.role = payload.role;
        if (typeof payload?.customTitle === 'string') member.customTitle = payload.customTitle;
        if (typeof payload?.banned === 'boolean') member.banned = payload.banned;
        if (typeof payload?.mutedMinutes === 'number') {
          member.mutedUntil = payload.mutedMinutes > 0 ? Date.now() + payload.mutedMinutes * 60_000 : undefined;
        }
        ga.adminLogs.unshift({
          id: `alog-${Date.now()}`,
          actor,
          action: `Updated member ${member.name} (${payload?.role || (payload?.banned ? 'banned' : 'updated')})`,
          timestamp: Date.now(),
        });
      }
    }

    db.save();
    broadcastAll('thread:updated', thread);
    res.json({ thread });
  });

  app.post('/api/folders', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const { name, icon, includeKinds, unreadOnly } = req.body || {};
    if (!name) {
      res.status(400).json({ error: 'Folder name required' });
      return;
    }
    const folder = {
      id: `fld-${Date.now()}`,
      name: String(name).slice(0, 20),
      icon: String(icon || '📁'),
      includeKinds: Array.isArray(includeKinds) ? includeKinds : ['private', 'group', 'channel'],
      unreadOnly: Boolean(unreadOnly),
    };
    state.folders.push(folder);
    db.save();
    res.json({ folders: state.folders });
  });

  // ================= MESSAGES, POLLS, REACTIONS, COMMENTS =================
  app.post('/api/messages', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const me = req.user!;
    const b = req.body || {};
    const chatId = String(b.chatId || '');
    const thread = state.threads.find((t) => t.id === chatId);
    if (!thread) {
      res.status(404).json({ error: 'Chat not found' });
      return;
    }
    if (!thread.participantIds.includes(me.id) && thread.kind !== 'channel' && thread.ownerId !== me.id) {
      res.status(403).json({ error: 'You are not a member of this chat' });
      return;
    }

    // Group Anti-Spam word filter check
    const rawText = String(b.text || '');
    if (thread.groupAdmin?.antiSpamEnabled && thread.groupAdmin.bannedWords.length > 0) {
      const lower = rawText.toLowerCase();
      const matchedWord = thread.groupAdmin.bannedWords.find((w) => lower.includes(w));
      if (matchedWord) {
        res.status(400).json({ error: `Blocked by group anti-spam filter (restricted term: "${matchedWord}")` });
        return;
      }
    }

    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const scheduledFor = typeof b.scheduledFor === 'number' && b.scheduledFor > Date.now() ? b.scheduledFor : undefined;
    const expiresAt =
      thread.kind === 'secret' && thread.secretMeta?.selfDestructSec
        ? Date.now() + thread.secretMeta.selfDestructSec * 1000
        : thread.autoDeleteSec
          ? Date.now() + thread.autoDeleteSec * 1000
          : undefined;

    const msg: ServerMessage = {
      id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      chatId,
      topicId: b.topicId,
      senderId: me.id,
      senderName:
        thread.kind === 'channel' && !thread.channelStats?.signMessages
          ? thread.title
          : `${me.firstName} ${me.lastName}`.trim(),
      senderPremium: me.isPremium,
      text: rawText,
      format: b.format || 'markdown',
      timestamp,
      createdAt: Date.now(),
      scheduledFor,
      repeatIntervalSec: b.repeatIntervalSec,
      silent: Boolean(b.silent),
      readBy: [me.id],
      replyToId: b.replyToId,
      replyQuoteText: b.replyQuoteText,
      forwardedFrom: b.forwardedFrom,
      viewsCount: thread.kind === 'channel' ? 1 : undefined,
      starsCount: thread.kind === 'channel' ? 0 : undefined,
      starredBy: thread.kind === 'channel' ? [] : undefined,
      comments: thread.kind === 'channel' ? [] : undefined,
      animatedEmoji: b.animatedEmoji,
      sticker3dId: b.sticker3dId,
      gifUrl: b.gifUrl,
      poll: b.poll,
      checklist: b.checklist,
      voiceNote: b.voiceNote,
      videoNote: b.videoNote,
      location: b.location,
      sharedContact: b.sharedContact,
      inlineButtons: b.inlineButtons,
      attachment: b.attachment,
      encryptedPayload: b.encryptedPayload,
      expiresAt,
      reactions: [],
    };

    state.messages.push(msg);

    // Handle Bot auto-execution when messaging a bot thread
    let botReply: ServerMessage | undefined;
    if (thread.kind === 'bot' && !scheduledFor) {
      const bot = state.bots.find((bt) => bt.id === thread.id || bt.username === thread.username) || state.bots[0];
      if (bot && bot.active && bot.autoReplyEnabled) {
        const cmd = bot.commands.find((c) => rawText.trim().toLowerCase().startsWith(c.command.toLowerCase()));
        const replyText = cmd
          ? cmd.reply
          : `**${bot.name}** received: "${rawText}". Available commands: ${bot.commands.map((c) => c.command).join(', ')}`;
        botReply = {
          id: `m-bot-${Date.now() + 1}`,
          chatId,
          senderId: bot.id,
          senderName: bot.name,
          text: replyText,
          format: 'markdown',
          timestamp,
          createdAt: Date.now() + 10,
          readBy: [me.id],
          inlineButtons: bot.inlineButtons.map((ib) => ({ label: ib.label, action: ib.callbackData })),
          reactions: [],
        };
        state.messages.push(botReply);
      }
    }

    db.save();

    if (!scheduledFor) {
      broadcastToUsers(thread.participantIds, 'message:created', msg);
      if (botReply) broadcastToUsers(thread.participantIds, 'message:created', botReply);
    }

    res.json({ message: msg, botReply });
  });

  app.patch('/api/messages/:id', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const msg = state.messages.find((m) => m.id === req.params.id);
    if (!msg) {
      res.status(404).json({ error: 'Message not found' });
      return;
    }
    if (msg.senderId !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'You cannot edit this message' });
      return;
    }
    const thread = state.threads.find((t) => t.id === msg.chatId);
    if (!thread || (!thread.participantIds.includes(req.user!.id) && thread.kind !== 'channel')) {
      res.status(403).json({ error: 'You are not a member of this chat' });
      return;
    }
    if (typeof req.body?.text === 'string') {
      msg.text = req.body.text;
      msg.edited = true;
    }
    if (req.body?.checklist && msg.checklist) {
      msg.checklist = req.body.checklist;
    }
    if (typeof req.body?.pin === 'boolean') {
      if (thread) {
        if (req.body.pin && !thread.pinnedMessageIds.includes(msg.id)) {
          thread.pinnedMessageIds.unshift(msg.id);
        } else if (!req.body.pin) {
          thread.pinnedMessageIds = thread.pinnedMessageIds.filter((id) => id !== msg.id);
        }
        broadcastToUsers(thread.participantIds, 'thread:updated', thread);
      }
    }
    db.save();
    broadcastToUsers(thread.participantIds, 'message:updated', msg);
    res.json({ message: msg });
  });

  app.delete('/api/messages/:id', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const msg = state.messages.find((m) => m.id === req.params.id);
    if (!msg) {
      res.status(404).json({ error: 'Message not found' });
      return;
    }
    if (msg.senderId !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'You cannot delete this message' });
      return;
    }
    const thread = state.threads.find((t) => t.id === msg.chatId);
    if (!thread || (!thread.participantIds.includes(req.user!.id) && thread.kind !== 'channel')) {
      res.status(403).json({ error: 'You are not a member of this chat' });
      return;
    }
    state.messages = state.messages.filter((m) => m.id !== req.params.id);
    db.save();
    broadcastToUsers(thread.participantIds, 'message:deleted', { id: req.params.id, chatId: msg.chatId });
    res.json({ ok: true });
  });

  app.post('/api/messages/batch', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const { ids, action, targetChatId } = req.body || {};
    if (!Array.isArray(ids) || ids.length === 0) {
      res.status(400).json({ error: 'No message IDs provided' });
      return;
    }
    const idSet = new Set(ids.map(String));

    if (action === 'delete') {
      const ownedMessages = state.messages.filter(
          (m) => idSet.has(m.id) && (m.senderId === req.user!.id || req.user!.role === 'admin')
      );
      if (ownedMessages.length !== idSet.size && req.user!.role !== 'admin') {
          res.status(403).json({ error: 'You cannot delete one or more of these messages' });
          return;
      }
      state.messages = state.messages.filter((m) => !idSet.has(m.id) || !ownedMessages.some((owned) => owned.id === m.id));
      db.save();
      for (const deleted of ownedMessages) {
          const thread = state.threads.find((t) => t.id === deleted.chatId);
          if (thread) broadcastToUsers(thread.participantIds, 'message:deleted', { id: deleted.id });
      }
    } else if (action === 'forward' && targetChatId) {
      const targetThread = state.threads.find((t) => t.id === String(targetChatId));
      if (!targetThread || (!targetThread.participantIds.includes(req.user!.id) && targetThread.ownerId !== req.user!.id)) {
        res.status(403).json({ error: 'You are not a member of the target chat' });
        return;
      }
      const sourceMsgs = state.messages.filter((m) => idSet.has(m.id));
      for (const src of sourceMsgs) {
        const sourceThread = state.threads.find((t) => t.id === src.chatId);
        if (!sourceThread || (!sourceThread.participantIds.includes(req.user!.id) && sourceThread.kind !== 'channel')) {
          res.status(403).json({ error: 'You cannot forward one or more of these messages' });
          return;
        }
      }
      const created: ServerMessage[] = [];
      for (const src of sourceMsgs) {
        const fwd: ServerMessage = {
          ...src,
          id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          chatId: String(targetChatId),
          senderId: req.user!.id,
          senderName: `${req.user!.firstName} ${req.user!.lastName}`.trim(),
          forwardedFrom: req.body?.hideSender ? undefined : src.senderName,
          createdAt: Date.now(),
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          reactions: [],
        };
        state.messages.push(fwd);
        created.push(fwd);
        broadcastToUsers(targetThread.participantIds, 'message:created', fwd);
      }
      db.save();
      res.json({ forwarded: created });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/messages/:id/react', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const msg = state.messages.find((m) => m.id === req.params.id);
    if (!msg) {
      res.status(404).json({ error: 'Message not found' });
      return;
    }
    const emoji = String(req.body?.emoji || '👍');
    const uid = req.user!.id;
    const existing = msg.reactions.find((r) => r.emoji === emoji);
    if (!existing) {
      msg.reactions.push({ emoji, userIds: [uid] });
    } else if (existing.userIds.includes(uid)) {
      existing.userIds = existing.userIds.filter((id) => id !== uid);
      if (existing.userIds.length === 0) {
        msg.reactions = msg.reactions.filter((r) => r.emoji !== emoji);
      }
    } else {
      existing.userIds.push(uid);
    }
    db.save();
    broadcastMessageUpdate(state, msg);
    res.json({ message: msg });
  });

  app.post('/api/messages/:id/vote', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const msg = state.messages.find((m) => m.id === req.params.id);
    if (!msg || !msg.poll) {
      res.status(404).json({ error: 'Poll not found' });
      return;
    }
    const uid = req.user!.id;
    const optionId = String(req.body?.optionId || '');
    for (const opt of msg.poll.options) {
      opt.voterIds = opt.voterIds.filter((id) => id !== uid);
      if (opt.id === optionId) {
        opt.voterIds.push(uid);
      }
    }
    db.save();
    broadcastMessageUpdate(state, msg);
    res.json({ message: msg });
  });

  app.post('/api/messages/:id/star', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const me = state.users.find((u) => u.id === req.user!.id)!;
    const msg = state.messages.find((m) => m.id === req.params.id);
    if (!msg) {
      res.status(404).json({ error: 'Message not found' });
      return;
    }
    const amount = Math.max(1, Number(req.body?.amount || 1));
    if (me.starsBalance < amount) {
      res.status(400).json({ error: 'Insufficient Stars balance' });
      return;
    }
    me.starsBalance -= amount;
    msg.starsCount = (msg.starsCount || 0) + amount;
    msg.starredBy = msg.starredBy || [];
    if (!msg.starredBy.includes(me.id)) msg.starredBy.push(me.id);

    state.starsTransactions.unshift({
      id: `stx-${Date.now()}`,
      userId: me.id,
      type: 'star_reaction',
      amount: -amount,
      description: `Star reaction in ${msg.senderName}`,
      timestamp: Date.now(),
    });
    const thread = state.threads.find((t) => t.id === msg.chatId);
    if (thread?.channelStats) {
      thread.channelStats.starsEarned += amount;
    }

    db.save();
    broadcastMessageUpdate(state, msg);
    res.json({ message: msg, starsBalance: me.starsBalance });
  });

  app.post('/api/messages/:id/comments', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const msg = state.messages.find((m) => m.id === req.params.id);
    if (!msg) {
      res.status(404).json({ error: 'Message not found' });
      return;
    }
    const text = String(req.body?.text || '').trim();
    if (!text) {
      res.status(400).json({ error: 'Comment text required' });
      return;
    }
    msg.comments = msg.comments || [];
    msg.comments.push({
      id: `cm-${Date.now()}`,
      author: `${req.user!.firstName} ${req.user!.lastName}`.trim(),
      avatarColor: req.user!.avatarColor,
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
    db.save();
    broadcastMessageUpdate(state, msg);
    res.json({ message: msg });
  });

  // ================= FILE UPLOAD =================
  app.post('/api/upload', requireAuth, (req: AuthedRequest, res) => {
    const { filename, dataBase64, mime } = req.body || {};
    if (typeof filename !== 'string' || typeof dataBase64 !== 'string') {
      res.status(400).json({ error: 'Invalid upload payload' });
      return;
    }
    const cleanBase = path.basename(filename).replace(/[^a-zA-Z0-9._-]/g, '_');
    const finalName = `${Date.now()}-${cleanBase || 'file.bin'}`;
    const allowedMime = new Set([
      'image/png',
      'image/jpeg',
      'image/webp',
      'image/gif',
      'audio/mpeg',
      'audio/ogg',
      'audio/wav',
      'audio/mp4',
      'video/mp4',
      'video/webm',
      'application/pdf',
      'text/plain',
    ]);
    if (typeof mime !== 'string' || !allowedMime.has(mime)) {
      res.status(400).json({ error: 'Unsupported upload type' });
      return;
    }
    const resolved = path.resolve(UPLOAD_DIR, finalName);
    if (!resolved.startsWith(UPLOAD_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid file path' });
      return;
    }
    const stripped = dataBase64.replace(/^data:[^;]+;base64,/, '');
    const buf = Buffer.from(stripped, 'base64');
    if (buf.length > 10 * 1024 * 1024) {
      res.status(413).json({ error: 'File exceeds 10 MB upload limit' });
      return;
    }
    fs.writeFileSync(resolved, buf);
    res.json({
      url: `/uploads/${finalName}`,
      name: cleanBase,
      size: `${Math.max(1, Math.round(buf.length / 1024))} KB`,
      mime: String(mime || 'application/octet-stream'),
    });
  });

  // ================= STARS, PREMIUM, GIFTS & COLLECTIBLES =================
  app.post('/api/stars/topup', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const me = state.users.find((u) => u.id === req.user!.id)!;
    const amount = Math.max(10, Math.min(25000, Number(req.body?.amount || 100)));
    me.starsBalance += amount;
    state.starsTransactions.unshift({
      id: `stx-${Date.now()}`,
      userId: me.id,
      type: 'topup',
      amount,
      description: `Top-up ${amount} Stars`,
      timestamp: Date.now(),
    });
    db.save();
    res.json({ starsBalance: me.starsBalance, transactions: state.starsTransactions.filter((t) => t.userId === me.id) });
  });

  app.post('/api/premium/toggle', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const me = state.users.find((u) => u.id === req.user!.id)!;
    me.isPremium = typeof req.body?.active === 'boolean' ? req.body.active : !me.isPremium;
    db.addAudit(me.id, me.firstName, 'PREMIUM_TOGGLE', `Premium set to ${me.isPremium}`);
    db.save();
    broadcastAll('user:updated', sanitizeUser(me));
    res.json({ user: sanitizeUser(me, me.id) });
  });

  app.post('/api/gifts/send', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const me = state.users.find((u) => u.id === req.user!.id)!;
    const { recipientId, giftTypeId, name, emoji, stars, comment } = req.body || {};
    const cost = Math.max(1, Number(stars || 15));
    if (me.starsBalance < cost) {
      res.status(400).json({ error: 'Not enough Stars' });
      return;
    }
    me.starsBalance -= cost;
    const gift = {
      id: `g-${Date.now()}`,
      ownerId: String(recipientId || me.id),
      fromName: `${me.firstName} ${me.lastName}`.trim(),
      giftTypeId: String(giftTypeId || 'gift-star'),
      name: String(name || 'Star Gift'),
      emoji: String(emoji || '🎁'),
      starsValue: cost,
      isCollectible: false,
      visibleOnProfile: true,
      comment: typeof comment === 'string' ? comment : undefined,
      createdAt: Date.now(),
    };
    state.gifts.unshift(gift);
    state.starsTransactions.unshift({
      id: `stx-${Date.now()}`,
      userId: me.id,
      type: 'gift_sent',
      amount: -cost,
      description: `Sent ${gift.name} gift`,
      timestamp: Date.now(),
    });
    db.save();
    res.json({ gift, starsBalance: me.starsBalance });
  });

  app.post('/api/gifts/:id/upgrade', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const me = state.users.find((u) => u.id === req.user!.id)!;
    const gift = state.gifts.find((g) => g.id === req.params.id && g.ownerId === me.id);
    if (!gift) {
      res.status(404).json({ error: 'Gift not found' });
      return;
    }
    const rarities = ['Rare', 'Epic', 'Legendary'] as const;
    const models = ['Crystal Prism', 'Obsidian Mint', 'Nebula Core', 'Golden Crown'];
    const backdrops = ['Midnight Cobalt', 'Velvet Indigo', 'Aurora Cyan', 'Solar Amber'];
    gift.isCollectible = true;
    gift.rarity = rarities[Math.floor(Math.random() * rarities.length)];
    gift.modelTrait = `${models[Math.floor(Math.random() * models.length)]} #${Math.floor(100 + Math.random() * 899)}`;
    gift.backdropTrait = backdrops[Math.floor(Math.random() * backdrops.length)];
    gift.starsValue = Math.round(gift.starsValue * 1.6);
    db.save();
    res.json({ gift });
  });

  app.post('/api/gifts/:id/list', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const gift = state.gifts.find((g) => g.id === req.params.id && g.ownerId === req.user!.id);
    if (!gift) {
      res.status(404).json({ error: 'Gift not found' });
      return;
    }
    const price = Number(req.body?.priceStars || 0);
    gift.forSalePriceStars = price > 0 ? price : undefined;
    db.save();
    res.json({ gift });
  });

  app.post('/api/gifts/:id/buy', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const buyer = state.users.find((u) => u.id === req.user!.id)!;
    const gift = state.gifts.find((g) => g.id === req.params.id && g.forSalePriceStars);
    if (!gift || !gift.forSalePriceStars) {
      res.status(404).json({ error: 'Listing not available' });
      return;
    }
    if (buyer.starsBalance < gift.forSalePriceStars) {
      res.status(400).json({ error: 'Insufficient Stars balance' });
      return;
    }
    const seller = state.users.find((u) => u.id === gift.ownerId);
    buyer.starsBalance -= gift.forSalePriceStars;
    if (seller) {
      seller.starsBalance += gift.forSalePriceStars;
    }
    gift.ownerId = buyer.id;
    gift.forSalePriceStars = undefined;
    state.starsTransactions.unshift({
      id: `stx-${Date.now()}`,
      userId: buyer.id,
      type: 'market_buy',
      amount: -gift.starsValue,
      description: `Bought Collectible ${gift.name}`,
      timestamp: Date.now(),
    });
    db.save();
    res.json({ gift, starsBalance: buyer.starsBalance });
  });

  // ================= STORIES =================
  app.post('/api/stories', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const me = req.user!;
    const story = {
      id: `st-${Date.now()}`,
      authorId: me.id,
      authorName: me.firstName,
      initials: `${me.firstName[0] || ''}${me.lastName[0] || ''}`.toUpperCase() || 'U',
      avatarColor: me.avatarColor,
      caption: String(req.body?.caption || '').slice(0, 220),
      bgGradient: String(req.body?.bgGradient || 'linear-gradient(160deg, #1b2838 0%, #2b5278 65%, #3390ec 100%)'),
      emoji: String(req.body?.emoji || '🔥'),
      musicTitle: typeof req.body?.musicTitle === 'string' ? req.body.musicTitle : undefined,
      linkUrl: typeof req.body?.linkUrl === 'string' ? req.body.linkUrl : undefined,
      locationLabel: typeof req.body?.locationLabel === 'string' ? req.body.locationLabel : undefined,
      audience: (req.body?.audience || 'everyone') as 'everyone' | 'contacts' | 'close_friends',
      viewerIds: [],
      likedByIds: [],
      starsReceived: 0,
      createdAt: Date.now(),
    };
    state.stories.unshift(story);
    db.save();
    broadcastAll('story:created', story);
    res.json({ story });
  });

  app.post('/api/stories/:id/react', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const story = state.stories.find((s) => s.id === req.params.id);
    if (!story) {
      res.status(404).json({ error: 'Story not found' });
      return;
    }
    const uid = req.user!.id;
    if (req.body?.view && !story.viewerIds.includes(uid)) {
      story.viewerIds.push(uid);
    }
    if (req.body?.like) {
      if (story.likedByIds.includes(uid)) {
        story.likedByIds = story.likedByIds.filter((id) => id !== uid);
      } else {
        story.likedByIds.push(uid);
      }
    }
    if (req.body?.star) {
      const me = state.users.find((u) => u.id === uid)!;
      if (me.starsBalance >= 5) {
        me.starsBalance -= 5;
        story.starsReceived += 5;
      }
    }
    db.save();
    res.json({ story });
  });

  // ================= BOTS & MINI APPS =================
  app.post('/api/bots', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const me = req.user!;
    const name = String(req.body?.name || '').trim();
    const username = String(req.body?.username || '').trim().replace(/^@/, '');
    if (!name || !username) {
      res.status(400).json({ error: 'Bot name and username required' });
      return;
    }
    const botId = `bot-${Date.now()}`;
    const token = `${Math.floor(1000000 + Math.random() * 9000000)}:AAH_${crypto.randomBytes(12).toString('hex')}`;
    const newBot = {
      id: botId,
      ownerId: me.id,
      name,
      username,
      token,
      description: String(req.body?.description || 'Custom نکسو Bot'),
      avatarColor: '#4fa8e8',
      commands: Array.isArray(req.body?.commands) && req.body.commands.length > 0
        ? req.body.commands
        : [{ command: '/start', description: 'Start bot', reply: `Hello from ${name}!` }],
      inlineButtons: Array.isArray(req.body?.inlineButtons) ? req.body.inlineButtons : [],
      autoReplyEnabled: true,
      miniAppTitle: typeof req.body?.miniAppTitle === 'string' ? req.body.miniAppTitle : undefined,
      active: true,
      createdAt: Date.now(),
    };
    state.bots.unshift(newBot);
    state.threads.unshift({
      id: botId,
      kind: 'bot',
      title: name,
      username,
      bio: newBot.description,
      avatarColor: '#4fa8e8',
      initials: name.slice(0, 2).toUpperCase(),
      participantIds: [me.id],
      ownerId: me.id,
      verified: true,
      pinnedMessageIds: [],
      createdAt: Date.now(),
    });
    db.addAudit(me.id, me.firstName, 'BOT_CREATED', `Created @${username}`);
    db.save();
    res.json({ bot: newBot });
  });

  // ================= PROXIES & SAFE LINK PREVIEW =================
  app.post('/api/proxies', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const { type, host, port, secret } = req.body || {};
    if (!host || !port) {
      res.status(400).json({ error: 'Host and port required' });
      return;
    }
    const px = {
      id: `px-${Date.now()}`,
      type: (type === 'SOCKS5' ? 'SOCKS5' : 'MTProto') as 'MTProto' | 'SOCKS5',
      host: String(host),
      port: Number(port),
      secret: secret ? String(secret) : undefined,
      pingMs: Math.floor(25 + Math.random() * 80),
      active: true,
    };
    state.proxies.forEach((p) => (p.active = false));
    state.proxies.unshift(px);
    db.save();
    res.json({
      proxies: state.proxies.map((proxy) => ({ ...proxy, secret: undefined })),
    });
  });

  app.post('/api/proxies/:id/activate', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    state.proxies.forEach((p) => {
      p.active = p.id === req.params.id;
      if (p.active) p.pingMs = Math.floor(22 + Math.random() * 55);
    });
    db.save();
    res.json({
      proxies: state.proxies.map((proxy) => ({ ...proxy, secret: undefined })),
    });
  });

  app.post('/api/link-preview', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const rawUrl = String(req.body?.url || '');
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        res.status(400).json({ error: 'Only HTTP/HTTPS URLs supported' });
        return;
      }
      if (isBlockedPrivateHost(parsed.hostname)) {
        res.status(403).json({ error: 'Private or loopback addresses are blocked' });
        return;
      }
      res.json({
        url: parsed.toString(),
        hostname: parsed.hostname,
        title: `${parsed.hostname} — Instant View`,
        summary: `Sanitized Instant View reader preview for ${parsed.hostname}${parsed.pathname}. External scripts and trackers stripped for safe mobile reading.`,
      });
    } catch {
      res.status(400).json({ error: 'Invalid URL' });
    }
  });

  // ================= REPORTS & MASTER ADMIN PANEL =================
  app.post('/api/reports', requireAuth, (req: AuthedRequest, res) => {
    const state = db.get();
    const me = req.user!;
    const report = {
      id: `rep-${Date.now()}`,
      reporterId: me.id,
      reporterName: `${me.firstName} ${me.lastName}`.trim(),
      targetType: (req.body?.targetType || 'message') as 'user' | 'message' | 'group' | 'channel',
      targetId: String(req.body?.targetId || ''),
      targetTitle: String(req.body?.targetTitle || 'Content'),
      reason: String(req.body?.reason || 'Spam or abuse'),
      status: 'open' as const,
      createdAt: Date.now(),
    };
    state.reports.unshift(report);
    db.addAudit(me.id, me.firstName, 'REPORT_FILED', `Reported ${report.targetType}: ${report.targetTitle}`);
    db.save();
    res.json({ report });
  });

  app.post('/api/admin/action', requireAuth, (req: AuthedRequest, res) => {
    if (req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Admin permission required' });
      return;
    }
    const state = db.get();
    const { action, targetId, status } = req.body || {};
    if (action === 'resolveReport') {
      const rep = state.reports.find((r) => r.id === targetId);
      if (rep) rep.status = status === 'dismissed' ? 'dismissed' : 'resolved';
      db.addAudit(req.user!.id, req.user!.firstName, 'REPORT_MODERATED', `${rep?.status} report ${targetId}`);
    } else if (action === 'toggleVerify') {
      const u = state.users.find((x) => x.id === targetId);
      if (u) u.verified = !u.verified;
      const th = state.threads.find((t) => t.id === targetId);
      if (th) th.verified = !th.verified;
      db.addAudit(req.user!.id, req.user!.firstName, 'VERIFY_TOGGLED', `Toggled verification on ${targetId}`);
    } else if (action === 'grantStars') {
      const u = state.users.find((x) => x.id === targetId);
      if (u) {
        u.starsBalance += 500;
        db.addAudit(req.user!.id, req.user!.firstName, 'GRANT_STARS', `Granted 500 ⭐ to ${u.username}`);
      }
    }
    db.save();
    res.json({
      reports: state.reports,
      users: state.users.map((u) => sanitizeUser(u, req.user!.id)),
      threads: state.threads,
      auditLogs: state.auditLogs,
    });
  });

  app.post('/api/reset-demo', requireAuth, (_req, res) => {
    const fresh = db.reset();
    res.json({ ok: true, appName: fresh.appName });
  });

  // Scheduled message publisher & Secret Chat self-destruct sweeper
  setInterval(() => {
    const state = db.get();
    const now = Date.now();
    let changed = false;

    for (const m of state.messages) {
      if (m.scheduledFor && m.scheduledFor <= now) {
        delete m.scheduledFor;
        m.createdAt = now;
        m.timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const thread = state.threads.find((t) => t.id === m.chatId);
        if (thread) broadcastToUsers(thread.participantIds, 'message:created', m);
        changed = true;
      }
    }

    const expired = state.messages.filter((m) => m.expiresAt && m.expiresAt <= now);
    if (expired.length > 0) {
      const expSet = new Set(expired.map((e) => e.id));
      state.messages = state.messages.filter((m) => !expSet.has(m.id));
      for (const e of expired) {
        const thread = state.threads.find((t) => t.id === e.chatId);
        if (thread) broadcastToUsers(thread.participantIds, 'message:deleted', { id: e.id, chatId: e.chatId });
      }
      changed = true;
    }

    if (changed) db.save();
  }, 4000);

  // Vite dev middleware or static dist serving
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`نکسو server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start نکسو server:', err);
  process.exit(1);
});
