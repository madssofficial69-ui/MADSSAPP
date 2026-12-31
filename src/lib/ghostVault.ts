// Ghost Mode & Decoy Vault PIN manager.
// Stores ONLY salted PBKDF2-SHA-256 hashes (200,000 iterations) in localStorage.
// Zero plaintext PINs are ever written or logged.
import { constantTimeEqual } from './secureCrypto';

const STORE_PREFIX = 'madss_ghost_vault_';
const ITERATIONS = 200_000;

interface StoredPinConfig {
  enabled: boolean;
  salt: string;
  mainHash: string;
  decoyHash: string;
  updatedAt: number;
}

function bytesToB64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) out += String.fromCharCode(bytes[i]);
  return btoa(out);
}

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function hashPin(pin: string, saltB64: string): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(`madss-ghost-v1:${pin.trim()}`),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const saltBytes = b64ToBytes(saltB64);
  const saltBuf = saltBytes.buffer.slice(saltBytes.byteOffset, saltBytes.byteOffset + saltBytes.byteLength) as ArrayBuffer;
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBuf, iterations: ITERATIONS, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return bytesToB64(new Uint8Array(bits));
}

function getConfig(uid: string): StoredPinConfig | null {
  try {
    const raw = window.localStorage.getItem(`${STORE_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredPinConfig;
    if (!parsed || typeof parsed.salt !== 'string' || typeof parsed.mainHash !== 'string') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function isGhostModeEnabled(uid: string): boolean {
  if (!uid) return false;
  return Boolean(getConfig(uid)?.enabled);
}

export function hasDecoyPinConfigured(uid: string): boolean {
  if (!uid) return false;
  return Boolean(getConfig(uid)?.decoyHash);
}

export async function configureGhostPins(
  uid: string,
  mainPin: string,
  decoyPin: string
): Promise<void> {
  const cleanMain = mainPin.trim();
  const cleanDecoy = decoyPin.trim();
  if (cleanMain.length < 4 || cleanMain.length > 10) {
    throw new Error('Main PIN must be 4–10 characters.');
  }
  if (cleanDecoy && (cleanDecoy.length < 4 || cleanDecoy.length > 10)) {
    throw new Error('Decoy PIN must be 4–10 characters.');
  }
  if (cleanDecoy && cleanDecoy === cleanMain) {
    throw new Error('Decoy PIN must be different from your Main PIN.');
  }

  const saltBytes = crypto.getRandomValues(new Uint8Array(16));
  const salt = bytesToB64(saltBytes);
  const mainHash = await hashPin(cleanMain, salt);
  const decoyHash = cleanDecoy ? await hashPin(cleanDecoy, salt) : '';

  const cfg: StoredPinConfig = {
    enabled: true,
    salt,
    mainHash,
    decoyHash,
    updatedAt: Date.now(),
  };
  window.localStorage.setItem(`${STORE_PREFIX}${uid}`, JSON.stringify(cfg));
}

export function disableGhostMode(uid: string): void {
  try {
    window.localStorage.removeItem(`${STORE_PREFIX}${uid}`);
  } catch {
    // ignore
  }
}

export async function verifyGhostPin(
  uid: string,
  enteredPin: string
): Promise<'real' | 'decoy' | 'invalid'> {
  const cfg = getConfig(uid);
  if (!cfg || !cfg.enabled) return 'real';
  const candidate = await hashPin(enteredPin, cfg.salt);
  if (constantTimeEqual(candidate, cfg.mainHash)) return 'real';
  if (cfg.decoyHash && constantTimeEqual(candidate, cfg.decoyHash)) return 'decoy';
  return 'invalid';
}

export const DECOY_STUDY_NOTES = [
  {
    title: 'Kinematics Quick Formulas',
    body: 'v = u + at  ·  s = ut + ½at²  ·  v² = u² + 2as. Always convert km/h to m/s by multiplying by 5/18.',
  },
  {
    title: 'Photosynthesis Equation',
    body: '6CO₂ + 6H₂O + Light Energy → C₆H₁₂O₆ + 6O₂. Light reactions happen in thylakoids; Calvin cycle in stroma.',
  },
  {
    title: 'Quadratic Formula',
    body: 'x = (-b ± √(b² - 4ac)) / 2a. Discriminant Δ > 0 gives 2 real roots, Δ = 0 gives 1, Δ < 0 gives complex roots.',
  },
  {
    title: 'Active Revision Plan',
    body: 'Review weak chapters for 25 min, take a 5-min walk break, then test yourself without looking at notes.',
  },
];
