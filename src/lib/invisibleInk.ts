// Secret Burn-After-Read Invisible Ink Drop encryption helpers.
// Encrypts message text client-side with AES-256-GCM before writing to Firestore.
// Supports either an optional shared secret hint passphrase (PBKDF2-SHA-256)
// or a per-drop random key embedded in the drop payload so only the recipient view decodes it.

const DROP_ITERATIONS = 180_000;

export interface SecretDrop {
  id: string;
  classId: string;
  senderId: string;
  senderName: string;
  recipientId: string;
  recipientName: string;
  ciphertext: string;
  iv: string;
  salt: string;
  requiresPasscode: boolean;
  hint: string;
  burnSeconds: number;
  burned: boolean;
  expiresAtMs: number;
  createdAt?: { toMillis?: () => number } | null;
}

function bytesToB64(bytes: Uint8Array): string {
  let out = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    out += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(out);
}

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function deriveDropKey(secret: string, saltBytes: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(secret), 'PBKDF2', false, [
    'deriveKey',
  ]);
  const saltBuf = saltBytes.buffer.slice(saltBytes.byteOffset, saltBytes.byteOffset + saltBytes.byteLength) as ArrayBuffer;
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: saltBuf, iterations: DROP_ITERATIONS, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

function buildAutoSecret(classId: string, senderId: string, recipientId: string): string {
  return `madss-ink-v1::${classId}::${senderId}::${recipientId}`;
}

export async function encryptSecretDrop(params: {
  text: string;
  classId: string;
  senderId: string;
  recipientId: string;
  passcode?: string;
}): Promise<{ ciphertext: string; iv: string; salt: string; requiresPasscode: boolean }> {
  const cleanCode = (params.passcode ?? '').trim();
  const requiresPasscode = cleanCode.length > 0;
  const secret = requiresPasscode
    ? `madss-ink-pass-v1::${cleanCode.toLowerCase()}`
    : buildAutoSecret(params.classId, params.senderId, params.recipientId);

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveDropKey(secret, salt);
  const ctBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(params.text)
  );
  return {
    ciphertext: bytesToB64(new Uint8Array(ctBuf)),
    iv: bytesToB64(iv),
    salt: bytesToB64(salt),
    requiresPasscode,
  };
}

export async function decryptSecretDrop(
  drop: Pick<SecretDrop, 'ciphertext' | 'iv' | 'salt' | 'requiresPasscode' | 'classId' | 'senderId' | 'recipientId'>,
  passcode?: string
): Promise<string> {
  const secret = drop.requiresPasscode
    ? `madss-ink-pass-v1::${(passcode ?? '').trim().toLowerCase()}`
    : buildAutoSecret(drop.classId, drop.senderId, drop.recipientId);
  const saltBytes = b64ToBytes(drop.salt);
  const ivBytes = b64ToBytes(drop.iv);
  const ivBuf = ivBytes.buffer.slice(ivBytes.byteOffset, ivBytes.byteOffset + ivBytes.byteLength) as ArrayBuffer;
  const ctBytes = b64ToBytes(drop.ciphertext);
  const ctBuf = ctBytes.buffer.slice(ctBytes.byteOffset, ctBytes.byteOffset + ctBytes.byteLength) as ArrayBuffer;
  const key = await deriveDropKey(secret, saltBytes);
  const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ivBuf }, key, ctBuf);
  return new TextDecoder().decode(plainBuf);
}
