// api/upload.js - Serverless mirror validator & priority sorter
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "GET") {
    return res.status(200).json({
      ok: true,
      service: "starhub-upload-broker",
      supportedMirrors: ["catbox", "gofile", "zerox0", "ipfs"],
      note: "Direct client upload is used for free hosts; this endpoint validates and sorts mirror priority."
    });
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ ok: false, error: "Invalid JSON body" });
    }
  }

  const storages = Array.isArray(body?.storages) ? body.storages : [];
  const mirrors = storages
    .filter(
      (item) =>
        item &&
        typeof item === "object" &&
        typeof item.url === "string" &&
        /^https?:\/\//i.test(item.url.trim())
    )
    .slice(0, 8)
    .map((item, idx) => ({
      type: typeof item.type === "string" && item.type.trim() ? item.type.trim().toLowerCase() : "mirror",
      url: item.url.trim(),
      priority:
        typeof item.priority === "number" && Number.isFinite(item.priority) ? item.priority : idx
    }))
    .sort((a, b) => a.priority - b.priority);

  const sha256 =
    typeof body?.sha256 === "string" && /^[a-f0-9]{64}$/i.test(body.sha256.trim())
      ? body.sha256.trim().toLowerCase()
      : null;

  return res.status(200).json({
    ok: true,
    count: mirrors.length,
    mirrors,
    sha256
  });
}
