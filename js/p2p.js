// js/p2p.js - Yjs + WebRTC + WebTorrent + IPFS Helia (No Puter)
import { StarStorage } from "./storage.js";

export async function startYjs(room = "starhub-room-1") {
  const Y = await import("https://cdn.jsdelivr.net/npm/yjs@13.6.19/+esm");
  const { WebrtcProvider } = await import(
    "https://cdn.jsdelivr.net/npm/y-webrtc@10.3.0/+esm"
  );

  const doc = new Y.Doc();
  const notes = doc.getText("notes");
  const storageKey = "yjs-" + room;

  try {
    const saved = await StarStorage.idbGet(storageKey);
    if (saved) {
      const bytes = saved instanceof Uint8Array ? saved : new Uint8Array(saved);
      Y.applyUpdate(doc, bytes);
    }
  } catch (err) {
    console.warn("Yjs restore warning:", err);
  }

  doc.on("update", async () => {
    try {
      await StarStorage.idbSet(storageKey, Y.encodeStateAsUpdate(doc));
    } catch (err) {
      console.warn("Yjs save warning:", err);
    }
  });

  const provider = new WebrtcProvider(room, doc, {
    signaling: ["wss://signaling.yjs.dev"]
  });

  window.StarDoc = doc;
  window.StarNotes = notes;
  window.StarYjsProvider = provider;
  return { doc, notes, provider };
}

export function createWebRTC(
  iceServers = [{ urls: "stun:stun.l.google.com:19302" }]
) {
  const pc = new RTCPeerConnection({ iceServers });
  const ch = pc.createDataChannel("starhub");

  ch.onopen = () => console.log("WebRTC channel open");
  ch.onmessage = (e) => console.log("WebRTC message:", e.data);

  window.StarPC = pc;
  window.StarChannel = ch;

  return {
    pc,
    ch,
    async createOffer() {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      return JSON.stringify(pc.localDescription);
    },
    async acceptOfferAndCreateAnswer(offerJson) {
      const offer = JSON.parse(offerJson);
      await pc.setRemoteDescription(offer);
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      return JSON.stringify(pc.localDescription);
    },
    async applyAnswer(answerJson) {
      const answer = JSON.parse(answerJson);
      await pc.setRemoteDescription(answer);
    }
  };
}

export function loadTorrent(magnet, timeoutMs = 30000) {
  return new Promise((resolve, reject) => {
    if (!magnet || !magnet.startsWith("magnet:")) {
      reject(new Error("Invalid magnet URI"));
      return;
    }

    const timer = setTimeout(() => {
      reject(new Error("Torrent timed out waiting for peers"));
    }, timeoutMs);

    const run = () => {
      try {
        const client = new window.WebTorrent();
        client.on("error", (err) => {
          clearTimeout(timer);
          reject(err);
        });
        client.add(magnet, (torrent) => {
          torrent.on("error", (err) => {
            clearTimeout(timer);
            reject(err);
          });
          const file = torrent.files?.[0];
          if (!file) {
            clearTimeout(timer);
            reject(new Error("Torrent contains no files"));
            return;
          }
          file.getBlob((err, blob) => {
            clearTimeout(timer);
            if (err) reject(err);
            else resolve(blob);
          });
        });
      } catch (err) {
        clearTimeout(timer);
        reject(err);
      }
    };

    if (window.WebTorrent) {
      run();
      return;
    }

    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/webtorrent@2.5.0/dist/webtorrent.min.js";
    script.onload = run;
    script.onerror = () => {
      clearTimeout(timer);
      reject(new Error("Failed to load WebTorrent script"));
    };
    document.head.appendChild(script);
  });
}

let _helia = null;

export async function startIPFS() {
  if (_helia) return _helia;
  const { createHelia } = await import("https://cdn.jsdelivr.net/npm/helia@5.2.0/+esm");
  const { unixfs } = await import("https://cdn.jsdelivr.net/npm/@helia/unixfs@3.0.0/+esm");
  const helia = await createHelia();
  helia.fs = unixfs(helia);
  _helia = helia;
  window.StarHelia = helia;
  return helia;
}

export async function ipfsAddText(text) {
  const helia = await startIPFS();
  const cid = await helia.fs.addBytes(new TextEncoder().encode(String(text)));
  return cid.toString();
}

window.startYjs = startYjs;
window.createWebRTC = createWebRTC;
window.loadTorrent = loadTorrent;
window.startIPFS = startIPFS;
window.ipfsAddText = ipfsAddText;
