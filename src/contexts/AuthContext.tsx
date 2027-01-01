import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  computeLevelFromXp,
  DEFAULT_SCHOOL_ID,
  DEFAULT_SCHOOL_JOIN_CODE,
  generateClassCode,
  generateId,
  getTodayDateKey,
  getYesterdayDateKey,
  type AccentColorId,
  type AvatarId,
  type BannerId,
  type ChatWallpaperId,
  type ClassCodeDoc,
  type Classroom,
  type SectionColorId,
  type ThemePreference,
  type UserPrivate,
  type UserProfile,
  type UserRole,
} from '../lib/types';
import {
  canJumpLeaderboardUser,
  canModerate,
  hasUnlimitedCoinsUser,
  isDeveloperEmail,
  isSuperAdminEmail,
  SHOP_ITEMS,
  VALID_BADGE_IDS,
  VALID_ENTRY_IDS,
  VALID_FRAME_IDS,
  VALID_MORK_IDS,
} from '../lib/rewards';
import {
  ensureUserKeyPair,
  exportUidSyncedKeyBackup,
  importUidSyncedKeyBackup,
} from '../lib/e2ee';
import { logHistoryEvent } from '../lib/activityHistory';
import { hashEmail } from '../lib/moderation';

interface AuthContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  profile: UserProfile | null;
  privateData: UserPrivate | null;
  classroom: Classroom | null;
  profileLoading: boolean;
  authError: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (params: {
    email: string;
    password: string;
    displayName?: string;
    avatarId?: AvatarId;
    role?: UserRole;
    section?: SectionColorId | string;
  }) => Promise<void>;
  signInWithGoogle: (opts?: {
    loginHint?: string;
    role?: UserRole;
    section?: SectionColorId | string;
  }) => Promise<void>;
  sendResetEmail: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  joinClassWithCode: (rawCode: string) => Promise<void>;
  createClassAsTeacher: (params: {
    name: string;
    grade: string;
    section: string;
    customCode?: string;
  }) => Promise<Classroom>;
  updateProfileAppearance: (params: {
    displayName?: string;
    avatarId?: AvatarId;
    photoUrl?: string;
    bannerId?: BannerId;
    bio?: string;
    statusText?: string;
    statusEmoji?: string;
    accentColor?: AccentColorId;
    pronouns?: string;
    favoriteSubject?: string;
    isPrivate?: boolean;
    theme?: ThemePreference;
    role?: UserRole;
    section?: string;
    equippedMork?: string;
    petSpeciesId?: string;
    petNickname?: string;
    petStage?: number;
    petAccessory?: string;
  }) => Promise<void>;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  hasUnlimitedCoins: boolean;
  canJumpLeaderboard: boolean;
  canBanEmails: boolean;
  canManageAdmins: boolean;
  jumpLeaderboardPosition: (
    targetRank: number,
    rankedEntries: Array<{ uid: string; xp: number; level: number; coins: number; streak: number }>,
    metric: 'xp' | 'level' | 'coins' | 'streak'
  ) => Promise<void>;
  banMember: (targetUid: string, reason: string) => Promise<void>;
  unbanMember: (targetUid: string) => Promise<void>;
  donateCoinsToMember: (targetUid: string, amount: number) => Promise<{ ok: boolean; newBalance?: number; message: string }>;
  setMemberAdmin: (targetUid: string, makeAdmin: boolean) => Promise<void>;
  deleteMemberAccount: (targetUid: string) => Promise<{ ok: boolean; message: string }>;
  purgeNonAdminAccounts: () => Promise<{ ok: boolean; deleted: number; message: string }>;
  banEmailAddress: (email: string, reason: string) => Promise<void>;
  unbanEmailAddress: (emailHash: string) => Promise<void>;
  toggleBlockUser: (targetUid: string) => Promise<boolean>;
  toggleHomeworkComplete: (homeworkId: string) => Promise<boolean>;
  toggleSavedPost: (postId: string) => Promise<boolean>;
  togglePinnedChat: (chatId: string) => Promise<boolean>;
  toggleStarredMessage: (messageId: string) => Promise<boolean>;
  setChatWallpaper: (wallpaper: ChatWallpaperId) => Promise<void>;
  updatePrivacySettings: (patch: {
    hideOnlineStatus?: boolean;
    hideReadReceipts?: boolean;
    hideTypingIndicator?: boolean;
    allowCalls?: 'mutual' | 'nobody';
    allowStoryReplies?: 'everyone' | 'mutual' | 'nobody';
    blurPreviews?: boolean;
    blurOnInactiveTab?: boolean;
    autoDeleteChats?: 'off' | '24h' | '7d';
    hideLevelCoins?: boolean;
    allowVideoComments?: 'everyone' | 'mutual' | 'nobody';
    defaultPostAudience?: 'everyone' | 'mutual' | 'private';
    defaultStoryAudience?: 'everyone' | 'mutual' | 'private';
    defaultTapeAudience?: 'everyone' | 'mutual' | 'private';
    defaultVideoAudience?: 'everyone' | 'mutual' | 'private';
  }) => Promise<void>;
  awardXpAndCoins: (xpDelta: number, coinsDelta: number) => Promise<void>;
  spendCoins: (amount: number) => Promise<boolean>;
  purchaseShopItem: (itemId: string) => Promise<{ ok: boolean; message: string }>;
  equipCosmetic: (slot: 'frame' | 'badge' | 'entry' | 'mork', itemId: string) => Promise<boolean>;
  consumeQuizHint: () => Promise<boolean>;
  e2eeFingerprint: string;
  publishE2eePublicKey: (publicKeyString: string, fingerprint: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [privateData, setPrivateData] = useState<UserPrivate | null>(null);
  const [classroom, setClassroom] = useState<Classroom | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [e2eeFingerprint, setE2eeFingerprint] = useState<string>('');
  const autoJoiningRef = useRef<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setProfile(null);
        setPrivateData(null);
        setClassroom(null);
        setProfileLoading(false);
      }
    });
    return unsub;
  }, []);

  // Subscribe to users/{uid} & userPrivate/{uid} when signed in
  const uid = firebaseUser?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid) return;
    setProfileLoading(true);
    setAuthError(null);

    const userRef = doc(db, 'users', uid);
    const privRef = doc(db, 'userPrivate', uid);

    const unsubUser = onSnapshot(
      userRef,
      (snap) => {
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        } else {
          setProfile(null);
        }
        setProfileLoading(false);
      },
      (err) => {
        const info = handleFirestoreError(err, OperationType.GET, `users/${uid}`);
        setAuthError(info.error);
        setProfileLoading(false);
      }
    );

    const unsubPriv = onSnapshot(
      privRef,
      (snap) => {
        if (snap.exists()) {
          setPrivateData(snap.data() as UserPrivate);
        } else {
          setPrivateData(null);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, `userPrivate/${uid}`);
      }
    );

    return () => {
      unsubUser();
      unsubPriv();
    };
  }, [authReady, uid]);

  // Fetch classroom metadata whenever classId changes
  const classId = profile?.classId || '';
  useEffect(() => {
    if (!authReady || !uid || !classId) {
      setClassroom(null);
      return;
    }
    let active = true;
    const ref = doc(db, 'classes', classId);
    getDoc(ref)
      .then((snap) => {
        if (!active) return;
        setClassroom(snap.exists() ? (snap.data() as Classroom) : null);
      })
      .catch((err) => {
        handleFirestoreError(err, OperationType.GET, `classes/${classId}`);
      });
    return () => {
      active = false;
    };
  }, [authReady, uid, classId]);

  // Live online presence heartbeat on classes/{classId}/members/{uid}
  const hideOnline = Boolean(profile?.hideOnlineStatus);
  useEffect(() => {
    if (!authReady || !uid || !classId) return;
    const memberRef = doc(db, 'classes', classId, 'members', uid);
    let disposed = false;

    // Ensure the official Verified Gmail accounts display their Verified checkmark badge
    if (isDeveloperEmail(firebaseUser?.email) && profile?.isDeveloper !== true) {
      updateDoc(doc(db, 'users', uid), { isDeveloper: true, updatedAt: serverTimestamp() }).catch(() => {});
      updateDoc(memberRef, { isDeveloper: true }).catch(() => {});
    }
    // Sync super-admin status strictly for owner email (madssofficial69@gmail.com)
    const effectiveEmail = (firebaseUser?.email || privateData?.email || '').trim().toLowerCase();
    if (isSuperAdminEmail(effectiveEmail) && profile?.isAdmin !== true) {
      updateDoc(doc(db, 'users', uid), { isAdmin: true, updatedAt: serverTimestamp() }).catch(() => {});
      updateDoc(memberRef, { isAdmin: true }).catch(() => {});
    }

    const writePresence = (isOnline: boolean) => {
      if (disposed) return;
      updateDoc(memberRef, {
        isOnline: hideOnline ? false : isOnline,
        hideOnlineStatus: hideOnline,
        lastSeenMs: Date.now(),
      }).catch(() => {
        // Ignore transient offline/unmounted presence write errors
      });
    };

    if (hideOnline) {
      writePresence(false);
    } else if (document.visibilityState === 'visible') {
      writePresence(true);
    }

    const interval = window.setInterval(() => {
      if (!hideOnline && document.visibilityState === 'visible') {
        writePresence(true);
      }
    }, 45_000);

    const handleVisibility = () => {
      writePresence(document.visibilityState === 'visible');
    };
    const handleUnload = () => {
      writePresence(false);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('beforeunload', handleUnload);

    return () => {
      disposed = true;
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [authReady, uid, classId, hideOnline, firebaseUser?.email, profile?.isAdmin, profile?.isDeveloper]);

  // Public developer badges are intentionally disabled for stealth admin access.

  // Auto-sync ECDH P-256 keypair across browsers/devices & publish public key
  const existingPub = profile?.e2eePublicKey ?? '';
  const cloudKeyBackup = privateData?.e2eeKeyBackup ?? '';
  const hasPrivateDoc = Boolean(privateData);
  useEffect(() => {
    if (!authReady || !uid || !classId || !hasPrivateDoc) return;
    let active = true;
    (async () => {
      if (cloudKeyBackup) {
        const restored = await importUidSyncedKeyBackup(uid, cloudKeyBackup);
        if (!active) return;
        if (restored) {
          setE2eeFingerprint(restored.fingerprint);
          if (existingPub !== restored.publicKeyString) {
            const batch = writeBatch(db);
            batch.update(doc(db, 'users', uid), {
              e2eePublicKey: restored.publicKeyString,
              updatedAt: serverTimestamp(),
            });
            batch.update(doc(db, 'classes', classId, 'members', uid), {
              e2eePublicKey: restored.publicKeyString,
            });
            batch.commit().catch(() => {});
          }
          return;
        }
      }
      const info = await ensureUserKeyPair(uid);
      if (!active || !info) return;
      setE2eeFingerprint(info.fingerprint);
      if (!cloudKeyBackup) {
        const syncedBackup = await exportUidSyncedKeyBackup(uid);
        if (syncedBackup && active) {
          setDoc(
            doc(db, 'userPrivate', uid),
            { e2eeKeyBackup: syncedBackup, updatedAt: serverTimestamp() },
            { merge: true }
          ).catch(() => {});
        }
      }
      if (existingPub !== info.publicKeyString) {
        const batch = writeBatch(db);
        batch.update(doc(db, 'users', uid), {
          e2eePublicKey: info.publicKeyString,
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'classes', classId, 'members', uid), {
          e2eePublicKey: info.publicKeyString,
        });
        batch.commit().catch(() => {
          // Non-fatal if rules aren't deployed yet
        });
      }
    })().catch(() => {
      // Ignore Web Crypto failure gracefully
    });
    return () => {
      active = false;
    };
  }, [authReady, uid, classId, hasPrivateDoc, existingPub, cloudKeyBackup]);

  const publishE2eePublicKey = useCallback(
    async (publicKeyString: string, fingerprint: string) => {
      if (!auth.currentUser) return;
      const currentUid = auth.currentUser.uid;
      setE2eeFingerprint(fingerprint);
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', currentUid), {
        e2eePublicKey: publicKeyString,
        updatedAt: serverTimestamp(),
      });
      const syncedBackup = await exportUidSyncedKeyBackup(currentUid).catch(() => null);
      if (syncedBackup) {
        batch.set(
          doc(db, 'userPrivate', currentUid),
          { e2eeKeyBackup: syncedBackup, updatedAt: serverTimestamp() },
          { merge: true }
        );
      }
      if (profile?.classId) {
        batch.update(doc(db, 'classes', profile.classId, 'members', currentUid), {
          e2eePublicKey: publicKeyString,
        });
      }
      await batch.commit();
    },
    [profile?.classId]
  );

  // Automatically attach any existing account with no classId to the shared school workspace
  useEffect(() => {
    if (!authReady || !uid || !profile || profile.classId) return;
    if (autoJoiningRef.current === uid) return;
    autoJoiningRef.current = uid;

    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.set(doc(db, 'classes', DEFAULT_SCHOOL_ID, 'members', uid), {
      uid,
      displayName: profile.displayName,
      avatarId: profile.avatarId,
      role: profile.role === 'teacher' || profile.role === 'leader' ? profile.role : 'student',
      section: profile.section || 'Blue',
      joinCode: DEFAULT_SCHOOL_JOIN_CODE,
      joinedAt: now,
    });

    batch.update(doc(db, 'users', uid), {
      classId: DEFAULT_SCHOOL_ID,
      grade: profile.grade || 'School',
      section: profile.section || 'Blue',
      updatedAt: now,
    });

    batch.commit().catch((err) => {
      autoJoiningRef.current = null;
      const info = handleFirestoreError(
        err,
        OperationType.WRITE,
        `classes/${DEFAULT_SCHOOL_ID}/members/${uid}`
      );
      setAuthError(info.error);
    });
  }, [authReady, uid, profile]);

  const checkIfEmailBanned = useCallback(async (email: string | null | undefined) => {
    const clean = (email ?? '').trim().toLowerCase();
    if (!clean) return false;
    try {
      const h = await hashEmail(clean);
      if (!h) return false;
      const snap = await getDoc(doc(db, 'bannedEmails', h));
      return snap.exists();
    } catch {
      return false;
    }
  }, []);

  const ensureUserProfileDocs = useCallback(
    async (
      user: User,
      opts?: { role?: UserRole; section?: SectionColorId | string }
    ) => {
      const targetUid = user.uid;
      const userRef = doc(db, 'users', targetUid);
      const privRef = doc(db, 'userPrivate', targetUid);

      let hasUser = false;
      let hasPriv = false;
      try {
        const [userSnap, privSnap] = await Promise.all([getDoc(userRef), getDoc(privRef)]);
        hasUser = userSnap.exists();
        hasPriv = privSnap.exists();
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${targetUid}`);
      }

      if (hasUser && hasPriv) return;

      const rawName = (user.displayName || user.email?.split('@')[0] || 'MADSS Member').trim();
      const safeName = rawName.slice(0, 40) || 'MADSS Member';
      const chosenRole: UserRole =
        opts?.role === 'teacher' || opts?.role === 'leader' ? opts.role : 'student';
      const chosenSection = (opts?.section ?? 'Blue').trim().slice(0, 10) || 'Blue';

      const batch = writeBatch(db);
      const now = serverTimestamp();

      if (!hasUser) {
        batch.set(doc(db, 'classes', DEFAULT_SCHOOL_ID, 'members', targetUid), {
          uid: targetUid,
          displayName: safeName,
          avatarId: 'indigo-owl' as AvatarId,
          role: chosenRole,
          section: chosenSection,
          equippedMork: 'neko',
          joinCode: DEFAULT_SCHOOL_JOIN_CODE,
          joinedAt: now,
        });

        batch.set(userRef, {
          uid: targetUid,
          displayName: safeName,
          avatarId: 'indigo-owl' as AvatarId,
          role: chosenRole,
          classId: DEFAULT_SCHOOL_ID,
          grade: 'School',
          section: chosenSection,
          equippedMork: 'neko',
          xp: 0,
          level: 1,
          coins: 0,
          streak: 0,
          lastStreakDate: '',
          theme: 'system',
          createdAt: now,
          updatedAt: now,
        });
      }

      if (!hasPriv) {
        batch.set(privRef, {
          uid: targetUid,
          email: (user.email ?? '').trim().toLowerCase().slice(0, 160),
          blockedUserIds: [],
          completedHomeworkIds: [],
          createdAt: now,
          updatedAt: now,
        });
      }

      try {
        await batch.commit();
        if (!hasUser) {
          try {
            window.localStorage.setItem(`madss_needs_setup_${targetUid}`, '1');
          } catch {
            // ignore
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${targetUid}`, true);
      }
    },
    []
  );

  const signIn = useCallback(
    async (emailInput: string, password: string) => {
      const email = emailInput.trim().toLowerCase();
      if (!email || !email.includes('@') || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error('Please enter a valid email address.');
      }
      if (!password) {
        throw new Error('Please enter your password.');
      }
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const isBannedEmail = await checkIfEmailBanned(cred.user.email || email);
      if (isBannedEmail) {
        await signOut(auth);
        throw new Error('This account has been permanently blocked from MADSSAPP.');
      }
      await ensureUserProfileDocs(cred.user);
    },
    [checkIfEmailBanned, ensureUserProfileDocs]
  );

  const signUp = useCallback(
    async ({
      email: emailInput,
      password,
      displayName,
      avatarId,
      role,
      section,
    }: {
      email: string;
      password: string;
      displayName?: string;
      avatarId?: AvatarId;
      role?: UserRole;
      section?: SectionColorId | string;
    }) => {
      const email = emailInput.trim().toLowerCase();
      if (!email || !email.includes('@') || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error('Please enter a valid email address.');
      }
      if (password.length < 6) {
        throw new Error('Password must be at least 6 characters.');
      }
      const defaultName = email.split('@')[0] || 'Member';
      const cleanedName = (displayName ?? defaultName).trim().slice(0, 40) || defaultName;
      const chosenAvatar: AvatarId = avatarId ?? 'indigo-owl';
      const chosenRole: UserRole =
        role === 'teacher' || role === 'leader' ? role : 'student';
      const chosenSection = (section ?? 'Blue').trim().slice(0, 10) || 'Blue';

      const cred = await createUserWithEmailAndPassword(auth, email, password);
      const isBannedEmail = await checkIfEmailBanned(cred.user.email || email);
      if (isBannedEmail) {
        await signOut(auth);
        throw new Error('This account has been permanently blocked from MADSSAPP.');
      }
      updateProfile(cred.user, { displayName: cleanedName }).catch(() => {});

      const newUid = cred.user.uid;
      try {
        window.localStorage.setItem(`madss_needs_setup_${newUid}`, '1');
      } catch {
        // ignore storage errors
      }
      const batch = writeBatch(db);
      const now = serverTimestamp();

      batch.set(doc(db, 'classes', DEFAULT_SCHOOL_ID, 'members', newUid), {
        uid: newUid,
        displayName: cleanedName,
        avatarId: chosenAvatar,
        role: chosenRole,
        section: chosenSection,
        equippedMork: 'neko',
        joinCode: DEFAULT_SCHOOL_JOIN_CODE,
        joinedAt: now,
      });

      batch.set(doc(db, 'users', newUid), {
        uid: newUid,
        displayName: cleanedName,
        avatarId: chosenAvatar,
        role: chosenRole,
        classId: DEFAULT_SCHOOL_ID,
        grade: 'School',
        section: chosenSection,
        equippedMork: 'neko',
        xp: 0,
        level: 1,
        coins: 0,
        streak: 0,
        lastStreakDate: '',
        theme: 'system',
        createdAt: now,
        updatedAt: now,
      });

      batch.set(doc(db, 'userPrivate', newUid), {
        uid: newUid,
        email: email.slice(0, 160),
        blockedUserIds: [],
        completedHomeworkIds: [],
        createdAt: now,
        updatedAt: now,
      });

      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${newUid}`, true);
      }
    },
    [checkIfEmailBanned]
  );

  const signInWithGoogle = useCallback(
    async (opts?: {
      loginHint?: string;
      role?: UserRole;
      section?: SectionColorId | string;
    }) => {
      const provider = new GoogleAuthProvider();
      const customParams: Record<string, string> = { prompt: 'select_account' };
      const cleanHint = (opts?.loginHint ?? '').trim().toLowerCase();
      if (cleanHint && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanHint)) {
        customParams.login_hint = cleanHint;
      }
      provider.setCustomParameters(customParams);
      const cred = await signInWithPopup(auth, provider);
      const gUser = cred.user;
      const isBannedEmail = await checkIfEmailBanned(gUser.email);
      if (isBannedEmail) {
        await signOut(auth);
        throw new Error('This Gmail account has been permanently blocked from MADSSAPP.');
      }
      await ensureUserProfileDocs(gUser, {
        role: opts?.role,
        section: opts?.section,
      });
    },
    [checkIfEmailBanned, ensureUserProfileDocs]
  );

  const sendResetEmail = useCallback(async (emailInput: string) => {
    const email = emailInput.trim().toLowerCase();
    if (!email || !email.includes('@') || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('Please enter a valid email address to reset your password.');
    }
    await sendPasswordResetEmail(auth, email);
  }, []);

  const logout = useCallback(async () => {
    if (auth.currentUser && profile?.classId) {
      try {
        await updateDoc(doc(db, 'classes', profile.classId, 'members', auth.currentUser.uid), {
          isOnline: false,
          lastSeenMs: Date.now(),
        });
      } catch {
        // Continue signing out even if presence write fails
      }
    }
    await signOut(auth);
  }, [profile?.classId]);

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) return;
    const currentUid = auth.currentUser.uid;
    try {
      const snap = await getDoc(doc(db, 'users', currentUid));
      if (snap.exists()) {
        setProfile(snap.data() as UserProfile);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${currentUid}`, true);
    }
  }, []);

  const joinClassWithCode = useCallback(
    async (rawCode: string) => {
      if (!auth.currentUser || !profile) {
        throw new Error('Please sign in first.');
      }
      const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (code.length < 4 || code.length > 12) {
        throw new Error('Class code must be 4 to 12 letters/numbers.');
      }

      const codeRef = doc(db, 'classCodes', code);
      let codeData: ClassCodeDoc | null = null;
      try {
        const snap = await getDoc(codeRef);
        if (snap.exists()) {
          codeData = snap.data() as ClassCodeDoc;
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `classCodes/${code}`, true);
      }

      if (!codeData || !codeData.active) {
        throw new Error('That class code was not found or is inactive. Ask your teacher for the active code.');
      }

      const currentUid = auth.currentUser.uid;
      const batch = writeBatch(db);
      const now = serverTimestamp();

      batch.set(doc(db, 'classes', codeData.classId, 'members', currentUid), {
        uid: currentUid,
        displayName: profile.displayName,
        avatarId: profile.avatarId,
        role: profile.role === 'teacher' || profile.role === 'leader' ? profile.role : 'student',
        section: codeData.section,
        joinCode: codeData.code,
        joinedAt: now,
      });

      batch.update(doc(db, 'users', currentUid), {
        classId: codeData.classId,
        grade: codeData.grade,
        section: codeData.section,
        updatedAt: now,
      });

      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `classes/${codeData.classId}/members/${currentUid}`, true);
      }
    },
    [profile]
  );

  const createClassAsTeacher = useCallback(
    async ({
      name,
      grade,
      section,
      customCode,
    }: {
      name: string;
      grade: string;
      section: string;
      customCode?: string;
    }): Promise<Classroom> => {
      if (!auth.currentUser || !profile) throw new Error('Please sign in first.');
      if (profile.role !== 'teacher') {
        throw new Error('Only accounts promoted to teacher in the MADSSLAB admin panel can create classes.');
      }
      const cleanedName = name.trim().slice(0, 60);
      const cleanedGrade = grade.trim().slice(0, 20);
      const cleanedSection = section.trim().toUpperCase().slice(0, 10);
      if (!cleanedName || !cleanedGrade || !cleanedSection) {
        throw new Error('Please enter class name, grade, and section.');
      }

      const joinCode = (customCode?.trim().toUpperCase().replace(/[^A-Z0-9]/g, '') || generateClassCode()).slice(0, 12);
      if (joinCode.length < 4) {
        throw new Error('Join code must be at least 4 alphanumeric characters.');
      }

      const newClassId = generateId('cls');
      const teacherUid = auth.currentUser.uid;
      const now = serverTimestamp();

      const batch = writeBatch(db);
      batch.set(doc(db, 'classes', newClassId), {
        classId: newClassId,
        name: cleanedName,
        grade: cleanedGrade,
        section: cleanedSection,
        joinCode,
        teacherId: teacherUid,
        createdAt: now,
      });

      batch.set(doc(db, 'classCodes', joinCode), {
        code: joinCode,
        classId: newClassId,
        className: cleanedName,
        grade: cleanedGrade,
        section: cleanedSection,
        createdBy: teacherUid,
        active: true,
        createdAt: now,
      });

      batch.set(doc(db, 'classes', newClassId, 'members', teacherUid), {
        uid: teacherUid,
        displayName: profile.displayName,
        avatarId: profile.avatarId,
        role: 'teacher',
        joinCode,
        joinedAt: now,
      });

      batch.update(doc(db, 'users', teacherUid), {
        classId: newClassId,
        grade: cleanedGrade,
        section: cleanedSection,
        updatedAt: now,
      });

      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `classes/${newClassId}`, true);
      }

      // Create the default teacher-only announcement channel after membership is committed
      const channelId = 'class-announcements';
      try {
        await setDoc(doc(db, 'classes', newClassId, 'chats', channelId), {
          id: channelId,
          classId: newClassId,
          type: 'announcement',
          title: `${cleanedName} Noticeboard`,
          description: 'Official teacher updates and class announcements. Only teachers can post here.',
          createdBy: teacherUid,
          participantIds: [teacherUid],
          dmKey: '',
          lastMessageText: 'Channel created. Teachers can post announcements here.',
          lastMessageSenderId: teacherUid,
          lastMessageAt: serverTimestamp(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `classes/${newClassId}/chats/${channelId}`);
      }

      return {
        classId: newClassId,
        name: cleanedName,
        grade: cleanedGrade,
        section: cleanedSection,
        joinCode,
        teacherId: teacherUid,
      };
    },
    [profile]
  );

  const updateProfileAppearance = useCallback(
    async ({
      displayName,
      avatarId,
      photoUrl,
      bannerId,
      bio,
      statusText,
      statusEmoji,
      accentColor,
      pronouns,
      favoriteSubject,
      isPrivate,
      theme,
      role,
      section,
      equippedMork,
      petSpeciesId,
      petNickname,
      petStage,
      petAccessory,
    }: {
      displayName?: string;
      avatarId?: AvatarId;
      photoUrl?: string;
      bannerId?: BannerId;
      bio?: string;
      statusText?: string;
      statusEmoji?: string;
      accentColor?: AccentColorId;
      pronouns?: string;
      favoriteSubject?: string;
      isPrivate?: boolean;
      theme?: ThemePreference;
      role?: UserRole;
      section?: string;
      equippedMork?: string;
      petSpeciesId?: string;
      petNickname?: string;
      petStage?: number;
      petAccessory?: string;
    }) => {
      if (!auth.currentUser || !profile) return;
      const currentUid = auth.currentUser.uid;
      const nextName = (displayName ?? profile.displayName).trim().slice(0, 40) || profile.displayName;
      const nextAvatar = avatarId ?? profile.avatarId;
      const nextTheme = theme ?? profile.theme;

      const userUpdates: Record<string, unknown> = {
        displayName: nextName,
        avatarId: nextAvatar,
        theme: nextTheme,
        updatedAt: serverTimestamp(),
      };
      const memberUpdates: Record<string, unknown> = {
        displayName: nextName,
        avatarId: nextAvatar,
      };

      if (role !== undefined && (role === 'student' || role === 'leader' || role === 'teacher')) {
        userUpdates.role = role;
        memberUpdates.role = role;
      }
      if (section !== undefined && section.trim()) {
        const cleanSec = section.trim().slice(0, 10);
        userUpdates.section = cleanSec;
        memberUpdates.section = cleanSec;
      }
      if (equippedMork !== undefined && equippedMork.trim()) {
        const normMork = equippedMork.trim().replace(/^mork-/, '').slice(0, 40);
        userUpdates.equippedMork = normMork;
        memberUpdates.equippedMork = normMork;
      }
      if (photoUrl !== undefined) {
        const clean = photoUrl.trim().slice(0, 180000);
        userUpdates.photoUrl = clean;
        memberUpdates.photoUrl = clean;
      }
      if (bannerId !== undefined && bannerId.trim()) {
        userUpdates.bannerId = bannerId.trim().slice(0, 40);
        memberUpdates.bannerId = bannerId.trim().slice(0, 40);
      }
      if (bio !== undefined) {
        const clean = bio.trim().slice(0, 160);
        userUpdates.bio = clean;
        memberUpdates.bio = clean;
      }
      if (statusText !== undefined) {
        const clean = statusText.trim().slice(0, 60);
        userUpdates.statusText = clean;
        memberUpdates.statusText = clean;
      }
      if (statusEmoji !== undefined) {
        const clean = Array.from(statusEmoji.trim()).slice(0, 8).join('');
        userUpdates.statusEmoji = clean;
        memberUpdates.statusEmoji = clean;
      }
      if (accentColor !== undefined && accentColor.trim()) {
        userUpdates.accentColor = accentColor.trim();
        memberUpdates.accentColor = accentColor.trim();
      }
      if (pronouns !== undefined) {
        const clean = pronouns.trim().slice(0, 20);
        userUpdates.pronouns = clean;
        memberUpdates.pronouns = clean;
      }
      if (favoriteSubject !== undefined) {
        const clean = favoriteSubject.trim().slice(0, 30);
        userUpdates.favoriteSubject = clean;
        memberUpdates.favoriteSubject = clean;
      }
      if (isPrivate !== undefined) {
        userUpdates.isPrivate = Boolean(isPrivate);
        memberUpdates.isPrivate = Boolean(isPrivate);
      }
      if (petSpeciesId !== undefined) {
        const clean = petSpeciesId.trim().slice(0, 24);
        userUpdates.petSpeciesId = clean;
        memberUpdates.petSpeciesId = clean;
      }
      if (petNickname !== undefined) {
        const clean = petNickname.trim().slice(0, 24);
        userUpdates.petNickname = clean;
        memberUpdates.petNickname = clean;
      }
      if (petStage !== undefined) {
        const cleanStage = Math.max(1, Math.min(4, Math.round(petStage)));
        userUpdates.petStage = cleanStage;
        memberUpdates.petStage = cleanStage;
      }
      if (petAccessory !== undefined) {
        const clean = petAccessory.trim().slice(0, 24);
        userUpdates.petAccessory = clean;
        memberUpdates.petAccessory = clean;
      }

      const batch = writeBatch(db);
      batch.update(doc(db, 'users', currentUid), userUpdates);

      if (profile.classId) {
        batch.update(doc(db, 'classes', profile.classId, 'members', currentUid), memberUpdates);
      }

      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${currentUid}`, true);
      }
    },
    [profile]
  );

  const currentEmail = (firebaseUser?.email || privateData?.email || '').trim().toLowerCase();
  const isSuperAdmin = isSuperAdminEmail(currentEmail);
  const isAdmin = isSuperAdmin || Boolean(profile?.isAdmin);
  const hasUnlimitedCoins =
    isAdmin ||
    hasUnlimitedCoinsUser({ isAdmin: profile?.isAdmin, email: currentEmail }, currentEmail);
  const canJumpLeaderboard =
    hasUnlimitedCoins ||
    canJumpLeaderboardUser({ isAdmin: profile?.isAdmin, email: currentEmail }, currentEmail);
  const canBanEmails = isSuperAdmin;
  const canManageAdmins = isSuperAdmin;

  const jumpLeaderboardPosition = useCallback(
    async (
      targetRank: number,
      rankedEntries: Array<{ uid: string; xp: number; level: number; coins: number; streak: number }>,
      metric: 'xp' | 'level' | 'coins' | 'streak'
    ) => {
      if (!auth.currentUser || !profile || !canJumpLeaderboard) {
        throw new Error('Leaderboard jumping is restricted to authorized accounts.');
      }
      const myUid = auth.currentUser.uid;
      const others = rankedEntries
        .filter((e) => e.uid !== myUid)
        .sort((a, b) => Number(b[metric] || 0) - Number(a[metric] || 0));

      const clampedSlot = Math.max(0, Math.min(others.length, Math.round(targetRank) - 1));
      const above = clampedSlot > 0 ? others[clampedSlot - 1] : null;
      const below = clampedSlot < others.length ? others[clampedSlot] : null;

      const pickBetween = (hi: number | null, lo: number | null, stepTop: number): number => {
        if (hi === null && lo === null) return stepTop;
        if (hi === null && lo !== null) return Math.max(0, Math.round(lo + stepTop));
        if (hi !== null && lo === null) return Math.max(0, Math.round(hi > 1 ? Math.max(0, hi - Math.max(1, Math.round(stepTop / 2))) : 0));
        if (hi !== null && lo !== null) {
          if (hi - lo > 1) return Math.floor((hi + lo) / 2);
          return hi;
        }
        return 0;
      };

      const userUpdates: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (metric === 'xp') {
        const nextXp = Math.min(
          10_000_000,
          pickBetween(above ? above.xp : null, below ? below.xp : null, 150)
        );
        userUpdates.xp = nextXp;
        userUpdates.level = Math.min(500, Math.max(1, computeLevelFromXp(nextXp)));
      } else if (metric === 'level') {
        const nextLevel = Math.min(
          500,
          Math.max(1, pickBetween(above ? above.level : null, below ? below.level : null, 2))
        );
        const hiXp = above ? above.xp : null;
        const loXp = below ? below.xp : null;
        const approxXp = Math.max(0, (nextLevel - 1) * 100 + 25);
        userUpdates.level = nextLevel;
        userUpdates.xp = hiXp !== null && loXp !== null && hiXp - loXp > 1
          ? Math.floor((hiXp + loXp) / 2)
          : approxXp;
      } else if (metric === 'streak') {
        const nextStreak = Math.min(
          3650,
          pickBetween(above ? above.streak : null, below ? below.streak : null, 3)
        );
        userUpdates.streak = nextStreak;
      } else if (metric === 'coins') {
        const nextCoins = Math.min(
          999999999,
          pickBetween(above ? above.coins : null, below ? below.coins : null, 500)
        );
        userUpdates.coins = nextCoins;
      }

      await updateDoc(doc(db, 'users', myUid), userUpdates);
    },
    [profile, canJumpLeaderboard]
  );

  const banMember = useCallback(
    async (targetUid: string, reason: string) => {
      if (!auth.currentUser || !profile || !isAdmin) {
        throw new Error('Only authorized admins can ban members.');
      }
      if (!targetUid || targetUid === auth.currentUser.uid) {
        throw new Error('You cannot ban your own account.');
      }
      const cleanReason = (reason.trim() || 'Inappropriate behavior in MADSSAPP.').slice(0, 200);
      const bannedAtMs = Date.now();
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', targetUid), {
        banned: true,
        banReason: cleanReason,
        bannedBy: profile.displayName.slice(0, 40),
        bannedAtMs,
        updatedAt: serverTimestamp(),
      });
      if (profile.classId) {
        batch.update(doc(db, 'classes', profile.classId, 'members', targetUid), {
          banned: true,
          banReason: cleanReason,
          bannedBy: profile.displayName.slice(0, 40),
          bannedAtMs,
        });
      }
      await batch.commit();
    },
    [profile, isAdmin]
  );

  const unbanMember = useCallback(
    async (targetUid: string) => {
      if (!auth.currentUser || !profile || !isAdmin) {
        throw new Error('Only authorized admins can unban members.');
      }
      if (!targetUid) return;
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', targetUid), {
        banned: false,
        banReason: '',
        bannedBy: '',
        bannedAtMs: 0,
        updatedAt: serverTimestamp(),
      });
      if (profile.classId) {
        batch.update(doc(db, 'classes', profile.classId, 'members', targetUid), {
          banned: false,
          banReason: '',
          bannedBy: '',
          bannedAtMs: 0,
        });
      }
      await batch.commit();
    },
    [profile, isAdmin]
  );

  const donateCoinsToMember = useCallback(
    async (targetUid: string, amount: number): Promise<{ ok: boolean; newBalance?: number; message: string }> => {
      if (!auth.currentUser || !profile || !isAdmin) {
        return { ok: false, message: 'Only admins can donate coins.' };
      }
      const safeAmt = Math.round(Number(amount) || 0);
      if (!targetUid || safeAmt <= 0 || safeAmt > 10_000_000) {
        return { ok: false, message: 'Enter a valid coin amount between 1 and 10,000,000.' };
      }
      try {
        const userRef = doc(db, 'users', targetUid);
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          return { ok: false, message: 'Member account not found in directory.' };
        }
        const data = snap.data() ?? {};
        const current = Math.max(0, Math.round(Number(data.coins) || 0));
        const nextCoins = Math.min(999999999, current + safeAmt);
        await updateDoc(userRef, {
          coins: nextCoins,
          updatedAt: serverTimestamp(),
        });
        logHistoryEvent({
          category: 'shop',
          title: `Gifted ${safeAmt.toLocaleString()} coins`,
          subtitle: `To ${data.displayName || targetUid}`,
          meta: 'admin-gift',
        });
        return {
          ok: true,
          newBalance: nextCoins,
          message: `Sent ${safeAmt.toLocaleString()} coins to ${String(data.displayName || 'member')}! Balance: ${current.toLocaleString()} → ${nextCoins.toLocaleString()}.`,
        };
      } catch (err) {
        const raw = err instanceof Error ? err.message : String(err);
        handleFirestoreError(err, OperationType.UPDATE, `users/${targetUid}`, true);
        if (/permission/i.test(raw)) {
          return { ok: false, message: 'Permission denied — please try again after signing in with an admin Gmail account.' };
        }
        return { ok: false, message: raw || 'Could not donate coins.' };
      }
    },
    [profile, isAdmin]
  );

  const setMemberAdmin = useCallback(
    async (targetUid: string, makeAdmin: boolean) => {
      if (!auth.currentUser || !profile || !isSuperAdmin) {
        throw new Error('Only super-admins can grant or revoke admin access.');
      }
      if (!targetUid || targetUid === auth.currentUser.uid) {
        throw new Error('You cannot change your own admin role.');
      }
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', targetUid), {
        isAdmin: makeAdmin,
        updatedAt: serverTimestamp(),
      });
      if (profile.classId) {
        batch.update(doc(db, 'classes', profile.classId, 'members', targetUid), {
          isAdmin: makeAdmin,
        });
      }
      await batch.commit();
    },
    [profile, isSuperAdmin]
  );

  const banEmailAddress = useCallback(
    async (email: string, reason: string) => {
      if (!auth.currentUser || !profile || !isSuperAdmin) {
        throw new Error('Only madssofficial69@gmail.com can ban email addresses.');
      }
      const normalized = email.trim().toLowerCase();
      if (!normalized || !normalized.includes('@')) {
        throw new Error('Enter a valid email address.');
      }
      const h = await hashEmail(normalized);
      if (!h) throw new Error('Could not hash email address.');
      await setDoc(doc(db, 'bannedEmails', h), {
        reason: (reason.trim() || 'Banned by MADSSAPP Owner.').slice(0, 200),
        bannedBy: profile.displayName.slice(0, 40),
        createdAt: serverTimestamp(),
      });
    },
    [profile, isSuperAdmin]
  );

  const unbanEmailAddress = useCallback(
    async (emailHash: string) => {
      if (!auth.currentUser || !profile || !isSuperAdmin) {
        throw new Error('Only madssofficial69@gmail.com can remove banned emails.');
      }
      if (!emailHash) return;
      await deleteDoc(doc(db, 'bannedEmails', emailHash));
    },
    [profile, isSuperAdmin]
  );

  const deleteMemberAccount = useCallback(
    async (targetUid: string): Promise<{ ok: boolean; message: string }> => {
      if (!auth.currentUser || !profile || !isAdmin) {
        return { ok: false, message: 'Only admins can remove accounts.' };
      }
      if (!targetUid || targetUid === auth.currentUser.uid) {
        return { ok: false, message: 'You cannot delete your own active admin account.' };
      }
      try {
        const targetUserSnap = await getDoc(doc(db, 'users', targetUid));
        if (targetUserSnap.exists() && targetUserSnap.data()?.isAdmin === true) {
          return { ok: false, message: 'Protected admin accounts cannot be deleted.' };
        }
        const targetClassId =
          (targetUserSnap.exists() ? String(targetUserSnap.data()?.classId || '') : '') ||
          profile.classId ||
          DEFAULT_SCHOOL_ID;
        const batch = writeBatch(db);
        if (targetClassId) {
          batch.delete(doc(db, 'classes', targetClassId, 'members', targetUid));
        }
        batch.delete(doc(db, 'users', targetUid));
        batch.delete(doc(db, 'userPrivate', targetUid));
        await batch.commit();
        return { ok: true, message: 'Account removed from MEHTAMEDIA directory.' };
      } catch (err) {
        const info = handleFirestoreError(err, OperationType.DELETE, `users/${targetUid}`, true);
        return { ok: false, message: info.error || 'Could not remove account.' };
      }
    },
    [profile, isAdmin]
  );

  const purgeNonAdminAccounts = useCallback(async (): Promise<{
    ok: boolean;
    deleted: number;
    message: string;
  }> => {
    if (!auth.currentUser || !profile || !isSuperAdmin) {
      return { ok: false, deleted: 0, message: 'Only the Owner can purge member accounts.' };
    }
    try {
      const classIds = Array.from(new Set([profile.classId || DEFAULT_SCHOOL_ID, DEFAULT_SCHOOL_ID].filter(Boolean)));
      const adminUids = new Set<string>([auth.currentUser.uid]);
      const candidateMap = new Map<string, string>();

      for (const cid of classIds) {
        const [membersSnap, usersSnap] = await Promise.all([
          getDocs(collection(db, 'classes', cid, 'members')),
          getDocs(query(collection(db, 'users'), where('classId', '==', cid))).catch(() => null),
        ]);
        membersSnap.docs.forEach((d) => {
          if (d.data().isAdmin === true) adminUids.add(d.id);
          else if (!candidateMap.has(d.id)) candidateMap.set(d.id, cid);
        });
        usersSnap?.docs.forEach((d) => {
          if (d.data().isAdmin === true) adminUids.add(d.id);
          else if (!candidateMap.has(d.id)) candidateMap.set(d.id, cid);
        });
      }

      const targets = Array.from(candidateMap.entries()).filter(([id]) => !adminUids.has(id));
      if (targets.length === 0) {
        return { ok: true, deleted: 0, message: 'No non-admin accounts found to remove.' };
      }

      let deletedCount = 0;
      // Delete per account in small concurrent chunks so one edge-case doc never aborts the rest
      for (let i = 0; i < targets.length; i += 10) {
        const chunk = targets.slice(i, i + 10);
        const results = await Promise.allSettled(
          chunk.map(async ([targetUid, targetClassId]) => {
            const batch = writeBatch(db);
            batch.delete(doc(db, 'classes', targetClassId, 'members', targetUid));
            batch.delete(doc(db, 'users', targetUid));
            batch.delete(doc(db, 'userPrivate', targetUid));
            await batch.commit();
          })
        );
        for (const r of results) {
          if (r.status === 'fulfilled') deletedCount += 1;
        }
      }

      return {
        ok: true,
        deleted: deletedCount,
        message: `Removed ${deletedCount} non-admin account${deletedCount === 1 ? '' : 's'} from MEHTAMEDIA.`,
      };
    } catch (err) {
      const info = handleFirestoreError(err, OperationType.DELETE, 'users', true);
      return { ok: false, deleted: 0, message: info.error || 'Could not remove all accounts.' };
    }
  }, [profile, isAdmin]);

  const toggleBlockUser = useCallback(
    async (targetUid: string): Promise<boolean> => {
      if (!auth.currentUser || !privateData) return false;
      const currentUid = auth.currentUser.uid;
      const exists = privateData.blockedUserIds.includes(targetUid);
      const next = exists
        ? privateData.blockedUserIds.filter((id) => id !== targetUid)
        : [...privateData.blockedUserIds, targetUid].slice(0, 100);
      try {
        await updateDoc(doc(db, 'userPrivate', currentUid), {
          blockedUserIds: next,
          updatedAt: serverTimestamp(),
        });
        return !exists;
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `userPrivate/${currentUid}`, true);
        return exists;
      }
    },
    [privateData]
  );

  const toggleHomeworkComplete = useCallback(
    async (homeworkId: string): Promise<boolean> => {
      if (!auth.currentUser || !privateData) return false;
      const currentUid = auth.currentUser.uid;
      const exists = privateData.completedHomeworkIds.includes(homeworkId);
      const next = exists
        ? privateData.completedHomeworkIds.filter((id) => id !== homeworkId)
        : [...privateData.completedHomeworkIds, homeworkId].slice(0, 200);
      try {
        await updateDoc(doc(db, 'userPrivate', currentUid), {
          completedHomeworkIds: next,
          updatedAt: serverTimestamp(),
        });
        return !exists;
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `userPrivate/${currentUid}`, true);
        return exists;
      }
    },
    [privateData]
  );

  const toggleSavedPost = useCallback(
    async (postId: string): Promise<boolean> => {
      if (!auth.currentUser || !privateData) return false;
      const currentUid = auth.currentUser.uid;
      const currentList = privateData.savedPostIds ?? [];
      const exists = currentList.includes(postId);
      const next = exists
        ? currentList.filter((id) => id !== postId)
        : [postId, ...currentList].slice(0, 200);
      try {
        await updateDoc(doc(db, 'userPrivate', currentUid), {
          savedPostIds: next,
          updatedAt: serverTimestamp(),
        });
        return !exists;
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `userPrivate/${currentUid}`, true);
        return exists;
      }
    },
    [privateData]
  );

  const togglePinnedChat = useCallback(
    async (chatId: string): Promise<boolean> => {
      if (!auth.currentUser || !privateData) return false;
      const currentUid = auth.currentUser.uid;
      const currentList = privateData.pinnedChatIds ?? [];
      const exists = currentList.includes(chatId);
      const next = exists
        ? currentList.filter((id) => id !== chatId)
        : [chatId, ...currentList].slice(0, 20);
      try {
        await updateDoc(doc(db, 'userPrivate', currentUid), {
          pinnedChatIds: next,
          updatedAt: serverTimestamp(),
        });
        return !exists;
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `userPrivate/${currentUid}`, true);
        return exists;
      }
    },
    [privateData]
  );

  const toggleStarredMessage = useCallback(
    async (messageId: string): Promise<boolean> => {
      if (!auth.currentUser || !privateData) return false;
      const currentUid = auth.currentUser.uid;
      const currentList = privateData.starredMessageIds ?? [];
      const exists = currentList.includes(messageId);
      const next = exists
        ? currentList.filter((id) => id !== messageId)
        : [messageId, ...currentList].slice(0, 200);
      try {
        await updateDoc(doc(db, 'userPrivate', currentUid), {
          starredMessageIds: next,
          updatedAt: serverTimestamp(),
        });
        return !exists;
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `userPrivate/${currentUid}`, true);
        return exists;
      }
    },
    [privateData]
  );

  const setChatWallpaper = useCallback(
    async (wallpaper: ChatWallpaperId) => {
      if (!auth.currentUser || !privateData) return;
      const currentUid = auth.currentUser.uid;
      try {
        await updateDoc(doc(db, 'userPrivate', currentUid), {
          chatWallpaper: wallpaper,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `userPrivate/${currentUid}`, true);
      }
    },
    [privateData]
  );

  const updatePrivacySettings = useCallback(
    async (patch: {
      hideOnlineStatus?: boolean;
      hideReadReceipts?: boolean;
      hideTypingIndicator?: boolean;
      allowCalls?: 'mutual' | 'nobody';
      allowStoryReplies?: 'everyone' | 'mutual' | 'nobody';
      blurPreviews?: boolean;
      blurOnInactiveTab?: boolean;
      autoDeleteChats?: 'off' | '24h' | '7d';
      hideLevelCoins?: boolean;
      allowVideoComments?: 'everyone' | 'mutual' | 'nobody';
      defaultPostAudience?: 'everyone' | 'mutual' | 'private';
      defaultStoryAudience?: 'everyone' | 'mutual' | 'private';
      defaultTapeAudience?: 'everyone' | 'mutual' | 'private';
      defaultVideoAudience?: 'everyone' | 'mutual' | 'private';
    }) => {
      if (!auth.currentUser || !profile) return;
      const currentUid = auth.currentUser.uid;
      const batch = writeBatch(db);
      let touchedUser = false;
      let touchedMember = false;
      let touchedPriv = false;
      const userUpdates: Record<string, unknown> = { updatedAt: serverTimestamp() };
      const memberUpdates: Record<string, unknown> = {};
      const privUpdates: Record<string, unknown> = { updatedAt: serverTimestamp() };

      if (patch.hideOnlineStatus !== undefined) {
        userUpdates.hideOnlineStatus = Boolean(patch.hideOnlineStatus);
        memberUpdates.hideOnlineStatus = Boolean(patch.hideOnlineStatus);
        if (patch.hideOnlineStatus) memberUpdates.isOnline = false;
        touchedUser = true;
        touchedMember = true;
      }
      if (patch.hideReadReceipts !== undefined) {
        userUpdates.hideReadReceipts = Boolean(patch.hideReadReceipts);
        touchedUser = true;
      }
      if (patch.hideTypingIndicator !== undefined) {
        userUpdates.hideTypingIndicator = Boolean(patch.hideTypingIndicator);
        touchedUser = true;
      }
      if (patch.allowCalls !== undefined) {
        userUpdates.allowCalls = patch.allowCalls;
        memberUpdates.allowCalls = patch.allowCalls;
        touchedUser = true;
        touchedMember = true;
      }
      if (patch.allowStoryReplies !== undefined) {
        userUpdates.allowStoryReplies = patch.allowStoryReplies;
        touchedUser = true;
      }
      if (patch.blurPreviews !== undefined) {
        privUpdates.blurPreviews = Boolean(patch.blurPreviews);
        touchedPriv = true;
      }
      if (patch.blurOnInactiveTab !== undefined) {
        privUpdates.blurOnInactiveTab = Boolean(patch.blurOnInactiveTab);
        touchedPriv = true;
      }
      if (patch.autoDeleteChats !== undefined) {
        privUpdates.autoDeleteChats = patch.autoDeleteChats;
        touchedPriv = true;
      }
      if (patch.hideLevelCoins !== undefined) {
        userUpdates.hideLevelCoins = Boolean(patch.hideLevelCoins);
        memberUpdates.hideLevelCoins = Boolean(patch.hideLevelCoins);
        touchedUser = true;
        touchedMember = true;
      }
      if (patch.allowVideoComments !== undefined) {
        userUpdates.allowVideoComments = patch.allowVideoComments;
        touchedUser = true;
      }
      if (patch.defaultPostAudience !== undefined) {
        userUpdates.defaultPostAudience = patch.defaultPostAudience;
        touchedUser = true;
      }
      if (patch.defaultStoryAudience !== undefined) {
        userUpdates.defaultStoryAudience = patch.defaultStoryAudience;
        touchedUser = true;
      }
      if (patch.defaultTapeAudience !== undefined) {
        userUpdates.defaultTapeAudience = patch.defaultTapeAudience;
        touchedUser = true;
      }
      if (patch.defaultVideoAudience !== undefined) {
        userUpdates.defaultVideoAudience = patch.defaultVideoAudience;
        touchedUser = true;
      }

      if (touchedUser) {
        batch.update(doc(db, 'users', currentUid), userUpdates);
      }
      if (touchedMember && profile.classId) {
        batch.update(doc(db, 'classes', profile.classId, 'members', currentUid), memberUpdates);
      }
      if (touchedPriv) {
        batch.update(doc(db, 'userPrivate', currentUid), privUpdates);
      }
      if (touchedUser || touchedMember || touchedPriv) {
        try {
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${currentUid}`, true);
        }
      }
    },
    [profile]
  );

  const awardXpAndCoins = useCallback(
    async (xpDelta: number, coinsDelta: number) => {
      if (!auth.currentUser || !profile) return;
      const boostActive = Boolean(privateData?.xpBoostUntilMs && privateData.xpBoostUntilMs > Date.now());
      const multiplier = boostActive ? 2 : 1;
      const d = new Date();
      const m = d.getMonth() + 1;
      const day = d.getDate();
      const dow = d.getDay();
      const isMajorFest =
        (m === 12 && day >= 20) ||
        (m === 1 && day <= 7) ||
        (m === 3 && day >= 10 && day <= 26) ||
        (m === 8 && day >= 12 && day <= 17) ||
        (m === 10 && day >= 18) ||
        (m === 11 && day <= 16);
      const festMult = isMajorFest ? 2 : dow === 0 || dow === 6 ? 1.5 : 1;
      const ceiling = 1000000;
      const baseXp = Math.max(0, Math.min(ceiling, Math.round(Number(profile.xp) || 0)));
      const baseCoins = Math.max(0, Math.min(ceiling, Math.round(Number(profile.coins) || 0)));
      const baseLevel = Math.max(1, Math.min(500, Math.round(Number(profile.level) || 1)));
      const baseStreak = Math.max(0, Math.min(3650, Math.round(Number(profile.streak) || 0)));

      const safeXp = xpDelta > 0 ? Math.max(1, Math.min(180, Math.round(xpDelta * 0.65 * multiplier * festMult))) : 0;
      const safeCoins = coinsDelta > 0 ? Math.max(1, Math.min(80, Math.round(coinsDelta * 0.55 * festMult))) : 0;
      const nextXp = Math.min(ceiling, baseXp + safeXp);
      const nextCoins = Math.min(ceiling, baseCoins + safeCoins);
      const nextLevel = Math.min(500, Math.min(baseLevel + 1, computeLevelFromXp(nextXp)));
      const today = getTodayDateKey();
      const yesterday = getYesterdayDateKey();

      let nextStreak = baseStreak;
      let nextStreakDate = (profile.lastStreakDate ?? '').slice(0, 10);
      if (nextStreakDate !== today) {
        nextStreak = nextStreakDate === yesterday ? baseStreak + 1 : Math.max(1, baseStreak === 0 ? 1 : baseStreak);
        nextStreakDate = today;
      }

      try {
        await updateDoc(doc(db, 'users', auth.currentUser.uid), {
          xp: nextXp,
          level: Math.min(500, Math.max(baseLevel, nextLevel)),
          coins: nextCoins,
          streak: Math.min(3650, Math.min(baseStreak + 1, nextStreak)),
          lastStreakDate: nextStreakDate,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${auth.currentUser.uid}`, true);
      }
    },
    [profile, privateData?.xpBoostUntilMs]
  );

  const equipCosmetic = useCallback(
    async (slot: 'frame' | 'badge' | 'entry' | 'mork', itemId: string): Promise<boolean> => {
      if (!auth.currentUser || !profile) return false;
      const currentUid = auth.currentUser.uid;
      const normalizedMorkShopId = itemId.startsWith('mork-') ? itemId : `mork-${itemId}`;
      const normalizedMorkShort = itemId.replace(/^mork-/, '');
      if (slot === 'frame' && !VALID_FRAME_IDS.has(itemId)) return false;
      if (slot === 'badge' && !VALID_BADGE_IDS.has(itemId)) return false;
      if (slot === 'entry' && !VALID_ENTRY_IDS.has(itemId)) return false;
      if (slot === 'mork' && !VALID_MORK_IDS.has(normalizedMorkShopId)) return false;

      if (itemId === 'developer') {
        return false;
      } else if (slot === 'mork') {
        const owned = privateData?.unlockedItems ?? [];
        if (
          normalizedMorkShort !== 'neko' &&
          !hasUnlimitedCoins &&
          !owned.includes(normalizedMorkShopId) &&
          profile.equippedMork !== normalizedMorkShort
        ) {
          return false;
        }
      } else if (itemId !== 'none') {
        const owned = privateData?.unlockedItems ?? [];
        const currentEquipped =
          slot === 'frame'
            ? profile.equippedFrame
            : slot === 'badge'
              ? profile.equippedBadge
              : profile.equippedEntry;
        if (!hasUnlimitedCoins && !owned.includes(itemId) && currentEquipped !== itemId) return false;
      }
      const field =
        slot === 'frame'
          ? 'equippedFrame'
          : slot === 'badge'
            ? 'equippedBadge'
            : slot === 'mork'
              ? 'equippedMork'
              : 'equippedEntry';
      const storedValue = slot === 'mork' ? normalizedMorkShort : itemId;
      try {
        await updateDoc(doc(db, 'users', currentUid), {
          [field]: storedValue,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${currentUid}`, true);
        return false;
      }
      if (profile.classId) {
        updateDoc(doc(db, 'classes', profile.classId, 'members', currentUid), {
          [field]: storedValue,
        }).catch((err) => {
          handleFirestoreError(err, OperationType.UPDATE, `classes/${profile.classId}/members/${currentUid}`, true);
        });
      }
      return true;
    },
    [profile, privateData?.unlockedItems, hasUnlimitedCoins]
  );

  const purchaseShopItem = useCallback(
    async (itemId: string): Promise<{ ok: boolean; message: string }> => {
      if (!auth.currentUser || !profile || !privateData) {
        return { ok: false, message: 'Please sign in first.' };
      }
      const item = SHOP_ITEMS.find((i) => i.id === itemId);
      if (!item) return { ok: false, message: 'Item not found.' };
      const ceiling = 999999999;
      const baseCoins = Math.max(0, Math.min(ceiling, Math.round(Number(profile.coins) || 0)));
      const baseXp = Math.max(0, Math.min(ceiling, Math.round(Number(profile.xp) || 0)));
      const baseLevel = Math.max(1, Math.min(500, Math.round(Number(profile.level) || 1)));
      if (!hasUnlimitedCoins && baseCoins < item.price) {
        return { ok: false, message: `Need ${item.price - baseCoins} more coins.` };
      }
      const currentUid = auth.currentUser.uid;
      const owned = privateData.unlockedItems ?? [];
      if (!item.consumable && owned.includes(item.id)) {
        return { ok: false, message: 'Already unlocked!' };
      }

      const nextCoins = hasUnlimitedCoins ? baseCoins : Math.max(0, baseCoins - item.price);
      const batch = writeBatch(db);
      const userUpdates: Record<string, unknown> = {
        coins: nextCoins,
        updatedAt: serverTimestamp(),
      };
      const privUpdates: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      let successMessage = `${item.name} unlocked & equipped!`;

      const memberSync: Record<string, unknown> = {};

      if (item.category === 'frame') {
        privUpdates.unlockedItems = Array.from(new Set([...owned, item.id])).slice(-900);
        userUpdates.equippedFrame = item.id;
        memberSync.equippedFrame = item.id;
      } else if (item.category === 'badge') {
        privUpdates.unlockedItems = Array.from(new Set([...owned, item.id])).slice(-900);
        userUpdates.equippedBadge = item.id;
        memberSync.equippedBadge = item.id;
      } else if (item.category === 'entry') {
        privUpdates.unlockedItems = Array.from(new Set([...owned, item.id])).slice(-900);
        userUpdates.equippedEntry = item.id;
        memberSync.equippedEntry = item.id;
        successMessage = `${item.name} entry animation unlocked & equipped!`;
      } else if (item.category === 'banner') {
        privUpdates.unlockedItems = Array.from(new Set([...owned, item.id])).slice(-900);
        userUpdates.bannerId = item.id;
        memberSync.bannerId = item.id;
        successMessage = `${item.name} banner unlocked & applied!`;
      } else if (item.category === 'soundpack') {
        privUpdates.unlockedItems = Array.from(new Set([...owned, item.id])).slice(-900);
        successMessage = `${item.name} unlocked & activated!`;
      } else if (item.category === 'mork') {
        const morkSlug = item.id.replace(/^mork-/, '');
        privUpdates.unlockedItems = Array.from(new Set([...owned, item.id])).slice(-900);
        userUpdates.equippedMork = morkSlug;
        memberSync.equippedMork = morkSlug;
        successMessage = `${item.name} unlocked & equipped as your 3D Mork AI!`;
      } else if (item.category === 'powerup' && item.effect) {
        const curHints = Math.max(0, privateData.quizHints ?? 0);
        const curFreezes = Math.max(0, privateData.streakFreezes ?? 0);
        const baseMs = Math.max(Date.now(), privateData.xpBoostUntilMs ?? 0);
        if (item.effect.kind === 'hints') {
          privUpdates.quizHints = Math.min(200, curHints + item.effect.amount);
          successMessage = `+${item.effect.amount} Quiz Hints added to your stash!`;
        } else if (item.effect.kind === 'xp-boost') {
          privUpdates.xpBoostUntilMs = baseMs + item.effect.amount * 60 * 1000;
          successMessage = `2× XP Boost activated for ${item.effect.label}!`;
        } else if (item.effect.kind === 'streak-freeze') {
          privUpdates.streakFreezes = Math.min(30, curFreezes + item.effect.amount);
          successMessage = `+${item.effect.amount} Streak Freeze${item.effect.amount > 1 ? 's' : ''} added!`;
        } else if (item.effect.kind === 'xp-elixir') {
          const nextXp = Math.min(1000000, baseXp + item.effect.amount);
          userUpdates.xp = nextXp;
          userUpdates.level = Math.min(500, Math.max(baseLevel, computeLevelFromXp(nextXp)));
          successMessage = `Instant +${item.effect.amount} XP granted!`;
        } else if (item.effect.kind === 'bundle') {
          if (item.effect.amount === 1) {
            privUpdates.quizHints = Math.min(200, curHints + 5);
            privUpdates.xpBoostUntilMs = baseMs + 60 * 60 * 1000;
            privUpdates.streakFreezes = Math.min(30, curFreezes + 1);
            successMessage = 'Starter Bundle activated: +5 Hints, 1h 2× XP & 1 Freeze!';
          } else {
            privUpdates.quizHints = Math.min(200, curHints + 15);
            privUpdates.xpBoostUntilMs = baseMs + 180 * 60 * 1000;
            privUpdates.streakFreezes = Math.min(30, curFreezes + 2);
            const nextXp = Math.min(1000000, baseXp + 150);
            userUpdates.xp = nextXp;
            userUpdates.level = Math.min(500, Math.max(baseLevel, computeLevelFromXp(nextXp)));
            successMessage = 'Exam Master Bundle activated: +15 Hints, 3h 2× XP, 2 Freezes & +150 XP!';
          }
        }
      }

      batch.update(doc(db, 'users', currentUid), userUpdates);
      batch.update(doc(db, 'userPrivate', currentUid), privUpdates);

      try {
        await batch.commit();
        if (profile.classId && Object.keys(memberSync).length > 0) {
          updateDoc(doc(db, 'classes', profile.classId, 'members', currentUid), memberSync).catch((err) => {
            handleFirestoreError(err, OperationType.UPDATE, `classes/${profile.classId}/members/${currentUid}`, true);
          });
        }
        logHistoryEvent({
          category: 'shop',
          title: `Bought ${item.name}`,
          subtitle: `Spent ${item.price} coins`,
          meta: item.category,
        });
        return { ok: true, message: successMessage };
      } catch (err) {
        const info = handleFirestoreError(err, OperationType.UPDATE, `users/${currentUid}`);
        return { ok: false, message: info.error || 'Purchase failed.' };
      }
    },
    [profile, privateData, hasUnlimitedCoins]
  );

  const consumeQuizHint = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser || !privateData) return false;
    const cur = privateData.quizHints ?? 0;
    if (cur <= 0) return false;
    try {
      await updateDoc(doc(db, 'userPrivate', auth.currentUser.uid), {
        quizHints: cur - 1,
        updatedAt: serverTimestamp(),
      });
      return true;
    } catch {
      return false;
    }
  }, [privateData]);

  const spendCoins = useCallback(
    async (amount: number): Promise<boolean> => {
      if (!auth.currentUser || !profile) return false;
      if (hasUnlimitedCoins) return true;
      const safeAmt = Math.round(amount);
      const baseCoins = Math.max(0, Math.min(999999999, Math.round(Number(profile.coins) || 0)));
      if (safeAmt <= 0 || baseCoins < safeAmt) return false;
      try {
        await updateDoc(doc(db, 'users', auth.currentUser.uid), {
          coins: Math.max(0, baseCoins - safeAmt),
          updatedAt: serverTimestamp(),
        });
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${auth.currentUser.uid}`, true);
        return false;
      }
    },
    [profile, hasUnlimitedCoins]
  );

  return (
    <AuthContext.Provider
      value={{
        authReady,
        firebaseUser,
        profile,
        privateData,
        classroom,
        profileLoading,
        authError,
        signIn,
        signUp,
        signInWithGoogle,
        sendResetEmail,
        logout,
        refreshProfile,
        joinClassWithCode,
        createClassAsTeacher,
        updateProfileAppearance,
        isAdmin,
        isSuperAdmin,
        hasUnlimitedCoins,
        canJumpLeaderboard,
        canBanEmails,
        canManageAdmins,
        jumpLeaderboardPosition,
        banMember,
        unbanMember,
        donateCoinsToMember,
        setMemberAdmin,
        deleteMemberAccount,
        purgeNonAdminAccounts,
        banEmailAddress,
        unbanEmailAddress,
        toggleBlockUser,
        toggleHomeworkComplete,
        toggleSavedPost,
        togglePinnedChat,
        toggleStarredMessage,
        setChatWallpaper,
        updatePrivacySettings,
        awardXpAndCoins,
        spendCoins,
        purchaseShopItem,
        equipCosmetic,
        consumeQuizHint,
        e2eeFingerprint,
        publishE2eePublicKey,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
