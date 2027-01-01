import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  AtSign,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  MailCheck,
  Moon,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import {
  friendlyAuthError,
  isGmailAddress,
  isOperationNotAllowedError,
} from '../lib/firebase';
import { playCorrect, playSwitch, playTap } from '../lib/sounds';
import { SparkLabFooter } from '../components/SparkLabFooter';
import {
  ROLE_OPTIONS,
  SECTION_OPTIONS,
  type SectionColorId,
  type UserRole,
} from '../lib/types';

type Mode = 'signin' | 'signup';

export function AuthScreen() {
  const { signIn, signUp, signInWithGoogle, sendResetEmail } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [mode, setMode] = useState<Mode>('signin');
  const [resetMode, setResetMode] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [section, setSection] = useState<SectionColorId>('Blue');
  const [role, setRole] = useState<UserRole>('student');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showEmailSetupHelp, setShowEmailSetupHelp] = useState(false);
  const [resetSuccessEmail, setResetSuccessEmail] = useState<string | null>(null);

  const trimmedEmail = email.trim().toLowerCase();
  const gmailEntered = isGmailAddress(trimmedEmail);

  const switchMode = (next: Mode) => {
    playSwitch();
    setMode(next);
    setResetMode(false);
    setError(null);
    setShowEmailSetupHelp(false);
    setResetSuccessEmail(null);
  };

  const openResetPassword = () => {
    playTap();
    setResetMode(true);
    setError(null);
    setShowEmailSetupHelp(false);
    setResetSuccessEmail(null);
  };

  const closeResetPassword = () => {
    playTap();
    setResetMode(false);
    setError(null);
    setShowEmailSetupHelp(false);
    setResetSuccessEmail(null);
  };

  const handleGoogleSignIn = async (loginHint?: string) => {
    playTap();
    setError(null);
    setShowEmailSetupHelp(false);
    setGoogleBusy(true);
    try {
      await signInWithGoogle({
        loginHint: loginHint || (gmailEntered ? trimmedEmail : undefined),
        role: mode === 'signup' ? role : undefined,
        section: mode === 'signup' ? section : undefined,
      });
      playCorrect();
    } catch (err) {
      setError(
        friendlyAuthError(err, { email: loginHint || trimmedEmail, action: 'google' })
      );
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setShowEmailSetupHelp(false);
    setResetSuccessEmail(null);

    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !cleaned.includes('@') || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setError('Please enter your email address first.');
      return;
    }

    setBusy(true);
    try {
      await sendResetEmail(cleaned);
      setResetSuccessEmail(cleaned);
      playCorrect();
    } catch (err) {
      if (isOperationNotAllowedError(err)) {
        setShowEmailSetupHelp(true);
      }
      setError(friendlyAuthError(err, { email: cleaned, action: 'reset' }));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setShowEmailSetupHelp(false);

    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !cleaned.includes('@') || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setError('Password needs at least 6 characters.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'signup') {
        await signUp({
          email: cleaned,
          password,
          role,
          section,
        });
      } else {
        await signIn(cleaned, password);
      }
      playCorrect();
    } catch (err) {
      if (isOperationNotAllowedError(err)) {
        setShowEmailSetupHelp(true);
      }
      setError(friendlyAuthError(err, { email: cleaned, action: mode }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col items-center justify-center px-4 py-8 bg-gradient-to-br from-sky-50 via-indigo-50 to-fuchsia-50 dark:from-[#040712] dark:via-[#081028] dark:to-[#110824] text-slate-900 dark:text-slate-100">
      {/* GPU-smooth ambient aurora orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-cyan-400/25 dark:bg-cyan-500/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 -right-28 h-96 w-96 rounded-full bg-fuchsia-400/20 dark:bg-indigo-600/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/3 h-80 w-80 rounded-full bg-emerald-400/20 dark:bg-purple-600/20 blur-3xl"
      />

      {/* Theme Toggle */}
      <button
        type="button"
        onClick={() => {
          playTap();
          toggleTheme();
        }}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        className="fixed top-4 right-4 z-20 h-11 w-11 flex items-center justify-center rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-cyan-500/30 text-slate-700 dark:text-cyan-300 shadow-lg hover:scale-105 transition-transform"
      >
        {isDark ? <Sun className="h-4.5 w-4.5 text-amber-400" /> : <Moon className="h-4.5 w-4.5" />}
      </button>

      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-[420px] space-y-3"
      >
        <div className="rounded-[2rem] p-[1.5px] bg-gradient-to-br from-cyan-400 via-indigo-500 to-fuchsia-500 shadow-[0_24px_70px_-16px_rgba(37,99,235,0.4)]">
          <div className="rounded-[calc(2rem-1.5px)] bg-white/95 dark:bg-[#0b1224]/95 px-6 sm:px-7 pt-7 pb-6">
            {/* Brand Header */}
            <div className="flex flex-col items-center text-center mb-5">
              <div className="relative h-16 w-16 rounded-[24%] overflow-hidden bg-blue-900 shadow-lg ring-2 ring-cyan-400/60">
                <img
                  src="/brand/madssapp-logo.png"
                  alt="MADSSAPP logo"
                  width={64}
                  height={64}
                  className="h-full w-full object-cover scale-[1.16]"
                />
              </div>
              <h1 className="mt-3 font-display text-2xl font-black tracking-tight bg-gradient-to-r from-blue-700 via-indigo-600 to-cyan-500 dark:from-cyan-300 dark:via-sky-300 dark:to-fuchsia-300 bg-clip-text text-transparent">
                MADSSAPP
              </h1>
              <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-cyan-500" />
                Fast, simple &amp; verified — jump right in
              </p>
            </div>

            {/* Primary 1-Tap Google Button */}
            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              disabled={googleBusy || busy}
              className="w-full h-12 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-600 hover:brightness-110 text-white font-extrabold text-sm flex items-center justify-center gap-2.5 shadow-[0_10px_25px_-6px_rgba(37,99,235,0.55)] transition-all active:scale-[0.98] disabled:opacity-60"
            >
              {googleBusy ? (
                <span className="inline-block h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
              ) : (
                <>
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-white text-xs font-black text-blue-700 shadow-sm">
                    G
                  </span>
                  <span>Continue with Google</span>
                  <ArrowRight className="h-4 w-4 opacity-90" />
                </>
              )}
            </button>
            <p className="mt-2 flex items-center justify-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Instant 1-tap login · Unique verified ID
            </p>

            {/* Sign In / Create Account Switcher */}
            <div className="my-4 flex items-center gap-3 text-[10.5px] font-bold tracking-wider text-slate-400 uppercase">
              <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
              <span>OR EMAIL</span>
              <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80 mb-3.5">
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className={`h-9 rounded-xl text-xs font-extrabold transition-all ${
                  mode === 'signin'
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-cyan-300 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className={`h-9 rounded-xl text-xs font-extrabold transition-all ${
                  mode === 'signup'
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-cyan-300 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Create Account
              </button>
            </div>

            {resetMode ? (
              <form onSubmit={handleResetSubmit} className="space-y-2.5">
                <div className="rounded-xl bg-indigo-50/90 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 px-3 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-indigo-800 dark:text-indigo-200 flex items-center gap-1.5">
                      <KeyRound className="h-3.5 w-3.5" />
                      Reset Password
                    </span>
                    <button
                      type="button"
                      onClick={closeResetPassword}
                      className="text-[11px] font-bold text-indigo-600 dark:text-cyan-300 hover:underline flex items-center gap-1"
                    >
                      <ArrowLeft className="h-3 w-3" />
                      Back to {mode === 'signup' ? 'Create Account' : 'Sign In'}
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    Enter your email address and we will send a password reset link (also lets you set a password if you signed in with Google).
                  </p>
                </div>

                <div className="relative">
                  <AtSign className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Enter your email address"
                    className="w-full h-11 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 pl-10 pr-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-500 focus-visible:ring-2 focus-visible:ring-cyan-500/30 transition-colors"
                  />
                </div>

                {resetSuccessEmail && (
                  <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-3 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-start gap-2">
                    <MailCheck className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>
                      Reset link sent to <strong>{resetSuccessEmail}</strong>. Check your inbox and spam folder, then sign in with your new password.
                    </span>
                  </div>
                )}

                {error && (
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
                    {error}
                  </div>
                )}

                {showEmailSetupHelp && (
                  <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-3 py-2 text-[11px] font-medium text-amber-900 dark:text-amber-200 space-y-1">
                    <p className="font-bold">Enable Email/Password in Firebase Console:</p>
                    <p>
                      Open Firebase Console → Project <strong>gen-lang-client-0571874734</strong> → Authentication → Sign-in method → Add new provider → <strong>Email/Password</strong> → Enable &amp; Save.
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy || googleBusy}
                  className="w-full h-11 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-extrabold text-sm hover:opacity-95 active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  {busy ? 'Sending link...' : 'Send Password Reset Link'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-2.5">
                <div className="relative">
                  <AtSign className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Enter your email address"
                    className="w-full h-11 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 pl-10 pr-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-500 focus-visible:ring-2 focus-visible:ring-cyan-500/30 transition-colors"
                  />
                </div>

                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder={mode === 'signup' ? 'Create password (6+ chars)' : 'Password'}
                    className="w-full h-11 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 pl-3.5 pr-11 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-500 focus-visible:ring-2 focus-visible:ring-cyan-500/30 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <div className="flex items-center justify-between px-0.5">
                  <button
                    type="button"
                    onClick={openResetPassword}
                    className="text-xs font-bold text-indigo-600 dark:text-cyan-400 hover:underline flex items-center gap-1"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    Reset password?
                  </button>
                  {mode === 'signin' ? (
                    <button
                      type="button"
                      onClick={() => switchMode('signup')}
                      className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                    >
                      New here? Create account
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => switchMode('signin')}
                      className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                    >
                      Already registered? Sign in
                    </button>
                  )}
                </div>

                {mode === 'signup' && (
                  <div className="space-y-2.5 pt-1">
                    <div>
                      <span className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                        Class Section
                      </span>
                      <div className="grid grid-cols-4 gap-1.5">
                        {SECTION_OPTIONS.map((sec) => {
                          const active = section === sec.id;
                          return (
                            <button
                              key={sec.id}
                              type="button"
                              onClick={() => {
                                playTap();
                                setSection(sec.id);
                              }}
                              className={`h-9 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
                                active
                                  ? `${sec.badge} border-current ring-2 ring-cyan-400/50`
                                  : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              <span className={`h-2.5 w-2.5 rounded-full ${sec.swatch}`} />
                              <span>{sec.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <span className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                        Role
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {ROLE_OPTIONS.map((r) => {
                          const active = role === r.id;
                          return (
                            <button
                              key={r.id}
                              type="button"
                              onClick={() => {
                                playTap();
                                setRole(r.id);
                              }}
                              className={`h-9 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1 transition-all ${
                                active
                                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                                  : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              <span>{r.emoji}</span>
                              <span>{r.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {error && (
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
                    {error}
                  </div>
                )}

                {showEmailSetupHelp && (
                  <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-3 py-2 text-[11px] font-medium text-amber-900 dark:text-amber-200 space-y-1">
                    <p className="font-bold">Enable Email/Password in Firebase Console:</p>
                    <p>
                      Open Firebase Console → Project <strong>gen-lang-client-0571874734</strong> → Authentication → Sign-in method → Add new provider → <strong>Email/Password</strong> → Enable &amp; Save.
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy || googleBusy}
                  className="w-full h-11 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-extrabold text-sm hover:opacity-95 active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  {busy || googleBusy
                    ? 'Please wait...'
                    : mode === 'signup'
                      ? 'Create My Account'
                      : 'Sign In'}
                </button>
              </form>
            )}
          </div>
        </div>

        <SparkLabFooter />
      </motion.div>
    </div>
  );
}
