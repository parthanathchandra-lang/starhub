// js/upload/hosts.js - Direct Catbox upload, Gofile upload, and IPFS gateway health check
function createLinkedSignal(externalSignal, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let onAbort = null;
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timer);
      controller.abort();
    } else {
      onAbort = () => controller.abort();
      externalSignal.addEventListener("abort", onAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    cleanup() {
      clearTimeout(timer);
      if (externalSignal && onAbort) {
        externalSignal.removeEventListener("abort", onAbort);
      }
    }
  };
}

export function getCatboxTimeoutMs(fileSize = 0) {
  if (fileSize > 50 * 1024 * 1024) return 180000;
  if (fileSize > 10 * 1024 * 1024) return 90000;
  return 25000;
}

export async function uploadToCatbox(file, { signal } = {}) {
  const fd = new FormData();
  fd.append("reqtype", "fileupload");
  fd.append("fileToUpload", file, file.name || "upload.bin");

  const linked = createLinkedSignal(signal, getCatboxTimeoutMs(file?.size || 0));
  try {
    const res = await fetch("https://catbox.moe/user/api.php", {
      method: "POST",
      body: fd,
      signal: linked.signal
    });
    const text = (await res.text()).trim();
    if (!res.ok || !/^https?:\/\//i.test(text)) {
      throw new Error(text || `Catbox HTTP ${res.status}`);
    }
    return { type: "catbox", provider: "catbox", url: text };
  } finally {
    linked.cleanup();
  }
}

export async function uploadToGofile(file, { signal } = {}) {
  const linked = createLinkedSignal(signal, 60000);
  try {
    const fd = new FormData();
    fd.append("file", file, file.name || "upload.bin");
    const res = await fetch("https://upload.gofile.io/uploadfile", {
      method: "POST",
      body: fd,
      signal: linked.signal
    });
    const data = await res.json().catch(() => ({}));
    const url = data?.data?.downloadPage || data?.data?.directLink || "";
    if (!res.ok || data?.status !== "ok" || !/^https?:\/\//i.test(url)) {
      throw new Error(data?.status || `Gofile HTTP ${res.status}`);
    }
    return { type: "gofile", provider: "gofile", url };
  } finally {
    linked.cleanup();
  }
}

export async function probeIpfsGateways(cid, { signal } = {}) {
  const cleanCid = String(cid || "").trim();
  if (!cleanCid) return [];

  const gateways = [
    `https://ipfs.io/ipfs/${cleanCid}`,
    `https://dweb.link/ipfs/${cleanCid}`,
    `https://w3s.link/ipfs/${cleanCid}`
  ];

  const checks = await Promise.all(
    gateways.map(async (url) => {
      const linked = createLinkedSignal(signal, 6000);
      try {
        const res = await fetch(url, { method: "HEAD", signal: linked.signal });
        return { url, ok: res.ok, status: res.status };
      } catch {
        return { url, ok: false, status: 0 };
      } finally {
        linked.cleanup();
      }
    })
  );

  return checks;
}
