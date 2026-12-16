import React, { useEffect, useState } from 'react';
import { Eye, Heart, Link2, MapPin, Music, Plus, Send, Star, Users, X } from 'lucide-react';
import { Language, ServerStory, ThemePalette } from '../types';
import { createTranslator } from '../utils/i18n';

interface StoriesBarProps {
  theme: ThemePalette;
  lang: Language;
  currentUserId: string;
  stories: ServerStory[];
  externalCreateSignal?: number;
  onViewStory: (storyId: string) => void;
  onAddStory: (payload: {
    caption: string;
    emoji: string;
    bgGradient: string;
    musicTitle?: string;
    linkUrl?: string;
    locationLabel?: string;
    audience: 'everyone' | 'contacts' | 'close_friends';
  }) => void;
  onLikeStory: (storyId: string) => void;
  onStarStory: (storyId: string) => void;
  onOpenLink?: (url: string) => void;
}

const GRADIENTS = [
  'linear-gradient(160deg, #1b2838 0%, #2b5278 65%, #3390ec 100%)',
  'linear-gradient(155deg, #2d142c 0%, #801336 55%, #ee4540 100%)',
  'linear-gradient(155deg, #0f2027 0%, #203a43 55%, #2c5364 100%)',
  'linear-gradient(155deg, #1e130c 0%, #9a8478 100%)',
  'linear-gradient(155deg, #3a1c71 0%, #d76d77 55%, #ffaf7b 100%)',
];

export const StoriesBar: React.FC<StoriesBarProps> = ({
  theme,
  lang,
  currentUserId,
  stories,
  externalCreateSignal,
  onViewStory,
  onAddStory,
  onLikeStory,
  onStarStory,
  onOpenLink,
}) => {
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [caption, setCaption] = useState('');
  const [emoji, setEmoji] = useState('🔥');
  const [bgGradient, setBgGradient] = useState(GRADIENTS[0]);
  const [musicTitle, setMusicTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [locationLabel, setLocationLabel] = useState('');
  const [audience, setAudience] = useState<'everyone' | 'contacts' | 'close_friends'>('everyone');

  useEffect(() => {
    if (externalCreateSignal && externalCreateSignal > 0) {
      setCreating(true);
    }
  }, [externalCreateSignal]);

  const t = createTranslator(lang);
  const activeStory = stories.find((s) => s.id === activeStoryId) || null;

  const handleOpen = (story: ServerStory) => {
    setActiveStoryId(story.id);
    onViewStory(story.id);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!caption.trim()) return;
    onAddStory({
      caption: caption.trim(),
      emoji,
      bgGradient,
      musicTitle: musicTitle.trim() || undefined,
      linkUrl: linkUrl.trim() || undefined,
      locationLabel: locationLabel.trim() || undefined,
      audience,
    });
    setCaption('');
    setMusicTitle('');
    setLinkUrl('');
    setLocationLabel('');
    setCreating(false);
  };

  return (
    <>
      <div
        className="flex items-center gap-3 overflow-x-auto px-3 py-2 no-scrollbar"
        style={{ borderBottom: `1px solid ${theme.divider}` }}
      >
        {/* My Story */}
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="flex shrink-0 flex-col items-center gap-1 cursor-pointer"
        >
          <div className="relative flex h-12 w-12 items-center justify-center rounded-full border-2 border-dashed border-sky-400/70 bg-sky-500/10 transition-transform active:scale-95">
            <Plus size={20} style={{ color: theme.accent }} />
          </div>
          <span
            className="max-w-[58px] truncate text-[11px]"
            style={{ color: theme.textSecondary }}
          >
            {t('myStory')}
          </span>
        </button>

        {stories.map((st) => {
          const viewed = st.viewerIds.includes(currentUserId);
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => handleOpen(st)}
              className="flex shrink-0 flex-col items-center gap-1 cursor-pointer"
            >
              <div
                className="rounded-full p-[2px]"
                style={{
                  background: viewed
                    ? 'rgba(126,144,163,0.4)'
                    : st.audience === 'close_friends'
                      ? 'linear-gradient(135deg, #22c55e, #10b981)'
                      : 'linear-gradient(135deg, #34aadc, #8e54e9, #ff5e7e)',
                }}
              >
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-full border-2 text-xs font-bold text-white"
                  style={{
                    backgroundColor: st.avatarColor,
                    borderColor: theme.sidebarBg,
                  }}
                >
                  {st.initials}
                </div>
              </div>
              <span
                className="max-w-[58px] truncate text-[11px]"
                style={{ color: viewed ? theme.textSecondary : theme.textPrimary }}
              >
                {st.authorName}
              </span>
            </button>
          );
        })}
      </div>

      {/* Fullscreen Story Viewer */}
      {activeStory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-2 sm:p-6">
          <div
            className="relative flex h-full max-h-[760px] w-full max-w-[420px] flex-col justify-between overflow-hidden rounded-3xl p-5 text-white shadow-2xl"
            style={{ background: activeStory.bgGradient }}
          >
            <div>
              <div className="mb-3 h-1 w-full overflow-hidden rounded-full bg-white/30">
                <div className="h-full w-full bg-white" />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold"
                    style={{ backgroundColor: activeStory.avatarColor }}
                  >
                    {activeStory.initials}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-semibold">
                      <span>{activeStory.authorName}</span>
                      <span className="rounded-full bg-black/25 px-1.5 py-0.5 text-[10px]">
                        {activeStory.audience}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-white/75">
                      <span>
                        {new Date(activeStory.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      <span className="flex items-center gap-1">
                        <Eye size={11} /> {activeStory.viewerIds.length}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveStoryId(null)}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-black/25 cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="flex flex-col items-center px-4 text-center">
              <div className="anim-emoji-bounce text-7xl">{activeStory.emoji}</div>
              <p className="mt-6 text-lg font-medium leading-relaxed text-white drop-shadow">
                {activeStory.caption}
              </p>

              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {activeStory.musicTitle && (
                  <span className="flex items-center gap-1.5 rounded-full bg-black/35 px-3 py-1 text-xs">
                    <Music size={12} /> {activeStory.musicTitle}
                  </span>
                )}
                {activeStory.locationLabel && (
                  <span className="flex items-center gap-1.5 rounded-full bg-black/35 px-3 py-1 text-xs">
                    <MapPin size={12} /> {activeStory.locationLabel}
                  </span>
                )}
                {activeStory.linkUrl && (
                  <button
                    type="button"
                    onClick={() => onOpenLink?.(activeStory.linkUrl!)}
                    className="flex items-center gap-1.5 rounded-full bg-white/25 px-3 py-1 text-xs font-semibold cursor-pointer"
                  >
                    <Link2 size={12} /> Open Link
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onLikeStory(activeStory.id)}
                className="flex min-h-[44px] items-center gap-1.5 rounded-full bg-black/35 px-4 py-2 text-xs font-semibold backdrop-blur-sm cursor-pointer"
              >
                <Heart
                  size={17}
                  className={
                    activeStory.likedByIds.includes(currentUserId)
                      ? 'fill-rose-500 text-rose-500'
                      : 'text-white'
                  }
                />
                <span>{activeStory.likedByIds.length}</span>
              </button>

              <button
                type="button"
                onClick={() => onStarStory(activeStory.id)}
                className="flex min-h-[44px] items-center gap-1.5 rounded-full bg-amber-500/30 px-4 py-2 text-xs font-semibold text-amber-200 backdrop-blur-sm cursor-pointer"
              >
                <Star size={16} className="fill-amber-300 text-amber-300" />
                <span>+5 ⭐ ({activeStory.starsReceived})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveStoryId(null)}
                className="flex min-h-[44px] items-center rounded-full bg-white/20 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                {lang === 'fa' ? 'بستن' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rich Story Creator Modal */}
      {creating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-sm space-y-3 rounded-3xl p-5 shadow-2xl"
            style={{
              backgroundColor: theme.windowBg,
              color: theme.textPrimary,
              border: `1px solid ${theme.divider}`,
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">
                {lang === 'fa' ? 'انتشار استوری جدید' : 'Post a Story'}
              </h3>
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="p-1 cursor-pointer"
                style={{ color: theme.textSecondary }}
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex gap-1.5">
              {['🔥', '💎', '🚀', '🥳', '❤️', '⭐', '🎧'].map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setEmoji(em)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-lg cursor-pointer"
                  style={{
                    backgroundColor: emoji === em ? `${theme.accent}35` : theme.surfaceSecondary,
                  }}
                >
                  {em}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              {GRADIENTS.map((g, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setBgGradient(g)}
                  className="h-7 flex-1 rounded-lg cursor-pointer"
                  style={{
                    background: g,
                    outline: bgGradient === g ? `2px solid ${theme.accent}` : 'none',
                  }}
                />
              ))}
            </div>

            <input
              type="text"
              required
              autoFocus
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder={lang === 'fa' ? 'متن استوری...' : 'Write a story caption...'}
              className="w-full rounded-xl px-3.5 py-2.5 text-sm outline-none"
              style={{ backgroundColor: theme.surfaceSecondary }}
            />

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={musicTitle}
                onChange={(e) => setMusicTitle(e.target.value)}
                placeholder={lang === 'fa' ? '🎵 نام موزیک' : '🎵 Music tag'}
                className="rounded-xl px-3 py-2 text-xs outline-none"
                style={{ backgroundColor: theme.surfaceSecondary }}
              />
              <input
                type="text"
                value={locationLabel}
                onChange={(e) => setLocationLabel(e.target.value)}
                placeholder={lang === 'fa' ? '📍 موقعیت مکانی' : '📍 Location'}
                className="rounded-xl px-3 py-2 text-xs outline-none"
                style={{ backgroundColor: theme.surfaceSecondary }}
              />
            </div>

            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://... (Story Link)"
              className="w-full rounded-xl px-3 py-2 text-xs outline-none"
              style={{ backgroundColor: theme.surfaceSecondary }}
            />

            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-1" style={{ color: theme.textSecondary }}>
                <Users size={13} /> {lang === 'fa' ? 'حریم خصوصی:' : 'Audience:'}
              </span>
              <select
                value={audience}
                onChange={(e) =>
                  setAudience(e.target.value as 'everyone' | 'contacts' | 'close_friends')
                }
                className="rounded-lg px-2.5 py-1.5 text-xs outline-none"
                style={{ backgroundColor: theme.surfaceSecondary }}
              >
                <option value="everyone">{lang === 'fa' ? 'همه' : 'Everyone'}</option>
                <option value="contacts">{lang === 'fa' ? 'مخاطبین' : 'Contacts'}</option>
                <option value="close_friends">{lang === 'fa' ? 'دوستان نزدیک' : 'Close Friends'}</option>
              </select>
            </div>

            <button
              type="submit"
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold text-white cursor-pointer"
              style={{ backgroundColor: theme.accent }}
            >
              <Send size={16} />
              <span>{lang === 'fa' ? 'انتشار استوری' : 'Share Story'}</span>
            </button>
          </form>
        </div>
      )}
    </>
  );
};
