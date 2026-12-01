// js/runtime-bus.js - Lightweight event bus & circuit-breaker guard for client runtimes
const listeners = new Map();
const circuits = new Map();

const DEFAULT_THRESHOLD = 3;
const DEFAULT_COOLDOWN_MS = 15000;

function getCircuit(name) {
  if (!circuits.has(name)) {
    circuits.set(name, {
      failures: 0,
      openedAt: 0,
      threshold: DEFAULT_THRESHOLD,
      cooldownMs: DEFAULT_COOLDOWN_MS
    });
  }
  return circuits.get(name);
}

export function onEvent(eventName, handler) {
  if (!eventName || typeof handler !== "function") return () => {};
  if (!listeners.has(eventName)) {
    listeners.set(eventName, new Set());
  }
  const set = listeners.get(eventName);
  set.add(handler);
  return () => set.delete(handler);
}

export function emitEvent(eventName, payload = null) {
  const set = listeners.get(eventName);
  if (!set) return;
  for (const fn of set) {
    try {
      fn(payload);
    } catch {
      // Isolate subscriber errors so one listener cannot break others
    }
  }
}

export function isCircuitOpen(name) {
  const c = getCircuit(name);
  if (!c.openedAt) return false;
  if (Date.now() - c.openedAt >= c.cooldownMs) {
    // Half-open recovery: reset and allow a probe attempt
    c.openedAt = 0;
    c.failures = 0;
    return false;
  }
  return true;
}

export function recordCircuitSuccess(name) {
  const c = getCircuit(name);
  c.failures = 0;
  c.openedAt = 0;
}

export function recordCircuitFailure(name, reason = "") {
  const c = getCircuit(name);
  c.failures += 1;
  if (c.failures >= c.threshold && !c.openedAt) {
    c.openedAt = Date.now();
    emitEvent("circuit:open", { subsystem: name, reason, cooldownMs: c.cooldownMs });
  }
}

export async function runWithCircuit(name, fn, fallbackFn = null) {
  if (isCircuitOpen(name)) {
    return typeof fallbackFn === "function" ? fallbackFn({ circuitOpen: true }) : null;
  }
  try {
    const result = await fn();
    recordCircuitSuccess(name);
    return result;
  } catch (err) {
    recordCircuitFailure(name, err instanceof Error ? err.message : String(err));
    if (typeof fallbackFn === "function") {
      return fallbackFn({ error: err, circuitOpen: isCircuitOpen(name) });
    }
    throw err;
  }
}
