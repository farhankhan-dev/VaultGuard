import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Square,
  Play,
  KeyRound,
  Copy,
  Check,
  Zap,
  LogOut,
  Plus,
  Trash2,
  Send,
  AlertCircle,
  UploadCloud,
  ShieldAlert,
  ShieldCheck,
  Activity,
} from 'lucide-react';
import ThreatScoreCard from './ThreatScoreCard';
import BrandLogo from './BrandLogo';
import VaultMapCard from './VaultMapCard';
import AttackTimeline from './AttackTimeline';
import SuspiciousIPCard from './SuspiciousIPCard';
import { analyzeLogs, formatBytesHuman } from '../utils/threatDetector';
import { normalizeLogRow, formatDisplayTime } from '../utils/logParser';
import {
  REST_BASE_URL,
  buildLiveWebSocketUrl,
  createApiKey,
  deleteApiKey,
  ingestLogs,
  listApiKeys,
  toIngestEvents,
} from '../utils/apiClient';

const ROOM_LABELS = {
  auth_gateway: 'Auth Gateway',
  login_page: 'Login page',
  admin_account: 'Admin account',
  web_server: 'Web server',
  data_storage: 'Data storage',
  vault_room_1: 'Vault 1 (Users DB)',
  vault_room_2: 'Vault 2 (Payments)',
  vault_room_3: 'Vault 3 (Core Keys)',
  vault_room_4: 'Vault 4 (Audit Logs)',
  vault_room_5: 'Vault 5 (Backups)',
};

const ALLOWED_FIELDS = [
  { field: 'timestamp', type: 'ISO-8601', note: 'Event UTC time' },
  { field: 'ip', type: 'string', note: 'Source IPv4/IPv6' },
  { field: 'user', type: 'string', note: 'Username (auto-masked)' },
  { field: 'action', type: 'enum', note: 'login | port_scan | file_access | db_query | export' },
  { field: 'status', type: 'enum', note: 'success | failed' },
  { field: 'resource', type: 'string', note: 'auth_gateway | vault_room_1..5' },
  { field: 'session_id', type: 'string', note: 'Session identifier' },
  { field: 'bytes_out', type: 'integer?', note: 'Optional outbound bytes' },
];

function mapBackendRoomsToNodes(roomsMap) {
  if (!roomsMap || typeof roomsMap !== 'object') return null;
  const entries = Object.entries(roomsMap);
  if (entries.length === 0) return null;

  return entries.map(([key, rawStatus]) => {
    const status = String(rawStatus || 'safe').toLowerCase();
    let severity = 'safe';
    let statusText = 'Safe';
    if (status === 'compromised') {
      severity = 'red';
      statusText = 'Compromised';
    } else if (status === 'suspicious') {
      severity = 'amber';
      statusText = 'Suspicious';
    }
    return {
      id: key,
      name: ROOM_LABELS[key] || key.replace(/_/g, ' '),
      statusText,
      severity,
    };
  });
}

function getRiskMeta(score) {
  if (score >= 75) return { riskLabel: 'Critical risk', riskSeverity: 'red' };
  if (score >= 40) return { riskLabel: 'High risk', riskSeverity: 'red' };
  if (score >= 15) return { riskLabel: 'Elevated risk', riskSeverity: 'amber' };
  return { riskLabel: 'Low risk', riskSeverity: 'safe' };
}

function maskKeyPrefix(keyItem) {
  if (keyItem?.prefix) return `${keyItem.prefix}••••••••`;
  if (keyItem?.key_prefix) return `${keyItem.key_prefix}••••••••`;
  return `vg_key_${String(keyItem?.id || '').slice(0, 4)}••••••••`;
}

export default function LiveStreamDashboard({
  sourceRows = [],
  fileName = '',
  hasUploadedFile = false,
  user,
  thresholds,
  onBackToDashboard,
  onSignOut,
  onNavigate,
}) {
  const token = user?.accessToken || '';

  // Workspace view tab: 'monitor' | 'setup'
  const [activeView, setActiveView] = useState('monitor');

  // WebSocket & live telemetry state (OFF by default)
  const [isStreaming, setIsStreaming] = useState(false);
  const [wsState, setWsState] = useState('closed'); // 'connecting' | 'open' | 'closed' | 'error'
  const [wsError, setWsError] = useState('');
  const [liveEvents, setLiveEvents] = useState([]);
  const [liveAlerts, setLiveAlerts] = useState([]);
  const [backendRooms, setBackendRooms] = useState(null);
  const [backendScore, setBackendScore] = useState(null);

  // API Key & Integration state
  const [apiKeys, setApiKeys] = useState([]);
  const [keysLoading, setKeysLoading] = useState(false);
  const [keyLabel, setKeyLabel] = useState('Production Forwarder');
  const [attestOwner, setAttestOwner] = useState(false);
  const [attestNoSecrets, setAttestNoSecrets] = useState(false);

  const [newlyCreatedKey, setNewlyCreatedKey] = useState(null); // { id, label, api_key }
  const [savedKeyConfirmed, setSavedKeyConfirmed] = useState(false);
  const [activeApiKey, setActiveApiKey] = useState('');
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const [snippetTab, setSnippetTab] = useState('curl'); // 'curl' | 'node' | 'python' | 'fluentbit'
  const [revokeTarget, setRevokeTarget] = useState(null);

  const [apiError, setApiError] = useState('');
  const [ingestNotice, setIngestNotice] = useState('');
  const [isSendingIngest, setIsSendingIngest] = useState(false);

  const wsRef = useRef(null);
  const revokeDialogRef = useRef(null);

  const loadKeys = useCallback(async () => {
    if (!token) return;
    setKeysLoading(true);
    try {
      const list = await listApiKeys(token);
      setApiKeys(Array.isArray(list) ? list : []);
    } catch (err) {
      if (err?.status === 401) {
        onSignOut();
        return;
      }
      setApiError(err instanceof Error ? err.message : 'Unable to fetch API keys.');
    } finally {
      setKeysLoading(false);
    }
  }, [token, onSignOut]);

  useEffect(() => {
    loadKeys();
  }, [loadKeys]);

  // Manage revoke confirmation native <dialog>
  useEffect(() => {
    const dialog = revokeDialogRef.current;
    if (!dialog) return;
    if (revokeTarget) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [revokeTarget]);

  // Connect WebSocket to /ws/live?token=<jwt>
  useEffect(() => {
    if (!token || !isStreaming) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      if (!isStreaming) setWsState('closed');
      return undefined;
    }

    setWsState('connecting');
    setWsError('');

    const ws = new WebSocket(buildLiveWebSocketUrl(token));
    wsRef.current = ws;

    ws.onopen = () => {
      setWsState('open');
      setWsError('');
    };

    ws.onmessage = (msgEvent) => {
      try {
        const payload = JSON.parse(msgEvent.data);
        if (!payload || typeof payload !== 'object') return;

        if (payload.type === 'live_update' || Array.isArray(payload.events) || payload.rooms) {
          if (Array.isArray(payload.events) && payload.events.length > 0) {
            const normalizedIncoming = payload.events
              .map((ev, idx) => normalizeLogRow(ev, Date.now() + idx))
              .filter(Boolean);
            setLiveEvents((prev) => [...prev, ...normalizedIncoming].slice(-500));
          } else if (payload.event) {
            const single = normalizeLogRow(payload.event, Date.now());
            if (single) setLiveEvents((prev) => [...prev, single].slice(-500));
          }

          if (Array.isArray(payload.alerts) && payload.alerts.length > 0) {
            setLiveAlerts((prev) => [...prev, ...payload.alerts].slice(-100));
          } else if (payload.alert) {
            setLiveAlerts((prev) => [...prev, payload.alert].slice(-100));
          }

          if (payload.rooms && typeof payload.rooms === 'object') {
            setBackendRooms(payload.rooms);
          }

          if (typeof payload.threat_score === 'number' && Number.isFinite(payload.threat_score)) {
            setBackendScore(Math.max(0, Math.min(100, Math.round(payload.threat_score))));
          }
        }
      } catch {
        // Ignore malformed WebSocket frames
      }
    };

    ws.onerror = () => {
      setWsState('error');
      setWsError('WebSocket connection encountered an error.');
    };

    ws.onclose = (closeEvent) => {
      wsRef.current = null;
      if (closeEvent.code === 1008 || closeEvent.code === 4001) {
        setWsState('error');
        setWsError('Session expired or unauthorized. Please sign in again.');
      } else {
        setWsState((prev) => (prev === 'error' ? 'error' : 'closed'));
      }
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [token, isStreaming]);

  const localAnalysis = useMemo(() => {
    return analyzeLogs(liveEvents, thresholds);
  }, [liveEvents, thresholds]);

  const displayScore = backendScore !== null ? backendScore : localAnalysis.threatScore;
  const displayRiskMeta = getRiskMeta(displayScore);
  const displayVaultMap = useMemo(() => {
    return mapBackendRoomsToNodes(backendRooms) || localAnalysis.vaultMap;
  }, [backendRooms, localAnalysis.vaultMap]);

  const displayTimeline = useMemo(() => {
    if (liveAlerts.length === 0) return localAnalysis.timeline;
    const alertTimeline = liveAlerts.map((alert, idx) => {
      if (typeof alert === 'string') {
        return {
          id: `ws_alert_${idx}`,
          time: formatDisplayTime(null, Date.now()),
          description: alert,
          category: 'Live alert',
          severity: 'red',
        };
      }
      const typeStr = String(alert.type || alert.stage || alert.category || 'Live alert');
      const sev =
        typeStr.toLowerCase().includes('recon') || typeStr.toLowerCase().includes('scan')
          ? 'amber'
          : 'red';
      return {
        id: alert.id || `ws_alert_${idx}_${alert.timestamp || ''}`,
        time: formatDisplayTime(alert.timestamp, Date.parse(alert.timestamp || '') || Date.now()),
        description: String(alert.message || alert.description || alert.detail || typeStr),
        category: typeStr,
        severity: sev,
      };
    });
    return [...localAnalysis.timeline, ...alertTimeline].slice(-12);
  }, [liveAlerts, localAnalysis.timeline]);

  const LIVE_ROWS_PER_PAGE = 25;
  const [livePage, setLivePage] = useState(1);

  const orderedFeed = useMemo(() => {
    return [...localAnalysis.enrichedRows].reverse();
  }, [localAnalysis.enrichedRows]);

  const liveTotalPages = Math.max(1, Math.ceil(orderedFeed.length / LIVE_ROWS_PER_PAGE));
  const safeLivePage = Math.min(livePage, liveTotalPages);
  const liveStartIdx = (safeLivePage - 1) * LIVE_ROWS_PER_PAGE;
  const recentFeed = useMemo(() => {
    return orderedFeed.slice(liveStartIdx, liveStartIdx + LIVE_ROWS_PER_PAGE);
  }, [orderedFeed, liveStartIdx]);

  const canGenerateKey = Boolean(keyLabel.trim()) && attestOwner && attestNoSecrets;

  const handleCreateKey = async (event) => {
    event.preventDefault();
    if (!canGenerateKey) return;
    setApiError('');
    try {
      const created = await createApiKey(token, keyLabel.trim(), {
        acceptedTermsAt: new Date().toISOString(),
        attestationAccepted: true,
      });
      setNewlyCreatedKey(created);
      setSavedKeyConfirmed(false);
      if (created?.api_key) {
        setActiveApiKey(created.api_key);
      }
      setKeyLabel('');
      setAttestOwner(false);
      setAttestNoSecrets(false);
      await loadKeys();
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to create API key.');
    }
  };

  const confirmDeleteKey = async () => {
    if (!revokeTarget) return;
    const targetId = revokeTarget.id;
    setRevokeTarget(null);
    setApiError('');
    try {
      await deleteApiKey(token, targetId);
      setApiKeys((prev) => prev.filter((k) => k.id !== targetId));
      if (newlyCreatedKey?.id === targetId) {
        setNewlyCreatedKey(null);
      }
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to revoke API key.');
    }
  };

  const handleCopyKey = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 1800);
    } catch {
      setCopiedKey(false);
    }
  };

  const handleCopySnippet = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedSnippet(true);
      setTimeout(() => setCopiedSnippet(false), 1800);
    } catch {
      setCopiedSnippet(false);
    }
  };

  const sendEventsToIngest = async (events, label) => {
    const keyToUse = activeApiKey.trim();
    if (!keyToUse) {
      setActiveView('setup');
      setApiError('Generate or paste an API key below before testing POST /ingest.');
      return;
    }

    setApiError('');
    setIngestNotice('');
    setIsSendingIngest(true);
    try {
      // Ensure WebSocket listener is active so ingested events appear live
      if (!isStreaming) {
        setIsStreaming(true);
      }
      await ingestLogs(keyToUse, events);
      setIngestNotice(`Sent ${events.length} events (${label}) to /ingest.`);
      setActiveView('monitor');
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to ingest log events.');
    } finally {
      setIsSendingIngest(false);
    }
  };

  const handleSendTestAttack = () => {
    const now = Date.now();
    const attackBatch = [
      {
        timestamp: new Date(now).toISOString(),
        ip: '185.22.10.4',
        user: 'anonymous',
        action: 'port_scan',
        status: 'suspicious',
        resource: 'auth_gateway',
        session_id: 'sess_live_atk_1',
      },
      ...Array.from({ length: 11 }, (_, idx) => ({
        timestamp: new Date(now + (idx + 1) * 1000).toISOString(),
        ip: '185.22.10.4',
        user: 'admin',
        action: 'login',
        status: 'failed',
        resource: 'auth_gateway',
        session_id: 'sess_live_atk_2',
      })),
      {
        timestamp: new Date(now + 13000).toISOString(),
        ip: '185.22.10.4',
        user: 'admin',
        action: 'login',
        status: 'success',
        resource: 'auth_gateway',
        session_id: 'sess_live_atk_2',
      },
      {
        timestamp: new Date(now + 15000).toISOString(),
        ip: '185.22.10.4',
        user: 'admin',
        action: 'db_query',
        status: 'success',
        resource: 'vault_room_3',
        session_id: 'sess_live_atk_2',
        bytes_out: 450000,
      },
      {
        timestamp: new Date(now + 17000).toISOString(),
        ip: '185.22.10.4',
        user: 'admin',
        action: 'export',
        status: 'success',
        resource: 'vault_room_5',
        session_id: 'sess_live_atk_2',
        bytes_out: 2400000,
      },
    ];
    sendEventsToIngest(attackBatch, 'Test Live Attack');
  };

  const handleIngestUploadedFile = () => {
    if (!sourceRows || sourceRows.length === 0) return;
    const batch = toIngestEvents(sourceRows.slice(0, 500));
    sendEventsToIngest(batch, fileName || 'uploaded file');
  };

  const keyPlaceholder = activeApiKey || '<YOUR_API_KEY>';
  const snippets = {
    curl: `curl -X POST ${REST_BASE_URL}/ingest \\
  -H "Content-Type: application/json" \\
  -H "X-API-Key: ${keyPlaceholder}" \\
  -d '[{"timestamp":"${new Date().toISOString()}","ip":"185.22.10.4","user":"admin","action":"login","status":"failed","resource":"auth_gateway","session_id":"sess_9812"}]'`,
    node: `await fetch('${REST_BASE_URL}/ingest', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-API-Key': process.env.VAULTGUARD_API_KEY,
  },
  body: JSON.stringify([{
    timestamp: new Date().toISOString(),
    ip: '185.22.10.4',
    user: 'admin',
    action: 'login',
    status: 'failed',
    resource: 'auth_gateway',
    session_id: 'sess_9812',
  }]),
});`,
    python: `import os, requests

requests.post(
    "${REST_BASE_URL}/ingest",
    headers={"X-API-Key": os.environ["VAULTGUARD_API_KEY"]},
    json=[{
        "timestamp": "2026-12-18T02:14:03Z",
        "ip": "185.22.10.4",
        "user": "admin",
        "action": "login",
        "status": "failed",
        "resource": "auth_gateway",
        "session_id": "sess_9812",
    }],
    timeout=5,
)`,
    fluentbit: `[OUTPUT]
    Name          http
    Match         security.*
    Host          vaultguard-backend-u2w2.onrender.com
    Port          443
    URI           /ingest
    Format        json
    tls           On
    Header        X-API-Key ${keyPlaceholder}`,
  };

  return (
    <div className="min-h-screen vg-dashboard-bg text-ink flex flex-col">
      {/* Sticky responsive top navigation bar */}
      <header className="sticky top-0 z-30 border-b border-warmborder bg-white/90 backdrop-blur-md">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          {/* Left: Brand + Status */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onBackToDashboard();
              }}
              className="font-brand text-lg sm:text-xl tracking-tight text-ink inline-flex items-center gap-2"
            >
              <BrandLogo className="w-6 h-6" />
              <span>VaultGuard</span>
            </a>
            <span
              role="status"
              aria-live="polite"
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                wsState === 'open'
                  ? 'bg-red-50 text-threat-red border-threat-red/30'
                  : wsState === 'connecting'
                    ? 'bg-amber-50 text-threat-amber border-threat-amber/30'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  wsState === 'open'
                    ? 'bg-threat-red animate-ping'
                    : wsState === 'connecting'
                      ? 'bg-threat-amber animate-pulse'
                      : 'bg-slate-400'
                }`}
                aria-hidden="true"
              />
              <span>
                {wsState === 'open'
                  ? 'LIVE'
                  : wsState === 'connecting'
                    ? 'CONNECTING'
                    : 'OFFLINE'}
              </span>
            </span>
          </div>

          {/* Center: Workspace Tabs */}
          <div
            role="tablist"
            aria-label="Live monitoring sections"
            className="order-3 lg:order-2 w-full lg:w-auto inline-flex rounded-lg bg-slate-100/90 p-1 border border-slate-200/80"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'monitor'}
              onClick={() => setActiveView('monitor')}
              className={`flex-1 lg:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                activeView === 'monitor'
                  ? 'bg-white text-slate-900 shadow-sm border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Activity className="w-3.5 h-3.5 text-sienna" aria-hidden="true" />
              <span>Live Monitor</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'setup'}
              onClick={() => setActiveView('setup')}
              className={`flex-1 lg:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                activeView === 'setup'
                  ? 'bg-white text-slate-900 shadow-sm border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5 text-sienna" aria-hidden="true" />
              <span>API Keys &amp; Setup</span>
              {apiKeys.length > 0 && (
                <span className="ml-0.5 px-1.5 rounded-full bg-blue-50 text-blue-600 text-[10px] font-semibold">
                  {apiKeys.length}
                </span>
              )}
            </button>
          </div>

          {/* Right: Live Controls + Sign Out */}
          <div className="order-2 lg:order-3 w-full sm:w-auto flex flex-wrap items-center justify-between sm:justify-end gap-2">
            {isStreaming ? (
              <button
                type="button"
                onClick={() => setIsStreaming(false)}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-threat-red text-threat-red bg-white hover:bg-red-50 text-xs font-medium transition-colors"
              >
                <Square className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsStreaming(true)}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-sienna text-white hover:bg-sienna-hover text-xs font-medium transition-colors shadow-sm"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Start monitoring</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSendTestAttack}
              disabled={isSendingIngest}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors disabled:opacity-60"
            >
              <Zap className="w-3.5 h-3.5 text-threat-amber" aria-hidden="true" />
              <span>{isSendingIngest ? 'Sending…' : 'Test Attack'}</span>
            </button>

            {hasUploadedFile && sourceRows.length > 0 && (
              <button
                type="button"
                onClick={handleIngestUploadedFile}
                disabled={isSendingIngest}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors disabled:opacity-60"
              >
                <UploadCloud className="w-3.5 h-3.5 text-sienna" aria-hidden="true" />
                <span>Send {fileName}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onSignOut}
              title={user?.email ? `Signed in as ${user.email}` : 'Sign out'}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 min-w-0 w-full max-w-[1280px] mx-auto px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8 flex flex-col">
        {(wsError || apiError) && (
          <div
            role="alert"
            className="mb-5 flex items-center gap-2.5 rounded-lg border border-threat-red/40 bg-red-50 px-4 py-2.5 text-xs sm:text-sm text-threat-red"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{wsError || apiError}</span>
          </div>
        )}

        {ingestNotice && (
          <div
            role="status"
            className="mb-5 flex items-center gap-2.5 rounded-lg border border-threat-safe/40 bg-emerald-50 px-4 py-2.5 text-xs sm:text-sm text-threat-safe"
          >
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{ingestNotice}</span>
          </div>
        )}

        {activeView === 'setup' ? (
          <section
            aria-label="Compliant API key generation and live ingestion setup"
            className="vg-card space-y-6"
          >
            <div className="space-y-4">
              <div>
                <h1 className="text-lg font-semibold text-ink">API Keys &amp; Server Setup</h1>
                <p className="text-xs sm:text-sm text-muted mt-1">
                  Complete both security attestations below before generating a forwarder API key.
                </p>
              </div>

              <form onSubmit={handleCreateKey} className="space-y-3.5 rounded-xl border border-warmborder bg-canvas/60 p-4 sm:p-5">
                <div className="space-y-2.5">
                  <label className="flex items-start gap-2.5 text-xs sm:text-sm text-ink cursor-pointer">
                    <input
                      type="checkbox"
                      checked={attestOwner}
                      onChange={(e) => setAttestOwner(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-stone text-sienna focus:ring-sienna shrink-0"
                    />
                    <span>
                      I confirm I own or have written authorization to stream logs from the target server(s).
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 text-xs sm:text-sm text-ink cursor-pointer">
                    <input
                      type="checkbox"
                      checked={attestNoSecrets}
                      onChange={(e) => setAttestNoSecrets(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-stone text-sienna focus:ring-sienna shrink-0"
                    />
                    <span>
                      I confirm my log forwarder will NOT send plaintext passwords, tokens, or payment secrets—only whitelisted security event fields.
                    </span>
                  </label>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <input
                    type="text"
                    value={keyLabel}
                    onChange={(e) => setKeyLabel(e.target.value)}
                    placeholder="Key label (e.g. Prod Gateway)"
                    aria-label="API key label"
                    className="flex-1 px-3 py-2 rounded-lg border border-stone bg-white text-sm text-ink focus:outline-none focus:border-sienna"
                  />
                  <button
                    type="submit"
                    disabled={!canGenerateKey}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-lg bg-sienna text-white hover:bg-sienna-hover text-sm font-medium transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Generate API Key</span>
                  </button>
                </div>
              </form>
            </div>

            {newlyCreatedKey?.api_key && (
              <div
                role="region"
                aria-label="One-time API key reveal"
                className="rounded-xl border-2 border-sienna bg-sienna-light/60 p-4 space-y-3"
              >
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-sienna shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-semibold text-sienna uppercase tracking-wider">
                      New API Key Created ({newlyCreatedKey.label})
                    </p>
                    <p className="text-xs text-ink mt-1 leading-relaxed">
                      Copy and store this key securely now. For your security, VaultGuard only stores a
                      SHA-256 hash and cannot show this key again.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white rounded-lg border border-sienna/30 p-3">
                  <code className="font-mono text-xs sm:text-sm text-ink break-all">
                    {newlyCreatedKey.api_key}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopyKey(newlyCreatedKey.api_key)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-sienna text-white hover:bg-sienna-hover text-xs font-medium shrink-0"
                  >
                    {copiedKey ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey ? 'Copied' : 'Copy Key'}</span>
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <label className="flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
                    <input
                      type="checkbox"
                      checked={savedKeyConfirmed}
                      onChange={(e) => setSavedKeyConfirmed(e.target.checked)}
                      className="h-4 w-4 rounded border-stone text-sienna focus:ring-sienna"
                    />
                    <span>I have saved this key</span>
                  </label>
                  <button
                    type="button"
                    disabled={!savedKeyConfirmed}
                    onClick={() => {
                      setNewlyCreatedKey(null);
                      setSavedKeyConfirmed(false);
                    }}
                    className="px-3.5 py-1.5 rounded-lg border border-stone bg-white text-xs font-medium text-ink hover:bg-canvas disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    Close reveal
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-4 border-t border-warmborder">
              <div className="space-y-3 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Integration Snippet
                  </h2>
                  <div className="flex flex-wrap items-center gap-1">
                    {[
                      { id: 'curl', label: 'cURL' },
                      { id: 'node', label: 'Node' },
                      { id: 'python', label: 'Python' },
                      { id: 'fluentbit', label: 'Fluent Bit' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setSnippetTab(tab.id)}
                        className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                          snippetTab === tab.id
                            ? 'bg-sienna text-white'
                            : 'bg-canvas text-muted hover:text-ink'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative">
                  <pre className="p-3.5 rounded-lg bg-sidebar text-[#E8E6E1] font-mono text-[11px] overflow-x-auto leading-relaxed">
                    {snippets[snippetTab]}
                  </pre>
                  <button
                    type="button"
                    onClick={() => handleCopySnippet(snippets[snippetTab])}
                    className="absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-[11px] text-white"
                  >
                    {copiedSnippet ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedSnippet ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="active-x-api-key"
                    type="text"
                    value={activeApiKey}
                    onChange={(e) => setActiveApiKey(e.target.value)}
                    placeholder="Paste X-API-Key to test POST /ingest"
                    aria-label="Active X-API-Key"
                    className="flex-1 min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-xs text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                  <button
                    type="button"
                    disabled={isSendingIngest}
                    onClick={handleSendTestAttack}
                    className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 text-xs font-medium shrink-0 disabled:opacity-60 transition-colors shadow-sm"
                  >
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isSendingIngest ? 'Sending…' : 'Test /ingest'}</span>
                  </button>
                </div>
              </div>

              <div className="space-y-3 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Allowed Fields Only
                  </h2>
                  <span className="text-[11px] text-threat-red font-semibold flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Never send passwords or auth tokens</span>
                  </span>
                </div>

                <div className="overflow-x-auto border border-warmborder rounded-lg">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-canvas border-b border-warmborder text-muted">
                        <th className="px-3 py-1.5 font-medium">Field</th>
                        <th className="px-3 py-1.5 font-medium">Type</th>
                        <th className="px-3 py-1.5 font-medium">Purpose</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-warmborder">
                      {ALLOWED_FIELDS.map((item) => (
                        <tr key={item.field}>
                          <td className="px-3 py-1.5 font-mono text-ink whitespace-nowrap">{item.field}</td>
                          <td className="px-3 py-1.5 font-mono text-muted whitespace-nowrap">{item.type}</td>
                          <td className="px-3 py-1.5 text-muted">{item.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-warmborder">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2.5">
                Active API Keys ({apiKeys.length})
              </h2>
              {keysLoading ? (
                <p className="text-xs text-muted">Loading API keys…</p>
              ) : apiKeys.length === 0 ? (
                <p className="text-xs text-muted">No active API keys yet.</p>
              ) : (
                <ul className="divide-y divide-warmborder border border-warmborder rounded-lg">
                  {apiKeys.map((k) => (
                    <li
                      key={k.id}
                      className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-medium text-ink">{k.label}</span>
                        <code className="font-mono text-[11px] px-2 py-0.5 rounded bg-canvas border border-warmborder text-muted">
                          {maskKeyPrefix(k)}
                        </code>
                        {k.created_at && (
                          <span className="text-muted">
                            Created {new Date(k.created_at).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setRevokeTarget(k)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-threat-red/30 text-threat-red hover:bg-red-50 font-medium"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Revoke Key</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        ) : (
          <>
            {/* Compact Live Telemetry Summary Strip */}
            <div className="mb-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl border border-warmborder bg-white px-4 py-3">
                <p className="text-[11px] uppercase tracking-wider text-muted">Stream Status</p>
                <p className="mt-1 text-sm font-semibold text-ink">
                  {wsState === 'open' ? 'Connected (Live)' : wsState === 'connecting' ? 'Connecting…' : 'Paused'}
                </p>
              </div>
              <div className="rounded-xl border border-warmborder bg-white px-4 py-3">
                <p className="text-[11px] uppercase tracking-wider text-muted">Events Received</p>
                <p className="mt-1 text-sm font-semibold text-ink tabular-nums">{liveEvents.length}</p>
              </div>
              <div className="rounded-xl border border-warmborder bg-white px-4 py-3">
                <p className="text-[11px] uppercase tracking-wider text-muted">Live Alerts</p>
                <p className="mt-1 text-sm font-semibold text-threat-red tabular-nums">{liveAlerts.length}</p>
              </div>
              <div className="rounded-xl border border-warmborder bg-white px-4 py-3">
                <p className="text-[11px] uppercase tracking-wider text-muted">Active API Keys</p>
                <p className="mt-1 text-sm font-semibold text-ink tabular-nums">{apiKeys.length}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[2fr_3fr] vg-grid-gap mb-5 sm:mb-6 items-stretch">
              <div className="flex">
                <div className="w-full flex flex-col">
                  <ThreatScoreCard
                    score={displayScore}
                    riskLabel={displayRiskMeta.riskLabel}
                    riskSeverity={displayRiskMeta.riskSeverity}
                    breakdownText={
                      liveEvents.length > 0
                        ? localAnalysis.breakdownText
                        : 'Click Start live monitoring or send events to /ingest'
                    }
                  />
                </div>
              </div>
              <div className="flex">
                <div className="w-full flex flex-col">
                  <VaultMapCard nodes={displayVaultMap} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[13fr_7fr] vg-grid-gap mb-5 sm:mb-6 items-stretch">
              <div className="flex">
                <div className="w-full flex flex-col">
                  <AttackTimeline events={displayTimeline} />
                </div>
              </div>
              <div className="flex">
                <div className="w-full flex flex-col">
                  <SuspiciousIPCard
                    suspiciousIPs={localAnalysis.suspiciousIPs}
                    primaryIP={localAnalysis.primarySuspiciousIP}
                  />
                </div>
              </div>
            </div>

            <section aria-labelledby="live-feed-heading" className="vg-card">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 id="live-feed-heading" className="text-[15px] font-semibold text-ink">
                  Incoming log stream
                </h2>
                <span className="text-xs text-muted tabular-nums">
                  {orderedFeed.length > 0
                    ? `Showing ${liveStartIdx + 1}–${Math.min(liveStartIdx + LIVE_ROWS_PER_PAGE, orderedFeed.length)} of ${orderedFeed.length}`
                    : 'Idle — monitoring is paused'}
                </span>
              </div>

              {orderedFeed.length === 0 ? (
                <p className="py-5 text-sm text-muted">
                  No live events received yet. Click <strong className="font-medium text-ink">Start monitoring</strong> above, or switch to{' '}
                  <button
                    type="button"
                    onClick={() => setActiveView('setup')}
                    className="text-sienna font-medium hover:underline"
                  >
                    API Keys &amp; Setup
                  </button>{' '}
                  to generate a key and forward events.
                </p>
              ) : (
                <>
                  <div className="overflow-x-auto border border-warmborder rounded-lg">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead className="bg-canvas border-b border-warmborder text-[11px] uppercase tracking-wider text-muted">
                        <tr>
                          <th className="py-2.5 px-3 font-medium">Time</th>
                          <th className="py-2.5 px-3 font-medium">Source IP</th>
                          <th className="py-2.5 px-3 font-medium">User</th>
                          <th className="py-2.5 px-3 font-medium">Action</th>
                          <th className="py-2.5 px-3 font-medium">Target</th>
                          <th className="py-2.5 px-3 font-medium">Status</th>
                          <th className="py-2.5 px-3 font-medium text-right">Bytes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-warmborder">
                        {recentFeed.map((row) => (
                          <tr key={row.id} className="hover:bg-canvas/70 transition-colors">
                            <td className="py-2.5 px-3 font-mono text-xs text-ink tabular-nums whitespace-nowrap">
                              {row.displayTime}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-xs text-ink tabular-nums whitespace-nowrap">
                              {row.ip}
                            </td>
                            <td className="py-2.5 px-3 text-ink whitespace-nowrap">{row.user}</td>
                            <td className="py-2.5 px-3 text-ink whitespace-nowrap">{row.action}</td>
                            <td className="py-2.5 px-3 text-muted whitespace-nowrap">{row.vaultNode || row.resource}</td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <span
                                className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                                  row.stage === 'breach' || row.stage === 'loot' || row.status === 'failed'
                                    ? 'bg-red-50 text-threat-red'
                                    : row.stage === 'recon' || row.status === 'suspicious'
                                      ? 'bg-amber-50 text-threat-amber'
                                      : 'bg-emerald-50 text-threat-safe'
                                }`}
                              >
                                {row.status}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono text-xs text-muted tabular-nums whitespace-nowrap">
                              {row.bytes_out > 0 ? formatBytesHuman(row.bytes_out) : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {liveTotalPages > 1 && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-muted tabular-nums">
                        Page {safeLivePage} of {liveTotalPages}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={safeLivePage <= 1}
                          onClick={() => setLivePage((p) => Math.max(1, p - 1))}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-stone bg-white hover:bg-canvas font-medium text-ink disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                        >
                          Previous
                        </button>
                        <button
                          type="button"
                          disabled={safeLivePage >= liveTotalPages}
                          onClick={() => setLivePage((p) => Math.min(liveTotalPages, p + 1))}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-stone bg-white hover:bg-canvas font-medium text-ink disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>
          </>
        )}

        {onNavigate && (
          <footer className="mt-auto pt-8 pb-2 border-t border-warmborder flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted">
            <span>VaultGuard Live Monitoring</span>
            <div className="flex flex-wrap items-center gap-4">
              <a
                href="/legal/privacy"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/legal/privacy');
                }}
                className="hover:text-ink"
              >
                Privacy Policy
              </a>
              <a
                href="/legal/terms"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/legal/terms');
                }}
                className="hover:text-ink"
              >
                Terms of Service
              </a>
              <a
                href="/legal/data-security"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/legal/data-security');
                }}
                className="hover:text-ink"
              >
                Security &amp; Trust
              </a>
            </div>
          </footer>
        )}
      </main>

      {/* Emergency Revoke Confirmation Modal */}
      <dialog
        ref={revokeDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          setRevokeTarget(null);
        }}
        onClick={(e) => {
          if (e.target === revokeDialogRef.current) setRevokeTarget(null);
        }}
        aria-labelledby="revoke-key-title"
        className="vg-dialog rounded-[12px] border border-warmborder bg-white p-6 text-ink shadow-modal w-[min(92vw,420px)] m-auto"
      >
        <h2 id="revoke-key-title" className="text-base font-semibold text-ink">
          Revoke API Key ({revokeTarget?.label})?
        </h2>
        <p className="mt-2 text-sm text-muted leading-relaxed">
          Revoking immediately blocks all <code className="font-mono text-xs text-ink">/ingest</code>{' '}
          requests using this key.
        </p>
        <div className="mt-5 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setRevokeTarget(null)}
            className="min-h-[40px] px-4 py-2 rounded-lg border border-stone text-sm font-medium text-ink hover:bg-canvas"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirmDeleteKey}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-threat-red text-white text-sm font-medium hover:bg-threat-red/90"
          >
            Revoke Key
          </button>
        </div>
      </dialog>
    </div>
  );
}
