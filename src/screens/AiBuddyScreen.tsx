import React, { useEffect, useRef, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  BookOpen,
  Bot,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Film,
  Globe,
  History,
  Image as ImageIcon,
  ImagePlus,
  Loader2,
  MessageCircle,
  MessageSquarePlus,
  Mic,
  PlayCircle,
  RotateCcw,
  ScanSearch,
  Send,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import { speakClean, stopSpeech } from '../lib/speech';
import { MarkdownText } from '../components/MarkdownText';
import { NeoVoiceModeModal } from '../components/NeoVoiceModeModal';
import { useAuth } from '../contexts/AuthContext';
import {
  archiveAiSession,
  deleteAiSession,
  loadAiSessions,
  subscribeHistory,
  type AiSavedSession,
} from '../lib/activityHistory';
import {
  AI_DAILY_IMAGE_LIMIT,
  AI_DAILY_VIDEO_LIMIT,
  renderStoryboardToWebm,
  svgToPngDataUrl,
  svgToSafeDataUrl,
  type AiMediaAspectRatio,
  type GeneratedVideoPlan,
} from '../lib/aiMedia';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { QUIZ_GRADES, QUIZ_SUBJECTS } from '../lib/quizBank';
import { playSend, playTap, playVictory } from '../lib/sounds';
import { getTodayDateKey } from '../lib/types';
import { CUSTOMIZATION_LOCKED_REPLY, isAiCustomizationAttempt, isCustomizationUnlocked } from '../lib/customizationLock';
import { generateClientAiReply, generateClientSvgArtwork, generateClientVideoStoryboard } from '../lib/freeAiClient';

interface SourceLink {
  url: string;
  title?: string;
}

interface AssistantMsg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  imagePreview?: string;
  sources?: SourceLink[];
  engine?: 'gemini' | 'builtin';
  error?: boolean;
}

interface GeneratedImageItem {
  id: string;
  title: string;
  caption: string;
  style: string;
  aspectRatio: AiMediaAspectRatio;
  svg: string;
  safeUrl: string;
  engine: 'gemini' | 'builtin';
}

interface GeneratedVideoItem {
  id: string;
  plan: GeneratedVideoPlan;
  blobUrl: string;
  durationSec: number;
  engine: 'gemini' | 'builtin';
}

type NeoTab = 'chat' | 'image' | 'video' | 'analyzer';

interface AnalyzerMediaItem {
  id: string;
  kind: 'video' | 'tape' | 'post';
  title: string;
  description: string;
  authorName: string;
  category?: string;
  videoUrl?: string;
  createdAtMs?: number;
}

const AI_PERSONAS = [
  { id: 'chill', label: 'Real Friend', emoji: '🤝' },
  { id: 'creative', label: 'Creative', emoji: '✨' },
  { id: 'bestie', label: 'Bestie', emoji: '😊' },
  { id: 'coach', label: 'Coach', emoji: '🧭' },
  { id: 'storyteller', label: 'Story', emoji: '📖' },
  { id: 'exam_pro', label: 'Exam Pro', emoji: '🎯' },
  { id: 'socratic', label: 'Socratic', emoji: '🤔' },
  { id: 'coder', label: 'Coder', emoji: '💻' },
] as const;

const AI_MODES = [
  { id: 'chat', label: 'Chat' },
  { id: 'hint', label: 'Step Hint' },
  { id: 'explain5', label: 'Explain Simple' },
  { id: 'eli10', label: 'ELI10' },
  { id: 'summarize', label: 'Summarize' },
  { id: 'flashcards', label: 'Flashcards' },
  { id: 'code_debug', label: 'Code Debug' },
  { id: 'translate', label: 'Translate' },
  { id: 'debate', label: 'Debate' },
  { id: 'plan', label: 'Study Plan' },
  { id: 'essay', label: 'Essay Coach' },
  { id: 'quiz_me', label: 'Quiz Me' },
] as const;

const AI_MODELS = [
  { id: 'neo-auto', label: 'Auto (Best Free)' },
  { id: 'neo-deep-pro', label: 'Mork Deep Pro' },
  { id: 'neo-smart', label: 'Mork Smart' },
  { id: 'neo-fast', label: 'Mork Fast' },
  { id: 'neo-offline', label: 'Offline Friend' },
] as const;

const AI_LENGTHS = [
  { id: 'short', label: 'Short' },
  { id: 'medium', label: 'Medium' },
  { id: 'detailed', label: 'Detailed' },
] as const;

const AI_LANGUAGES = [
  'English',
  'Hinglish',
  'Hindi',
  'Tamil',
  'Telugu',
  'Kannada',
  'Malayalam',
  'Bengali',
  'Marathi',
  'Gujarati',
  'Punjabi',
  'Urdu',
  'Spanish',
  'French',
  'German',
  'Japanese',
] as const;

const AI_DEPTHS = [
  { id: 'minimal', label: 'Fast' },
  { id: 'medium', label: 'Balanced' },
  { id: 'high', label: 'Deep' },
] as const;

const ART_STYLES = [
  { id: 'illustrated', label: 'Illustrated' },
  { id: 'poster', label: 'Poster' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'neon', label: 'Neon' },
  { id: 'comic', label: 'Comic' },
  { id: 'diagram', label: 'Diagram' },
] as const;

const VIDEO_STYLES = [
  { id: 'cinematic', label: 'Cinematic' },
  { id: 'neon', label: 'Neon' },
  { id: 'playful', label: 'Playful' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'nature', label: 'Nature' },
  { id: 'retro', label: 'Retro' },
] as const;

const ASPECT_OPTIONS: Array<{ id: AiMediaAspectRatio; label: string }> = [
  { id: '1:1', label: '1:1 Square' },
  { id: '16:9', label: '16:9 Wide' },
  { id: '9:16', label: '9:16 Vertical' },
];

const AI_SUBJECTS = ['General', ...QUIZ_SUBJECTS.filter((s) => s !== 'True/False')];

const AI_HISTORY_KEY = 'madss_ai_buddy_history';

function getLocalQuotaKey(uid: string, dateKey: string) {
  return `madss_neo_quota_${uid}_${dateKey}`;
}

const QUICK_PROMPTS_BY_SUBJECT: Record<string, string[]> = {
  General: [
    'Hey Mork, how are you today?',
    'I had a rough day, cheer me up',
    'Tell me a funny joke',
    'Solve 2x + 5 = 17 step by step',
    'Build a 3-day study plan',
  ],
  Math: [
    'Solve 3x - 4 = 14 step by step',
    'Find the area of rectangle 9 by 6',
    'Solve x^2 - 5x + 6 = 0',
    'What is 25% of 240?',
    'Quiz me on fractions',
  ],
  Science: [
    'Explain photosynthesis in simple words',
    'Compare plant and animal cells',
    'What is the water cycle?',
    'Quiz me on DNA and genetics',
  ],
  Physics: [
    'Explain Ohm’s Law with an analogy',
    'Distance 120 km time 2 h — find speed',
    'Explain gravity in simple words',
    'Build a 3-day Physics revision plan',
  ],
  Chemistry: [
    'Explain atoms, protons, neutrons & electrons',
    'What is the pH scale?',
    'Convert 30 c to f',
    'Quiz me on the periodic table',
  ],
  English: [
    'Difference between simile and metaphor',
    'Tips to write a strong PEEL paragraph',
    'Quiz me on parts of speech',
    'Help me improve this essay opening',
  ],
  History: [
    'Give me a quick timeline of World War II',
    'How do I remember key history dates?',
    'Quiz me on major turning points',
    'Build a 4-day History study plan',
  ],
  Geography: [
    'Explain the water cycle step by step',
    'Name Earth’s continents and oceans',
    'Quiz me on world capitals',
    'How does latitude affect climate?',
  ],
  Coding: [
    'Explain loops and functions simply',
    'What is a stack vs a queue?',
    'Help me understand binary numbers',
    'Quiz me on coding basics',
  ],
  GK: [
    'Quiz me with a fun GK question',
    'Share 5 amazing science & world facts',
    'How many continents & oceans are there?',
    'Build a quick daily trivia habit',
  ],
  Biology: [
    'Explain mitosis vs meiosis simply',
    'How does the human heart pump blood?',
    'Explain ecosystems and food webs',
    'Quiz me on Biology basics',
  ],
  'Computer Science': [
    'Explain binary search vs linear search',
    'Convert 42 decimal to binary',
    'Show a Python loop example',
    'What is Big-O notation in simple words?',
  ],
  Astronomy: [
    'Explain how black holes form',
    'What are the phases of the Moon?',
    'What is a light-year?',
    'Quiz me on Astronomy',
  ],
  Economics: [
    'Explain supply and demand simply',
    'Compound interest on 1000 at 5% for 2 years',
    'What causes inflation?',
    'Difference between GDP and inflation',
  ],
  Civics: [
    'Explain the 3 branches of government',
    'What is democracy and rule of law?',
    'Explain fundamental rights simply',
    'Quiz me on Civics',
  ],
  'Art & Music': [
    'What are primary, secondary, and complementary colors?',
    'Explain the major scale in music',
    'Difference between warm and cool colors',
    'Quiz me on Art & Music',
  ],
  'Logic & Puzzles': [
    'Give me a clever logic puzzle',
    'What is the GCD and LCM of 12 and 18?',
    'Factorial of 6 step by step',
    'Quiz me on Logic & Puzzles',
  ],
  'World Languages': [
    'Teach me basic Spanish greetings',
    'Common French phrases for beginners',
    'How do I learn new vocabulary fast?',
    'Quiz me on World Languages',
  ],
};

const IMAGE_IDEA_PROMPTS = [
  'Neon rocket soaring over a purple planet',
  'Cozy forest cabin at golden sunset',
  'Calm ocean waves under a glowing moon',
  'Minimal geometric mountain sunrise poster',
];

const VIDEO_IDEA_PROMPTS = [
  'Journey through the stars to Mars',
  'How tiny seeds grow into tall trees',
  'Retro neon city night drive vibes',
  '3 quick tips to stay motivated every day',
];

const WELCOME_MSG: AssistantMsg = {
  id: 'welcome',
  role: 'assistant',
  text: "Hey! I'm **Mork** 😊 Think of me like a real friend who's always around to chat, joke around, talk through a tough day, or help crush homework. Oh—and hop into the **Image** or **Video** tab anytime to make up to **3 custom artworks** and **3 animated videos** every day for free!",
};

function loadSavedHistory(): AssistantMsg[] {
  try {
    const raw = window.localStorage.getItem(AI_HISTORY_KEY);
    if (!raw) return [WELCOME_MSG];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return [WELCOME_MSG];
    const clean = parsed
      .filter(
        (m): m is AssistantMsg =>
          m &&
          typeof m.id === 'string' &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.text === 'string'
      )
      .slice(-40);
    return clean.length > 0 ? clean : [WELCOME_MSG];
  } catch {
    return [WELCOME_MSG];
  }
}

async function compressPhotoForAi(file: File): Promise<{ mimeType: string; data: string; preview: string }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read image.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not load image.'));
    el.src = dataUrl;
  });

  const maxSide = 1024;
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  const outUrl = canvas.toDataURL('image/jpeg', 0.8);
  const commaIdx = outUrl.indexOf(',');
  return {
    mimeType: 'image/jpeg',
    data: outUrl.slice(commaIdx + 1),
    preview: outUrl,
  };
}

function triggerDownload(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function AiBuddyScreen({
  restoreSession,
  onClearRestoreSession,
}: {
  restoreSession?: AiSavedSession | null;
  onClearRestoreSession?: () => void;
}) {
  const { firebaseUser, profile } = useAuth();
  const activeUid = profile?.uid ?? firebaseUser?.uid ?? '';
  const todayKey = getTodayDateKey();

  const [activeTab, setActiveTab] = useState<NeoTab>('chat');

  // Chat state
  const [messages, setMessages] = useState<AssistantMsg[]>(() => loadSavedHistory());
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [engineMode, setEngineMode] = useState<'gemini' | 'builtin'>('builtin');
  const [grade, setGrade] = useState<string>('Grades 7-8');
  const [subject, setSubject] = useState<string>('General');
  const [persona, setPersona] = useState<(typeof AI_PERSONAS)[number]['id']>('chill');
  const [mode, setMode] = useState<(typeof AI_MODES)[number]['id']>('chat');
  const [depth, setDepth] = useState<(typeof AI_DEPTHS)[number]['id']>('medium');
  const [modelPref, setModelPref] = useState<(typeof AI_MODELS)[number]['id']>('neo-auto');
  const [answerLength, setAnswerLength] = useState<(typeof AI_LENGTHS)[number]['id']>('medium');
  const [outputLang, setOutputLang] = useState<(typeof AI_LANGUAGES)[number]>('English');
  const [proMax, setProMax] = useState(false);
  const [useSearch, setUseSearch] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [attachedImg, setAttachedImg] = useState<{ mimeType: string; data: string; preview: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [savedSessions, setSavedSessions] = useState<AiSavedSession[]>(() => loadAiSessions());
  const [historySearch, setHistorySearch] = useState('');
  const [showMoreOptions, setShowMoreOptions] = useState(false);

  // Daily quota state (3 images/day, 3 videos/day)
  const [imagesUsed, setImagesUsed] = useState(0);
  const [videosUsed, setVideosUsed] = useState(0);
  const [quotaLoading, setQuotaLoading] = useState(true);

  // Image generator state
  const [imgPrompt, setImgPrompt] = useState('');
  const [imgStyle, setImgStyle] = useState<(typeof ART_STYLES)[number]['id']>('illustrated');

  // Campus Video, Tape & Post Analyzer state
  const [analyzerItems, setAnalyzerItems] = useState<AnalyzerMediaItem[]>([]);
  const [analyzerLoading, setAnalyzerLoading] = useState(false);
  const [analyzerFilter, setAnalyzerFilter] = useState<'all' | 'video' | 'tape' | 'post'>('all');
  const [analyzerCustomInput, setAnalyzerCustomInput] = useState('');
  const [analyzerLoadedOnce, setAnalyzerLoadedOnce] = useState(false);

  const loadAnalyzerMedia = async () => {
    const cid = profile?.classId;
    if (!cid) return;
    setAnalyzerLoading(true);
    try {
      const [videosSnap, postsSnap] = await Promise.all([
        getDocs(query(collection(db, 'classes', cid, 'videos'), orderBy('createdAt', 'desc'), limit(15))).catch(
          (err) => {
            handleFirestoreError(err, OperationType.LIST, `classes/${cid}/videos`, true);
            return null;
          }
        ),
        getDocs(query(collection(db, 'classes', cid, 'posts'), orderBy('createdAt', 'desc'), limit(10))).catch(
          (err) => {
            handleFirestoreError(err, OperationType.LIST, `classes/${cid}/posts`, true);
            return null;
          }
        ),
      ]);

      const collected: AnalyzerMediaItem[] = [];
      videosSnap?.docs.forEach((d) => {
        const data = d.data() as Record<string, unknown>;
        const rawKind = String(data.kind || 'video');
        collected.push({
          id: d.id,
          kind: rawKind === 'tape' ? 'tape' : 'video',
          title: String(data.title || 'Untitled Video'),
          description: String(data.description || ''),
          authorName: String(data.authorName || 'Classmate'),
          category: data.category ? String(data.category) : undefined,
          videoUrl: data.videoUrl ? String(data.videoUrl) : undefined,
        });
      });
      postsSnap?.docs.forEach((d) => {
        const data = d.data() as Record<string, unknown>;
        const text = String(data.text || data.content || data.caption || '');
        if (!text && !data.title) return;
        collected.push({
          id: d.id,
          kind: 'post',
          title: String(data.title || text.slice(0, 64) || 'Campus Post'),
          description: text,
          authorName: String(data.authorName || 'Classmate'),
          category: data.subject ? String(data.subject) : data.category ? String(data.category) : 'Feed',
        });
      });
      setAnalyzerItems(collected);
      setAnalyzerLoadedOnce(true);
    } finally {
      setAnalyzerLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'analyzer' && !analyzerLoadedOnce && profile?.classId) {
      void loadAnalyzerMedia();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, profile?.classId]);

  const runAnalyzerPrompt = (
    itemTitle: string,
    itemContent: string,
    itemKind: string,
    action: 'summary' | 'notes' | 'quiz' | 'deep'
  ) => {
    playTap();
    const safeBody = itemContent.trim() || '(No extra description provided — infer insights from the title/URL.)';
    let prompt = '';
    if (action === 'summary') {
      prompt = `Analyze this campus ${itemKind} titled "${itemTitle}".\nDetails / Link: ${safeBody}\n\nProvide:\n1. 📌 A crisp 3-sentence summary\n2. ⭐ 4–5 key takeaways\n3. 💡 Why it matters for students`;
    } else if (action === 'notes') {
      prompt = `Create structured study notes for this campus ${itemKind} titled "${itemTitle}".\nDetails / Link: ${safeBody}\n\nProvide:\n- Core concepts & definitions\n- Real-world examples\n- Quick memory tips / formulas if applicable`;
    } else if (action === 'quiz') {
      prompt = `Based on this campus ${itemKind} titled "${itemTitle}".\nDetails / Link: ${safeBody}\n\nCreate a fun **3-Question Multiple-Choice Quiz** (A–D) to test my understanding, with the answer key hidden/listed neatly at the bottom with brief explanations!`;
    } else {
      prompt = `Perform a deep full-app analysis on this ${itemKind}: "${itemTitle}".\nDetails / URL / Transcript: ${safeBody}\n\nBreak down the main message, educational value, potential questions to ask in a Daily Poll, and recommended next steps to explore inside the app.`;
    }
    setActiveTab('chat');
    void sendToAssistant(prompt);
  };
  const [imgRatio, setImgRatio] = useState<AiMediaAspectRatio>('1:1');
  const [imgBusy, setImgBusy] = useState(false);
  const [imgError, setImgError] = useState('');
  const [generatedImages, setGeneratedImages] = useState<GeneratedImageItem[]>([]);

  // Video generator state
  const [vidPrompt, setVidPrompt] = useState('');
  const [vidStyle, setVidStyle] = useState<(typeof VIDEO_STYLES)[number]['id']>('cinematic');
  const [vidRatio, setVidRatio] = useState<AiMediaAspectRatio>('9:16');
  const [vidBusy, setVidBusy] = useState(false);
  const [vidProgress, setVidProgress] = useState(0);
  const [vidError, setVidError] = useState('');
  const [generatedVideos, setGeneratedVideos] = useState<GeneratedVideoItem[]>([]);
  const [narratingVidId, setNarratingVidId] = useState<string | null>(null);

  const sessionIdRef = useRef<string | undefined>(undefined);
  const chatListRef = useRef<HTMLDivElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const videoBlobUrlsRef = useRef<string[]>([]);

  const imagesLeft = Math.max(0, AI_DAILY_IMAGE_LIMIT - imagesUsed);
  const videosLeft = Math.max(0, AI_DAILY_VIDEO_LIMIT - videosUsed);

  useEffect(() => {
    return subscribeHistory(() => setSavedSessions(loadAiSessions()));
  }, []);

  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel();
      abortRef.current?.abort();
      for (const url of videoBlobUrlsRef.current) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);

  // Load daily quota from Firestore (owner-only users/{uid}/aiQuota/{todayKey})
  useEffect(() => {
    let cancelled = false;
    const loadQuota = async () => {
      setQuotaLoading(true);
      if (!activeUid) {
        try {
          const raw = window.localStorage.getItem(getLocalQuotaKey('guest', todayKey));
          const parsed = raw ? JSON.parse(raw) : null;
          if (!cancelled && parsed) {
            setImagesUsed(Math.min(AI_DAILY_IMAGE_LIMIT, Math.max(0, Number(parsed.imagesUsed) || 0)));
            setVideosUsed(Math.min(AI_DAILY_VIDEO_LIMIT, Math.max(0, Number(parsed.videosUsed) || 0)));
          }
        } catch {
          // ignore
        }
        if (!cancelled) setQuotaLoading(false);
        return;
      }

      const path = `users/${activeUid}/aiQuota/${todayKey}`;
      try {
        const snap = await getDoc(doc(db, 'users', activeUid, 'aiQuota', todayKey));
        if (!cancelled) {
          if (snap.exists()) {
            const d = snap.data();
            const imgU = Math.min(AI_DAILY_IMAGE_LIMIT, Math.max(0, Number(d.imagesUsed) || 0));
            const vidU = Math.min(AI_DAILY_VIDEO_LIMIT, Math.max(0, Number(d.videosUsed) || 0));
            setImagesUsed(imgU);
            setVideosUsed(vidU);
            try {
              window.localStorage.setItem(
                getLocalQuotaKey(activeUid, todayKey),
                JSON.stringify({ imagesUsed: imgU, videosUsed: vidU })
              );
            } catch {
              // ignore
            }
          } else {
            setImagesUsed(0);
            setVideosUsed(0);
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, path);
        try {
          const raw = window.localStorage.getItem(getLocalQuotaKey(activeUid, todayKey));
          const parsed = raw ? JSON.parse(raw) : null;
          if (!cancelled && parsed) {
            setImagesUsed(Math.min(AI_DAILY_IMAGE_LIMIT, Math.max(0, Number(parsed.imagesUsed) || 0)));
            setVideosUsed(Math.min(AI_DAILY_VIDEO_LIMIT, Math.max(0, Number(parsed.videosUsed) || 0)));
          }
        } catch {
          // ignore
        }
      } finally {
        if (!cancelled) setQuotaLoading(false);
      }
    };
    loadQuota().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeUid, todayKey]);

  const persistQuota = async (nextImagesUsed: number, nextVideosUsed: number) => {
    const safeImg = Math.min(AI_DAILY_IMAGE_LIMIT, Math.max(0, Math.trunc(nextImagesUsed)));
    const safeVid = Math.min(AI_DAILY_VIDEO_LIMIT, Math.max(0, Math.trunc(nextVideosUsed)));
    setImagesUsed(safeImg);
    setVideosUsed(safeVid);

    const storageUid = activeUid || 'guest';
    try {
      window.localStorage.setItem(
        getLocalQuotaKey(storageUid, todayKey),
        JSON.stringify({ imagesUsed: safeImg, videosUsed: safeVid })
      );
    } catch {
      // ignore
    }

    if (!activeUid) return;
    const path = `users/${activeUid}/aiQuota/${todayKey}`;
    try {
      await setDoc(doc(db, 'users', activeUid, 'aiQuota', todayKey), {
        dateKey: todayKey,
        imagesUsed: safeImg,
        videosUsed: safeVid,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  useEffect(() => {
    if (!restoreSession) return;
    sessionIdRef.current = restoreSession.id;
    setSubject(restoreSession.subject || 'General');
    setGrade(restoreSession.grade || 'Grades 7-8');
    setActiveTab('chat');
    setMessages(
      restoreSession.messages.length > 0
        ? restoreSession.messages.map((m) => ({
            id: m.id,
            role: m.role,
            text: m.text,
            engine: m.engine,
          }))
        : [WELCOME_MSG]
    );
    onClearRestoreSession?.();
  }, [restoreSession, onClearRestoreSession]);

  useEffect(() => {
    fetch('/api/ai/status')
      .then((r) => {
        const ct = r.headers.get('content-type') || '';
        return ct.includes('application/json') ? r.json() : { mode: 'builtin' };
      })
      .then((d) => {
        if (d?.mode === 'gemini' || d?.mode === 'builtin') {
          setEngineMode(d.mode);
        }
      })
      .catch(() => setEngineMode('builtin'));
  }, []);

  useEffect(() => {
    if (activeTab === 'chat' && messages.length > 1 && chatListRef.current) {
      chatListRef.current.scrollTop = chatListRef.current.scrollHeight;
    }
  }, [messages.length, busy, activeTab]);

  useEffect(() => {
    if (busy) return;
    try {
      const sanitized = messages
        .filter((m) => !m.error && m.text.trim().length > 0)
        .slice(-40)
        .map(({ imagePreview: _omit, ...rest }) => rest);
      window.localStorage.setItem(AI_HISTORY_KEY, JSON.stringify(sanitized));

      const hasRealChat = sanitized.some((m) => m.id !== 'welcome' && m.role === 'user');
      if (hasRealChat) {
        const archived = archiveAiSession({
          id: sessionIdRef.current,
          subject,
          grade,
          messages: sanitized.map((m) => ({
            id: m.id,
            role: m.role,
            text: m.text,
            engine: m.engine,
          })),
        });
        if (archived && !sessionIdRef.current) {
          sessionIdRef.current = archived.id;
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [messages, busy, subject, grade]);

  const handleStartNewChat = () => {
    playTap();
    const usable = messages.filter((m) => !m.error && m.id !== 'welcome' && m.text.trim().length > 0);
    if (usable.length > 0) {
      archiveAiSession({
        id: sessionIdRef.current,
        subject,
        grade,
        messages: usable.map((m) => ({ id: m.id, role: m.role, text: m.text, engine: m.engine })),
      });
    }
    sessionIdRef.current = undefined;
    setMessages([WELCOME_MSG]);
    setActiveTab('chat');
    try {
      window.localStorage.removeItem(AI_HISTORY_KEY);
    } catch {
      // ignore
    }
  };

  const handleOpenSavedSession = (s: AiSavedSession) => {
    playTap();
    sessionIdRef.current = s.id;
    setSubject(s.subject || 'General');
    setGrade(s.grade || 'Grades 7-8');
    setActiveTab('chat');
    setMessages(
      s.messages.map((m) => ({
        id: m.id,
        role: m.role,
        text: m.text,
        engine: m.engine,
      }))
    );
    setHistoryOpen(false);
  };

  const handleAttachPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressPhotoForAi(file);
      setAttachedImg(compressed);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_img_${Date.now()}`,
          role: 'assistant',
          text: err instanceof Error ? err.message : 'Could not attach that image.',
          error: true,
        },
      ]);
    }
  };

  const stopStreaming = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setBusy(false);
  };

  const sendToAssistant = async (promptText?: string) => {
    const text = (promptText ?? draft).trim() || (attachedImg ? 'Please help me understand this image.' : '');
    if (!text || busy) return;

    const currentImg = attachedImg;
    const userMsg: AssistantMsg = {
      id: `u_${Date.now()}`,
      role: 'user',
      text,
      imagePreview: currentImg?.preview,
    };
    const replyId = `a_${Date.now()}`;
    const nextHistory = [...messages, userMsg];

    setMessages([...nextHistory, { id: replyId, role: 'assistant', text: '' }]);
    setDraft('');
    setAttachedImg(null);
    setBusy(true);
    playSend();

    const unlocked = isCustomizationUnlocked();
    if (!unlocked && isAiCustomizationAttempt(text)) {
      setMessages((prev) =>
        prev.map((m) => (m.id === replyId ? { ...m, text: CUSTOMIZATION_LOCKED_REPLY, engine: 'builtin' } : m))
      );
      setBusy(false);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;

    const applyClientFallback = () => {
      const localReply = generateClientAiReply(text, { buddyName: 'Mork' });
      setEngineMode('builtin');
      setMessages((prev) =>
        prev.map((m) => (m.id === replyId ? { ...m, text: localReply, engine: 'builtin' } : m))
      );
    };

    try {
      const payloadMsgs = nextHistory
        .filter((m) => !m.error && m.id !== 'welcome')
        .slice(-14)
        .map((m) => ({ role: m.role, text: m.text }));

      const resp = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: payloadMsgs,
          grade,
          subject,
          persona,
          mode,
          thinkingLevel: proMax ? 'high' : depth,
          proMax,
          useSearch,
          modelPref,
          length: answerLength,
          outputLang,
          customizerUnlocked: unlocked,
          image: currentImg ? { mimeType: currentImg.mimeType, data: currentImg.data } : undefined,
          stream: true,
        }),
      });

      const contentType = resp.headers.get('content-type') || '';
      if (resp.ok && contentType.includes('application/json')) {
        const json = (await resp.json().catch(() => ({}))) as { reply?: string; engine?: 'gemini' | 'builtin'; sources?: SourceLink[] };
        if (json.reply) {
          setMessages((prev) =>
            prev.map((m) => (m.id === replyId ? { ...m, text: json.reply!, engine: json.engine || 'builtin', sources: json.sources } : m))
          );
          return;
        }
      }
      if (!resp.ok || !contentType.includes('text/event-stream')) {
        applyClientFallback();
        return;
      }

      const reader = resp.body?.getReader();
      if (!reader) {
        applyClientFallback();
        return;
      }
      const decoder = new TextDecoder();
      let buffer = '';
      let accText = '';
      let replyEngine: 'gemini' | 'builtin' = engineMode;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const chunk of events) {
          const line = chunk.trim();
          if (!line.startsWith('data:')) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;
          const evt = JSON.parse(jsonStr);

          if (evt.type === 'engine' && (evt.engine === 'gemini' || evt.engine === 'builtin')) {
            replyEngine = evt.engine;
            setEngineMode(evt.engine);
          } else if (evt.type === 'delta' && evt.text) {
            accText += String(evt.text);
            setMessages((prev) =>
              prev.map((m) => (m.id === replyId ? { ...m, text: accText, engine: replyEngine } : m))
            );
          } else if (evt.type === 'sources' && Array.isArray(evt.sources)) {
            setMessages((prev) =>
              prev.map((m) => (m.id === replyId ? { ...m, sources: evt.sources } : m))
            );
          } else if (evt.type === 'error') {
            throw new Error(evt.error || 'Mork hit a temporary snag.');
          }
        }
      }

      if (!accText.trim()) {
        applyClientFallback();
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setMessages((prev) =>
          prev.map((m) => (m.id === replyId && !m.text ? { ...m, text: 'Stopped.' } : m))
        );
      } else {
        applyClientFallback();
      }
    } finally {
      abortRef.current = null;
      setBusy(false);
    }
  };

  const handleGenerateImage = async (customPrompt?: string) => {
    const prompt = (customPrompt ?? imgPrompt).trim();
    if (!prompt || imgBusy || quotaLoading) return;
    if (imagesUsed >= AI_DAILY_IMAGE_LIMIT) {
      setImgError(`You've used all ${AI_DAILY_IMAGE_LIMIT} free images for today! Come back tomorrow for 3 fresh ones.`);
      return;
    }

    setImgError('');
    setImgBusy(true);
    playTap();
    try {
      let svgCode = '';
      let artTitle = prompt.slice(0, 32);
      let artCaption = prompt;
      let artStyle = imgStyle;
      let artEngine: 'gemini' | 'builtin' = 'builtin';

      try {
        const resp = await fetch('/api/ai/generate-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt, style: imgStyle, aspectRatio: imgRatio }),
        });
        const ct = resp.headers.get('content-type') || '';
        const data = ct.includes('application/json') ? await resp.json().catch(() => ({})) : {};
        if (resp.ok && data?.svg) {
          svgCode = String(data.svg);
          artTitle = String(data.title || artTitle);
          artCaption = String(data.caption || artCaption);
          artStyle = (data.style as any) || artStyle;
          artEngine = data.engine === 'gemini' ? 'gemini' : 'builtin';
        }
      } catch {
        // use local free SVG fallback below
      }

      if (!svgCode) {
        const localArt = generateClientSvgArtwork(prompt, imgStyle, imgRatio);
        svgCode = decodeURIComponent(localArt.imageUrl.replace(/^data:image\/svg\+xml;charset=utf-8,/, ''));
        artCaption = localArt.caption;
      }

      const nextItem: GeneratedImageItem = {
        id: `img_${Date.now()}`,
        title: artTitle,
        caption: artCaption,
        style: artStyle,
        aspectRatio: imgRatio,
        svg: svgCode,
        safeUrl: svgToSafeDataUrl(svgCode),
        engine: artEngine,
      };
      setGeneratedImages((prev) => [nextItem, ...prev]);
      setImgPrompt('');
      await persistQuota(imagesUsed + 1, videosUsed);
      playVictory();
    } catch (err) {
      setImgError(err instanceof Error ? err.message : 'Could not generate that image right now.');
    } finally {
      setImgBusy(false);
    }
  };

  const handleDownloadPng = async (item: GeneratedImageItem) => {
    try {
      const pngUrl = await svgToPngDataUrl(item.svg, item.aspectRatio);
      triggerDownload(pngUrl, `neo-${item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28) || 'art'}.png`);
    } catch {
      triggerDownload(item.safeUrl, `neo-art-${item.id}.svg`);
    }
  };

  const handleGenerateVideo = async (customPrompt?: string) => {
    const prompt = (customPrompt ?? vidPrompt).trim();
    if (!prompt || vidBusy || quotaLoading) return;
    if (videosUsed >= AI_DAILY_VIDEO_LIMIT) {
      setVidError(`You've used all ${AI_DAILY_VIDEO_LIMIT} free videos for today! Your limit resets tomorrow.`);
      return;
    }

    setVidError('');
    setVidBusy(true);
    setVidProgress(5);
    playTap();
    try {
      let planData: { title?: string; style?: string; scenes?: GeneratedVideoPlan['scenes']; engine?: 'gemini' | 'builtin' } = {};
      try {
        const resp = await fetch('/api/ai/generate-video', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt, style: vidStyle, aspectRatio: vidRatio }),
        });
        const ct = resp.headers.get('content-type') || '';
        const data = ct.includes('application/json') ? await resp.json().catch(() => ({})) : {};
        if (resp.ok && Array.isArray(data?.scenes) && data.scenes.length > 0) {
          planData = data;
        }
      } catch {
        // use local free storyboard fallback below
      }

      if (!Array.isArray(planData.scenes) || planData.scenes.length === 0) {
        const localBoard = generateClientVideoStoryboard(prompt, vidStyle);
        planData = {
          title: localBoard.title,
          style: localBoard.style,
          scenes: localBoard.scenes,
          engine: 'builtin',
        };
      }

      const plan: GeneratedVideoPlan = {
        title: String(planData.title || prompt.slice(0, 40)),
        style: String(planData.style || vidStyle),
        aspectRatio: vidRatio,
        scenes: planData.scenes!,
      };
      const rendered = await renderStoryboardToWebm(plan, (pct) => setVidProgress(pct));
      videoBlobUrlsRef.current.push(rendered.blobUrl);

      const nextVideo: GeneratedVideoItem = {
        id: `vid_${Date.now()}`,
        plan,
        blobUrl: rendered.blobUrl,
        durationSec: rendered.durationSec,
        engine: planData.engine === 'gemini' ? 'gemini' : 'builtin',
      };
      setGeneratedVideos((prev) => [nextVideo, ...prev]);
      setVidPrompt('');
      await persistQuota(imagesUsed, videosUsed + 1);
      playVictory();
    } catch (err) {
      setVidError(err instanceof Error ? err.message : 'Could not render your video clip.');
    } finally {
      setVidBusy(false);
      setVidProgress(0);
    }
  };

  const toggleNarrateVideo = (item: GeneratedVideoItem) => {
    if (narratingVidId === item.id) {
      stopSpeech();
      setNarratingVidId(null);
      return;
    }
    const script = item.plan.scenes.map((s) => s.narration).join(' ');
    setNarratingVidId(item.id);
    void speakClean(script, {
      rate: 1.15,
      lang: outputLang,
      onEnd: () => setNarratingVidId(null),
      onError: () => setNarratingVidId(null),
    });
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const toggleSpeak = (id: string, text: string) => {
    if (speakingId === id) {
      stopSpeech();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(id);
    void speakClean(text, {
      rate: 1.12,
      lang: outputLang,
      onEnd: () => setSpeakingId(null),
      onError: () => setSpeakingId(null),
    });
  };

  const handleRegenerateLast = () => {
    if (busy) return;
    const lastUserIdx = [...messages].map((m) => m.role).lastIndexOf('user');
    if (lastUserIdx === -1) return;
    const prompt = messages[lastUserIdx].text;
    if (!prompt.trim()) return;
    setMessages((prev) => prev.slice(0, lastUserIdx));
    window.setTimeout(() => {
      sendToAssistant(prompt).catch(() => {});
    }, 0);
  };

  const activeQuickPrompts = QUICK_PROMPTS_BY_SUBJECT[subject] ?? QUICK_PROMPTS_BY_SUBJECT.General;

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight flex items-center gap-2">
            Mork
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              {engineMode === 'gemini' ? 'Free Smart AI' : 'Offline Friend'}
            </span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Your friendly human-like companion · Chat, create 3 images/day &amp; 3 videos/day free
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              playTap();
              setHistoryOpen(true);
            }}
            className="min-h-[38px] px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <History className="h-3.5 w-3.5 text-indigo-600 dark:text-teal-400" />
            History ({savedSessions.length})
          </button>
          <button
            type="button"
            onClick={handleStartNewChat}
            className="min-h-[38px] px-3.5 rounded-xl madss-gradient text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
            New Chat
          </button>
        </div>
      </div>

      {/* 4 Mode Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <button
          type="button"
          onClick={() => {
            playTap();
            setActiveTab('chat');
          }}
          className={`min-h-[42px] rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
            activeTab === 'chat'
              ? 'madss-gradient text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <MessageCircle className="h-4 w-4" />
          Chat
        </button>
        <button
          type="button"
          onClick={() => {
            playTap();
            setActiveTab('image');
          }}
          className={`min-h-[42px] rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
            activeTab === 'image'
              ? 'madss-gradient text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <ImageIcon className="h-4 w-4" />
          <span>Image</span>
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded-full font-extrabold ${
              activeTab === 'image'
                ? 'bg-white/20 text-white'
                : imagesLeft === 0
                  ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300'
                  : 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-teal-300'
            }`}
          >
            {quotaLoading ? '…' : `${imagesLeft}/${AI_DAILY_IMAGE_LIMIT}`}
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            playTap();
            setActiveTab('video');
          }}
          className={`min-h-[42px] rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
            activeTab === 'video'
              ? 'madss-gradient text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Film className="h-4 w-4" />
          <span>Video</span>
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded-full font-extrabold ${
              activeTab === 'video'
                ? 'bg-white/20 text-white'
                : videosLeft === 0
                  ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300'
                  : 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-teal-300'
            }`}
          >
            {quotaLoading ? '…' : `${videosLeft}/${AI_DAILY_VIDEO_LIMIT}`}
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            playTap();
            setActiveTab('analyzer');
          }}
          className={`min-h-[42px] rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
            activeTab === 'analyzer'
              ? 'madss-gradient text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <ScanSearch className="h-4 w-4" />
          <span>Analyzer</span>
        </button>
      </div>

      {/* ===================== CHAT TAB ===================== */}
      {activeTab === 'chat' && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-hidden flex flex-col h-[calc(100dvh-260px)] lg:h-[calc(100dvh-205px)] min-h-[480px] shadow-sm">
          {/* Clean Controls Header */}
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl madss-gradient flex items-center justify-center text-white shrink-0">
                  <Bot className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold flex items-center gap-1.5 flex-wrap">
                    Mork Studio · {AI_PERSONAS.find((p) => p.id === persona)?.label ?? 'Real Friend'}
                    <span className="px-1.5 py-0.5 rounded-md bg-gradient-to-r from-indigo-500 to-teal-500 text-white text-[9px] font-extrabold tracking-wide">
                      FREE PRO
                    </span>
                    {(proMax || modelPref === 'neo-deep-pro') && (
                      <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[9px] font-extrabold tracking-wide">
                        DEEP
                      </span>
                    )}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    Instant answers &amp; warm live voice · 3 free images &amp; 3 videos daily
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <select
                  value={outputLang}
                  onChange={(e) => setOutputLang(e.target.value as (typeof AI_LANGUAGES)[number])}
                  aria-label="Mork language"
                  className="min-h-[34px] rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2.5 text-[11px] font-bold text-slate-700 dark:text-slate-200"
                >
                  {AI_LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    setVoiceOpen(true);
                  }}
                  className="min-h-[34px] px-3 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:opacity-95 text-white text-[11px] font-extrabold inline-flex items-center gap-1 shadow-sm"
                >
                  <Mic className="h-3.5 w-3.5" />
                  Talk Live
                </button>
                <button
                  type="button"
                  onClick={() => setShowMoreOptions((o) => !o)}
                  className={`min-h-[34px] px-3 rounded-xl text-[11px] font-semibold border transition-colors ${
                    showMoreOptions
                      ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-teal-300'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {showMoreOptions ? 'Less options' : 'More options'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMessages([WELCOME_MSG]);
                    try {
                      window.localStorage.removeItem(AI_HISTORY_KEY);
                    } catch {
                      // ignore
                    }
                  }}
                  title="Clear chat"
                  aria-label="Clear chat"
                  className="min-h-[34px] min-w-[34px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-500 hover:text-rose-500 flex items-center justify-center"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Vibe / Persona row */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {AI_PERSONAS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPersona(p.id)}
                  className={`shrink-0 px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-colors ${
                    persona === p.id
                      ? 'madss-gradient text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {p.emoji} {p.label}
                </button>
              ))}
            </div>

            {/* Expandable Advanced Study Options */}
            {showMoreOptions && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    aria-label="Grade level"
                    className="min-h-[32px] rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 text-[11px] font-medium"
                  >
                    {QUIZ_GRADES.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    aria-label="Subject"
                    className="min-h-[32px] rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 text-[11px] font-medium"
                  >
                    {AI_SUBJECTS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <select
                    value={modelPref}
                    onChange={(e) => setModelPref(e.target.value as (typeof AI_MODELS)[number]['id'])}
                    aria-label="Free Mork model"
                    className="min-h-[32px] rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 text-[11px] font-medium"
                  >
                    {AI_MODELS.map((m) => (
                      <option key={m.id} value={m.id}>{m.label}</option>
                    ))}
                  </select>
                  <select
                    value={answerLength}
                    onChange={(e) => setAnswerLength(e.target.value as (typeof AI_LENGTHS)[number]['id'])}
                    aria-label="Answer length"
                    className="min-h-[32px] rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 text-[11px] font-medium"
                  >
                    {AI_LENGTHS.map((l) => (
                      <option key={l.id} value={l.id}>{l.label}</option>
                    ))}
                  </select>
                  <select
                    value={outputLang}
                    onChange={(e) => setOutputLang(e.target.value as (typeof AI_LANGUAGES)[number])}
                    aria-label="Response language"
                    className="min-h-[32px] rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 text-[11px] font-medium"
                  >
                    {AI_LANGUAGES.map((lang) => (
                      <option key={lang} value={lang}>{lang}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      setProMax((p) => !p);
                    }}
                    className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 transition-all ${
                      proMax
                        ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    <Sparkles className="h-3 w-3" />
                    Deep Think
                  </button>
                  {!proMax && (
                    <div className="flex items-center gap-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5">
                      {AI_DEPTHS.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => setDepth(d.id)}
                          className={`px-2 py-1 rounded-md text-[10px] font-semibold ${
                            depth === d.id
                              ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-teal-300 shadow-xs'
                              : 'text-slate-500'
                          }`}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setUseSearch((s) => !s)}
                    className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border transition-colors ${
                      useSearch
                        ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-500'
                    }`}
                  >
                    <Globe className="h-3.5 w-3.5" />
                    Web
                  </button>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {AI_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMode(m.id)}
                      className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                        mode === m.id
                          ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-200'
                          : 'border-transparent bg-slate-50 dark:bg-slate-950/60 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Messages */}
          <div ref={chatListRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/70 dark:bg-slate-950/60">
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                    m.role === 'user'
                      ? 'madss-gradient text-white rounded-br-md'
                      : m.error
                        ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 rounded-bl-md'
                        : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-slate-800 rounded-bl-md'
                  }`}
                >
                  {m.imagePreview && (
                    <img
                      src={m.imagePreview}
                      alt="Attached homework"
                      className="mb-2 rounded-xl max-h-48 w-auto object-contain bg-black/10"
                    />
                  )}
                  {m.role === 'user' ? (
                    <p className="whitespace-pre-wrap break-words">{m.text}</p>
                  ) : m.text ? (
                    <MarkdownText text={m.text} />
                  ) : (
                    <p className="text-slate-400">{busy ? 'Mork is typing…' : ''}</p>
                  )}

                  {m.sources && m.sources.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-1.5">
                      {m.sources.map((src, i) => (
                        <a
                          key={i}
                          href={src.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[10px] font-medium text-indigo-600 dark:text-teal-300 hover:underline max-w-[200px] truncate"
                        >
                          <ExternalLink className="h-3 w-3 shrink-0" />
                          <span className="truncate">{src.title || src.url}</span>
                        </a>
                      ))}
                    </div>
                  )}

                  {m.role === 'assistant' && !m.error && m.id !== 'welcome' && m.text && (
                    <div className="mt-2 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleCopy(m.id, m.text)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-indigo-600 dark:hover:text-teal-300"
                      >
                        <Copy className="h-3 w-3" />
                        {copiedId === m.id ? 'Copied' : 'Copy'}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSpeak(m.id, m.text)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-indigo-600 dark:hover:text-teal-300"
                      >
                        {speakingId === m.id ? (
                          <>
                            <VolumeX className="h-3 w-3" />
                            Stop
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3 w-3" />
                            Listen
                          </>
                        )}
                      </button>
                      {m.id === messages[messages.length - 1]?.id && !busy && (
                        <button
                          type="button"
                          onClick={handleRegenerateLast}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-indigo-600 dark:hover:text-teal-300"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Try again
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* Pro Studio Templates / Starter / Follow-up Chips */}
          {messages.length <= 2 ? (
            <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5 bg-white dark:bg-slate-900">
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {[
                  { label: 'Quick Summary', prompt: 'Give me a crisp summary with key takeaways and action steps on: ' },
                  { label: 'Deep Analysis', prompt: 'Break this down with pros, cons, risks, and hidden tradeoffs: ' },
                  { label: 'Polish & Rewrite', prompt: 'Rewrite this to sound crisp, confident, and polished while keeping my voice: ' },
                  { label: 'Code Review', prompt: 'Review this code for bugs, edge cases, performance, and cleaner structure:\n' },
                ].map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => {
                      playTap();
                      setDraft(tpl.prompt);
                      if (tpl.label === 'Deep Analysis' || tpl.label === 'Code Review') {
                        setModelPref('neo-deep-pro');
                      }
                    }}
                    className="shrink-0 px-2.5 py-1 rounded-lg bg-gradient-to-r from-indigo-50 to-teal-50 dark:from-indigo-950/50 dark:to-teal-950/40 border border-indigo-200/70 dark:border-indigo-800/60 hover:border-indigo-400 text-[10px] font-bold text-indigo-700 dark:text-teal-300 transition-colors"
                  >
                    ✦ {tpl.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 overflow-x-auto">
                {activeQuickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendToAssistant(prompt)}
                    className="shrink-0 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-[11px] font-medium text-slate-700 dark:text-slate-300 transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : !busy && messages[messages.length - 1]?.role === 'assistant' && !messages[messages.length - 1]?.error ? (
            <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 overflow-x-auto bg-white dark:bg-slate-900">
              {[
                'Summarize in 3 crisp bullets',
                'Explain that even simpler',
                'Give me a real-life example',
                'Critique & make this stronger',
                'Quiz me on this topic',
              ].map((followUp) => (
                <button
                  key={followUp}
                  type="button"
                  onClick={() => sendToAssistant(followUp)}
                  className="shrink-0 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-[11px] font-semibold text-indigo-700 dark:text-teal-300 transition-colors"
                >
                  {followUp}
                </button>
              ))}
            </div>
          ) : null}

          {/* Attached Image Preview */}
          {attachedImg && (
            <div className="px-3 pt-2 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
              <div className="relative inline-block">
                <img
                  src={attachedImg.preview}
                  alt="Preview"
                  className="h-14 w-14 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
                />
                <button
                  type="button"
                  onClick={() => setAttachedImg(null)}
                  aria-label="Remove image"
                  className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-slate-900 text-white flex items-center justify-center"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
              <span className="text-[11px] text-slate-500">Photo ready for Mork</span>
            </div>
          )}

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendToAssistant();
            }}
            className="p-3 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAttachPhoto}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach photo"
              title="Attach photo"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 flex items-center justify-center shrink-0"
            >
              <ImagePlus className="h-4 w-4" />
            </button>
            <input
              type="text"
              maxLength={2000}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Talk to Mork about anything…"
              className="flex-1 min-h-[44px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/50"
            />
            {busy ? (
              <button
                type="button"
                onClick={stopStreaming}
                aria-label="Stop response"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0"
              >
                <Square className="h-4 w-4 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!draft.trim() && !attachedImg}
                aria-label="Send to Mork"
                className="min-h-[44px] min-w-[44px] rounded-xl madss-gradient text-white flex items-center justify-center disabled:opacity-50 shrink-0"
              >
                <Send className="h-4 w-4" />
              </button>
            )}
          </form>
        </section>
      )}

      {/* ===================== IMAGE GENERATOR TAB (3/DAY) ===================== */}
      {activeTab === 'image' && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 space-y-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-extrabold flex items-center gap-2">
                <Wand2 className="h-5 w-5 text-indigo-600 dark:text-teal-400" />
                Mork Image Creator
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Free Mork mode creates stylized artwork (PNG/SVG) with zero billing · resets daily
              </p>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold flex items-center gap-2">
              <span className={imagesLeft === 0 ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}>
                {imagesLeft} / {AI_DAILY_IMAGE_LIMIT} left today
              </span>
              <div className="flex items-center gap-1">
                {Array.from({ length: AI_DAILY_IMAGE_LIMIT }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-2.5 w-2.5 rounded-full ${
                      idx < imagesLeft ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <textarea
              rows={2}
              maxLength={220}
              value={imgPrompt}
              onChange={(e) => setImgPrompt(e.target.value)}
              disabled={imagesLeft === 0 || imgBusy}
              placeholder={
                imagesLeft === 0
                  ? 'Daily limit reached (3/3 used). Come back tomorrow for 3 fresh artworks!'
                  : 'Describe what you want Mork to draw… e.g. Neon rocket flying over a purple planet'
              }
              className="w-full rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 disabled:opacity-60"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {ART_STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setImgStyle(st.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                      imgStyle === st.id
                        ? 'madss-gradient text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
              <select
                value={imgRatio}
                onChange={(e) => setImgRatio(e.target.value as AiMediaAspectRatio)}
                aria-label="Image aspect ratio"
                className="min-h-[36px] rounded-xl bg-slate-100 dark:bg-slate-800 px-3 text-xs font-semibold"
              >
                {ASPECT_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>{opt.label}</option>
                ))}
              </select>
            </div>

            {imagesLeft > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {IMAGE_IDEA_PROMPTS.map((idea) => (
                  <button
                    key={idea}
                    type="button"
                    onClick={() => setImgPrompt(idea)}
                    className="shrink-0 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-teal-300 text-[11px] font-medium hover:bg-indigo-100 dark:hover:bg-indigo-900/50"
                  >
                    {idea}
                  </button>
                ))}
              </div>
            )}

            {imgError && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl px-3 py-2">
                {imgError}
              </p>
            )}

            <button
              type="button"
              onClick={() => handleGenerateImage()}
              disabled={imgBusy || quotaLoading || imagesLeft === 0 || !imgPrompt.trim()}
              className="w-full sm:w-auto min-h-[44px] px-6 rounded-2xl madss-gradient text-white text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {imgBusy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating artwork…
                </>
              ) : imagesLeft === 0 ? (
                'Daily Limit Reached (3/3)'
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate Image ({imagesLeft} left)
                </>
              )}
            </button>
          </div>

          {generatedImages.length > 0 ? (
            <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              {generatedImages.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-slate-950"
                >
                  <div className="aspect-square sm:aspect-auto flex items-center justify-center bg-slate-900/5 dark:bg-black/30 max-h-[380px] overflow-hidden">
                    <img
                      src={item.safeUrl}
                      alt={item.title}
                      className="w-full h-full object-contain max-h-[380px]"
                    />
                  </div>
                  <div className="p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{item.title}</p>
                      <p className="text-[10px] text-slate-500 capitalize">
                        {item.style} · {item.aspectRatio} · {item.engine === 'gemini' ? 'Mork Smart' : 'Built-in'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDownloadPng(item)}
                      className="shrink-0 min-h-[36px] px-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:border-indigo-400"
                    >
                      <Download className="h-3.5 w-3.5" />
                      PNG
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center">
              <ImageIcon className="h-8 w-8 mx-auto text-slate-400 mb-2" />
              <p className="text-sm font-bold">No images generated yet this session</p>
              <p className="text-xs text-slate-500 mt-1">
                Pick a style above and describe an idea — Mork will craft custom artwork you can download as PNG!
              </p>
            </div>
          )}
        </section>
      )}

      {/* ===================== VIDEO GENERATOR TAB (3/DAY) ===================== */}
      {activeTab === 'video' && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 space-y-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-extrabold flex items-center gap-2">
                <Film className="h-5 w-5 text-indigo-600 dark:text-teal-400" />
                Mork Video Creator
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Free Mork mode creates animated storyboard videos (WebM) with zero billing · resets daily
              </p>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold flex items-center gap-2">
              <span className={videosLeft === 0 ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}>
                {videosLeft} / {AI_DAILY_VIDEO_LIMIT} left today
              </span>
              <div className="flex items-center gap-1">
                {Array.from({ length: AI_DAILY_VIDEO_LIMIT }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-2.5 w-2.5 rounded-full ${
                      idx < videosLeft ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <textarea
              rows={2}
              maxLength={220}
              value={vidPrompt}
              onChange={(e) => setVidPrompt(e.target.value)}
              disabled={videosLeft === 0 || vidBusy}
              placeholder={
                videosLeft === 0
                  ? 'Daily limit reached (3/3 used). Come back tomorrow for 3 fresh videos!'
                  : 'Describe your video idea… e.g. Journey through the stars to Mars'
              }
              className="w-full rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 disabled:opacity-60"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {VIDEO_STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setVidStyle(st.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                      vidStyle === st.id
                        ? 'madss-gradient text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
              <select
                value={vidRatio}
                onChange={(e) => setVidRatio(e.target.value as AiMediaAspectRatio)}
                aria-label="Video aspect ratio"
                className="min-h-[36px] rounded-xl bg-slate-100 dark:bg-slate-800 px-3 text-xs font-semibold"
              >
                {ASPECT_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>{opt.label}</option>
                ))}
              </select>
            </div>

            {videosLeft > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {VIDEO_IDEA_PROMPTS.map((idea) => (
                  <button
                    key={idea}
                    type="button"
                    onClick={() => setVidPrompt(idea)}
                    className="shrink-0 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-teal-300 text-[11px] font-medium hover:bg-indigo-100 dark:hover:bg-indigo-900/50"
                  >
                    {idea}
                  </button>
                ))}
              </div>
            )}

            {vidBusy && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold text-indigo-600 dark:text-teal-300">
                  <span>Rendering animated video clip…</span>
                  <span>{vidProgress}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full madss-gradient transition-all duration-150"
                    style={{ width: `${Math.max(6, vidProgress)}%` }}
                  />
                </div>
              </div>
            )}

            {vidError && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl px-3 py-2">
                {vidError}
              </p>
            )}

            <button
              type="button"
              onClick={() => handleGenerateVideo()}
              disabled={vidBusy || quotaLoading || videosLeft === 0 || !vidPrompt.trim()}
              className="w-full sm:w-auto min-h-[44px] px-6 rounded-2xl madss-gradient text-white text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {vidBusy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Building video ({vidProgress}%)
                </>
              ) : videosLeft === 0 ? (
                'Daily Limit Reached (3/3)'
              ) : (
                <>
                  <Film className="h-4 w-4" />
                  Generate Video ({videosLeft} left)
                </>
              )}
            </button>
          </div>

          {generatedVideos.length > 0 ? (
            <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              {generatedVideos.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-slate-950 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold">{item.plan.title}</p>
                      <p className="text-[11px] text-slate-500 capitalize">
                        {item.plan.style} · {item.plan.aspectRatio} · {item.durationSec}s ·{' '}
                        {item.engine === 'gemini' ? 'Mork Smart' : 'Built-in'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleNarrateVideo(item)}
                        className="min-h-[36px] px-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        {narratingVidId === item.id ? (
                          <>
                            <VolumeX className="h-3.5 w-3.5" />
                            Stop Voice
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3.5 w-3.5" />
                            Read Script
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          triggerDownload(
                            item.blobUrl,
                            `neo-${item.plan.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28) || 'video'}.webm`
                          )
                        }
                        className="min-h-[36px] px-3 rounded-xl madss-gradient text-white text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <Download className="h-3.5 w-3.5" />
                        WebM
                      </button>
                    </div>
                  </div>
                  <video
                    src={item.blobUrl}
                    controls
                    playsInline
                    className="w-full max-h-[420px] rounded-2xl bg-slate-950"
                  />
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {item.plan.scenes.map((sc, idx) => (
                      <div
                        key={sc.id}
                        className="rounded-xl p-2.5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800"
                      >
                        <p className="text-[11px] font-bold">
                          {sc.emoji} Scene {idx + 1}: {sc.title}
                        </p>
                        <p className="text-[10px] text-slate-500 mt-0.5">{sc.caption}</p>
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center">
              <Film className="h-8 w-8 mx-auto text-slate-400 mb-2" />
              <p className="text-sm font-bold">No videos created yet this session</p>
              <p className="text-xs text-slate-500 mt-1">
                Describe any story, topic, or vibe — Mork scripts and animates a downloadable WebM video clip for free!
              </p>
            </div>
          )}
        </section>
      )}

      {/* ===================== APP ANALYZER TAB (VIDEOS, TAPES & POSTS) ===================== */}
      {activeTab === 'analyzer' && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-10 w-10 rounded-2xl madss-gradient text-white flex items-center justify-center shrink-0">
                <ScanSearch className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-base sm:text-lg font-extrabold">
                  Video, Tape &amp; App Analyzer
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Mork can inspect campus videos, short tapes, feed posts, or any external video URL / study text.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                playTap();
                void loadAnalyzerMedia();
              }}
              disabled={analyzerLoading}
              className="min-h-[38px] px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <RotateCcw className={`h-3.5 w-3.5 ${analyzerLoading ? 'animate-spin' : ''}`} />
              Refresh Library
            </button>
          </div>

          {/* Custom Video URL / Tape Description / Study Content Analyzer */}
          <div className="rounded-2xl bg-gradient-to-br from-indigo-500/5 via-cyan-500/5 to-teal-500/5 border border-indigo-500/20 p-4 space-y-3">
            <p className="text-xs font-extrabold text-indigo-700 dark:text-cyan-300 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              Analyze Any Video Link, Tape Transcript, or Homework Note
            </p>
            <textarea
              rows={3}
              value={analyzerCustomInput}
              onChange={(e) => setAnalyzerCustomInput(e.target.value)}
              placeholder="Paste a YouTube/video link, tape caption, class notes, or question you want Mork to analyze..."
              className="w-full rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-3 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40 resize-none"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!analyzerCustomInput.trim()}
                onClick={() =>
                  runAnalyzerPrompt(
                    'Custom Video / Link / Note',
                    analyzerCustomInput,
                    'video or study item',
                    'summary'
                  )
                }
                className="min-h-[36px] px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 text-white text-xs font-bold"
              >
                📌 Summarize &amp; Key Takeaways
              </button>
              <button
                type="button"
                disabled={!analyzerCustomInput.trim()}
                onClick={() =>
                  runAnalyzerPrompt(
                    'Custom Video / Link / Note',
                    analyzerCustomInput,
                    'video or study item',
                    'notes'
                  )
                }
                className="min-h-[36px] px-3 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-45 text-white text-xs font-bold"
              >
                🧠 Concepts &amp; Study Notes
              </button>
              <button
                type="button"
                disabled={!analyzerCustomInput.trim()}
                onClick={() =>
                  runAnalyzerPrompt(
                    'Custom Video / Link / Note',
                    analyzerCustomInput,
                    'video or study item',
                    'quiz'
                  )
                }
                className="min-h-[36px] px-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-slate-950 text-xs font-extrabold"
              >
                ❓ 3-Question Quiz
              </button>
              <button
                type="button"
                disabled={!analyzerCustomInput.trim()}
                onClick={() =>
                  runAnalyzerPrompt(
                    'Custom Video / Link / Note',
                    analyzerCustomInput,
                    'video or study item',
                    'deep'
                  )
                }
                className="min-h-[36px] px-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 disabled:opacity-45 text-xs font-bold"
              >
                Full Deep Analysis
              </button>
            </div>
          </div>

          {/* Filter Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `All App Content (${analyzerItems.length})` },
                { id: 'video', label: 'Videos' },
                { id: 'tape', label: 'Tapes' },
                { id: 'post', label: 'Feed Posts' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  playTap();
                  setAnalyzerFilter(f.id);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  analyzerFilter === f.id
                    ? 'madss-gradient text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Campus Content List */}
          {analyzerLoading ? (
            <div className="py-10 text-center space-y-2">
              <Loader2 className="h-6 w-6 animate-spin mx-auto text-indigo-500" />
              <p className="text-xs font-semibold text-slate-500">Scanning campus videos, tapes &amp; posts…</p>
            </div>
          ) : (() => {
            const filtered = analyzerItems.filter((it) =>
              analyzerFilter === 'all' ? true : it.kind === analyzerFilter
            );
            if (filtered.length === 0) {
              return (
                <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-1.5">
                  <PlayCircle className="h-8 w-8 mx-auto text-slate-400" />
                  <p className="text-sm font-bold">No matching campus items found yet</p>
                  <p className="text-xs text-slate-500">
                    Upload a video/tape or post in the feed — or paste any link/text into the box above for instant AI analysis!
                  </p>
                </div>
              );
            }
            return (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filtered.map((item) => (
                  <div
                    key={`${item.kind}-${item.id}`}
                    className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${
                            item.kind === 'tape'
                              ? 'bg-pink-500/15 text-pink-600 dark:text-pink-300'
                              : item.kind === 'video'
                                ? 'bg-indigo-500/15 text-indigo-600 dark:text-cyan-300'
                                : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {item.kind === 'post' ? <FileText className="h-3 w-3" /> : <PlayCircle className="h-3 w-3" />}
                          {item.kind}
                        </span>
                        <span className="text-[11px] text-slate-500 truncate">by {item.authorName}</span>
                      </div>
                      <h3 className="font-display text-sm font-bold line-clamp-1">{item.title}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                        {item.description || item.videoUrl || 'Tap a quick action below for Mork to analyze this item.'}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          runAnalyzerPrompt(
                            item.title,
                            [item.description, item.videoUrl].filter(Boolean).join('\n'),
                            item.kind,
                            'summary'
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold"
                      >
                        📌 Summarize &amp; Key Takeaways
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runAnalyzerPrompt(
                            item.title,
                            [item.description, item.videoUrl].filter(Boolean).join('\n'),
                            item.kind,
                            'notes'
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-[10px] font-bold inline-flex items-center gap-1"
                      >
                        <BookOpen className="h-3 w-3" />
                        Concepts &amp; Study Notes
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runAnalyzerPrompt(
                            item.title,
                            [item.description, item.videoUrl].filter(Boolean).join('\n'),
                            item.kind,
                            'quiz'
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-extrabold"
                      >
                        ❓ 3-Question Quiz
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
        </section>
      )}

      {/* Mork History Modal */}
      {historyOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-slate-950/60 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4">
          <div className="my-auto max-w-lg w-full max-h-[calc(100dvh-2rem)] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col gap-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-extrabold flex items-center gap-2">
                <History className="h-4 w-4 text-indigo-600 dark:text-teal-400" />
                Saved Mork Conversations
              </h2>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                aria-label="Close Mork history"
                className="h-8 w-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              type="text"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Search past chats…"
              className="w-full min-h-[40px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-xs"
            />
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {savedSessions
                .filter((s) => {
                  const q = historySearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    s.title.toLowerCase().includes(q) ||
                    s.subject.toLowerCase().includes(q) ||
                    s.messages.some((m) => m.text.toLowerCase().includes(q))
                  );
                })
                .map((s) => (
                  <div
                    key={s.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between gap-2 hover:border-indigo-400"
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenSavedSession(s)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="text-xs font-bold truncate">{s.title}</p>
                      <p className="text-[11px] text-slate-500">
                        {s.subject} · {s.grade} · {s.messages.length} msgs
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteAiSession(s.id)}
                      aria-label="Delete saved thread"
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              {savedSessions.length === 0 && (
                <p className="text-xs text-slate-500 text-center py-8">
                  No saved Mork chats yet. Start chatting and everything saves automatically!
                </p>
              )}
            </div>
          </div>
        </div>
      )}
      <NeoVoiceModeModal
        open={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        persona={persona}
        language={outputLang}
        onChangeLanguage={(lang) => {
          if ((AI_LANGUAGES as readonly string[]).includes(lang)) {
            setOutputLang(lang as (typeof AI_LANGUAGES)[number]);
          }
        }}
      />
    </div>
  );
}
