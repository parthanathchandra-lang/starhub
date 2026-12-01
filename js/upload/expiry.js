// js/upload/expiry.js - Mirror lifetime estimation & expiry/warning status helper
const PROVIDER_TTL_DAYS = {
  catbox: null,        // No fixed expiry; can still be removed if reported/inactive
  gofile: 10,          // Inactive files expire after ~10 days on free tier
  zerox0: 30,          // Size/age-dependent (~30 days for larger files)
  ipfs: null,          // Pinned = no fixed expiry; unpinned = ~2 days on public gateways
  ipfs_unpinned: 2,
  ipfs_pinned: null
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
    if (ageDays >= 10) {
      return { status: "EXPIRED", action: "SWITCH_TO_MIRROR", daysLeft: 0 };
    }
    if (ageDays >= 8) {
      return {
        status: "EXPIRING_SOON",
        action: "RE-UPLOAD_RECOMMENDED",
        daysLeft: Math.max(0, Number((10 - ageDays).toFixed(1)))
      };
    }
  }

  if (provider === "zerox0" && hasUploadedAt) {
    if (ageDays >= 30) {
      return { status: "EXPIRED", action: "SWITCH_TO_MIRROR", daysLeft: 0 };
    }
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
