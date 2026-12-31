import React, { useMemo } from 'react';
import { Plus } from 'lucide-react';
import { AvatarBadge } from './AvatarBadge';
import { useSocial } from '../contexts/SocialContext';
import type { Story, UserProfile } from '../lib/types';

export interface StoryGroup {
  authorId: string;
  authorName: string;
  authorAvatarId: string;
  authorPhotoUrl: string;
  stories: Story[];
  hasUnseen: boolean;
}

interface StoryStripProps {
  profile: UserProfile | null;
  stories: Story[];
  compact?: boolean;
  onAddStory: () => void;
  onOpenGroup: (groups: StoryGroup[], groupIndex: number) => void;
}

export function StoryStrip({
  profile,
  stories,
  compact = false,
  onAddStory,
  onOpenGroup,
}: StoryStripProps) {
  const uid = profile?.uid ?? '';
  const { follow } = useSocial();

  const groups = useMemo<StoryGroup[]>(() => {
    const map = new Map<string, StoryGroup>();
    const sorted = [...stories].sort(
      (a, b) => (a.createdAt?.toMillis() ?? 0) - (b.createdAt?.toMillis() ?? 0)
    );
    for (const s of sorted) {
      if (s.audience === 'private' && s.authorId !== uid) continue;
      if (s.audience === 'mutual' && s.authorId !== uid && !follow.canInteractWith(s.authorId)) continue;
      const existing = map.get(s.authorId);
      const isUnseen = s.authorId !== uid && !(s.viewerIds ?? []).includes(uid);
      if (existing) {
        existing.stories.push(s);
        if (isUnseen) existing.hasUnseen = true;
        existing.authorPhotoUrl = s.authorPhotoUrl || existing.authorPhotoUrl;
      } else {
        map.set(s.authorId, {
          authorId: s.authorId,
          authorName: s.authorName,
          authorAvatarId: s.authorAvatarId,
          authorPhotoUrl: s.authorPhotoUrl,
          stories: [s],
          hasUnseen: isUnseen,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => {
      if (a.authorId === uid) return -1;
      if (b.authorId === uid) return 1;
      if (a.hasUnseen !== b.hasUnseen) return a.hasUnseen ? -1 : 1;
      const aLatest = a.stories[a.stories.length - 1]?.createdAt?.toMillis() ?? 0;
      const bLatest = b.stories[b.stories.length - 1]?.createdAt?.toMillis() ?? 0;
      return bLatest - aLatest;
    });
  }, [stories, uid, follow]);

  const myGroupIndex = groups.findIndex((g) => g.authorId === uid);
  const myGroup = myGroupIndex >= 0 ? groups[myGroupIndex] : null;
  const otherGroups = groups.filter((g) => g.authorId !== uid);

  return (
    <div
      className={`flex items-start gap-3 overflow-x-auto pb-1 ${
        compact ? 'px-3 py-2.5' : 'px-1 py-1'
      }`}
    >
      {/* Your Story / Add Status */}
      <div className="flex flex-col items-center shrink-0 w-[68px]">
        <div className="relative">
          <button
            type="button"
            onClick={() => (myGroup ? onOpenGroup(groups, myGroupIndex) : onAddStory())}
            aria-label={myGroup ? 'View your Momento' : 'Add your Momento'}
            className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
          >
            <AvatarBadge
              name={profile?.displayName ?? 'You'}
              avatarId={profile?.avatarId}
              photoUrl={profile?.photoUrl}
              size={compact ? 'md' : 'lg'}
              ringMode={myGroup ? 'unseen' : 'none'}
            />
          </button>
          <button
            type="button"
            onClick={onAddStory}
            aria-label="Create new Momento"
            className="absolute -bottom-0.5 -right-0.5 h-6 w-6 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white ring-2 ring-white dark:ring-slate-900 flex items-center justify-center shadow-sm transition-colors"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
          </button>
        </div>
        <span className="mt-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-300 truncate max-w-full">
          {myGroup ? 'Your Momento' : 'Add Momento'}
        </span>
      </div>

      {/* Other Classmates' Active Stories */}
      {otherGroups.map((group) => {
        const realIdx = groups.findIndex((g) => g.authorId === group.authorId);
        return (
          <button
            key={group.authorId}
            type="button"
            onClick={() => onOpenGroup(groups, realIdx)}
            className="flex flex-col items-center shrink-0 w-[68px] group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 rounded-2xl"
          >
            <div className="transition-transform group-active:scale-95">
              <AvatarBadge
                name={group.authorName}
                avatarId={group.authorAvatarId}
                photoUrl={group.authorPhotoUrl}
                size={compact ? 'md' : 'lg'}
                ringMode={group.hasUnseen ? 'unseen' : 'seen'}
              />
            </div>
            <span className="mt-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-300 truncate max-w-full">
              {group.authorName.split(' ')[0]}
            </span>
          </button>
        );
      })}

      {otherGroups.length === 0 && !compact && (
        <div className="flex items-center self-center h-14 px-3 text-xs text-slate-500 dark:text-slate-400">
          Share a 24-hour photo or Momento with your school community.
        </div>
      )}
    </div>
  );
}
