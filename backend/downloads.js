import { supabase, SITE_CONFIG, assertFreeOnlyCompliance } from './api';

function getItemAgeTag(item = {}) {
  return item.age_tag || item.ageTag || 'All';
}

export function canDownloadItem(item) {
  if (!item || typeof item !== 'object') {
    return { allowed: false, reason: 'Invalid item.' };
  }

  const ageTag = getItemAgeTag(item);
  if (ageTag === '18+' && !SITE_CONFIG.legal.age18Plus) {
    return { allowed: false, reason: '18+ content is currently DISABLED.' };
  }

  if (!SITE_CONFIG.rules.allowedAgeTagsActive.includes(ageTag)) {
    return { allowed: false, reason: `Age tag ${ageTag} is not active.` };
  }

  if (item.isPaid || item.requiresPayment || (item.price && Number(item.price) > 0)) {
    return {
      allowed: false,
      reason: 'Paid transactions are disabled under FREE_ONLY + NO_TRANSACTION.',
    };
  }

  const targetUrl =
    item.download_url ||
    item.file_url ||
    item.video_url ||
    item.image_url ||
    item.embed_url ||
    item.url ||
    '';

  if (!targetUrl) {
    return { allowed: false, reason: 'Download source URL missing.' };
  }

  return { allowed: true, reason: 'OK', url: targetUrl, ageTag };
}

export async function getAvailableDownloads({ include18Plus = false } = {}) {
  assertFreeOnlyCompliance({});

  let rawItems = [];
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('contents')
        .select('*')
        .eq('status', 'approved')
        .eq('downloadable', true)
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        rawItems = data;
      } else {
        const fallbackRes = await supabase
          .from('contents')
          .select('*')
          .eq('status', 'approved')
          .order('created_at', { ascending: false });
        if (!fallbackRes.error && Array.isArray(fallbackRes.data)) {
          rawItems = fallbackRes.data.filter((row) => row?.downloadable !== false);
        }
      }
    } catch (_) {
      rawItems = [];
    }
  }

  const allow18 = Boolean(SITE_CONFIG.legal.age18Plus && include18Plus);

  return rawItems
    .filter((item) => {
      const ageTag = getItemAgeTag(item);
      if (ageTag === '18+' && !allow18) return false;
      return canDownloadItem(item).allowed;
    })
    .map((item) => {
      const check = canDownloadItem(item);
      return {
        ...item,
        age_tag: check.ageTag,
        downloadUrl: check.url,
        isFreeOnly: SITE_CONFIG.locks.freeOnly,
        noTransaction: SITE_CONFIG.locks.noTransaction,
        zeroTracking: SITE_CONFIG.locks.noTracking,
      };
    });
}
