// js/upload/upload-orchestrator.js - 5-Layer Upload Orchestrator
// Flow: [1. Check] -> [2. Pick Path] -> [3. Mirror Upload] -> [4. Optional Pin] -> [5. Local Vault + Expiry]

export const UPLOAD_LIMITS = {
  directMaxBytes: 200 * 1024 * 1024,      // 200MB client direct cap
  serverRelayMaxBytes: 10 * 1024 * 1024,  // 10MB server relay cap (/api/upload?action=zerox0)
  manifestMaxBytes: 1024 * 1024,          // 1MB IPFS JSON manifest cap
  validateMaxBytes: 256 * 1024,           // 256KB mirror validation payload cap
  maxParallel: 2,                         // Max 2 concurrent uploads
  maxRetries: 1,                          // Max 1 retry on transient error
  chunkSizeBytes: 4 * 1024 * 1024,        // 4MB sequential hash slice
  imageMaxDim: 1920,                      // 1920px max dimension
  imageQuality: 0.82                      // 0.82 lossy quality
};

let activeUploadLock = false;

function throwIfAborted(signal) {
  if (signal?.aborted) {
    throw new DOMException("Upload cancelled by user", "AbortError");
  }
}

function defaultCheckFile(file) {
  if (!file || typeof file.size !== "number" || file.size <= 0) {
    return { ok: false, reason: "Invalid or empty file", cleanName: "file.bin" };
  }
  if (file.size > UPLOAD_LIMITS.directMaxBytes) {
    return {
      ok: false,
      reason: "File exceeds 200MB direct upload limit",
      cleanName: file.name || "file.bin"
    };
  }
  const cleanName = String(file.name || "upload.bin")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(0, 120) || "upload.bin";
  return { ok: true, reason: "OK", cleanName };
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
      reason: "File >10MB skips server relay; uses direct providers only",
      useServer: false,
      directProviders: ["catbox", "gofile"]
    };
  }
  return {
    path: "direct-plus-server",
    reason: "File <=10MB supports direct providers and server 0x0.st relay",
    useServer: true,
    directProviders: ["catbox", "gofile"]
  };
}

export async function computeSha256Chunked(file, onProgress, signal) {
  const view = new Uint8Array(file.size);
  let offset = 0;

  for (let start = 0; start < file.size; start += UPLOAD_LIMITS.chunkSizeBytes) {
    throwIfAborted(signal);
    const end = Math.min(file.size, start + UPLOAD_LIMITS.chunkSizeBytes);
    const buf = await file.slice(start, end).arrayBuffer();
    view.set(new Uint8Array(buf), offset);
    offset += end - start;

    onProgress?.(Math.min(100, Math.round((end / file.size) * 100)));
    if (start > 0 && start % (UPLOAD_LIMITS.chunkSizeBytes * 4) === 0) {
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  throwIfAborted(signal);
  const digest = await crypto.subtle.digest("SHA-256", view);
  onProgress?.(100);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function saveUploadVaultRecord(record) {
  try {
    if (typeof localStorage === "undefined") return;
    const key = "starhub_upload_vault_v1";
    const existing = JSON.parse(localStorage.getItem(key) || "[]");
    const list = Array.isArray(existing) ? existing : [];
    list.unshift(record);
    localStorage.setItem(key, JSON.stringify(list.slice(0, 50)));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

/**
 * Orchestrates Layers 1-5 using caller-supplied or default adapters so it works
 * cleanly with your existing js/upload/* modules without hardcoding secret keys.
 */
export async function uploadFileSmart(
  file,
  {
    secret = "",
    signal,
    onStatus,
    onProgress,
    checkFn = defaultCheckFile,
    compressFn = async (f) => f,
    uploadMirrorsFn,
    validateMirrorsFn,
    pinManifestFn,
    expiryFn
  } = {}
) {
  if (activeUploadLock) {
    throw new Error("An upload is already in progress");
  }
  activeUploadLock = true;

  try {
    throwIfAborted(signal);

    // Layer 1: Check & sanitize
    onStatus?.("Checking file...");
    const check = await checkFn(file);
    if (!check?.ok) {
      throw new Error(check?.reason || "File failed validation");
    }
    const safeFile = new File([file], check.cleanName || file.name || "upload.bin", {
      type: file.type || "application/octet-stream"
    });

    throwIfAborted(signal);
    onStatus?.("Preparing file...");
    const preparedFile = await compressFn(safeFile);

    // Layer 2: Pick path & compute hash
    const route = pickUploadPath(preparedFile);
    if (route.path === "blocked") {
      throw new Error(route.reason);
    }

    onStatus?.("Hashing file...");
    const sha256 = await computeSha256Chunked(preparedFile, onProgress, signal);

    // Layer 3: Upload to mirrors (max 2 parallel / max 1 retry handled inside uploadMirrorsFn)
    throwIfAborted(signal);
    if (typeof uploadMirrorsFn !== "function") {
      throw new Error("Missing uploadMirrorsFn adapter");
    }
    onStatus?.(`Uploading (${route.path})...`);
    const rawMirrors = await uploadMirrorsFn(preparedFile, {
      route,
      sha256,
      signal,
      onStatus,
      onProgress
    });

    let mirrors = Array.isArray(rawMirrors) ? rawMirrors : [];
    if (typeof validateMirrorsFn === "function" && mirrors.length > 0) {
      try {
        const validated = await validateMirrorsFn({ storages: mirrors, sha256, signal });
        if (Array.isArray(validated?.mirrors) && validated.mirrors.length > 0) {
          mirrors = validated.mirrors;
        }
      } catch (err) {
        if (signal?.aborted || err?.name === "AbortError") throw err;
      }
    }

    const uploadedAt = Date.now();
    const enrichedMirrors = mirrors.map((m) => {
      const provider = String(m?.provider || m?.type || "mirror").toLowerCase();
      const expiryInfo =
        typeof expiryFn === "function"
          ? expiryFn(provider, uploadedAt, { pinned: provider === "ipfs" })
          : {};
      return { ...m, provider, uploadedAt, ...expiryInfo };
    });

    // Layer 4: Optional admin/creator IPFS manifest pin (never hardcoded in client)
    let pin = null;
    if (secret && typeof pinManifestFn === "function") {
      throwIfAborted(signal);
      onStatus?.("Pinning manifest...");
      pin = await pinManifestFn(
        {
          sha256,
          name: preparedFile.name,
          size: preparedFile.size,
          mirrors: enrichedMirrors,
          uploadedAt
        },
        { name: preparedFile.name, secret, signal }
      );
    }

    // Layer 5: Save local vault record (no secrets stored)
    const record = {
      sha256,
      name: preparedFile.name,
      size: preparedFile.size,
      route: route.path,
      mirrors: enrichedMirrors,
      pin: pin ? { cid: pin.cid, url: pin.url } : null,
      uploadedAt
    };
    saveUploadVaultRecord(record);

    onStatus?.("Complete");
    return { ok: true, ...record };
  } finally {
    activeUploadLock = false;
  }
}
