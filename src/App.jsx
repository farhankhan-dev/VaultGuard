import { useEffect, useMemo, useState } from 'react';
import Sidebar from './components/Sidebar';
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
import { validateLogFile } from './utils/logParser';
import { analyzeLogs } from './utils/threatDetector';
import { analyzeTextInWorker } from './utils/workerRunner';
import { getSampleLogRows, get500RowSampleLogs } from './utils/sampleLogs';

const DEFAULT_THRESHOLDS = {
  bruteForceThreshold: 10,
  reconPageThreshold: 15,
  exfilMbThreshold: 50,
  oddHourStart: 0,
  oddHourEnd: 5,
};

function getInitialRoute() {
  if (typeof window === 'undefined') return '/';
  return window.location.pathname === '/live-stream' ? '/live-stream' : '/';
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

  // /live-stream state
  const [liveAuthUser, setLiveAuthUser] = useState(null);
  const [liveStreamSource, setLiveStreamSource] = useState(null); // { rows, fileName }

  useEffect(() => {
    const onPopState = () => {
      setRoute(window.location.pathname === '/live-stream' ? '/live-stream' : '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTo = (targetPath) => {
    if (typeof window !== 'undefined' && window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(targetPath);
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
      setLiveStreamSource({ rows, fileName: current.fileName });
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

  // Dedicated full-screen /live-stream route
  if (route === '/live-stream') {
    const streamRows = liveStreamSource?.rows || logRows;
    const streamFileName = liveStreamSource?.fileName || 'sample-log.json';

    if (!liveAuthUser) {
      return (
        <LiveStreamAuth
          fileName={liveStreamSource?.fileName}
          onAuthenticated={(authInfo) => setLiveAuthUser(authInfo)}
          onBackToDashboard={() => navigateTo('/')}
        />
      );
    }

    return (
      <LiveStreamDashboard
        sourceRows={streamRows}
        fileName={streamFileName}
        user={liveAuthUser}
        thresholds={thresholds}
        blockedIPs={blockedIPs}
        onToggleBlockIP={handleToggleBlockIP}
        onBackToDashboard={() => navigateTo('/')}
        onSignOut={() => setLiveAuthUser(null)}
        onCompleteStaticSync={(rows, fileName) => {
          setLogRows(rows);
          setSubtitle(`Showing ${fileName}`);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col md:flex-row">
      <Sidebar activeTab={activeTab} onSelectTab={setActiveTab} />

      <main className="flex-1 min-w-0 px-5 py-7 sm:px-8 sm:py-8 lg:px-11 lg:py-9 max-w-[1320px]">
        <Header
          subtitle={isParsing ? `Analyzing file…` : subtitle}
          onTrySample={handleTrySample}
          onFileSelected={handleFileSelected}
          uploadError={uploadError}
          onDismissError={() => setUploadError('')}
        />

        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-[2fr_3fr] gap-6">
              <ThreatScoreCard
                score={analysis.threatScore}
                riskLabel={analysis.riskLabel}
                riskSeverity={analysis.riskSeverity}
                breakdownText={analysis.breakdownText}
              />
              <VaultMapCard
                nodes={analysis.vaultMap}
                selectedNode={selectedVaultNode}
                onSelectNode={setSelectedVaultNode}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-6">
              <AttackTimeline
                events={filteredTimeline}
                filterLabel={selectedVaultNode}
              />
              <SuspiciousIPCard
                suspiciousIPs={analysis.suspiciousIPs}
                primaryIP={analysis.primarySuspiciousIP}
                blockedIPs={blockedIPs}
                onToggleBlockIP={handleToggleBlockIP}
              />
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
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            thresholds={thresholds}
            onUpdateThresholds={setThresholds}
            onResetThresholds={() => setThresholds(DEFAULT_THRESHOLDS)}
            onOpenLiveStream={() => {
              setLiveStreamSource({
                rows: logRows,
                fileName: subtitle ? subtitle.replace(/^Showing\s+/i, '') : 'sample-log',
              });
              navigateTo('/live-stream');
            }}
          />
        )}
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
