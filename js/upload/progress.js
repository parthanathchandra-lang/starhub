// js/upload/progress.js - Upload progress, transfer speed & ETA calculator
export function createUploadProgress(onUpdate) {
  const startedAt = Date.now();

  return {
    update(loadedBytes, totalBytes) {
      const safeLoaded = Math.max(0, Number(loadedBytes) || 0);
      const safeTotal = Math.max(0, Number(totalBytes) || 0);
      const elapsedSec = Math.max(0.05, (Date.now() - startedAt) / 1000);
      const speedBps = Math.round(safeLoaded / elapsedSec);
      const remainingBytes = Math.max(0, safeTotal - safeLoaded);
      const etaSec = speedBps > 0 ? Math.ceil(remainingBytes / speedBps) : 0;
      const percent = safeTotal > 0 ? Math.min(100, Math.round((safeLoaded / safeTotal) * 100)) : 0;

      const speedText =
        speedBps >= 1024 * 1024
          ? `${(speedBps / (1024 * 1024)).toFixed(1)} MB/s`
          : `${Math.max(1, Math.round(speedBps / 1024))} KB/s`;

      const etaText =
        etaSec >= 60
          ? `${Math.floor(etaSec / 60)}m ${etaSec % 60}s`
          : `${etaSec}s`;

      onUpdate?.({
        loaded: safeLoaded,
        total: safeTotal,
        percent,
        speedBps,
        speedText,
        etaSec,
        etaText
      });
    }
  };
}
