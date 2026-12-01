// js/app-bootstrap.js - Lazy, fault-isolated page initializer with WeakMap guard & clean teardown
import { createSyncBridge } from "./p2p-sync.js";
import { createUploadController } from "./upload-controller.js";
import { createViewportController } from "./viewport-controller.js";

const activeInstances = new WeakMap();

export function initStarhubPage({
  scopeKey = null,
  uploadElements = {},
  syncConfig = {},
  viewportConfig = {},
  secretProvider = () => "",
  allowExecutables = false,
  eager = true,
  enableUpload = true,
  enableSync = true,
  enableViewport = true,
  onError
} = {}) {
  const guardKey =
    scopeKey && typeof scopeKey === "object"
      ? scopeKey
      : uploadElements?.fileInput && typeof uploadElements.fileInput === "object"
        ? uploadElements.fileInput
        : viewportConfig?.canvas && typeof viewportConfig.canvas === "object"
          ? viewportConfig.canvas
          : null;

  if (guardKey && activeInstances.has(guardKey)) {
    return activeInstances.get(guardKey);
  }

  let destroyed = false;
  let upload = null;
  let sync = null;
  let viewport = null;

  function reportError(subsystem, err) {
    if (typeof onError === "function") {
      try {
        onError({ subsystem, error: err });
      } catch {}
    } else {
      console.warn(`[Starhub] ${subsystem} failed:`, err);
    }
  }

  function tryInit(subsystem, fn) {
    try {
      return fn();
    } catch (err) {
      reportError(subsystem, err);
      return null;
    }
  }

  function mountUpload(overrideElements = {}) {
    if (destroyed) return null;
    if (upload) return upload;
    const merged = { ...uploadElements, ...overrideElements };
    if (!merged.fileInput && !merged.vaultEl) return null;
    upload = tryInit("upload", () =>
      createUploadController({ ...merged, secretProvider, allowExecutables })
    );
    return upload;
  }

  function mountSync(overrideConfig = {}) {
    if (destroyed) return null;
    if (sync) return sync;
    const merged = { ...syncConfig, ...overrideConfig, enabled: true };
    if (merged.enabled === false) return null;
    sync = tryInit("sync", () => createSyncBridge(merged));
    return sync;
  }

  function mountViewport(overrideConfig = {}) {
    if (destroyed) return null;
    if (viewport) return viewport;
    const merged = { ...viewportConfig, ...overrideConfig };
    if (!merged.canvas) return null;
    viewport = tryInit("viewport", () => createViewportController(merged));
    return viewport;
  }

  if (eager) {
    if (enableUpload) mountUpload();
    if (enableSync && syncConfig?.enabled !== false) mountSync();
    if (enableViewport) mountViewport();
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    try { upload?.destroy?.(); } catch (err) { reportError("upload.destroy", err); }
    try { sync?.destroy?.(); } catch (err) { reportError("sync.destroy", err); }
    try { viewport?.destroy?.(); } catch (err) { reportError("viewport.destroy", err); }
    upload = null;
    sync = null;
    viewport = null;
    if (guardKey) {
      activeInstances.delete(guardKey);
    }
  }

  const instance = {
    get upload() {
      return upload;
    },
    get sync() {
      return sync;
    },
    get viewport() {
      return viewport;
    },
    enableUploadLater(overrideElements = {}) {
      return mountUpload(overrideElements);
    },
    enableSyncLater(overrideConfig = {}) {
      return mountSync(overrideConfig);
    },
    enableViewportLater(overrideConfig = {}) {
      return mountViewport(overrideConfig);
    },
    destroy
  };

  if (guardKey) {
    activeInstances.set(guardKey, instance);
  }

  return instance;
}
