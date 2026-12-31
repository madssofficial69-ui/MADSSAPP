// Local IndexedDB audio track storage for Sound Lab ("My Songs & Beats")
// Lets users upload MP3/WAV/OGG/M4A files from their device and play/loop/scrub them anytime offline.

export interface UserAudioTrack {
  id: string;
  uid: string;
  title: string;
  mimeType: string;
  sizeBytes: number;
  durationSec: number;
  createdAtMs: number;
  blob: Blob;
}

const DB_NAME = 'madss_soundlab_vault';
const DB_VERSION = 1;
const STORE_NAME = 'tracks';

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('Audio storage is unavailable on this browser.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('by_uid', 'uid', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Could not open Sound Lab audio storage.'));
  });
}

async function probeDuration(file: File): Promise<number> {
  const url = URL.createObjectURL(file);
  try {
    return await new Promise<number>((resolve) => {
      const audio = new Audio();
      const timeout = window.setTimeout(() => resolve(0), 2500);
      audio.preload = 'metadata';
      audio.onloadedmetadata = () => {
        window.clearTimeout(timeout);
        resolve(Number.isFinite(audio.duration) ? Math.round(audio.duration) : 0);
      };
      audio.onerror = () => {
        window.clearTimeout(timeout);
        resolve(0);
      };
      audio.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function saveUserAudioTrack(uid: string, file: File): Promise<UserAudioTrack> {
  if (!uid) throw new Error('Sign in to save audio tracks.');
  if (!file.type.startsWith('audio/') && !/\.(mp3|wav|ogg|m4a|aac|flac|webm)$/i.test(file.name)) {
    throw new Error('Please choose an audio file (MP3, WAV, OGG, M4A, or AAC).');
  }
  if (file.size > 40 * 1024 * 1024) {
    throw new Error('Audio file must be under 40 MB.');
  }

  const durationSec = await probeDuration(file);
  const cleanTitle = file.name.replace(/\.[^/.]+$/, '').slice(0, 64) || 'My Track';
  const track: UserAudioTrack = {
    id: `trk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    uid,
    title: cleanTitle,
    mimeType: file.type || 'audio/mpeg',
    sizeBytes: file.size,
    durationSec,
    createdAtMs: Date.now(),
    blob: file,
  };

  const db = await openVaultDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(track);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save track.'));
  });
  db.close();
  return track;
}

export async function listUserAudioTracks(uid: string): Promise<UserAudioTrack[]> {
  if (!uid) return [];
  try {
    const db = await openVaultDb();
    const list = await new Promise<UserAudioTrack[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const idx = tx.objectStore(STORE_NAME).index('by_uid');
      const req = idx.getAll(uid);
      req.onsuccess = () => resolve((req.result as UserAudioTrack[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return list.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch {
    return [];
  }
}

export async function deleteUserAudioTrack(trackId: string): Promise<void> {
  if (!trackId) return;
  const db = await openVaultDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(trackId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export function formatAudioDuration(sec: number): string {
  if (!sec || !Number.isFinite(sec) || sec <= 0) return '0:00';
  const mins = Math.floor(sec / 60);
  const rem = Math.floor(sec % 60);
  return `${mins}:${String(rem).padStart(2, '0')}`;
}
