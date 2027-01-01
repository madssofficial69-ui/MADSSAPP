import { useEffect, useState, useMemo, useCallback } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import {
  generateId,
  getDmKey,
  getTodayDateKey,
  type Announcement,
  type Chat,
  type ClassMember,
  type DailyMission,
  type FeedPost,
  type Homework,
  type MoodNote,
  type Story,
} from '../lib/types';
import {
  encryptDmMessage,
  encryptGroupMessage,
  unwrapGroupKey,
} from '../lib/e2ee';
import { scanAndReportText } from '../lib/moderation';

export function useClassData() {
  const { authReady, firebaseUser, profile, privateData } = useAuth();
  const uid = firebaseUser?.uid ?? null;
  const classId = profile?.classId ?? '';

  const [members, setMembers] = useState<ClassMember[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [homework, setHomework] = useState<Homework[]>([]);
  const [dmGroupChats, setDmGroupChats] = useState<Chat[]>([]);
  const [announcementChats, setAnnouncementChats] = useState<Chat[]>([]);
  const [stories, setStories] = useState<Story[]>([]);
  const [moodNotes, setMoodNotes] = useState<MoodNote[]>([]);
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [readStates, setReadStates] = useState<Record<string, Timestamp | null>>({});
  const [mission, setMission] = useState<DailyMission | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const todayKey = getTodayDateKey();

  useEffect(() => {
    if (!authReady || !uid || !classId) {
      setMembers([]);
      setAnnouncements([]);
      setHomework([]);
      setDmGroupChats([]);
      setAnnouncementChats([]);
      setStories([]);
      setMoodNotes([]);
      setPosts([]);
      setMission(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    let settledCount = 0;
    const markSettled = () => {
      settledCount += 1;
      if (settledCount >= 3) setLoading(false);
    };

    const unsubMembers = onSnapshot(
      query(collection(db, 'classes', classId, 'members'), limit(60)),
      (snap) => {
        setMembers(snap.docs.map((d) => d.data() as ClassMember));
        markSettled();
      },
      (err) => {
        const info = handleFirestoreError(err, OperationType.LIST, `classes/${classId}/members`);
        setError(info.error);
        markSettled();
      }
    );

    const unsubAnnouncements = onSnapshot(
      query(
        collection(db, 'classes', classId, 'announcements'),
        orderBy('createdAt', 'desc'),
        limit(30)
      ),
      (snap) => {
        setAnnouncements(snap.docs.map((d) => d.data() as Announcement));
        markSettled();
      },
      (err) => {
        const info = handleFirestoreError(err, OperationType.LIST, `classes/${classId}/announcements`);
        setError(info.error);
        markSettled();
      }
    );

    const unsubHomework = onSnapshot(
      query(
        collection(db, 'classes', classId, 'homework'),
        orderBy('dueDate', 'asc'),
        limit(40)
      ),
      (snap) => {
        setHomework(snap.docs.map((d) => d.data() as Homework));
        markSettled();
      },
      (err) => {
        const info = handleFirestoreError(err, OperationType.LIST, `classes/${classId}/homework`);
        setError(info.error);
        markSettled();
      }
    );

    // Scoped Query 1: User's own DM & Group chats (matches firestore.rules)
    const unsubParticipantChats = onSnapshot(
      query(
        collection(db, 'classes', classId, 'chats'),
        where('participantIds', 'array-contains', uid),
        limit(50)
      ),
      (snap) => {
        setDmGroupChats(snap.docs.map((d) => d.data() as Chat));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `classes/${classId}/chats`);
      }
    );

    // Scoped Query 2: Announcement channels (matches firestore.rules)
    const unsubAnnChats = onSnapshot(
      query(
        collection(db, 'classes', classId, 'chats'),
        where('type', '==', 'announcement'),
        limit(20)
      ),
      (snap) => {
        setAnnouncementChats(snap.docs.map((d) => d.data() as Chat));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `classes/${classId}/chats`);
      }
    );

    // 24-Hour Momentos / Stories
    const unsubStories = onSnapshot(
      query(
        collection(db, 'classes', classId, 'stories'),
        orderBy('createdAt', 'desc'),
        limit(60)
      ),
      (snap) => {
        const nowMs = Date.now();
        const active = snap.docs
          .map((d) => d.data() as Story)
          .filter((s) => (s.expiresAtMs ?? 0) > nowMs);
        setStories(active);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `classes/${classId}/stories`);
      }
    );

    // 24-Hour Mood Notes (Insta-style short bubbles)
    const unsubMoodNotes = onSnapshot(
      query(
        collection(db, 'classes', classId, 'moodNotes'),
        orderBy('updatedAt', 'desc'),
        limit(60)
      ),
      (snap) => {
        const nowMs = Date.now();
        const active = snap.docs
          .map((d) => d.data() as MoodNote)
          .filter((n) => (n.expiresAtMs ?? 0) > nowMs);
        setMoodNotes(active);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `classes/${classId}/moodNotes`);
      }
    );

    // Campus Feed Posts
    const unsubPosts = onSnapshot(
      query(
        collection(db, 'classes', classId, 'posts'),
        orderBy('createdAt', 'desc'),
        limit(60)
      ),
      (snap) => {
        setPosts(snap.docs.map((d) => d.data() as FeedPost));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `classes/${classId}/posts`);
      }
    );

    // Daily mission tracker (owner-only)
    const unsubMission = onSnapshot(
      doc(db, 'users', uid, 'missions', todayKey),
      (snap) => {
        if (snap.exists()) {
          setMission(snap.data() as DailyMission);
        } else {
          setMission({
            dateKey: todayKey,
            checkedAnnouncements: false,
            sentMessage: false,
            completedHomework: false,
            claimedIds: [],
          });
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, `users/${uid}/missions/${todayKey}`);
      }
    );

    return () => {
      unsubMembers();
      unsubAnnouncements();
      unsubHomework();
      unsubParticipantChats();
      unsubAnnChats();
      unsubStories();
      unsubMoodNotes();
      unsubPosts();
      unsubMission();
    };
  }, [authReady, uid, classId, todayKey]);

  const chats = useMemo(() => {
    const map = new Map<string, Chat>();
    for (const c of announcementChats) map.set(c.id, c);
    for (const c of dmGroupChats) map.set(c.id, c);
    return Array.from(map.values()).sort((a, b) => {
      const aMs = a.lastMessageAt?.toMillis() ?? a.updatedAt?.toMillis() ?? 0;
      const bMs = b.lastMessageAt?.toMillis() ?? b.updatedAt?.toMillis() ?? 0;
      return bMs - aMs;
    });
  }, [announcementChats, dmGroupChats]);

  // Listen to user's own lastReadAt cursor per chat for live unread badges
  const chatIdsKey = chats.map((c) => c.id).join(',');
  useEffect(() => {
    if (!authReady || !uid || !classId || !chatIdsKey) return;
    const ids = chatIdsKey.split(',');
    const unsubs = ids.map((cid) =>
      onSnapshot(
        doc(db, 'classes', classId, 'chats', cid, 'members', uid),
        (snap) => {
          setReadStates((prev) => ({
            ...prev,
            [cid]: snap.exists() ? ((snap.data().lastReadAt as Timestamp) ?? null) : null,
          }));
        },
        () => {
          // Ignore transient read cursor errors
        }
      )
    );
    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, uid, classId, chatIdsKey]);

  const unreadByChatId = useMemo(() => {
    const map: Record<string, boolean> = {};
    if (!uid) return map;
    for (const chat of chats) {
      if (!chat.lastMessageSenderId || chat.lastMessageSenderId === uid) {
        map[chat.id] = false;
        continue;
      }
      const lastMsgMs = chat.lastMessageAt?.toMillis() ?? 0;
      const lastReadMs = readStates[chat.id]?.toMillis() ?? 0;
      map[chat.id] = lastMsgMs > lastReadMs;
    }
    return map;
  }, [chats, readStates, uid]);

  const unreadChatsCount = useMemo(
    () => Object.values(unreadByChatId).filter(Boolean).length,
    [unreadByChatId]
  );

  const visibleMembers = useMemo(() => {
    const blocked = new Set(privateData?.blockedUserIds ?? []);
    return members.filter((m) => !blocked.has(m.uid));
  }, [members, privateData?.blockedUserIds]);

  const visibleStories = useMemo(() => {
    const blocked = new Set(privateData?.blockedUserIds ?? []);
    const nowMs = Date.now();
    return stories.filter((s) => !blocked.has(s.authorId) && s.expiresAtMs > nowMs);
  }, [stories, privateData?.blockedUserIds]);

  const visibleMoodNotes = useMemo(() => {
    const blocked = new Set(privateData?.blockedUserIds ?? []);
    const nowMs = Date.now();
    return moodNotes.filter((n) => !blocked.has(n.uid) && n.expiresAtMs > nowMs);
  }, [moodNotes, privateData?.blockedUserIds]);

  const visiblePosts = useMemo(() => {
    const blocked = new Set(privateData?.blockedUserIds ?? []);
    return posts.filter((p) => p.isAnonymous || !blocked.has(p.authorId));
  }, [posts, privateData?.blockedUserIds]);

  const markMissionStep = useCallback(
    async (field: 'checkedAnnouncements' | 'sentMessage' | 'completedHomework') => {
      if (!uid) return;
      const current: DailyMission = mission ?? {
        dateKey: todayKey,
        checkedAnnouncements: false,
        sentMessage: false,
        completedHomework: false,
        claimedIds: [],
      };
      if (current[field]) return;
      try {
        await setDoc(doc(db, 'users', uid, 'missions', todayKey), {
          dateKey: todayKey,
          checkedAnnouncements: current.checkedAnnouncements || field === 'checkedAnnouncements',
          sentMessage: current.sentMessage || field === 'sentMessage',
          completedHomework: current.completedHomework || field === 'completedHomework',
          claimedIds: current.claimedIds ?? [],
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}/missions/${todayKey}`);
      }
    },
    [uid, mission, todayKey]
  );

  const claimMissionReward = useCallback(
    async (missionId: string) => {
      if (!uid || !mission) return false;
      if (mission.claimedIds.includes(missionId)) return false;
      try {
        await setDoc(doc(db, 'users', uid, 'missions', todayKey), {
          dateKey: todayKey,
          checkedAnnouncements: mission.checkedAnnouncements,
          sentMessage: mission.sentMessage,
          completedHomework: mission.completedHomework,
          claimedIds: [...mission.claimedIds, missionId].slice(0, 10),
          updatedAt: serverTimestamp(),
        });
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}/missions/${todayKey}`);
        return false;
      }
    },
    [uid, mission, todayKey]
  );

  const markChatRead = useCallback(
    async (chatId: string) => {
      if (!uid || !classId) return;
      try {
        await setDoc(doc(db, 'classes', classId, 'chats', chatId, 'members', uid), {
          uid,
          lastReadAt: serverTimestamp(),
        });
      } catch {
        // Non-fatal
      }
    },
    [uid, classId]
  );

  const sendDirectMessageToUser = useCallback(
    async (targetUid: string, text: string, snippetTitle?: string, snippetBody?: string): Promise<string | null> => {
      if (!profile || !classId || !targetUid || targetUid === profile.uid) return null;
      const cleaned = text.trim().slice(0, 1500);
      if (!cleaned) return null;
      const dmKey = getDmKey(profile.uid, targetUid);
      const chatId = `dm_${dmKey}`;
      const existingChat = chats.find((c) => c.id === chatId || (c.type === 'dm' && c.dmKey === dmKey));
      const activeChatId = existingChat?.id ?? chatId;
      const targetMember = members.find((m) => m.uid === targetUid);
      const now = serverTimestamp();
      const msgId = generateId('msg');

      const strictE2ee = (() => {
        try {
          return window.localStorage.getItem('madss_strict_device_e2ee_v1') === 'true';
        } catch {
          return false;
        }
      })();
      const aad = `${activeChatId}|${profile.uid}`;
      const enc =
        strictE2ee && targetMember?.e2eePublicKey
          ? await encryptDmMessage(profile.uid, targetMember.e2eePublicKey, cleaned, aad)
          : null;
      const msgTextField = enc ? '🔒 Encrypted message' : cleaned;
      const previewText = enc ? '🔒 Encrypted message' : cleaned.slice(0, 200);
      const autoDel = privateData?.autoDeleteChats;
      const expiresAtMs =
        autoDel === '24h'
          ? Date.now() + 24 * 60 * 60 * 1000
          : autoDel === '7d'
            ? Date.now() + 7 * 24 * 60 * 60 * 1000
            : undefined;

      try {
        if (!existingChat) {
          await setDoc(doc(db, 'classes', classId, 'chats', chatId), {
            id: chatId,
            classId,
            type: 'dm',
            title: targetMember?.displayName ?? 'Classmate',
            description: '',
            createdBy: profile.uid,
            participantIds: [profile.uid, targetUid],
            dmKey,
            isEncrypted: Boolean(enc),
            lastMessageText: previewText,
            lastMessageSenderId: profile.uid,
            lastMessageAt: now,
            createdAt: now,
            updatedAt: now,
          });
        }
        const batch = writeBatch(db);
        const msgDoc: Record<string, unknown> = {
          id: msgId,
          chatId: activeChatId,
          classId,
          senderId: profile.uid,
          senderName: profile.displayName,
          senderAvatarId: profile.avatarId,
          senderRole: profile.role,
          text: msgTextField,
          photoDataUrl: '',
          replyToId: '',
          replyToSender: (snippetTitle ?? '').slice(0, 40),
          replyToSnippet: (snippetBody ?? '').slice(0, 120),
          reactions: {},
          readBy: [profile.uid],
          deleted: false,
          createdAt: now,
          updatedAt: now,
        };
        if (enc) {
          msgDoc.isEncrypted = true;
          msgDoc.encVersion = enc.encVersion;
          msgDoc.ciphertext = enc.ciphertext;
          msgDoc.iv = enc.iv;
          msgDoc.senderPub = enc.senderPub;
        }
        if (expiresAtMs) {
          msgDoc.expiresAtMs = expiresAtMs;
        }
        batch.set(doc(db, 'classes', classId, 'chats', activeChatId, 'messages', msgId), msgDoc);
        batch.update(doc(db, 'classes', classId, 'chats', activeChatId), {
          lastMessageText: previewText,
          lastMessageSenderId: profile.uid,
          lastMessageAt: now,
          updatedAt: now,
        });
        await batch.commit();
        return activeChatId;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `classes/${classId}/chats/${chatId}/messages/${msgId}`);
        return null;
      }
    },
    [profile, privateData?.autoDeleteChats, classId, chats, members]
  );

  const sendMessageToChat = useCallback(
    async (chatId: string, text: string, snippetTitle?: string, snippetBody?: string): Promise<boolean> => {
      if (!profile || !classId || !chatId) return false;
      const cleaned = text.trim().slice(0, 1500);
      if (!cleaned) return false;
      const now = serverTimestamp();
      const msgId = generateId('msg');
      const targetChat = chats.find((c) => c.id === chatId);
      const aad = `${chatId}|${profile.uid}`;
      let enc: Awaited<ReturnType<typeof encryptDmMessage>> = null;

      const strictE2ee = (() => {
        try {
          return window.localStorage.getItem('madss_strict_device_e2ee_v1') === 'true';
        } catch {
          return false;
        }
      })();
      if (strictE2ee && targetChat?.type === 'dm') {
        const otherId = targetChat.participantIds.find((id) => id !== profile.uid);
        const otherPub = otherId ? members.find((m) => m.uid === otherId)?.e2eePublicKey : undefined;
        if (otherPub) {
          enc = await encryptDmMessage(profile.uid, otherPub, cleaned, aad);
        }
      } else if (strictE2ee && targetChat?.type === 'group') {
        const roomKey = await unwrapGroupKey(profile.uid, chatId, targetChat.encryptedKeys?.[profile.uid] ?? null);
        if (roomKey) {
          enc = await encryptGroupMessage(profile.uid, roomKey, cleaned, aad);
        }
      }

      const msgTextField = enc ? '🔒 Encrypted message' : cleaned;
      scanAndReportText({
        text: cleaned,
        userUid: profile.uid,
        userName: profile.displayName,
        userEmail: privateData?.email ?? '',
        surface: 'chat-quick-send',
      });
      const previewText = enc ? '🔒 Encrypted message' : cleaned.slice(0, 200);
      const autoDel = privateData?.autoDeleteChats;
      const expiresAtMs =
        autoDel === '24h'
          ? Date.now() + 24 * 60 * 60 * 1000
          : autoDel === '7d'
            ? Date.now() + 7 * 24 * 60 * 60 * 1000
            : undefined;

      try {
        const batch = writeBatch(db);
        const msgDoc: Record<string, unknown> = {
          id: msgId,
          chatId,
          classId,
          senderId: profile.uid,
          senderName: profile.displayName,
          senderAvatarId: profile.avatarId,
          senderRole: profile.role,
          text: msgTextField,
          photoDataUrl: '',
          replyToId: '',
          replyToSender: (snippetTitle ?? '').slice(0, 40),
          replyToSnippet: (snippetBody ?? '').slice(0, 120),
          reactions: {},
          readBy: [profile.uid],
          deleted: false,
          createdAt: now,
          updatedAt: now,
        };
        if (enc) {
          msgDoc.isEncrypted = true;
          msgDoc.encVersion = enc.encVersion;
          msgDoc.ciphertext = enc.ciphertext;
          msgDoc.iv = enc.iv;
          msgDoc.senderPub = enc.senderPub;
        }
        if (expiresAtMs) {
          msgDoc.expiresAtMs = expiresAtMs;
        }
        batch.set(doc(db, 'classes', classId, 'chats', chatId, 'messages', msgId), msgDoc);
        batch.update(doc(db, 'classes', classId, 'chats', chatId), {
          lastMessageText: previewText,
          lastMessageSenderId: profile.uid,
          lastMessageAt: now,
          updatedAt: now,
        });
        await batch.commit();
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `classes/${classId}/chats/${chatId}/messages/${msgId}`);
        return false;
      }
    },
    [profile, privateData?.autoDeleteChats, classId, chats, members]
  );

  return {
    members,
    visibleMembers,
    announcements,
    homework,
    chats,
    stories: visibleStories,
    moodNotes: visibleMoodNotes,
    posts: visiblePosts,
    unreadByChatId,
    unreadChatsCount,
    mission,
    loading,
    error,
    markMissionStep,
    claimMissionReward,
    markChatRead,
    sendDirectMessageToUser,
    sendMessageToChat,
  };
}
