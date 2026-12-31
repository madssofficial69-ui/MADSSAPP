import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Check, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AVATAR_OPTIONS, type AvatarId } from '../lib/types';
import { playVictory } from '../lib/sounds';

interface AccountSetupModalProps {
  onComplete: () => void;
}

export function AccountSetupModal({ onComplete }: AccountSetupModalProps) {
  const { profile, updateProfileAppearance } = useAuth();
  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [avatarId, setAvatarId] = useState<AvatarId>(profile?.avatarId ?? 'indigo-owl');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = displayName.trim();
    if (!trimmed) {
      setError('Pick a display name so friends can find you.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await updateProfileAppearance({
        displayName: trimmed,
        avatarId,
        bio: bio.trim(),
      });
      playVictory();
      onComplete();
    } catch {
      setError('Could not save your profile right now. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const selectedAvatar = AVATAR_OPTIONS.find((a) => a.id === avatarId) ?? AVATAR_OPTIONS[0];

  return (
    <div className="min-h-screen bg-[#f5f7fb] dark:bg-[#070b14] text-slate-900 dark:text-slate-100 flex items-center justify-center p-4 sm:p-6">
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0d1424] border border-slate-200 dark:border-slate-800 p-7 sm:p-8 shadow-xl space-y-6"
      >
        <div className="text-center space-y-2">
          <div className="mx-auto h-14 w-14 rounded-2xl overflow-hidden bg-[#0a1d4f] shadow-[0_8px_24px_rgba(6,182,212,0.28)]">
            <img
              src="/brand/madssapp-logo.png"
              alt="MADSSAPP"
              className="h-full w-full object-cover scale-[1.16]"
            />
          </div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Set up your account
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Choose how you appear in chats, 3D Arena challenges, and posts.
          </p>
        </div>

        {/* Live Crest Preview */}
        <div className="flex items-center justify-center">
          <div
            className={`h-20 w-20 rounded-full bg-gradient-to-br ${selectedAvatar.gradient} flex items-center justify-center font-display text-2xl font-extrabold text-white shadow-lg ring-4 ring-slate-100 dark:ring-slate-800`}
          >
            {displayName.trim() ? displayName.trim().slice(0, 2).toUpperCase() : selectedAvatar.symbol}
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label
              htmlFor="setup-name"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Display Name
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                id="setup-name"
                type="text"
                required
                maxLength={40}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your name or gamertag"
                className="w-full h-11 rounded-xl bg-slate-50 dark:bg-[#070b14] border border-slate-200 dark:border-slate-700/80 pl-10 pr-4 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Pick your crest
            </span>
            <div className="grid grid-cols-4 gap-2.5">
              {AVATAR_OPTIONS.map((item) => {
                const active = avatarId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setAvatarId(item.id)}
                    title={item.label}
                    className={`relative h-12 rounded-xl bg-gradient-to-br ${item.gradient} flex items-center justify-center font-display text-xs font-bold text-white transition-all ${
                      active
                        ? 'ring-2 ring-cyan-400 ring-offset-2 ring-offset-white dark:ring-offset-[#0d1424] scale-[1.03]'
                        : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    {item.symbol}
                    {active && (
                      <span className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-cyan-500 text-slate-950 flex items-center justify-center">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="setup-bio"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Short Bio <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <input
              id="setup-bio"
              type="text"
              maxLength={120}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Gamer, coder, future pilot..."
              className="w-full h-11 rounded-xl bg-slate-50 dark:bg-[#070b14] border border-slate-200 dark:border-slate-700/80 px-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/70 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full h-11 rounded-xl madss-gradient text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm hover:opacity-95 active:scale-[0.99] transition-all disabled:opacity-60"
          >
            {saving ? (
              <span className="inline-block h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
            ) : (
              <>
                <span>Finish &amp; Enter MADSSAPP</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <button
          type="button"
          onClick={onComplete}
          className="w-full text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
        >
          Skip for now
        </button>
      </motion.div>
    </div>
  );
}
