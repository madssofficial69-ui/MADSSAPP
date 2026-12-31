import React from 'react';

export function EmptyStateArt({
  variant = 'sparkles',
  title,
  subtitle,
  action,
}: {
  variant?: 'chats' | 'feed' | 'tasks' | 'games' | 'sparkles' | 'trophy';
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-indigo-200/70 dark:border-indigo-500/25 bg-gradient-to-br from-indigo-50/80 via-white to-teal-50/70 dark:from-slate-900/90 dark:via-[#0b1326] dark:to-teal-950/35 px-6 py-10 text-center shadow-sm">
      <div className="mb-4 h-24 w-24">
        {variant === 'chats' && (
          <svg viewBox="0 0 120 120" className="h-full w-full" fill="none">
            <defs>
              <linearGradient id="esChatA" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#4338ca" />
                <stop offset="50%" stopColor="#0284c7" />
                <stop offset="100%" stopColor="#14b8a6" />
              </linearGradient>
            </defs>
            <rect x="14" y="24" width="68" height="44" rx="16" fill="url(#esChatA)" opacity="0.92" />
            <circle cx="36" cy="46" r="4" fill="#fef08a" />
            <circle cx="48" cy="46" r="4" fill="#ffffff" />
            <circle cx="60" cy="46" r="4" fill="#99f6e4" />
            <rect x="44" y="56" width="62" height="36" rx="14" fill="#0f172a" stroke="#38bdf8" strokeWidth="3" />
            <path d="M58 74h34M58 82h20" stroke="#facc15" strokeWidth="4" strokeLinecap="round" />
          </svg>
        )}
        {variant === 'trophy' && (
          <svg viewBox="0 0 120 120" className="h-full w-full" fill="none">
            <defs>
              <linearGradient id="esGold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fde047" />
                <stop offset="100%" stopColor="#f59e0b" />
              </linearGradient>
            </defs>
            <path d="M36 28h48v24c0 16-10 26-24 26s-24-10-24-26V28z" fill="url(#esGold)" />
            <path d="M36 36H22c0 14 6 20 14 20M84 36h14c0 14-6 20-14 20" stroke="#38bdf8" strokeWidth="5" strokeLinecap="round" />
            <rect x="52" y="76" width="16" height="16" rx="3" fill="#d97706" />
            <rect x="38" y="90" width="44" height="12" rx="6" fill="#4338ca" />
            <circle cx="60" cy="48" r="8" fill="#ffffff" opacity="0.45" />
          </svg>
        )}
        {variant === 'games' && (
          <svg viewBox="0 0 120 120" className="h-full w-full" fill="none">
            <defs>
              <linearGradient id="esGame" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="100%" stopColor="#06b6d4" />
              </linearGradient>
            </defs>
            <rect x="14" y="34" width="92" height="54" rx="26" fill="url(#esGame)" />
            <path d="M38 52v18M29 61h18" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" />
            <circle cx="76" cy="56" r="5" fill="#fde047" />
            <circle cx="88" cy="64" r="5" fill="#fb7185" />
            <circle cx="72" cy="68" r="4" fill="#34d399" />
          </svg>
        )}
        {(variant === 'sparkles' || variant === 'feed' || variant === 'tasks') && (
          <svg viewBox="0 0 120 120" className="h-full w-full" fill="none">
            <defs>
              <linearGradient id="esSpark" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#4f46e5" />
                <stop offset="55%" stopColor="#06b6d4" />
                <stop offset="100%" stopColor="#14b8a6" />
              </linearGradient>
            </defs>
            <circle cx="60" cy="60" r="42" fill="url(#esSpark)" opacity="0.2" />
            <path d="M60 22l9 25 25 9-25 9-9 25-9-25-25-9 25-9 9-25z" fill="url(#esSpark)" />
            <path d="M90 22l4 10 10 4-10 4-4 10-4-10-10-4 10-4 4-10z" fill="#facc15" />
            <circle cx="30" cy="86" r="7" fill="#38bdf8" />
          </svg>
        )}
      </div>
      <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white">{title}</h3>
      {subtitle && (
        <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          {subtitle}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
