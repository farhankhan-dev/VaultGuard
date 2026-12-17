import Papa from 'papaparse';

export const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB DoS guard
export const MAX_LOG_ROWS = 50000; // Memory DoS guard
const ALLOWED_EXTENSIONS = ['.csv', '.json'];
const ALLOWED_MIME_TYPES = new Set([
  'text/csv',
  'application/csv',
  'application/vnd.ms-excel',
  'application/json',
  'text/json',
  'text/plain',
]);
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Strip control characters, HTML angle brackets, and clamp length to prevent log-based XSS/UI abuse.
 */
export function sanitizeLogString(value, maxLength = 160) {
  if (value === null || value === undefined) return '';
  const str = String(value)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .trim();
  return str.length > maxLength ? `${str.slice(0, maxLength - 1)}…` : str;
}

/**
 * Validate uploaded file name, extension, MIME type, and size before reading into memory.
 */
export function validateLogFile(file) {
  if (!file) {
    return { valid: false, error: 'No file selected.' };
  }

  const name = file.name || '';
  if (!name || /[\u0000\\/]|\.\./.test(name)) {
    return {
      valid: false,
      error: 'Invalid file name. Please select a clean .csv or .json file.',
    };
  }

  const lower = name.toLowerCase();
  const ext = ALLOWED_EXTENSIONS.find((allowed) => lower.endsWith(allowed));

  if (!ext) {
    return {
      valid: false,
      error: 'Unsupported file format. Please upload a .csv or .json log file.',
    };
  }

  if (file.type && !ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
    return {
      valid: false,
      error: 'Unsupported file MIME type. Only plain CSV or JSON log files are allowed.',
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: 'The selected file is empty. Please choose a valid log file.',
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: 'File exceeds the 20 MB safety limit. Please upload a smaller log file.',
    };
  }

  return {
    valid: true,
    format: ext === '.csv' ? 'csv' : 'json',
    fileName: sanitizeLogString(name, 120),
  };
}

/**
 * Parse human-readable size strings like "2.4 GB", "512 MB", "120 KB", or numeric byte/KB counts.
 */
export function parseBytesValue(rawBytes, fallbackDetails = '') {
  if (typeof rawBytes === 'number' && Number.isFinite(rawBytes)) {
    return Math.max(0, rawBytes);
  }

  const combined = `${rawBytes ?? ''} ${fallbackDetails ?? ''}`.trim();
  if (!combined) return 0;

  const sizeMatch = combined.match(/(\d+(?:\.\d+)?)\s*(gb|mb|kb|b)\b/i);
  if (sizeMatch) {
    const num = parseFloat(sizeMatch[1]);
    const unit = sizeMatch[2].toLowerCase();
    const multipliers = {
      b: 1,
      kb: 1024,
      mb: 1024 * 1024,
      gb: 1024 * 1024 * 1024,
    };
    return Math.round(num * (multipliers[unit] || 1));
  }

  const numeric = Number(rawBytes);
  if (Number.isFinite(numeric) && numeric > 0) {
    return numeric;
  }

  return 0;
}

/**
 * Normalize flexible CSV/JSON log fields into a consistent VaultGuard LogEvent.
 */
export function normalizeLogRow(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null;

  const getField = (...keys) => {
    for (const k of keys) {
      if (raw[k] !== undefined && raw[k] !== null && String(raw[k]).trim() !== '') {
        return raw[k];
      }
    }
    return '';
  };

  const timestampRaw = sanitizeLogString(
    getField('timestamp', 'time', 'ts', 'date', 'datetime', 'created_at', '@timestamp'),
    64
  );
  const ip = sanitizeLogString(
    getField('ip', 'src_ip', 'source_ip', 'ip_address', 'client_ip', 'remote_addr'),
    64
  ) || '0.0.0.0';
  const user = sanitizeLogString(
    getField('user', 'username', 'account', 'actor', 'principal', 'uid'),
    80
  ) || 'anonymous';
  const actionRaw = sanitizeLogString(
    getField('action', 'event', 'event_type', 'activity', 'type', 'method'),
    64
  ).toLowerCase();
  const statusRaw = sanitizeLogString(
    getField('status', 'outcome', 'result', 'state'),
    32
  ).toLowerCase();
  const resource = sanitizeLogString(
    getField('resource', 'target', 'endpoint', 'path', 'vault', 'system', 'asset'),
    100
  ) || 'web_server';
  const sessionId = sanitizeLogString(
    getField('session_id', 'session', 'sid', 'trace_id'),
    64
  ) || `sess_${index + 1}`;
  const details = sanitizeLogString(
    getField('details', 'message', 'description', 'msg', 'summary'),
    200
  );

  const rawCount = Number(getField('pages_scanned', 'count', 'attempts', 'hits'));
  const count = Number.isFinite(rawCount) && rawCount > 0 ? rawCount : 1;

  const rawBytes = getField('bytes_out', 'bytes', 'size', 'bytes_transferred', 'transferred');
  const bytesOut = parseBytesValue(rawBytes, details);

  // Infer normalized action
  let action = actionRaw || 'request';
  const combinedText = `${actionRaw} ${details} ${resource}`.toLowerCase();
  if (action.includes('scan') || action.includes('probe') || combinedText.includes('port_scan') || combinedText.includes('scanned')) {
    action = 'port_scan';
  } else if (action.includes('login') || action.includes('auth') || combinedText.includes('login')) {
    action = 'login';
  } else if (action.includes('export') || action.includes('download') || action.includes('exfil') || combinedText.includes('downloaded')) {
    action = 'export';
  } else if (action.includes('db') || action.includes('query')) {
    action = 'db_query';
  } else if (action.includes('file') || action.includes('read')) {
    action = 'file_access';
  }

  // Infer normalized status
  let status = statusRaw || 'success';
  if (
    status.includes('fail') ||
    status.includes('deny') ||
    status.includes('denied') ||
    status.includes('error') ||
    status === '401' ||
    status === '403' ||
    combinedText.includes('failed')
  ) {
    status = 'failed';
  } else if (status.includes('warn') || status.includes('suspicious')) {
    status = 'suspicious';
  } else if (status.includes('ok') || status.includes('pass') || status.includes('allow') || status === '200') {
    status = 'success';
  }

  // Parse timestamp to ms for sorting
  let parsedMs = Date.now() + index * 1000;
  if (timestampRaw) {
    if (/^\d{10,13}$/.test(timestampRaw)) {
      const n = Number(timestampRaw);
      parsedMs = timestampRaw.length === 10 ? n * 1000 : n;
    } else if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(timestampRaw)) {
      const [hh, mm, ss = '0'] = timestampRaw.split(':');
      const d = new Date('2026-12-17T00:00:00Z');
      d.setUTCHours(Number(hh), Number(mm), Number(ss), 0);
      parsedMs = d.getTime();
    } else {
      const t = Date.parse(timestampRaw);
      if (!Number.isNaN(t)) parsedMs = t;
    }
  }

  return {
    id: `log_${index}_${parsedMs}`,
    timestamp: timestampRaw || new Date(parsedMs).toISOString(),
    timestampMs: parsedMs,
    displayTime: formatDisplayTime(timestampRaw, parsedMs),
    ip,
    user,
    action,
    status,
    resource,
    session_id: sessionId,
    bytes_out: bytesOut,
    count,
    details,
  };
}

export function formatDisplayTime(rawTimestamp, ms) {
  if (typeof rawTimestamp === 'string' && /^\d{2}:\d{2}$/.test(rawTimestamp.trim())) {
    return rawTimestamp.trim();
  }
  const isoMatch = typeof rawTimestamp === 'string' && rawTimestamp.match(/T(\d{2}:\d{2})/);
  if (isoMatch) {
    return isoMatch[1];
  }
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '00:00';
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function safeJsonParse(rawText) {
  return JSON.parse(rawText, (key, val) => (DANGEROUS_KEYS.has(key) ? undefined : val));
}

/**
 * Parse CSV or JSON text content into normalized log events.
 */
export function parseLogContent(text, format) {
  if (!text || typeof text !== 'string' || !text.trim()) {
    throw new Error('The uploaded file contains no readable log data.');
  }

  // Reject binary / disguised payloads containing null bytes
  if (text.includes('\u0000')) {
    throw new Error('Invalid binary content detected. Only plain text CSV or JSON logs are allowed.');
  }

  let rawRows = [];

  if (format === 'csv') {
    const result = Papa.parse(text, {
      header: true,
      skipEmptyLines: 'greedy',
      preview: MAX_LOG_ROWS + 1,
      transformHeader: (header) => {
        const clean = header.trim().toLowerCase().replace(/\s+/g, '_');
        return DANGEROUS_KEYS.has(clean) ? `col_${clean}` : clean;
      },
    });

    if (result.errors && result.errors.length > 0 && (!result.data || result.data.length === 0)) {
      throw new Error(`CSV parse error: ${result.errors[0].message}`);
    }

    rawRows = result.data || [];
  } else if (format === 'json') {
    const trimmed = text.trim();
    try {
      const parsed = safeJsonParse(trimmed);
      if (Array.isArray(parsed)) {
        rawRows = parsed;
      } else if (parsed && typeof parsed === 'object') {
        rawRows = parsed.logs || parsed.events || parsed.data || parsed.records || [parsed];
      }
    } catch {
      // Fallback: try NDJSON (one JSON object per line)
      const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length > MAX_LOG_ROWS) {
        throw new Error(`File exceeds the ${MAX_LOG_ROWS.toLocaleString()} row safety limit.`);
      }
      rawRows = lines.map((line, i) => {
        try {
          return safeJsonParse(line);
        } catch {
          throw new Error(`Invalid JSON syntax near line ${i + 1}.`);
        }
      });
    }
  } else {
    throw new Error('Unsupported format. Only CSV and JSON are accepted.');
  }

  if (rawRows.length > MAX_LOG_ROWS) {
    throw new Error(`File exceeds the ${MAX_LOG_ROWS.toLocaleString()} row safety limit.`);
  }

  const normalized = rawRows
    .map((row, idx) => normalizeLogRow(row, idx))
    .filter(Boolean);

  if (normalized.length === 0) {
    throw new Error('No valid log entries were found in this file.');
  }

  return normalized.sort((a, b) => a.timestampMs - b.timestampMs);
}
