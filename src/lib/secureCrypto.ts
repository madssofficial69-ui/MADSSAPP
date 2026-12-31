// Browser-side security helpers complementing /server/cryptoVault.ts.
// Provides constant-time string/byte comparison (mitigating timing side channels)
// plus typed clients for the scrypt (N=2^15, r=8, p=1) + AES-256-GCM server vault API.

export interface ScryptEncryptedBundle {
  salt: string;
  nonce: string;
  ciphertext: string;
}

/** Constant-time string comparison to mitigate timing side channels. */
export function constantTimeEqual(provided: string, expected: string): boolean {
  const enc = new TextEncoder();
  const a = enc.encode(provided);
  const b = enc.encode(expected);
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i++) {
    const ba = i < a.length ? a[i] : 0;
    const bb = i < b.length ? b[i] : 0;
    diff |= ba ^ bb;
  }
  return diff === 0;
}

/** Encrypt plaintext with memory-hard scrypt (N=2^15, r=8, p=1) + AES-256-GCM via server vault. */
export async function encryptWithScryptVault(
  plaintext: string,
  passphrase: string
): Promise<ScryptEncryptedBundle> {
  const resp = await fetch('/api/crypto/encrypt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ plaintext, passphrase }),
  });
  const data = (await resp.json().catch(() => ({}))) as Partial<ScryptEncryptedBundle> & {
    error?: string;
  };
  if (!resp.ok || !data.salt || !data.nonce || !data.ciphertext) {
    throw new Error(data.error || 'Encryption failed.');
  }
  return {
    salt: data.salt,
    nonce: data.nonce,
    ciphertext: data.ciphertext,
  };
}

/** Decrypt a scrypt + AES-256-GCM bundle via server vault. */
export async function decryptWithScryptVault(
  bundle: ScryptEncryptedBundle,
  passphrase: string
): Promise<string> {
  const resp = await fetch('/api/crypto/decrypt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bundle, passphrase }),
  });
  const data = (await resp.json().catch(() => ({}))) as {
    plaintext?: string;
    error?: string;
  };
  if (!resp.ok || typeof data.plaintext !== 'string') {
    throw new Error(data.error || 'Decryption failed — check your passphrase.');
  }
  return data.plaintext;
}

/** Verify a token/secret in constant time on the server. */
export async function verifyTokenConstantTime(
  provided: string,
  expected: string
): Promise<boolean> {
  const resp = await fetch('/api/crypto/verify-token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ provided, expected }),
  });
  const data = (await resp.json().catch(() => ({}))) as { match?: boolean };
  return Boolean(resp.ok && data.match);
}
