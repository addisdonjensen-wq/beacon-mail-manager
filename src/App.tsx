import { useState, useEffect, useCallback } from 'react';
import { User } from 'firebase/auth';
import {
  NavView,
  Campaign,
  Contact,
  EmailTemplate,
  GmailThreadSummary,
  NotificationItem,
  TrackingDomainConfig,
  ActivityEvent,
  DailyMetricPoint,
  TrackedDispatch,
} from './types/dashboard';
import {
  DEFAULT_CONTACT_LISTS,
  DEFAULT_TEMPLATES,
  DEFAULT_TRACKING_DOMAIN,
} from './data/initialData';
import { initAuth, googleSignIn, getAccessToken, logout } from './services/gmailAuth';
import {
  fetchGmailWorkspaceData,
  sendTrackedGmailMessage,
} from './services/gmailApi';
import { ConnectGmailGate } from './components/ConnectGmailGate';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { CampaignsView } from './components/CampaignsView';
import { ContactsView } from './components/ContactsView';
import { TemplatesView } from './components/TemplatesView';
import { SettingsView } from './components/SettingsView';
import { SendEmailModal } from './components/SendEmailModal';

const DAILY_GMAIL_LIMIT = 500;

function createZeroTrendSeries(): DailyMetricPoint[] {
  const points: DailyMetricPoint[] = [];
  const today = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    points.push({
      date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`,
      label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      sent: 0,
      opened: 0,
      replied: 0,
      bounced: 0,
    });
  }
  return points;
}

export default function App() {
  const [activeView, setActiveView] = useState<NavView>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [enteredWithoutLogin, setEnteredWithoutLogin] = useState(false);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('beaconmail_theme');
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    }
    return false;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      window.localStorage.setItem('beaconmail_theme', 'dark');
    } else {
      root.classList.remove('dark');
      window.localStorage.setItem('beaconmail_theme', 'light');
    }
  }, [darkMode]);

  // Real Gmail Auth & Synced Mailbox State
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [gmailConnected, setGmailConnected] = useState(false);
  const [gmailEmail, setGmailEmail] = useState<string | null>(null);
  const [sentToday, setSentToday] = useState(0);
  const [totalSentAllTime, setTotalSentAllTime] = useState(0);
  const [totalRepliesDetected, setTotalRepliesDetected] = useState(0);
  const [totalBouncesDetected, setTotalBouncesDetected] = useState(0);
  const [messagesTotal, setMessagesTotal] = useState<number | null>(null);
  const [gmailThreads, setGmailThreads] = useState<GmailThreadSummary[]>([]);
  const [trendSeries, setTrendSeries] = useState<DailyMetricPoint[]>(() => createZeroTrendSeries());
  const [activities, setActivities] = useState<ActivityEvent[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // User-created campaigns, templates, and tracked email dispatches
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [contactLists] = useState(DEFAULT_CONTACT_LISTS);
  const [templates, setTemplates] = useState<EmailTemplate[]>(DEFAULT_TEMPLATES);
  const [trackedDispatches, setTrackedDispatches] = useState<TrackedDispatch[]>([]);
  const [trackingConfig, setTrackingConfig] = useState<TrackingDomainConfig>(
    DEFAULT_TRACKING_DOMAIN
  );

  const [isConnectingGmail, setIsConnectingGmail] = useState(false);
  const [isSyncingGmail, setIsSyncingGmail] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Compose Tracked Email Modal
  const [composeOpen, setComposeOpen] = useState(false);
  const [composePrefill, setComposePrefill] = useState<{
    to: string;
    subject: string;
    body: string;
  }>({
    to: '',
    subject: '',
    body: '',
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3500);
  }, []);

  const syncGmailWorkspace = useCallback(async (token: string) => {
    setIsSyncingGmail(true);
    try {
      const data = await fetchGmailWorkspaceData(token);
      setGmailEmail(data.profile.emailAddress);
      setMessagesTotal(data.profile.messagesTotal);
      setSentToday(data.sentTodayCount);
      setTotalSentAllTime(data.totalSentAllTime);
      setTotalRepliesDetected(data.totalRepliesDetected);
      setTotalBouncesDetected(data.totalBouncesDetected);
      setGmailThreads(data.threads);
      setTrendSeries(data.dailySeries);
      setActivities(data.recentActivities);

      setContacts((prev) => {
        const manualContacts = prev.filter((c) => c.listId !== 'lst_gmail_synced');
        return [...data.extractedContacts, ...manualContacts];
      });

      const realNotifs: NotificationItem[] = [];
      if (data.totalRepliesDetected > 0) {
        realNotifs.push({
          id: 'notif_replies',
          title: `${data.totalRepliesDetected} replied thread(s) in Gmail`,
          description: 'Detected incoming replies on your recent sent threads.',
          time: 'Synced',
          read: false,
          type: 'reply',
        });
      }
      if (data.totalBouncesDetected > 0) {
        realNotifs.push({
          id: 'notif_bounces',
          title: `${data.totalBouncesDetected} bounce notice(s) found`,
          description: 'Delivery failure alerts detected in your mailbox.',
          time: 'Synced',
          read: false,
          type: 'bounce',
        });
      }
      setNotifications(realNotifs);
      setAuthError(null);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to sync Gmail workspace data.'
      );
    } finally {
      setIsSyncingGmail(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setAuthUser(user);
        setGmailConnected(true);
        setGmailEmail(user.email);
        void syncGmailWorkspace(token);
      },
      () => {
        setAuthUser(null);
        setGmailConnected(false);
        setGmailEmail(null);
        setGmailThreads([]);
        setSentToday(0);
        setTotalSentAllTime(0);
        setTotalRepliesDetected(0);
        setTotalBouncesDetected(0);
        setMessagesTotal(null);
        setTrendSeries(createZeroTrendSeries());
        setActivities([]);
        setContacts((prev) => prev.filter((c) => c.listId !== 'lst_gmail_synced'));
        setNotifications([]);
      }
    );
    return () => unsubscribe();
  }, [syncGmailWorkspace]);

  const handleConnectGmail = async () => {
    setIsConnectingGmail(true);
    setAuthError(null);
    try {
      const { user, accessToken } = await googleSignIn();
      setAuthUser(user);
      setGmailConnected(true);
      setGmailEmail(user.email);
      await syncGmailWorkspace(accessToken);
      showToast(`Connected ${user.email ?? 'Gmail'}`);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google Sign-In was cancelled or failed.'
      );
    } finally {
      setIsConnectingGmail(false);
    }
  };

  const handleDisconnectGmail = async () => {
    await logout();
    setAuthUser(null);
    setGmailConnected(false);
    setGmailEmail(null);
    setGmailThreads([]);
    setSentToday(0);
    setTotalSentAllTime(0);
    setTotalRepliesDetected(0);
    setTotalBouncesDetected(0);
    setMessagesTotal(null);
    setTrendSeries(createZeroTrendSeries());
    setActivities([]);
    setContacts([]);
    setTrackedDispatches([]);
    setNotifications([]);
    setEnteredWithoutLogin(false);
    setActiveView('dashboard');
    showToast('Signed out of Gmail');
  };

  const handleManualSyncGmail = async () => {
    const token = getAccessToken();
    if (!token) {
      await handleConnectGmail();
      return;
    }
    await syncGmailWorkspace(token);
    showToast('Synced latest Gmail stats and threads');
  };

  const handleSendTrackedEmail = async (payload: {
    to: string;
    subject: string;
    bodyText: string;
    enableOpenPixel: boolean;
    enableClickTracking: boolean;
  }) => {
    const token = getAccessToken();
    if (!token) {
      throw new Error('Your Gmail access token has expired. Please reconnect Gmail.');
    }

    const result = await sendTrackedGmailMessage(token, {
      ...payload,
      trackingDomain: trackingConfig.domain,
    });

    setSentToday((prev) => prev + 1);
    setTotalSentAllTime((prev) => prev + 1);

    const newDispatch: TrackedDispatch = {
      trackingId: result.trackingId,
      gmailMessageId: result.id,
      threadId: result.threadId,
      to: payload.to,
      subject: payload.subject,
      sentAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      opens: 0,
      clicks: 0,
      enableOpenPixel: payload.enableOpenPixel,
      enableClickTracking: payload.enableClickTracking,
    };

    setTrackedDispatches((prev) => [newDispatch, ...prev]);
    setActivities((prev) => [
      {
        id: `act_${Date.now()}`,
        type: 'sent',
        recipientName: payload.to.split('@')[0],
        recipientEmail: payload.to,
        company: payload.to.split('@')[1] ?? 'Gmail',
        campaignName: 'BeaconMail Test Send',
        detail: `Dispatched tracked email: "${payload.subject}"`,
        timestamp: 'Just now',
        trackingId: result.trackingId,
      },
      ...prev,
    ]);

    showToast(`Email sent to ${payload.to}`);
    void syncGmailWorkspace(token);
  };

  const handleSimulateTrackedEvent = (trackingId: string, eventType: 'open' | 'click') => {
    const target = trackedDispatches.find((d) => d.trackingId === trackingId);
    if (!target) return;

    setTrackedDispatches((prev) =>
      prev.map((d) =>
        d.trackingId === trackingId
          ? {
              ...d,
              opens: eventType === 'open' ? d.opens + 1 : d.opens,
              clicks: eventType === 'click' ? d.clicks + 1 : d.clicks,
            }
          : d
      )
    );

    if (eventType === 'open') {
      setTrendSeries((prev) => {
        if (prev.length === 0) return prev;
        const copy = [...prev];
        const last = copy[copy.length - 1];
        copy[copy.length - 1] = { ...last, opened: last.opened + 1 };
        return copy;
      });
    }

    setActivities((prev) => [
      {
        id: `evt_${Date.now()}`,
        type: eventType,
        recipientName: target.to.split('@')[0],
        recipientEmail: target.to,
        company: target.to.split('@')[1] ?? 'Gmail',
        campaignName: 'BeaconMail Tracking Test',
        detail:
          eventType === 'open'
            ? `Open pixel hit recorded for "${target.subject}"`
            : `Tracked link click recorded for "${target.subject}"`,
        timestamp: 'Just now',
        trackingId,
      },
      ...prev,
    ]);

    setNotifications((prev) => [
      {
        id: `notif_${Date.now()}`,
        title: eventType === 'open' ? `Open tracked: ${target.to}` : `Click tracked: ${target.to}`,
        description: target.subject,
        time: 'Just now',
        read: false,
        type: eventType,
      },
      ...prev,
    ]);

    showToast(
      eventType === 'open'
        ? `Recorded open pixel event for ${target.to}`
        : `Recorded click redirect event for ${target.to}`
    );
  };

  const handleToggleCampaignStatus = (campaignId: string) => {
    setCampaigns((prev) =>
      prev.map((c) => {
        if (c.id !== campaignId) return c;
        const nextStatus = c.status === 'Running' ? 'Paused' : 'Running';
        return { ...c, status: nextStatus };
      })
    );
  };

  const handleCreateCampaign = (
    draft: Omit<
      Campaign,
      'id' | 'sent' | 'opened' | 'clicked' | 'replied' | 'bounced' | 'lastSentAt'
    >
  ) => {
    const newCampaign: Campaign = {
      ...draft,
      id: `cmp_${Date.now()}`,
      sent: 0,
      opened: 0,
      clicked: 0,
      replied: 0,
      bounced: 0,
      lastSentAt: 'Not sent yet',
    };
    setCampaigns((prev) => [newCampaign, ...prev]);
    showToast(`Campaign "${newCampaign.name}" created`);
  };

  const handleAddContact = (contact: Omit<Contact, 'id' | 'lastActivity'>) => {
    const created: Contact = {
      ...contact,
      id: `cnt_${Date.now()}`,
      lastActivity: 'Added just now',
    };
    setContacts((prev) => [created, ...prev]);
    showToast(`Added ${created.firstName} to contacts`);
  };

  const handleAddTemplate = (tpl: Omit<EmailTemplate, 'id' | 'updatedAt'>) => {
    const created: EmailTemplate = {
      ...tpl,
      id: `tpl_${Date.now()}`,
      updatedAt: 'Created just now',
    };
    setTemplates((prev) => [created, ...prev]);
    showToast(`Template "${created.name}" saved`);
  };

  const openComposeWith = (to: string, subject: string, body: string) => {
    setComposePrefill({ to, subject, body });
    setComposeOpen(true);
  };

  // Start / Login Gate: User can Sign in with Google OR click "Use without login"
  if (!gmailConnected && !enteredWithoutLogin) {
    return (
      <ConnectGmailGate
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        isConnecting={isConnectingGmail}
        authError={authError}
        onConnectGmail={handleConnectGmail}
        onContinueWithoutLogin={() => setEnteredWithoutLogin(true)}
      />
    );
  }

  return (
    <div className="min-h-screen flex bg-[#F8F9FA] text-slate-900 dark:bg-[#0F172A] dark:text-slate-100 transition-colors duration-200">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        gmailConnected={gmailConnected}
        gmailEmail={gmailEmail}
        sentToday={sentToday}
        dailyLimit={DAILY_GMAIL_LIMIT}
        isConnectingGmail={isConnectingGmail}
        onConnectGmail={handleConnectGmail}
        onDisconnectGmail={handleDisconnectGmail}
        onSyncGmail={handleManualSyncGmail}
        isSyncingGmail={isSyncingGmail}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          activeView={activeView}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenComposeModal={() =>
            openComposeWith(
              gmailEmail ?? '',
              'BeaconMail tracking verification',
              `Hi there,\n\nTesting Gmail API delivery and tracking instrumentation.\nhttps://beaconmail.example.com/benchmarks\n\nBest regards`
            )
          }
          notifications={notifications}
          onMarkAllRead={() =>
            setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
          }
          userPhotoUrl={authUser?.photoURL ?? null}
          userDisplayName={authUser?.displayName ?? null}
          userEmail={gmailEmail ?? authUser?.email ?? null}
          onNavigateSettings={() => setActiveView('settings')}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1440px] w-full mx-auto">
          {activeView === 'dashboard' && (
            <DashboardView
              totalSentAllTime={totalSentAllTime}
              sentToday={sentToday}
              dailyLimit={DAILY_GMAIL_LIMIT}
              totalRepliesDetected={totalRepliesDetected}
              totalBouncesDetected={totalBouncesDetected}
              trackedDispatches={trackedDispatches}
              trendData={trendSeries}
              activities={activities}
              searchQuery={searchQuery}
              gmailConnected={gmailConnected}
              gmailEmail={gmailEmail}
              gmailThreads={gmailThreads}
              isSyncingGmail={isSyncingGmail}
              onConnectGmail={handleConnectGmail}
              onSyncGmail={handleManualSyncGmail}
              onOpenComposeModal={() =>
                openComposeWith(
                  gmailEmail ?? '',
                  'BeaconMail tracking verification',
                  `Hi there,\n\nTesting Gmail API delivery and tracking instrumentation.\nhttps://beaconmail.example.com/benchmarks\n\nBest regards`
                )
              }
              onSimulateTrackedEvent={handleSimulateTrackedEvent}
            />
          )}

          {activeView === 'campaigns' && (
            <CampaignsView
              campaigns={campaigns}
              contactLists={contactLists}
              searchQuery={searchQuery}
              onToggleStatus={handleToggleCampaignStatus}
              onCreateCampaign={handleCreateCampaign}
              onSendTestEmail={(campaign) =>
                openComposeWith(
                  gmailEmail ?? '',
                  campaign.subject,
                  `Hi there,\n\nSending a test email for campaign "${campaign.name}".\nhttps://beaconmail.example.com/benchmarks\n\nBest regards`
                )
              }
            />
          )}

          {activeView === 'contacts' && (
            <ContactsView
              contactLists={contactLists}
              contacts={contacts}
              searchQuery={searchQuery}
              onAddContact={handleAddContact}
              onEmailContact={(contact) =>
                openComposeWith(
                  contact.email,
                  `Quick note for ${contact.company}`,
                  `Hi ${contact.firstName},\n\nWanted to reach out directly regarding ${contact.company}.\n\nBest regards`
                )
              }
            />
          )}

          {activeView === 'templates' && (
            <TemplatesView
              templates={templates}
              searchQuery={searchQuery}
              trackingDomain={trackingConfig.domain}
              onUseTemplate={(subject, body) =>
                openComposeWith(gmailEmail ?? '', subject, body)
              }
              onAddTemplate={handleAddTemplate}
            />
          )}

          {activeView === 'settings' && (
            <SettingsView
              gmailConnected={gmailConnected}
              gmailEmail={gmailEmail}
              sentToday={sentToday}
              dailyLimit={DAILY_GMAIL_LIMIT}
              messagesTotal={messagesTotal}
              isConnectingGmail={isConnectingGmail}
              isSyncingGmail={isSyncingGmail}
              authError={authError}
              onConnectGmail={handleConnectGmail}
              onDisconnectGmail={handleDisconnectGmail}
              onSyncGmail={handleManualSyncGmail}
              trackingConfig={trackingConfig}
              onUpdateTrackingConfig={(next) => {
                setTrackingConfig(next);
                showToast('Tracking domain settings updated');
              }}
            />
          )}
        </main>
      </div>

      <SendEmailModal
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        gmailConnected={gmailConnected}
        onConnectGmail={handleConnectGmail}
        trackingDomain={trackingConfig.domain}
        initialTo={composePrefill.to}
        initialSubject={composePrefill.subject}
        initialBody={composePrefill.body}
        onSendConfirmed={handleSendTrackedEmail}
      />

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-xl border border-slate-200 bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg dark:border-slate-700 dark:bg-white dark:text-slate-900"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
