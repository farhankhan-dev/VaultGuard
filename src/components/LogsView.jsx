import { useEffect, useMemo, useState } from 'react';
import { Search, Play, Pause, RotateCcw, Download, Database } from 'lucide-react';
import { formatBytesHuman } from '../utils/threatDetector';
import { generateSampleCsvText, generateSampleJsonText } from '../utils/sampleLogs';

export default function LogsView({ rows = [], onLoad500Sample }) {
  const [query, setQuery] = useState('');
  const [stageFilter, setStageFilter] = useState('all');
  const [isReplaying, setIsReplaying] = useState(false);
  const [replaySpeed, setReplaySpeed] = useState(2);
  const [replayIndex, setReplayIndex] = useState(rows.length);

  useEffect(() => {
    setIsReplaying(false);
    setReplayIndex(rows.length);
  }, [rows]);

  useEffect(() => {
    if (!isReplaying) return undefined;
    if (replayIndex >= rows.length) {
      setIsReplaying(false);
      return undefined;
    }

    const intervalMs = Math.max(120, Math.round(600 / replaySpeed));
    const timer = window.setInterval(() => {
      setReplayIndex((prev) => {
        if (prev + 1 >= rows.length) {
          setIsReplaying(false);
          return rows.length;
        }
        return prev + 1;
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [isReplaying, replaySpeed, replayIndex, rows.length]);

  const visibleRows = useMemo(() => {
    const slice = rows.slice(0, replayIndex);
    const q = query.trim().toLowerCase();
    return slice.filter((row) => {
      if (stageFilter !== 'all' && row.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        row.ip.toLowerCase().includes(q) ||
        row.user.toLowerCase().includes(q) ||
        row.action.toLowerCase().includes(q) ||
        row.resource.toLowerCase().includes(q) ||
        row.details.toLowerCase().includes(q)
      );
    });
  }, [rows, replayIndex, query, stageFilter]);

  const handleToggleReplay = () => {
    if (isReplaying) {
      setIsReplaying(false);
    } else {
      if (replayIndex >= rows.length) {
        setReplayIndex(1);
      }
      setIsReplaying(true);
    }
  };

  const downloadSample = (type) => {
    const text = type === 'csv' ? generateSampleCsvText() : generateSampleJsonText();
    const mime = type === 'csv' ? 'text/csv;charset=utf-8;' : 'application/json';
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vaultguard-sample.${type}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Controls & Sample Helpers */}
      <div className="bg-white rounded-[12px] border border-warmborder shadow-card p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by IP, user, action, resource…"
              aria-label="Filter logs"
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-stone bg-canvas/50 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-sienna"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {['all', 'recon', 'breach', 'loot', 'normal'].map((stage) => (
              <button
                key={stage}
                type="button"
                onClick={() => setStageFilter(stage)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${
                  stageFilter === stage
                    ? 'bg-sienna text-white'
                    : 'bg-canvas text-ink border border-warmborder hover:bg-stone/30'
                }`}
              >
                {stage}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-warmborder flex flex-wrap items-center justify-between gap-3">
          {/* Attack Replay Player */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleReplay}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-sidebar text-white text-xs font-medium hover:bg-ink transition-colors"
            >
              {isReplaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pause replay</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Replay logs</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsReplaying(false);
                setReplayIndex(rows.length);
              }}
              aria-label="Reset replay to show all rows"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-warmborder text-xs text-muted hover:text-ink"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>All ({rows.length})</span>
            </button>

            <div className="flex items-center gap-1 ml-1">
              {[1, 2, 5].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setReplaySpeed(spd)}
                  className={`px-2 py-1 rounded text-xs font-mono ${
                    replaySpeed === spd
                      ? 'bg-sienna-light text-sienna font-semibold'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>
          </div>

          {/* 500-row sample & test file downloads */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onLoad500Sample}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sienna text-sienna hover:bg-sienna/5 text-xs font-medium"
            >
              <Database className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Load 500-row sample</span>
            </button>
            <button
              type="button"
              onClick={() => downloadSample('csv')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone text-ink hover:bg-canvas text-xs font-medium"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sample CSV</span>
            </button>
            <button
              type="button"
              onClick={() => downloadSample('json')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone text-ink hover:bg-canvas text-xs font-medium"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sample JSON</span>
            </button>
          </div>
        </div>
      </div>

      {/* Log Rows Table (XSS-safe JSX text rendering) */}
      <section className="bg-white rounded-[12px] border border-warmborder shadow-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-[15px] font-semibold text-ink">Parsed log entries</h2>
          <span className="text-xs text-muted tabular-nums">
            Showing {visibleRows.length} of {rows.length} entries
          </span>
        </div>

        <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="sticky top-0 bg-white z-10">
              <tr className="border-b border-warmborder text-xs uppercase tracking-wider text-muted">
                <th className="py-2.5 pr-4 font-medium">Time</th>
                <th className="py-2.5 pr-4 font-medium">IP</th>
                <th className="py-2.5 pr-4 font-medium">User</th>
                <th className="py-2.5 pr-4 font-medium">Action</th>
                <th className="py-2.5 pr-4 font-medium">Resource</th>
                <th className="py-2.5 pr-4 font-medium">Stage</th>
                <th className="py-2.5 pr-4 font-medium">Bytes out</th>
                <th className="py-2.5 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-warmborder">
              {visibleRows.slice(0, 250).map((row) => (
                <tr key={row.id} className="hover:bg-canvas/60">
                  <td className="py-2.5 pr-4 font-mono text-xs text-ink tabular-nums">
                    {row.displayTime}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs text-ink tabular-nums">{row.ip}</td>
                  <td className="py-2.5 pr-4 text-ink">{row.user}</td>
                  <td className="py-2.5 pr-4 text-ink">{row.action}</td>
                  <td className="py-2.5 pr-4 text-muted">{row.resource}</td>
                  <td className="py-2.5 pr-4">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-xs font-medium capitalize ${
                        row.stage === 'breach' || row.stage === 'loot'
                          ? 'bg-threat-red/10 text-threat-red'
                          : row.stage === 'recon'
                            ? 'bg-threat-amber/10 text-threat-amber'
                            : 'bg-canvas text-muted'
                      }`}
                    >
                      {row.stage}
                    </span>
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs text-muted tabular-nums">
                    {row.bytes_out > 0 ? formatBytesHuman(row.bytes_out) : '—'}
                  </td>
                  <td className="py-2.5 text-xs text-muted max-w-[260px] truncate" title={row.details}>
                    {row.details || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {visibleRows.length > 250 && (
            <p className="mt-3 text-xs text-muted">
              Displaying first 250 matching rows for smooth scrolling. Export CSV in Reports for all {visibleRows.length} rows.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
