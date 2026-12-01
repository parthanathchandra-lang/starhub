// lib/filter-engine.js - Pure universal filter & ranking engine (works in Browser + Node)
export function filterAndRankItems(items = [], criteria = {}) {
  if (!Array.isArray(items)) return [];

  const query = typeof criteria.query === "string" ? criteria.query.trim().toLowerCase() : "";
  const category = typeof criteria.category === "string" ? criteria.category.trim().toLowerCase() : "all";
  const platform = typeof criteria.platform === "string" ? criteria.platform.trim().toLowerCase() : "all";
  const requiredTags = Array.isArray(criteria.tags)
    ? criteria.tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean)
    : [];
  const sortBy = criteria.sortBy || "relevance";

  const filtered = items.filter((item) => {
    if (!item || typeof item !== "object") return false;

    if (category !== "all" && String(item.category || "").toLowerCase() !== category) {
      return false;
    }

    if (platform !== "all") {
      const hasPlatform =
        String(item.platform || "").toLowerCase() === platform ||
        (Array.isArray(item.storages) &&
          item.storages.some((s) => String(s.type || "").toLowerCase() === platform));
      if (!hasPlatform) return false;
    }

    const itemTags = Array.isArray(item.tags)
      ? item.tags.map((t) => String(t).toLowerCase())
      : [];

    if (requiredTags.length > 0 && !requiredTags.every((t) => itemTags.includes(t))) {
      return false;
    }

    if (query) {
      const haystack = [
        item.title,
        item.description,
        item.creator,
        ...itemTags
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      if (!haystack.includes(query)) return false;
    }

    return true;
  });

  return filtered.sort((a, b) => {
    if (sortBy === "newest") {
      return Number(b.updatedAt || 0) - Number(a.updatedAt || 0);
    }
    if (sortBy === "mirrors") {
      const countA = Array.isArray(a.storages) ? a.storages.length : 0;
      const countB = Array.isArray(b.storages) ? b.storages.length : 0;
      return countB - countA;
    }
    const scoreA = (Array.isArray(a.storages) ? a.storages.length * 10 : 0) + Number(a.priority || 0);
    const scoreB = (Array.isArray(b.storages) ? b.storages.length * 10 : 0) + Number(b.priority || 0);
    return scoreB - scoreA;
  });
}
