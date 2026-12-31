import React from 'react';

export const SPARKLAB_LOGO_SRC = '/brand/sparklab-logo.png';

interface SparkLabFooterProps {
  className?: string;
}

export function SparkLabFooter({ className = '' }: SparkLabFooterProps) {
  return (
    <div
      className={`inline-flex items-center justify-center gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400 ${className}`}
    >
      <span>
        Developed by <span className="font-bold tracking-tight text-slate-800 dark:text-slate-100">MADSSLAB</span>
      </span>
      <img
        src={SPARKLAB_LOGO_SRC}
        alt="MADSSLAB logo"
        width={18}
        height={18}
        className="h-[18px] w-[18px] rounded-[5px] object-cover shadow-xs shrink-0"
      />
    </div>
  );
}
