// js/p2p.js - Yjs Offline Persistence + WebRTC + WebTorrent (No Puter)
import { StarStorage } from "./storage.js";

export async function startYjsOffline(room = "starhub-room-1") {
  const Y = await import("https://cdn.jsdelivr.net/npm/yjs@13.6.19/+esm");
  const doc = new Y.Doc();
  const notes = doc.getText("notes");
  const storageKey = "yjs-" + room;

  // Restore saved Yjs state from IndexedDB if available
  try {
    const saved = await StarStorage.idbGet(storageKey);
    if (saved) {
      const bytes = saved instanceof Uint8Array ? saved : new Uint8Array(saved);
      Y.applyUpdate(doc, bytes);
    }
  } catch (err) {
    console.warn("Yjs restore skipped:", err);
  }

  // Persist every update to IndexedDB
  doc.on("update", async () => {
    try {
      const state = Y.encodeStateAsUpdate(doc);
      await StarStorage.idbSet(storageKey, state);
    } catch (err) {
      console.warn("Yjs save skipped:", err);
    }
  });

  window.StarDoc = doc;
  window.StarNotes = notes;
  return { doc, notes, Y };
}

export function createWebRTC(iceServers = [{ urls: "stun:stun.l.google.com:19302" }]) {
  const pc = new RTCPeerConnection({ iceServers });
  const ch = pc.createDataChannel("starhub");

  ch.onopen = () => console.log("WebRTC DataChannel open");
  ch.onclose = () => console.log("WebRTC DataChannel closed");
  ch.onmessage = (e) => console.log("WebRTC message:", e.data);

  window.StarPC = pc;
  window.StarChannel = ch;
  return { pc, ch };
}

export function loadTorrent(magnet, onBlob) {
  return new Promise((resolve, reject) => {
    if (!magnet) {
      reject(new Error("Magnet URI required"));
      return;
    }

    const startClient = () => {
      try {
        const client = new window.WebTorrent();
        client.add(magnet, (torrent) => {
          const file = torrent.files?.[0];
          if (!file) {
            reject(new Error("No file found in torrent"));
            return;
          }
          file.getBlob((err, blob) => {
            if (err) {
              reject(err);
              return;
            }
            onBlob?.(blob);
            resolve(blob);
          });
        });
        client.on("error", reject);
      } catch (err) {
        reject(err);
      }
    };

    if (window.WebTorrent) {
      startClient();
      return;
    }

    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/webtorrent@2.5.0/dist/webtorrent.min.js";
    script.onload = startClient;
    script.onerror = () => reject(new Error("Failed to load WebTorrent script"));
    document.head.appendChild(script);
  });
}

window.startYjsOffline = startYjsOffline;
window.createWebRTC = createWebRTC;
window.loadTorrent = loadTorrent;
