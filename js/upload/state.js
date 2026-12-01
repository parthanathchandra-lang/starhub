// js/upload/state.js - Provider expiry/TTL, byte/percent progress, error classifier & local vault
const VAULT_STORAGE_KEY = "starhub_upload_vault_v1";

const PROVIDER_TTL_DAYS = {
  catbox: null,
  gofile: 10,
  zerox0: 30,
  ipfs: null,
  ipfs_pinned: null,
  ipfs_unpinned: 2
};

export function getProviderExpiry(provider, uploadedAt = Date.now(), { pinned = false } = {}) {
  const key = String(provider || "mirror").toLowerCase();
  const startMs = Number(uploadedAt) || Date.now();

  let days;
  if (key === "ipfs") {
    days = pinned ? null : 2;
  } else if (Object.prototype.hasOwnProperty.call(PROVIDER_TTL_DAYS, key)) {
    days = PROVIDER_TTL_DAYS[key];
  } else {
    days = 30;
  }

  if (days === null) {
    return {
      provider: key,
      days: null,
      pinned: key.startsWith("ipfs") ? Boolean(pinned) : null,
      uploadedAt: startMs,
      expiresAt: null,
      expiresText: key === "ipfs" && pinned ? "Pinned (No fixed expiry)" : "No fixed expiry"
    };
  }

  const expiresAt = startMs + days * 24 * 60 * 60 * 1000;
  return {
    provider: key,
    days,
    pinned: key.startsWith("ipfs") ? Boolean(pinned) : null,
    uploadedAt: startMs,
    expiresAt,
    expiresText: new Date(expiresAt).toISOString().slice(0, 10)
  };
}

export function checkMirrorExpiry(record = {}) {
  const provider = String(record.provider || record.type || "mirror").toLowerCase();
  const uploadedAt = Number(record.uploadedAt || 0);
  const hasUploadedAt = Number.isFinite(uploadedAt) && uploadedAt > 0;
  const ageDays = hasUploadedAt ? (Date.now() - uploadedAt) / (1000 * 60 * 60 * 24) : 0;

  if (provider === "gofile" && hasUploadedAt) {
    if (ageDays >= 10) return { status: "EXPIRED", action: "SWITCH_TO_MIRROR", daysLeft: 0 };
    if (ageDays >= 8) {
      return {
        status: "EXPIRING_SOON",
        action: "RE-UPLOAD_RECOMMENDED",
        daysLeft: Math.max(0, Number((10 - ageDays).toFixed(1)))
      };
    }
  }

  if (provider === "zerox0" && hasUploadedAt) {
    if (ageDays >= 30) return { status: "EXPIRED", action: "SWITCH_TO_MIRROR", daysLeft: 0 };
    if (ageDays >= 25) {
      return {
        status: "EXPIRING_SOON",
        action: "RE-UPLOAD_RECOMMENDED",
        daysLeft: Math.max(0, Number((30 - ageDays).toFixed(1)))
      };
    }
  }

  if (provider === "ipfs" && record.pinned === false && hasUploadedAt && ageDays >= 2) {
    return { status: "EXPIRED", action: "SWITCH_TO_MIRROR", daysLeft: 0 };
  }

  const configuredExpiresAt =
    record.expiresAt === null || record.expiresAt === undefined ? 0 : Number(record.expiresAt);
  if (configuredExpiresAt > 0 && Date.now() > configuredExpiresAt) {
    return { status: "EXPIRED", action: "SWITCH_TO_MIRROR", daysLeft: 0 };
  }

  return { status: "OK", action: "NONE" };
}

export function createProgressTracker(onProgress) {
  let startedAt = Date.now();
  let lastPercent = 0;

  return {
    reset() {
      startedAt = Date.now();
      lastPercent = 0;
    },
    updateBytes(loadedBytes, totalBytes) {
      const total = Math.max(0, Number(totalBytes) || 0);
      const loaded = Math.min(total, Math.max(0, Number(loadedBytes) || 0));
      const pct = total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 0;
      lastPercent = Math.max(lastPercent, pct);

      const elapsedSec = Math.max(0.1, (Date.now() - startedAt) / 1000);
      const bytesPerSec = Math.round(loaded / elapsedSec);
      const remainingBytes = Math.max(0, total - loaded);
      const etaSec = bytesPerSec > 0 ? Math.ceil(remainingBytes / bytesPerSec) : null;

      onProgress?.({
        mode: "bytes",
        percent: lastPercent,
        loadedBytes: loaded,
        totalBytes: total,
        bytesPerSec,
        etaSec
      });
    },
    updatePercent(percent) {
      const pct = Math.min(100, Math.max(0, Math.round(Number(percent) || 0)));
      lastPercent = Math.max(lastPercent, pct);
      onProgress?.({
        mode: "percent",
        percent: lastPercent,
        loadedBytes: null,
        totalBytes: null,
        bytesPerSec: null,
        etaSec: null
      });
    }
  };
}

export function classifyError(err) {
  const msg = String(err?.message || err || "").toLowerCase();
  if (err?.name === "AbortError" || msg.includes("cancel") || msg.includes("abort")) {
    return { action: "CANCELLED", reason: "Aborted by user or timeout" };
  }
  if (msg.includes("413") || msg.includes("exceeds") || msg.includes(">200mb") || msg.includes(">1mb")) {
    return { action: "RESIZE_OR_SPLIT", reason: "Payload or file exceeds size limit" };
  }
  if (msg.includes("401") || msg.includes("unauthorized") || msg.includes("secret")) {
    return { action: "CHECK_AUTH", reason: "Missing or invalid upload secret" };
  }
  if (msg.includes("429") || msg.includes("rate")) {
    return { action: "WAIT_RETRY", reason: "Rate limit reached" };
  }
  return { action: "RETRY_MIRROR", reason: "Transient network or upstream error" };
}

export function saveVaultRecord(record) {
  try {
    if (typeof localStorage === "undefined" || !record) return;
    const raw = JSON.parse(localStorage.getItem(VAULT_STORAGE_KEY) || "[]");
    const list = Array.isArray(raw) ? raw : [];
    list.unshift(record);
    localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(list.slice(0, 50)));
  } catch {}
}

export function loadVaultRecords() {
  try {
    if (typeof localStorage === "undefined") return [];
    const raw = JSON.parse(localStorage.getItem(VAULT_STORAGE_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}
