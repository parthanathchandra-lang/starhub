// js/upload/media.js - Image compression (1920px, 0.82) & chunked SHA-256 hashing
import { UPLOAD_LIMITS } from "./guards.js";

const COMPRESSIBLE_TYPES = new Set(["image/jpeg", "image/jpg", "image/webp", "image/png"]);
const CRYPTO_SINGLE_BUFFER_MAX = 64 * 1024 * 1024;

function throwIfAborted(signal) {
  if (signal?.aborted) {
    throw new DOMException("Operation cancelled", "AbortError");
  }
}

export async function compressIfImage(
  file,
  { maxDim = UPLOAD_LIMITS.imageMaxDim, quality = UPLOAD_LIMITS.imageQuality } = {}
) {
  if (!file || !COMPRESSIBLE_TYPES.has(String(file.type || "").toLowerCase())) {
    return file;
  }
  if (typeof document === "undefined" || typeof createImageBitmap !== "function") {
    return file;
  }
  if (file.size < 350 * 1024) {
    return file;
  }

  let bitmap = null;
  try {
    bitmap = await createImageBitmap(file);
    const { width, height } = bitmap;
    if (!width || !height) return file;

    const scale = Math.min(1, maxDim / Math.max(width, height));
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    if (scale === 1 && file.size < 1.5 * 1024 * 1024) {
      return file;
    }

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(bitmap, 0, 0, targetW, targetH);
    const outType = file.type === "image/png" ? "image/png" : "image/jpeg";
    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, outType, outType === "image/png" ? undefined : quality)
    );

    if (!blob || blob.size >= file.size) {
      return file;
    }

    return new File([blob], file.name, { type: blob.type || outType });
  } catch {
    return file;
  } finally {
    bitmap?.close?.();
  }
}

async function getOptionalIncrementalHasher() {
  try {
    const mod = await import("hash-wasm");
    if (typeof mod?.createSHA256 === "function") {
      const hasher = await mod.createSHA256();
      hasher.init();
      return hasher;
    }
  } catch {
    // Fallback to Web Crypto digest when hash-wasm is not present
  }
  return null;
}

export async function sha256File(file, onProgress, signal) {
  if (!file || typeof file.size !== "number" || file.size <= 0) {
    throw new Error("Invalid file for SHA-256 hashing");
  }
  throwIfAborted(signal);

  const chunkSize = UPLOAD_LIMITS.chunkSizeBytes;
  const wasmHasher = await getOptionalIncrementalHasher();

  if (wasmHasher) {
    for (let start = 0; start < file.size; start += chunkSize) {
      throwIfAborted(signal);
      const end = Math.min(file.size, start + chunkSize);
      const buf = await file.slice(start, end).arrayBuffer();
      wasmHasher.update(new Uint8Array(buf));
      onProgress?.(Math.min(100, Math.round((end / file.size) * 100)));
      if (start > 0 && start % (chunkSize * 4) === 0) {
        await new Promise((r) => setTimeout(r, 0));
      }
    }
    throwIfAborted(signal);
    onProgress?.(100);
    return wasmHasher.digest("hex");
  }

  if (file.size > CRYPTO_SINGLE_BUFFER_MAX) {
    throw new Error("File >64MB requires hash-wasm for bounded-memory SHA-256");
  }

  const combined = new Uint8Array(file.size);
  let cursor = 0;
  for (let start = 0; start < file.size; start += chunkSize) {
    throwIfAborted(signal);
    const end = Math.min(file.size, start + chunkSize);
    const buf = await file.slice(start, end).arrayBuffer();
    combined.set(new Uint8Array(buf), cursor);
    cursor += end - start;
    onProgress?.(Math.min(100, Math.round((end / file.size) * 100)));
    if (start > 0 && start % (chunkSize * 4) === 0) {
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  throwIfAborted(signal);
  const digest = await crypto.subtle.digest("SHA-256", combined);
  onProgress?.(100);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
