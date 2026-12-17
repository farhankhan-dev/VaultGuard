import { formatBytesHuman } from '../utils/threatDetector';
import { ShieldAlert, Activity, Users, HardDriveDownload, AlertTriangle } from 'lucide-react';

export default function AnalyticsView({ analysis, blockedIPs = [], onToggleBlockIP }) {
  const { breakdown, stats, anomalies, suspiciousIPs, enrichedRows } = analysis;

  const stageCounts = enrichedRows.reduce(
    (acc, row) => {
      acc[row.stage || 'normal'] = (acc[row.stage || 'normal'] || 0) + 1;
      return acc;
    },
    { normal: 0, recon: 0, breach: 0, loot: 0 }
  );

  const scoreBars = [
    { label: 'Reconnaissance', value: breakdown.recon, max: 15, color: 'bg-threat-amber' },
    { label: 'Brute force', value: breakdown.bruteForce, max: 35, color: 'bg-threat-red' },
    { label: 'Unauthorized access', value: breakdown.access, max: 25, color: 'bg-threat-red' },
    { label: 'Data exfiltration', value: breakdown.exfiltration, max: 35, color: 'bg-sienna' },
  ];

  const anomalyItems = [
    {
      label: 'Lateral movement',
      desc: 'Single IP or session touching 3+ vault resources within 2 minutes',
      detected: anomalies.lateralMovement,
    },
    {
      label: 'Odd-hour privileged access',
      desc: 'Sensitive login or export activity between 00:00 and 05:00 UTC',
      detected: anomalies.oddHourAccess,
    },
    {
      label: 'Data exfiltration spike',
      desc: 'Outbound transfer volume exceeding threshold or 5x baseline average',
      detected: anomalies.dataExfiltration,
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-[12px] border border-warmborder shadow-card p-5">
          <div className="flex items-center justify-between text-muted text-xs font-medium">
            <span>Total events</span>
            <Activity className="w-4 h-4 text-sienna" aria-hidden="true" />
          </div>
          <p className="mt-3 font-serif-lining text-3xl text-ink tabular-nums">{stats.totalEvents}</p>
        </div>

        <div className="bg-white rounded-[12px] border border-warmborder shadow-card p-5">
          <div className="flex items-center justify-between text-muted text-xs font-medium">
            <span>Failed logins</span>
            <ShieldAlert className="w-4 h-4 text-threat-red" aria-hidden="true" />
          </div>
          <p className="mt-3 font-serif-lining text-3xl text-threat-red tabular-nums">
            {stats.failedLogins}
          </p>
        </div>

        <div className="bg-white rounded-[12px] border border-warmborder shadow-card p-5">
          <div className="flex items-center justify-between text-muted text-xs font-medium">
            <span>Unique source IPs</span>
            <Users className="w-4 h-4 text-ink" aria-hidden="true" />
          </div>
          <p className="mt-3 font-serif-lining text-3xl text-ink tabular-nums">{stats.uniqueIPs}</p>
        </div>

        <div className="bg-white rounded-[12px] border border-warmborder shadow-card p-5">
          <div className="flex items-center justify-between text-muted text-xs font-medium">
            <span>Outbound volume</span>
            <HardDriveDownload className="w-4 h-4 text-threat-amber" aria-hidden="true" />
          </div>
          <p className="mt-3 font-serif-lining text-3xl text-ink tabular-nums">
            {formatBytesHuman(stats.totalBytesOut)}
          </p>
        </div>
      </div>

      {/* Score Breakdown & Anomaly Rules */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-[12px] border border-warmborder shadow-card p-6">
          <h2 className="text-[15px] font-semibold text-ink mb-4">Risk score contribution</h2>
          <div className="space-y-4">
            {scoreBars.map((bar) => {
              const pct = Math.min(100, Math.round((bar.value / bar.max) * 100));
              return (
                <div key={bar.label}>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="text-ink font-medium">{bar.label}</span>
                    <span className="text-muted tabular-nums">
                      {bar.value} / {bar.max} pts
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#EDE9E2] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${bar.color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 pt-4 border-t border-warmborder grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-2 text-center">
            <div>
              <p className="text-xs text-muted">Normal</p>
              <p className="text-lg font-semibold text-ink tabular-nums">{stageCounts.normal}</p>
            </div>
            <div>
              <p className="text-xs text-muted">Recon</p>
              <p className="text-lg font-semibold text-threat-amber tabular-nums">{stageCounts.recon}</p>
            </div>
            <div>
              <p className="text-xs text-muted">Breach</p>
              <p className="text-lg font-semibold text-threat-red tabular-nums">{stageCounts.breach}</p>
            </div>
            <div>
              <p className="text-xs text-muted">Loot</p>
              <p className="text-lg font-semibold text-threat-red tabular-nums">{stageCounts.loot}</p>
            </div>
          </div>
        </section>

        <section className="bg-white rounded-[12px] border border-warmborder shadow-card p-6">
          <h2 className="text-[15px] font-semibold text-ink mb-4">Behavioral anomaly rules</h2>
          <ul className="divide-y divide-warmborder">
            {anomalyItems.map((item) => (
              <li key={item.label} className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-ink flex items-center gap-2">
                    <AlertTriangle
                      className={`w-4 h-4 shrink-0 ${
                        item.detected ? 'text-threat-red' : 'text-stone'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </p>
                  <p className="text-xs text-muted mt-1">{item.desc}</p>
                </div>
                <span
                  className={`shrink-0 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    item.detected
                      ? 'bg-threat-red/10 text-threat-red'
                      : 'bg-canvas text-muted border border-warmborder'
                  }`}
                >
                  {item.detected ? 'Triggered' : 'Clear'}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Suspicious IPs & Blast Radius */}
      <section className="bg-white rounded-[12px] border border-warmborder shadow-card p-6">
        <h2 className="text-[15px] font-semibold text-ink mb-4">Flagged source IPs & blast radius</h2>
        {suspiciousIPs.length === 0 ? (
          <p className="text-sm text-muted">No suspicious IP addresses identified in this log set.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-warmborder text-xs uppercase tracking-wider text-muted">
                  <th className="py-2.5 pr-4 font-medium">IP address</th>
                  <th className="py-2.5 pr-4 font-medium">Risk score</th>
                  <th className="py-2.5 pr-4 font-medium">Failed logins</th>
                  <th className="py-2.5 pr-4 font-medium">Pages scanned</th>
                  <th className="py-2.5 pr-4 font-medium">Touched resources</th>
                  <th className="py-2.5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-warmborder">
                {suspiciousIPs.map((entry) => {
                  const isBlocked = blockedIPs.includes(entry.ip);
                  return (
                    <tr key={entry.ip}>
                      <td className="py-3 pr-4 font-mono text-xs font-semibold text-ink tabular-nums">
                        {entry.ip}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-threat-red tabular-nums">
                        {entry.riskScore}
                      </td>
                      <td className="py-3 pr-4 tabular-nums text-ink">{entry.failedLogins}</td>
                      <td className="py-3 pr-4 tabular-nums text-ink">{entry.reconPages}</td>
                      <td className="py-3 pr-4 text-xs text-muted">
                        {entry.resources.join(', ')}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onToggleBlockIP(entry.ip)}
                          className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                            isBlocked
                              ? 'bg-threat-safe/10 text-threat-safe border border-threat-safe/30'
                              : 'border border-sienna text-sienna hover:bg-sienna/5'
                          }`}
                        >
                          {isBlocked ? 'Blocked' : 'Add to block list'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
