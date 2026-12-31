import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Flame,
  Hash,
  LogOut,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Timer,
  Trophy,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  Vibrate,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { AvatarBadge } from './AvatarBadge';
import { ConfettiBurst } from './ConfettiBurst';
import { FpsBadge, useFpsMeter } from './GameViewportShell';
import { playBooyahFanfare, playCorrect, playTap, playWrong } from '../lib/sounds';
import { getDevicePrefs, triggerHaptic, updateDevicePrefs } from '../lib/devicePrefs';
import type { AvatarId } from '../lib/types';

type QuizMode = 'duel' | 'team' | 'tournament';
type QuizSubject = 'All' | 'Science' | 'Math' | 'Tech' | 'World';
type RoomStatus = 'lobby' | 'countdown' | 'active' | 'finished';

interface QuizQuestion {
  q: string;
  options: [string, string, string, string];
  answer: number;
  subject: Exclude<QuizSubject, 'All'>;
  emoji: string;
}

interface QuizRoomDoc {
  code: string;
  classId: string;
  hostUid: string;
  hostName: string;
  mode: QuizMode;
  subject: QuizSubject;
  status: RoomStatus;
  questionIndex: number;
  questionCount: number;
  questionDurationSec: number;
  questionStartedAtMs: number;
  countdownEndsAtMs: number;
  maxPlayers: number;
  playerCount: number;
  updatedAtMs: number;
}

interface QuizPlayerDoc {
  uid: string;
  name: string;
  avatarId: string;
  team: 'cyan' | 'red' | 'solo';
  ready: boolean;
  score: number;
  streak: number;
  correctCount: number;
  answeredCount: number;
  xpAwarded: boolean;
  connected: boolean;
  joinedAtMs: number;
  updatedAtMs: number;
}

const QUIZ_BANK: QuizQuestion[] = [
  { emoji: '🧪', subject: 'Science', q: 'Which gas do plants absorb during photosynthesis?', options: ['Oxygen', 'Carbon Dioxide', 'Nitrogen', 'Hydrogen'], answer: 1 },
  { emoji: '⚡', subject: 'Science', q: 'What is the SI unit of electrical resistance?', options: ['Volt', 'Ampere', 'Ohm', 'Watt'], answer: 2 },
  { emoji: '🧬', subject: 'Science', q: 'Which organelle is the powerhouse of the cell?', options: ['Nucleus', 'Ribosome', 'Mitochondria', 'Golgi body'], answer: 2 },
  { emoji: '⚗️', subject: 'Science', q: 'What is the chemical symbol for Gold?', options: ['Ag', 'Gd', 'Au', 'Fe'], answer: 2 },
  { emoji: '🚀', subject: 'Science', q: "Newton's second law states Force equals:", options: ['m / a', 'm × a', 'm + a', 'v / t'], answer: 1 },
  { emoji: '🌊', subject: 'Science', q: 'Which solution has a neutral pH of 7?', options: ['Lemon juice', 'Soap water', 'Pure water', 'Vinegar'], answer: 2 },
  { emoji: '📐', subject: 'Math', q: 'What is the sum of interior angles in a triangle?', options: ['90°', '180°', '270°', '360°'], answer: 1 },
  { emoji: '🔢', subject: 'Math', q: 'Which of these numbers is prime?', options: ['21', '27', '29', '33'], answer: 2 },
  { emoji: '📊', subject: 'Math', q: 'Solve: 3x + 5 = 20. What is x?', options: ['3', '4', '5', '6'], answer: 2 },
  { emoji: '📏', subject: 'Math', q: 'In a right triangle with legs 3 & 4, hypotenuse is:', options: ['5', '6', '7', '8'], answer: 0 },
  { emoji: '∞', subject: 'Math', q: 'What is sin(90°) equal to?', options: ['0', '0.5', '1', '-1'], answer: 2 },
  { emoji: '💻', subject: 'Tech', q: 'What does CPU stand for?', options: ['Central Processing Unit', 'Computer Power Utility', 'Core Program Unit', 'Control Panel Unit'], answer: 0 },
  { emoji: '🌐', subject: 'Tech', q: 'Which language structures web page content?', options: ['HTML', 'SQL', 'PNG', 'MP4'], answer: 0 },
  { emoji: '🔐', subject: 'Tech', q: 'What does HTTPS add over HTTP?', options: ['Larger fonts', 'Encryption & security', 'Free Wi-Fi', 'Faster GPU'], answer: 1 },
  { emoji: '🌍', subject: 'World', q: 'Which is the largest ocean on Earth?', options: ['Atlantic', 'Indian', 'Arctic', 'Pacific'], answer: 3 },
  { emoji: '🪐', subject: 'World', q: 'Which planet has the most famous ring system?', options: ['Mars', 'Venus', 'Saturn', 'Mercury'], answer: 2 },
  { emoji: '🗺️', subject: 'World', q: 'What is the capital city of Japan?', options: ['Osaka', 'Kyoto', 'Tokyo', 'Seoul'], answer: 2 },
  { emoji: '☀️', subject: 'World', q: 'How long does sunlight take to reach Earth?', options: ['8 seconds', '8 minutes', '80 minutes', '8 hours'], answer: 1 },
];

const QUESTION_COUNT = 8;
const DURATION_SEC = 14;
const REACT_EMOJIS = ['🔥', '👏', '🤯', '⚡', '🏆', '😄'];

function generate6DigitCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function buildDeck(subject: QuizSubject): QuizQuestion[] {
  const pool = subject === 'All' ? QUIZ_BANK : QUIZ_BANK.filter((q) => q.subject === subject);
  return (pool.length >= QUESTION_COUNT ? pool : QUIZ_BANK).slice(0, QUESTION_COUNT);
}

export function QuizArenaMP({
  onClose,
  roomId,
  onInvitePlayers,
  onWin,
}: {
  onClose: () => void;
  roomId?: string;
  onInvitePlayers?: (gameId: string, roomId: string) => void;
  onWin?: (score: number) => void;
}) {
  const { firebaseUser: user, profile, awardXpAndCoins } = useAuth();
  const fps = useFpsMeter(true);
  const classId = profile?.classId || 'madss-school';
  const myUid = user?.uid ?? '';
  const myName = (profile?.displayName || user?.displayName || 'Player').slice(0, 28);
  const myAvatar = (profile?.avatarId || 'indigo-owl') as AvatarId;

  const [prefs, setPrefs] = useState(() => getDevicePrefs());
  const [soundOn, setSoundOn] = useState(true);

  const [roomCode, setRoomCode] = useState<string | null>(() => {
    const clean = (roomId || '').replace(/[^0-9]/g, '');
    return clean.length === 6 ? clean : null;
  });
  const [joinInput, setJoinInput] = useState('');
  const [createMode, setCreateMode] = useState<QuizMode>('tournament');
  const [createSubject, setCreateSubject] = useState<QuizSubject>('All');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const [room, setRoom] = useState<QuizRoomDoc | null>(null);
  const [players, setPlayers] = useState<QuizPlayerDoc[]>([]);
  const [timeLeft, setTimeLeft] = useState(DURATION_SEC);
  const [countdownLeft, setCountdownLeft] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [burstEmoji, setBurstEmoji] = useState<string | null>(null);
  const [confettiOn, setConfettiOn] = useState(false);
  const [lastComboText, setLastComboText] = useState<string | null>(null);

  const submittedQuestionsRef = useRef<Set<number>>(new Set());
  const xpAwardedRef = useRef(false);
  const lastQIndexRef = useRef(-1);

  const me = useMemo(() => players.find((p) => p.uid === myUid) ?? null, [players, myUid]);
  const isHost = Boolean(room && myUid && room.hostUid === myUid);

  const deck = useMemo(() => buildDeck(room?.subject ?? createSubject), [room?.subject, createSubject]);
  const currentQ = room ? deck[room.questionIndex] ?? deck[0] : deck[0];

  const sortedPlayers = useMemo(
    () => [...players].sort((a, b) => b.score - a.score || b.correctCount - a.correctCount),
    [players]
  );

  const teamScores = useMemo(() => {
    let cyan = 0;
    let red = 0;
    players.forEach((p) => {
      if (p.team === 'cyan') cyan += p.score;
      else if (p.team === 'red') red += p.score;
    });
    return { cyan, red };
  }, [players]);

  const togglePref = (key: 'hapticsEnabled' | 'comboEffectsEnabled' | 'confettiEnabled') => {
    const next = updateDevicePrefs({ [key]: !prefs[key] });
    setPrefs(next);
  };

  // Subscribe to Room & Players ONLY while inside a room; clean up on unmount!
  useEffect(() => {
    if (!roomCode || !myUid) return;
    const roomRef = doc(db, 'quizRooms', roomCode);
    const playersQ = query(collection(db, 'quizRooms', roomCode, 'players'), limit(30));

    const unsubRoom = onSnapshot(
      roomRef,
      (snap) => {
        if (!snap.exists()) {
          setRoom(null);
          return;
        }
        const data = snap.data() as QuizRoomDoc;
        setRoom(data);
        if (data.questionIndex !== lastQIndexRef.current) {
          lastQIndexRef.current = data.questionIndex;
          setPicked(submittedQuestionsRef.current.has(data.questionIndex) ? -2 : null);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `quizRooms/${roomCode}`)
    );

    const unsubPlayers = onSnapshot(
      playersQ,
      (snap) => {
        const list: QuizPlayerDoc[] = [];
        snap.forEach((d) => list.push(d.data() as QuizPlayerDoc));
        setPlayers(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `quizRooms/${roomCode}/players`)
    );

    return () => {
      unsubRoom();
      unsubPlayers();
    };
  }, [roomCode, myUid]);

  // Local-only countdown clock (ZERO Firestore writes per timer tick!)
  useEffect(() => {
    if (!room) return;
    if (room.status === 'countdown') {
      const id = window.setInterval(() => {
        const rem = Math.max(0, Math.ceil((room.countdownEndsAtMs - Date.now()) / 1000));
        setCountdownLeft(rem);
        if (rem <= 0 && isHost) {
          void updateDoc(doc(db, 'quizRooms', room.code), {
            status: 'active',
            questionIndex: 0,
            questionStartedAtMs: Date.now(),
            updatedAtMs: Date.now(),
          }).catch(() => {});
        }
      }, 200);
      return () => window.clearInterval(id);
    }
    if (room.status === 'active') {
      const id = window.setInterval(() => {
        const elapsed = (Date.now() - room.questionStartedAtMs) / 1000;
        const rem = Math.max(0, Math.ceil(room.questionDurationSec - elapsed));
        setTimeLeft(rem);
      }, 250);
      return () => window.clearInterval(id);
    }
  }, [room, isHost]);

  // Award XP strictly ONCE per finished match
  useEffect(() => {
    if (!room || room.status !== 'finished' || !me || !myUid) return;
    if (me.xpAwarded || xpAwardedRef.current) return;
    xpAwardedRef.current = true;
    if (soundOn) playBooyahFanfare();
    if (prefs.confettiEnabled) setConfettiOn(true);
    const rankIdx = sortedPlayers.findIndex((p) => p.uid === myUid);
    const xpGain = Math.max(15, 25 + me.correctCount * 6 + (rankIdx === 0 ? 35 : rankIdx === 1 ? 20 : 10));
    const coinsGain = Math.max(8, 12 + me.correctCount * 3);
    void updateDoc(doc(db, 'quizRooms', room.code, 'players', myUid), {
      xpAwarded: true,
      updatedAtMs: Date.now(),
    })
      .then(() => awardXpAndCoins(xpGain, coinsGain))
      .then(() => onWin?.(me.score))
      .catch(() => {});
  }, [room, me, myUid, sortedPlayers, soundOn, prefs.confettiEnabled, awardXpAndCoins, onWin]);

  const createRoom = async () => {
    if (!myUid) return;
    if (!profile?.classId) {
      setErrorMsg('Still connecting you to your class workspace. Please try again in a moment.');
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    const code = generate6DigitCode();
    const maxP = createMode === 'duel' ? 2 : 30;
    const myTeam = createMode === 'team' ? 'cyan' : 'solo';
    try {
      await setDoc(doc(db, 'quizRooms', code), {
        code,
        classId,
        hostUid: myUid,
        hostName: myName,
        mode: createMode,
        subject: createSubject,
        status: 'lobby',
        questionIndex: 0,
        questionCount: QUESTION_COUNT,
        questionDurationSec: DURATION_SEC,
        questionStartedAtMs: 0,
        countdownEndsAtMs: 0,
        maxPlayers: maxP,
        playerCount: 1,
        updatedAtMs: Date.now(),
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'quizRooms', code, 'players', myUid), {
        uid: myUid,
        name: myName,
        avatarId: myAvatar,
        team: myTeam,
        ready: true,
        score: 0,
        streak: 0,
        correctCount: 0,
        answeredCount: 0,
        xpAwarded: false,
        connected: true,
        joinedAtMs: Date.now(),
        updatedAtMs: Date.now(),
      });
      submittedQuestionsRef.current.clear();
      xpAwardedRef.current = false;
      setRoomCode(code);
      if (soundOn) playTap();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `quizRooms/${code}`);
      setErrorMsg('Could not create room. Please make sure you joined a class.');
    } finally {
      setBusy(false);
    }
  };

  const joinRoomByCode = async (rawCode: string) => {
    const code = rawCode.replace(/[^0-9]/g, '').slice(0, 6);
    if (code.length !== 6) {
      setErrorMsg('Enter a valid 6-digit room code.');
      return;
    }
    if (!myUid) return;
    if (!profile?.classId) {
      setErrorMsg('Still connecting you to your class workspace. Please try again in a moment.');
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const snap = await getDoc(doc(db, 'quizRooms', code));
      if (!snap.exists()) {
        setErrorMsg(`Room #${code} not found.`);
        return;
      }
      const data = snap.data() as QuizRoomDoc;
      if (data.classId !== classId) {
        setErrorMsg('That room belongs to another class.');
        return;
      }
      const pSnap = await getDoc(doc(db, 'quizRooms', code, 'players', myUid));
      if (pSnap.exists()) {
        // Rejoin cleanly without losing score!
        await updateDoc(doc(db, 'quizRooms', code, 'players', myUid), {
          connected: true,
          updatedAtMs: Date.now(),
        });
      } else {
        if (data.playerCount >= data.maxPlayers) {
          setErrorMsg('Room is full.');
          return;
        }
        const assignedTeam =
          data.mode === 'team' ? (data.playerCount % 2 === 0 ? 'cyan' : 'red') : 'solo';
        await setDoc(doc(db, 'quizRooms', code, 'players', myUid), {
          uid: myUid,
          name: myName,
          avatarId: myAvatar,
          team: assignedTeam,
          ready: false,
          score: 0,
          streak: 0,
          correctCount: 0,
          answeredCount: 0,
          xpAwarded: false,
          connected: true,
          joinedAtMs: Date.now(),
          updatedAtMs: Date.now(),
        });
        await updateDoc(doc(db, 'quizRooms', code), {
          playerCount: Math.min(data.maxPlayers, data.playerCount + 1),
          updatedAtMs: Date.now(),
        });
      }
      submittedQuestionsRef.current.clear();
      xpAwardedRef.current = false;
      setRoomCode(code);
      if (soundOn) playTap();
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `quizRooms/${code}`);
      setErrorMsg('Could not join room. Check the code and try again.');
    } finally {
      setBusy(false);
    }
  };

  const leaveRoom = async () => {
    if (!roomCode || !myUid) {
      onClose();
      return;
    }
    const others = players.filter((p) => p.uid !== myUid);
    try {
      await deleteDoc(doc(db, 'quizRooms', roomCode, 'players', myUid));
      if (others.length === 0) {
        // Empty room cleanup
        await deleteDoc(doc(db, 'quizRooms', roomCode));
      } else if (isHost) {
        // Automatic Host Migration to next classmate
        const nextHost = others[0];
        await updateDoc(doc(db, 'quizRooms', roomCode), {
          hostUid: nextHost.uid,
          hostName: nextHost.name,
          playerCount: others.length,
          updatedAtMs: Date.now(),
        });
      } else {
        await updateDoc(doc(db, 'quizRooms', roomCode), {
          playerCount: others.length,
          updatedAtMs: Date.now(),
        });
      }
    } catch {
      // ignore cleanup failures
    }
    setRoomCode(null);
    setRoom(null);
    setPlayers([]);
  };

  const toggleReady = async () => {
    if (!room || !me || !myUid) return;
    if (soundOn) playTap();
    await updateDoc(doc(db, 'quizRooms', room.code, 'players', myUid), {
      ready: !me.ready,
      updatedAtMs: Date.now(),
    }).catch(() => {});
  };

  const startCountdown = async () => {
    if (!room || !isHost) return;
    if (soundOn) playTap();
    await updateDoc(doc(db, 'quizRooms', room.code), {
      status: 'countdown',
      countdownEndsAtMs: Date.now() + 3400,
      updatedAtMs: Date.now(),
    }).catch(() => {});
  };

  const advanceQuestion = async () => {
    if (!room || !isHost) return;
    if (soundOn) playTap();
    if (room.questionIndex + 1 >= deck.length) {
      await updateDoc(doc(db, 'quizRooms', room.code), {
        status: 'finished',
        updatedAtMs: Date.now(),
      }).catch(() => {});
    } else {
      await updateDoc(doc(db, 'quizRooms', room.code), {
        questionIndex: room.questionIndex + 1,
        questionStartedAtMs: Date.now(),
        updatedAtMs: Date.now(),
      }).catch(() => {});
    }
  };

  const submitAnswer = async (optIdx: number) => {
    if (!room || !me || !myUid || room.status !== 'active') return;
    const qIdx = room.questionIndex;
    if (submittedQuestionsRef.current.has(qIdx)) return;
    submittedQuestionsRef.current.add(qIdx);
    setPicked(optIdx);

    const isCorrect = optIdx === currentQ.answer;
    const nextStreak = isCorrect ? me.streak + 1 : 0;
    const pts = isCorrect ? Math.min(350, 100 + timeLeft * 10 + nextStreak * 20) : 0;

    if (isCorrect) {
      if (soundOn) playCorrect();
      if (prefs.hapticsEnabled) triggerHaptic(18);
      if (prefs.comboEffectsEnabled && nextStreak >= 2) {
        setLastComboText(`${nextStreak}x COMBO! +${pts}`);
        window.setTimeout(() => setLastComboText(null), 1100);
      }
    } else {
      if (soundOn) playWrong();
      if (prefs.hapticsEnabled) triggerHaptic(32);
    }

    try {
      // Immutable single-answer ledger guarantees each answer counts ONCE
      await setDoc(doc(db, 'quizRooms', room.code, 'answers', `${qIdx}_${myUid}`), {
        uid: myUid,
        qIndex: qIdx,
        picked: optIdx,
        correct: isCorrect,
        points: pts,
        answeredAtMs: Date.now(),
      });
      // Owner-only score update
      await updateDoc(doc(db, 'quizRooms', room.code, 'players', myUid), {
        score: me.score + pts,
        streak: nextStreak,
        correctCount: me.correctCount + (isCorrect ? 1 : 0),
        answeredCount: me.answeredCount + 1,
        updatedAtMs: Date.now(),
      });
    } catch {
      // If duplicate answer doc already exists, rules reject safely
    }
  };

  const sendReaction = (em: string) => {
    if (soundOn) playTap();
    setBurstEmoji(em);
    window.setTimeout(() => setBurstEmoji(null), 900);
  };

  return (
    <div className="fixed inset-0 z-[70] bg-gradient-to-br from-slate-950 via-[#0d1430] to-indigo-950 text-white overflow-y-auto p-3 sm:p-5">
      <ConfettiBurst active={confettiOn} onDone={() => setConfettiOn(false)} />

      {/* Top HUD Bar: FPS left, Effects Toggles + Exit right */}
      <div className="mx-auto max-w-4xl flex flex-wrap items-center justify-between gap-2 pb-4">
        <div className="flex items-center gap-2">
          <FpsBadge fps={fps} />
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/50 bg-slate-900/90 px-3 py-1 text-xs font-black text-cyan-200">
            <Swords className="h-3.5 w-3.5 text-amber-300" />
            <span>Quiz Arena MP</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Individual Off Switches for Sound, Haptics, Combo, Confetti */}
          <button
            type="button"
            onClick={() => setSoundOn((v) => !v)}
            title="Toggle Sound"
            className={`flex h-8 w-8 items-center justify-center rounded-lg border text-xs ${
              soundOn ? 'border-emerald-400/70 bg-emerald-600/30 text-emerald-200' : 'border-slate-600 bg-slate-900 text-slate-400'
            }`}
          >
            {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => togglePref('hapticsEnabled')}
            title="Toggle Haptics"
            className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
              prefs.hapticsEnabled ? 'border-cyan-400/70 bg-cyan-600/30 text-cyan-200' : 'border-slate-600 bg-slate-900 text-slate-400'
            }`}
          >
            <Vibrate className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => togglePref('comboEffectsEnabled')}
            title="Toggle Combo Effects"
            className={`h-8 px-2 rounded-lg border text-[10px] font-black ${
              prefs.comboEffectsEnabled ? 'border-amber-400/70 bg-amber-600/30 text-amber-200' : 'border-slate-600 bg-slate-900 text-slate-400'
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => togglePref('confettiEnabled')}
            title="Toggle Confetti"
            className={`h-8 px-2 rounded-lg border text-[10px] font-black ${
              prefs.confettiEnabled ? 'border-fuchsia-400/70 bg-fuchsia-600/30 text-fuchsia-200' : 'border-slate-600 bg-slate-900 text-slate-400'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void leaveRoom()}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-400/80 bg-rose-600/90 px-2.5 text-xs font-black text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            {room ? 'Leave' : 'Exit'}
          </button>
        </div>
      </div>

      {/* Reactions bar neatly on top (zero overlap!) */}
      <div className="mx-auto max-w-4xl flex items-center justify-center gap-1.5 pb-4">
        {REACT_EMOJIS.map((em) => (
          <button
            key={em}
            type="button"
            onClick={() => sendReaction(em)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-400/40 bg-slate-900/90 text-lg hover:bg-indigo-600/50 active:scale-90 transition-transform"
          >
            {em}
          </button>
        ))}
      </div>

      {burstEmoji && (
        <div className="pointer-events-none fixed top-24 left-1/2 -translate-x-1/2 z-[90] text-6xl animate-bounce">
          {burstEmoji}
        </div>
      )}

      {lastComboText && (
        <div className="pointer-events-none fixed top-36 left-1/2 -translate-x-1/2 z-[90] rounded-full border-2 border-amber-300 bg-gradient-to-r from-amber-500 to-rose-500 px-5 py-1.5 text-sm font-black text-white shadow-2xl">
          {lastComboText}
        </div>
      )}

      <div className="mx-auto max-w-4xl space-y-4">
        {errorMsg && (
          <div className="rounded-2xl border border-rose-400/70 bg-rose-950/70 px-4 py-2.5 text-xs font-bold text-rose-200">
            {errorMsg}
          </div>
        )}

        {/* ===== CREATE / JOIN ROOM SCREEN ===== */}
        {!room && (
          <div className="grid gap-4 md:grid-cols-2">
            {/* Create Room */}
            <div className="rounded-3xl border border-indigo-400/45 bg-slate-900/88 p-5 space-y-4 shadow-xl">
              <div className="flex items-center gap-2">
                <Crown className="h-5 w-5 text-amber-300" />
                <h2 className="font-display text-lg font-black">Host Multiplayer Room</h2>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'duel', label: '1v1 Duel', sub: '2 Players', icon: Swords },
                    { id: 'team', label: 'Team Battle', sub: '2 Teams', icon: Shield },
                    { id: 'tournament', label: 'Tournament', sub: 'Up to 30', icon: Users },
                  ] as const
                ).map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setCreateMode(m.id)}
                      className={`rounded-2xl border p-2.5 text-center transition-all ${
                        createMode === m.id
                          ? 'border-amber-300 bg-gradient-to-br from-indigo-600 to-cyan-600 shadow-lg'
                          : 'border-slate-700 bg-slate-950/80 text-slate-300'
                      }`}
                    >
                      <Icon className="mx-auto h-4 w-4 mb-1" />
                      <p className="text-[11px] font-black">{m.label}</p>
                      <p className="text-[10px] opacity-80">{m.sub}</p>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(['All', 'Science', 'Math', 'Tech', 'World'] as QuizSubject[]).map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setCreateSubject(sub)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
                      createSubject === sub
                        ? 'border-cyan-300 bg-cyan-600/80 text-white'
                        : 'border-slate-700 bg-slate-950 text-slate-300'
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => void createRoom()}
                className="w-full rounded-2xl bg-gradient-to-r from-indigo-600 via-blue-500 to-teal-400 px-5 py-3.5 text-sm font-black text-white shadow-lg hover:brightness-110 active:scale-95 disabled:opacity-60"
              >
                Create 6-Digit Room
              </button>
            </div>

            {/* Join Room */}
            <div className="rounded-3xl border border-cyan-400/45 bg-slate-900/88 p-5 space-y-4 shadow-xl flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Hash className="h-5 w-5 text-cyan-300" />
                  <h2 className="font-display text-lg font-black">Join with 6-Digit Code</h2>
                </div>
                <p className="text-xs text-slate-400">
                  Classmates only. Disconnect safely and re-enter the same code to rejoin with your score intact.
                </p>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={joinInput}
                  onChange={(e) => setJoinInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                  placeholder="e.g. 482910"
                  className="w-full rounded-2xl border-2 border-indigo-500/50 bg-slate-950 px-4 py-3 text-center font-mono text-2xl font-black tracking-[0.35em] text-cyan-200 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <button
                type="button"
                disabled={busy || joinInput.length !== 6}
                onClick={() => void joinRoomByCode(joinInput)}
                className="w-full rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-3.5 text-sm font-black text-slate-950 shadow-lg hover:brightness-110 active:scale-95 disabled:opacity-50"
              >
                Join Class Match
              </button>
            </div>
          </div>
        )}

        {/* ===== LOBBY ===== */}
        {room && room.status === 'lobby' && (
          <div className="rounded-3xl border border-indigo-400/50 bg-slate-900/90 p-5 space-y-5 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                  {room.mode === 'duel' ? '1v1 Quiz Duel' : room.mode === 'team' ? 'Team Battle' : 'Class Tournament'} · {room.subject}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="font-mono text-3xl font-black tracking-[0.2em] text-amber-300">
                    #{room.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(room.code);
                      setCopiedCode(true);
                      window.setTimeout(() => setCopiedCode(false), 1600);
                    }}
                    className="rounded-xl border border-slate-600 bg-slate-800 p-2 text-xs text-cyan-200"
                    title="Copy 6-digit code"
                  >
                    {copiedCode ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {onInvitePlayers && (
                  <button
                    type="button"
                    onClick={() => onInvitePlayers('quizarena', `quiz-${room.code}`)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/70 bg-cyan-600/30 px-3 py-2 text-xs font-black text-cyan-200"
                  >
                    <UserPlus className="h-4 w-4" />
                    Challenge
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void toggleReady()}
                  className={`rounded-xl border px-4 py-2 text-xs font-black ${
                    me?.ready
                      ? 'border-emerald-300 bg-emerald-600 text-white'
                      : 'border-slate-600 bg-slate-800 text-slate-200'
                  }`}
                >
                  {me?.ready ? '✓ Ready' : 'Mark Ready'}
                </button>
                {isHost && (
                  <button
                    type="button"
                    onClick={() => void startCountdown()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2 text-xs font-black text-slate-950 shadow-lg"
                  >
                    <Play className="h-4 w-4 fill-slate-950" />
                    Start Match
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {players.map((p) => (
                <div
                  key={p.uid}
                  className={`flex items-center gap-2.5 rounded-2xl border p-2.5 ${
                    p.ready ? 'border-emerald-400/60 bg-emerald-950/35' : 'border-slate-700 bg-slate-950/80'
                  }`}
                >
                  <AvatarBadge name={p.name} avatarId={p.avatarId as AvatarId} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold truncate flex items-center gap-1">
                      {p.uid === room.hostUid && <Crown className="h-3 w-3 text-amber-300 shrink-0" />}
                      <span className="truncate">{p.name}</span>
                    </p>
                    <p className="text-[10px] font-bold text-slate-400">
                      {p.team === 'cyan' ? 'Cyan' : p.team === 'red' ? 'Red' : 'Solo'} · {p.ready ? 'Ready' : 'Waiting'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ===== COUNTDOWN ===== */}
        {room && room.status === 'countdown' && (
          <div className="rounded-3xl border-2 border-amber-400 bg-slate-900/95 p-12 text-center shadow-2xl">
            <p className="text-sm font-black uppercase tracking-widest text-cyan-300">Get Ready!</p>
            <p className="mt-2 font-display text-8xl font-black text-amber-300 drop-shadow-lg">
              {Math.max(1, countdownLeft)}
            </p>
          </div>
        )}

        {/* ===== ACTIVE MATCH ===== */}
        {room && room.status === 'active' && currentQ && (
          <div className="space-y-4">
            {room.mode === 'team' && (
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-2xl border border-cyan-400/60 bg-cyan-950/50 p-2.5 text-center">
                  <p className="text-[10px] font-black text-cyan-300">CYAN TEAM</p>
                  <p className="font-mono text-xl font-black text-white">{teamScores.cyan}</p>
                </div>
                <div className="rounded-2xl border border-rose-400/60 bg-rose-950/50 p-2.5 text-center">
                  <p className="text-[10px] font-black text-rose-300">RED TEAM</p>
                  <p className="font-mono text-xl font-black text-white">{teamScores.red}</p>
                </div>
              </div>
            )}

            <div className="rounded-3xl border border-indigo-400/50 bg-slate-900/92 p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between text-xs font-black">
                <span className="text-cyan-300">
                  Question {room.questionIndex + 1} / {deck.length} · {currentQ.emoji} {currentQ.subject}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-amber-300">
                  <Timer className="h-4 w-4" />
                  {timeLeft}s
                </span>
              </div>

              <h3 className="font-display text-xl sm:text-2xl font-black leading-snug text-white">
                {currentQ.q}
              </h3>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {currentQ.options.map((opt, idx) => {
                  const chosen = picked === idx;
                  const showResult = picked !== null;
                  const isAns = idx === currentQ.answer;
                  const style = showResult
                    ? isAns
                      ? 'border-emerald-300 bg-emerald-600/80 text-white'
                      : chosen
                        ? 'border-rose-300 bg-rose-600/80 text-white'
                        : 'border-slate-700 bg-slate-950/60 text-slate-400'
                    : 'border-indigo-400/50 bg-slate-950/90 text-white hover:border-cyan-300 hover:bg-indigo-900/60';
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={picked !== null}
                      onClick={() => void submitAnswer(idx)}
                      className={`flex items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3.5 text-left text-sm font-bold transition-all active:scale-95 ${style}`}
                    >
                      <span>{opt}</span>
                      {showResult && isAns && <CheckCircle2 className="h-5 w-5 shrink-0" />}
                      {showResult && chosen && !isAns && <XCircle className="h-5 w-5 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {isHost && (
                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => void advanceQuestion()}
                    className="rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 px-4 py-2 text-xs font-black text-white shadow-lg"
                  >
                    {room.questionIndex + 1 >= deck.length ? 'Finish Match' : 'Next Question →'}
                  </button>
                </div>
              )}
            </div>

            {/* Live Compact Scoreboard */}
            <div className="rounded-2xl border border-slate-700/80 bg-slate-900/85 p-3">
              <p className="text-[11px] font-black uppercase text-amber-300 mb-2">Live Standings</p>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {sortedPlayers.slice(0, 10).map((p, i) => (
                  <div key={p.uid} className="flex items-center justify-between rounded-xl bg-slate-950/80 px-3 py-1.5 text-xs">
                    <span className="font-bold truncate">
                      #{i + 1} {p.name} {p.streak >= 2 && <Flame className="inline h-3.5 w-3.5 text-orange-400" />}
                    </span>
                    <span className="font-mono font-black text-cyan-300">{p.score}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ===== FINISHED PODIUM ===== */}
        {room && room.status === 'finished' && (
          <div className="rounded-3xl border-2 border-amber-400 bg-slate-900/95 p-6 text-center shadow-2xl space-y-4">
            <Trophy className="mx-auto h-14 w-14 text-amber-300" />
            <h2 className="font-display text-3xl font-black">Match Complete!</h2>
            <div className="space-y-2 max-w-md mx-auto">
              {sortedPlayers.slice(0, 10).map((p, idx) => (
                <div
                  key={p.uid}
                  className={`flex items-center justify-between rounded-2xl border px-4 py-2.5 ${
                    idx === 0
                      ? 'border-amber-300 bg-amber-500/20'
                      : 'border-slate-700 bg-slate-950/80'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-black text-amber-300">#{idx + 1}</span>
                    <AvatarBadge name={p.name} avatarId={p.avatarId as AvatarId} size="xs" />
                    <span className="text-sm font-bold">{p.name}</span>
                  </div>
                  <span className="font-mono text-sm font-black text-cyan-300">{p.score} pts</span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void leaveRoom()}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-500 px-6 py-3 text-sm font-black text-white"
            >
              <RotateCcw className="h-4 w-4" />
              New Match
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
