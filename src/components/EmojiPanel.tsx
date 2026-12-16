import React, { useMemo, useState } from 'react';
import { Plus, Search, Sparkles } from 'lucide-react';
import {
  ANIMATED_EMOJIS,
  AnimatedEmojiItem,
  REGULAR_EMOJI_CATEGORIES,
  STICKERS_3D,
} from '../data/emojis';
import { Language, ThemePalette } from '../types';
import { Sticker3D } from './Sticker3D';

export interface GifCardItem {
  id: string;
  label: string;
  emoji: string;
  gradient: string;
  anim: string;
}

export const GIF_CATALOG: GifCardItem[] = [
  { id: 'gif-rocket', label: 'To The Moon', emoji: '🚀', gradient: 'linear-gradient(135deg,#0f2027,#2c5364)', anim: 'anim-emoji-bounce' },
  { id: 'gif-party', label: 'Celebration', emoji: '🥳', gradient: 'linear-gradient(135deg,#667eea,#764ba2)', anim: 'anim-emoji-wiggle' },
  { id: 'gif-fire', label: 'Lit Vibes', emoji: '🔥', gradient: 'linear-gradient(135deg,#ff4b1f,#ff9068)', anim: 'anim-emoji-flame' },
  { id: 'gif-love', label: 'Heart Beat', emoji: '❤️‍🔥', gradient: 'linear-gradient(135deg,#d91b5c,#ff6b8b)', anim: 'anim-emoji-heart' },
  { id: 'gif-diamond', label: 'Diamond Hands', emoji: '💎', gradient: 'linear-gradient(135deg,#0072ff,#00c6ff)', anim: 'anim-emoji-spin' },
  { id: 'gif-cat', label: 'Cool Vibes', emoji: '😎', gradient: 'linear-gradient(135deg,#11998e,#38ef7d)', anim: 'anim-emoji-bounce' },
  { id: 'gif-star', label: 'Golden Star', emoji: '⭐', gradient: 'linear-gradient(135deg,#f59e0b,#b45309)', anim: 'anim-emoji-spin' },
  { id: 'gif-clap', label: 'Applause', emoji: '👏', gradient: 'linear-gradient(135deg,#4f46e5,#06b6d4)', anim: 'anim-emoji-wiggle' },
  { id: 'gif-crown', label: 'King Mode', emoji: '👑', gradient: 'linear-gradient(135deg,#7c3aed,#db2777)', anim: 'anim-emoji-bounce' },
];

interface EmojiPanelProps {
  theme: ThemePalette;
  lang: Language;
  onInsertEmoji: (emoji: string) => void;
  onSendAnimatedEmoji: (item: AnimatedEmojiItem) => void;
  onSend3DSticker: (stickerId: string, customLabel?: string) => void;
  onSendGif: (gif: GifCardItem) => void;
}

type BottomTab = 'emojis' | 'gifs' | 'stickers';

export const EmojiPanel: React.FC<EmojiPanelProps> = ({
  theme,
  lang,
  onInsertEmoji,
  onSendAnimatedEmoji,
  onSend3DSticker,
  onSendGif,
}) => {
  const [bottomTab, setBottomTab] = useState<BottomTab>('emojis');
  const [catId, setCatId] = useState<string>('animated');
  const [search, setSearch] = useState('');
  const [sendAsBigAnim, setSendAsBigAnim] = useState(false);
  const [customMakerOpen, setCustomMakerOpen] = useState(false);
  const [customEmoji, setCustomEmoji] = useState('⚡');
  const [customLabel, setCustomLabel] = useState('Custom Pack');
  const [customStickers, setCustomStickers] = useState<{ id: string; emoji: string; label: string }[]>([]);

  const isFa = lang === 'fa';
  const activeCategory =
    REGULAR_EMOJI_CATEGORIES.find((c) => c.id === catId) || REGULAR_EMOJI_CATEGORIES[0];

  const filteredGifs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return GIF_CATALOG;
    return GIF_CATALOG.filter((g) => g.label.toLowerCase().includes(q));
  }, [search]);

  const filteredAnimated = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return ANIMATED_EMOJIS;
    return ANIMATED_EMOJIS.filter((a) => a.label.toLowerCase().includes(q) || a.emoji.includes(q));
  }, [search]);

  const handleAddCustomSticker = () => {
    if (!customEmoji.trim()) return;
    setCustomStickers((prev) => [
      {
        id: `custom:${customEmoji.trim()}:${customLabel.trim() || 'Sticker'}`,
        emoji: customEmoji.trim(),
        label: customLabel.trim() || 'Custom',
      },
      ...prev,
    ]);
    setCustomMakerOpen(false);
  };

  return (
    <div
      className="relative flex h-80 flex-col select-none"
      style={{
        backgroundColor: theme.isDark ? '#17212b' : theme.messagePanelBg,
        borderTop: `1px solid ${theme.divider}`,
        color: theme.textPrimary,
      }}
    >
      {/* Top Search & Mode Strip (matches video 01:42 - 02:09) */}
      <div className="flex items-center gap-2 px-3 pt-2.5 pb-1.5">
        <div
          className="flex flex-1 items-center gap-2 rounded-full px-3.5 py-1.5"
          style={{ backgroundColor: theme.isDark ? '#242f3d' : theme.surfaceSecondary }}
        >
          <Search size={14} style={{ color: theme.textSecondary }} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              bottomTab === 'gifs'
                ? isFa
                  ? 'جستجوی گیف...'
                  : 'Search GIFs...'
                : isFa
                  ? 'جستجو'
                  : 'Search'
            }
            className="w-full bg-transparent text-xs outline-none"
          />
          <Sparkles size={13} className="text-[#50a8eb]" />
        </div>

        {bottomTab === 'emojis' && (
          <button
            type="button"
            onClick={() => setSendAsBigAnim((v) => !v)}
            className="shrink-0 rounded-full px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
            style={{
              backgroundColor: sendAsBigAnim ? `${theme.accent}30` : theme.surfaceSecondary,
              color: sendAsBigAnim ? '#50a8eb' : theme.textSecondary,
            }}
            title={isFa ? 'ارسال تکی بزرگ متحرک' : 'Send Big Animated Emoji'}
          >
            {sendAsBigAnim ? (isFa ? '✨ ارسال بزرگ' : '✨ Big') : isFa ? 'متن' : 'Inline'}
          </button>
        )}
      </div>

      {/* Category Icon Strip for Emojis */}
      {bottomTab === 'emojis' && (
        <div className="flex items-center gap-1 overflow-x-auto px-3 pb-1.5 no-scrollbar">
          <button
            type="button"
            onClick={() => setCatId('animated')}
            className="shrink-0 rounded-full px-3 py-1 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: catId === 'animated' ? `${theme.accent}28` : 'transparent',
              color: catId === 'animated' ? '#50a8eb' : theme.textSecondary,
            }}
          >
            ✨ {isFa ? 'متحرک' : 'Animated'}
          </button>
          {REGULAR_EMOJI_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCatId(cat.id)}
              className="shrink-0 rounded-full px-2.5 py-1 text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: catId === cat.id ? `${theme.accent}28` : 'transparent',
                color: catId === cat.id ? '#50a8eb' : theme.textSecondary,
              }}
            >
              {cat.label}
            </button>
          ))}
        </div>
      )}

      {/* Main Grid Area */}
      <div className="flex-1 overflow-y-auto px-3 pb-16">
        {bottomTab === 'emojis' && catId === 'animated' && (
          <div className="grid grid-cols-4 gap-2 pt-1 sm:grid-cols-6">
            {filteredAnimated.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSendAnimatedEmoji(item)}
                className="flex flex-col items-center justify-center gap-1 rounded-2xl p-2 transition-colors hover:bg-white/5 cursor-pointer"
                style={{ backgroundColor: theme.isDark ? '#1e2c3a' : theme.surfaceSecondary }}
              >
                <span className={`${item.animClass} text-3xl`}>{item.emoji}</span>
                <span className="max-w-full truncate text-[10px]" style={{ color: theme.textSecondary }}>
                  {item.label}
                </span>
              </button>
            ))}
          </div>
        )}

        {bottomTab === 'emojis' && catId !== 'animated' && (
          <div className="grid grid-cols-8 gap-1 pt-1">
            {activeCategory.emojis.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() =>
                  sendAsBigAnim
                    ? onSendAnimatedEmoji({
                        id: `anim-${em}`,
                        emoji: em,
                        label: em,
                        animClass: 'anim-emoji-bounce',
                      })
                    : onInsertEmoji(em)
                }
                className="flex h-10 items-center justify-center rounded-xl text-2xl transition-transform active:scale-125 hover:bg-white/5 cursor-pointer"
              >
                {em}
              </button>
            ))}
          </div>
        )}

        {bottomTab === 'gifs' && (
          <div className="grid grid-cols-3 gap-2 pt-1">
            {filteredGifs.map((gif) => (
              <button
                key={gif.id}
                type="button"
                onClick={() => onSendGif(gif)}
                className="flex h-24 flex-col items-center justify-center rounded-2xl p-2 text-white shadow cursor-pointer transition-transform active:scale-95"
                style={{ background: gif.gradient }}
              >
                <span className={`${gif.anim} text-3xl`}>{gif.emoji}</span>
                <span className="mt-1 text-[10px] font-bold">{gif.label}</span>
              </button>
            ))}
          </div>
        )}

        {bottomTab === 'stickers' && (
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-semibold" style={{ color: theme.textSecondary }}>
                {isFa ? 'استیکرهای سه‌بعدی پرمیوم' : '3D Stickers & Custom Maker'}
              </span>
              <button
                type="button"
                onClick={() => setCustomMakerOpen((o) => !o)}
                className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                style={{ backgroundColor: `${theme.accent}25`, color: '#50a8eb' }}
              >
                <Plus size={12} /> {isFa ? 'ساخت استیکر' : 'Make Sticker'}
              </button>
            </div>

            {customMakerOpen && (
              <div
                className="mb-3 flex flex-wrap items-center gap-2 rounded-2xl p-2"
                style={{ backgroundColor: theme.surfaceSecondary }}
              >
                <input
                  type="text"
                  value={customEmoji}
                  onChange={(e) => setCustomEmoji(e.target.value)}
                  className="w-12 rounded-xl px-2 py-1 text-center text-lg outline-none"
                  style={{ backgroundColor: theme.windowBg }}
                />
                <input
                  type="text"
                  value={customLabel}
                  onChange={(e) => setCustomLabel(e.target.value)}
                  placeholder="Label"
                  className="min-w-0 flex-1 rounded-xl px-2.5 py-1.5 text-xs outline-none"
                  style={{ backgroundColor: theme.windowBg }}
                />
                <button
                  type="button"
                  onClick={handleAddCustomSticker}
                  className="rounded-xl px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: theme.accent }}
                >
                  {isFa ? 'افزودن' : 'Add'}
                </button>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              {customStickers.map((cs) => (
                <button
                  key={cs.id}
                  type="button"
                  onClick={() => onSend3DSticker('s3d-star', `${cs.emoji} ${cs.label}`)}
                  className="flex flex-col items-center gap-1 rounded-2xl p-2 cursor-pointer"
                  style={{ backgroundColor: theme.surfaceSecondary }}
                >
                  <span className="anim-3d-sticker text-4xl">{cs.emoji}</span>
                  <span className="truncate text-[10px] font-medium" style={{ color: '#50a8eb' }}>
                    {cs.label}
                  </span>
                </button>
              ))}

              {STICKERS_3D.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onSend3DSticker(s.id)}
                  className="flex flex-col items-center gap-1.5 rounded-2xl p-2 transition-transform active:scale-95 hover:bg-white/5 cursor-pointer"
                  style={{ backgroundColor: theme.isDark ? '#1e2c3a' : theme.surfaceSecondary }}
                >
                  <Sticker3D stickerId={s.id} size="sm" />
                  <span className="text-[11px] font-medium" style={{ color: theme.textSecondary }}>
                    {s.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Floating Liquid Glass Pill Switcher (اموجی‌ها | گیف‌ها | استیکرها) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-2.5 flex justify-center px-4">
        <div
          className={`pointer-events-auto flex items-center gap-1 rounded-full p-1 ${
            theme.isDark ? 'tg-glass-pill' : 'tg-glass-light'
          }`}
        >
          {(
            [
              { id: 'emojis', label: isFa ? 'اموجی‌ها' : 'Emojis' },
              { id: 'gifs', label: isFa ? 'گیف‌ها' : 'GIFs' },
              { id: 'stickers', label: isFa ? 'استیکرها' : 'Stickers' },
            ] as { id: BottomTab; label: string }[]
          ).map((t) => {
            const active = bottomTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setBottomTab(t.id)}
                className="rounded-full px-4 py-1.5 text-xs font-bold transition-all cursor-pointer"
                style={{
                  backgroundColor: active
                    ? theme.isDark
                      ? 'rgba(255,255,255,0.14)'
                      : `${theme.accent}20`
                    : 'transparent',
                  color: active ? (theme.isDark ? '#ffffff' : theme.accent) : theme.textSecondary,
                }}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
