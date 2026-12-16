import React, { useEffect, useState } from 'react';
import { Bookmark, BookOpen, Globe, Plus, ShieldCheck, X } from 'lucide-react';
import { Language, ThemePalette } from '../types';
import { apiFetch } from '../utils/api';

interface InAppBrowserModalProps {
  open: boolean;
  initialUrl?: string;
  theme: ThemePalette;
  lang: Language;
  onClose: () => void;
}

interface BrowserTab {
  id: string;
  url: string;
  title: string;
  summary: string;
}

export const InAppBrowserModal: React.FC<InAppBrowserModalProps> = ({
  open,
  initialUrl,
  theme,
  lang,
  onClose,
}) => {
  const [tabs, setTabs] = useState<BrowserTab[]>([
    {
      id: 'tab-1',
      url: 'https://telegram.org/blog',
      title: 'Instant View · Telegram Blog',
      summary: 'Welcome to نکسو In-App Browser & Instant View Reader. External trackers are blocked automatically.',
    },
  ]);
  const [activeTabId, setActiveTabId] = useState('tab-1');
  const [urlInput, setUrlInput] = useState('https://telegram.org/blog');
  const [bookmarks, setBookmarks] = useState<string[]>([
    'https://telegram.org/blog',
    'https://ton.org',
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isFa = lang === 'fa';
  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];

  const loadUrl = async (target: string) => {
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ url: string; hostname: string; title: string; summary: string }>(
        '/api/link-preview',
        { method: 'POST', json: { url: target } }
      );
      setTabs((prev) =>
        prev.map((t) =>
          t.id === activeTabId
            ? { ...t, url: res.url, title: res.title, summary: res.summary }
            : t
        )
      );
      setUrlInput(res.url);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && initialUrl) {
      setUrlInput(initialUrl);
      loadUrl(initialUrl);
    }
  }, [open, initialUrl]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-4">
      <div
        className="flex h-[85dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl shadow-2xl"
        style={{
          backgroundColor: theme.windowBg,
          color: theme.textPrimary,
          border: `1px solid ${theme.divider}`,
        }}
      >
        {/* Top Browser Bar */}
        <div
          className="flex items-center gap-2 px-3 py-2.5"
          style={{ backgroundColor: theme.actionBarBg, borderBottom: `1px solid ${theme.divider}` }}
        >
          <Globe size={18} style={{ color: theme.accent }} />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadUrl(urlInput);
            }}
            className="flex flex-1 items-center gap-2 rounded-xl px-3 py-1.5"
            style={{ backgroundColor: theme.surfaceSecondary }}
          >
            <ShieldCheck size={14} className="shrink-0 text-emerald-400" />
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              className="w-full bg-transparent text-xs outline-none"
            />
          </form>

          <button
            type="button"
            onClick={() =>
              setBookmarks((prev) =>
                prev.includes(activeTab.url) ? prev : [activeTab.url, ...prev]
              )
            }
            className="p-2 cursor-pointer"
            title="Bookmark"
          >
            <Bookmark size={17} style={{ color: theme.accent }} />
          </button>
          <button type="button" onClick={onClose} className="p-2 cursor-pointer">
            <X size={18} />
          </button>
        </div>

        {/* Multi-Tab Strip */}
        <div
          className="flex items-center gap-1 overflow-x-auto px-3 py-1.5 no-scrollbar"
          style={{ backgroundColor: theme.surfaceSecondary, borderBottom: `1px solid ${theme.divider}` }}
        >
          {tabs.map((tb) => (
            <button
              key={tb.id}
              type="button"
              onClick={() => {
                setActiveTabId(tb.id);
                setUrlInput(tb.url);
              }}
              className="max-w-[160px] truncate rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer"
              style={{
                backgroundColor: tb.id === activeTabId ? theme.windowBg : 'transparent',
                color: tb.id === activeTabId ? theme.accent : theme.textSecondary,
              }}
            >
              {tb.title}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              const id = `tab-${Date.now()}`;
              setTabs((prev) => [
                ...prev,
                {
                  id,
                  url: 'https://ton.org',
                  title: 'New Tab · TON',
                  summary: 'Instant View tab ready.',
                },
              ]);
              setActiveTabId(id);
              setUrlInput('https://ton.org');
            }}
            className="rounded-lg p-1 hover:bg-white/10 cursor-pointer"
          >
            <Plus size={14} />
          </button>
        </div>

        {/* Instant View Reader Area */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {error && (
            <div className="rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-400">
              {error}
            </div>
          )}

          <div className="rounded-2xl p-5" style={{ backgroundColor: theme.surfaceSecondary }}>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold" style={{ color: theme.accent }}>
              <BookOpen size={15} />
              <span>{isFa ? 'نمای فوری امن (Instant View)' : 'Instant View Safe Reader'}</span>
            </div>
            <h3 className="text-lg font-bold">
              {loading ? 'Loading...' : activeTab.title}
            </h3>
            <p className="mt-1 font-mono text-[11px]" style={{ color: theme.textSecondary }}>
              {activeTab.url}
            </p>
            <p className="mt-4 text-sm leading-relaxed">{activeTab.summary}</p>
          </div>

          <div>
            <div className="mb-2 text-xs font-semibold" style={{ color: theme.textSecondary }}>
              {isFa ? 'نشانک‌ها' : 'Bookmarks'}
            </div>
            <div className="flex flex-wrap gap-2">
              {bookmarks.map((bm) => (
                <button
                  key={bm}
                  type="button"
                  onClick={() => loadUrl(bm)}
                  className="rounded-xl px-3 py-1.5 text-xs cursor-pointer"
                  style={{ backgroundColor: theme.surfaceSecondary, color: theme.accent }}
                >
                  {bm}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
