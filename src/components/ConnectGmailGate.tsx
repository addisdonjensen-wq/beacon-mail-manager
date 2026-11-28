import React from 'react';
import { Mail, Sun, Moon, ShieldCheck, BarChart3, Send, AlertCircle, ArrowRight } from 'lucide-react';

interface ConnectGmailGateProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  isConnecting: boolean;
  authError: string | null;
  onConnectGmail: () => void;
  onContinueWithoutLogin: () => void;
}

export const ConnectGmailGate: React.FC<ConnectGmailGateProps> = ({
  darkMode,
  onToggleDarkMode,
  isConnecting,
  authError,
  onConnectGmail,
  onContinueWithoutLogin,
}) => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-[#1F1F1F] dark:bg-[#131314] dark:text-[#E3E3E3] transition-colors duration-200">
      {/* Minimal Top Bar */}
      <header className="flex h-16 items-center justify-between px-6 sm:px-10 border-b border-neutral-200/80 bg-white/80 backdrop-blur-md dark:border-[#2D2E30] dark:bg-[#131314]/90">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl gemini-gradient text-white shadow-sm">
            <Mail className="h-4.5 w-4.5" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-[#1F1F1F] dark:text-[#E3E3E3]">
            gmailmanager
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          className="flex h-10 items-center gap-2 rounded-xl border border-neutral-200 bg-white px-2.5 text-neutral-600 hover:bg-neutral-50 dark:border-[#333537] dark:bg-[#1E1F20] dark:text-[#C4C7C5] dark:hover:bg-[#282A2C] transition-colors"
        >
          <span className="relative inline-flex h-5 w-9 items-center rounded-full bg-neutral-200 dark:bg-[#4285F4] transition-colors">
            <span
              className={`inline-flex h-4 w-4 transform items-center justify-center rounded-full bg-white shadow-xs transition-transform duration-200 ${
                darkMode ? 'translate-x-4.5' : 'translate-x-0.5'
              }`}
            >
              {darkMode ? (
                <Moon className="h-2.5 w-2.5 text-[#1E1F20]" />
              ) : (
                <Sun className="h-2.5 w-2.5 text-amber-500" />
              )}
            </span>
          </span>
        </button>
      </header>

      {/* Main Centered Start / Login Split */}
      <main className="flex-1 flex items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-4xl grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
          {/* Left Column: Start Process Steps */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#1F1F1F] dark:text-[#E3E3E3] text-balance">
                Connect your Gmail to{' '}
                <span className="gemini-text-gradient">gmailmanager</span>
              </h1>
              <p className="mt-3 text-base leading-relaxed text-neutral-600 dark:text-[#C4C7C5]">
                Sign in with Google to import your full sending history, monitor your daily Gmail sending quota, and test tracked outbound emails — or explore the workspace first without signing in.
              </p>
            </div>

            <div className="space-y-4 border-t border-neutral-200 pt-6 dark:border-[#2D2E30]">
              <div className="flex items-start gap-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#4285F4] dark:bg-[#282A2C] dark:text-[#8AB4F8]">
                  <ShieldCheck className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="font-display text-sm font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]">
                    01. Authenticate with Google OAuth2
                  </h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-neutral-500 dark:text-[#9AA0A6]">
                    Access tokens are held strictly in browser memory for this session and cleared immediately when you sign out.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-[#9B72CB] dark:bg-[#282A2C] dark:text-[#C58AF9]">
                  <BarChart3 className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="font-display text-sm font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]">
                    02. Import Full Sending History &amp; Threads
                  </h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-neutral-500 dark:text-[#9AA0A6]">
                    Load your complete 30-day sending activity, replies, bounce alerts, and exact daily Gmail sending count.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-[#D96570] dark:bg-[#282A2C] dark:text-[#F28B82]">
                  <Send className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="font-display text-sm font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]">
                    03. Send &amp; Test Tracked Emails
                  </h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-neutral-500 dark:text-[#9AA0A6]">
                    Compose real emails through Gmail API with 1x1 open-pixel and click-redirect instrumentation.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Login Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-neutral-200 bg-white p-7 shadow-sm dark:border-[#333537] dark:bg-[#1E1F20]">
              <h2 className="font-display text-lg font-bold text-[#1F1F1F] dark:text-[#E3E3E3]">
                Start Workspace Session
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-500 dark:text-[#9AA0A6]">
                Sign in with Google to connect Gmail, or enter the dashboard without signing in and connect later.
              </p>

              {authError && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/30 dark:text-rose-300">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              <div className="mt-6 space-y-3">
                <button
                  type="button"
                  onClick={onConnectGmail}
                  disabled={isConnecting}
                  className="gsi-material-button w-full"
                  style={{ height: '44px' }}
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
                      {isConnecting ? 'Connecting to Google...' : 'Sign in with Google'}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={onContinueWithoutLogin}
                  disabled={isConnecting}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-4 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900 dark:border-[#333537] dark:bg-[#282A2C] dark:text-[#E3E3E3] dark:hover:bg-[#333537] transition-colors"
                >
                  <span>Use without login</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-5 border-t border-neutral-100 pt-4 text-[11px] leading-relaxed text-neutral-400 dark:border-[#2D2E30] dark:text-[#9AA0A6]">
                You can browse campaigns, contacts, templates, and setup specs without logging in. Sign in with Google whenever you are ready to connect Gmail and send or track emails.
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
