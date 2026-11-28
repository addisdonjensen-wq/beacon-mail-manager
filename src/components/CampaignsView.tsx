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
    classes: 'bg-emerald-50 text-emerald-700 dark:bg-[#282A2C] dark:text-[#81C995]',
  },
  Paused: {
    icon: PauseCircle,
    classes: 'bg-amber-50 text-amber-700 dark:bg-[#282A2C] dark:text-amber-300',
  },
  Draft: {
    icon: FileEdit,
    classes: 'bg-neutral-100 text-neutral-600 dark:bg-[#282A2C] dark:text-[#C4C7C5]',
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
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#1F1F1F] dark:text-[#E3E3E3] text-balance">
            Campaign Tracker
          </h2>
          <p className="mt-1 text-sm text-neutral-500 dark:text-[#9AA0A6]">
            Create cold email campaigns, dispatch tracked test sends via Gmail, and monitor live metrics.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-xl gemini-gradient gemini-gradient-hover px-4 text-xs font-semibold text-white shadow-sm transition-all whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>New Campaign</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 rounded-xl bg-neutral-100 p-1 dark:bg-[#1E1F20] border border-neutral-200/70 dark:border-[#333537]">
          {(['All', 'Running', 'Paused', 'Draft'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                statusFilter === status
                  ? 'bg-white text-[#1F1F1F] shadow-xs dark:bg-[#282A2C] dark:text-[#E3E3E3]'
                  : 'text-neutral-600 hover:text-neutral-900 dark:text-[#9AA0A6] dark:hover:text-[#E3E3E3]'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <span className="text-xs text-neutral-500 dark:text-[#9AA0A6] tabular-nums">
          {filtered.length} {filtered.length === 1 ? 'campaign' : 'campaigns'}
        </span>
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white dark:border-[#333537] dark:bg-[#1E1F20] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-sm font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]">
              {campaigns.length === 0
                ? 'No campaigns created yet'
                : 'No campaigns match your filters'}
            </p>
            <p className="mt-1 text-xs text-neutral-500 dark:text-[#9AA0A6] max-w-md mx-auto">
              {campaigns.length === 0
                ? 'Create your first outbound campaign to organize recipients and send tracked test emails through your connected Gmail account.'
                : 'Adjust your search query or status filter.'}
            </p>
            {campaigns.length === 0 && (
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="mt-4 inline-flex items-center gap-2 rounded-xl gemini-gradient gemini-gradient-hover px-4 py-2 text-xs font-semibold text-white"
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
                <tr className="border-b border-neutral-200 bg-neutral-50/80 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:border-[#2D2E30] dark:bg-[#131314] dark:text-[#9AA0A6]">
                  <th className="py-3.5 pl-6 pr-4">Campaign</th>
                  <th className="py-3.5 px-4 text-right">Sent</th>
                  <th className="py-3.5 px-4 text-right">Open Rate</th>
                  <th className="py-3.5 px-4 text-right">Click Rate</th>
                  <th className="py-3.5 px-4 text-right">Reply Rate</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 pl-4 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-[#2D2E30] text-sm">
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
                      className="hover:bg-neutral-50/70 dark:hover:bg-[#282A2C]/50 transition-colors"
                    >
                      <td className="py-4 pl-6 pr-4 max-w-xs">
                        <div className="font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] truncate">
                          {campaign.name}
                        </div>
                        <div className="mt-0.5 text-xs text-neutral-500 dark:text-[#9AA0A6] truncate">
                          {campaign.listName} · {campaign.lastSentAt}
                        </div>
                      </td>

                      <td className="py-4 px-4 text-right font-mono text-xs text-neutral-700 dark:text-[#C4C7C5] tabular-nums whitespace-nowrap">
                        {campaign.sent.toLocaleString()}
                      </td>

                      <td className="py-4 px-4 text-right font-mono text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] tabular-nums whitespace-nowrap">
                        {openRate}%
                      </td>

                      <td className="py-4 px-4 text-right font-mono text-xs text-neutral-700 dark:text-[#C4C7C5] tabular-nums whitespace-nowrap">
                        {clickRate}%
                      </td>

                      <td className="py-4 px-4 text-right font-mono text-xs font-semibold text-emerald-600 dark:text-[#81C995] tabular-nums whitespace-nowrap">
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
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:text-[#9AA0A6] dark:hover:bg-[#282A2C] dark:hover:text-[#E3E3E3] transition-colors"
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
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-[#4285F4] dark:text-[#9AA0A6] dark:hover:bg-[#282A2C] dark:hover:text-[#8AB4F8] transition-colors"
                          >
                            <Send className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedCampaign(campaign)}
                            title="Inspect campaign metrics"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:text-[#9AA0A6] dark:hover:bg-[#282A2C] dark:hover:text-[#E3E3E3] transition-colors"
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
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs">
          <div className="h-full w-full max-w-md border-l border-neutral-200 bg-white p-6 shadow-2xl dark:border-[#333537] dark:bg-[#1E1F20] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-neutral-200 pb-4 dark:border-[#2D2E30]">
              <div>
                <h3 className="font-display text-lg font-bold text-[#1F1F1F] dark:text-[#E3E3E3]">
                  {selectedCampaign.name}
                </h3>
                <p className="mt-1 text-xs text-neutral-500 dark:text-[#9AA0A6]">
                  List: {selectedCampaign.listName} · {selectedCampaign.status}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCampaign(null)}
                aria-label="Close drawer"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-100 dark:hover:bg-[#282A2C]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 space-y-5">
              <div>
                <span className="text-xs font-medium text-neutral-500 dark:text-[#9AA0A6]">
                  Subject Line
                </span>
                <p className="mt-1 text-sm font-medium text-[#1F1F1F] dark:text-[#E3E3E3]">
                  {selectedCampaign.subject}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 border-y border-neutral-200 py-4 dark:border-[#2D2E30]">
                <div>
                  <span className="text-xs text-neutral-500 dark:text-[#9AA0A6]">Sent</span>
                  <div className="mt-0.5 font-mono text-lg font-bold text-[#1F1F1F] dark:text-[#E3E3E3] tabular-nums">
                    {selectedCampaign.sent.toLocaleString()}
                  </div>
                </div>
                <div>
                  <span className="text-xs text-neutral-500 dark:text-[#9AA0A6]">Opened</span>
                  <div className="mt-0.5 font-mono text-lg font-bold text-[#1F1F1F] dark:text-[#E3E3E3] tabular-nums">
                    {selectedCampaign.opened.toLocaleString()}
                  </div>
                </div>
                <div>
                  <span className="text-xs text-neutral-500 dark:text-[#9AA0A6]">Clicked</span>
                  <div className="mt-0.5 font-mono text-lg font-bold text-[#1F1F1F] dark:text-[#E3E3E3] tabular-nums">
                    {selectedCampaign.clicked.toLocaleString()}
                  </div>
                </div>
                <div>
                  <span className="text-xs text-neutral-500 dark:text-[#9AA0A6]">Replied</span>
                  <div className="mt-0.5 font-mono text-lg font-bold text-emerald-600 dark:text-[#81C995] tabular-nums">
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
                  className="flex-1 rounded-xl gemini-gradient gemini-gradient-hover px-4 py-2.5 text-xs font-semibold text-white"
                >
                  Send Email via Gmail
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleStatus(selectedCampaign.id);
                    setSelectedCampaign(null);
                  }}
                  className="rounded-xl border border-neutral-200 px-4 py-2.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-[#333537] dark:text-[#E3E3E3] dark:hover:bg-[#282A2C]"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl dark:border-[#333537] dark:bg-[#1E1F20]">
            <div className="flex items-center justify-between border-b border-neutral-200 pb-4 dark:border-[#2D2E30]">
              <h3 className="font-display text-base font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]">
                Create Cold Email Campaign
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="text-neutral-400 hover:text-neutral-600 dark:hover:text-[#E3E3E3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-[#C4C7C5] mb-1.5">
                  Campaign Name
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g., Founder Outreach Test"
                  className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-sm text-[#1F1F1F] focus:border-[#4285F4] focus:outline-none dark:border-[#333537] dark:bg-[#131314] dark:text-[#E3E3E3]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-[#C4C7C5] mb-1.5">
                  Email Subject Line
                </label>
                <input
                  type="text"
                  required
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  placeholder="e.g., Quick question about {{company}}"
                  className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-sm text-[#1F1F1F] focus:border-[#4285F4] focus:outline-none dark:border-[#333537] dark:bg-[#131314] dark:text-[#E3E3E3]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-[#C4C7C5] mb-1.5">
                    Contact List
                  </label>
                  <select
                    value={newListName}
                    onChange={(e) => setNewListName(e.target.value)}
                    className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm text-[#1F1F1F] focus:border-[#4285F4] focus:outline-none dark:border-[#333537] dark:bg-[#131314] dark:text-[#E3E3E3]"
                  >
                    {contactLists.map((list) => (
                      <option key={list.id} value={list.name}>
                        {list.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-[#C4C7C5] mb-1.5">
                    Initial Status
                  </label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as CampaignStatus)}
                    className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm text-[#1F1F1F] focus:border-[#4285F4] focus:outline-none dark:border-[#333537] dark:bg-[#131314] dark:text-[#E3E3E3]"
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
                  className="rounded-xl border border-neutral-200 px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-[#333537] dark:text-[#C4C7C5] dark:hover:bg-[#282A2C]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl gemini-gradient gemini-gradient-hover px-5 py-2 text-xs font-semibold text-white"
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
