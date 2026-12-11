import { createClient } from '@supabase/supabase-js';
import { APP_LOCK, ROLES } from '../src/config/app-lock';

const envVal = (nextKey, expoKey, nodeKey, fallback = '') =>
  process.env[nextKey] || process.env[expoKey] || process.env[nodeKey] || fallback;

export const CIRCLE_ENDPOINTS = Object.freeze({
  primaryWeb: envVal(
    'NEXT_PUBLIC_PRIMARY_WEB_URL',
    'EXPO_PUBLIC_PRIMARY_WEB_URL',
    'PRIMARY_WEB_URL',
    'https://starhubigdp.vercel.app'
  ),
  cfUnlimited: envVal(
    'NEXT_PUBLIC_CF_UNLIMITED_URL',
    'EXPO_PUBLIC_CF_UNLIMITED_URL',
    'CF_UNLIMITED_URL',
    'https://starhubigdb.pages.dev'
  ),
  firebaseRights: envVal(
    'NEXT_PUBLIC_FIREBASE_RIGHTS_URL',
    'EXPO_PUBLIC_FIREBASE_RIGHTS_URL',
    'FIREBASE_RIGHTS_URL',
    'https://starhubigdp.web.app'
  ),
  renderApi: envVal(
    'NEXT_PUBLIC_RENDER_API_URL',
    'EXPO_PUBLIC_RENDER_API_URL',
    'RENDER_API_URL',
    'https://starhubigdp.onrender.com'
  ),
  surgeBackup: envVal(
    'NEXT_PUBLIC_SURGE_BACKUP_URL',
    'EXPO_PUBLIC_SURGE_BACKUP_URL',
    'SURGE_BACKUP_URL',
    'https://starhub-eta.surge.sh'
  ),
});

export const SITE_CONFIG = Object.freeze({
  urls: Object.freeze({
    primary: CIRCLE_ENDPOINTS.primaryWeb,
    cfUnlimited: CIRCLE_ENDPOINTS.cfUnlimited,
    firebaseRights: CIRCLE_ENDPOINTS.firebaseRights,
    renderApi: CIRCLE_ENDPOINTS.renderApi,
    surgeBackup: CIRCLE_ENDPOINTS.surgeBackup,
  }),
  locks: Object.freeze({
    freeOnly: APP_LOCK.FREE_ONLY,
    noCookie: APP_LOCK.ZERO_COOKIES,
    noTracking: APP_LOCK.NO_TRACKING,
    noTransaction: APP_LOCK.NO_TRANSACTION,
  }),
  legal: Object.freeze({
    dpdp: true,
    gdpr: true,
    ccpa: true,
    coppa: true,
    dsa: true,
    eprivacy: true,
    kyc: false,
    age18Plus: APP_LOCK.AGE_18_PLUS_ENABLED,
  }),
  rules: Object.freeze({
    minCategories: APP_LOCK.MIN_CATEGORIES,
    maxCategories: APP_LOCK.MAX_CATEGORIES,
    allowedAgeTagsActive: APP_LOCK.ALLOWED_AGE_TAGS_ACTIVE,
    appealTargetHours: APP_LOCK.APPEAL_TARGET_HOURS,
    grievanceSlaHours: APP_LOCK.GRIEVANCE_SLA_HOURS,
  }),
  roles: ROLES,
});

const SUPABASE_URL = envVal(
  'NEXT_PUBLIC_SUPABASE_URL',
  'EXPO_PUBLIC_SUPABASE_URL',
  'SUPABASE_URL',
  ''
);
const SUPABASE_ANON_KEY = envVal(
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'EXPO_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_ANON_KEY',
  ''
);

export const supabase =
  SUPABASE_URL && SUPABASE_ANON_KEY
    ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

export function assertFreeOnlyCompliance(payload = {}) {
  if (!SITE_CONFIG.locks.freeOnly || !SITE_CONFIG.locks.noTransaction) {
    throw new Error('FREE_ONLY / NO_TRANSACTION lock is active; paid transactions are disabled.');
  }
  if (
    payload.isPaid ||
    payload.requiresPayment ||
    payload.tipAmount > 0 ||
    payload.payoutAmount > 0
  ) {
    throw new Error('Transactions, tipping, and payouts are disabled under NO_TRANSACTION.');
  }
  return true;
}

export async function pingEndpoint(url, timeoutMs = 2500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'HEAD',
      cache: 'no-store',
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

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
  assertFreeOnlyCompliance(options);
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  // Vercel -> Cloudflare -> Surge -> Render (cold-start safe last fallback)
  const candidates = [
    `${CIRCLE_ENDPOINTS.primaryWeb}/api${cleanPath}`,
    `${CIRCLE_ENDPOINTS.cfUnlimited}${cleanPath}.json`,
    `${CIRCLE_ENDPOINTS.surgeBackup}/fallback${cleanPath}.json`,
    `${CIRCLE_ENDPOINTS.renderApi}${cleanPath}`,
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

export async function getVideos({ include18Plus = false } = {}) {
  if (!supabase) return [];
  let query = supabase
    .from('contents')
    .select('*')
    .eq('status', 'approved')
    .order('created_at', { ascending: false });

  if (!SITE_CONFIG.legal.age18Plus || !include18Plus) {
    query = query.neq('age_tag', '18+');
  }

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function uploadContent(payload) {
  assertFreeOnlyCompliance(payload);

  if (!payload?.copyright_agree) {
    throw new Error('Copyright checkbox is required before publishing.');
  }

  const catCount = Array.isArray(payload?.categories)
    ? payload.categories.length
    : payload?.category
      ? 1
      : 0;

  if (catCount < SITE_CONFIG.rules.minCategories || catCount > SITE_CONFIG.rules.maxCategories) {
    throw new Error(
      `Select between ${SITE_CONFIG.rules.minCategories} and ${SITE_CONFIG.rules.maxCategories} categories.`
    );
  }

  if (!['All', '13+', '18+'].includes(payload?.age_tag)) {
    throw new Error('Select a valid Age Tag (All, 13+, or 18+).');
  }

  if (!SITE_CONFIG.legal.age18Plus && payload?.age_tag === '18+') {
    throw new Error('18+ content is currently disabled by site configuration.');
  }

  if (!SITE_CONFIG.rules.allowedAgeTagsActive.includes(payload?.age_tag)) {
    throw new Error(
      `Allowed age tags right now: ${SITE_CONFIG.rules.allowedAgeTagsActive.join(', ')}.`
    );
  }

  if (!supabase) {
    throw new Error('Supabase client not configured.');
  }

  return await supabase.from('contents').insert([payload]);
}
