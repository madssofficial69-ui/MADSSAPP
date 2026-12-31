import React, { useState } from 'react';
import { Check, UserPlus, X } from 'lucide-react';
import { AvatarBadge } from './AvatarBadge';
import type { FollowRequest } from '../lib/types';

interface FollowRequestsPanelProps {
  requests: FollowRequest[];
  onAccept: (req: FollowRequest) => Promise<void>;
  onDecline: (req: FollowRequest) => Promise<void>;
  onOpenProfile?: (uid: string) => void;
}

export function FollowRequestsPanel({
  requests,
  onAccept,
  onDecline,
  onOpenProfile,
}: FollowRequestsPanelProps) {
  const [busyId, setBusyId] = useState<string | null>(null);

  if (requests.length === 0) return null;

  const handle = async (req: FollowRequest, action: 'accept' | 'decline') => {
    setBusyId(req.id);
    try {
      if (action === 'accept') {
        await onAccept(req);
      } else {
        await onDecline(req);
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="rounded-3xl bg-white dark:bg-slate-900 border border-indigo-200/80 dark:border-teal-800/60 p-4 sm:p-5 space-y-3 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-sm sm:text-base font-bold flex items-center gap-2">
          <UserPlus className="h-4 w-4 text-indigo-600 dark:text-teal-400" />
          Join Requests ({requests.length})
        </h2>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          Accept to chat &amp; call
        </span>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {requests.map((req) => {
          const busy = busyId === req.id;
          return (
            <div key={req.id} className="py-2.5 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onOpenProfile?.(req.fromUid)}
                className="flex items-center gap-3 min-w-0 flex-1 text-left"
              >
                <AvatarBadge
                  name={req.fromName}
                  avatarId={req.fromAvatarId}
                  photoUrl={req.fromPhotoUrl}
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">{req.fromName}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    Wants to connect with you
                  </p>
                </div>
              </button>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handle(req, 'accept')}
                  className="min-h-[34px] px-3 rounded-xl madss-gradient text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                >
                  <Check className="h-3.5 w-3.5" />
                  Accept
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handle(req, 'decline')}
                  aria-label="Decline join request"
                  className="min-h-[34px] px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 disabled:opacity-50"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
