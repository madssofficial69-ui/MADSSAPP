import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  Camera,
  Check,
  ChevronDown,
  ClipboardCheck,
  Compass,
  Copy,
  Database,
  Download,
  Eye,
  EyeOff,
  Gauge,
  Globe,
  History,
  KeyRound,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  Mic,
  Monitor,
  Moon,
  PartyPopper,
  PlayCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Type,
  Upload,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import { AvatarStudioModal } from '../components/AvatarStudioModal';
import { SuggestionsPanel } from '../components/SuggestionsPanel';
import { useAuth } from '../contexts/AuthContext';
import {
  BOARD_NEON_OPTIONS,
  CHAT_BUBBLE_STYLES,
  CORNER_STYLES,
  FONT_PERSONALITIES,
  FUTURISTIC_ACCENTS,
  FUTURISTIC_UI_STYLES,
  LAYOUT_DENSITIES,
  UI_GLOW_OPTIONS,
  useTheme,
} from '../contexts/ThemeContext';
import {
  DEFAULT_HOME_CARD_ORDER,
  getDevicePrefs,
  queryBrowserPermission,
  requestCameraAccess,
  requestLocationAccess,
  requestMicrophoneAccess,
  requestNotificationAccess,
  resetDevicePrefs,
  subscribeDevicePrefs,
  testClipboardAccess,
  triggerHaptic,
  updateDevicePrefs,
  type BrowserPermState,
  type DevicePrefs,
} from '../lib/devicePrefs';
import { speakClean } from '../lib/speech';
import {
  clearAiSessions,
  clearHistory,
  loadAiSessions,
  loadHistory,
} from '../lib/activityHistory';
import {
  exportEncryptedKeyBackup,
  importEncryptedKeyBackup,
  rotateUserKeyPair,
} from '../lib/e2ee';
import {
  configureGhostPins,
  disableGhostMode,
  hasDecoyPinConfigured,
  isGhostModeEnabled,
} from '../lib/ghostVault';
import { clearSeenQuizStems, loadSeenQuizStems } from '../lib/quizBank';
import {
  getSoundLoudness,
  getSoundPackId,
  isSoundEnabled,
  playBadgeUnlock,
  playBoost,
  playBossHit,
  playBurn,
  playCoin,
  playCorrect,
  playFunkyIntro,
  playGoal,
  playLaser,
  playLevelUp,
  playNotification,
  playPackSignature,
  playPetChirp,
  playShield,
  playStarChime,
  playStreak,
  playTap,
  playVaultLock,
  playVictory,
  setSoundEnabled,
  setSoundLoudness,
  setSoundPackId,
  SOUND_PACKS,
  subscribeSoundEnabled,
  subscribeSoundLoudness,
  subscribeSoundPack,
  type SoundLoudness,
} from '../lib/sounds';
import type { ThemePreference } from '../lib/types';

const APP_LOCK_PIN_KEY = 'madss_app_lock_pin_hash';

async function hashPinSha256(pin: string): Promise<string> {
  const bytes = new TextEncoder().encode(`madss-pin:${pin}`);
  const buf = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function SettingsScreen({
  onOpenHistory,
  onReplayTour,
}: {
  onOpenHistory?: () => void;
  onReplayTour?: () => void;
}) {
  const {
    profile,
    privateData,
    e2eeFingerprint,
    publishE2eePublicKey,
    updateProfileAppearance,
    updatePrivacySettings,
    logout,
  } = useAuth();
  const {
    preference: theme,
    setPreference: setTheme,
    accent,
    setAccent,
    customAccentHex,
    setCustomAccentHex,
    uiStyle,
    setUiStyle,
    density,
    setDensity,
    cornerStyle,
    setCornerStyle,
    fontStyle,
    setFontStyle,
    chatBubbleStyle,
    setChatBubbleStyle,
    boardNeon,
    setBoardNeon,
    uiGlow,
    setUiGlow,
    resetCustomization,
  } = useTheme();

  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
  const [soundPack, setSoundPack] = useState<string>(() => getSoundPackId());
  const [soundLoudness, setSoundLoudnessState] = useState<SoundLoudness>(() => getSoundLoudness());
  const [copiedId, setCopiedId] = useState(false);
  const [copiedFp, setCopiedFp] = useState(false);
  const [privacyBusy, setPrivacyBusy] = useState(false);
  const [privacyNotice, setPrivacyNotice] = useState<string | null>(null);
  const [showPrivacyDetails, setShowPrivacyDetails] = useState(false);
  const [avatarStudioOpen, setAvatarStudioOpen] = useState(false);

  // E2EE Backup / Restore / Rotate
  const [backupPass, setBackupPass] = useState('');
  const [backupOut, setBackupOut] = useState('');
  const [restoreText, setRestoreText] = useState('');
  const [restorePass, setRestorePass] = useState('');
  const [vaultMsg, setVaultMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [vaultBusy, setVaultBusy] = useState(false);

  // Local 4-digit App Lock PIN (stored strictly as SHA-256 hash on device)
  const [hasPinLock, setHasPinLock] = useState<boolean>(() => {
    try {
      return Boolean(window.localStorage.getItem(APP_LOCK_PIN_KEY));
    } catch {
      return false;
    }
  });
  const [pinInput, setPinInput] = useState('');
  const [pinMsg, setPinMsg] = useState<string | null>(null);

  // Stats for data reset
  const [seenCount, setSeenCount] = useState(() => loadSeenQuizStems().length);
  const [aiCount, setAiCount] = useState(() => loadAiSessions().length);
  const [histCount, setHistCount] = useState(() => loadHistory().length);
  const [dataNotice, setDataNotice] = useState<string | null>(null);

  const uid = profile?.uid ?? '';

  // Ghost Mode & Decoy Vault PANIC PIN
  const [ghostOn, setGhostOn] = useState<boolean>(() => isGhostModeEnabled(uid));
  const [ghostHasDecoy, setGhostHasDecoy] = useState<boolean>(() => hasDecoyPinConfigured(uid));
  const [ghostMain, setGhostMain] = useState('');
  const [ghostDecoy, setGhostDecoy] = useState('');
  const [ghostBusy, setGhostBusy] = useState(false);
  const [ghostMsg, setGhostMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Local Device Permissions & App Comfort Preferences
  const [devicePrefs, setDevicePrefs] = useState<DevicePrefs>(() => getDevicePrefs());
  const [permStates, setPermStates] = useState<{
    microphone: BrowserPermState;
    camera: BrowserPermState;
    notifications: BrowserPermState;
    geolocation: BrowserPermState;
    clipboard: BrowserPermState;
  }>({
    microphone: 'prompt',
    camera: 'prompt',
    notifications: 'prompt',
    geolocation: 'prompt',
    clipboard: 'prompt',
  });
  const [permBusy, setPermBusy] = useState<string | null>(null);
  const [permNotice, setPermNotice] = useState<{ kind: 'ok' | 'info' | 'err'; text: string } | null>(null);

  const refreshPermissions = async () => {
    const [microphone, camera, notifications, geolocation, clipboard] = await Promise.all([
      queryBrowserPermission('microphone'),
      queryBrowserPermission('camera'),
      queryBrowserPermission('notifications'),
      queryBrowserPermission('geolocation'),
      queryBrowserPermission('clipboard-read'),
    ]);
    setPermStates({ microphone, camera, notifications, geolocation, clipboard });
  };

  useEffect(() => {
    setGhostOn(isGhostModeEnabled(uid));
    setGhostHasDecoy(hasDecoyPinConfigured(uid));
  }, [uid]);

  useEffect(() => {
    void refreshPermissions();
    const unsub1 = subscribeSoundEnabled(setSoundOn);
    const unsub2 = subscribeSoundPack(setSoundPack);
    const unsub3 = subscribeDevicePrefs(setDevicePrefs);
    const unsub4 = subscribeSoundLoudness(setSoundLoudnessState);
    return () => {
      unsub1();
      unsub2();
      unsub3();
      unsub4();
    };
  }, []);

  const copyText = (val: string, kind: 'uid' | 'fp') => {
    if (!val) return;
    navigator.clipboard?.writeText(val).catch(() => {});
    playTap();
    if (kind === 'uid') {
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 1600);
    } else {
      setCopiedFp(true);
      window.setTimeout(() => setCopiedFp(false), 1600);
    }
  };

  const handleTogglePrivacy = async () => {
    if (!profile || privacyBusy) return;
    setPrivacyBusy(true);
    try {
      await updateProfileAppearance({ isPrivate: !profile.isPrivate });
      playTap();
    } finally {
      setPrivacyBusy(false);
    }
  };

  const handleThemeSelect = (next: ThemePreference) => {
    playTap();
    setTheme(next);
  };

  const handleExportBackup = async () => {
    if (!uid || backupPass.length < 6) {
      setVaultMsg({ kind: 'err', text: 'Enter a passphrase of at least 6 characters.' });
      return;
    }
    setVaultBusy(true);
    setVaultMsg(null);
    try {
      const json = await exportEncryptedKeyBackup(uid, backupPass);
      setBackupOut(json);
      setVaultMsg({ kind: 'ok', text: 'Encrypted key backup created! Copy and store it somewhere safe.' });
      playVictory();
    } catch (err) {
      setVaultMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Backup failed.' });
    } finally {
      setVaultBusy(false);
    }
  };

  const handleRestoreBackup = async () => {
    if (!uid || !restoreText.trim() || !restorePass) {
      setVaultMsg({ kind: 'err', text: 'Paste your backup JSON and enter its passphrase.' });
      return;
    }
    setVaultBusy(true);
    setVaultMsg(null);
    try {
      const restored = await importEncryptedKeyBackup(uid, restoreText.trim(), restorePass);
      await publishE2eePublicKey(restored.publicKeyString, restored.fingerprint);
      setRestoreText('');
      setRestorePass('');
      setVaultMsg({ kind: 'ok', text: 'Encryption keys restored and verified!' });
      playVictory();
    } catch (err) {
      setVaultMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Wrong passphrase or invalid backup.' });
    } finally {
      setVaultBusy(false);
    }
  };

  const handleRotateKeys = async () => {
    if (!uid || vaultBusy) return;
    setVaultBusy(true);
    setVaultMsg(null);
    try {
      const rotated = await rotateUserKeyPair(uid);
      if (!rotated) {
        throw new Error('Could not rotate encryption keys on this browser.');
      }
      await publishE2eePublicKey(rotated.publicKeyString, rotated.fingerprint);
      setVaultMsg({
        kind: 'ok',
        text: 'Rotated to a brand-new ECDH key pair. Future messages use the new key.',
      });
      playVictory();
    } catch (err) {
      setVaultMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Key rotation failed.' });
    } finally {
      setVaultBusy(false);
    }
  };

  const [searchQuery, setSearchQuery] = useState('');
  const qNorm = searchQuery.trim().toLowerCase();
  const matchesSection = (keywords: string) => {
    if (!qNorm) return true;
    const tokens = qNorm.split(/\s+/).filter(Boolean);
    const haystack = keywords.toLowerCase();
    return tokens.every((tok) => haystack.includes(tok));
  };

  const showGuide = Boolean(onReplayTour) && matchesSection('mork interactive guide tour tutorial help');
  const showCharacter = matchesSection('character studio avatar armor pose glow accessories');
  const showSuggestionQuick = matchesSection('suggestion box idea feature bug admin notifications');
  const showAppearance = matchesSection('appearance sound effects theme system light dark amoled studio accent color font density corner bubble neon glow loudness test pack preview');
  const showPermissions = matchesSection('device permissions access microphone camera notifications geolocation location clipboard voice rate media autoplay data saver simple motion haptics vibration confetti combo low end fps font size home cards');
  const showPrivacy = matchesSection('simple privacy controls presets open campus friends lock online status read receipts typing indicator blur screen guard coins level calls momentos disappearing chats app lock pin user id');
  const showEncryption = matchesSection('end to end encryption vault e2ee zero knowledge fingerprint backup export restore rotate keys');
  const showHistory = matchesSection('history quiz data reset seen quizzes clear mork activity log');
  const showSecretPin = matchesSection('secret lock pin time capsules decoy cover future letters');
  const showSuggestionsBox = matchesSection('suggestion box idea feature game bug design submit feedback admin notifications');
  const showCloud = matchesSection('cloud security infrastructure madsslab storage tier zero knowledge');
  const hasAnySectionMatch =
    showGuide ||
    showCharacter ||
    showSuggestionQuick ||
    showAppearance ||
    showPermissions ||
    showPrivacy ||
    showEncryption ||
    showHistory ||
    showSecretPin ||
    showSuggestionsBox ||
    showCloud;

  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-10">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight">Settings</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          MEHTAMEDIA — All in one, its perfect and fun!
        </p>
      </div>

      {/* Settings Search / Finder */}
      <div className="relative">
        <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search all settings (e.g. sound, theme, permissions, PIN, privacy)..."
          className="w-full h-11 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 pl-10 pr-10 text-xs font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-500 shadow-sm"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear settings search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 h-7 w-7 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {!hasAnySectionMatch && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-8 text-center space-y-3">
          <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
            No settings match &ldquo;{searchQuery.trim()}&rdquo;
          </p>
          <p className="text-xs text-slate-500">
            Try searching for theme, sound, permissions, privacy, encryption, or PIN.
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="min-h-[38px] px-4 rounded-xl madss-gradient text-white text-xs font-bold"
          >
            Clear Search
          </button>
        </div>
      )}

      {showGuide && (
        <section className="rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-teal-500 p-4 text-white shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold">Mork Interactive Guide</p>
              <p className="text-xs text-white/85">
                Replay the step-by-step tour with Mork, arrows, and sound effects.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              playTap();
              onReplayTour?.();
            }}
            className="min-h-[38px] px-4 rounded-xl bg-white text-indigo-700 text-xs font-extrabold shadow-sm hover:bg-indigo-50"
          >
            Start Mork Guide
          </button>
        </section>
      )}

      {/* Character Studio Quick Launcher */}
      {showCharacter && (
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-2xl madss-gradient text-white flex items-center justify-center shrink-0">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-extrabold">Character Studio</p>
            <p className="text-xs text-slate-500">
              Build your full animated character with armor, pose, glow aura &amp; accessories.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            playTap();
            setAvatarStudioOpen(true);
          }}
          className="min-h-[38px] px-4 rounded-xl madss-gradient text-white text-xs font-extrabold shadow-sm"
        >
          Open Studio
        </button>
      </section>
      )}

      {/* Suggestion Box Quick Launcher */}
      {showSuggestionQuick && (
      <section className="rounded-3xl bg-gradient-to-r from-cyan-500/12 via-blue-500/12 to-indigo-500/12 border border-cyan-400/40 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-cyan-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <MessageCircle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-extrabold">Suggestion Box</p>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Got an idea for the app? Send it directly to the admins’ notifications.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            playTap();
            document.getElementById('suggestions-box')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }}
          className="min-h-[38px] px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-extrabold shadow-sm transition-colors"
        >
          Suggest an Idea
        </button>
      </section>
      )}

      {/* Appearance & Audio */}
      {showAppearance && (
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
        <h2 className="font-display text-base font-bold">Appearance &amp; Sound Effects</h2>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(
            [
              { id: 'system', label: 'System', icon: Monitor },
              { id: 'light', label: 'Light', icon: Sun },
              { id: 'dark', label: 'Dark', icon: Moon },
              { id: 'amoled', label: 'AMOLED', icon: Sparkles },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleThemeSelect(t.id)}
                className={`min-h-[44px] rounded-2xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                  active
                    ? t.id === 'amoled'
                      ? 'bg-black text-cyan-300 border-cyan-400 ring-2 ring-cyan-500/35 shadow-sm'
                      : 'madss-gradient text-white border-transparent shadow-sm'
                    : t.id === 'amoled'
                      ? 'bg-black border-slate-700 text-slate-200 hover:border-cyan-500/60'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Deep Interface Customization Studio */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Full Interface Studio
            </p>
            <button
              type="button"
              onClick={() => {
                playTap();
                resetCustomization();
                resetDevicePrefs();
                setTheme('system');
              }}
              className="text-[11px] font-bold text-indigo-600 dark:text-cyan-300 hover:underline inline-flex items-center gap-1"
            >
              <RefreshCw className="h-3 w-3" />
              Reset to Default
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Color Theme &amp; Custom Picker
              </p>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer">
                <span>Custom:</span>
                <input
                  type="color"
                  value={customAccentHex}
                  onChange={(e) => setCustomAccentHex(e.target.value)}
                  className="h-6 w-8 rounded border border-slate-300 dark:border-slate-700 bg-transparent cursor-pointer"
                />
                <span className="font-mono text-[10px] uppercase">{customAccentHex}</span>
              </label>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {FUTURISTIC_ACCENTS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    playTap();
                    setAccent(item.id);
                  }}
                  className={`rounded-xl p-2 border text-center transition ${
                    accent === item.id
                      ? 'border-cyan-500 ring-2 ring-cyan-500/30 bg-slate-50 dark:bg-slate-800'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className={`h-4 rounded-lg bg-gradient-to-r ${item.swatch} mb-1`} />
                  <span className="text-[10px] font-bold block truncate">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
              Interface Surface Style
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {FUTURISTIC_UI_STYLES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    playTap();
                    setUiStyle(st.id);
                  }}
                  className={`rounded-xl p-2.5 border text-left transition ${
                    uiStyle === st.id
                      ? 'madss-gradient text-white border-transparent shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <p className="text-xs font-extrabold">{st.label}</p>
                  <p className={`text-[10px] ${uiStyle === st.id ? 'text-white/85' : 'text-slate-500'}`}>
                    {st.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Layout Density</p>
              <div className="grid grid-cols-3 gap-1.5">
                {LAYOUT_DENSITIES.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      playTap();
                      setDensity(d.id);
                    }}
                    className={`min-h-[40px] rounded-xl px-2 py-1.5 border text-center transition ${
                      density === d.id
                        ? 'madss-gradient text-white border-transparent shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <p className="text-[11px] font-extrabold">{d.label}</p>
                    <p className={`text-[9px] ${density === d.id ? 'text-white/80' : 'text-slate-500'}`}>
                      {d.desc}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Corner Style</p>
              <div className="grid grid-cols-3 gap-1.5">
                {CORNER_STYLES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      playTap();
                      setCornerStyle(c.id);
                    }}
                    className={`min-h-[40px] rounded-xl px-2 py-1.5 border text-xs font-extrabold transition ${
                      cornerStyle === c.id
                        ? 'madss-gradient text-white border-transparent shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Font Personality</p>
              <div className="grid grid-cols-3 gap-1.5">
                {FONT_PERSONALITIES.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      playTap();
                      setFontStyle(f.id);
                    }}
                    className={`min-h-[44px] rounded-xl px-2 py-1.5 border text-center transition ${
                      fontStyle === f.id
                        ? 'madss-gradient text-white border-transparent shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <p className="text-[11px] font-extrabold">{f.label}</p>
                    <p className={`text-[9px] truncate ${fontStyle === f.id ? 'text-white/80' : 'text-slate-500'}`}>
                      {f.desc}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Chat Bubble Look</p>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                {CHAT_BUBBLE_STYLES.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      playTap();
                      setChatBubbleStyle(b.id);
                    }}
                    className={`rounded-xl p-1.5 border text-center transition ${
                      chatBubbleStyle === b.id
                        ? 'border-cyan-500 ring-2 ring-cyan-500/30 bg-slate-50 dark:bg-slate-800'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className={`h-3.5 rounded-md ${b.swatch} mb-1`} />
                    <span className="text-[9px] font-bold block truncate">{b.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Entry Board Neon Color</p>
              <div className="grid grid-cols-3 gap-1.5">
                {BOARD_NEON_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      playTap();
                      setBoardNeon(opt.id);
                    }}
                    className={`rounded-xl p-1.5 border text-center transition bg-[#060913] text-white ${
                      boardNeon === opt.id
                        ? 'ring-2 ring-cyan-400 scale-[1.03]'
                        : 'border-slate-700 opacity-85 hover:opacity-100'
                    }`}
                  >
                    <div className={`h-3 rounded-full ${opt.swatch} mb-1`} />
                    <span className="text-[9px] font-bold block truncate">{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">UI Glow Intensity</p>
              <div className="grid grid-cols-3 gap-1.5">
                {UI_GLOW_OPTIONS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      playTap();
                      setUiGlow(g.id);
                    }}
                    className={`min-h-[44px] rounded-xl px-2 py-1.5 border text-xs font-extrabold transition ${
                      uiGlow === g.id
                        ? 'madss-gradient text-white border-transparent shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Live Customization Mini Preview */}
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="font-display text-xs font-extrabold">Live Interface Preview</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Your buttons, cards, typography &amp; chat bubbles update instantly.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="madss-bubble-me text-white text-[11px] font-semibold px-3 py-1.5 rounded-2xl rounded-br-md shadow-sm">
                Hello Squad! ✨
              </span>
              <span className="madss-gradient text-white text-[11px] font-extrabold px-3 py-1.5 rounded-xl">
                Button
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-300 flex items-center justify-center">
              {soundOn ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
            </div>
            <div>
              <p className="text-sm font-bold">Automatic Sound Effects</p>
              <p className="text-xs text-slate-500">Tactile clicks, messages, games &amp; rewards</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (!soundOn) setSoundEnabled(true);
                window.setTimeout(() => playVictory(), 40);
              }}
              className="min-h-[38px] px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              Test Sound
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !soundOn;
                setSoundEnabled(next);
                if (next) window.setTimeout(() => playTap(), 40);
              }}
              className={`min-h-[38px] px-4 rounded-xl text-xs font-bold transition-colors ${
                soundOn
                  ? 'bg-teal-600 text-white'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {soundOn ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Sound Loudness */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Sound Effects Loudness
          </p>
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'normal', label: 'Normal' },
                { id: 'loud', label: 'Loud' },
                { id: 'overdrive', label: 'Overdrive Max' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  if (!soundOn) setSoundEnabled(true);
                  setSoundLoudness(opt.id);
                }}
                className={`min-h-[32px] px-3 rounded-xl text-[11px] font-bold transition-colors ${
                  soundLoudness === opt.id
                    ? 'madss-gradient text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Sound Test Board & Replay Intro */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
              Live Sound Test Board
            </p>
            <button
              type="button"
              onClick={() => {
                if (!soundOn) setSoundEnabled(true);
                playFunkyIntro(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-teal-500 text-white text-[11px] font-bold hover:brightness-110 transition"
            >
              Replay Launch Intro Sound
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { label: 'Laser Pew', fn: () => playLaser() },
              { label: 'Warp Boost', fn: () => playBoost() },
              { label: 'Shield Hum', fn: () => playShield() },
              { label: 'Arena Goal', fn: () => playGoal() },
              { label: 'Coin Pickup', fn: () => playCoin() },
              { label: 'Vault Lock', fn: () => playVaultLock() },
              { label: 'Burn Drop', fn: () => playBurn() },
              { label: 'Boss Hit', fn: () => playBossHit(true) },
              { label: 'Pet Chirp', fn: () => playPetChirp() },
              { label: 'Star Chime', fn: () => playStarChime(2) },
              { label: 'Level Up', fn: () => playLevelUp() },
              { label: 'Victory', fn: () => playVictory() },
            ].map((sfx) => (
              <button
                key={sfx.label}
                type="button"
                onClick={() => {
                  if (!soundOn) setSoundEnabled(true);
                  sfx.fn();
                }}
                className="min-h-[36px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/50 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition active:scale-95"
              >
                {sfx.label}
              </button>
            ))}
          </div>
        </div>

        {/* Sound Packs Picker */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
              Sound Effect Pack (4 Free + Unlock more in Shop)
            </p>
            <span className="text-[11px] font-semibold text-teal-600 dark:text-teal-400">
              {SOUND_PACKS.find((p) => p.id === soundPack)?.name ?? 'Arcade Pop'}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {SOUND_PACKS.map((pack) => {
              const owned = pack.free || (privateData?.unlockedItems ?? []).includes(pack.shopItemId ?? '');
              const active = soundPack === pack.id;
              return (
                <div
                  key={pack.id}
                  className={`rounded-2xl border p-2.5 text-left transition flex flex-col justify-between gap-2 ${
                    active
                      ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/40 ring-2 ring-teal-200 dark:ring-teal-900'
                      : owned
                        ? 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-indigo-400'
                        : 'border-slate-200/70 dark:border-slate-800/70 bg-slate-50/70 dark:bg-slate-950/50'
                  }`}
                >
                  <button
                    type="button"
                    disabled={!owned}
                    onClick={() => {
                      if (!soundOn) setSoundEnabled(true);
                      setSoundPackId(pack.id);
                      setSoundPack(pack.id);
                    }}
                    className={`text-left w-full ${!owned ? 'opacity-65 cursor-not-allowed' : ''}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-base">{pack.emoji}</span>
                      {!owned && (
                        <span className="rounded-full bg-amber-100 dark:bg-amber-900/40 px-1.5 py-0.5 text-[9px] font-bold text-amber-700 dark:text-amber-300">
                          Shop
                        </span>
                      )}
                      {active && (
                        <span className="rounded-full bg-teal-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
                          On
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] font-extrabold truncate">{pack.name}</p>
                    <p className="text-[10px] text-slate-500 truncate">{pack.description}</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!soundOn) setSoundEnabled(true);
                      playPackSignature(pack.id);
                    }}
                    className="w-full py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[10px] font-bold text-indigo-600 dark:text-teal-300 hover:bg-indigo-50 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1"
                  >
                    <Volume2 className="h-3 w-3" />
                    Preview
                  </button>
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {[
              { label: '🎉 Victory', fn: playVictory },
              { label: '🪙 Coin', fn: playCoin },
              { label: '⬆️ Level Up', fn: playLevelUp },
              { label: '🏅 Badge', fn: playBadgeUnlock },
              { label: '🔥 Streak', fn: playStreak },
              { label: '✅ Correct', fn: playCorrect },
              { label: '🔔 Alert', fn: playNotification },
            ].map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => {
                  if (!soundOn) setSoundEnabled(true);
                  window.setTimeout(() => s.fn(), 25);
                }}
                className="rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-950/60 px-2.5 py-1.5 text-[11px] font-semibold transition"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* Device Permissions & Access Controls */}
      {showPermissions && (
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold">Device Permissions &amp; Access</h2>
            <p className="text-xs text-slate-500">
              Control microphone, camera, alerts &amp; device access anytime.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              playTap();
              void refreshPermissions();
              setPermNotice({ kind: 'info', text: 'Permission statuses refreshed.' });
            }}
            className="min-h-[34px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] font-bold inline-flex items-center gap-1 hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>

        {permNotice && (
          <p
            className={`rounded-xl px-3 py-2 text-xs font-semibold ${
              permNotice.kind === 'ok'
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                : permNotice.kind === 'err'
                  ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            {permNotice.text}
          </p>
        )}

        <div className="space-y-3">
          {(
            [
              {
                key: 'microphone' as const,
                prefKey: 'micAllowed' as const,
                label: 'Microphone Access',
                desc: 'Used for Mork Live voice, voice notes & calls',
                icon: Mic,
                tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300',
                browserState: permStates.microphone,
                enabled: devicePrefs.micAllowed,
                actionLabel: permStates.microphone === 'granted' ? 'Test' : 'Allow',
                onRequest: async () => {
                  const res = await requestMicrophoneAccess();
                  setPermStates((s) => ({ ...s, microphone: res.state }));
                  setPermNotice({ kind: res.state === 'granted' ? 'ok' : 'err', text: res.message });
                },
              },
              {
                key: 'camera' as const,
                prefKey: 'cameraAllowed' as const,
                label: 'Camera Access',
                desc: 'Used for quick video clips, photos & Momentos',
                icon: Camera,
                tone: 'bg-pink-50 text-pink-600 dark:bg-pink-950/60 dark:text-pink-300',
                browserState: permStates.camera,
                enabled: devicePrefs.cameraAllowed,
                actionLabel: permStates.camera === 'granted' ? 'Test' : 'Allow',
                onRequest: async () => {
                  const res = await requestCameraAccess();
                  setPermStates((s) => ({ ...s, camera: res.state }));
                  setPermNotice({ kind: res.state === 'granted' ? 'ok' : 'err', text: res.message });
                },
              },
              {
                key: 'notifications' as const,
                prefKey: 'notificationsEnabled' as const,
                label: 'Notifications',
                desc: 'Alerts for messages, streaks & opened Time Capsules',
                icon: Bell,
                tone: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300',
                browserState: permStates.notifications,
                enabled: devicePrefs.notificationsEnabled,
                actionLabel: permStates.notifications === 'granted' ? 'Test' : 'Allow',
                onRequest: async () => {
                  const res = await requestNotificationAccess();
                  setPermStates((s) => ({ ...s, notifications: res.state }));
                  setPermNotice({ kind: res.state === 'granted' ? 'ok' : 'err', text: res.message });
                },
              },
              {
                key: 'geolocation' as const,
                prefKey: 'locationAllowed' as const,
                label: 'Location (Optional)',
                desc: 'Kept off by default for maximum privacy',
                icon: MapPin,
                tone: 'bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300',
                browserState: permStates.geolocation,
                enabled: devicePrefs.locationAllowed,
                actionLabel: 'Check',
                onRequest: async () => {
                  const res = await requestLocationAccess();
                  setPermStates((s) => ({ ...s, geolocation: res.state }));
                  setPermNotice({ kind: res.state === 'granted' ? 'ok' : 'info', text: res.message });
                },
              },
              {
                key: 'clipboard' as const,
                prefKey: 'clipboardAllowed' as const,
                label: 'Clipboard Copy',
                desc: 'Copy your User ID, backups & share links easily',
                icon: ClipboardCheck,
                tone: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300',
                browserState: permStates.clipboard,
                enabled: devicePrefs.clipboardAllowed,
                actionLabel: 'Test',
                onRequest: async () => {
                  const res = await testClipboardAccess();
                  setPermStates((s) => ({ ...s, clipboard: res.state }));
                  setPermNotice({ kind: res.state === 'granted' ? 'ok' : 'info', text: res.message });
                },
              },
            ] as const
          ).map((row) => {
            const Icon = row.icon;
            const badgeText = !row.enabled
              ? 'Off in App'
              : row.browserState === 'granted'
                ? 'Allowed'
                : row.browserState === 'denied'
                  ? 'Blocked'
                  : row.browserState === 'unsupported'
                    ? 'Unavailable'
                    : 'Ask First';
            const badgeClass = !row.enabled
              ? 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
              : row.browserState === 'granted'
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                : row.browserState === 'denied'
                  ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                  : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300';

            return (
              <div
                key={row.key}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50/80 dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800 p-3"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${row.tone}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-xs font-bold">{row.label}</p>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${badgeClass}`}>
                        {badgeText}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 truncate">{row.desc}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={permBusy === row.key}
                    onClick={async () => {
                      setPermBusy(row.key);
                      playTap();
                      try {
                        await row.onRequest();
                      } finally {
                        setPermBusy(null);
                      }
                    }}
                    className="min-h-[32px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold hover:border-indigo-400 disabled:opacity-50"
                  >
                    {permBusy === row.key ? '...' : row.actionLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !row.enabled;
                      updateDevicePrefs({ [row.prefKey]: next });
                      playTap();
                    }}
                    className={`min-h-[32px] px-3 rounded-xl text-[11px] font-bold transition-colors ${
                      row.enabled
                        ? 'bg-teal-600 text-white'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {row.enabled ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* App Comfort & Media Controls */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Voice, Media &amp; Comfort Controls
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-50/80 dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800 p-3">
            <div>
              <p className="text-xs font-bold">Default Mork Voice Speed</p>
              <p className="text-[11px] text-slate-500">Applies to Mork Live, Guide Listen &amp; Read Aloud</p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {[1.0, 1.15, 1.25, 1.4].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => {
                    updateDevicePrefs({ defaultVoiceRate: spd });
                    playTap();
                  }}
                  className={`min-h-[32px] px-2.5 rounded-xl text-[11px] font-bold ${
                    Math.abs(devicePrefs.defaultVoiceRate - spd) < 0.02
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {spd}×
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  void speakClean('Hi, this is Mork speaking at your chosen speed.', {
                    rate: devicePrefs.defaultVoiceRate,
                  });
                }}
                className="min-h-[32px] px-3 rounded-xl bg-teal-600 text-white text-[11px] font-bold"
              >
                Preview
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(
              [
                { key: 'autoplayMedia' as const, label: 'Auto-Play Videos', desc: 'Start Tape & Video clips automatically', icon: PlayCircle, value: devicePrefs.autoplayMedia },
                { key: 'dataSaver' as const, label: 'Data Saver Mode', desc: 'Use lighter loading on slow internet', icon: Wifi, value: devicePrefs.dataSaver },
                { key: 'reduceMotion' as const, label: 'Simple Motion', desc: 'Reduce bouncy animations across the app', icon: Zap, value: devicePrefs.reduceMotion },
                { key: 'hapticsEnabled' as const, label: 'Vibration Feedback', desc: 'Subtle tap buzz on supported phones', icon: Smartphone, value: devicePrefs.hapticsEnabled },
                { key: 'confettiEnabled' as const, label: 'Confetti Bursts', desc: 'Celebrate level-ups & match wins', icon: PartyPopper, value: devicePrefs.confettiEnabled },
                { key: 'comboEffectsEnabled' as const, label: 'Combo Effects', desc: 'Show streak flashes in games & quizzes', icon: Sparkles, value: devicePrefs.comboEffectsEnabled },
                { key: 'lowEndMode' as const, label: 'Low-End Phone Mode', desc: 'Lighter effects for smooth 60 FPS', icon: Zap, value: devicePrefs.lowEndMode },
                { key: 'showGlobalFps' as const, label: 'Top-Left FPS Bar', desc: 'Show live FPS meter across the app', icon: Gauge, value: devicePrefs.showGlobalFps },
                { key: 'classroomPrivacyBlur' as const, label: 'Classroom Privacy Blur', desc: 'Softly blur feed images until hovered', icon: EyeOff, value: devicePrefs.classroomPrivacyBlur },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              return (
                <div
                  key={opt.key}
                  className="flex items-center justify-between gap-2.5 rounded-2xl bg-slate-50/80 dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800 p-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className="h-4 w-4 text-indigo-500 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{opt.label}</p>
                      <p className="text-[10px] text-slate-500 truncate">{opt.desc}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !opt.value;
                      updateDevicePrefs({ [opt.key]: next });
                      if (opt.key === 'hapticsEnabled' && next) triggerHaptic(22);
                      playTap();
                    }}
                    className={`min-h-[30px] px-3 rounded-xl text-[11px] font-bold shrink-0 transition-colors ${
                      opt.value
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {opt.value ? 'ON' : 'OFF'}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Font Size Control */}
          <div className="rounded-2xl bg-slate-50/80 dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Type className="h-4 w-4 text-indigo-500" />
                <div>
                  <p className="text-xs font-bold">Text Size</p>
                  <p className="text-[10px] text-slate-500">Scale reading text cleanly across phones &amp; tablets</p>
                </div>
              </div>
              <span className="font-mono text-xs font-black text-indigo-600 dark:text-cyan-300">
                {devicePrefs.fontSizePct}%
              </span>
            </div>
            <input
              type="range"
              min={85}
              max={125}
              step={5}
              value={devicePrefs.fontSizePct}
              aria-label="Text size percentage"
              onChange={(e) => updateDevicePrefs({ fontSizePct: Number(e.target.value) })}
              className="w-full accent-indigo-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-semibold text-slate-400">
              <span>Compact (85%)</span>
              <span>Default (100%)</span>
              <span>Large (125%)</span>
            </div>
          </div>

          {/* Home Cards Reorder & Hide */}
          <div className="rounded-2xl bg-slate-50/80 dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold">Home Screen Cards</p>
                <p className="text-[10px] text-slate-500">Reorder or hide sections on your Home dashboard</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  updateDevicePrefs({
                    homeCardOrder: [...DEFAULT_HOME_CARD_ORDER],
                    hiddenHomeCards: [],
                  });
                  playTap();
                }}
                className="text-[10px] font-bold text-indigo-600 dark:text-cyan-300 hover:underline"
              >
                Reset Order
              </button>
            </div>
            <div className="space-y-1.5">
              {(() => {
                const labels: Record<string, string> = {
                  hero: 'XP Hero Board',
                  countdown: 'New Year Countdown',
                  quick: 'Quick-Launch Deck',
                  notices: 'Stats & School Notices',
                  pet: 'Buddy Pet Widget',
                  missions: 'Daily Missions',
                };
                const order = devicePrefs.homeCardOrder.length > 0
                  ? devicePrefs.homeCardOrder
                  : DEFAULT_HOME_CARD_ORDER;
                return order.map((cardId, idx) => {
                  const isHidden = devicePrefs.hiddenHomeCards.includes(cardId);
                  return (
                    <div
                      key={cardId}
                      className="flex items-center justify-between gap-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 px-3 py-2"
                    >
                      <span className={`text-xs font-bold ${isHidden ? 'line-through text-slate-400' : ''}`}>
                        {labels[cardId] ?? cardId}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          aria-label={`Move ${labels[cardId] ?? cardId} up`}
                          onClick={() => {
                            const next = [...order];
                            [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                            updateDevicePrefs({ homeCardOrder: next });
                            playTap();
                          }}
                          className="h-7 w-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center disabled:opacity-35"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === order.length - 1}
                          aria-label={`Move ${labels[cardId] ?? cardId} down`}
                          onClick={() => {
                            const next = [...order];
                            [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                            updateDevicePrefs({ homeCardOrder: next });
                            playTap();
                          }}
                          className="h-7 w-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center disabled:opacity-35"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const nextHidden = isHidden
                              ? devicePrefs.hiddenHomeCards.filter((id) => id !== cardId)
                              : [...devicePrefs.hiddenHomeCards, cardId];
                            updateDevicePrefs({ hiddenHomeCards: nextHidden });
                            playTap();
                          }}
                          className={`min-h-[28px] px-2.5 rounded-lg text-[10px] font-bold transition-colors ${
                            isHidden
                              ? 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                              : 'bg-teal-600 text-white'
                          }`}
                        >
                          {isHidden ? 'Hidden' : 'Shown'}
                        </button>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          </div>
        </div>
      </section>
      )}

      {/* Simple 1-Tap Privacy Controls */}
      {showPrivacy && (
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold">Simple Privacy Controls</h2>
            <p className="text-xs text-slate-500">
              Pick one simple privacy level — or customize individual toggles below.
            </p>
          </div>
          <button
            type="button"
            disabled={privacyBusy}
            onClick={handleTogglePrivacy}
            className={`min-h-[34px] px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50 ${
              profile?.isPrivate
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            {profile?.isPrivate ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {profile?.isPrivate ? 'ID: Private' : 'ID: Public'}
          </button>
        </div>

        {/* 3 Clear 1-Tap Presets */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {[
            {
              id: 'open',
              title: 'Open Campus',
              desc: 'Public ID, calls from mutuals, everyone can view posts & Momentos.',
              icon: Globe,
              active: !profile?.isPrivate && !profile?.hideOnlineStatus && profile?.defaultPostAudience !== 'private',
              onApply: async () => {
                await updateProfileAppearance({ isPrivate: false });
                await updatePrivacySettings({
                  hideOnlineStatus: false,
                  hideReadReceipts: false,
                  hideTypingIndicator: false,
                  blurPreviews: false,
                  blurOnInactiveTab: false,
                  hideLevelCoins: false,
                  allowCalls: 'mutual',
                  allowStoryReplies: 'everyone',
                  allowVideoComments: 'everyone',
                  defaultPostAudience: 'everyone',
                  defaultStoryAudience: 'everyone',
                  defaultTapeAudience: 'everyone',
                  defaultVideoAudience: 'everyone',
                  autoDeleteChats: 'off',
                });
                setPrivacyNotice('Applied Open Campus privacy preset.');
              },
            },
            {
              id: 'friends',
              title: 'Friends Only',
              desc: 'Mutual friends see posts/Momentos & can call. Receipts stay relaxed.',
              icon: Users,
              active: Boolean(profile?.isPrivate) && profile?.allowCalls === 'mutual' && profile?.defaultPostAudience === 'mutual',
              onApply: async () => {
                await updateProfileAppearance({ isPrivate: true });
                await updatePrivacySettings({
                  hideOnlineStatus: false,
                  hideReadReceipts: false,
                  hideTypingIndicator: false,
                  blurPreviews: false,
                  blurOnInactiveTab: false,
                  hideLevelCoins: false,
                  allowCalls: 'mutual',
                  allowStoryReplies: 'mutual',
                  allowVideoComments: 'mutual',
                  defaultPostAudience: 'mutual',
                  defaultStoryAudience: 'mutual',
                  defaultTapeAudience: 'mutual',
                  defaultVideoAudience: 'mutual',
                  autoDeleteChats: 'off',
                });
                setPrivacyNotice('Applied Friends Only privacy preset.');
              },
            },
            {
              id: 'lock',
              title: 'Private Lock',
              desc: 'Hides ID, status, receipts, calls & enables Screen Guard in 1 tap.',
              icon: Lock,
              active: Boolean(profile?.isPrivate) && Boolean(profile?.hideOnlineStatus) && profile?.allowCalls === 'nobody',
              onApply: async () => {
                await updateProfileAppearance({ isPrivate: true });
                await updatePrivacySettings({
                  hideOnlineStatus: true,
                  hideReadReceipts: true,
                  hideTypingIndicator: true,
                  blurPreviews: true,
                  blurOnInactiveTab: true,
                  hideLevelCoins: true,
                  allowCalls: 'nobody',
                  allowStoryReplies: 'nobody',
                  allowVideoComments: 'mutual',
                  defaultPostAudience: 'mutual',
                  defaultStoryAudience: 'mutual',
                  defaultTapeAudience: 'mutual',
                  defaultVideoAudience: 'mutual',
                  autoDeleteChats: '24h',
                });
                setPrivacyNotice('Private Lock enabled! All status & call protections are ON.');
              },
            },
          ].map((preset) => {
            const Icon = preset.icon;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={privacyBusy}
                onClick={async () => {
                  setPrivacyBusy(true);
                  try {
                    await preset.onApply();
                    playVictory();
                  } finally {
                    setPrivacyBusy(false);
                  }
                }}
                className={`rounded-2xl border p-3.5 text-left transition space-y-1.5 disabled:opacity-50 ${
                  preset.active
                    ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/35 ring-2 ring-emerald-500/20'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-indigo-400'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold">
                    <Icon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    {preset.title}
                  </span>
                  {preset.active && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-extrabold">
                      Active
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">{preset.desc}</p>
              </button>
            );
          })}
        </div>

        {privacyNotice && (
          <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">{privacyNotice}</p>
        )}

        {/* Collapsible Individual Toggles */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              playTap();
              setShowPrivacyDetails((v) => !v);
            }}
            className="w-full min-h-[38px] px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-indigo-400"
          >
            <span>Customize Individual Privacy Details</span>
            <ChevronDown className={`h-4 w-4 transition-transform ${showPrivacyDetails ? 'rotate-180' : ''}`} />
          </button>

          {showPrivacyDetails && (
            <div className="mt-3 space-y-3">
              {[
                { key: 'hideOnlineStatus' as const, label: 'Hide Online Status', desc: 'Stop showing when you are active', value: Boolean(profile?.hideOnlineStatus) },
                { key: 'hideReadReceipts' as const, label: 'Hide Read Receipts', desc: 'Do not send blue read ticks in chats', value: Boolean(profile?.hideReadReceipts) },
                { key: 'hideTypingIndicator' as const, label: 'Hide Typing Indicator', desc: 'Keep typing status private in DMs', value: Boolean(profile?.hideTypingIndicator) },
                { key: 'blurPreviews' as const, label: 'Blur Chat Previews', desc: 'Blur message previews until hovered', value: Boolean(privateData?.blurPreviews) },
                { key: 'blurOnInactiveTab' as const, label: 'Privacy Screen Guard', desc: 'Blur app whenever switching browser tabs', value: Boolean(privateData?.blurOnInactiveTab) },
                { key: 'hideLevelCoins' as const, label: 'Hide Coins & Level', desc: 'Keep coin count & XP level private', value: Boolean(profile?.hideLevelCoins) },
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold">{item.label}</p>
                    <p className="text-[11px] text-slate-500">{item.desc}</p>
                  </div>
                  <button
                    type="button"
                    disabled={privacyBusy}
                    onClick={async () => {
                      setPrivacyBusy(true);
                      try {
                        await updatePrivacySettings({ [item.key]: !item.value });
                        playTap();
                      } finally {
                        setPrivacyBusy(false);
                      }
                    }}
                    className={`min-h-[32px] px-3 rounded-xl text-[11px] font-bold transition-colors disabled:opacity-50 ${
                      item.value
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {item.value ? 'ON' : 'OFF'}
                  </button>
                </div>
              ))}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2">
                <label className="space-y-1 text-[11px] font-semibold text-slate-500">
                  <span>Who Can Call Me</span>
                  <select
                    value={profile?.allowCalls ?? 'mutual'}
                    onChange={(e) => updatePrivacySettings({ allowCalls: e.target.value as 'mutual' | 'nobody' }).catch(() => {})}
                    className="w-full min-h-[36px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-2.5 text-xs text-slate-800 dark:text-slate-100"
                  >
                    <option value="mutual">Mutual Friends</option>
                    <option value="nobody">Nobody</option>
                  </select>
                </label>
                <label className="space-y-1 text-[11px] font-semibold text-slate-500">
                  <span>Momento Replies</span>
                  <select
                    value={profile?.allowStoryReplies ?? 'everyone'}
                    onChange={(e) => updatePrivacySettings({ allowStoryReplies: e.target.value as 'everyone' | 'mutual' | 'nobody' }).catch(() => {})}
                    className="w-full min-h-[36px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-2.5 text-xs text-slate-800 dark:text-slate-100"
                  >
                    <option value="everyone">Everyone</option>
                    <option value="mutual">Mutuals Only</option>
                    <option value="nobody">Nobody</option>
                  </select>
                </label>
                <label className="space-y-1 text-[11px] font-semibold text-slate-500">
                  <span>Default Posts Privacy</span>
                  <select
                    value={profile?.defaultPostAudience ?? 'everyone'}
                    onChange={(e) => updatePrivacySettings({ defaultPostAudience: e.target.value as 'everyone' | 'mutual' | 'private' }).catch(() => {})}
                    className="w-full min-h-[36px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-2.5 text-xs text-slate-800 dark:text-slate-100"
                  >
                    <option value="everyone">Everyone</option>
                    <option value="mutual">Mutuals Only</option>
                    <option value="private">Only Me</option>
                  </select>
                </label>
                <label className="space-y-1 text-[11px] font-semibold text-slate-500">
                  <span>Disappearing Chats</span>
                  <select
                    value={privateData?.autoDeleteChats ?? 'off'}
                    onChange={(e) => updatePrivacySettings({ autoDeleteChats: e.target.value as 'off' | '24h' | '7d' }).catch(() => {})}
                    className="w-full min-h-[36px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-2.5 text-xs text-slate-800 dark:text-slate-100"
                  >
                    <option value="off">Off</option>
                    <option value="24h">After 24 Hours</option>
                    <option value="7d">After 7 Days</option>
                  </select>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Local 4-Digit App Lock PIN (SHA-256) */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold">Device App Lock PIN</p>
              <p className="text-[11px] text-slate-500">Optional 4-digit PIN saved securely on this device.</p>
            </div>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${hasPinLock ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-slate-100 text-slate-500 dark:bg-slate-800'}`}>
              {hasPinLock ? 'PIN Set' : 'Off'}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="4-digit PIN"
              className="w-32 min-h-[36px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-xs font-mono tracking-widest"
            />
            <button
              type="button"
              onClick={async () => {
                if (pinInput.length !== 4) {
                  setPinMsg('Enter exactly 4 digits.');
                  return;
                }
                const hash = await hashPinSha256(pinInput);
                window.localStorage.setItem(APP_LOCK_PIN_KEY, hash);
                setHasPinLock(true);
                setPinInput('');
                setPinMsg('App Lock PIN saved on this device.');
                playTap();
              }}
              className="min-h-[36px] px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
            >
              {hasPinLock ? 'Update PIN' : 'Set PIN'}
            </button>
            {hasPinLock && (
              <button
                type="button"
                onClick={() => {
                  window.localStorage.removeItem(APP_LOCK_PIN_KEY);
                  setHasPinLock(false);
                  setPinMsg('App Lock PIN cleared.');
                  playTap();
                }}
                className="min-h-[36px] px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
              >
                Clear PIN
              </button>
            )}
          </div>
          {pinMsg && <p className="text-[11px] font-semibold text-teal-600 dark:text-teal-400">{pinMsg}</p>}
        </div>

        <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 p-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-slate-500">Your Exact MADSSAPP User ID</p>
            <p className="text-xs font-mono truncate mt-0.5">{uid}</p>
          </div>
          <button
            type="button"
            onClick={() => copyText(uid, 'uid')}
            className="min-h-[36px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1 shrink-0"
          >
            {copiedId ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedId ? 'Copied' : 'Copy'}
          </button>
        </div>
      </section>
      )}

      {/* End-to-End Encryption Vault */}
      {showEncryption && (
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold">PRO MAX Zero-Knowledge Encryption (v3)</h2>
              <p className="text-xs text-slate-500">
                ECDH P-256 + HKDF-SHA-256 (v3 domain separation) + AES-GCM-256 (AAD-bound) + 320k PBKDF2 backups lock chats, photos &amp; TimeForge capsules. Only your devices can read them.
              </p>
            </div>
          </div>
          <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
            <Lock className="h-3 w-3" />
            PRO MAX v3
          </span>
        </div>

        <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 p-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-slate-500">Device Safety Fingerprint</p>
            <p className="text-xs font-mono font-bold tracking-wider truncate mt-0.5">
              {e2eeFingerprint || 'Generating key…'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => copyText(e2eeFingerprint, 'fp')}
            className="min-h-[34px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1 shrink-0"
          >
            {copiedFp ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            Copy
          </button>
        </div>

        {vaultMsg && (
          <p
            className={`text-xs font-semibold ${
              vaultMsg.kind === 'ok' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {vaultMsg.text}
          </p>
        )}

        {/* Export Backup */}
        <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <p className="text-xs font-bold flex items-center gap-1.5">
            <Download className="h-3.5 w-3.5 text-indigo-500" />
            Backup Key Pair (Passphrase Protected)
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="password"
              value={backupPass}
              onChange={(e) => setBackupPass(e.target.value)}
              placeholder="Choose a strong backup passphrase (6+ chars)…"
              className="flex-1 min-h-[40px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-xs"
            />
            <button
              type="button"
              disabled={vaultBusy}
              onClick={handleExportBackup}
              className="min-h-[40px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold disabled:opacity-50"
            >
              Export Backup
            </button>
          </div>
          {backupOut && (
            <textarea
              readOnly
              rows={3}
              value={backupOut}
              onClick={(e) => (e.target as HTMLTextAreaElement).select()}
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-2.5 text-[10px] font-mono"
            />
          )}
        </div>

        {/* Restore Backup */}
        <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <p className="text-xs font-bold flex items-center gap-1.5">
            <Upload className="h-3.5 w-3.5 text-teal-500" />
            Restore Keys on Another Device
          </p>
          <textarea
            rows={2}
            value={restoreText}
            onChange={(e) => setRestoreText(e.target.value)}
            placeholder="Paste encrypted backup JSON here…"
            className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-2.5 text-[11px] font-mono"
          />
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="password"
              value={restorePass}
              onChange={(e) => setRestorePass(e.target.value)}
              placeholder="Backup passphrase…"
              className="flex-1 min-h-[40px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-xs"
            />
            <button
              type="button"
              disabled={vaultBusy}
              onClick={handleRestoreBackup}
              className="min-h-[40px] px-4 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold disabled:opacity-50"
            >
              Restore Keys
            </button>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-slate-500 flex items-center gap-1">
            <KeyRound className="h-3.5 w-3.5" />
            Private keys stay on this device only.
          </span>
          <button
            type="button"
            disabled={vaultBusy}
            onClick={handleRotateKeys}
            className="min-h-[36px] px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-amber-100 dark:hover:bg-amber-950/40 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Rotate Encryption Key
          </button>
        </div>
      </section>
      )}

      {/* Data, Quizzes & History */}
      {showHistory && (
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold">History &amp; Quiz Data</h2>
          {onOpenHistory && (
            <button
              type="button"
              onClick={onOpenHistory}
              className="text-xs font-bold text-indigo-600 dark:text-teal-300 inline-flex items-center gap-1 hover:underline"
            >
              <History className="h-3.5 w-3.5" />
              Open History →
            </button>
          )}
        </div>

        {dataNotice && <p className="text-xs font-semibold text-teal-600 dark:text-teal-400">{dataNotice}</p>}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => {
              clearSeenQuizStems();
              setSeenCount(0);
              setDataNotice('Quiz history reset! All questions are fresh again.');
              playTap();
            }}
            className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-left hover:border-indigo-400"
          >
            <p className="text-xs font-bold">Reset Seen Quizzes</p>
            <p className="text-[11px] text-slate-500 mt-0.5">{seenCount} questions tracked</p>
          </button>
          <button
            type="button"
            onClick={() => {
              clearAiSessions();
              setAiCount(0);
              setDataNotice('Saved Mork conversations cleared.');
              playTap();
            }}
            className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-left hover:border-rose-400"
          >
            <p className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
              <Trash2 className="h-3.5 w-3.5" /> Clear Mork History
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">{aiCount} saved threads</p>
          </button>
          <button
            type="button"
            onClick={() => {
              clearHistory();
              setHistCount(0);
              setDataNotice('Activity history log cleared.');
              playTap();
            }}
            className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-left hover:border-rose-400"
          >
            <p className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
              <Trash2 className="h-3.5 w-3.5" /> Clear Activity Log
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">{histCount} logged events</p>
          </button>
        </div>
      </section>
      )}

      {/* Simple Secret Lock PIN for Time Capsules */}
      {showSecretPin && (
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold">Secret Lock PIN (Time Capsules)</h2>
              <p className="text-xs text-slate-500">
                Put a simple PIN lock on your Future Letters page.
              </p>
            </div>
          </div>
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
              ghostOn
                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
            }`}
          >
            {ghostOn ? (ghostHasDecoy ? 'On + Cover PIN' : 'On') : 'Off'}
          </span>
        </div>

        <div className="grid sm:grid-cols-2 gap-2.5 text-[11px]">
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 p-3 space-y-0.5">
            <p className="font-bold text-slate-800 dark:text-slate-100">1. Your Real PIN</p>
            <p className="text-slate-500">Opens your private Future Letters &amp; Focus Sounds.</p>
          </div>
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 p-3 space-y-0.5">
            <p className="font-bold text-slate-800 dark:text-slate-100">2. Cover PIN (Optional)</p>
            <p className="text-slate-500">Opens harmless Study Notes instead, for extra privacy.</p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-2.5">
          <input
            type="password"
            inputMode="numeric"
            maxLength={10}
            value={ghostMain}
            onChange={(e) => setGhostMain(e.target.value)}
            placeholder="Your Real PIN (4+ digits)"
            className="min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-medium outline-none focus:border-indigo-500"
          />
          <input
            type="password"
            inputMode="numeric"
            maxLength={10}
            value={ghostDecoy}
            onChange={(e) => setGhostDecoy(e.target.value)}
            placeholder="Cover PIN (optional)"
            className="min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-medium outline-none focus:border-indigo-500"
          />
        </div>

        {ghostMsg && (
          <p
            className={`text-xs font-semibold ${
              ghostMsg.kind === 'ok'
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {ghostMsg.text}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={ghostBusy || !uid}
            onClick={async () => {
              setGhostBusy(true);
              setGhostMsg(null);
              try {
                await configureGhostPins(uid, ghostMain, ghostDecoy);
                setGhostOn(true);
                setGhostHasDecoy(Boolean(ghostDecoy.trim()));
                setGhostMain('');
                setGhostDecoy('');
                playVaultLock();
                setGhostMsg({
                  kind: 'ok',
                  text: 'Secret Lock PIN saved on this device.',
                });
              } catch (err) {
                setGhostMsg({
                  kind: 'err',
                  text: err instanceof Error ? err.message : 'Could not save PIN.',
                });
              } finally {
                setGhostBusy(false);
              }
            }}
            className="min-h-[38px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold transition"
          >
            {ghostBusy ? 'Saving...' : ghostOn ? 'Update PIN' : 'Turn On Lock'}
          </button>
          {ghostOn && (
            <button
              type="button"
              onClick={() => {
                disableGhostMode(uid);
                setGhostOn(false);
                setGhostHasDecoy(false);
                setGhostMsg({ kind: 'ok', text: 'Secret Lock PIN turned off.' });
                playTap();
              }}
              className="min-h-[38px] px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 transition"
            >
              Turn Off
            </button>
          )}
        </div>
        <p className="text-[11px] text-slate-500 leading-relaxed">
          Your PINs stay securely encrypted on this device only and are never uploaded.
        </p>
      </section>
      )}

      {/* Suggestions & Ideas */}
      {showSuggestionsBox && <SuggestionsPanel />}

      {/* Cloud Security & Infrastructure */}
      {showCloud && (
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="h-10 w-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold">Cloud Security &amp; Infrastructure</h2>
            <p className="text-xs text-slate-500">MADSSLAB Managed Cloud architecture &amp; encryption status</p>
          </div>
        </div>
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-1.5 text-xs">
          <p className="flex items-center justify-between gap-2">
            <span className="text-slate-500">Platform</span>
            <span className="font-semibold text-slate-800 dark:text-slate-100">MADSSLAB Managed Cloud</span>
          </p>
          <p className="flex items-center justify-between gap-2">
            <span className="text-slate-500">Storage Tier</span>
            <span className="font-semibold text-slate-800 dark:text-slate-100">Multi-Region Encrypted Sync</span>
          </p>
          <p className="flex items-center justify-between gap-2">
            <span className="text-slate-500">Privacy Shield</span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">Zero-Knowledge v3 Active</span>
          </p>
          <p className="pt-1.5 text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
            Private vault records, Invisible Drops, and direct messages are encrypted on your device before sync. MADSSLAB servers never hold your private decryption keys or Ghost Mode PINs.
          </p>
        </div>
      </section>
      )}

      {/* Sign Out */}
      <button
        type="button"
        onClick={() => logout()}
        className="w-full min-h-[48px] rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-300 text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-rose-100 dark:hover:bg-rose-950/60"
      >
        <LogOut className="h-4 w-4" />
        Sign Out of MADSSAPP
      </button>

      {avatarStudioOpen && (
        <AvatarStudioModal
          onClose={() => setAvatarStudioOpen(false)}
          onSave={async (photoDataUrl) => {
            await updateProfileAppearance({ photoUrl: photoDataUrl });
          }}
        />
      )}
    </div>
  );
}
