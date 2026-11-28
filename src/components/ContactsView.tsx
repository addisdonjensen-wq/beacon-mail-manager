import React, { useState, useMemo } from 'react';
import { Download, UserPlus, X, Send } from 'lucide-react';
import { Contact, ContactList } from '../types/dashboard';

interface ContactsViewProps {
  contactLists: ContactList[];
  contacts: Contact[];
  searchQuery: string;
  onAddContact: (contact: Omit<Contact, 'id' | 'lastActivity'>) => void;
  onEmailContact: (contact: Contact) => void;
}

const STAGE_CLASSES: Record<Contact['stage'], string> = {
  Replied: 'bg-emerald-50 text-emerald-700 dark:bg-[#282A2C] dark:text-[#81C995]',
  Opened: 'bg-blue-50 text-[#4285F4] dark:bg-[#282A2C] dark:text-[#8AB4F8]',
  Contacted: 'bg-neutral-100 text-neutral-700 dark:bg-[#282A2C] dark:text-[#C4C7C5]',
  Queued: 'bg-purple-50 text-[#9B72CB] dark:bg-[#282A2C] dark:text-[#C58AF9]',
  Bounced: 'bg-rose-50 text-[#D96570] dark:bg-[#282A2C] dark:text-[#F28B82]',
};

export const ContactsView: React.FC<ContactsViewProps> = ({
  contactLists,
  contacts,
  searchQuery,
  onAddContact,
  onEmailContact,
}) => {
  const [selectedListId, setSelectedListId] = useState<string>('all');
  const [addModalOpen, setAddModalOpen] = useState(false);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [listId, setListId] = useState(contactLists[1]?.id ?? contactLists[0]?.id ?? 'lst_manual');

  const filteredContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return contacts.filter((c) => {
      const matchesList = selectedListId === 'all' || c.listId === selectedListId;
      const matchesQuery =
        !q ||
        `${c.firstName} ${c.lastName}`.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.company.toLowerCase().includes(q) ||
        c.role.toLowerCase().includes(q);
      return matchesList && matchesQuery;
    });
  }, [contacts, selectedListId, searchQuery]);

  const handleExportCsv = () => {
    const headers = ['First Name', 'Last Name', 'Email', 'Company', 'Role', 'Stage', 'Last Activity'];
    const rows = filteredContacts.map((c) => [
      c.firstName,
      c.lastName,
      c.email,
      c.company,
      c.role,
      c.stage,
      c.lastActivity,
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'gmailmanager-contacts.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !email.trim()) return;
    onAddContact({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      company: company.trim() || 'Independent',
      role: role.trim() || 'Recipient',
      listId,
      stage: 'Queued',
    });
    setFirstName('');
    setLastName('');
    setEmail('');
    setCompany('');
    setRole('');
    setAddModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#1F1F1F] dark:text-[#E3E3E3] text-balance">
            Contact Lists
          </h2>
          <p className="mt-1 text-sm text-neutral-500 dark:text-[#9AA0A6]">
            Recipients automatically synced from your Gmail sent threads plus contacts you add directly.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredContacts.length === 0}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-[#333537] dark:bg-[#1E1F20] dark:text-[#E3E3E3] dark:hover:bg-[#282A2C] transition-colors whitespace-nowrap disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-xl gemini-gradient gemini-gradient-hover px-4 text-xs font-semibold text-white shadow-sm transition-all whitespace-nowrap"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Add Contact</span>
          </button>
        </div>
      </div>

      {/* Real Contact Lists Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {contactLists.map((list) => {
          const isSelected = selectedListId === list.id;
          const count = contacts.filter((c) => c.listId === list.id).length;
          return (
            <button
              key={list.id}
              type="button"
              onClick={() => setSelectedListId(isSelected ? 'all' : list.id)}
              className={`text-left rounded-2xl border p-4 transition-all ${
                isSelected
                  ? 'border-[#4285F4] bg-[#4285F4]/8 dark:border-[#8AB4F8] dark:bg-[#282A2C]'
                  : 'border-neutral-200 bg-white hover:border-neutral-300 dark:border-[#333537] dark:bg-[#1E1F20] dark:hover:border-[#5F6368]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] truncate">
                  {list.name}
                </span>
                <span className="font-mono text-xs font-semibold text-[#4285F4] dark:text-[#8AB4F8] tabular-nums">
                  {count} {count === 1 ? 'contact' : 'contacts'}
                </span>
              </div>
              <p className="mt-1 text-xs text-neutral-500 dark:text-[#9AA0A6]">
                {list.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Contacts Table */}
      <div className="rounded-2xl border border-neutral-200 bg-white dark:border-[#333537] dark:bg-[#1E1F20] overflow-hidden">
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-3.5 dark:border-[#2D2E30]">
          <span className="text-xs font-semibold text-neutral-700 dark:text-[#E3E3E3]">
            {selectedListId === 'all'
              ? 'All Contacts'
              : contactLists.find((l) => l.id === selectedListId)?.name ?? 'Filtered Contacts'}
          </span>
          {selectedListId !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedListId('all')}
              className="text-xs font-medium text-[#4285F4] hover:underline dark:text-[#8AB4F8]"
            >
              Show all lists
            </button>
          )}
        </div>

        {filteredContacts.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-[#1F1F1F] dark:text-[#E3E3E3]">
              No contacts found yet
            </p>
            <p className="mt-1 text-xs text-neutral-500 dark:text-[#9AA0A6]">
              Recipients from your Gmail sent history will appear here automatically, or you can add a test contact manually.
            </p>
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-xl gemini-gradient gemini-gradient-hover px-4 py-2 text-xs font-semibold text-white"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Add First Contact</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50/80 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:border-[#2D2E30] dark:bg-[#131314] dark:text-[#9AA0A6]">
                  <th className="py-3 pl-6 pr-4">Contact</th>
                  <th className="py-3 px-4">Company &amp; Role</th>
                  <th className="py-3 px-4">Stage</th>
                  <th className="py-3 px-4">Last Activity</th>
                  <th className="py-3 pl-4 pr-6 text-right">Email</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-[#2D2E30] text-sm">
                {filteredContacts.map((contact) => (
                  <tr
                    key={contact.id}
                    className="hover:bg-neutral-50/70 dark:hover:bg-[#282A2C]/50 transition-colors"
                  >
                    <td className="py-3.5 pl-6 pr-4">
                      <div className="font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]">
                        {contact.firstName} {contact.lastName}
                      </div>
                      <div className="font-mono text-xs text-neutral-500 dark:text-[#9AA0A6]">
                        {contact.email}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-neutral-800 dark:text-[#E3E3E3]">
                        {contact.company}
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-[#9AA0A6]">
                        {contact.role}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-md px-2 py-1 text-xs font-medium ${STAGE_CLASSES[contact.stage]}`}
                      >
                        {contact.stage}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-neutral-500 dark:text-[#9AA0A6] tabular-nums whitespace-nowrap">
                      {contact.lastActivity}
                    </td>
                    <td className="py-3.5 pl-4 pr-6 text-right">
                      <button
                        type="button"
                        onClick={() => onEmailContact(contact)}
                        title={`Send tracked email to ${contact.email}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50 dark:border-[#333537] dark:text-[#E3E3E3] dark:hover:bg-[#282A2C] transition-colors"
                      >
                        <Send className="h-3 w-3" />
                        <span>Send</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Contact Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl dark:border-[#333537] dark:bg-[#1E1F20]">
            <div className="flex items-center justify-between border-b border-neutral-200 pb-4 dark:border-[#2D2E30]">
              <h3 className="font-display text-base font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]">
                Add Contact
              </h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="text-neutral-400 hover:text-neutral-600 dark:hover:text-[#E3E3E3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-[#C4C7C5] mb-1">
                    First Name
                  </label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm text-[#1F1F1F] dark:border-[#333537] dark:bg-[#131314] dark:text-[#E3E3E3]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-[#C4C7C5] mb-1">
                    Last Name
                  </label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm text-[#1F1F1F] dark:border-[#333537] dark:bg-[#131314] dark:text-[#E3E3E3]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-[#C4C7C5] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm text-[#1F1F1F] dark:border-[#333537] dark:bg-[#131314] dark:text-[#E3E3E3]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-[#C4C7C5] mb-1">
                    Company
                  </label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm text-[#1F1F1F] dark:border-[#333537] dark:bg-[#131314] dark:text-[#E3E3E3]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-[#C4C7C5] mb-1">
                    Role
                  </label>
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm text-[#1F1F1F] dark:border-[#333537] dark:bg-[#131314] dark:text-[#E3E3E3]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-[#C4C7C5] mb-1">
                  Assign to List
                </label>
                <select
                  value={listId}
                  onChange={(e) => setListId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm text-[#1F1F1F] dark:border-[#333537] dark:bg-[#131314] dark:text-[#E3E3E3]"
                >
                  {contactLists.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="rounded-xl border border-neutral-200 px-4 py-2 text-xs font-semibold text-neutral-700 dark:border-[#333537] dark:text-[#C4C7C5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl gemini-gradient gemini-gradient-hover px-5 py-2 text-xs font-semibold text-white"
                >
                  Save Contact
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
