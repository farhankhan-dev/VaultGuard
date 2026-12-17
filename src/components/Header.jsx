import { useRef } from 'react';
import { AlertCircle, X } from 'lucide-react';
import BrandLogo from './BrandLogo';

export default function Header({
  subtitle,
  onTrySample,
  onFileSelected,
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
    <header className="mb-7">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="font-brand text-[34px] sm:text-[40px] font-normal text-ink tracking-tight leading-none inline-flex items-center gap-3">
            <BrandLogo className="w-9 h-9 sm:w-10 sm:h-10" />
            <span>VaultGuard</span>
          </h1>
          {subtitle && <p className="mt-2.5 text-sm text-muted">{subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:pt-1">
          <button
            type="button"
            onClick={onTrySample}
            className="px-4 py-2 rounded-lg border border-sienna text-sienna bg-transparent hover:bg-sienna/5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sienna"
          >
            Try sample log
          </button>

          <button
            type="button"
            onClick={handleUploadClick}
            className="px-4 py-2 rounded-lg bg-sienna text-white hover:bg-sienna-hover text-sm font-medium transition-colors shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sienna"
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
      </div>

      {uploadError && (
        <div
          role="alert"
          className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-threat-red/40 bg-threat-red/5 px-4 py-2.5 text-sm text-threat-red"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{uploadError}</span>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            aria-label="Dismiss upload error"
            className="p-1 rounded hover:bg-threat-red/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-threat-red"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </header>
  );
}
