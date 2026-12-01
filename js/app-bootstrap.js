// js/app-bootstrap.js - Lazy, fault-isolated page initializer with clean teardown
import { createSyncBridge } from "./p2p-sync.js";
import { createUploadController } from "./upload-controller.js";
import { createViewportController } from "./viewport-controller.js";

export function initStarhubPage({
  uploadElements = {},
  syncConfig = {},
  viewportConfig = {},
  secretProvider = () => "",
  allowExecutables = false,
  enableSync = true,
  enableViewport = true
} = {}) {
  let destroyed = false;
  let upload = null;
  let sync = null;
  let viewport = null;

  try {
    if (uploadElements.fileInput || uploadElements.vaultEl) {
      upload = createUploadController({ ...uploadElements, secretProvider, allowExecutables });
    }
  } catch (err) {
    console.warn("[Starhub] Upload init failed:", err);
  }

  try {
    if (enableSync && syncConfig?.enabled !== false) {
      sync = createSyncBridge(syncConfig);
    }
  } catch (err) {
    console.warn("[Starhub] Sync init failed:", err);
  }

  try {
    if (enableViewport && viewportConfig?.canvas) {
      viewport = createViewportController(viewportConfig);
    }
  } catch (err) {
    console.warn("[Starhub] Viewport init failed:", err);
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    try { upload?.destroy?.(); } catch {}
    try { sync?.destroy?.(); } catch {}
    try { viewport?.destroy?.(); } catch {}
    upload = null;
    sync = null;
    viewport = null;
  }

  return {
    get upload() { return upload; },
    get sync() { return sync; },
    get viewport() { return viewport; },
    destroy,
    enableSyncLater(config = {}) {
      if (destroyed) return null;
      if (sync) return sync;
      sync = createSyncBridge({ ...syncConfig, ...config, enabled: true });
      return sync;
    }
  };
}
