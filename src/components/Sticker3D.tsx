import React from 'react';
import { STICKERS_3D } from '../data/emojis';

interface Sticker3DProps {
  stickerId: string;
  size?: 'sm' | 'lg';
}

export const Sticker3D: React.FC<Sticker3DProps> = ({ stickerId, size = 'lg' }) => {
  const item = STICKERS_3D.find((s) => s.id === stickerId) || STICKERS_3D[0];
  const dim = size === 'lg' ? 'h-24 w-24 text-5xl' : 'h-14 w-14 text-3xl';

  return (
    <div
      className={`anim-3d-sticker relative flex shrink-0 items-center justify-center rounded-3xl select-none ${dim}`}
      style={{
        background: `radial-gradient(circle at 30% 25%, #ffffff66 0%, transparent 45%), linear-gradient(145deg, ${item.gradientFrom}, ${item.gradientTo})`,
        boxShadow: `0 12px 24px -6px ${item.glow}, inset 0 -6px 12px rgba(0,0,0,0.28), inset 0 4px 8px rgba(255,255,255,0.45)`,
      }}
      title={item.label}
    >
      {/* Gloss highlight */}
      <span
        className="pointer-events-none absolute top-1.5 left-2.5 h-3 w-8 rounded-full bg-white/35 blur-[1px]"
        aria-hidden="true"
      />
      <span
        style={{
          filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.32))',
        }}
      >
        {item.glyph}
      </span>
      {size === 'lg' && (
        <span className="absolute -bottom-1.5 rounded-full bg-black/55 px-2 py-0.5 text-[9px] font-semibold tracking-wide text-white backdrop-blur-sm">
          3D
        </span>
      )}
    </div>
  );
};
