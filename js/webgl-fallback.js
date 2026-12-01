// js/webgl-fallback.js - Deterministic 2D Canvas fallback with safe non-zero dimensions
export function render2dFallback(canvas, { label = "Starhub 2D Fallback", accent = "#00f2fe" } = {}) {
  if (!canvas || typeof canvas.getContext !== "function") return false;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;

  const rawW = canvas.width || canvas.clientWidth || 640;
  const rawH = canvas.height || canvas.clientHeight || 360;
  const w = rawW > 0 ? rawW : 640;
  const h = rawH > 0 ? rawH : 360;

  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;

  ctx.fillStyle = "#10131a";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, Math.max(20, w - 24), Math.max(20, h - 24));

  ctx.fillStyle = "#e1e2eb";
  ctx.font = "600 15px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, w / 2, h / 2 - 10);

  ctx.fillStyle = "#b9cacb";
  ctx.font = "12px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText("WebGL unavailable or context lost — 2D canvas active", w / 2, h / 2 + 14);
  return true;
}
