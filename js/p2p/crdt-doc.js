// js/p2p/crdt-doc.js - Deterministic LWW CRDT with tombstones, cloning & bounded size
import { emitRuntimeEvent } from "./runtime-bus.js";

const MAX_ENTRIES = 1000;

function cloneValue(val) {
  if (val === null || typeof val !== "object") return val;
  if (typeof structuredClone === "function") {
    try {
      return structuredClone(val);
    } catch {}
  }
  try {
    return JSON.parse(JSON.stringify(val));
  } catch {
    return val;
  }
}

export class StarhubCrdtDoc {
  constructor(docId = "starhub-state", peerId = null) {
    this.docId = String(docId || "starhub-state");
    this.peerId =
      typeof peerId === "string" && peerId.trim()
        ? peerId.trim()
        : `peer_${Math.random().toString(36).slice(2, 10)}`;
    this.entries = new Map();
    this.listeners = new Set();
  }

  _applyRecord(key, { value = null, deleted = false, ts = Date.now(), peerId = this.peerId }) {
    if (!key || typeof key !== "string") return false;
    const numTs = Number(ts);
    const effectiveTs = Number.isFinite(numTs) && numTs > 0 ? numTs : Date.now();
    const actor = String(peerId || this.peerId);
    const current = this.entries.get(key);

    const wins =
      !current ||
      effectiveTs > current.ts ||
      (effectiveTs === current.ts && actor > current.peerId);

    if (!wins) return false;

    const record = {
      value: deleted ? null : cloneValue(value),
      deleted: Boolean(deleted),
      ts: effectiveTs,
      peerId: actor
    };
    this.entries.set(key, record);
    this._evictIfNeeded();
    this._notify(key, record);
    return true;
  }

  _evictIfNeeded() {
    while (this.entries.size > MAX_ENTRIES) {
      const oldestKey = this.entries.keys().next().value;
      if (!oldestKey) break;
      this.entries.delete(oldestKey);
    }
  }

  set(key, value, ts = Date.now(), sourcePeerId = this.peerId) {
    return this._applyRecord(key, { value, deleted: false, ts, peerId: sourcePeerId });
  }

  delete(key, ts = Date.now(), sourcePeerId = this.peerId) {
    return this._applyRecord(key, { value: null, deleted: true, ts, peerId: sourcePeerId });
  }

  get(key, fallback = null) {
    const record = this.entries.get(key);
    if (!record || record.deleted) return fallback;
    return cloneValue(record.value);
  }

  exportSnapshot() {
    const entries = {};
    for (const [k, v] of this.entries.entries()) {
      entries[k] = {
        value: v.deleted ? null : cloneValue(v.value),
        deleted: Boolean(v.deleted),
        ts: v.ts,
        peerId: v.peerId
      };
    }
    return { docId: this.docId, entries };
  }

  applySnapshot(snapshot) {
    if (!snapshot || typeof snapshot !== "object" || snapshot.docId !== this.docId) {
      return 0;
    }
    if (!snapshot.entries || typeof snapshot.entries !== "object") {
      return 0;
    }
    let applied = 0;
    for (const [key, rec] of Object.entries(snapshot.entries)) {
      if (rec && typeof rec === "object" && this._applyRecord(key, rec)) {
        applied += 1;
      }
    }
    return applied;
  }

  onChange(callback) {
    if (typeof callback !== "function") return () => {};
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  _notify(key, record) {
    const eventPayload = {
      docId: this.docId,
      key,
      value: record.deleted ? null : cloneValue(record.value),
      deleted: record.deleted,
      ts: record.ts,
      peerId: record.peerId
    };
    for (const fn of this.listeners) {
      try {
        fn(eventPayload);
      } catch {}
    }
    emitRuntimeEvent("crdt:change", eventPayload);
  }
}
