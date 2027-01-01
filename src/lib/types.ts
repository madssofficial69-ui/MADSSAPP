import type { Timestamp } from 'firebase/firestore';

export type AvatarId =
  | 'indigo-owl'
  | 'teal-spark'
  | 'blue-comet'
  | 'gold-lion'
  | 'sky-falcon'
  | 'cyan-wave'
  | 'royal-lotus'
  | 'mint-fox';

export type UserRole = 'student' | 'teacher' | 'leader';
export type SectionColorId = 'Blue' | 'Green' | 'Yellow' | 'Orange';
export type ThemePreference = 'system' | 'light' | 'dark' | 'amoled';
export type ChatType = 'dm' | 'group' | 'announcement';
export type ReactionKey = 'thumbsUp' | 'heart' | 'laugh' | 'party' | 'fire' | 'clap';
export type ReportReason = 'bullying' | 'inappropriate' | 'spam' | 'safety' | 'other';

export type BannerId =
  | 'aurora-indigo'
  | 'teal-ocean'
  | 'gold-sunset'
  | 'midnight-sky'
  | 'emerald-forest'
  | 'royal-plum'
  | 'crimson-glow'
  | 'slate-minimal';

export type AccentColorId = 'indigo' | 'teal' | 'gold' | 'rose' | 'sky' | 'violet';
export type ChatWallpaperId = 'default' | 'indigo' | 'teal' | 'warm' | 'grid';
export type PostCategory = 'post' | 'doubt' | 'kindness' | 'lostfound';
export type LostFoundStatus = 'none' | 'lost' | 'found' | 'resolved';

export type ContentAudience = 'everyone' | 'mutual' | 'private';

export interface UserProfile {
  uid: string;
  displayName: string;
  avatarId: AvatarId;
  photoUrl?: string;
  bannerId?: BannerId;
  bio?: string;
  statusText?: string;
  statusEmoji?: string;
  accentColor?: AccentColorId;
  pronouns?: string;
  favoriteSubject?: string;
  isPrivate?: boolean;
  hideOnlineStatus?: boolean;
  hideReadReceipts?: boolean;
  hideTypingIndicator?: boolean;
  allowCalls?: 'mutual' | 'nobody';
  allowStoryReplies?: 'everyone' | 'mutual' | 'nobody';
  hideLevelCoins?: boolean;
  allowVideoComments?: 'everyone' | 'mutual' | 'nobody';
  defaultPostAudience?: ContentAudience;
  defaultStoryAudience?: ContentAudience;
  defaultTapeAudience?: ContentAudience;
  defaultVideoAudience?: ContentAudience;
  isOnline?: boolean;
  lastSeenMs?: number;
  equippedFrame?: string;
  equippedBadge?: string;
  equippedEntry?: string;
  equippedMork?: string;
  petSpeciesId?: string;
  petNickname?: string;
  petStage?: number;
  petAccessory?: string;
  banned?: boolean;
  banReason?: string;
  bannedBy?: string;
  bannedAtMs?: number;
  isDeveloper?: boolean;
  isAdmin?: boolean;
  customPowers?: string[];
  e2eePublicKey?: string;
  role: UserRole;
  classId: string;
  grade: string;
  section: string;
  xp: number;
  level: number;
  coins: number;
  streak: number;
  lastStreakDate: string;
  theme: ThemePreference;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface UserPrivate {
  uid: string;
  email: string;
  blockedUserIds: string[];
  completedHomeworkIds: string[];
  savedPostIds?: string[];
  pinnedChatIds?: string[];
  starredMessageIds?: string[];
  chatWallpaper?: ChatWallpaperId;
  unlockedItems?: string[];
  quizHints?: number;
  streakFreezes?: number;
  xpBoostUntilMs?: number;
  blurPreviews?: boolean;
  blurOnInactiveTab?: boolean;
  autoDeleteChats?: 'off' | '24h' | '7d';
  e2eeKeyBackup?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface DailyMission {
  dateKey: string;
  checkedAnnouncements: boolean;
  sentMessage: boolean;
  completedHomework: boolean;
  claimedIds: string[];
  updatedAt?: Timestamp | null;
}

export interface ClassCodeDoc {
  code: string;
  classId: string;
  className: string;
  grade: string;
  section: string;
  createdBy: string;
  active: boolean;
  createdAt?: Timestamp | null;
}

export interface Classroom {
  classId: string;
  name: string;
  grade: string;
  section: string;
  joinCode: string;
  teacherId: string;
  createdAt?: Timestamp | null;
}

export interface ClassMember {
  uid: string;
  displayName: string;
  avatarId: AvatarId;
  photoUrl?: string;
  bannerId?: BannerId;
  bio?: string;
  statusText?: string;
  statusEmoji?: string;
  accentColor?: AccentColorId;
  pronouns?: string;
  favoriteSubject?: string;
  isPrivate?: boolean;
  hideOnlineStatus?: boolean;
  hideLevelCoins?: boolean;
  allowCalls?: 'mutual' | 'nobody';
  isOnline?: boolean;
  lastSeenMs?: number;
  equippedFrame?: string;
  equippedBadge?: string;
  equippedEntry?: string;
  equippedMork?: string;
  customPowers?: string[];
  petSpeciesId?: string;
  petNickname?: string;
  petStage?: number;
  petAccessory?: string;
  banned?: boolean;
  banReason?: string;
  bannedBy?: string;
  bannedAtMs?: number;
  isDeveloper?: boolean;
  isAdmin?: boolean;
  e2eePublicKey?: string;
  role: UserRole;
  section?: string;
  joinCode: string;
  joinedAt?: Timestamp | null;
}

export interface Announcement {
  id: string;
  classId: string;
  authorId: string;
  authorName: string;
  title: string;
  body: string;
  pinned: boolean;
  createdAt?: Timestamp | null;
}

export interface Homework {
  id: string;
  classId: string;
  subject: string;
  title: string;
  details: string;
  dueDate: string;
  authorId: string;
  authorName: string;
  createdAt?: Timestamp | null;
}

export interface Chat {
  id: string;
  classId: string;
  type: ChatType;
  title: string;
  description: string;
  createdBy: string;
  participantIds: string[];
  dmKey: string;
  isEncrypted?: boolean;
  encryptedKeys?: Record<string, { ct: string; iv: string; fromPub: string }>;
  lastMessageText: string;
  lastMessageSenderId: string;
  lastMessageAt?: Timestamp | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface TypingStatus {
  uid: string;
  displayName: string;
  isTyping: boolean;
  updatedAt?: Timestamp | null;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  classId: string;
  senderId: string;
  senderName: string;
  senderAvatarId: AvatarId;
  senderRole: UserRole;
  text: string;
  photoDataUrl: string;
  msgKind?: 'text' | 'photo' | 'gif' | 'meme' | 'file';
  gifId?: string;
  memeTop?: string;
  memeBottom?: string;
  attachmentName?: string;
  attachmentType?: string;
  attachmentSize?: number;
  attachmentDataUrl?: string;
  isEncrypted?: boolean;
  encVersion?: number;
  ciphertext?: string;
  iv?: string;
  senderPub?: string;
  encryptedPhoto?: string;
  photoIv?: string;
  expiresAtMs?: number;
  replyToId: string;
  replyToSender: string;
  replyToSnippet: string;
  reactions: Record<string, string[]>;
  readBy: string[];
  deleted: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface MoodNote {
  id: string;
  uid: string;
  classId: string;
  displayName: string;
  avatarId: AvatarId;
  photoUrl?: string;
  emoji: string;
  note: string;
  vibeTag?: string;
  expiresAtMs: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SafetyReport {
  id: string;
  classId: string;
  reporterId: string;
  targetUserId: string;
  targetChatId: string;
  targetMessageId: string;
  reason: ReportReason;
  details: string;
  status: 'open' | 'reviewed';
  createdAt?: Timestamp | null;
}

export interface Story {
  id: string;
  classId: string;
  authorId: string;
  authorName: string;
  authorAvatarId: AvatarId;
  authorPhotoUrl: string;
  authorRole: UserRole;
  mediaType: 'text' | 'photo';
  photoDataUrl: string;
  bgGradient: string;
  caption: string;
  moodEmoji: string;
  viewerIds: string[];
  reactions: Record<string, string[]>;
  fontStyle?: 'classic' | 'bold' | 'italic' | 'mono';
  pollQuestion?: string;
  pollOptions?: string[];
  pollVotes?: Record<string, number>;
  audience?: 'all' | 'mutual' | 'private';
  expiresAtMs: number;
  createdAt?: Timestamp | null;
}

export interface FeedPost {
  id: string;
  classId: string;
  category: PostCategory;
  isAnonymous: boolean;
  authorId: string;
  authorName: string;
  authorAvatarId: AvatarId;
  authorPhotoUrl: string;
  authorRole: UserRole;
  caption: string;
  photoDataUrl: string;
  videoDataUrl?: string;
  bgGradient: string;
  subjectTag: string;
  locationTag: string;
  lostFoundStatus: LostFoundStatus;
  pollQuestion: string;
  pollOptions: string[];
  pollVotes: Record<string, number>;
  likedBy: string[];
  reactions?: Record<string, string[]>;
  moodTag?: string;
  codeSnippet?: string;
  audience?: ContentAudience;
  commentCount: number;
  solved: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type CampusVideoKind = 'tape' | 'video';

export interface CampusVideo {
  id: string;
  classId: string;
  kind: CampusVideoKind;
  authorId: string;
  authorName: string;
  authorAvatarId: AvatarId;
  authorPhotoUrl: string;
  authorRole: UserRole;
  title: string;
  description: string;
  category: string;
  videoUrl: string;
  videoDataUrl?: string;
  thumbnailDataUrl?: string;
  durationSec: number;
  likedBy: string[];
  savedBy?: string[];
  viewCount: number;
  chapters?: string;
  audience?: ContentAudience;
  createdAt?: Timestamp | null;
}

export const TAPE_MAX_SECONDS = 60;
export const LONG_VIDEO_MAX_SECONDS = 1800;

export type FollowRequestStatus = 'pending' | 'accepted' | 'declined';

export interface FollowRequest {
  id: string;
  classId: string;
  fromUid: string;
  fromName: string;
  fromAvatarId: AvatarId;
  fromPhotoUrl: string;
  toUid: string;
  toName: string;
  toAvatarId: AvatarId;
  toPhotoUrl: string;
  status: FollowRequestStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type VoiceCallStatus = 'ringing' | 'accepted' | 'declined' | 'ended' | 'missed';
export type CallType = 'audio' | 'video';

export interface VoiceCall {
  id: string;
  classId: string;
  callType?: CallType;
  callerId: string;
  callerName: string;
  callerAvatarId: AvatarId;
  callerPhotoUrl: string;
  calleeId: string;
  calleeName: string;
  calleeAvatarId: AvatarId;
  calleePhotoUrl: string;
  status: VoiceCallStatus;
  offer: string;
  answer: string;
  callerCandidates: string[];
  calleeCandidates: string[];
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface PostComment {
  id: string;
  postId: string;
  classId: string;
  authorId: string;
  authorName: string;
  authorAvatarId: AvatarId;
  authorPhotoUrl: string;
  authorRole: UserRole;
  text: string;
  createdAt?: Timestamp | null;
}

export type PlannerKind = 'task' | 'timetable';
export type PlannerPriority = 'low' | 'medium' | 'high';
export type WeekdayKey = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';

export interface PlannerItem {
  id: string;
  kind: PlannerKind;
  title: string;
  subject: string;
  dueDate: string;
  priority: PlannerPriority;
  done: boolean;
  day: WeekdayKey;
  startTime: string;
  endTime: string;
  note: string;
  color: AccentColorId;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type WalletEntryType = 'income' | 'expense' | 'saving';

export interface WalletEntry {
  id: string;
  type: WalletEntryType;
  amount: number;
  category: string;
  note: string;
  dateKey: string;
  createdAt?: Timestamp | null;
}

export type HealthMood = 'Energized' | 'Happy' | 'Calm' | 'Tired' | 'Stressed';

export interface HealthLog {
  dateKey: string;
  waterGlasses: number;
  sleepHours: number;
  activeMinutes: number;
  steps: number;
  mood: HealthMood;
  note: string;
  updatedAt?: Timestamp | null;
}

// School Organization Hub types
export type OrgRole = 'owner' | 'teacher' | 'student';
export type AttendanceStatus = 'present' | 'absent' | 'late';

export interface Organization {
  id: string;
  name: string;
  schoolType: string;
  description: string;
  joinCode: string;
  ownerId: string;
  ownerName: string;
  memberIds: string[];
  memberCount: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface OrgCodeDoc {
  code: string;
  orgId: string;
  name: string;
  ownerId: string;
  active: boolean;
  createdAt?: Timestamp | null;
}

export interface OrgMember {
  uid: string;
  displayName: string;
  avatarId: AvatarId;
  photoUrl?: string;
  role: OrgRole;
  grade?: string;
  section?: string;
  rollNo?: string;
  isDeveloper?: boolean;
  joinedAt?: Timestamp | null;
}

export interface OrgAssignment {
  id: string;
  title: string;
  subject: string;
  details: string;
  dueDate: string;
  targetGrade: string;
  maxPoints: number;
  authorId: string;
  authorName: string;
  attachmentNote?: string;
  createdAt?: Timestamp | null;
}

export interface OrgSubmission {
  uid: string;
  studentName: string;
  status: 'submitted' | 'graded';
  responseText: string;
  score?: number | null;
  feedback?: string;
  submittedAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface OrgAnnouncement {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  authorId: string;
  authorName: string;
  createdAt?: Timestamp | null;
}

export interface OrgAttendance {
  dateKey: string;
  records: Record<string, AttendanceStatus>;
  markedBy: string;
  updatedAt?: Timestamp | null;
}

export interface OrgTimetableSlot {
  id: string;
  day: WeekdayKey;
  startTime: string;
  endTime: string;
  subject: string;
  teacherName: string;
  room: string;
  createdAt?: Timestamp | null;
}

export const AVATAR_OPTIONS: {
  id: AvatarId;
  label: string;
  symbol: string;
  gradient: string;
}[] = [
  { id: 'indigo-owl', label: 'Indigo Owl', symbol: 'IO', gradient: 'from-indigo-600 to-blue-500' },
  { id: 'teal-spark', label: 'Teal Crest', symbol: 'TC', gradient: 'from-teal-500 to-cyan-600' },
  { id: 'blue-comet', label: 'Blue Comet', symbol: 'BC', gradient: 'from-blue-600 to-indigo-700' },
  { id: 'gold-lion', label: 'Gold Lion', symbol: 'GL', gradient: 'from-amber-500 to-yellow-600' },
  { id: 'sky-falcon', label: 'Sky Falcon', symbol: 'SF', gradient: 'from-sky-500 to-blue-600' },
  { id: 'cyan-wave', label: 'Cyan Wave', symbol: 'CW', gradient: 'from-cyan-500 to-teal-600' },
  { id: 'royal-lotus', label: 'Royal Crest', symbol: 'RC', gradient: 'from-indigo-700 to-teal-600' },
  { id: 'mint-fox', label: 'Emerald Star', symbol: 'ES', gradient: 'from-emerald-500 to-teal-600' },
];

export const BANNER_OPTIONS: { id: BannerId; label: string; gradient: string }[] = [
  { id: 'aurora-indigo', label: 'Aurora Indigo', gradient: 'from-indigo-700 via-blue-600 to-teal-500' },
  { id: 'teal-ocean', label: 'Teal Ocean', gradient: 'from-teal-700 via-cyan-600 to-sky-500' },
  { id: 'gold-sunset', label: 'Gold Sunset', gradient: 'from-amber-500 via-orange-500 to-rose-500' },
  { id: 'midnight-sky', label: 'Midnight Sky', gradient: 'from-slate-900 via-indigo-900 to-blue-800' },
  { id: 'emerald-forest', label: 'Emerald Wave', gradient: 'from-emerald-700 via-teal-600 to-cyan-500' },
  { id: 'royal-plum', label: 'Royal Dusk', gradient: 'from-violet-800 via-indigo-700 to-fuchsia-600' },
  { id: 'crimson-glow', label: 'Coral Pulse', gradient: 'from-rose-600 via-pink-500 to-amber-400' },
  { id: 'slate-minimal', label: 'Clean Slate', gradient: 'from-slate-700 via-slate-600 to-teal-700' },
];

export const ACCENT_OPTIONS: { id: AccentColorId; label: string; ring: string; swatch: string; text: string }[] = [
  { id: 'indigo', label: 'Indigo', ring: 'ring-indigo-500', swatch: 'bg-indigo-600', text: 'text-indigo-600 dark:text-indigo-400' },
  { id: 'teal', label: 'Teal', ring: 'ring-teal-500', swatch: 'bg-teal-500', text: 'text-teal-600 dark:text-teal-400' },
  { id: 'gold', label: 'Gold', ring: 'ring-amber-400', swatch: 'bg-amber-400', text: 'text-amber-600 dark:text-amber-400' },
  { id: 'rose', label: 'Coral', ring: 'ring-rose-500', swatch: 'bg-rose-500', text: 'text-rose-600 dark:text-rose-400' },
  { id: 'sky', label: 'Sky', ring: 'ring-sky-500', swatch: 'bg-sky-500', text: 'text-sky-600 dark:text-sky-400' },
  { id: 'violet', label: 'Violet', ring: 'ring-violet-500', swatch: 'bg-violet-500', text: 'text-violet-600 dark:text-violet-400' },
];

export const STORY_GRADIENTS: { id: string; label: string; className: string }[] = [
  { id: 'indigo-teal', label: 'Ocean', className: 'from-indigo-700 via-blue-600 to-teal-500' },
  { id: 'sunset-gold', label: 'Sunset', className: 'from-rose-500 via-orange-500 to-amber-400' },
  { id: 'emerald-sky', label: 'Fresh', className: 'from-emerald-600 via-teal-500 to-cyan-500' },
  { id: 'royal-night', label: 'Night', className: 'from-slate-900 via-indigo-900 to-violet-800' },
  { id: 'berry-glow', label: 'Berry', className: 'from-fuchsia-700 via-pink-600 to-rose-500' },
  { id: 'sky-cobalt', label: 'Skyline', className: 'from-sky-500 via-blue-600 to-indigo-700' },
];

export const STATUS_PRESETS: { emoji: string; text: string }[] = [
  { emoji: '📚', text: 'Studying for exams' },
  { emoji: '🎧', text: 'Music & focus mode' },
  { emoji: '🏀', text: 'At sports practice' },
  { emoji: '🎨', text: 'Working on a project' },
  { emoji: '💡', text: 'Happy to help with doubts' },
  { emoji: '⚡', text: 'Feeling energized today' },
  { emoji: '💻', text: 'Coding & robotics' },
  { emoji: '☕', text: 'Taking a quick break' },
];

export const CHAT_WALLPAPERS: { id: ChatWallpaperId; label: string; className: string }[] = [
  { id: 'default', label: 'Classic', className: 'bg-slate-50/70 dark:bg-slate-950/60' },
  { id: 'indigo', label: 'Indigo Mist', className: 'bg-gradient-to-br from-indigo-50 via-slate-50 to-blue-50 dark:from-indigo-950/50 dark:via-slate-950 dark:to-blue-950/40' },
  { id: 'teal', label: 'Teal Breeze', className: 'bg-gradient-to-br from-teal-50 via-cyan-50/60 to-slate-50 dark:from-teal-950/40 dark:via-slate-950 dark:to-cyan-950/40' },
  { id: 'warm', label: 'Warm Paper', className: 'bg-gradient-to-br from-amber-50/70 via-stone-50 to-orange-50/50 dark:from-amber-950/25 dark:via-slate-950 dark:to-stone-900' },
  { id: 'grid', label: 'Notebook', className: 'bg-slate-50 dark:bg-slate-950 [background-image:radial-gradient(rgba(99,102,241,0.14)_1px,transparent_1px)] [background-size:18px_18px]' },
];

export const QUICK_EMOJIS = ['😊', '😂', '❤️', '🔥', '👍', '🎉', '🙌', '🤩', '📚', '💡', '✨', '💯', '👏', '😎', '🙏', '✅'];

export const REACTION_OPTIONS: { key: ReactionKey; emoji: string; label: string }[] = [
  { key: 'thumbsUp', emoji: '👍', label: 'Like' },
  { key: 'heart', emoji: '❤️', label: 'Love' },
  { key: 'laugh', emoji: '😂', label: 'Laugh' },
  { key: 'party', emoji: '🎉', label: 'Celebrate' },
  { key: 'fire', emoji: '🔥', label: 'Great' },
  { key: 'clap', emoji: '👏', label: 'Applause' },
];

export const MAX_PHOTO_DATA_URL_LENGTH = 360000;
export const MAX_ATTACHMENT_DATA_URL_LENGTH = 360000;
export const MAX_ATTACHMENT_FILE_BYTES = 250000;
export const MAX_VIDEO_DATA_URL_LENGTH = 720000;
export const MAX_AVATAR_DATA_URL_LENGTH = 150000;
export const STORY_TTL_MS = 24 * 60 * 60 * 1000;
export const ONLINE_WINDOW_MS = 150_000;
export const DEFAULT_SCHOOL_ID = 'madss-school';
export const DEFAULT_SCHOOL_JOIN_CODE = 'MADSS';

export function isMemberOnline(
  m?: { isOnline?: boolean; lastSeenMs?: number } | null,
  nowMs: number = Date.now()
): boolean {
  return Boolean(
    m &&
      m.isOnline === true &&
      typeof m.lastSeenMs === 'number' &&
      nowMs - m.lastSeenMs < ONLINE_WINDOW_MS
  );
}

export function getFollowRequestId(fromUid: string, toUid: string): string {
  return `${fromUid}__${toUid}`;
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateKey(): string {
  const now = new Date();
  now.setDate(now.getDate() - 1);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export const MAX_LEVEL = 100;

/** Total cumulative XP required to reach a given level (progressive curve). */
export function getXpRequiredForLevel(level: number): number {
  const clamped = Math.min(MAX_LEVEL, Math.max(1, Math.floor(level || 1)));
  if (clamped <= 1) return 0;
  // Harder progression: XP for step L -> L+1 = 200 + (L - 1) * 75
  const n = clamped - 1;
  return Math.round(n * 200 + (75 * n * (n - 1)) / 2);
}

/** XP needed to advance from `level` to `level + 1`. */
export function getXpStepForLevel(level: number): number {
  const clamped = Math.min(MAX_LEVEL, Math.max(1, Math.floor(level || 1)));
  if (clamped >= MAX_LEVEL) return 0;
  return 200 + (clamped - 1) * 75;
}

export function computeLevelFromXp(xp: number): number {
  const safeXp = Math.max(0, Math.floor(xp || 0));
  let lvl = 1;
  while (lvl < MAX_LEVEL && safeXp >= getXpRequiredForLevel(lvl + 1)) {
    lvl++;
  }
  return lvl;
}

export function getXpIntoCurrentLevel(xp: number): number {
  const safeXp = Math.max(0, Math.floor(xp || 0));
  const lvl = computeLevelFromXp(safeXp);
  if (lvl >= MAX_LEVEL) return 100;
  const start = getXpRequiredForLevel(lvl);
  const span = getXpStepForLevel(lvl);
  if (span <= 0) return 100;
  return Math.min(100, Math.max(0, Math.round(((safeXp - start) / span) * 100)));
}

export function generateClassCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

export function generateId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const time = Date.now().toString(36);
  return `${prefix}_${time}_${rand}`;
}

export function getDmKey(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join('__');
}

export function formatTimeShort(ts?: Timestamp | null): string {
  if (!ts) return '';
  const date = ts.toDate();
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatRelativeDate(ts?: Timestamp | null): string {
  if (!ts) return 'Just now';
  const date = ts.toDate();
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return 'M';
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return cleaned.slice(0, 2).toUpperCase();
}

export const SHOP_BANNER_GRADIENTS: Record<string, string> = {
  'banner-neon-tokyo': 'from-fuchsia-700 via-indigo-700 to-cyan-500',
  'banner-mango-shake': 'from-amber-400 via-orange-400 to-yellow-300',
  'banner-berry-soda': 'from-rose-500 via-pink-500 to-purple-600',
  'banner-mint-lagoon': 'from-emerald-500 via-teal-400 to-cyan-400',
  'banner-storm-cloud': 'from-slate-800 via-indigo-900 to-slate-600',
  'banner-sakura-sky': 'from-pink-300 via-rose-400 to-sky-400',
  'banner-lava-lamp': 'from-red-700 via-orange-600 to-amber-400',
  'banner-aurora-borealis': 'from-emerald-500 via-teal-600 to-indigo-900',
  'banner-cyber-grid': 'from-slate-950 via-emerald-900 to-lime-500',
  'banner-desert-dunes': 'from-amber-600 via-orange-500 to-rose-400',
  'banner-royal-velvet': 'from-purple-950 via-fuchsia-800 to-rose-600',
  'banner-deep-space': 'from-slate-950 via-indigo-800 to-fuchsia-600',
  'banner-golden-hour': 'from-amber-300 via-orange-400 to-pink-500',
  'banner-ocean-prism': 'from-blue-700 via-cyan-500 to-teal-300',
  'banner-mythic-rainbow': 'from-rose-500 via-amber-400 via-emerald-400 to-indigo-600',
};

export function getBannerGradient(bannerId?: BannerId | string): string {
  if (bannerId && SHOP_BANNER_GRADIENTS[bannerId]) return SHOP_BANNER_GRADIENTS[bannerId];
  return BANNER_OPTIONS.find((b) => b.id === bannerId)?.gradient ?? BANNER_OPTIONS[0].gradient;
}

export function getStoryGradient(id?: string): string {
  return STORY_GRADIENTS.find((g) => g.id === id)?.className ?? STORY_GRADIENTS[0].className;
}

export function getAccentOption(accentId?: AccentColorId | string) {
  return ACCENT_OPTIONS.find((a) => a.id === accentId) ?? ACCENT_OPTIONS[0];
}

/**
 * Compresses an image File client-side into a JPEG data URL strictly under
 * maxLength bytes so Firestore documents remain safely under 1 MB.
 */
export async function compressImageToDataUrl(
  file: File,
  maxLength: number = MAX_PHOTO_DATA_URL_LENGTH,
  initialMaxDim = 960
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPEG, PNG, or WebP).');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Could not read the selected image.'));
      image.src = objectUrl;
    });

    let maxDim = initialMaxDim;
    let quality = 0.74;
    let dataUrl = '';

    for (let attempt = 0; attempt < 7; attempt++) {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Image compression is not supported on this browser.');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= maxLength) {
        return dataUrl;
      }
      maxDim = Math.round(maxDim * 0.76);
      quality = Math.max(0.38, quality - 0.1);
    }

    throw new Error('Photo is still too large after compression. Please pick a smaller image.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Crops and compresses an avatar image into a crisp square JPEG data URL (< 150 KB).
 */
export async function compressAvatarToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPEG, PNG, or WebP).');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Could not read the selected image.'));
      image.src = objectUrl;
    });

    const side = Math.min(img.width, img.height);
    const sx = (img.width - side) / 2;
    const sy = (img.height - side) / 2;

    let dim = 280;
    let quality = 0.78;
    for (let attempt = 0; attempt < 5; attempt++) {
      const canvas = document.createElement('canvas');
      canvas.width = dim;
      canvas.height = dim;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Image compression is not supported on this browser.');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, dim, dim);
      ctx.drawImage(img, sx, sy, side, side, 0, 0, dim, dim);
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= MAX_AVATAR_DATA_URL_LENGTH) {
        return dataUrl;
      }
      dim = Math.round(dim * 0.78);
      quality = Math.max(0.45, quality - 0.1);
    }
    throw new Error('Profile photo is too large. Please try another image.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export const SECTION_OPTIONS: {
  id: SectionColorId;
  label: string;
  swatch: string;
  badge: string;
  chipClass: string;
  hex: string;
}[] = [
  {
    id: 'Blue',
    label: 'Blue Section',
    swatch: 'bg-blue-500',
    badge: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-400/40',
    chipClass: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-400/40',
    hex: '#3b82f6',
  },
  {
    id: 'Green',
    label: 'Green Section',
    swatch: 'bg-emerald-500',
    badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40',
    chipClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40',
    hex: '#10b981',
  },
  {
    id: 'Yellow',
    label: 'Yellow Section',
    swatch: 'bg-amber-400',
    badge: 'bg-amber-400/20 text-amber-800 dark:text-amber-300 border-amber-400/50',
    chipClass: 'bg-amber-400/20 text-amber-800 dark:text-amber-300 border-amber-400/50',
    hex: '#f59e0b',
  },
  {
    id: 'Orange',
    label: 'Orange Section',
    swatch: 'bg-orange-500',
    badge: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-400/40',
    chipClass: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-400/40',
    hex: '#f97316',
  },
];

export const ROLE_OPTIONS: { id: UserRole; label: string; badge: string; emoji: string }[] = [
  { id: 'student', label: 'Student', badge: '🎒', emoji: '🎒' },
  { id: 'leader', label: 'Class Leader', badge: '⭐', emoji: '⭐' },
  { id: 'teacher', label: 'Teacher', badge: '🎓', emoji: '🎓' },
];

export function formatRoleLabel(role?: UserRole | string | null): string {
  if (role === 'teacher') return 'Teacher';
  if (role === 'leader') return 'Class Leader';
  return 'Student';
}

export function getSectionOption(section?: string | null) {
  const clean = (section ?? '').trim().toLowerCase();
  return SECTION_OPTIONS.find((s) => s.id.toLowerCase() === clean) ?? SECTION_OPTIONS[0];
}

