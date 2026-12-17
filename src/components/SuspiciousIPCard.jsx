import { useState, useEffect } from 'react';
import { ShieldAlert, ShieldCheck, ChevronLeft, ChevronRight } from 'lucide-react';

export default function SuspiciousIPCard({
  suspiciousIPs = [],
  primaryIP = null,
  blockedIPs = [],
  onToggleBlockIP,
}) {
  const ipList =
    suspiciousIPs.length > 0
      ? suspiciousIPs.map((entry) => entry.ip)
      : primaryIP
        ? [primaryIP]
        : [];

  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
  }, [primaryIP, suspiciousIPs.length]);

  const activeIP = ipList[index] || null;
  const isBlocked = activeIP ? blockedIPs.includes(activeIP) : false;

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
          {ipList.length > 1 && (
            <div className="flex items-center gap-1 text-xs text-muted shrink-0">
              <button
                type="button"
                onClick={() => setIndex((prev) => (prev - 1 + ipList.length) % ipList.length)}
                aria-label="Previous suspicious IP"
                className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded hover:bg-canvas text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-sienna"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <span className="tabular-nums">
                {index + 1}/{ipList.length}
              </span>
              <button
                type="button"
                onClick={() => setIndex((prev) => (prev + 1) % ipList.length)}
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
            <p
              className="mt-4 font-bold tracking-tight text-ink tabular-nums break-all leading-tight"
              style={{ fontSize: 'clamp(22px, 2.8vw, 28px)' }}
            >
              {activeIP}
            </p>
            <p className="mt-2.5 text-sm text-muted leading-relaxed">
              This IP is suspicious. You can add it to your block list.
            </p>
          </>
        ) : (
          <>
            <p className="mt-4 text-xl font-semibold text-threat-safe">No threat IP</p>
            <p className="mt-2.5 text-sm text-muted leading-relaxed">
              No suspicious source IP addresses were flagged in this dataset.
            </p>
          </>
        )}
      </div>

      {activeIP && (
        <div className="mt-5">
          <button
            type="button"
            onClick={() => onToggleBlockIP(activeIP)}
            aria-pressed={isBlocked}
            className={`w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sienna ${
              isBlocked
                ? 'bg-threat-safe/10 text-threat-safe border border-threat-safe/30 hover:bg-threat-safe/15'
                : 'border border-sienna text-sienna bg-transparent hover:bg-sienna/5'
            }`}
          >
            {isBlocked ? (
              <>
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Added to block list</span>
              </>
            ) : (
              <>
                <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Add to block list</span>
              </>
            )}
          </button>
        </div>
      )}
    </section>
  );
}
