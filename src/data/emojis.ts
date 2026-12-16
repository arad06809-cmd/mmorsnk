export interface EmojiCategory {
  id: string;
  label: string;
  emojis: string[];
}

export const REGULAR_EMOJI_CATEGORIES: EmojiCategory[] = [
  {
    id: 'smileys',
    label: 'Smileys',
    emojis: [
      '😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂',
      '🙂', '😉', '😊', '😇', '🥰', '😍', '🤩', '😘',
      '😋', '😛', '😜', '🤪', '🤨', '🧐', '🤓', '😎',
      '🥳', '😏', '😒', '😞', '😔', '😟', '😕', '🙁',
      '🥺', '😢', '😭', '😤', '😠', '😡', '🤯', '😳',
      '🥵', '🥶', '😱', '😨', '🤗', '🤔', '🤭', '🤫',
    ],
  },
  {
    id: 'gestures',
    label: 'Gestures',
    emojis: [
      '👍', '👎', '👌', '🤌', '✌️', '🤞', '🤟', '🤘',
      '🤙', '👋', '🤚', '🖐️', '✋', '👏', '🙌', '🫶',
      '🤝', '🙏', '💪', '✍️', '🫡', '🫰', '☝️', '👆',
    ],
  },
  {
    id: 'hearts',
    label: 'Hearts & Stars',
    emojis: [
      '❤️', '🩷', '🧡', '💛', '💚', '💙', '🩵', '💜',
      '🖤', '🤍', '💔', '❤️‍🔥', '💖', '💘', '💝', '✨',
      '⭐', '🌟', '💫', '🔥', '💥', '⚡', '💎', '👑',
    ],
  },
  {
    id: 'objects',
    label: 'Fun & Tech',
    emojis: [
      '🚀', '🎉', '🎊', '🎁', '🏆', '🥇', '🎯', '🎮',
      '🎧', '📱', '💻', '⌚', '📸', '🎬', '🎵', '🔔',
      '📌', '📎', '🔒', '🔑', '💡', '📣', '💬', '🛸',
    ],
  },
];

export interface AnimatedEmojiItem {
  id: string;
  emoji: string;
  label: string;
  animClass: string;
}

export const ANIMATED_EMOJIS: AnimatedEmojiItem[] = [
  { id: 'ae-heart', emoji: '❤️', label: 'Beating Heart', animClass: 'anim-emoji-heart' },
  { id: 'ae-fire', emoji: '🔥', label: 'Blazing Fire', animClass: 'anim-emoji-flame' },
  { id: 'ae-party', emoji: '🎉', label: 'Party Pop', animClass: 'anim-emoji-bounce' },
  { id: 'ae-laugh', emoji: '😂', label: 'Laughing', animClass: 'anim-emoji-wiggle' },
  { id: 'ae-love', emoji: '🥰', label: 'Adoring', animClass: 'anim-emoji-heart' },
  { id: 'ae-rocket', emoji: '🚀', label: 'Rocket Launch', animClass: 'anim-emoji-bounce' },
  { id: 'ae-star', emoji: '⭐', label: 'Shining Star', animClass: 'anim-emoji-spin' },
  { id: 'ae-thumb', emoji: '👍', label: 'Thumbs Up', animClass: 'anim-emoji-wiggle' },
  { id: 'ae-cool', emoji: '😎', label: 'Cool Vibe', animClass: 'anim-emoji-bounce' },
  { id: 'ae-mind', emoji: '🤯', label: 'Mind Blown', animClass: 'anim-emoji-wiggle' },
  { id: 'ae-gem', emoji: '💎', label: 'Diamond', animClass: 'anim-emoji-spin' },
  { id: 'ae-clap', emoji: '👏', label: 'Applause', animClass: 'anim-emoji-bounce' },
  { id: 'ae-crown', emoji: '👑', label: 'Crown', animClass: 'anim-emoji-bounce' },
  { id: 'ae-spark', emoji: '✨', label: 'Sparkles', animClass: 'anim-emoji-spin' },
  { id: 'ae-flame-heart', emoji: '❤️‍🔥', label: 'Heart on Fire', animClass: 'anim-emoji-flame' },
  { id: 'ae-100', emoji: '💯', label: '100%', animClass: 'anim-emoji-bounce' },
];

export interface Sticker3DItem {
  id: string;
  label: string;
  gradientFrom: string;
  gradientTo: string;
  glow: string;
  glyph: string;
  badgeText?: string;
}

export const STICKERS_3D: Sticker3DItem[] = [
  {
    id: 's3d-love',
    label: '3D Love',
    gradientFrom: '#ff6b8b',
    gradientTo: '#d91b5c',
    glow: 'rgba(255, 70, 120, 0.45)',
    glyph: '😍',
  },
  {
    id: 's3d-fire',
    label: '3D Fire',
    gradientFrom: '#ffb347',
    gradientTo: '#ff4b1f',
    glow: 'rgba(255, 110, 30, 0.45)',
    glyph: '🔥',
  },
  {
    id: 's3d-star',
    label: '3D Star',
    gradientFrom: '#ffe259',
    gradientTo: '#ffa751',
    glow: 'rgba(255, 195, 40, 0.45)',
    glyph: '⭐',
  },
  {
    id: 's3d-diamond',
    label: '3D Gem',
    gradientFrom: '#56ccf2',
    gradientTo: '#2f80ed',
    glow: 'rgba(56, 165, 255, 0.45)',
    glyph: '💎',
  },
  {
    id: 's3d-cool',
    label: '3D Cool',
    gradientFrom: '#667eea',
    gradientTo: '#764ba2',
    glow: 'rgba(118, 75, 162, 0.45)',
    glyph: '😎',
  },
  {
    id: 's3d-rocket',
    label: '3D Rocket',
    gradientFrom: '#38ef7d',
    gradientTo: '#11998e',
    glow: 'rgba(30, 215, 150, 0.4)',
    glyph: '🚀',
  },
  {
    id: 's3d-party',
    label: '3D Party',
    gradientFrom: '#f953c6',
    gradientTo: '#b91d73',
    glow: 'rgba(249, 83, 198, 0.4)',
    glyph: '🥳',
  },
  {
    id: 's3d-crown',
    label: '3D King',
    gradientFrom: '#f7971e',
    gradientTo: '#ffd200',
    glow: 'rgba(255, 200, 0, 0.45)',
    glyph: '👑',
  },
  {
    id: 's3d-laugh',
    label: '3D LOL',
    gradientFrom: '#00c6ff',
    gradientTo: '#0072ff',
    glow: 'rgba(0, 150, 255, 0.4)',
    glyph: '🤣',
  },
];

export const STAR_GIFTS = [
  { id: 'gift-bear', name: 'Teddy Bear', stars: 15, emoji: '🧸' },
  { id: 'gift-heart', name: 'Crystal Heart', stars: 25, emoji: '💝' },
  { id: 'gift-bouquet', name: 'Flower Bouquet', stars: 50, emoji: '💐' },
  { id: 'gift-rocket', name: 'Star Rocket', stars: 100, emoji: '🚀' },
  { id: 'gift-diamond', name: 'Blue Diamond', stars: 250, emoji: '💎' },
  { id: 'gift-crown', name: 'Royal Crown', stars: 500, emoji: '👑' },
];

export const PREMIUM_STATUS_EMOJIS = ['💎', '🔥', '🚀', '⚡', '👑', '⭐', '🎧', '💻', '🌙', '❤️‍🔥'];
