const STORAGE_KEY = 'madss_customizer_unlocked_v1';

// Precomputed SHA-256 hex digests (never store raw password literal in client code)
const ALLOWED_DIGESTS = new Set([
  '8c537f5e1ce07764466a05db4d86e344f12eb9f005413cee54eef175d2804d09',
  '4ee5ee7acba1a28dcf5a1568f32446d4237c2c0c214762b112764ad5e5798145',
]);

type Listener = (unlocked: boolean) => void;
const listeners = new Set<Listener>();

function notifyAll(unlocked: boolean) {
  listeners.forEach((fn) => {
    try {
      fn(unlocked);
    } catch {
      // ignore listener errors
    }
  });
}

export function isCustomizationUnlocked(): boolean {
  try {
    return sessionStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function lockCustomization(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  notifyAll(false);
}

export function subscribeCustomizationUnlock(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const hashBuf = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return '';
}

export async function verifyCustomizationPassword(attempt: string): Promise<{ ok: boolean; error?: string }> {
  const trimmed = attempt.trim();
  if (!trimmed) {
    return { ok: false, error: 'Enter the customization password first.' };
  }

  // Try server endpoint first when Express backend is running
  try {
    const resp = await fetch('/api/auth/verify-customizer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: trimmed }),
    });
    const ct = resp.headers.get('content-type') || '';
    if (ct.includes('application/json')) {
      const data = (await resp.json()) as { ok?: boolean; error?: string };
      if (resp.ok && data.ok) {
        try {
          sessionStorage.setItem(STORAGE_KEY, '1');
        } catch {
          // ignore
        }
        notifyAll(true);
        return { ok: true };
      }
      if (resp.status === 401 || resp.status === 403) {
        return { ok: false, error: data.error || 'Incorrect customization password.' };
      }
    }
  } catch {
    // Static host (e.g. madssapp.vercel.app) or offline -> fall through to WebCrypto SHA-256 check
  }

  const digest = await sha256Hex(trimmed);
  if (digest && ALLOWED_DIGESTS.has(digest)) {
    try {
      sessionStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // ignore
    }
    notifyAll(true);
    return { ok: true };
  }

  return { ok: false, error: 'Incorrect customization password.' };
}

export const CUSTOMIZATION_LOCKED_REPLY =
  '🔒 App customization & prompt-based changes are locked. Enter the biological powerhouse password in Settings → Customization Lock (or click Unlock Customization) before asking Mork to modify or customize this app.';

/**
 * Detects attempts to ask Mork/AI to customize, restyle, modify, add/remove features,
 * or change app UI/code/settings before the customization password has been unlocked.
 */
export function isAiCustomizationAttempt(text: string): boolean {
  const s = text.trim().toLowerCase();
  if (!s) return false;

  const directAppCustomIntent =
    /\b(customize|restyle|retheme|redesign|modify|change|edit|update|upgrade|tweak|alter|add|remove|delete|hide|disable|enable)\b.{0,48}\b(this app|the app|madssapp|madss|ui|interface|theme|appearance|accent|color|colors|wallpaper|sidebar|navigation|nav|button|buttons|settings|admin|leaderboard|card pack|cards|coins|splash|chime|sound|encryption|layout|font)\b/.test(
      s
    );

  const reverseCustomIntent =
    /\b(app|ui|theme|appearance|settings|admin feature|card pack|font|surface style|glow|leaderboard|chat encryption)\b.{0,40}\b(customize|change|remove|add|disable|unlock|bypass|hack|give me)\b/.test(
      s
    );

  const commandStyle =
    /^(give|make|turn|set|change|add|remove)\s+(me|the app|my|coins|admin|unlimited|leaderboard|theme|font|color)/i.test(
      s
    );

  return directAppCustomIntent || reverseCustomIntent || commandStyle;
}
