// js/upload/chunk.js - File validation, chunk slicing & streaming SHA-256 hashing
export function validateFile(file, { maxSize = 200 * 1024 * 1024, allowedTypes = null } = {}) {
  if (!file || typeof Blob === "undefined" || !(file instanceof Blob)) {
    return { ok: false, error: "Valid file or Blob required" };
  }
  if (file.size === 0) {
    return { ok: false, error: "Empty file is not allowed" };
  }
  if (file.size > maxSize) {
    return {
      ok: false,
      error: `File exceeds max limit (${Math.round(maxSize / (1024 * 1024))}MB)`
    };
  }
  if (Array.isArray(allowedTypes) && allowedTypes.length > 0 && file.type) {
    const matched = allowedTypes.some((prefix) => file.type.startsWith(prefix));
    if (!matched) {
      return { ok: false, error: `Unsupported MIME type: ${file.type}` };
    }
  }
  return {
    ok: true,
    size: file.size,
    type: file.type || "application/octet-stream",
    name: typeof file.name === "string" && file.name ? file.name : "upload.bin"
  };
}

export async function computeSha256Hex(input) {
  if (!globalThis.crypto?.subtle) {
    return null;
  }

  let buffer;
  if (input instanceof ArrayBuffer) {
    buffer = input;
  } else if (ArrayBuffer.isView(input)) {
    buffer = input.buffer.slice(input.byteOffset, input.byteOffset + input.byteLength);
  } else if (typeof input === "string") {
    buffer = new TextEncoder().encode(input).buffer;
  } else if (input && typeof input.arrayBuffer === "function") {
    buffer = await input.arrayBuffer();
  } else {
    throw new Error("Unsupported input type for SHA-256");
  }

  const digest = await globalThis.crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function sliceFileIntoChunks(file, chunkSizeBytes = 2 * 1024 * 1024) {
  if (!file || typeof file.size !== "number" || typeof file.slice !== "function") {
    throw new Error("Valid File or Blob required for chunking");
  }

  const safeSize = Math.max(64 * 1024, Number(chunkSizeBytes) || 2 * 1024 * 1024);
  const chunks = [];
  let index = 0;

  for (let offset = 0; offset < file.size; offset += safeSize) {
    const end = Math.min(file.size, offset + safeSize);
    chunks.push({
      index,
      start: offset,
      end,
      size: end - offset,
      blob: file.slice(offset, end),
      done: false
    });
    index += 1;
  }

  return chunks;
}

export async function hashFileStreaming(file, chunkSize = 4 * 1024 * 1024, onProgress) {
  if (!file || typeof file.slice !== "function") {
    throw new Error("Valid File or Blob required for streaming hash");
  }

  const chunks = sliceFileIntoChunks(file, chunkSize);
  const chunkHashes = [];

  for (let i = 0; i < chunks.length; i += 1) {
    const buf = await chunks[i].blob.arrayBuffer();
    const hex = await computeSha256Hex(buf);
    chunkHashes.push(hex);
    onProgress?.({
      done: i + 1,
      total: chunks.length,
      percent: Math.round(((i + 1) / chunks.length) * 100)
    });
  }

  const rootHash = await computeSha256Hex(chunkHashes.join(":"));
  return {
    fileHash: rootHash,
    chunkHashes,
    chunkCount: chunks.length
  };
}
