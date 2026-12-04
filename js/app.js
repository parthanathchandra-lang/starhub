import { CATEGORIES, AI_MODES, HOST_DOMAINS, LANGUAGE_PACKS } from "./config.js";
import { detectRegion, checkItemAccess, applyRouteSeoMeta, getLegalDocuments } from "./compliance.js";
import { idbSet, idbGet } from "./storage-idb.js";
import { fetchAggregatedFeeds, searchOSM, getWeatherSafe, fetchGamesCatalog, fetchWikiSummary } from "./connectors.js";
import { getAutocompleteSuggestions, searchAllSources } from "./providers.js";
import { bindPlayerControls, detectDataSaver } from "./player.js";
import { routeAiPrompt } from "./ai-router.js";
import {
  loadState,
  saveState,
  hydrateStateFromIdb,
  getActiveUser,
  createProfile,
  recordHistoryEvent,
  groupHistoryByDate
} from "./store.js";

let state = loadState();
let region = detectRegion(state.countryOverride);
let selectedCategory = "All";
let historyFilter = "all";
let cleanupPlayer = null;
let pendingAction = null;

let gamesCache = [];
let wikiResult = null;
let feedTopic = "javascript";
let feedCache = { hackerNews: [], devTo: [], errors: [], fromCache: false };
let osmQuery = "Guwahati";
let osmResults = [];
let osmError = "";
let weatherInfo = null;

const appView = document.getElementById("appView");
const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const searchSuggestions = document.getElementById("searchSuggestions");
const countrySelect = document.getElementById("countrySelect");
const langSelect = document.getElementById("langSelect");
const userSelect = document.getElementById("userSelect");
const addAccountBtn = document.getElementById("addAccountBtn");
const ageBtn = document.getElementById("ageBtn");
const regionBadge = document.getElementById("regionBadge");
const netBadge = document.getElementById("netBadge");
const menuBtn = document.getElementById("menuBtn");
const sidebar = document.getElementById("sidebar");
const ageModal = document.getElementById("ageModal");
const ageModalMsg = document.getElementById("ageModalMsg");
const birthYearInput = document.getElementById("birthYearInput");
const cancelAgeBtn = document.getElementById("cancelAgeBtn");
const confirmAgeBtn = document.getElementById("confirmAgeBtn");

function escapeHtml(val) {
  return String(val ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function updateNetworkBadge() {
  netBadge.textContent = navigator.onLine ? "Online" : "Offline Cache";
  netBadge.classList.toggle("badge-muted", !navigator.onLine);
}

function updateTopBar() {
  const user = getActiveUser(state);
  region = detectRegion(state.countryOverride);
  const pack = LANGUAGE_PACKS[state.language] |

| LANGUAGE_PACKS.en;

  document.documentElement.lang = state.language;
  document.documentElement.dir = pack.dir;

  regionBadge.textContent = `${region.countryCode} • ${region.minAge}+`;
  countrySelect.value = region.countryCode;
  langSelect.value = state.language;

  userSelect.innerHTML = Object.values(state.users)
    .map((u) => `<option value="${escapeHtml(u.id)}">${escapeHtml(u.name)}</option>`)
    .join("");
  userSelect.value = state.activeUserId;

  ageBtn.textContent = user.ageVerified ? `Age: ${region.minAge}+ OK` : "Verify Age";
  updateNetworkBadge();
}

function requestAccess(video, onGranted) {
  const user = getActiveUser(state);
  const check = checkItemAccess(video, user, region);
  if (check.allowed) {
    onGranted();
    return;
  }
  if (check.code === "AGE_REQUIRED") {
    ageModalMsg.textContent = check.reason;
    birthYearInput.value = "";
    pendingAction = onGranted;
    ageModal.classList.remove("hidden");
    return;
  }
  alert(check.reason);
}

function parseHashRoute() {
  const raw = window.location.hash.replace(/^#/, "") |

| "/";
  const [pathPart, queryPart] = raw.split("?");
  return { path: pathPart |

| "/", params: new URLSearchParams(queryPart |
| "") };
}

function setActiveNav(path) {
  document.querySelectorAll(".nav-link").forEach((link) => {
    const route = link.getAttribute("data-route");
    link.classList.toggle("active", route === path |

| (route === "/" && path === ""));
  });
}

function renderVideoCard(video, user) {
  const liked = user.likes.includes(video.id);
  const saved = user.watchLater.includes(video.id);
  const ageTag = video.ageRestricted ? ` • ${region.minAge}+` : "";

  return `
    <article class="card">
      <div class="thumb" data-watch="${escapeHtml(video.id)}">
        <span>${escapeHtml(video.category)}${escapeHtml(ageTag)}</span>
        <strong>${escapeHtml(video.duration)}</strong>
      </div>
      <div class="card-body">
        <h3 class="card-title" data-watch="${escapeHtml(video.id)}">${escapeHtml(video.title)}</h3>
        <div class="meta">${escapeHtml(video.channel)} • ${Number(video.views).toLocaleString()} views</div>
        <div class="row-actions">
          <button type="button" class="btn-primary" data-watch="${escapeHtml(video.id)}">Watch</button>
          <button type="button" class="btn-secondary" data-like="${escapeHtml(video.id)}">${liked ? "♥ Liked" : "♡ Like"}</button>
          <button type="button" class="btn-secondary" data-later="${escapeHtml(video.id)}">${saved ? "✓ Saved" : "+ Later"}</button>
        </div>
      </div>
    </article>
  `;
}

function bindCardActions() {
  const user = getActiveUser(state);

  appView.querySelectorAll("[data-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedCategory = btn.getAttribute("data-cat");
      render();
    });
  });

  appView.querySelectorAll("[data-watch]").forEach((el) => {
    el.addEventListener("click", () => {
      const id = el.getAttribute("data-watch");
      const video = state.videos.find((v) => v.id === id);
      if (!video) return;
      requestAccess(video, () => {
        window.location.hash = `#/watch?v=${encodeURIComponent(id)}`;
      });
    });
  });

  appView.querySelectorAll("[data-like]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-like");
      const idx = user.likes.indexOf(id);
      if (idx >= 0) user.likes.splice(idx, 1);
      else user.likes.push(id);
      saveState(state);
      render();
    });
  });

  appView.querySelectorAll("[data-later]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-later");
      const idx = user.watchLater.indexOf(id);
      if (idx >= 0) user.watchLater.splice(idx, 1);
      else user.watchLater.push(id);
      saveState(state);
      render();
    });
  });
}

function renderFeed(trending = false) {
  const user = getActiveUser(state);
  const pack = LANGUAGE_PACKS[state.language] |

| LANGUAGE_PACKS.en;
  let items = state.videos.filter((v) => v.type !== "short");
  if (selectedCategory !== "All") items = items.filter((v) => v.category === selectedCategory);
  if (trending) items = [...state.videos].sort((a, b) => b.views - a.views);

  appView.innerHTML = `
    <h1>${trending ? "Trending Across Hub" : escapeHtml(pack.homeTitle)}</h1>
    <div class="chips">
      ${CATEGORIES.map((c) => `<button type="button" class="chip ${selectedCategory === c ? "active" : ""}" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join("")}
    </div>
    <div class="grid">
      ${items.map((v) => renderVideoCard(v, user)).join("") |

| `<p class="meta">No videos in this category.</p>`}
    </div>
  `;
  bindCardActions();
}

function renderShorts() {
  const user = getActiveUser(state);
  const shorts = state.videos.filter((v) => v.type === "short");
  const current = shorts[0] |

| state.videos[0];
  if (current) {
    recordHistoryEvent(user, { id: current.id, kind: "short", title: current.title, ref: current.id });
    saveState(state);
  }

  appView.innerHTML = `
    <h1>Shorts</h1>
    ${
      current
        ? `
          <div class="shorts-frame">
            <video src="${escapeHtml(current.streamUrl)}" controls playsinline loop></video>
            <div class="card-body">
              <strong>${escapeHtml(current.title)}</strong>
              <div class="meta">${escapeHtml(current.channel)} • ${Number(current.views).toLocaleString()} views</div>
              <div class="row-actions">
                <button type="button" class="btn-secondary" data-like="${escapeHtml(current.id)}">${user.likes.includes(current.id) ? "♥ Liked" : "♡ Like"}</button>
                <button type="button" class="btn-secondary" data-later="${escapeHtml(current.id)}">${user.watchLater.includes(current.id) ? "✓ Saved" : "+ Watch Later"}</button>
              </div>
            </div>
          </div>
        `
        : `<p class="meta">No shorts uploaded yet.</p>`
    }
  `;
  bindCardActions();
}

function renderWatch(videoId) {
  const user = getActiveUser(state);
  const video = state.videos.find((v) => v.id === videoId) |

| state.videos[0];
  if (!video) return;

  const access = checkItemAccess(video, user, region);
  if (!access.allowed) {
    appView.innerHTML = `
      <div class="panel">
        <h2>Access Restricted</h2>
        <p class="warn-text">${escapeHtml(access.reason)}</p>
        <div class="row-actions">
          <a href="#/" class="btn-secondary">Back Home</a>
          ${access.code === "AGE_REQUIRED" ? `<button id="openAgeFromWatch" type="button" class="btn-primary">Verify Age</button>` : ""}
        </div>
      </div>
    `;
    document.getElementById("openAgeFromWatch")?.addEventListener("click", () => {
      ageModalMsg.textContent = access.reason;
      pendingAction = () => render();
      ageModal.classList.remove("hidden");
    });
    return;
  }

  recordHistoryEvent(user, { id: video.id, kind: video.type === "short" ? "short" : "video", title: video.title, ref: video.id });
  saveState(state);

  const isSub = user.subscriptions.includes(video.channel);
  const comments = state.comments[video.id] |

| [];
  const dataSaverActive = user.dataSaver |

| detectDataSaver();

  appView.innerHTML = `
    <div class="watch-layout">
      <div>
        <div class="player-wrap">
          <video id="mainVideo" src="${escapeHtml(video.streamUrl)}" controls playsinline></video>
        </div>
        <div id="captionOverlay" class="caption-overlay hidden"></div>

        <div class="panel">
          <h1 style="margin:0 0 8px 0;font-size:1.25rem">${escapeHtml(video.title)}</h1>
          <div class="meta">${escapeHtml(video.channel)} • ${Number(video.views).toLocaleString()} views • ${escapeHtml(video.category)}</div>
          <p>${escapeHtml(video.description)}</p>
          <div class="row-actions">
            <button id="subBtn" type="button" class="${isSub ? "btn-secondary" : "btn-primary"}">${isSub ? "✓ Subscribed" : "Subscribe"}</button>
            <button type="button" class="btn-secondary" data-like="${escapeHtml(video.id)}">${user.likes.includes(video.id) ? "♥ Liked" : "♡ Like"}</button>
            <button type="button" class="btn-secondary" data-later="${escapeHtml(video.id)}">${user.watchLater.includes(video.id) ? "✓ Watch Later" : "+ Watch Later"}</button>
            <select id="qualitySelect" aria-label="Video quality preference">
              <option value="auto" ${dataSaverActive ? "" : "selected"}>Quality: Auto</option>
              <option value="1080p">1080p HD</option>
              <option value="720p">720p</option>
              <option value="360p" ${dataSaverActive ? "selected" : ""}>360p (Data Saver)</option>
            </select>
            <select id="speedSelect" aria-label="Playback speed">
              <option value="0.75">0.75x</option>
              <option value="1" selected>1x</option>
              <option value="1.5">1.5x</option>
              <option value="2">2x</option>
            </select>
            <button id="ccBtn" type="button" class="btn-secondary">CC</button>
            <button id="miniBtn" type="button" class="btn-secondary">Mini</button>
          </div>
        </div>

        <div class="panel">
          <h2>Comments (${comments.length})</h2>
          <form id="commentForm" class="inline-form">
            <input id="commentInput" type="text" placeholder="Reply as ${escapeHtml(user.name)}..." required />
            <button type="submit" class="btn-primary">Post</button>
          </form>
          ${comments.map((c) => `<div class="list-row"><strong>${escapeHtml(c.author)}</strong><div>${escapeHtml(c.text)}</div></div>`).join("") |

| `<p class="meta">No comments yet.</p>`}
        </div>
      </div>
      <aside>
        <div class="panel" style="margin-top:0">
          <h2>Up Next</h2>
          ${state.videos.filter((v) => v.id !== video.id).map((v) => `
            <div class="list-row">
              <div class="card-title" data-watch="${escapeHtml(v.id)}">${escapeHtml(v.title)}</div>
              <div class="meta">${escapeHtml(v.channel)} • ${escapeHtml(v.duration)}</div>
            </div>
          `).join("")}
        </div>
      </aside>
    </div>
  `;

  bindCardActions();
  document.getElementById("subBtn")?.addEventListener("click", () => {
    const idx = user.subscriptions.indexOf(video.channel);
    if (idx >= 0) user.subscriptions.splice(idx, 1);
    else user.subscriptions.push(video.channel);
    saveState(state);
    render();
  });

  const videoEl = document.getElementById("mainVideo");
  if (videoEl) {
    cleanupPlayer = bindPlayerControls(videoEl, {
      videoId: video.id,
      captionText: video.captionText,
      onQualifiedView: (id) => {
        const target = state.videos.find((v) => v.id === id);
        if (target) {
          target.views += 1;
          saveState(state);
        }
      }
    });
  }

  document.getElementById("commentForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = document.getElementById("commentInput")?.value.trim();
    if (!text) return;
    if (!state.comments[video.id]) state.comments[video.id] = [];
    state.comments[video.id].unshift({ author: user.name, text });
    saveState(state);
    render();
  });
}

async function loadGames(q = "") {
  gamesCache = await fetchGamesCatalog(q);
  render();
}

function renderStore() {
  const user = getActiveUser(state);

  appView.innerHTML = `
    <h1>Games & Apps Store (Play Store Style)</h1>
    <p class="meta">Powered by FreeToGame & RAWG (when configured). Game attributions link back to source providers.</p>
    <form id="gameSearchForm" class="inline-form">
      <input id="gameSearchInput" type="text" placeholder="Filter games (e.g., shooter, strategy, rpg)..." />
      <button type="submit" class="btn-primary">Find Games</button>
    </form>
    <div class="grid">
      ${gamesCache.map((g) => {
        const installed = user.installedGames.includes(g.id);
        return `
          <article class="card">
            <div class="thumb game-thumb">
              ${g.thumbnail ? `<img src="${escapeHtml(g.thumbnail)}" alt="${escapeHtml(g.title)}" loading="lazy" />` : ""}
              <span>${escapeHtml(g.genre |

| "Game")}</span>
              <strong>${escapeHtml(g.platform |

| "Web")}</strong>
            </div>
            <div class="card-body">
              <h3 class="card-title">${escapeHtml(g.title)}</h3>
              <div class="meta">${escapeHtml(g.publisher |

| g.attribution |
| "")}</div>
              <p class="meta">${escapeHtml((g.description |

| "").slice(0, 90))}</p>
              <div class="row-actions">
                <a class="btn-primary" href="${escapeHtml(g.url)}" target="_blank" rel="noopener noreferrer" data-install-game="${escapeHtml(g.id)}" data-game-title="${escapeHtml(g.title)}">${installed ? "Play / Open ↗" : "Install / Play ↗"}</a>
                <span class="meta">Source: <a href="${g.attribution === "RAWG.io" ? "https://rawg.io" : "https://www.freetogame.com"}" target="_blank" rel="noopener noreferrer">${escapeHtml(g.attribution |

| "Partner")}</a></span>
              </div>
            </div>
          </article>
        `;
      }).join("") |

| `<p class="meta">Loading games catalog...</p>`}
    </div>
  `;

  document.getElementById("gameSearchForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = document.getElementById("gameSearchInput")?.value.trim() |

| "";
    void loadGames(val);
  });

  appView.querySelectorAll("[data-install-game]").forEach((el) => {
    el.addEventListener("click", () => {
      const id = el.getAttribute("data-install-game");
      const title = el.getAttribute("data-game-title");
      if (!user.installedGames.includes(id)) user.installedGames.push(id);
      recordHistoryEvent(user, { id, kind: "game", title, ref: id });
      saveState(state);
    });
  });

  if (gamesCache.length === 0) void loadGames("");
}

function renderCommunity() {
  const user = getActiveUser(state);

  appView.innerHTML = `
    <h1>Community Posts, Polls & Threads</h1>
    <div class="panel">
      <form id="postForm">
        <div class="field">
          <label for="postBody">Create Community Post (as ${escapeHtml(user.name)})</label>
          <textarea id="postBody" rows="2" placeholder="Share an update, video link, or question..." required></textarea>
        </div>
        <button type="submit" class="btn-primary">Publish Post</button>
      </form>
    </div>
    ${state.posts.map((p) => `
      <article class="panel">
        <div class="row-actions" style="justify-content:space-between">
          <strong>${escapeHtml(p.author)} <span class="meta">${escapeHtml(p.handle |

| "")}</span></strong>
          <span class="meta">${escapeHtml(p.timeAgo)}</span>
        </div>
        <p>${escapeHtml(p.text)}</p>
        ${p.poll ? p.poll.map((opt) => `
          <div style="margin:6px 0">
            <button type="button" class="btn-secondary" data-vote="${escapeHtml(p.id)}:${escapeHtml(opt.id)}">${escapeHtml(opt.label)} (${opt.votes})</button>
          </div>
        `).join("") : ""}
        <div class="row-actions" style="margin-top:8px">
          <button type="button" class="btn-secondary" data-like-post="${escapeHtml(p.id)}">♥ Like (${p.likes})</button>
        </div>
        <div style="margin-top:10px">
          ${(p.replies |

| []).map((r) => `<div class="list-row"><strong>${escapeHtml(r.author)}:</strong> ${escapeHtml(r.text)}</div>`).join("")}
        </div>
      </article>
    `).join("")}
  `;

  document.getElementById("postForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = document.getElementById("postBody")?.value.trim();
    if (!text) return;
    const newPost = { id: `post_${Date.now()}`, author: user.name, handle: `@${user.name.toLowerCase()}`, timeAgo: "Just now", text, likes: 0, replies: [] };
    state.posts.unshift(newPost);
    recordHistoryEvent(user, { id: newPost.id, kind: "post", title: text.slice(0, 60) });
    saveState(state);
    render();
  });

  appView.querySelectorAll("[data-vote]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [pid, oid] = btn.getAttribute("data-vote").split(":");
      const post = state.posts.find((p) => p.id === pid);
      const opt = post?.poll?.find((o) => o.id === oid);
      if (opt) {
        opt.votes += 1;
        recordHistoryEvent(user, { id: pid, kind: "post", title: `Voted: ${opt.label}` });
        saveState(state);
        render();
      }
    });
  });

  appView.querySelectorAll("[data-like-post]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const pid = btn.getAttribute("data-like-post");
      const post = state.posts.find((p) => p.id === pid);
      if (post) {
        post.likes += 1;
        saveState(state);
        render();
      }
    });
  });
}

function renderImages() {
  const user = getActiveUser(state);
  appView.innerHTML = `
    <h1>Images & Discovery Pins</h1>
    <div class="masonry-grid">
      ${state.images.map((img) => {
        const saved = user.savedImages.includes(img.id);
        return `
          <div cl