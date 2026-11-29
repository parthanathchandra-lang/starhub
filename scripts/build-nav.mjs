// scripts/build-nav.mjs - Zero-dependency static nav, manifest, sitemap & unlink builder
import fs from "fs";
import path from "path";

const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has("--dry-run");
const CHECK_MODE = args.has("--check");
const UNLINK_MODE = args.has("--unlink");
const WRITE_FILES = !DRY_RUN && !CHECK_MODE;

const RAW_SITE_URL = (process.env.SITE_URL || "https://example.com").trim();

function parseSiteTarget(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    const origin = parsed.origin;
    const envBase =
      process.env.BASE_PATH !== undefined
        ? process.env.BASE_PATH.trim().replace(/^\/+|\/+$/g, "")
        : parsed.pathname.replace(/^\/+|\/+$/g, "");
    const basePath = envBase ? `/${envBase}` : "";
    return { origin, basePath, fullBase: `${origin}${basePath}` };
  } catch {
    const clean = rawUrl.replace(/\/+$/, "") || "https://example.com";
    return { origin: clean, basePath: "", fullBase: clean };
  }
}

const { basePath: BASE_PATH, fullBase: FULL_SITE_BASE } = parseSiteTarget(RAW_SITE_URL);

const SKIP_DIRS = new Set([
  ".git",
  "node_modules",
  ".vercel",
  ".netlify",
  ".github",
  "scripts",
  "dist",
  "build",
  "public",
  "data",
  "js",
  "css",
  "assets",
  "images",
  "img",
  "fonts",
]);

const PRIVATE_SEG =
  /^(private|secret|draft|drafts|archive|test|tests|internal|backup|tmp|temp|node_modules)$/i;

const SECRET_RE =
  /(gh[pousr]_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9]{20,}|-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----)/;

const homeHref = BASE_PATH ? `${BASE_PATH}/` : "/";
const CSS_TAG = `<link rel="stylesheet" href="${BASE_PATH}/css/nav.css">`;
const NAV_TAG = `<nav id="main-nav" aria-label="Site navigation"><noscript><a href="${homeHref}">Home</a></noscript></nav>`;
const SCRIPT_TAG = `<script src="${BASE_PATH}/js/nav.js" defer></script>`;

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name.startsWith(".") || SKIP_DIRS.has(entry.name)) continue;
      walk(fullPath, out);
    } else if (entry.name === "index.html") {
      out.push(fullPath);
    }
  }
  return out;
}

function decodeEntities(str) {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function getMeta(html, name) {
  const patterns = [
    new RegExp(`<meta[^>]+name=["']${name}["'][^>]+content=["']([^"']*)["']`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+name=["']${name}["']`, "i"),
  ];
  for (const re of patterns) {
    const match = html.match(re);
    if (match && match[1] !== undefined) {
      return decodeEntities(match[1]);
    }
  }
  return null;
}

function getTitle(html) {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return match ? decodeEntities(match[1]) : null;
}

function humanizeSlug(slug) {
  return slug
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function validatePage(file) {
  const dir = path.dirname(file);
  const segs = dir === "." ? [] : dir.split(path.sep).filter(Boolean);

  if (segs.some((s) => PRIVATE_SEG.test(s))) return { ok: false, reason: "private/reserved folder" };
  if (segs.some((s) => /\s/.test(s))) return { ok: false, reason: "whitespace in folder name" };
  if (segs.some((s) => s !== s.toLowerCase())) return { ok: false, reason: "uppercase in folder path" };

  const html = fs.readFileSync(file, "utf8");
  if (html.trim().length < 20) return { ok: false, reason: "file too short/empty" };
  if (!/<\/(html|body)>/i.test(html)) return { ok: false, reason: "missing closing html/body tag" };
  if (SECRET_RE.test(html)) return { ok: false, reason: "high-signal secret pattern matched" };
  if (getMeta(html, "nav")?.toLowerCase() === "hide") return { ok: false, reason: "meta nav=hide" };

  const stat = fs.statSync(file);
  const robots = (getMeta(html, "robots") || "").toLowerCase();
  const noindex = robots.includes("noindex");

  return { ok: true, html, segs, mtime: stat.mtime.toISOString().slice(0, 10), noindex };
}

function injectHooks(html) {
  let next = html;
  const hasNav = /id=["']main-nav["']/i.test(next);
  const hasScript = /src=["'][^"']*\/js\/nav\.js(?:\?[^"']*)?["']/i.test(next);
  const hasCss = /href=["'][^"']*\/css\/nav\.css(?:\?[^"']*)?["']/i.test(next);

  if (!hasCss) {
    if (/<\/head>/i.test(next)) {
      next = next.replace(/<\/head>/i, `  ${CSS_TAG}\n</head>`);
    } else {
      next = `${CSS_TAG}\n${next}`;
    }
  }

  if (!hasNav) {
    if (/<body[^>]*>/i.test(next)) {
      next = next.replace(/<body[^>]*>/i, (tag) => `${tag}\n  ${NAV_TAG}`);
    } else {
      next = `${NAV_TAG}\n${next}`;
    }
  }

  if (!hasScript) {
    if (/<\/head>/i.test(next)) {
      next = next.replace(/<\/head>/i, `  ${SCRIPT_TAG}\n</head>`);
    } else if (/<\/body>/i.test(next)) {
      next = next.replace(/<\/body>/i, `  ${SCRIPT_TAG}\n</body>`);
    } else {
      next = `${next}\n${SCRIPT_TAG}\n`;
    }
  }

  return next;
}

function unlinkHooks(html) {
  return html
    .replace(/[ \t]*<nav[^>]*id=["']main-nav["'][^>]*>[\s\S]*?<\/nav>\r?\n?/gi, "")
    .replace(/[ \t]*<script[^>]*src=["'][^"']*\/js\/nav\.js(?:\?[^"']*)?["'][^>]*>\s*<\/script>\r?\n?/gi, "")
    .replace(/[ \t]*<link[^>]*href=["'][^"']*\/css\/nav\.css(?:\?[^"']*)?["'][^>]*>\r?\n?/gi, "");
}

function buildSitemapXml(routes) {
  const indexable = routes.filter((r) => !r.noindex);
  const urls = indexable
    .map((r) => {
      const cleanRoute = r.url === "/" ? "/" : r.url;
      const loc = `${FULL_SITE_BASE}${cleanRoute}`;
      const priority = r.depth === 0 ? "1.0" : r.depth === 1 ? "0.8" : "0.6";
      return [
        "  <url>",
        `    <loc>${escapeXml(loc)}</loc>`,
        `    <lastmod>${escapeXml(r.lastmod)}</lastmod>`,
        `    <priority>${priority}</priority>`,
        "  </url>",
      ].join("\n");
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urls,
    "</urlset>",
    "",
  ].join("\n");
}

const manifestPath = path.join("data", "nav.json");
const sitemapPath = path.join("sitemap.xml");

if (UNLINK_MODE) {
  let unlinkedCount = 0;
  for (const file of walk(".")) {
    const html = fs.readFileSync(file, "utf8");
    const cleaned = unlinkHooks(html);
    if (cleaned !== html) {
      unlinkedCount++;
      console.log(`UNLINK ${file}`);
      if (WRITE_FILES) {
        fs.writeFileSync(file, cleaned, "utf8");
      }
    }
  }
  console.log(`DONE (UNLINK) - HTML files cleaned: ${unlinkedCount}`);
  process.exit(0);
}

const prevRoutes = fs.existsSync(manifestPath)
  ? JSON.parse(fs.readFileSync(manifestPath, "utf8"))
  : [];
const prevUrls = new Set(prevRoutes.map((r) => r.url));

const routes = [];
let linkedCount = 0;

for (const file of walk(".")) {
  const check = validatePage(file);
  if (!check.ok) {
    console.log(`SKIP  ${file} -> ${check.reason}`);
    continue;
  }

  const { html, segs, mtime, noindex } = check;
  const depth = segs.length;
  const url = depth ? `/${segs.join("/")}/` : "/";

  const label =
    getMeta(html, "nav-label") ||
    (depth ? humanizeSlug(segs[depth - 1]) : "Home");

  const orderRaw = getMeta(html, "nav-order");
  const parsedOrder = orderRaw !== null && orderRaw !== "" ? Number(orderRaw) : NaN;
  const order = Number.isFinite(parsedOrder)
    ? parsedOrder
    : depth === 0
      ? -1000
      : 100;

  routes.push({
    name: label,
    title: getTitle(html) || label,
    description: getMeta(html, "description") || "",
    url,
    depth,
    order,
    noindex,
    lastmod: mtime,
    showInUI: depth <= 1,
    parent: depth > 1 ? `/${segs.slice(0, -1).join("/")}/` : "/",
  });

  const updatedHtml = injectHooks(html);
  if (updatedHtml !== html) {
    linkedCount++;
    console.log(`LINK  ${file} -> ${url}`);
    if (WRITE_FILES) {
      fs.writeFileSync(file, updatedHtml, "utf8");
    }
  }
}

routes.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));

const nextUrls = new Set(routes.map((r) => r.url));
const added = [...nextUrls].filter((u) => !prevUrls.has(u));
const removed = [...prevUrls].filter((u) => !nextUrls.has(u));

const nextJson = JSON.stringify(routes, null, 2) + "\n";
const prevJson = fs.existsSync(manifestPath) ? fs.readFileSync(manifestPath, "utf8") : "";
const manifestChanged = nextJson !== prevJson;

const nextSitemap = buildSitemapXml(routes);
const prevSitemap = fs.existsSync(sitemapPath) ? fs.readFileSync(sitemapPath, "utf8") : "";
const sitemapChanged = nextSitemap !== prevSitemap;

if (WRITE_FILES) {
  if (manifestChanged) {
    fs.mkdirSync("data", { recursive: true });
    fs.writeFileSync(manifestPath, nextJson, "utf8");
  }
  if (sitemapChanged) {
    fs.writeFileSync(sitemapPath, nextSitemap, "utf8");
  }
}

const modeLabel = CHECK_MODE ? "CHECK" : DRY_RUN ? "DRY RUN" : "LIVE";
console.log("--- Auto-Nav Summary ---");
console.log(`Mode:          ${modeLabel}`);
console.log(`Site Base:     ${FULL_SITE_BASE}`);
console.log(`Total routes:  ${routes.length}`);
console.log(`HTML updated:  ${linkedCount}`);
console.log(`Manifest diff: ${manifestChanged ? "CHANGED" : "UNCHANGED"}`);
console.log(`Sitemap diff:  ${sitemapChanged ? "CHANGED" : "UNCHANGED"}`);
if (added.length) console.log(`Added routes:  ${added.join(", ")}`);
if (removed.length) console.log(`Removed routes:${removed.join(", ")}`);

if (routes.length === 0) {
  console.warn("WARNING: No valid index.html pages found.");
}

if (CHECK_MODE && (linkedCount > 0 || manifestChanged || sitemapChanged)) {
  console.error("CHECK FAILED: Navigation files are out of date.");
  process.exit(1);
}
