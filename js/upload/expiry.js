// js/upload/expiry.js - Mirror lifetime estimation & expiry/warning status helper
const PROVIDER_TTL_DAYS = {
  catbox: 365,
  gofile: 10,
  zerox0: 30,
  ipfs: 3650
};

export function getProviderExpiry(provider, uploadedAt = Date.now()) {
  const key = String(provider || "mirror").toLowerCase();
  const days = PROVIDER_TTL_DAYS[key] || 30;
  const startMs = Number(uploadedAt) || Date.now();
  const expiresAt = startMs + days * 24 * 60 * 60 * 1000;

  return {
    provider: key,
    days,
    uploadedAt: startMs,
    expiresAt,
    expiresText: new Date(expiresAt).toISOString().slice(0, 10)
  };
}

export function checkMirrorExpiry(record = {}) {
  const provider = String(record.provider || record.type || "mirror").toLowerCase();
  const uploadedAt = Number(record.uploadedAt || Date.now());
  const ageDays = (Date.now() - uploadedAt) / (1000 * 60 * 60 * 24);

  if (provider === "gofile") {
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

  if (provider === "zerox0") {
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

  const configuredExpiresAt = Number(record.expiresAt || 0);
  if (configuredExpiresAt > 0 && Date.now() > configuredExpiresAt) {
    return { status: "EXPIRED", action: "SWITCH_TO_MIRROR", daysLeft: 0 };
  }

  return { status: "OK", action: "NONE" };
}
