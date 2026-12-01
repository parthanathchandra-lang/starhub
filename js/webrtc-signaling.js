// js/webrtc-signaling.js - Zero-server SDP envelope encoder & BroadcastChannel local room helper
export function encodeSignalEnvelope(payload) {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function decodeSignalEnvelope(token) {
  if (typeof token !== "string" || !token.trim()) return null;
  try {
    const clean = token.trim();
    const padded = clean.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((clean.length + 3) % 4);
    const bin = atob(padded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      bytes[i] = bin.charCodeAt(i);
    }
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

export function createLocalRoomChannel(roomId = "starhub-default", onMessage) {
  if (typeof BroadcastChannel === "undefined") {
    return {
      post() {},
      close() {}
    };
  }
  const channel = new BroadcastChannel(`starhub_room_${String(roomId).slice(0, 48)}`);
  channel.onmessage = (ev) => {
    if (typeof onMessage === "function") {
      onMessage(ev.data);
    }
  };
  return {
    post(data) {
      channel.postMessage(data);
    },
    close() {
      channel.close();
    }
  };
}
