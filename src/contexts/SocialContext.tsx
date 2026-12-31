import React, { createContext, useContext } from 'react';
import { useFollowSystem, type FollowSystemState } from '../hooks/useFollowSystem';
import { useVoiceCall, type VoiceCallController } from '../hooks/useVoiceCall';

interface SocialContextValue {
  follow: FollowSystemState;
  call: VoiceCallController;
}

const SocialContext = createContext<SocialContextValue | null>(null);

export function SocialProvider({ children }: { children: React.ReactNode }) {
  const follow = useFollowSystem();
  const call = useVoiceCall();
  return (
    <SocialContext.Provider value={{ follow, call }}>
      {children}
    </SocialContext.Provider>
  );
}

export function useSocial(): SocialContextValue {
  const ctx = useContext(SocialContext);
  if (!ctx) {
    throw new Error('useSocial must be used inside SocialProvider');
  }
  return ctx;
}
