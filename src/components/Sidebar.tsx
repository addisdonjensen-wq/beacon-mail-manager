import React from 'react';
import {
  LayoutDashboard,
  Send,
  Users,
  FileText,
  Settings,
  ChevronLeft,
  ChevronRight,
  Mail,
  LogOut,
  RefreshCw,
  X,
} from 'lucide-react';
import { NavView } from '../types/dashboard';

interface SidebarProps {
  activeView: NavView;
  onSelectView: (view: NavView) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  gmailConnected: boolean;
  gmailEmail: string | null;
  sentToday: number;
  dailyLimit: number;
  isConnectingGmail: boolean;
  onConnectGmail: () => void;
  onDisconnectGmail: () => void;
  onSyncGmail: () => void;
  isSyncingGmail: boolean;
}

const NAV_ITEMS: Array<{ id: NavView; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'campaigns', label: 'Campaigns', icon: Send },
  { id: 'contacts', label: 'Contact Lists', icon: Users },
  { id: 'templates', label: 'Templates', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  gmailConnected,
  gmailEmail,
  sentToday,
  dailyLimit,
  isConnectingGmail,
  onConnectGmail,
  onDisconnectGmail,
  onSyncGmail,
  isSyncingGmail,
}) => {
  const quotaPercent = Math.min(100, Math.round((sentToday / dailyLimit) * 100));

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white dark:bg-[#111827] border-r border-slate-200 dark:border-slate-800 transition-colors duration-200">
      {/* Top Brand & Nav */}
      <div>
        <div className="flex h-16 items-center justify-between px-4 border-b border-slate-200/80 dark:border-slate-800">
          <div className={`flex items-center gap-3 overflow-hidden ${collapsed ? 'justify-center w-full' : ''}`}>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
              <Mail className="h-4.5 w-4.5" />
            </div>
            {!collapsed && (
              <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                BeaconMail
              </span>
            )}
          </div>

          {/* Desktop collapse button */}
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 transition-colors"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>

          {/* Mobile close button */}
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="mt-4 px-3 space-y-1" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectView(item.id);
                  onCloseMobile();
                }}
                title={collapsed ? item.label : undefined}
                className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 whitespace-nowrap ${
                  collapsed ? 'justify-center px-2' : ''
                } ${
                  isActive
                    ? 'bg-gradient-to-r from-blue-600/12 to-indigo-600/10 text-blue-700 dark:from-blue-500/20 dark:to-indigo-500/15 dark:text-blue-300'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                }`}
              >
                <Icon
                  className={`h-4.5 w-4.5 shrink-0 transition-colors ${
                    isActive
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-slate-400 group-hover:text-slate-700 dark:text-slate-500 dark:group-hover:text-slate-200'
                  }`}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Gmail Connection Status */}
      <div className="p-3 border-t border-slate-200/80 dark:border-slate-800">
        {gmailConnected ? (
          collapsed ? (
            <button
              type="button"
              onClick={() => onSelectView('settings')}
              title={`Gmail Connected: ${gmailEmail ?? 'Active'}`}
              className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60"
            >
              <Mail className="h-4.5 w-4.5" />
            </button>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  Gmail Connected
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={onSyncGmail}
                    disabled={isSyncingGmail}
                    title="Sync Gmail threads"
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-white hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 transition-colors disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${isSyncingGmail ? 'animate-spin' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={onDisconnectGmail}
                    title="Disconnect Gmail"
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-white hover:text-rose-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-rose-400 transition-colors"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <p className="mt-1 truncate text-xs text-slate-600 dark:text-slate-300" title={gmailEmail ?? undefined}>
                {gmailEmail}
              </p>
              <div className="mt-3">
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  <span>Daily limit</span>
                  <span>
                    {sentToday} / {dailyLimit}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 transition-all duration-300"
                    style={{ width: `${quotaPercent}%` }}
                  />
                </div>
              </div>
            </div>
          )
        ) : collapsed ? (
          <button
            type="button"
            onClick={onConnectGmail}
            disabled={isConnectingGmail}
            title="Connect Gmail"
            className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm hover:opacity-95 transition-opacity disabled:opacity-60"
          >
            <Mail className="h-4.5 w-4.5" />
          </button>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Gmail OAuth2 Sync
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Connect your Google Workspace inbox to send and track replies live.
            </p>
            <button
              type="button"
              onClick={onConnectGmail}
              disabled={isConnectingGmail}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:from-blue-700 hover:to-indigo-700 transition-all disabled:opacity-60 whitespace-nowrap"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>{isConnectingGmail ? 'Connecting...' : 'Connect Gmail'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-64 shrink-0">{sidebarContent}</aside>
        </div>
      )}
    </>
  );
};
