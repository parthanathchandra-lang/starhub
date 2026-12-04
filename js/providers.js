export function getAutocompleteSuggestions(query, videos, games, searchHistory = []) {
  const clean = (query |

| "").trim().toLowerCase();
  const results = [];

  for (const h of searchHistory.slice(0, 4)) {
    if (!clean |

| h.toLowerCase().includes(clean)) {
      results.push({ label: h, kind: "History" });
    }
  }

  for (const v of videos) {
    if (clean && v.title.toLowerCase().includes(clean)) {
      results.push({ label: v.title, kind: v.type === "short" ? "Short" : "Video" });
    }
  }

  for (const g of games) {
    if (clean && g.title?.toLowerCase().includes(clean)) {
      results.push({ label: g.title, kind: "Game" });
    }
  }

  return results.slice(0, 7);
}

export function searchAllSources(query, state) {
  const clean = (query |

| "").trim().toLowerCase();
  const match = (fields) => !clean |

| fields.join(" ").toLowerCase().includes(clean);

  const videos = state.videos.filter((v) => match([v.title, v.channel, v.category, v.description]));
  const posts = state.posts.filter((p) => match([p.author, p.text]));
  const images = state.images.filter((i) => match([i.title, i.board, i.source]));

  const externalWebLinks = clean
    ? [
        {
          engine: "Brave Search",
          title: `Continue "${query}" on Brave Web`,
          detail: "Opens in your device browser (preserves your existing logins safely).",
          url: `https://search.brave.com/search?q=${encodeURIComponent(query)}`
        },
        {
          engine: "Google",
          title: `Continue "${query}" on Google`,
          detail: "Opens web, video & shopping results in your browser.",
          url: `https://www.google.com/search?q=${encodeURIComponent(query)}`
        },
        {
          engine: "Google Play",
          title: `Find "${query}" Apps & Games on Play Store`,
          detail: "Opens Play Store app directly if installed on your device.",
          url: `https://play.google.com/store/search?q=${encodeURIComponent(query)}&c=apps`
        }
      ]
    : [];

  return { videos, posts, images, externalWebLinks };
}
