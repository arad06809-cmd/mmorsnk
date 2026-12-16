import React, { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Plus, Sparkles, Star, X } from 'lucide-react';
import { Language, ServerUser, StarsTransaction, ThemePalette } from '../types';

interface StarsModalProps {
  theme: ThemePalette;
  lang: Language;
  currentUser: ServerUser;
  transactions: StarsTransaction[];
  onClose: () => void;
  onAddStars: (amount: number) => void;
}

const STAR_PACKS = [
  { amount: 100, price: '$1.99' },
  { amount: 500, price: '$8.99' },
  { amount: 1000, price: '$16.99' },
  { amount: 2500, price: '$39.99' },
];

export const StarsModal: React.FC<StarsModalProps> = ({
  theme,
  lang,
  currentUser,
  transactions,
  onClose,
  onAddStars,
}) => {
  const isFa = lang === 'fa';
  const [showPacks, setShowPacks] = useState(false);
  const [txFilter, setTxFilter] = useState<'all' | 'in' | 'out'>('all');

  const filteredTxs = transactions.filter((tx) => {
    if (txFilter === 'in') return tx.amount > 0;
    if (txFilter === 'out') return tx.amount < 0;
    return true;
  });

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
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <div className="flex items-center gap-2">
            <Star size={19} className="fill-amber-400 text-amber-400" />
            <h3 className="text-base font-bold">{isFa ? 'ستاره‌های من' : 'Telegram Stars'}</h3>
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

        <div className="flex-1 space-y-4 overflow-y-auto px-5 pb-6">
          {/* Star Burst Hero Card (Video 03:20) */}
          <div
            className="relative flex flex-col items-center overflow-hidden rounded-3xl p-5 text-center"
            style={{
              background:
                'radial-gradient(circle at top, rgba(245,158,11,0.34), rgba(234,88,12,0.08) 70%)',
              border: '1px solid rgba(245,158,11,0.22)',
            }}
          >
            <div className="relative flex items-center justify-center">
              <span className="anim-emoji-pulse absolute -start-8 -top-1 text-lg text-amber-300">✦</span>
              <span className="anim-emoji-spin text-6xl drop-shadow-lg">⭐</span>
              <span className="anim-emoji-pulse absolute -end-8 bottom-0 text-base text-yellow-200">✨</span>
            </div>

            <div className="mt-2.5 text-3xl font-extrabold tabular-nums text-amber-400">
              {(currentUser.starsBalance ?? 0).toLocaleString()}
            </div>
            <div className="text-xs font-semibold text-white/80">
              {isFa ? 'موجودی ستاره‌های شما' : 'Your Stars Balance'}
            </div>
            <p className="mt-1 text-[11px]" style={{ color: theme.textSecondary }}>
              {isFa
                ? 'قابل استفاده برای واکنش ستاره‌ای، هدایای کلکسیونی و استوری'
                : 'Use for Channel Star Reactions, Gifts & Collectibles'}
            </p>

            <button
              type="button"
              onClick={() => setShowPacks((p) => !p)}
              className="mt-3.5 flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold text-white shadow-lg transition-transform active:scale-95 cursor-pointer"
              style={{ backgroundColor: theme.accent }}
            >
              <Sparkles size={14} />
              <span>{isFa ? 'خرید ستاره‌های بیشتر' : 'Buy More Stars'}</span>
            </button>
          </div>

          {/* Expandable Top-up Packs */}
          {showPacks && (
            <div className="grid grid-cols-2 gap-2.5">
              {STAR_PACKS.map((pack) => (
                <button
                  key={pack.amount}
                  type="button"
                  onClick={() => onAddStars(pack.amount)}
                  className="flex min-h-[54px] items-center justify-between rounded-2xl px-3.5 py-2.5 transition-transform active:scale-95 cursor-pointer"
                  style={{
                    backgroundColor: theme.surfaceSecondary,
                    border: `1px solid ${theme.divider}`,
                  }}
                >
                  <div className="flex items-center gap-1 text-sm font-extrabold text-amber-400">
                    <Plus size={14} />
                    <span>{pack.amount} ⭐</span>
                  </div>
                  <span className="text-xs font-semibold" style={{ color: theme.textSecondary }}>
                    {pack.price}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Transaction History Tabs */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-3 rounded-2xl p-1" style={{ backgroundColor: theme.surfaceSecondary }}>
              {(
                [
                  { id: 'all', label: isFa ? 'همه تراکنش‌ها' : 'All' },
                  { id: 'in', label: isFa ? 'دریافتی' : 'Incoming' },
                  { id: 'out', label: isFa ? 'ارسالی' : 'Outgoing' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTxFilter(tab.id)}
                  className="min-h-[34px] rounded-xl text-[11px] font-bold cursor-pointer"
                  style={{
                    backgroundColor: txFilter === tab.id ? theme.windowBg : 'transparent',
                    color: txFilter === tab.id ? theme.accent : theme.textSecondary,
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              {filteredTxs.length === 0 ? (
                <div
                  className="rounded-2xl p-5 text-center text-xs"
                  style={{ backgroundColor: theme.surfaceSecondary, color: theme.textSecondary }}
                >
                  {isFa ? 'تراکنشی یافت نشد' : 'No transactions yet'}
                </div>
              ) : (
                filteredTxs.slice(0, 12).map((tx) => {
                  const isPositive = tx.amount > 0;
                  return (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-xs"
                      style={{ backgroundColor: theme.surfaceSecondary }}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                            isPositive
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : 'bg-rose-500/20 text-rose-400'
                          }`}
                        >
                          {isPositive ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}
                        </span>
                        <div>
                          <div className="font-semibold">{tx.description}</div>
                          <div className="text-[10px]" style={{ color: theme.textSecondary }}>
                            {new Date(tx.timestamp).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`font-extrabold tabular-nums ${
                          isPositive ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {isPositive ? `+${tx.amount}` : tx.amount} ⭐
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
