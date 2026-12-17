import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Square,
  Play,
  RotateCcw,
  KeyRound,
  Copy,
  Check,
  Zap,
  LogOut,
} from 'lucide-react';
import ThreatScoreCard from './ThreatScoreCard';
import BrandLogo from './BrandLogo';
import VaultMapCard from './VaultMapCard';
import AttackTimeline from './AttackTimeline';
import SuspiciousIPCard from './SuspiciousIPCard';
import { analyzeLogs, formatBytesHuman } from '../utils/threatDetector';
import { normalizeLogRow } from '../utils/logParser';

export default function LiveStreamDashboard({
  sourceRows = [],
  fileName = 'uploaded-log',
  user,
  thresholds,
  blockedIPs = [],
  onToggleBlockIP,
  onBackToDashboard,
  onSignOut,
  onCompleteStaticSync,
}) {
  const [cursor, setCursor] = useState(sourceRows.length > 0 ? 1 : 0);
  const [extraInjectedRows, setExtraInjectedRows] = useState([]);
  const [isStreaming, setIsStreaming] = useState(true);
  const [copiedKey, setCopiedKey] = useState(false);
  const [showIngestPanel, setShowIngestPanel] = useState(false);

  const mockApiKey = 'vg_live_9f4a2c8e7b1d6034a5c9e12d';

  useEffect(() => {
    setCursor(sourceRows.length > 0 ? 1 : 0);
    setExtraInjectedRows([]);
    setIsStreaming(true);
  }, [sourceRows, fileName]);

  useEffect(() => {
    if (!isStreaming) return undefined;
    if (cursor >= sourceRows.length) {
      setIsStreaming(false);
      return undefined;
    }

    const timer = window.setInterval(() => {
      setCursor((prev) => {
        if (prev + 1 >= sourceRows.length) {
          setIsStreaming(false);
          return sourceRows.length;
        }
        return prev + 1;
      });
    }, 1300);

    return () => window.clearInterval(timer);
  }, [isStreaming, cursor, sourceRows.length]);

  const activeRows = useMemo(() => {
    return [...sourceRows.slice(0, cursor), ...extraInjectedRows];
  }, [sourceRows, cursor, extraInjectedRows]);

  const analysis = useMemo(() => {
    return analyzeLogs(activeRows, thresholds);
  }, [activeRows, thresholds]);

  const recentFeed = useMemo(() => {
    return [...analysis.enrichedRows].reverse().slice(0, 12);
  }, [analysis.enrichedRows]);

  const handleStopStreaming = () => {
    setIsStreaming(false);
    if (onCompleteStaticSync && activeRows.length > 0) {
      onCompleteStaticSync(activeRows, fileName);
    }
  };

  const handleResumeOrRestart = () => {
    if (cursor >= sourceRows.length) {
      setCursor(sourceRows.length > 0 ? 1 : 0);
      setExtraInjectedRows([]);
    }
    setIsStreaming(true);
  };

  const handleSimulateLiveAttack = () => {
    const now = Date.now();
    const burst = [
      normalizeLogRow(
        {
          timestamp: new Date(now).toISOString(),
          ip: '185.22.10.4',
          user: 'anonymous',
          action: 'port_scan',
          status: 'suspicious',
          resource: 'web_server',
          pages_scanned: 25,
          details: 'Live probe detected on web_server',
        },
        now
      ),
      ...Array.from({ length: 10 }, (_, idx) =>
        normalizeLogRow(
          {
            timestamp: new Date(now + (idx + 1) * 1000).toISOString(),
            ip: '185.22.10.4',
            user: 'admin',
            action: 'login',
            status: 'failed',
            resource: 'login_page',
            details: 'Live credential burst',
          },
          now + idx + 1
        )
      ),
      normalizeLogRow(
        {
          timestamp: new Date(now + 12000).toISOString(),
          ip: '185.22.10.4',
          user: 'admin',
          action: 'login',
          status: 'success',
          resource: 'admin_account',
          details: 'Unauthorized live admin session',
        },
        now + 12
      ),
      normalizeLogRow(
        {
          timestamp: new Date(now + 15000).toISOString(),
          ip: '185.22.10.4',
          user: 'admin',
          action: 'export',
          status: 'success',
          resource: 'data_storage',
          bytes_out: 950 * 1024 * 1024,
          details: 'Downloaded 950 MB live snapshot',
        },
        now + 15
      ),
    ];
    setExtraInjectedRows((prev) => [...prev, ...burst]);
  };

  const handleCopyKey = async () => {
    try {
      await navigator.clipboard.writeText(mockApiKey);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 1800);
    } catch {
      setCopiedKey(false);
    }
  };

  const progressPct =
    sourceRows.length > 0 ? Math.round((cursor / sourceRows.length) * 100) : 100;

  return (
    <div className="min-h-screen bg-canvas flex flex-col md:flex-row">
      {/* Dark sidebar-style navigation & stream session panel */}
      <aside className="bg-sidebar text-white md:w-60 shrink-0 px-5 py-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between md:block">
            <span className="font-brand text-2xl tracking-tight text-white inline-flex items-center gap-2.5">
              <BrandLogo className="w-7 h-7" />
              <span>VaultGuard</span>
            </span>
            <div className="md:mt-3 inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/10 text-xs font-medium">
              <span
                className={`w-2 h-2 rounded-full ${
                  isStreaming ? 'bg-threat-red animate-pulse' : 'bg-stone'
                }`}
                aria-hidden="true"
              />
              <span>{isStreaming ? 'LIVE STREAM' : 'STREAM STOPPED'}</span>
            </div>
          </div>

          <div className="mt-6 space-y-2 text-xs text-stone/85 border-t border-white/10 pt-5">
            <p className="text-white font-medium truncate" title={user?.email}>
              {user?.email || 'security.analyst@gmail.com'}
            </p>
            <p className="truncate" title={fileName}>
              Source: {fileName}
            </p>
            <p className="tabular-nums">
              Processed: {activeRows.length} events ({progressPct}%)
            </p>
          </div>

          <div className="mt-6 space-y-2">
            <button
              type="button"
              onClick={() => setShowIngestPanel((prev) => !prev)}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-medium text-stone hover:text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-sienna"
            >
              <KeyRound className="w-4 h-4 text-sienna shrink-0" aria-hidden="true" />
              <span>{showIngestPanel ? 'Hide API Key & Endpoint' : 'API Key & Endpoint'}</span>
            </button>

            <button
              type="button"
              onClick={handleSimulateLiveAttack}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg bg-sienna/90 hover:bg-sienna text-xs font-medium text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
            >
              <Zap className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Simulate live attack</span>
            </button>
          </div>
        </div>

        <div className="mt-8 pt-4 border-t border-white/10 space-y-2">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-stone hover:text-white hover:bg-white/5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-sienna"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Dashboard</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-stone/80 hover:text-white hover:bg-white/5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-sienna"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main Live Stream Dashboard content */}
      <main className="flex-1 p-5 sm:p-8 lg:p-10 max-w-[1360px]">
        <header className="mb-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-brand text-[32px] sm:text-[36px] font-normal text-ink tracking-tight leading-none inline-flex items-center gap-3">
                <BrandLogo className="w-9 h-9" />
                <span>VaultGuard</span>
              </h1>
              <span
                role="status"
                aria-live="polite"
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold tracking-wide border ${
                  isStreaming
                    ? 'bg-threat-red/10 text-threat-red border-threat-red/30'
                    : 'bg-stone/30 text-muted border-stone'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isStreaming ? 'bg-threat-red animate-ping' : 'bg-muted'
                  }`}
                  aria-hidden="true"
                />
                <span>{isStreaming ? 'LIVE' : 'PAUSED'}</span>
              </span>
            </div>
            <p className="mt-2 text-sm text-muted">
              Streaming {fileName} — {activeRows.length} of {sourceRows.length + extraInjectedRows.length} events analyzed
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isStreaming ? (
              <button
                type="button"
                onClick={handleStopStreaming}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-threat-red text-white hover:bg-threat-red/90 text-sm font-medium transition-colors shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-threat-red"
              >
                <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>Stop streaming</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleResumeOrRestart}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sienna text-white hover:bg-sienna-hover text-sm font-medium transition-colors shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sienna"
              >
                {cursor >= sourceRows.length ? (
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Play className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{cursor >= sourceRows.length ? 'Restart stream' : 'Resume streaming'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onBackToDashboard}
              className="px-4 py-2 rounded-lg border border-sienna text-sienna bg-transparent hover:bg-sienna/5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sienna"
            >
              Exit to Dashboard
            </button>
          </div>
        </header>

        {showIngestPanel && (
          <section
            aria-label="Live ingestion credentials"
            className="mb-6 bg-white rounded-[12px] border border-warmborder shadow-card p-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-ink">Forwarder API Key & Endpoint</h2>
                <p className="text-xs text-muted mt-0.5">
                  Send real-time JSON log batches to POST /ingest with your X-API-Key header.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <code className="px-3 py-1.5 rounded bg-canvas border border-warmborder font-mono text-xs text-ink">
                  {mockApiKey}
                </code>
                <button
                  type="button"
                  onClick={handleCopyKey}
                  aria-label="Copy API key"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone text-xs font-medium text-ink hover:bg-canvas"
                >
                  {copiedKey ? <Check className="w-3.5 h-3.5 text-threat-safe" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Live updating core cards */}
        <div className="grid grid-cols-1 lg:grid-cols-[2fr_3fr] gap-6 mb-6">
          <ThreatScoreCard
            score={analysis.threatScore}
            riskLabel={analysis.riskLabel}
            riskSeverity={analysis.riskSeverity}
            breakdownText={analysis.breakdownText}
          />
          <VaultMapCard nodes={analysis.vaultMap} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-6 mb-6">
          <AttackTimeline events={analysis.timeline} />
          <SuspiciousIPCard
            suspiciousIPs={analysis.suspiciousIPs}
            primaryIP={analysis.primarySuspiciousIP}
            blockedIPs={blockedIPs}
            onToggleBlockIP={onToggleBlockIP}
          />
        </div>

        {/* Live incoming log rows stream */}
        <section
          aria-labelledby="live-feed-heading"
          className="bg-white rounded-[12px] border border-warmborder shadow-card p-6"
        >
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 id="live-feed-heading" className="text-[15px] font-semibold text-ink">
              Incoming log stream
            </h2>
            <span className="text-xs text-muted tabular-nums">
              Showing latest {recentFeed.length} events
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-warmborder text-xs uppercase tracking-wider text-muted">
                  <th className="py-2.5 pr-4 font-medium">Time</th>
                  <th className="py-2.5 pr-4 font-medium">Source IP</th>
                  <th className="py-2.5 pr-4 font-medium">User</th>
                  <th className="py-2.5 pr-4 font-medium">Action</th>
                  <th className="py-2.5 pr-4 font-medium">Target</th>
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 font-medium text-right">Bytes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-warmborder">
                {recentFeed.map((row) => (
                  <tr key={row.id} className="hover:bg-canvas/70 transition-colors">
                    <td className="py-2.5 pr-4 font-mono text-xs text-ink tabular-nums">
                      {row.displayTime}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-ink tabular-nums">
                      {row.ip}
                    </td>
                    <td className="py-2.5 pr-4 text-ink">{row.user}</td>
                    <td className="py-2.5 pr-4 text-ink">{row.action}</td>
                    <td className="py-2.5 pr-4 text-muted">{row.vaultNode || row.resource}</td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                          row.stage === 'breach' || row.stage === 'loot' || row.status === 'failed'
                            ? 'bg-threat-red/10 text-threat-red'
                            : row.stage === 'recon' || row.status === 'suspicious'
                              ? 'bg-threat-amber/10 text-threat-amber'
                              : 'bg-threat-safe/10 text-threat-safe'
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-right font-mono text-xs text-muted tabular-nums">
                      {row.bytes_out > 0 ? formatBytesHuman(row.bytes_out) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
