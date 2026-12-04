import { INITIAL_VIDEOS, INITIAL_POSTS, INITIAL_IMAGES } from "./config.js";
import { idbSet, idbGet } from "./storage-idb.js";

const STORAGE_KEY = "starhub_state_v2";

function createUserProfile(id, name, ageVerified = false) {
  return {
    id,
    name,
    ageVerified,
    dataSaver: false,
    aiMode: "auto",
    subscriptions: ["StarHub Engineering"],
    watchLater: ["vid_2"],
    likes: [],
    playlists: { Favorites: ["vid_1"], Courses: ["vid_2"] },
    savedImages: ["img_1"],
    installedGames: [],
    searchHistory: [],
    activityHistory: [],
    aiChats: []
  };
}

function createInitialState() {
  return {
    activeUserId: "u_alex",
    countryOverride: "",
    language: "en",
    users: {
      u_alex: createUserProfile("u_alex", "Alex", true),
      u_maya: createUserProfile("u_maya", "Maya", false)
    },
    videos: INITIAL_VIDEOS,
    posts: INITIAL_POSTS,
    images: INITIAL_IMAGES,
    comments: {
      vid_1: [
        { author: "Maya", text: "Runs smoothly on Vercel, Cloudflare Pages, Render, Surge, and Firebase!" }
      ]
    }
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialState();
      saveState(initial);
      return initial;
    }
    const parsed = JSON.parse(raw);
    return {
      ...createInitialState(),
      ...parsed,
      users: { ...createInitialState().users, ...(parsed.users |

| {}) }
    };
  } catch {
    return createInitialState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Fallback to IndexedDB on quota pressure
  }
  void idbSet(STORAGE_KEY, state);
}

export async function hydrateStateFromIdb(currentState) {
  const saved = await idbGet(STORAGE_KEY, null);
  if (saved && saved.users && Array.isArray(saved.videos)) {
    return { ...currentState, ...saved };
  }
  return currentState;
}

export function getActiveUser(state) {
  return state.users[state.activeUserId] |

| state.users.u_alex;
}

export function createProfile(state, rawName) {
  const clean = String(rawName |

| "").trim().slice(0, 24);
  if (!clean) return null;
  const id = `u_${clean.toLowerCase().replace(/[^a-z0-9]/g, "")}_${Date.now().toString().slice(-4)}`;
  state.users[id] = createUserProfile(id, clean, false);
  state.activeUserId = id;
  saveState(state);
  return state.users[id];
}

export function recordHistoryEvent(user, item) {
  const entry = {
    id: item.id |

| `evt_${Date.now()}`,
    kind: item.kind |

| "video", // video | short | post | game | search | image | affiliate
    title: item.title |

| "Item",
    ref: item.ref |

| "",
    at: new Date().toISOString()
  };
  user.activityHistory = [
    entry,
    ...(user.activityHistory |

| []).filter((x) => !(x.kind === entry.kind && x.title === entry.title))
  ].slice(0, 60);
}

export function groupHistoryByDate(entries = []) {
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startYesterday = startToday - 86_400_000;

  const groups = { Today: [], Yesterday: [], Past: [] };
  for (const item of entries) {
    const ts = new Date(item.at).getTime();
    if (ts >= startToday) groups.Today.push(item);
    else if (ts >= startYesterday) groups.Yesterday.push(item);
    else groups.Past.push(item);
  }
  return groups;
}
