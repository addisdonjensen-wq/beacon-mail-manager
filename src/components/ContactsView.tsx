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
  Replied: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  Opened: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
  Contacted: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  Queued: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
  Bounced: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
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
    link.download = 'beaconmail-contacts.csv';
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
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            Contact Lists
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Recipients automatically synced from your Gmail sent threads plus contacts you add directly.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredContacts.length === 0}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors whitespace-nowrap disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 text-xs font-semibold text-white shadow-sm hover:from-blue-700 hover:to-indigo-700 transition-all whitespace-nowrap"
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
                  ? 'border-blue-600 bg-blue-50/40 dark:border-blue-500 dark:bg-blue-950/25'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#162032] dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {list.name}
                </span>
                <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
                  {count} {count === 1 ? 'contact' : 'contacts'}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {list.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Contacts Table */}
      <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#162032] overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-3.5 dark:border-slate-800">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            {selectedListId === 'all'
              ? 'All Contacts'
              : contactLists.find((l) => l.id === selectedListId)?.name ?? 'Filtered Contacts'}
          </span>
          {selectedListId !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedListId('all')}
              className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              Show all lists
            </button>
          )}
        </div>

        {filteredContacts.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              No contacts found yet
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Recipients from your Gmail sent history will appear here automatically, or you can add a test contact manually.
            </p>
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Add First Contact</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
                  <th className="py-3 pl-6 pr-4">Contact</th>
                  <th className="py-3 px-4">Company &amp; Role</th>
                  <th className="py-3 px-4">Stage</th>
                  <th className="py-3 px-4">Last Activity</th>
                  <th className="py-3 pl-4 pr-6 text-right">Email</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filteredContacts.map((contact) => (
                  <tr
                    key={contact.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="py-3.5 pl-6 pr-4">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {contact.firstName} {contact.lastName}
                      </div>
                      <div className="font-mono text-xs text-slate-500 dark:text-slate-400">
                        {contact.email}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-800 dark:text-slate-200">
                        {contact.company}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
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
                    <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {contact.lastActivity}
                    </td>
                    <td className="py-3.5 pl-4 pr-6 text-right">
                      <button
                        type="button"
                        onClick={() => onEmailContact(contact)}
                        title={`Send tracked email to ${contact.email}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Add Contact
              </h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    First Name
                  </label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Last Name
                  </label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Company
                  </label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Role
                  </label>
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Assign to List
                </label>
                <select
                  value={listId}
                  onChange={(e) => setListId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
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
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2 text-xs font-semibold text-white"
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
