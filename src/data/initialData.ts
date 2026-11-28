import {
  ContactList,
  EmailTemplate,
  TrackingDomainConfig,
} from '../types/dashboard';

export const DEFAULT_CONTACT_LISTS: ContactList[] = [
  {
    id: 'lst_gmail_synced',
    name: 'Gmail Synced Recipients',
    description: 'Contacts automatically extracted from your connected Gmail sent threads',
  },
  {
    id: 'lst_manual',
    name: 'Custom Prospect List',
    description: 'Prospects you add manually for upcoming test sends and campaigns',
  },
];

export const DEFAULT_TEMPLATES: EmailTemplate[] = [
  {
    id: 'tpl_intro',
    name: 'Cold Outreach Intro (Step 1)',
    category: 'Cold Outreach',
    subject: 'Quick question on {{company}}',
    body: `Hi {{first_name}},

Wanted to share a quick note tailored to {{company}} — you can review our benchmark summary here:
https://gmailmanager.example.com/benchmarks

Would you be open to a brief 10-minute chat this week?

Best regards`,
    variables: ['first_name', 'company'],
    updatedAt: 'Starter template',
  },
  {
    id: 'tpl_followup',
    name: 'Polite Follow-Up (Step 2)',
    category: 'Follow-Up',
    subject: 'Re: Quick question on {{company}}',
    body: `Hi {{first_name}},

Floating this back to the top of your inbox in case the timing was busy earlier.

Let me know if {{company}} is exploring ways to improve outbound reply rates this quarter.

Best regards`,
    variables: ['first_name', 'company'],
    updatedAt: 'Starter template',
  },
];

export const DEFAULT_TRACKING_DOMAIN: TrackingDomainConfig = {
  domain: 'track.gmailmanager.app',
  cnameTarget: 'edge.tracking-dns.net',
  verified: false,
  sslActive: false,
  pixelTracking: true,
  linkTracking: true,
  lastChecked: 'Not verified yet',
};

export const OAUTH_ARCHITECTURE_SNIPPET = `// 1. Client-side Firebase Auth (In-memory Access Token, no localStorage)
const provider = new GoogleAuthProvider();
provider.addScope('https://www.googleapis.com/auth/gmail.readonly');
provider.addScope('https://www.googleapis.com/auth/gmail.send');

const result = await signInWithPopup(auth, provider);
const credential = GoogleAuthProvider.credentialFromResult(result);
const accessToken = credential?.accessToken; // Held strictly in memory

// 2. Server-side Refresh Token pattern (if offline background sending is used)
// Store refresh_token encrypted with AES-256-GCM / Cloud KMS per workspace user:
// await db.oauthTokens.upsert({
//   userId,
//   encryptedRefreshToken: kmsEncrypt(tokens.refresh_token),
//   expiresAt: tokens.expiry_date,
// });`;

export const TRACKING_WEBHOOK_SNIPPET = `// Express.js Tracking Pixel & Click Redirect Endpoints
app.get('/v1/open/:trackingId.gif', async (req, res) => {
  const { trackingId } = req.params;
  await recordOpenEvent({ trackingId, ua: req.headers['user-agent'], ip: req.ip });

  // Return 1x1 transparent GIF with no-cache headers
  const pixel = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
  res.setHeader('Content-Type', 'image/gif');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.send(pixel);
});

app.get('/v1/click', async (req, res) => {
  const { mid, url } = req.query;
  await recordClickEvent({ trackingId: String(mid), targetUrl: String(url) });
  res.redirect(302, String(url));
});`;
