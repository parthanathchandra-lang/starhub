// js/upload/server-client.js - Client wrapper for /api/upload actions (validate | zerox0 | ipfs-pin)
import { pickUploadPath, UPLOAD_LIMITS } from "./guards.js";

const BROKER_URL = "/api/upload";

function createLinkedSignal(externalSignal, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let onAbort = null;
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timer);
      controller.abort();
    } else {
      onAbort = () => controller.abort();
      externalSignal.addEventListener("abort", onAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    cleanup() {
      clearTimeout(timer);
      if (externalSignal && onAbort) {
        externalSignal.removeEventListener("abort", onAbort);
      }
    }
  };
}

async function fetchBroker(url, { timeoutMs = 15000, signal, ...opts } = {}) {
  const linked = createLinkedSignal(signal, timeoutMs);
  try {
    return await fetch(url, { ...opts, signal: linked.signal });
  } finally {
    linked.cleanup();
  }
}

export async function validateMirrors({ storages = [], sha256 = null, signal } = {}) {
  const payload = JSON.stringify({
    storages: Array.isArray(storages) ? storages.slice(0, 8) : [],
    sha256
  });
  if (new TextEncoder().encode(payload).length > UPLOAD_LIMITS.validateMaxBytes) {
    throw new Error("Validation payload exceeds 256KB limit");
  }

  const res = await fetchBroker(
    `${BROKER_URL}?action=validate`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      timeoutMs: 15000,
      signal
    }
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json?.error || `Mirror validation failed (${res.status})`);
  }
  return json;
}

export async function uploadZeroX0ViaServer(file, { signal } = {}) {
  const route = pickUploadPath(file);
  if (!route.useServer) {
    throw new Error("Server 0x0.st relay is only allowed for files <=10MB");
  }

  const formData = new FormData();
  formData.append("file", file, file.name || "upload.bin");

  const res = await fetchBroker(
    `${BROKER_URL}?action=zerox0`,
    {
      method: "POST",
      body: formData,
      timeoutMs: 12000,
      signal
    }
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json?.error || `0x0.st relay failed (${res.status})`);
  }
  return json;
}

export async function pinManifestViaServer(
  manifest,
  { name = "starhub-manifest", secret = "", signal } = {}
) {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
    throw new Error("Manifest must be a plain object");
  }
  if (!secret) {
    throw new Error("Pinning requires an explicit secret token");
  }

  const payload = JSON.stringify({ pinataContent: manifest, name });
  if (new TextEncoder().encode(payload).length > UPLOAD_LIMITS.manifestMaxBytes) {
    throw new Error("Manifest exceeds 1MB limit");
  }

  const res = await fetchBroker(
    `${BROKER_URL}?action=ipfs-pin`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-starhub-secret": String(secret)
      },
      body: payload,
      timeoutMs: 15000,
      signal
    }
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json?.error || `IPFS pin failed (${res.status})`);
  }
  return json;
}
