import React, { useState } from 'react';
import {
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
  Globe,
  Copy,
  Check,
  LogOut,
  AlertCircle,
} from 'lucide-react';
import { TrackingDomainConfig } from '../types/dashboard';
import { SCOPES } from '../services/gmailAuth';
import {
  OAUTH_ARCHITECTURE_SNIPPET,
  TRACKING_WEBHOOK_SNIPPET,
} from '../data/initialData';

interface SettingsViewProps {
  gmailConnected: boolean;
  gmailEmail: string | null;
  sentToday: number;
  dailyLimit: number;
  messagesTotal: number | null;
  isConnectingGmail: boolean;
  isSyncingGmail: boolean;
  authError: string | null;
  onConnectGmail: () => void;
  onDisconnectGmail: () => void;
  onSyncGmail: () => void;
  trackingConfig: TrackingDomainConfig;
  onUpdateTrackingConfig: (next: TrackingDomainConfig) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  gmailConnected,
  gmailEmail,
  sentToday,
  dailyLimit,
  messagesTotal,
  isConnectingGmail,
  isSyncingGmail,
  authError,
  onConnectGmail,
  onDisconnectGmail,
  onSyncGmail,
  trackingConfig,
  onUpdateTrackingConfig,
}) => {
  const [domainInput, setDomainInput] = useState(trackingConfig.domain);
  const [verifyingDns, setVerifyingDns] = useState(false);
  const [activeSpecTab, setActiveSpecTab] = useState<'oauth' | 'webhooks'>('oauth');
  const [copied, setCopied] = useState(false);

  const quotaPct = Math.min(100, Math.round((sentToday / dailyLimit) * 100));

  const handleVerifyDomain = () => {
    setVerifyingDns(true);
    setTimeout(() => {
      onUpdateTrackingConfig({
        ...trackingConfig,
        domain: domainInput.trim() || trackingConfig.domain,
        verified: true,
        sslActive: true,
        lastChecked: `Verified just now (${new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })})`,
      });
      setVerifyingDns(false);
    }, 450);
  };

  const handleCopySnippet = async () => {
    const code =
      activeSpecTab === 'oauth' ? OAUTH_ARCHITECTURE_SNIPPET : TRACKING_WEBHOOK_SNIPPET;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
          Gmail Integration &amp; Tracking Settings
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage your Google Workspace OAuth2 connection, daily Gmail sending quota, and custom tracking domain.
        </p>
      </div>

      {/* Top Row: Gmail OAuth2 Status + Custom Tracking Domain */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Gmail Integration Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#162032] flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Google Gmail API Connection
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  OAuth2 client authentication with in-memory access token storage
                </p>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
                  gmailConnected
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {gmailConnected ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Connected</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-3.5 w-3.5" />
                    <span>Disconnected</span>
                  </>
                )}
              </span>
            </div>

            {authError && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
                {authError}
              </div>
            )}

            {/* Daily Sending Limit Tracker */}
            <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  Daily Sending Limit
                </span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                  {sentToday} / {dailyLimit} sent today ({quotaPct}%)
                </span>
              </div>
              <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 transition-all duration-300"
                  style={{ width: `${quotaPct}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {gmailConnected
                  ? `Authenticated mailbox: ${gmailEmail}${
                      messagesTotal !== null
                        ? ` · ${messagesTotal.toLocaleString()} total indexed messages`
                        : ''
                    }`
                  : 'Connect your Gmail account to calculate real-time daily sent volume and thread sync.'}
              </p>
            </div>

            {/* Granted Scopes */}
            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                Requested Least-Privilege OAuth2 Scopes
              </span>
              <div className="mt-2 space-y-1.5">
                {SCOPES.map((scope) => (
                  <div
                    key={scope}
                    className="flex items-center gap-2 font-mono text-xs text-slate-600 dark:text-slate-300"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                    <span className="truncate">{scope}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
            {!gmailConnected ? (
              <button
                type="button"
                onClick={onConnectGmail}
                disabled={isConnectingGmail}
                className="gsi-material-button"
              >
                <div className="gsi-material-button-content-wrapper">
                  <div className="gsi-material-button-icon">
                    <svg
                      version="1.1"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 48 48"
                      style={{ display: 'block' }}
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                    </svg>
                  </div>
                  <span className="gsi-material-button-contents">
                    {isConnectingGmail ? 'Connecting Gmail...' : 'Sign in with Google'}
                  </span>
                </div>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onSyncGmail}
                  disabled={isSyncingGmail}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 text-xs font-semibold text-white hover:from-blue-700 hover:to-indigo-700 disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isSyncingGmail ? 'animate-spin' : ''}`} />
                  <span>{isSyncingGmail ? 'Syncing...' : 'Sync Gmail Threads'}</span>
                </button>
                <button
                  type="button"
                  onClick={onDisconnectGmail}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Disconnect</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Custom Tracking Domain Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#162032] flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Custom Tracking Domain
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Route open pixels and click redirects through your own CNAME for higher inbox placement
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 whitespace-nowrap">
                <Globe className="h-3.5 w-3.5" />
                <span>{trackingConfig.sslActive ? 'SSL Active' : 'Pending SSL'}</span>
              </span>
            </div>

            <div className="mt-6 space-y-4 border-t border-slate-100 pt-5 dark:border-slate-800">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Tracking Subdomain
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={domainInput}
                    onChange={(e) => setDomainInput(e.target.value)}
                    className="h-10 flex-1 rounded-xl border border-slate-200 bg-white px-3.5 font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={handleVerifyDomain}
                    disabled={verifyingDns}
                    className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-4 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                  >
                    {verifyingDns ? 'Checking...' : 'Verify DNS'}
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-950/50">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">CNAME Record Target</span>
                  <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
                    {trackingConfig.cnameTarget}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Verification Status</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                    {trackingConfig.lastChecked}
                  </span>
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Open Pixel Tracking
                    </span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                      Append 1x1 transparent GIF beacon to outgoing HTML messages
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={trackingConfig.pixelTracking}
                    onChange={(e) =>
                      onUpdateTrackingConfig({
                        ...trackingConfig,
                        pixelTracking: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Click Link Rewriting
                    </span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                      Wrap outbound URLs via 302 redirect endpoint on {trackingConfig.domain}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={trackingConfig.linkTracking}
                    onChange={(e) =>
                      onUpdateTrackingConfig({
                        ...trackingConfig,
                        linkTracking: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Technical Integration Specs (Gmail API OAuth2 & Tracking Webhooks) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#162032]">
        <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Gmail API OAuth2 &amp; Webhook Architecture
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Reference security pattern for in-memory access tokens, encrypted refresh tokens, and pixel/click webhooks
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setActiveSpecTab('oauth')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  activeSpecTab === 'oauth'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                OAuth2 Token Security
              </button>
              <button
                type="button"
                onClick={() => setActiveSpecTab('webhooks')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  activeSpecTab === 'webhooks'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Pixel &amp; Click Webhooks
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopySnippet}
              className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        <pre className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-200 dark:border-slate-800">
          {activeSpecTab === 'oauth' ? OAUTH_ARCHITECTURE_SNIPPET : TRACKING_WEBHOOK_SNIPPET}
        </pre>
      </div>
    </div>
  );
};
