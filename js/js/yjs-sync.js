// js/yjs-sync.js - Last-writer-wins map & ordered log sync over BroadcastChannel / WebRTC
// Uses a lightweight LWW/set state model so it works zero-dependency even before bundling external Yjs.
import { emitEvent } from "./runtime-bus.js";

export class LocalCrdtDoc {
  constructor(docId = "starhub-doc", peerId = null) {
    this.docId = String(docId);
    this.peerId =
      peerId ||
      `peer-${Math.random().toString(36).slice(2, 8)}`;
    this.entries = new Map(); // key -> { value, ts, peerId }
    this.subscribers = new Set();
  }

  set(key, value, ts = Date.now(), sourcePeerId = this.peerId) {
    if (!key || typeof key !== "string") return false;
    const prev = this.entries.get(key);
    const incomingTs = Number(ts) || Date.now();

    const shouldApply =
      !prev ||
      incomingTs > prev.ts ||
      (incomingTs === prev.ts && String(sourcePeerId) > String(prev.peerId));

    if (!shouldApply) return false;

    const record = { value, ts: incomingTs, peerId: String(sourcePeerId) };
    this.entries.set(key, record);
    this._notify(key, record);
    return true;
  }

  get(key, fallback = null) {
    const rec = this.entries.get(key);
    return rec ? rec.value : fallback;
  }

  exportSnapshot() {
    const out = {};
    for (const [k, v] of this.entries.entries()) {
      out[k] = v;
    }
    return { docId: this.docId, entries: out };
  }

  applySnapshot(snapshot) {
    if (!snapshot || typeof snapshot !== "object" || !snapshot.entries) return 0;
    let applied = 0;
    for (const [k, rec] of Object.entries(snapshot.entries)) {
      if (rec && typeof rec === "object" && this.set(k, rec.value, rec.ts, rec.peerId)) {
        applied += 1;
      }
    }
    return applied;
  }

  subscribe(fn) {
    if (typeof fn !== "function") return () => {};
    this.subscribers.add(fn);
    return () => this.subscribers.delete(fn);
  }

  _notify(key, record) {
    for (const fn of this.subscribers) {
      try {
        fn({ docId: this.docId, key, ...record });
      } catch {
        // Ignore subscriber errors
      }
    }
    emitEvent("crdt:update", { docId: this.docId, key, ...record });
  }
}
