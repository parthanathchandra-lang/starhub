import { SITE_CONFIG } from './api';

export function isAgeAllowed(ageTag = 'All') {
  const tag = ageTag || 'All';
  if (tag === '18+' && !SITE_CONFIG.legal.age18Plus) return false;
  return SITE_CONFIG.rules.allowedAgeTagsActive.includes(tag);
}

export function sanitizeCategories(categories, fallback = ['General']) {
  const raw = Array.isArray(categories)
    ? categories.filter(Boolean)
    : categories
      ? [categories]
      : fallback;

  if (raw.length === 0) return fallback.slice(0, SITE_CONFIG.rules.maxCategories);
  return raw.slice(0, SITE_CONFIG.rules.maxCategories);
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
