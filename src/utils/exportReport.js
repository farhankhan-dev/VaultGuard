/**
 * Formula-injection safe CSV cell escaping (guards =, +, -, @, \t, \r prefixes).
 */
export function sanitizeCsvCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  const needsQuotePrefix = /^[=+\-@\t\r]/.test(str);
  const safeStr = needsQuotePrefix ? `'${str}` : str;
  if (/[",\n\r]/.test(safeStr)) {
    return `"${safeStr.replace(/"/g, '""')}"`;
  }
  return safeStr;
}

export function exportForensicsJson(analysis, sourceLabel, blockedIPs) {
  const payload = {
    generatedAt: new Date().toISOString(),
    source: sourceLabel,
    threatScore: analysis.threatScore,
    riskLevel: analysis.riskLabel,
    breakdown: analysis.breakdown,
    vaultMap: analysis.vaultMap,
    attackTimeline: analysis.timeline,
    suspiciousIPs: analysis.suspiciousIPs,
    blockedIPs,
    anomalies: analysis.anomalies,
    stats: analysis.stats,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerDownload(blob, `vaultguard-forensics-${Date.now()}.json`);
}

export function exportLogsCsv(rows) {
  const headers = ['timestamp', 'ip', 'user', 'action', 'status', 'resource', 'stage', 'bytes_out', 'details'];
  const csvLines = [
    headers.join(','),
    ...(rows || []).map((row) =>
      [
        row.timestamp,
        row.ip,
        row.user,
        row.action,
        row.status,
        row.resource,
        row.stage || 'normal',
        row.bytes_out || 0,
        row.details || '',
      ]
        .map(sanitizeCsvCell)
        .join(',')
    ),
  ];

  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `vaultguard-logs-${Date.now()}.csv`);
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
