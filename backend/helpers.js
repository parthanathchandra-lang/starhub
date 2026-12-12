import { SITE_CONFIG } from './api';

export function isAgeAllowed(ageTag = 'All') {
  const tag = String(ageTag || 'All').trim();
  const norm = tag === '18' ? '18+' : tag;
  if (norm === '18+' && !SITE_CONFIG.legal.age18Plus) return false;
  return SITE_CONFIG.rules.allowedAgeTagsActive.includes(norm);
}

export function sanitizeCategories(categories, fallback = ['General']) {
  const raw = Array.isArray(categories) ? categories : categories ? [categories] : [];
  const seen = new Set();
  const clean = [];
  for (const c of raw) {
    const v = String(c || '').trim();
    if (!v) continue;
    const key = v.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    clean.push(v);
  }
  if (clean.length === 0) return fallback.slice(0, SITE_CONFIG.rules.maxCategories);
  return clean.slice(0, SITE_CONFIG.rules.maxCategories);
}

export function validateUpload({ title, categories, ageTag }) {
  if (!String(title || '').trim()) return { ok: false, error: 'Title is required.' };
  const cats = sanitizeCategories(categories, []);
  if (cats.length < SITE_CONFIG.rules.minCategories || cats.length > SITE_CONFIG.rules.maxCategories) {
    return {
      ok: false,
      error: `Select ${SITE_CONFIG.rules.minCategories} to ${SITE_CONFIG.rules.maxCategories} categories.`,
    };
  }
  if (!isAgeAllowed(ageTag)) return { ok: false, error: '18+ tag is currently DISABLED.' };
  return { ok: true, data: { title: String(title).trim(), categories: cats, ageTag } };
}

export function getLockStatus() {
  const locks = SITE_CONFIG.locks || {};
  return {
    freeOnly: !!locks.freeOnly,
    noTransaction: !!locks.noTransaction,
    noTracking: !!locks.noTracking,
    noCookie: locks.noCookie !== undefined ? !!locks.noCookie : !!locks.noTracking,
    age18Plus: !!SITE_CONFIG.legal.age18Plus,
  };
}

export function formatLockSummary() {
  return [
    SITE_CONFIG.locks.freeOnly ? 'FREE_ONLY' : 'FREE_OFF',
    SITE_CONFIG.locks.noTransaction ? 'NO_TRANSACTION' : 'TX_ON',
    SITE_CONFIG.locks.noTracking ? 'ZERO_TRACKING' : 'TRACK_ON',
    SITE_CONFIG.legal.age18Plus ? '18+ ON' : '18+ OFF',
  ].join(' • ');
}

export function getLegalRoutes() {
  const base = SITE_CONFIG.urls.primary;
  return {
    privacy: `${base}/legal/privacy-policy.html`,
    terms: `${base}/legal/terms.html`,
    dmca: `${base}/legal/dmca-copyright.html`,
    refund: `${base}/legal/refund-policy.html`,
    community: `${base}/legal/community-guidelines.html`,
    grievance: `${base}/legal/grievance-officer.html`,
  };
}
