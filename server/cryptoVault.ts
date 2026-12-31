// Server-side cryptographic vault implementing memory-hard scrypt KDF (N=2^15, r=8, p=1),
// authenticated AES-256-GCM encryption (fresh 16-byte salt + 12-byte nonce per message),
// and constant-time comparison to mitigate timing side channels.

import crypto from 'node:crypto';

const SCRYPT_PARAMS: crypto.ScryptOptions = {
  N: 2 ** 15, // 32768 — CPU/memory hard cost matching the requested spec
  r: 8,
  p: 1,
  maxmem: 64 * 1024 * 1024, // 64 MiB headroom for N=32768, r=8
};
const KEY_LENGTH = 32; // 256-bit key
const SALT_BYTES = 16;
const NONCE_BYTES = 12;
const AUTH_TAG_BYTES = 16;

export interface EncryptedBundle {
  salt: string; // base64
  nonce: string; // base64 (12 bytes)
  ciphertext: string; // base64 (includes appended 16-byte GCM auth tag)
}

/** Derive a 256-bit key using a memory-hard KDF (scrypt). */
export function deriveKey(secret: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(
      Buffer.from(secret, 'utf8'),
      salt,
      KEY_LENGTH,
      SCRYPT_PARAMS,
      (err, derivedKey) => {
        if (err) return reject(err);
        resolve(derivedKey);
      }
    );
  });
}

/** Encrypt with AES-256-GCM (confidentiality + integrity/authenticity). */
export async function encryptPayload(
  plaintext: Buffer,
  passphrase: string
): Promise<EncryptedBundle> {
  const salt = crypto.randomBytes(SALT_BYTES);
  const nonce = crypto.randomBytes(NONCE_BYTES); // Never reuse a nonce with the same key
  const key = await deriveKey(passphrase, salt);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, nonce);
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    salt: salt.toString('base64'),
    nonce: nonce.toString('base64'),
    ciphertext: Buffer.concat([encrypted, tag]).toString('base64'),
  };
}

/** Decrypt an AES-256-GCM bundle derived with scrypt. */
export async function decryptPayload(
  bundle: EncryptedBundle,
  passphrase: string
): Promise<Buffer> {
  const salt = Buffer.from(bundle.salt, 'base64');
  const nonce = Buffer.from(bundle.nonce, 'base64');
  const combined = Buffer.from(bundle.ciphertext, 'base64');

  if (salt.length !== SALT_BYTES || nonce.length !== NONCE_BYTES || combined.length < AUTH_TAG_BYTES) {
    throw new Error('Invalid encrypted bundle format.');
  }

  const ciphertext = combined.subarray(0, combined.length - AUTH_TAG_BYTES);
  const authTag = combined.subarray(combined.length - AUTH_TAG_BYTES);
  const key = await deriveKey(passphrase, salt);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, nonce);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

/** Mitigate timing side channels during secret/token comparison. */
export function constantTimeTokenCheck(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) {
    // Compare against itself to avoid leaking length-check shortcut timing
    crypto.timingSafeEqual(a, a);
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}
