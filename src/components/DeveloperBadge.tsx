import React from 'react';
import { BadgeCheck } from 'lucide-react';
import { getBadgeOption } from '../lib/rewards';

interface DeveloperBadgeProps {
  compact?: boolean;
  className?: string;
}

/**
 * Intentionally hidden so no public badge ever exposes admin/developer identity.
 */
export const DeveloperBadge: React.FC<DeveloperBadgeProps> = () => null;

export const VerifiedBadge: React.FC<{ compact?: boolean; label?: boolean; className?: string }> = ({
  compact = false,
  label = false,
  className = '',
}) => (
  <span
    title="Verified account"
    aria-label="Verified account"
    className={`inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-sky-500 via-blue-500 to-cyan-400 text-white font-extrabold shadow-[0_0_12px_rgba(56,189,248,0.55)] ring-1 ring-white/40 ${
      compact
        ? label
          ? 'px-1.5 py-0.5 text-[9.5px]'
          : 'p-0.5'
        : label
          ? 'px-2 py-0.5 text-[10.5px]'
          : 'p-0.5'
    } ${className}`}
  >
    <BadgeCheck className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
    {label && <span>Verified</span>}
  </span>
);

interface MemberBadgeChipProps {
  equippedBadge?: string;
  isDeveloper?: boolean;
  compact?: boolean;
}

/**
 * Shows the Verified checkmark badge for official verified accounts
 * plus any regular earned shop badge — never exposes admin/developer titles.
 */
export const MemberBadgeChips: React.FC<MemberBadgeChipProps> = ({
  equippedBadge,
  isDeveloper = false,
  compact = false,
}) => {
  const badge =
    equippedBadge && equippedBadge !== 'developer' && equippedBadge !== 'none'
      ? getBadgeOption(equippedBadge)
      : null;

  if (!isDeveloper && !badge) return null;

  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {isDeveloper && <VerifiedBadge compact={compact} label={!compact} />}
      {badge && (
        <span
          title={badge.name}
          className={`inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r ${badge.previewClass} font-bold text-white shadow-sm ${
            compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[10.5px]'
          }`}
        >
          <span>{badge.emoji}</span>
          {!compact && <span>{badge.name}</span>}
        </span>
      )}
    </span>
  );
};

