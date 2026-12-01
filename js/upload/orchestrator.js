// js/upload/orchestrator.js - 5-Layer Upload Orchestrator (Non-numbered naming standard)
import { validateFile } from "./check.js";
import { compressIfImage } from "./compress.js";
import { sha256File } from "./hash.js";
import { pickUploadPath, validateMirrors, pinManifestViaServer } from "./server-client.js";
import { uploadToAllMirrors } from "./mirror.js";
import { getProviderExpiry } from "./expiry.js";
import { classifyError } from "./fallback.js";

const VAULT_KEY = "starhub_upload_vault_v1";
let activeUploadLock = false;

export async function uploadFileSmart(file, { secret = "", signal, onStatus, onProgress } = {}) {
  if (activeUploadLock) {
    throw new Error("An upload is already in progress");
  }
  if (signal?.aborted) {
    throw new DOMException("Cancelled", "AbortError");
  }
  activeUploadLock = true;

  try {
    onStatus?.("Checking...");
    const check = validateFile(file);
    if (!check?.ok) {
      throw new Error(check?.reason || "File validation failed");
    }
    const safeFile = new File([file], check.cleanName || file.name || "upload.bin", {
      type: file.type || "application/octet-stream"
    });

    onStatus?.("Compressing...");
    const prepared = await compressIfImage(safeFile);
    if (signal?.aborted) {
      throw new DOMException("Cancelled", "AbortError");
    }

    const route = pickUploadPath(prepared);
    if (route.path === "blocked") {
      throw new Error(route.reason);
    }

    onStatus?.("Hashing...");
    const sha256 = await sha256File(prepared, onProgress, signal);

    onStatus?.(`Uploading (${route.path})...`);
    const rawMirrors = await uploadToAllMirrors(prepared, {
      route,
      path: route,
      sha256,
      signal,
      onStatus
    });
    let mirrors = Array.isArray(rawMirrors) ? rawMirrors : [];

    try {
      const v = await validateMirrors({ storages: mirrors, sha256, signal });
      if (Array.isArray(v?.mirrors) && v.mirrors.length > 0) {
        mirrors = v.mirrors;
      }
    } catch (e) {
      if (signal?.aborted || e?.name === "AbortError") throw e;
    }

    const uploadedAt = Date.now();
    const enriched = mirrors.map((m) => {
      const provider = String(m?.provider || m?.type || "mirror").toLowerCase();
      return {
        ...m,
        provider,
        uploadedAt,
        ...getProviderExpiry(provider, uploadedAt, { pinned: provider === "ipfs" })
      };
    });

    let pin = null;
    if (secret) {
      onStatus?.("Pinning...");
      try {
        pin = await pinManifestViaServer(
          {
            sha256,
            name: prepared.name,
            size: prepared.size,
            mirrors: enriched,
            uploadedAt
          },
          { name: prepared.name, secret, signal }
        );
      } catch (e) {
        console.warn("Pin failed, mirrors safe:", classifyError(e));
      }
    }

    const record = {
      sha256,
      name: prepared.name,
      size: prepared.size,
      route: route.path,
      mirrors: enriched,
      pin: pin ? { cid: pin.cid, url: pin.url } : null,
      uploadedAt
    };

    try {
      const old = JSON.parse(localStorage.getItem(VAULT_KEY) || "[]");
      localStorage.setItem(
        VAULT_KEY,
        JSON.stringify([record, ...(Array.isArray(old) ? old : [])].slice(0, 50))
      );
    } catch {}

    onStatus?.("Complete");
    return { ok: true, ...record };
  } catch (e) {
    if (e?.name === "AbortError") throw e;
    const c = classifyError(e);
    const baseMessage = e?.message || "Upload failed";
    throw new Error(`${baseMessage} [${c.action}: ${c.reason}]`);
  } finally {
    activeUploadLock = false;
  }
}
