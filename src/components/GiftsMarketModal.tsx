import React, { useState } from 'react';
import { ArrowUpRight, Gift, ShoppingBag, Sparkles, Star, Tag, X } from 'lucide-react';
import { STAR_GIFTS } from '../data/emojis';
import { GiftItem, Language, ServerUser, StarsTransaction, ThemePalette } from '../types';
import { apiFetch } from '../utils/api';

interface GiftsMarketModalProps {
  open: boolean;
  theme: ThemePalette;
  lang: Language;
  currentUser: ServerUser;
  users: ServerUser[];
  gifts: GiftItem[];
  transactions: StarsTransaction[];
  onRefreshBootstrap: () => Promise<void>;
  onClose: () => void;
}

export const GiftsMarketModal: React.FC<GiftsMarketModalProps> = ({
  open,
  theme,
  lang,
  currentUser,
  users,
  gifts,
  transactions,
  onRefreshBootstrap,
  onClose,
}) => {
  const [tab, setTab] = useState<'my' | 'market' | 'send' | 'ledger'>('my');
  const [recipientId, setRecipientId] = useState(
    users.find((u) => u.id !== currentUser.id)?.id || currentUser.id
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;
  const isFa = lang === 'fa';

  const myGifts = gifts.filter((g) => g.ownerId === currentUser.id);
  const marketGifts = gifts.filter((g) => g.forSalePriceStars && g.forSalePriceStars > 0);

  const runGiftOp = async (fn: () => Promise<void>) => {
    setError('');
    setBusy(true);
    try {
      await fn();
      await onRefreshBootstrap();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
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
            <Gift size={20} className="text-pink-400" />
            <div>
              <h3 className="text-base font-bold">
                {isFa ? 'هدایا، کلکسیونی و دفتر ستاره' : 'Gifts, Collectibles & Stars'}
              </h3>
              <p className="text-xs text-amber-400 tabular-nums">
                {(currentUser.starsBalance ?? 0).toLocaleString()} ⭐
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X size={19} />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1 px-3 py-2" style={{ borderBottom: `1px solid ${theme.divider}` }}>
          {(
            [
              { id: 'my', label: isFa ? 'هدایای من' : 'My Gifts' },
              { id: 'market', label: isFa ? 'بازار' : 'Market' },
              { id: 'send', label: isFa ? 'ارسال هدیه' : 'Send Gift' },
              { id: 'ledger', label: isFa ? 'تراکنش‌ها' : 'Ledger' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className="rounded-xl py-1.5 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: tab === t.id ? `${theme.accent}28` : theme.surfaceSecondary,
                color: tab === t.id ? theme.accent : theme.textSecondary,
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mx-4 mt-2 rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-400">
            {error}
          </div>
        )}

        <div className="flex-1 space-y-2.5 overflow-y-auto p-4 text-xs">
          {tab === 'my' &&
            myGifts.map((g) => (
              <div
                key={g.id}
                className="flex items-center justify-between rounded-2xl p-3"
                style={{ backgroundColor: theme.surfaceSecondary }}
              >
                <div className="flex items-center gap-3">
                  <span className="text-4xl">{g.emoji}</span>
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-bold">
                      <span>{g.name}</span>
                      {g.isCollectible && (
                        <span className="rounded-full bg-violet-500/25 px-2 py-0.5 text-[10px] text-violet-300">
                          {g.rarity}
                        </span>
                      )}
                    </div>
                    <div style={{ color: theme.textSecondary }}>
                      From {g.fromName} · {g.starsValue} ⭐
                    </div>
                    {g.modelTrait && (
                      <div className="mt-0.5 text-[10px]" style={{ color: theme.accent }}>
                        {g.modelTrait} · {g.backdropTrait}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  {!g.isCollectible && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        runGiftOp(() => apiFetch(`/api/gifts/${g.id}/upgrade`, { method: 'POST' }))
                      }
                      className="flex items-center gap-1 rounded-lg bg-violet-500/25 px-2.5 py-1.5 font-semibold text-violet-300 cursor-pointer"
                    >
                      <Sparkles size={12} /> Upgrade
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runGiftOp(() =>
                        apiFetch(`/api/gifts/${g.id}/list`, {
                          method: 'POST',
                          json: { priceStars: g.forSalePriceStars ? 0 : g.starsValue + 50 },
                        })
                      )
                    }
                    className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold cursor-pointer"
                    style={{ backgroundColor: theme.windowBg, color: theme.accent }}
                  >
                    <Tag size={12} /> {g.forSalePriceStars ? 'Unlist' : 'Sell'}
                  </button>
                </div>
              </div>
            ))}

          {tab === 'market' &&
            (marketGifts.length === 0 ? (
              <div className="py-10 text-center" style={{ color: theme.textSecondary }}>
                No collectibles listed right now. List one from My Gifts!
              </div>
            ) : (
              marketGifts.map((g) => (
                <div
                  key={g.id}
                  className="flex items-center justify-between rounded-2xl p-3"
                  style={{ backgroundColor: theme.surfaceSecondary }}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-4xl">{g.emoji}</span>
                    <div>
                      <div className="text-sm font-bold">{g.name}</div>
                      <div style={{ color: theme.textSecondary }}>
                        {g.modelTrait || 'Standard'} · {g.rarity || 'Common'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busy || g.ownerId === currentUser.id}
                    onClick={() =>
                      runGiftOp(() => apiFetch(`/api/gifts/${g.id}/buy`, { method: 'POST' }))
                    }
                    className="flex items-center gap-1 rounded-xl px-3 py-2 font-bold text-white cursor-pointer"
                    style={{ backgroundColor: theme.accent }}
                  >
                    <ShoppingBag size={13} /> {g.forSalePriceStars} ⭐
                  </button>
                </div>
              ))
            ))}

          {tab === 'send' && (
            <div className="space-y-3">
              <select
                value={recipientId}
                onChange={(e) => setRecipientId(e.target.value)}
                className="w-full rounded-xl px-3 py-2.5 outline-none"
                style={{ backgroundColor: theme.surfaceSecondary }}
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.firstName} {u.lastName} (@{u.username})
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-3 gap-2">
                {STAR_GIFTS.map((sg) => (
                  <button
                    key={sg.id}
                    type="button"
                    disabled={busy || (currentUser.starsBalance ?? 0) < sg.stars}
                    onClick={() =>
                      runGiftOp(() =>
                        apiFetch('/api/gifts/send', {
                          method: 'POST',
                          json: {
                            recipientId,
                            giftTypeId: sg.id,
                            name: sg.name,
                            emoji: sg.emoji,
                            stars: sg.stars,
                          },
                        })
                      )
                    }
                    className="flex flex-col items-center rounded-2xl p-3 cursor-pointer"
                    style={{ backgroundColor: theme.surfaceSecondary }}
                  >
                    <span className="text-3xl">{sg.emoji}</span>
                    <span className="mt-1 font-semibold">{sg.name}</span>
                    <span className="mt-0.5 font-bold text-amber-400">{sg.stars} ⭐</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === 'ledger' &&
            transactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between rounded-xl p-3"
                style={{ backgroundColor: theme.surfaceSecondary }}
              >
                <div className="flex items-center gap-2.5">
                  <Star size={16} className="fill-amber-400 text-amber-400" />
                  <div>
                    <div className="font-semibold">{tx.description}</div>
                    <div style={{ color: theme.textSecondary }}>
                      {new Date(tx.timestamp).toLocaleString()}
                    </div>
                  </div>
                </div>
                <span
                  className={`font-bold tabular-nums ${
                    tx.amount >= 0 ? 'text-emerald-400' : 'text-amber-300'
                  }`}
                >
                  {tx.amount >= 0 ? '+' : ''}
                  {tx.amount} ⭐
                </span>
              </div>
            ))}
        </div>

        <div
          className="flex items-center justify-between px-5 py-3 text-[11px]"
          style={{ borderTop: `1px solid ${theme.divider}`, color: theme.textSecondary }}
        >
          <span>نکسو Collectibles Ledger</span>
          <span className="flex items-center gap-1" style={{ color: theme.accent }}>
            <ArrowUpRight size={12} /> Instant Sync
          </span>
        </div>
      </div>
    </div>
  );
};
