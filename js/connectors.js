import { executeWithFallback } from "./fallback-engine.js";
import { resolveApiUrl } from "./storage-idb.js";

export async function searchOSM(query) {
  const clean = (query |

| "").trim();
  if (!clean) return [];

  const { data } = await executeWithFallback([
    {
      url: resolveApiUrl(`/api/proxy?provider=osm&q=${encodeURIComponent(clean)}&limit=5`),
      parse: async (r) => {
        const j = await r.json();
        return j.items |

| [];
      }
    },
    {
      url: `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(clean)}&format=json&limit=5`,
      options: { headers: { Accept: "application/json" } },
      parse: async (r) => {
        const arr = await r.json();
        return (Array.isArray(arr) ? arr : []).map((x) => ({
          name: x.display_name,
          lat: x.lat,
          lon: x.lon,
          type: x.type |

| "place"
        }));
      }
    }
  ]);
  return data;
}

export async function getWeatherSafe(city = "Guwahati", lat = 26.1445, lon = 91.7362) {
  const { data } = await executeWithFallback([
    {
      url: resolveApiUrl(`/api/proxy?provider=weather&city=${encodeURIComponent(city)}`),
      parse: async (r) => {
        const j = await r.json();
        if (!j.configured |

| !j.items?.length) throw new Error("OpenWeather key not configured");
        return { source: "OpenWeather (Proxy)", ...j.items[0] };
      }
    },
    {
      url: `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&current_weather=true`,
      parse: async (r) => {
        const j = await r.json();
        return {
          source: "Open-Meteo (Free Keyless)",
          city,
          temp: j.current_weather?.temperature,
          humidity: "N/A",
          description: `Wind ${j.current_weather?.windspeed ?? 0} km/h`
        };
      }
    }
  ]);
  return data;
}

export async function fetchWikiSummary(query) {
  const clean = (query |

| "").trim();
  if (!clean) return null;
  const slug = encodeURIComponent(clean.replace(/\s+/g, "_"));

  try {
    const { data } = await executeWithFallback([
      {
        url: resolveApiUrl(`/api/proxy?provider=wikipedia&q=${encodeURIComponent(clean)}`),
        parse: async (r) => {
          const j = await r.json();
          return j.items?.[0] |

| null;
        }
      },
      {
        url: `https://en.wikipedia.org/api/rest_v1/page/summary/${slug}`,
        options: { headers: { "Api-User-Agent": "StarHubWeb/2.0 (https://starhubigdp.vercel.app)" } },
        parse: async (r) => {
          const d = await r.json();
          if (!d?.title) return null;
          return {
            title: d.title,
            description: d.description |

| "",
            extract: d.extract |

| "",
            thumbnail: d.thumbnail?.source |

| "",
            url: d.content_urls?.desktop?.page |

| ""
          };
        }
      }
    ]);
    return data;
  } catch {
    return null;
  }
}

export async function fetchGamesCatalog(query = "") {
  const clean = (query |

| "").trim();
  try {
    const { data } = await executeWithFallback([
      {
        url: resolveApiUrl(`/api/proxy?provider=rawg&q=${encodeURIComponent(clean |

| "javascript")}&limit=8`),
        parse: async (r) => {
          const j = await r.json();
          if (!j.configured |

| !j.items?.length) throw new Error("RAWG unavailable");
          return j.items;
        }
      },
      {
        url: resolveApiUrl(`/api/proxy?provider=freetogame&q=${encodeURIComponent(clean |

| "javascript")}&limit=8`),
        parse: async (r) => {
          const j = await r.json();
          if (!j.items?.length) throw new Error("FreeToGame proxy empty");
          return j.items;
        }
      }
    ]);
    return data;
  } catch {
    return [
      {
        id: "ftg_demo",
        title: "Open-Source Web Arcade Demo",
        genre: "Arcade / Web",
        platform: "Browser PWA",
        publisher: "StarHub",
        thumbnail: "",
        description: "Playable offline-ready web game sample (connect Vercel proxy for live FreeToGame & RAWG feeds).",
        url: "https://www.freetogame.com",
        attribution: "FreeToGame"
      }
    ];
  }
}

export async function fetchAggregatedFeeds(topic = "javascript") {
  const clean = encodeURIComponent((topic |

| "javascript").trim().toLowerCase());
  const [hnRes, devRes] = await Promise.allSettled([
    executeWithFallback([
      {
        url: resolveApiUrl("/api/proxy?provider=hackernews&limit=6"),
        parse: async (r) => (await r.json()).items |

| []
      },
      {
        url: "https://hacker-news.firebaseio.com/v0/topstories.json",
        parse: async (r) => {
          const ids = await r.json();
          const items = await Promise.all(
            (ids |

| []).slice(0, 5).map((id) =>
              fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`).then((x) => x.json()).catch(() => null)
            )
          );
          return items.filter(Boolean).map((i) => ({
            source: "Hacker News",
            title: i.title |

| "Untitled",
            url: i.url |

| `https://news.ycombinator.com/item?id=${i.id}`,
            author: i.by |

| "unknown",
            score: i.score ?? 0
          }));
        }
      }
    ]),
    executeWithFallback([
      {
        url: resolveApiUrl(`/api/proxy?provider=devto&q=${clean}&limit=6`),
        parse: async (r) => (await r.json()).items |

| []
      },
      {
        url: `https://dev.to/api/articles?tag=${clean}&per_page=6`,
        parse: async (r) => {
          const arr = await r.json();
          return (Array.isArray(arr) ? arr : []).map((x) => ({
            source: "Dev.to",
            title: x.title,
            description: x.description |

| "",
            url: x.url,
            author: x.user?.name |

| "Author"
          }));
        }
      }
    ])
  ]);

  return {
    hackerNews: hnRes.status === "fulfilled" ? hnRes.value.data : [],
    devTo: devRes.status === "fulfilled" ? devRes.value.data : [],
    errors: [
      hnRes.status === "rejected" ? `HN: ${hnRes.reason?.message}` : null,
      devRes.status === "rejected" ? `Dev.to: ${devRes.reason?.message}` : null
    ].filter(Boolean)
  };
}
