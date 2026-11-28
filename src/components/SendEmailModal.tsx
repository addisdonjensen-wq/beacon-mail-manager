import React, { useState, useEffect } from 'react';
import { X, Send, ShieldAlert, CheckCircle2, Mail } from 'lucide-react';
import { injectTrackingPixel, rewriteTrackingLinks } from '../services/gmailApi';

interface SendEmailModalProps {
  open: boolean;
  onClose: () => void;
  gmailConnected: boolean;
  onConnectGmail: () => void;
  trackingDomain: string;
  initialTo?: string;
  initialSubject?: string;
  initialBody?: string;
  onSendConfirmed: (payload: {
    to: string;
    subject: string;
    bodyText: string;
    enableOpenPixel: boolean;
    enableClickTracking: boolean;
  }) => Promise<void>;
}

export const SendEmailModal: React.FC<SendEmailModalProps> = ({
  open,
  onClose,
  gmailConnected,
  onConnectGmail,
  trackingDomain,
  initialTo = '',
  initialSubject = 'BeaconMail tracking verification',
  initialBody = `Hi there,\n\nTesting Gmail API delivery and tracking instrumentation.\nhttps://beaconmail.example.com/benchmarks\n\nBest regards`,
  onSendConfirmed,
}) => {
  const [to, setTo] = useState(initialTo);
  const [subject, setSubject] = useState(initialSubject);
  const [bodyText, setBodyText] = useState(initialBody);
  const [enableOpenPixel, setEnableOpenPixel] = useState(true);
  const [enableClickTracking, setEnableClickTracking] = useState(true);
  const [confirmStep, setConfirmStep] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTo(initialTo);
      setSubject(initialSubject);
      setBodyText(initialBody);
      setConfirmStep(false);
      setError(null);
    }
  }, [open, initialTo, initialSubject, initialBody]);

  if (!open) return null;

  const previewTrackingId = 'bm_preview_9481';
  const sampleHtml = bodyText.replace(
    /(https?:\/\/[^\s]+)/g,
    '<a href="$1">$1</a>'
  );
  const trackedPreview = (() => {
    let out = sampleHtml;
    if (enableClickTracking) {
      out = rewriteTrackingLinks(out, trackingDomain, previewTrackingId);
    }
    if (enableOpenPixel) {
      out = injectTrackingPixel(out, trackingDomain, previewTrackingId);
    }
    return out;
  })();

  const handleRequestSend = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!to.trim() || !to.includes('@')) {
      setError('Please enter a valid recipient email address.');
      return;
    }
    if (!subject.trim()) {
      setError('Subject line is required.');
      return;
    }
    setConfirmStep(true);
  };

  const handleConfirmAndSend = async () => {
    setIsSending(true);
    setError(null);
    try {
      await onSendConfirmed({
        to: to.trim(),
        subject: subject.trim(),
        bodyText,
        enableOpenPixel,
        enableClickTracking,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send email via Gmail API.');
      setConfirmStep(false);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="compose-modal-title"
        className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900 overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2 id="compose-modal-title" className="font-display text-base font-semibold text-slate-900 dark:text-white">
              {confirmStep ? 'Confirm Email Dispatch' : 'Compose Tracked Cold Email'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Dispatches directly through your connected Gmail account with tracking instrumentation.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!gmailConnected ? (
          <div className="p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
              <Mail className="h-6 w-6" />
            </div>
            <h3 className="mt-4 font-display text-base font-semibold text-slate-900 dark:text-white">
              Connect Gmail to Send Live Tracked Emails
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
              Sign in with Google Workspace to grant permission to send messages and monitor your daily sending quota.
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onConnectGmail}
                className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:from-blue-700 hover:to-indigo-700"
              >
                Connect Gmail Now
              </button>
            </div>
          </div>
        ) : confirmStep ? (
          <div className="p-6 space-y-5">
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/60 dark:bg-amber-950/30">
              <div className="flex items-start gap-3">
                <ShieldAlert className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                <div className="text-sm">
                  <p className="font-semibold text-amber-900 dark:text-amber-200">
                    Confirm sending this email from your Gmail account
                  </p>
                  <p className="mt-1 text-xs text-amber-800/90 dark:text-amber-300/80">
                    This action immediately transmits a real email via Gmail API to the recipient below and increments your daily quota.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm dark:border-slate-800 dark:bg-slate-950/50">
              <div className="flex justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Recipient</span>
                <span className="font-medium text-slate-900 dark:text-slate-100">{to}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Subject</span>
                <span className="font-medium text-slate-900 dark:text-slate-100 truncate">{subject}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Tracking</span>
                <span className="font-mono text-xs text-slate-700 dark:text-slate-300">
                  {enableOpenPixel ? '1x1 Open Pixel' : 'No Pixel'} · {enableClickTracking ? 'Link Redirects' : 'Raw Links'} ({trackingDomain})
                </span>
              </div>
            </div>

            {error && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmStep(false)}
                disabled={isSending}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Back to Edit
              </button>
              <button
                type="button"
                onClick={handleConfirmAndSend}
                disabled={isSending}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:from-blue-700 hover:to-indigo-700 disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{isSending ? 'Sending via Gmail...' : 'Confirm & Send Email'}</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleRequestSend} className="p-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Recipient Email
                </label>
                <input
                  type="email"
                  required
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  placeholder="prospect@company.com"
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Subject Line
                </label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Message Body
              </label>
              <textarea
                rows={5}
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="flex flex-wrap items-center gap-6 text-xs text-slate-700 dark:text-slate-300">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enableOpenPixel}
                  onChange={(e) => setEnableOpenPixel(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Inject 1x1 open-tracking pixel</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enableClickTracking}
                  onChange={(e) => setEnableClickTracking(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Rewrite URLs for click tracking ({trackingDomain})</span>
              </label>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                Instrumented HTML Output Preview
              </p>
              <pre className="max-h-24 overflow-y-auto whitespace-pre-wrap break-all font-mono text-[11px] text-slate-700 dark:text-slate-300">
                {trackedPreview}
              </pre>
            </div>

            {error && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:from-blue-700 hover:to-indigo-700"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Review &amp; Send</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
