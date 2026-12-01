// js/upload/zerox0.js - 0x0.st temporary upload helper (server/relay recommended due to CORS)
const ZEROX0_UPLOAD_URL = "https://0x0.st";
export const ZEROX0_SERVER_ONLY = true;

export function isZeroXZeroUrl(url) {
  if (typeof url !== "string") return false;
  try {
    const parsed = new URL(url.trim());
    return (
      parsed.protocol === "https:" &&
      (parsed.hostname === "0x0.st" || parsed.hostname.endsWith(".0x0.st"))
    );
  } catch {
    return false;
  }
}

export async function uploadToZeroXZero(file, { timeoutMs = 30000 } = {}) {
  if (!file || !(file instanceof Blob)) {
    return { ok: false, provider: "zerox0", error: "Valid file or Blob required" };
  }

  const formData = new FormData();
  const fileName = typeof file.name === "string" && file.name ? file.name : "upload.bin";
  formData.append("file", file, fileName);

  const controller = new AbortController();
  const timerId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(ZEROX0_UPLOAD_URL, {
      method: "POST",
      body: formData,
      signal: controller.signal
    });
    clearTimeout(timerId);

    const text = (await res.text()).trim();
    if (!res.ok || !isZeroXZeroUrl(text)) {
      return {
        ok: false,
        provider: "zerox0",
        error: text || `0x0.st HTTP ${res.status}`
      };
    }

    return {
      ok: true,
      provider: "zerox0",
      type: "zerox0",
      url: text,
      expiresInDays: 30
    };
  } catch (err) {
    clearTimeout(timerId);
    return {
      ok: false,
      provider: "zerox0",
      error: err instanceof Error ? err.message : String(err)
    };
  }
}
