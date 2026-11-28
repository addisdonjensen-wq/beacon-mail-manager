import React, { useState, useMemo } from 'react';
import { Send, Code2, Eye, Plus, X } from 'lucide-react';
import { EmailTemplate } from '../types/dashboard';
import { injectTrackingPixel, rewriteTrackingLinks } from '../services/gmailApi';

interface TemplatesViewProps {
  templates: EmailTemplate[];
  searchQuery: string;
  trackingDomain: string;
  onUseTemplate: (subject: string, body: string) => void;
  onAddTemplate: (template: Omit<EmailTemplate, 'id' | 'updatedAt'>) => void;
}

export const TemplatesView: React.FC<TemplatesViewProps> = ({
  templates,
  searchQuery,
  trackingDomain,
  onUseTemplate,
  onAddTemplate,
}) => {
  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return templates.filter(
      (t) =>
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
    );
  }, [templates, searchQuery]);

  const [selectedId, setSelectedId] = useState<string>(templates[0]?.id ?? '');
  const [previewFirstName, setPreviewFirstName] = useState('');
  const [previewCompany, setPreviewCompany] = useState('');
  const [showTrackingCode, setShowTrackingCode] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('Cold Outreach');
  const [newSubject, setNewSubject] = useState('');
  const [newBody, setNewBody] = useState('');

  const activeTemplate =
    filtered.find((t) => t.id === selectedId) ?? filtered[0] ?? templates[0];

  const renderMerged = (text: string) =>
    text
      .replace(/\{\{first_name\}\}/g, previewFirstName.trim() || '{{first_name}}')
      .replace(/\{\{company\}\}/g, previewCompany.trim() || '{{company}}');

  const mergedSubject = activeTemplate ? renderMerged(activeTemplate.subject) : '';
  const mergedBody = activeTemplate ? renderMerged(activeTemplate.body) : '';

  const instrumentedPreview = useMemo(() => {
    const htmlWithLinks = mergedBody.replace(
      /(https?:\/\/[^\s]+)/g,
      '<a href="$1">$1</a>'
    );
    const withClick = rewriteTrackingLinks(htmlWithLinks, trackingDomain, 'bm_preview');
    return injectTrackingPixel(withClick, trackingDomain, 'bm_preview');
  }, [mergedBody, trackingDomain]);

  const handleCreateTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newSubject.trim() || !newBody.trim()) return;
    onAddTemplate({
      name: newName.trim(),
      category: newCategory,
      subject: newSubject.trim(),
      body: newBody,
      variables: ['first_name', 'company'],
    });
    setNewName('');
    setNewSubject('');
    setNewBody('');
    setCreateOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#1F1F1F] dark:text-[#E3E3E3] text-balance">
            Outreach Templates
          </h2>
          <p className="mt-1 text-sm text-neutral-500 dark:text-[#9AA0A6]">
            Preview merge tags and verify open-pixel &amp; click-tracking instrumentation before sending via Gmail.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-xl gemini-gradient gemini-gradient-hover px-4 text-xs font-semibold text-white shadow-sm transition-all whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>New Template</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-3">
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-neutral-200 bg-white p-8 text-center text-sm text-neutral-500 dark:border-[#333537] dark:bg-[#1E1F20] dark:text-[#9AA0A6]">
              No templates match your search.
            </div>
          ) : (
            filtered.map((tpl) => {
              const isSelected = activeTemplate?.id === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setSelectedId(tpl.id)}
                  className={`w-full text-left rounded-2xl border p-4 transition-all ${
                    isSelected
                      ? 'border-[#4285F4] bg-[#4285F4]/8 dark:border-[#8AB4F8] dark:bg-[#282A2C]'
                      : 'border-neutral-200 bg-white hover:border-neutral-300 dark:border-[#333537] dark:bg-[#1E1F20] dark:hover:border-[#5F6368]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]">
                      {tpl.name}
                    </span>
                    <span className="text-xs font-medium text-neutral-500 dark:text-[#9AA0A6]">
                      {tpl.category}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs text-neutral-600 dark:text-[#C4C7C5]">
                    {tpl.subject}
                  </p>
                  <div className="mt-3 text-xs text-neutral-400 dark:text-[#9AA0A6]">
                    {tpl.updatedAt}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {activeTemplate && (
          <div className="lg:col-span-7 rounded-2xl border border-neutral-200 bg-white p-6 dark:border-[#333537] dark:bg-[#1E1F20]">
            <div className="flex flex-col gap-3 border-b border-neutral-200 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#2D2E30]">
              <div>
                <h3 className="font-display text-base font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]">
                  {activeTemplate.name}
                </h3>
                <p className="mt-0.5 text-xs text-neutral-500 dark:text-[#9AA0A6]">
                  Live merge preview &amp; tracking instrumentation
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowTrackingCode((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-[#333537] dark:text-[#E3E3E3] dark:hover:bg-[#282A2C]"
                >
                  {showTrackingCode ? (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      <span>Rendered View</span>
                    </>
                  ) : (
                    <>
                      <Code2 className="h-3.5 w-3.5" />
                      <span>Inspect Tracking HTML</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onUseTemplate(mergedSubject, mergedBody)}
                  className="inline-flex items-center gap-1.5 rounded-xl gemini-gradient gemini-gradient-hover px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Send via Gmail</span>
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-medium text-neutral-500 dark:text-[#9AA0A6] mb-1">
                  Test {'{{first_name}}'}
                </label>
                <input
                  type="text"
                  value={previewFirstName}
                  onChange={(e) => setPreviewFirstName(e.target.value)}
                  placeholder="Enter recipient first name"
                  className="h-9 w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 text-xs text-[#1F1F1F] dark:border-[#333537] dark:bg-[#131314] dark:text-[#E3E3E3]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-neutral-500 dark:text-[#9AA0A6] mb-1">
                  Test {'{{company}}'}
                </label>
                <input
                  type="text"
                  value={previewCompany}
                  onChange={(e) => setPreviewCompany(e.target.value)}
                  placeholder="Enter recipient company"
                  className="h-9 w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 text-xs text-[#1F1F1F] dark:border-[#333537] dark:bg-[#131314] dark:text-[#E3E3E3]"
                />
              </div>
            </div>

            <div className="mt-5 space-y-3 border-t border-neutral-100 pt-4 dark:border-[#2D2E30]">
              <div className="text-xs">
                <span className="font-medium text-neutral-500 dark:text-[#9AA0A6]">Subject: </span>
                <span className="font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]">
                  {mergedSubject}
                </span>
              </div>

              {showTrackingCode ? (
                <pre className="max-h-72 overflow-y-auto rounded-xl border border-neutral-200 bg-[#131314] p-4 font-mono text-xs leading-relaxed text-[#E3E3E3] whitespace-pre-wrap break-all dark:border-[#333537]">
                  {instrumentedPreview}
                </pre>
              ) : (
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 text-sm leading-relaxed text-neutral-800 whitespace-pre-wrap dark:border-[#333537] dark:bg-[#131314] dark:text-[#E3E3E3]">
                  {mergedBody}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl dark:border-[#333537] dark:bg-[#1E1F20]">
            <div className="flex items-center justify-between border-b border-neutral-200 pb-4 dark:border-[#2D2E30]">
              <h3 className="font-display text-base font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]">
                Create Email Template
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="text-neutral-400 hover:text-neutral-600 dark:hover:text-[#E3E3E3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTemplate} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-[#C4C7C5] mb-1">
                    Template Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g., Outbound Demo Follow-up"
                    className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm text-[#1F1F1F] dark:border-[#333537] dark:bg-[#131314] dark:text-[#E3E3E3]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-[#C4C7C5] mb-1">
                    Category
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm text-[#1F1F1F] dark:border-[#333537] dark:bg-[#131314] dark:text-[#E3E3E3]"
                  >
                    <option value="Cold Outreach">Cold Outreach</option>
                    <option value="Follow-Up">Follow-Up</option>
                    <option value="Breakup">Breakup</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-[#C4C7C5] mb-1">
                  Subject Line
                </label>
                <input
                  type="text"
                  required
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  placeholder="Quick idea for {{company}}"
                  className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm text-[#1F1F1F] dark:border-[#333537] dark:bg-[#131314] dark:text-[#E3E3E3]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-[#C4C7C5] mb-1">
                  Template Body (supports {'{{first_name}}'}, {'{{company}}'})
                </label>
                <textarea
                  rows={5}
                  required
                  value={newBody}
                  onChange={(e) => setNewBody(e.target.value)}
                  placeholder="Hi {{first_name}}, ..."
                  className="w-full rounded-xl border border-neutral-200 bg-white p-3 text-sm text-[#1F1F1F] dark:border-[#333537] dark:bg-[#131314] dark:text-[#E3E3E3]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-neutral-200 px-4 py-2 text-xs font-semibold text-neutral-700 dark:border-[#333537] dark:text-[#C4C7C5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl gemini-gradient gemini-gradient-hover px-5 py-2 text-xs font-semibold text-white"
                >
                  Save Template
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
