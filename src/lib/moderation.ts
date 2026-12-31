import { doc, getDoc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';

export interface AppConfig {
  announcementEnabled: boolean;
  announcementText: string;
  announcementType: 'info' | 'update' | 'warning';
  maintenanceBanner: boolean;
  appVersion: string;
  latestUpdateTitle: string;
  latestUpdateBody: string;
  updatedAt?: unknown;
}

export const DEFAULT_APP_CONFIG: AppConfig = {
  announcementEnabled: false,
  announcementText: '',
  announcementType: 'info',
  maintenanceBanner: false,
  appVersion: '3.0',
  latestUpdateTitle: '',
  latestUpdateBody: '',
};

const FLAGGED_PATTERNS: RegExp[] = [
  /\b(fuck|shit|bitch|bastard|asshole|dickhead|motherfucker|slut|whore|cunt|retard)\b/i,
  /\b(nigger|nigga|faggot|kys|kill\s*yourself|die\s*bitch|i\s*will\s*kill\s*you)\b/i,
  /\b(nude|nudes|porn|xxx|hentai|sex\s*chat|send\s*pics)\b/i,
  /\b(free\s*robux|free\s*nitro|hack\s*account|steal\s*password|scam\s*link)\b/i,
  /\b(idiot|loser|ugly\s*freak|go\s*die|dumbass|stupid\s*fool)\b/i,
];

const BLOCKED_BANNER_PATTERNS: RegExp[] = [
  /scheduled\s+updates/i,
  /in\s+progress/i,
  /maintenance/i,
  /\bf[\s*._-]*u[\s*._-]*c?[\s*._-]*k/i,
  /\bf[\s*._-]*u+\b/i,
  /\bfck\b/i,
  /\bfuq\b/i,
];

export function checkInappropriateContent(text: string): {
  flagged: boolean;
  matchedTerms: string[];
} {
  const sample = (text || '').trim();
  if (!sample) return { flagged: false, matchedTerms: [] };
  const matches: string[] = [];
  for (const rx of FLAGGED_PATTERNS) {
    const m = sample.match(rx);
    if (m?.[0]) {
      matches.push(m[0].toLowerCase().slice(0, 32));
    }
  }
  return {
    flagged: matches.length > 0,
    matchedTerms: Array.from(new Set(matches)).slice(0, 6),
  };
}

export function isBlockedBannerText(text: string): boolean {
  const sample = (text || '').trim();
  if (!sample) return false;
  if (checkInappropriateContent(sample).flagged) return true;
  return BLOCKED_BANNER_PATTERNS.some((rx) => rx.test(sample));
}

/**
 * Privacy-safe SHA-256 hash of a normalized email/Gmail address so banned emails
 * can be blocked on login without exposing raw email lists publicly.
 */
export async function hashEmail(email: string): Promise<string> {
  const normalized = (email || '').trim().toLowerCase();
  if (!normalized) return '';
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(normalized));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Safe deterministic fallback if subtle crypto unavailable
  let h = 2166136261;
  for (let i = 0; i < normalized.length; i += 1) {
    h ^= normalized.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fb_${(h >>> 0).toString(16).padStart(8, '0')}`;
}

/**
 * Checks text locally for inappropriate words so screens can keep community guidelines intact.
 */
export function scanAndReportText(params: {
  text: string;
  userUid: string;
  userName: string;
  userEmail?: string;
  surface: string;
}): boolean {
  return checkInappropriateContent(params.text).flagged;
}

export async function clearAppConfigBanner(existing?: Partial<AppConfig>): Promise<void> {
  await setDoc(doc(db, 'appConfig', 'main'), {
    announcementEnabled: false,
    announcementText: '',
    announcementType: 'info',
    maintenanceBanner: false,
    appVersion: String(existing?.appVersion ?? '3.0').trim().slice(0, 20) || '3.0',
    latestUpdateTitle: String(existing?.latestUpdateTitle ?? '').trim().slice(0, 100),
    latestUpdateBody: String(existing?.latestUpdateBody ?? '').trim().slice(0, 500),
    updatedAt: serverTimestamp(),
  });
}

export async function clearAppConfigBannerIfDirty(): Promise<boolean> {
  const ref = doc(db, 'appConfig', 'main');
  const snap = await getDoc(ref);
  if (!snap.exists()) return false;
  const d = snap.data() as Partial<AppConfig>;
  const rawText = String(d.announcementText ?? '');
  const isDirty =
    Boolean(d.maintenanceBanner) ||
    isBlockedBannerText(rawText) ||
    isBlockedBannerText(String(d.latestUpdateTitle ?? '')) ||
    isBlockedBannerText(String(d.latestUpdateBody ?? ''));
  if (!isDirty) return false;
  await clearAppConfigBanner({
    appVersion: d.appVersion,
    latestUpdateTitle: isBlockedBannerText(String(d.latestUpdateTitle ?? '')) ? '' : d.latestUpdateTitle,
    latestUpdateBody: isBlockedBannerText(String(d.latestUpdateBody ?? '')) ? '' : d.latestUpdateBody,
  });
  return true;
}

export function subscribeAppConfig(onData: (cfg: AppConfig) => void): () => void {
  const ref = doc(db, 'appConfig', 'main');
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        const d = snap.data() as Partial<AppConfig>;
        const rawText = String(d.announcementText ?? '').trim();
        const blocked = Boolean(d.maintenanceBanner) || isBlockedBannerText(rawText);
        const safeText = blocked ? '' : rawText;
        onData({
          announcementEnabled: !blocked && Boolean(d.announcementEnabled) && safeText.length > 0,
          announcementText: safeText,
          announcementType:
            d.announcementType === 'update' || d.announcementType === 'warning'
              ? d.announcementType
              : 'info',
          maintenanceBanner: false,
          appVersion: String(d.appVersion ?? '3.0'),
          latestUpdateTitle: isBlockedBannerText(String(d.latestUpdateTitle ?? ''))
            ? ''
            : String(d.latestUpdateTitle ?? ''),
          latestUpdateBody: isBlockedBannerText(String(d.latestUpdateBody ?? ''))
            ? ''
            : String(d.latestUpdateBody ?? ''),
          updatedAt: d.updatedAt,
        });
      } else {
        onData(DEFAULT_APP_CONFIG);
      }
    },
    () => {
      onData(DEFAULT_APP_CONFIG);
    }
  );
}
