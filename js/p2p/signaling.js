// js/p2p/signaling.js - Fixed Base64url padding + BroadcastChannel with optional peer & secret filter
export function encodeSignalToken(payload) {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function decodeSignalToken(token) {
  if (typeof token !== "string" || !token.trim()) return null;
  try {
    const clean = token.trim().replace(/-/g, "+").replace(/_/g, "/");
    const padLen = (4 - (clean.length % 4)) % 4;
    const padded = clean + "=".repeat(padLen);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

export function joinBroadcastRoom(roomId = "starhub-p2p-room", onSignal, { peerId = "", roomSecret = "" } = {}) {
  if (typeof BroadcastChannel === "undefined") {
    return { send() {}, close() {} };
  }
  const safeRoom =
    String(roomId || "starhub-p2p-room")
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .slice(0, 64) || "starhub-p2p-room";
  const channel = new BroadcastChannel(`starhub_${safeRoom}`);

  channel.onmessage = (event) => {
    const msg = event.data;
    if (!msg || typeof msg !== "object") return;
    if (peerId && msg.from === peerId) return;
    if (roomSecret && msg.roomSecret !== roomSecret) return;
    if (typeof onSignal === "function") {
      onSignal(msg);
    }
  };

  return {
    send(message) {
      const envelope =
        message && typeof message === "object"
          ? {
              ...message,
              ...(peerId ? { from: peerId } : {}),
              ...(roomSecret ? { roomSecret } : {})
            }
          : { payload: message, ...(peerId ? { from: peerId } : {}), ...(roomSecret ? { roomSecret } : {}) };
      channel.postMessage(envelope);
    },
    close() {
      channel.close();
    }
  };
}
