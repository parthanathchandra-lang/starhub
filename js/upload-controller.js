// js/upload-controller.js - Upload UI controller with atomic/lease locking, clean lifecycle & retry
import { uploadFileSmart } from "./upload/orchestrator.js";
import { checkMirrorExpiry, loadVaultRecords } from "./upload/state.js";

const CROSS_TAB_LOCK_KEY = "starhub_upload_lease_v1";
const LEASE_TTL_MS = 30000;

function acquireCrossTabLease(leaseId) {
  try {
    if (typeof localStorage === "undefined") return false;
    const now = Date.now();
    const raw = JSON.parse(localStorage.getItem(CROSS_TAB_LOCK_KEY) || "null");
    if (raw && raw.leaseId !== leaseId && now - Number(raw.ts || 0) < LEASE_TTL_MS) {
      return false;
    }
    localStorage.setItem(CROSS_TAB_LOCK_KEY, JSON.stringify({ leaseId, ts: now }));
    return true;
  } catch {
    return false;
  }
}

function releaseCrossTabLease(leaseId) {
  try {
    if (typeof localStorage === "undefined") return;
    const raw = JSON.parse(localStorage.getItem(CROSS_TAB_LOCK_KEY) || "null");
    if (raw && raw.leaseId === leaseId) {
      localStorage.removeItem(CROSS_TAB_LOCK_KEY);
    }
  } catch {}
}

function summarizeMirrorsExpiry(mirrors) {
  if (!Array.isArray(mirrors) || mirrors.length === 0) return "OK";
  const statuses = mirrors.map((m) => checkMirrorExpiry(m)?.status || "OK");
  if (statuses.every((s) => s === "EXPIRED")) return "EXPIRED";
  if (statuses.some((s) => s === "EXPIRING_SOON")) return "EXPIRING_SOON";
  return "OK";
}

function pickBestMirrorLink(mirrors) {
  if (!Array.isArray(mirrors) || mirrors.length === 0) return null;
  return (
    mirrors.find((m) => m?.url && checkMirrorExpiry(m)?.status !== "EXPIRED") ||
    mirrors.find((m) => m?.url) ||
    null
  );
}

export function createUploadController({
  fileInput,
  cancelBtn,
  statusEl,
  progressEl,
  resultEl,
  vaultEl,
  secretProvider = () => "",
  allowExecutables = false
} = {}) {
  let currentAbort = null;
  let currentLeaseId = null;
  let activeHeartbeat = null;
  let destroyed = false;
  let lastFile = null;
  const tabOwnerId = `tab_${Math.random().toString(36).slice(2, 10)}`;

  function stopHeartbeat() {
    if (activeHeartbeat) {
      clearInterval(activeHeartbeat);
      activeHeartbeat = null;
    }
  }

  function setStatus(text) {
    if (!destroyed && statusEl) statusEl.textContent = text;
  }

  function setProgress(info) {
    if (destroyed || !progressEl) return;
    const pct = typeof info === "number" ? info : Number(info?.percent || 0);
    const clamped = Math.min(100, Math.max(0, pct));
    if ("value" in progressEl) {
      const max = Number(progressEl.max) || 100;
      progressEl.value = Math.round((clamped / 100) * max);
    } else {
      progressEl.textContent = `${clamped}%`;
    }
  }

  function renderVault() {
    if (!vaultEl) return;
    const records = loadVaultRecords();
    vaultEl.replaceChildren();

    if (!records.length) {
      const empty = document.createElement("p");
      empty.textContent = "No recent uploads in local vault.";
      vaultEl.appendChild(empty);
      return;
    }

    const list = document.createElement("ul");
    for (const item of records) {
      const li = document.createElement("li");
      const mirrors = Array.isArray(item.mirrors) ? item.mirrors : [];
      const bestStatus = summarizeMirrorsExpiry(mirrors);
      const bestMirror = pickBestMirrorLink(mirrors);

      const title = document.createElement("strong");
      title.textContent = `${item.name || "Unnamed file"} (${item.route || "upload"})`;
      li.appendChild(title);

      const badge = document.createElement("span");
      badge.textContent = ` — ${bestStatus}`;
      li.appendChild(badge);

      if (bestMirror?.url) {
        const link = document.createElement("a");
        link.href = bestMirror.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = " [Open]";
        li.appendChild(link);
      }

      list.appendChild(li);
    }
    vaultEl.appendChild(list);
  }

  async function executeWithLease(file, myAbort, myLeaseId, useFallbackLease) {
    stopHeartbeat();
    if (useFallbackLease) {
      activeHeartbeat = setInterval(() => {
        if (!destroyed && currentLeaseId === myLeaseId) {
          acquireCrossTabLease(myLeaseId);
        }
      }, 10000);
    }

    try {
      setProgress(0);
      const rawSecret = typeof secretProvider === "function" ? await secretProvider() : "";
      const secret = typeof rawSecret === "string" ? rawSecret : "";

      const res = await uploadFileSmart(file, {
        secret,
        signal: myAbort.signal,
        allowExecutables,
        onStatus: setStatus,
        onProgress: setProgress
      });

      if (!destroyed && resultEl) {
        const urls = (res.mirrors || []).map((m) => `${m.provider}: ${m.url}`).join(" | ");
        resultEl.textContent = urls || "Uploaded";
      }
      if (!destroyed) {
        renderVault();
      }
      return res;
    } catch (err) {
      const message =
        err?.name === "AbortError" ? "Upload cancelled" : err?.message || "Upload failed";
      setStatus(message);
      if (!destroyed && resultEl) {
        resultEl.textContent = message;
      }
      return null;
    } finally {
      stopHeartbeat();
      if (currentAbort === myAbort) {
        currentAbort = null;
      }
      if (currentLeaseId === myLeaseId) {
        if (useFallbackLease) {
          releaseCrossTabLease(myLeaseId);
        }
        currentLeaseId = null;
      }
      if (fileInput) {
        fileInput.value = "";
      }
    }
  }

  async function startUpload(file) {
    if (!file || destroyed) return null;
    lastFile = file;

    if (currentAbort) {
      currentAbort.abort();
    }

    const myAbort = new AbortController();
    const myLeaseId = `${tabOwnerId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    currentAbort = myAbort;
    currentLeaseId = myLeaseId;

    const hasWebLocks = typeof navigator !== "undefined" && typeof navigator.locks?.request === "function";
    if (hasWebLocks) {
      try {
        return await navigator.locks.request(
          "starhub-upload",
          { signal: myAbort.signal },
          () => executeWithLease(file, myAbort, myLeaseId, false)
        );
      } catch (err) {
        if (err?.name === "AbortError") {
          if (currentAbort === myAbort) currentAbort = null;
          if (currentLeaseId === myLeaseId) currentLeaseId = null;
          setStatus("Upload cancelled");
          return null;
        }
        // Fallback to lease lock if Web Locks throws an unexpected environment error
      }
    }

    if (!acquireCrossTabLease(myLeaseId)) {
      if (currentAbort === myAbort) currentAbort = null;
      if (currentLeaseId === myLeaseId) currentLeaseId = null;
      const msg = "Another browser tab is currently running an upload";
      setStatus(msg);
      if (resultEl) resultEl.textContent = msg;
      return null;
    }

    return executeWithLease(file, myAbort, myLeaseId, true);
  }

  function onFileChange() {
    const file = fileInput?.files?.[0];
    if (file) {
      startUpload(file);
    }
  }

  function onCancel() {
    currentAbort?.abort();
  }

  fileInput?.addEventListener("change", onFileChange);
  cancelBtn?.addEventListener("click", onCancel);
  renderVault();

  return {
    startUpload,
    retry() {
      return lastFile ? startUpload(lastFile) : null;
    },
    cancel() {
      currentAbort?.abort();
    },
    renderVault,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stopHeartbeat();
      fileInput?.removeEventListener("change", onFileChange);
      cancelBtn?.removeEventListener("click", onCancel);
      currentAbort?.abort();
      if (currentLeaseId) {
        releaseCrossTabLease(currentLeaseId);
      }
      currentAbort = null;
      currentLeaseId = null;
    }
  };
}
