// js/webgl.js - Safe WebGL context initializer with single-bound context-loss fallback
import { emitEvent, isCircuitOpen, recordCircuitFailure, recordCircuitSuccess } from "./runtime-bus.js";
import { render2dFallback } from "./webgl-fallback.js";

export function createSafeWebGlContext(canvas, options = {}) {
  if (!canvas || typeof canvas.getContext !== "function") {
    return { ok: false, mode: "none", gl: null };
  }

  const fallbackLabel = options.label || "Starhub Viewport";
  const accent = options.accent || "#00f2fe";

  if (canvas.dataset.shGlBound !== "true") {
    canvas.dataset.shGlBound = "true";
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      recordCircuitFailure("webgl", "webglcontextlost");
      emitEvent("webgl:context-lost", { canvas });
      render2dFallback(canvas, { label: fallbackLabel, accent });
    });

    canvas.addEventListener("webglcontextrestored", () => {
      recordCircuitSuccess("webgl");
      emitEvent("webgl:context-restored", { canvas });
    });
  }

  if (isCircuitOpen("webgl")) {
    render2dFallback(canvas, { label: fallbackLabel, accent });
    return { ok: true, mode: "2d-fallback", gl: null, circuitOpen: true };
  }

  let gl = null;
  try {
    gl =
      canvas.getContext("webgl2", options.contextAttributes) ||
      canvas.getContext("webgl", options.contextAttributes) ||
      canvas.getContext("experimental-webgl", options.contextAttributes);
  } catch {
    gl = null;
  }

  if (!gl) {
    recordCircuitFailure("webgl", "WebGL context unavailable");
    render2dFallback(canvas, { label: fallbackLabel, accent });
    return { ok: true, mode: "2d-fallback", gl: null };
  }

  recordCircuitSuccess("webgl");
  return {
    ok: true,
    mode: typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext ? "webgl2" : "webgl1",
    gl
  };
}
