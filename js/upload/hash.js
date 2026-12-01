// js/upload/hash.js - Chunked SHA-256 with safe progress & zero-dep fallback
const CHUNK = 4 * 1024 * 1024;
const CRYPTO_SAFE_MAX_BYTES = 64 * 1024 * 1024; // 64MB cap for single-buffer Web Crypto digest

async function loadOptionalWasmHasher() {
  try {
    const mod = await import("hash-wasm");
    if (typeof mod?.createSHA256 === "function") {
      return await mod.createSHA256();
    }
  } catch {
    // Fallback to Web Crypto when hash-wasm is not installed/bundled
  }
  return null;
}

export async function sha256File(file, onProgress, signal) {
  if (!file || typeof file.size !== "number" || file.size <= 0) {
    throw new Error("Invalid file for hashing");
  }
  if (signal?.aborted) {
    throw new DOMException("Cancelled", "AbortError");
  }

  const hasher = await loadOptionalWasmHasher();
  if (hasher) {
    hasher.init();
    for (let start = 0; start < file.size; start += CHUNK) {
      if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
      const end = Math.min(file.size, start + CHUNK);
      const buf = await file.slice(start, end).arrayBuffer();
      hasher.update(new Uint8Array(buf));
      onProgress?.(Math.min(100, Math.round((end / file.size) * 100)));
      if (start > 0 && start % (CHUNK * 4) === 0) {
        await new Promise((r) => setTimeout(r, 0));
      }
    }
    if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
    onProgress?.(100);
    return hasher.digest("hex");
  }

  if (file.size > CRYPTO_SAFE_MAX_BYTES) {
    throw new Error("File >64MB requires hash-wasm for low-memory incremental SHA-256");
  }

  const combined = new Uint8Array(file.size);
  let cursor = 0;
  for (let start = 0; start < file.size; start += CHUNK) {
    if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
    const end = Math.min(file.size, start + CHUNK);
    const buf = await file.slice(start, end).arrayBuffer();
    combined.set(new Uint8Array(buf), cursor);
    cursor += end - start;
    onProgress?.(Math.min(100, Math.round((end / file.size) * 100)));
    if (start > 0 && start % (CHUNK * 4) === 0) {
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
  const digest = await crypto.subtle.digest("SHA-256", combined);
  onProgress?.(100);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
