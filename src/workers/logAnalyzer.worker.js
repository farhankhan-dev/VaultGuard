import { parseLogContent } from '../utils/logParser';
import { analyzeLogs } from '../utils/threatDetector';

self.onmessage = (event) => {
  const { id, text, format, thresholds } = event.data || {};
  try {
    const rows = parseLogContent(text, format);
    const analysis = analyzeLogs(rows, thresholds);
    self.postMessage({ id, ok: true, rows, analysis });
  } catch (err) {
    self.postMessage({
      id,
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to parse log file.',
    });
  }
};
