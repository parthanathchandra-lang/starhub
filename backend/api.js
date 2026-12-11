import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '';

export const CIRCLE_ENDPOINTS = {
  primaryWeb: process.env.EXPO_PUBLIC_PRIMARY_WEB_URL || 'https://starhubigdp.vercel.app',
  cfUnlimited: process.env.EXPO_PUBLIC_CF_UNLIMITED_URL || 'https://starhubigdb.pages.dev',
  firebaseRights: process.env.EXPO_PUBLIC_FIREBASE_RIGHTS_URL || 'https://starhubigdp.web.app',
  renderApi: process.env.EXPO_PUBLIC_RENDER_API_URL || 'https://starhubigdp.onrender.com',
  surgeBackup: process.env.EXPO_PUBLIC_SURGE_BACKUP_URL || 'https://starhub-eta.surge.sh',
};

export const supabase =
  SUPABASE_URL && SUPABASE_ANON_KEY
    ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

export async function fetchWithTimeout(url, options = {}, timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function callCircleWithFallback(path, options = {}) {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const candidates = [
    `${CIRCLE_ENDPOINTS.renderApi}${cleanPath}`,
    `${CIRCLE_ENDPOINTS.primaryWeb}/api${cleanPath}`,
    `${CIRCLE_ENDPOINTS.surgeBackup}/fallback${cleanPath}.json`,
  ];

  let lastError = null;
  for (const endpoint of candidates) {
    try {
      return await fetchWithTimeout(endpoint, options, 4500);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error('All circle endpoints unreachable');
}

export async function getVideos() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('contents')
    .select('*')
    .eq('status', 'approved')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function uploadContent(payload) {
  if (!payload?.copyright_agree) {
    throw new Error('Copyright checkbox is required before publishing.');
  }
  const catCount = Array.isArray(payload?.categories)
    ? payload.categories.length
    : payload?.category
    ? 1
    : 0;
  if (catCount < 1 || catCount > 3) {
    throw new Error('Select between 1 and 3 categories.');
  }
  if (!['All', '13+', '18+'].includes(payload?.age_tag)) {
    throw new Error('Select a valid Age Tag (All, 13+, or 18+).');
  }
  if (!supabase) {
    throw new Error('Supabase client not configured.');
  }
  return await supabase.from('contents').insert([payload]);
}
