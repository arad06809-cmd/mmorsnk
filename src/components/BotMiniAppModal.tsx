import React, { useState } from 'react';
import { Bot, Check, Copy, Gamepad2, Plus, Rocket, Sparkles, Star, X } from 'lucide-react';
import { BotConfig, Language, ThemePalette } from '../types';
import { apiFetch } from '../utils/api';

interface BotMiniAppModalProps {
  open: boolean;
  initialTab?: 'studio' | 'miniapp';
  theme: ThemePalette;
  lang: Language;
  bots: BotConfig[];
  starsBalance: number;
  onBotCreated: (bot: BotConfig) => void;
  onTopUpStars: (amount: number) => void;
  onOpenBotChat: (botId: string) => void;
  onClose: () => void;
}

export const BotMiniAppModal: React.FC<BotMiniAppModalProps> = ({
  open,
  initialTab = 'studio',
  theme,
  lang,
  bots,
  starsBalance,
  onBotCreated,
  onTopUpStars,
  onOpenBotChat,
  onClose,
}) => {
  const [tab, setTab] = useState<'studio' | 'miniapp'>(initialTab);
  const [botName, setBotName] = useState('');
  const [botUsername, setBotUsername] = useState('');
  const [botDesc, setBotDesc] = useState('');
  const [cmdText, setCmdText] = useState('/start');
  const [cmdReply, setCmdReply] = useState('Welcome to my custom نکسو Bot!');
  const [miniAppTitle, setMiniAppTitle] = useState('TON Star Clicker');
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  // Interactive Mini App state
  const [tapScore, setTapScore] = useState(0);

  if (!open) return null;
  const isFa = lang === 'fa';

  const handleCreateBot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!botName.trim() || !botUsername.trim()) return;
    setCreating(true);
    try {
      const res = await apiFetch<{ bot: BotConfig }>('/api/bots', {
        method: 'POST',
        json: {
          name: botName.trim(),
          username: botUsername.trim(),
          description: botDesc.trim() || 'Custom Telegram Bot',
          commands: [
            { command: cmdText.trim() || '/start', description: 'Run bot', reply: cmdReply },
            { command: '/help', description: 'Help info', reply: `Bot @${botUsername} help menu.` },
          ],
          inlineButtons: [
            { label: `🚀 Open ${miniAppTitle}`, callbackData: 'open_mini_app', reply: 'Opening Mini App...' },
          ],
          miniAppTitle: miniAppTitle.trim() || undefined,
        },
      });
      onBotCreated(res.bot);
      setBotName('');
      setBotUsername('');
      setBotDesc('');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3">
      <div
        className="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl shadow-2xl"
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
            <Bot size={20} style={{ color: theme.accent }} />
            <h3 className="text-base font-bold">
              {isFa ? 'ربات‌ساز (BotFather) و مینی‌اپ‌ها' : 'Bot Studio & Mini Apps'}
            </h3>
          </div>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X size={19} />
          </button>
        </div>

        <div className="flex gap-2 px-4 py-2" style={{ borderBottom: `1px solid ${theme.divider}` }}>
          <button
            type="button"
            onClick={() => setTab('studio')}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: tab === 'studio' ? `${theme.accent}28` : theme.surfaceSecondary,
              color: tab === 'studio' ? theme.accent : theme.textSecondary,
            }}
          >
            <Bot size={14} /> {isFa ? 'مدیریت ربات‌ها' : 'BotFather Studio'}
          </button>
          <button
            type="button"
            onClick={() => setTab('miniapp')}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: tab === 'miniapp' ? `${theme.accent}28` : theme.surfaceSecondary,
              color: tab === 'miniapp' ? theme.accent : theme.textSecondary,
            }}
          >
            <Rocket size={14} /> {isFa ? 'مینی‌اپ داخلی' : 'Live Mini App'}
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
          {tab === 'studio' ? (
            <>
              <form
                onSubmit={handleCreateBot}
                className="space-y-2.5 rounded-2xl p-3.5"
                style={{ backgroundColor: theme.surfaceSecondary }}
              >
                <div className="flex items-center gap-1.5 font-bold">
                  <Plus size={14} style={{ color: theme.accent }} />
                  <span>{isFa ? 'ساخت ربات جدید' : 'Create New Bot'}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={botName}
                    onChange={(e) => setBotName(e.target.value)}
                    placeholder={isFa ? 'نام ربات' : 'Bot Name'}
                    className="rounded-xl px-3 py-2 outline-none"
                    style={{ backgroundColor: theme.windowBg }}
                  />
                  <input
                    type="text"
                    required
                    value={botUsername}
                    onChange={(e) => setBotUsername(e.target.value)}
                    placeholder="my_nokso_bot"
                    className="rounded-xl px-3 py-2 outline-none"
                    style={{ backgroundColor: theme.windowBg }}
                  />
                </div>
                <input
                  type="text"
                  value={botDesc}
                  onChange={(e) => setBotDesc(e.target.value)}
                  placeholder={isFa ? 'توضیحات ربات...' : 'Bot description...'}
                  className="w-full rounded-xl px-3 py-2 outline-none"
                  style={{ backgroundColor: theme.windowBg }}
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={cmdText}
                    onChange={(e) => setCmdText(e.target.value)}
                    placeholder="/start"
                    className="rounded-xl px-3 py-2 font-mono outline-none"
                    style={{ backgroundColor: theme.windowBg }}
                  />
                  <input
                    type="text"
                    value={cmdReply}
                    onChange={(e) => setCmdReply(e.target.value)}
                    placeholder="Auto-reply message"
                    className="col-span-2 rounded-xl px-3 py-2 outline-none"
                    style={{ backgroundColor: theme.windowBg }}
                  />
                </div>
                <input
                  type="text"
                  value={miniAppTitle}
                  onChange={(e) => setMiniAppTitle(e.target.value)}
                  placeholder="Mini App Title (optional)"
                  className="w-full rounded-xl px-3 py-2 outline-none"
                  style={{ backgroundColor: theme.windowBg }}
                />
                <button
                  type="submit"
                  disabled={creating}
                  className="min-h-[42px] w-full rounded-xl font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: theme.accent }}
                >
                  {creating ? '...' : isFa ? 'ساخت ربات و دریافت توکن API' : 'Generate Bot & API Token'}
                </button>
              </form>

              <div className="space-y-2.5">
                {bots.map((b) => (
                  <div
                    key={b.id}
                    className="space-y-2 rounded-2xl p-3.5"
                    style={{ backgroundColor: theme.surfaceSecondary }}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-bold">{b.name}</div>
                        <div style={{ color: theme.accent }}>@{b.username}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onOpenBotChat(b.id);
                          onClose();
                        }}
                        className="rounded-xl px-3 py-1.5 font-semibold text-white cursor-pointer"
                        style={{ backgroundColor: theme.accent }}
                      >
                        {isFa ? 'شروع گفتگو' : 'Open Chat'}
                      </button>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-black/25 px-2.5 py-1.5 font-mono text-[11px]">
                      <span className="truncate">{b.token}</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(b.token);
                          setCopiedToken(b.id);
                          setTimeout(() => setCopiedToken(null), 1500);
                        }}
                        className="ms-2 shrink-0 cursor-pointer"
                      >
                        {copiedToken === b.id ? <Check size={13} /> : <Copy size={13} />}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-4">
              {/* Interactive Mini App Sandbox */}
              <div
                className="flex flex-col items-center rounded-3xl p-6 text-center text-white shadow-xl"
                style={{
                  background: 'linear-gradient(155deg, #162447 0%, #1f4068 55%, #e43f5a 100%)',
                }}
              >
                <div className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold">
                  <Gamepad2 size={14} />
                  <span>نکسو Mini App · WebApp SDK</span>
                </div>
                <h4 className="mt-3 text-xl font-bold">TON & Star Tapper</h4>
                <p className="mt-1 text-xs text-white/80">
                  {isFa
                    ? 'با هر ۱۰ ضربه روی الماس، ۱۰ ستاره واقعی به موجودی شما اضافه می‌شود!'
                    : 'Tap the crystal! Every 10 taps claims +10 real Stars to your account.'}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    const next = tapScore + 1;
                    setTapScore(next);
                    if (next % 10 === 0) {
                      onTopUpStars(10);
                    }
                  }}
                  className="my-5 flex h-28 w-28 items-center justify-center rounded-full bg-white/20 text-6xl shadow-2xl transition-transform active:scale-90 cursor-pointer"
                >
                  💎
                </button>

                <div className="flex w-full items-center justify-between rounded-2xl bg-black/30 px-4 py-2.5">
                  <div>
                    <div className="text-[10px] text-white/70">Session Taps</div>
                    <div className="text-base font-bold tabular-nums">{tapScore}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-white/70">Your Stars</div>
                    <div className="flex items-center gap-1 text-base font-bold text-amber-300 tabular-nums">
                      <Star size={14} className="fill-amber-300" /> {starsBalance.toLocaleString()}
                    </div>
                  </div>
                  <Sparkles size={20} className="text-sky-300" />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
