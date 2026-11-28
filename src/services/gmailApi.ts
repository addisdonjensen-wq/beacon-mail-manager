import {
  ActivityEvent,
  Contact,
  DailyMetricPoint,
  GmailThreadSummary,
} from '../types/dashboard';

const GMAIL_API_BASE = 'https://gmail.googleapis.com/gmail/v1/users/me';

export interface GmailProfile {
  emailAddress: string;
  messagesTotal: number;
  threadsTotal: number;
}

export interface GmailWorkspaceSyncResult {
  profile: GmailProfile;
  sentTodayCount: number;
  totalSentAllTime: number;
  totalRepliesDetected: number;
  totalBouncesDetected: number;
  threads: GmailThreadSummary[];
  dailySeries: DailyMetricPoint[];
  extractedContacts: Contact[];
  recentActivities: ActivityEvent[];
}

export interface TrackingWebhookPayload {
  eventId: string;
  eventType: 'open' | 'click';
  messageId: string;
  targetUrl?: string;
  userAgent?: string;
  ipCountry?: string;
  occurredAt: string;
}

export function injectTrackingPixel(
  htmlBody: string,
  trackingDomain: string,
  trackingId: string
): string {
  const cleanDomain = trackingDomain.replace(/^https?:\/\//, '').replace(/\/+$/, '');
  const pixelTag = `<img src="https://${cleanDomain}/v1/open/${encodeURIComponent(
    trackingId
  )}.gif" width="1" height="1" alt="" style="display:block;width:1px;height:1px;border:0;opacity:0;" />`;

  if (htmlBody.includes('</body>')) {
    return htmlBody.replace('</body>', `${pixelTag}</body>`);
  }
  return `${htmlBody}\n${pixelTag}`;
}

export function rewriteTrackingLinks(
  htmlBody: string,
  trackingDomain: string,
  trackingId: string
): string {
  const cleanDomain = trackingDomain.replace(/^https?:\/\//, '').replace(/\/+$/, '');
  return htmlBody.replace(
    /href=(["'])(https?:\/\/[^"']+)\1/gi,
    (_match, quote: string, targetUrl: string) => {
      const encodedTarget = encodeURIComponent(targetUrl);
      const trackedUrl = `https://${cleanDomain}/v1/click?mid=${encodeURIComponent(
        trackingId
      )}&url=${encodedTarget}`;
      return `href=${quote}${trackedUrl}${quote}`;
    }
  );
}

export function parseTrackingWebhookEvent(payload: TrackingWebhookPayload): {
  summary: string;
  timestamp: string;
} {
  if (payload.eventType === 'click') {
    return {
      summary: `Clicked ${payload.targetUrl ?? 'tracked link'} (${payload.ipCountry ?? 'Unknown'})`,
      timestamp: payload.occurredAt,
    };
  }
  return {
    summary: `Opened email via pixel (${payload.ipCountry ?? 'Unknown'})`,
    timestamp: payload.occurredAt,
  };
}

export async function fetchGmailProfile(accessToken: string): Promise<GmailProfile> {
  const res = await fetch(`${GMAIL_API_BASE}/profile`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gmail profile fetch failed (${res.status}): ${errText}`);
  }

  return res.json();
}

export async function fetchSentTodayCount(accessToken: string): Promise<number> {
  const now = new Date();
  const startOfDayEpoch = Math.floor(
    new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() / 1000
  );
  const query = encodeURIComponent(`in:sent after:${startOfDayEpoch}`);
  const res = await fetch(`${GMAIL_API_BASE}/messages?q=${query}&maxResults=100`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch daily sent count (${res.status})`);
  }

  const data = await res.json();
  return Array.isArray(data.messages) ? data.messages.length : 0;
}

function parseEmailHeaderAddress(raw: string): { name: string; email: string } {
  const match = raw.match(/^(?:"?([^"]*)"?\s)?<?([^<>@\s]+@[^<>@\s]+)>?$/);
  if (match) {
    const email = match[2].trim();
    const name = (match[1] || email.split('@')[0]).trim();
    return { name, email };
  }
  return { name: raw || 'Unknown', email: raw || '' };
}

function formatRelativeTime(epochMs: number): string {
  if (!epochMs || Number.isNaN(epochMs)) return 'Recently';
  const diffSec = Math.max(0, Math.floor((Date.now() - epochMs) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(epochMs).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function buildEmpty30DayBuckets(): Map<string, DailyMetricPoint> {
  const map = new Map<string, DailyMetricPoint>();
  const today = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
    const label = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    map.set(key, {
      date: key,
      label,
      sent: 0,
      opened: 0,
      replied: 0,
      bounced: 0,
    });
  }
  return map;
}

function toDayKey(epochMs: number): string {
  const d = new Date(epochMs);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

/**
 * Fetches real Gmail profile, SENT label total, recent sent & inbox threads,
 * bounce notices, real 30-day activity buckets, and real recipients from your mailbox.
 */
export async function fetchGmailWorkspaceData(
  accessToken: string
): Promise<GmailWorkspaceSyncResult> {
  const headers = { Authorization: `Bearer ${accessToken}` };

  const [profile, sentTodayCount, sentLabelRes, sentThreadsRes, bounceRes] = await Promise.all([
    fetchGmailProfile(accessToken),
    fetchSentTodayCount(accessToken),
    fetch(`${GMAIL_API_BASE}/labels/SENT`, { headers }),
    fetch(`${GMAIL_API_BASE}/threads?q=${encodeURIComponent('in:sent')}&maxResults=25`, {
      headers,
    }),
    fetch(
      `${GMAIL_API_BASE}/messages?q=${encodeURIComponent(
        'from:mailer-daemon OR subject:"Delivery Status Notification"'
      )}&maxResults=20`,
      { headers }
    ),
  ]);

  let totalSentAllTime = 0;
  if (sentLabelRes.ok) {
    const sentLabel = await sentLabelRes.json();
    totalSentAllTime = sentLabel.messagesTotal ?? 0;
  }

  let totalBouncesDetected = 0;
  if (bounceRes.ok) {
    const bounceData = await bounceRes.json();
    totalBouncesDetected = Array.isArray(bounceData.messages) ? bounceData.messages.length : 0;
  }

  const threadIds: string[] = [];
  if (sentThreadsRes.ok) {
    const listData = await sentThreadsRes.json();
    if (Array.isArray(listData.threads)) {
      listData.threads.forEach((t: { id: string }) => threadIds.push(t.id));
    }
  }

  // Also grab top inbox threads so newly connected accounts with 0 sent still show recent threads
  if (threadIds.length < 10) {
    const inboxRes = await fetch(`${GMAIL_API_BASE}/threads?maxResults=12`, { headers });
    if (inboxRes.ok) {
      const inboxData = await inboxRes.json();
      if (Array.isArray(inboxData.threads)) {
        inboxData.threads.forEach((t: { id: string }) => {
          if (!threadIds.includes(t.id)) threadIds.push(t.id);
        });
      }
    }
  }

  const buckets = buildEmpty30DayBuckets();
  const contactMap = new Map<string, Contact>();
  const activities: ActivityEvent[] = [];
  const threads: GmailThreadSummary[] = [];
  let totalRepliesDetected = 0;
  const userEmailLower = profile.emailAddress.toLowerCase();

  const detailResults = await Promise.all(
    threadIds.slice(0, 20).map(async (tid) => {
      const res = await fetch(
        `${GMAIL_API_BASE}/threads/${tid}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Date`,
        { headers }
      );
      if (!res.ok) return null;
      return res.json();
    })
  );

  for (const detail of detailResults) {
    if (!detail || !Array.isArray(detail.messages) || detail.messages.length === 0) continue;

    const messages = detail.messages as Array<{
      id: string;
      internalDate?: string;
      snippet?: string;
      labelIds?: string[];
      payload?: { headers?: Array<{ name: string; value: string }> };
    }>;

    const getHeader = (
      msg: (typeof messages)[number],
      name: string
    ): string =>
      msg.payload?.headers?.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value || '';

    const firstMsg = messages[0];
    const lastMsg = messages[messages.length - 1];
    const subject = getHeader(firstMsg, 'Subject') || '(No subject)';
    const lastFrom = getHeader(lastMsg, 'From') || 'Unknown';
    const firstTo = getHeader(firstMsg, 'To') || '';
    const lastDate = getHeader(lastMsg, 'Date') || '';
    const lastLabels = lastMsg.labelIds || [];

    const hasSentMsg = messages.some((m) => (m.labelIds || []).includes('SENT'));
    const hasIncomingReply =
      hasSentMsg &&
      messages.some((m) => {
        const fromAddr = parseEmailHeaderAddress(getHeader(m, 'From')).email.toLowerCase();
        return fromAddr && fromAddr !== userEmailLower && !(m.labelIds || []).includes('SENT');
      });

    if (hasIncomingReply) {
      totalRepliesDetected += 1;
    }

    threads.push({
      id: detail.id,
      subject,
      from: lastFrom,
      to: firstTo,
      snippet: lastMsg.snippet || '',
      date: lastDate,
      unread: lastLabels.includes('UNREAD'),
      messageCount: messages.length,
      hasReply: hasIncomingReply,
    });

    // Bucket real messages into the 30-day chart & activity feed
    for (const msg of messages) {
      const epochMs = Number(msg.internalDate || 0);
      const dayKey = epochMs ? toDayKey(epochMs) : '';
      const bucket = dayKey ? buckets.get(dayKey) : undefined;
      const isSent = (msg.labelIds || []).includes('SENT');
      const fromParsed = parseEmailHeaderAddress(getHeader(msg, 'From'));
      const toParsed = parseEmailHeaderAddress(getHeader(msg, 'To'));
      const isBounce =
        fromParsed.email.toLowerCase().includes('mailer-daemon') ||
        subject.toLowerCase().includes('delivery status notification');

      if (bucket) {
        if (isSent) bucket.sent += 1;
        else if (isBounce) bucket.bounced += 1;
        else if (hasSentMsg) bucket.replied += 1;
      }

      if (isSent && toParsed.email && toParsed.email.toLowerCase() !== userEmailLower) {
        const key = toParsed.email.toLowerCase();
        if (!contactMap.has(key)) {
          const parts = toParsed.name.split(/\s+/);
          const domain = key.split('@')[1] || '';
          const companyGuess = domain.split('.')[0]
            ? domain.split('.')[0].charAt(0).toUpperCase() + domain.split('.')[0].slice(1)
            : 'Contact';

          contactMap.set(key, {
            id: `cnt_${key}`,
            firstName: parts[0] || toParsed.email.split('@')[0],
            lastName: parts.slice(1).join(' '),
            email: toParsed.email,
            company: companyGuess,
            role: 'Gmail Recipient',
            listId: 'lst_gmail_synced',
            stage: hasIncomingReply ? 'Replied' : 'Contacted',
            lastActivity: formatRelativeTime(epochMs),
          });
        }
      }

      if (activities.length < 25 && (isSent || isBounce || (hasSentMsg && fromParsed.email.toLowerCase() !== userEmailLower))) {
        const target = isSent ? toParsed : fromParsed;
        activities.push({
          id: `gm_${msg.id}`,
          type: isBounce ? 'bounce' : isSent ? 'sent' : 'reply',
          recipientName: target.name,
          recipientEmail: target.email || 'Unknown',
          company: (target.email.split('@')[1] || 'Gmail').toLowerCase(),
          campaignName: 'Gmail Synced Thread',
          detail: `${isSent ? 'Sent' : isBounce ? 'Bounce' : 'Reply'}: ${subject}`,
          timestamp: formatRelativeTime(epochMs),
        });
      }
    }
  }

  return {
    profile,
    sentTodayCount,
    totalSentAllTime,
    totalRepliesDetected,
    totalBouncesDetected,
    threads,
    dailySeries: Array.from(buckets.values()),
    extractedContacts: Array.from(contactMap.values()),
    recentActivities: activities,
  };
}

function encodeBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function sendTrackedGmailMessage(
  accessToken: string,
  params: {
    to: string;
    subject: string;
    bodyText: string;
    trackingDomain: string;
    enableOpenPixel: boolean;
    enableClickTracking: boolean;
  }
): Promise<{ id: string; threadId: string; trackingId: string }> {
  const trackingId = `bm_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const escaped = params.bodyText
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(
      /(https?:\/\/[^\s]+)/g,
      '<a href="$1" style="color:#1a73e8;text-decoration:underline;">$1</a>'
    )
    .replace(/\n/g, '<br />');

  let htmlBody = `<div style="font-family:sans-serif;font-size:14px;line-height:1.6;color:#1f2937;">${escaped}</div>`;

  if (params.enableClickTracking) {
    htmlBody = rewriteTrackingLinks(htmlBody, params.trackingDomain, trackingId);
  }
  if (params.enableOpenPixel) {
    htmlBody = injectTrackingPixel(htmlBody, params.trackingDomain, trackingId);
  }

  const rawMime = [
    `To: ${params.to}`,
    `Subject: ${params.subject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset="UTF-8"',
    '',
    htmlBody,
  ].join('\r\n');

  const res = await fetch(`${GMAIL_API_BASE}/messages/send`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      raw: encodeBase64Url(rawMime),
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gmail send failed (${res.status}): ${errText}`);
  }

  const data = await res.json();
  return {
    id: data.id,
    threadId: data.threadId,
    trackingId,
  };
}
