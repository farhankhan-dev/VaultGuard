import { useCallback, useEffect, useState } from 'react';
import {
  FileJson,
  FileSpreadsheet,
  Printer,
  CloudUpload,
  Trash2,
  Eye,
  LogIn,
  AlertCircle,
  Check,
} from 'lucide-react';
import { exportForensicsJson, exportLogsCsv } from '../utils/exportReport';
import {
  deleteInvestigation,
  getInvestigation,
  listInvestigations,
  saveInvestigation,
} from '../utils/apiClient';

export default function ReportsView({
  analysis,
  sourceLabel,
  blockedIPs = [],
  authUser,
  onSignOut,
  onOpenAuth,
}) {
  const token = authUser?.accessToken || '';

  const [reportTitle, setReportTitle] = useState(`Investigation — ${sourceLabel}`);
  const [cloudList, setCloudList] = useState([]);
  const [loadingList, setLoadingList] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [cloudError, setCloudError] = useState('');
  const [cloudSuccess, setCloudSuccess] = useState('');

  useEffect(() => {
    setReportTitle(`Investigation — ${sourceLabel}`);
  }, [sourceLabel]);

  const fetchInvestigations = useCallback(async () => {
    if (!token) return;
    setLoadingList(true);
    setCloudError('');
    try {
      const items = await listInvestigations(token);
      setCloudList(Array.isArray(items) ? items : []);
    } catch (err) {
      if (err?.status === 401 && onSignOut) {
        onSignOut();
        return;
      }
      setCloudError(err instanceof Error ? err.message : 'Unable to load cloud investigations.');
    } finally {
      setLoadingList(false);
    }
  }, [token, onSignOut]);

  useEffect(() => {
    fetchInvestigations();
  }, [fetchInvestigations]);

  const handleSaveToCloud = async (event) => {
    event.preventDefault();
    if (!token || saving) return;

    setSaving(true);
    setCloudError('');
    setCloudSuccess('');

    const roomsPayload = analysis.vaultMap.reduce((acc, node) => {
      acc[node.id] =
        node.severity === 'red'
          ? 'compromised'
          : node.severity === 'amber'
            ? 'suspicious'
            : 'safe';
      return acc;
    }, {});

    try {
      const saved = await saveInvestigation(token, {
        title: reportTitle.trim() || `Investigation — ${sourceLabel}`,
        threat_score: analysis.threatScore,
        intruders: analysis.suspiciousIPs,
        timeline: analysis.timeline,
        rooms: roomsPayload,
      });
      setCloudSuccess('Investigation saved to cloud history.');
      if (saved) {
        setSelectedReport(saved);
      }
      await fetchInvestigations();
    } catch (err) {
      if (err?.status === 401 && onSignOut) {
        onSignOut();
        return;
      }
      setCloudError(err instanceof Error ? err.message : 'Failed to save investigation.');
    } finally {
      setSaving(false);
    }
  };

  const handleViewInvestigation = async (id) => {
    if (!token) return;
    setCloudError('');
    try {
      const full = await getInvestigation(token, id);
      setSelectedReport(full);
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : 'Unable to load report details.');
    }
  };

  const handleDeleteInvestigation = async (id) => {
    if (!token) return;
    setCloudError('');
    try {
      await deleteInvestigation(token, id);
      setCloudList((prev) => prev.filter((item) => item.id !== id));
      if (selectedReport?.id === id) {
        setSelectedReport(null);
      }
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : 'Unable to delete investigation.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Local Export Controls */}
      <div className="bg-white rounded-[12px] border border-warmborder shadow-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-[15px] font-semibold text-ink">Forensics report export</h2>
          <p className="text-sm text-muted mt-1">
            Download structured incident telemetry or generate a print-ready PDF summary.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => exportForensicsJson(analysis, sourceLabel, blockedIPs)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-stone text-ink hover:bg-canvas text-sm font-medium transition-colors"
          >
            <FileJson className="w-4 h-4 text-sienna" aria-hidden="true" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={() => exportLogsCsv(analysis.enrichedRows)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-stone text-ink hover:bg-canvas text-sm font-medium transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-sienna" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sienna text-white hover:bg-sienna-hover text-sm font-medium transition-colors"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      {/* Executive Summary Report Card */}
      <article className="bg-white rounded-[12px] border border-warmborder shadow-card p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-warmborder">
          <div>
            <p className="text-xs uppercase tracking-[0.12em] text-muted">Incident Investigation Summary</p>
            <h3 className="font-serif-lining text-2xl text-ink mt-1">VaultGuard Forensics Report</h3>
            <p className="text-sm text-muted mt-1">Dataset: {sourceLabel}</p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs text-muted">Composite threat score</p>
            <p className="font-serif-lining text-3xl text-threat-red">
              {analysis.threatScore}{' '}
              <span className="text-sm font-sans font-medium">({analysis.riskLabel})</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="text-sm font-semibold text-ink mb-2.5">Affected vault nodes</h4>
            <ul className="space-y-2 text-sm">
              {analysis.vaultMap.map((node) => (
                <li
                  key={node.id}
                  className="flex items-center justify-between px-3.5 py-2 rounded-lg bg-canvas border border-warmborder"
                >
                  <span className="font-medium text-ink">{node.name}</span>
                  <span
                    className={`font-medium ${
                      node.severity === 'red'
                        ? 'text-threat-red'
                        : node.severity === 'amber'
                          ? 'text-threat-amber'
                          : 'text-muted'
                    }`}
                  >
                    {node.statusText}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-ink mb-2.5">Recommended containment steps</h4>
            <ul className="space-y-2 text-sm text-muted list-disc pl-5">
              <li>Block flagged source IP addresses at edge firewall and WAF.</li>
              <li>Rotate compromised admin credentials and invalidate active sessions.</li>
              <li>Audit data storage export permissions and enforce MFA on privileged logins.</li>
              <li>Enable continuous live log streaming to monitor follow-on reconnaissance.</li>
            </ul>

            <div className="mt-4 pt-3 border-t border-warmborder">
              <p className="text-xs font-medium text-ink">Blocked IPs ({blockedIPs.length})</p>
              <p className="text-xs text-muted mt-1 font-mono">
                {blockedIPs.length > 0 ? blockedIPs.join(', ') : 'None added yet'}
              </p>
            </div>
          </div>
        </div>
      </article>

      {/* Cloud Investigations History (Backend Mode 2 / Cloud Save) */}
      <section className="bg-white rounded-[12px] border border-warmborder shadow-card p-6 space-y-5 no-print">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-ink">Cloud investigations history</h2>
            <p className="text-sm text-muted mt-1">
              Save browser-analyzed reports to your VaultGuard account or inspect past investigations.
            </p>
          </div>

          {!token && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sienna text-white hover:bg-sienna-hover text-sm font-medium shrink-0"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>Sign in to save & view</span>
            </button>
          )}
        </div>

        {token && (
          <>
            <form onSubmit={handleSaveToCloud} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
                placeholder="Investigation title"
                aria-label="Investigation title"
                className="flex-1 px-3.5 py-2 rounded-lg border border-stone bg-canvas/40 text-sm text-ink focus:outline-none focus:border-sienna"
              />
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-sienna text-white hover:bg-sienna-hover text-sm font-medium transition-colors disabled:opacity-60"
              >
                <CloudUpload className="w-4 h-4" aria-hidden="true" />
                <span>{saving ? 'Saving…' : 'Save to Cloud'}</span>
              </button>
            </form>

            {cloudError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-lg border border-threat-red/40 bg-threat-red/5 px-3.5 py-2.5 text-xs text-threat-red"
              >
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{cloudError}</span>
              </div>
            )}

            {cloudSuccess && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-lg border border-threat-safe/40 bg-threat-safe/10 px-3.5 py-2.5 text-xs text-threat-safe"
              >
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{cloudSuccess}</span>
              </div>
            )}

            {loadingList ? (
              <p className="text-sm text-muted">Loading saved investigations…</p>
            ) : cloudList.length === 0 ? (
              <p className="text-sm text-muted">No saved cloud investigations yet.</p>
            ) : (
              <ul className="divide-y divide-warmborder border border-warmborder rounded-lg">
                {cloudList.map((item) => (
                  <li
                    key={item.id}
                    className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                  >
                    <div>
                      <p className="font-medium text-ink">{item.title}</p>
                      <p className="text-xs text-muted mt-0.5">
                        Threat score: <strong className="text-ink">{item.threat_score}</strong>
                        {item.created_at ? ` · ${new Date(item.created_at).toLocaleString()}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleViewInvestigation(item.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-sienna hover:underline"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>View report</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteInvestigation(item.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-threat-red hover:underline"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {selectedReport && (
              <div className="rounded-lg border border-warmborder bg-canvas/50 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-ink">
                    Saved Report: {selectedReport.title}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setSelectedReport(null)}
                    className="text-xs text-muted hover:text-ink"
                  >
                    Close
                  </button>
                </div>
                <p className="text-xs text-muted">
                  Score: <strong className="text-ink">{selectedReport.threat_score}</strong> ·
                  Timeline events: {Array.isArray(selectedReport.timeline) ? selectedReport.timeline.length : 0} ·
                  Intruders: {Array.isArray(selectedReport.intruders) ? selectedReport.intruders.length : 0}
                </p>
                <pre className="p-3 rounded bg-white border border-warmborder font-mono text-[11px] text-ink overflow-x-auto max-h-60">
                  {JSON.stringify(selectedReport, null, 2)}
                </pre>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
