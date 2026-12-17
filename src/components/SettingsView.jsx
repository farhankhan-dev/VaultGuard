import { Radio, RotateCcw, ShieldCheck } from 'lucide-react';

export default function SettingsView({
  thresholds,
  onUpdateThresholds,
  onResetThresholds,
  onOpenLiveStream,
  onNavigate,
}) {
  return (
    <div className="space-y-6 max-w-4xl">
      {/* Detection Thresholds */}
      <section className="bg-white rounded-[12px] border border-warmborder shadow-card p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-[15px] font-semibold text-ink">Detection rule thresholds</h2>
            <p className="text-sm text-muted mt-1">
              Tune client-side threat scoring sensitivity for uploaded logs.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetThresholds}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone text-xs font-medium text-ink hover:bg-canvas"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset defaults</span>
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="thresh-bf" className="block text-xs font-medium text-muted mb-1.5">
              Brute force failed logins
            </label>
            <input
              id="thresh-bf"
              type="number"
              min={3}
              max={100}
              value={thresholds.bruteForceThreshold}
              onChange={(e) =>
                onUpdateThresholds({ ...thresholds, bruteForceThreshold: Number(e.target.value) || 10 })
              }
              className="w-full px-3 py-2 rounded-lg border border-stone text-sm text-ink"
            />
          </div>
          <div>
            <label htmlFor="thresh-recon" className="block text-xs font-medium text-muted mb-1.5">
              Recon scan page count
            </label>
            <input
              id="thresh-recon"
              type="number"
              min={5}
              max={500}
              value={thresholds.reconPageThreshold}
              onChange={(e) =>
                onUpdateThresholds({ ...thresholds, reconPageThreshold: Number(e.target.value) || 15 })
              }
              className="w-full px-3 py-2 rounded-lg border border-stone text-sm text-ink"
            />
          </div>
          <div>
            <label htmlFor="thresh-exfil" className="block text-xs font-medium text-muted mb-1.5">
              Exfiltration threshold (MB)
            </label>
            <input
              id="thresh-exfil"
              type="number"
              min={1}
              max={10000}
              value={thresholds.exfilMbThreshold}
              onChange={(e) =>
                onUpdateThresholds({ ...thresholds, exfilMbThreshold: Number(e.target.value) || 50 })
              }
              className="w-full px-3 py-2 rounded-lg border border-stone text-sm text-ink"
            />
          </div>
        </div>
      </section>

      {/* Live Log Tracking Gateway shortcut */}
      <section className="bg-white rounded-[12px] border border-warmborder shadow-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-[15px] font-semibold text-ink">Live log tracking portal</h2>
          <p className="text-sm text-muted mt-1">
            Open the dedicated live log tracking authentication and monitoring interface.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenLiveStream}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-sienna text-sienna hover:bg-sienna/5 text-sm font-medium shrink-0"
        >
          <Radio className="w-4 h-4" aria-hidden="true" />
          <span>Open Live Log Tracking</span>
        </button>
      </section>

      {/* Legal, Compliance & Zero-Trust Policy links */}
      {onNavigate && (
        <section className="bg-white rounded-[12px] border border-warmborder shadow-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-sienna shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="text-[15px] font-semibold text-ink">Legal &amp; Security Documentation</h2>
              <p className="text-sm text-muted mt-1">
                Review how VaultGuard processes browser uploads, masks PII, and isolates live log streams.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium shrink-0">
            <a
              href="/legal/privacy"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/legal/privacy');
              }}
              className="px-3 py-1.5 rounded-lg border border-stone text-ink hover:bg-canvas"
            >
              Privacy Policy
            </a>
            <a
              href="/legal/terms"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/legal/terms');
              }}
              className="px-3 py-1.5 rounded-lg border border-stone text-ink hover:bg-canvas"
            >
              Terms of Service
            </a>
            <a
              href="/legal/data-security"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/legal/data-security');
              }}
              className="px-3 py-1.5 rounded-lg border border-stone text-ink hover:bg-canvas"
            >
              Security &amp; Trust
            </a>
          </div>
        </section>
      )}
    </div>
  );
}
