// TimeForge: Encrypted Future Time-Capsule Vault storage helpers.
// Capsule bodies are encrypted client-side with PRO MAX v3 AES-256-GCM bound to (id|unlockAtMs).

import { decryptVaultData, encryptVaultData } from './e2ee';
import { generateId } from './types';

export type CapsuleMood = 'hopeful' | 'proud' | 'curious' | 'focused' | 'grateful';

export interface TimeCapsule {
  id: string;
  title: string;
  mood: CapsuleMood;
  createdAtMs: number;
  unlockAtMs: number;
  ct: string;
  iv: string;
  fp: string;
  v: 3;
  openedAtMs?: number;
}

const STORAGE_PREFIX = 'madss_timeforge_v1_';

export const CAPSULE_MOODS: Array<{ id: CapsuleMood; emoji: string; label: string; color: string }> = [
  { id: 'hopeful', emoji: '🌅', label: 'Hopeful', color: 'from-amber-500 to-rose-500' },
  { id: 'proud', emoji: '🏆', label: 'Proud', color: 'from-indigo-500 to-violet-600' },
  { id: 'curious', emoji: '🔭', label: 'Curious', color: 'from-cyan-500 to-blue-600' },
  { id: 'focused', emoji: '🎯', label: 'Focused', color: 'from-emerald-500 to-teal-600' },
  { id: 'grateful', emoji: '💫', label: 'Grateful', color: 'from-fuchsia-500 to-pink-500' },
];

function getStorageKey(uid: string): string {
  return `${STORAGE_PREFIX}${uid}`;
}

export function loadCapsules(uid: string): TimeCapsule[] {
  if (!uid || typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(getStorageKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCapsules(uid: string, list: TimeCapsule[]): void {
  if (!uid || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getStorageKey(uid), JSON.stringify(list));
  } catch {
    // ignore quota errors
  }
}

export async function createTimeCapsule(
  uid: string,
  title: string,
  secretBody: string,
  mood: CapsuleMood,
  unlockAtMs: number
): Promise<TimeCapsule> {
  const id = generateId('cap');
  const createdAtMs = Date.now();
  const safeUnlock = Math.max(createdAtMs + 60_000, unlockAtMs);
  const aad = `${uid}|${id}|${safeUnlock}`;
  const enc = await encryptVaultData(uid, secretBody, aad);
  const capsule: TimeCapsule = {
    id,
    title: title.trim().slice(0, 72) || 'Untitled Capsule',
    mood,
    createdAtMs,
    unlockAtMs: safeUnlock,
    ct: enc.ct,
    iv: enc.iv,
    fp: enc.fp,
    v: 3,
  };
  const existing = loadCapsules(uid);
  saveCapsules(uid, [capsule, ...existing].slice(0, 50));
  return capsule;
}

export async function openTimeCapsule(uid: string, capsule: TimeCapsule): Promise<string> {
  if (Date.now() < capsule.unlockAtMs) {
    throw new Error('This capsule is still sealed by time.');
  }
  const aad = `${uid}|${capsule.id}|${capsule.unlockAtMs}`;
  const body = await decryptVaultData(uid, capsule.ct, capsule.iv, aad);
  const list = loadCapsules(uid).map((c) =>
    c.id === capsule.id && !c.openedAtMs ? { ...c, openedAtMs: Date.now() } : c
  );
  saveCapsules(uid, list);
  return body;
}

export function deleteTimeCapsule(uid: string, capsuleId: string): TimeCapsule[] {
  const next = loadCapsules(uid).filter((c) => c.id !== capsuleId);
  saveCapsules(uid, next);
  return next;
}

export function formatCountdown(msRemaining: number): string {
  if (msRemaining <= 0) return 'Ready to Unlock';
  const totalSec = Math.floor(msRemaining / 1000);
  const days = Math.floor(totalSec / 86400);
  const hrs = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (days > 0) return `${days}d ${hrs}h ${mins}m`;
  if (hrs > 0) return `${hrs}h ${mins}m ${secs}s`;
  return `${mins}m ${secs}s`;
}
