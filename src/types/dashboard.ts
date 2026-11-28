export type NavView = 'dashboard' | 'campaigns' | 'contacts' | 'templates' | 'settings';

export type CampaignStatus = 'Running' | 'Paused' | 'Draft';

export type ActivityType = 'open' | 'click' | 'reply' | 'sent' | 'bounce';

export interface Campaign {
  id: string;
  name: string;
  subject: string;
  listName: string;
  recipients: number;
  sent: number;
  opened: number;
  clicked: number;
  replied: number;
  bounced: number;
  status: CampaignStatus;
  lastSentAt: string;
  trackingEnabled: boolean;
}

export interface DailyMetricPoint {
  date: string;
  label: string;
  sent: number;
  opened: number;
  replied: number;
  bounced: number;
}

export interface ActivityEvent {
  id: string;
  type: ActivityType;
  recipientName: string;
  recipientEmail: string;
  company: string;
  campaignName: string;
  detail: string;
  timestamp: string;
  trackingId?: string;
}

export interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  company: string;
  role: string;
  listId: string;
  stage: 'Contacted' | 'Opened' | 'Replied' | 'Bounced' | 'Queued';
  lastActivity: string;
}

export interface ContactList {
  id: string;
  name: string;
  description: string;
}

export interface EmailTemplate {
  id: string;
  name: string;
  category: string;
  subject: string;
  body: string;
  variables: string[];
  updatedAt: string;
}

export interface GmailThreadSummary {
  id: string;
  subject: string;
  from: string;
  to: string;
  snippet: string;
  date: string;
  unread: boolean;
  messageCount: number;
  hasReply: boolean;
}

export interface TrackedDispatch {
  trackingId: string;
  gmailMessageId: string;
  threadId: string;
  to: string;
  subject: string;
  sentAt: string;
  opens: number;
  clicks: number;
  enableOpenPixel: boolean;
  enableClickTracking: boolean;
}

export interface TrackingDomainConfig {
  domain: string;
  cnameTarget: string;
  verified: boolean;
  sslActive: boolean;
  pixelTracking: boolean;
  linkTracking: boolean;
  lastChecked: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  read: boolean;
  type: ActivityType;
}
