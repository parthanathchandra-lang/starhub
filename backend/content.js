import { supabase, callCircleWithFallback } from './api';

const STARTER_CATALOG = [
  {
    id: 'demo-1',
    title: 'StarHub Creator Showcase',
    type: 'video',
    category: 'Entertainment',
    age_tag: 'All',
    views: '12.4K',
    source_type: 'native',
    video_url: '',
  },
  {
    id: 'demo-2',
    title: 'Official Web / Embed Discovery Demo',
    type: 'embed',
    category: 'Gaming',
    age_tag: '13+',
    views: '8.9K',
    source_type: 'official_embed',
    embed_url: 'https://starhubigdb.pages.dev',
  },
];

export async function getHomeFeed() {
  try {
    if (supabase) {
      const { data, error } = await supabase
        .from('contents')
        .select('*')
        .eq('status', 'approved')
        .limit(30);
      if (!error && Array.isArray(data) && data.length > 0) {
        return data;
      }
    }
  } catch (_) {}

  try {
    const remote = await callCircleWithFallback('/feed');
    if (Array.isArray(remote?.items) && remote.items.length > 0) {
      return remote.items;
    }
  } catch (_) {}

  return STARTER_CATALOG;
}

export async function searchContent(query = '') {
  const q = query.trim().toLowerCase();
  const feed = await getHomeFeed();
  const inAppMatches = !q
    ? feed
    : feed.filter(
        (item) =>
          (item.title || '').toLowerCase().includes(q) ||
          (item.category || '').toLowerCase().includes(q)
      );

  return {
    inApp: inAppMatches,
    externalQuery: query.trim(),
  };
}

export async function getShortsFeed() {
  const feed = await getHomeFeed();
  const shorts = feed.filter((item) => item.type === 'short');
  return shorts.length > 0 ? shorts : feed;
}
