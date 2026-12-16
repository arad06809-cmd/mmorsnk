import React from 'react';
import { Lock, Phone, PhoneIncoming, PhoneMissed, PhoneOutgoing, Radio, Users, Video } from 'lucide-react';
import { Language, ServerCallRecord, ThemePalette } from '../types';

interface CallsViewProps {
  theme: ThemePalette;
  lang: Language;
  calls: ServerCallRecord[];
  onStartCall: (contactName: string, type: 'voice' | 'video' | 'group_voice' | 'livestream') => void;
}

export const CallsView: React.FC<CallsViewProps> = ({
  theme,
  lang,
  calls,
  onStartCall,
}) => {
  const isFa = lang === 'fa';

  return (
    <div
      className="flex h-full flex-1 flex-col overflow-hidden"
      style={{ backgroundColor: theme.windowBg, color: theme.textPrimary }}
    >
      <header
        className="flex h-14 shrink-0 items-center justify-between px-4"
        style={{
          backgroundColor: theme.actionBarBg,
          borderBottom: `1px solid ${theme.divider}`,
        }}
      >
        <h2 className="text-base font-semibold">{isFa ? 'تماس‌ها و پخش زنده' : 'Calls & Livestreams'}</h2>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onStartCall('نکسو Core Room', 'group_voice')}
            className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: theme.surfaceSecondary, color: theme.accent }}
          >
            <Users size={13} /> {isFa ? 'ویس‌چت گروهی' : 'Group Voice'}
          </button>
          <button
            type="button"
            onClick={() => onStartCall('Channel Live Stream', 'livestream')}
            className="flex items-center gap-1 rounded-lg bg-rose-500/20 px-2.5 py-1.5 text-xs font-semibold text-rose-300 cursor-pointer"
          >
            <Radio size={13} /> {isFa ? 'لایو' : 'Live'}
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-3 pb-20 sm:p-5">
        <div className="mx-auto max-w-2xl space-y-2">
          {calls.map((call) => (
            <div
              key={call.id}
              className="flex min-h-[64px] items-center justify-between rounded-2xl px-3.5 py-2.5"
              style={{ backgroundColor: theme.surfaceSecondary }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ backgroundColor: call.avatarColor }}
                >
                  {call.initials}
                </div>
                <div>
                  <div
                    className="flex items-center gap-1.5 text-sm font-semibold"
                    style={{
                      color: call.direction === 'missed' ? '#f87171' : theme.textPrimary,
                    }}
                  >
                    <span>{call.contactName}</span>
                    {call.encrypted && <Lock size={11} className="text-emerald-400" />}
                  </div>
                  <div
                    className="mt-0.5 flex items-center gap-1.5 text-xs"
                    style={{ color: theme.textSecondary }}
                  >
                    {call.direction === 'incoming' && (
                      <PhoneIncoming size={13} className="text-emerald-400" />
                    )}
                    {call.direction === 'outgoing' && (
                      <PhoneOutgoing size={13} className="text-sky-400" />
                    )}
                    {call.direction === 'missed' && (
                      <PhoneMissed size={13} className="text-rose-400" />
                    )}
                    <span>
                      {call.timestamp} · {call.duration}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onStartCall(call.contactName, 'voice')}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
                  style={{ color: theme.accent }}
                  title="Voice Call"
                >
                  <Phone size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => onStartCall(call.contactName, 'video')}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
                  style={{ color: theme.accent }}
                  title="Video Call"
                >
                  <Video size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
