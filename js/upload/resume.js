// js/upload/resume.js - Local resume checkpoint tracker for chunked uploads
const PREFIX = "starhub_resume_v1_";

export const resumeStore = {
  key(fileHash) {
    return `${PREFIX}${String(fileHash || "unknown")}`;
  },
  save(fileHash, completedIndexes = []) {
    if (!fileHash) return false;
    try {
      const unique = Array.from(new Set(completedIndexes.map((n) => Number(n)).filter(Number.isFinite)));
      localStorage.setItem(
        this.key(fileHash),
        JSON.stringify({ doneIndexes: unique, updatedAt: Date.now() })
      );
      return true;
    } catch {
      return false;
    }
  },
  load(fileHash) {
    if (!fileHash) return null;
    try {
      const raw = localStorage.getItem(this.key(fileHash));
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  clear(fileHash) {
    if (!fileHash) return;
    try {
      localStorage.removeItem(this.key(fileHash));
    } catch {
      // Ignore storage errors
    }
  }
};
