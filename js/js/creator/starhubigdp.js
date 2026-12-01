// js/creator/starhubigdp.js - Renders Starhubigdp creator card with real platform icons & share button
import { createPlatformLinkElement } from "../external/platform-registry.js";
import { buildPortableShareUrl } from "../share/universal-link.js";

export async function renderCreatorCard(containerSelector = "[data-creator-card]") {
  const container = document.querySelector(containerSelector);
  if (!container) return;

  let profile;
  try {
    const res = await fetch("/data/creator-starhubigdp.json", { cache: "no-store" });
    profile = await res.json();
  } catch {
    profile = {
      handle: "Starhubigdp",
      displayName: "Starhubigdp",
      tagline: "Local-First Web Workbench & Open Mirrors",
      icon: "/icon.svg",
      links: [{ label: "Starhub Home", url: "/" }]
    };
  }

  container.textContent = "";
  const card = document.createElement("aside");
  card.className = "sh-card sh-creator-box";

  const title = document.createElement("h2");
  title.textContent = profile.displayName || "Starhubigdp";

  const bio = document.createElement("p");
  bio.className = "sh-muted";
  bio.textContent = profile.tagline || "";

  const linksRow = document.createElement("div");
  linksRow.className = "sh-actions";

  for (const item of profile.links || []) {
    const linkEl = createPlatformLinkElement(item.url, item.label);
    if (linkEl) linksRow.appendChild(linkEl);
  }

  const shareBtn = document.createElement("button");
  shareBtn.type = "button";
  shareBtn.className = "sh-btn sh-btn-primary";
  shareBtn.textContent = "Copy Portable Creator Link";
  shareBtn.addEventListener("click", async () => {
    const shareUrl = buildPortableShareUrl({
      title: profile.displayName,
      category: "creator",
      creator: profile.handle,
      links: (profile.links || []).map((l) => l.url)
    });
    try {
      await navigator.clipboard.writeText(shareUrl);
      shareBtn.textContent = "Copied!";
      setTimeout(() => {
        shareBtn.textContent = "Copy Portable Creator Link";
      }, 1800);
    } catch {
      window.prompt("Copy this portable Starhubigdp link:", shareUrl);
    }
  });

  linksRow.appendChild(shareBtn);
  card.append(title, bio, linksRow);
  container.appendChild(card);
}
