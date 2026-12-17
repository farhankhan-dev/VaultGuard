import { useEffect, useMemo, useState } from 'react';
import Sidebar from './components/Sidebar';
import LandingPage from './components/LandingPage';
import Header from './components/Header';
import ThreatScoreCard from './components/ThreatScoreCard';
import VaultMapCard from './components/VaultMapCard';
import AttackTimeline from './components/AttackTimeline';
import SuspiciousIPCard from './components/SuspiciousIPCard';
import UploadModal from './components/UploadModal';
import LiveStreamAuth from './components/LiveStreamAuth';
import LiveStreamDashboard from './components/LiveStreamDashboard';
import AnalyticsView from './components/AnalyticsView';
import LogsView from './components/LogsView';
import ReportsView from './components/ReportsView';
import SettingsView from './components/SettingsView';
import { LegalPage } from './components/LegalPages';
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
  const [liveStreamSource, setLiveStreamSource] = useState(null); // { rows, fileName, isUpload }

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

  const analysis = useMemo(() => {
    return analyzeLogs(logRows, thresholds);
  }, [logRows, thresholds]);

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
        onBackToDashboard={() => navigateTo('/dashboard')}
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
          onFileSelected={handleFileSelected}
          onNavigate={navigateTo}
          uploadError={uploadError}
          onDismissError={() => setUploadError('')}
          isParsing={isParsing}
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
    <div className="min-h-screen bg-canvas text-ink flex flex-col lg:flex-row">
      <Sidebar activeTab={activeTab} onSelectTab={setActiveTab} />

      <main className="flex-1 min-w-0 w-full px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8 max-w-[1280px] mx-auto flex flex-col">
        <Header
          subtitle={isParsing ? `Analyzing file…` : subtitle}
          onTrySample={handleTrySample}
          onFileSelected={handleFileSelected}
          onNavigate={navigateTo}
          uploadError={uploadError}
          onDismissError={() => setUploadError('')}
        />

        {activeTab === 'dashboard' && (
          <div className="vg-section-stack">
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
          </div>
        )}

        {activeTab === 'analytics' && (
          <AnalyticsView
            analysis={analysis}
            blockedIPs={blockedIPs}
            onToggleBlockIP={handleToggleBlockIP}
          />
        )}

        {activeTab === 'logs' && (
          <LogsView
            rows={analysis.enrichedRows}
            onLoad500Sample={handleLoad500Sample}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsView
            analysis={analysis}
            sourceLabel={subtitle ? subtitle.replace(/^Showing\s+/i, '') : 'sample-log'}
            blockedIPs={blockedIPs}
            authUser={liveAuthUser}
            onSignOut={() => handleSetAuthUser(null)}
            onOpenAuth={() => navigateTo('/live-stream')}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            thresholds={thresholds}
            onUpdateThresholds={setThresholds}
            onResetThresholds={() => setThresholds(DEFAULT_THRESHOLDS)}
            onNavigate={navigateTo}
            onOpenLiveStream={() => {
              setLiveStreamSource({
                rows: logRows,
                fileName: subtitle ? subtitle.replace(/^Showing\s+/i, '') : 'sample-log',
                isUpload: false,
              });
              navigateTo('/live-stream');
            }}
          />
        )}

        <footer className="mt-auto pt-8 pb-2 border-t border-warmborder flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted no-print">
          <span>VaultGuard Digital Forensics</span>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => navigateTo('/')} className="hover:text-ink">
              Home
            </button>
            <button type="button" onClick={() => navigateTo('/legal/privacy')} className="hover:text-ink">
              Privacy Policy
            </button>
            <button type="button" onClick={() => navigateTo('/legal/terms')} className="hover:text-ink">
              Terms of Service
            </button>
            <button type="button" onClick={() => navigateTo('/legal/data-security')} className="hover:text-ink">
              Security & Trust
            </button>
          </div>
        </footer>
      </main>

      <UploadModal
        isOpen={Boolean(pendingUpload)}
        fileName={pendingUpload?.fileName}
        onConfirmYes={handleConfirmYesLiveStream}
        onConfirmNo={handleConfirmNoLiveStream}
        onClose={() => setPendingUpload(null)}
      />
    </div>
  );
}
