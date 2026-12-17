import { FileJson, FileSpreadsheet, Printer } from 'lucide-react';
import { exportForensicsJson, exportLogsCsv } from '../utils/exportReport';

export default function ReportsView({ analysis, sourceLabel, blockedIPs = [] }) {
  return (
    <div className="space-y-6">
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
              {analysis.threatScore} <span className="text-sm font-sans font-medium">({analysis.riskLabel})</span>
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
    </div>
  );
}
