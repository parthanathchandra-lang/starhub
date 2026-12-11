export const APP_LOCK = Object.freeze({
  FREE_ONLY: true,
  NO_TRANSACTION: true,
  NO_TRACKING: true,
  ZERO_COOKIES: true,
  AGE_18_PLUS_ENABLED: false,
  MIN_CATEGORIES: 1,
  MAX_CATEGORIES: 3,
  ALLOWED_AGE_TAGS_ACTIVE: ['All', '13+'],
  APPEAL_TARGET_HOURS: 48,
  GRIEVANCE_SLA_HOURS: 72,
});

export const ROLES = Object.freeze({
  USER: 'user',
  CREATOR: 'creator',
  DEV: 'dev',
  AFFILIATE: 'affiliate',
  EMBED_OWNER: 'embed_owner',
  PLATFORM_OWNER: 'platform_owner',
});
