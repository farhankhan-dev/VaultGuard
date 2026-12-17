import { useEffect, useRef } from 'react';
import { ArrowLeft, ShieldCheck, Lock, FileWarning, Scale, X, ExternalLink } from 'lucide-react';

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
        heading: '2. Mode 2 — Live Log Tracking & Account Data',
        points: [
          'Account & Authentication Data: Your email address, salted cryptographic password hash (never plaintext), SHA-256 hashed API keys, and any investigation summaries you explicitly save.',
          'Whitelisted Live Log Metadata: Only structured security telemetry fields submitted to /ingest are processed: timestamp, ip, user, action, status, resource, session_id, and optional bytes_out.',
          'Automatic PII Masking on /ingest: Usernames, email addresses, and account identifiers inside incoming live events are masked before persistent storage or WebSocket broadcast (e.g., a***@domain.com).',
          'Email Security Alerts: Your email is used strictly for high-severity breach notifications with rate-limit cooldowns (5–10 minutes per intruder/user) to prevent alert flooding. VaultGuard never sends marketing spam.',
        ],
      },
      {
        heading: '3. Your Data Rights',
        points: [
          'Access & Export: View and export saved investigations as JSON or CSV reports at any time.',
          'Key Revocation: Revoke any active forwarder API key in one click from the Live Stream dashboard.',
          'Permanent Deletion: Delete saved investigations or request full account deletion to remove associated metadata and hashed credentials.',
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
        heading: '3. Prohibited Data in Log Payloads',
        points: [
          'You must NOT include plaintext passwords, private cryptographic keys, bearer/session tokens, API secrets, payment card numbers (PAN/CVV), or unredacted sensitive personal data in uploaded or streamed log payloads.',
          'You are responsible for configuring client-side log redaction before forwarding events to VaultGuard.',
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
    title: 'Data Handling & Zero-Trust Ingestion Policy',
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
    <div className="rounded-lg border border-forensic-gold/35 bg-forensic-gold/10 px-4 py-3 text-xs text-forensic-text/90 leading-relaxed flex items-start gap-2.5">
      <Scale className="w-4 h-4 text-forensic-gold shrink-0 mt-0.5" aria-hidden="true" />
      <p>
        <strong className="font-semibold text-forensic-gold">Legal Template Notice:</strong> These
        documents are product-aligned legal templates for VaultGuard (aligned with the DPDP Act 2023,
        India IT Act principles, and GDPR best practices) and should be reviewed by qualified legal
        counsel before commercial launch.
      </p>
    </div>
  );
}

export function LegalPage({ docKey, onNavigate }) {
  const doc = LEGAL_DOCUMENTS[docKey] || LEGAL_DOCUMENTS.privacy;

  const navLinks = [
    { key: 'privacy', label: 'Privacy Policy', path: '/legal/privacy', icon: Lock },
    { key: 'terms', label: 'Terms of Service', path: '/legal/terms', icon: FileWarning },
    { key: 'data-security', label: 'Security & Trust', path: '/legal/data-security', icon: ShieldCheck },
  ];

  return (
    <div className="vg-dark-forensic min-h-screen bg-forensic-bg text-forensic-text flex flex-col">
      {/* Top dark forensic bar */}
      <header className="border-b border-white/10 bg-forensic-surface/80 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="font-forensic text-2xl font-semibold tracking-tight text-forensic-text hover:text-forensic-gold transition-colors"
            >
              VaultGuard
            </button>
            <span className="hidden sm:inline-block text-xs font-mono uppercase tracking-widest text-forensic-gold/90 px-2 py-0.5 rounded border border-forensic-gold/30">
              Trust & Legal
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 text-xs font-medium text-forensic-text/90 hover:border-forensic-gold/60 hover:text-forensic-gold transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Home</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/dashboard')}
              className="px-3 py-1.5 rounded-lg bg-forensic-gold text-[#0B0D12] hover:brightness-105 text-xs font-semibold transition-all"
            >
              Open Dashboard
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-8">
        {/* Sub-navigation between the 3 legal pages */}
        <nav aria-label="Legal documents" className="flex flex-wrap gap-2">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active = item.key === docKey;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onNavigate(item.path)}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                  active
                    ? 'border-forensic-gold bg-forensic-gold/15 text-forensic-gold'
                    : 'border-white/10 bg-forensic-surface text-forensic-text/80 hover:border-white/25 hover:text-forensic-text'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <LegalDisclaimerBanner />

        <article className="rounded-xl border border-white/10 bg-forensic-surface p-6 sm:p-10 space-y-8">
          <div className="border-b border-white/10 pb-6">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-forensic-gold">
              Effective Date: {doc.effectiveDate}
            </p>
            <h1 className="mt-2 font-forensic text-3xl sm:text-4xl font-semibold text-forensic-text leading-tight">
              {doc.title}
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-forensic-text/75 leading-relaxed">
              {doc.subtitle}
            </p>
          </div>

          <div className="space-y-7">
            {doc.sections.map((section) => (
              <section key={section.heading} className="space-y-3">
                <h2 className="font-forensic text-2xl font-medium text-forensic-gold">
                  {section.heading}
                </h2>
                <ul className="space-y-2.5 text-sm text-forensic-text/85 leading-relaxed list-disc pl-5">
                  {section.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          {docKey === 'data-security' && (
            <section className="rounded-lg border border-white/10 bg-forensic-bg p-5 space-y-3">
              <h3 className="font-mono text-xs uppercase tracking-wider text-forensic-gold">
                Whitelisted /ingest Event Schema
              </h3>
              <pre className="font-mono text-xs text-forensic-text/90 overflow-x-auto leading-relaxed">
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

      <footer className="border-t border-white/10 py-6 px-4 sm:px-8">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-forensic-text/60">
          <p>VaultGuard Digital Forensics — Product-Aligned Compliance Templates</p>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => onNavigate('/legal/privacy')} className="hover:text-forensic-gold">
              Privacy Policy
            </button>
            <button type="button" onClick={() => onNavigate('/legal/terms')} className="hover:text-forensic-gold">
              Terms of Service
            </button>
            <button type="button" onClick={() => onNavigate('/legal/data-security')} className="hover:text-forensic-gold">
              Security & Trust
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

/**
 * In-app modal viewer for legal documents so users inspecting Terms / Privacy
 * from Sign Up or Upload screens do not lose form state.
 */
export function LegalModal({ docKey, onClose, onOpenFullPage }) {
  const dialogRef = useRef(null);
  const doc = docKey ? LEGAL_DOCUMENTS[docKey] : null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (doc) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [doc]);

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-labelledby="vg-legal-modal-title"
      className="vg-dialog vg-dark-forensic rounded-xl border border-white/15 bg-forensic-bg text-forensic-text p-0 shadow-modal w-[min(94vw,680px)] max-h-[85vh] m-auto"
    >
      {doc && (
        <div className="flex flex-col max-h-[85vh]">
          <div className="px-6 py-4 border-b border-white/10 bg-forensic-surface flex items-center justify-between gap-4">
            <div>
              <h2 id="vg-legal-modal-title" className="font-forensic text-2xl font-semibold text-forensic-text">
                {doc.title}
              </h2>
              <p className="text-xs font-mono text-forensic-gold mt-0.5">
                Effective {doc.effectiveDate}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {onOpenFullPage && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenFullPage(doc.route);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-white/15 text-xs text-forensic-text/85 hover:text-forensic-gold hover:border-forensic-gold/50"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Full page</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close legal document"
                className="p-1.5 rounded-lg text-forensic-text/70 hover:text-white hover:bg-white/10"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="p-6 overflow-y-auto space-y-5 text-sm">
            <LegalDisclaimerBanner />
            {doc.sections.map((section) => (
              <section key={section.heading} className="space-y-2">
                <h3 className="font-forensic text-xl font-medium text-forensic-gold">
                  {section.heading}
                </h3>
                <ul className="space-y-2 text-xs sm:text-sm text-forensic-text/85 leading-relaxed list-disc pl-5">
                  {section.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          <div className="px-6 py-3.5 border-t border-white/10 bg-forensic-surface flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-forensic-gold text-[#0B0D12] text-xs font-semibold hover:brightness-105"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
