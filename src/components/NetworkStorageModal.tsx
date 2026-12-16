import React, { useState } from 'react';
import { Check, HardDrive, Network, Plus, Trash2, Wifi, X } from 'lucide-react';
import { Language, ProxyConfig, ThemePalette } from '../types';
import { apiFetch } from '../utils/api';

interface NetworkStorageModalProps {
  open: boolean;
  theme: ThemePalette;
  lang: Language;
  proxies: ProxyConfig[];
  onProxiesUpdated: (next: ProxyConfig[]) => void;
  onClose: () => void;
}

export const NetworkStorageModal: React.FC<NetworkStorageModalProps> = ({
  open,
  theme,
  lang,
  proxies,
  onProxiesUpdated,
  onClose,
}) => {
  const [host, setHost] = useState('');
  const [port, setPort] = useState('443');
  const [pxType, setPxType] = useState<'MTProto' | 'SOCKS5'>('MTProto');
  const [cacheMb, setCacheMb] = useState(42.8);
  const [autoDownloadWifi, setAutoDownloadWifi] = useState(true);

  if (!open) return null;
  const isFa = lang === 'fa';

  const handleAddProxy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!host.trim()) return;
    const res = await apiFetch<{ proxies: ProxyConfig[] }>('/api/proxies', {
      method: 'POST',
      json: { type: pxType, host: host.trim(), port: Number(port) || 443 },
    });
    onProxiesUpdated(res.proxies);
    setHost('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3">
      <div
        className="flex max-h-[86dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl shadow-2xl"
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
            <Network size={20} style={{ color: theme.accent }} />
            <h3 className="text-base font-bold">
              {isFa ? 'پروکسی، شبکه و حافظه کش' : 'Proxy, Network & Storage'}
            </h3>
          </div>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X size={19} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
          {/* Storage & Cache */}
          <div className="space-y-2.5 rounded-2xl p-3.5" style={{ backgroundColor: theme.surfaceSecondary }}>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-semibold">
                <HardDrive size={16} style={{ color: theme.accent }} />
                {isFa ? 'مصرف حافظه کش' : 'Storage Cache'}
              </span>
              <span className="font-bold tabular-nums">{cacheMb.toFixed(1)} MB</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-black/30">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${Math.min(100, cacheMb * 2)}%`, backgroundColor: theme.accent }}
              />
            </div>
            <div className="flex items-center justify-between">
              <span>{isFa ? 'دانلود خودکار روی Wi-Fi' : 'Auto-download media on Wi-Fi'}</span>
              <input
                type="checkbox"
                checked={autoDownloadWifi}
                onChange={(e) => setAutoDownloadWifi(e.target.checked)}
              />
            </div>
            <button
              type="button"
              onClick={() => setCacheMb(0)}
              className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-rose-500/15 font-semibold text-rose-400 cursor-pointer"
            >
              <Trash2 size={14} /> {isFa ? 'پاک‌سازی کامل حافظه کش' : 'Clear Cached Media'}
            </button>
          </div>

          {/* Add Proxy */}
          <form
            onSubmit={handleAddProxy}
            className="space-y-2 rounded-2xl p-3.5"
            style={{ backgroundColor: theme.surfaceSecondary }}
          >
            <div className="font-semibold">{isFa ? 'افزودن سرور پروکسی' : 'Add MTProto / SOCKS5 Proxy'}</div>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={pxType}
                onChange={(e) => setPxType(e.target.value as 'MTProto' | 'SOCKS5')}
                className="rounded-xl px-2 py-2 outline-none"
                style={{ backgroundColor: theme.windowBg }}
              >
                <option value="MTProto">MTProto</option>
                <option value="SOCKS5">SOCKS5</option>
              </select>
              <input
                type="text"
                value={host}
                onChange={(e) => setHost(e.target.value)}
                placeholder="Host / IP"
                className="rounded-xl px-2.5 py-2 outline-none"
                style={{ backgroundColor: theme.windowBg }}
              />
              <input
                type="number"
                value={port}
                onChange={(e) => setPort(e.target.value)}
                placeholder="443"
                className="rounded-xl px-2.5 py-2 outline-none"
                style={{ backgroundColor: theme.windowBg }}
              />
            </div>
            <button
              type="submit"
              className="flex min-h-[38px] w-full items-center justify-center gap-1 rounded-xl font-semibold text-white cursor-pointer"
              style={{ backgroundColor: theme.accent }}
            >
              <Plus size={14} /> {isFa ? 'اتصال به پروکسی' : 'Add & Connect Proxy'}
            </button>
          </form>

          {/* Saved Proxies */}
          <div className="space-y-2">
            {proxies.map((px) => (
              <button
                key={px.id}
                type="button"
                onClick={async () => {
                  const res = await apiFetch<{ proxies: ProxyConfig[] }>(
                    `/api/proxies/${px.id}/activate`,
                    { method: 'POST' }
                  );
                  onProxiesUpdated(res.proxies);
                }}
                className="flex w-full items-center justify-between rounded-2xl p-3 text-start cursor-pointer"
                style={{
                  backgroundColor: theme.surfaceSecondary,
                  border: px.active ? `1px solid ${theme.accent}` : '1px solid transparent',
                }}
              >
                <div className="flex items-center gap-2.5">
                  <Wifi size={16} className={px.active ? 'text-emerald-400' : 'opacity-50'} />
                  <div>
                    <div className="font-semibold">
                      {px.type} · {px.host}:{px.port}
                    </div>
                    <div className="text-emerald-400">Ping {px.pingMs} ms</div>
                  </div>
                </div>
                {px.active && <Check size={16} style={{ color: theme.accent }} />}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
