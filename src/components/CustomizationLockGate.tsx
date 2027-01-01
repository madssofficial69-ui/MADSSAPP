import React, { useEffect, useState } from 'react';
import { Lock, Unlock, KeyRound, ShieldCheck } from 'lucide-react';
import {
  isCustomizationUnlocked,
  lockCustomization,
  subscribeCustomizationUnlock,
  verifyCustomizationPassword,
} from '../lib/customizationLock';
import { playError, playSuccessFanfare, playTap } from '../lib/sounds';

interface Props {
  title?: string;
  subtitle?: string;
  compact?: boolean;
  children: React.ReactNode;
}

export function useCustomizationLockState(): boolean {
  const [unlocked, setUnlocked] = useState(() => isCustomizationUnlocked());
  useEffect(() => subscribeCustomizationUnlock(setUnlocked), []);
  return unlocked;
}

export function CustomizationLockGate({
  title = 'Customization Locked',
  subtitle = 'Enter the customization password to modify app appearance or layout settings.',
  compact = false,
  children,
}: Props) {
  const unlocked = useCustomizationLockState();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim() || busy) return;
    setBusy(true);
    setError(null);
    const res = await verifyCustomizationPassword(password);
    setBusy(false);
    if (res.ok) {
      playSuccessFanfare();
      setPassword('');
    } else {
      playError();
      setError(res.error || 'Incorrect password.');
    }
  };

  if (unlocked) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 px-3.5 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <p className="text-xs font-bold text-emerald-800 dark:text-emerald-200 truncate">
              Customization Unlocked for this session
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              playTap();
              lockCustomization();
            }}
            className="shrink-0 inline-flex items-center gap-1 rounded-xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:opacity-85"
          >
            <Lock className="h-3 w-3" />
            Re-lock
          </button>
        </div>
        {children}
      </div>
    );
  }

  return (
    <div className={`rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm ${compact ? 'p-4' : 'p-5 sm:p-6'} space-y-3`}>
      <div className="flex items-start gap-3">
        <div className="h-10 w-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
          <Lock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">{title}</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">{subtitle}</p>
        </div>
      </div>

      <form onSubmit={handleUnlock} className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <KeyRound className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Enter customization password…"
            autoComplete="off"
            className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 pl-9 pr-3 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
          />
        </div>
        <button
          type="submit"
          disabled={busy || !password.trim()}
          className="min-h-[42px] px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-95 disabled:opacity-45 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-sm"
        >
          <Unlock className="h-3.5 w-3.5" />
          {busy ? 'Checking…' : 'Unlock'}
        </button>
      </form>

      {error && (
        <p className="text-xs font-bold text-rose-600 dark:text-rose-400">{error}</p>
      )}
    </div>
  );
}
