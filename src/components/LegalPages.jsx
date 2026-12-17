import { ArrowLeft } from 'lucide-react';

export const LEGAL_DOCUMENTS = {
  privacy: {
    route: '/legal/privacy',
    title: 'Privacy Policy',
    subtitle: 'How VaultGuard handles browser-only forensic uploads (Mode 1) and authenticated live log tracking (Mode 2).',
    effectiveDate: 'December 18, 2026',
    sections: [
      {
        heading: '1. Mode 1 — Upload Log File (100% Client-Side Processing)',
        points: [
          'All CSV and JSON log parsing, Web Worker threat detection, attack timeline reconstruction, and Threat Heat Score calculations execute 100% locally inside your browser.',
          'Uploaded log files never leave your device and are never transmitted to VaultGuard servers unless you explicitly sign in to an account and click "Save Investigation".',
          'Closing or refreshing the browser tab clears un-saved Mode 1 log data from browser memory.',
        ],
      },
      {
        heading: '2. Mode 2 — Live Log Tracking & Account Data (DPDP Act, 2023)',
        points: [
          'Purpose Limitation & Minimal Collection: Your email address and password are collected strictly for account authentication, API key ownership, and sending security breach alerts you opted into. They are never sold, rented, or used for advertising.',
          'No Plaintext Password Storage: Passwords are immediately salted and hashed using a one-way cryptographic algorithm (bcrypt/argon2). VaultGuard never stores, views, or logs plaintext passwords.',
          'Voluntary Consent (Section 6, DPDP Act 2023): Creating an account is completely optional—Mode 1 operates without any personal data. By creating a Mode 2 account, you provide free, specific, and informed consent for the purposes stated above.',
          'Whitelisted Live Log Metadata: Only structured security telemetry fields submitted to /ingest are processed: timestamp, ip, user, action, status, resource, session_id, and optional bytes_out.',
          'Automatic PII Masking on /ingest: Usernames, email addresses, and account identifiers inside incoming live events are masked before persistent storage or WebSocket broadcast (e.g., a***@domain.com).',
          'Email Security Alerts: Your email is used strictly for high-severity breach notifications with rate-limit cooldowns (5–10 minutes per intruder/user) to prevent alert flooding.',
        ],
      },
      {
        heading: '3. Data Retention, Erasure & Grievance Redressal (DPDP Act, 2023)',
        points: [
          'Access & Export: View and export saved investigations as JSON or CSV reports at any time.',
          'Key Revocation: Revoke any active forwarder API key in one click from the Live Log Tracking dashboard.',
          'Right to Withdraw Consent & Erasure (Sections 6 & 12): You may withdraw consent and request permanent deletion of your account, email address, hashed credentials, and saved investigations at any time. Upon deletion, personal data is purged except where retention is required by applicable law.',
          'Grievance Redressal (Section 13): For any privacy, consent, or data erasure concern under the Digital Personal Data Protection Act, 2023, contact the VaultGuard Grievance Officer at grievance@vaultguard.app before initiating external proceedings.',
        ],
      },
    ],
  },
  terms: {
    route: '/legal/terms',
    title: 'Terms of Service & Acceptable Use Policy',
    subtitle: 'Authorized infrastructure monitoring rules, zero-access push model, and liability boundaries.',
    effectiveDate: 'December 18, 2026',
    sections: [
      {
        heading: '1. Authorized Use Only (Critical Requirement)',
        points: [
          'You may ONLY upload or stream logs from servers, networks, and applications that you own or have explicit written authorization from the system owner to monitor.',
          'Monitoring, probing, or ingesting logs from unauthorized third-party infrastructure is strictly prohibited and may violate applicable cyber laws including the India Information Technology Act, 2000, the U.S. Computer Fraud and Abuse Act (CFAA), and equivalent statutes.',
        ],
      },
      {
        heading: '2. Zero-Access Push Model',
        points: [
          'VaultGuard never connects inward to customer servers, databases, or SSH endpoints.',
          'You retain full control over which log forwarders run on your infrastructure and which whitelisted events are pushed to POST /ingest.',
        ],
      },
      {
        heading: '3. Prohibited Data & User Responsibility for Credentials',
        points: [
          'You must NOT include plaintext passwords, private cryptographic keys, bearer/session tokens, API secrets, payment card numbers (PAN/CVV), or unredacted sensitive personal data in uploaded or streamed log payloads.',
          'You are solely responsible for configuring client-side log redaction before forwarding events to VaultGuard. VaultGuard disclaims liability for third-party credentials or unredacted personal data inadvertently pushed by your own log forwarder.',
        ],
      },
      {
        heading: '4. Service Availability & Limitation of Liability',
        points: [
          'VaultGuard Threat Heat Scores, brute-force detections, lateral-movement flags, and breach alerts are forensic decision-support indicators—not a guarantee against all cyberattacks or zero-day compromises.',
          'VaultGuard is provided on an "as-is" and "as-available" basis without warranties of uninterrupted uptime or complete threat immunity.',
        ],
      },
    ],
  },
  'data-security': {
    route: '/legal/data-security',
    title: 'Data Handling & Security Policy',
    subtitle: 'Architectural safeguards governing /ingest, API keys, PII masking, and WebSocket isolation.',
    effectiveDate: 'December 18, 2026',
    sections: [
      {
        heading: '1. Push-Only HTTPS Transport & Schema Whitelist',
        points: [
          'All /ingest requests and /ws/live WebSocket streams operate exclusively over encrypted HTTPS / WSS (TLS) with zero inbound connections to customer infrastructure.',
          'Strict Payload Schema Whitelist: /ingest accepts only the 8 security event fields (timestamp, ip, user, action, status, resource, session_id, bytes_out) and rejects unexpected or extra payload keys.',
        ],
      },
      {
        heading: '2. Client Redaction & Server-Side PII Masking',
        points: [
          'Client-side redaction: Strip authorization headers, cookies, passwords, and raw SQL literals at the forwarder before pushing events.',
          'Server-side masking: Incoming user/email identifiers are masked prior to storage and WebSocket broadcast, while frontend JSX rendering escapes all log strings to prevent log-based XSS.',
        ],
      },
      {
        heading: '3. SHA-256 Hashed API Keys & WebSocket Isolation',
        points: [
          'API Keys: Raw forwarder keys are displayed strictly once upon creation. Only a one-way SHA-256 hash is stored on the server, and keys can be revoked immediately in 1 click.',
          'Per-User WebSocket Isolation: Connections to /ws/live?token=<jwt> verify JWT identity on handshake and scope streams strictly by user_id so no cross-tenant log data can leak.',
        ],
      },
    ],
  },
};

export function LegalDisclaimerBanner() {
  return (
    <p className="text-xs text-neutral-500 border-l-2 border-neutral-300 pl-3 py-0.5 leading-relaxed">
      Legal Template Notice: These documents are product-aligned legal templates for VaultGuard (aligned with
      the DPDP Act 2023, India IT Act principles, and GDPR best practices) and should be reviewed by
      qualified legal counsel before commercial launch.
    </p>
  );
}

export function LegalPage({ docKey = 'privacy', onNavigate }) {
  const doc = LEGAL_DOCUMENTS[docKey] || LEGAL_DOCUMENTS.privacy;

  const navLinks = [
    { key: 'privacy', label: 'Privacy Policy', path: '/legal/privacy' },
    { key: 'terms', label: 'Terms of Service', path: '/legal/terms' },
    { key: 'data-security', label: 'Security & Trust', path: '/legal/data-security' },
  ];

  const handleNav = (e, path) => {
    if (onNavigate) {
      e.preventDefault();
      onNavigate(path);
    }
  };

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      window.history.back();
      return;
    }
    if (onNavigate) onNavigate('/');
  };

  return (
    <div className="min-h-screen bg-white text-neutral-900 font-sans flex flex-col">
      <header className="border-b border-neutral-200 bg-white">
        <div className="max-w-3xl mx-auto px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 hover:text-neutral-900 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back</span>
            </button>
            <span className="text-neutral-300" aria-hidden="true">|</span>
            <a
              href="/"
              onClick={(e) => handleNav(e, '/')}
              className="text-sm font-semibold text-neutral-900 hover:underline"
            >
              VaultGuard
            </a>
          </div>

          <nav aria-label="Legal documents" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium">
            {navLinks.map((item) => {
              const active = item.key === docKey;
              return (
                <a
                  key={item.key}
                  href={item.path}
                  onClick={(e) => handleNav(e, item.path)}
                  className={
                    active
                      ? 'text-neutral-900 underline underline-offset-4'
                      : 'text-neutral-500 hover:text-neutral-900 transition-colors'
                  }
                >
                  {item.label}
                </a>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-5 sm:px-6 py-10 sm:py-14 space-y-8">
        <header className="border-b border-neutral-200 pb-6 space-y-2">
          <p className="text-xs text-neutral-500">Effective Date: {doc.effectiveDate}</p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-neutral-900 tracking-tight">
            {doc.title}
          </h1>
          <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
            {doc.subtitle}
          </p>
        </header>

        <LegalDisclaimerBanner />

        <article className="space-y-8">
          {doc.sections.map((section) => (
            <section key={section.heading} className="space-y-2.5">
              <h2 className="text-base sm:text-lg font-semibold text-neutral-900">
                {section.heading}
              </h2>
              <ul className="space-y-2 text-sm text-neutral-700 leading-relaxed list-disc pl-5">
                {section.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </section>
          ))}

          {docKey === 'data-security' && (
            <section className="space-y-2.5 pt-2">
              <h2 className="text-base sm:text-lg font-semibold text-neutral-900">
                4. Whitelisted /ingest Event Schema
              </h2>
              <pre className="rounded-md border border-neutral-200 bg-neutral-50 p-4 text-xs text-neutral-800 overflow-x-auto leading-relaxed">
{`{
  "timestamp": "2026-12-18T02:14:03Z",
  "ip": "185.22.10.4",
  "user": "admin",
  "action": "login | port_scan | file_access | db_query | export",
  "status": "success | failed",
  "resource": "auth_gateway | vault_room_1..5",
  "session_id": "sess_9812",
  "bytes_out": 120
}`}
              </pre>
            </section>
          )}
        </article>
      </main>

      <footer className="border-t border-neutral-200 py-6 px-5 sm:px-6 bg-white">
        <div className="max-w-3xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-neutral-500">
          <p>© {new Date().getFullYear()} VaultGuard</p>
          <div className="flex flex-wrap items-center gap-5">
            <a
              href="/legal/privacy"
              onClick={(e) => handleNav(e, '/legal/privacy')}
              className="hover:text-neutral-900"
            >
              Privacy Policy
            </a>
            <a
              href="/legal/terms"
              onClick={(e) => handleNav(e, '/legal/terms')}
              className="hover:text-neutral-900"
            >
              Terms of Service
            </a>
            <a
              href="/legal/data-security"
              onClick={(e) => handleNav(e, '/legal/data-security')}
              className="hover:text-neutral-900"
            >
              Security &amp; Trust
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
