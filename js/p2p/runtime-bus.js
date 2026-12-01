// js/p2p/runtime-bus.js - Event emitter & circuit breaker for WebRTC, CRDT, and WebGL
const listeners = new Map();
const circuits = new Map();

const DEFAULT_THRESHOLD = 3;
const DEFAULT_COOLDOWN_MS = 15000;

function getCircuit(subsystem) {
  if (!circuits.has(subsystem)) {
    circuits.set(subsystem, {
      failures: 0,
      openedAt: 0,
      threshold: DEFAULT_THRESHOLD,
      cooldownMs: DEFAULT_COOLDOWN_MS
    });
  }
  return circuits.get(subsystem);
}

export function onRuntimeEvent(eventName, handler) {
  if (!eventName || typeof handler !== "function") return () => {};
  if (!listeners.has(eventName)) {
    listeners.set(eventName, new Set());
  }
  const set = listeners.get(eventName);
  set.add(handler);
  return () => set.delete(handler);
}

export function emitRuntimeEvent(eventName, payload = null) {
  const set = listeners.get(eventName);
  if (!set) return;
  for (const fn of set) {
    try {
      fn(payload);
    } catch {
      // Isolate listener errors
    }
  }
}

export function isCircuitOpen(subsystem) {
  const state = getCircuit(subsystem);
  if (!state.openedAt) return false;
  if (Date.now() - state.openedAt >= state.cooldownMs) {
    state.openedAt = 0;
    state.failures = 0;
    return false;
  }
  return true;
}

export function recordSuccess(subsystem) {
  const state = getCircuit(subsystem);
  state.failures = 0;
  state.openedAt = 0;
}

export function recordFailure(subsystem, reason = "") {
  const state = getCircuit(subsystem);
  state.failures += 1;
  if (state.failures >= state.threshold && !state.openedAt) {
    state.openedAt = Date.now();
    emitRuntimeEvent("circuit:open", {
      subsystem,
      reason,
      cooldownMs: state.cooldownMs
    });
  }
}

export async function runGuarded(subsystem, taskFn, fallbackFn = null) {
  if (isCircuitOpen(subsystem)) {
    return typeof fallbackFn === "function" ? fallbackFn({ circuitOpen: true }) : null;
  }
  try {
    const result = await taskFn();
    recordSuccess(subsystem);
    return result;
  } catch (err) {
    recordFailure(subsystem, err instanceof Error ? err.message : String(err));
    if (typeof fallbackFn === "function") {
      return fallbackFn({ error: err, circuitOpen: isCircuitOpen(subsystem) });
    }
    throw err;
  }
}
