// js/viewport-controller.js - Dual-canvas WebGL + 2D fallback controller with ResizeObserver
import { onRuntimeEvent } from "./p2p/runtime-bus.js";
import { draw2dFallback, initWebGlViewport } from "./p2p/viewport.js";

function measureBox(el, fallbackEl) {
  const dpr =
    typeof window !== "undefined" && window.devicePixelRatio
      ? Math.min(2, window.devicePixelRatio)
      : 1;
  const rectW = el?.clientWidth || fallbackEl?.clientWidth || el?.width || 640;
  const rectH = el?.clientHeight || fallbackEl?.clientHeight || el?.height || 360;
  const cssW = Math.max(1, rectW);
  const cssH = Math.max(1, rectH);
  return {
    cssW,
    cssH,
    width: Math.max(1, Math.round(cssW * dpr)),
    height: Math.max(1, Math.round(cssH * dpr))
  };
}

export function createViewportController({
  canvas,
  fallbackCanvas,
  statusEl,
  title = "Starhub Viewport",
  accent = "#00f2fe",
  contextAttributes,
  onReady,
  autoMount = true
} = {}) {
  let state = { ok: false, webgl: false, fallbackActive: false, renderer: "none", gl: null };
  let destroyed = false;
  let observersStarted = false;
  let resizeObserver = null;
  let webglCanvas = null;
  let twoDCanvas = null;
  let createdFallbackCanvas = false;
  let currentVisible = null;

  function setStatus(text) {
    if (!destroyed && statusEl) statusEl.textContent = text;
  }

  function showOnly(which) {
    if (currentVisible === which) return;
    currentVisible = which;
    if (webglCanvas) webglCanvas.style.display = which === "webgl" ? "" : "none";
    if (twoDCanvas) twoDCanvas.style.display = which === "2d" ? "" : "none";
  }

  function ensureCanvases() {
    if (webglCanvas && twoDCanvas) return;

    if (canvas && fallbackCanvas) {
      webglCanvas = canvas;
      twoDCanvas = fallbackCanvas;
      return;
    }

    if (canvas?.tagName === "CANVAS") {
      webglCanvas = canvas;
      twoDCanvas = document.createElement("canvas");
      twoDCanvas.width = canvas.width || 640;
      twoDCanvas.height = canvas.height || 360;
      twoDCanvas.className = canvas.className;
      twoDCanvas.style.cssText = canvas.style.cssText;
      twoDCanvas.style.display = "none";
      canvas.parentNode?.insertBefore(twoDCanvas, canvas.nextSibling);
      createdFallbackCanvas = true;
      return;
    }

    if (canvas) {
      webglCanvas = document.createElement("canvas");
      twoDCanvas = document.createElement("canvas");
      webglCanvas.width = twoDCanvas.width = 640;
      webglCanvas.height = twoDCanvas.height = 360;
      twoDCanvas.style.display = "none";
      canvas.appendChild(webglCanvas);
      canvas.appendChild(twoDCanvas);
      createdFallbackCanvas = true;
    }
  }

  function applyRendererState(nextState) {
    if (nextState.webgl) {
      state = nextState;
      showOnly("webgl");
      setStatus(`Renderer: ${state.renderer}`);
    } else {
      showOnly("2d");
      const { width, height } = measureBox(twoDCanvas, webglCanvas?.parentElement);
      if (twoDCanvas && (twoDCanvas.width !== width || twoDCanvas.height !== height)) {
        twoDCanvas.width = width;
        twoDCanvas.height = height;
      }
      draw2dFallback(twoDCanvas, { title, accent });
      state = { ...nextState, fallbackActive: true, renderer: "2d-fallback", gl: null };
      setStatus("Renderer: 2D fallback");
    }
  }

  function mount() {
    if (destroyed) return state;
    ensureCanvases();
    if (!webglCanvas) {
      setStatus("Renderer: unavailable - No canvas");
      return state;
    }

    const initial = initWebGlViewport(webglCanvas, {
      title,
      accent,
      contextAttributes,
      onRestore(restoredCanvas) {
        if (destroyed) return;
        const restored = initWebGlViewport(restoredCanvas || webglCanvas, {
          title,
          accent,
          contextAttributes
        });
        applyRendererState(restored);
        handleResize();
        onReady?.(state);
      }
    });

    applyRendererState(initial);
    handleResize();
    onReady?.(state);
    return state;
  }

  function handleResize() {
    if (destroyed || !webglCanvas) return;
    if (typeof document !== "undefined" && document.hidden) return;

    const target = state.webgl ? webglCanvas : twoDCanvas;
    if (!target || target.style.display === "none") return;

    const { width, height } = measureBox(target, webglCanvas.parentElement);

    if (!state.webgl) {
      if (twoDCanvas && (twoDCanvas.width !== width || twoDCanvas.height !== height)) {
        twoDCanvas.width = width;
        twoDCanvas.height = height;
      }
      draw2dFallback(twoDCanvas, { title, accent });
      return;
    }

    const gl = state.gl;
    if (!gl || typeof gl.viewport !== "function") return;

    if (target.width !== width || target.height !== height) {
      target.width = width;
      target.height = height;
      gl.viewport(0, 0, width, height);
    }
  }

  const offLost = onRuntimeEvent("webgl:lost", () => {
    if (destroyed) return;
    state = { ...state, ok: false, webgl: false, fallbackActive: true, renderer: "2d-fallback", gl: null };
    showOnly("2d");
    handleResize();
    setStatus("WebGL context lost — switched to 2D fallback");
  });

  const offRestored = onRuntimeEvent("webgl:restored", () => {
    if (destroyed) return;
    setStatus("WebGL context restored");
    mount();
  });

  function startObservers() {
    if (observersStarted || destroyed) return;
    observersStarted = true;
    const observeTarget = webglCanvas?.parentNode || webglCanvas;
    if (typeof ResizeObserver !== "undefined" && observeTarget) {
      resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(observeTarget);
    } else if (typeof window !== "undefined") {
      window.addEventListener("resize", handleResize, { passive: true });
    }
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleResize);
    }
  }

  if (autoMount) {
    mount();
    startObservers();
  }

  return {
    mount: () => {
      const s = mount();
      startObservers();
      return s;
    },
    resize: handleResize,
    getState: () => state,
    getCanvases: () => ({ webglCanvas, twoDCanvas }),
    destroy() {
      if (destroyed) return;
      destroyed = true;
      offLost();
      offRestored();
      resizeObserver?.disconnect();
      resizeObserver = null;
      if (typeof window !== "undefined") window.removeEventListener("resize", handleResize);
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", handleResize);
      if (createdFallbackCanvas && twoDCanvas) {
        twoDCanvas.remove();
      }
      try {
        state.gl?.getExtension("WEBGL_lose_context")?.loseContext();
      } catch {}
    }
  };
}
