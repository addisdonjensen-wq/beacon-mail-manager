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
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            Outreach Templates
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Preview merge tags and verify open-pixel &amp; click-tracking instrumentation before sending via Gmail.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 text-xs font-semibold text-white shadow-sm hover:from-blue-700 hover:to-indigo-700 transition-all whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>New Template</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-3">
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#162032] dark:text-slate-400">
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
                      ? 'border-blue-600 bg-blue-50/40 dark:border-blue-500 dark:bg-blue-950/25'
                      : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#162032] dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      {tpl.name}
                    </span>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {tpl.category}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs text-slate-600 dark:text-slate-300">
                    {tpl.subject}
                  </p>
                  <div className="mt-3 text-xs text-slate-400 dark:text-slate-500">
                    {tpl.updatedAt}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {activeTemplate && (
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#162032]">
            <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  {activeTemplate.name}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Live merge preview &amp; tracking instrumentation
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowTrackingCode((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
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
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:from-blue-700 hover:to-indigo-700"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Send via Gmail</span>
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Test {'{{first_name}}'}
                </label>
                <input
                  type="text"
                  value={previewFirstName}
                  onChange={(e) => setPreviewFirstName(e.target.value)}
                  placeholder="Enter recipient first name"
                  className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Test {'{{company}}'}
                </label>
                <input
                  type="text"
                  value={previewCompany}
                  onChange={(e) => setPreviewCompany(e.target.value)}
                  placeholder="Enter recipient company"
                  className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="text-xs">
                <span className="font-medium text-slate-500 dark:text-slate-400">Subject: </span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {mergedSubject}
                </span>
              </div>

              {showTrackingCode ? (
                <pre className="max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-200 whitespace-pre-wrap break-all dark:border-slate-800">
                  {instrumentedPreview}
                </pre>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm leading-relaxed text-slate-800 whitespace-pre-wrap dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200">
                  {mergedBody}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Create Email Template
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTemplate} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Template Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g., Outbound Demo Follow-up"
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="Cold Outreach">Cold Outreach</option>
                    <option value="Follow-Up">Follow-Up</option>
                    <option value="Breakup">Breakup</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Subject Line
                </label>
                <input
                  type="text"
                  required
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  placeholder="Quick idea for {{company}}"
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Template Body (supports {'{{first_name}}'}, {'{{company}}'})
                </label>
                <textarea
                  rows={5}
                  required
                  value={newBody}
                  onChange={(e) => setNewBody(e.target.value)}
                  placeholder="Hi {{first_name}}, ..."
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2 text-xs font-semibold text-white"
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
