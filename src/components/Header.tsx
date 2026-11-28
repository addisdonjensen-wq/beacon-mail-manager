import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  Bell,
  Sun,
  Moon,
  Menu,
  Send,
  Check,
  X,
} from 'lucide-react';
import { NavView, NotificationItem } from '../types/dashboard';

interface HeaderProps {
  activeView: NavView;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenMobileMenu: () => void;
  onOpenComposeModal: () => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  userPhotoUrl: string | null;
  userDisplayName: string | null;
  userEmail: string | null;
  onNavigateSettings: () => void;
}

const VIEW_LABELS: Record<NavView, string> = {
  dashboard: 'Dashboard',
  campaigns: 'Campaigns',
  contacts: 'Contact Lists',
  templates: 'Templates',
  settings: 'Settings',
};

function getInitials(name: string | null, email: string | null): string {
  const source = name?.trim() || email?.split('@')[0] || 'G';
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  searchQuery,
  onSearchChange,
  darkMode,
  onToggleDarkMode,
  onOpenMobileMenu,
  onOpenComposeModal,
  notifications,
  onMarkAllRead,
  userPhotoUrl,
  userDisplayName,
  userEmail,
  onNavigateSettings,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    setImgError(false);
  }, [userPhotoUrl]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const displayName = userDisplayName || userEmail?.split('@')[0] || 'Guest Session';
  const initials = userEmail || userDisplayName ? getInitials(userDisplayName, userEmail) : 'GS';

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-4 sm:px-6 backdrop-blur-md dark:border-slate-800 dark:bg-[#0F172A]/90 transition-colors duration-200">
      {/* Left: Mobile Trigger + Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline font-medium text-slate-400 dark:text-slate-500 whitespace-nowrap">
            Workspace
          </span>
          <span className="hidden sm:inline text-slate-300 dark:text-slate-700">/</span>
          <h1 className="font-display text-base font-semibold text-slate-900 dark:text-white truncate">
            {VIEW_LABELS[activeView]}
          </h1>
        </div>
      </div>

      {/* Center: Global Search */}
      <div className="hidden md:flex flex-1 max-w-md mx-4">
        <div className="relative w-full">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search threads, campaigns, contacts..."
            aria-label="Search workspace"
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-10 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-400 dark:focus:bg-slate-900 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Right: Compose Action, Theme Toggle, Notifications, Real Profile */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onOpenComposeModal}
          className="hidden sm:inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 text-xs font-semibold text-white shadow-sm hover:from-blue-700 hover:to-indigo-700 transition-all whitespace-nowrap shrink-0"
        >
          <Send className="h-3.5 w-3.5" />
          <span>Test Tracked Email</span>
        </button>

        {/* Light / Dark Mode Switch */}
        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white transition-colors"
        >
          <span className="relative inline-flex h-5 w-9 items-center rounded-full bg-slate-200 dark:bg-indigo-600 transition-colors">
            <span
              className={`inline-flex h-4 w-4 transform items-center justify-center rounded-full bg-white shadow-xs transition-transform duration-200 ${
                darkMode ? 'translate-x-4.5' : 'translate-x-0.5'
              }`}
            >
              {darkMode ? (
                <Moon className="h-2.5 w-2.5 text-indigo-600" />
              ) : (
                <Sun className="h-2.5 w-2.5 text-amber-500" />
              )}
            </span>
          </span>
        </button>

        {/* Notifications Popover */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Notifications"
            aria-expanded={notifOpen}
            className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
          >
            <Bell className="h-4.5 w-4.5" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-800 dark:bg-slate-900 z-50">
              <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="font-display text-xs font-semibold text-slate-900 dark:text-white">
                  Mailbox Alerts
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
                  >
                    <Check className="h-3 w-3" />
                    <span>Mark all read</span>
                  </button>
                )}
              </div>
              {notifications.length === 0 ? (
                <div className="px-3 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  No new mailbox alerts yet. Send or sync emails to see live events.
                </div>
              ) : (
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {notifications.map((item) => (
                    <div
                      key={item.id}
                      className={`px-3 py-2.5 text-xs ${
                        item.read ? 'opacity-70' : 'bg-blue-50/40 dark:bg-blue-950/20'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {item.title}
                        </span>
                        <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                          {item.time}
                        </span>
                      </div>
                      <p className="mt-0.5 text-slate-600 dark:text-slate-400">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Real Google Profile Avatar */}
        <button
          type="button"
          onClick={onNavigateSettings}
          title={userEmail ? `${displayName} (${userEmail})` : displayName}
          className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-1 pr-2.5 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800 transition-colors"
        >
          {userPhotoUrl && !imgError ? (
            <img
              src={userPhotoUrl}
              alt={displayName}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-8 w-8 rounded-lg object-cover bg-slate-200 dark:bg-slate-800"
            />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 font-display text-xs font-bold text-white">
              {initials}
            </div>
          )}
          <div className="hidden xl:flex flex-col items-start text-left">
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-tight max-w-[120px] truncate">
              {displayName}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight max-w-[120px] truncate">
              {userEmail ?? ''}
            </span>
          </div>
        </button>
      </div>
    </header>
  );
};
