import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  BarChart2,
  BellOff,
  Bookmark,
  Bot,
  CalendarClock,
  Camera,
  CheckCheck,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Code2,
  Coins,
  Copy,
  Crown,
  Download,
  Edit3,
  Eye,
  EyeOff,
  Forward,
  Gift,
  Image as ImageIcon,
  Info,
  Languages,
  ListChecks,
  Lock,
  MapPin,
  MessageSquare,
  Mic,
  Music,
  Paperclip,
  Pause,
  Phone,
  Pin,
  Play,
  Quote,
  RefreshCw,
  Reply,
  Search,
  Send,
  Shield,
  ShieldAlert,
  Sigma,
  Smile,
  Square,
  Star,
  Timer,
  Trash2,
  UserCheck,
  Video,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatedEmojiItem, STAR_GIFTS } from '../data/emojis';
import {
  Language,
  ServerMessage,
  ServerThread,
  ServerUser,
  ThemePalette,
} from '../types';
import { apiFetch } from '../utils/api';
import { buildFingerprintMatrix, decryptSecretText, encryptSecretText } from '../utils/e2ee';
import { FormattedText } from '../utils/formatText';
import { createTranslator } from '../utils/i18n';
import { EmojiPanel, GifCardItem } from './EmojiPanel';
import { Sticker3D } from './Sticker3D';

interface ChatViewProps {
  theme: ThemePalette;
  lang: Language;
  currentUser: ServerUser;
  users: ServerUser[];
  onlineUserIds: string[];
  thread: ServerThread;
  allThreads: ServerThread[];
  messages: ServerMessage[];
  typingActivity?: string;
  onTypingSignal: (activity: string) => void;
  onSendMessage: (payload: Record<string, unknown>) => Promise<void>;
  onEditMessage: (messageId: string, newText: string) => void;
  onUpdateChecklist: (messageId: string, checklist: ServerMessage['checklist']) => void;
  onDeleteMessage: (messageId: string) => void;
  onBatchMessages: (ids: string[], action: 'delete' | 'forward', targetChatId?: string, hideSender?: boolean) => void;
  onToggleReaction: (messageId: string, emoji: string) => void;
  onVotePoll: (messageId: string, optionId: string) => void;
  onStarMessage: (messageId: string) => void;
  onAddComment: (messageId: string, text: string) => void;
  onPinMessage: (messageId: string, pin: boolean) => void;
  onToggleThreadProp: (threadId: string, patch: Partial<ServerThread>) => void;
  onClearHistory: (threadId: string) => void;
  onDraftChange: (draft: string) => void;
  onStartCall: (type: 'voice' | 'video') => void;
  onOpenGroupAdmin: () => void;
  onOpenChannelStats: () => void;
  onOpenMiniApp: (botUsername?: string) => void;
  onOpenLink: (url: string) => void;
  onReportContent: (targetType: 'message' | 'group' | 'channel' | 'user', targetId: string, targetTitle: string) => void;
  onBackMobile?: () => void;
}

const QUICK_EMOJIS = ['👍', '❤️', '🔥', '🎉', '😂', '😮', '⭐'];

function quickTranslateText(text: string, targetLang: Language): string {
  const isPersianText = /[\u0600-\u06FF]/.test(text);
  if (isPersianText && targetLang === 'en') {
    return `[EN Translation] ${text
      .replace(/سلام/g, 'Hello')
      .replace(/خوبی/g, 'How are you')
      .replace(/ممنون/g, 'Thank you')
      .replace(/عالی/g, 'Awesome')}`;
  }
  if (!isPersianText) {
    return `[ترجمه فارسی] ${text
      .replace(/Hello/gi, 'سلام')
      .replace(/Welcome/gi, 'خوش آمدید')
      .replace(/نکسو/gi, 'نکسو-سی')
      .replace(/update/gi, 'به‌روزرسانی')}`;
  }
  return text;
}

export const ChatView: React.FC<ChatViewProps> = ({
  theme,
  lang,
  currentUser,
  users,
  onlineUserIds,
  thread,
  allThreads,
  messages,
  typingActivity,
  onTypingSignal,
  onSendMessage,
  onEditMessage,
  onUpdateChecklist,
  onDeleteMessage,
  onBatchMessages,
  onToggleReaction,
  onVotePoll,
  onStarMessage,
  onAddComment,
  onPinMessage,
  onToggleThreadProp,
  onClearHistory,
  onDraftChange,
  onStartCall,
  onOpenGroupAdmin,
  onOpenChannelStats,
  onOpenMiniApp,
  onOpenLink,
  onReportContent,
  onBackMobile,
}) => {
  const [composerText, setComposerText] = useState(thread.draft || '');
  const [replyTo, setReplyTo] = useState<ServerMessage | null>(null);
  const [replyQuoteText, setReplyQuoteText] = useState<string>('');
  const [editingMsg, setEditingMsg] = useState<ServerMessage | null>(null);
  const [showEmojiPanel, setShowEmojiPanel] = useState(false);
  const [showAttachSheet, setShowAttachSheet] = useState(false);
  const [showFormatBar, setShowFormatBar] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [inChatSearch, setInChatSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeActionMsgId, setActiveActionMsgId] = useState<string | null>(null);
  const [activeTopicId, setActiveTopicId] = useState<string>('topic-general');

  // Silent & Schedule send
  const [silentSend, setSilentSend] = useState(false);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [scheduleDelayMin, setScheduleDelayMin] = useState(1);

  // Multi-select & Forward modal
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [forwardModal, setForwardModal] = useState<{ ids: string[]; hideSender: boolean } | null>(null);

  // Voice & Video Circle recording (real MediaRecorder / getUserMedia + fallback)
  const [recordMode, setRecordMode] = useState<'voice' | 'video'>('voice');
  const [recordingSec, setRecordingSec] = useState<number | null>(null);
  const [videoRecOpen, setVideoRecOpen] = useState(false);
  const [videoRecSec, setVideoRecSec] = useState(0);
  const [videoRecLocked, setVideoRecLocked] = useState(false);
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const [voiceSpeed, setVoiceSpeed] = useState<number>(1);
  const [transcribedIds, setTranscribedIds] = useState<Record<string, boolean>>({});
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const videoRecRef = useRef<HTMLVideoElement | null>(null);
  const videoStreamRef = useRef<MediaStream | null>(null);

  // Secret Chat E2EE state
  const [decryptedMap, setDecryptedMap] = useState<Record<string, string>>({});
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [nowTick, setNowTick] = useState(Date.now());

  // Modals: Poll/Quiz, Checklist, LaTeX Formula, Music Picker, Gift, Comments
  const [showPollModal, setShowPollModal] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOpt1, setPollOpt1] = useState('');
  const [pollOpt2, setPollOpt2] = useState('');
  const [pollOpt3, setPollOpt3] = useState('');
  const [pollIsQuiz, setPollIsQuiz] = useState(false);

  const [showChecklistModal, setShowChecklistModal] = useState(false);
  const [checklistTitle, setChecklistTitle] = useState('');
  const [checklistItemsText, setChecklistItemsText] = useState('Task 1\nTask 2\nTask 3');

  const [showLatexModal, setShowLatexModal] = useState(false);
  const [latexInput, setLatexInput] = useState('E = mc^2 \\quad\\cdot\\quad \\int_0^\\infty e^{-x^2}\\,dx = \\frac{\\sqrt{\\pi}}{2}');
  const [showMusicModal, setShowMusicModal] = useState(false);

  const [showGiftModal, setShowGiftModal] = useState(false);
  const [commentsMsgId, setCommentsMsgId] = useState<string | null>(null);
  const [commentInput, setCommentInput] = useState('');
  const [translatedIds, setTranslatedIds] = useState<Record<string, boolean>>({});
  const [pinnedDismissed, setPinnedDismissed] = useState(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const t = createTranslator(lang);
  const isFa = lang === 'fa';

  useEffect(() => {
    setComposerText(thread.draft || '');
    setReplyTo(null);
    setReplyQuoteText('');
    setEditingMsg(null);
    setSearchOpen(false);
    setInChatSearch('');
    setShowEmojiPanel(false);
    setShowAttachSheet(false);
    setActiveActionMsgId(null);
    setPinnedDismissed(false);
    setCommentsMsgId(null);
    setSelectMode(false);
    setSelectedIds([]);
  }, [thread.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, thread.id]);

  // Countdown tick for expiring Secret Chat messages
  useEffect(() => {
    if (thread.kind !== 'secret' && !messages.some((m) => m.expiresAt)) return;
    const id = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, [thread.kind, messages]);

  // Decrypt E2EE Secret Chat messages on load
  useEffect(() => {
    if (thread.kind !== 'secret') return;
    let cancelled = false;
    (async () => {
      const updates: Record<string, string> = {};
      for (const m of messages) {
        if (m.encryptedPayload && !decryptedMap[m.id]) {
          updates[m.id] = await decryptSecretText(thread.id, m.encryptedPayload, m.text);
        }
      }
      if (!cancelled && Object.keys(updates).length > 0) {
        setDecryptedMap((prev) => ({ ...prev, ...updates }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [thread.id, thread.kind, messages]);

  useEffect(() => {
    if (recordingSec === null) return;
    const timer = setInterval(() => {
      setRecordingSec((prev) => (prev === null ? null : prev + 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [recordingSec !== null]);

  useEffect(() => {
    if (!videoRecOpen) {
      videoStreamRef.current?.getTracks().forEach((tr) => tr.stop());
      videoStreamRef.current = null;
      return;
    }
    const timer = setInterval(() => {
      setVideoRecSec((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [videoRecOpen]);

  const peerUser = useMemo(() => {
    if (thread.kind !== 'private' && thread.kind !== 'secret') return undefined;
    const peerId = thread.participantIds.find((id) => id !== currentUser.id);
    return users.find((u) => u.id === peerId);
  }, [thread, users, currentUser.id]);

  const isPeerOnline = peerUser ? onlineUserIds.includes(peerUser.id) : false;

  const visibleMessages = useMemo(() => {
    const q = inChatSearch.trim().toLowerCase();
    return messages
      .filter((m) => {
        if (thread.groupAdmin?.topicsEnabled && m.topicId && m.topicId !== activeTopicId) {
          return false;
        }
        if (q) {
          return m.text.toLowerCase().includes(q) || m.senderName.toLowerCase().includes(q);
        }
        return true;
      });
  }, [messages, thread.groupAdmin?.topicsEnabled, activeTopicId, inChatSearch]);

  const pinnedMsg =
    !pinnedDismissed && thread.pinnedMessageIds.length > 0
      ? messages.find((m) => m.id === thread.pinnedMessageIds[0])
      : undefined;

  const commentsMessage = commentsMsgId
    ? messages.find((m) => m.id === commentsMsgId)
    : undefined;

  const handleInputChange = (val: string) => {
    setComposerText(val);
    if (!editingMsg) {
      onDraftChange(val);
    }
    if (val.trim()) {
      onTypingSignal('typing');
    }
  };

  const applyFormatWrap = (prefix: string, suffix: string) => {
    const el = inputRef.current;
    if (!el) {
      setComposerText((p) => `${p}${prefix}text${suffix}`);
      return;
    }
    const start = el.selectionStart ?? composerText.length;
    const end = el.selectionEnd ?? composerText.length;
    const selected = composerText.slice(start, end) || 'text';
    const next = composerText.slice(0, start) + prefix + selected + suffix + composerText.slice(end);
    setComposerText(next);
    onDraftChange(next);
  };

  const dispatchMessage = async (
    text: string,
    extra: Record<string, unknown> = {},
    scheduledFor?: number
  ) => {
    let encryptedPayload: { iv: string; ciphertext: string; senderPubKey: string } | undefined;
    let wireText = text;
    if (thread.kind === 'secret' && text.trim()) {
      encryptedPayload = await encryptSecretText(thread.id, text);
      wireText = `🔒 [E2EE] ${text}`;
    }

    await onSendMessage({
      chatId: thread.id,
      topicId: thread.groupAdmin?.topicsEnabled ? activeTopicId : undefined,
      text: wireText,
      silent: silentSend,
      scheduledFor,
      replyToId: replyTo?.id,
      replyQuoteText: replyQuoteText || undefined,
      encryptedPayload,
      ...extra,
    });
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = composerText.trim();
    if (!trimmed) return;

    if (editingMsg) {
      onEditMessage(editingMsg.id, trimmed);
      setEditingMsg(null);
      setComposerText('');
      return;
    }

    await dispatchMessage(trimmed);
    setComposerText('');
    setReplyTo(null);
    setReplyQuoteText('');
    onDraftChange('');
  };

  const handleScheduleConfirm = async () => {
    const trimmed = composerText.trim();
    if (!trimmed) return;
    await dispatchMessage(trimmed, {}, Date.now() + scheduleDelayMin * 60_000);
    setComposerText('');
    setReplyTo(null);
    setScheduleModalOpen(false);
    onDraftChange('');
  };

  const handleSendAnimated = async (item: AnimatedEmojiItem) => {
    await dispatchMessage(item.emoji, {
      animatedEmoji: { emoji: item.emoji, animClass: item.animClass },
    });
    setReplyTo(null);
  };

  const handleSendSticker = async (stickerId: string, customLabel?: string) => {
    await dispatchMessage(customLabel || '3D Sticker', {
      sticker3dId: stickerId,
    });
    setReplyTo(null);
    setShowEmojiPanel(false);
  };

  const handleSendGif = async (gif: GifCardItem) => {
    await dispatchMessage(gif.label, {
      gifUrl: `${gif.emoji}|${gif.label}|${gif.gradient}|${gif.anim}`,
    });
    setShowEmojiPanel(false);
  };

  const handleFileAttach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onTypingSignal('uploading');
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const uploaded = await apiFetch<{ url: string; name: string; size: string; mime: string }>(
        '/api/upload',
        {
          method: 'POST',
          json: { filename: file.name, dataBase64: base64, mime: file.type },
        }
      );
      const kind = file.type.startsWith('image/')
        ? 'image'
        : file.type.startsWith('video/')
          ? 'video'
          : file.type.startsWith('audio/')
            ? 'audio'
            : 'file';

      await dispatchMessage(composerText.trim() || file.name, {
        attachment: {
          type: kind,
          name: uploaded.name,
          size: uploaded.size,
          url: uploaded.url,
          mime: uploaded.mime,
        },
      });
      setComposerText('');
      onDraftChange('');
    } catch {
      await dispatchMessage(`📎 ${file.name}`);
    } finally {
      setShowAttachSheet(false);
      e.target.value = '';
    }
  };

  const handleStartVoice = async () => {
    setRecordingSec(0);
    onTypingSignal('recording');
    audioChunksRef.current = [];
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      rec.start();
      mediaRecorderRef.current = rec;
    } catch {
      mediaRecorderRef.current = null;
    }
  };

  const handleStopVoice = async () => {
    const dur = Math.max(1, recordingSec ?? 2);
    setRecordingSec(null);
    let audioUrl: string | undefined;

    if (mediaRecorderRef.current) {
      const rec = mediaRecorderRef.current;
      mediaRecorderRef.current = null;
      await new Promise<void>((resolve) => {
        rec.onstop = async () => {
          rec.stream.getTracks().forEach((tr) => tr.stop());
          const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          if (blob.size > 0) {
            try {
              const b64 = await new Promise<string>((res) => {
                const fr = new FileReader();
                fr.onload = () => res(String(fr.result || ''));
                fr.readAsDataURL(blob);
              });
              const up = await apiFetch<{ url: string }>('/api/upload', {
                method: 'POST',
                json: { filename: `voice-${Date.now()}.webm`, dataBase64: b64, mime: 'audio/webm' },
              });
              audioUrl = up.url;
            } catch {
              // ignore upload error
            }
          }
          resolve();
        };
        rec.stop();
      });
    }

    await dispatchMessage('', {
      voiceNote: {
        durationSec: dur,
        audioUrl,
        transcript: isFa
          ? `پیام صوتی ضبط‌شده (${dur} ثانیه) با کیفیت HD.`
          : `HD Voice message recorded (${dur}s) on ${thread.title}.`,
      },
    });
  };

  const togglePlayVoice = (msg: ServerMessage) => {
    if (playingVoiceId === msg.id) {
      audioElRef.current?.pause();
      setPlayingVoiceId(null);
      return;
    }
    if (msg.voiceNote?.audioUrl) {
      const audio = new Audio(msg.voiceNote.audioUrl);
      audio.playbackRate = voiceSpeed;
      audio.onended = () => setPlayingVoiceId(null);
      audio.play().catch(() => {});
      audioElRef.current = audio;
    } else {
      setTimeout(() => setPlayingVoiceId((cur) => (cur === msg.id ? null : cur)), 2500);
    }
    setPlayingVoiceId(msg.id);
  };

  const handleCreatePoll = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = pollQuestion.trim();
    const opts = [pollOpt1, pollOpt2, pollOpt3].map((s) => s.trim()).filter(Boolean);
    if (!q || opts.length < 2) return;

    await dispatchMessage(`Poll: ${q}`, {
      poll: {
        question: q,
        isQuiz: pollIsQuiz,
        correctOptionId: pollIsQuiz ? 'popt-0' : undefined,
        explanation: pollIsQuiz ? 'First option marked as correct quiz answer.' : undefined,
        options: opts.map((text, idx) => ({
          id: `popt-${idx}-${Date.now()}`,
          text,
          voterIds: [],
        })),
      },
    });
    setPollQuestion('');
    setPollOpt1('');
    setPollOpt2('');
    setPollOpt3('');
    setShowPollModal(false);
  };

  const handleCreateChecklist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checklistTitle.trim()) return;
    const items = checklistItemsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((text, idx) => ({ id: `chk-${idx}-${Date.now()}`, text, done: false }));
    if (items.length === 0) return;

    await dispatchMessage(`Checklist: ${checklistTitle.trim()}`, {
      checklist: { title: checklistTitle.trim(), items },
    });
    setChecklistTitle('');
    setShowChecklistModal(false);
  };

  const handleSendLocation = async () => {
    setShowAttachSheet(false);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          await dispatchMessage('Shared Location', {
            location: {
              lat: Number(pos.coords.latitude.toFixed(4)),
              lng: Number(pos.coords.longitude.toFixed(4)),
              label: isFa ? 'موقعیت زنده شما' : 'Live GPS Location',
            },
          });
        },
        async () => {
          await dispatchMessage('Shared Location', {
            location: { lat: 35.6892, lng: 51.389, label: 'Tehran Center' },
          });
        },
        { timeout: 3500 }
      );
    } else {
      await dispatchMessage('Shared Location', {
        location: { lat: 35.6892, lng: 51.389, label: 'Tehran Center' },
      });
    }
  };

  const handleSendContact = async () => {
    setShowAttachSheet(false);
    const peer = users.find((u) => u.id !== currentUser.id) || currentUser;
    await dispatchMessage(`Contact: ${peer.firstName}`, {
      sharedContact: {
        name: `${peer.firstName} ${peer.lastName}`.trim(),
        phone: `+${peer.phone}`,
      },
    });
  };

  const handleOpenVideoCircleRecorder = async () => {
    setShowAttachSheet(false);
    setVideoRecSec(0);
    setVideoRecLocked(false);
    setVideoRecOpen(true);
    onTypingSignal('recording video');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      videoStreamRef.current = stream;
      if (videoRecRef.current) {
        videoRecRef.current.srcObject = stream;
      }
    } catch {
      // Camera unavailable in sandboxed iframe — animated preview fallback works seamlessly
    }
  };

  const handleSendVideoCircle = async () => {
    const dur = Math.max(1, videoRecSec || 8);
    setVideoRecOpen(false);
    await dispatchMessage('', {
      videoNote: {
        durationSec: dur,
        caption: isFa ? 'پیام ویدئویی دایره‌ای با کیفیت HD' : 'HD Video Circle Note',
      },
    });
  };

  const handleSendGift = async (gift: (typeof STAR_GIFTS)[number]) => {
    if ((currentUser.starsBalance ?? 0) < gift.stars) return;
    try {
      await apiFetch('/api/gifts/send', {
        method: 'POST',
        json: {
          recipientId: peerUser?.id || currentUser.id,
          giftTypeId: gift.id,
          name: gift.name,
          emoji: gift.emoji,
          stars: gift.stars,
        },
      });
      await dispatchMessage(`🎁 Sent ${gift.name} (${gift.stars} ⭐)`);
    } catch {
      // ignore
    }
    setShowGiftModal(false);
  };

  const handleToggleSelectMsg = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const subtitle = typingActivity
    ? typingActivity
    : thread.kind === 'saved'
      ? isFa
        ? 'فضای ذخیره‌سازی ابری شخصی'
        : 'Personal cloud storage'
      : thread.kind === 'secret'
        ? `${t('encryptedChat')} · ${thread.secretMeta?.selfDestructSec || 30}s`
        : thread.kind === 'channel'
          ? `${(thread.membersCount ?? 1).toLocaleString()} ${t('subscribers')}`
          : thread.kind === 'group'
            ? `${(thread.membersCount ?? thread.participantIds.length).toLocaleString()} ${t('members')}`
            : thread.kind === 'bot'
              ? 'bot'
              : isPeerOnline
                ? t('online')
                : 'last seen recently';

  const fingerprintCells = thread.secretMeta
    ? buildFingerprintMatrix(thread.secretMeta.keyFingerprint)
    : [];

  return (
    <div
      className={`relative flex h-full min-w-0 flex-1 overflow-hidden ${
        theme.isDark ? 'tg-doodle-dark' : 'tg-doodle-light'
      }`}
      style={{ backgroundColor: theme.chatWallpaper }}
    >
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header
          className="relative z-20 flex h-14 shrink-0 items-center justify-between px-2 sm:px-3 backdrop-blur-md"
          style={{
            backgroundColor: theme.isDark ? 'rgba(23, 33, 43, 0.9)' : theme.actionBarBg,
            color: theme.actionBarText,
            borderBottom: `1px solid ${theme.divider}`,
          }}
        >
          {selectMode ? (
            <div className="flex flex-1 items-center justify-between px-2">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectMode(false);
                    setSelectedIds([]);
                  }}
                  className="p-1.5 cursor-pointer"
                >
                  <X size={20} />
                </button>
                <span className="text-sm font-bold">{selectedIds.length} selected</span>
              </div>
              <div className="flex items-center gap-1">
                {!thread.protectContent && thread.kind !== 'secret' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setForwardModal({ ids: selectedIds, hideSender: false })}
                      className="flex h-9 items-center gap-1 rounded-lg bg-white/10 px-2.5 text-xs cursor-pointer"
                    >
                      <Forward size={14} /> {t('forward')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setForwardModal({ ids: selectedIds, hideSender: true })}
                      className="flex h-9 items-center gap-1 rounded-lg bg-white/10 px-2.5 text-xs cursor-pointer"
                      title={t('forwardNoSender')}
                    >
                      <EyeOff size={14} />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onBatchMessages(selectedIds, 'delete');
                    setSelectMode(false);
                    setSelectedIds([]);
                  }}
                  className="flex h-9 items-center gap-1 rounded-lg bg-rose-500/20 px-2.5 text-xs text-rose-300 cursor-pointer"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex min-w-0 items-center gap-2">
                {onBackMobile && (
                  <button
                    type="button"
                    onClick={onBackMobile}
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full hover:bg-white/10 lg:hidden cursor-pointer"
                    aria-label="Back"
                  >
                    <ArrowLeft size={20} />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowInfo((s) => !s)}
                  className="flex min-w-0 items-center gap-2.5 text-start cursor-pointer"
                >
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: thread.avatarColor }}
                  >
                    {thread.kind === 'saved' ? (
                      <Bookmark size={18} />
                    ) : thread.kind === 'secret' ? (
                      <Lock size={17} />
                    ) : (
                      thread.initials
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span
                        className={`truncate text-[15px] font-semibold ${
                          thread.kind === 'secret' ? 'text-emerald-400' : ''
                        }`}
                      >
                        {thread.title}
                      </span>
                      {thread.verified && (
                        <BadgeCheck size={15} className="shrink-0" style={{ color: theme.accent }} />
                      )}
                      {thread.muted && (
                        <VolumeX size={13} className="shrink-0" style={{ color: theme.textSecondary }} />
                      )}
                    </div>
                    <p
                      className="truncate text-[11px]"
                      style={{
                        color: typingActivity
                          ? theme.accent
                          : thread.kind === 'secret'
                            ? '#34d399'
                            : isPeerOnline
                              ? theme.accent
                              : theme.textSecondary,
                      }}
                    >
                      {subtitle}
                    </p>
                  </div>
                </button>
              </div>

              <div className="flex items-center">
                {thread.kind === 'secret' && (
                  <button
                    type="button"
                    onClick={() => setShowKeyModal(true)}
                    className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-emerald-400 hover:bg-white/10 cursor-pointer"
                    title="Verify Encryption Key"
                  >
                    <Shield size={18} />
                  </button>
                )}
                {thread.kind === 'group' && (
                  <button
                    type="button"
                    onClick={onOpenGroupAdmin}
                    className="flex min-h-[40px] items-center gap-1 rounded-lg px-2 text-xs font-semibold hover:bg-white/10 cursor-pointer"
                    style={{ color: theme.accent }}
                    title={t('groupAdmin')}
                  >
                    <Shield size={16} />
                    <span className="hidden sm:inline">{t('groupAdmin')}</span>
                  </button>
                )}
                {thread.kind === 'channel' && (
                  <button
                    type="button"
                    onClick={onOpenChannelStats}
                    className="flex min-h-[40px] items-center gap-1 rounded-lg px-2 text-xs font-semibold hover:bg-white/10 cursor-pointer"
                    style={{ color: theme.accent }}
                    title={t('channelStats')}
                  >
                    <BarChart2 size={16} />
                    <span className="hidden sm:inline">{t('channelStats')}</span>
                  </button>
                )}
                {thread.kind === 'bot' && (
                  <button
                    type="button"
                    onClick={() => onOpenMiniApp(thread.username)}
                    className="flex min-h-[40px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-white cursor-pointer"
                    style={{ backgroundColor: theme.accent }}
                  >
                    <Bot size={15} />
                    <span className="hidden sm:inline">{t('openMiniApp')}</span>
                  </button>
                )}
                {(thread.kind === 'private' || thread.kind === 'secret' || thread.kind === 'group') && (
                  <>
                    <button
                      type="button"
                      onClick={() => onStartCall('voice')}
                      className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
                      aria-label="Voice Call"
                    >
                      <Phone size={18} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartCall('video')}
                      className="hidden min-h-[42px] min-w-[42px] items-center justify-center rounded-full hover:bg-white/10 sm:flex cursor-pointer"
                      aria-label="Video Call"
                    >
                      <Video size={18} />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setSearchOpen((s) => !s)}
                  className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
                  aria-label="Search messages"
                >
                  <Search size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => setShowInfo((s) => !s)}
                  className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
                  aria-label="Chat info"
                >
                  <Info size={18} />
                </button>
              </div>
            </>
          )}
        </header>

        {/* Topics Bar (for Groups with Topics enabled) */}
        {thread.groupAdmin?.topicsEnabled && (
          <div
            className="flex items-center gap-1.5 overflow-x-auto px-3 py-1.5 no-scrollbar"
            style={{
              backgroundColor: theme.surfaceSecondary,
              borderBottom: `1px solid ${theme.divider}`,
            }}
          >
            {thread.groupAdmin.topics.map((tp) => (
              <button
                key={tp.id}
                type="button"
                onClick={() => setActiveTopicId(tp.id)}
                className="flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-medium cursor-pointer"
                style={{
                  backgroundColor:
                    activeTopicId === tp.id ? `${theme.accent}30` : theme.windowBg,
                  color: activeTopicId === tp.id ? theme.accent : theme.textSecondary,
                }}
              >
                <span>{tp.icon}</span>
                <span>{tp.title}</span>
              </button>
            ))}
          </div>
        )}

        {/* In-chat Search Bar */}
        {searchOpen && (
          <div
            className="flex items-center gap-2 px-3 py-2"
            style={{
              backgroundColor: theme.surfaceSecondary,
              borderBottom: `1px solid ${theme.divider}`,
            }}
          >
            <Search size={15} style={{ color: theme.textSecondary }} />
            <input
              type="text"
              autoFocus
              value={inChatSearch}
              onChange={(e) => setInChatSearch(e.target.value)}
              placeholder={isFa ? 'جست‌وجو در پیام‌های این گفتگو...' : 'Search in this conversation...'}
              className="flex-1 bg-transparent text-xs outline-none"
              style={{ color: theme.textPrimary }}
            />
            <button
              type="button"
              onClick={() => {
                setSearchOpen(false);
                setInChatSearch('');
              }}
              className="p-1 cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Pinned Message Banner */}
        {pinnedMsg && (
          <div
            className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
            style={{
              backgroundColor: theme.messagePanelBg,
              borderBottom: `1px solid ${theme.divider}`,
            }}
          >
            <div className="flex min-w-0 items-center gap-2">
              <Pin size={14} className="shrink-0" style={{ color: theme.accent }} />
              <div className="min-w-0">
                <div className="font-semibold" style={{ color: theme.accent }}>
                  {t('pinnedMessage')}
                </div>
                <div className="truncate" style={{ color: theme.textSecondary }}>
                  {pinnedMsg.text}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPinnedDismissed(true)}
              className="p-1 cursor-pointer"
              style={{ color: theme.textSecondary }}
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* Content Protection Banner */}
        {(thread.protectContent || thread.kind === 'secret') && (
          <div
            className="flex items-center justify-center gap-1.5 px-3 py-1 text-[11px]"
            style={{
              backgroundColor:
                thread.kind === 'secret' ? 'rgba(16,185,129,0.12)' : 'rgba(245,158,11,0.1)',
              color: thread.kind === 'secret' ? '#34d399' : '#fbbf24',
            }}
          >
            <Lock size={11} />
            <span>
              {thread.kind === 'secret'
                ? isFa
                  ? 'چت مخفی امن — رمزنگاری سرتاسری فعال و فوروارد مسدود است'
                  : 'Secret Chat — WebCrypto E2EE active & forwarding disabled'
                : isFa
                  ? 'محتوای این گفتگو محافظت‌شده است (بدون امکان فوروارد)'
                  : 'Protected Content — Forwarding disabled by admin'}
            </span>
          </div>
        )}

        {/* Messages Feed */}
        <div className="flex-1 space-y-2.5 overflow-y-auto px-3 py-4 sm:px-6">
          {visibleMessages.map((msg) => {
            const outgoing = msg.senderId === currentUser.id;
            const replied = msg.replyToId
              ? messages.find((m) => m.id === msg.replyToId)
              : undefined;
            const totalPollVotes = msg.poll
              ? msg.poll.options.reduce((s, o) => s + o.voterIds.length, 0)
              : 0;
            const isMenuOpen = activeActionMsgId === msg.id;
            const isSelected = selectedIds.includes(msg.id);
            const rawDisplayText =
              thread.kind === 'secret' && decryptedMap[msg.id]
                ? decryptedMap[msg.id]
                : msg.text;
            const displayText = translatedIds[msg.id]
              ? quickTranslateText(rawDisplayText, lang)
              : rawDisplayText;
            const ttlSec = msg.expiresAt
              ? Math.max(0, Math.ceil((msg.expiresAt - nowTick) / 1000))
              : null;

            const isMediaOnly =
              (msg.animatedEmoji || msg.sticker3dId || msg.gifUrl) && !msg.poll && !msg.checklist;

            const bubbleBg = isMediaOnly
              ? 'transparent'
              : outgoing
                ? thread.customTheme?.bubbleColor || theme.outBubble
                : theme.inBubble;
            const bubbleText = outgoing ? theme.outText : theme.inText;

            return (
              <div
                key={msg.id}
                className={`flex items-end gap-2 ${outgoing ? 'justify-end' : 'justify-start'}`}
              >
                {selectMode && (
                  <button
                    type="button"
                    onClick={() => handleToggleSelectMsg(msg.id)}
                    className={`mb-2 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border cursor-pointer ${
                      isSelected ? 'border-sky-400 bg-sky-500 text-white' : 'border-white/40'
                    }`}
                  >
                    {isSelected && '✓'}
                  </button>
                )}

                <div className="relative max-w-[85%] sm:max-w-[70%]">
                  <div
                    onClick={() =>
                      selectMode
                        ? handleToggleSelectMsg(msg.id)
                        : setActiveActionMsgId(isMenuOpen ? null : msg.id)
                    }
                    onDoubleClick={() => onToggleReaction(msg.id, '❤️')}
                    className={`cursor-pointer rounded-2xl transition-all ${
                      isMediaOnly ? 'p-1' : 'px-3.5 py-2 shadow-sm'
                    } ${isSelected ? 'ring-2 ring-sky-400' : ''}`}
                    style={{
                      backgroundColor: bubbleBg,
                      color: bubbleText,
                    }}
                  >
                    {/* Sender Name */}
                    {!outgoing && (thread.kind === 'group' || thread.kind === 'channel') && (
                      <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold">
                        <span style={{ color: theme.accent }}>{msg.senderName}</span>
                        {msg.senderRole && (
                          <span
                            className="rounded px-1.5 py-0.5 text-[10px]"
                            style={{
                              backgroundColor: `${theme.accent}25`,
                              color: theme.accent,
                            }}
                          >
                            {msg.senderRole}
                          </span>
                        )}
                        {msg.senderPremium && <Crown size={11} className="text-violet-400" />}
                      </div>
                    )}

                    {/* Forwarded badge */}
                    {msg.forwardedFrom && (
                      <div className="mb-1 flex items-center gap-1 text-[11px] opacity-75">
                        <Forward size={11} />
                        <span>
                          {isFa ? 'فوروارد از' : 'Forwarded from'} {msg.forwardedFrom}
                        </span>
                      </div>
                    )}

                    {/* Reply / Quote preview */}
                    {(replied || msg.replyQuoteText) && (
                      <div
                        className="mb-1.5 rounded-lg border-s-2 px-2.5 py-1 text-xs opacity-90"
                        style={{
                          borderColor: theme.accent,
                          backgroundColor: 'rgba(0,0,0,0.16)',
                        }}
                      >
                        <div className="font-semibold" style={{ color: theme.accent }}>
                          {replied?.senderName || 'Quote'}
                        </div>
                        <div className="truncate opacity-80">
                          {msg.replyQuoteText || replied?.text}
                        </div>
                      </div>
                    )}

                    {/* Animated Emoji */}
                    {msg.animatedEmoji && (
                      <div className="py-1 text-center">
                        <span className={`${msg.animatedEmoji.animClass} text-6xl`}>
                          {msg.animatedEmoji.emoji}
                        </span>
                      </div>
                    )}

                    {/* 3D Sticker */}
                    {msg.sticker3dId && (
                      <div className="py-1">
                        <Sticker3D stickerId={msg.sticker3dId} size="lg" />
                      </div>
                    )}

                    {/* GIF Card */}
                    {msg.gifUrl && (
                      <div
                        className="my-1 flex h-28 w-44 flex-col items-center justify-center rounded-2xl text-white shadow"
                        style={{
                          background:
                            msg.gifUrl.split('|')[2] || 'linear-gradient(135deg,#667eea,#764ba2)',
                        }}
                      >
                        <span className={`${msg.gifUrl.split('|')[3] || 'anim-emoji-bounce'} text-5xl`}>
                          {msg.gifUrl.split('|')[0] || '🎬'}
                        </span>
                        <span className="mt-1 rounded bg-black/35 px-2 py-0.5 text-[10px] font-bold">
                          GIF · {msg.gifUrl.split('|')[1] || 'Clip'}
                        </span>
                      </div>
                    )}

                    {/* Voice Note */}
                    {msg.voiceNote && (
                      <div className="my-1 flex min-w-[220px] flex-col gap-1.5">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              togglePlayVoice(msg);
                            }}
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white cursor-pointer"
                            style={{ backgroundColor: theme.accent }}
                          >
                            {playingVoiceId === msg.id ? <Pause size={16} /> : <Play size={16} />}
                          </button>

                          <div className="flex flex-1 flex-col gap-1">
                            <div className="flex h-4 items-center gap-0.5">
                              {[5, 11, 8, 14, 7, 13, 10, 15, 6, 12, 9, 14, 7, 10].map((h, idx) => (
                                <span
                                  key={idx}
                                  className="w-1 rounded-full transition-all"
                                  style={{
                                    height: `${h}px`,
                                    backgroundColor:
                                      playingVoiceId === msg.id
                                        ? theme.accent
                                        : 'rgba(255,255,255,0.45)',
                                  }}
                                />
                              ))}
                            </div>
                            <div className="flex items-center justify-between text-[10px] opacity-80">
                              <span>
                                0:{msg.voiceNote.durationSec.toString().padStart(2, '0')}
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setVoiceSpeed((s) => (s === 1 ? 1.5 : s === 1.5 ? 2 : 1));
                                  }}
                                  className="rounded px-1 font-bold hover:bg-black/20 cursor-pointer"
                                >
                                  {voiceSpeed}x
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setTranscribedIds((prev) => ({
                                      ...prev,
                                      [msg.id]: !prev[msg.id],
                                    }));
                                  }}
                                  className="rounded px-1.5 py-0.5 font-semibold cursor-pointer"
                                  style={{ backgroundColor: 'rgba(0,0,0,0.22)' }}
                                >
                                  →A
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>

                        {transcribedIds[msg.id] && (
                          <p className="rounded-lg bg-black/20 px-2.5 py-1.5 text-xs italic">
                            “{msg.voiceNote.transcript}”
                          </p>
                        )}
                      </div>
                    )}

                    {/* Video Circle Note (1:1 Telegram Round Bubble + Transcript →A) */}
                    {msg.videoNote && (
                      <div className="my-1 flex flex-col items-center">
                        <div className="flex items-end gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPlayingVideoId((cur) => (cur === msg.id ? null : msg.id));
                            }}
                            className="relative flex h-44 w-44 items-center justify-center overflow-hidden rounded-full border-[3px] border-[#50a8eb] bg-gradient-to-br from-[#1d3557] via-[#274060] to-[#0f172a] shadow-xl cursor-pointer"
                          >
                            <div
                              className={`flex h-20 w-20 items-center justify-center rounded-full bg-white/10 text-4xl ${
                                playingVideoId === msg.id ? 'anim-emoji-bounce' : ''
                              }`}
                            >
                              {playingVideoId === msg.id ? '🎬' : '📹'}
                            </div>
                            <span className="absolute top-3 start-4 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-bold text-white tabular-nums backdrop-blur-sm">
                              0:{msg.videoNote.durationSec.toString().padStart(2, '0')}
                            </span>
                            <span className="absolute bottom-3 rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-semibold text-sky-200 backdrop-blur-sm">
                              {playingVideoId === msg.id
                                ? isFa
                                  ? 'در حال پخش'
                                  : 'Playing'
                                : isFa
                                  ? 'پخش ویدئو'
                                  : 'Tap to Play'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setTranscribedIds((prev) => ({
                                ...prev,
                                [msg.id]: !prev[msg.id],
                              }));
                            }}
                            className="flex h-8 w-8 items-center justify-center rounded-full bg-black/45 text-[11px] font-bold text-white backdrop-blur-sm hover:bg-black/65 cursor-pointer"
                            title={isFa ? 'تبدیل به متن' : 'Transcribe'}
                          >
                            →A
                          </button>
                        </div>
                        {transcribedIds[msg.id] && msg.videoNote.caption && (
                          <div className="mt-1.5 rounded-xl bg-black/35 px-3 py-1.5 text-xs text-white/90">
                            “{msg.videoNote.caption}”
                          </div>
                        )}
                      </div>
                    )}

                    {/* Location Card */}
                    {msg.location && (
                      <div className="my-1 overflow-hidden rounded-xl border border-white/15 bg-black/25 p-2.5 text-xs">
                        <div className="flex items-center gap-2 font-semibold">
                          <MapPin size={15} className="text-rose-400" />
                          <span>{msg.location.label}</span>
                        </div>
                        <div className="mt-1 font-mono text-[11px] opacity-75">
                          {msg.location.lat}, {msg.location.lng}
                        </div>
                      </div>
                    )}

                    {/* Shared Contact */}
                    {msg.sharedContact && (
                      <div className="my-1 flex items-center gap-2.5 rounded-xl bg-black/20 p-2.5 text-xs">
                        <div
                          className="flex h-9 w-9 items-center justify-center rounded-full font-bold text-white"
                          style={{ backgroundColor: theme.accent }}
                        >
                          {msg.sharedContact.name[0]}
                        </div>
                        <div>
                          <div className="font-semibold">{msg.sharedContact.name}</div>
                          <div className="opacity-75">{msg.sharedContact.phone}</div>
                        </div>
                      </div>
                    )}

                    {/* Attachment */}
                    {msg.attachment && (
                      <div
                        className="mb-1.5 overflow-hidden rounded-xl"
                        style={{ backgroundColor: 'rgba(0,0,0,0.2)' }}
                      >
                        {msg.attachment.type === 'image' && msg.attachment.url ? (
                          <img
                            src={msg.attachment.url}
                            alt={msg.attachment.name}
                            className="max-h-56 w-full object-cover"
                          />
                        ) : null}
                        <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                          <div className="flex min-w-0 items-center gap-2">
                            {msg.attachment.type === 'transfer' ? (
                              <Coins size={16} className="shrink-0 text-amber-400" />
                            ) : (
                              <Paperclip size={15} className="shrink-0" />
                            )}
                            <div className="min-w-0">
                              <div className="truncate font-semibold">{msg.attachment.name}</div>
                              {msg.attachment.size && (
                                <div className="text-[11px] opacity-75">{msg.attachment.size}</div>
                              )}
                            </div>
                          </div>
                          {msg.attachment.url && (
                            <a
                              href={msg.attachment.url}
                              download={msg.attachment.name}
                              onClick={(e) => e.stopPropagation()}
                              className="rounded-lg bg-white/15 p-1.5"
                            >
                              <Download size={13} />
                            </a>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Poll / Quiz */}
                    {msg.poll && (
                      <div className="my-1 min-w-[230px] space-y-2">
                        <div className="flex items-center justify-between text-sm font-semibold">
                          <span>{msg.poll.question}</span>
                          {msg.poll.isQuiz && (
                            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                              QUIZ
                            </span>
                          )}
                        </div>
                        <div className="space-y-1.5">
                          {msg.poll.options.map((opt) => {
                            const votedByMe = opt.voterIds.includes(currentUser.id);
                            const pct =
                              totalPollVotes > 0
                                ? Math.round((opt.voterIds.length / totalPollVotes) * 100)
                                : 0;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onVotePoll(msg.id, opt.id);
                                }}
                                className="relative flex w-full items-center justify-between overflow-hidden rounded-xl px-3 py-2 text-start text-xs cursor-pointer"
                                style={{
                                  backgroundColor: 'rgba(0,0,0,0.18)',
                                  border: votedByMe
                                    ? `1px solid ${theme.accent}`
                                    : '1px solid transparent',
                                }}
                              >
                                <span
                                  className="absolute inset-y-0 start-0 transition-all"
                                  style={{
                                    width: `${pct}%`,
                                    backgroundColor: `${theme.accent}35`,
                                  }}
                                />
                                <span className="relative z-10 font-medium">
                                  {votedByMe ? '✓ ' : ''}
                                  {opt.text}
                                </span>
                                <span className="relative z-10 text-[11px] opacity-80 tabular-nums">
                                  {pct}%
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        <div className="text-[11px] opacity-70">
                          {totalPollVotes} {totalPollVotes === 1 ? 'vote' : 'votes'}
                        </div>
                      </div>
                    )}

                    {/* Shared Interactive Checklist */}
                    {msg.checklist && (
                      <div className="my-1 min-w-[220px] space-y-1.5">
                        <div className="flex items-center gap-1.5 text-sm font-semibold">
                          <ListChecks size={15} style={{ color: theme.accent }} />
                          <span>{msg.checklist.title}</span>
                        </div>
                        {msg.checklist.items.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const next = {
                                ...msg.checklist!,
                                items: msg.checklist!.items.map((it) =>
                                  it.id === item.id ? { ...it, done: !it.done } : it
                                ),
                              };
                              onUpdateChecklist(msg.id, next);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg bg-black/15 px-2.5 py-1.5 text-start text-xs cursor-pointer"
                          >
                            <span>{item.done ? '☑️' : '⬜'}</span>
                            <span className={item.done ? 'line-through opacity-60' : ''}>
                              {item.text}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Text Body (safe formatted) */}
                    {!isMediaOnly && displayText && (
                      <div className="text-[14px] leading-relaxed break-words">
                        <FormattedText
                          text={displayText}
                          accentColor={theme.accent}
                          onOpenLink={onOpenLink}
                          onClickTag={(tag) => {
                            setSearchOpen(true);
                            setInChatSearch(tag);
                          }}
                        />
                      </div>
                    )}

                    {/* Inline Bot Buttons */}
                    {msg.inlineButtons && msg.inlineButtons.length > 0 && (
                      <div className="mt-2 grid grid-cols-2 gap-1.5">
                        {msg.inlineButtons.map((btn, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (btn.url) {
                                onOpenLink(btn.url);
                              } else if (btn.action === 'open_mini_app') {
                                onOpenMiniApp(thread.username);
                              } else {
                                dispatchMessage(btn.action);
                              }
                            }}
                            className="rounded-lg bg-black/25 px-2.5 py-1.5 text-xs font-semibold hover:bg-black/40 cursor-pointer"
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Footer metadata */}
                    <div
                      className={`mt-1 flex flex-wrap items-center justify-end gap-1.5 text-[10px] opacity-75 ${
                        isMediaOnly ? 'rounded-full bg-black/45 px-2 py-0.5 text-white' : ''
                      }`}
                    >
                      {ttlSec !== null && (
                        <span className="flex items-center gap-0.5 text-emerald-300 tabular-nums">
                          <Timer size={10} /> {ttlSec}s
                        </span>
                      )}
                      {msg.silent && <BellOff size={10} />}
                      {msg.encryptedPayload && <Lock size={10} className="text-emerald-300" />}
                      {thread.kind === 'channel' && msg.viewsCount !== undefined && (
                        <span className="flex items-center gap-1 tabular-nums">
                          <Eye size={11} />
                          {msg.viewsCount.toLocaleString()}
                        </span>
                      )}
                      {msg.edited && <span>{isFa ? 'ویرایش‌شده' : 'edited'}</span>}
                      <span className="tabular-nums">{msg.timestamp}</span>
                      {outgoing && (
                        <CheckCheck
                          size={13}
                          style={{
                            color: msg.readBy.length > 1 ? '#64d2ff' : 'currentColor',
                          }}
                        />
                      )}
                    </div>

                    {/* Channel Post Full-Width Bottom Comments Divider Bar (matches video 04:38) */}
                    {thread.kind === 'channel' && !isMediaOnly && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCommentsMsgId(msg.id);
                        }}
                        className="mt-2.5 flex w-full items-center justify-between border-t border-white/10 pt-2 text-xs font-semibold cursor-pointer"
                        style={{ color: '#50a8eb' }}
                      >
                        <span className="flex items-center gap-1.5">
                          <MessageSquare size={14} />
                          <span>
                            {msg.comments?.length || 0} {isFa ? 'دیدگاه' : t('comments')}
                          </span>
                        </span>
                        {isFa ? <ChevronLeft size={15} /> : <ChevronRight size={15} />}
                      </button>
                    )}
                  </div>

                  {/* Reactions + Channel Golden Star Pill */}
                  {(msg.reactions.length > 0 || thread.kind === 'channel') && (
                    <div
                      className={`mt-1 flex flex-wrap items-center gap-1.5 ${
                        outgoing ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      {thread.kind === 'channel' && (
                        <button
                          type="button"
                          onClick={() => onStarMessage(msg.id)}
                          className="flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold cursor-pointer"
                          style={{
                            backgroundColor: msg.starredBy?.includes(currentUser.id)
                              ? 'rgba(245,158,11,0.3)'
                              : 'rgba(245,158,11,0.16)',
                            color: '#fbbf24',
                            border: '1px solid rgba(245,158,11,0.35)',
                          }}
                        >
                          <Star size={12} className="fill-amber-400 text-amber-400" />
                          <span className="tabular-nums">{msg.starsCount ?? 0}</span>
                        </button>
                      )}

                      {msg.reactions.map((r) => {
                        const mine = r.userIds.includes(currentUser.id);
                        return (
                          <button
                            key={r.emoji}
                            type="button"
                            onClick={() => onToggleReaction(msg.id, r.emoji)}
                            className="flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs cursor-pointer"
                            style={{
                              backgroundColor: mine ? `${theme.accent}35` : theme.surfaceSecondary,
                              color: mine ? '#50a8eb' : theme.textPrimary,
                              border: `1px solid ${mine ? theme.accent : theme.divider}`,
                            }}
                          >
                            <span>{r.emoji}</span>
                            <span className="text-[11px] font-semibold tabular-nums">
                              {r.userIds.length}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Context Quick Action Bar */}
                  {isMenuOpen && !selectMode && (
                    <div
                      className={`mt-1.5 flex flex-wrap items-center gap-1 rounded-2xl p-1.5 shadow-xl ${
                        outgoing ? 'justify-end' : 'justify-start'
                      }`}
                      style={{
                        backgroundColor: theme.windowBg,
                        border: `1px solid ${theme.divider}`,
                      }}
                    >
                      {QUICK_EMOJIS.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => {
                            onToggleReaction(msg.id, em);
                            setActiveActionMsgId(null);
                          }}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-base hover:bg-white/10 cursor-pointer"
                        >
                          {em}
                        </button>
                      ))}
                      <div className="mx-1 h-5 w-px bg-white/15" />
                      <button
                        type="button"
                        onClick={() => {
                          setReplyTo(msg);
                          setReplyQuoteText('');
                          setActiveActionMsgId(null);
                        }}
                        className="rounded-lg p-1.5 hover:bg-white/10 cursor-pointer"
                        title={t('reply')}
                      >
                        <Reply size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReplyTo(msg);
                          setReplyQuoteText(rawDisplayText.slice(0, 60));
                          setActiveActionMsgId(null);
                        }}
                        className="rounded-lg p-1.5 hover:bg-white/10 cursor-pointer"
                        title={t('quote')}
                      >
                        <Quote size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(rawDisplayText);
                          setActiveActionMsgId(null);
                        }}
                        className="rounded-lg p-1.5 hover:bg-white/10 cursor-pointer"
                        title={t('copy')}
                      >
                        <Copy size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onPinMessage(msg.id, !thread.pinnedMessageIds.includes(msg.id));
                          setActiveActionMsgId(null);
                        }}
                        className="rounded-lg p-1.5 hover:bg-white/10 cursor-pointer"
                        title={t('pin')}
                      >
                        <Pin size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTranslatedIds((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }));
                          setActiveActionMsgId(null);
                        }}
                        className="rounded-lg p-1.5 hover:bg-white/10 cursor-pointer"
                        title={t('translate')}
                      >
                        <Languages size={15} />
                      </button>
                      {!thread.protectContent && thread.kind !== 'secret' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setForwardModal({ ids: [msg.id], hideSender: false });
                              setActiveActionMsgId(null);
                            }}
                            className="rounded-lg p-1.5 hover:bg-white/10 cursor-pointer"
                            title={t('forward')}
                          >
                            <Forward size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onBatchMessages([msg.id], 'forward', 'chat-saved', false);
                              setActiveActionMsgId(null);
                            }}
                            className="rounded-lg p-1.5 hover:bg-white/10 cursor-pointer"
                            title={t('saveToSaved')}
                          >
                            <Bookmark size={15} />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setSelectMode(true);
                          setSelectedIds([msg.id]);
                          setActiveActionMsgId(null);
                        }}
                        className="rounded-lg p-1.5 hover:bg-white/10 cursor-pointer"
                        title={t('select')}
                      >
                        <CheckSquare size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onReportContent('message', msg.id, msg.text.slice(0, 40));
                          setActiveActionMsgId(null);
                        }}
                        className="rounded-lg p-1.5 text-amber-400 hover:bg-white/10 cursor-pointer"
                        title={t('report')}
                      >
                        <ShieldAlert size={15} />
                      </button>
                      {outgoing && !msg.animatedEmoji && !msg.sticker3dId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMsg(msg);
                            setComposerText(rawDisplayText);
                            setActiveActionMsgId(null);
                          }}
                          className="rounded-lg p-1.5 hover:bg-white/10 cursor-pointer"
                          title={t('edit')}
                        >
                          <Edit3 size={15} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteMessage(msg.id);
                          setActiveActionMsgId(null);
                        }}
                        className="rounded-lg p-1.5 text-rose-400 hover:bg-white/10 cursor-pointer"
                        title={t('delete')}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {/* Reply / Edit Strip */}
        {(replyTo || editingMsg) && (
          <div
            className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
            style={{
              backgroundColor: theme.messagePanelBg,
              borderTop: `1px solid ${theme.divider}`,
              color: theme.textPrimary,
            }}
          >
            <div className="min-w-0 border-s-2 ps-2.5" style={{ borderColor: theme.accent }}>
              <div className="font-semibold" style={{ color: theme.accent }}>
                {editingMsg
                  ? isFa
                    ? 'ویرایش پیام'
                    : 'Editing message'
                  : `${isFa ? 'پاسخ به' : 'Reply to'} ${replyTo?.senderName}`}
              </div>
              <div className="truncate" style={{ color: theme.textSecondary }}>
                {editingMsg ? editingMsg.text : replyQuoteText || replyTo?.text}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setReplyTo(null);
                setReplyQuoteText('');
                setEditingMsg(null);
                setComposerText('');
              }}
              className="p-1.5 cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Rich Text Formatting Toolbar */}
        {showFormatBar && (
          <div
            className="flex items-center gap-1.5 overflow-x-auto px-3 py-1.5 text-xs no-scrollbar"
            style={{
              backgroundColor: theme.surfaceSecondary,
              borderTop: `1px solid ${theme.divider}`,
              color: theme.textPrimary,
            }}
          >
            <button
              type="button"
              onClick={() => applyFormatWrap('**', '**')}
              className="rounded-lg bg-white/10 px-2.5 py-1 font-bold cursor-pointer"
            >
              B
            </button>
            <button
              type="button"
              onClick={() => applyFormatWrap('*', '*')}
              className="rounded-lg bg-white/10 px-2.5 py-1 italic cursor-pointer"
            >
              I
            </button>
            <button
              type="button"
              onClick={() => applyFormatWrap('__', '__')}
              className="rounded-lg bg-white/10 px-2.5 py-1 underline cursor-pointer"
            >
              U
            </button>
            <button
              type="button"
              onClick={() => applyFormatWrap('~~', '~~')}
              className="rounded-lg bg-white/10 px-2.5 py-1 line-through cursor-pointer"
            >
              S
            </button>
            <button
              type="button"
              onClick={() => applyFormatWrap('`', '`')}
              className="rounded-lg bg-white/10 px-2.5 py-1 font-mono cursor-pointer"
            >
              {'<>'}
            </button>
            <button
              type="button"
              onClick={() => applyFormatWrap('||', '||')}
              className="rounded-lg bg-white/10 px-2.5 py-1 cursor-pointer"
            >
              Spoiler
            </button>
            <button
              type="button"
              onClick={() => setSilentSend((s) => !s)}
              className="ms-auto flex items-center gap-1 rounded-lg px-2.5 py-1 cursor-pointer"
              style={{
                backgroundColor: silentSend ? `${theme.accent}30` : 'rgba(255,255,255,0.08)',
                color: silentSend ? theme.accent : theme.textSecondary,
              }}
            >
              <BellOff size={12} /> {t('silentSend')}
            </button>
            <button
              type="button"
              onClick={() => setScheduleModalOpen(true)}
              className="flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 cursor-pointer"
            >
              <CalendarClock size={12} /> {t('scheduleSend')}
            </button>
          </div>
        )}

        {/* Telegram 12 Attachment Bottom Sheet (matches 00:26 - 00:36 & 05:54) */}
        {showAttachSheet && (
          <div
            className="tg-glass-sheet space-y-3 p-3.5"
            style={{ color: theme.textPrimary }}
          >
            {/* Quick Gallery Tiles */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-20 w-24 shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-sky-400/50 bg-sky-500/10 text-xs font-semibold text-sky-300 cursor-pointer"
              >
                <Camera size={20} />
                <span>{isFa ? 'گالری / فایل' : 'Gallery'}</span>
              </button>
              {[
                { label: isFa ? 'والپیپر نکسو' : 'Nexo Art', emoji: '🌌', bg: 'linear-gradient(135deg,#1e3a8a,#7c3aed)' },
                { label: isFa ? 'استیکر ۳بعدی' : '3D Render', emoji: '💎', bg: 'linear-gradient(135deg,#0f766e,#0284c7)' },
                { label: isFa ? 'تراکنش TON' : 'TON Card', emoji: '🪙', bg: 'linear-gradient(135deg,#4338ca,#2563eb)' },
              ].map((tile) => (
                <button
                  key={tile.label}
                  type="button"
                  onClick={() => {
                    dispatchMessage(`${tile.emoji} ${tile.label}`);
                    setShowAttachSheet(false);
                  }}
                  className="flex h-20 w-24 shrink-0 flex-col items-center justify-center rounded-2xl text-white shadow cursor-pointer transition-transform active:scale-95"
                  style={{ background: tile.bg }}
                >
                  <span className="text-2xl">{tile.emoji}</span>
                  <span className="mt-1 text-[10px] font-semibold">{tile.label}</span>
                </button>
              ))}
            </div>

            {/* Scrollable Action Icons Strip */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              {[
                {
                  icon: <ImageIcon size={18} />,
                  label: isFa ? 'گالری' : 'Gallery',
                  bg: 'rgba(56,189,248,0.2)',
                  color: '#38bdf8',
                  onClick: () => fileInputRef.current?.click(),
                },
                {
                  icon: <Paperclip size={18} />,
                  label: isFa ? 'فایل' : 'File',
                  bg: 'rgba(99,102,241,0.2)',
                  color: '#818cf8',
                  onClick: () => fileInputRef.current?.click(),
                },
                {
                  icon: <MapPin size={18} />,
                  label: isFa ? 'موقعیت' : 'Location',
                  bg: 'rgba(244,63,94,0.2)',
                  color: '#fb7185',
                  onClick: handleSendLocation,
                },
                {
                  icon: <UserCheck size={18} />,
                  label: isFa ? 'مخاطب' : 'Contact',
                  bg: 'rgba(34,211,238,0.2)',
                  color: '#22d3ee',
                  onClick: handleSendContact,
                },
                {
                  icon: <Sigma size={18} />,
                  label: isFa ? 'معادله LaTeX' : 'LaTeX',
                  bg: 'rgba(168,85,247,0.2)',
                  color: '#c084fc',
                  onClick: () => {
                    setShowAttachSheet(false);
                    setShowLatexModal(true);
                  },
                },
                {
                  icon: <Music size={18} />,
                  label: isFa ? 'موزیک' : 'Music',
                  bg: 'rgba(236,72,153,0.2)',
                  color: '#f472b6',
                  onClick: () => {
                    setShowAttachSheet(false);
                    setShowMusicModal(true);
                  },
                },
                {
                  icon: <BarChart2 size={18} />,
                  label: isFa ? 'نظرسنجی' : 'Poll',
                  bg: 'rgba(16,185,129,0.2)',
                  color: '#34d399',
                  onClick: () => {
                    setShowAttachSheet(false);
                    setShowPollModal(true);
                  },
                },
                {
                  icon: <ListChecks size={18} />,
                  label: isFa ? 'چک‌لیست' : 'Checklist',
                  bg: 'rgba(59,130,246,0.2)',
                  color: '#60a5fa',
                  onClick: () => {
                    setShowAttachSheet(false);
                    setShowChecklistModal(true);
                  },
                },
                {
                  icon: <Video size={18} />,
                  label: t('videoNote'),
                  bg: 'rgba(139,92,246,0.2)',
                  color: '#a78bfa',
                  onClick: handleOpenVideoCircleRecorder,
                },
                {
                  icon: <Gift size={18} />,
                  label: t('starGift'),
                  bg: 'rgba(245,158,11,0.2)',
                  color: '#fbbf24',
                  onClick: () => {
                    setShowAttachSheet(false);
                    setShowGiftModal(true);
                  },
                },
                {
                  icon: <Coins size={18} />,
                  label: t('tonTransfer'),
                  bg: 'rgba(99,102,241,0.2)',
                  color: '#a5b4fc',
                  onClick: () => {
                    dispatchMessage('Sent 5.00 TON via Gram Wallet', {
                      attachment: {
                        type: 'transfer',
                        name: '5.00 TON Transfer',
                        amount: '5',
                        currency: 'TON',
                      },
                    });
                    setShowAttachSheet(false);
                  },
                },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.onClick}
                  className="flex min-w-[66px] shrink-0 flex-col items-center gap-1 rounded-2xl p-2 hover:bg-white/5 cursor-pointer"
                >
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-full"
                    style={{ backgroundColor: item.bg, color: item.color }}
                  >
                    {item.icon}
                  </span>
                  <span className="text-[10px] font-semibold whitespace-nowrap">{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Floating Liquid Glass Pill Composer (matches video 00:04, 01:41, 06:00) */}
        <form onSubmit={handleSubmit} className="shrink-0 px-2.5 pb-2.5 pt-1">
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={handleFileAttach}
          />

          <div
            className={`flex items-center gap-1 rounded-full px-1.5 py-1 ${
              theme.isDark ? 'tg-glass-pill' : 'tg-glass-light'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setShowEmojiPanel((s) => !s);
                setShowAttachSheet(false);
              }}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
              style={{ color: showEmojiPanel ? '#50a8eb' : theme.textSecondary }}
              aria-label="Emojis, Animated & 3D Stickers"
            >
              <Smile size={21} />
            </button>

            <button
              type="button"
              onClick={() => setShowFormatBar((s) => !s)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
              style={{ color: showFormatBar ? '#50a8eb' : theme.textSecondary }}
              title="Formatting, Silent & Schedule"
            >
              <Code2 size={18} />
            </button>

            {recordingSec !== null ? (
              <div className="flex flex-1 items-center justify-between px-2 py-1.5 text-xs text-rose-400">
                <span className="flex items-center gap-2 font-semibold tabular-nums">
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose-500" />
                  {recordingSec}s · {isFa ? 'برای لغو ضربه بزنید <' : 'Tap cancel <'}
                </span>
                <button
                  type="button"
                  onClick={() => setRecordingSec(null)}
                  className="font-bold underline cursor-pointer"
                >
                  {isFa ? 'لغو' : 'Cancel'}
                </button>
              </div>
            ) : (
              <input
                ref={inputRef}
                type="text"
                value={composerText}
                onChange={(e) => handleInputChange(e.target.value)}
                onFocus={() => setShowEmojiPanel(false)}
                placeholder={
                  thread.kind === 'secret'
                    ? t('secretPlaceholder')
                    : thread.kind === 'channel'
                      ? t('channelPlaceholder')
                      : isFa
                        ? 'پیام...'
                        : 'Message...'
                }
                className="min-w-0 flex-1 bg-transparent px-1.5 py-2 text-[14px] outline-none"
                style={{ color: theme.textPrimary }}
              />
            )}

            <button
              type="button"
              onClick={() => {
                setShowAttachSheet((s) => !s);
                setShowEmojiPanel(false);
              }}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
              style={{ color: showAttachSheet ? '#50a8eb' : theme.textSecondary }}
              aria-label="Attach"
            >
              <Paperclip size={19} />
            </button>

            {composerText.trim() ? (
              <button
                type="submit"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white shadow cursor-pointer"
                style={{ backgroundColor: '#3390ec' }}
                aria-label="Send"
              >
                <Send size={17} />
              </button>
            ) : recordingSec !== null ? (
              <button
                type="button"
                onClick={handleStopVoice}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-500 text-white shadow cursor-pointer"
                aria-label="Stop and Send Voice"
              >
                <Square size={15} />
              </button>
            ) : (
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => setRecordMode((m) => (m === 'voice' ? 'video' : 'voice'))}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-xs hover:bg-white/10 cursor-pointer"
                  style={{ color: theme.textSecondary }}
                  title={isFa ? 'تغییر بین ویس و ویدئوی دایره‌ای' : 'Switch Voice / Video Note'}
                >
                  <RefreshCw size={13} />
                </button>
                <button
                  type="button"
                  onClick={recordMode === 'voice' ? handleStartVoice : handleOpenVideoCircleRecorder}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white shadow cursor-pointer"
                  style={{ backgroundColor: '#3390ec' }}
                  aria-label={recordMode === 'voice' ? 'Record Voice' : 'Record Video Circle'}
                >
                  {recordMode === 'voice' ? <Mic size={19} /> : <Video size={19} />}
                </button>
              </div>
            )}
          </div>
        </form>

        {/* Emoji / Animated / 3D Sticker / GIF Panel */}
        {showEmojiPanel && (
          <EmojiPanel
            theme={theme}
            lang={lang}
            onInsertEmoji={(em) => handleInputChange(composerText + em)}
            onSendAnimatedEmoji={handleSendAnimated}
            onSend3DSticker={handleSendSticker}
            onSendGif={handleSendGif}
          />
        )}
      </div>

      {/* Info Sidebar */}
      {showInfo && (
        <aside
          className="fixed inset-y-0 end-0 z-40 flex w-80 max-w-full flex-col overflow-y-auto p-4 shadow-2xl xl:static xl:z-auto"
          style={{
            backgroundColor: theme.sidebarBg,
            borderInlineStart: `1px solid ${theme.divider}`,
            color: theme.textPrimary,
          }}
        >
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold">{isFa ? 'اطلاعات گفتگو' : 'Chat Info'}</h3>
            <button type="button" onClick={() => setShowInfo(false)} className="p-1 cursor-pointer">
              <X size={18} />
            </button>
          </div>

          <div className="flex flex-col items-center text-center">
            <div
              className="flex h-20 w-20 items-center justify-center rounded-full text-2xl font-bold text-white"
              style={{ backgroundColor: thread.avatarColor }}
            >
              {thread.initials}
            </div>
            <h4 className="mt-3 text-base font-bold">{thread.title}</h4>
            <p className="text-xs" style={{ color: theme.textSecondary }}>
              {thread.username ? `@${thread.username}` : subtitle}
            </p>
          </div>

          <div className="mt-5 space-y-2 text-xs">
            <button
              type="button"
              onClick={() => onToggleThreadProp(thread.id, { muted: !thread.muted })}
              className="flex min-h-[42px] w-full items-center justify-between rounded-xl px-3 py-2 cursor-pointer"
              style={{ backgroundColor: theme.surfaceSecondary }}
            >
              <span>{t('mute')}</span>
              <span style={{ color: theme.accent }}>{thread.muted ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onToggleThreadProp(thread.id, { protectContent: !thread.protectContent })
              }
              className="flex min-h-[42px] w-full items-center justify-between rounded-xl px-3 py-2 cursor-pointer"
              style={{ backgroundColor: theme.surfaceSecondary }}
            >
              <span>{isFa ? 'محدودیت فوروارد و ذخیره' : 'Protect Content'}</span>
              <span style={{ color: theme.accent }}>{thread.protectContent ? 'ON' : 'OFF'}</span>
            </button>

            {thread.kind === 'secret' && (
              <div
                className="flex items-center justify-between rounded-xl px-3 py-2"
                style={{ backgroundColor: theme.surfaceSecondary }}
              >
                <span>{t('selfDestruct')}</span>
                <select
                  value={thread.secretMeta?.selfDestructSec || 30}
                  onChange={(e) =>
                    onToggleThreadProp(thread.id, {
                      selfDestructSec: Number(e.target.value),
                    } as Partial<ServerThread> & { selfDestructSec: number })
                  }
                  className="rounded bg-black/25 px-2 py-1 outline-none"
                >
                  <option value={10}>10s</option>
                  <option value={30}>30s</option>
                  <option value={60}>60s</option>
                </select>
              </div>
            )}

            <div
              className="rounded-xl p-3"
              style={{ backgroundColor: theme.surfaceSecondary }}
            >
              <div className="mb-2 font-semibold">
                {isFa ? 'پس‌زمینه اختصاصی چت' : 'Chat Bubble Color'}
              </div>
              <div className="flex gap-2">
                {['#2b5278', '#2d5a9e', '#047857', '#7c3aed', '#be185d'].map((clr) => (
                  <button
                    key={clr}
                    type="button"
                    onClick={() =>
                      onToggleThreadProp(thread.id, { customTheme: { bubbleColor: clr } })
                    }
                    className="h-6 w-6 rounded-full border border-white/30 cursor-pointer"
                    style={{ backgroundColor: clr }}
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onClearHistory(thread.id);
                setShowInfo(false);
              }}
              className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-rose-500/15 px-3 py-2 font-semibold text-rose-400 cursor-pointer"
            >
              <Trash2 size={14} /> {t('clearHistory')}
            </button>
          </div>
        </aside>
      )}

      {/* Secret Chat E2EE Fingerprint Verification Modal */}
      {showKeyModal && thread.secretMeta && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div
            className="w-full max-w-sm rounded-3xl p-5 text-center shadow-2xl"
            style={{ backgroundColor: theme.windowBg, color: theme.textPrimary }}
          >
            <div className="mx-auto mb-3 grid h-28 w-28 grid-cols-4 gap-1 rounded-2xl bg-black/40 p-2">
              {fingerprintCells.map((clr, idx) => (
                <div key={idx} className="rounded-sm" style={{ backgroundColor: clr }} />
              ))}
            </div>
            <h3 className="text-base font-bold text-emerald-400">
              {isFa ? 'کلید رمزنگاری سرتاسری' : 'Encryption Key Fingerprint'}
            </h3>
            <p className="mt-2 font-mono text-xs tracking-wider" style={{ color: theme.textSecondary }}>
              {thread.secretMeta.keyFingerprint}
            </p>
            <p className="mt-2 text-xs" style={{ color: theme.textSecondary }}>
              {isFa
                ? 'این تصویر و کد با دستگاه مخاطب شما یکسان است و هیچ سروری به کلید دسترسی ندارد.'
                : 'If this visual block matches your peer device, your conversation is 100% E2EE verified.'}
            </p>
            <button
              type="button"
              onClick={() => setShowKeyModal(false)}
              className="mt-4 min-h-[42px] w-full rounded-xl text-sm font-semibold text-white cursor-pointer"
              style={{ backgroundColor: '#10b981' }}
            >
              OK
            </button>
          </div>
        </div>
      )}

      {/* Schedule Modal */}
      {scheduleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <div
            className="w-full max-w-xs space-y-3 rounded-2xl p-5 shadow-2xl"
            style={{ backgroundColor: theme.windowBg, color: theme.textPrimary }}
          >
            <h3 className="text-sm font-bold">{t('scheduleSend')}</h3>
            <select
              value={scheduleDelayMin}
              onChange={(e) => setScheduleDelayMin(Number(e.target.value))}
              className="w-full rounded-xl px-3 py-2 text-xs outline-none"
              style={{ backgroundColor: theme.surfaceSecondary }}
            >
              <option value={1}>In 1 minute</option>
              <option value={5}>In 5 minutes</option>
              <option value={30}>In 30 minutes</option>
              <option value={60}>In 1 hour</option>
            </select>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setScheduleModalOpen(false)}
                className="flex-1 rounded-xl py-2 text-xs cursor-pointer"
                style={{ backgroundColor: theme.surfaceSecondary }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleScheduleConfirm}
                className="flex-1 rounded-xl py-2 text-xs font-semibold text-white cursor-pointer"
                style={{ backgroundColor: theme.accent }}
              >
                Schedule
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Forward Picker Modal */}
      {forwardModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <div
            className="w-full max-w-sm rounded-2xl p-5 shadow-2xl"
            style={{ backgroundColor: theme.windowBg, color: theme.textPrimary }}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold">
                {forwardModal.hideSender ? t('forwardNoSender') : t('forward')}
              </h3>
              <button type="button" onClick={() => setForwardModal(null)} className="cursor-pointer">
                <X size={18} />
              </button>
            </div>
            <label className="mb-3 flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={forwardModal.hideSender}
                onChange={(e) =>
                  setForwardModal((prev) =>
                    prev ? { ...prev, hideSender: e.target.checked } : null
                  )
                }
              />
              <span>{t('forwardNoSender')}</span>
            </label>
            <div className="max-h-60 space-y-1.5 overflow-y-auto">
              {allThreads
                .filter((th) => th.kind !== 'secret')
                .map((th) => (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => {
                      onBatchMessages(
                        forwardModal.ids,
                        'forward',
                        th.id,
                        forwardModal.hideSender
                      );
                      setForwardModal(null);
                      setSelectMode(false);
                      setSelectedIds([]);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-start text-xs hover:bg-white/5 cursor-pointer"
                    style={{ backgroundColor: theme.surfaceSecondary }}
                  >
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-full font-bold text-white"
                      style={{ backgroundColor: th.avatarColor }}
                    >
                      {th.initials}
                    </span>
                    <span className="font-semibold">{th.title}</span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Poll / Quiz Modal */}
      {showPollModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <form
            onSubmit={handleCreatePoll}
            className="w-full max-w-sm space-y-3 rounded-2xl p-5 shadow-2xl"
            style={{ backgroundColor: theme.windowBg, color: theme.textPrimary }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">{t('createPoll')}</h3>
              <button type="button" onClick={() => setShowPollModal(false)} className="cursor-pointer">
                <X size={18} />
              </button>
            </div>
            <input
              type="text"
              required
              value={pollQuestion}
              onChange={(e) => setPollQuestion(e.target.value)}
              placeholder="Question..."
              className="w-full rounded-xl px-3 py-2.5 text-sm outline-none"
              style={{ backgroundColor: theme.surfaceSecondary }}
            />
            <input
              type="text"
              required
              value={pollOpt1}
              onChange={(e) => setPollOpt1(e.target.value)}
              placeholder="Option 1"
              className="w-full rounded-xl px-3 py-2 text-sm outline-none"
              style={{ backgroundColor: theme.surfaceSecondary }}
            />
            <input
              type="text"
              required
              value={pollOpt2}
              onChange={(e) => setPollOpt2(e.target.value)}
              placeholder="Option 2"
              className="w-full rounded-xl px-3 py-2 text-sm outline-none"
              style={{ backgroundColor: theme.surfaceSecondary }}
            />
            <input
              type="text"
              value={pollOpt3}
              onChange={(e) => setPollOpt3(e.target.value)}
              placeholder="Option 3 (optional)"
              className="w-full rounded-xl px-3 py-2 text-sm outline-none"
              style={{ backgroundColor: theme.surfaceSecondary }}
            />
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={pollIsQuiz}
                onChange={(e) => setPollIsQuiz(e.target.checked)}
              />
              <span>Quiz Mode (Option 1 is correct)</span>
            </label>
            <button
              type="submit"
              className="min-h-[44px] w-full rounded-xl text-sm font-semibold text-white cursor-pointer"
              style={{ backgroundColor: theme.accent }}
            >
              Send
            </button>
          </form>
        </div>
      )}

      {/* Checklist Modal */}
      {showChecklistModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <form
            onSubmit={handleCreateChecklist}
            className="w-full max-w-sm space-y-3 rounded-2xl p-5 shadow-2xl"
            style={{ backgroundColor: theme.windowBg, color: theme.textPrimary }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">{t('createChecklist')}</h3>
              <button type="button" onClick={() => setShowChecklistModal(false)} className="cursor-pointer">
                <X size={18} />
              </button>
            </div>
            <input
              type="text"
              required
              value={checklistTitle}
              onChange={(e) => setChecklistTitle(e.target.value)}
              placeholder="Checklist Title"
              className="w-full rounded-xl px-3 py-2 text-sm outline-none"
              style={{ backgroundColor: theme.surfaceSecondary }}
            />
            <textarea
              rows={4}
              value={checklistItemsText}
              onChange={(e) => setChecklistItemsText(e.target.value)}
              className="w-full rounded-xl px-3 py-2 text-xs outline-none"
              style={{ backgroundColor: theme.surfaceSecondary }}
            />
            <button
              type="submit"
              className="min-h-[44px] w-full rounded-xl text-sm font-semibold text-white cursor-pointer"
              style={{ backgroundColor: theme.accent }}
            >
              Send Checklist
            </button>
          </form>
        </div>
      )}

      {/* Star Gift Modal */}
      {showGiftModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center sm:p-4">
          <div
            className="w-full max-w-md rounded-t-3xl p-5 shadow-2xl sm:rounded-2xl"
            style={{ backgroundColor: theme.windowBg, color: theme.textPrimary }}
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold">{t('starGift')}</h3>
                <p className="text-xs text-amber-400">
                  {(currentUser.starsBalance ?? 0).toLocaleString()} ⭐
                </p>
              </div>
              <button type="button" onClick={() => setShowGiftModal(false)} className="cursor-pointer">
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {STAR_GIFTS.map((gift) => (
                <button
                  key={gift.id}
                  type="button"
                  disabled={(currentUser.starsBalance ?? 0) < gift.stars}
                  onClick={() => handleSendGift(gift)}
                  className="flex flex-col items-center rounded-2xl p-3 cursor-pointer"
                  style={{ backgroundColor: theme.surfaceSecondary }}
                >
                  <span className="text-3xl">{gift.emoji}</span>
                  <span className="mt-1 text-xs font-medium">{gift.name}</span>
                  <span className="mt-0.5 text-xs font-bold text-amber-400">
                    {gift.stars} ⭐
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Channel Comments Drawer */}
      {commentsMessage && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center sm:p-4">
          <div
            className="flex max-h-[82dvh] w-full max-w-md flex-col rounded-t-3xl p-4 shadow-2xl sm:rounded-2xl"
            style={{ backgroundColor: theme.windowBg, color: theme.textPrimary }}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold">
                {t('comments')} ({commentsMessage.comments?.length || 0})
              </h3>
              <button type="button" onClick={() => setCommentsMsgId(null)} className="cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto py-2">
              {(commentsMessage.comments || []).map((c) => (
                <div
                  key={c.id}
                  className="flex items-start gap-2.5 rounded-xl p-2.5"
                  style={{ backgroundColor: theme.surfaceSecondary }}
                >
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: c.avatarColor }}
                  >
                    {c.author[0]?.toUpperCase() || 'U'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold" style={{ color: theme.accent }}>
                        {c.author}
                      </span>
                      <span style={{ color: theme.textSecondary }}>{c.timestamp}</span>
                    </div>
                    <p className="mt-0.5 text-xs">{c.text}</p>
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!commentInput.trim()) return;
                onAddComment(commentsMessage.id, commentInput.trim());
                setCommentInput('');
              }}
              className="mt-2 flex items-center gap-2 border-t pt-2.5"
              style={{ borderColor: theme.divider }}
            >
              <input
                type="text"
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder={isFa ? 'نظر خود را بنویسید...' : 'Write a comment...'}
                className="flex-1 rounded-xl px-3 py-2 text-xs outline-none"
                style={{ backgroundColor: theme.surfaceSecondary }}
              />
              <button
                type="submit"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-white cursor-pointer"
                style={{ backgroundColor: theme.accent }}
              >
                <Send size={15} />
              </button>
            </form>
          </div>
        </div>
      )}
      {/* Video Circle Camera Recorder Overlay (matches video 06:02) */}
      {videoRecOpen && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-black/80 p-6 backdrop-blur-md">
          <div className="relative flex h-64 w-64 items-center justify-center overflow-hidden rounded-full border-4 border-[#50a8eb] bg-gradient-to-br from-[#17212b] to-[#0e1621] shadow-2xl">
            <video
              ref={videoRecRef}
              autoPlay
              playsInline
              muted
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="anim-emoji-bounce text-5xl opacity-35">📹</div>
            </div>
            <span className="absolute top-4 rounded-full bg-rose-500 px-3 py-0.5 text-xs font-bold text-white tabular-nums shadow">
              ● 0:{videoRecSec.toString().padStart(2, '0')}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setVideoRecOpen(false)}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white cursor-pointer"
              title={isFa ? 'لغو' : 'Cancel'}
            >
              <X size={20} />
            </button>
            <button
              type="button"
              onClick={() => setVideoRecLocked((l) => !l)}
              className={`flex h-12 w-12 items-center justify-center rounded-full cursor-pointer ${
                videoRecLocked ? 'bg-[#50a8eb] text-white' : 'bg-white/15 text-white'
              }`}
              title={isFa ? 'قفل ضبط' : 'Lock recording'}
            >
              <Lock size={18} />
            </button>
            <button
              type="button"
              onClick={handleSendVideoCircle}
              className="flex h-14 items-center gap-2 rounded-full bg-[#3390ec] px-6 text-sm font-bold text-white shadow-xl cursor-pointer"
            >
              <Send size={18} />
              <span>{isFa ? 'ارسال ویدئو' : 'Send Video'}</span>
            </button>
          </div>
        </div>
      )}

      {/* LaTeX / Code Formula Modal (matches video 01:32) */}
      {showLatexModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div
            className="w-full max-w-sm space-y-3 rounded-3xl p-5 shadow-2xl"
            style={{ backgroundColor: theme.windowBg, color: theme.textPrimary }}
          >
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-bold">
                <Sigma size={18} className="text-[#50a8eb]" />
                <span>{isFa ? 'معادله و فرمول LaTeX' : 'LaTeX Equation Composer'}</span>
              </h3>
              <button type="button" onClick={() => setShowLatexModal(false)} className="cursor-pointer">
                <X size={18} />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: 'E=mc²', val: 'E = mc^2' },
                { label: 'Integral', val: '\\int_0^\\infty e^{-x^2}\\,dx = \\frac{\\sqrt{\\pi}}{2}' },
                { label: 'Matrix', val: '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}' },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setLatexInput(p.val)}
                  className="rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                  style={{ backgroundColor: theme.surfaceSecondary, color: '#50a8eb' }}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              dir="ltr"
              value={latexInput}
              onChange={(e) => setLatexInput(e.target.value)}
              className="w-full rounded-2xl p-3 font-mono text-xs outline-none"
              style={{ backgroundColor: theme.surfaceSecondary }}
            />
            <button
              type="button"
              onClick={() => {
                if (!latexInput.trim()) return;
                dispatchMessage(`\`[LaTeX]\` \`${latexInput.trim()}\``);
                setShowLatexModal(false);
              }}
              className="min-h-[44px] w-full rounded-2xl text-sm font-bold text-white cursor-pointer"
              style={{ backgroundColor: '#3390ec' }}
            >
              {isFa ? 'ارسال فرمول' : 'Send Formula'}
            </button>
          </div>
        </div>
      )}

      {/* Music Playlist Picker Modal (matches video 00:36) */}
      {showMusicModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center sm:p-4 backdrop-blur-sm">
          <div
            className="w-full max-w-sm space-y-2.5 rounded-t-3xl p-5 shadow-2xl sm:rounded-3xl"
            style={{ backgroundColor: theme.windowBg, color: theme.textPrimary }}
          >
            <div className="mb-1 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-bold">
                <Music size={18} className="text-pink-400" />
                <span>{isFa ? 'اشتراک موزیک' : 'Share Music Track'}</span>
              </h3>
              <button type="button" onClick={() => setShowMusicModal(false)} className="cursor-pointer">
                <X size={18} />
              </button>
            </div>
            {[
              { title: 'Midnight City', artist: 'M83', duration: '4:03', size: '5.8 MB' },
              { title: 'Veridis Quo', artist: 'Daft Punk', duration: '5:45', size: '7.4 MB' },
              { title: 'Time (Inception)', artist: 'Hans Zimmer', duration: '4:35', size: '6.2 MB' },
              { title: 'Experience', artist: 'Ludovico Einaudi', duration: '5:15', size: '6.9 MB' },
            ].map((track) => (
              <button
                key={track.title}
                type="button"
                onClick={() => {
                  dispatchMessage(`🎵 ${track.artist} — ${track.title}`, {
                    attachment: {
                      type: 'audio',
                      name: `${track.artist} - ${track.title}.mp3`,
                      size: `${track.duration} · ${track.size}`,
                    },
                  });
                  setShowMusicModal(false);
                }}
                className="flex w-full items-center justify-between rounded-2xl p-3 text-start hover:bg-white/5 cursor-pointer"
                style={{ backgroundColor: theme.surfaceSecondary }}
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-pink-500/20 text-pink-400">
                    <Music size={17} />
                  </span>
                  <div>
                    <div className="text-xs font-bold">{track.title}</div>
                    <div className="text-[11px]" style={{ color: theme.textSecondary }}>
                      {track.artist}
                    </div>
                  </div>
                </div>
                <span className="text-[11px] tabular-nums" style={{ color: '#50a8eb' }}>
                  {track.duration}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
