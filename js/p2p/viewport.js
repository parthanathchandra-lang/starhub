// js/p2p/viewport.js - WebGL2/WebGL1 viewport with safe 2D fallback canvas
import { emitRuntimeEvent, isCircuitOpen, recordFailure, recordSuccess } from "./runtime-bus.js";

function resolve2dCanvas(canvas, title, accent) {
  let target = canvas;
  if (canvas.dataset.shGlAttempted === "true" && canvas.parentElement) {
    let fb = canvas.parentElement.querySelector("canvas[data-sh-2d-fallback='true']");
    if (!fb) {
      fb = document.createElement("canvas");
      fb.dataset.sh2dFallback = "true";
      fb.className = canvas.className;
      fb.style.cssText = canvas.style.cssText;
      canvas.replaceWith(fb);
    }
    target = fb;
  }

  const ctx = target.getContext("2d");
  if (!ctx) return false;

  const dpr = typeof window !== "undefined" && window.devicePixelRatio ? Math.min(2, window.devicePixelRatio) : 1;
  const w = target.clientWidth > 0 ? target.clientWidth : target.width > 0 ? target.width : 640;
  const h = target.clientHeight > 0 ? target.clientHeight : target.height > 0 ? target.height : 360;
  target.width = Math.max(1, Math.round(w * dpr));
  target.height = Math.max(1, Math.round(h * dpr));

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.fillStyle = "#10131a";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, Math.max(24, w - 24), Math.max(24, h - 24));
  ctx.fillStyle = "#e1e2eb";
  ctx.font = "600 15px ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.fillText(title, w / 2, h / 2 - 8);
  ctx.fillStyle = "#b9cacb";
  ctx.font = "12px ui-monospace, monospace";
  ctx.fillText("2D fallback active", w / 2, h / 2 + 14);
  ctx.restore();
  return true;
}

export function draw2dFallback(canvas, { title = "Starhub Viewport", accent = "#00f2fe" } = {}) {
  if (!canvas || typeof canvas.getContext !== "function") return false;
  return resolve2dCanvas(canvas, title, accent);
}

export function initWebGlViewport(canvas, options = {}) {
  if (!canvas || typeof canvas.getContext !== "function") {
    return { ok: false, webgl: false, fallbackActive: false, renderer: "none", gl: null };
  }
  const title = options.title || "Starhub Viewport";
  const accent = options.accent || "#00f2fe";

  if (canvas.dataset.shViewportBound !== "true") {
    canvas.dataset.shViewportBound = "true";
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      recordFailure("webgl", "webglcontextlost");
      emitRuntimeEvent("webgl:lost", { canvas });
      resolve2dCanvas(canvas, title, accent);
    });
    canvas.addEventListener("webglcontextrestored", () => {
      recordSuccess("webgl");
      emitRuntimeEvent("webgl:restored", { canvas });
      options.onRestore?.(canvas);
    });
  }

  if (isCircuitOpen("webgl")) {
    resolve2dCanvas(canvas, title, accent);
    return { ok: false, webgl: false, fallbackActive: true, renderer: "2d-fallback", gl: null, circuitOpen: true };
  }

  canvas.dataset.shGlAttempted = "true";
  let gl = null;
  try {
    gl = canvas.getContext("webgl2", options.contextAttributes) || canvas.getContext("webgl", options.contextAttributes);
  } catch {
    gl = null;
  }

  if (!gl) {
    recordFailure("webgl", "context-unavailable");
    resolve2dCanvas(canvas, title, accent);
    return { ok: false, webgl: false, fallbackActive: true, renderer: "2d-fallback", gl: null };
  }

  recordSuccess("webgl");
  const isWebGl2 = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext;
  return { ok: true, webgl: true, fallbackActive: false, renderer: isWebGl2 ? "webgl2" : "webgl1", gl };
}
