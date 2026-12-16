import React, { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Send } from 'lucide-react';
import { CurrencySpec, ThemePalette, WalletTransaction } from '../types';
import { formatCurrencyAmount } from '../utils/currencies';

interface WalletViewProps {
  theme: ThemePalette;
  currencies: Record<string, CurrencySpec>;
  transactions: WalletTransaction[];
  onSendTransfer: (recipient: string, amountTon: number, note: string) => void;
}

const APPROX_USD_PER_TON = 5.42;
const APPROX_USD_RATE: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.78,
  JPY: 147,
  RUB: 89.2,
  AED: 3.67,
  INR: 83.8,
  BRL: 5.7,
  TRY: 33.1,
  UAH: 40.9,
};

export const WalletView: React.FC<WalletViewProps> = ({
  theme,
  currencies,
  transactions,
  onSendTransfer,
}) => {
  const [selectedCurrency, setSelectedCurrency] = useState('USD');
  const [recipient, setRecipient] = useState('Elena Vance');
  const [amount, setAmount] = useState('10');
  const [note, setNote] = useState('');

  const tonBalance = useMemo(() => {
    const base = 180;
    return transactions.reduce(
      (acc, tx) => (tx.type === 'in' ? acc + tx.amount : acc - tx.amount),
      base
    );
  }, [transactions]);

  const fiatEstimate = useMemo(() => {
    const usd = tonBalance * APPROX_USD_PER_TON;
    const rate = APPROX_USD_RATE[selectedCurrency] ?? 1;
    const spec = currencies[selectedCurrency];
    return formatCurrencyAmount(usd * rate, spec);
  }, [tonBalance, selectedCurrency, currencies]);

  const currencyCodes = useMemo(() => {
    const preferred = ['USD', 'EUR', 'GBP', 'AED', 'JPY', 'INR', 'BRL', 'TRY', 'UAH', 'RUB'];
    const available = Object.keys(currencies);
    if (available.length === 0) return ['USD'];
    const top = preferred.filter((c) => available.includes(c));
    const rest = available.filter((c) => !top.includes(c)).slice(0, 30);
    return [...top, ...rest];
  }, [currencies]);

  const handleTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!recipient.trim() || Number.isNaN(num) || num <= 0 || num > tonBalance) return;
    onSendTransfer(recipient.trim(), num, note.trim() || 'Wallet transfer');
    setNote('');
  };

  return (
    <div
      className="flex h-full flex-1 flex-col overflow-y-auto"
      style={{ backgroundColor: theme.windowBg, color: theme.textPrimary }}
    >
      <div
        className="flex h-14 shrink-0 items-center justify-between px-6"
        style={{
          backgroundColor: theme.actionBarBg,
          borderBottom: `1px solid ${theme.divider}`,
        }}
      >
        <div>
          <h2 className="text-base font-semibold">Gram Wallet</h2>
          <p className="text-xs" style={{ color: theme.textSecondary }}>
            Local wallet preview with bundled currencies.json formatting
          </p>
        </div>

        <select
          value={selectedCurrency}
          onChange={(e) => setSelectedCurrency(e.target.value)}
          className="rounded-lg px-2.5 py-1.5 text-xs font-medium outline-none cursor-pointer"
          style={{
            backgroundColor: theme.surfaceSecondary,
            color: theme.textPrimary,
            border: `1px solid ${theme.divider}`,
          }}
        >
          {currencyCodes.map((code) => (
            <option key={code} value={code}>
              {code} — {currencies[code]?.title || code}
            </option>
          ))}
        </select>
      </div>

      <div className="mx-auto grid w-full max-w-4xl gap-6 p-4 sm:p-6 md:grid-cols-2">
        {/* Card + Balance */}
        <div className="space-y-4">
          <div
            className="relative overflow-hidden rounded-2xl p-6 text-white shadow-lg"
            style={{
              backgroundColor: '#132030',
              backgroundImage: `url(/assets/wallet_card_2d/${
                theme.isDark ? 'finish_dark.webp' : 'finish_light.webp'
              })`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            <div className="relative z-10 flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wider uppercase opacity-80">
                TON Space · Preview
              </span>
              <img
                src="/assets/wallet_card_2d/face_0_0.webp"
                alt="Wallet emblem"
                className="h-8 w-8 rounded-full object-cover"
              />
            </div>

            <div className="relative z-10 mt-6">
              <div className="text-3xl font-bold tracking-tight">
                {tonBalance.toFixed(2)} TON
              </div>
              <div className="mt-1 text-sm opacity-85">
                ≈ {fiatEstimate} ({selectedCurrency})
              </div>
            </div>

            <div className="relative z-10 mt-6 flex items-center justify-between text-xs opacity-75">
              <span>UQBx...94fK</span>
              <span>{Object.keys(currencies).length} currencies active</span>
            </div>
          </div>

          {/* Quick Transfer Form */}
          <form
            onSubmit={handleTransfer}
            className="rounded-2xl p-4"
            style={{
              backgroundColor: theme.surfaceSecondary,
              border: `1px solid ${theme.divider}`,
            }}
          >
            <h3 className="mb-3 text-sm font-semibold">Quick Transfer</h3>
            <div className="space-y-2.5 text-sm">
              <input
                type="text"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="Recipient name or @username"
                className="w-full rounded-lg px-3 py-2 outline-none"
                style={{ backgroundColor: theme.windowBg, color: theme.textPrimary }}
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Amount (TON)"
                  className="rounded-lg px-3 py-2 outline-none"
                  style={{ backgroundColor: theme.windowBg, color: theme.textPrimary }}
                />
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Note (optional)"
                  className="rounded-lg px-3 py-2 outline-none"
                  style={{ backgroundColor: theme.windowBg, color: theme.textPrimary }}
                />
              </div>
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 cursor-pointer"
                style={{ backgroundColor: theme.accent }}
              >
                <Send size={14} />
                <span>Send TON</span>
              </button>
            </div>
          </form>
        </div>

        {/* Transaction History */}
        <div
          className="rounded-2xl p-4"
          style={{
            backgroundColor: theme.surfaceSecondary,
            border: `1px solid ${theme.divider}`,
          }}
        >
          <h3 className="mb-3 text-sm font-semibold">Recent Activity</h3>
          <div className="space-y-2.5">
            {transactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between rounded-xl p-3"
                style={{ backgroundColor: theme.windowBg }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-full"
                    style={{
                      backgroundColor:
                        tx.type === 'in' ? 'rgba(77,205,94,0.16)' : `${theme.accent}20`,
                      color: tx.type === 'in' ? '#36b348' : theme.accent,
                    }}
                  >
                    {tx.type === 'in' ? (
                      <ArrowDownLeft size={16} />
                    ) : (
                      <ArrowUpRight size={16} />
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-medium">{tx.counterparty}</div>
                    <div className="text-xs" style={{ color: theme.textSecondary }}>
                      {tx.note} · {tx.timestamp}
                    </div>
                  </div>
                </div>
                <div
                  className="text-sm font-semibold"
                  style={{ color: tx.type === 'in' ? '#36b348' : theme.textPrimary }}
                >
                  {tx.type === 'in' ? '+' : '-'}
                  {tx.amount.toFixed(2)} {tx.currency}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
