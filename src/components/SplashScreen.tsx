import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { playFunkyIntro, unlockAudio } from '../lib/sounds';

export const APP_LOGO_SRC = '/brand/madssapp-logo.png';
const BRAND_NAME = 'MADSSAPP';

export function SplashScreen() {
  useEffect(() => {
    unlockAudio();
    playFunkyIntro(true);
    const retryTimer = window.setTimeout(() => {
      playFunkyIntro();
    }, 260);
    return () => window.clearTimeout(retryTimer);
  }, []);

  return (
    <motion.div
      key="madssapp-splash-classic"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.015 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#050814] text-white select-none"
      role="status"
      aria-label="Opening MADSSAPP"
    >
      {/* Subtle classic ambient vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(29,78,216,0.22) 0%, rgba(13,148,136,0.08) 38%, rgba(5,8,20,1) 72%)',
        }}
      />

      <div className="relative z-10 flex flex-col items-center px-6">
        {/* Clean, sharp MADS monogram entrance */}
        <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-[26px] overflow-hidden shadow-[0_24px_60px_-14px_rgba(14,165,233,0.45)] ring-1 ring-white/15 madss-anim-logo">
          <img
            src={APP_LOGO_SRC}
            alt="MADSSAPP logo"
            width={112}
            height={112}
            className="h-full w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/40 to-transparent madss-anim-sheen"
          />
        </div>

        {/* Classic restrained wordmark */}
        <h1 className="mt-5 font-display text-2xl sm:text-3xl font-extrabold tracking-[0.22em] text-white/95 madss-anim-title">
          {BRAND_NAME}
        </h1>

        {/* Hairline loading bar */}
        <div className="mt-5 w-28 h-[2px] rounded-full bg-white/12 overflow-hidden">
          <div className="h-full w-full origin-left rounded-full bg-gradient-to-r from-sky-300 via-white to-teal-300 madss-anim-progress" />
        </div>
      </div>
    </motion.div>
  );
}
