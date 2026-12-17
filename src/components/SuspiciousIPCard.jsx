import { useState, useEffect } from 'react';
import { ShieldAlert, ShieldCheck, ChevronLeft, ChevronRight, Copy, Check } from 'lucide-react';

export default function SuspiciousIPCard({
  suspiciousIPs = [],
  primaryIP = null,
}) {
  const entries =
    suspiciousIPs.length > 0
      ? suspiciousIPs
      : primaryIP
        ? [{ ip: primaryIP }]
        : [];

  const [index, setIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setIndex(0);
    setCopied(false);
  }, [primaryIP, suspiciousIPs.length]);

  const activeEntry = entries[index] || null;
  const activeIP = activeEntry?.ip || null;

  const handleCopy = async () => {
    if (!activeIP) return;
    try {
      await navigator.clipboard.writeText(activeIP);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <section
      aria-labelledby="suspicious-ip-heading"
      className="vg-card flex flex-col justify-between flex-1"
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 id="suspicious-ip-heading" className="text-[15px] font-semibold text-ink">
            Suspicious IP address
          </h2>
          {entries.length > 1 && (
            <div className="flex items-center gap-1 text-xs text-muted shrink-0">
              <button
                type="button"
                onClick={() => {
                  setCopied(false);
                  setIndex((prev) => (prev - 1 + entries.length) % entries.length);
                }}
                aria-label="Previous suspicious IP"
                className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded hover:bg-canvas text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-sienna"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <span className="tabular-nums">
                {index + 1}/{entries.length}
              </span>
              <button
                type="button"
                onClick={() => {
                  setCopied(false);
                  setIndex((prev) => (prev + 1) % entries.length);
                }}
                aria-label="Next suspicious IP"
                className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded hover:bg-canvas text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-sienna"
              >
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {activeIP ? (
          <>
            <div className="mt-4 flex items-center justify-between gap-2">
              <p
                className="font-bold tracking-tight text-ink tabular-nums break-all leading-tight"
                style={{ fontSize: 'clamp(22px, 2.8vw, 28px)' }}
              >
                {activeIP}
              </p>
              <button
                type="button"
                onClick={handleCopy}
                aria-label={`Copy ${activeIP}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-warmborder bg-canvas hover:border-stone text-xs font-medium text-ink shrink-0 transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-threat-safe" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            {(activeEntry.failedLogins !== undefined || activeEntry.riskScore !== undefined) && (
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                {activeEntry.riskScore !== undefined && (
                  <span className="px-2 py-0.5 rounded bg-red-50 text-threat-red border border-threat-red/25 font-medium tabular-nums">
                    Risk {activeEntry.riskScore}/100
                  </span>
                )}
                {activeEntry.failedLogins > 0 && (
                  <span className="px-2 py-0.5 rounded bg-canvas text-ink border border-warmborder tabular-nums">
                    {activeEntry.failedLogins} failed logins
                  </span>
                )}
                {activeEntry.pagesScanned > 0 && (
                  <span className="px-2 py-0.5 rounded bg-canvas text-ink border border-warmborder tabular-nums">
                    {activeEntry.pagesScanned} scans
                  </span>
                )}
              </div>
            )}

            <div className="mt-4 rounded-lg border border-threat-red/25 bg-red-50/60 p-3 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-threat-red shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-xs text-ink/85 leading-relaxed">
                <strong className="font-semibold text-threat-red">Action recommended:</strong>{' '}
                High-risk activity detected from this IP. Block{' '}
                <span className="font-mono font-medium">{activeIP}</span> in your server firewall or WAF.
              </p>
            </div>
          </>
        ) : (
          <div className="mt-4 flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-threat-safe shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-lg font-semibold text-threat-safe">No suspicious IP detected</p>
              <p className="mt-1 text-sm text-muted leading-relaxed">
                No source IP addresses crossed threat thresholds in this dataset.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
