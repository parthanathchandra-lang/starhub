import { APP_LOCK, ROLES } from '../config/app-lock';

function isValidHttpUrl(value = '') {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateSubmission({
  role,
  title = '',
  categories = [],
  ageTag = 'All',
  hasRights = false,
  externalUrl = '',
}) {
  const errors = [];

  if (!title.trim()) {
    errors.push('Title is required.');
  }

  if (
    !Array.isArray(categories) ||
    categories.length < APP_LOCK.MIN_CATEGORIES ||
    categories.length > APP_LOCK.MAX_CATEGORIES
  ) {
    errors.push(
      `Select between ${APP_LOCK.MIN_CATEGORIES} and ${APP_LOCK.MAX_CATEGORIES} categories.`
    );
  }

  if (!hasRights) {
    errors.push('Ownership / rights confirmation is required before publishing.');
  }

  if (ageTag === '18+' && !APP_LOCK.AGE_18_PLUS_ENABLED) {
    errors.push('18+ tag is currently DISABLED in app.');
  } else if (!APP_LOCK.ALLOWED_AGE_TAGS_ACTIVE.includes(ageTag)) {
    errors.push(
      `Allowed age tags right now: ${APP_LOCK.ALLOWED_AGE_TAGS_ACTIVE.join(', ')}.`
    );
  }

  const requiresUrl =
    role === ROLES.DEV || role === ROLES.AFFILIATE || role === ROLES.EMBED_OWNER;

  if (requiresUrl) {
    if (!externalUrl.trim()) {
      errors.push('Valid source/external URL or verified asset reference is required.');
    } else if (!isValidHttpUrl(externalUrl)) {
      errors.push('Enter a valid http:// or https:// URL.');
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    meta: {
      role,
      freeOnly: APP_LOCK.FREE_ONLY,
      noTransaction: APP_LOCK.NO_TRANSACTION,
      zeroTracking: APP_LOCK.NO_TRACKING,
      ageTagActive: ageTag,
      externalUrl: requiresUrl ? externalUrl.trim() : '',
    },
  };
}
