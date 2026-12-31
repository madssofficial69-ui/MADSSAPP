import React, { useEffect, useMemo, useState } from 'react';
import { doc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { Flame, Shield, Swords, Trophy, Zap } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  BOSS_QUESTIONS,
  getBossDef,
  pickTodaysBoss,
  type RaidDoc,
} from '../lib/bossRaid';
import { db } from '../lib/firebase';
import { playBossHit, playBossVictory, playWrong } from '../lib/sounds';
import { getTodayDateKey } from '../lib/types';

export function BossRaidScreen() {
  const { profile, classroom, awardXpAndCoins } = useAuth();
  const classId = classroom?.classId ?? profile?.classId ?? 'madss-school';
  const uid = profile?.uid ?? '';
  const todayKey = getTodayDateKey();
  const raidId = `raid_${todayKey.replace(/-/g, '')}`;
  const defaultBoss = pickTodaysBoss();

  const [raid, setRaid] = useState<RaidDoc | null>(null);
  const [qIdx, setQIdx] = useState(() => Math.floor(Math.random() * BOSS_QUESTIONS.length));
  const [combo, setCombo] = useState(0);
  const [shake, setShake] = useState(false);
  const [lastDmg, setLastDmg] = useState<{ amt: number; crit: boolean } | null>(null);
  const [rewarded, setRewarded] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!classId || !uid) return;
    const ref = doc(db, 'classes', classId, 'bossRaids', raidId);
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          setRaid(snap.data() as RaidDoc);
        } else {
          // Initialize today's shared squad boss raid once
          void setDoc(ref, {
            id: raidId,
            classId,
            bossId: defaultBoss.id,
            hpRemaining: defaultBoss.maxHp,
            maxHp: defaultBoss.maxHp,
            status: 'active',
            contributors: {},
            totalHits: 0,
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }
      },
      () => {
        // Fallback local raid view if offline
        setRaid({
          id: raidId,
          classId,
          bossId: defaultBoss.id,
          hpRemaining: defaultBoss.maxHp,
          maxHp: defaultBoss.maxHp,
          status: 'active',
          contributors: {},
          totalHits: 0,
        });
      }
    );
    return unsub;
  }, [classId, uid, raidId, defaultBoss.id, defaultBoss.maxHp]);

  const boss = getBossDef(raid?.bossId ?? defaultBoss.id);
  const hpRemaining = raid?.hpRemaining ?? boss.maxHp;
  const maxHp = raid?.maxHp ?? boss.maxHp;
  const hpPct = Math.max(0, Math.min(100, Math.round((hpRemaining / maxHp) * 100)));
  const isDefeated = hpRemaining <= 0 || raid?.status === 'defeated';
  const currentQ = BOSS_QUESTIONS[qIdx % BOSS_QUESTIONS.length];

  const leaderboard = useMemo(() => {
    const map = raid?.contributors ?? {};
    return Object.entries(map)
      .map(([id, val]) => ({ uid: id, name: val.name, damage: val.damage }))
      .sort((a, b) => b.damage - a.damage)
      .slice(0, 6);
  }, [raid?.contributors]);

  const strikeBoss = async (optionIdx: number) => {
    if (busy || isDefeated || !profile) return;
    const correct = optionIdx === currentQ.answerIdx;

    if (!correct) {
      playWrong();
      setCombo(0);
      setFeedback(`Missed! Correct answer: ${currentQ.options[currentQ.answerIdx]}`);
      window.setTimeout(() => {
        setFeedback(null);
        setQIdx((i) => (i + 1 + Math.floor(Math.random() * 3)) % BOSS_QUESTIONS.length);
      }, 900);
      return;
    }

    setBusy(true);
    const nextCombo = combo + 1;
    setCombo(nextCombo);
    const isCrit = nextCombo >= 3 || Math.random() < 0.22;
    const baseDmg = 55 + Math.min(60, nextCombo * 12);
    const damage = isCrit ? Math.round(baseDmg * 1.65) : baseDmg;
    const nextHp = Math.max(0, hpRemaining - damage);

    playBossHit(isCrit);
    setShake(true);
    setLastDmg({ amt: damage, crit: isCrit });
    setFeedback(isCrit ? `CRITICAL HIT! −${damage} HP!` : `Direct Hit! −${damage} HP`);
    window.setTimeout(() => setShake(false), 420);

    try {
      const ref = doc(db, 'classes', classId, 'bossRaids', raidId);
      const prevEntry = raid?.contributors?.[profile.uid] ?? {
        name: profile.displayName.slice(0, 32),
        damage: 0,
      };
      await updateDoc(ref, {
        hpRemaining: nextHp,
        status: nextHp === 0 ? 'defeated' : 'active',
        totalHits: (raid?.totalHits ?? 0) + 1,
        [`contributors.${profile.uid}`]: {
          name: profile.displayName.slice(0, 32),
          damage: prevEntry.damage + damage,
        },
        updatedAt: serverTimestamp(),
      });
      await awardXpAndCoins(isCrit ? 6 : 3, isCrit ? 3 : 1).catch(() => {});

      if (nextHp === 0 && !rewarded) {
        setRewarded(true);
        playBossVictory();
        await awardXpAndCoins(boss.rewardXp, boss.rewardCoins).catch(() => {});
      }
    } catch {
      // ignore transient conflict
    } finally {
      setBusy(false);
      window.setTimeout(() => {
        setFeedback(null);
        setLastDmg(null);
        setQIdx((i) => (i + 1 + Math.floor(Math.random() * 4)) % BOSS_QUESTIONS.length);
      }, 650);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-10">
      {/* Boss Arena Card */}
      <div
        className={`relative rounded-3xl bg-gradient-to-br ${boss.gradient} text-white p-6 shadow-xl overflow-hidden ${
          shake ? 'boss-hit-shake' : ''
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
              <Swords className="h-3 w-3" /> Live Co-op Squad Boss Raid
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-black">{boss.name}</h1>
            <p className="text-xs text-white/85">
              {boss.title} · Weakness: <strong>{boss.weakness}</strong>
            </p>
          </div>
          <div className="relative text-6xl sm:text-7xl select-none drop-shadow-2xl">
            {boss.emoji}
            {lastDmg && (
              <span
                className={`absolute -top-3 -left-6 font-display text-lg font-black px-2 py-0.5 rounded-full shadow-lg animate-bounce ${
                  lastDmg.crit ? 'bg-amber-300 text-slate-950' : 'bg-white text-rose-600'
                }`}
              >
                -{lastDmg.amt}
              </span>
            )}
          </div>
        </div>

        {/* Live Boss HP Bar */}
        <div className="mt-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="inline-flex items-center gap-1">
              <Shield className="h-3.5 w-3.5" /> Boss HP
            </span>
            <span className="font-mono tabular-nums">
              {hpRemaining} / {maxHp} ({hpPct}%)
            </span>
          </div>
          <div className="h-4 rounded-full bg-black/35 p-0.5 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-300 via-yellow-200 to-white transition-all duration-300"
              style={{ width: `${hpPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-white/85">
            <span>
              <Flame className="inline h-3.5 w-3.5 mr-0.5 text-amber-200" />
              Combo: {combo}× {combo >= 3 ? '(CRIT BOOST!)' : ''}
            </span>
            <span>
              Loot: +{boss.rewardXp} XP · +{boss.rewardCoins} Coins
            </span>
          </div>
        </div>
      </div>

      {/* Battle Question Area */}
      {isDefeated ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-amber-300/70 p-8 text-center space-y-3">
          <Trophy className="h-12 w-12 text-amber-500 mx-auto" />
          <h2 className="font-display text-2xl font-extrabold">{boss.name} Defeated!</h2>
          <p className="text-xs text-slate-500">
            Your squad conquered today&apos;s boss across {raid?.totalHits ?? 0} total strikes. Come back tomorrow for the next boss!
          </p>
        </div>
      ) : (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-teal-300 text-[11px] font-bold">
              {currentQ.category} Attack
            </span>
            <span className="text-xs font-semibold text-slate-500 inline-flex items-center gap-1">
              <Zap className="h-3.5 w-3.5 text-amber-500" /> Answer fast for Critical Hits
            </span>
          </div>
          <h2 className="font-display text-lg font-extrabold">{currentQ.prompt}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {currentQ.options.map((opt, idx) => (
              <button
                key={opt}
                type="button"
                disabled={busy}
                onClick={() => void strikeBoss(idx)}
                className="min-h-[48px] rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 px-4 text-sm font-bold text-left transition active:scale-[0.98]"
              >
                {opt}
              </button>
            ))}
          </div>
          {feedback && (
            <p className="text-xs font-extrabold text-center text-rose-600 dark:text-amber-300">
              {feedback}
            </p>
          )}
        </div>
      )}

      {/* Squad Damage Leaderboard */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
        <h3 className="font-display text-sm font-bold flex items-center gap-2">
          <Trophy className="h-4 w-4 text-amber-500" /> Squad Damage Leaderboard
        </h3>
        {leaderboard.length === 0 ? (
          <p className="text-xs text-slate-500">Strike the boss above to be the first on today&apos;s board!</p>
        ) : (
          <div className="space-y-2">
            {leaderboard.map((row, idx) => (
              <div
                key={row.uid}
                className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-xs"
              >
                <span className="font-bold">
                  #{idx + 1} {row.name}
                </span>
                <span className="font-mono font-extrabold text-rose-600 dark:text-rose-400">
                  {row.damage} DMG
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
