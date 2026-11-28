import React, { useState, useMemo } from 'react';
import {
  Play,
  Pause,
  Plus,
  Eye,
  X,
  FileEdit,
  CheckCircle2,
  PauseCircle,
  Send,
} from 'lucide-react';
import { Campaign, CampaignStatus, ContactList } from '../types/dashboard';

interface CampaignsViewProps {
  campaigns: Campaign[];
  contactLists: ContactList[];
  searchQuery: string;
  onToggleStatus: (campaignId: string) => void;
  onCreateCampaign: (campaign: Omit<Campaign, 'id' | 'sent' | 'opened' | 'clicked' | 'replied' | 'bounced' | 'lastSentAt'>) => void;
  onSendTestEmail: (campaign: Campaign) => void;
}

const STATUS_CONFIG: Record<
  CampaignStatus,
  { icon: React.ComponentType<{ className?: string }>; classes: string }
> = {
  Running: {
    icon: CheckCircle2,
    classes: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
  Paused: {
    icon: PauseCircle,
    classes: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  },
  Draft: {
    icon: FileEdit,
    classes: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  },
};

export const CampaignsView: React.FC<CampaignsViewProps> = ({
  campaigns,
  contactLists,
  searchQuery,
  onToggleStatus,
  onCreateCampaign,
  onSendTestEmail,
}) => {
  const [statusFilter, setStatusFilter] = useState<'All' | CampaignStatus>('All');
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [newName, setNewName] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [newListName, setNewListName] = useState(
    contactLists[0]?.name ?? 'Gmail Synced Recipients'
  );
  const [newStatus, setNewStatus] = useState<CampaignStatus>('Draft');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return campaigns.filter((c) => {
      const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q) ||
        c.listName.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [campaigns, statusFilter, searchQuery]);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newSubject.trim()) return;
    onCreateCampaign({
      name: newName.trim(),
      subject: newSubject.trim(),
      listName: newListName,
      recipients: 0,
      status: newStatus,
      trackingEnabled: true,
    });
    setNewName('');
    setNewSubject('');
    setNewStatus('Draft');
    setCreateOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            Campaign Tracker
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Create cold email campaigns, dispatch tracked test sends via Gmail, and monitor live metrics.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 text-xs font-semibold text-white shadow-sm hover:from-blue-700 hover:to-indigo-700 transition-all whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>New Campaign</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
          {(['All', 'Running', 'Paused', 'Draft'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                statusFilter === status
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {filtered.length} {filtered.length === 1 ? 'campaign' : 'campaigns'}
        </span>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#162032] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {campaigns.length === 0
                ? 'No campaigns created yet'
                : 'No campaigns match your filters'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {campaigns.length === 0
                ? 'Create your first outbound campaign to organize recipients and send tracked test emails through your connected Gmail account.'
                : 'Adjust your search query or status filter.'}
            </p>
            {campaigns.length === 0 && (
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:from-blue-700 hover:to-indigo-700"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Create First Campaign</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
                  <th className="py-3.5 pl-6 pr-4">Campaign</th>
                  <th className="py-3.5 px-4 text-right">Sent</th>
                  <th className="py-3.5 px-4 text-right">Open Rate</th>
                  <th className="py-3.5 px-4 text-right">Click Rate</th>
                  <th className="py-3.5 px-4 text-right">Reply Rate</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 pl-4 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filtered.map((campaign) => {
                  const openRate =
                    campaign.sent > 0 ? ((campaign.opened / campaign.sent) * 100).toFixed(1) : '0.0';
                  const clickRate =
                    campaign.sent > 0 ? ((campaign.clicked / campaign.sent) * 100).toFixed(1) : '0.0';
                  const replyRate =
                    campaign.sent > 0 ? ((campaign.replied / campaign.sent) * 100).toFixed(1) : '0.0';
                  const statusMeta = STATUS_CONFIG[campaign.status];
                  const StatusIcon = statusMeta.icon;

                  return (
                    <tr
                      key={campaign.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="py-4 pl-6 pr-4 max-w-xs">
                        <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {campaign.name}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                          {campaign.listName} · {campaign.lastSentAt}
                        </div>
                      </td>

                      <td className="py-4 px-4 text-right font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        {campaign.sent.toLocaleString()}
                      </td>

                      <td className="py-4 px-4 text-right font-mono text-xs font-semibold text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                        {openRate}%
                      </td>

                      <td className="py-4 px-4 text-right font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        {clickRate}%
                      </td>

                      <td className="py-4 px-4 text-right font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums whitespace-nowrap">
                        {replyRate}%
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium ${statusMeta.classes}`}
                        >
                          <StatusIcon className="h-3.5 w-3.5" />
                          <span>{campaign.status}</span>
                        </span>
                      </td>

                      <td className="py-4 pl-4 pr-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onToggleStatus(campaign.id)}
                            title={campaign.status === 'Running' ? 'Pause campaign' : 'Resume campaign'}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white transition-colors"
                          >
                            {campaign.status === 'Running' ? (
                              <Pause className="h-4 w-4" />
                            ) : (
                              <Play className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onSendTestEmail(campaign)}
                            title="Send email via Gmail"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-blue-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-blue-400 transition-colors"
                          >
                            <Send className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedCampaign(campaign)}
                            title="Inspect campaign metrics"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white transition-colors"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Campaign Detail Drawer */}
      {selectedCampaign && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs">
          <div className="h-full w-full max-w-md border-l border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900 overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {selectedCampaign.name}
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  List: {selectedCampaign.listName} · {selectedCampaign.status}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCampaign(null)}
                aria-label="Close drawer"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 space-y-5">
              <div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Subject Line
                </span>
                <p className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                  {selectedCampaign.subject}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 border-y border-slate-200 py-4 dark:border-slate-800">
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">Sent</span>
                  <div className="mt-0.5 font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                    {selectedCampaign.sent.toLocaleString()}
                  </div>
                </div>
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">Opened</span>
                  <div className="mt-0.5 font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                    {selectedCampaign.opened.toLocaleString()}
                  </div>
                </div>
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">Clicked</span>
                  <div className="mt-0.5 font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                    {selectedCampaign.clicked.toLocaleString()}
                  </div>
                </div>
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">Replied</span>
                  <div className="mt-0.5 font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {selectedCampaign.replied.toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onSendTestEmail(selectedCampaign);
                    setSelectedCampaign(null);
                  }}
                  className="flex-1 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:from-blue-700 hover:to-indigo-700"
                >
                  Send Email via Gmail
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleStatus(selectedCampaign.id);
                    setSelectedCampaign(null);
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {selectedCampaign.status === 'Running' ? 'Pause' : 'Activate'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Campaign Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Create Cold Email Campaign
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Campaign Name
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g., Founder Outreach Test"
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Email Subject Line
                </label>
                <input
                  type="text"
                  required
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  placeholder="e.g., Quick question about {{company}}"
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Contact List
                  </label>
                  <select
                    value={newListName}
                    onChange={(e) => setNewListName(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    {contactLists.map((list) => (
                      <option key={list.id} value={list.name}>
                        {list.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Initial Status
                  </label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as CampaignStatus)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Running">Running</option>
                    <option value="Paused">Paused</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:from-blue-700 hover:to-indigo-700"
                >
                  Create Campaign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
