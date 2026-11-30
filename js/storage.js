// js/storage.js - OPFS + IndexedDB + localStorage fallback (No Puter, No Login)
const DB_NAME = "starhub-db";
const STORE_NAME = "kv";

export const StarStorage = {
  async saveText(name, text) {
    try {
      if (navigator.storage?.getDirectory) {
        const root = await navigator.storage.getDirectory();
        const file = await root.getFileHandle(name, { create: true });
        const writable = await file.createWritable();
        await writable.write(String(text));
        await writable.close();
        return true;
      }
    } catch {}
    try {
      localStorage.setItem(name, String(text));
      return true;
    } catch {
      return false;
    }
  },

  async readText(name) {
    try {
      if (navigator.storage?.getDirectory) {
        const root = await navigator.storage.getDirectory();
        const file = await root.getFileHandle(name);
        const f = await file.getFile();
        return await f.text();
      }
    } catch {}
    try {
      return localStorage.getItem(name) || "";
    } catch {
      return "";
    }
  },

  async saveJSON(name, obj) {
    return this.saveText(name, JSON.stringify(obj, null, 2));
  },

  async readJSON(name) {
    try {
      const raw = await this.readText(name);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  async askPersist() {
    try {
      if (navigator.storage?.persist) {
        return await navigator.storage.persist();
      }
    } catch {}
    return false;
  },

  openDB() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("IndexedDB not supported"));
        return;
      }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  },

  async idbSet(key, val) {
    const db = await this.openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(val, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  },

  async idbGet(key) {
    const db = await this.openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => reject(req.error);
    });
  },

  downloadJSON(filename, data) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
};

window.StarStorage = StarStorage;
