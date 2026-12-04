const COOLDOWN_MS = 60_000;
const failedEndpoints = new Map();

function isCoolingDown(url) {
  const failedAt = failedEndpoints.get(url);
  if (!failedAt) return false;
  if (Date.now() - failedAt > COOLDOWN_MS) {
    failedEndpoints.delete(url);
    return false;
  }
  return true;
}

export function getEndpointHealth() {
  return Array.from(failedEndpoints.entries()).map(([url, at]) => ({ url, failedAt: at }));
}

export async function fetchWithTimeout(url, options = {}, timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function executeWithFallback(candidates, { timeoutMs = 4500 } = {}) {
  const list = Array.isArray(candidates) ? candidates : [];
  const active = list.filter((c) => !isCoolingDown(typeof c === "string" ? c : c.url));
  const pool = active.length > 0 ? active : list;
  const errors = [];

  for (const item of pool) {
    const url = typeof item === "string" ? item : item.url;
    const options = typeof item === "string" ? {} : (item.options |

| {});
    const parse = typeof item === "object" && typeof item.parse === "function"
      ? item.parse
      : async (res) => res.json();

    try {
      const res = await fetchWithTimeout(url, options, timeoutMs);
      if (!res.ok) {
        failedEndpoints.set(url, Date.now());
        errors.push(`${url} -> HTTP ${res.status}`);
        continue;
      }
      const data = await parse(res);
      failedEndpoints.delete(url);
      return { url, data };
    } catch (err) {
      failedEndpoints.set(url, Date.now());
      errors.push(`${url} -> ${err?.message |

| "Network error"}`);
    }
  }

  throw new Error(`All providers failed: ${errors.join(" | ")}`);
}
