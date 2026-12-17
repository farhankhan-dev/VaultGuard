import { normalizeLogRow } from './logParser.js';

/**
 * Raw log rows backing the default sample dataset (matching the reference screenshot).
 * When processed by `analyzeLogs()`, produces:
 *   - Threat score: 100 (Critical risk)
 *   - Breakdown: Reconnaissance 10, brute force 30, access 25, exfiltration 35
 *   - Vault map: Login page (Brute force attack), Admin account (Compromised),
 *                Web server (Being scanned), Data storage (Data exfiltrated)
 *   - Attack timeline: 02:00 Scanned 40 pages | 02:05 12 failed logins |
 *                      02:06 Successful login as admin | 02:10 Downloaded 2.4 GB
 *   - Suspicious IP: 45.33.12.9
 */
const RAW_SAMPLE_EVENTS = [
  {
    timestamp: '2026-12-17T01:54:12Z',
    ip: '10.14.2.18',
    user: 'svc_health',
    action: 'request',
    status: 'success',
    resource: 'web_server',
    session_id: 'sess_1001',
    bytes_out: 4096,
    details: 'Routine health check ping',
  },
  {
    timestamp: '2026-12-17T01:57:40Z',
    ip: '10.14.8.44',
    user: 'analyst_maya',
    action: 'login',
    status: 'success',
    resource: 'login_page',
    session_id: 'sess_1002',
    bytes_out: 18432,
    details: 'Standard workstation authentication',
  },
  {
    timestamp: '2026-12-17T02:00:00Z',
    ip: '45.33.12.9',
    user: 'anonymous',
    action: 'port_scan',
    status: 'suspicious',
    resource: 'web_server',
    session_id: 'sess_4501',
    bytes_out: 12800,
    pages_scanned: 40,
    details: 'Scanned 40 pages across public routes',
  },
  // 12 failed logins in a 60s window starting 02:05
  ...Array.from({ length: 12 }, (_, idx) => ({
    timestamp: `2026-12-17T02:05:${String(idx * 4).padStart(2, '0')}Z`,
    ip: '45.33.12.9',
    user: 'admin',
    action: 'login',
    status: 'failed',
    resource: 'login_page',
    session_id: 'sess_4502',
    bytes_out: 512,
    details: `Invalid password attempt #${idx + 1}`,
  })),
  {
    timestamp: '2026-12-17T02:06:00Z',
    ip: '45.33.12.9',
    user: 'admin',
    action: 'login',
    status: 'success',
    resource: 'admin_account',
    session_id: 'sess_4502',
    bytes_out: 24576,
    details: 'Successful login as admin after repeated failures',
  },
  {
    timestamp: '2026-12-17T02:08:15Z',
    ip: '10.14.8.44',
    user: 'analyst_maya',
    action: 'db_query',
    status: 'success',
    resource: 'web_server',
    session_id: 'sess_1002',
    bytes_out: 65536,
    details: 'Dashboard telemetry query',
  },
  {
    timestamp: '2026-12-17T02:10:00Z',
    ip: '45.33.12.9',
    user: 'admin',
    action: 'export',
    status: 'success',
    resource: 'data_storage',
    session_id: 'sess_4502',
    bytes_out: Math.round(2.4 * 1024 * 1024 * 1024),
    details: 'Downloaded 2.4 GB archive from data_storage',
  },
];

export function getSampleLogRows() {
  return RAW_SAMPLE_EVENTS.map((row, index) => normalizeLogRow(row, index));
}

/**
 * Generates a realistic 500-row mixed traffic + multi-stage intrusion sample dataset
 * for stress-testing the Web Worker detector and Logs/Analytics views.
 */
export function get500RowSampleLogs() {
  const normalUsers = ['maya.patel', 'liam.chen', 'olivia.ross', 'dev.ci', 'ops.monitor'];
  const normalIPs = ['10.14.2.18', '10.14.8.44', '10.14.12.7', '172.16.4.22'];
  const resources = ['web_server', 'login_page', 'data_storage'];
  const rows = [];

  // 475 legitimate daytime business-hour events (09:00Z - 16:55Z) so normal IPs are never false-flagged
  const baseMs = Date.parse('2026-12-17T09:00:00Z');
  for (let i = 0; i < 474; i++) {
    const ts = new Date(baseMs + i * 55000).toISOString();
    rows.push({
      timestamp: ts,
      ip: normalIPs[i % normalIPs.length],
      user: normalUsers[i % normalUsers.length],
      action: i % 5 === 0 ? 'login' : i % 3 === 0 ? 'db_query' : 'file_access',
      status: 'success',
      resource: resources[i % resources.length],
      session_id: `sess_norm_${i % 12}`,
      bytes_out: 4096 + (i % 10) * 2048,
      details: 'Authorized routine activity',
    });
  }

  // Embed a realistic, coordinated 26-event digital heist (Recon -> Brute Force -> Breach -> Pivot -> Loot)
  const attackRows = [
    {
      timestamp: '2026-12-17T02:11:05Z',
      ip: '185.220.101.42',
      user: 'anonymous',
      action: 'port_scan',
      status: 'suspicious',
      resource: 'web_server',
      session_id: 'sess_tor_01',
      bytes_out: 16400,
      pages_scanned: 48,
      details: 'Probed 48 endpoints (/.env, /admin, /api/keys)',
    },
    ...Array.from({ length: 12 }, (_, idx) => ({
      timestamp: `2026-12-17T02:12:${String(idx * 4).padStart(2, '0')}Z`,
      ip: '185.220.101.42',
      user: 'admin',
      action: 'login',
      status: 'failed',
      resource: 'login_page',
      session_id: 'sess_tor_02',
      bytes_out: 512,
      details: `Rapid brute-force attempt #${idx + 1}`,
    })),
    {
      timestamp: '2026-12-17T02:12:55Z',
      ip: '185.220.101.42',
      user: 'admin',
      action: 'login',
      status: 'success',
      resource: 'admin_account',
      session_id: 'sess_tor_02',
      bytes_out: 22800,
      details: 'Successful login as admin after 12 failed attempts',
    },
    ...Array.from({ length: 10 }, (_, idx) => ({
      timestamp: `2026-12-17T02:13:${String(idx * 4).padStart(2, '0')}Z`,
      ip: '45.33.12.9',
      user: 'svc_backup',
      action: 'login',
      status: 'failed',
      resource: 'login_page',
      session_id: 'sess_atk_3',
      bytes_out: 480,
      details: `Credential stuffing attempt #${idx + 1}`,
    })),
    {
      timestamp: '2026-12-17T02:14:10Z',
      ip: '45.33.12.9',
      user: 'admin',
      action: 'db_query',
      status: 'success',
      resource: 'admin_account',
      session_id: 'sess_atk_4',
      bytes_out: 48200,
      details: 'Lateral pivot: enumerated vault encryption keys',
    },
    {
      timestamp: '2026-12-17T02:15:30Z',
      ip: '45.33.12.9',
      user: 'admin',
      action: 'export',
      status: 'success',
      resource: 'data_storage',
      session_id: 'sess_atk_4',
      bytes_out: Math.round(2.4 * 1024 * 1024 * 1024),
      details: 'Exfiltrated 2.4 GB customer ledger archive',
    },
  ];

  return [...rows, ...attackRows].map((row, idx) => normalizeLogRow(row, idx));
}

export function generateSampleCsvText() {
  const header = 'timestamp,ip,user,action,status,resource,session_id,bytes_out,pages_scanned,details';
  const lines = RAW_SAMPLE_EVENTS.map((r) =>
    [
      r.timestamp,
      r.ip,
      r.user,
      r.action,
      r.status,
      r.resource,
      r.session_id,
      r.bytes_out,
      r.pages_scanned || '',
      `"${(r.details || '').replace(/"/g, '""')}"`,
    ].join(',')
  );
  return [header, ...lines].join('\n');
}

export function generateSampleJsonText() {
  return JSON.stringify(RAW_SAMPLE_EVENTS, null, 2);
}
