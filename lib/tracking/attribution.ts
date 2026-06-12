/** Shared attribution shapes — captured client-side, stamped server-side. */

export interface TouchData {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  fbclid?: string;
  ttclid?: string;
  gclid?: string;
  referrer?: string;
  landing_path?: string;
  at?: string; // ISO timestamp of the touch
}

export interface AttributionData {
  first?: TouchData; // first-touch, never overwritten
  last?: TouchData; // updated on each new tagged visit
  source_city_page?: string; // slug, when the lead came through a city page
}

export const ATTR_COOKIE = "nmr_attr";
export const SESSION_COOKIE = "nmr_session_id";
export const ATTR_COOKIE_DAYS = 90;

const TOUCH_KEYS: (keyof TouchData)[] = [
  "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term",
  "fbclid", "ttclid", "gclid",
];

/** Extract tracked params from a URL. Returns null when nothing is tagged. */
export function touchFromUrl(url: URL, referrer: string): TouchData | null {
  const touch: TouchData = {};
  let tagged = false;
  for (const key of TOUCH_KEYS) {
    const v = url.searchParams.get(key);
    if (v) {
      touch[key] = v.slice(0, 300);
      tagged = true;
    }
  }
  if (!tagged) return null;
  touch.referrer = referrer.slice(0, 300) || undefined;
  touch.landing_path = url.pathname;
  touch.at = new Date().toISOString();
  return touch;
}

/** Parse the nmr_attr cookie value (raw, possibly URI-encoded). */
export function parseAttrCookie(raw: string | undefined | null): AttributionData | null {
  if (!raw) return null;
  try {
    return JSON.parse(decodeURIComponent(raw)) as AttributionData;
  } catch {
    try {
      return JSON.parse(raw) as AttributionData;
    } catch {
      return null;
    }
  }
}

/** Meta's fbc cookie format from a raw fbclid. */
export function fbcFromClickId(fbclid: string | undefined, touchAt: string | undefined): string | undefined {
  if (!fbclid) return undefined;
  const ts = touchAt ? new Date(touchAt).getTime() : Date.now();
  return `fb.1.${ts}.${fbclid}`;
}
