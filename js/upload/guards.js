// js/upload/guards.js - File check, extension allow/block rules, and upload path routing
export const UPLOAD_LIMITS = {
  directMaxBytes: 200 * 1024 * 1024,      // 200MB max direct client upload
  serverRelayMaxBytes: 10 * 1024 * 1024,  // 10MB max server relay (/api/upload?action=zerox0)
  manifestMaxBytes: 1024 * 1024,          // 1MB max IPFS JSON manifest
  validateMaxBytes: 256 * 1024,           // 256KB max mirror validation payload
  maxParallel: 2,                         // Max 2 parallel uploads
  maxRetries: 1,                          // Max 1 retry per transient failure
  chunkSizeBytes: 4 * 1024 * 1024,        // 4MB sequential chunk size
  imageMaxDim: 1920,                      // 1920px max image dimension
  imageQuality: 0.82                      // 0.82 lossy image quality
};

const BLOCKED_EXTENSIONS = new Set([
  "exe", "msi", "bat", "cmd", "com", "scr", "pif", "vbs", "vbe",
  "js", "jse", "wsf", "wsh", "ps1", "psm1", "sh", "apk", "jar", "app"
]);

export function sanitizeFileName(rawName = "upload.bin") {
  const cleaned = String(rawName || "upload.bin")
    .split(/[\\/]/).pop()
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/^\.+/, "")
    .slice(0, 120);
  return cleaned || "upload.bin";
}

export function getExtension(filename = "") {
  const parts = String(filename).toLowerCase().split(".");
  return parts.length > 1 ? parts.pop() : "";
}

export function validateFile(file, { allowExecutables = false } = {}) {
  if (!file || typeof file.size !== "number" || file.size <= 0) {
    return { ok: false, reason: "Invalid or empty file", cleanName: "file.bin" };
  }
  if (file.size > UPLOAD_LIMITS.directMaxBytes) {
    return {
      ok: false,
      reason: "File exceeds 200MB maximum upload limit",
      cleanName: sanitizeFileName(file.name)
    };
  }
  const cleanName = sanitizeFileName(file.name);
  const ext = getExtension(cleanName);
  if (!allowExecutables && ext && BLOCKED_EXTENSIONS.has(ext)) {
    return {
      ok: false,
      reason: `Blocked file extension (.${ext})`,
      cleanName
    };
  }
  return { ok: true, reason: "OK", cleanName, ext };
}

export function pickUploadPath(file) {
  if (!file) {
    return { path: "none", reason: "No file provided", useServer: false, directProviders: [] };
  }
  if (file.size > UPLOAD_LIMITS.directMaxBytes) {
    return {
      path: "blocked",
      reason: "File >200MB is not supported",
      useServer: false,
      directProviders: []
    };
  }
  if (file.size > UPLOAD_LIMITS.serverRelayMaxBytes) {
    return {
      path: "direct-only",
      reason: "File >10MB skips server relay and uses direct mirrors only",
      useServer: false,
      directProviders: ["catbox", "gofile"]
    };
  }
  return {
    path: "direct-plus-server",
    reason: "File <=10MB supports direct mirrors and server 0x0.st relay",
    useServer: true,
    directProviders: ["catbox", "gofile"]
  };
}
