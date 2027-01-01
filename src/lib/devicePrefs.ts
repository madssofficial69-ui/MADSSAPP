// Local device permission switches and app comfort preferences.
// Stored strictly on this device (never uploaded or logged).

export type BrowserPermState = 'granted' | 'denied' | 'prompt' | 'unsupported';

export interface DevicePrefs {
  micAllowed: boolean;
  cameraAllowed: boolean;
  notificationsEnabled: boolean;
  clipboardAllowed: boolean;
  locationAllowed: boolean;
  autoplayMedia: boolean;
  dataSaver: boolean;
  reduceMotion: boolean;
  hapticsEnabled: boolean;
  confettiEnabled: boolean;
  comboEffectsEnabled: boolean;
  lowEndMode: boolean;
  showGlobalFps: boolean;
  fontSizePct: number;
  homeCardOrder: string[];
  hiddenHomeCards: string[];
  classroomPrivacyBlur: boolean;
  defaultVoiceRate: number;
}

export const DEFAULT_HOME_CARD_ORDER = ['hero', 'countdown', 'missions', 'poll', 'pet', 'quick', 'notices'];

const STORAGE_KEY = 'madss_device_prefs_v1';

const DEFAULT_PREFS: DevicePrefs = {
  micAllowed: true,
  cameraAllowed: true,
  notificationsEnabled: true,
  clipboardAllowed: true,
  locationAllowed: false,
  autoplayMedia: true,
  dataSaver: false,
  reduceMotion: false,
  hapticsEnabled: true,
  confettiEnabled: true,
  comboEffectsEnabled: true,
  lowEndMode: false,
  showGlobalFps: false,
  fontSizePct: 100,
  homeCardOrder: [...DEFAULT_HOME_CARD_ORDER],
  hiddenHomeCards: [],
  classroomPrivacyBlur: false,
  defaultVoiceRate: 1.04,
};

const listeners = new Set<(prefs: DevicePrefs) => void>();

export function getDevicePrefs(): DevicePrefs {
  if (typeof window === 'undefined') return { ...DEFAULT_PREFS };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<DevicePrefs>;
    return {
      ...DEFAULT_PREFS,
      ...parsed,
      fontSizePct:
        typeof parsed.fontSizePct === 'number' &&
        parsed.fontSizePct >= 85 &&
        parsed.fontSizePct <= 125
          ? parsed.fontSizePct
          : DEFAULT_PREFS.fontSizePct,
      homeCardOrder: (() => {
        if (!Array.isArray(parsed.homeCardOrder) || parsed.homeCardOrder.length === 0) {
          return [...DEFAULT_HOME_CARD_ORDER];
        }
        if (!parsed.homeCardOrder.includes('countdown')) {
          const heroIdx = parsed.homeCardOrder.indexOf('hero');
          const nextOrder = [...parsed.homeCardOrder];
          nextOrder.splice(heroIdx >= 0 ? heroIdx + 1 : 0, 0, 'countdown');
          return nextOrder;
        }
        return parsed.homeCardOrder;
      })(),
      hiddenHomeCards: Array.isArray(parsed.hiddenHomeCards) ? parsed.hiddenHomeCards : [],
      defaultVoiceRate:
        typeof parsed.defaultVoiceRate === 'number' &&
        parsed.defaultVoiceRate >= 0.75 &&
        parsed.defaultVoiceRate <= 1.6
          ? parsed.defaultVoiceRate
          : DEFAULT_PREFS.defaultVoiceRate,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function applyReduceMotionPref(enabled?: boolean): void {
  if (typeof document === 'undefined') return;
  const active = enabled ?? getDevicePrefs().reduceMotion;
  if (active) {
    document.documentElement.setAttribute('data-reduce-motion', 'true');
  } else {
    document.documentElement.removeAttribute('data-reduce-motion');
  }
}

export function applyFontSizePref(pct?: number): void {
  if (typeof document === 'undefined') return;
  const value = pct ?? getDevicePrefs().fontSizePct;
  document.documentElement.style.fontSize = `${(16 * value) / 100}px`;
}

export function resetDevicePrefs(): DevicePrefs {
  const fresh: DevicePrefs = {
    ...DEFAULT_PREFS,
    homeCardOrder: [...DEFAULT_HOME_CARD_ORDER],
    hiddenHomeCards: [],
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  } catch {
    // ignore
  }
  applyReduceMotionPref(fresh.reduceMotion);
  applyFontSizePref(fresh.fontSizePct);
  listeners.forEach((fn) => fn(fresh));
  return fresh;
}

export function updateDevicePrefs(patch: Partial<DevicePrefs>): DevicePrefs {
  const next: DevicePrefs = { ...getDevicePrefs(), ...patch };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  if ('reduceMotion' in patch) {
    applyReduceMotionPref(next.reduceMotion);
  }
  if ('fontSizePct' in patch) {
    applyFontSizePref(next.fontSizePct);
  }
  listeners.forEach((fn) => fn(next));
  return next;
}

export function subscribeDevicePrefs(cb: (prefs: DevicePrefs) => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function triggerHaptic(ms = 18): void {
  if (typeof navigator === 'undefined' || !getDevicePrefs().hapticsEnabled) return;
  try {
    if (typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // ignore
  }
}

export async function queryBrowserPermission(
  name: 'microphone' | 'camera' | 'notifications' | 'geolocation' | 'clipboard-read'
): Promise<BrowserPermState> {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return 'unsupported';

  if (name === 'notifications') {
    if (!('Notification' in window)) return 'unsupported';
    const p = Notification.permission;
    return p === 'granted' ? 'granted' : p === 'denied' ? 'denied' : 'prompt';
  }

  try {
    if (navigator.permissions && typeof navigator.permissions.query === 'function') {
      const status = await navigator.permissions.query({
        name: name as PermissionName,
      });
      if (status.state === 'granted' || status.state === 'denied' || status.state === 'prompt') {
        return status.state;
      }
    }
  } catch {
    // Some browsers throw on microphone/camera/clipboard-read queries
  }

  if ((name === 'microphone' || name === 'camera') && !navigator.mediaDevices?.getUserMedia) {
    return 'unsupported';
  }
  if (name === 'geolocation' && !navigator.geolocation) {
    return 'unsupported';
  }
  if (name === 'clipboard-read' && !navigator.clipboard) {
    return 'unsupported';
  }
  return 'prompt';
}

export async function requestMicrophoneAccess(): Promise<{
  state: BrowserPermState;
  message: string;
}> {
  if (!navigator.mediaDevices?.getUserMedia) {
    return { state: 'unsupported', message: 'Microphone is not supported in this browser.' };
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((t) => t.stop());
    updateDevicePrefs({ micAllowed: true });
    return { state: 'granted', message: 'Microphone is allowed and working!' };
  } catch {
    return {
      state: 'denied',
      message: 'Microphone blocked. Tap the lock icon in your browser address bar to allow it.',
    };
  }
}

export async function requestCameraAccess(): Promise<{
  state: BrowserPermState;
  message: string;
}> {
  if (!navigator.mediaDevices?.getUserMedia) {
    return { state: 'unsupported', message: 'Camera is not supported in this browser.' };
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    stream.getTracks().forEach((t) => t.stop());
    updateDevicePrefs({ cameraAllowed: true });
    return { state: 'granted', message: 'Camera is allowed and ready!' };
  } catch {
    return {
      state: 'denied',
      message: 'Camera blocked. Tap the lock icon in your browser address bar to allow it.',
    };
  }
}

export async function requestNotificationAccess(): Promise<{
  state: BrowserPermState;
  message: string;
}> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { state: 'unsupported', message: 'Notifications are not supported on this device.' };
  }
  try {
    const res = await Notification.requestPermission();
    if (res === 'granted') {
      updateDevicePrefs({ notificationsEnabled: true });
      try {
        new Notification('MADSSAPP Alerts Ready', {
          body: 'You will get clean updates for messages, streaks, and unlocked letters.',
        });
      } catch {
        // ignore if notification display blocked inside iframe
      }
      return { state: 'granted', message: 'Notifications are turned on!' };
    }
    return {
      state: 'denied',
      message: 'Notifications blocked in browser settings. You can still see alerts inside the app.',
    };
  } catch {
    return { state: 'denied', message: 'Could not ask for notification permission here.' };
  }
}

export async function requestLocationAccess(): Promise<{
  state: BrowserPermState;
  message: string;
}> {
  if (!navigator.geolocation) {
    return { state: 'unsupported', message: 'Location is not supported on this device.' };
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      () => {
        updateDevicePrefs({ locationAllowed: true });
        resolve({ state: 'granted', message: 'Location access granted (used only when you turn it on).' });
      },
      () => {
        resolve({
          state: 'denied',
          message: 'Location stayed off or blocked — MADSSAPP works great without it.',
        });
      },
      { timeout: 6000 }
    );
  });
}

export async function testClipboardAccess(): Promise<{
  state: BrowserPermState;
  message: string;
}> {
  if (!navigator.clipboard?.writeText) {
    return { state: 'unsupported', message: 'Clipboard copy is not available in this browser.' };
  }
  try {
    await navigator.clipboard.writeText('MADSSAPP test copy');
    updateDevicePrefs({ clipboardAllowed: true });
    return { state: 'granted', message: 'Clipboard works! Easy copying is ready.' };
  } catch {
    return { state: 'prompt', message: 'Clipboard needs a tap inside the app when copying.' };
  }
}
