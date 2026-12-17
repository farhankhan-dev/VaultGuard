export function formatBytesHuman(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  const gb = 1024 * 1024 * 1024;
  const mb = 1024 * 1024;
  const kb = 1024;
  if (bytes >= gb) {
    const val = bytes / gb;
    return `${val % 1 === 0 ? val.toFixed(0) : val.toFixed(1)} GB`;
  }
  if (bytes >= mb) {
    const val = bytes / mb;
    return `${val >= 10 ? val.toFixed(0) : val.toFixed(1)} MB`;
  }
  if (bytes >= kb) {
    return `${Math.round(bytes / kb)} KB`;
  }
  return `${bytes} B`;
}

const DEFAULT_THRESHOLDS = {
  bruteForceThreshold: 10,
  reconPageThreshold: 15,
  exfilMbThreshold: 50,
  oddHourStart: 0,
  oddHourEnd: 5,
};

function mapResourceToNode(resourceRaw, actionRaw) {
  const res = (resourceRaw || '').toLowerCase();
  const act = (actionRaw || '').toLowerCase();

  if (res.includes('login') || res.includes('auth') || (act === 'login' && !res.includes('admin'))) {
    return { id: 'login_page', label: 'Login page' };
  }
  if (res.includes('admin') || res.includes('root') || res.includes('iam')) {
    return { id: 'admin_account', label: 'Admin account' };
  }
  if (res.includes('web') || res.includes('server') || res.includes('gateway') || act === 'port_scan') {
    return { id: 'web_server', label: 'Web server' };
  }
  if (
    res.includes('storage') ||
    res.includes('data') ||
    res.includes('db') ||
    res.includes('backup') ||
    res.includes('vault_room') ||
    act === 'export' ||
    act === 'db_query' ||
    act === 'file_access'
  ) {
    return { id: 'data_storage', label: 'Data storage' };
  }
  return { id: 'web_server', label: 'Web server' };
}

/**
 * Deterministic client-side threat detection engine.
 * Derives Threat Score, Vault Map, Attack Timeline, Suspicious IPs, and Analytics
 * from normalized CSV/JSON log entries.
 */
export function analyzeLogs(rows, customThresholds = {}) {
  const cfg = { ...DEFAULT_THRESHOLDS, ...customThresholds };
  const sorted = [...(rows || [])].sort((a, b) => a.timestampMs - b.timestampMs);

  if (sorted.length === 0) {
    return {
      threatScore: 0,
      riskLabel: 'Low risk',
      riskSeverity: 'safe',
      breakdown: { recon: 0, bruteForce: 0, access: 0, exfiltration: 0 },
      breakdownText: 'Reconnaissance 0, brute force 0, access 0, exfiltration 0',
      vaultMap: [
        { id: 'login_page', name: 'Login page', statusText: 'Protected', severity: 'safe', hitCount: 0 },
        { id: 'admin_account', name: 'Admin account', statusText: 'Protected', severity: 'safe', hitCount: 0 },
        { id: 'web_server', name: 'Web server', statusText: 'Monitoring', severity: 'safe', hitCount: 0 },
        { id: 'data_storage', name: 'Data storage', statusText: 'Protected', severity: 'safe', hitCount: 0 },
      ],
      timeline: [],
      suspiciousIPs: [],
      primarySuspiciousIP: null,
      anomalies: { lateralMovement: false, oddHourAccess: false, dataExfiltration: false },
      stats: { totalEvents: 0, failedLogins: 0, uniqueIPs: 0, totalBytesOut: 0 },
      enrichedRows: [],
    };
  }

  // Per-IP & per-session tracking
  const ipStats = new Map();
  const sessionResources = new Map();
  let totalBytesOut = 0;
  let bytesSampleCount = 0;

  for (const row of sorted) {
    if (row.bytes_out > 0) {
      totalBytesOut += row.bytes_out;
      bytesSampleCount += 1;
    }

    if (!ipStats.has(row.ip)) {
      ipStats.set(row.ip, {
        ip: row.ip,
        totalEvents: 0,
        failedLoginTimes: [],
        totalFailedLogins: 0,
        bruteForceBurstPeak: 0,
        bruteForceTime: null,
        reconPages: 0,
        reconTime: null,
        reconEndTime: null,
        breachEvents: [],
        exfilEvents: [],
        resourcesTouched: new Set(),
        riskScore: 0,
        isIntruder: false,
      });
    }

    const stat = ipStats.get(row.ip);
    stat.totalEvents += 1;
    stat.resourcesTouched.add(row.resource);

    // Track session resources for lateral movement
    if (!sessionResources.has(row.session_id)) {
      sessionResources.set(row.session_id, []);
    }
    sessionResources.get(row.session_id).push({
      resource: row.resource,
      timestampMs: row.timestampMs,
      ip: row.ip,
    });
  }

  const avgBytes = bytesSampleCount > 0 ? totalBytesOut / bytesSampleCount : 0;
  const exfilFloorBytes = cfg.exfilMbThreshold * 1024 * 1024;

  // Vault map state tracker
  const vaultNodes = {
    login_page: { id: 'login_page', name: 'Login page', statusText: 'Normal', severity: 'safe', hitCount: 0 },
    admin_account: { id: 'admin_account', name: 'Admin account', statusText: 'Protected', severity: 'safe', hitCount: 0 },
    web_server: { id: 'web_server', name: 'Web server', statusText: 'Normal', severity: 'safe', hitCount: 0 },
    data_storage: { id: 'data_storage', name: 'Data storage', statusText: 'Protected', severity: 'safe', hitCount: 0 },
  };

  let reconScore = 0;
  let bruteForceScore = 0;
  let accessScore = 0;
  let exfilScore = 0;

  let oddHourAccess = false;
  let lateralMovement = false;
  let dataExfiltration = false;
  let totalFailedLogins = 0;

  const timelineCandidates = [];
  const enrichedRows = [];

  for (const row of sorted) {
    const stat = ipStats.get(row.ip);
    const mapped = mapResourceToNode(row.resource, row.action);
    vaultNodes[mapped.id].hitCount += 1;

    let stage = 'normal';

    // 1. Reconnaissance detection
    if (
      row.action === 'port_scan' ||
      row.details.toLowerCase().includes('scan') ||
      row.details.toLowerCase().includes('probe')
    ) {
      stage = 'recon';
      const pages = row.count > 1 ? row.count : 1;
      stat.reconPages += pages;
      if (!stat.reconTime) stat.reconTime = row;
      stat.reconEndTime = row;
      stat.riskScore += Math.min(10, pages);

      if (vaultNodes.web_server.severity === 'safe') {
        vaultNodes.web_server.severity = 'amber';
        vaultNodes.web_server.statusText = 'Being scanned';
      }
    }

    // 2. Brute force detection (60s sliding window + burst count)
    if (row.action === 'login' && row.status === 'failed') {
      stage = 'recon';
      const attempts = row.count > 1 ? row.count : 1;
      totalFailedLogins += attempts;
      stat.totalFailedLogins += attempts;

      for (let i = 0; i < Math.min(attempts, 50); i++) {
        stat.failedLoginTimes.push(row.timestampMs);
      }

      // Prune entries older than 60s
      while (
        stat.failedLoginTimes.length > 0 &&
        row.timestampMs - stat.failedLoginTimes[0] > 60_000
      ) {
        stat.failedLoginTimes.shift();
      }

      if (stat.failedLoginTimes.length > stat.bruteForceBurstPeak) {
        stat.bruteForceBurstPeak = stat.failedLoginTimes.length;
        stat.bruteForceTime = row;
      }

      stat.riskScore += attempts * 2;

      if (stat.totalFailedLogins >= Math.max(4, Math.floor(cfg.bruteForceThreshold / 2))) {
        vaultNodes.login_page.severity = 'red';
        vaultNodes.login_page.statusText = 'Brute force attack';
      } else if (vaultNodes.login_page.severity === 'safe') {
        vaultNodes.login_page.severity = 'amber';
        vaultNodes.login_page.statusText = 'Failed logins';
      }
    }

    // 3. Unauthorized access / breach detection
    const hourUtc = new Date(row.timestampMs).getUTCHours();
    const isOddHour = hourUtc >= cfg.oddHourStart && hourUtc < cfg.oddHourEnd;
    const isPrivileged = ['admin', 'root', 'superuser', 'sysadmin', 'svc_backup'].includes(
      row.user.toLowerCase()
    );

    if (row.action === 'login' && row.status === 'success') {
      const hadFailedBurst =
        stat.bruteForceBurstPeak >= Math.max(5, Math.floor(cfg.bruteForceThreshold / 2)) ||
        stat.totalFailedLogins >= Math.max(5, Math.floor(cfg.bruteForceThreshold / 2));

      if (hadFailedBurst || (isOddHour && isPrivileged) || row.details.toLowerCase().includes('unauthorized')) {
        stage = 'breach';
        stat.isIntruder = true;
        stat.riskScore += 35;
        stat.breachEvents.push(row);

        if (isOddHour && isPrivileged) {
          oddHourAccess = true;
        }

        if (isPrivileged || row.resource.toLowerCase().includes('admin')) {
          vaultNodes.admin_account.severity = 'red';
          vaultNodes.admin_account.statusText = 'Compromised';
        } else {
          vaultNodes.login_page.severity = 'red';
          vaultNodes.login_page.statusText = 'Compromised';
        }

        timelineCandidates.push({
          id: `tl_breach_${row.id}`,
          time: row.displayTime,
          timestampMs: row.timestampMs,
          description: `Successful login as ${row.user}`,
          category: 'Unauthorized access',
          severity: 'red',
          ip: row.ip,
          resource: mapped.label,
        });
      }
    }

    // 4. Data exfiltration detection
    const isExfilAction = row.action === 'export' || row.action === 'db_query' || row.action === 'file_access';
    const isLargeTransfer =
      row.bytes_out >= exfilFloorBytes ||
      (avgBytes > 0 && row.bytes_out >= avgBytes * 5 && row.bytes_out >= 1024 * 1024);

    if (isLargeTransfer || (row.action === 'export' && (stat.isIntruder || row.bytes_out > 1024 * 1024))) {
      stage = 'loot';
      dataExfiltration = true;
      stat.isIntruder = true;
      stat.riskScore += 40;
      stat.exfilEvents.push(row);

      if (isOddHour && isExfilAction) {
        oddHourAccess = true;
      }

      vaultNodes.data_storage.severity = 'red';
      vaultNodes.data_storage.statusText = 'Data exfiltrated';

      timelineCandidates.push({
        id: `tl_exfil_${row.id}`,
        time: row.displayTime,
        timestampMs: row.timestampMs,
        description: `Downloaded ${formatBytesHuman(row.bytes_out || exfilFloorBytes)}`,
        category: 'Data exfiltration',
        severity: 'red',
        ip: row.ip,
        resource: 'Data storage',
      });
    } else if (isExfilAction && stat.isIntruder && vaultNodes.data_storage.severity === 'safe') {
      stage = 'loot';
      vaultNodes.data_storage.severity = 'amber';
      vaultNodes.data_storage.statusText = 'Accessed by intruder';
    }

    enrichedRows.push({ ...row, stage, vaultNode: mapped.label });
  }

  // Lateral movement check: 3+ distinct resources within 2 minutes in a session
  for (const [, events] of sessionResources.entries()) {
    const distinct = new Set(events.map((e) => e.resource));
    if (distinct.size >= 3) {
      const span = events[events.length - 1].timestampMs - events[0].timestampMs;
      if (span <= 120_000) {
        lateralMovement = true;
        const stat = ipStats.get(events[0].ip);
        if (stat) {
          stat.riskScore += 20;
          stat.isIntruder = true;
        }
      }
    }
  }

  // Summarize recon & brute-force timeline events per IP cleanly (avoids noisy duplicate rows)
  for (const stat of ipStats.values()) {
    if (stat.reconPages > 0 && stat.reconTime) {
      const pagesLabel =
        stat.reconPages >= 2
          ? `Scanned ${stat.reconPages} pages`
          : stat.reconTime.details || 'Scanned endpoints';
      timelineCandidates.push({
        id: `tl_recon_${stat.ip}`,
        time: stat.reconTime.displayTime,
        timestampMs: stat.reconTime.timestampMs,
        description: pagesLabel,
        category: 'Reconnaissance',
        severity: 'amber',
        ip: stat.ip,
        resource: 'Web server',
      });
      reconScore = Math.max(reconScore, stat.reconPages >= cfg.reconPageThreshold ? 10 : 5);
    }

    if (stat.totalFailedLogins >= 3 && stat.bruteForceTime) {
      const burstCount = Math.max(stat.bruteForceBurstPeak, stat.totalFailedLogins);
      timelineCandidates.push({
        id: `tl_bf_${stat.ip}`,
        time: stat.bruteForceTime.displayTime,
        timestampMs: stat.bruteForceTime.timestampMs,
        description: `${burstCount} failed logins`,
        category: 'Brute force',
        severity: burstCount >= cfg.bruteForceThreshold ? 'red' : 'amber',
        ip: stat.ip,
        resource: 'Login page',
      });
      if (burstCount >= cfg.bruteForceThreshold) {
        bruteForceScore = Math.max(bruteForceScore, 30);
      } else {
        bruteForceScore = Math.max(bruteForceScore, 15);
      }
    }

    if (stat.breachEvents.length > 0) {
      accessScore = Math.max(accessScore, 25);
    } else if (lateralMovement || oddHourAccess) {
      accessScore = Math.max(accessScore, 15);
    }

    if (stat.exfilEvents.length > 0) {
      const maxExfilBytes = Math.max(...stat.exfilEvents.map((e) => e.bytes_out));
      exfilScore = Math.max(exfilScore, maxExfilBytes >= 500 * 1024 * 1024 ? 35 : 25);
    }
  }

  const threatScore = Math.min(100, reconScore + bruteForceScore + accessScore + exfilScore);

  let riskLabel = 'Low risk';
  let riskSeverity = 'safe';
  if (threatScore >= 75) {
    riskLabel = 'Critical risk';
    riskSeverity = 'red';
  } else if (threatScore >= 40) {
    riskLabel = 'High risk';
    riskSeverity = 'red';
  } else if (threatScore >= 15) {
    riskLabel = 'Elevated risk';
    riskSeverity = 'amber';
  }

  const timeline = timelineCandidates.sort((a, b) => a.timestampMs - b.timestampMs);

  const suspiciousIPs = Array.from(ipStats.values())
    .filter((s) => s.riskScore > 0 || s.isIntruder || s.totalFailedLogins >= 3)
    .sort((a, b) => b.riskScore - a.riskScore)
    .map((s) => ({
      ip: s.ip,
      riskScore: Math.min(100, s.riskScore),
      failedLogins: s.totalFailedLogins,
      reconPages: s.reconPages,
      isIntruder: s.isIntruder,
      resources: Array.from(s.resourcesTouched),
    }));

  return {
    threatScore,
    riskLabel,
    riskSeverity,
    breakdown: {
      recon: reconScore,
      bruteForce: bruteForceScore,
      access: accessScore,
      exfiltration: exfilScore,
    },
    breakdownText: `Reconnaissance ${reconScore}, brute force ${bruteForceScore}, access ${accessScore}, exfiltration ${exfilScore}`,
    vaultMap: [
      vaultNodes.login_page,
      vaultNodes.admin_account,
      vaultNodes.web_server,
      vaultNodes.data_storage,
    ],
    timeline,
    suspiciousIPs,
    primarySuspiciousIP: suspiciousIPs[0]?.ip || null,
    anomalies: {
      lateralMovement,
      oddHourAccess,
      dataExfiltration,
    },
    stats: {
      totalEvents: sorted.length,
      failedLogins: totalFailedLogins,
      uniqueIPs: ipStats.size,
      totalBytesOut,
    },
    enrichedRows,
  };
}
