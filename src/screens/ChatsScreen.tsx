import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Ban,
  Check,
  CheckCheck,
  Copy,
  Download,
  FileText,
  Film,
  Flag,
  Forward,
  Image as ImageIcon,
  Lock,
  Megaphone,
  MessageSquarePlus,
  Palette,
  Paperclip,
  Phone,
  Pin,
  Plus,
  RefreshCw,
  Reply,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Smile,
  Sparkles,
  Star,
  Trash2,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { useSocial } from '../contexts/SocialContext';
import { AvatarBadge } from '../components/AvatarBadge';
import { StoryStrip, type StoryGroup } from '../components/StoryStrip';
import { StoryComposerModal } from '../components/StoryComposerModal';
import { StoryViewer } from '../components/StoryViewer';
import { MemberProfileModal } from '../components/MemberProfileModal';
import { AnimatedGifSticker, MemeMakerModal, TenorGifPicker } from '../components/ChatMediaTools';
import { scanAndReportText } from '../lib/moderation';
import {
  CHAT_WALLPAPERS,
  compressImageToDataUrl,
  formatRelativeDate,
  formatTimeShort,
  generateId,
  getDmKey,
  isMemberOnline,
  MAX_ATTACHMENT_DATA_URL_LENGTH,
  MAX_ATTACHMENT_FILE_BYTES,
  QUICK_EMOJIS,
  REACTION_OPTIONS,
  type Chat,
  type ChatMessage,
  type ChatWallpaperId,
  type ClassMember,
  type FeedPost,
  type ReactionKey,
  type ReportReason,
  type Story,
  type TypingStatus,
} from '../lib/types';
import {
  cacheGroupKey,
  clearSafetyVerified,
  computeSafetyNumber,
  createWrappedGroupKeys,
  decryptDmMessage,
  decryptDmPhoto,
  decryptDmPhotoWithSharedRoom,
  decryptDmWithSharedRoom,
  decryptGroupMessage,
  decryptGroupPhoto,
  deriveGroupFallbackKey,
  encryptDmMessage,
  encryptDmPhoto,
  encryptDmPhotoWithSharedRoom,
  encryptDmWithSharedRoom,
  encryptGroupMessage,
  encryptGroupPhoto,
  ensureUserKeyPair,
  getStoredPublicKey,
  isSafetyVerified,
  markSafetyVerified,
  rewrapExistingGroupKey,
  unwrapGroupKey,
} from '../lib/e2ee';
import { canModerate } from '../lib/rewards';
import { playReceive, playSend, playTap } from '../lib/sounds';

interface ChatsScreenProps {
  members: ClassMember[];
  chats: Chat[];
  stories: Story[];
  posts: FeedPost[];
  unreadByChatId: Record<string, boolean>;
  initialDmTargetUid?: string | null;
  onClearInitialDm?: () => void;
  onMarkChatRead: (chatId: string) => Promise<void>;
  onMarkMissionStep: (field: 'checkedAnnouncements' | 'sentMessage' | 'completedHomework') => Promise<void>;
  onSendDirectMessage: (targetUid: string, text: string, snippetTitle?: string, snippetBody?: string) => Promise<string | null>;
  onSendToChat: (chatId: string, text: string, snippetTitle?: string, snippetBody?: string) => Promise<boolean>;
}

export function ChatsScreen({
  members,
  chats,
  stories,
  posts,
  unreadByChatId,
  initialDmTargetUid,
  onClearInitialDm,
  onMarkChatRead,
  onMarkMissionStep,
  onSendDirectMessage,
  onSendToChat,
}: ChatsScreenProps) {
  const {
    profile,
    privateData,
    toggleBlockUser,
    togglePinnedChat,
    toggleStarredMessage,
    setChatWallpaper,
    awardXpAndCoins,
  } = useAuth();
  const { follow, call } = useSocial();
  const uid = profile?.uid ?? '';
  const classId = profile?.classId ?? '';
  const isTeacher = canModerate(profile);

  const blockedSet = useMemo(
    () => new Set(privateData?.blockedUserIds ?? []),
    [privateData?.blockedUserIds]
  );

  const pinnedSet = useMemo(
    () => new Set(privateData?.pinnedChatIds ?? []),
    [privateData?.pinnedChatIds]
  );
  const starredSet = useMemo(
    () => new Set(privateData?.starredMessageIds ?? []),
    [privateData?.starredMessageIds]
  );
  const activeWallpaper = useMemo(
    () =>
      CHAT_WALLPAPERS.find((w) => w.id === privateData?.chatWallpaper) ?? CHAT_WALLPAPERS[0],
    [privateData?.chatWallpaper]
  );

  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<'all' | 'dm' | 'group' | 'announcement'>('all');
  const [chatSearch, setChatSearch] = useState('');
  const [showMsgSearch, setShowMsgSearch] = useState(false);
  const [msgSearch, setMsgSearch] = useState('');
  const [onlyStarred, setOnlyStarred] = useState(false);
  const [showWallpaperPicker, setShowWallpaperPicker] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showGifPicker, setShowGifPicker] = useState(false);
  const [showMemeMaker, setShowMemeMaker] = useState(false);
  const [forwardMsg, setForwardMsg] = useState<ChatMessage | null>(null);
  const [viewingMember, setViewingMember] = useState<ClassMember | null>(null);
  const [showStoryComposer, setShowStoryComposer] = useState(false);
  const [storyViewerState, setStoryViewerState] = useState<{ groups: StoryGroup[]; index: number } | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [msgLoading, setMsgLoading] = useState(false);
  const [msgError, setMsgError] = useState<string | null>(null);
  const [typingUsers, setTypingUsers] = useState<TypingStatus[]>([]);

  // Composer state
  const [draft, setDraft] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string>('');
  const [pendingMemeMeta, setPendingMemeMeta] = useState<{ top: string; bottom: string } | null>(null);
  const [pendingFile, setPendingFile] = useState<{
    name: string;
    type: string;
    size: number;
    dataUrl: string;
  } | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [sending, setSending] = useState(false);
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [reactionPickerFor, setReactionPickerFor] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);
  const [decryptedMap, setDecryptedMap] = useState<Record<string, string>>({});
  const [decryptedPhotoMap, setDecryptedPhotoMap] = useState<Record<string, string>>({});
  const [groupRoomKey, setGroupRoomKey] = useState<string | null>(null);
  const [safetyCode, setSafetyCode] = useState<string>('');
  const [safetyVerified, setSafetyVerified] = useState(false);
  const [showE2eeModal, setShowE2eeModal] = useState(false);
  const [strictDeviceE2ee, setStrictDeviceE2ee] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('madss_strict_device_e2ee_v1') === 'true';
    } catch {
      return false;
    }
  });
  const [syncingGroupKeys, setSyncingGroupKeys] = useState(false);
  const prevMsgCountRef = useRef<number>(0);

  // New chat modal
  const [showNewModal, setShowNewModal] = useState(false);
  const [newChatMode, setNewChatMode] = useState<'dm' | 'group' | 'announcement'>('dm');
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>([]);
  const [creatingChat, setCreatingChat] = useState(false);

  // Safety report modal
  const [reportTarget, setReportTarget] = useState<{
    userId: string;
    userName: string;
    chatId: string;
    messageId: string;
  } | null>(null);
  const [reportReason, setReportReason] = useState<ReportReason>('inappropriate');
  const [reportDetails, setReportDetails] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const anyFileInputRef = useRef<HTMLInputElement | null>(null);
  const timelineScrollRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const typingTimerRef = useRef<number | null>(null);
  const lastTypingWriteRef = useRef<number>(0);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleSyncGroupKeys = async () => {
    if (!selectedChat || selectedChat.type !== 'group' || !groupRoomKey || !uid || !classId || syncingGroupKeys) {
      return;
    }
    setSyncingGroupKeys(true);
    try {
      const participantIds = Array.from(new Set([...selectedChat.participantIds, uid]));
      const participants = participantIds.map((id) => ({
        uid: id,
        publicKey: memberMap.get(id)?.e2eePublicKey,
      }));
      const rewrapped = await rewrapExistingGroupKey(uid, groupRoomKey, participants);
      if (!rewrapped) {
        showToast('Unable to wrap group keys right now');
        return;
      }
      const mergedKeys = {
        ...(selectedChat.encryptedKeys ?? {}),
        ...rewrapped,
      };
      await updateDoc(doc(db, 'classes', classId, 'chats', selectedChat.id), {
        encryptedKeys: mergedKeys,
        updatedAt: serverTimestamp(),
      });
      const syncedCount = Object.keys(rewrapped).length;
      showToast(`Synced E2EE keys for ${syncedCount} member${syncedCount === 1 ? '' : 's'}`);
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.UPDATE,
        `classes/${classId}/chats/${selectedChat.id}`
      );
      showToast('Could not sync group keys');
    } finally {
      setSyncingGroupKeys(false);
    }
  };

  const memberMap = useMemo(() => {
    const map = new Map<string, ClassMember>();
    for (const m of members) map.set(m.uid, m);
    return map;
  }, [members]);

  const otherMembers = useMemo(
    () => members.filter((m) => m.uid !== uid && !blockedSet.has(m.uid)),
    [members, uid, blockedSet]
  );

  const visibleChats = useMemo(() => {
    const q = chatSearch.trim().toLowerCase();
    const list = chats.filter((chat) => {
      if (filterType !== 'all' && chat.type !== filterType) return false;
      if (chat.type === 'dm') {
        const otherId = chat.participantIds.find((id) => id !== uid);
        if (otherId && blockedSet.has(otherId)) return false;
      }
      if (q) {
        const titleMatch = chat.title.toLowerCase().includes(q);
        const msgMatch = chat.lastMessageText.toLowerCase().includes(q);
        const otherId = chat.participantIds.find((id) => id !== uid);
        const memberName = otherId ? (memberMap.get(otherId)?.displayName.toLowerCase() ?? '') : '';
        if (!titleMatch && !msgMatch && !memberName.includes(q)) return false;
      }
      return true;
    });
    return list.sort((a, b) => {
      const aPin = pinnedSet.has(a.id) ? 1 : 0;
      const bPin = pinnedSet.has(b.id) ? 1 : 0;
      if (aPin !== bPin) return bPin - aPin;
      const aMs = a.lastMessageAt?.toMillis() ?? a.updatedAt?.toMillis() ?? 0;
      const bMs = b.lastMessageAt?.toMillis() ?? b.updatedAt?.toMillis() ?? 0;
      return bMs - aMs;
    });
  }, [chats, filterType, uid, blockedSet, chatSearch, memberMap, pinnedSet]);

  const getMessageDisplayText = (m: ChatMessage): string => {
    if (m.deleted) return '';
    if (m.isEncrypted) {
      if (decryptedMap[m.id] !== undefined) return decryptedMap[m.id];
      return '🔓 Decrypting encrypted message…';
    }
    return m.text;
  };

  const filteredMessages = useMemo(() => {
    const q = msgSearch.trim().toLowerCase();
    return messages.filter((m) => {
      if (blockedSet.has(m.senderId)) return false;
      if (onlyStarred && !starredSet.has(m.id)) return false;
      if (q && !getMessageDisplayText(m).toLowerCase().includes(q)) return false;
      return true;
    });
  }, [messages, blockedSet, onlyStarred, starredSet, msgSearch, decryptedMap]);

  // Handle cross-tab "Message classmate" jump
  useEffect(() => {
    if (!initialDmTargetUid || !profile || !classId || initialDmTargetUid === uid) return;
    const dmKey = getDmKey(uid, initialDmTargetUid);
    const existing = chats.find((c) => c.type === 'dm' && c.dmKey === dmKey);
    if (existing) {
      setSelectedChatId(existing.id);
      onClearInitialDm?.();
      return;
    }
    const target = memberMap.get(initialDmTargetUid);
    const chatId = `dm_${dmKey}`;
    const now = serverTimestamp();
    setDoc(doc(db, 'classes', classId, 'chats', chatId), {
      id: chatId,
      classId,
      type: 'dm',
      title: target?.displayName ?? 'Classmate',
      description: '',
      createdBy: profile.uid,
      participantIds: [profile.uid, initialDmTargetUid],
      dmKey,
      lastMessageText: '',
      lastMessageSenderId: '',
      lastMessageAt: now,
      createdAt: now,
      updatedAt: now,
    })
      .then(() => {
        setSelectedChatId(chatId);
        onClearInitialDm?.();
      })
      .catch(() => {
        onClearInitialDm?.();
      });
  }, [initialDmTargetUid, profile, classId, uid, chats, memberMap, onClearInitialDm]);

  const selectedChat = useMemo(
    () => chats.find((c) => c.id === selectedChatId) ?? null,
    [chats, selectedChatId]
  );

  const getChatDisplayTitle = (chat: Chat): string => {
    if (chat.type === 'dm') {
      const otherId = chat.participantIds.find((id) => id !== uid);
      return otherId ? (memberMap.get(otherId)?.displayName ?? chat.title) : chat.title;
    }
    return chat.title;
  };

  const getChatAvatarId = (chat: Chat): string => {
    if (chat.type === 'dm') {
      const otherId = chat.participantIds.find((id) => id !== uid);
      return otherId ? (memberMap.get(otherId)?.avatarId ?? 'indigo-owl') : 'indigo-owl';
    }
    if (chat.type === 'announcement') return 'gold-lion';
    return 'teal-spark';
  };

  const dmOtherMember = useMemo(() => {
    if (!selectedChat || selectedChat.type !== 'dm') return null;
    const otherId = selectedChat.participantIds.find((id) => id !== uid);
    return otherId ? (memberMap.get(otherId) ?? null) : null;
  }, [selectedChat, uid, memberMap]);

  const dmRelation = dmOtherMember
    ? follow.getRelation(dmOtherMember.uid, dmOtherMember.role)
    : null;

  const canInteractInChat = selectedChat?.type === 'dm' && dmRelation
    ? dmRelation.canInteract
    : true;

  const canPost = Boolean(
    selectedChat &&
      (selectedChat.type !== 'announcement' || isTeacher) &&
      canInteractInChat
  );

  // Subscribe to messages & typing status for selectedChat
  useEffect(() => {
    if (!classId || !selectedChatId || !uid) {
      setMessages([]);
      setTypingUsers([]);
      return;
    }

    setMsgLoading(true);
    setMsgError(null);
    setReplyTo(null);
    setReactionPickerFor(null);
    try {
      const savedDraft = window.localStorage.getItem(`madss_draft_${selectedChatId}`) ?? '';
      setDraft(savedDraft);
    } catch {
      setDraft('');
    }
    onMarkChatRead(selectedChatId);

    const msgsQuery = query(
      collection(db, 'classes', classId, 'chats', selectedChatId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(100)
    );

    const unsubMsgs = onSnapshot(
      msgsQuery,
      (snap) => {
        const nowMs = Date.now();
        const list = snap.docs
          .map((d) => d.data() as ChatMessage)
          .filter((m) => !m.expiresAtMs || m.expiresAtMs > nowMs);
        setMessages(list);
        setMsgLoading(false);
        onMarkChatRead(selectedChatId);

        // Update read receipts unless user hides read receipts
        if (!profile?.hideReadReceipts) {
          const unreadIncoming = list
            .filter((m) => m.senderId !== uid && !m.readBy.includes(uid) && m.readBy.length < 60)
            .slice(-15);
          if (unreadIncoming.length > 0) {
            const batch = writeBatch(db);
            for (const m of unreadIncoming) {
              batch.update(doc(db, 'classes', classId, 'chats', selectedChatId, 'messages', m.id), {
                readBy: [...m.readBy, uid],
                updatedAt: serverTimestamp(),
              });
            }
            batch.commit().catch(() => {
              // Non-critical read tick update
            });
          }
        }
      },
      (err) => {
        const info = handleFirestoreError(
          err,
          OperationType.LIST,
          `classes/${classId}/chats/${selectedChatId}/messages`
        );
        setMsgError(info.error);
        setMsgLoading(false);
      }
    );

    const unsubTyping = onSnapshot(
      query(collection(db, 'classes', classId, 'chats', selectedChatId, 'typing'), limit(20)),
      (snap) => {
        const now = Date.now();
        const active = snap.docs
          .map((d) => d.data() as TypingStatus)
          .filter((t) => {
            if (t.uid === uid || !t.isTyping || blockedSet.has(t.uid)) return false;
            const ms = t.updatedAt?.toMillis() ?? 0;
            return now - ms < 8000;
          });
        setTypingUsers(active);
      },
      () => {
        // Ignore typing indicator read failures
      }
    );

    return () => {
      unsubMsgs();
      unsubTyping();
    };
  }, [classId, selectedChatId, uid, blockedSet, onMarkChatRead]);

  // Unwrap group room key & compute DM safety fingerprint when selected chat changes
  useEffect(() => {
    if (!uid || !selectedChat) {
      setGroupRoomKey(null);
      setSafetyCode('');
      setSafetyVerified(false);
      setDecryptedMap({});
      setDecryptedPhotoMap({});
      return;
    }
    setDecryptedMap({});
    setDecryptedPhotoMap({});
    let active = true;
    if (selectedChat.type === 'group') {
      unwrapGroupKey(uid, selectedChat.id, selectedChat.encryptedKeys?.[uid] ?? null)
        .then((key) => {
          if (active) setGroupRoomKey(key);
        })
        .catch(() => {
          if (active) setGroupRoomKey(null);
        });
      setSafetyCode('');
      setSafetyVerified(false);
    } else if (selectedChat.type === 'dm') {
      setGroupRoomKey(null);
      const myPub = profile?.e2eePublicKey || getStoredPublicKey(uid);
      const peerPub = dmOtherMember?.e2eePublicKey ?? '';
      if (myPub && peerPub) {
        computeSafetyNumber(myPub, peerPub)
          .then((code) => {
            if (!active) return;
            setSafetyCode(code);
            setSafetyVerified(isSafetyVerified(uid, dmOtherMember?.uid ?? '', code));
          })
          .catch(() => {});
      } else {
        setSafetyCode('');
        setSafetyVerified(false);
      }
    } else {
      setGroupRoomKey(null);
      setSafetyCode('');
      setSafetyVerified(false);
    }
    return () => {
      active = false;
    };
  }, [uid, selectedChat?.id, selectedChat?.type, selectedChat?.encryptedKeys, dmOtherMember?.uid, dmOtherMember?.e2eePublicKey, profile?.e2eePublicKey]);

  // Decrypt any encrypted messages & photos in the active conversation
  useEffect(() => {
    if (!uid || !selectedChat || messages.length === 0) return;
    const encrypted = messages.filter(
      (m) => !m.deleted && ((m.isEncrypted && m.ciphertext && m.iv) || (m.encryptedPhoto && m.photoIv))
    );
    if (encrypted.length === 0) return;
    let active = true;
    (async () => {
      const updates: Record<string, string> = {};
      const photoUpdates: Record<string, string> = {};
      const otherPeerUid =
        selectedChat.type === 'dm'
          ? (selectedChat.participantIds.find((id) => id !== uid) ?? dmOtherMember?.uid ?? '')
          : '';
      const fallbackGroupKey =
        selectedChat.type === 'group' ? await deriveGroupFallbackKey(selectedChat.id) : null;

      for (const m of encrypted) {
        if (!active) return;
        const aad = `${selectedChat.id}|${m.senderId}`;
        if (m.isEncrypted && m.ciphertext && m.iv) {
          let plain: string | null = null;
          if (selectedChat.type === 'dm') {
            if (m.encVersion === 4) {
              plain = await decryptDmWithSharedRoom(
                uid,
                otherPeerUid,
                selectedChat.id,
                m.ciphertext,
                m.iv,
                aad
              );
            }
            if (plain === null) {
              plain = await decryptDmMessage(
                uid,
                dmOtherMember?.e2eePublicKey ?? '',
                m.ciphertext,
                m.iv,
                m.senderPub,
                m.encVersion,
                aad
              );
            }
            if (plain === null) {
              plain = await decryptDmWithSharedRoom(
                uid,
                otherPeerUid,
                selectedChat.id,
                m.ciphertext,
                m.iv,
                aad
              );
            }
          } else if (selectedChat.type === 'group') {
            if (groupRoomKey) {
              plain = await decryptGroupMessage(groupRoomKey, m.ciphertext, m.iv, aad);
            }
            if (plain === null && fallbackGroupKey) {
              plain = await decryptGroupMessage(fallbackGroupKey, m.ciphertext, m.iv, aad);
            }
          }
          updates[m.id] =
            plain !== null
              ? plain
              : '🔒 Encrypted on an earlier unbacked device — ask sender to resend';
        }
        if (m.encryptedPhoto && m.photoIv) {
          let photo: string | null = null;
          if (selectedChat.type === 'dm') {
            if (m.encVersion === 4) {
              photo = await decryptDmPhotoWithSharedRoom(
                uid,
                otherPeerUid,
                selectedChat.id,
                m.encryptedPhoto,
                m.photoIv,
                aad
              );
            }
            if (!photo) {
              photo = await decryptDmPhoto(
                uid,
                dmOtherMember?.e2eePublicKey ?? '',
                m.encryptedPhoto,
                m.photoIv,
                m.senderPub,
                aad
              );
            }
            if (!photo) {
              photo = await decryptDmPhotoWithSharedRoom(
                uid,
                otherPeerUid,
                selectedChat.id,
                m.encryptedPhoto,
                m.photoIv,
                aad
              );
            }
          } else if (selectedChat.type === 'group') {
            if (groupRoomKey) {
              photo = await decryptGroupPhoto(groupRoomKey, m.encryptedPhoto, m.photoIv, aad);
            }
            if (!photo && fallbackGroupKey) {
              photo = await decryptGroupPhoto(fallbackGroupKey, m.encryptedPhoto, m.photoIv, aad);
            }
          }
          if (photo) photoUpdates[m.id] = photo;
        }
      }
      if (active && Object.keys(updates).length > 0) {
        setDecryptedMap((prev) => ({ ...prev, ...updates }));
      }
      if (active && Object.keys(photoUpdates).length > 0) {
        setDecryptedPhotoMap((prev) => ({ ...prev, ...photoUpdates }));
      }
    })().catch(() => {});
    return () => {
      active = false;
    };
  }, [uid, selectedChat?.id, selectedChat?.type, selectedChat?.participantIds, messages, dmOtherMember?.uid, dmOtherMember?.e2eePublicKey, groupRoomKey]);

  // Scroll only the inner timeline container (never yanking outer page viewport down)
  useEffect(() => {
    const el = timelineScrollRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: prevMsgCountRef.current > 0 ? 'smooth' : 'auto' });
    }
    if (prevMsgCountRef.current > 0 && messages.length > prevMsgCountRef.current) {
      const latest = messages[messages.length - 1];
      if (latest && latest.senderId !== uid) playReceive();
    }
    prevMsgCountRef.current = messages.length;
  }, [messages.length, selectedChatId, uid]);

  const setTypingState = async (isTyping: boolean) => {
    if (!classId || !selectedChatId || !uid || !profile || !canPost) return;
    if (profile.hideTypingIndicator && isTyping) return;
    try {
      await setDoc(doc(db, 'classes', classId, 'chats', selectedChatId, 'typing', uid), {
        uid,
        displayName: profile.displayName,
        isTyping,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Ephemeral typing failure shouldn't interrupt chat
    }
  };

  const handleDraftChange = (val: string) => {
    setDraft(val);
    if (selectedChatId) {
      try {
        if (val) window.localStorage.setItem(`madss_draft_${selectedChatId}`, val);
        else window.localStorage.removeItem(`madss_draft_${selectedChatId}`);
      } catch {
        // ignore storage quota errors
      }
    }
    const now = Date.now();
    if (val.trim().length > 0 && now - lastTypingWriteRef.current > 2000) {
      lastTypingWriteRef.current = now;
      setTypingState(true);
    }
    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    typingTimerRef.current = window.setTimeout(() => {
      setTypingState(false);
    }, 3200);
  };

  const handlePickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    setCompressing(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setPhotoDataUrl(dataUrl);
      setPendingMemeMeta(null);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Could not compress photo.');
    } finally {
      setCompressing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handlePickAnyFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    if (file.type.startsWith('image/')) {
      setCompressing(true);
      try {
        const dataUrl = await compressImageToDataUrl(file);
        setPhotoDataUrl(dataUrl);
        setPendingMemeMeta(null);
        setPendingFile(null);
      } catch (err) {
        setPhotoError(err instanceof Error ? err.message : 'Could not process image.');
      } finally {
        setCompressing(false);
      }
      if (anyFileInputRef.current) anyFileInputRef.current.value = '';
      return;
    }
    if (file.size > MAX_ATTACHMENT_FILE_BYTES) {
      setPhotoError(`File is too large (${Math.round(file.size / 1024)} KB). Max attachment size is ${Math.round(MAX_ATTACHMENT_FILE_BYTES / 1024)} KB.`);
      if (anyFileInputRef.current) anyFileInputRef.current.value = '';
      return;
    }
    setCompressing(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.readAsDataURL(file);
      });
      if (dataUrl.length > MAX_ATTACHMENT_DATA_URL_LENGTH) {
        throw new Error('Encoded file exceeded cloud limit.');
      }
      setPendingFile({
        name: file.name.slice(0, 120),
        type: (file.type || 'application/octet-stream').slice(0, 80),
        size: file.size,
        dataUrl,
      });
      playTap();
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Failed to attach file.');
    } finally {
      setCompressing(false);
      if (anyFileInputRef.current) anyFileInputRef.current.value = '';
    }
  };

  const handleSendGif = async (gifId: string, label: string, gifUrl?: string) => {
    if (!profile || !selectedChat || !canPost || sending) return;
    setSending(true);
    setMsgError(null);
    setShowGifPicker(false);
    const msgId = generateId('msg');
    const now = serverTimestamp();
    try {
      const autoDel = privateData?.autoDeleteChats;
      const expiresAtMs =
        autoDel === '24h'
          ? Date.now() + 24 * 60 * 60 * 1000
          : autoDel === '7d'
            ? Date.now() + 7 * 24 * 60 * 60 * 1000
            : undefined;
      const msgPayload: Record<string, unknown> = {
        id: msgId,
        chatId: selectedChat.id,
        classId,
        senderId: profile.uid,
        senderName: profile.displayName,
        senderAvatarId: profile.avatarId,
        senderRole: profile.role,
        text: gifUrl || label,
        photoDataUrl: '',
        msgKind: 'gif',
        gifId: gifId.slice(0, 40),
        replyToId: replyTo?.id ?? '',
        replyToSender: replyTo?.senderName ?? '',
        replyToSnippet: replyTo ? (replyTo.text || 'Media').slice(0, 120) : '',
        reactions: {},
        readBy: [profile.uid],
        deleted: false,
        createdAt: now,
        updatedAt: now,
      };
      if (expiresAtMs) msgPayload.expiresAtMs = expiresAtMs;
      const batch = writeBatch(db);
      batch.set(doc(db, 'classes', classId, 'chats', selectedChat.id, 'messages', msgId), msgPayload);
      batch.update(doc(db, 'classes', classId, 'chats', selectedChat.id), {
        lastMessageText: `🎞️ GIF · ${label}`,
        lastMessageSenderId: profile.uid,
        lastMessageAt: now,
        updatedAt: now,
      });
      await batch.commit();
      playSend();
      setReplyTo(null);
      onMarkChatRead(selectedChat.id);
      onMarkMissionStep('sentMessage');
    } catch (err) {
      const info = handleFirestoreError(
        err,
        OperationType.WRITE,
        `classes/${classId}/chats/${selectedChat.id}/messages/${msgId}`
      );
      setMsgError(info.error);
    } finally {
      setSending(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !selectedChat || !canPost) return;
    const text = draft.trim().slice(0, 1500);
    if (!text && !photoDataUrl && !pendingFile) return;

    setSending(true);
    setMsgError(null);
    const msgId = generateId('msg');
    const now = serverTimestamp();

    try {
      let msgTextField = text;
      let storedPhotoUrl = photoDataUrl;
      let encFields: Record<string, unknown> = {};
      const defaultPreview = pendingMemeMeta
        ? '😂 Sent a Meme'
        : pendingFile
          ? `📎 ${pendingFile.name}`
          : 'Sent a photo';
      let preview = (text || defaultPreview).slice(0, 200);
      const aad = `${selectedChat.id}|${profile.uid}`;

      const peerUidForDm =
        selectedChat.type === 'dm'
          ? (selectedChat.participantIds.find((id) => id !== profile.uid) ?? dmOtherMember?.uid ?? '')
          : '';

      if (selectedChat.type === 'dm') {
        const useStrictEcdh = strictDeviceE2ee && Boolean(dmOtherMember?.e2eePublicKey);
        if (text) {
          const enc = useStrictEcdh && dmOtherMember?.e2eePublicKey
            ? await encryptDmMessage(profile.uid, dmOtherMember.e2eePublicKey, text, aad)
            : await encryptDmWithSharedRoom(profile.uid, peerUidForDm, selectedChat.id, text, aad);
          if (enc) {
            encFields = {
              ...encFields,
              isEncrypted: true,
              encVersion: enc.encVersion,
              ciphertext: enc.ciphertext,
              iv: enc.iv,
              senderPub: enc.senderPub,
            };
            msgTextField = '🔒 Encrypted message';
            preview = '🔒 Encrypted message';
          }
        }
        if (photoDataUrl) {
          const encPhoto = useStrictEcdh && dmOtherMember?.e2eePublicKey
            ? await encryptDmPhoto(profile.uid, dmOtherMember.e2eePublicKey, photoDataUrl, aad)
            : await encryptDmPhotoWithSharedRoom(profile.uid, peerUidForDm, selectedChat.id, photoDataUrl, aad);
          if (encPhoto && encPhoto.encryptedPhoto.length <= 520000) {
            encFields = {
              ...encFields,
              isEncrypted: true,
              encVersion: encPhoto.encVersion,
              encryptedPhoto: encPhoto.encryptedPhoto,
              photoIv: encPhoto.photoIv,
              senderPub: encPhoto.senderPub,
            };
            storedPhotoUrl = '';
            if (!text) preview = pendingMemeMeta ? '🔒 Encrypted meme' : '🔒 Encrypted photo';
          }
        }
      } else if (selectedChat.type === 'group') {
        let activeKey = strictDeviceE2ee ? groupRoomKey : await deriveGroupFallbackKey(selectedChat.id);
        if (strictDeviceE2ee && !activeKey) {
          const participants = selectedChat.participantIds.map((id) => ({
            uid: id,
            publicKey: id === profile.uid ? profile.e2eePublicKey : memberMap.get(id)?.e2eePublicKey,
          }));
          const created = await createWrappedGroupKeys(profile.uid, participants);
          if (created) {
            activeKey = created.rawKeyBase64;
            cacheGroupKey(profile.uid, selectedChat.id, activeKey);
            setGroupRoomKey(activeKey);
            await updateDoc(doc(db, 'classes', classId, 'chats', selectedChat.id), {
              encryptedKeys: created.encryptedKeys,
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
        }
        if (!activeKey) {
          activeKey = await deriveGroupFallbackKey(selectedChat.id);
        }
        if (activeKey) {
          if (text) {
            const enc = await encryptGroupMessage(profile.uid, activeKey, text, aad);
            if (enc) {
              encFields = {
                ...encFields,
                isEncrypted: true,
                encVersion: enc.encVersion,
                ciphertext: enc.ciphertext,
                iv: enc.iv,
                senderPub: enc.senderPub,
              };
              msgTextField = '🔒 Encrypted message';
              preview = '🔒 Encrypted message';
            }
          }
          if (photoDataUrl) {
            const encPhoto = await encryptGroupPhoto(profile.uid, activeKey, photoDataUrl, aad);
            if (encPhoto && encPhoto.encryptedPhoto.length <= 520000) {
              encFields = {
                ...encFields,
                isEncrypted: true,
                encVersion: encPhoto.encVersion,
                encryptedPhoto: encPhoto.encryptedPhoto,
                photoIv: encPhoto.photoIv,
                senderPub: encPhoto.senderPub,
              };
              storedPhotoUrl = '';
              if (!text) preview = pendingMemeMeta ? '🔒 Encrypted meme' : '🔒 Encrypted photo';
            }
          }
        }
      }

      const replySnippet = replyTo
        ? replyTo.isEncrypted
          ? '🔒 Encrypted message'
          : (replyTo.text || (replyTo.attachmentName ? `📎 ${replyTo.attachmentName}` : replyTo.photoDataUrl || replyTo.encryptedPhoto ? 'Photo' : 'GIF')).slice(0, 120)
        : '';

      const autoDel = privateData?.autoDeleteChats;
      const expiresAtMs =
        autoDel === '24h'
          ? Date.now() + 24 * 60 * 60 * 1000
          : autoDel === '7d'
            ? Date.now() + 7 * 24 * 60 * 60 * 1000
            : undefined;

      const msgKind = pendingMemeMeta
        ? 'meme'
        : pendingFile
          ? 'file'
          : photoDataUrl
            ? 'photo'
            : 'text';

      const msgPayload: Record<string, unknown> = {
        id: msgId,
        chatId: selectedChat.id,
        classId,
        senderId: profile.uid,
        senderName: profile.displayName,
        senderAvatarId: profile.avatarId,
        senderRole: profile.role,
        text: msgTextField,
        photoDataUrl: storedPhotoUrl,
        msgKind,
        ...(pendingMemeMeta ? { memeTop: pendingMemeMeta.top, memeBottom: pendingMemeMeta.bottom } : {}),
        ...(pendingFile
          ? {
              attachmentName: pendingFile.name,
              attachmentType: pendingFile.type,
              attachmentSize: pendingFile.size,
              attachmentDataUrl: pendingFile.dataUrl,
            }
          : {}),
        ...encFields,
        replyToId: replyTo?.id ?? '',
        replyToSender: replyTo?.senderName ?? '',
        replyToSnippet: replySnippet,
        reactions: {},
        readBy: [profile.uid],
        deleted: false,
        createdAt: now,
        updatedAt: now,
      };
      if (expiresAtMs) {
        msgPayload.expiresAtMs = expiresAtMs;
      }

      const batch = writeBatch(db);
      batch.set(doc(db, 'classes', classId, 'chats', selectedChat.id, 'messages', msgId), msgPayload);

      batch.update(doc(db, 'classes', classId, 'chats', selectedChat.id), {
        lastMessageText: preview,
        lastMessageSenderId: profile.uid,
        lastMessageAt: now,
        updatedAt: now,
      });

      await batch.commit();
      if (text) {
        scanAndReportText({
          text,
          userUid: profile.uid,
          userName: profile.displayName,
          userEmail: privateData?.email ?? '',
          surface: selectedChat.type === 'dm' ? 'chat-dm' : `chat-${selectedChat.type}`,
        });
      }
      playSend();
      if (text && encFields.isEncrypted) {
        setDecryptedMap((prev) => ({ ...prev, [msgId]: text }));
      }
      if (photoDataUrl && encFields.encryptedPhoto) {
        setDecryptedPhotoMap((prev) => ({ ...prev, [msgId]: photoDataUrl }));
      }
      setDraft('');
      try {
        window.localStorage.removeItem(`madss_draft_${selectedChat.id}`);
      } catch {
        // ignore
      }
      setPhotoDataUrl('');
      setPendingMemeMeta(null);
      setPendingFile(null);
      setReplyTo(null);
      setTypingState(false);
      onMarkChatRead(selectedChat.id);
      onMarkMissionStep('sentMessage');
    } catch (err) {
      const info = handleFirestoreError(
        err,
        OperationType.WRITE,
        `classes/${classId}/chats/${selectedChat.id}/messages/${msgId}`
      );
      setMsgError(info.error);
    } finally {
      setSending(false);
    }
  };

  const handleToggleReaction = async (msg: ChatMessage, reactionKey: ReactionKey) => {
    if (!uid || !classId || !selectedChat) return;
    setReactionPickerFor(null);
    const currentReactions = msg.reactions ?? {};
    const list = Array.isArray(currentReactions[reactionKey]) ? currentReactions[reactionKey] : [];
    const nextList = list.includes(uid)
      ? list.filter((id) => id !== uid)
      : [...list, uid].slice(0, 60);

    const nextReactions: Record<string, string[]> = { ...currentReactions };
    if (nextList.length === 0) {
      delete nextReactions[reactionKey];
    } else {
      nextReactions[reactionKey] = nextList;
    }

    try {
      await updateDoc(doc(db, 'classes', classId, 'chats', selectedChat.id, 'messages', msg.id), {
        reactions: nextReactions,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `classes/${classId}/chats/${selectedChat.id}/messages/${msg.id}`);
    }
  };

  const handleDeleteMessage = async (msg: ChatMessage) => {
    if (!classId || !selectedChat) return;
    try {
      await updateDoc(doc(db, 'classes', classId, 'chats', selectedChat.id, 'messages', msg.id), {
        deleted: true,
        text: '',
        photoDataUrl: '',
        encryptedPhoto: '',
        photoIv: '',
        ciphertext: '',
        iv: '',
        senderPub: '',
        gifId: '',
        memeTop: '',
        memeBottom: '',
        attachmentName: '',
        attachmentType: '',
        attachmentSize: 0,
        attachmentDataUrl: '',
        updatedAt: serverTimestamp(),
      });
      showToast('Message removed');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `classes/${classId}/chats/${selectedChat.id}/messages/${msg.id}`);
    }
  };

  const handleDeleteChat = async (chat: Chat) => {
    if (!classId) return;
    try {
      await deleteDoc(doc(db, 'classes', classId, 'chats', chat.id));
      if (selectedChatId === chat.id) setSelectedChatId(null);
      showToast('Chat deleted');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `classes/${classId}/chats/${chat.id}`);
    }
  };

  const handleCreateChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !classId) return;
    setCreatingChat(true);
    setMsgError(null);

    try {
      if (newChatMode === 'dm') {
        const targetUid = selectedParticipants[0];
        if (!targetUid) throw new Error('Pick a classmate to message.');
        const target = memberMap.get(targetUid);
        if (target && !follow.canInteractWith(target.uid, target.role)) {
          const rel = follow.getRelation(target.uid, target.role);
          if (rel.incoming === 'pending' && rel.incomingReq) {
            await follow.acceptFollowRequest(rel.incomingReq);
            showToast(`Accepted ${target.displayName}!`);
          } else if (rel.outgoing === 'pending') {
            throw new Error(`Waiting for ${target.displayName} to accept your join request.`);
          } else {
            await follow.sendFollowRequest(target);
            throw new Error(`Join request sent to ${target.displayName}. Once accepted, you can chat & call!`);
          }
        }
        const dmKey = getDmKey(profile.uid, targetUid);
        const existingDm = chats.find((c) => c.type === 'dm' && c.dmKey === dmKey);
        if (existingDm) {
          setSelectedChatId(existingDm.id);
          setShowNewModal(false);
          setSelectedParticipants([]);
          setCreatingChat(false);
          return;
        }
        const chatId = `dm_${dmKey}`;
        const now = serverTimestamp();
        await setDoc(doc(db, 'classes', classId, 'chats', chatId), {
          id: chatId,
          classId,
          type: 'dm',
          title: target?.displayName ?? 'Classmate',
          description: '',
          createdBy: profile.uid,
          participantIds: [profile.uid, targetUid],
          dmKey,
          lastMessageText: '',
          lastMessageSenderId: '',
          lastMessageAt: now,
          createdAt: now,
          updatedAt: now,
        });
        setSelectedChatId(chatId);
      } else if (newChatMode === 'group') {
        const title = newTitle.trim().slice(0, 60);
        if (!title) throw new Error('Enter a group name.');
        const participants = Array.from(new Set([profile.uid, ...selectedParticipants])).slice(0, 60);
        const chatId = generateId('grp');
        const now = serverTimestamp();
        const keyParticipants = participants.map((id) => ({
          uid: id,
          publicKey: id === profile.uid ? profile.e2eePublicKey : memberMap.get(id)?.e2eePublicKey,
        }));
        await ensureUserKeyPair(profile.uid).catch(() => null);
        const wrapped = await createWrappedGroupKeys(profile.uid, keyParticipants);
        if (wrapped) {
          cacheGroupKey(profile.uid, chatId, wrapped.rawKeyBase64);
        }
        await setDoc(doc(db, 'classes', classId, 'chats', chatId), {
          id: chatId,
          classId,
          type: 'group',
          title,
          description: newDescription.trim().slice(0, 200),
          createdBy: profile.uid,
          participantIds: participants,
          dmKey: '',
          ...(wrapped ? { encryptedKeys: wrapped.encryptedKeys } : {}),
          lastMessageText: '🔒 Encrypted group created',
          lastMessageSenderId: profile.uid,
          lastMessageAt: now,
          createdAt: now,
          updatedAt: now,
        });
        setSelectedChatId(chatId);
      } else if (newChatMode === 'announcement' && isTeacher) {
        const title = newTitle.trim().slice(0, 60);
        if (!title) throw new Error('Enter a channel name.');
        const chatId = generateId('ann');
        const now = serverTimestamp();
        await setDoc(doc(db, 'classes', classId, 'chats', chatId), {
          id: chatId,
          classId,
          type: 'announcement',
          title,
          description: newDescription.trim().slice(0, 200) || 'Teachers only announcement channel.',
          createdBy: profile.uid,
          participantIds: [profile.uid],
          dmKey: '',
          lastMessageText: 'Announcement channel opened',
          lastMessageSenderId: profile.uid,
          lastMessageAt: now,
          createdAt: now,
          updatedAt: now,
        });
        setSelectedChatId(chatId);
      }

      setShowNewModal(false);
      setNewTitle('');
      setNewDescription('');
      setSelectedParticipants([]);
    } catch (err) {
      setMsgError(err instanceof Error ? err.message : 'Could not create chat.');
    } finally {
      setCreatingChat(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !classId || !reportTarget) return;
    setReportBusy(true);
    const id = generateId('rep');
    try {
      await setDoc(doc(db, 'classes', classId, 'reports', id), {
        id,
        classId,
        reporterId: profile.uid,
        targetUserId: reportTarget.userId,
        targetChatId: reportTarget.chatId,
        targetMessageId: reportTarget.messageId,
        reason: reportReason,
        details: reportDetails.trim().slice(0, 500),
        status: 'open',
        createdAt: serverTimestamp(),
      });
      setReportTarget(null);
      setReportDetails('');
      showToast('Report submitted for review');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `classes/${classId}/reports/${id}`);
    } finally {
      setReportBusy(false);
    }
  };

  const handleBlock = async (targetUid: string, targetName: string) => {
    const blockedNow = await toggleBlockUser(targetUid);
    if (blockedNow) {
      showToast(`${targetName} blocked`);
      if (selectedChat?.type === 'dm' && selectedChat.participantIds.includes(targetUid)) {
        setSelectedChatId(null);
      }
    }
  };

  const jumpToMessage = (id: string) => {
    const el = document.getElementById(`msg-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightedMsgId(id);
      setTimeout(() => setHighlightedMsgId(null), 1600);
    }
  };

  return (
    <div className="h-[calc(100dvh-var(--header-height,3.5rem)-var(--bottom-nav-height,4rem)-env(safe-area-inset-bottom,0px)-env(safe-area-inset-top,0px)-1.5rem)] lg:h-[calc(100dvh-5rem)] flex flex-col">
      {/* Split Master-Detail Container */}
      <div className="flex-1 min-h-0 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-sm">
        {/* Left Pane: Chat List */}
        <aside
          className={`lg:col-span-4 xl:col-span-4 flex flex-col min-h-0 border-r border-slate-200/80 dark:border-slate-800 ${
            selectedChatId ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h1 className="font-display text-xl font-bold">Chats</h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <span>{otherMembers.length + 1} members</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    {Math.max(uid ? 1 : 0, members.filter((m) => isMemberOnline(m)).length)} online
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setNewChatMode('dm');
                  setSelectedParticipants([]);
                  setNewTitle('');
                  setNewDescription('');
                  setShowNewModal(true);
                }}
                aria-label="Start new chat"
                className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl madss-gradient px-3.5 text-xs font-semibold text-white hover:opacity-95 transition-opacity whitespace-nowrap"
              >
                <MessageSquarePlus className="h-4 w-4" />
                New
              </button>
            </div>

            {/* Search Conversations */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={chatSearch}
                onChange={(e) => setChatSearch(e.target.value)}
                placeholder="Search chats or classmates…"
                className="w-full min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 pl-8 pr-3 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/40"
              />
            </div>

            {/* Interactive Filter Segmented Bar */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 overflow-x-auto">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'dm', label: 'Direct' },
                  { id: 'group', label: 'Groups' },
                  { id: 'announcement', label: 'Channels' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterType(tab.id)}
                  className={`flex-1 min-h-[34px] px-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    filterType === tab.id
                      ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-teal-300 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* WhatsApp-style Status Strip */}
          <div className="border-b border-slate-100 dark:border-slate-800/70">
            <StoryStrip
              compact
              profile={profile}
              stories={stories}
              onAddStory={() => setShowStoryComposer(true)}
              onOpenGroup={(groups, index) => setStoryViewerState({ groups, index })}
            />
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
            {visibleChats.length === 0 ? (
              <div className="p-8 text-center">
                <MessageSquarePlus className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600 mb-2" />
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No conversations yet</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {otherMembers.length === 0
                    ? 'Once other members sign in to MADSSAPP, you can message them here.'
                    : 'Tap New to start a 1:1 chat, group chat, or announcement channel.'}
                </p>
              </div>
            ) : (
              visibleChats.map((chat) => {
                const active = chat.id === selectedChatId;
                const unread = Boolean(unreadByChatId[chat.id]);
                const pinned = pinnedSet.has(chat.id);
                const displayTitle = getChatDisplayTitle(chat);
                const otherId = chat.type === 'dm' ? chat.participantIds.find((id) => id !== uid) : undefined;
                const otherMember = otherId ? memberMap.get(otherId) : undefined;
                return (
                  <div
                    key={chat.id}
                    className={`group flex items-center gap-2 pr-2 transition-colors ${
                      active
                        ? 'bg-indigo-50/80 dark:bg-indigo-950/35'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedChatId(chat.id)}
                      className="flex-1 min-w-0 text-left px-4 py-3.5 flex items-center gap-3"
                    >
                      <AvatarBadge
                        name={displayTitle}
                        avatarId={getChatAvatarId(chat)}
                        photoUrl={otherMember?.photoUrl}
                        statusEmoji={otherMember?.statusEmoji}
                        isOnline={Boolean(otherMember && isMemberOnline(otherMember))}
                        size="md"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold truncate text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                            {pinned && <Pin className="h-3 w-3 text-teal-600 dark:text-teal-400 shrink-0" />}
                            <span className="truncate">{displayTitle}</span>
                          </span>
                          <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                            {formatRelativeDate(chat.lastMessageAt)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <span
                            className={`text-xs text-slate-500 dark:text-slate-400 truncate ${
                              privateData?.blurPreviews ? 'blur-sm hover:blur-none transition-all' : ''
                            }`}
                          >
                            {chat.type === 'announcement' ? 'Channel · ' : chat.type === 'group' ? 'Group · ' : ''}
                            {chat.lastMessageText || 'No messages yet'}
                          </span>
                          {unread && (
                            <span className="shrink-0 min-w-[20px] h-5 px-1.5 rounded-full bg-teal-600 text-white text-[10px] font-bold flex items-center justify-center">
                              New
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const nowPinned = await togglePinnedChat(chat.id);
                        showToast(nowPinned ? 'Chat pinned' : 'Chat unpinned');
                      }}
                      title={pinned ? 'Unpin chat' : 'Pin chat'}
                      aria-label={pinned ? 'Unpin chat' : 'Pin chat'}
                      className={`h-8 w-8 shrink-0 rounded-lg flex items-center justify-center transition-opacity ${
                        pinned
                          ? 'text-teal-600 dark:text-teal-400 opacity-100'
                          : 'text-slate-400 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-slate-200/70 dark:hover:bg-slate-700'
                      }`}
                    >
                      <Pin className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Pane: Active Conversation */}
        <section
          className={`lg:col-span-8 xl:col-span-8 flex flex-col min-h-0 ${
            selectedChatId ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {!selectedChat ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="h-14 w-14 rounded-2xl madss-gradient-soft flex items-center justify-center mb-3">
                <Megaphone className="h-7 w-7 text-indigo-600 dark:text-teal-400" />
              </div>
              <h2 className="font-display text-lg font-bold">Select a conversation</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-xs">
                Messages stay strictly inside your verified class. Teachers moderate announcements and safety reports.
              </p>
            </div>
          ) : (
            <>
              {/* Conversation Header */}
              <header className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelectedChatId(null)}
                    aria-label="Back to chats"
                    className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedChat.type === 'dm') {
                        const otherId = selectedChat.participantIds.find((id) => id !== uid);
                        const m = otherId ? memberMap.get(otherId) : undefined;
                        if (m) setViewingMember(m);
                      }
                    }}
                    className={`flex items-center gap-3 min-w-0 text-left ${selectedChat.type === 'dm' ? 'hover:opacity-85' : 'cursor-default'}`}
                  >
                    <AvatarBadge
                      name={getChatDisplayTitle(selectedChat)}
                      avatarId={getChatAvatarId(selectedChat)}
                      photoUrl={dmOtherMember?.photoUrl}
                      frameId={dmOtherMember?.equippedFrame}
                      isOnline={Boolean(dmOtherMember && isMemberOnline(dmOtherMember))}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <h2 className="font-display text-sm sm:text-base font-bold truncate flex items-center gap-1.5">
                        <span className="truncate">{getChatDisplayTitle(selectedChat)}</span>
                        {selectedChat.type !== 'announcement' && (
                          <span
                            className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold shrink-0 ${
                              strictDeviceE2ee
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70'
                                : 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border border-cyan-200/80 dark:border-cyan-800/70'
                            }`}
                          >
                            <Lock className="h-2.5 w-2.5" />
                            {strictDeviceE2ee ? 'E2EE' : 'SYNCED'}
                          </span>
                        )}
                      </h2>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {typingUsers.length > 0
                          ? `${typingUsers.map((t) => t.displayName).join(', ')} typing…`
                          : selectedChat.type === 'announcement'
                            ? 'Broadcast channel · Only teachers post'
                            : selectedChat.type === 'group'
                              ? `${selectedChat.participantIds.length} participants · ${strictDeviceE2ee ? 'Device E2EE' : 'Cross-device synced'}`
                              : dmOtherMember && isMemberOnline(dmOtherMember)
                                ? `Online · ${strictDeviceE2ee ? 'Device E2EE' : 'Private & synced'}`
                                : dmOtherMember?.statusText || 'Tap name for profile'}
                      </p>
                    </div>
                  </button>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowMsgSearch((s) => !s)}
                    title="Search messages"
                    aria-label="Search messages"
                    className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl transition-colors ${
                      showMsgSearch
                        ? 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-teal-300'
                        : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Search className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setOnlyStarred((s) => !s)}
                    title="Starred messages"
                    aria-label="Filter starred messages"
                    className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl transition-colors ${
                      onlyStarred
                        ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400'
                        : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Star className={`h-4 w-4 ${onlyStarred ? 'fill-current' : ''}`} />
                  </button>
                  {selectedChat.type === 'group' && groupRoomKey && (
                    <button
                      type="button"
                      onClick={() => void handleSyncGroupKeys()}
                      disabled={syncingGroupKeys}
                      title="Sync group E2EE keys for all members"
                      className="min-h-[36px] px-2.5 flex items-center gap-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800/70 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 disabled:opacity-60"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${syncingGroupKeys ? 'animate-spin' : ''}`} />
                      <span className="hidden sm:inline">Sync Keys</span>
                    </button>
                  )}
                  {selectedChat.type !== 'announcement' && (
                    <button
                      type="button"
                      onClick={() => setShowE2eeModal(true)}
                      title="End-to-end encryption details"
                      aria-label="Encryption details"
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                    >
                      <ShieldCheck className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowWallpaperPicker((w) => !w)}
                    title="Chat wallpaper"
                    aria-label="Change chat wallpaper"
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Palette className="h-4 w-4" />
                  </button>
                  {selectedChat.type === 'dm' && (() => {
                    const otherId = selectedChat.participantIds.find((id) => id !== uid);
                    if (!otherId) return null;
                    const otherMember = memberMap.get(otherId);
                    const otherName = otherMember?.displayName ?? 'Classmate';
                    const otherCallsBlocked = otherMember?.allowCalls === 'nobody';
                    return (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            if (otherCallsBlocked) {
                              setMsgError(`${otherName} has turned off incoming calls.`);
                              return;
                            }
                            if (!canInteractInChat || !otherMember) {
                              setMsgError('Join each other first to unlock voice & video calls.');
                              return;
                            }
                            call.startCall(otherMember, 'audio').catch(() => {});
                          }}
                          title={otherCallsBlocked ? 'Calls disabled by user' : canInteractInChat ? 'Voice call' : 'Join each other to voice call'}
                          aria-label="Start voice call"
                          className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl transition-colors ${
                            canInteractInChat && otherMember && !otherCallsBlocked
                              ? 'bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/50'
                              : 'bg-slate-100 dark:bg-slate-800/70 text-slate-400 hover:text-slate-600'
                          }`}
                        >
                          <Phone className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (otherCallsBlocked) {
                              setMsgError(`${otherName} has turned off incoming calls.`);
                              return;
                            }
                            if (!canInteractInChat || !otherMember) {
                              setMsgError('Join each other first to unlock voice & video calls.');
                              return;
                            }
                            call.startCall(otherMember, 'video').catch(() => {});
                          }}
                          title={otherCallsBlocked ? 'Calls disabled by user' : canInteractInChat ? 'Video call' : 'Join each other to video call'}
                          aria-label="Start video call"
                          className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl transition-colors ${
                            canInteractInChat && otherMember && !otherCallsBlocked
                              ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50'
                              : 'bg-slate-100 dark:bg-slate-800/70 text-slate-400 hover:text-slate-600'
                          }`}
                        >
                          <Video className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setReportTarget({
                              userId: otherId,
                              userName: otherName,
                              chatId: selectedChat.id,
                              messageId: '',
                            })
                          }
                          title="Report user"
                          aria-label="Report user"
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                        >
                          <Flag className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleBlock(otherId, otherName)}
                          title="Block user"
                          aria-label="Block user"
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        >
                          <Ban className="h-4 w-4" />
                        </button>
                      </>
                    );
                  })()}
                  {(isTeacher || selectedChat.createdBy === uid) && selectedChat.id !== 'class-announcements' && (
                    <button
                      type="button"
                      onClick={() => handleDeleteChat(selectedChat)}
                      title="Delete chat"
                      aria-label="Delete chat"
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </header>

              {/* In-Chat Search or Wallpaper Bar */}
              {showMsgSearch && (
                <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2">
                  <Search className="h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={msgSearch}
                    onChange={(e) => setMsgSearch(e.target.value)}
                    placeholder="Search in this conversation…"
                    className="flex-1 text-xs bg-transparent focus:outline-none"
                  />
                  {msgSearch && (
                    <button type="button" onClick={() => setMsgSearch('')} className="text-xs text-slate-400 hover:text-slate-600">
                      Clear
                    </button>
                  )}
                </div>
              )}

              {showWallpaperPicker && (
                <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2 overflow-x-auto">
                  <span className="text-[11px] font-semibold text-slate-500 shrink-0">Wallpaper:</span>
                  {CHAT_WALLPAPERS.map((wp) => (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => {
                        setChatWallpaper(wp.id as ChatWallpaperId).catch(() => {});
                        setShowWallpaperPicker(false);
                      }}
                      className={`shrink-0 px-3 py-1 rounded-xl text-xs font-medium border transition-colors ${
                        activeWallpaper.id === wp.id
                          ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-teal-300'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {wp.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Messages Timeline */}
              <div
                ref={timelineScrollRef}
                className={`flex-1 overflow-y-auto overscroll-contain p-4 space-y-3 ${activeWallpaper.className}`}
              >
                {msgLoading ? (
                  <div className="space-y-3">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className={`h-12 w-2/3 rounded-2xl bg-slate-200/70 dark:bg-slate-800 animate-pulse ${i % 2 === 1 ? 'ml-auto' : ''}`} />
                    ))}
                  </div>
                ) : filteredMessages.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                    {onlyStarred
                      ? 'No starred messages in this chat yet.'
                      : msgSearch.trim()
                        ? 'No messages match your search.'
                        : canPost
                          ? 'No messages yet. Say hello to start the conversation!'
                          : 'No announcements posted in this channel yet.'}
                  </div>
                ) : (
                  filteredMessages.map((msg) => {
                    const mine = msg.senderId === uid;
                    const starred = starredSet.has(msg.id);
                    const readByOthers = msg.readBy.some((id) => id !== msg.senderId);
                    const reactionEntries = Object.entries(msg.reactions ?? {}).filter(
                      ([, users]) => Array.isArray(users) && users.length > 0
                    );
                    const canDeleteMsg = mine || isTeacher;

                    return (
                      <div
                        key={msg.id}
                        id={`msg-${msg.id}`}
                        className={`flex flex-col ${mine ? 'items-end' : 'items-start'} transition-colors ${
                          highlightedMsgId === msg.id ? 'bg-amber-200/30 dark:bg-amber-500/15 -mx-2 px-2 py-1 rounded-2xl' : ''
                        }`}
                      >
                        <div className={`group flex items-end gap-2 max-w-[88%] sm:max-w-[72%] ${mine ? 'flex-row-reverse' : 'flex-row'}`}>
                          {!mine && selectedChat.type !== 'dm' && (
                            <AvatarBadge name={msg.senderName} avatarId={msg.senderAvatarId} size="xs" className="mb-1" />
                          )}
                          <div
                            className={`rounded-2xl px-3.5 py-2.5 shadow-sm ${
                              msg.deleted
                                ? 'bg-slate-100 dark:bg-slate-800/70 text-slate-400 italic border border-slate-200 dark:border-slate-700'
                                : mine
                                  ? 'madss-bubble-me text-white rounded-br-md'
                                  : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200/80 dark:border-slate-800 rounded-bl-md'
                            }`}
                          >
                            {!mine && selectedChat.type !== 'dm' && !msg.deleted && (
                              <p className="text-[11px] font-semibold text-indigo-700 dark:text-teal-300 mb-0.5">
                                {msg.senderName}
                                {msg.senderRole === 'teacher' ? ' · Teacher' : ''}
                              </p>
                            )}

                            {!msg.deleted && msg.replyToId && (
                              <button
                                type="button"
                                onClick={() => jumpToMessage(msg.replyToId)}
                                className={`mb-2 block w-full text-left rounded-xl px-2.5 py-1.5 text-[11px] ${
                                  mine
                                    ? 'bg-white/15 text-blue-50'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                                }`}
                              >
                                <span className="font-semibold block">{msg.replyToSender}</span>
                                <span className="truncate block opacity-85">{msg.replyToSnippet}</span>
                              </button>
                            )}

                            {msg.deleted ? (
                              <p className="text-xs">Message removed</p>
                            ) : (
                              <>
                                {msg.msgKind === 'gif' && msg.gifId && (
                                  <div className="mb-1.5">
                                    <AnimatedGifSticker
                                      gifId={msg.gifId}
                                      gifUrl={msg.text && msg.text.startsWith('http') ? msg.text : undefined}
                                      caption={msg.text && !msg.text.startsWith('http') ? msg.text : undefined}
                                    />
                                  </div>
                                )}
                                {(msg.photoDataUrl || decryptedPhotoMap[msg.id]) && (
                                  <div className="mb-2">
                                    {msg.msgKind === 'meme' && (
                                      <span className="inline-block mb-1 rounded-md bg-amber-400/20 border border-amber-400/40 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-amber-300">
                                        MEME
                                      </span>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => setLightboxUrl(decryptedPhotoMap[msg.id] || msg.photoDataUrl)}
                                      className="block overflow-hidden rounded-xl"
                                    >
                                      <img
                                        src={decryptedPhotoMap[msg.id] || msg.photoDataUrl}
                                        alt={msg.msgKind === 'meme' ? 'Shared meme' : 'Shared class photo'}
                                        className="max-h-60 w-auto rounded-xl object-cover"
                                      />
                                    </button>
                                  </div>
                                )}
                                {!msg.photoDataUrl && msg.encryptedPhoto && !decryptedPhotoMap[msg.id] && (
                                  <p className="text-[11px] italic opacity-75 mb-1">🔒 Photo locked on sender device — ask them to resend</p>
                                )}
                                {msg.attachmentDataUrl && (
                                  <div
                                    className={`mb-2 rounded-xl border p-2.5 space-y-1.5 ${
                                      mine
                                        ? 'bg-white/15 border-white/25 text-white'
                                        : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                                    }`}
                                  >
                                    {msg.attachmentType?.startsWith('audio/') && (
                                      <audio
                                        controls
                                        src={msg.attachmentDataUrl}
                                        className="w-full h-8 max-w-[240px]"
                                      />
                                    )}
                                    <div className="flex items-center justify-between gap-2">
                                      <div className="flex items-center gap-2 min-w-0">
                                        <FileText className="h-4 w-4 shrink-0" />
                                        <div className="min-w-0">
                                          <p className="text-xs font-bold truncate max-w-[160px]">
                                            {msg.attachmentName || 'Attachment'}
                                          </p>
                                          {msg.attachmentSize ? (
                                            <p className="text-[10px] opacity-75">
                                              {Math.max(1, Math.round(msg.attachmentSize / 1024))} KB
                                            </p>
                                          ) : null}
                                        </div>
                                      </div>
                                      <a
                                        href={msg.attachmentDataUrl}
                                        download={msg.attachmentName || 'madss-file'}
                                        className={`h-7 px-2.5 rounded-lg text-[10px] font-extrabold inline-flex items-center gap-1 shrink-0 ${
                                          mine
                                            ? 'bg-white text-slate-900'
                                            : 'bg-indigo-600 text-white'
                                        }`}
                                      >
                                        <Download className="h-3 w-3" /> Save
                                      </a>
                                    </div>
                                  </div>
                                )}
                                {msg.text && !(msg.msgKind === 'gif' && /^https?:\/\//i.test(msg.text.trim())) && (
                                  <p className={msg.msgKind === 'gif' ? 'text-xs font-bold opacity-90' : 'text-sm whitespace-pre-wrap break-words leading-relaxed'}>
                                    {getMessageDisplayText(msg)}
                                  </p>
                                )}
                              </>
                            )}

                            <div className={`mt-1 flex items-center justify-end gap-1 text-[10px] tabular-nums ${mine ? 'text-blue-100/85' : 'text-slate-400'}`}>
                              {msg.isEncrypted && !msg.deleted && (
                                <Lock className="h-2.5 w-2.5 opacity-85" aria-label="End-to-end encrypted" />
                              )}
                              {starred && <Star className="h-3 w-3 text-amber-300 fill-amber-300" aria-label="Starred" />}
                              <span>{formatTimeShort(msg.createdAt)}</span>
                              {mine && !msg.deleted && (
                                readByOthers ? (
                                  <CheckCheck className="h-3.5 w-3.5 text-teal-200" aria-label="Read" />
                                ) : (
                                  <Check className="h-3.5 w-3.5 opacity-80" aria-label="Sent" />
                                )
                              )}
                            </div>
                          </div>

                          {/* Hover / Tap Quick Actions */}
                          {!msg.deleted && (
                            <div className="flex items-center gap-0.5 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                              <button
                                type="button"
                                onClick={() => setReactionPickerFor(reactionPickerFor === msg.id ? null : msg.id)}
                                aria-label="Add reaction"
                                className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-amber-500"
                              >
                                <Smile className="h-3.5 w-3.5" />
                              </button>
                              {canPost && (
                                <button
                                  type="button"
                                  onClick={() => setReplyTo(msg)}
                                  aria-label="Reply"
                                  className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-indigo-600"
                                >
                                  <Reply className="h-3.5 w-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={async () => {
                                  const nowStarred = await toggleStarredMessage(msg.id);
                                  showToast(nowStarred ? 'Message starred' : 'Star removed');
                                }}
                                aria-label="Star message"
                                className={`h-7 w-7 flex items-center justify-center rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 ${starred ? 'text-amber-500' : 'text-slate-400 hover:text-amber-500'}`}
                              >
                                <Star className={`h-3.5 w-3.5 ${starred ? 'fill-current' : ''}`} />
                              </button>
                              {getMessageDisplayText(msg) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard?.writeText(getMessageDisplayText(msg)).catch(() => {});
                                    showToast('Copied text');
                                  }}
                                  aria-label="Copy message"
                                  className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-indigo-600"
                                >
                                  <Copy className="h-3.5 w-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setForwardMsg(msg)}
                                aria-label="Forward message"
                                className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-teal-600"
                              >
                                <Forward className="h-3.5 w-3.5" />
                              </button>
                              {!mine && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setReportTarget({
                                      userId: msg.senderId,
                                      userName: msg.senderName,
                                      chatId: selectedChat.id,
                                      messageId: msg.id,
                                    })
                                  }
                                  aria-label="Report message"
                                  className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 hover:text-amber-600"
                                >
                                  <Flag className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {canDeleteMsg && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteMessage(msg)}
                                  aria-label="Delete message"
                                  className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Inline Reaction Picker */}
                        {reactionPickerFor === msg.id && (
                          <div className="mt-1 flex items-center gap-1 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-1 shadow-md">
                            {REACTION_OPTIONS.map((opt) => (
                              <button
                                key={opt.key}
                                type="button"
                                aria-label={opt.label}
                                onClick={() => handleToggleReaction(msg, opt.key)}
                                className="h-8 w-8 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-center text-base transition-transform hover:scale-110"
                              >
                                {opt.emoji}
                              </button>
                            ))}
                          </div>
                        )}

                        {/* Reaction Chips */}
                        {reactionEntries.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {reactionEntries.map(([key, users]) => {
                              const opt = REACTION_OPTIONS.find((r) => r.key === key);
                              if (!opt) return null;
                              const active = users.includes(uid);
                              return (
                                <button
                                  key={key}
                                  type="button"
                                  onClick={() => handleToggleReaction(msg, key as ReactionKey)}
                                  className={`px-2 py-0.5 rounded-full text-xs inline-flex items-center gap-1 border transition-colors ${
                                    active
                                      ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-teal-300'
                                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                                  }`}
                                >
                                  <span>{opt.emoji}</span>
                                  <span className="tabular-nums font-medium">{users.length}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              {(msgError || photoError) && (
                <div className="px-4 py-2 bg-rose-50 dark:bg-rose-950/50 text-xs text-rose-700 dark:text-rose-300 border-t border-rose-200 dark:border-rose-800">
                  {photoError ?? msgError}
                </div>
              )}

              {/* Composer Area */}
              {canPost ? (
                <form onSubmit={handleSend} className="p-3 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
                  {replyTo && (
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs">
                      <div className="min-w-0">
                        <span className="font-semibold text-indigo-700 dark:text-teal-300">
                          Replying to {replyTo.senderName}
                        </span>
                        <p className="truncate text-slate-600 dark:text-slate-300">
                          {getMessageDisplayText(replyTo) || 'Photo'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setReplyTo(null)}
                        aria-label="Cancel reply"
                        className="h-7 w-7 flex items-center justify-center rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}

                  {photoDataUrl && (
                    <div className="relative inline-block">
                      <img
                        src={photoDataUrl}
                        alt="Selected upload preview"
                        className="h-20 w-auto rounded-xl object-cover border border-slate-200 dark:border-slate-700"
                      />
                      {pendingMemeMeta && (
                        <span className="absolute bottom-1 left-1 rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-black text-amber-300">
                          MEME
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoDataUrl('');
                          setPendingMemeMeta(null);
                        }}
                        aria-label="Remove photo"
                        className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-slate-900 text-white flex items-center justify-center"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  {pendingFile && (
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 px-3 py-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="h-4 w-4 text-indigo-600 dark:text-cyan-400 shrink-0" />
                        <span className="font-bold truncate">{pendingFile.name}</span>
                        <span className="text-[10px] text-slate-500 shrink-0">
                          ({Math.max(1, Math.round(pendingFile.size / 1024))} KB)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPendingFile(null)}
                        aria-label="Remove attachment"
                        className="h-6 w-6 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 flex items-center justify-center"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  {showEmojiPicker && (
                    <div className="flex items-center gap-1 overflow-x-auto pb-1">
                      {QUICK_EMOJIS.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => handleDraftChange(draft + em)}
                          className="h-9 w-9 shrink-0 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-base flex items-center justify-center"
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  )}

                  {showGifPicker && (
                    <div className="rounded-2xl overflow-hidden border border-cyan-500/40 shadow-2xl">
                      <TenorGifPicker
                        onSelectGif={(id, label, url) => void handleSendGif(id, label, url)}
                        onClose={() => setShowGifPicker(false)}
                      />
                    </div>
                  )}

                  <div className="flex items-center gap-1.5">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePickPhoto}
                      className="hidden"
                    />
                    <input
                      ref={anyFileInputRef}
                      type="file"
                      onChange={handlePickAnyFile}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setShowEmojiPicker((p) => !p);
                        setShowGifPicker(false);
                      }}
                      aria-label="Quick emoji picker"
                      title="Emoji"
                      className={`min-h-[42px] min-w-[40px] shrink-0 flex items-center justify-center rounded-xl transition-colors ${
                        showEmojiPicker
                          ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      <Smile className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowGifPicker((g) => !g);
                        setShowEmojiPicker(false);
                      }}
                      aria-label="GIF stickers"
                      title="Send animated GIF sticker"
                      className={`min-h-[42px] px-2.5 shrink-0 flex items-center justify-center rounded-xl text-[11px] font-black transition-colors ${
                        showGifPicker
                          ? 'bg-cyan-500 text-slate-950'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      <Film className="h-3.5 w-3.5 mr-1" /> GIF
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowMemeMaker(true)}
                      aria-label="Meme studio"
                      title="Create and attach a Meme"
                      className="min-h-[42px] px-2.5 shrink-0 flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-black transition-colors"
                    >
                      <Sparkles className="h-3.5 w-3.5 mr-1 text-fuchsia-500" /> Meme
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={compressing}
                      aria-label="Attach photo"
                      title="Attach compressed photo (under 360 KB)"
                      className="min-h-[42px] min-w-[40px] shrink-0 flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                    >
                      {compressing ? (
                        <span className="h-4 w-4 rounded-full border-2 border-slate-400 border-t-indigo-600 animate-spin" />
                      ) : (
                        <ImageIcon className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => anyFileInputRef.current?.click()}
                      disabled={compressing}
                      aria-label="Attach any file"
                      title="Attach any file (PDF, audio, ZIP, doc up to 250 KB)"
                      className="min-h-[42px] min-w-[40px] shrink-0 flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                    >
                      <Paperclip className="h-4 w-4" />
                    </button>
                    <input
                      type="text"
                      maxLength={1500}
                      value={draft}
                      onChange={(e) => handleDraftChange(e.target.value)}
                      placeholder={
                        selectedChat.type === 'announcement'
                          ? 'Post an announcement to the whole class…'
                          : 'Message, GIF, meme, or file…'
                      }
                      className="flex-1 min-w-0 min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500"
                    />
                    <button
                      type="submit"
                      disabled={sending || (!draft.trim() && !photoDataUrl && !pendingFile)}
                      aria-label="Send message"
                      className="min-h-[42px] min-w-[42px] shrink-0 flex items-center justify-center rounded-xl madss-gradient text-white hover:opacity-95 disabled:opacity-50 transition-opacity"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              ) : selectedChat.type === 'dm' && dmOtherMember && !canInteractInChat && dmRelation ? (
                <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/80 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {dmRelation.outgoing === 'accepted' && dmRelation.incoming === 'pending'
                      ? `You joined ${dmOtherMember.displayName}. Accept their request to join each other and unlock chat & calls!`
                      : dmRelation.outgoing === 'accepted'
                        ? `Joined ✓ — Waiting for ${dmOtherMember.displayName} to join you back to unlock chat & calls.`
                        : dmRelation.incoming === 'accepted' && dmRelation.outgoing !== 'pending'
                          ? `${dmOtherMember.displayName} joined you! Join back to unlock chat, voice call & video call.`
                          : dmRelation.incoming === 'pending'
                            ? `${dmOtherMember.displayName} sent you a join request. Accept & join back to chat and call.`
                            : dmRelation.outgoing === 'pending'
                              ? `Join request sent. Both of you need to join each other to chat & call.`
                              : `Join each other to chat, voice call & video call with ${dmOtherMember.displayName}.`}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {dmRelation.incoming === 'pending' && dmRelation.incomingReq && (
                      <button
                        type="button"
                        onClick={() => follow.acceptFollowRequest(dmRelation.incomingReq!).catch(() => {})}
                        className="min-h-[36px] px-4 rounded-xl madss-gradient text-white text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Accept Request
                      </button>
                    )}
                    {dmRelation.outgoing !== 'accepted' && dmRelation.outgoing !== 'pending' && (
                      <button
                        type="button"
                        onClick={() => follow.sendFollowRequest(dmOtherMember).catch(() => {})}
                        className="min-h-[36px] px-4 rounded-xl madss-gradient text-white text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        {dmRelation.incoming === 'accepted' ? 'Join Back' : 'Send Join Request'}
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/80 text-center text-xs text-slate-500 dark:text-slate-400">
                  Only teachers can post in this announcement channel. You can still react to updates.
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* New Chat Modal */}
      <AnimatePresence>
        {showNewModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 overflow-y-auto overscroll-contain flex items-start sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-4"
            onClick={() => setShowNewModal(false)}
          >
            <motion.form
              initial={{ y: 28, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleCreateChat}
              className="my-auto w-full sm:max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 max-h-[calc(100dvh-2rem)] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold">Start Conversation</h3>
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  aria-label="Close"
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setNewChatMode('dm');
                    setSelectedParticipants([]);
                  }}
                  className={`flex-1 min-h-[36px] rounded-lg text-xs font-semibold ${
                    newChatMode === 'dm' ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-teal-300 shadow-sm' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Direct
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNewChatMode('group');
                    setSelectedParticipants([]);
                  }}
                  className={`flex-1 min-h-[36px] rounded-lg text-xs font-semibold ${
                    newChatMode === 'group' ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-teal-300 shadow-sm' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Group
                </button>
                {isTeacher && (
                  <button
                    type="button"
                    onClick={() => setNewChatMode('announcement')}
                    className={`flex-1 min-h-[36px] rounded-lg text-xs font-semibold ${
                      newChatMode === 'announcement' ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Channel
                  </button>
                )}
              </div>

              {newChatMode !== 'dm' && (
                <>
                  <div>
                    <label className="block text-xs font-medium mb-1 text-slate-600 dark:text-slate-300">
                      {newChatMode === 'group' ? 'Group Name' : 'Channel Name'}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={60}
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder={newChatMode === 'group' ? 'e.g. Science Project Team' : 'e.g. Exam Updates'}
                      className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1 text-slate-600 dark:text-slate-300">
                      Description (optional)
                    </label>
                    <input
                      type="text"
                      maxLength={200}
                      value={newDescription}
                      onChange={(e) => setNewDescription(e.target.value)}
                      placeholder="Short topic description"
                      className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-sm"
                    />
                  </div>
                </>
              )}

              {newChatMode !== 'announcement' && (
                <div>
                  <span className="block text-xs font-medium mb-2 text-slate-600 dark:text-slate-300">
                    {newChatMode === 'dm' ? 'Choose a classmate' : 'Add classmates'}
                  </span>
                  {otherMembers.length === 0 ? (
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-200 dark:border-slate-800 p-4 text-center text-xs text-slate-500 dark:text-slate-400">
                      <Users className="mx-auto h-5 w-5 mb-1 opacity-60" />
                      No other members have signed in yet. Check back once classmates join MADSSAPP!
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-52 overflow-y-auto">
                      {otherMembers.map((m) => {
                        const selected = selectedParticipants.includes(m.uid);
                        return (
                          <button
                            key={m.uid}
                            type="button"
                            onClick={() => {
                              if (newChatMode === 'dm') {
                                setSelectedParticipants([m.uid]);
                              } else {
                                setSelectedParticipants((prev) =>
                                  prev.includes(m.uid)
                                    ? prev.filter((id) => id !== m.uid)
                                    : [...prev, m.uid]
                                );
                              }
                            }}
                            className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 text-left border transition-colors ${
                              selected
                                ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-300 dark:border-indigo-700'
                                : 'bg-slate-50 dark:bg-slate-950 border-slate-200/70 dark:border-slate-800'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <AvatarBadge name={m.displayName} avatarId={m.avatarId} size="sm" />
                              <div className="min-w-0">
                                <p className="text-sm font-semibold truncate">{m.displayName}</p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                  {m.role === 'teacher' ? 'Teacher' : 'Student'}
                                </p>
                              </div>
                            </div>
                            {selected && <Check className="h-4 w-4 text-indigo-600 dark:text-teal-400 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={creatingChat || (newChatMode === 'dm' && selectedParticipants.length === 0)}
                className="w-full min-h-[46px] rounded-xl madss-gradient text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-55"
              >
                <Plus className="h-4 w-4" />
                {creatingChat
                  ? 'Opening…'
                  : newChatMode === 'dm'
                    ? 'Open Direct Chat'
                    : newChatMode === 'group'
                      ? 'Create Group'
                      : 'Create Channel'}
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Safety Report Modal */}
      <AnimatePresence>
        {reportTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 overflow-y-auto overscroll-contain flex items-start sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-4"
            onClick={() => setReportTarget(null)}
          >
            <motion.form
              initial={{ y: 28, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSubmitReport}
              className="my-auto w-full sm:max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 max-h-[calc(100dvh-2rem)] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-5 w-5 text-amber-500" />
                  <h3 className="font-display text-lg font-bold">Report Safety Concern</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setReportTarget(null)}
                  aria-label="Close"
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Reporting <span className="font-semibold text-slate-800 dark:text-slate-200">{reportTarget.userName}</span>. Only your class teacher can review this report.
              </p>
              <div>
                <label className="block text-xs font-medium mb-1 text-slate-600 dark:text-slate-300">Reason</label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value as ReportReason)}
                  className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-sm"
                >
                  <option value="bullying">Bullying or teasing</option>
                  <option value="inappropriate">Inappropriate content</option>
                  <option value="spam">Spam</option>
                  <option value="safety">Safety concern</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1 text-slate-600 dark:text-slate-300">Details (optional)</label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Share any context to help your teacher review quickly"
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-3 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={reportBusy}
                className="w-full min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-sm font-semibold disabled:opacity-60"
              >
                {reportBusy ? 'Submitting…' : 'Send Report to Teacher'}
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Photo Lightbox */}
      <AnimatePresence>
        {lightboxUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxUrl(null)}
            className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-4"
          >
            <button
              type="button"
              onClick={() => setLightboxUrl(null)}
              aria-label="Close photo"
              className="absolute top-4 right-4 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/15 text-white hover:bg-white/25"
            >
              <X className="h-6 w-6" />
            </button>
            <img
              src={lightboxUrl}
              alt="Full size shared photo"
              className="max-h-[85vh] max-w-full rounded-2xl object-contain"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Forward Message Modal */}
      <AnimatePresence>
        {forwardMsg && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-slate-950/65 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4"
            onClick={() => setForwardMsg(null)}
          >
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="my-auto w-full sm:max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3 max-h-[calc(100dvh-2rem)] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold">Forward Message</h3>
                <button type="button" onClick={() => setForwardMsg(null)} className="h-8 w-8 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 italic">
                “{getMessageDisplayText(forwardMsg) || 'Shared photo'}”
              </p>
              <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {chats
                  .filter((c) => c.type !== 'announcement' || isTeacher)
                  .map((c) => (
                    <div key={c.id} className="py-2.5 flex items-center justify-between gap-2">
                      <span className="text-sm font-medium truncate">{getChatDisplayTitle(c)}</span>
                      <button
                        type="button"
                        onClick={async () => {
                          const fwdText = getMessageDisplayText(forwardMsg) || 'Forwarded photo';
                          const ok = await onSendToChat(
                            c.id,
                            fwdText,
                            `Forwarded from ${forwardMsg.senderName}`,
                            fwdText.slice(0, 120)
                          );
                          if (ok) {
                            showToast(`Forwarded to ${getChatDisplayTitle(c)}`);
                            setForwardMsg(null);
                          }
                        }}
                        className="min-h-[34px] rounded-xl madss-gradient px-3 text-xs font-semibold text-white"
                      >
                        Send
                      </button>
                    </div>
                  ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Meme Studio Modal */}
      {showMemeMaker && (
        <MemeMakerModal
          onClose={() => setShowMemeMaker(false)}
          onAttachMeme={(dataUrl, top, bottom) => {
            setPhotoDataUrl(dataUrl);
            setPendingMemeMeta({ top, bottom });
            setPendingFile(null);
            setShowMemeMaker(false);
            playTap();
          }}
        />
      )}

      {/* Momento Composer & Viewer from Chats */}
      <AnimatePresence>
        {showStoryComposer && (
          <StoryComposerModal
            onClose={() => setShowStoryComposer(false)}
            onCreated={() => {
              awardXpAndCoins(5, 2).catch(() => {});
              showToast('Momento posted for 24 hours!');
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {storyViewerState && (
          <StoryViewer
            groups={storyViewerState.groups}
            initialGroupIndex={storyViewerState.index}
            members={members}
            onClose={() => setStoryViewerState(null)}
            onOpenProfile={(id) => {
              setStoryViewerState(null);
              const m = memberMap.get(id);
              if (m) setViewingMember(m);
            }}
            onReplyToStory={async (authorId, text, snippet) => {
              const targetChatId = await onSendDirectMessage(authorId, text, 'Momento reply', snippet);
              if (targetChatId) setSelectedChatId(targetChatId);
            }}
          />
        )}
      </AnimatePresence>

      {/* Member Profile Modal */}
      <AnimatePresence>
        {viewingMember && (
          <MemberProfileModal
            member={viewingMember}
            posts={posts}
            isMe={viewingMember.uid === uid}
            isBlocked={blockedSet.has(viewingMember.uid)}
            onClose={() => setViewingMember(null)}
            onToggleBlock={(targetUid) => {
              toggleBlockUser(targetUid).catch(() => {});
            }}
          />
        )}
      </AnimatePresence>

      {/* End-to-End Encryption Safety Info Modal */}
      <AnimatePresence>
        {showE2eeModal && selectedChat && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowE2eeModal(false)}
            className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-slate-950/65 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="my-auto w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl max-h-[calc(100dvh-2rem)] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="h-5 w-5" />
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    End-to-End Encryption
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowE2eeModal(false)}
                  aria-label="Close"
                  className="h-8 w-8 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {strictDeviceE2ee ? 'Device-Only E2EE' : 'Cross-Device Private Sync'}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {strictDeviceE2ee
                        ? 'Only readable on devices holding your private key.'
                        : 'Readable by you and chat participants on any device.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !strictDeviceE2ee;
                      setStrictDeviceE2ee(next);
                      try {
                        window.localStorage.setItem('madss_strict_device_e2ee_v1', next ? 'true' : 'false');
                      } catch {
                        // ignore
                      }
                      showToast(
                        next
                          ? 'Switched to Device-Only E2EE for new messages'
                          : 'Switched to Cross-Device Sync so friends can read everything'
                      );
                    }}
                    className={`shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-extrabold transition-colors ${
                      strictDeviceE2ee
                        ? 'bg-emerald-600 text-white'
                        : 'bg-cyan-600 text-white'
                    }`}
                  >
                    {strictDeviceE2ee ? 'Turn Off' : 'Enable'}
                  </button>
                </div>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {strictDeviceE2ee
                  ? selectedChat.type === 'dm'
                    ? dmOtherMember?.e2eePublicKey
                      ? 'New messages & photos in this DM are locked on your device with ECDH P-256 + HKDF-SHA-256 + AES-GCM-256 before saving. If your friend uses another browser without your backed-up key, they will not be able to read them.'
                      : `Waiting for ${dmOtherMember?.displayName ?? 'this member'} to publish a public encryption key.`
                    : 'New group messages & photos are locked with a shared AES-GCM-256 room key wrapped separately for each member.'
                  : 'Messages, photos, memes, and GIFs are strictly protected so only chat participants can access them, and both friends can read every message immediately on any phone or computer.'}
              </p>
              {selectedChat.type === 'dm' && safetyCode && (
                <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 p-3.5 text-center space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    Safety Fingerprint {safetyVerified ? '· Verified ✓' : ''}
                  </p>
                  <p className="font-mono text-sm font-bold tracking-wider text-slate-900 dark:text-white">
                    {safetyCode}
                  </p>
                  <div className="flex items-center justify-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(safetyCode).catch(() => {});
                        showToast('Safety code copied');
                      }}
                      className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 underline"
                    >
                      Copy code
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const peerUid = dmOtherMember?.uid ?? '';
                        if (!uid || !peerUid) return;
                        if (safetyVerified) {
                          clearSafetyVerified(uid, peerUid);
                          setSafetyVerified(false);
                          showToast('Verification cleared');
                        } else {
                          markSafetyVerified(uid, peerUid, safetyCode);
                          setSafetyVerified(true);
                          showToast('Safety code verified on this device!');
                        }
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                        safetyVerified
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {safetyVerified ? 'Verified' : 'Mark Verified'}
                    </button>
                  </div>
                </div>
              )}
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Tip: Back up your private key with a passphrase in Settings so you can read messages on another device.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Transient Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-24 lg:bottom-8 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2.5 text-xs font-semibold shadow-lg"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
