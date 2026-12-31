import React from 'react';
import {
  AVATAR_OPTIONS,
  getAccentOption,
  getInitials,
  type AccentColorId,
  type AvatarId,
} from '../lib/types';

import { getFrameOption } from '../lib/rewards';

interface AvatarBadgeProps {
  name: string;
  avatarId?: AvatarId | string;
  photoUrl?: string;
  accentColor?: AccentColorId | string;
  frameId?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  ringMode?: 'none' | 'unseen' | 'seen' | 'accent';
  statusEmoji?: string;
  isOnline?: boolean;
  shape?: 'rounded' | 'circle';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarBadgeProps['size']>, string> = {
  xs: 'h-7 w-7 text-[10px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
  '2xl': 'h-24 w-24 text-2xl',
};

const EMOJI_BADGE_CLASSES: Record<NonNullable<AvatarBadgeProps['size']>, string> = {
  xs: 'h-3.5 w-3.5 text-[8px] -bottom-0.5 -right-0.5',
  sm: 'h-4 w-4 text-[9px] -bottom-0.5 -right-0.5',
  md: 'h-5 w-5 text-[11px] -bottom-0.5 -right-0.5',
  lg: 'h-6 w-6 text-xs -bottom-0.5 -right-0.5',
  xl: 'h-7 w-7 text-sm bottom-0 right-0',
  '2xl': 'h-8 w-8 text-base bottom-0 right-0',
};

const ONLINE_DOT_CLASSES: Record<NonNullable<AvatarBadgeProps['size']>, string> = {
  xs: 'h-2 w-2',
  sm: 'h-2.5 w-2.5',
  md: 'h-3 w-3',
  lg: 'h-3.5 w-3.5',
  xl: 'h-4 w-4',
  '2xl': 'h-4 w-4',
};

export function AvatarBadge({
  name,
  avatarId,
  photoUrl,
  accentColor,
  frameId,
  size = 'md',
  ringMode = 'none',
  statusEmoji,
  isOnline = false,
  shape = 'circle',
  className = '',
}: AvatarBadgeProps) {
  const option = AVATAR_OPTIONS.find((item) => item.id === avatarId) ?? AVATAR_OPTIONS[0];
  const accent = getAccentOption(accentColor);
  const frame = getFrameOption(frameId);
  const shapeCls = shape === 'circle' ? 'rounded-full' : 'rounded-2xl';
  const hasPhoto = Boolean(photoUrl && photoUrl.startsWith('data:image/'));

  const inner = (
    <div
      aria-label={name}
      className={`shrink-0 ${shapeCls} bg-gradient-to-br ${option.gradient} flex items-center justify-center font-display font-bold text-white select-none overflow-hidden shadow-sm ${SIZE_CLASSES[size]}`}
    >
      {hasPhoto ? (
        <img
          src={photoUrl}
          alt={name}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      ) : (
        getInitials(name)
      )}
    </div>
  );

  const ringWrapper =
    frame && frame.previewClass
      ? `p-[3px] ${shapeCls} ${frame.previewClass} shadow-sm`
      : ringMode === 'unseen'
        ? `p-[2.5px] ${shapeCls} bg-gradient-to-tr from-amber-400 via-indigo-600 to-teal-400`
        : ringMode === 'seen'
          ? `p-[2px] ${shapeCls} bg-slate-300 dark:bg-slate-600`
          : ringMode === 'accent'
            ? `ring-2 ${accent.ring} ring-offset-2 ring-offset-white dark:ring-offset-slate-900 ${shapeCls}`
            : '';

  const useDoubleRing = Boolean(frame && frame.previewClass) || ringMode === 'unseen' || ringMode === 'seen';

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      {useDoubleRing ? (
        <div className={ringWrapper}>
          <div className={`p-[2px] bg-white dark:bg-slate-900 ${shapeCls}`}>{inner}</div>
        </div>
      ) : (
        <div className={ringWrapper}>{inner}</div>
      )}
      {isOnline && (
        <span
          aria-label="Online"
          title="Online"
          className={`absolute rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900 ${
            statusEmoji ? 'top-0 right-0' : 'bottom-0 right-0'
          } ${ONLINE_DOT_CLASSES[size]}`}
        />
      )}
      {statusEmoji && (
        <span
          aria-hidden="true"
          className={`absolute rounded-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 shadow-sm flex items-center justify-center leading-none ${EMOJI_BADGE_CLASSES[size]}`}
        >
          {statusEmoji}
        </span>
      )}
    </div>
  );
}
