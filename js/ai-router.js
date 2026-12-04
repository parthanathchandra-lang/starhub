import { resolveApiUrl } from "./storage-idb.js";

export async function routeAiPrompt(prompt, mode, user, locale = "en") {
  const cleanPrompt = String(prompt |

| "").trim();
  if (!cleanPrompt) return { provider: "none", reply: "Please enter a prompt first." };

  const forceLocal = mode === "local-fast" |

| !navigator.onLine;
  if (forceLocal) {
    return {
      provider: "local-offline",
      reply: `[Local Assistant • ${user?.name |

| "Viewer"}] Offline/Instant response for "${cleanPrompt}". No external network or API credits were used.`
    };
  }

  try {
    const res = await fetch(resolveApiUrl("/api/ai"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: cleanPrompt, provider: mode, locale })
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.ok && data.reply) {
      return { provider: data.provider, reply: data.reply };
    }
    return {
      provider: "local-fallback",
      reply: `${data.note |

| "Remote AI not configured yet."} [Local fallback for ${user?.name |
| "Viewer"}]: "${cleanPrompt}".`
    };
  } catch (err) {
    return {
      provider: "local-fallback",
      reply: `Could not reach /api/ai (${err?.message |

| "network error"}). [Local fallback]: "${cleanPrompt}".`
    };
  }
}
