// js/external/platform-registry.js - Verified external & Starhubigdp creator link detector
export const PLATFORMS = {
  starhub: {
    id: "starhub",
    label: "Starhub / Starhubigdp",
    iconId: "icon-starhub",
    accent: "#00f2fe",
    hosts: ["starhubigdp", "starhub.vercel.app", "parthanathchandr.github.io"]
  },
  youtube: {
    id: "youtube",
    label: "YouTube",
    iconId: "icon-youtube",
    accent: "#ff4e45",
    hosts: ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "youtube-nocookie.com"]
  },
  playstore: {
    id: "playstore",
    label: "Google Play",
    iconId: "icon-playstore",
    accent: "#3ddc84",
    hosts: ["play.google.com"]
  },
  github: {
    id: "github",
    label: "GitHub",
    iconId: "icon-github",
    accent: "#e1e2eb",
    hosts: ["github.com", "gist.github.com", "raw.githubusercontent.com"]
  },
  telegram: {
    id: "telegram",
    label: "Telegram",
    iconId: "icon-telegram",
    accent: "#29b6f6",
    hosts: ["t.me", "telegram.me", "telegram.org"]
  },
  x: {
    id: "x",
    label: "X",
    iconId: "icon-x",
    accent: "#e1e2eb",
    hosts: ["x.com", "twitter.com"]
  },
  instagram: {
    id: "instagram",
    label: "Instagram",
    iconId: "icon-instagram",
    accent: "#f77737",
    hosts: ["instagram.com", "www.instagram.com"]
  },
  discord: {
    id: "discord",
    label: "Discord",
    iconId: "icon-discord",
    accent: "#7289da",
    hosts: ["discord.com", "discord.gg"]
  }
};

export function classifyUrl(rawUrl) {
  if (typeof rawUrl !== "string" || !rawUrl.trim()) {
    return { valid: false, platform: null, url: null, isSameOrigin: false };
  }

  const trimmed = rawUrl.trim();
  if (trimmed.startsWith("/") || trimmed.startsWith("#")) {
    return {
      valid: true,
      platform: PLATFORMS.starhub,
      url: trimmed,
      isSameOrigin: true
    };
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, platform: null, url: null, isSameOrigin: false };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { valid: false, platform: null, url: null, isSameOrigin: false };
  }

  const host = parsed.hostname.toLowerCase();
  const isSameOrigin = typeof window !== "undefined" && parsed.origin === window.location.origin;

  if (isSameOrigin || host.includes("starhub")) {
    return { valid: true, platform: PLATFORMS.starhub, url: parsed.toString(), isSameOrigin };
  }

  for (const platform of Object.values(PLATFORMS)) {
    if (platform.id === "starhub") continue;
    const matched = platform.hosts.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
    if (matched) {
      return { valid: true, platform, url: parsed.toString(), isSameOrigin: false };
    }
  }

  return {
    valid: true,
    platform: { id: "external", label: host, iconId: "icon-link", accent: "#b9cacb", hosts: [host] },
    url: parsed.toString(),
    isSameOrigin: false
  };
}

export function createPlatformLinkElement(rawUrl, customLabel = "") {
  const info = classifyUrl(rawUrl);
  if (!info.valid) return null;

  const a = document.createElement("a");
  a.href = info.url;
  a.className = "sh-platform-chip";
  a.style.setProperty("--chip-accent", info.platform.accent);

  if (!info.isSameOrigin) {
    a.target = "_blank";
    a.rel = "noopener noreferrer nofollow";
  }

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "16");
  svg.setAttribute("height", "16");
  svg.setAttribute("aria-hidden", "true");

  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", `/assets/icons/platforms.svg#${info.platform.iconId}`);
  svg.appendChild(use);

  const text = document.createElement("span");
  text.textContent = customLabel.trim() || info.platform.label;

  a.appendChild(svg);
  a.appendChild(text);
  return a;
}
