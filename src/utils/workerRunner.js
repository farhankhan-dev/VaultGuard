import { parseLogContent } from './logParser';
import { analyzeLogs } from './threatDetector';

let workerInstance = null;
let requestCounter = 0;

function getWorker() {
  if (typeof Worker === 'undefined') return null;
  if (!workerInstance) {
    workerInstance = new Worker(new URL('../workers/logAnalyzer.worker.js', import.meta.url), {
      type: 'module',
    });
  }
  return workerInstance;
}

/**
 * Parses and analyzes raw CSV/JSON text in a background Web Worker when available,
 * keeping the UI responsive on large log files.
 */
export function analyzeTextInWorker(text, format, thresholds) {
  return new Promise((resolve, reject) => {
    const worker = getWorker();
    if (!worker) {
      try {
        const rows = parseLogContent(text, format);
        const analysis = analyzeLogs(rows, thresholds);
        resolve({ rows, analysis });
      } catch (err) {
        reject(err);
      }
      return;
    }

    const id = ++requestCounter;
    const handleMessage = (event) => {
      if (event.data?.id !== id) return;
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleError);
      if (event.data.ok) {
        resolve({ rows: event.data.rows, analysis: event.data.analysis });
      } else {
        reject(new Error(event.data.error || 'Unable to parse log file.'));
      }
    };

    const handleError = () => {
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleError);
      try {
        const rows = parseLogContent(text, format);
        const analysis = analyzeLogs(rows, thresholds);
        resolve({ rows, analysis });
      } catch (err) {
        reject(err);
      }
    };

    worker.addEventListener('message', handleMessage);
    worker.addEventListener('error', handleError);
    worker.postMessage({ id, text, format, thresholds });
  });
}
