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

interface GmailMessageMeta {
  id: string;
  threadId: string;
  internalDate?: string;
  snippet?: string;
  labelIds?: string[];
  payload?: { headers?: Array<{ name: string; value: string }> };
}

/**
 * Paginates Gmail message IDs up to maxTotal items (no 20-item cap).
 */
async function listPaginatedMessageIds(
  accessToken: string,
  params: { labelIds?: string; q?: string; maxTotal?: number }
): Promise<Array<{ id: string; threadId: string }>> {
  const headers = { Authorization: `Bearer ${accessToken}` };
  const collected: Array<{ id: string; threadId: string }> = [];
  let pageToken: string | undefined;
  const maxTotal = params.maxTotal ?? 500;

  while (collected.length < maxTotal) {
    const url = new URL(`${GMAIL_API_BASE}/messages`);
    url.searchParams.set('maxResults', String(Math.min(250, maxTotal - collected.length)));
    if (params.labelIds) url.searchParams.set('labelIds', params.labelIds);
    if (params.q) url.searchParams.set('q', params.q);
    if (pageToken) url.searchParams.set('pageToken', pageToken);

    const res = await fetch(url.toString(), { headers });
    if (!res.ok) break;

    const data = await res.json();
    if (Array.isArray(data.messages)) {
      collected.push(...data.messages);
    }
    if (!data.nextPageToken) break;
    pageToken = data.nextPageToken;
  }

  return collected.slice(0, maxTotal);
}

/**
 * Fetches message metadata in concurrent batches so full sending history loads quickly
 * without hitting browser connection limits.
 */
async function fetchMessagesMetadataBatched(
  accessToken: string,
  ids: string[],
  batchSize = 25
): Promise<GmailMessageMeta[]> {
  const headers = { Authorization: `Bearer ${accessToken}` };
  const results: GmailMessageMeta[] = [];

  for (let i = 0; i < ids.length; i += batchSize) {
    const chunk = ids.slice(i, i + batchSize);
    const batch = await Promise.all(
      chunk.map(async (id) => {
        const res = await fetch(
          `${GMAIL_API_BASE}/messages/${id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Date`,
          { headers }
        );
        if (!res.ok) return null;
        return res.json() as Promise<GmailMessageMeta>;
      })
    );
    batch.forEach((m) => {
      if (m) results.push(m);
    });
  }

  return results;
}

/**
 * Fetches full recent Gmail sending history (up to 500 sent messages across pages),
 * exact sent-today count verified against local midnight, replies, bounces,
 * and complete 30-day chart buckets without capping at 20.
 */
export async function fetchGmailWorkspaceData(
  accessToken: string
): Promise<GmailWorkspaceSyncResult> {
  const headers = { Authorization: `Bearer ${accessToken}` };

  const now = new Date();
  const startOfTodayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  // Query 32 days back using YYYY/MM/DD to capture the full 30-day window accurately across timezones
  const thirtyTwoDaysAgo = new Date(startOfTodayMs - 32 * 86400 * 1000);
  const afterDateStr = `${thirtyTwoDaysAgo.getFullYear()}/${String(
    thirtyTwoDaysAgo.getMonth() + 1
  ).padStart(2, '0')}/${String(thirtyTwoDaysAgo.getDate()).padStart(2, '0')}`;

  const [profile, sentLabelRes, recentSentRefs, bounceRefs, recentThreadsRes] = await Promise.all([
    fetchGmailProfile(accessToken),
    fetch(`${GMAIL_API_BASE}/labels/SENT`, { headers }),
    // Fetch up to 500 sent messages from the last 32 days (or all SENT if fewer)
    listPaginatedMessageIds(accessToken, {
      labelIds: 'SENT',
      q: `after:${afterDateStr}`,
      maxTotal: 500,
    }),
    listPaginatedMessageIds(accessToken, {
      q: 'from:mailer-daemon OR subject:"Delivery Status Notification"',
      maxTotal: 100,
    }),
    fetch(`${GMAIL_API_BASE}/threads?maxResults=30`, { headers }),
  ]);

  let totalSentAllTime = 0;
  if (sentLabelRes.ok) {
    const sentLabel = await sentLabelRes.json();
    totalSentAllTime = sentLabel.messagesTotal ?? 0;
  }

  // If the after: filter returned 0 but SENT label has messages, fall back to full SENT history
  let sentRefsToFetch = recentSentRefs;
  if (sentRefsToFetch.length === 0 && totalSentAllTime > 0) {
    sentRefsToFetch = await listPaginatedMessageIds(accessToken, {
      labelIds: 'SENT',
      maxTotal: 500,
    });
  }

  // Fetch metadata for ALL retrieved sent messages (not capped at 20!)
  const sentMessages = await fetchMessagesMetadataBatched(
    accessToken,
    sentRefsToFetch.map((m) => m.id),
    30
  );

  // Also fetch bounce metadata to plot bounces accurately on the 30-day diagram
  const bounceMessages = await fetchMessagesMetadataBatched(
    accessToken,
    bounceRefs.slice(0, 100).map((m) => m.id),
    25
  );

  const buckets = buildEmpty30DayBuckets();
  const contactMap = new Map<string, Contact>();
  const activities: ActivityEvent[] = [];
  const userEmailLower = profile.emailAddress.toLowerCase();

  let sentTodayCount = 0;
  const sentThreadIdSet = new Set<string>();

  const getHeader = (msg: GmailMessageMeta, name: string): string =>
    msg.payload?.headers?.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value || '';

  // Sort sent messages newest-first by internalDate
  sentMessages.sort(
    (a, b) => Number(b.internalDate || 0) - Number(a.internalDate || 0)
  );

  for (const msg of sentMessages) {
    const epochMs = Number(msg.internalDate || 0);
    if (epochMs >= startOfTodayMs) {
      sentTodayCount += 1;
    }

    if (msg.threadId) {
      sentThreadIdSet.add(msg.threadId);
    }

    const dayKey = epochMs ? toDayKey(epochMs) : '';
    const bucket = dayKey ? buckets.get(dayKey) : undefined;
    if (bucket) {
      bucket.sent += 1;
    }

    const subject = getHeader(msg, 'Subject') || '(No subject)';
    const toRaw = getHeader(msg, 'To');
    const toParsed = parseEmailHeaderAddress(toRaw);

    if (toParsed.email && toParsed.email.toLowerCase() !== userEmailLower) {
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
          stage: 'Contacted',
          lastActivity: formatRelativeTime(epochMs),
        });
      }
    }

    if (activities.length < 40) {
      activities.push({
        id: `gm_${msg.id}`,
        type: 'sent',
        recipientName: toParsed.name,
        recipientEmail: toParsed.email || 'Unknown recipient',
        company: (toParsed.email.split('@')[1] || 'Gmail').toLowerCase(),
        campaignName: 'Gmail Sent History',
        detail: `Sent: ${subject}`,
        timestamp: formatRelativeTime(epochMs),
      });
    }
  }

  for (const bMsg of bounceMessages) {
    const epochMs = Number(bMsg.internalDate || 0);
    const dayKey = epochMs ? toDayKey(epochMs) : '';
    const bucket = dayKey ? buckets.get(dayKey) : undefined;
    if (bucket) {
      bucket.bounced += 1;
    }
  }

  // Inspect unique sent threads + recent inbox threads (up to 40) to detect replies accurately
  const threadIdCandidates = Array.from(sentThreadIdSet).slice(0, 35);
  if (recentThreadsRes.ok) {
    const recentThreadsData = await recentThreadsRes.json();
    if (Array.isArray(recentThreadsData.threads)) {
      for (const t of recentThreadsData.threads as Array<{ id: string }>) {
        if (!threadIdCandidates.includes(t.id) && threadIdCandidates.length < 45) {
          threadIdCandidates.push(t.id);
        }
      }
    }
  }

  const threads: GmailThreadSummary[] = [];
  let totalRepliesDetected = 0;

  for (let i = 0; i < threadIdCandidates.length; i += 15) {
    const chunk = threadIdCandidates.slice(i, i + 15);
    const threadDetails = await Promise.all(
      chunk.map(async (tid) => {
        const res = await fetch(
          `${GMAIL_API_BASE}/threads/${tid}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Date`,
          { headers }
        );
        if (!res.ok) return null;
        return res.json();
      })
    );

    for (const detail of threadDetails) {
      if (!detail || !Array.isArray(detail.messages) || detail.messages.length === 0) continue;
      const msgs = detail.messages as GmailMessageMeta[];
      const firstMsg = msgs[0];
      const lastMsg = msgs[msgs.length - 1];

      const subject = getHeader(firstMsg, 'Subject') || '(No subject)';
      const lastFrom = getHeader(lastMsg, 'From') || 'Unknown';
      const firstTo = getHeader(firstMsg, 'To') || '';
      const lastDate = getHeader(lastMsg, 'Date') || '';
      const lastLabels = lastMsg.labelIds || [];

      const hasSentMsg = msgs.some((m) => (m.labelIds || []).includes('SENT'));
      const replyMsgs = hasSentMsg
        ? msgs.filter((m) => {
            const fromAddr = parseEmailHeaderAddress(getHeader(m, 'From')).email.toLowerCase();
            return (
              fromAddr &&
              fromAddr !== userEmailLower &&
              !fromAddr.includes('mailer-daemon') &&
              !(m.labelIds || []).includes('SENT')
            );
          })
        : [];

      const hasIncomingReply = replyMsgs.length > 0;
      if (hasIncomingReply) {
        totalRepliesDetected += 1;
        for (const rMsg of replyMsgs) {
          const rEpoch = Number(rMsg.internalDate || 0);
          const rBucket = rEpoch ? buckets.get(toDayKey(rEpoch)) : undefined;
          if (rBucket) {
            rBucket.replied += 1;
          }
          const fromParsed = parseEmailHeaderAddress(getHeader(rMsg, 'From'));
          const contactKey = fromParsed.email.toLowerCase();
          const existingContact = contactMap.get(contactKey);
          if (existingContact) {
            existingContact.stage = 'Replied';
          }
          activities.unshift({
            id: `gm_rep_${rMsg.id}`,
            type: 'reply',
            recipientName: fromParsed.name,
            recipientEmail: fromParsed.email,
            company: (fromParsed.email.split('@')[1] || 'Gmail').toLowerCase(),
            campaignName: 'Gmail Thread Reply',
            detail: `Replied: ${subject}`,
            timestamp: formatRelativeTime(rEpoch),
          });
        }
      }

      threads.push({
        id: detail.id,
        subject,
        from: lastFrom,
        to: firstTo,
        snippet: lastMsg.snippet || '',
        date: lastDate,
        unread: lastLabels.includes('UNREAD'),
        messageCount: msgs.length,
        hasReply: hasIncomingReply,
      });
    }
  }

  return {
    profile,
    sentTodayCount,
    totalSentAllTime,
    totalRepliesDetected,
    totalBouncesDetected: bounceRefs.length,
    threads,
    dailySeries: Array.from(buckets.values()),
    extractedContacts: Array.from(contactMap.values()),
    recentActivities: activities.slice(0, 50),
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
      '<a href="$1" style="color:#4285F4;text-decoration:underline;">$1</a>'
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
