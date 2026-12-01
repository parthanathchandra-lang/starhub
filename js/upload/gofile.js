// js/upload/gofile.js - Gofile upload adapter with cached server lookup & fixed URL precedence
const GOFILE_SERVERS_API = "https://api.gofile.io/servers";
const SERVER_CACHE_TTL_MS = 5 * 60 * 1000;
const SESSION_KEY = "starhub_gofile_server_v1";

let memoryServer = null;
let memoryFetchedAt = 0;

export function isGofileUrl(url) {
  if (typeof url !== "string") return false;
  try {
    const parsed = new URL(url.trim());
    return (
      parsed.protocol === "https:" &&
      (parsed.hostname === "gofile.io" || parsed.hostname.endsWith(".gofile.io"))
    );
  } catch {
    return false;
  }
}

export async function getGofileServer(timeoutMs = 6000) {
  const now = Date.now();
  if (memoryServer && now - memoryFetchedAt < SERVER_CACHE_TTL_MS) {
    return memoryServer;
  }

  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.server && now - Number(parsed.at || 0) < SERVER_CACHE_TTL_MS) {
        memoryServer = String(parsed.server);
        memoryFetchedAt = Number(parsed.at);
        return memoryServer;
      }
    }
  } catch {
    // Ignore sessionStorage restrictions
  }

  const controller = new AbortController();
  const timerId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(GOFILE_SERVERS_API, {
      method: "GET",
      signal: controller.signal
    });
    clearTimeout(timerId);
    if (!res.ok) return null;

    const json = await res.json();
    const server = json?.data?.servers?.[0]?.name;
    if (!server) return null;

    memoryServer = String(server).trim();
    memoryFetchedAt = Date.now();

    try {
      sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify({ server: memoryServer, at: memoryFetchedAt })
      );
    } catch {
      // Ignore sessionStorage restrictions
    }

    return memoryServer;
  } catch {
    clearTimeout(timerId);
    return null;
  }
}

export async function uploadToGofile(file, { timeoutMs = 60000, server = null } = {}) {
  if (!file || !(file instanceof Blob)) {
    return { ok: false, provider: "gofile", error: "Valid file or Blob required" };
  }

  const targetServer = server || (await getGofileServer(Math.min(timeoutMs, 6000)));
  if (!targetServer) {
    return {
      ok: false,
      provider: "gofile",
      error: "Gofile server unavailable or blocked by CORS/network"
    };
  }

  const formData = new FormData();
  const fileName = typeof file.name === "string" && file.name ? file.name : "upload.bin";
  formData.append("file", file, fileName);

  const controller = new AbortController();
  const timerId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`https://${targetServer}.gofile.io/uploadFile`, {
      method: "POST",
      body: formData,
      signal: controller.signal
    });
    clearTimeout(timerId);

    if (!res.ok) {
      return { ok: false, provider: "gofile", error: `Gofile HTTP ${res.status}` };
    }

    const json = await res.json();
    const code = json?.data?.code;
    const pageUrl = json?.data?.downloadPage || (code ? `https://gofile.io/d/${code}` : "");

    if (!pageUrl || !isGofileUrl(pageUrl)) {
      return { ok: false, provider: "gofile", error: "Unexpected Gofile response format" };
    }

    return {
      ok: true,
      provider: "gofile",
      type: "gofile",
      url: pageUrl,
      code: code || "",
      expiresInDays: 10
    };
  } catch (err) {
    clearTimeout(timerId);
    return {
      ok: false,
      provider: "gofile",
      error: err instanceof Error ? err.message : String(err)
    };
  }
}
