import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart3,
  Bookmark,
  CheckCircle2,
  Code2,
  Copy,
  Eye,
  Flag,
  Grid3X3,
  Heart,
  Image as ImageIcon,
  LayoutList,
  MapPin,
  MessageCircle,
  Pencil,
  Play,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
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
import { getDevicePrefs, subscribeDevicePrefs, updateDevicePrefs } from '../lib/devicePrefs';
import { useAuth } from '../contexts/AuthContext';
import { AvatarBadge } from '../components/AvatarBadge';
import { CampusLifeBanner } from '../components/CampusLifeBanner';
import { MoodStrip } from '../components/MoodStrip';
import { PhotoStudioModal } from '../components/PhotoStudioModal';
import { StoryStrip, type StoryGroup } from '../components/StoryStrip';
import { StoryComposerModal } from '../components/StoryComposerModal';
import { StoryViewer } from '../components/StoryViewer';
import { MemberProfileModal } from '../components/MemberProfileModal';
import { useSocial } from '../contexts/SocialContext';
import { playLike, playTap } from '../lib/sounds';
import { canModerate } from '../lib/rewards';
import { scanAndReportText } from '../lib/moderation';
import {
  compressImageToDataUrl,
  formatRelativeDate,
  generateId,
  getStoryGradient,
  MAX_VIDEO_DATA_URL_LENGTH,
  STORY_GRADIENTS,
  type Chat,
  type ClassMember,
  type FeedPost,
  type LostFoundStatus,
  type MoodNote,
  type PostCategory,
  type PostComment,
  type ReportReason,
  type Story,
} from '../lib/types';

interface FeedScreenProps {
  members: ClassMember[];
  stories: Story[];
  moodNotes?: MoodNote[];
  posts: FeedPost[];
  chats: Chat[];
  onSendDirectMessage: (targetUid: string, text: string, snippetTitle?: string, snippetBody?: string) => Promise<string | null>;
  onSendToChat: (chatId: string, text: string, snippetTitle?: string, snippetBody?: string) => Promise<boolean>;
  onStartDmWith?: (targetUid: string) => void;
  onAskMork?: (prompt: string) => void;
}

const CATEGORY_TABS: { id: 'all' | 'saved' | PostCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'post', label: 'Posts' },
  { id: 'doubt', label: 'Doubts' },
  { id: 'kindness', label: 'Kindness' },
  { id: 'lostfound', label: 'Lost & Found' },
  { id: 'saved', label: 'Saved' },
];

const MAX_CLIP_SECONDS = 60;

function formatClipDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

const CATEGORY_LABEL: Record<PostCategory, string> = {
  post: 'Post',
  doubt: 'Doubt Board',
  kindness: 'Kindness Wall',
  lostfound: 'Lost & Found',
};

const MOOD_TAGS = ['Studying', 'Proud', 'Curious', 'Funny', 'Motivated', 'Chill'];
const QUICK_REACTIONS = ['🔥', '😂', '👍', '🎉'];

export function FeedScreen({
  members,
  stories,
  moodNotes = [],
  posts,
  chats,
  onSendDirectMessage,
  onSendToChat,
  onStartDmWith,
  onAskMork,
}: FeedScreenProps) {
  const { profile, privateData, toggleSavedPost, toggleBlockUser, awardXpAndCoins } = useAuth();
  const { follow } = useSocial();
  const uid = profile?.uid ?? '';
  const classId = profile?.classId ?? '';
  const isTeacher = canModerate(profile);

  const savedSet = useMemo(() => new Set(privateData?.savedPostIds ?? []), [privateData?.savedPostIds]);
  const blockedSet = useMemo(() => new Set(privateData?.blockedUserIds ?? []), [privateData?.blockedUserIds]);

  const [categoryFilter, setCategoryFilter] = useState<'all' | 'saved' | PostCategory>('all');
  const [feedSearch, setFeedSearch] = useState('');
  const [feedSort, setFeedSort] = useState<'newest' | 'likes' | 'discussed'>('newest');
  const [layoutMode, setLayoutMode] = useState<'feed' | 'grid'>('feed');
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editingCaption, setEditingCaption] = useState('');
  const [showStoryComposer, setShowStoryComposer] = useState(false);
  const [viewerState, setViewerState] = useState<{ groups: StoryGroup[]; index: number } | null>(null);
  const [showComposer, setShowComposer] = useState(false);
  const [activeCommentsPost, setActiveCommentsPost] = useState<FeedPost | null>(null);
  const [comments, setComments] = useState<PostComment[]>([]);
  const [commentDraft, setCommentDraft] = useState('');
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [sharePost, setSharePost] = useState<FeedPost | null>(null);
  const [shareNote, setShareNote] = useState('');
  const [shareBusy, setShareBusy] = useState(false);
  const [viewingMember, setViewingMember] = useState<ClassMember | null>(null);
  const [heartBurstId, setHeartBurstId] = useState<string | null>(null);
  const [revealedAuthors, setRevealedAuthors] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<string | null>(null);
  const [reportPost, setReportPost] = useState<FeedPost | null>(null);
  const [reportReason, setReportReason] = useState<ReportReason>('inappropriate');
  const [reportDetails, setReportDetails] = useState('');
  const [videoDurations, setVideoDurations] = useState<Record<string, number>>({});
  const [photoStudioOpen, setPhotoStudioOpen] = useState(false);
  const [classroomBlur, setClassroomBlur] = useState<boolean>(() => getDevicePrefs().classroomPrivacyBlur);

  useEffect(() => {
    return subscribeDevicePrefs((p) => setClassroomBlur(p.classroomPrivacyBlur));
  }, []);

  // Composer state
  const [newCategory, setNewCategory] = useState<PostCategory>('post');
  const [newIsAnon, setNewIsAnon] = useState(false);
  const [newCaption, setNewCaption] = useState('');
  const [newMoodTag, setNewMoodTag] = useState('');
  const [newAudience, setNewAudience] = useState<'everyone' | 'mutual' | 'private'>(
    profile?.defaultPostAudience ?? 'everyone'
  );
  const [newCodeSnippet, setNewCodeSnippet] = useState('');
  const [newPhoto, setNewPhoto] = useState('');
  const [newVideo, setNewVideo] = useState('');
  const [videoBusy, setVideoBusy] = useState(false);
  const [isRecordingClip, setIsRecordingClip] = useState(false);
  const [clipSeconds, setClipSeconds] = useState(0);
  const [newBgId, setNewBgId] = useState(STORY_GRADIENTS[0].id);
  const [newSubject, setNewSubject] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newLfStatus, setNewLfStatus] = useState<LostFoundStatus>('lost');
  const [enablePoll, setEnablePoll] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [compressing, setCompressing] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [composerError, setComposerError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const videoFileRef = useRef<HTMLInputElement | null>(null);
  const clipRecorderRef = useRef<MediaRecorder | null>(null);
  const clipStreamRef = useRef<MediaStream | null>(null);
  const clipPreviewRef = useRef<HTMLVideoElement | null>(null);
  const clipTimerRef = useRef<number | null>(null);
  const lastTapRef = useRef<{ id: string; time: number }>({ id: '', time: 0 });

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2400);
  };

  const memberMap = useMemo(() => {
    const map = new Map<string, ClassMember>();
    for (const m of members) map.set(m.uid, m);
    return map;
  }, [members]);

  const filteredPosts = useMemo(() => {
    const allowed = posts.filter((p) => {
      if (p.audience === 'private' && p.authorId !== uid) return false;
      if (p.audience === 'mutual' && p.authorId !== uid && !follow.canInteractWith(p.authorId, p.authorRole)) return false;
      return true;
    });
    const base = categoryFilter === 'all'
      ? allowed
      : categoryFilter === 'saved'
        ? allowed.filter((p) => savedSet.has(p.id))
        : allowed.filter((p) => p.category === categoryFilter);
    const needle = feedSearch.trim().toLowerCase();
    const searched = needle
      ? base.filter((p) =>
          [p.caption, p.authorName, p.subjectTag, p.locationTag, p.moodTag ?? '', p.pollQuestion]
            .join(' ')
            .toLowerCase()
            .includes(needle)
        )
      : base;
    if (feedSort === 'likes') {
      return [...searched].sort((a, b) => b.likedBy.length - a.likedBy.length);
    }
    if (feedSort === 'discussed') {
      return [...searched].sort((a, b) => b.commentCount - a.commentCount);
    }
    return searched;
  }, [posts, categoryFilter, savedSet, feedSearch, feedSort, uid, follow]);

  // Subscribe to comments when sheet is open
  useEffect(() => {
    if (!classId || !activeCommentsPost) {
      setComments([]);
      return;
    }
    setCommentsLoading(true);
    const q = query(
      collection(db, 'classes', classId, 'posts', activeCommentsPost.id, 'comments'),
      orderBy('createdAt', 'asc'),
      limit(100)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setComments(snap.docs.map((d) => d.data() as PostComment));
        setCommentsLoading(false);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `classes/${classId}/posts/${activeCommentsPost.id}/comments`);
        setCommentsLoading(false);
      }
    );
    return unsub;
  }, [classId, activeCommentsPost?.id]);

  const stopClipRecording = () => {
    if (clipTimerRef.current) {
      window.clearInterval(clipTimerRef.current);
      clipTimerRef.current = null;
    }
    if (clipRecorderRef.current && clipRecorderRef.current.state !== 'inactive') {
      try {
        clipRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    if (clipStreamRef.current) {
      clipStreamRef.current.getTracks().forEach((t) => t.stop());
      clipStreamRef.current = null;
    }
    setIsRecordingClip(false);
  };

  useEffect(() => {
    return () => {
      stopClipRecording();
    };
  }, []);

  const handlePhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setComposerError(null);
    setCompressing(true);
    try {
      const url = await compressImageToDataUrl(file);
      setNewPhoto(url);
      setNewVideo('');
    } catch (err) {
      setComposerError(err instanceof Error ? err.message : 'Could not compress photo.');
    } finally {
      setCompressing(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleVideoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (videoFileRef.current) videoFileRef.current.value = '';
    if (!file) return;
    setComposerError(null);
    const okMime = file.type === 'video/mp4' || file.type === 'video/webm';
    if (!okMime) {
      setComposerError('Please choose an MP4 or WebM video file.');
      return;
    }
    setVideoBusy(true);
    try {
      // Check video duration (max 1 minute / 60 seconds)
      const objectUrl = URL.createObjectURL(file);
      const durationSec = await new Promise<number>((resolve, reject) => {
        const probe = document.createElement('video');
        probe.preload = 'metadata';
        probe.muted = true;
        probe.playsInline = true;
        probe.onloadedmetadata = () => {
          const d = probe.duration;
          URL.revokeObjectURL(objectUrl);
          resolve(Number.isFinite(d) ? d : 0);
        };
        probe.onerror = () => {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Could not read video duration.'));
        };
        probe.src = objectUrl;
      });
      if (durationSec > MAX_CLIP_SECONDS + 0.5) {
        throw new Error(
          `Video is ${formatClipDuration(durationSec)} long. Max video post length is 1:00 (60 seconds).`
        );
      }
      if (file.size > 530 * 1024) {
        throw new Error(
          'Video file exceeds 520 KB cloud limit. Tap "Record Clip" to record up to 1:00 automatically compressed!'
        );
      }

      const rawDataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read video file.'));
        reader.readAsDataURL(file);
      });
      // Normalize codec suffix if browser emitted e.g. data:video/webm;codecs=vp8;base64,...
      const normalizedMime = file.type === 'video/mp4' ? 'video/mp4' : 'video/webm';
      const commaIdx = rawDataUrl.indexOf(',');
      const cleanDataUrl = `data:${normalizedMime};base64,${rawDataUrl.slice(commaIdx + 1)}`;
      if (cleanDataUrl.length > MAX_VIDEO_DATA_URL_LENGTH) {
        throw new Error(
          'Video is too large after encoding. Tap "Record Clip" to record up to 1:00 compressed.'
        );
      }
      setNewVideo(cleanDataUrl);
      setNewPhoto('');
    } catch (err) {
      setComposerError(err instanceof Error ? err.message : 'Could not attach video.');
    } finally {
      setVideoBusy(false);
    }
  };

  const handleToggleRecordClip = async () => {
    if (isRecordingClip) {
      stopClipRecording();
      return;
    }
    setComposerError(null);
    if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setComposerError('Camera recording is not supported in this browser.');
      return;
    }
    const prefs = getDevicePrefs();
    if (!prefs.cameraAllowed) {
      setComposerError('Camera is turned off in Settings → Device Permissions.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 320 }, height: { ideal: 240 }, frameRate: { ideal: 10, max: 12 } },
        audio: prefs.micAllowed,
      });
      clipStreamRef.current = stream;
      setNewPhoto('');
      setNewVideo('');
      setClipSeconds(0);
      setIsRecordingClip(true);

      window.setTimeout(() => {
        if (clipPreviewRef.current && clipStreamRef.current) {
          clipPreviewRef.current.srcObject = clipStreamRef.current;
          clipPreviewRef.current.play().catch(() => {});
        }
      }, 40);

      const preferredMime = MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
        ? 'video/webm;codecs=vp8,opus'
        : MediaRecorder.isTypeSupported('video/webm')
          ? 'video/webm'
          : '';

      // Adaptive low bitrate so up to a full 60s (1:00) clip fits inside Firestore's 720 KB cap
      const recorder = new MediaRecorder(stream, {
        ...(preferredMime ? { mimeType: preferredMime } : {}),
        videoBitsPerSecond: 58_000,
        audioBitsPerSecond: 12_000,
      });
      clipRecorderRef.current = recorder;

      const chunks: Blob[] = [];
      let totalBytes = 0;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunks.push(ev.data);
          totalBytes += ev.data.size;
          if (totalBytes >= 500 * 1024 && recorder.state === 'recording') {
            setComposerError('Clip reached the 500 KB size limit and stopped automatically.');
            stopClipRecording();
          }
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        if (blob.size === 0) return;
        const reader = new FileReader();
        reader.onload = () => {
          const raw = String(reader.result);
          const commaIdx = raw.indexOf(',');
          const clean = `data:video/webm;base64,${raw.slice(commaIdx + 1)}`;
          if (clean.length > MAX_VIDEO_DATA_URL_LENGTH) {
            setComposerError('Recorded clip exceeded the cloud size limit. Please record a slightly shorter clip (max 1:00).');
          } else {
            setNewVideo(clean);
          }
        };
        reader.readAsDataURL(blob);
      };

      recorder.start(500);
      clipTimerRef.current = window.setInterval(() => {
        setClipSeconds((sec) => {
          if (sec + 1 >= MAX_CLIP_SECONDS) {
            stopClipRecording();
            return MAX_CLIP_SECONDS;
          }
          return sec + 1;
        });
      }, 1000);
    } catch {
      stopClipRecording();
      setComposerError('Could not access camera/microphone. Please allow permissions or upload a short MP4/WebM (max 1:00).');
    }
  };

  const resetComposer = () => {
    stopClipRecording();
    setNewCategory('post');
    setNewIsAnon(false);
    setNewCaption('');
    setNewPhoto('');
    setNewVideo('');
    setClipSeconds(0);
    setNewSubject('');
    setNewLocation('');
    setNewMoodTag('');
    setNewCodeSnippet('');
    setNewLfStatus('lost');
    setEnablePoll(false);
    setPollQuestion('');
    setPollOptions(['', '']);
    setComposerError(null);
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !classId) return;
    const cleanCaption = newCaption.trim().slice(0, 1200);
    const validPollOpts = enablePoll
      ? pollOptions.map((o) => o.trim().slice(0, 60)).filter(Boolean).slice(0, 4)
      : [];
    const cleanPollQ = enablePoll ? pollQuestion.trim().slice(0, 160) : '';

    if (!cleanCaption && !newPhoto && !newVideo && !cleanPollQ) {
      setComposerError('Add a caption, photo, short video, or poll question to post.');
      return;
    }
    if (enablePoll && (!cleanPollQ || validPollOpts.length < 2)) {
      setComposerError('Polls need a question and at least 2 options.');
      return;
    }

    setPublishing(true);
    setComposerError(null);
    const id = generateId('pst');
    const now = serverTimestamp();
    const anon = newCategory === 'kindness' && newIsAnon;

    try {
      const batch = writeBatch(db);
      const postPayload: Record<string, unknown> = {
        id,
        classId,
        category: newCategory,
        isAnonymous: anon,
        authorId: anon ? 'anonymous' : profile.uid,
        authorName: anon ? 'Kindness Note' : profile.displayName,
        authorAvatarId: anon ? 'gold-lion' : profile.avatarId,
        authorPhotoUrl: anon ? '' : (profile.photoUrl ?? ''),
        authorRole: anon ? 'student' : profile.role,
        caption: cleanCaption,
        photoDataUrl: newPhoto,
        bgGradient: newBgId,
        subjectTag: newSubject.trim().slice(0, 32),
        locationTag: newLocation.trim().slice(0, 40),
        lostFoundStatus: newCategory === 'lostfound' ? newLfStatus : 'none',
        pollQuestion: cleanPollQ,
        pollOptions: validPollOpts,
        pollVotes: {},
        reactions: {},
        likedBy: [],
        commentCount: 0,
        solved: false,
        audience: anon ? 'everyone' : newAudience,
        createdAt: now,
        updatedAt: now,
      };
      if (newMoodTag) {
        postPayload.moodTag = newMoodTag.slice(0, 24);
      }
      if (newCodeSnippet.trim()) {
        postPayload.codeSnippet = newCodeSnippet.trim().slice(0, 1200);
      }
      if (newVideo) {
        postPayload.videoDataUrl = newVideo;
      }
      batch.set(doc(db, 'classes', classId, 'posts', id), postPayload);

      if (anon) {
        batch.set(doc(db, 'classes', classId, 'postAudit', id), {
          postId: id,
          classId,
          realAuthorId: profile.uid,
          realAuthorName: profile.displayName,
          createdAt: now,
        });
      }

      await batch.commit();
      if (cleanCaption) {
        scanAndReportText({
          text: cleanCaption,
          userUid: profile.uid,
          userName: profile.displayName,
          userEmail: privateData?.email ?? '',
          surface: anon ? 'kindness-post' : 'feed-post',
        });
      }
      if (cleanPollQ) {
        scanAndReportText({
          text: `${cleanPollQ} ${validPollOpts.join(' ')}`,
          userUid: profile.uid,
          userName: profile.displayName,
          userEmail: privateData?.email ?? '',
          surface: 'feed-poll',
        });
      }
      awardXpAndCoins(5, 2).catch(() => {});
      resetComposer();
      setShowComposer(false);
      showToast('Published! +5 XP · +2 Coins');
    } catch (err) {
      const info = handleFirestoreError(err, OperationType.WRITE, `classes/${classId}/posts/${id}`);
      setComposerError(info.error);
    } finally {
      setPublishing(false);
    }
  };

  const handleToggleLike = async (post: FeedPost, forceLike = false) => {
    if (!uid || !classId) return;
    const liked = post.likedBy.includes(uid);
    if (forceLike && liked) {
      setHeartBurstId(post.id);
      window.setTimeout(() => setHeartBurstId(null), 650);
      return;
    }
    const nextLiked = liked
      ? post.likedBy.filter((id) => id !== uid)
      : [...post.likedBy, uid].slice(0, 200);
    if (!liked) {
      playLike();
      setHeartBurstId(post.id);
      window.setTimeout(() => setHeartBurstId(null), 650);
    } else {
      playTap();
    }
    try {
      await updateDoc(doc(db, 'classes', classId, 'posts', post.id), {
        likedBy: nextLiked,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `classes/${classId}/posts/${post.id}`);
    }
  };

  const handleTogglePostReaction = async (post: FeedPost, emoji: string) => {
    if (!uid || !classId) return;
    playTap();
    const currentReactions = post.reactions ?? {};
    const existingList = Array.isArray(currentReactions[emoji]) ? currentReactions[emoji] : [];
    const hasReacted = existingList.includes(uid);
    const nextList = hasReacted
      ? existingList.filter((id) => id !== uid)
      : [...existingList, uid].slice(0, 200);
    const nextReactions: Record<string, string[]> = { ...currentReactions };
    if (nextList.length === 0) {
      delete nextReactions[emoji];
    } else {
      nextReactions[emoji] = nextList;
    }
    try {
      await updateDoc(doc(db, 'classes', classId, 'posts', post.id), {
        reactions: nextReactions,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `classes/${classId}/posts/${post.id}`);
    }
  };

  const handleSaveEditedCaption = async (post: FeedPost) => {
    if (!uid || !classId || post.authorId !== uid) return;
    const clean = editingCaption.trim().slice(0, 1200);
    if (!clean) return;
    try {
      await updateDoc(doc(db, 'classes', classId, 'posts', post.id), {
        caption: clean,
        updatedAt: serverTimestamp(),
      });
      setEditingPostId(null);
      setEditingCaption('');
      showToast('Caption updated');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `classes/${classId}/posts/${post.id}`);
    }
  };

  const handleDoubleTapMedia = (post: FeedPost) => {
    const now = Date.now();
    if (lastTapRef.current.id === post.id && now - lastTapRef.current.time < 320) {
      handleToggleLike(post, true);
      lastTapRef.current = { id: '', time: 0 };
    } else {
      lastTapRef.current = { id: post.id, time: now };
    }
  };

  const handleVotePoll = async (post: FeedPost, optionIndex: number) => {
    if (!uid || !classId) return;
    const nextVotes = { ...(post.pollVotes ?? {}), [uid]: optionIndex };
    try {
      await updateDoc(doc(db, 'classes', classId, 'posts', post.id), {
        pollVotes: nextVotes,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `classes/${classId}/posts/${post.id}`);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !classId || !activeCommentsPost) return;
    const text = commentDraft.trim().slice(0, 600);
    if (!text) return;
    const commentId = generateId('cmt');
    const postId = activeCommentsPost.id;
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'classes', classId, 'posts', postId, 'comments', commentId), {
        id: commentId,
        postId,
        classId,
        authorId: profile.uid,
        authorName: profile.displayName,
        authorAvatarId: profile.avatarId,
        authorPhotoUrl: profile.photoUrl ?? '',
        authorRole: profile.role,
        text,
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'classes', classId, 'posts', postId), {
        commentCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      scanAndReportText({
        text,
        userUid: profile.uid,
        userName: profile.displayName,
        userEmail: privateData?.email ?? '',
        surface: 'feed-comment',
      });
      setCommentDraft('');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `classes/${classId}/posts/${postId}/comments/${commentId}`);
    }
  };

  const handleDeleteComment = async (cmt: PostComment) => {
    if (!classId || !activeCommentsPost) return;
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'classes', classId, 'posts', activeCommentsPost.id, 'comments', cmt.id));
      batch.update(doc(db, 'classes', classId, 'posts', activeCommentsPost.id), {
        commentCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `classes/${classId}/posts/${activeCommentsPost.id}/comments/${cmt.id}`);
    }
  };

  const handleDeletePost = async (post: FeedPost) => {
    if (!classId) return;
    try {
      await deleteDoc(doc(db, 'classes', classId, 'posts', post.id));
      showToast('Post removed');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `classes/${classId}/posts/${post.id}`);
    }
  };

  const handleToggleSolved = async (post: FeedPost) => {
    if (!classId) return;
    try {
      await updateDoc(doc(db, 'classes', classId, 'posts', post.id), {
        solved: !post.solved,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `classes/${classId}/posts/${post.id}`);
    }
  };

  const handleUpdateLfStatus = async (post: FeedPost, status: LostFoundStatus) => {
    if (!classId) return;
    try {
      await updateDoc(doc(db, 'classes', classId, 'posts', post.id), {
        lostFoundStatus: status,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `classes/${classId}/posts/${post.id}`);
    }
  };

  const handleRevealAnonAuthor = async (postId: string) => {
    if (!isTeacher || !classId) return;
    try {
      const snap = await getDoc(doc(db, 'classes', classId, 'postAudit', postId));
      if (snap.exists()) {
        setRevealedAuthors((prev) => ({
          ...prev,
          [postId]: String(snap.data().realAuthorName ?? 'Unknown'),
        }));
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `classes/${classId}/postAudit/${postId}`);
    }
  };

  const handleShareToChat = async (chatId: string) => {
    if (!sharePost) return;
    setShareBusy(true);
    const snippet = sharePost.caption || sharePost.pollQuestion || 'Shared photo post';
    const note = shareNote.trim() || `Check out this ${CATEGORY_LABEL[sharePost.category].toLowerCase()}`;
    const ok = await onSendToChat(chatId, note, sharePost.authorName, snippet);
    setShareBusy(false);
    if (ok) {
      setSharePost(null);
      setShareNote('');
      showToast('Shared to chat');
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !classId || !reportPost) return;
    const id = generateId('rep');
    try {
      await setDoc(doc(db, 'classes', classId, 'reports', id), {
        id,
        classId,
        reporterId: profile.uid,
        targetUserId: reportPost.authorId,
        targetChatId: '',
        targetMessageId: reportPost.id,
        reason: reportReason,
        details: reportDetails.trim().slice(0, 500),
        status: 'open',
        createdAt: serverTimestamp(),
      });
      setReportPost(null);
      setReportDetails('');
      showToast('Report submitted for review');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `classes/${classId}/reports/${id}`);
    }
  };

  const openMemberById = (targetId: string) => {
    if (!targetId || targetId === 'anonymous') return;
    const m = memberMap.get(targetId);
    if (m) setViewingMember(m);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-10">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight">Community Feed</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Mood notes, Momentos, posts, doubts, kindness notes &amp; lost &amp; found
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              playTap();
              const next = !classroomBlur;
              setClassroomBlur(next);
              updateDevicePrefs({ classroomPrivacyBlur: next });
              showToast(next ? 'Classroom Privacy Blur ON (hover image to reveal)' : 'Classroom Privacy Blur OFF');
            }}
            title="Softly blur feed images until hovered"
            className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-3 text-xs font-semibold border transition-colors cursor-pointer ${
              classroomBlur
                ? 'bg-indigo-600 text-white border-indigo-500'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{classroomBlur ? 'Blur On' : 'Privacy Blur'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              resetComposer();
              setShowComposer(true);
            }}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl madss-gradient px-4 text-xs font-semibold text-white hover:opacity-95 transition-opacity whitespace-nowrap shadow-sm"
          >
            <Plus className="h-4 w-4" />
            New Post
          </button>
        </div>
      </div>

      {/* 24-Hour Floating Mood Notes */}
      <MoodStrip
        profile={profile}
        moodNotes={moodNotes}
        members={members}
        onOpenMemberProfile={(m) => setViewingMember(m)}
      />

      {/* 24-Hour Momentos Strip */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4">
        <StoryStrip
          profile={profile}
          stories={stories}
          onAddStory={() => setShowStoryComposer(true)}
          onOpenGroup={(groups, index) => setViewerState({ groups, index })}
        />
      </section>

      {/* Mehtagram Daily Poll & Campus Events / Clubs */}
      <CampusLifeBanner />

      {/* Filter & Layout Toggle Bar */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 overflow-x-auto max-w-full">
          {CATEGORY_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setCategoryFilter(t.id)}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                categoryFilter === t.id
                  ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-teal-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 shrink-0">
          <button
            type="button"
            onClick={() => setLayoutMode('feed')}
            aria-label="Feed list view"
            className={`h-8 w-8 rounded-lg flex items-center justify-center ${
              layoutMode === 'feed'
                ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-teal-300 shadow-sm'
                : 'text-slate-500'
            }`}
          >
            <LayoutList className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setLayoutMode('grid')}
            aria-label="Explore grid view"
            className={`h-8 w-8 rounded-lg flex items-center justify-center ${
              layoutMode === 'grid'
                ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-teal-300 shadow-sm'
                : 'text-slate-500'
            }`}
          >
            <Grid3X3 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Feed Search & Sort */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="search"
            value={feedSearch}
            onChange={(e) => setFeedSearch(e.target.value)}
            placeholder="Search posts, moods, tags, or people…"
            className="w-full min-h-[38px] rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 pl-9 pr-3 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/40"
          />
        </div>
        <select
          value={feedSort}
          onChange={(e) => setFeedSort(e.target.value as 'newest' | 'likes' | 'discussed')}
          aria-label="Sort posts"
          className="min-h-[38px] rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 px-3 text-xs font-semibold"
        >
          <option value="newest">Newest</option>
          <option value="likes">Most liked</option>
          <option value="discussed">Most discussed</option>
        </select>
      </div>

      {/* Posts List or Instagram 3-Col Grid */}
      {filteredPosts.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 p-10 text-center">
          <ImageIcon className="mx-auto h-9 w-9 text-slate-300 dark:text-slate-600 mb-3" />
          <h2 className="font-display text-base font-bold text-slate-800 dark:text-slate-200">
            {categoryFilter === 'saved' ? 'No saved posts yet' : 'No posts here yet'}
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {categoryFilter === 'saved'
              ? 'Tap the bookmark icon on any post in the Feed to keep it here.'
              : 'Be the first to share a photo, poll, doubt, or kindness note with everyone.'}
          </p>
          <button
            type="button"
            onClick={() => {
              if (categoryFilter === 'saved') {
                setCategoryFilter('all');
                return;
              }
              resetComposer();
              if (categoryFilter !== 'all') setNewCategory(categoryFilter);
              setShowComposer(true);
            }}
            className="mt-4 min-h-[40px] rounded-xl madss-gradient px-4 text-xs font-semibold text-white hover:opacity-95"
          >
            {categoryFilter === 'saved' ? 'Browse All Posts' : 'Create First Post'}
          </button>
        </div>
      ) : layoutMode === 'grid' ? (
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
          {filteredPosts.map((post) => (
            <button
              key={post.id}
              type="button"
              onClick={() => setActiveCommentsPost(post)}
              className={`group relative aspect-square rounded-2xl overflow-hidden text-left ${
                post.photoDataUrl || post.videoDataUrl ? 'bg-slate-900' : `bg-gradient-to-br ${getStoryGradient(post.bgGradient)} p-3 flex items-center justify-center`
              }`}
            >
              {post.videoDataUrl ? (
                <>
                  <video
                    src={post.videoDataUrl}
                    muted
                    playsInline
                    preload="metadata"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute top-2 right-2 h-7 w-7 rounded-full bg-black/55 text-white flex items-center justify-center">
                    <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                  </span>
                </>
              ) : post.photoDataUrl ? (
                <img
                  src={post.photoDataUrl}
                  alt={post.caption || 'Campus post'}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <p className="text-xs sm:text-sm font-bold text-white text-center line-clamp-4">
                  {post.pollQuestion || post.caption}
                </p>
              )}
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center gap-3 opacity-0 group-hover:opacity-100 text-white text-xs font-bold tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Heart className="h-4 w-4 fill-current" />
                  {post.likedBy.length}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MessageCircle className="h-4 w-4 fill-current" />
                  {post.commentCount}
                </span>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-5">
          {filteredPosts.map((post) => {
            const liveAuthor = !post.isAnonymous ? memberMap.get(post.authorId) : null;
            const authorName = post.isAnonymous ? 'Kindness Note' : (liveAuthor?.displayName ?? post.authorName);
            const authorPhoto = post.isAnonymous ? '' : (liveAuthor?.photoUrl ?? post.authorPhotoUrl);
            const liked = post.likedBy.includes(uid);
            const saved = savedSet.has(post.id);
            const canDelete = isTeacher || post.authorId === uid;
            const myVote = post.pollVotes?.[uid];
            const totalVotes = Object.keys(post.pollVotes ?? {}).length;

            return (
              <article
                key={post.id}
                className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm"
              >
                {/* Post Header */}
                <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={post.isAnonymous}
                    onClick={() => openMemberById(post.authorId)}
                    className={`flex items-center gap-3 min-w-0 text-left ${post.isAnonymous ? 'cursor-default' : ''}`}
                  >
                    <AvatarBadge
                      name={authorName}
                      avatarId={post.isAnonymous ? 'gold-lion' : (liveAuthor?.avatarId ?? post.authorAvatarId)}
                      photoUrl={authorPhoto}
                      frameId={post.isAnonymous ? undefined : liveAuthor?.equippedFrame}
                      size="md"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold truncate">{authorName}</span>
                        {!post.isAnonymous && post.authorRole === 'teacher' && (
                          <ShieldCheck className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {CATEGORY_LABEL[post.category]}
                        {post.subjectTag ? ` · ${post.subjectTag}` : ''}
                        {' · '}
                        {formatRelativeDate(post.createdAt)}
                        {post.locationTag ? ` · ${post.locationTag}` : ''}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    {isTeacher && post.isAnonymous && (
                      <button
                        type="button"
                        onClick={() => handleRevealAnonAuthor(post.id)}
                        title="Teacher view: reveal author"
                        aria-label="Reveal anonymous author"
                        className="h-8 px-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        {revealedAuthors[post.id] ?? 'Audit'}
                      </button>
                    )}
                    {!post.isAnonymous && post.authorId !== uid && (
                      <button
                        type="button"
                        onClick={() => setReportPost(post)}
                        aria-label="Report post"
                        className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                      >
                        <Flag className="h-4 w-4" />
                      </button>
                    )}
                    {!post.isAnonymous && post.authorId === uid && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPostId(post.id);
                          setEditingCaption(post.caption);
                        }}
                        aria-label="Edit caption"
                        className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDeletePost(post)}
                        aria-label="Delete post"
                        className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Video, Photo, or Styled Text Card Media */}
                {post.videoDataUrl ? (
                  <div className="relative bg-black">
                    <video
                      src={post.videoDataUrl}
                      controls
                      playsInline
                      preload="metadata"
                      onLoadedMetadata={(e) => {
                        const d = e.currentTarget.duration;
                        if (Number.isFinite(d) && d > 0) {
                          setVideoDurations((prev) =>
                            prev[post.id] === Math.round(d) ? prev : { ...prev, [post.id]: Math.round(d) }
                          );
                        }
                      }}
                      className="w-full max-h-[500px] object-contain"
                    />
                    {videoDurations[post.id] ? (
                      <span className="pointer-events-none absolute top-2.5 right-2.5 rounded-md bg-black/70 px-2 py-0.5 text-[11px] font-mono font-bold text-white tabular-nums">
                        {formatClipDuration(videoDurations[post.id])}
                      </span>
                    ) : null}
                  </div>
                ) : post.photoDataUrl ? (
                  <div
                    onClick={() => handleDoubleTapMedia(post)}
                    className="relative bg-slate-950 cursor-pointer select-none"
                  >
                    <img
                      src={post.photoDataUrl}
                      alt={post.caption || 'Shared photo'}
                      className={`w-full max-h-[500px] object-cover transition-all duration-200 ${
                        classroomBlur ? 'blur-lg hover:blur-0' : ''
                      }`}
                    />
                    <AnimatePresence>
                      {heartBurstId === post.id && (
                        <motion.div
                          initial={{ scale: 0.4, opacity: 0 }}
                          animate={{ scale: 1.3, opacity: 1 }}
                          exit={{ scale: 1.8, opacity: 0 }}
                          transition={{ duration: 0.45 }}
                          className="pointer-events-none absolute inset-0 flex items-center justify-center"
                        >
                          <Heart className="h-24 w-24 text-rose-500 fill-rose-500 drop-shadow-xl" />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ) : post.category === 'kindness' && !post.pollQuestion ? (
                  <div
                    onClick={() => handleDoubleTapMedia(post)}
                    className={`relative bg-gradient-to-br ${getStoryGradient(post.bgGradient)} px-6 py-12 text-center cursor-pointer select-none`}
                  >
                    <p className="font-display text-xl sm:text-2xl font-bold text-white leading-snug whitespace-pre-wrap">
                      {post.caption}
                    </p>
                    <AnimatePresence>
                      {heartBurstId === post.id && (
                        <motion.div
                          initial={{ scale: 0.4, opacity: 0 }}
                          animate={{ scale: 1.3, opacity: 1 }}
                          exit={{ scale: 1.8, opacity: 0 }}
                          className="pointer-events-none absolute inset-0 flex items-center justify-center"
                        >
                          <Heart className="h-20 w-20 text-white fill-white drop-shadow-lg" />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ) : null}

                {/* Status / Caption / Poll */}
                <div className="px-4 pt-3 space-y-3">
                  {post.category === 'doubt' && (
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className={post.solved ? 'font-semibold text-teal-600 dark:text-teal-400' : 'text-amber-600 dark:text-amber-400 font-semibold'}>
                        {post.solved ? 'Solved doubt' : 'Open doubt'}
                      </span>
                      {(isTeacher || post.authorId === uid) && (
                        <button
                          type="button"
                          onClick={() => handleToggleSolved(post)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-teal-300 hover:underline"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {post.solved ? 'Reopen' : 'Mark solved'}
                        </button>
                      )}
                    </div>
                  )}

                  {post.category === 'lostfound' && (
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-300 capitalize">
                        Status: {post.lostFoundStatus}
                      </span>
                      {(isTeacher || post.authorId === uid) && (
                        <div className="flex items-center gap-1">
                          {(['lost', 'found', 'resolved'] as LostFoundStatus[]).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => handleUpdateLfStatus(post, st)}
                              className={`px-2 py-1 rounded-lg capitalize font-semibold transition-colors ${
                                post.lostFoundStatus === st
                                  ? 'bg-indigo-600 text-white'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {post.moodTag && (
                    <span className="inline-flex items-center rounded-full bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/70 dark:border-indigo-800/70 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-teal-300">
                      {post.moodTag}
                    </span>
                  )}

                  {editingPostId === post.id ? (
                    <div className="space-y-2">
                      <textarea
                        rows={2}
                        maxLength={1200}
                        value={editingCaption}
                        onChange={(e) => setEditingCaption(e.target.value)}
                        className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-2.5 text-sm"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSaveEditedCaption(post)}
                          className="min-h-[32px] rounded-lg madss-gradient px-3 text-xs font-semibold text-white"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPostId(null);
                            setEditingCaption('');
                          }}
                          className="min-h-[32px] rounded-lg bg-slate-100 dark:bg-slate-800 px-3 text-xs font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    post.caption && !(post.category === 'kindness' && !post.photoDataUrl && !post.videoDataUrl && !post.pollQuestion) && (
                      <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap break-words">
                        {post.caption.split(/(#[a-zA-Z0-9_]+)/g).map((part, idx) =>
                          part.startsWith('#') && part.length > 1 ? (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                playTap();
                                setFeedSearch(part);
                                showToast(`Filtering by ${part}`);
                              }}
                              className="font-semibold text-indigo-600 dark:text-teal-300 hover:underline"
                            >
                              {part}
                            </button>
                          ) : (
                            <React.Fragment key={idx}>{part}</React.Fragment>
                          )
                        )}
                      </p>
                    )
                  )}

                  {post.codeSnippet && (
                    <pre className="rounded-xl bg-slate-950 text-teal-200 p-3 text-xs font-mono overflow-x-auto border border-slate-800">
                      <code>{post.codeSnippet}</code>
                    </pre>
                  )}

                  {/* Interactive Poll */}
                  {post.pollQuestion && post.pollOptions.length >= 2 && (
                    <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-2">
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        <BarChart3 className="h-4 w-4 text-indigo-600 dark:text-teal-400 shrink-0" />
                        <span>{post.pollQuestion}</span>
                      </div>
                      <div className="space-y-1.5">
                        {post.pollOptions.map((opt, idx) => {
                          const count = Object.values(post.pollVotes ?? {}).filter((v) => v === idx).length;
                          const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
                          const picked = myVote === idx;
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => handleVotePoll(post, idx)}
                              className={`relative w-full min-h-[38px] rounded-xl overflow-hidden border text-left px-3 py-2 text-xs font-medium flex items-center justify-between transition-colors ${
                                picked
                                  ? 'border-indigo-500 dark:border-teal-400 text-indigo-900 dark:text-teal-100'
                                  : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              {totalVotes > 0 && (
                                <span
                                  className={`absolute inset-y-0 left-0 transition-all duration-300 ${
                                    picked
                                      ? 'bg-indigo-100 dark:bg-teal-900/40'
                                      : 'bg-slate-200/70 dark:bg-slate-800'
                                  }`}
                                  style={{ width: `${pct}%` }}
                                />
                              )}
                              <span className="relative z-10">{opt}</span>
                              {totalVotes > 0 && (
                                <span className="relative z-10 tabular-nums font-bold">{pct}%</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}
                      </p>
                    </div>
                  )}
                </div>

                {/* Action Row (Like, Comment, Share, Quick Reactions, Bookmark) */}
                <div className="px-4 py-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => handleToggleLike(post)}
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-transform active:scale-110 ${
                          liked ? 'text-rose-500' : 'text-slate-600 dark:text-slate-300 hover:text-rose-500'
                        }`}
                      >
                        <Heart className={`h-5 w-5 ${liked ? 'fill-rose-500' : ''}`} />
                        <span className="tabular-nums">{post.likedBy.length}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveCommentsPost(post)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-teal-300"
                      >
                        <MessageCircle className="h-5 w-5" />
                        <span className="tabular-nums">{post.commentCount}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSharePost(post)}
                        aria-label="Share post to chat"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-teal-600 dark:hover:text-teal-300"
                      >
                        <Send className="h-4 w-4" />
                        Share
                      </button>

                      {onAskMork && (
                        <button
                          type="button"
                          onClick={() => {
                            playTap();
                            onAskMork(
                              `Analyze this ${CATEGORY_LABEL[post.category]} post by ${post.authorName}: "${post.caption || post.pollQuestion || 'Photo post'}". Explain key concepts, answer any doubts, or summarize it simply.`
                            );
                          }}
                          className="inline-flex items-center gap-1 text-xs font-bold text-teal-600 dark:text-cyan-300 hover:underline cursor-pointer"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          Analyze
                        </button>
                      )}

                      {post.caption && (
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(post.caption).catch(() => {});
                            playTap();
                            showToast('Post text copied!');
                          }}
                          aria-label="Copy post text"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-600 dark:hover:text-teal-300"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Copy
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={async () => {
                        const nowSaved = await toggleSavedPost(post.id);
                        showToast(nowSaved ? 'Saved to profile' : 'Removed from saved');
                      }}
                      aria-label={saved ? 'Remove bookmark' : 'Save post'}
                      className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors ${
                        saved
                          ? 'text-amber-500'
                          : 'text-slate-500 hover:text-amber-500'
                      }`}
                    >
                      <Bookmark className={`h-5 w-5 ${saved ? 'fill-amber-500' : ''}`} />
                    </button>
                  </div>

                  {/* Quick Multi-Emoji Reactions */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {QUICK_REACTIONS.map((emoji) => {
                      const rxMap = post.reactions ?? {};
                      const uids = Array.isArray(rxMap[emoji]) ? rxMap[emoji] : [];
                      const count = uids.length;
                      const active = uids.includes(uid);
                      return (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => handleTogglePostReaction(post, emoji)}
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold border transition-colors ${
                            active
                              ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-teal-300'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <span>{emoji}</span>
                          {count > 0 && <span className="tabular-nums">{count}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-950 px-4 py-2 text-xs font-semibold shadow-lg"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Momento Composer */}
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

      {/* Fullscreen Momento Viewer */}
      <AnimatePresence>
        {viewerState && (
          <StoryViewer
            groups={viewerState.groups}
            initialGroupIndex={viewerState.index}
            members={members}
            onClose={() => setViewerState(null)}
            onOpenProfile={(id) => {
              setViewerState(null);
              openMemberById(id);
            }}
            onReplyToStory={async (authorId, text, snippet) => {
              await onSendDirectMessage(authorId, text, 'Momento reply', snippet);
            }}
          />
        )}
      </AnimatePresence>

      {/* Post Composer Modal */}
      <AnimatePresence>
        {showComposer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setShowComposer(false)}
          >
            <motion.form
              initial={{ y: 32, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleCreatePost}
              className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 max-h-[92vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold">Create Post</h2>
                <button
                  type="button"
                  onClick={() => setShowComposer(false)}
                  aria-label="Close composer"
                  className="h-9 w-9 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Category selector */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {(['post', 'doubt', 'kindness', 'lostfound'] as PostCategory[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setNewCategory(cat);
                      if (cat !== 'kindness') setNewIsAnon(false);
                    }}
                    className={`min-h-[38px] rounded-xl text-xs font-semibold transition-colors ${
                      newCategory === cat
                        ? 'madss-gradient text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {CATEGORY_LABEL[cat]}
                  </button>
                ))}
              </div>

              {newCategory === 'kindness' && (
                <label className="flex items-start gap-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 p-3 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newIsAnon}
                    onChange={(e) => setNewIsAnon(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded accent-amber-500"
                  />
                  <span>
                    <span className="font-semibold text-amber-900 dark:text-amber-200 block">
                      Post anonymously on Kindness Wall
                    </span>
                    <span className="text-amber-800/80 dark:text-amber-300/80">
                      Name is hidden from students, kept securely for teachers only.
                    </span>
                  </span>
                </label>
              )}

              {newCategory === 'lostfound' && (
                <div className="grid grid-cols-2 gap-2">
                  {(['lost', 'found'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setNewLfStatus(st)}
                      className={`min-h-[38px] rounded-xl text-xs font-semibold capitalize border ${
                        newLfStatus === st
                          ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-teal-300'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {st} item
                    </button>
                  ))}
                </div>
              )}

              <textarea
                rows={3}
                maxLength={1200}
                value={newCaption}
                onChange={(e) => setNewCaption(e.target.value)}
                placeholder={
                  newCategory === 'doubt'
                    ? 'Ask your academic doubt clearly…'
                    : newCategory === 'kindness'
                      ? 'Write something uplifting for a classmate…'
                      : newCategory === 'lostfound'
                        ? 'Describe the item and where it was seen…'
                        : 'Write a caption or share an update…'
                }
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/50"
              />

              {newCategory === 'kindness' && !newPhoto && !newVideo && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {STORY_GRADIENTS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setNewBgId(g.id)}
                      className={`h-8 w-8 shrink-0 rounded-full bg-gradient-to-br ${g.className} ${
                        newBgId === g.id ? 'ring-2 ring-amber-400 ring-offset-2 dark:ring-offset-slate-900' : ''
                      }`}
                    />
                  ))}
                </div>
              )}

              {/* Optional Photo & Location/Subject tags */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  maxLength={32}
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  placeholder="Subject / tag (optional)"
                  className="min-h-[40px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-xs"
                />
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    maxLength={40}
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    placeholder="Location (optional)"
                    className="w-full min-h-[40px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 pl-8 pr-3 text-xs"
                  />
                </div>
              </div>

              {/* Mood Tag & Optional Code Snippet */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-slate-500 mr-1">Mood:</span>
                  {MOOD_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setNewMoodTag((prev) => (prev === tag ? '' : tag))}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                        newMoodTag === tag
                          ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-teal-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
                <div className="relative">
                  <Code2 className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <textarea
                    rows={2}
                    maxLength={1200}
                    value={newCodeSnippet}
                    onChange={(e) => setNewCodeSnippet(e.target.value)}
                    placeholder="Optional code snippet or formula block…"
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 pl-8 pr-3 py-2 text-xs font-mono"
                  />
                </div>
              </div>

              {newPhoto && (
                <div className="relative inline-block">
                  <img src={newPhoto} alt="Post preview" className="h-32 w-auto rounded-xl object-cover border border-slate-200 dark:border-slate-700" />
                  <button
                    type="button"
                    onClick={() => setNewPhoto('')}
                    aria-label="Remove photo"
                    className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-slate-900 text-white flex items-center justify-center"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {isRecordingClip && (
                <div className="relative rounded-2xl overflow-hidden bg-black border border-rose-500/70">
                  <video ref={clipPreviewRef} muted playsInline className="w-full max-h-56 object-cover scale-x-[-1]" />
                  <span className="absolute top-2.5 left-2.5 rounded-full bg-rose-600 text-white px-2.5 py-1 text-[11px] font-mono font-bold inline-flex items-center gap-1.5 tabular-nums">
                    <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
                    REC {formatClipDuration(clipSeconds)} / 1:00
                  </span>
                  <div className="absolute inset-x-0 bottom-0 h-1.5 bg-white/20">
                    <div
                      className="h-full bg-rose-500 transition-all duration-300"
                      style={{ width: `${Math.min(100, (clipSeconds / MAX_CLIP_SECONDS) * 100)}%` }}
                    />
                  </div>
                </div>
              )}

              {newVideo && !isRecordingClip && (
                <div className="relative rounded-2xl overflow-hidden bg-black border border-slate-200 dark:border-slate-700">
                  <video src={newVideo} controls playsInline className="w-full max-h-56 object-contain" />
                  <button
                    type="button"
                    onClick={() => setNewVideo('')}
                    aria-label="Remove video"
                    className="absolute top-2 right-2 h-7 w-7 rounded-full bg-slate-900/85 text-white flex items-center justify-center"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoPick}
                  className="hidden"
                />
                <input
                  ref={videoFileRef}
                  type="file"
                  accept="video/mp4,video/webm"
                  onChange={handleVideoPick}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={compressing || isRecordingClip}
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50"
                >
                  <ImageIcon className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                  {compressing ? 'Compressing…' : newPhoto ? 'Change photo' : 'Photo'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    setPhotoStudioOpen(true);
                  }}
                  disabled={compressing || isRecordingClip}
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 text-white px-3 text-xs font-bold shadow-sm hover:opacity-95 disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className="h-4 w-4" />
                  Photo Studio
                </button>
                <button
                  type="button"
                  onClick={() => videoFileRef.current?.click()}
                  disabled={videoBusy || isRecordingClip}
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50"
                >
                  <Video className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  {videoBusy ? 'Checking…' : newVideo ? 'Change video' : 'Video (≤1m)'}
                </button>
                <button
                  type="button"
                  onClick={handleToggleRecordClip}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors ${
                    isRecordingClip
                      ? 'bg-rose-600 text-white hover:bg-rose-500'
                      : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {isRecordingClip ? (
                    <>
                      <Square className="h-3.5 w-3.5 fill-current" />
                      Stop ({formatClipDuration(clipSeconds)} / 1:00)
                    </>
                  ) : (
                    <>
                      <Video className="h-4 w-4 text-rose-500" />
                      Record (1m max)
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setEnablePoll((p) => !p)}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3 text-xs font-semibold ${
                    enablePoll
                      ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-teal-300'
                      : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <BarChart3 className="h-4 w-4" />
                  Poll
                </button>
              </div>
              <p className="text-[11px] text-slate-400">
                Video clips stay lightweight (up to 1:00 / ~500 KB) so they load fast for everyone.
              </p>

              {enablePoll && (
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-3 space-y-2">
                  <input
                    type="text"
                    maxLength={160}
                    value={pollQuestion}
                    onChange={(e) => setPollQuestion(e.target.value)}
                    placeholder="Ask a poll question…"
                    className="w-full min-h-[38px] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 text-xs"
                  />
                  {pollOptions.map((opt, idx) => (
                    <input
                      key={idx}
                      type="text"
                      maxLength={60}
                      value={opt}
                      onChange={(e) =>
                        setPollOptions((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                      }
                      placeholder={`Option ${idx + 1}`}
                      className="w-full min-h-[36px] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 text-xs"
                    />
                  ))}
                  {pollOptions.length < 4 && (
                    <button
                      type="button"
                      onClick={() => setPollOptions((prev) => [...prev, ''])}
                      className="text-xs font-semibold text-indigo-600 dark:text-teal-400 hover:underline"
                    >
                      + Add option
                    </button>
                  )}
                </div>
              )}

              {!(newCategory === 'kindness' && newIsAnon) && (
                <select
                  value={newAudience}
                  onChange={(e) => setNewAudience(e.target.value as 'everyone' | 'mutual' | 'private')}
                  className="w-full min-h-[40px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold"
                  aria-label="Post privacy"
                >
                  <option value="everyone">Visible to: Everyone</option>
                  <option value="mutual">Visible to: Mutual Joins Only</option>
                  <option value="private">Visible to: Only Me (Private)</option>
                </select>
              )}

              {composerError && (
                <p className="text-xs text-rose-600 dark:text-rose-400">{composerError}</p>
              )}

              <button
                type="submit"
                disabled={publishing || compressing || videoBusy || isRecordingClip}
                className="w-full min-h-[46px] rounded-xl madss-gradient text-white text-sm font-semibold hover:opacity-95 disabled:opacity-60"
              >
                {publishing ? 'Publishing…' : 'Publish Post (+5 XP)'}
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Comments Drawer */}
      <AnimatePresence>
        {activeCommentsPost && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setActiveCommentsPost(null)}
          >
            <motion.div
              initial={{ y: 36, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-lg max-h-[84vh] rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden"
            >
              <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <h3 className="font-display text-base font-bold">Comments</h3>
                <button
                  type="button"
                  onClick={() => setActiveCommentsPost(null)}
                  aria-label="Close comments"
                  className="h-8 w-8 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {commentsLoading ? (
                  <p className="text-xs text-slate-500 text-center py-6">Loading comments…</p>
                ) : comments.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-8">
                    No comments yet. Start the discussion!
                  </p>
                ) : (
                  comments.map((cmt) => {
                    if (blockedSet.has(cmt.authorId)) return null;
                    const member = memberMap.get(cmt.authorId);
                    return (
                      <div key={cmt.id} className="flex items-start gap-2.5">
                        <AvatarBadge
                          name={member?.displayName ?? cmt.authorName}
                          avatarId={member?.avatarId ?? cmt.authorAvatarId}
                          photoUrl={member?.photoUrl ?? cmt.authorPhotoUrl}
                          frameId={member?.equippedFrame}
                          size="xs"
                          className="mt-0.5"
                        />
                        <div className="flex-1 min-w-0 rounded-2xl bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold truncate">
                              {member?.displayName ?? cmt.authorName}
                              {cmt.authorRole === 'teacher' ? ' · Teacher' : ''}
                            </span>
                            <span className="text-[10px] text-slate-400 shrink-0">
                              {formatRelativeDate(cmt.createdAt)}
                            </span>
                          </div>
                          <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5 break-words">
                            {cmt.text}
                          </p>
                        </div>
                        {(isTeacher || cmt.authorId === uid) && (
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(cmt)}
                            aria-label="Delete comment"
                            className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleAddComment} className="p-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                <input
                  type="text"
                  maxLength={600}
                  value={commentDraft}
                  onChange={(e) => setCommentDraft(e.target.value)}
                  placeholder="Write a comment…"
                  className="flex-1 min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/50"
                />
                <button
                  type="submit"
                  disabled={!commentDraft.trim()}
                  aria-label="Send comment"
                  className="min-h-[42px] min-w-[42px] rounded-xl madss-gradient text-white flex items-center justify-center disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Share to Chat Modal */}
      <AnimatePresence>
        {sharePost && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setSharePost(null)}
          >
            <motion.div
              initial={{ y: 28, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold">Share Post to Chat</h3>
                <button type="button" onClick={() => setSharePost(null)} className="h-8 w-8 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <input
                type="text"
                maxLength={200}
                value={shareNote}
                onChange={(e) => setShareNote(e.target.value)}
                placeholder="Add a message (optional)…"
                className="w-full min-h-[40px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-xs"
              />
              <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {chats.filter((c) => c.type !== 'announcement' || isTeacher).length === 0 ? (
                  <p className="text-xs text-slate-500 py-5 text-center">Start a chat first to share posts.</p>
                ) : (
                  chats
                    .filter((c) => c.type !== 'announcement' || isTeacher)
                    .map((c) => (
                      <div key={c.id} className="py-2.5 flex items-center justify-between gap-2">
                        <span className="text-sm font-medium truncate">{c.title}</span>
                        <button
                          type="button"
                          disabled={shareBusy}
                          onClick={() => handleShareToChat(c.id)}
                          className="min-h-[34px] rounded-xl madss-gradient px-3 text-xs font-semibold text-white disabled:opacity-50"
                        >
                          Send
                        </button>
                      </div>
                    ))
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Report Post Modal */}
      <AnimatePresence>
        {reportPost && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setReportPost(null)}
          >
            <motion.form
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSubmitReport}
              className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3"
            >
              <h3 className="font-display text-base font-bold">Report Post</h3>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value as ReportReason)}
                className="w-full min-h-[40px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-xs"
              >
                <option value="inappropriate">Inappropriate content</option>
                <option value="bullying">Bullying or unkind</option>
                <option value="spam">Spam</option>
                <option value="safety">Safety concern</option>
                <option value="other">Other</option>
              </select>
              <textarea
                rows={2}
                maxLength={500}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Details for teachers (optional)"
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-3 text-xs"
              />
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setReportPost(null)} className="flex-1 min-h-[40px] rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold">
                  Cancel
                </button>
                <button type="submit" className="flex-1 min-h-[40px] rounded-xl bg-amber-500 text-slate-950 text-xs font-bold">
                  Submit Report
                </button>
              </div>
            </motion.form>
          </motion.div>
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
            onMessage={onStartDmWith}
            onToggleBlock={(targetUid) => {
              toggleBlockUser(targetUid).catch(() => {});
            }}
          />
        )}
      </AnimatePresence>
      {/* Photo Studio Modal */}
      {photoStudioOpen && (
        <PhotoStudioModal
          initialImageUrl={newPhoto || undefined}
          title="Post Photo & Collage Studio"
          onClose={() => setPhotoStudioOpen(false)}
          onApply={(editedUrl) => {
            setNewPhoto(editedUrl);
          }}
        />
      )}
    </div>
  );
}
