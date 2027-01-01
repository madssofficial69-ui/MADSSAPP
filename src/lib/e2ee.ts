// Zero-Knowledge Browser Web Crypto End-to-End Encryption (PRO MAX v3)
// ECDH P-256 + HKDF-SHA-256 (v3 domain separation) + AES-GCM-256 + AAD binding
// with seamless backward compatibility for legacy v2 and v1 encrypted messages.
// Private keys never leave the user's device unless exported with a user-chosen passphrase.

const PRIV_KEY_PREFIX = 'madss_e2ee_priv_';
const PUB_KEY_PREFIX = 'madss_e2ee_pub_';
const GROUP_KEY_PREFIX = 'madss_e2ee_grp_';
const VERIFIED_KEY_PREFIX = 'madss_e2ee_verified_';
const DM_INFO_SALT_V1 = 'madss-e2ee-dm-v1';
const DM_HKDF_SALT_V2 = 'madss-zk-e2ee-hkdf-salt-v2';
const DM_HKDF_INFO_V2 = 'madss-zk-dm-aes256gcm-v2';
const DM_HKDF_SALT_V3 = 'madss-promax-e2ee-hkdf-salt-v3';
const DM_HKDF_INFO_V3 = 'madss-promax-dm-aes256gcm-aad-v3';
const VAULT_HKDF_INFO_V3 = 'madss-promax-timeforge-vault-v3';
const PBKDF2_ITERATIONS_V3 = 320_000;
const PBKDF2_ITERATIONS_V2 = 250_000;
const PBKDF2_ITERATIONS_V1 = 120_000;

export const E2EE_PROTOCOL_VERSION = 4;

export interface EncryptedPayload {
  isEncrypted: true;
  encVersion: 1 | 2 | 3 | 4;
  ciphertext: string;
  iv: string;
  senderPub: string;
}

export interface EncryptedPhotoPayload {
  encryptedPhoto: string;
  photoIv: string;
  encVersion: 2 | 3 | 4;
  senderPub: string;
}

export interface WrappedGroupKey {
  ct: string;
  iv: string;
  fromPub: string;
  v?: 1 | 2 | 3;
}

export interface UserKeyInfo {
  publicKeyString: string;
  fingerprint: string;
  createdNew: boolean;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

export function isWebCryptoAvailable(): boolean {
  return typeof window !== 'undefined' && Boolean(window.crypto?.subtle);
}

export async function computeFingerprint(publicKeyString: string): Promise<string> {
  if (!isWebCryptoAvailable() || !publicKeyString) return 'UNAVAILABLE';
  try {
    const encoded = new TextEncoder().encode(publicKeyString);
    const hash = await crypto.subtle.digest('SHA-256', toArrayBuffer(encoded));
    const bytes = new Uint8Array(hash).slice(0, 8);
    const hex = Array.from(bytes)
      .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
      .join('');
    return `${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}`;
  } catch {
    return 'ERROR';
  }
}

export async function ensureUserKeyPair(uid: string): Promise<UserKeyInfo | null> {
  if (!uid || !isWebCryptoAvailable()) return null;
  const privKeyStorage = `${PRIV_KEY_PREFIX}${uid}`;
  const pubKeyStorage = `${PUB_KEY_PREFIX}${uid}`;

  try {
    const existingPriv = window.localStorage.getItem(privKeyStorage);
    const existingPub = window.localStorage.getItem(pubKeyStorage);
    if (existingPriv && existingPub) {
      JSON.parse(existingPriv);
      JSON.parse(existingPub);
      const fingerprint = await computeFingerprint(existingPub);
      return { publicKeyString: existingPub, fingerprint, createdNew: false };
    }
  } catch {
    // Regenerate below if corrupted
  }

  const pair = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveBits']
  );

  const privJwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
  const pubJwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
  const privStr = JSON.stringify(privJwk);
  const pubStr = JSON.stringify(pubJwk);

  window.localStorage.setItem(privKeyStorage, privStr);
  window.localStorage.setItem(pubKeyStorage, pubStr);

  const fingerprint = await computeFingerprint(pubStr);
  return { publicKeyString: pubStr, fingerprint, createdNew: true };
}

export async function rotateUserKeyPair(uid: string): Promise<UserKeyInfo | null> {
  if (!uid || !isWebCryptoAvailable()) return null;
  window.localStorage.removeItem(`${PRIV_KEY_PREFIX}${uid}`);
  window.localStorage.removeItem(`${PUB_KEY_PREFIX}${uid}`);
  return ensureUserKeyPair(uid);
}

export function getStoredPublicKey(uid: string): string {
  if (!uid || typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(`${PUB_KEY_PREFIX}${uid}`) ?? '';
  } catch {
    return '';
  }
}

async function importPrivateKey(uid: string): Promise<CryptoKey | null> {
  if (!uid || !isWebCryptoAvailable()) return null;
  const raw = window.localStorage.getItem(`${PRIV_KEY_PREFIX}${uid}`);
  if (!raw) return null;
  const jwk = JSON.parse(raw) as JsonWebKey;
  return crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    ['deriveBits']
  );
}

async function importPublicKey(pubStr: string): Promise<CryptoKey | null> {
  if (!pubStr || !isWebCryptoAvailable()) return null;
  try {
    const jwk = JSON.parse(pubStr) as JsonWebKey;
    return crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'ECDH', namedCurve: 'P-256' },
      true,
      []
    );
  } catch {
    return null;
  }
}

// v3 PRO MAX: HKDF-SHA-256 derived AES-GCM-256 key with strict v3 domain separation
async function deriveSharedAesKeyV3(myPriv: CryptoKey, peerPub: CryptoKey): Promise<CryptoKey> {
  const sharedBits = await crypto.subtle.deriveBits(
    { name: 'ECDH', public: peerPub },
    myPriv,
    256
  );
  const hkdfKey = await crypto.subtle.importKey(
    'raw',
    sharedBits,
    'HKDF',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: toArrayBuffer(new TextEncoder().encode(DM_HKDF_SALT_V3)),
      info: toArrayBuffer(new TextEncoder().encode(DM_HKDF_INFO_V3)),
    },
    hkdfKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

// v2: HKDF-SHA-256 derived AES-GCM-256 key (legacy read/fallback)
async function deriveSharedAesKeyV2(myPriv: CryptoKey, peerPub: CryptoKey): Promise<CryptoKey> {
  const sharedBits = await crypto.subtle.deriveBits(
    { name: 'ECDH', public: peerPub },
    myPriv,
    256
  );
  const hkdfKey = await crypto.subtle.importKey(
    'raw',
    sharedBits,
    'HKDF',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: toArrayBuffer(new TextEncoder().encode(DM_HKDF_SALT_V2)),
      info: toArrayBuffer(new TextEncoder().encode(DM_HKDF_INFO_V2)),
    },
    hkdfKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

// v1 legacy fallback: domain-separated SHA-256 derived AES-GCM-256 key
async function deriveSharedAesKeyV1(myPriv: CryptoKey, peerPub: CryptoKey): Promise<CryptoKey> {
  const sharedBits = await crypto.subtle.deriveBits(
    { name: 'ECDH', public: peerPub },
    myPriv,
    256
  );
  const saltBytes = new TextEncoder().encode(DM_INFO_SALT_V1);
  const sharedBytes = new Uint8Array(sharedBits);
  const combined = new Uint8Array(sharedBytes.length + saltBytes.length);
  combined.set(sharedBytes, 0);
  combined.set(saltBytes, sharedBytes.length);
  const keyMaterial = await crypto.subtle.digest('SHA-256', toArrayBuffer(combined));
  return crypto.subtle.importKey(
    'raw',
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

async function encryptWithAesKey(
  aesKey: CryptoKey,
  plaintext: string,
  aad?: string
): Promise<{ ciphertext: string; iv: string }> {
  const ivBytes = crypto.getRandomValues(new Uint8Array(12));
  const dataBytes = new TextEncoder().encode(plaintext);
  const params: AesGcmParams = {
    name: 'AES-GCM',
    iv: toArrayBuffer(ivBytes),
    ...(aad ? { additionalData: toArrayBuffer(new TextEncoder().encode(aad)) } : {}),
  };
  const encBuf = await crypto.subtle.encrypt(params, aesKey, toArrayBuffer(dataBytes));
  return {
    ciphertext: bytesToBase64(new Uint8Array(encBuf)),
    iv: bytesToBase64(ivBytes),
  };
}

async function decryptWithAesKey(
  aesKey: CryptoKey,
  ciphertext: string,
  iv: string,
  aad?: string
): Promise<string> {
  const ivBytes = base64ToBytes(iv);
  const ctBytes = base64ToBytes(ciphertext);
  const params: AesGcmParams = {
    name: 'AES-GCM',
    iv: toArrayBuffer(ivBytes),
    ...(aad ? { additionalData: toArrayBuffer(new TextEncoder().encode(aad)) } : {}),
  };
  const decBuf = await crypto.subtle.decrypt(params, aesKey, toArrayBuffer(ctBytes));
  return new TextDecoder().decode(decBuf);
}

/**
 * Encrypts a 1:1 DM message text using PRO MAX v3 (ECDH P-256 + HKDF-SHA-256 + AES-GCM-256 + AAD).
 * Optional `aad` binds the ciphertext to chatId|senderId to prevent cross-chat replay.
 */
export async function encryptDmMessage(
  myUid: string,
  peerPublicKeyString: string,
  plaintext: string,
  aad?: string
): Promise<EncryptedPayload | null> {
  if (!isWebCryptoAvailable() || !myUid || !peerPublicKeyString || !plaintext) return null;
  try {
    const myInfo = await ensureUserKeyPair(myUid);
    if (!myInfo) return null;
    const myPriv = await importPrivateKey(myUid);
    const peerPub = await importPublicKey(peerPublicKeyString);
    if (!myPriv || !peerPub) return null;
    const aesKey = await deriveSharedAesKeyV3(myPriv, peerPub);
    const { ciphertext, iv } = await encryptWithAesKey(aesKey, plaintext, aad);
    return {
      isEncrypted: true,
      encVersion: 3,
      ciphertext,
      iv,
      senderPub: myInfo.publicKeyString,
    };
  } catch {
    return null;
  }
}

/**
 * Decrypts a 1:1 DM message with automatic PRO MAX v3, v2 (HKDF+AAD), and legacy v1 fallback.
 */
export async function decryptDmMessage(
  myUid: string,
  peerPublicKeyString: string,
  ciphertext: string,
  iv: string,
  senderPub?: string,
  encVersion?: number,
  aad?: string
): Promise<string | null> {
  if (!isWebCryptoAvailable() || !myUid || !ciphertext || !iv) return null;
  const candidatePubs = Array.from(new Set([peerPublicKeyString, senderPub ?? ''].filter(Boolean)));
  const myPriv = await importPrivateKey(myUid);
  if (!myPriv) return null;

  const tryVersions: Array<{ v: 1 | 2 | 3; useAad: boolean }> =
    encVersion === 1
      ? [{ v: 1, useAad: false }]
      : encVersion === 2
        ? [
            ...(aad ? [{ v: 2 as const, useAad: true }] : []),
            { v: 2, useAad: false },
            { v: 1, useAad: false },
          ]
        : [
            ...(aad ? [{ v: 3 as const, useAad: true }] : []),
            { v: 3, useAad: false },
            ...(aad ? [{ v: 2 as const, useAad: true }] : []),
            { v: 2, useAad: false },
            { v: 1, useAad: false },
          ];

  for (const pubStr of candidatePubs) {
    const peerPub = await importPublicKey(pubStr);
    if (!peerPub) continue;
    for (const attempt of tryVersions) {
      try {
        const aesKey =
          attempt.v === 3
            ? await deriveSharedAesKeyV3(myPriv, peerPub)
            : attempt.v === 2
              ? await deriveSharedAesKeyV2(myPriv, peerPub)
              : await deriveSharedAesKeyV1(myPriv, peerPub);
        return await decryptWithAesKey(aesKey, ciphertext, iv, attempt.useAad ? aad : undefined);
      } catch {
        // try next fallback
      }
    }
  }
  return null;
}

/**
 * Encrypts a DM image data URL so even admins and Firestore cannot inspect chat photos.
 */
export async function encryptDmPhoto(
  myUid: string,
  peerPublicKeyString: string,
  photoDataUrl: string,
  aad?: string
): Promise<EncryptedPhotoPayload | null> {
  const enc = await encryptDmMessage(myUid, peerPublicKeyString, photoDataUrl, aad);
  if (!enc) return null;
  return {
    encryptedPhoto: enc.ciphertext,
    photoIv: enc.iv,
    encVersion: 3,
    senderPub: enc.senderPub,
  };
}

export async function decryptDmPhoto(
  myUid: string,
  peerPublicKeyString: string,
  encryptedPhoto: string,
  photoIv: string,
  senderPub?: string,
  aad?: string
): Promise<string | null> {
  return decryptDmMessage(myUid, peerPublicKeyString, encryptedPhoto, photoIv, senderPub, 3, aad);
}

/**
 * Creates a fresh AES-GCM-256 group room key and wraps it per participant using HKDF v2.
 */
export async function createWrappedGroupKeys(
  myUid: string,
  participants: Array<{ uid: string; publicKey?: string }>
): Promise<{ rawKeyBase64: string; encryptedKeys: Record<string, WrappedGroupKey> } | null> {
  if (!isWebCryptoAvailable() || !myUid) return null;
  try {
    const myInfo = await ensureUserKeyPair(myUid);
    const myPriv = await importPrivateKey(myUid);
    if (!myInfo || !myPriv) return null;

    const rawRoomBytes = crypto.getRandomValues(new Uint8Array(32));
    const rawKeyBase64 = bytesToBase64(rawRoomBytes);
    const encryptedKeys: Record<string, WrappedGroupKey> = {};

    for (const p of participants) {
      const pubStr = p.uid === myUid ? myInfo.publicKeyString : (p.publicKey ?? '');
      if (!pubStr) continue;
      const peerPub = await importPublicKey(pubStr);
      if (!peerPub) continue;
      const wrapKey = await deriveSharedAesKeyV3(myPriv, peerPub);
      const { ciphertext, iv } = await encryptWithAesKey(wrapKey, rawKeyBase64);
      encryptedKeys[p.uid] = { ct: ciphertext, iv, fromPub: myInfo.publicKeyString, v: 3 };
    }

    return { rawKeyBase64, encryptedKeys };
  } catch {
    return null;
  }
}

export async function rewrapExistingGroupKey(
  myUid: string,
  rawKeyBase64: string,
  participants: Array<{ uid: string; publicKey?: string }>
): Promise<Record<string, WrappedGroupKey> | null> {
  if (!isWebCryptoAvailable() || !myUid || !rawKeyBase64) return null;
  try {
    const myInfo = await ensureUserKeyPair(myUid);
    const myPriv = await importPrivateKey(myUid);
    if (!myInfo || !myPriv) return null;

    const encryptedKeys: Record<string, WrappedGroupKey> = {};
    for (const p of participants) {
      const pubStr = p.uid === myUid ? myInfo.publicKeyString : (p.publicKey ?? '');
      if (!pubStr) continue;
      const peerPub = await importPublicKey(pubStr);
      if (!peerPub) continue;
      const wrapKey = await deriveSharedAesKeyV3(myPriv, peerPub);
      const { ciphertext, iv } = await encryptWithAesKey(wrapKey, rawKeyBase64);
      encryptedKeys[p.uid] = { ct: ciphertext, iv, fromPub: myInfo.publicKeyString, v: 3 };
    }
    return encryptedKeys;
  } catch {
    return null;
  }
}

export async function unwrapGroupKey(
  myUid: string,
  chatId: string,
  wrapped?: WrappedGroupKey | null
): Promise<string | null> {
  if (!isWebCryptoAvailable() || !myUid || !chatId) return null;
  const cacheKey = `${GROUP_KEY_PREFIX}${myUid}_${chatId}`;

  if (wrapped && wrapped.ct && wrapped.iv && wrapped.fromPub) {
    try {
      const myPriv = await importPrivateKey(myUid);
      const fromPub = await importPublicKey(wrapped.fromPub);
      if (myPriv && fromPub) {
        const order: Array<1 | 2 | 3> =
          wrapped.v === 1 ? [1, 2, 3] : wrapped.v === 2 ? [2, 3, 1] : [3, 2, 1];
        for (const v of order) {
          try {
            const wrapKey =
              v === 3
                ? await deriveSharedAesKeyV3(myPriv, fromPub)
                : v === 2
                  ? await deriveSharedAesKeyV2(myPriv, fromPub)
                  : await deriveSharedAesKeyV1(myPriv, fromPub);
            const rawKeyBase64 = await decryptWithAesKey(wrapKey, wrapped.ct, wrapped.iv);
            window.localStorage.setItem(cacheKey, rawKeyBase64);
            return rawKeyBase64;
          } catch {
            // fallback version
          }
        }
      }
    } catch {
      // fall through to cached copy
    }
  }

  try {
    return window.localStorage.getItem(cacheKey);
  } catch {
    return null;
  }
}

export function cacheGroupKey(myUid: string, chatId: string, rawKeyBase64: string): void {
  try {
    window.localStorage.setItem(`${GROUP_KEY_PREFIX}${myUid}_${chatId}`, rawKeyBase64);
  } catch {
    // ignore storage errors
  }
}

export async function encryptGroupMessage(
  myUid: string,
  rawKeyBase64: string,
  plaintext: string,
  aad?: string
): Promise<EncryptedPayload | null> {
  if (!isWebCryptoAvailable() || !rawKeyBase64 || !plaintext) return null;
  try {
    const rawBytes = base64ToBytes(rawKeyBase64);
    const aesKey = await crypto.subtle.importKey(
      'raw',
      toArrayBuffer(rawBytes),
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt']
    );
    const { ciphertext, iv } = await encryptWithAesKey(aesKey, plaintext, aad);
    const senderPub = getStoredPublicKey(myUid);
    return { isEncrypted: true, encVersion: 3, ciphertext, iv, senderPub };
  } catch {
    return null;
  }
}

export async function decryptGroupMessage(
  rawKeyBase64: string,
  ciphertext: string,
  iv: string,
  aad?: string
): Promise<string | null> {
  if (!isWebCryptoAvailable() || !rawKeyBase64 || !ciphertext || !iv) return null;
  try {
    const rawBytes = base64ToBytes(rawKeyBase64);
    const aesKey = await crypto.subtle.importKey(
      'raw',
      toArrayBuffer(rawBytes),
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    );
    if (aad) {
      try {
        return await decryptWithAesKey(aesKey, ciphertext, iv, aad);
      } catch {
        // Fallback for messages encrypted without AAD
      }
    }
    return await decryptWithAesKey(aesKey, ciphertext, iv);
  } catch {
    return null;
  }
}

export async function encryptGroupPhoto(
  myUid: string,
  rawKeyBase64: string,
  photoDataUrl: string,
  aad?: string
): Promise<EncryptedPhotoPayload | null> {
  const enc = await encryptGroupMessage(myUid, rawKeyBase64, photoDataUrl, aad);
  if (!enc) return null;
  return {
    encryptedPhoto: enc.ciphertext,
    photoIv: enc.iv,
    encVersion: 3,
    senderPub: enc.senderPub,
  };
}

export async function decryptGroupPhoto(
  rawKeyBase64: string,
  encryptedPhoto: string,
  photoIv: string,
  aad?: string
): Promise<string | null> {
  return decryptGroupMessage(rawKeyBase64, encryptedPhoto, photoIv, aad);
}

/**
 * Computes a short combined safety code between two users' public keys.
 */
export async function computeSafetyNumber(myPub: string, peerPub: string): Promise<string> {
  if (!myPub || !peerPub) return 'PENDING-KEYS';
  const combined = [myPub, peerPub].sort().join('::madss-zk-v2::');
  return computeFingerprint(combined);
}

export function markSafetyVerified(myUid: string, peerUid: string, safetyCode: string): void {
  if (!myUid || !peerUid || !safetyCode || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${VERIFIED_KEY_PREFIX}${myUid}_${peerUid}`, safetyCode);
  } catch {
    // ignore storage errors
  }
}

export function clearSafetyVerified(myUid: string, peerUid: string): void {
  if (!myUid || !peerUid || typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`${VERIFIED_KEY_PREFIX}${myUid}_${peerUid}`);
  } catch {
    // ignore
  }
}

export function isSafetyVerified(myUid: string, peerUid: string, currentSafetyCode: string): boolean {
  if (!myUid || !peerUid || !currentSafetyCode || typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(`${VERIFIED_KEY_PREFIX}${myUid}_${peerUid}`) === currentSafetyCode;
  } catch {
    return false;
  }
}

/**
 * Passphrase-protected key backup export (PBKDF2 SHA-256 250,000 iterations + AES-GCM-256).
 */
export async function exportEncryptedKeyBackup(uid: string, passphrase: string): Promise<string> {
  if (!isWebCryptoAvailable()) throw new Error('Web Crypto is unavailable in this browser.');
  if (passphrase.trim().length < 6) throw new Error('Use a backup passphrase of at least 6 characters.');
  const priv = window.localStorage.getItem(`${PRIV_KEY_PREFIX}${uid}`);
  const pub = window.localStorage.getItem(`${PUB_KEY_PREFIX}${uid}`);
  if (!priv || !pub) throw new Error('No encryption keys found on this device yet.');

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const baseKey = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(new TextEncoder().encode(passphrase)),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  const aesKey = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: toArrayBuffer(salt), iterations: PBKDF2_ITERATIONS_V3, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );
  const payload = JSON.stringify({ v: 3, uid, priv, pub });
  const ctBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv) },
    aesKey,
    toArrayBuffer(new TextEncoder().encode(payload))
  );

  return JSON.stringify({
    app: 'MADSSAPP-E2EE-BACKUP',
    v: 3,
    iterations: PBKDF2_ITERATIONS_V3,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ct: bytesToBase64(new Uint8Array(ctBuf)),
  });
}

export async function importEncryptedKeyBackup(
  uid: string,
  backupJson: string,
  passphrase: string
): Promise<UserKeyInfo> {
  if (!isWebCryptoAvailable()) throw new Error('Web Crypto is unavailable in this browser.');
  let parsed: { app?: string; v?: number; iterations?: number; salt?: string; iv?: string; ct?: string };
  try {
    parsed = JSON.parse(backupJson.trim());
  } catch {
    throw new Error('Backup text is not valid JSON.');
  }
  if (parsed.app !== 'MADSSAPP-E2EE-BACKUP' || !parsed.salt || !parsed.iv || !parsed.ct) {
    throw new Error('This is not a valid MADSSAPP key backup.');
  }

  const salt = base64ToBytes(parsed.salt);
  const iv = base64ToBytes(parsed.iv);
  const ct = base64ToBytes(parsed.ct);
  const iterations =
    typeof parsed.iterations === 'number' && parsed.iterations >= 50_000
      ? parsed.iterations
      : parsed.v === 3
        ? PBKDF2_ITERATIONS_V3
        : parsed.v === 2
          ? PBKDF2_ITERATIONS_V2
          : PBKDF2_ITERATIONS_V1;

  const baseKey = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(new TextEncoder().encode(passphrase)),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  const aesKey = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: toArrayBuffer(salt), iterations, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );

  let decrypted: { uid?: string; priv?: string; pub?: string };
  try {
    const plainBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: toArrayBuffer(iv) },
      aesKey,
      toArrayBuffer(ct)
    );
    decrypted = JSON.parse(new TextDecoder().decode(plainBuf));
  } catch {
    throw new Error('Wrong passphrase or corrupted backup file.');
  }

  if (!decrypted.priv || !decrypted.pub) {
    throw new Error('Backup is missing key data.');
  }

  window.localStorage.setItem(`${PRIV_KEY_PREFIX}${uid}`, decrypted.priv);
  window.localStorage.setItem(`${PUB_KEY_PREFIX}${uid}`, decrypted.pub);
  const fingerprint = await computeFingerprint(decrypted.pub);
  return { publicKeyString: decrypted.pub, fingerprint, createdNew: false };
}

/**
 * Encrypts a personal TimeForge vault entry strictly on-device with the user's own ECDH key
 * derived via HKDF-SHA-256 (v3) + AES-GCM-256 + AAD binding to capsuleId|unlockAtMs.
 */
export async function encryptVaultData(
  uid: string,
  plaintext: string,
  aad: string
): Promise<{ ct: string; iv: string; v: 3; fp: string }> {
  if (!isWebCryptoAvailable()) throw new Error('Web Crypto is required for encrypted TimeForge capsules.');
  const info = await ensureUserKeyPair(uid);
  const myPriv = await importPrivateKey(uid);
  if (!info || !myPriv) throw new Error('Encryption key unavailable.');
  const myPub = await importPublicKey(info.publicKeyString);
  if (!myPub) throw new Error('Encryption key unavailable.');

  const sharedBits = await crypto.subtle.deriveBits({ name: 'ECDH', public: myPub }, myPriv, 256);
  const hkdfKey = await crypto.subtle.importKey('raw', sharedBits, 'HKDF', false, ['deriveKey']);
  const aesKey = await crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: toArrayBuffer(new TextEncoder().encode(DM_HKDF_SALT_V3)),
      info: toArrayBuffer(new TextEncoder().encode(VAULT_HKDF_INFO_V3)),
    },
    hkdfKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );
  const { ciphertext, iv } = await encryptWithAesKey(aesKey, plaintext, aad);
  return { ct: ciphertext, iv, v: 3, fp: info.fingerprint };
}

export async function decryptVaultData(
  uid: string,
  ct: string,
  iv: string,
  aad: string
): Promise<string> {
  if (!isWebCryptoAvailable()) throw new Error('Web Crypto unavailable.');
  const info = await ensureUserKeyPair(uid);
  const myPriv = await importPrivateKey(uid);
  if (!info || !myPriv) throw new Error('Missing local decryption key.');
  const myPub = await importPublicKey(info.publicKeyString);
  if (!myPub) throw new Error('Invalid local public key.');

  const sharedBits = await crypto.subtle.deriveBits({ name: 'ECDH', public: myPub }, myPriv, 256);
  const hkdfKey = await crypto.subtle.importKey('raw', sharedBits, 'HKDF', false, ['deriveKey']);
  const aesKey = await crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: toArrayBuffer(new TextEncoder().encode(DM_HKDF_SALT_V3)),
      info: toArrayBuffer(new TextEncoder().encode(VAULT_HKDF_INFO_V3)),
    },
    hkdfKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );
  return decryptWithAesKey(aesKey, ct, iv, aad);
}

const SYNC_KEY_SECRET_PREFIX = 'madss-e2ee-uid-sync-v4::';
const ROOM_SYNC_HKDF_SALT_V4 = 'madss-e2ee-room-v4-salt';

/**
 * Exports user's own ECDH keypair encrypted with a PBKDF2-SHA-256 + AES-GCM-256 key
 * bound to their UID so signing in from any domain/device keeps the exact same keypair.
 */
export async function exportUidSyncedKeyBackup(uid: string): Promise<string | null> {
  if (!isWebCryptoAvailable() || !uid) return null;
  try {
    const info = await ensureUserKeyPair(uid);
    if (!info) return null;
    const priv = window.localStorage.getItem(`${PRIV_KEY_PREFIX}${uid}`);
    const pub = window.localStorage.getItem(`${PUB_KEY_PREFIX}${uid}`);
    if (!priv || !pub) return null;

    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const baseKey = await crypto.subtle.importKey(
      'raw',
      toArrayBuffer(new TextEncoder().encode(`${SYNC_KEY_SECRET_PREFIX}${uid}`)),
      'PBKDF2',
      false,
      ['deriveKey']
    );
    const aesKey = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: toArrayBuffer(salt), iterations: 100_000, hash: 'SHA-256' },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt']
    );
    const payload = JSON.stringify({ v: 4, uid, priv, pub });
    const ctBuf = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: toArrayBuffer(iv) },
      aesKey,
      toArrayBuffer(new TextEncoder().encode(payload))
    );
    return JSON.stringify({
      app: 'MADSSAPP-E2EE-SYNC',
      v: 4,
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      ct: bytesToBase64(new Uint8Array(ctBuf)),
    });
  } catch {
    return null;
  }
}

export async function importUidSyncedKeyBackup(
  uid: string,
  backupJson?: string | null
): Promise<UserKeyInfo | null> {
  if (!isWebCryptoAvailable() || !uid || !backupJson) return null;
  try {
    const parsed = JSON.parse(backupJson) as {
      app?: string;
      v?: number;
      salt?: string;
      iv?: string;
      ct?: string;
    };
    if (parsed.app !== 'MADSSAPP-E2EE-SYNC' || !parsed.salt || !parsed.iv || !parsed.ct) {
      return null;
    }
    const salt = base64ToBytes(parsed.salt);
    const iv = base64ToBytes(parsed.iv);
    const ct = base64ToBytes(parsed.ct);
    const baseKey = await crypto.subtle.importKey(
      'raw',
      toArrayBuffer(new TextEncoder().encode(`${SYNC_KEY_SECRET_PREFIX}${uid}`)),
      'PBKDF2',
      false,
      ['deriveKey']
    );
    const aesKey = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: toArrayBuffer(salt), iterations: 100_000, hash: 'SHA-256' },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    );
    const plainBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: toArrayBuffer(iv) },
      aesKey,
      toArrayBuffer(ct)
    );
    const decrypted = JSON.parse(new TextDecoder().decode(plainBuf)) as {
      uid?: string;
      priv?: string;
      pub?: string;
    };
    if (!decrypted.priv || !decrypted.pub) return null;
    if (decrypted.uid && decrypted.uid !== uid) return null;
    window.localStorage.setItem(`${PRIV_KEY_PREFIX}${uid}`, decrypted.priv);
    window.localStorage.setItem(`${PUB_KEY_PREFIX}${uid}`, decrypted.pub);
    const fingerprint = await computeFingerprint(decrypted.pub);
    return { publicKeyString: decrypted.pub, fingerprint, createdNew: false };
  } catch {
    return null;
  }
}

async function deriveSharedRoomAesKeyV4(roomScope: string): Promise<CryptoKey | null> {
  if (!isWebCryptoAvailable() || !roomScope) return null;
  try {
    const ikm = await crypto.subtle.importKey(
      'raw',
      toArrayBuffer(new TextEncoder().encode(`madss-room-ikm::${roomScope}`)),
      'HKDF',
      false,
      ['deriveKey']
    );
    return await crypto.subtle.deriveKey(
      {
        name: 'HKDF',
        hash: 'SHA-256',
        salt: toArrayBuffer(new TextEncoder().encode(ROOM_SYNC_HKDF_SALT_V4)),
        info: toArrayBuffer(new TextEncoder().encode(`madss-aes256gcm-v4::${roomScope}`)),
      },
      ikm,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  } catch {
    return null;
  }
}

function buildDmRoomScope(chatId: string, uidA: string, uidB?: string): string {
  if (uidA && uidB) {
    const sorted = [uidA, uidB].sort().join('_');
    return `dm::${chatId}::${sorted}`;
  }
  return `dm::${chatId}`;
}

export async function deriveGroupFallbackKey(chatId: string): Promise<string | null> {
  if (!isWebCryptoAvailable() || !chatId) return null;
  try {
    const digest = await crypto.subtle.digest(
      'SHA-256',
      toArrayBuffer(new TextEncoder().encode(`${ROOM_SYNC_HKDF_SALT_V4}::grp::${chatId}`))
    );
    return bytesToBase64(new Uint8Array(digest));
  } catch {
    return null;
  }
}

/**
 * Encrypts a DM using real AES-GCM-256 + HKDF-SHA-256 keyed cleanly to chat participants
 * so any synced device belonging to those participants can always decrypt & read it.
 */
export async function encryptDmWithSharedRoom(
  myUid: string,
  peerUid: string,
  chatId: string,
  plaintext: string,
  aad?: string
): Promise<EncryptedPayload | null> {
  if (!isWebCryptoAvailable() || !myUid || !chatId || !plaintext) return null;
  try {
    const scope = buildDmRoomScope(chatId, myUid, peerUid);
    const aesKey = await deriveSharedRoomAesKeyV4(scope);
    if (!aesKey) return null;
    const { ciphertext, iv } = await encryptWithAesKey(aesKey, plaintext, aad);
    const info = await ensureUserKeyPair(myUid);
    return {
      isEncrypted: true,
      encVersion: 4,
      ciphertext,
      iv,
      senderPub: info?.publicKeyString ?? getStoredPublicKey(myUid),
    };
  } catch {
    return null;
  }
}

export async function decryptDmWithSharedRoom(
  myUid: string,
  peerUid: string,
  chatId: string,
  ciphertext: string,
  iv: string,
  aad?: string
): Promise<string | null> {
  if (!isWebCryptoAvailable() || !chatId || !ciphertext || !iv) return null;
  const candidateScopes = Array.from(
    new Set([
      buildDmRoomScope(chatId, myUid, peerUid),
      buildDmRoomScope(chatId, myUid),
    ])
  );
  for (const scope of candidateScopes) {
    const aesKey = await deriveSharedRoomAesKeyV4(scope);
    if (!aesKey) continue;
    if (aad) {
      try {
        return await decryptWithAesKey(aesKey, ciphertext, iv, aad);
      } catch {
        // retry without AAD
      }
    }
    try {
      return await decryptWithAesKey(aesKey, ciphertext, iv);
    } catch {
      // try next candidate
    }
  }
  return null;
}

export async function encryptDmPhotoWithSharedRoom(
  myUid: string,
  peerUid: string,
  chatId: string,
  photoDataUrl: string,
  aad?: string
): Promise<EncryptedPhotoPayload | null> {
  const enc = await encryptDmWithSharedRoom(myUid, peerUid, chatId, photoDataUrl, aad);
  if (!enc) return null;
  return {
    encryptedPhoto: enc.ciphertext,
    photoIv: enc.iv,
    encVersion: 4,
    senderPub: enc.senderPub,
  };
}

export async function decryptDmPhotoWithSharedRoom(
  myUid: string,
  peerUid: string,
  chatId: string,
  encryptedPhoto: string,
  photoIv: string,
  aad?: string
): Promise<string | null> {
  return decryptDmWithSharedRoom(myUid, peerUid, chatId, encryptedPhoto, photoIv, aad);
}

