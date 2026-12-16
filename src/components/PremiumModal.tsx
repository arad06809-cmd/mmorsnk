import React, { useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Crown,
  Languages,
  ListChecks,
  Mic,
  Palette,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react';
import { PREMIUM_STATUS_EMOJIS } from '../data/emojis';
import { Language, ServerUser, ThemePalette } from '../types';

interface PremiumModalProps {
  appName: string;
  theme: ThemePalette;
  lang: Language;
  currentUser: ServerUser;
  onClose: () => void;
  onTogglePremium: () => void;
  onSelectEmojiStatus: (emoji: string) => void;
}

export const PremiumModal: React.FC<PremiumModalProps> = ({
  appName,
  theme,
  lang,
  currentUser,
  onClose,
  onTogglePremium,
  onSelectEmojiStatus,
}) => {
  const isFa = lang === 'fa';
  const [slideIdx, setSlideIdx] = useState(0);

  const slides = [
    {
      icon: ListChecks,
      emoji: '☑️',
      gradient: 'linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)',
      title: isFa ? 'چک‌لیست‌های تعاملی و گروهی' : 'Collaborative Checklists',
      desc: isFa
        ? 'ساخت چک‌لیست در هر گفتگو با قابلیت تیک‌زدن آنی توسط اعضا'
        : 'Create interactive task lists in any chat with instant sync',
    },
    {
      icon: Briefcase,
      emoji: '💼',
      gradient: 'linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%)',
      title: isFa ? 'امکانات حساب تجاری' : 'Telegram Business Suite',
      desc: isFa
        ? 'ساعات کاری، پیام خوشامدگویی خودکار، پاسخ سریع و آدرس روی پروفایل'
        : 'Business hours, greeting & away auto-replies, and quick replies',
    },
    {
      icon: Palette,
      emoji: '🎨',
      gradient: 'linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%)',
      title: isFa ? 'رنگ نام و ایموجی وضعیت' : 'Profile Colors & Emoji Status',
      desc: isFa
        ? 'تغییر رنگ پاسخ‌ها، کاغذدیواری اختصاصی و نمایش ایموجی متحرک کنار نام'
        : 'Custom reply colors, profile wallpapers & animated emoji status',
    },
    {
      icon: Languages,
      emoji: '🌐',
      gradient: 'linear-gradient(135deg, #10b981 0%, #0ea5e9 100%)',
      title: isFa ? 'ترجمه آنی گفتگوها و کانال‌ها' : 'Real-Time Chat Translation',
      desc: isFa
        ? 'ترجمه خودکار تمام پیام‌ها و پست‌های کانال به فارسی و انگلیسی'
        : 'Translate entire chats and channels instantly in real time',
    },
    {
      icon: Mic,
      emoji: '🎙️',
      gradient: 'linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)',
      title: isFa ? 'تبدیل صدا و ویدئو به متن (→A)' : 'Voice & Video to Text (→A)',
      desc: isFa
        ? 'رونویسی فوری پیام‌های صوتی و ویدئوی دایره‌ای با یک لمس'
        : 'Instant transcription on any voice note or video message',
    },
    {
      icon: UploadCloud,
      emoji: '🚀',
      gradient: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
      title: isFa ? 'استیکرهای سه‌بعدی و فضای ۴ گیگابایتی' : '3D Stickers & 4 GB Uploads',
      desc: isFa
        ? 'ارسال فایل‌های حجیم تا ۴ گیگابایت با حداکثر سرعت دانلود'
        : '4 GB file uploads, faster downloads & exclusive 3D sticker packs',
    },
  ];

  const comparisonRows = [
    { label: isFa ? 'حجم مجاز ارسال فایل' : 'Max Upload Size', free: '2 GB', pro: '4 GB' },
    { label: isFa ? 'پوشه‌های گفتگو و سنجاق' : 'Folders & Pinned Chats', free: '10', pro: '2X' },
    { label: isFa ? 'تبدیل ویس و دایره به متن' : 'Voice-to-Text (→A)', free: 'Limited', pro: 'Unlimited' },
    { label: isFa ? 'ایموجی وضعیت و استیکر ۳D' : 'Emoji Status & 3D', free: '—', pro: 'Unlocked ✓' },
  ];

  const currentSlide = slides[slideIdx];
  const SlideIcon = currentSlide.icon;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 sm:items-center sm:p-4">
      <div
        className="flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl shadow-2xl sm:rounded-3xl"
        style={{
          backgroundColor: theme.windowBg,
          color: theme.textPrimary,
          border: `1px solid ${theme.divider}`,
        }}
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <div className="flex items-center gap-2">
            <Crown size={20} className="text-violet-400" />
            <h3 className="text-base font-bold">{appName} پرمیوم</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full cursor-pointer"
            style={{ backgroundColor: theme.surfaceSecondary, color: theme.textSecondary }}
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 pb-5">
          {/* Interactive Showcase Carousel (Video 00:37 - 01:26) */}
          <div
            className="relative flex flex-col items-center rounded-3xl p-5 text-center text-white shadow-xl"
            style={{ background: currentSlide.gradient }}
          >
            <button
              type="button"
              onClick={() => setSlideIdx((i) => (i - 1 + slides.length) % slides.length)}
              className="absolute start-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/25 cursor-pointer"
            >
              {isFa ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>
            <button
              type="button"
              onClick={() => setSlideIdx((i) => (i + 1) % slides.length)}
              className="absolute end-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/25 cursor-pointer"
            >
              {isFa ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
            </button>

            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 text-4xl shadow-inner">
              <span className="anim-emoji-bounce">{currentSlide.emoji}</span>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-base font-extrabold">
              <SlideIcon size={16} />
              <span>{currentSlide.title}</span>
            </div>
            <p className="mt-1 px-5 text-xs text-white/90">{currentSlide.desc}</p>

            {/* Dots */}
            <div className="mt-3.5 flex gap-1.5">
              {slides.map((s, idx) => (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === slideIdx ? 'w-5 bg-white' : 'w-1.5 bg-white/40'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Emoji Status Picker */}
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold" style={{ color: theme.textSecondary }}>
              <Sparkles size={13} className="text-violet-400" />
              <span>{isFa ? 'ایموجی وضعیت متحرک شما:' : 'Choose Animated Emoji Status:'}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {PREMIUM_STATUS_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => onSelectEmojiStatus(em)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-xl transition-transform active:scale-90 cursor-pointer"
                  style={{
                    backgroundColor:
                      currentUser.emojiStatus === em ? `${theme.accent}35` : theme.surfaceSecondary,
                    border:
                      currentUser.emojiStatus === em
                        ? `2px solid ${theme.accent}`
                        : '2px solid transparent',
                  }}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          {/* Free vs Premium 2X Comparison Table */}
          <div
            className="overflow-hidden rounded-2xl text-xs"
            style={{ backgroundColor: theme.surfaceSecondary, border: `1px solid ${theme.divider}` }}
          >
            <div
              className="grid grid-cols-3 px-3.5 py-2 font-bold"
              style={{ borderBottom: `1px solid ${theme.divider}` }}
            >
              <span>{isFa ? 'قابلیت' : 'Feature'}</span>
              <span className="text-center" style={{ color: theme.textSecondary }}>
                {isFa ? 'رایگان' : 'Free'}
              </span>
              <span className="text-center text-violet-400">
                {isFa ? 'پرمیوم 2X' : 'Premium 2X'}
              </span>
            </div>
            {comparisonRows.map((row) => (
              <div
                key={row.label}
                className="grid grid-cols-3 items-center px-3.5 py-2"
                style={{ borderBottom: `1px solid ${theme.divider}` }}
              >
                <span className="truncate">{row.label}</span>
                <span className="text-center tabular-nums" style={{ color: theme.textSecondary }}>
                  {row.free}
                </span>
                <span className="text-center font-bold text-emerald-400 tabular-nums">
                  {row.pro}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Sticky Gradient CTA */}
        <div className="p-4 pt-2" style={{ borderTop: `1px solid ${theme.divider}` }}>
          <button
            type="button"
            onClick={onTogglePremium}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl text-sm font-bold text-white shadow-lg cursor-pointer"
            style={{
              background: currentUser.isPremium
                ? 'linear-gradient(90deg, #10b981, #0ea5e9)'
                : 'linear-gradient(90deg, #6366f1, #a855f7, #ec4899)',
            }}
          >
            <CheckCircle2 size={18} />
            <span>
              {currentUser.isPremium
                ? isFa
                  ? 'همه امکانات پرمیوم فعال است ✓'
                  : 'Premium Unlocked ✓ (Tap to Toggle)'
                : isFa
                  ? 'فعال‌سازی فوری پرمیوم'
                  : 'Activate Premium Now'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
