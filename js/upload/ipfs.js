// js/upload/ipfs.js - IPFS CID extraction, gateway URL builder & fast parallel probe
export const IPFS_GATEWAYS = [
  "https://ipfs.io/ipfs/",
  "https://dweb.link/ipfs/",
  "https://w3s.link/ipfs/",
  "https://cloudflare-ipfs.com/ipfs/"
];

const CID_REGEX = /(baf[a-z2-7]{40,}|Qm[1-9A-HJ-NP-Za-km-z]{44,46})/;

export function extractIpfsCid(input) {
  if (typeof input !== "string" || !input.trim()) return null;
  const trimmed = input.trim();

  if (trimmed.startsWith("ipfs://")) {
    const rest = trimmed.slice(7).replace(/^ipfs\//i, "").trim();
    return rest || null;
  }

  const match = trimmed.match(CID_REGEX);
  if (match && match[1]) {
    const startIdx = trimmed.indexOf(match[1]);
    return trimmed.slice(startIdx).trim();
  }

  return null;
}

export function buildIpfsGatewayUrls(cidOrUrl, gateways = IPFS_GATEWAYS) {
  const cidPath = extractIpfsCid(cidOrUrl);
  if (!cidPath) return [];
  const cleanPath = cidPath.replace(/^\/+/, "");
  const list = Array.isArray(gateways) && gateways.length > 0 ? gateways : IPFS_GATEWAYS;

  return list.map((gateway) => {
    const base = gateway.endsWith("/") ? gateway : `${gateway}/`;
    return `${base}${cleanPath}`;
  });
}

export async function resolveFastIpfsUrl(cidOrUrl, timeoutMs = 2500, gateways = IPFS_GATEWAYS) {
  const urls = buildIpfsGatewayUrls(cidOrUrl, gateways);
  const cid = extractIpfsCid(cidOrUrl);
  if (urls.length === 0) {
    return { ok: false, cid: null, url: null, urls: [] };
  }

  const probes = urls.map(async (url) => {
    const controller = new AbortController();
    const timerId = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method: "GET",
        headers: { Range: "bytes=0-0" },
        signal: controller.signal
      });
      clearTimeout(timerId);
      if (res.ok || res.status === 206) {
        return url;
      }
      throw new Error(`HTTP ${res.status}`);
    } catch (err) {
      clearTimeout(timerId);
      throw err;
    }
  });

  try {
    const winner = await Promise.any(probes);
    return { ok: true, cid, url: winner, urls, verified: true };
  } catch {
    return { ok: true, cid, url: urls[0], urls, verified: false, fallback: true };
  }
}
