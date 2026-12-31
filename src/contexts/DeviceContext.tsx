import React, { createContext, useContext, useEffect, useState } from 'react';

export type DeviceType = 'mobile' | 'tablet' | 'desktop';
export type DeviceOs = 'ios' | 'android' | 'windows' | 'macos' | 'linux' | 'other';
export type DeviceOrientation = 'portrait' | 'landscape';

export interface DeviceInfo {
  deviceType: DeviceType;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  os: DeviceOs;
  orientation: DeviceOrientation;
  isLandscape: boolean;
  isPortrait: boolean;
  isTouch: boolean;
  isCompactHeight: boolean;
  isStandalone: boolean;
  prefersReducedMotion: boolean;
  viewportWidth: number;
  viewportHeight: number;
}

function detectDevice(): DeviceInfo {
  if (typeof window === 'undefined') {
    return {
      deviceType: 'desktop',
      isMobile: false,
      isTablet: false,
      isDesktop: true,
      os: 'other',
      orientation: 'landscape',
      isLandscape: true,
      isPortrait: false,
      isTouch: false,
      isCompactHeight: false,
      isStandalone: false,
      prefersReducedMotion: false,
      viewportWidth: 1280,
      viewportHeight: 800,
    };
  }

  const ua = navigator.userAgent || '';
  const platform = navigator.platform || '';
  const maxTouchPoints = navigator.maxTouchPoints || 0;

  const vw = Math.round(window.visualViewport?.width || window.innerWidth || 1280);
  const vh = Math.round(window.visualViewport?.height || window.innerHeight || 800);

  let os: DeviceOs = 'other';
  const isIpadOs = platform === 'MacIntel' && maxTouchPoints > 1;
  if (/iPhone|iPad|iPod/i.test(ua) || isIpadOs) {
    os = 'ios';
  } else if (/Android/i.test(ua)) {
    os = 'android';
  } else if (/Win/i.test(platform) || /Windows/i.test(ua)) {
    os = 'windows';
  } else if (/Mac/i.test(platform) || /Macintosh|Mac OS X/i.test(ua)) {
    os = 'macos';
  } else if (/Linux/i.test(platform) || /Linux|X11/i.test(ua)) {
    os = 'linux';
  }

  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const isTouch = coarsePointer || maxTouchPoints > 0;
  const orientation: DeviceOrientation = vw >= vh ? 'landscape' : 'portrait';
  const isPortrait = orientation === 'portrait';
  const isLandscape = orientation === 'landscape';

  const uaPhone = /iPhone|iPod|Android.*Mobile|Windows Phone|Mobile Safari/i.test(ua);
  const uaTablet = /iPad|Android(?!.*Mobile)|Tablet/i.test(ua) || isIpadOs;

  let deviceType: DeviceType;
  if (vw < 640 || (uaPhone && vw < 900 && vh < 560)) {
    deviceType = 'mobile';
  } else if (vw < 1024 || (uaTablet && vw < 1280)) {
    deviceType = 'tablet';
  } else {
    deviceType = 'desktop';
  }

  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;

  const prefersReducedMotion =
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  return {
    deviceType,
    isMobile: deviceType === 'mobile',
    isTablet: deviceType === 'tablet',
    isDesktop: deviceType === 'desktop',
    os,
    orientation,
    isLandscape,
    isPortrait,
    isTouch,
    isCompactHeight: vh < 520,
    isStandalone,
    prefersReducedMotion,
    viewportWidth: vw,
    viewportHeight: vh,
  };
}

function syncDocumentAttributes(info: DeviceInfo) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-device', info.deviceType);
  root.setAttribute('data-os', info.os);
  root.setAttribute('data-orientation', info.orientation);
  root.setAttribute('data-touch', info.isTouch ? 'true' : 'false');
  root.setAttribute('data-compact-height', info.isCompactHeight ? 'true' : 'false');
  root.style.setProperty('--app-vh', `${info.viewportHeight * 0.01}px`);
  root.style.setProperty('--app-vw', `${info.viewportWidth * 0.01}px`);
}

const DeviceContext = createContext<DeviceInfo | null>(null);

export function DeviceProvider({ children }: { children: React.ReactNode }) {
  const [info, setInfo] = useState<DeviceInfo>(() => {
    const initial = detectDevice();
    syncDocumentAttributes(initial);
    return initial;
  });

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        const next = detectDevice();
        syncDocumentAttributes(next);
        setInfo((prev) => {
          if (
            prev.deviceType === next.deviceType &&
            prev.os === next.os &&
            prev.orientation === next.orientation &&
            prev.isTouch === next.isTouch &&
            prev.isCompactHeight === next.isCompactHeight &&
            prev.isStandalone === next.isStandalone &&
            prev.prefersReducedMotion === next.prefersReducedMotion &&
            prev.viewportWidth === next.viewportWidth &&
            prev.viewportHeight === next.viewportHeight
          ) {
            return prev;
          }
          return next;
        });
      });
    };

    update();
    window.addEventListener('resize', update, { passive: true });
    window.addEventListener('orientationchange', update, { passive: true });
    window.visualViewport?.addEventListener('resize', update);

    const motionMq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const pointerMq = window.matchMedia?.('(pointer: coarse)');
    motionMq?.addEventListener?.('change', update);
    pointerMq?.addEventListener?.('change', update);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      window.visualViewport?.removeEventListener('resize', update);
      motionMq?.removeEventListener?.('change', update);
      pointerMq?.removeEventListener?.('change', update);
    };
  }, []);

  return <DeviceContext.Provider value={info}>{children}</DeviceContext.Provider>;
}

export function useDevice(): DeviceInfo {
  const ctx = useContext(DeviceContext);
  if (ctx) return ctx;
  return detectDevice();
}
