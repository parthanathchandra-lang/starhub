// js/worker.js - Module Worker for Background Tasks (No Puter)
self.onmessage = async (e) => {
  const { type, text } = e.data || {};
  if (type === "echo") {
    self.postMessage({ ok: true, text: "Worker OK: " + String(text || "") });
    return;
  }
  if (type === "ai") {
    try {
      const { pipeline } = await import(
        "https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2"
      );
      const classifier = await pipeline(
        "sentiment-analysis",
        "Xenova/distilbert-base-uncased-finetuned-sst-2-english"
      );
      const out = await classifier(String(text || "Starhub is great"));
      self.postMessage({ ok: true, out });
    } catch (err) {
      self.postMessage({ ok: false, error: err?.message || String(err) });
    }
  }
};
