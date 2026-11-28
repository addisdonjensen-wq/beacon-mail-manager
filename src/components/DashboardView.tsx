import React, { useState, useMemo } from 'react';
import {
  MailOpen,
  MousePointerClick,
  MessageSquareReply,
  AlertTriangle,
  Send,
  RefreshCw,
  Inbox,
} from 'lucide-react';
import {
  ActivityEvent,
  ActivityType,
  DailyMetricPoint,
  GmailThreadSummary,
  TrackedDispatch,
} from '../types/dashboard';

interface DashboardViewProps {
  totalSentAllTime: number;
  sentToday: number;
  dailyLimit: number;
  totalRepliesDetected: number;
  totalBouncesDetected: number;
  trackedDispatches: TrackedDispatch[];
  trendData: DailyMetricPoint[];
  activities: ActivityEvent[];
  searchQuery: string;
  gmailConnected: boolean;
  gmailEmail: string | null;
  gmailThreads: GmailThreadSummary[];
  isSyncingGmail: boolean;
  onConnectGmail: () => void;
  onSyncGmail: () => void;
  onOpenComposeModal: () => void;
  onSimulateTrackedEvent: (trackingId: string, eventType: 'open' | 'click') => void;
}

type RangeOption = '7d' | '14d' | '30d';

function Sparkline({
  values,
  strokeColor,
  gradientId,
}: {
  values: number[];
  strokeColor: string;
  gradientId: string;
}) {
  if (values.length < 2) return null;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const width = 96;
  const height = 32;

  const points = values.map((v, i) => {
    const x = (i / (values.length - 1)) * width;
    const y = height - ((v - min) / range) * (height - 6) - 3;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const polyline = points.join(' ');
  const area = `0,${height} ${polyline} ${width},${height}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-8 w-24 shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.24" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#${gradientId})`} />
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={polyline}
      />
    </svg>
  );
}

const ACTIVITY_META: Record<
  ActivityType,
  { label: string; colorClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  open: {
    label: 'Opened',
    colorClass: 'text-[#4285F4] bg-blue-50 dark:text-[#8AB4F8] dark:bg-[#282A2C]',
    icon: MailOpen,
  },
  click: {
    label: 'Clicked',
    colorClass: 'text-[#9B72CB] bg-purple-50 dark:text-[#C58AF9] dark:bg-[#282A2C]',
    icon: MousePointerClick,
  },
  reply: {
    label: 'Replied',
    colorClass: 'text-emerald-700 bg-emerald-50 dark:text-[#81C995] dark:bg-[#282A2C]',
    icon: MessageSquareReply,
  },
  sent: {
    label: 'Sent',
    colorClass: 'text-neutral-700 bg-neutral-100 dark:text-[#C4C7C5] dark:bg-[#282A2C]',
    icon: Send,
  },
  bounce: {
    label: 'Bounced',
    colorClass: 'text-[#D96570] bg-rose-50 dark:text-[#F28B82] dark:bg-[#282A2C]',
    icon: AlertTriangle,
  },
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  totalSentAllTime,
  sentToday,
  dailyLimit,
  totalRepliesDetected,
  totalBouncesDetected,
  trackedDispatches,
  trendData,
  activities,
  searchQuery,
  gmailConnected,
  gmailEmail,
  gmailThreads,
  isSyncingGmail,
  onConnectGmail,
  onSyncGmail,
  onOpenComposeModal,
  onSimulateTrackedEvent,
}) => {
  const [range, setRange] = useState<RangeOption>('30d');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [activityFilter, setActivityFilter] = useState<'all' | ActivityType>('all');

  const trackedOpensTotal = useMemo(
    () => trackedDispatches.reduce((sum, d) => sum + d.opens, 0),
    [trackedDispatches]
  );
  const trackedClicksTotal = useMemo(
    () => trackedDispatches.reduce((sum, d) => sum + d.clicks, 0),
    [trackedDispatches]
  );

  const visibleSeries = useMemo(() => {
    const count = range === '7d' ? 7 : range === '14d' ? 14 : 30;
    return trendData.slice(-count);
  }, [trendData, range]);

  const totalSentInWindow = useMemo(
    () => visibleSeries.reduce((sum, d) => sum + d.sent, 0),
    [visibleSeries]
  );

  const kpiCards = [
    {
      id: 'sent',
      label: 'Gmail Sent (All Time)',
      value: totalSentAllTime.toLocaleString(),
      sublabel: `${sentToday} / ${dailyLimit} sent today`,
      color: '#4285F4',
      values: visibleSeries.map((d) => d.sent),
    },
    {
      id: 'opened',
      label: 'Tracked Opens',
      value: trackedOpensTotal.toLocaleString(),
      sublabel:
        trackedDispatches.length > 0
          ? `${trackedClicksTotal} link clicks across ${trackedDispatches.length} test sends`
          : 'Send a test email to track opens',
      color: '#9B72CB',
      values: visibleSeries.map((d) => d.opened),
    },
    {
      id: 'replied',
      label: 'Replies Detected',
      value: totalRepliesDetected.toLocaleString(),
      sublabel: 'Across synced sent threads',
      color: '#34A853',
      values: visibleSeries.map((d) => d.replied),
    },
    {
      id: 'bounced',
      label: 'Bounced',
      value: totalBouncesDetected.toLocaleString(),
      sublabel: 'Delivery failure notices in Gmail',
      color: '#D96570',
      values: visibleSeries.map((d) => d.bounced),
    },
  ];

  const filteredActivities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activities.filter((item) => {
      const matchesType = activityFilter === 'all' || item.type === activityFilter;
      const matchesQuery =
        !q ||
        item.recipientName.toLowerCase().includes(q) ||
        item.recipientEmail.toLowerCase().includes(q) ||
        item.company.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q);
      return matchesType && matchesQuery;
    });
  }, [activities, activityFilter, searchQuery]);

  // SVG Chart dimensions
  const chartW = 720;
  const chartH = 220;
  const padX = 32;
  const padY = 18;
  const maxVal = Math.max(
    ...visibleSeries.map((d) => Math.max(d.sent, d.opened, d.replied)),
    5
  );

  const buildPath = (key: 'sent' | 'opened' | 'replied') => {
    return visibleSeries
      .map((point, idx) => {
        const x =
          padX +
          (idx / Math.max(1, visibleSeries.length - 1)) * (chartW - padX * 2);
        const y =
          chartH - padY - (point[key] / maxVal) * (chartH - padY * 2);
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const buildArea = (key: 'sent' | 'opened') => {
    if (visibleSeries.length === 0) return '';
    const line = buildPath(key);
    const lastX = padX + (chartW - padX * 2);
    const bottomY = chartH - padY;
    return `${line} L${lastX},${bottomY} L${padX},${bottomY} Z`;
  };

  const activePoint =
    hoveredIdx !== null && visibleSeries[hoveredIdx]
      ? visibleSeries[hoveredIdx]
      : visibleSeries[visibleSeries.length - 1];

  return (
    <div className="space-y-6">
      {/* Top Overview Banner Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#1F1F1F] dark:text-[#E3E3E3] text-balance">
            Live Gmail Overview
          </h2>
          <p className="mt-1 text-sm text-neutral-500 dark:text-[#9AA0A6]">
            {gmailConnected
              ? `Synced from ${gmailEmail} · ${totalSentInWindow.toLocaleString()} sent messages imported in this ${range} window.`
              : 'Connect your Gmail account via Google Sign-In to import your sending history and send tracked emails.'}
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          {gmailConnected ? (
            <button
              type="button"
              onClick={onSyncGmail}
              disabled={isSyncingGmail}
              className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-[#333537] dark:bg-[#1E1F20] dark:text-[#E3E3E3] dark:hover:bg-[#282A2C] transition-colors whitespace-nowrap disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isSyncingGmail ? 'animate-spin' : ''}`} />
              <span>{isSyncingGmail ? 'Importing history...' : 'Refresh Gmail History'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onConnectGmail}
              className="inline-flex items-center gap-2 rounded-xl gemini-gradient gemini-gradient-hover px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all whitespace-nowrap"
            >
              <span>Connect Gmail</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenComposeModal}
            className="rounded-xl gemini-gradient gemini-gradient-hover px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-all whitespace-nowrap sm:hidden"
          >
            Test Email
          </button>
        </div>
      </div>

      {/* 4 Real KPI Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => (
          <div
            key={card.id}
            className="rounded-2xl border border-neutral-200 bg-white p-5 transition-colors dark:border-[#333537] dark:bg-[#1E1F20]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-neutral-500 dark:text-[#9AA0A6]">
                {card.label}
              </span>
            </div>

            <div className="mt-3 flex items-end justify-between gap-3">
              <div className="min-w-0">
                <div className="font-display text-3xl font-bold tracking-tight text-[#1F1F1F] dark:text-[#E3E3E3] tabular-nums">
                  {card.value}
                </div>
                <div className="mt-1 text-xs text-neutral-500 dark:text-[#9AA0A6] tabular-nums truncate">
                  {card.sublabel}
                </div>
              </div>
              <Sparkline
                values={card.values}
                strokeColor={card.color}
                gradientId={`spark_${card.id}`}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Tracked Test Dispatches */}
      <div className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-[#333537] dark:bg-[#1E1F20]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]">
              Tested Outbound Emails
            </h3>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-[#9AA0A6]">
              Real emails dispatched via Gmail API from gmailmanager with tracking pixel and link instrumentation.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenComposeModal}
            className="inline-flex h-9 items-center gap-2 rounded-xl gemini-gradient gemini-gradient-hover px-3.5 text-xs font-semibold text-white self-start sm:self-auto whitespace-nowrap"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Send Test Email</span>
          </button>
        </div>

        {trackedDispatches.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-neutral-300 bg-neutral-50/70 p-6 text-center dark:border-[#333537] dark:bg-[#131314]">
            <p className="text-sm font-medium text-[#1F1F1F] dark:text-[#E3E3E3]">
              No tracked test emails sent in this session yet
            </p>
            <p className="mt-1 text-xs text-neutral-500 dark:text-[#9AA0A6]">
              Send a real email to yourself or a test address to verify Gmail API delivery, pixel injection, and link tracking.
            </p>
          </div>
        ) : (
          <div className="mt-4 divide-y divide-neutral-100 dark:divide-[#2D2E30]">
            {trackedDispatches.map((item) => (
              <div
                key={item.trackingId}
                className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-semibold text-[#1F1F1F] dark:text-[#E3E3E3] truncate">
                      {item.subject}
                    </span>
                    <span className="text-neutral-400">·</span>
                    <span className="font-mono text-xs text-neutral-500 dark:text-[#9AA0A6] truncate">
                      {item.to}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-neutral-500 dark:text-[#9AA0A6] tabular-nums">
                    Sent {item.sentAt} · Tracking ID: <span className="font-mono">{item.trackingId}</span> · {item.opens} opens · {item.clicks} clicks
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSimulateTrackedEvent(item.trackingId, 'open')}
                    className="rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50 dark:border-[#333537] dark:text-[#E3E3E3] dark:hover:bg-[#282A2C]"
                  >
                    Test Pixel Open
                  </button>
                  <button
                    type="button"
                    onClick={() => onSimulateTrackedEvent(item.trackingId, 'click')}
                    className="rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50 dark:border-[#333537] dark:text-[#E3E3E3] dark:hover:bg-[#282A2C]"
                  >
                    Test Link Click
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Real Engagement Trend Chart (Gemini Rainbow Gradient) + Gmail Live Threads */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2 rounded-2xl border border-neutral-200 bg-white p-6 dark:border-[#333537] dark:bg-[#1E1F20]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]">
                Mailbox Activity Velocity
              </h3>
              <p className="mt-0.5 text-xs text-neutral-500 dark:text-[#9AA0A6] tabular-nums">
                {activePoint
                  ? `${activePoint.label}: ${activePoint.sent} sent · ${activePoint.opened} tracked opens · ${activePoint.replied} replies`
                  : 'Daily mailbox telemetry'}
              </p>
            </div>

            <div className="flex items-center gap-1 rounded-xl bg-neutral-100 p-1 dark:bg-[#131314] self-start sm:self-auto">
              {(['7d', '14d', '30d'] as RangeOption[]).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setRange(opt);
                    setHoveredIdx(null);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold uppercase transition-colors ${
                    range === opt
                      ? 'bg-white text-[#1F1F1F] shadow-xs dark:bg-[#282A2C] dark:text-[#E3E3E3]'
                      : 'text-neutral-500 hover:text-neutral-900 dark:text-[#9AA0A6] dark:hover:text-[#E3E3E3]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 relative">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-56 overflow-visible"
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <defs>
                {/* Gemini Blue-Rainbow Stroke & Area Gradients */}
                <linearGradient id="geminiRainbowStroke" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#4285F4" />
                  <stop offset="38%" stopColor="#6366F1" />
                  <stop offset="72%" stopColor="#9B72CB" />
                  <stop offset="100%" stopColor="#D96570" />
                </linearGradient>
                <linearGradient id="sentAreaGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#4285F4" stopOpacity="0.22" />
                  <stop offset="55%" stopColor="#9B72CB" stopOpacity="0.14" />
                  <stop offset="100%" stopColor="#D96570" stopOpacity="0.02" />
                </linearGradient>
                <linearGradient id="openedAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#9B72CB" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#9B72CB" stopOpacity="0" />
                </linearGradient>
              </defs>

              {[0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = chartH - padY - ratio * (chartH - padY * 2);
                const labelVal = Math.round(maxVal * ratio);
                return (
                  <g key={ratio}>
                    <line
                      x1={padX}
                      x2={chartW - padX}
                      y1={y}
                      y2={y}
                      className="stroke-neutral-200/80 dark:stroke-[#2D2E30]"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={padX - 6}
                      y={y + 3}
                      textAnchor="end"
                      className="fill-neutral-400 dark:fill-[#9AA0A6] text-[10px] font-mono tabular-nums"
                    >
                      {labelVal}
                    </text>
                  </g>
                );
              })}

              <path d={buildArea('sent')} fill="url(#sentAreaGrad)" />
              <path d={buildArea('opened')} fill="url(#openedAreaGrad)" />

              <path
                d={buildPath('sent')}
                fill="none"
                stroke="url(#geminiRainbowStroke)"
                strokeWidth="2.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={buildPath('opened')}
                fill="none"
                stroke="#9B72CB"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={buildPath('replied')}
                fill="none"
                stroke="#34A853"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {visibleSeries.map((pt, idx) => {
                const x =
                  padX +
                  (idx / Math.max(1, visibleSeries.length - 1)) * (chartW - padX * 2);
                const colWidth = (chartW - padX * 2) / Math.max(1, visibleSeries.length);
                const ySent =
                  chartH - padY - (pt.sent / maxVal) * (chartH - padY * 2);
                const yOpen =
                  chartH - padY - (pt.opened / maxVal) * (chartH - padY * 2);
                const isHovered = hoveredIdx === idx;

                return (
                  <g
                    key={pt.date}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={x - colWidth / 2}
                      y={padY}
                      width={colWidth}
                      height={chartH - padY * 2}
                      fill="transparent"
                    />
                    {isHovered && (
                      <>
                        <line
                          x1={x}
                          x2={x}
                          y1={padY}
                          y2={chartH - padY}
                          className="stroke-neutral-300 dark:stroke-[#444746]"
                          strokeWidth="1"
                        />
                        <circle cx={x} cy={ySent} r="4.5" fill="#4285F4" stroke="#fff" strokeWidth="2" />
                        <circle cx={x} cy={yOpen} r="4.5" fill="#9B72CB" stroke="#fff" strokeWidth="2" />
                      </>
                    )}
                  </g>
                );
              })}
            </svg>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-4 border-t border-neutral-100 pt-3 text-xs dark:border-[#2D2E30]">
              <div className="flex items-center gap-5">
                <span className="inline-flex items-center gap-2 text-neutral-600 dark:text-[#C4C7C5]">
                  <span className="h-2 w-5 rounded-sm gemini-gradient" />
                  Sent ({totalSentInWindow.toLocaleString()})
                </span>
                <span className="inline-flex items-center gap-2 text-neutral-600 dark:text-[#C4C7C5]">
                  <span className="h-2 w-4 rounded-sm bg-[#9B72CB]" />
                  Opened
                </span>
                <span className="inline-flex items-center gap-2 text-neutral-600 dark:text-[#C4C7C5]">
                  <span className="h-2 w-4 rounded-sm bg-[#34A853]" />
                  Replied
                </span>
              </div>
              <span className="text-neutral-400 dark:text-[#9AA0A6] tabular-nums">
                {visibleSeries[0]?.label} — {visibleSeries[visibleSeries.length - 1]?.label}
              </span>
            </div>
          </div>
        </div>

        {/* Live Gmail Thread Sync */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-[#333537] dark:bg-[#1E1F20] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]">
                Synced Gmail Threads
              </h3>
              {gmailConnected && (
                <button
                  type="button"
                  onClick={onSyncGmail}
                  disabled={isSyncingGmail}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-[#4285F4] hover:bg-neutral-100 dark:text-[#8AB4F8] dark:hover:bg-[#282A2C] transition-colors disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isSyncingGmail ? 'animate-spin' : ''}`} />
                  <span>Sync</span>
                </button>
              )}
            </div>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-[#9AA0A6] truncate">
              {gmailConnected ? gmailEmail : 'Gmail not connected'}
            </p>

            {!gmailConnected ? (
              <div className="mt-6 rounded-xl border border-dashed border-neutral-300 bg-neutral-50/70 p-5 text-center dark:border-[#333537] dark:bg-[#131314]">
                <Inbox className="mx-auto h-7 w-7 text-neutral-400 dark:text-[#9AA0A6]" />
                <p className="mt-3 text-sm font-medium text-[#1F1F1F] dark:text-[#E3E3E3]">
                  Sign in with Google to sync Gmail
                </p>
                <p className="mt-1 text-xs text-neutral-500 dark:text-[#9AA0A6]">
                  Connect your Google account to import your full sending history, replies, and daily quota.
                </p>
                <button
                  type="button"
                  onClick={onConnectGmail}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl gemini-gradient gemini-gradient-hover px-4 py-2 text-xs font-semibold text-white transition-all"
                >
                  Connect Gmail
                </button>
              </div>
            ) : gmailThreads.length === 0 ? (
              <div className="mt-8 text-center text-xs text-neutral-500 dark:text-[#9AA0A6]">
                <Inbox className="mx-auto h-7 w-7 text-neutral-400 mb-2" />
                {isSyncingGmail ? 'Loading Gmail threads...' : 'No Gmail threads found yet.'}
              </div>
            ) : (
              <div className="mt-4 divide-y divide-neutral-100 dark:divide-[#2D2E30] max-h-64 overflow-y-auto">
                {gmailThreads.slice(0, 8).map((thread) => (
                  <div key={thread.id} className="py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]">
                        {thread.subject}
                      </span>
                      {thread.hasReply ? (
                        <span className="shrink-0 text-[11px] font-semibold text-emerald-600 dark:text-[#81C995]">
                          Replied
                        </span>
                      ) : thread.unread ? (
                        <span className="shrink-0 text-[11px] font-semibold text-[#4285F4] dark:text-[#8AB4F8]">
                          Unread
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-neutral-500 dark:text-[#9AA0A6]">
                      {thread.from}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-xs text-neutral-600 dark:text-[#C4C7C5]">
                      {thread.snippet}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Real Activity Feed */}
      <div className="rounded-2xl border border-neutral-200 bg-white dark:border-[#333537] dark:bg-[#1E1F20] overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-neutral-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#2D2E30]">
          <div>
            <h3 className="font-display text-base font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]">
              Live Mailbox &amp; Tracking Feed
            </h3>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-[#9AA0A6]">
              Real Gmail sends, replies, bounces, and gmailmanager tracking events
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-neutral-100 p-1 dark:bg-[#131314]">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'sent', label: 'Sent' },
                { id: 'open', label: 'Opens' },
                { id: 'click', label: 'Clicks' },
                { id: 'reply', label: 'Replies' },
                { id: 'bounce', label: 'Bounces' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActivityFilter(tab.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  activityFilter === tab.id
                    ? 'bg-white text-[#1F1F1F] shadow-xs dark:bg-[#282A2C] dark:text-[#E3E3E3]'
                    : 'text-neutral-600 hover:text-neutral-900 dark:text-[#9AA0A6] dark:hover:text-[#E3E3E3]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredActivities.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-neutral-500 dark:text-[#9AA0A6]">
            No mailbox or tracking events recorded yet. Send a test email or sync Gmail to populate live events.
          </div>
        ) : (
          <div className="divide-y divide-neutral-100 dark:divide-[#2D2E30]">
            {filteredActivities.map((event) => {
              const meta = ACTIVITY_META[event.type];
              const Icon = meta.icon;
              return (
                <div
                  key={event.id}
                  className="flex flex-col gap-2 px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between hover:bg-neutral-50/70 dark:hover:bg-[#282A2C]/50 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${meta.colorClass}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
                        <span className="font-semibold text-[#1F1F1F] dark:text-[#E3E3E3]">
                          {event.recipientName}
                        </span>
                        <span className="text-neutral-400 dark:text-[#5F6368]">·</span>
                        <span className="text-xs text-neutral-500 dark:text-[#9AA0A6]">
                          {event.recipientEmail}
                        </span>
                        <span className="text-neutral-400 dark:text-[#5F6368]">·</span>
                        <span className="text-xs font-medium text-neutral-600 dark:text-[#C4C7C5]">
                          {meta.label}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-neutral-600 dark:text-[#C4C7C5] truncate">
                        {event.detail}
                      </p>
                      <p className="mt-0.5 text-[11px] text-neutral-400 dark:text-[#9AA0A6]">
                        {event.campaignName}
                      </p>
                    </div>
                  </div>

                  <span className="shrink-0 text-xs text-neutral-400 dark:text-[#9AA0A6] tabular-nums sm:text-right">
                    {event.timestamp}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
