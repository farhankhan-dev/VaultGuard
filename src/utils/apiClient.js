export const REST_BASE_URL = 'https://vaultguard-backend-u2w2.onrender.com';
export const WS_BASE_URL = 'wss://vaultguard-backend-u2w2.onrender.com';

const AUTH_STORAGE_KEY = 'vg_auth_session';

export function getStoredAuth() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.accessToken === 'string' && parsed.accessToken) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function setStoredAuth(auth) {
  if (typeof window === 'undefined') return;
  try {
    if (auth) {
      window.sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
    } else {
      window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

function extractErrorMessage(data, status) {
  if (!data) return `Request failed with status ${status}.`;
  if (typeof data.detail === 'string') return data.detail;
  if (Array.isArray(data.detail) && data.detail.length > 0) {
    return data.detail.map((d) => d.msg || String(d)).join(', ');
  }
  if (typeof data.message === 'string') return data.message;
  return `Request failed with status ${status}.`;
}

async function apiFetch(path, { method = 'GET', body, token, headers = {} } = {}) {
  const reqHeaders = {
    ...headers,
  };

  if (body !== undefined) {
    reqHeaders['Content-Type'] = 'application/json';
  }
  if (token) {
    reqHeaders.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${REST_BASE_URL}${path}`, {
      method,
      headers: reqHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Network error: Unable to reach the VaultGuard server. Please check your connection.');
  }

  if (response.status === 204) {
    return null;
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  } else {
    const text = await response.text().catch(() => '');
    data = text ? { detail: text } : null;
  }

  if (!response.ok) {
    const err = new Error(extractErrorMessage(data, response.status));
    err.status = response.status;
    throw err;
  }

  return data;
}

// 1. Auth
export async function signup(email, password) {
  return apiFetch('/auth/signup', {
    method: 'POST',
    body: { email, password },
  });
}

export async function login(email, password) {
  return apiFetch('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
}

// 2. API Keys (Bearer JWT)
export async function createApiKey(token, label, consent = {}) {
  const payload = {
    label,
    accepted_terms_at: consent.acceptedTermsAt || new Date().toISOString(),
    attestation_accepted: consent.attestationAccepted !== undefined ? Boolean(consent.attestationAccepted) : true,
  };

  try {
    return await apiFetch('/api-keys', {
      method: 'POST',
      token,
      body: payload,
    });
  } catch (err) {
    if (err?.status === 422) {
      return apiFetch('/api-keys', {
        method: 'POST',
        token,
        body: { label },
      });
    }
    throw err;
  }
}

export async function listApiKeys(token) {
  return apiFetch('/api-keys', {
    method: 'GET',
    token,
  });
}

export async function deleteApiKey(token, id) {
  return apiFetch(`/api-keys/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}

// 3. Cloud Investigations (Bearer JWT)
export async function saveInvestigation(token, payload) {
  return apiFetch('/investigations', {
    method: 'POST',
    token,
    body: payload,
  });
}

export async function listInvestigations(token) {
  return apiFetch('/investigations', {
    method: 'GET',
    token,
  });
}

export async function getInvestigation(token, id) {
  return apiFetch(`/investigations/${encodeURIComponent(id)}`, {
    method: 'GET',
    token,
  });
}

export async function deleteInvestigation(token, id) {
  return apiFetch(`/investigations/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}

// 4. Live Ingest & WebSocket
export function toIngestEvents(rows = []) {
  return rows.map((row) => {
    const event = {
      timestamp: row.timestamp || new Date().toISOString(),
      ip: String(row.ip || '0.0.0.0'),
      user: String(row.user || 'anonymous'),
      action: String(row.action || 'login'),
      status: String(row.status || 'success'),
      resource: String(row.resource || 'auth_gateway'),
      session_id: String(row.session_id || 'sess_live'),
    };
    if (typeof row.bytes_out === 'number' && Number.isFinite(row.bytes_out) && row.bytes_out > 0) {
      event.bytes_out = Math.round(row.bytes_out);
    }
    return event;
  });
}

export async function ingestLogs(apiKey, events) {
  return apiFetch('/ingest', {
    method: 'POST',
    headers: {
      'X-API-Key': apiKey,
    },
    body: events,
  });
}

export function buildLiveWebSocketUrl(token) {
  return `${WS_BASE_URL}/ws/live?token=${encodeURIComponent(token)}`;
}
