// js/upload/fallback.js - Bounded local log of mirror fallback attempts
const LOG_KEY = "starhub_fallback_log_v1";
const MAX_LOGS = 25;

export function recordFallbackAttempts(attempts = [], context = {}) {
  const entry = {
    at: new Date().toISOString(),
    context,
    attempts: Array.isArray(attempts) ? attempts : []
  };

  try {
    const existing = JSON.parse(localStorage.getItem(LOG_KEY) || "[]");
    const next = [...(Array.isArray(existing) ? existing : []), entry].slice(-MAX_LOGS);
    localStorage.setItem(LOG_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }

  return entry;
}

export function getFallbackLogs() {
  try {
    const raw = JSON.parse(localStorage.getItem(LOG_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}
