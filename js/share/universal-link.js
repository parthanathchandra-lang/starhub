// js/share/universal-link.js - Works on ANY host (*.vercel.app, *.github.io, localhost) without a custom domain
function toBase64Url(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(str) {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function buildPortableShareUrl(payload, baseOrigin = window.location.origin, pathname = "/") {
  const cleanPayload = {
    v: 1,
    t: String(payload?.title || "Starhub Item").slice(0, 120),
    c: String(payload?.category || "other").slice(0, 24),
    cr: String(payload?.creator || "Starhubigdp").slice(0, 48),
    m: Array.isArray(payload?.storages)
      ? payload.storages.slice(0, 5).map((s) => ({ t: s.type, u: s.url }))
      : [],
    l: Array.isArray(payload?.links) ? payload.links.slice(0, 6) : []
  };

  const encoded = toBase64Url(new TextEncoder().encode(JSON.stringify(cleanPayload)));
  const cleanOrigin = baseOrigin && baseOrigin !== "null" ? baseOrigin : window.location.origin;
  return `${cleanOrigin}${pathname}#p=${encoded}`;
}

export function parsePortableShareUrl(hashString = window.location.hash) {
  if (typeof hashString !== "string" || !hashString.includes("p=")) {
    return null;
  }
  const params = new URLSearchParams(hashString.replace(/^#/, ""));
  const token = params.get("p");
  if (!token) return null;

  try {
    const jsonText = new TextDecoder().decode(fromBase64Url(token));
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== "object") return null;

    return {
      title: String(parsed.t || "Shared Item"),
      category: String(parsed.c || "other"),
      creator: String(parsed.cr || "Starhubigdp"),
      storages: Array.isArray(parsed.m)
        ? parsed.m.map((item) => ({ type: String(item.t || "mirror"), url: String(item.u || "") }))
        : [],
      links: Array.isArray(parsed.l) ? parsed.l.map(String) : []
    };
  } catch {
    return null;
  }
}
