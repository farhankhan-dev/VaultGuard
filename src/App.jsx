import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, FileJson, FileSpreadsheet, Lock, Printer } from 'lucide-react';
import BrandLogo from './components/BrandLogo';
import LandingPage from './components/LandingPage';
import ThreatScoreCard from './components/ThreatScoreCard';
import VaultMapCard from './components/VaultMapCard';
import AttackTimeline from './components/AttackTimeline';
import SuspiciousIPCard from './components/SuspiciousIPCard';
import UploadModal from './components/UploadModal';
import LiveStreamAuth from './components/LiveStreamAuth';
import LiveStreamDashboard from './components/LiveStreamDashboard';
import UploadPage from './components/UploadPage';
import { LegalPage } from './components/LegalPages';
import { exportForensicsJson, exportLogsCsv } from './utils/exportReport';
import { validateLogFile } from './utils/logParser';
import { analyzeLogs } from './utils/threatDetector';
import { analyzeTextInWorker } from './utils/workerRunner';
import { getSampleLogRows, get500RowSampleLogs } from './utils/sampleLogs';
import { getStoredAuth, setStoredAuth } from './utils/apiClient';

const DEFAULT_THRESHOLDS = {
  bruteForceThreshold: 10,
  reconPageThreshold: 15,
  exfilMbThreshold: 50,
  oddHourStart: 0,
  oddHourEnd: 5,
};

function resolveRoute(pathname) {
  if (pathname === '/upload') return '/upload';
  if (pathname === '/live-stream') return '/live-stream';
  if (pathname === '/dashboard') return '/dashboard';
  if (pathname === '/legal/privacy') return '/legal/privacy';
  if (pathname === '/legal/terms') return '/legal/terms';
  if (pathname === '/legal/data-security') return '/legal/data-security';
  return '/';
}

function getInitialRoute() {
  if (typeof window === 'undefined') return '/';
  return resolveRoute(window.location.pathname);
}

export default function App() {
  const [route, setRoute] = useState(getInitialRoute);
  const [activeTab, setActiveTab] = useState('dashboard');

  const [logRows, setLogRows] = useState(() => getSampleLogRows());
  const [subtitle, setSubtitle] = useState('');
  const [thresholds, setThresholds] = useState(DEFAULT_THRESHOLDS);
  const [blockedIPs, setBlockedIPs] = useState([]);
  const [selectedVaultNode, setSelectedVaultNode] = useState(null);

  const [uploadError, setUploadError] = useState('');
  const [pendingUpload, setPendingUpload] = useState(null); // { file, fileName, format }
  const [isParsing, setIsParsing] = useState(false);

  // /live-stream & backend JWT auth state
  const [liveAuthUser, setLiveAuthUser] = useState(() => getStoredAuth());
  const [liveStreamSource, setLiveStreamSource] = useState(null);

  // Confirmation modal before leaving /dashboard so users don't accidentally lose in-memory analysis
  const [pendingLeaveRoute, setPendingLeaveRoute] = useState(null);

  const requestLeaveDashboard = (targetPath) => {
    setPendingLeaveRoute(targetPath);
  };

  const confirmLeaveDashboard = () => {
    const target = pendingLeaveRoute;
    setPendingLeaveRoute(null);
    if (target) {
      navigateTo(target);
    }
  };

  // Pagination for Analyzed log entries table (25 rows per page)
  const LOGS_PER_PAGE = 25;
  const [logPage, setLogPage] = useState(1);

  useEffect(() => {
    setLogPage(1);
  }, [logRows]);

  // Automatic progressive log-reading animation on /dashboard
  const [visibleLogCount, setVisibleLogCount] = useState(() => getSampleLogRows().length);
  const [isScanning, setIsScanning] = useState(false);

  useEffect(() => {
    if (route !== '/dashboard' || !isScanning) return undefined;
    if (visibleLogCount >= logRows.length) {
      setIsScanning(false);
      return undefined;
    }

    const step = Math.max(1, Math.ceil(logRows.length / 45));
    const timer = window.setInterval(() => {
      setVisibleLogCount((prev) => {
        const next = Math.min(logRows.length, prev + step);
        if (next >= logRows.length) {
          setIsScanning(false);
        }
        return next;
      });
    }, 35);

    return () => window.clearInterval(timer);
  }, [route, isScanning, visibleLogCount, logRows.length]); // { rows, fileName, isUpload }

  const handleSetAuthUser = (nextUser) => {
    setLiveAuthUser(nextUser);
    setStoredAuth(nextUser);
  };

  useEffect(() => {
    const onPopState = () => {
      setRoute(resolveRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTo = (targetPath) => {
    if (typeof window !== 'undefined' && window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(targetPath);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const visibleRows = useMemo(() => {
    return logRows.slice(0, visibleLogCount);
  }, [logRows, visibleLogCount]);

  const analysis = useMemo(() => {
    return analyzeLogs(visibleRows, thresholds);
  }, [visibleRows, thresholds]);

  const filteredTimeline = useMemo(() => {
    if (!selectedVaultNode) return analysis.timeline;
    return analysis.timeline.filter((item) => item.resource === selectedVaultNode);
  }, [analysis.timeline, selectedVaultNode]);

  const handleTrySample = () => {
    setUploadError('');
    setSelectedVaultNode(null);
    setLogRows(getSampleLogRows());
    setSubtitle('');
    setActiveTab('dashboard');
  };

  const handleLoad500Sample = () => {
    setUploadError('');
    setSelectedVaultNode(null);
    setLogRows(get500RowSampleLogs());
    setSubtitle('Showing 500-row sample dataset');
  };

  const handleFileSelected = (file) => {
    const validation = validateLogFile(file);
    if (!validation.valid) {
      setUploadError(validation.error);
      return;
    }

    setUploadError('');
    setPendingUpload({
      file,
      fileName: validation.fileName,
      format: validation.format,
    });
  };

  const parsePendingFile = async (upload) => {
    const text = await upload.file.text();
    return analyzeTextInWorker(text, upload.format, thresholds);
  };

  const handleConfirmNoLiveStream = async () => {
    const current = pendingUpload;
    setPendingUpload(null);
    if (!current) return;

    setIsParsing(true);
    try {
      const { rows } = await parsePendingFile(current);
      setLogRows(rows);
      setSubtitle(`Showing ${current.fileName}`);
      setSelectedVaultNode(null);
      setActiveTab('dashboard');
      navigateTo('/dashboard');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to parse the selected file.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleConfirmYesLiveStream = async () => {
    const current = pendingUpload;
    setPendingUpload(null);
    if (!current) return;

    setIsParsing(true);
    try {
      const { rows } = await parsePendingFile(current);
      setLiveStreamSource({ rows, fileName: current.fileName, isUpload: true });
      navigateTo('/live-stream');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to parse the selected file.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleDirectFileUpload = async (file) => {
    const validation = validateLogFile(file);
    if (!validation.valid) {
      setUploadError(validation.error);
      return;
    }

    setUploadError('');
    setIsParsing(true);
    try {
      const text = await file.text();
      const { rows } = await analyzeTextInWorker(text, validation.format, thresholds);
      setLogRows(rows);
      setVisibleLogCount(Math.min(rows.length, Math.max(1, Math.ceil(rows.length / 25))));
      setIsScanning(true);
      setSubtitle(`Showing ${validation.fileName}`);
      setSelectedVaultNode(null);
      setActiveTab('dashboard');
      navigateTo('/dashboard');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to parse the selected file.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleRun500SampleAndOpen = () => {
    const sample = get500RowSampleLogs();
    setUploadError('');
    setSelectedVaultNode(null);
    setLogRows(sample);
    setVisibleLogCount(10);
    setIsScanning(true);
    setSubtitle('Showing 500-event sample dataset');
    setActiveTab('dashboard');
    navigateTo('/dashboard');
  };

  const handleToggleBlockIP = (ip) => {
    if (!ip) return;
    setBlockedIPs((prev) =>
      prev.includes(ip) ? prev.filter((item) => item !== ip) : [...prev, ip]
    );
  };

  // Legal routes (/legal/privacy, /legal/terms, /legal/data-security)
  if (route.startsWith('/legal/')) {
    const docKey = route.replace('/legal/', '');
    return <LegalPage docKey={docKey} onNavigate={navigateTo} />;
  }

  // Dedicated /upload page
  if (route === '/upload') {
    return (
      <UploadPage
        onFileUpload={handleDirectFileUpload}
        onRun500Sample={handleRun500SampleAndOpen}
        onNavigate={navigateTo}
        uploadError={uploadError}
        onDismissError={() => setUploadError('')}
        isParsing={isParsing}
      />
    );
  }

  // Dedicated full-screen /live-stream route
  if (route === '/live-stream') {
    const streamRows = liveStreamSource?.rows || [];
    const streamFileName = liveStreamSource?.fileName || '';

    if (!liveAuthUser) {
      return (
        <LiveStreamAuth
          fileName={liveStreamSource?.fileName}
          onAuthenticated={(authInfo) => handleSetAuthUser(authInfo)}
          onNavigate={navigateTo}
        />
      );
    }

    return (
      <LiveStreamDashboard
        sourceRows={streamRows}
        fileName={streamFileName}
        hasUploadedFile={Boolean(liveStreamSource?.isUpload)}
        user={liveAuthUser}
        thresholds={thresholds}
        blockedIPs={blockedIPs}
        onToggleBlockIP={handleToggleBlockIP}
        onBackToDashboard={() => navigateTo('/')}
        onSignOut={() => handleSetAuthUser(null)}
        onNavigate={navigateTo}
      />
    );
  }

  // Landing Page at root route "/"
  if (route === '/') {
    return (
      <>
        <LandingPage
          onLiveStreaming={() => navigateTo('/live-stream')}
          onUploadPage={() => navigateTo('/upload')}
          onNavigate={navigateTo}
        />
        <UploadModal
          isOpen={Boolean(pendingUpload)}
          fileName={pendingUpload?.fileName}
          onConfirmYes={handleConfirmYesLiveStream}
          onConfirmNo={handleConfirmNoLiveStream}
          onClose={() => setPendingUpload(null)}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen vg-dashboard-bg text-ink flex flex-col">
      {/* Clean public Forensics Report top bar (no admin sidebar) */}
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-md sticky top-0 z-20 no-print">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                requestLeaveDashboard('/');
              }}
              className="inline-flex items-center gap-2.5 min-w-0"
            >
              <BrandLogo className="w-6 h-6 shrink-0" />
              <span className="font-brand text-xl font-medium tracking-tight text-slate-900">
                VaultGuard
              </span>
            </a>
            <span className="hidden sm:inline-block text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600">
              Forensics Report
            </span>
          </div>

          <div className="w-full sm:w-auto grid grid-cols-4 sm:flex sm:flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => requestLeaveDashboard('/upload')}
              className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] sm:text-xs font-medium text-slate-700 transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
              <span>Upload</span>
            </button>
            <button
              type="button"
              onClick={() => exportForensicsJson(analysis, subtitle || 'Uploaded Log', blockedIPs)}
              className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] sm:text-xs font-medium text-slate-700 transition-colors whitespace-nowrap"
            >
              <FileJson className="w-3.5 h-3.5 text-sienna shrink-0" aria-hidden="true" />
              <span>JSON</span>
              <span className="hidden md:inline">Report</span>
            </button>
            <button
              type="button"
              onClick={() => exportLogsCsv(analysis.enrichedRows)}
              className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] sm:text-xs font-medium text-slate-700 transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-sienna shrink-0" aria-hidden="true" />
              <span>CSV</span>
              <span className="hidden md:inline">Logs</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-sienna text-white hover:bg-sienna-hover text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>PDF</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 min-w-0 w-full px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8 max-w-[1280px] mx-auto flex flex-col">
        <div className="mb-5 sm:mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 no-print">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-serif-lining text-2xl sm:text-[28px] font-medium text-ink leading-tight">
                Log Analysis Report
              </h1>
              <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-white border border-warmborder text-ink tabular-nums">
                {visibleRows.length} log events
              </span>
            </div>
            <p className="text-xs sm:text-sm text-muted mt-1">
              {isParsing ? 'Analyzing file…' : subtitle || 'Local forensic analysis'}
            </p>
          </div>
          <p className="inline-flex items-center gap-1.5 text-xs text-muted">
            <Lock className="w-3.5 h-3.5 text-threat-safe shrink-0" aria-hidden="true" />
            <span>
              Processed locally on your device.{' '}
              <a
                href="/legal/privacy"
                onClick={(e) => {
                  e.preventDefault();
                  requestLeaveDashboard('/legal/privacy');
                }}
                className="text-sienna font-medium hover:underline"
              >
                Privacy Policy
              </a>
            </span>
          </p>
        </div>

        {visibleLogCount < logRows.length && (
          <div className="mb-5 rounded-xl border border-warmborder bg-white shadow-card px-4 py-2.5 space-y-1.5 no-print">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-ink">Analyzing log events…</span>
              <span className="font-mono text-muted tabular-nums">
                {visibleLogCount} / {logRows.length} (
                {Math.round((visibleLogCount / logRows.length) * 100)}%)
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-canvas overflow-hidden">
              <div
                className="h-full rounded-full bg-sienna transition-[width] duration-150 ease-out"
                style={{
                  width: `${Math.round((visibleLogCount / logRows.length) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Attack Kill-Chain Progress Strip */}
        <div className="mb-5 grid grid-cols-2 lg:grid-cols-4 gap-3 no-print">
          {[
            {
              step: '01',
              label: 'Reconnaissance',
              active: Boolean(analysis.breakdown?.recon > 0),
              detail: analysis.breakdown?.recon > 0 ? 'Port / route probing detected' : 'No probing',
            },
            {
              step: '02',
              label: 'Brute Force',
              active: Boolean(analysis.breakdown?.bruteForce > 0),
              detail: analysis.breakdown?.bruteForce > 0 ? 'Credential attack flagged' : 'No burst',
            },
            {
              step: '03',
              label: 'Unauthorized Access',
              active: Boolean(analysis.breakdown?.access > 0),
              detail: analysis.breakdown?.access > 0 ? 'Admin/vault breached' : 'No breach',
            },
            {
              step: '04',
              label: 'Data Exfiltration',
              active: Boolean(analysis.breakdown?.exfiltration > 0),
              detail: analysis.breakdown?.exfiltration > 0 ? 'Abnormal outbound transfer' : 'No exfil',
            },
          ].map((stage) => (
            <div
              key={stage.step}
              className={`rounded-xl border px-3.5 py-3 transition-all duration-300 ${
                stage.active
                  ? 'border-threat-red/40 bg-red-50/50'
                  : 'border-warmborder bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-muted">{stage.step}</span>
                <span
                  className={`w-2 h-2 rounded-full ${
                    stage.active ? 'bg-threat-red animate-pulse' : 'bg-stone'
                  }`}
                  aria-hidden="true"
                />
              </div>
              <p className="mt-1 text-xs sm:text-sm font-semibold text-ink">{stage.label}</p>
              <p className={`mt-0.5 text-[11px] ${stage.active ? 'text-threat-red font-medium' : 'text-muted'}`}>
                {stage.detail}
              </p>
            </div>
          ))}
        </div>

        <div className="vg-section-stack no-print">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[2fr_3fr] vg-grid-gap items-stretch">
              <div className="flex">
                <div className="w-full flex flex-col">
                  <ThreatScoreCard
                    score={analysis.threatScore}
                    riskLabel={analysis.riskLabel}
                    riskSeverity={analysis.riskSeverity}
                    breakdownText={analysis.breakdownText}
                  />
                </div>
              </div>
              <div className="flex">
                <div className="w-full flex flex-col">
                  <VaultMapCard
                    nodes={analysis.vaultMap}
                    selectedNode={selectedVaultNode}
                    onSelectNode={setSelectedVaultNode}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[13fr_7fr] vg-grid-gap items-stretch">
              <div className="flex">
                <div className="w-full flex flex-col">
                  <AttackTimeline
                    events={filteredTimeline}
                    filterLabel={selectedVaultNode}
                  />
                </div>
              </div>
              <div className="flex">
                <div className="w-full flex flex-col">
                  <SuspiciousIPCard
                    suspiciousIPs={analysis.suspiciousIPs}
                    primaryIP={analysis.primarySuspiciousIP}
                    blockedIPs={blockedIPs}
                    onToggleBlockIP={handleToggleBlockIP}
                  />
                </div>
              </div>
            </div>

          {/* Paginated Log Entries Table (25 rows per page) */}
          <section className="vg-card">
            {(() => {
              const totalRows = analysis.enrichedRows.length;
              const totalPages = Math.max(1, Math.ceil(totalRows / LOGS_PER_PAGE));
              const safePage = Math.min(logPage, totalPages);
              const startIdx = (safePage - 1) * LOGS_PER_PAGE;
              const pageRows = analysis.enrichedRows.slice(startIdx, startIdx + LOGS_PER_PAGE);

              return (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <h2 className="text-[15px] font-semibold text-ink">Analyzed log entries</h2>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-canvas border border-warmborder text-muted tabular-nums">
                        {totalRows} total
                      </span>
                    </div>
                    <span className="text-xs text-muted tabular-nums">
                      {totalRows === 0
                        ? '0 entries'
                        : `Showing ${startIdx + 1}–${Math.min(startIdx + LOGS_PER_PAGE, totalRows)} of ${totalRows}`}
                    </span>
                  </div>

                  <div className="overflow-x-auto border border-warmborder rounded-lg">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead className="bg-canvas border-b border-warmborder text-[11px] uppercase tracking-wider text-muted">
                        <tr>
                          <th className="py-2.5 px-3 font-medium">Time</th>
                          <th className="py-2.5 px-3 font-medium">IP</th>
                          <th className="py-2.5 px-3 font-medium">User</th>
                          <th className="py-2.5 px-3 font-medium">Action</th>
                          <th className="py-2.5 px-3 font-medium">Resource</th>
                          <th className="py-2.5 px-3 font-medium">Stage</th>
                          <th className="py-2.5 px-3 font-medium">Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-warmborder">
                        {pageRows.map((row, idx) => {
                          const stage = row.stage || 'normal';
                          const isFlagged = stage !== 'normal';
                          return (
                            <tr
                              key={`${row.timestamp}-${row.ip}-${startIdx + idx}`}
                              className={isFlagged ? 'bg-red-50/50' : 'bg-white'}
                            >
                              <td className="py-2 px-3 font-mono text-xs text-muted whitespace-nowrap">
                                {row.timestamp ? String(row.timestamp).slice(11, 19) : '—'}
                              </td>
                              <td className="py-2 px-3 font-mono text-xs text-ink whitespace-nowrap">
                                {row.ip}
                              </td>
                              <td className="py-2 px-3 text-xs text-ink whitespace-nowrap">{row.user}</td>
                              <td className="py-2 px-3 text-xs text-ink whitespace-nowrap">{row.action}</td>
                              <td className="py-2 px-3 text-xs text-muted whitespace-nowrap">{row.resource}</td>
                              <td className="py-2 px-3 whitespace-nowrap">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${
                                    stage === 'breach' || stage === 'loot'
                                      ? 'bg-red-100 text-threat-red'
                                      : stage === 'recon'
                                        ? 'bg-amber-100 text-threat-amber'
                                        : 'bg-canvas text-muted'
                                  }`}
                                >
                                  {stage}
                                </span>
                              </td>
                              <td className="py-2 px-3 text-xs text-muted max-w-[260px] truncate">
                                {row.details || '—'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {totalPages > 1 && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-muted tabular-nums">
                        Page {safePage} of {totalPages}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={safePage <= 1}
                          onClick={() => setLogPage((p) => Math.max(1, p - 1))}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-stone bg-white hover:bg-canvas font-medium text-ink disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                        >
                          Previous
                        </button>
                        <button
                          type="button"
                          disabled={safePage >= totalPages}
                          onClick={() => setLogPage((p) => Math.min(totalPages, p + 1))}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-stone bg-white hover:bg-canvas font-medium text-ink disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
          </section>
          </div>


        {/* Dedicated Executive Print / PDF Report Template */}
        <section className="hidden print:block space-y-6 text-slate-900">
          <div className="border-b-2 border-slate-900 pb-4 flex items-end justify-between">
            <div>
              <p className="text-xs uppercase tracking-widest text-slate-500">
                VaultGuard Digital Forensics
              </p>
              <h1 className="text-2xl font-bold text-slate-900 mt-1">
                Incident Forensics Report
              </h1>
            </div>
            <div className="text-right text-xs text-slate-600">
              <p>Source: {subtitle || 'Uploaded Server Log'}</p>
              <p>Generated: {new Date().toLocaleString()}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 border border-slate-300 rounded-lg p-4 bg-slate-50">
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-500">Threat Score</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {analysis.threatScore}% ({analysis.riskLabel})
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-500">Events Analyzed</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{visibleRows.length}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-500">Flagged Source IPs</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {analysis.suspiciousIPs.length}
              </p>
            </div>
          </div>

          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 mb-2">
              1. Affected Systems (Vault Map)
            </h2>
            <table className="w-full text-left border-collapse text-xs border border-slate-300">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300">
                  <th className="py-2 px-3 font-semibold">System</th>
                  <th className="py-2 px-3 font-semibold">Status</th>
                  <th className="py-2 px-3 font-semibold">Severity</th>
                </tr>
              </thead>
              <tbody>
                {analysis.vaultMap.map((node) => (
                  <tr key={node.id} className="border-b border-slate-200">
                    <td className="py-2 px-3 font-medium">{node.name}</td>
                    <td className="py-2 px-3">{node.statusText}</td>
                    <td className="py-2 px-3 uppercase">{node.severity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 mb-2">
              2. Flagged Intruder IPs &amp; Firewall Recommendations
            </h2>
            <table className="w-full text-left border-collapse text-xs border border-slate-300">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300">
                  <th className="py-2 px-3 font-semibold">IP Address</th>
                  <th className="py-2 px-3 font-semibold">Risk Score</th>
                  <th className="py-2 px-3 font-semibold">Failed Logins</th>
                  <th className="py-2 px-3 font-semibold">Recommended Action</th>
                </tr>
              </thead>
              <tbody>
                {analysis.suspiciousIPs.map((entry) => (
                  <tr key={entry.ip} className="border-b border-slate-200">
                    <td className="py-2 px-3 font-mono font-semibold">{entry.ip}</td>
                    <td className="py-2 px-3">{entry.riskScore ?? 'High'}/100</td>
                    <td className="py-2 px-3">{entry.failedLogins ?? 0}</td>
                    <td className="py-2 px-3">Block IP in firewall / WAF</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 mb-2">
              3. Attack Timeline
            </h2>
            <table className="w-full text-left border-collapse text-xs border border-slate-300">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300">
                  <th className="py-2 px-3 font-semibold w-20">Time</th>
                  <th className="py-2 px-3 font-semibold">Event</th>
                  <th className="py-2 px-3 font-semibold w-36">Stage / Classification</th>
                </tr>
              </thead>
              <tbody>
                {filteredTimeline.slice(0, 40).map((ev) => (
                  <tr key={ev.id} className="border-b border-slate-200">
                    <td className="py-1.5 px-3 font-mono">{ev.time}</td>
                    <td className="py-1.5 px-3">{ev.description}</td>
                    <td className="py-1.5 px-3">{ev.category}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-[11px] text-slate-500 border-t border-slate-300 pt-3">
            Generated locally by VaultGuard. No raw server logs were transmitted externally.
          </p>
        </section>

        <footer className="mt-auto pt-8 pb-2 border-t border-warmborder flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted no-print">
          <span>VaultGuard Digital Forensics</span>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                requestLeaveDashboard('/');
              }}
              className="hover:text-ink"
            >
              Home
            </a>
            <a
              href="/legal/privacy"
              onClick={(e) => {
                e.preventDefault();
                requestLeaveDashboard('/legal/privacy');
              }}
              className="hover:text-ink"
            >
              Privacy Policy
            </a>
            <a
              href="/legal/terms"
              onClick={(e) => {
                e.preventDefault();
                requestLeaveDashboard('/legal/terms');
              }}
              className="hover:text-ink"
            >
              Terms of Service
            </a>
            <a
              href="/legal/data-security"
              onClick={(e) => {
                e.preventDefault();
                requestLeaveDashboard('/legal/data-security');
              }}
              className="hover:text-ink"
            >
              Security &amp; Trust
            </a>
          </div>
        </footer>
      </main>

      {pendingLeaveRoute && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="leave-report-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs px-4 no-print"
          onClick={() => setPendingLeaveRoute(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-warmborder bg-white p-6 shadow-modal space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1.5">
              <h2 id="leave-report-title" className="text-base font-semibold text-ink">
                Leave current log analysis?
              </h2>
              <p className="text-sm text-muted leading-relaxed">
                Your uploaded log analysis is kept only for this session and will be cleared if you
                leave this page. Export JSON, CSV, or PDF first if you want to save a copy.
              </p>
            </div>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setPendingLeaveRoute(null)}
                className="min-h-[40px] px-4 py-2 rounded-lg border border-stone bg-white hover:bg-canvas text-xs sm:text-sm font-medium text-ink transition-colors"
              >
                Stay on Report
              </button>
              <button
                type="button"
                onClick={confirmLeaveDashboard}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-sienna text-white hover:bg-sienna-hover text-xs sm:text-sm font-medium transition-colors"
              >
                Leave &amp; Clear Logs
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
