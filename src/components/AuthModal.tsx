import React, { useState } from 'react';
import { Check, KeyRound, Lock, Phone, ShieldCheck, Smartphone, X } from 'lucide-react';
import { AccountVaultEntry, CountryInfo, Language, ThemePalette } from '../types';
import { apiFetch } from '../utils/api';

interface AuthModalProps {
  open: boolean;
  canClose: boolean;
  theme: ThemePalette;
  lang: Language;
  phoneOtpEnabled: boolean;
  countries: CountryInfo[];
  accountsVault: AccountVaultEntry[];
  activeUserId?: string;
  onAuthenticated: (token: string, user: unknown, sessionId: string) => void;
  onSwitchVaultAccount: (entry: AccountVaultEntry) => void;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  canClose,
  theme,
  lang,
  phoneOtpEnabled,
  countries,
  accountsVault,
  activeUserId,
  onAuthenticated,
  onSwitchVaultAccount,
  onClose,
}) => {
  const [step, setStep] = useState<'phone' | 'otp' | '2fa'>('phone');
  const [countryCode, setCountryCode] = useState('98');
  const [localPhone, setLocalPhone] = useState('9120001122');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [devOtpHint, setDevOtpHint] = useState('');
  const [isNewUser, setIsNewUser] = useState(false);
  const [twoFaPass, setTwoFaPass] = useState('');
  const [twoFaHint, setTwoFaHint] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const isFa = lang === 'fa';
  const fullPhone = `${countryCode}${localPhone}`.replace(/\D/g, '');

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ ok: boolean; devOtpCode: string; isNewUser: boolean }>(
        '/api/auth/request-code',
        { method: 'POST', json: { phone: fullPhone } }
      );
      setDevOtpHint(res.devOtpCode);
      setOtpCode(res.devOtpCode);
      setIsNewUser(res.isNewUser);
      setStep('otp');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{
        requires2FA?: boolean;
        hint?: string;
        token?: string;
        sessionId?: string;
        user?: unknown;
      }>('/api/auth/verify-code', {
        method: 'POST',
        json: {
          phone: fullPhone,
          code: otpCode,
          firstName: firstName || undefined,
          lastName: lastName || undefined,
          password: twoFaPass || undefined,
          deviceName: navigator.userAgent.includes('Mobile') ? 'Mobile Web' : 'Desktop Web',
        },
      });
      if (res.requires2FA) {
        setTwoFaHint(res.hint || '');
        setStep('2fa');
        return;
      }
      if (res.token && res.user && res.sessionId) {
        onAuthenticated(res.token, res.user, res.sessionId);
        setStep('phone');
        setTwoFaPass('');
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl p-5 shadow-2xl"
        style={{
          backgroundColor: theme.windowBg,
          color: theme.textPrimary,
          border: `1px solid ${theme.divider}`,
        }}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-2xl text-white"
              style={{ backgroundColor: theme.accent }}
            >
              <ShieldCheck size={22} />
            </div>
            <div>
              <h3 className="text-base font-bold">
                {isFa ? 'ورود و مدیریت حساب‌ها' : 'Account Login & Switcher'}
              </h3>
              <p className="text-xs" style={{ color: theme.textSecondary }}>
                {isFa ? 'تأیید دو مرحله‌ای + جابه‌جایی سریع' : 'Phone OTP + 2FA + Multi-Account'}
              </p>
            </div>
          </div>
          {canClose && (
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Active Vault Accounts */}
        {accountsVault.length > 0 && (
          <div className="mb-4">
            <div className="mb-1.5 text-[11px] font-semibold uppercase" style={{ color: theme.textSecondary }}>
              {isFa ? 'حساب‌های نشست فعال' : 'Signed-In Accounts'}
            </div>
            <div className="flex flex-wrap gap-2">
              {accountsVault.map((acc) => {
                const isActive = acc.userId === activeUserId;
                return (
                  <button
                    key={acc.userId}
                    type="button"
                    onClick={() => onSwitchVaultAccount(acc)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium cursor-pointer"
                    style={{
                      backgroundColor: isActive ? `${theme.accent}28` : theme.surfaceSecondary,
                      border: `1px solid ${isActive ? theme.accent : theme.divider}`,
                    }}
                  >
                    <span
                      className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white"
                      style={{ backgroundColor: acc.avatarColor }}
                    >
                      {acc.firstName[0]}
                    </span>
                    <span>
                      {acc.firstName} (@{acc.username})
                    </span>
                    {isActive && <Check size={13} style={{ color: theme.accent }} />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {error && (
          <div className="mb-3 rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-400">
            {error}
          </div>
        )}

        {!phoneOtpEnabled && (
          <div className="mb-3 rounded-xl bg-amber-500/10 px-3 py-2 text-xs leading-6 text-amber-300">
            {isFa
              ? 'ورود پیامکی هنوز برای این سرور راه‌اندازی نشده است.'
              : 'Phone sign-in is not configured for this server yet.'}
          </div>
        )}

        {step === 'phone' && (
          <form onSubmit={handleRequestCode} className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="mb-1 block text-[11px]" style={{ color: theme.textSecondary }}>
                  {isFa ? 'پیش‌شماره' : 'Country'}
                </label>
                <select
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="w-full rounded-xl px-2.5 py-2.5 text-xs outline-none"
                  style={{
                    backgroundColor: theme.surfaceSecondary,
                    color: theme.textPrimary,
                    border: `1px solid ${theme.divider}`,
                  }}
                >
                  <option value="98">+98 IR</option>
                  <option value="1">+1 US</option>
                  <option value="44">+44 UK</option>
                  <option value="49">+49 DE</option>
                  <option value="971">+971 AE</option>
                  {countries.slice(0, 60).map((c) => (
                    <option key={`${c.isoCode}-${c.callingCode}`} value={c.callingCode}>
                      +{c.callingCode} {c.isoCode}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-2">
                <label className="mb-1 block text-[11px]" style={{ color: theme.textSecondary }}>
                  {isFa ? 'شماره موبایل' : 'Phone Number'}
                </label>
                <div
                  className="flex items-center gap-2 rounded-xl px-3"
                  style={{
                    backgroundColor: theme.surfaceSecondary,
                    border: `1px solid ${theme.divider}`,
                  }}
                >
                  <Phone size={15} style={{ color: theme.accent }} />
                  <input
                    type="tel"
                    required
                    value={localPhone}
                    onChange={(e) => setLocalPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="9123456789"
                    className="w-full bg-transparent py-2.5 text-sm outline-none"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !phoneOtpEnabled}
              className="min-h-[44px] w-full rounded-xl text-sm font-semibold text-white cursor-pointer"
              style={{ backgroundColor: theme.accent }}
            >
              {loading
                ? isFa
                  ? 'در حال ارسال کد...'
                  : 'Sending code...'
                : isFa
                  ? 'ارسال کد تأیید'
                  : 'Send Verification Code'}
            </button>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleVerifyCode} className="space-y-3">
            <div
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs"
              style={{ backgroundColor: `${theme.accent}20`, color: theme.accent }}
            >
              <Smartphone size={15} />
              <span>
                {isFa ? `کد تأیید برای +${fullPhone}:` : `Verification OTP for +${fullPhone}:`}{' '}
                <strong className="font-mono text-sm">{devOtpHint}</strong>
              </span>
            </div>

            <input
              type="text"
              required
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              placeholder={isFa ? 'کد ۵ رقمی را وارد کنید' : 'Enter 5-digit OTP'}
              className="w-full rounded-xl px-3.5 py-2.5 text-center font-mono text-base tracking-widest outline-none"
              style={{
                backgroundColor: theme.surfaceSecondary,
                border: `1px solid ${theme.divider}`,
              }}
            />

            {isNewUser && (
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder={isFa ? 'نام' : 'First name'}
                  className="rounded-xl px-3 py-2 text-sm outline-none"
                  style={{ backgroundColor: theme.surfaceSecondary }}
                />
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder={isFa ? 'نام خانوادگی' : 'Last name'}
                  className="rounded-xl px-3 py-2 text-sm outline-none"
                  style={{ backgroundColor: theme.surfaceSecondary }}
                />
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep('phone')}
                className="min-h-[44px] flex-1 rounded-xl text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: theme.surfaceSecondary }}
              >
                {isFa ? 'تغییر شماره' : 'Back'}
              </button>
              <button
                type="submit"
                disabled={loading}
                className="min-h-[44px] flex-1 rounded-xl text-sm font-semibold text-white cursor-pointer"
                style={{ backgroundColor: theme.accent }}
              >
                {isFa ? 'ورود به حساب' : 'Verify & Sign In'}
              </button>
            </div>
          </form>
        )}

        {step === '2fa' && (
          <form onSubmit={handleVerifyCode} className="space-y-3">
            <div className="flex items-center gap-2 text-xs" style={{ color: theme.textSecondary }}>
              <Lock size={15} style={{ color: theme.accent }} />
              <span>
                {isFa ? 'تأیید دو مرحله‌ای فعال است' : 'Two-Step Verification Required'}
                {twoFaHint ? ` (${twoFaHint})` : ''}
              </span>
            </div>
            <div
              className="flex items-center gap-2 rounded-xl px-3"
              style={{ backgroundColor: theme.surfaceSecondary, border: `1px solid ${theme.divider}` }}
            >
              <KeyRound size={16} style={{ color: theme.accent }} />
              <input
                type="password"
                required
                autoFocus
                value={twoFaPass}
                onChange={(e) => setTwoFaPass(e.target.value)}
                placeholder={isFa ? 'رمز عبور دومرحله‌ای' : 'Enter 2FA Password'}
                className="w-full bg-transparent py-2.5 text-sm outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="min-h-[44px] w-full rounded-xl text-sm font-semibold text-white cursor-pointer"
              style={{ backgroundColor: theme.accent }}
            >
              {isFa ? 'بازکردن قفل حساب' : 'Unlock Account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
