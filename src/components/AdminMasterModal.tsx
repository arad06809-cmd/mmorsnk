import React, { useState } from 'react';
import { BadgeCheck, Check, History, ShieldAlert, Star, Users, X } from 'lucide-react';
import { AuditLogItem, Language, ReportItem, ServerUser, ThemePalette } from '../types';
import { apiFetch } from '../utils/api';

interface AdminMasterModalProps {
  open: boolean;
  theme: ThemePalette;
  lang: Language;
  reports: ReportItem[];
  users: ServerUser[];
  auditLogs: AuditLogItem[];
  onRefreshBootstrap: () => Promise<void>;
  onClose: () => void;
}

export const AdminMasterModal: React.FC<AdminMasterModalProps> = ({
  open,
  theme,
  lang,
  reports,
  users,
  auditLogs,
  onRefreshBootstrap,
  onClose,
}) => {
  const [tab, setTab] = useState<'reports' | 'users' | 'audit'>('reports');
  const [busy, setBusy] = useState(false);

  if (!open) return null;
  const isFa = lang === 'fa';

  const runAction = async (payload: Record<string, unknown>) => {
    setBusy(true);
    try {
      await apiFetch('/api/admin/action', { method: 'POST', json: payload });
      await onRefreshBootstrap();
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
            <ShieldAlert size={20} className="text-rose-400" />
            <h3 className="text-base font-bold">
              {isFa ? 'پنل مدیریت کل پلتفرم' : 'Master Admin Panel'}
            </h3>
          </div>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X size={19} />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5 px-4 py-2" style={{ borderBottom: `1px solid ${theme.divider}` }}>
          {(
            [
              { id: 'reports', label: `${isFa ? 'گزارش‌ها' : 'Reports'} (${reports.length})` },
              { id: 'users', label: `${isFa ? 'کاربران' : 'Users'} (${users.length})` },
              { id: 'audit', label: isFa ? 'لاگ امنیتی' : 'Audit Logs' },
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

        <div className="flex-1 space-y-2.5 overflow-y-auto p-4 text-xs">
          {tab === 'reports' &&
            reports.map((rep) => (
              <div
                key={rep.id}
                className="space-y-2 rounded-2xl p-3"
                style={{ backgroundColor: theme.surfaceSecondary }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold">
                    [{rep.targetType}] {rep.targetTitle}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      rep.status === 'open'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    {rep.status}
                  </span>
                </div>
                <div style={{ color: theme.textSecondary }}>
                  By {rep.reporterName} · {rep.reason}
                </div>
                {rep.status === 'open' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        runAction({ action: 'resolveReport', targetId: rep.id, status: 'resolved' })
                      }
                      className="flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1 font-semibold text-emerald-300 cursor-pointer"
                    >
                      <Check size={12} /> Resolve
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        runAction({ action: 'resolveReport', targetId: rep.id, status: 'dismissed' })
                      }
                      className="rounded-lg bg-white/10 px-2.5 py-1 cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))}

          {tab === 'users' &&
            users.map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between rounded-2xl p-3"
                style={{ backgroundColor: theme.surfaceSecondary }}
              >
                <div className="flex items-center gap-2.5">
                  <Users size={16} style={{ color: theme.accent }} />
                  <div>
                    <div className="flex items-center gap-1 font-bold">
                      <span>
                        {u.firstName} {u.lastName}
                      </span>
                      {u.verified && <BadgeCheck size={14} style={{ color: theme.accent }} />}
                    </div>
                    <div style={{ color: theme.textSecondary }}>@{u.username}</div>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runAction({ action: 'toggleVerify', targetId: u.id })}
                    className="rounded-lg bg-sky-500/20 px-2.5 py-1 font-semibold text-sky-300 cursor-pointer"
                  >
                    {u.verified ? 'Unverify' : 'Verify ✓'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runAction({ action: 'grantStars', targetId: u.id })}
                    className="flex items-center gap-1 rounded-lg bg-amber-500/20 px-2.5 py-1 font-semibold text-amber-300 cursor-pointer"
                  >
                    <Star size={11} /> +500
                  </button>
                </div>
              </div>
            ))}

          {tab === 'audit' &&
            auditLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-start gap-2 rounded-xl p-2.5"
                style={{ backgroundColor: theme.surfaceSecondary }}
              >
                <History size={14} className="mt-0.5 shrink-0" style={{ color: theme.accent }} />
                <div>
                  <div>
                    <strong>{log.action}</strong> — {log.details}
                  </div>
                  <div style={{ color: theme.textSecondary }}>
                    {log.actorName} · {new Date(log.timestamp).toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};
