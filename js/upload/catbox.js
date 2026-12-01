// js/upload/catbox.js - Catbox upload adapter with size-aware timeout & retry
const CATBOX_API_URL = "https://catbox.moe/user/api.php";

export function isCatboxUrl(url) {
  if (typeof url !== "string") return false;
  try {
    const parsed = new URL(url.trim());
    return (
      parsed.protocol === "https:" &&
      (parsed.hostname === "catbox.moe" || parsed.hostname.endsWith(".catbox.moe"))
    );
  } catch {
    return false;
  }
}

export async function uploadToCatbox(file, { timeoutMs, userHash = "", retries = 1 } = {}) {
  if (!file || !(file instanceof Blob)) {
    return { ok: false, provider: "catbox", error: "Valid file or Blob required" };
  }

  const computedTimeout =
    typeof timeoutMs === "number" && timeoutMs > 0
      ? timeoutMs
      : Math.max(15000, Math.min(120000, Math.ceil(file.size / 15000)));

  const fileName = typeof file.name === "string" && file.name ? file.name : "upload.bin";
  let lastError = "Catbox upload failed";

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const formData = new FormData();
    formData.append("reqtype", "fileupload");
    if (typeof userHash === "string" && userHash.trim()) {
      formData.append("userhash", userHash.trim());
    }
    formData.append("fileToUpload", file, fileName);

    const controller = new AbortController();
    const timerId = setTimeout(() => controller.abort(), computedTimeout);

    try {
      const res = await fetch(CATBOX_API_URL, {
        method: "POST",
        body: formData,
        signal: controller.signal
      });
      clearTimeout(timerId);

      const text = (await res.text()).trim();
      if (!res.ok || !isCatboxUrl(text)) {
        lastError = text || `Catbox HTTP ${res.status}`;
        continue;
      }

      return {
        ok: true,
        provider: "catbox",
        type: "catbox",
        url: text
      };
    } catch (err) {
      clearTimeout(timerId);
      lastError = err instanceof Error ? err.message : String(err);
    }
  }

  return { ok: false, provider: "catbox", error: lastError };
}
