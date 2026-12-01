// js/upload/mirror.js - Multi-mirror upload cascade & parallel race coordinator
import { uploadToCatbox } from "./catbox.js";
import { uploadToGofile } from "./gofile.js";
import { uploadToZeroXZero, ZEROX0_SERVER_ONLY } from "./zerox0.js";
import { getProviderExpiry } from "./expiry.js";
import { recordFallbackAttempts } from "./fallback.js";

export const MIRROR_PRIORITY = ["catbox", "gofile", "zerox0", "ipfs"];

export async function uploadToAllMirrors(
  file,
  {
    onProgress,
    onProvider,
    timeoutMs = 60000,
    tryZeroX0InBrowser = false,
    userHash = ""
  } = {}
) {
  const attempts = [];
  const successes = [];

  const providers = [
    { name: "catbox", run: () => uploadToCatbox(file, { timeoutMs, userHash }) },
    { name: "gofile", run: () => uploadToGofile(file, { timeoutMs }) },
    ...(tryZeroX0InBrowser && !ZEROX0_SERVER_ONLY
      ? [{ name: "zerox0", run: () => uploadToZeroXZero(file, { timeoutMs }) }]
      : [])
  ];

  for (const provider of providers) {
    onProvider?.(provider.name, "trying");
    onProgress?.({ provider: provider.name, status: "uploading" });

    const result = await provider.run();
    const expiry = result.ok ? getProviderExpiry(provider.name) : null;

    attempts.push({
      provider: provider.name,
      ok: Boolean(result.ok),
      url: result.url || null,
      expiresAt: expiry?.expiresAt || null,
      error: result.error || null,
      at: Date.now()
    });

    if (result.ok && result.url) {
      successes.push({
        type: provider.name,
        url: result.url,
        expiresAt: expiry?.expiresAt || null
      });
      onProvider?.(provider.name, "success");
    } else {
      onProvider?.(provider.name, "failed");
    }
  }

  recordFallbackAttempts(attempts, { fileName: file?.name || "upload.bin" });

  if (successes.length > 0) {
    const primary = successes[0];
    return {
      ok: true,
      url: primary.url,
      provider: primary.type,
      type: primary.type,
      expiresAt: primary.expiresAt,
      mirrors: successes,
      attempts
    };
  }

  return {
    ok: false,
    url: null,
    provider: null,
    mirrors: [],
    attempts,
    error: attempts.map((a) => `${a.provider}: ${a.error || "failed"}`).join(" | ")
  };
}

export async function uploadFastest(file, options = {}) {
  const settled = await Promise.allSettled([
    uploadToCatbox(file, options),
    uploadToGofile(file, options)
  ]);

  const winners = settled
    .filter((item) => item.status === "fulfilled" && item.value?.ok && item.value?.url)
    .map((item) => item.value);

  if (winners.length > 0) {
    const best = winners[0];
    return {
      ok: true,
      url: best.url,
      provider: best.provider,
      type: best.type,
      mirrors: winners
    };
  }

  return { ok: false, url: null, provider: null, error: "Fastest mirror race failed" };
}
