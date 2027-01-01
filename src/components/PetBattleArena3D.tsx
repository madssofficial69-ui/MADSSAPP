import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Bot,
  RotateCcw,
  Send,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useGameInvites } from '../contexts/GameInviteContext';
import {
  computePetBattleStats,
  getEffectivePetColors,
  getPetSpecies,
  getPetStageInfo,
  loadPetState,
  normalizePetAccessoryId,
  normalizePetSpeciesId,
  PET_SPECIES,
  savePetState,
  type AvatarAccessoryId,
  type AvatarMoodId,
  type PetAccessoryId,
  type PetAuraId,
  type PetFinishId,
  type PetMove,
  type PetMoveAnimStyle,
  type PetSpeciesId,
} from '../lib/avatarPet';
import { getMorkBuddy, MORK_BUDDIES } from '../lib/morkCatalog';
import {
  animateBuiltPet,
  animateBuiltTrainer,
  buildPetModel,
  buildTrainerAvatar3D,
} from '../lib/petModels3D';
import {
  createGridTexture,
  probeSoftwareGl,
  scheduleSoftwareSafeFrame,
} from '../lib/threeSetup';
import {
  isSoundEnabled,
  playBoost,
  playBossHit,
  playBossVictory,
  playGameOver,
  playLaser,
  playPetRoar,
  playShield,
  playStartGame,
  playTap,
  setSoundEnabled,
} from '../lib/sounds';
import { isMemberOnline, type ClassMember } from '../lib/types';

export interface PetFightOpponent {
  id: string;
  name: string;
  isFriend: boolean;
  uid?: string;
  speciesId: PetSpeciesId;
  petNickname: string;
  stage: number;
  accessoryId: PetAccessoryId;
  morkId: string;
  difficulty: 'rookie' | 'pro' | 'boss';
  finish?: PetFinishId;
  aura?: PetAuraId;
}

interface PetBattleArena3DProps {
  members: ClassMember[];
  initialOpponent?: PetFightOpponent | null;
  roomId?: string;
  onClose: () => void;
}

interface FloatingText {
  id: number;
  side: 'left' | 'right';
  text: string;
  color: string;
}

interface ActiveAnimState {
  attacker: 'left' | 'right';
  style: PetMoveAnimStyle;
  color: number;
  timer: number;
  duration: number;
  impacted: boolean;
  onImpact: () => void;
  onComplete: () => void;
}

interface SparkItem {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

function hexToNum(hex: string | undefined, fallback = 0x22d3ee): number {
  if (!hex) return fallback;
  const n = parseInt(hex.replace('#', ''), 16);
  return Number.isFinite(n) ? n : fallback;
}

function memberToOpponent(m: ClassMember): PetFightOpponent {
  const sp = normalizePetSpeciesId(m.petSpeciesId);
  const spec = getPetSpecies(sp);
  return {
    id: `friend-${m.uid}`,
    uid: m.uid,
    name: m.displayName || 'Classmate',
    isFriend: true,
    speciesId: sp,
    petNickname: m.petNickname || spec.name,
    stage: Math.max(1, Math.min(4, m.petStage ?? 2)),
    accessoryId: normalizePetAccessoryId(m.petAccessory),
    morkId: m.equippedMork || 'neko',
    difficulty: 'pro',
    aura: (m.petStage ?? 2) >= 3 ? 'electric' : 'none',
  };
}

function makeAiOpponent(speciesId: PetSpeciesId, difficulty: 'rookie' | 'pro' | 'boss'): PetFightOpponent {
  const spec = getPetSpecies(speciesId);
  const mork = MORK_BUDDIES[Math.floor(Math.random() * MORK_BUDDIES.length)];
  const accList: PetAccessoryId[] =
    difficulty === 'boss'
      ? ['apex-crown', 'cyber-wings', 'inferno-halo', 'twin-blades', 'samurai-helm']
      : difficulty === 'pro'
        ? ['fang-mask', 'plasma-horn', 'laser-scanner', 'battle-cape']
        : ['none', 'fang-mask'];
  return {
    id: `ai-${speciesId}-${difficulty}`,
    name: difficulty === 'boss' ? 'Apex Champion' : difficulty === 'pro' ? 'Arena Rival' : 'Rookie Bot',
    isFriend: false,
    speciesId,
    petNickname: difficulty === 'boss' ? `Omega ${spec.name.split(' ')[1] || spec.name}` : spec.name,
    stage: difficulty === 'boss' ? 4 : difficulty === 'pro' ? 3 : 2,
    accessoryId: accList[Math.floor(Math.random() * accList.length)],
    morkId: mork.id,
    difficulty,
    finish: difficulty === 'boss' ? 'neon' : difficulty === 'pro' ? 'metallic' : 'default',
    aura: difficulty === 'boss' ? 'royal' : difficulty === 'pro' ? 'flame' : 'none',
  };
}

export function PetBattleArena3D({ members, initialOpponent = null, onClose }: PetBattleArena3DProps) {
  const { profile, awardXpAndCoins } = useAuth();
  const { openInviteModal } = useGameInvites();
  const uid = profile?.uid ?? '';

  const [petState, setPetState] = useState(() => loadPetState(uid));
  const playerSpecies = getPetSpecies(petState.speciesId);
  const playerStage = getPetStageInfo(petState.petXp).stage;
  const playerStats = useMemo(
    () => computePetBattleStats(petState.speciesId, playerStage, petState.equippedAccessory, petState.wins),
    [petState.speciesId, playerStage, petState.equippedAccessory, petState.wins]
  );

  const [phase, setPhase] = useState<'lobby' | 'fighting' | 'ended'>(initialOpponent ? 'fighting' : 'lobby');
  const [lobbyTab, setLobbyTab] = useState<'friends' | 'ai' | 'beasts'>('friends');
  const [aiDifficulty, setAiDifficulty] = useState<'rookie' | 'pro' | 'boss'>('pro');
  const [opponent, setOpponent] = useState<PetFightOpponent>(
    () => initialOpponent ?? makeAiOpponent('wyvern', 'pro')
  );
  const [liteMode, setLiteMode] = useState(false);
  const [muted, setMuted] = useState(() => !isSoundEnabled());

  // Combat State
  const oppSpecies = getPetSpecies(opponent.speciesId);
  const oppStats = useMemo(() => {
    const base = computePetBattleStats(opponent.speciesId, opponent.stage, opponent.accessoryId, 0);
    const mult = opponent.difficulty === 'boss' ? 1.18 : opponent.difficulty === 'pro' ? 1.0 : 0.82;
    return {
      hp: Math.round(base.hp * mult),
      atk: Math.round(base.atk * mult),
      def: Math.round(base.def * mult),
      spd: Math.round(base.spd * mult),
    };
  }, [opponent]);

  const [pHp, setPHp] = useState(playerStats.hp);
  const [oHp, setOHp] = useState(oppStats.hp);
  const [pShield, setPShield] = useState(0);
  const [oShield, setOShield] = useState(0);
  const [pEnergy, setPEnergy] = useState(40);
  const [oEnergy, setOEnergy] = useState(40);
  const [cooldowns, setCooldowns] = useState<Record<string, number>>({});
  const [turn, setTurn] = useState<'player' | 'enemy' | 'animating'>('player');
  const [turnNum, setTurnNum] = useState(1);
  const [banner, setBanner] = useState('Choose your move!');
  const [winner, setWinner] = useState<'player' | 'enemy' | null>(null);
  const [rewardInfo, setRewardInfo] = useState<{ coins: number; xp: number } | null>(null);
  const [floats, setFloats] = useState<FloatingText[]>([]);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const animQueueRef = useRef<ActiveAnimState | null>(null);
  const shakeRef = useRef(0);
  const cheerRef = useRef<{ left: number; right: number }>({ left: 0, right: 0 });
  const shieldVisRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });
  const winnerRef = useRef<'player' | 'enemy' | null>(null);
  const floatIdRef = useRef(1);
  const pendingEnemyTimerRef = useRef<number | null>(null);

  // Latest HP/shield/energy refs for safe animation callbacks
  const combatRef = useRef({
    pHp: playerStats.hp,
    oHp: oppStats.hp,
    pShield: 0,
    oShield: 0,
    pEnergy: 40,
    oEnergy: 40,
    turnNum: 1,
    enemyCd: {} as Record<string, number>,
  });

  useEffect(() => {
    shieldVisRef.current = { left: pShield > 0, right: oShield > 0 };
  }, [pShield, oShield]);

  useEffect(() => {
    winnerRef.current = winner;
  }, [winner]);

  const spawnFloat = useCallback((side: 'left' | 'right', text: string, color: string) => {
    const id = floatIdRef.current++;
    setFloats((prev) => [...prev.slice(-4), { id, side, text, color }]);
    window.setTimeout(() => {
      setFloats((prev) => prev.filter((f) => f.id !== id));
    }, 1050);
  }, []);

  const resetBattle = useCallback(
    (nextOpp?: PetFightOpponent) => {
      if (pendingEnemyTimerRef.current) {
        window.clearTimeout(pendingEnemyTimerRef.current);
        pendingEnemyTimerRef.current = null;
      }
      const targetOpp = nextOpp ?? opponent;
      const baseOpp = computePetBattleStats(targetOpp.speciesId, targetOpp.stage, targetOpp.accessoryId, 0);
      const mult = targetOpp.difficulty === 'boss' ? 1.18 : targetOpp.difficulty === 'pro' ? 1.0 : 0.82;
      const nextOHp = Math.round(baseOpp.hp * mult);

      animQueueRef.current = null;
      shakeRef.current = 0;
      cheerRef.current = { left: 0, right: 0 };
      combatRef.current = {
        pHp: playerStats.hp,
        oHp: nextOHp,
        pShield: 0,
        oShield: 0,
        pEnergy: 40,
        oEnergy: 40,
        turnNum: 1,
        enemyCd: {},
      };
      setOpponent(targetOpp);
      setPHp(playerStats.hp);
      setOHp(nextOHp);
      setPShield(0);
      setOShield(0);
      setPEnergy(40);
      setOEnergy(40);
      setCooldowns({});
      setTurn('player');
      setTurnNum(1);
      setWinner(null);
      setRewardInfo(null);
      setFloats([]);
      setBanner(`Battle Start · ${playerSpecies.emoji} vs ${getPetSpecies(targetOpp.speciesId).emoji}!`);
      setPhase('fighting');
      playStartGame();
      window.setTimeout(() => playPetRoar(petState.speciesId), 180);
    },
    [opponent, playerStats.hp, playerSpecies.emoji, petState.speciesId]
  );

  // Sync initial opponent if opened directly from a Friend's Profile or Invite
  useEffect(() => {
    if (initialOpponent) {
      resetBattle(initialOpponent);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (pendingEnemyTimerRef.current) window.clearTimeout(pendingEnemyTimerRef.current);
    };
  }, []);

  const finishBattle = useCallback(
    (result: 'player' | 'enemy') => {
      setWinner(result);
      setTurn('player');
      setPhase('ended');
      cheerRef.current = result === 'player' ? { left: 3.5, right: 0 } : { left: 0, right: 3.5 };
      if (result === 'player') {
        playBossVictory();
        const coinReward = opponent.isFriend ? 45 : opponent.difficulty === 'boss' ? 60 : opponent.difficulty === 'pro' ? 32 : 18;
        const xpReward = opponent.isFriend ? 55 : opponent.difficulty === 'boss' ? 75 : opponent.difficulty === 'pro' ? 42 : 25;
        setRewardInfo({ coins: coinReward, xp: xpReward });
        setBanner(`VICTORY! +${coinReward} coins & +${xpReward} XP!`);
        if (uid) {
          const nextPet = {
            ...petState,
            petXp: petState.petXp + 20,
            happiness: Math.min(100, petState.happiness + 10),
            wins: petState.wins + 1,
            battleStreak: petState.battleStreak + 1,
            lastInteractedAt: Date.now(),
          };
          setPetState(nextPet);
          savePetState(uid, nextPet);
        }
        awardXpAndCoins(xpReward, coinReward).catch(() => {});
      } else {
        playGameOver();
        setRewardInfo({ coins: 5, xp: 10 });
        setBanner(`Defeated! +10 XP for training.`);
        if (uid) {
          const nextPet = {
            ...petState,
            petXp: petState.petXp + 6,
            losses: petState.losses + 1,
            battleStreak: 0,
            lastInteractedAt: Date.now(),
          };
          setPetState(nextPet);
          savePetState(uid, nextPet);
        }
        awardXpAndCoins(10, 5).catch(() => {});
      }
    },
    [opponent, uid, petState, awardXpAndCoins]
  );

  const playMoveSfx = (style: PetMoveAnimStyle) => {
    if (style === 'beam') playLaser();
    else if (style === 'shield' || style === 'heal') playShield();
    else if (style === 'storm') playBoost();
    else playBossHit(style === 'slam');
  };

  const executeEnemyTurn = useCallback(() => {
    const c = combatRef.current;
    if (c.oHp <= 0 || c.pHp <= 0) return;

    // Pick a smart move from opponent's moveset
    const moves = oppSpecies.moves;
    const ready = moves.filter((m) => (c.enemyCd[m.id] ?? 0) <= 0 && c.oEnergy >= m.energyCost);
    let chosen = ready[0] ?? moves[0];
    if (ready.length > 1) {
      const wantHeal = c.oHp < oppStats.hp * 0.45 && ready.find((m) => m.kind === 'heal' || m.kind === 'shield');
      const ult = ready.find((m) => m.kind === 'ultimate');
      if (ult && Math.random() < 0.75) chosen = ult;
      else if (wantHeal && Math.random() < 0.65) chosen = wantHeal;
      else chosen = ready[Math.floor(Math.random() * ready.length)];
    }

    // Tick enemy cooldowns
    const nextCd: Record<string, number> = {};
    for (const k of Object.keys(c.enemyCd)) {
      if (c.enemyCd[k] > 1) nextCd[k] = c.enemyCd[k] - 1;
    }
    if (chosen.cooldown > 0) nextCd[chosen.id] = chosen.cooldown;
    c.enemyCd = nextCd;

    c.oEnergy = Math.max(0, Math.min(100, c.oEnergy - chosen.energyCost + (chosen.energyGain ?? 10)));
    setOEnergy(c.oEnergy);
    setBanner(`${opponent.petNickname} uses ${chosen.emoji} ${chosen.name}!`);
    playMoveSfx(chosen.animStyle);

    animQueueRef.current = {
      attacker: 'right',
      style: chosen.animStyle,
      color: hexToNum(chosen.color, 0xf97316),
      timer: 0,
      duration: 0.72,
      impacted: false,
      onImpact: () => {
        if (chosen.kind === 'shield') {
          c.oShield = Math.min(80, c.oShield + chosen.power);
          setOShield(c.oShield);
          spawnFloat('right', `SHIELD +${chosen.power}`, '#38bdf8');
          cheerRef.current.right = 1.2;
        } else if (chosen.kind === 'heal') {
          const healed = Math.min(oppStats.hp - c.oHp, chosen.power);
          c.oHp = Math.min(oppStats.hp, c.oHp + chosen.power);
          setOHp(c.oHp);
          spawnFloat('right', `+${healed} HP`, '#4ade80');
          cheerRef.current.right = 1.2;
        } else {
          const crit = Math.random() < 0.16;
          const raw = chosen.power * (oppStats.atk / Math.max(18, playerStats.def + 12)) * (crit ? 1.4 : 1) * (0.92 + Math.random() * 0.16);
          const dmg = Math.max(6, Math.round(raw));
          const blocked = Math.min(c.pShield, dmg);
          const dealt = dmg - blocked;
          c.pShield -= blocked;
          c.pHp = Math.max(0, c.pHp - dealt);
          setPShield(c.pShield);
          setPHp(c.pHp);
          shakeRef.current = crit ? 0.65 : 0.35;
          spawnFloat('left', crit ? `-${dealt} CRIT!` : blocked > 0 ? `-${dealt} (${blocked} blk)` : `-${dealt}`, crit ? '#fde047' : '#fb7185');
          cheerRef.current.right = 1.2;
        }
      },
      onComplete: () => {
        if (c.pHp <= 0) {
          finishBattle('enemy');
        } else {
          c.turnNum += 1;
          setTurnNum(c.turnNum);
          setCooldowns((prev) => {
            const next: Record<string, number> = {};
            for (const [k, v] of Object.entries(prev)) {
              if (v > 1) next[k] = v - 1;
            }
            return next;
          });
          setTurn('player');
          setBanner('Your turn — pick a move!');
        }
      },
    };
  }, [oppSpecies, oppStats, opponent.petNickname, playerStats.def, spawnFloat, finishBattle]);

  const handlePlayerMove = useCallback(
    (move: PetMove) => {
      if (phase !== 'fighting' || turn !== 'player') return;
      if ((cooldowns[move.id] ?? 0) > 0) return;
      const c = combatRef.current;
      if (c.pEnergy < move.energyCost) {
        setBanner(`Need ${move.energyCost} Energy! Use ${playerSpecies.moves[0].name} to charge.`);
        playTap();
        return;
      }

      setTurn('animating');
      c.pEnergy = Math.max(0, Math.min(100, c.pEnergy - move.energyCost + (move.energyGain ?? 10)));
      setPEnergy(c.pEnergy);
      if (move.cooldown > 0) {
        setCooldowns((prev) => ({ ...prev, [move.id]: move.cooldown }));
      }
      setBanner(`${petState.nickname} uses ${move.emoji} ${move.name}!`);
      playMoveSfx(move.animStyle);

      animQueueRef.current = {
        attacker: 'left',
        style: move.animStyle,
        color: hexToNum(move.color, 0x22d3ee),
        timer: 0,
        duration: 0.72,
        impacted: false,
        onImpact: () => {
          if (move.kind === 'shield') {
            c.pShield = Math.min(90, c.pShield + move.power);
            setPShield(c.pShield);
            spawnFloat('left', `SHIELD +${move.power}`, '#38bdf8');
            cheerRef.current.left = 1.2;
          } else if (move.kind === 'heal') {
            const healed = Math.min(playerStats.hp - c.pHp, move.power);
            c.pHp = Math.min(playerStats.hp, c.pHp + move.power);
            setPHp(c.pHp);
            spawnFloat('left', `+${healed} HP`, '#4ade80');
            cheerRef.current.left = 1.2;
          } else {
            const crit = Math.random() < (move.kind === 'ultimate' ? 0.25 : 0.18);
            const raw = move.power * (playerStats.atk / Math.max(18, oppStats.def + 12)) * (crit ? 1.45 : 1) * (0.92 + Math.random() * 0.16);
            const dmg = Math.max(8, Math.round(raw));
            const blocked = Math.min(c.oShield, dmg);
            const dealt = dmg - blocked;
            c.oShield -= blocked;
            c.oHp = Math.max(0, c.oHp - dealt);
            setOShield(c.oShield);
            setOHp(c.oHp);
            shakeRef.current = crit ? 0.72 : 0.4;
            spawnFloat('right', crit ? `-${dealt} CRIT!` : blocked > 0 ? `-${dealt} (${blocked} blk)` : `-${dealt}`, crit ? '#fde047' : '#22d3ee');
            cheerRef.current.left = 1.3;
          }
        },
        onComplete: () => {
          if (c.oHp <= 0) {
            finishBattle('player');
          } else {
            setTurn('enemy');
            pendingEnemyTimerRef.current = window.setTimeout(() => {
              executeEnemyTurn();
            }, 420);
          }
        },
      };
    },
    [phase, turn, cooldowns, playerSpecies.moves, petState.nickname, playerStats, oppStats.def, spawnFloat, finishBattle, executeEnemyTurn]
  );

  // Keyboard shortcuts 1–6 for moves, Esc to exit
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (phase !== 'fighting' || turn !== 'player') return;
      const idx = ['1', '2', '3', '4', '5', '6'].indexOf(e.key);
      if (idx >= 0 && playerSpecies.moves[idx]) {
        handlePlayerMove(playerSpecies.moves[idx]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, turn, playerSpecies.moves, handlePlayerMove, onClose]);

  // ─── Single WebGL 3D Battle Colosseum (Pets + Trainers + Pooled VFX) ──────
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const width = mount.clientWidth || 800;
    const height = mount.clientHeight || 480;
    const isSoftwareGl = probeSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && !liteMode,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }
    renderer.setPixelRatio(isSoftwareGl || liteMode ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, true);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050914);
    scene.fog = new THREE.FogExp2(0x050914, 0.028);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.2, 120);
    camera.position.set(0, 6.2, 15.6);
    camera.lookAt(0, 1.5, 0);

    // Lightweight Arena Studio Lighting (0 PMREM stall!)
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x0f172a, 1.75);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffffff, 2.3);
    key.position.set(6, 14, 10);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x93c5fd, 0.9);
    fill.position.set(-6, 8, -4);
    scene.add(fill);

    const pCols = getEffectivePetColors(petState.speciesId, petState);
    const oCols = getEffectivePetColors(opponent.speciesId);

    const leftRim = new THREE.PointLight(hexToNum(pCols.neon, 0x22d3ee), 18, 22);
    leftRim.position.set(-7.5, 4.5, -2.5);
    scene.add(leftRim);

    const rightRim = new THREE.PointLight(hexToNum(oCols.neon, 0xf97316), 18, 22);
    rightRim.position.set(7.5, 4.5, -2.5);
    scene.add(rightRim);

    // Colosseum Floor
    const floorTex = createGridTexture('#0f172a', '#22d3ee', 256, 8);
    floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(4, 4);
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(13.5, 40),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.42, metalness: 0.45 })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    // Glowing arena rings
    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(11.6, 0.14, 8, 64),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee })
    );
    outerRing.rotation.x = Math.PI / 2;
    outerRing.position.y = 0.08;
    scene.add(outerRing);

    const midRing = new THREE.Mesh(
      new THREE.TorusGeometry(4.2, 0.06, 6, 48),
      new THREE.MeshBasicMaterial({ color: 0x818cf8, transparent: true, opacity: 0.65 })
    );
    midRing.rotation.x = Math.PI / 2;
    midRing.position.y = 0.06;
    scene.add(midRing);

    // Surrounding Arena Pillars (low draw cost)
    const pillarGeo = new THREE.BoxGeometry(0.9, 6.2, 0.9);
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.72 });
    const capGeo = new THREE.BoxGeometry(1.1, 0.25, 1.1);
    const capMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const pillarCount = liteMode ? 4 : 8;
    for (let i = 0; i < pillarCount; i++) {
      const a = (i / pillarCount) * Math.PI * 2 + 0.38;
      const px = Math.cos(a) * 12.2;
      const pz = Math.sin(a) * 12.2;
      const p = new THREE.Mesh(pillarGeo, pillarMat);
      p.position.set(px, 3.1, pz);
      p.rotation.y = -a;
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.set(px, 6.3, pz);
      cap.rotation.y = -a;
      scene.add(p, cap);
    }

    // ─── Left Side: Player Pet + Player 3D Trainer Avatar ───
    const leftBaseX = -4.6;
    const leftPet = buildPetModel({
      speciesId: petState.speciesId,
      accessoryId: petState.equippedAccessory,
      stage: playerStage,
      customPrimary: petState.customPrimary,
      customAccent: petState.customAccent,
      customNeon: petState.customNeon,
      finish: petState.finish,
      aura: petState.aura,
    });
    leftPet.root.position.set(leftBaseX, 0, 0.4);
    leftPet.root.rotation.y = Math.PI / 2;
    scene.add(leftPet.root);

    const leftTrainer = buildTrainerAvatar3D({
      morkId: profile?.equippedMork || 'neko',
      avatarColor: petState.avatarColor,
      avatarAccessory: petState.avatarAccessory as AvatarAccessoryId,
      avatarMood: petState.avatarMood as AvatarMoodId,
    });
    leftTrainer.root.position.set(leftBaseX - 3.3, 0, -2.0);
    leftTrainer.root.rotation.y = Math.PI / 2.6;
    scene.add(leftTrainer.root);

    // ─── Right Side: Opponent Pet + Opponent 3D Trainer Avatar ───
    const rightBaseX = 4.6;
    const rightPet = buildPetModel({
      speciesId: opponent.speciesId,
      accessoryId: opponent.accessoryId,
      stage: opponent.stage,
      finish: opponent.finish ?? 'default',
      aura: opponent.aura ?? 'none',
    });
    rightPet.root.position.set(rightBaseX, 0, 0.4);
    rightPet.root.rotation.y = -Math.PI / 2;
    scene.add(rightPet.root);

    const rightTrainer = buildTrainerAvatar3D({
      morkId: opponent.morkId,
      avatarMood: 'fierce',
    });
    rightTrainer.root.position.set(rightBaseX + 3.3, 0, -2.0);
    rightTrainer.root.rotation.y = -Math.PI / 2.6;
    scene.add(rightTrainer.root);

    // ─── Pooled VFX Meshes (zero GC stutter) ───
    const beamMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.9 });
    const beamMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.42, 8.8, 10), beamMat);
    beamMesh.rotation.z = Math.PI / 2;
    beamMesh.position.set(0, 1.85, 0.4);
    beamMesh.visible = false;
    scene.add(beamMesh);

    const ringMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0 });
    const shockRing = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.14, 8, 28), ringMat);
    shockRing.rotation.x = Math.PI / 2;
    shockRing.visible = false;
    scene.add(shockRing);

    const bolts: THREE.Mesh[] = [];
    const boltMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.28, 11, 6), boltMat);
      b.visible = false;
      scene.add(b);
      bolts.push(b);
    }

    const sparkGeo = new THREE.OctahedronGeometry(0.2, 0);
    const sparkCount = liteMode ? 14 : 28;
    const sparks: SparkItem[] = [];
    for (let i = 0; i < sparkCount; i++) {
      const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
      m.visible = false;
      scene.add(m);
      sparks.push({ mesh: m, vel: new THREE.Vector3(), life: 0, maxLife: 0.5 });
    }

    const spawnSparks = (x: number, y: number, z: number, color: number) => {
      sparks.forEach((sp, i) => {
        const ang = (i / sparks.length) * Math.PI * 2 + Math.random() * 0.4;
        const speed = 4 + Math.random() * 6;
        sp.mesh.position.set(x, y, z);
        sp.vel.set(Math.cos(ang) * speed, 2 + Math.random() * 5, Math.sin(ang) * speed);
        (sp.mesh.material as THREE.MeshBasicMaterial).color.setHex(color);
        sp.life = sp.maxLife = 0.45 + Math.random() * 0.25;
        sp.mesh.visible = true;
      });
    };

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const onResize = () => {
      if (!mount || disposed) return;
      const w = mount.clientWidth || 800;
      const h = mount.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, true);
    };
    window.addEventListener('resize', onResize);

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.getElapsedTime();

      // Subtle cinematic orbit camera + impact shake
      const baseCamX = Math.sin(t * 0.28) * 1.1;
      const baseCamY = 5.9 + Math.cos(t * 0.22) * 0.35;
      let shX = 0;
      let shY = 0;
      if (shakeRef.current > 0) {
        shakeRef.current = Math.max(0, shakeRef.current - dt * 2.2);
        shX = (Math.random() - 0.5) * shakeRef.current;
        shY = (Math.random() - 0.5) * shakeRef.current;
      }
      camera.position.set(baseCamX + shX, baseCamY + shY, 15.6);
      camera.lookAt(0, 1.5, 0);

      // Default fighter positions
      let lX = leftBaseX;
      let lY = Math.sin(t * 2.4) * 0.06;
      let rX = rightBaseX;
      let rY = Math.sin(t * 2.4 + 1.4) * 0.06;

      // Active Attack / Move Choreography
      const anim = animQueueRef.current;
      beamMesh.visible = false;
      shockRing.visible = false;
      bolts.forEach((b) => {
        b.visible = false;
      });

      if (anim) {
        anim.timer += dt;
        const p = Math.min(1, anim.timer / anim.duration);
        const dir = anim.attacker === 'left' ? 1 : -1;
        const targetX = anim.attacker === 'left' ? rightBaseX : leftBaseX;
        const selfX = anim.attacker === 'left' ? leftBaseX : rightBaseX;

        if (!anim.impacted && p >= 0.48) {
          anim.impacted = true;
          anim.onImpact();
          if (anim.style === 'shield' || anim.style === 'heal') {
            spawnSparks(selfX, 1.5, 0.4, anim.color);
          } else {
            spawnSparks(targetX, 1.7, 0.4, anim.color);
          }
        }

        if (anim.style === 'lunge') {
          const arc = Math.sin(p * Math.PI);
          if (anim.attacker === 'left') {
            lX = leftBaseX + arc * 6.8;
            lY = arc * 1.1;
            if (p > 0.48) rX = rightBaseX + Math.sin((p - 0.48) * Math.PI * 2) * 0.7;
          } else {
            rX = rightBaseX - arc * 6.8;
            rY = arc * 1.1;
            if (p > 0.48) lX = leftBaseX - Math.sin((p - 0.48) * Math.PI * 2) * 0.7;
          }
        } else if (anim.style === 'beam') {
          if (p > 0.16 && p < 0.85) {
            beamMat.color.setHex(anim.color);
            beamMesh.visible = true;
            beamMesh.scale.set(1, 0.7 + Math.sin(t * 40) * 0.35, 0.7 + Math.sin(t * 40) * 0.35);
            beamMesh.position.x = dir * 0.1;
          }
          if (p > 0.45) {
            shockRing.visible = true;
            shockRing.position.set(targetX, 1.6, 0.4);
            shockRing.rotation.set(0, Math.PI / 2, 0);
            shockRing.scale.setScalar(0.8 + (p - 0.45) * 4.5);
            ringMat.color.setHex(anim.color);
            ringMat.opacity = Math.max(0, 1 - (p - 0.45) * 1.9);
          }
        } else if (anim.style === 'slam') {
          const leap = Math.sin(p * Math.PI);
          if (anim.attacker === 'left') {
            lX = leftBaseX + leap * 5.8;
            lY = leap * 4.2;
          } else {
            rX = rightBaseX - leap * 5.8;
            rY = leap * 4.2;
          }
          if (p > 0.46) {
            shockRing.visible = true;
            shockRing.position.set(targetX, 0.18, 0.4);
            shockRing.rotation.set(Math.PI / 2, 0, 0);
            shockRing.scale.setScalar(0.9 + (p - 0.46) * 6.5);
            ringMat.color.setHex(anim.color);
            ringMat.opacity = Math.max(0, 1 - (p - 0.46) * 1.85);
          }
        } else if (anim.style === 'storm') {
          if (p > 0.2 && p < 0.85) {
            boltMat.color.setHex(anim.color);
            bolts.forEach((b, i) => {
              b.visible = true;
              b.position.set(
                targetX + Math.sin(i * 1.8 + t * 14) * 1.6,
                5.5,
                0.4 + Math.cos(i * 2.1) * 1.2
              );
              b.scale.x = b.scale.z = 0.6 + Math.sin(t * 35 + i) * 0.45;
            });
          }
        } else if (anim.style === 'shield' || anim.style === 'heal') {
          shockRing.visible = true;
          shockRing.position.set(selfX, anim.style === 'heal' ? 0.3 + p * 3.0 : 1.5, 0.4);
          shockRing.rotation.set(Math.PI / 2, 0, 0);
          shockRing.scale.setScalar(1.4 + Math.sin(p * Math.PI) * 1.8);
          ringMat.color.setHex(anim.color);
          ringMat.opacity = Math.max(0, Math.sin(p * Math.PI) * 0.9);
        }

        if (p >= 1) {
          const done = anim.onComplete;
          animQueueRef.current = null;
          done();
        }
      }

      // Apply K.O. tilt if defeated
      const win = winnerRef.current;
      leftPet.root.position.set(lX, lY, 0.4);
      leftPet.root.rotation.z = THREE.MathUtils.damp(leftPet.root.rotation.z, win === 'enemy' ? 1.1 : 0, 6, dt);
      rightPet.root.position.set(rX, rY, 0.4);
      rightPet.root.rotation.z = THREE.MathUtils.damp(rightPet.root.rotation.z, win === 'player' ? -1.1 : 0, 6, dt);

      animateBuiltPet(leftPet, t, shieldVisRef.current.left);
      animateBuiltPet(rightPet, t + 1.2, shieldVisRef.current.right);

      cheerRef.current.left = Math.max(0, cheerRef.current.left - dt);
      cheerRef.current.right = Math.max(0, cheerRef.current.right - dt);
      animateBuiltTrainer(leftTrainer, t, cheerRef.current.left);
      animateBuiltTrainer(rightTrainer, t + 0.8, cheerRef.current.right);

      // Update pooled sparks
      for (const sp of sparks) {
        if (sp.life <= 0) continue;
        sp.life -= dt;
        if (sp.life <= 0) {
          sp.mesh.visible = false;
          continue;
        }
        sp.vel.y -= 14 * dt;
        sp.mesh.position.addScaledVector(sp.vel, dt);
        sp.mesh.rotation.x += dt * 7;
        sp.mesh.rotation.y += dt * 9;
        sp.mesh.scale.setScalar(Math.max(0.05, sp.life / sp.maxLife));
      }

      if (!document.hidden) {
        renderer.render(scene, camera);
      }
      scheduleSoftwareSafeFrame(
        renderer,
        isSoftwareGl,
        tick,
        (id) => {
          frameId = id;
        },
        () => disposed
      );
    };
    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      floorTex.dispose();
      scene.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        if (m.material) {
          const arr = Array.isArray(m.material) ? m.material : [m.material];
          arr.forEach((mat) => mat.dispose());
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, [petState, playerStage, opponent, profile?.equippedMork, liteMode]);

  const friendCandidates = useMemo(
    () =>
      members
        .filter((m) => m.uid !== uid)
        .sort((a, b) => Number(isMemberOnline(b)) - Number(isMemberOnline(a))),
    [members, uid]
  );

  const playerTrainerDef = getMorkBuddy(profile?.equippedMork || 'neko');
  const oppTrainerDef = getMorkBuddy(opponent.morkId);

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950 text-white flex flex-col overflow-hidden">
      {/* Top Bar */}
      <div className="relative z-20 flex items-center justify-between gap-2 px-3 sm:px-5 py-2.5 bg-slate-950/85 border-b border-cyan-500/25">
        <div className="flex items-center gap-2 min-w-0">
          <span className="h-8 w-8 rounded-xl bg-gradient-to-br from-rose-500 to-amber-500 flex items-center justify-center shrink-0">
            <Swords className="h-4 w-4 text-white" />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-base font-black truncate">
              3D Pet Fight Arena
            </h2>
            <p className="text-[10px] text-cyan-300 font-semibold truncate">
              {petState.wins}W · {petState.losses}L · Streak {petState.battleStreak}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setLiteMode((v) => !v)}
            className={`px-2.5 py-1.5 rounded-xl text-[10px] font-extrabold border transition ${
              liteMode
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                : 'bg-slate-900 border-slate-700 text-slate-300'
            }`}
          >
            {liteMode ? 'Lite' : 'HD'}
          </button>
          <button
            type="button"
            onClick={() => {
              const next = !muted;
              setMuted(next);
              setSoundEnabled(!next);
            }}
            aria-label={muted ? 'Unmute' : 'Mute'}
            className="h-8 w-8 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center hover:bg-slate-800"
          >
            {muted ? <VolumeX className="h-4 w-4 text-rose-300" /> : <Volume2 className="h-4 w-4 text-cyan-300" />}
          </button>
          {phase !== 'lobby' && (
            <button
              type="button"
              onClick={() => {
                if (pendingEnemyTimerRef.current) window.clearTimeout(pendingEnemyTimerRef.current);
                setPhase('lobby');
              }}
              className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-[10px] font-extrabold hover:bg-slate-800"
            >
              Switch
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Exit 3D Pet Fight"
            className="h-8 w-8 rounded-xl bg-rose-600/80 hover:bg-rose-500 flex items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Live 3D Colosseum Viewport */}
      <div className="relative flex-1 min-h-[260px]">
        <div ref={mountRef} className="absolute inset-0" />

        {/* Battle HUD Bars */}
        {phase !== 'lobby' && (
          <div className="pointer-events-none absolute top-3 inset-x-3 sm:inset-x-6 z-10 flex items-start justify-between gap-3">
            {/* Player Card */}
            <div className="w-[44%] max-w-[300px] rounded-2xl bg-slate-950/75 border border-cyan-400/40 p-2.5 space-y-1">
              <div className="flex items-center justify-between gap-1 text-[11px] font-extrabold">
                <span className="truncate">
                  {playerSpecies.emoji} {petState.nickname}
                </span>
                <span className="text-cyan-300 tabular-nums shrink-0">
                  {pHp}/{playerStats.hp}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-300"
                  style={{ width: `${Math.max(0, (pHp / playerStats.hp) * 100)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[9.5px] font-bold">
                <span className="text-amber-300 inline-flex items-center gap-0.5">
                  <Zap className="h-2.5 w-2.5" /> {pEnergy}%
                </span>
                {pShield > 0 && (
                  <span className="text-sky-300 inline-flex items-center gap-0.5">
                    <Shield className="h-2.5 w-2.5" /> {pShield}
                  </span>
                )}
                <span className="text-slate-400 truncate max-w-[90px]">
                  {playerTrainerDef.emoji} {profile?.displayName?.split(' ')[0] || 'You'}
                </span>
              </div>
            </div>

            {/* Center Turn Pill */}
            <div className="hidden sm:flex flex-col items-center">
              <span className="px-2.5 py-1 rounded-xl bg-slate-950/80 border border-white/15 text-[10px] font-black tracking-wider uppercase text-amber-300">
                Turn {turnNum}
              </span>
            </div>

            {/* Opponent Card */}
            <div className="w-[44%] max-w-[300px] rounded-2xl bg-slate-950/75 border border-rose-400/40 p-2.5 space-y-1">
              <div className="flex items-center justify-between gap-1 text-[11px] font-extrabold">
                <span className="text-rose-300 tabular-nums shrink-0">
                  {oHp}/{oppStats.hp}
                </span>
                <span className="truncate">
                  {opponent.petNickname} {oppSpecies.emoji}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-l from-rose-500 to-orange-400 transition-all duration-300 ml-auto"
                  style={{ width: `${Math.max(0, (oHp / oppStats.hp) * 100)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[9.5px] font-bold">
                <span className="text-slate-400 truncate max-w-[90px]">
                  {opponent.name} {oppTrainerDef.emoji}
                </span>
                {oShield > 0 && (
                  <span className="text-sky-300 inline-flex items-center gap-0.5">
                    <Shield className="h-2.5 w-2.5" /> {oShield}
                  </span>
                )}
                <span className="text-amber-300 inline-flex items-center gap-0.5">
                  {oEnergy}% <Zap className="h-2.5 w-2.5" />
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Floating Damage Popups */}
        {floats.map((f) => (
          <div
            key={f.id}
            style={{ color: f.color }}
            className={`pointer-events-none absolute top-[34%] z-20 text-lg sm:text-2xl font-black drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] animate-bounce ${
              f.side === 'left' ? 'left-[18%]' : 'right-[18%]'
            }`}
          >
            {f.text}
          </div>
        ))}

        {/* Action Banner */}
        {phase === 'fighting' && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-10 px-3.5 py-1 rounded-xl bg-slate-950/85 border border-white/15 text-[11px] sm:text-xs font-extrabold text-cyan-200 whitespace-nowrap max-w-[92vw] truncate">
            {banner}
          </div>
        )}

        {/* Lobby Overlay (Pick Opponent: Friend / AI / Any of 18 Pets) */}
        {phase === 'lobby' && (
          <div className="absolute inset-0 z-20 bg-slate-950/65 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
            <div className="w-full max-w-2xl rounded-3xl bg-slate-900/95 border border-cyan-500/35 shadow-2xl overflow-hidden flex flex-col max-h-full">
              <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-black text-white">
                    Choose Your Challenger
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Your {playerSpecies.emoji} {petState.nickname} + {playerTrainerDef.emoji} {playerTrainerDef.name} ready!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const rand = PET_SPECIES[Math.floor(Math.random() * PET_SPECIES.length)];
                    resetBattle(makeAiOpponent(rand.id, aiDifficulty));
                  }}
                  className="px-3 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 shrink-0 hover:opacity-95"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Quick Fight
                </button>
              </div>

              {/* Lobby Tabs */}
              <div className="grid grid-cols-3 border-b border-slate-800 text-xs font-extrabold">
                <button
                  type="button"
                  onClick={() => setLobbyTab('friends')}
                  className={`py-2.5 inline-flex items-center justify-center gap-1.5 transition ${
                    lobbyTab === 'friends' ? 'bg-cyan-500/15 text-cyan-300 border-b-2 border-cyan-400' : 'text-slate-400'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" /> Anyone ({friendCandidates.length})
                </button>
                <button
                  type="button"
                  onClick={() => setLobbyTab('ai')}
                  className={`py-2.5 inline-flex items-center justify-center gap-1.5 transition ${
                    lobbyTab === 'ai' ? 'bg-cyan-500/15 text-cyan-300 border-b-2 border-cyan-400' : 'text-slate-400'
                  }`}
                >
                  <Bot className="h-3.5 w-3.5" /> AI Tiers
                </button>
                <button
                  type="button"
                  onClick={() => setLobbyTab('beasts')}
                  className={`py-2.5 inline-flex items-center justify-center gap-1.5 transition ${
                    lobbyTab === 'beasts' ? 'bg-cyan-500/15 text-cyan-300 border-b-2 border-cyan-400' : 'text-slate-400'
                  }`}
                >
                  <Swords className="h-3.5 w-3.5" /> All {PET_SPECIES.length} Pets
                </button>
              </div>

              <div className="p-3.5 overflow-y-auto space-y-2 max-h-[52vh]">
                {lobbyTab === 'friends' && (
                  <>
                    {friendCandidates.length === 0 ? (
                      <div className="text-center py-6 space-y-2">
                        <p className="text-xs text-slate-400">No classmates online right now — battle any AI Apex Beast!</p>
                        <button
                          type="button"
                          onClick={() => setLobbyTab('beasts')}
                          className="px-3.5 py-2 rounded-xl bg-cyan-500 text-slate-950 text-xs font-extrabold"
                        >
                          Pick from {PET_SPECIES.length} Pets
                        </button>
                      </div>
                    ) : (
                      friendCandidates.map((m) => {
                        const opp = memberToOpponent(m);
                        const sp = getPetSpecies(opp.speciesId);
                        const tr = getMorkBuddy(opp.morkId);
                        const online = isMemberOnline(m);
                        return (
                          <div
                            key={m.uid}
                            className="rounded-2xl bg-slate-950/75 border border-slate-800 p-2.5 flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className={`h-10 w-10 rounded-xl bg-gradient-to-br ${sp.gradient} flex items-center justify-center text-xl shrink-0`}>
                                {sp.emoji}
                              </span>
                              <div className="min-w-0">
                                <p className="text-xs font-extrabold truncate flex items-center gap-1.5">
                                  {m.displayName}
                                  {online && <span className="h-2 w-2 rounded-full bg-emerald-400 inline-block" />}
                                </p>
                                <p className="text-[10px] text-slate-400 truncate">
                                  {opp.petNickname} (Lv.{opp.stage}) · Avatar {tr.emoji}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  openInviteModal({
                                    presetGameId: 'petfight',
                                    presetGameTitle: '3D Pet Fight Arena',
                                    presetTargetUid: m.uid,
                                    presetTargetName: m.displayName,
                                  })
                                }
                                title="Send live game invite"
                                className="h-8 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-cyan-300 inline-flex items-center gap-1"
                              >
                                <Send className="h-3 w-3" /> Invite
                              </button>
                              <button
                                type="button"
                                onClick={() => resetBattle(opp)}
                                className="h-8 px-3 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-[10.5px] font-black inline-flex items-center gap-1"
                              >
                                <Swords className="h-3 w-3" /> Fight
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </>
                )}

                {lobbyTab === 'ai' && (
                  <div className="grid sm:grid-cols-3 gap-2.5">
                    {(
                      [
                        { id: 'rookie', title: 'Rookie Bot', sub: 'Relaxed match · +18 coins', col: 'from-emerald-600 to-teal-700' },
                        { id: 'pro', title: 'Arena Rival', sub: 'Balanced duel · +32 coins', col: 'from-blue-600 to-indigo-700' },
                        { id: 'boss', title: 'Apex Champion', sub: 'Stage 4 Boss · +60 coins', col: 'from-rose-600 to-amber-600' },
                      ] as const
                    ).map((tier) => (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => {
                          setAiDifficulty(tier.id);
                          const rand = PET_SPECIES[Math.floor(Math.random() * PET_SPECIES.length)];
                          resetBattle(makeAiOpponent(rand.id, tier.id));
                        }}
                        className={`rounded-2xl p-4 bg-gradient-to-br ${tier.col} text-left shadow-lg hover:scale-[1.02] transition-transform`}
                      >
                        <p className="text-sm font-black">{tier.title}</p>
                        <p className="mt-1 text-[11px] text-white/85">{tier.sub}</p>
                        <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-extrabold bg-black/25 px-2.5 py-1 rounded-lg">
                          <Swords className="h-3 w-3" /> Enter Arena
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {lobbyTab === 'beasts' && (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-1.5 text-[10.5px] font-bold">
                      <span className="text-slate-400">Difficulty:</span>
                      {(['rookie', 'pro', 'boss'] as const).map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setAiDifficulty(d)}
                          className={`px-2.5 py-1 rounded-lg uppercase ${
                            aiDifficulty === d ? 'bg-cyan-500 text-slate-950 font-black' : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                      {PET_SPECIES.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => resetBattle(makeAiOpponent(s.id, aiDifficulty))}
                          className="rounded-xl p-2 bg-slate-950/80 border border-slate-800 hover:border-cyan-400 text-center transition"
                        >
                          <span className="block text-2xl">{s.emoji}</span>
                          <span className="block mt-1 text-[9.5px] font-extrabold truncate">
                            {s.name.split(' ')[1] || s.name}
                          </span>
                          <span className="block text-[8.5px] text-slate-400">{s.element}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Victory / Defeat Overlay */}
        {phase === 'ended' && winner && (
          <div className="absolute inset-0 z-20 bg-slate-950/60 flex items-center justify-center p-4">
            <div className="w-full max-w-sm rounded-3xl bg-slate-900/95 border border-amber-400/50 p-5 text-center space-y-3 shadow-2xl">
              <div className={`mx-auto h-14 w-14 rounded-2xl flex items-center justify-center ${winner === 'player' ? 'bg-amber-500 text-slate-950' : 'bg-slate-700 text-rose-300'}`}>
                <Trophy className="h-8 w-8" />
              </div>
              <h3 className="font-display text-2xl font-black">
                {winner === 'player' ? 'VICTORY!' : 'DEFEATED'}
              </h3>
              <p className="text-xs text-slate-300">
                {playerSpecies.emoji} {petState.nickname} vs {oppSpecies.emoji} {opponent.petNickname}
              </p>
              {rewardInfo && (
                <div className="inline-flex items-center gap-3 rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2 text-xs font-extrabold">
                  <span className="text-amber-300">+{rewardInfo.coins} 🪙</span>
                  <span className="text-cyan-300">+{rewardInfo.xp} XP</span>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => resetBattle(opponent)}
                  className="min-h-[40px] rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Rematch
                </button>
                <button
                  type="button"
                  onClick={() => setPhase('lobby')}
                  className="min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-extrabold"
                >
                  New Challenger
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Move Dock (6 Species-Specific Moves) */}
      {phase === 'fighting' && (
        <div className="relative z-20 bg-slate-950/95 border-t border-cyan-500/25 px-3 py-2 sm:px-5 sm:py-2.5">
          <div className="max-w-4xl mx-auto grid grid-cols-2 sm:grid-cols-3 gap-1.5 sm:gap-2">
            {playerSpecies.moves.map((mv, idx) => {
              const cd = cooldowns[mv.id] ?? 0;
              const needEnergy = pEnergy < mv.energyCost;
              const disabled = turn !== 'player' || cd > 0 || needEnergy;
              return (
                <button
                  key={mv.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => handlePlayerMove(mv)}
                  style={{ borderColor: disabled ? undefined : `${mv.color}88` }}
                  className={`relative rounded-2xl p-2.5 text-left border transition-all ${
                    disabled
                      ? 'bg-slate-900/60 border-slate-800 opacity-50 cursor-not-allowed'
                      : 'bg-slate-900 hover:bg-slate-800 active:scale-95 shadow-lg'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-base leading-none">{mv.emoji}</span>
                    <span className="text-[9.5px] font-black text-slate-400">[{idx + 1}]</span>
                  </div>
                  <p className="mt-1 text-xs font-extrabold truncate text-white">{mv.name}</p>
                  <div className="mt-0.5 flex items-center justify-between text-[9.5px] font-bold">
                    <span className="text-cyan-300">
                      {mv.kind === 'shield' ? `🛡 ${mv.power}` : mv.kind === 'heal' ? `💚 +${mv.power}` : `⚔ ${mv.power}`}
                    </span>
                    <span className={mv.energyCost === 0 ? 'text-emerald-300' : 'text-amber-300'}>
                      {cd > 0 ? `CD ${cd}` : mv.energyCost === 0 ? `+${mv.energyGain ?? 20}⚡` : `${mv.energyCost}⚡`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
