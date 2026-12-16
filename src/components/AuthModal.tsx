import React, { useState } from 'react';
import { AlertCircle, ArrowLeft, Check, KeyRound, Lock, Phone, ShieldCheck, Smartphone, X } from 'lucide-react';
import { AccountVaultEntry, CountryInfo, Language, ThemePalette } from '../types';
import { apiFetch } from '../utils/api';

interface AuthModalProps {
  open: boolean;
  canClose: boolean;
  theme: ThemePalette;
  lang: Language;
  phoneOtpEnabled: boolean;
  phoneOtpMode: 'demo' | 'disabled';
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
  phoneOtpMode,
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
  const shellClass = canClose
    ? 'fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm'
    : 'relative z-10 mx-auto w-full';

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{
        ok: boolean;
        devOtpCode: string;
        isNewUser: boolean;
        mode: 'demo';
      }>(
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
    <div className={shellClass}>
      <div
        className="relative mx-auto w-full max-w-md overflow-hidden rounded-[30px] p-5 shadow-2xl sm:p-7"
        style={{
          backgroundColor: theme.isDark ? 'rgba(17, 28, 42, 0.94)' : theme.windowBg,
          color: theme.textPrimary,
          border: `1px solid ${theme.isDark ? 'rgba(255,255,255,.1)' : theme.divider}`,
          boxShadow: theme.isDark
            ? '0 32px 100px rgba(0,0,0,.48), inset 0 1px rgba(255,255,255,.05)'
            : '0 32px 100px rgba(15,35,60,.18)',
          backdropFilter: 'blur(24px)',
        }}
      >
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className="h-12 w-12 overflow-hidden rounded-2xl shadow-lg"
              style={{ boxShadow: `0 8px 24px ${theme.accent}40` }}
            >
              <img src="/icon-192.png" alt="" className="h-full w-full" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold tracking-tight">
                {isFa ? 'خوش آمدی به نکسو' : 'Welcome to Nokso'}
              </h3>
              <p className="mt-0.5 text-xs" style={{ color: theme.textSecondary }}>
                {isFa ? 'برای ادامه وارد حساب خودت شو' : 'Sign in to continue to your account'}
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

        {phoneOtpMode === 'demo' && (
          <div className="mb-5 flex gap-3 rounded-2xl border border-sky-300/15 bg-sky-300/[0.07] p-3.5 text-sky-100">
            <Smartphone size={19} className="mt-0.5 shrink-0 text-sky-300" />
            <div>
              <p className="text-xs font-bold">{isFa ? 'حالت تست فعال است' : 'Test mode is active'}</p>
              <p className="mt-1 text-[11px] leading-5 text-sky-100/70">
                {isFa
                  ? 'هر شماره‌ای برای تست پذیرفته می‌شود؛ پیامک واقعی نمی‌رود و کد همین‌جا نمایش داده می‌شود.'
                  : 'Any number works in test mode. No SMS is sent; the code appears here.'}
              </p>
            </div>
          </div>
        )}

        {!phoneOtpEnabled && (
          <div className="mb-5 flex gap-3 rounded-2xl border border-amber-300/15 bg-amber-300/[0.07] p-3.5 text-amber-100">
            <AlertCircle size={19} className="mt-0.5 shrink-0 text-amber-300" />
            <div>
              <p className="text-xs font-bold">
                {isFa ? 'ورود پیامکی هنوز فعال نشده' : 'SMS sign-in is not active yet'}
              </p>
              <p className="mt-1 text-[11px] leading-5 text-amber-100/70">
                {isFa
                  ? 'سرویس ارسال کد روی سرور تنظیم نشده؛ به همین دلیل دکمهٔ ارسال غیرفعال است. مدیر نکسو باید سرویس پیامک را متصل کند.'
                  : 'The server has no SMS provider configured, so sending a code is unavailable. The app administrator needs to connect one.'}
              </p>
            </div>
          </div>
        )}

        {step === 'phone' && (
          <form onSubmit={handleRequestCode} className="space-y-3">
            <div className="mb-1">
              <label className="mb-2 block text-xs font-semibold" style={{ color: theme.textSecondary }}>
                  {isFa ? 'پیش‌شماره' : 'Country'}
              </label>
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                disabled={!phoneOtpEnabled}
                className="mb-3 w-full rounded-2xl px-3.5 py-3.5 text-sm outline-none transition focus:ring-2 disabled:cursor-not-allowed disabled:opacity-55"
                style={{
                  backgroundColor: theme.surfaceSecondary,
                  color: theme.textPrimary,
                  border: `1px solid ${theme.divider}`,
                  ['--tw-ring-color' as string]: `${theme.accent}55`,
                }}
              >
                <option value="98">🇮🇷 +98 ایران</option>
                <option value="1">🇺🇸 +1 United States</option>
                <option value="44">🇬🇧 +44 United Kingdom</option>
                <option value="49">🇩🇪 +49 Deutschland</option>
                <option value="971">🇦🇪 +971 الإمارات</option>
                {countries.slice(0, 60).map((c) => (
                  <option key={`${c.isoCode}-${c.callingCode}`} value={c.callingCode}>
                    +{c.callingCode} {c.name}
                  </option>
                ))}
              </select>
              <label className="mb-2 block text-xs font-semibold" style={{ color: theme.textSecondary }}>
                {isFa ? 'شماره موبایل' : 'Phone number'}
              </label>
              <div
                className="flex min-h-[54px] items-center gap-3 rounded-2xl px-4 transition focus-within:ring-2"
                style={{
                  backgroundColor: theme.surfaceSecondary,
                  border: `1px solid ${theme.divider}`,
                  ['--tw-ring-color' as string]: `${theme.accent}55`,
                }}
              >
                <Phone size={18} style={{ color: theme.accent }} />
                <input
                  type="tel"
                  required
                  disabled={!phoneOtpEnabled}
                  autoComplete="tel-national"
                  inputMode="tel"
                  value={localPhone}
                  onChange={(e) => setLocalPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="912 345 6789"
                  className="w-full bg-transparent py-3 text-base outline-none disabled:cursor-not-allowed disabled:opacity-55"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !phoneOtpEnabled}
              className="mt-2 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl text-sm font-bold text-white transition enabled:hover:brightness-110 enabled:active:scale-[.99] disabled:cursor-not-allowed"
              style={{
                background: phoneOtpEnabled
                  ? `linear-gradient(110deg, ${theme.accent}, #2577e5)`
                  : theme.isDark
                    ? 'rgba(255,255,255,.08)'
                    : '#d7dee8',
                color: phoneOtpEnabled ? '#fff' : theme.textSecondary,
                boxShadow: phoneOtpEnabled ? `0 10px 24px ${theme.accent}35` : 'none',
              }}
            >
              {loading
                ? isFa
                  ? 'در حال ارسال کد...'
                  : 'Sending code...'
                : isFa
                  ? phoneOtpEnabled
                    ? 'ارسال کد تأیید'
                    : 'ارسال کد فعلاً در دسترس نیست'
                  : phoneOtpEnabled
                    ? 'Send verification code'
                    : 'Code delivery is unavailable'}
              {phoneOtpEnabled && <ArrowLeft size={17} />}
            </button>
            <div className="flex items-center justify-center gap-2 pt-2 text-[11px]" style={{ color: theme.textSecondary }}>
              <ShieldCheck size={14} style={{ color: theme.accent }} />
              {isFa ? 'شمارهٔ تلفنت فقط برای ورود استفاده می‌شود' : 'Your number is only used to sign in'}
            </div>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleVerifyCode} className="space-y-3">
            <div
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs"
              style={{
                backgroundColor: `${theme.accent}20`,
                color: theme.accent,
                border: `1px solid ${theme.accent}25`,
              }}
            >
              <Smartphone size={15} />
              <span>
                {isFa
                  ? `کد آزمایشی برای +${fullPhone} (پیامک نشده):`
                  : `Test code for +${fullPhone} (not sent):`}{' '}
                <strong className="font-mono text-sm tracking-wider">{devOtpHint}</strong>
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
