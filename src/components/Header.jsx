import { useRef } from 'react';
import { AlertCircle, Lock, X } from 'lucide-react';
import BrandLogo from './BrandLogo';

export default function Header({
  subtitle,
  onTrySample,
  onFileSelected,
  onNavigate,
  uploadError,
  onDismissError,
}) {
  const fileInputRef = useRef(null);

  const handleUploadClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  return (
    <header className="mb-5 sm:mb-6 lg:mb-7">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <h1 className="hidden lg:inline-flex items-center gap-3 font-brand text-[38px] font-normal text-ink tracking-tight leading-none">
            <BrandLogo className="w-9 h-9" />
            <span>VaultGuard</span>
          </h1>
          {subtitle && (
            <p className="lg:mt-2 text-sm text-muted break-words">{subtitle}</p>
          )}
        </div>

        <div className="flex flex-col sm:items-end gap-2 w-full sm:w-auto sm:ml-auto shrink-0">
          <div className="flex w-full sm:w-auto items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onTrySample}
              className="flex-1 sm:flex-initial min-h-[44px] px-4 py-2 rounded-lg border border-sienna text-sienna bg-transparent hover:bg-sienna/5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sienna"
            >
              Try sample log
            </button>

            <button
              type="button"
              onClick={handleUploadClick}
              className="flex-1 sm:flex-initial min-h-[44px] px-4 py-2 rounded-lg bg-sienna text-white hover:bg-sienna-hover text-sm font-medium whitespace-nowrap transition-colors shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sienna"
            >
              Upload log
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

          <p className="inline-flex items-center gap-1.5 text-[11px] text-muted">
            <Lock className="w-3 h-3 text-threat-safe shrink-0" aria-hidden="true" />
            <span>
              Processed locally in your browser. Your log file is never uploaded to any server.{' '}
              <a
                href="/legal/privacy"
                onClick={(e) => {
                  if (onNavigate) {
                    e.preventDefault();
                    onNavigate('/legal/privacy');
                  }
                }}
                className="text-sienna font-medium hover:underline"
              >
                Privacy Policy
              </a>
            </span>
          </p>
        </div>
      </div>

      {uploadError && (
        <div
          role="alert"
          className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-threat-red/40 bg-threat-red/5 px-4 py-2.5 text-sm text-threat-red"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="break-words">{uploadError}</span>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            aria-label="Dismiss upload error"
            className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded hover:bg-threat-red/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-threat-red shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </header>
  );
}
