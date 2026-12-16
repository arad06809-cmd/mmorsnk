import React, { useMemo, useState } from 'react';
import {
  Ban,
  Cake,
  Check,
  Copy,
  MessageSquare,
  Search,
  ShieldCheck,
  StickyNote,
  UserPlus,
  X,
} from 'lucide-react';
import { CountryInfo, Language, ServerUser, ThemePalette } from '../types';
import { formatPhoneWithCountries } from '../utils/phoneFormat';

interface ContactsViewProps {
  theme: ThemePalette;
  lang: Language;
  currentUser: ServerUser;
  contacts: ServerUser[];
  onlineUserIds: string[];
  countries: CountryInfo[];
  onStartChat: (contact: ServerUser) => void;
  onAddContact: (payload: {
    firstName: string;
    lastName: string;
    username: string;
    phone: string;
    bio: string;
  }) => Promise<void>;
  onContactRelation: (
    targetId: string,
    action: 'block' | 'unblock' | 'trust' | 'untrust' | 'note',
    note?: string
  ) => Promise<void>;
}

export const ContactsView: React.FC<ContactsViewProps> = ({
  theme,
  lang,
  currentUser,
  contacts,
  onlineUserIds,
  countries,
  onStartChat,
  onAddContact,
  onContactRelation,
}) => {
  const [query, setQuery] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'online' | 'trusted' | 'blocked'>('all');
  const [adding, setAdding] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [phoneInput, setPhoneInput] = useState('98912');
  const [bio, setBio] = useState('');
  const [noteModal, setNoteModal] = useState<{ user: ServerUser; text: string } | null>(null);
  const [inviteCopied, setInviteCopied] = useState(false);

  const isFa = lang === 'fa';
  const livePhone = useMemo(
    () => formatPhoneWithCountries(phoneInput, countries),
    [phoneInput, countries]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return contacts
      .filter((c) => c.id !== currentUser.id)
      .filter((c) => {
        if (filterTab === 'online') return onlineUserIds.includes(c.id);
        if (filterTab === 'trusted') return currentUser.trustedIds?.includes(c.id);
        if (filterTab === 'blocked') return currentUser.blockedIds?.includes(c.id);
        return true;
      })
      .filter((c) => {
        if (!q) return true;
        const full = `${c.firstName} ${c.lastName}`.toLowerCase();
        return (
          full.includes(q) ||
          c.username.toLowerCase().includes(q) ||
          c.phone.includes(q)
        );
      });
  }, [contacts, currentUser, filterTab, onlineUserIds, query]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim()) return;
    const digits = phoneInput.replace(/\D/g, '') || '989120001122';
    await onAddContact({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      username: username.trim().replace(/^@/, '') || firstName.trim().toLowerCase(),
      phone: digits,
      bio: bio.trim() || 'نکسو Contact',
    });
    setFirstName('');
    setLastName('');
    setUsername('');
    setPhoneInput('98912');
    setBio('');
    setAdding(false);
  };

  return (
    <div
      className="flex h-full flex-1 flex-col overflow-hidden"
      style={{ backgroundColor: theme.windowBg, color: theme.textPrimary }}
    >
      <div
        className="flex h-14 shrink-0 items-center justify-between px-4 sm:px-6"
        style={{
          backgroundColor: theme.actionBarBg,
          borderBottom: `1px solid ${theme.divider}`,
        }}
      >
        <div>
          <h2 className="text-base font-semibold">{isFa ? 'مخاطبین' : 'Contacts'}</h2>
          <p className="text-[11px]" style={{ color: theme.textSecondary }}>
            {filtered.length} {isFa ? 'مخاطب' : 'contacts'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(`https://nokso.t.me/${currentUser.username}`);
              setInviteCopied(true);
              setTimeout(() => setInviteCopied(false), 1800);
            }}
            className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium cursor-pointer"
            style={{ backgroundColor: theme.surfaceSecondary, color: theme.accent }}
          >
            {inviteCopied ? <Check size={13} /> : <Copy size={13} />}
            <span className="hidden sm:inline">{isFa ? 'لینک دعوت' : 'Invite Link'}</span>
          </button>
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
            style={{ backgroundColor: theme.accent }}
          >
            <UserPlus size={15} />
            <span>{isFa ? 'افزودن' : 'Add'}</span>
          </button>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col overflow-hidden p-4 sm:p-6">
        <div
          className="mb-3 flex items-center gap-2 rounded-xl px-3.5 py-2"
          style={{ backgroundColor: theme.surfaceSecondary }}
        >
          <Search size={16} style={{ color: theme.textSecondary }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isFa
                ? 'جست‌وجو با نام، @آیدی یا شماره...'
                : 'Search by name, @username, or phone...'
            }
            className="w-full bg-transparent text-sm outline-none"
            style={{ color: theme.textPrimary }}
          />
        </div>

        {/* Category Filter Tabs */}
        <div className="mb-3 grid grid-cols-4 gap-1.5">
          {(
            [
              { id: 'all', label: isFa ? 'همه' : 'All' },
              { id: 'online', label: isFa ? 'آنلاین' : 'Online' },
              { id: 'trusted', label: isFa ? 'مورد اعتماد' : 'Trusted' },
              { id: 'blocked', label: isFa ? 'مسدود' : 'Blocked' },
            ] as const
          ).map((ft) => (
            <button
              key={ft.id}
              type="button"
              onClick={() => setFilterTab(ft.id)}
              className="rounded-xl py-1.5 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: filterTab === ft.id ? `${theme.accent}28` : theme.surfaceSecondary,
                color: filterTab === ft.id ? theme.accent : theme.textSecondary,
              }}
            >
              {ft.label}
            </button>
          ))}
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto pb-16">
          {filtered.map((contact) => {
            const { formatted } = formatPhoneWithCountries(contact.phone, countries);
            const initials = `${contact.firstName[0] || ''}${
              contact.lastName[0] || ''
            }`.toUpperCase();
            const isOnline = onlineUserIds.includes(contact.id);
            const isBlocked = currentUser.blockedIds?.includes(contact.id);
            const isTrusted = currentUser.trustedIds?.includes(contact.id);
            const note = currentUser.contactNotes?.[contact.id];

            return (
              <div
                key={contact.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl p-3"
                style={{ backgroundColor: theme.surfaceSecondary }}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="relative shrink-0">
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-full text-sm font-semibold text-white"
                      style={{ backgroundColor: contact.avatarColor }}
                    >
                      {initials}
                    </div>
                    {isOnline && (
                      <span
                        className="absolute right-0 bottom-0 h-3 w-3 rounded-full border-2"
                        style={{
                          backgroundColor: '#4dcd5e',
                          borderColor: theme.surfaceSecondary,
                        }}
                      />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-semibold">
                        {contact.firstName} {contact.lastName}
                      </span>
                      <span className="text-xs" style={{ color: theme.accent }}>
                        @{contact.username}
                      </span>
                      {isTrusted && <ShieldCheck size={13} className="text-emerald-400" />}
                    </div>
                    <div
                      className="mt-0.5 flex flex-wrap items-center gap-2 text-xs"
                      style={{ color: theme.textSecondary }}
                    >
                      <span>{formatted || contact.phone}</span>
                      {contact.birthday && (
                        <span className="flex items-center gap-1 text-pink-300">
                          <Cake size={11} /> {contact.birthday}
                        </span>
                      )}
                    </div>
                    {note && (
                      <div className="mt-1 text-[11px] italic" style={{ color: theme.accent }}>
                        📝 {note}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setNoteModal({ user: contact, text: note || '' })
                    }
                    className="rounded-lg bg-white/5 p-2 hover:bg-white/10 cursor-pointer"
                    title="Private Note"
                  >
                    <StickyNote size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onContactRelation(contact.id, isTrusted ? 'untrust' : 'trust')
                    }
                    className="rounded-lg bg-white/5 p-2 hover:bg-white/10 cursor-pointer"
                    style={{ color: isTrusted ? '#34d399' : theme.textSecondary }}
                    title="Trusted Contact"
                  >
                    <ShieldCheck size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onContactRelation(contact.id, isBlocked ? 'unblock' : 'block')
                    }
                    className="rounded-lg bg-white/5 p-2 hover:bg-white/10 cursor-pointer"
                    style={{ color: isBlocked ? '#f87171' : theme.textSecondary }}
                    title={isBlocked ? 'Unblock' : 'Block'}
                  >
                    <Ban size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartChat(contact)}
                    className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium cursor-pointer"
                    style={{ backgroundColor: `${theme.accent}20`, color: theme.accent }}
                  >
                    <MessageSquare size={13} />
                    <span>{isFa ? 'پیام' : 'Chat'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Contact Modal */}
      {adding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md space-y-3 rounded-2xl p-5 shadow-2xl"
            style={{
              backgroundColor: theme.windowBg,
              color: theme.textPrimary,
              border: `1px solid ${theme.divider}`,
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">
                {isFa ? 'افزودن مخاطب جدید' : 'New Contact'}
              </h3>
              <button type="button" onClick={() => setAdding(false)} className="cursor-pointer">
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="First name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="rounded-lg px-3 py-2 text-sm outline-none"
                style={{ backgroundColor: theme.surfaceSecondary }}
              />
              <input
                type="text"
                placeholder="Last name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="rounded-lg px-3 py-2 text-sm outline-none"
                style={{ backgroundColor: theme.surfaceSecondary }}
              />
            </div>
            <input
              type="text"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-lg px-3 py-2 text-sm outline-none"
              style={{ backgroundColor: theme.surfaceSecondary }}
            />
            <div>
              <input
                type="text"
                required
                placeholder="Phone digits (e.g. 989123456789)"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                className="w-full rounded-lg px-3 py-2 text-sm outline-none"
                style={{ backgroundColor: theme.surfaceSecondary }}
              />
              <div className="mt-1 text-xs" style={{ color: theme.textSecondary }}>
                {livePhone.formatted || '—'} {livePhone.country ? `(${livePhone.country.name})` : ''}
              </div>
            </div>
            <input
              type="text"
              placeholder="Bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-lg px-3 py-2 text-sm outline-none"
              style={{ backgroundColor: theme.surfaceSecondary }}
            />
            <button
              type="submit"
              className="min-h-[42px] w-full rounded-xl text-xs font-semibold text-white cursor-pointer"
              style={{ backgroundColor: theme.accent }}
            >
              {isFa ? 'ایجاد مخاطب' : 'Create Contact'}
            </button>
          </form>
        </div>
      )}

      {/* Private Contact Note Modal */}
      {noteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div
            className="w-full max-w-xs space-y-3 rounded-2xl p-5 shadow-2xl"
            style={{ backgroundColor: theme.windowBg, color: theme.textPrimary }}
          >
            <h3 className="text-sm font-bold">
              {isFa ? 'یادداشت خصوصی برای' : 'Private Note for'} {noteModal.user.firstName}
            </h3>
            <input
              type="text"
              value={noteModal.text}
              onChange={(e) => setNoteModal({ ...noteModal, text: e.target.value })}
              placeholder="Note..."
              className="w-full rounded-xl px-3 py-2 text-xs outline-none"
              style={{ backgroundColor: theme.surfaceSecondary }}
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setNoteModal(null)}
                className="flex-1 rounded-xl py-2 text-xs cursor-pointer"
                style={{ backgroundColor: theme.surfaceSecondary }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onContactRelation(noteModal.user.id, 'note', noteModal.text);
                  setNoteModal(null);
                }}
                className="flex-1 rounded-xl py-2 text-xs font-semibold text-white cursor-pointer"
                style={{ backgroundColor: theme.accent }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
