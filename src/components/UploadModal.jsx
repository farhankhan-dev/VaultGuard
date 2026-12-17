import { useEffect, useRef } from 'react';
import { Radio, X } from 'lucide-react';

export default function UploadModal({ isOpen, fileName, onConfirmYes, onConfirmNo, onClose }) {
  const dialogRef = useRef(null);
  const yesButtonRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
      yesButtonRef.current?.focus();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const handleBackdropClick = (event) => {
    if (event.target === dialogRef.current) {
      onClose();
    }
  };

  const handleCancel = (event) => {
    event.preventDefault();
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={handleCancel}
      onClick={handleBackdropClick}
      aria-labelledby="live-stream-modal-title"
      aria-describedby="live-stream-modal-desc"
      className="vg-dialog rounded-[12px] border border-warmborder bg-white p-0 text-ink shadow-modal w-[min(92vw,420px)] m-auto"
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-sienna-light text-sienna flex items-center justify-center shrink-0">
              <Radio className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="live-stream-modal-title" className="text-lg font-semibold text-ink">
                Live log streaming
              </h2>
              {fileName && (
                <p className="text-xs text-muted mt-0.5 truncate max-w-[260px]" title={fileName}>
                  {fileName}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-canvas transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-sienna"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p id="live-stream-modal-desc" className="mt-4 text-sm text-muted leading-relaxed">
          Do you want to enable live log streaming for this file?
        </p>

        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onConfirmNo}
            className="w-full sm:w-auto min-h-[44px] px-5 py-2 rounded-lg border border-stone text-ink bg-white hover:bg-canvas text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sienna"
          >
            No
          </button>
          <button
            ref={yesButtonRef}
            type="button"
            onClick={onConfirmYes}
            className="w-full sm:w-auto min-h-[44px] px-5 py-2 rounded-lg bg-sienna text-white hover:bg-sienna-hover text-sm font-medium transition-colors shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sienna"
          >
            Yes
          </button>
        </div>
      </div>
    </dialog>
  );
}
