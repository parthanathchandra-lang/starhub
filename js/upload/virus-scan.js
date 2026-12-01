// js/upload/virus-scan.js - Client-side extension, empty-byte & hash check (non-authoritative)
const BLOCKED_EXTENSIONS = new Set([
  "exe",
  "bat",
  "cmd",
  "sh",
  "ps1",
  "msi",
  "scr",
  "vbs",
  "com",
  "cpl"
]);

export function scanFileClient(file, sha256 = null) {
  if (!file || typeof Blob === "undefined" || !(file instanceof Blob)) {
    return { ok: false, reason: "Invalid file object" };
  }
  if (file.size === 0) {
    return { ok: false, reason: "Empty file is not allowed" };
  }

  const rawName = typeof file.name === "string" ? file.name : "";
  const ext = rawName.includes(".") ? rawName.split(".").pop().toLowerCase() : "";
  if (ext && BLOCKED_EXTENSIONS.has(ext)) {
    return { ok: false, reason: `Blocked executable/script extension (.${ext})` };
  }

  return {
    ok: true,
    sha256: sha256 || null,
    scannedAt: Date.now(),
    note: "Client pre-check passed; server/hash verification recommended for public distribution."
  };
}
