// js/ai.js - Local Browser AI Only (No Puter, No API Key)
let _pipe = null;

export async function checkWebGPU() {
  try {
    if (!navigator.gpu) {
      return "WebGPU not available - falling back to WebGL/CPU.";
    }
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) {
      return "No WebGPU adapter found - falling back to WebGL/CPU.";
    }
    return "WebGPU available - GPU acceleration ready.";
  } catch (err) {
    return "WebGPU check failed - falling back to CPU: " + (err?.message || String(err));
  }
}

export async function askAI(prompt, onProgress) {
  try {
    const { pipeline, env } = await import(
      "https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2"
    );
    env.allowLocalModels = false;
    if (env?.backends?.onnx?.wasm) {
      env.backends.onnx.wasm.numThreads = 1;
    }

    if (!_pipe) {
      _pipe = await pipeline("text2text-generation", "Xenova/flan-t5-small", {
        progress_callback: (p) => {
          if (onProgress && p?.status) {
            const pct = typeof p.progress === "number" ? ` ${Math.round(p.progress)}%` : "";
            onProgress(`${p.status}${pct}`);
          }
        }
      });
    }

    const out = await _pipe(prompt, { max_new_tokens: 100 });
    return out?.[0]?.generated_text || "No response generated.";
  } catch (err) {
    return "Local AI error: " + (err?.message || String(err));
  }
}

export async function checkTF() {
  try {
    if (!window.tf) {
      await new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.20.0/dist/tf.min.js";
        script.onload = resolve;
        script.onerror = () => reject(new Error("Failed to load TensorFlow.js from CDN"));
        document.head.appendChild(script);
      });
    }
    return "TensorFlow.js ready - v" + window.tf.version.tfjs;
  } catch (err) {
    return "TensorFlow.js error: " + (err?.message || String(err));
  }
}

window.askAI = askAI;
window.checkWebGPU = checkWebGPU;
window.checkTF = checkTF;
