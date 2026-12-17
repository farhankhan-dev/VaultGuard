import { useRef, useState } from 'react';
import {
  ArrowLeft,
  UploadCloud,
  Lock,
  AlertCircle,
  Database,
  Loader2,
  X,
  FileCode2,
  Sparkles,
} from 'lucide-react';
import BrandLogo from './BrandLogo';

const DETECTORS = [
  { label: 'Brute-Force Bursts', detail: '10+ failed logins in 60s' },
  { label: 'Recon & Scanning', detail: 'Endpoint & route probing' },
  { label: 'Lateral Pivots', detail: 'Multi-system session jumps' },
  { label: 'Data Exfiltration', detail: 'Abnormal outbound transfers' },
];

const SCHEMA_FIELDS = [
  'timestamp',
  'ip',
  'user',
  'action',
  'status',
  'resource',
  'session_id',
];

export default function UploadPage({
  onFileUpload,
  onRun500Sample,
  onNavigate,
  uploadError,
  onDismissError,
  isParsing,
}) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleBrowseClick = () => {
    if (isParsing) return;
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (file) {
      onFileUpload(file);
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    if (isParsing) return;
    const file = event.dataTransfer.files?.[0];
    if (file) {
      onFileUpload(file);
    }
  };

  return (
    <div className="min-h-screen vg-dashboard-bg text-ink flex flex-col">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="inline-flex items-center gap-2.5 min-w-0"
          >
            <BrandLogo className="w-6 h-6 shrink-0" />
            <span className="font-brand text-xl font-medium tracking-tight text-slate-900">
              VaultGuard
            </span>
            <span className="hidden sm:inline-block text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600">
              Log Upload
            </span>
          </a>

          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
            <span>Back to Home</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <div className="w-full max-w-5xl space-y-6">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-medium text-slate-600 shadow-sm">
              <Lock className="w-3 h-3 text-emerald-600" aria-hidden="true" />
              <span>Private On-Device Forensics</span>
            </span>
            <h1 className="font-serif-lining text-3xl sm:text-4xl font-medium text-slate-900 tracking-tight leading-tight">
              Upload &amp; Analyze Server Logs
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Drop a CSV or JSON log export to reconstruct attack timelines, score threat severity,
              and map compromised systems locally on your device.
            </p>
          </div>

          {uploadError && (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-700"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="break-words">{uploadError}</span>
              </div>
              <button
                type="button"
                onClick={onDismissError}
                aria-label="Dismiss error"
                className="p-1.5 rounded-lg hover:bg-red-100 shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-5 items-stretch">
            {/* Left: Primary Upload Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                if (!isParsing) setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`rounded-2xl border bg-white shadow-card p-6 sm:p-8 flex flex-col justify-between transition-all ${
                isDragging
                  ? 'border-blue-600 ring-4 ring-blue-100 bg-blue-50/30'
                  : 'border-slate-200/90'
              }`}
            >
              <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/60 px-5 py-8 sm:py-10 text-center flex flex-col items-center justify-center flex-1">
                <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center justify-center mb-4">
                  {isParsing ? (
                    <Loader2 className="w-6 h-6 text-blue-600 animate-spin" aria-hidden="true" />
                  ) : (
                    <UploadCloud className="w-6 h-6 text-blue-600" aria-hidden="true" />
                  )}
                </div>

                <p className="text-base font-semibold text-slate-900">
                  {isParsing ? 'Analyzing log file…' : 'Drop your log file here'}
                </p>
                <p className="mt-1 text-xs sm:text-sm text-slate-500">
                  Supports <span className="font-medium text-slate-800">.csv</span> and{' '}
                  <span className="font-medium text-slate-800">.json</span> up to 20 MB
                </p>

                <button
                  type="button"
                  onClick={handleBrowseClick}
                  disabled={isParsing}
                  className="mt-5 w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-xl bg-blue-600 text-white hover:bg-blue-700 text-sm font-medium transition-colors shadow-sm disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  {isParsing ? 'Processing…' : 'Choose Log File'}
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.json"
                  onChange={handleFileChange}
                  aria-label="Upload CSV or JSON log file"
                  className="sr-only"
                />
              </div>

              <div className="mt-5 flex items-start gap-2 text-xs text-slate-500 leading-relaxed">
                <Lock className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Processed locally on your device. Your log file is never uploaded to any server.{' '}
                  <a
                    href="/legal/privacy"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/legal/privacy');
                    }}
                    className="text-blue-600 font-medium hover:underline"
                  >
                    Privacy Policy
                  </a>
                </span>
              </div>
            </div>

            {/* Right: Instant Sample + Detection Specs */}
            <div className="flex flex-col gap-5">
              <div className="rounded-2xl border border-blue-200/80 bg-white shadow-card p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-blue-600">
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Instant Preview</span>
                    </span>
                    <h2 className="mt-1 text-base font-semibold text-slate-900">
                      No log file on hand?
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
                      Run a built-in 500-event dataset containing normal traffic alongside a
                      multi-stage intrusion (recon, brute-force, lateral pivot, and data exfiltration).
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onRun500Sample}
                  disabled={isParsing}
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-blue-600 bg-blue-50/60 text-blue-700 hover:bg-blue-600 hover:text-white text-sm font-medium transition-colors disabled:opacity-60"
                >
                  <Database className="w-4 h-4" aria-hidden="true" />
                  <span>Run 500-Event Sample</span>
                </button>
              </div>

              <div className="rounded-2xl border border-slate-200/90 bg-white shadow-card p-6 space-y-4 flex-1">
                <div className="flex items-center gap-2">
                  <FileCode2 className="w-4 h-4 text-slate-500" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Automatic Threat Checks
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {DETECTORS.map((item) => (
                    <div
                      key={item.label}
                      className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2.5"
                    >
                      <p className="text-xs font-semibold text-slate-900">{item.label}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{item.detail}</p>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <p className="text-[11px] font-medium text-slate-500 mb-2">Expected log fields</p>
                  <div className="flex flex-wrap gap-1.5">
                    {SCHEMA_FIELDS.map((field) => (
                      <code
                        key={field}
                        className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200/70"
                      >
                        {field}
                      </code>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
