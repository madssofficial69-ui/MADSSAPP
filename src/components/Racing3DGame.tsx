import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Bot,
  Camera,
  Compass,
  Copy,
  Flag,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  Zap,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useGameInvites } from '../contexts/GameInviteContext';
import { isNewYearDoubleXpWeek } from '../lib/rewards';
import { playCoin, playCorrect, playStartGame, playTap, playVictory } from '../lib/sounds';

interface Racing3DGameProps {
  initialRoomId?: string;
  initialMode?: 'bots' | 'friends';
  muted?: boolean;
  onExit?: () => void;
}

type GraphicsQuality = 'ultra' | 'high' | 'performance';
type CameraMode = 'chase' | 'hood' | 'far';

interface CarLivery {
  id: string;
  name: string;
  hex: number;
  css: string;
  accentHex: number;
}

const CAR_LIVERIES: CarLivery[] = [
  { id: 'crimson', name: 'Scuderia Red', hex: 0xef4444, css: '#ef4444', accentHex: 0xfacc15 },
  { id: 'cobalt', name: 'Hyper Blue', hex: 0x2563eb, css: '#2563eb', accentHex: 0x38bdf8 },
  { id: 'emerald', name: 'Aston Emerald', hex: 0x10b981, css: '#10b981', accentHex: 0xa7f3d0 },
  { id: 'solar', name: 'Solar Amber', hex: 0xf59e0b, css: '#f59e0b', accentHex: 0xffffff },
  { id: 'violet', name: 'Plasma Violet', hex: 0x8b5cf6, css: '#8b5cf6', accentHex: 0x22d3ee },
  { id: 'carbon', name: 'Stealth Carbon', hex: 0x1e293b, css: '#1e293b', accentHex: 0xf97316 },
];

const BOT_PROFILES = [
  { name: 'Aria-GT', color: 0x2563eb, accent: 0x38bdf8, css: '#2563eb', pace: 0.96 },
  { name: 'Vortex-X', color: 0x10b981, accent: 0xa7f3d0, css: '#10b981', pace: 0.93 },
  { name: 'Blaze-77', color: 0xf59e0b, accent: 0xffffff, css: '#f59e0b', pace: 0.9 },
  { name: 'Nova-RS', color: 0x8b5cf6, accent: 0x22d3ee, css: '#8b5cf6', pace: 0.87 },
  { name: 'Kaze-9', color: 0xec4899, accent: 0xfef08a, css: '#ec4899', pace: 0.84 },
  { name: 'Titan-V8', color: 0x0ea5e9, accent: 0xfde047, css: '#0ea5e9', pace: 0.81 },
  { name: 'Shadow-R', color: 0x334155, accent: 0xf97316, css: '#334155', pace: 0.78 },
];

const TRACK_SAMPLES = 240;
const TRACK_HALF_WIDTH = 12.0;
const BOOST_PAD_US = [0.22, 0.52, 0.78] as const;
const HIGHSCORE_STORAGE_KEY = 'madss_racing_highscore_v1';

// Closed Grand Prix Circuit parametric equation (Wide sweeping F1 circuit with zero self-intersections)
function evalTrackCenter(u: number, out: THREE.Vector3): THREE.Vector3 {
  const a = u * Math.PI * 2;
  const rx = 185 + 38 * Math.cos(2 * a) + 22 * Math.sin(3 * a);
  const rz = 135 - 26 * Math.cos(2 * a) + 18 * Math.cos(3 * a);
  const x = Math.cos(a) * rx;
  const z = Math.sin(a) * rz;
  const y = Math.sin(2 * a + 0.5) * 2.1 + Math.cos(a) * 1.3;
  return out.set(x, y, z);
}

const _tanA = new THREE.Vector3();
const _tanB = new THREE.Vector3();
function evalTrackTangent(u: number, out: THREE.Vector3): THREE.Vector3 {
  const eps = 0.0012;
  evalTrackCenter((u + eps) % 1, _tanA);
  evalTrackCenter((u - eps + 1) % 1, _tanB);
  return out.subVectors(_tanA, _tanB).normalize();
}

const isSoftwareGlProbe = (() => {
  let cached: boolean | null = null;
  return () => {
    if (cached !== null) return cached;
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      if (!gl) {
        cached = true;
        return true;
      }
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
      cached = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      cached = false;
    }
    return cached;
  };
})();

function makeHdrSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#070f26');
  grad.addColorStop(0.32, '#132752');
  grad.addColorStop(0.49, '#3b2b6b');
  grad.addColorStop(0.54, '#f97316');
  grad.addColorStop(0.58, '#fde047');
  grad.addColorStop(0.66, '#1e293b');
  grad.addColorStop(1.0, '#0a1612');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Golden sun disc & soft atmospheric corona for HDR specular highlights
  const sunGlow = ctx.createRadialGradient(690, 265, 6, 690, 265, 175);
  sunGlow.addColorStop(0, 'rgba(255, 252, 235, 1)');
  sunGlow.addColorStop(0.18, 'rgba(253, 224, 71, 0.85)');
  sunGlow.addColorStop(0.48, 'rgba(249, 115, 22, 0.35)');
  sunGlow.addColorStop(1, 'rgba(249, 115, 22, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(500, 80, 380, 380);

  // Horizon clouds
  ctx.fillStyle = 'rgba(255, 240, 220, 0.14)';
  for (let i = 0; i < 16; i++) {
    const cx = (i * 73) % 1024;
    const cy = 190 + (i % 4) * 18;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70 + (i % 3) * 28, 10 + (i % 2) * 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return tex;
}

function makeAsphaltTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#222731';
  ctx.fillRect(0, 0, 512, 512);

  // Aggregate UHD asphalt grain + subtle rubber tire grooves
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 26 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 7})`;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.fillStyle = 'rgba(12, 16, 22, 0.35)';
  ctx.fillRect(110, 0, 52, 512);
  ctx.fillRect(350, 0, 52, 512);

  // Crisp bright white racing edge lines
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(14, 0, 12, 512);
  ctx.fillRect(486, 0, 12, 512);
  // Dashed racing centerline
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(252, y, 8, 34);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 76);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function makeCurbTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 64, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 145);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function makeTerrainTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1b3a24';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2800; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const g = 52 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(22, ${g}, 32)`;
    ctx.fillRect(x, y, 3, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(42, 42);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function makeCheckeredTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const sz = 16;
  for (let y = 0; y < 64; y += sz) {
    for (let x = 0; x < 256; x += sz) {
      const dark = (x / sz + y / sz) % 2 === 0;
      ctx.fillStyle = dark ? '#0f172a' : '#f8fafc';
      ctx.fillRect(x, y, sz, sz);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGantryBannerTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, '#0284c7');
  grad.addColorStop(0.5, '#0f172a');
  grad.addColorStop(1, '#4f46e5');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 88);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MEHTAMEDIA GRAND PRIX', 256, 48);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeNameplateSprite(label: string, accentCss: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 64);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.strokeStyle = accentCss;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(8, 10, 240, 44, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label.slice(0, 14), 128, 32);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(4.6, 1.15, 1);
  sp.position.set(0, 2.35, 0);
  return sp;
}

interface CarRig {
  group: THREE.Group;
  wheels: THREE.Group[];
  frontLeftPivot: THREE.Group;
  frontRightPivot: THREE.Group;
  tailGlow: THREE.MeshStandardMaterial;
  nitroFlames: THREE.Mesh[];
}

function createRaceCarMesh(bodyHex: number, accentHex: number, nameplate?: { text: string; css: string }): CarRig {
  const group = new THREE.Group();

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: bodyHex,
    roughness: 0.14,
    metalness: 0.5,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.45,
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.42,
    metalness: 0.55,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.55,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x090d16,
    roughness: 0.05,
    metalness: 0.35,
    clearcoat: 1.0,
    envMapIntensity: 1.6,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85, metalness: 0.05 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.88 });
  const tailGlow = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 0.9,
  });
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const nitroMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.22, 4.45), carbonMat);
  chassis.position.set(0, 0.34, 0);
  chassis.castShadow = true;
  group.add(chassis);

  const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.08, 0.6), accentMat);
  splitter.position.set(0, 0.26, 2.15);
  group.add(splitter);

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.44, 4.1), paintMat);
  body.position.set(0, 0.62, -0.05);
  body.castShadow = true;
  group.add(body);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.26, 1.15), paintMat);
  nose.position.set(0, 0.52, 1.85);
  nose.rotation.x = 0.14;
  group.add(nose);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 3.85), accentMat);
  stripe.position.set(0, 0.85, 0.05);
  group.add(stripe);

  const podGeo = new THREE.BoxGeometry(0.24, 0.34, 2.3);
  const leftPod = new THREE.Mesh(podGeo, accentMat);
  leftPod.position.set(-0.98, 0.56, 0);
  const rightPod = new THREE.Mesh(podGeo, accentMat);
  rightPod.position.set(0.98, 0.56, 0);
  group.add(leftPod, rightPod);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.38, 1.85), glassMat);
  canopy.position.set(0, 0.96, -0.1);
  group.add(canopy);

  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.08, 0.48), paintMat);
  wing.position.set(0, 1.24, -1.96);
  const pylonGeo = new THREE.BoxGeometry(0.08, 0.44, 0.24);
  const pL = new THREE.Mesh(pylonGeo, carbonMat);
  pL.position.set(-0.55, 1.0, -1.92);
  const pR = new THREE.Mesh(pylonGeo, carbonMat);
  pR.position.set(0.55, 1.0, -1.92);
  const endPlateGeo = new THREE.BoxGeometry(0.06, 0.28, 0.55);
  const eL = new THREE.Mesh(endPlateGeo, accentMat);
  eL.position.set(-1.08, 1.22, -1.96);
  const eR = new THREE.Mesh(endPlateGeo, accentMat);
  eR.position.set(1.08, 1.22, -1.96);
  group.add(wing, pL, pR, eL, eR);

  const hlGeo = new THREE.BoxGeometry(0.36, 0.1, 0.08);
  const hlL = new THREE.Mesh(hlGeo, headMat);
  hlL.position.set(-0.66, 0.58, 2.08);
  const hlR = new THREE.Mesh(hlGeo, headMat);
  hlR.position.set(0.66, 0.58, 2.08);
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.11, 0.08), tailGlow);
  tailBar.position.set(0, 0.68, -2.12);
  group.add(hlL, hlR, tailBar);

  const flameGeo = new THREE.ConeGeometry(0.16, 0.85, 10);
  flameGeo.rotateX(-Math.PI / 2);
  const fL = new THREE.Mesh(flameGeo, nitroMat);
  fL.position.set(-0.36, 0.36, -2.46);
  fL.visible = false;
  const fR = new THREE.Mesh(flameGeo, nitroMat);
  fR.position.set(0.36, 0.36, -2.46);
  fR.visible = false;
  group.add(fL, fR);

  const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 18);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.3, 12);
  hubGeo.rotateZ(Math.PI / 2);

  const makeWheel = () => {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    const rim = new THREE.Mesh(hubGeo, rimMat);
    wg.add(tire, rim);
    return wg;
  };

  const frontLeftPivot = new THREE.Group();
  frontLeftPivot.position.set(-1.02, 0.38, 1.38);
  const wFL = makeWheel();
  frontLeftPivot.add(wFL);

  const frontRightPivot = new THREE.Group();
  frontRightPivot.position.set(1.02, 0.38, 1.38);
  const wFR = makeWheel();
  frontRightPivot.add(wFR);

  const wRL = makeWheel();
  wRL.position.set(-1.02, 0.38, -1.35);
  const wRR = makeWheel();
  wRR.position.set(1.02, 0.38, -1.35);

  group.add(frontLeftPivot, frontRightPivot, wRL, wRR);

  if (nameplate) {
    group.add(makeNameplateSprite(nameplate.text, nameplate.css));
  }

  return {
    group,
    wheels: [wFL, wFR, wRL, wRR],
    frontLeftPivot,
    frontRightPivot,
    tailGlow,
    nitroFlames: [fL, fR],
  };
}

interface LeaderboardRow {
  uid: string;
  name: string;
  css: string;
  lap: number;
  progress: number;
  isPlayer: boolean;
  finished: boolean;
  finishTimeMs: number;
}

interface RemotePlayerSnapshot {
  uid: string;
  name: string;
  carColor: string;
  ready: boolean;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  lap: number;
  progress: number;
  finishedAtMs: number;
  nitro: boolean;
}

interface MiniMapMarker {
  id: string;
  x: number;
  z: number;
  css: string;
  isPlayer: boolean;
}

export function Racing3DGame({
  initialRoomId,
  initialMode,
  muted: initialMuted = false,
  onExit,
}: Racing3DGameProps) {
  const { profile, awardXpAndCoins } = useAuth();
  const { openInviteModal } = useGameInvites();

  const [mode, setMode] = useState<'bots' | 'friends'>(
    initialRoomId || initialMode === 'friends' ? 'friends' : 'bots'
  );
  const [selectedLivery, setSelectedLivery] = useState<CarLivery>(CAR_LIVERIES[0]);
  const [quality, setQuality] = useState<GraphicsQuality>(() => (isSoftwareGlProbe() ? 'performance' : 'ultra'));
  const [cameraMode, setCameraMode] = useState<CameraMode>('chase');
  const [localMuted, setLocalMuted] = useState<boolean>(initialMuted);
  const [botCount, setBotCount] = useState<number>(5);
  const [botDifficulty, setBotDifficulty] = useState<'casual' | 'pro' | 'apex'>('pro');
  const [totalLaps, setTotalLaps] = useState<number>(3);
  const [fillBotsInMp, setFillBotsInMp] = useState<boolean>(true);

  const [roomCodeInput, setRoomCodeInput] = useState<string>(() => {
    if (initialRoomId) return initialRoomId.replace(/^race-/, '').toUpperCase();
    return Math.random().toString(36).slice(2, 7).toUpperCase();
  });
  const activeRoomId = useMemo(
    () => `race-${roomCodeInput.trim().replace(/[^a-zA-Z0-9_-]/g, '').toLowerCase() || 'gp01'}`,
    [roomCodeInput]
  );

  const [phase, setPhase] = useState<'setup' | 'countdown' | 'racing' | 'paused' | 'finished'>('setup');
  const [countdownText, setCountdownText] = useState<string>('3');
  const [wsConnected, setWsConnected] = useState(false);
  const [roomPlayers, setRoomPlayers] = useState<RemotePlayerSnapshot[]>([]);
  const [copiedRoom, setCopiedRoom] = useState(false);
  const [autoFallbackNotice, setAutoFallbackNotice] = useState<string | null>(null);
  const [boostToast, setBoostToast] = useState<string | null>(null);
  const [assistToast, setAssistToast] = useState<string | null>(null);

  // Auto-Turn steering assist & Auto-accelerate (Front button uses nitro)
  const [autoTurn, setAutoTurn] = useState<boolean>(true);
  const autoTurnRef = useRef(autoTurn);
  autoTurnRef.current = autoTurn;

  const [autoAccelerate, setAutoAccelerate] = useState<boolean>(true);
  const autoAccelRef = useRef(autoAccelerate);
  autoAccelRef.current = autoAccelerate;

  // Live HUD state (updated throttled at ~10Hz)
  const [hudSpeed, setHudSpeed] = useState(0);
  const [hudRpmPct, setHudRpmPct] = useState(12);
  const [hudLap, setHudLap] = useState(1);
  const [hudNitro, setHudNitro] = useState(100);
  const [hudPosition, setHudPosition] = useState(1);
  const [hudTotalRacers, setHudTotalRacers] = useState(6);
  const [hudElapsedMs, setHudElapsedMs] = useState(0);
  const [hudFps, setHudFps] = useState(60);
  const [hudScore, setHudScore] = useState(0);
  const [hudCombo, setHudCombo] = useState(1);
  const [highScore, setHighScore] = useState<number>(() => {
    try {
      return Number(window.localStorage.getItem(HIGHSCORE_STORAGE_KEY) || 0) || 0;
    } catch {
      return 0;
    }
  });
  const [miniMarkers, setMiniMarkers] = useState<MiniMapMarker[]>([]);
  const [standings, setStandings] = useState<LeaderboardRow[]>([]);
  const [rewardMsg, setRewardMsg] = useState<string | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const remoteMapRef = useRef<Map<string, RemotePlayerSnapshot>>(new Map());
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const mutedRef = useRef(localMuted);
  mutedRef.current = localMuted;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const qualityRef = useRef(quality);
  qualityRef.current = quality;
  const cameraModeRef = useRef(cameraMode);
  cameraModeRef.current = cameraMode;
  const totalLapsRef = useRef(totalLaps);
  totalLapsRef.current = totalLaps;
  const liveryRef = useRef(selectedLivery);
  liveryRef.current = selectedLivery;
  const botCountRef = useRef(botCount);
  botCountRef.current = botCount;
  const botDiffRef = useRef(botDifficulty);
  botDiffRef.current = botDifficulty;
  const fillBotsRef = useRef(fillBotsInMp);
  fillBotsRef.current = fillBotsInMp;
  const activeRoomIdRef = useRef(activeRoomId);
  activeRoomIdRef.current = activeRoomId;
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const awardRef = useRef(awardXpAndCoins);
  awardRef.current = awardXpAndCoins;
  const awardedFinishRef = useRef(false);

  // Input flags shared with 60fps animation loop (Keyboard + Touch)
  const controlsRef = useRef({
    throttle: false,
    brake: false,
    left: false,
    right: false,
    nitro: false,
    resetRequested: false,
  });

  // Procedural Web Audio API synthesizer (Engine RPM + Drift Screech + Nitro Whoosh)
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const screechGainRef = useRef<GainNode | null>(null);
  const nitroGainRef = useRef<GainNode | null>(null);

  const stopEngineAudio = useCallback(() => {
    try {
      oscRef.current?.stop();
    } catch {
      // ignore
    }
    oscRef.current = null;
    gainRef.current = null;
    screechGainRef.current = null;
    nitroGainRef.current = null;
  }, []);

  const ensureEngineAudio = useCallback(() => {
    if (mutedRef.current) return;
    try {
      if (!audioCtxRef.current) {
        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!Ctx) return;
        audioCtxRef.current = new Ctx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      if (!oscRef.current) {
        // Engine sawtooth oscillator
        const osc = ctx.createOscillator();
        const engGain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.value = 65;
        engGain.gain.value = 0.02;
        const engFilter = ctx.createBiquadFilter();
        engFilter.type = 'lowpass';
        engFilter.frequency.value = 360;
        osc.connect(engFilter);
        engFilter.connect(engGain);
        engGain.connect(ctx.destination);
        osc.start();
        oscRef.current = osc;
        gainRef.current = engGain;

        // Shared noise buffer for drift tire screech + nitro air whoosh
        const bufSize = ctx.sampleRate;
        const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

        const screechSrc = ctx.createBufferSource();
        screechSrc.buffer = noiseBuf;
        screechSrc.loop = true;
        const screechFilter = ctx.createBiquadFilter();
        screechFilter.type = 'bandpass';
        screechFilter.frequency.value = 1450;
        screechFilter.Q.value = 4.2;
        const screechGain = ctx.createGain();
        screechGain.gain.value = 0;
        screechSrc.connect(screechFilter);
        screechFilter.connect(screechGain);
        screechGain.connect(ctx.destination);
        screechSrc.start();
        screechGainRef.current = screechGain;

        const nitroSrc = ctx.createBufferSource();
        nitroSrc.buffer = noiseBuf;
        nitroSrc.loop = true;
        const nitroFilter = ctx.createBiquadFilter();
        nitroFilter.type = 'lowpass';
        nitroFilter.frequency.value = 620;
        const nitroGain = ctx.createGain();
        nitroGain.gain.value = 0;
        nitroSrc.connect(nitroFilter);
        nitroFilter.connect(nitroGain);
        nitroGain.connect(ctx.destination);
        nitroSrc.start();
        nitroGainRef.current = nitroGain;
      }
    } catch {
      // ignore browser audio restrictions cleanly
    }
  }, []);

  useEffect(() => {
    setLocalMuted(initialMuted);
  }, [initialMuted]);

  useEffect(() => {
    if (localMuted) {
      if (gainRef.current) gainRef.current.gain.value = 0;
      if (screechGainRef.current) screechGainRef.current.gain.value = 0;
      if (nitroGainRef.current) nitroGainRef.current.gain.value = 0;
    }
  }, [localMuted]);

  useEffect(() => {
    return () => {
      stopEngineAudio();
      try {
        void audioCtxRef.current?.close();
      } catch {
        // ignore
      }
    };
  }, [stopEngineAudio]);

  // Precomputed 2D SVG Mini-Map Path (Static circuit silhouette)
  const miniMapSvg = useMemo(() => {
    const pts: string[] = [];
    const v = new THREE.Vector3();
    for (let i = 0; i < 90; i++) {
      evalTrackCenter(i / 90, v);
      pts.push(`${v.x.toFixed(1)},${v.z.toFixed(1)}`);
    }
    return pts.join(' ');
  }, []);

  // Same-server WebSocket Room Sync (active whenever mode === 'friends')
  useEffect(() => {
    if (mode !== 'friends' || !profile?.uid) {
      wsRef.current?.close();
      wsRef.current = null;
      setWsConnected(false);
      setRoomPlayers([]);
      remoteMapRef.current.clear();
      return;
    }

    let ws: WebSocket | null = null;
    try {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${proto}//${window.location.host}/ws/race`;
      ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setWsConnected(true);
        ws?.send(
          JSON.stringify({
            type: 'join',
            roomId: activeRoomId,
            uid: profile.uid,
            name: profile.displayName || 'Racer',
            carColor: liveryRef.current.css,
            laps: totalLapsRef.current,
          })
        );
      };

      ws.onmessage = (ev) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
        } catch {
          return;
        }

        if (msg.type === 'room_state') {
          const list = (msg.players as RemotePlayerSnapshot[] | undefined) ?? [];
          setRoomPlayers(list);
          const nextMap = new Map<string, RemotePlayerSnapshot>();
          for (const p of list) {
            if (p.uid !== profile.uid) nextMap.set(p.uid, p);
          }
          remoteMapRef.current = nextMap;

          if (typeof msg.laps === 'number') setTotalLaps(msg.laps);
          const srvStatus = String(msg.status || 'lobby');
          if (srvStatus === 'countdown' && phaseRef.current === 'setup') {
            awardedFinishRef.current = false;
            setRewardMsg(null);
            setPhase('countdown');
            playStartGame();
          } else if (
            srvStatus === 'racing' &&
            phaseRef.current !== 'racing' &&
            phaseRef.current !== 'finished' &&
            phaseRef.current !== 'paused'
          ) {
            setPhase('racing');
          } else if (srvStatus === 'lobby' && phaseRef.current !== 'setup') {
            setPhase('setup');
          }
        } else if (msg.type === 'player_telemetry') {
          const rUid = String(msg.uid || '');
          if (!rUid || rUid === profile.uid) return;
          remoteMapRef.current.set(rUid, {
            uid: rUid,
            name: String(msg.name || 'Friend'),
            carColor: String(msg.carColor || '#2563eb'),
            ready: true,
            x: Number(msg.x) || 0,
            y: Number(msg.y) || 0,
            z: Number(msg.z) || 0,
            yaw: Number(msg.yaw) || 0,
            speed: Number(msg.speed) || 0,
            lap: Number(msg.lap) || 1,
            progress: Number(msg.progress) || 0,
            finishedAtMs: Number(msg.finishedAtMs) || 0,
            nitro: Boolean(msg.nitro),
          });
        }
      };

      ws.onclose = () => setWsConnected(false);
      ws.onerror = () => setWsConnected(false);
    } catch {
      setWsConnected(false);
    }

    return () => {
      ws?.close();
      if (wsRef.current === ws) wsRef.current = null;
    };
  }, [mode, activeRoomId, profile?.uid, profile?.displayName]);

  // Countdown tick effect
  useEffect(() => {
    if (phase !== 'countdown') return;
    setCountdownText('3');
    playTap();
    const t1 = window.setTimeout(() => {
      setCountdownText('2');
      playTap();
    }, 900);
    const t2 = window.setTimeout(() => {
      setCountdownText('1');
      playTap();
    }, 1800);
    const t3 = window.setTimeout(() => {
      setCountdownText('GO!');
      playCorrect();
      setPhase('racing');
      ensureEngineAudio();
    }, 2700);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [phase, ensureEngineAudio]);

  // Keyboard bindings (WASD / Arrows / Space Nitro / C Camera / Esc Pause / M Mute / R Reset)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') controlsRef.current.throttle = true;
      else if (k === 's' || e.key === 'ArrowDown') controlsRef.current.brake = true;
      else if (k === 'a' || e.key === 'ArrowLeft') controlsRef.current.left = true;
      else if (k === 'd' || e.key === 'ArrowRight') controlsRef.current.right = true;
      else if (k === ' ' || e.key === 'Shift') controlsRef.current.nitro = true;
      else if (k === 'r') controlsRef.current.resetRequested = true;
      else if (k === 'c') {
        setCameraMode((prev) => (prev === 'chase' ? 'hood' : prev === 'hood' ? 'far' : 'chase'));
      } else if (k === 't') {
        setAutoTurn((prev) => {
          const next = !prev;
          setAssistToast(next ? '⚡ Auto-Turn: ON' : 'Auto-Turn: OFF');
          window.setTimeout(() => setAssistToast(null), 1800);
          return next;
        });
      } else if (k === 'y') {
        setAutoAccelerate((prev) => {
          const next = !prev;
          setAssistToast(next ? '🚀 Auto-Gas & Front Nitro: ON' : 'Auto-Gas: OFF');
          window.setTimeout(() => setAssistToast(null), 1800);
          return next;
        });
      } else if (k === 'm') {
        setLocalMuted((prev) => !prev);
      } else if (e.key === 'Escape') {
        setPhase((prev) => (prev === 'racing' ? 'paused' : prev === 'paused' ? 'racing' : prev));
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') controlsRef.current.throttle = false;
      else if (k === 's' || e.key === 'ArrowDown') controlsRef.current.brake = false;
      else if (k === 'a' || e.key === 'ArrowLeft') controlsRef.current.left = false;
      else if (k === 'd' || e.key === 'ArrowRight') controlsRef.current.right = false;
      else if (k === ' ' || e.key === 'Shift') controlsRef.current.nitro = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Main Single-Mount Three.js Ultra-HD Track + Car Simulation Loop (Zero Canvas Teardown)
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const softGl = isSoftwareGlProbe();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !softGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('3D WebGL context could not initialize on this device.');
      return;
    }

    const applyQualitySettings = (q: GraphicsQuality) => {
      const dpr = window.devicePixelRatio || 1;
      const targetPr = softGl || q === 'performance' ? 1 : q === 'high' ? Math.min(dpr, 1.5) : Math.min(dpr, 2);
      renderer.setPixelRatio(targetPr);
      renderer.shadowMap.enabled = !softGl && q !== 'performance';
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    };

    const w0 = Math.max(300, mount.clientWidth || window.innerWidth);
    const h0 = Math.max(240, mount.clientHeight || window.innerHeight);
    applyQualitySettings(qualityRef.current);
    renderer.setSize(w0, h0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const scene = new THREE.Scene();

    // HDR Equirectangular Sky Dome + Procedural PMREM Reflections
    const skyTex = makeHdrSkyTexture();
    scene.background = skyTex;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromEquirectangular(skyTex);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    scene.fog = new THREE.FogExp2(0x132442, 0.00165);

    const camera = new THREE.PerspectiveCamera(w0 < h0 ? 74 : 58, w0 / h0, 0.4, 820);

    // Three-point outdoor golden-hour + stadium lighting
    const hemi = new THREE.HemisphereLight(0xfde68a, 0x1e293b, 1.25);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff1d6, 2.35);
    sun.position.set(145, 165, 85);
    if (!softGl) {
      sun.castShadow = true;
      const shSize = qualityRef.current === 'ultra' ? 2048 : 1024;
      sun.shadow.mapSize.set(shSize, shSize);
      sun.shadow.camera.near = 20;
      sun.shadow.camera.far = 450;
      sun.shadow.camera.left = -210;
      sun.shadow.camera.right = 210;
      sun.shadow.camera.top = 210;
      sun.shadow.camera.bottom = -210;
      sun.shadow.bias = -0.0005;
    }
    scene.add(sun);

    // Horizon ground plane sits cleanly below road apron
    const terrainTex = makeTerrainTexture(maxAniso);
    const terrainMat = new THREE.MeshStandardMaterial({
      map: terrainTex,
      roughness: 0.92,
      metalness: 0.02,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), terrainMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -4.8;
    ground.receiveShadow = true;
    scene.add(ground);

    // Build closed circuit road, curbs, elevated green/concrete roadbed apron, and continuous guardrails
    const asphaltTex = makeAsphaltTexture(maxAniso);
    const curbTex = makeCurbTexture(maxAniso);

    const roadPos: number[] = [];
    const roadUvs: number[] = [];
    const roadIdx: number[] = [];

    const curbPos: number[] = [];
    const curbUvs: number[] = [];
    const curbIdx: number[] = [];

    const apronPos: number[] = [];
    const apronIdx: number[] = [];

    const railPos: number[] = [];
    const railIdx: number[] = [];

    const centerSamplePts: THREE.Vector3[] = [];
    const centerSampleTans: THREE.Vector3[] = [];
    const pTmp = new THREE.Vector3();
    const tTmp = new THREE.Vector3();
    const side = new THREE.Vector3();

    for (let i = 0; i <= TRACK_SAMPLES; i++) {
      const u = (i % TRACK_SAMPLES) / TRACK_SAMPLES;
      const c = evalTrackCenter(u, new THREE.Vector3());
      const t = evalTrackTangent(u, new THREE.Vector3());
      centerSamplePts.push(c);
      centerSampleTans.push(t);

      // Right-hand perpendicular vector on XZ plane
      side.set(-t.z, 0, t.x).normalize();

      const lx = c.x - side.x * TRACK_HALF_WIDTH;
      const ly = c.y;
      const lz = c.z - side.z * TRACK_HALF_WIDTH;
      const rx = c.x + side.x * TRACK_HALF_WIDTH;
      const ry = c.y;
      const rz = c.z + side.z * TRACK_HALF_WIDTH;

      roadPos.push(lx, ly, lz, rx, ry, rz);
      roadUvs.push(0, i / TRACK_SAMPLES, 1, i / TRACK_SAMPLES);

      const curbW = 1.65;
      const cLLx = lx - side.x * curbW;
      const cLLz = lz - side.z * curbW;
      const cRRx = rx + side.x * curbW;
      const cRRz = rz + side.z * curbW;

      curbPos.push(
        cLLx, ly + 0.05, cLLz, lx, ly + 0.05, lz,
        rx, ry + 0.05, rz, cRRx, ry + 0.05, cRRz
      );
      curbUvs.push(0, i / TRACK_SAMPLES, 1, i / TRACK_SAMPLES, 0, i / TRACK_SAMPLES, 1, i / TRACK_SAMPLES);

      // Elevated roadbed embankment apron beneath track so hills look grounded and solid
      const apronW = TRACK_HALF_WIDTH + 10.5;
      const aLx = c.x - side.x * apronW;
      const aLz = c.z - side.z * apronW;
      const aRx = c.x + side.x * apronW;
      const aRz = c.z + side.z * apronW;
      apronPos.push(aLx, ly - 0.14, aLz, aRx, ry - 0.14, aRz);

      // Continuous metallic safety barriers outside curbs
      const railDist = TRACK_HALF_WIDTH + 2.25;
      const rLx = c.x - side.x * railDist;
      const rLz = c.z - side.z * railDist;
      const rRx = c.x + side.x * railDist;
      const rRz = c.z + side.z * railDist;
      railPos.push(
        rLx, ly + 0.02, rLz, rLx, ly + 0.92, rLz,
        rRx, ry + 0.02, rRz, rRx, ry + 0.92, rRz
      );

      if (i < TRACK_SAMPLES) {
        // CRITICAL: winding order gives upward +Y normals so road is 100% visible!
        const base = i * 2;
        roadIdx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
        apronIdx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);

        const cb = i * 4;
        curbIdx.push(cb, cb + 1, cb + 4, cb + 1, cb + 5, cb + 4);
        curbIdx.push(cb + 2, cb + 3, cb + 6, cb + 3, cb + 7, cb + 6);

        railIdx.push(cb, cb + 4, cb + 1, cb + 1, cb + 4, cb + 5);
        railIdx.push(cb + 2, cb + 3, cb + 6, cb + 3, cb + 7, cb + 6);
      }
    }

    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPos, 3));
    roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUvs, 2));
    roadGeo.setIndex(roadIdx);
    roadGeo.computeVertexNormals();
    const roadMesh = new THREE.Mesh(
      roadGeo,
      new THREE.MeshStandardMaterial({
        map: asphaltTex,
        roughness: 0.72,
        metalness: 0.12,
        side: THREE.DoubleSide,
      })
    );
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    const curbGeo = new THREE.BufferGeometry();
    curbGeo.setAttribute('position', new THREE.Float32BufferAttribute(curbPos, 3));
    curbGeo.setAttribute('uv', new THREE.Float32BufferAttribute(curbUvs, 2));
    curbGeo.setIndex(curbIdx);
    curbGeo.computeVertexNormals();
    const curbMesh = new THREE.Mesh(
      curbGeo,
      new THREE.MeshStandardMaterial({
        map: curbTex,
        roughness: 0.55,
        side: THREE.DoubleSide,
      })
    );
    curbMesh.receiveShadow = true;
    scene.add(curbMesh);

    const apronGeo = new THREE.BufferGeometry();
    apronGeo.setAttribute('position', new THREE.Float32BufferAttribute(apronPos, 3));
    apronGeo.setIndex(apronIdx);
    apronGeo.computeVertexNormals();
    const apronMesh = new THREE.Mesh(
      apronGeo,
      new THREE.MeshStandardMaterial({
        color: 0x1f3d2b,
        roughness: 0.9,
        side: THREE.DoubleSide,
      })
    );
    apronMesh.receiveShadow = true;
    scene.add(apronMesh);

    const railGeo = new THREE.BufferGeometry();
    railGeo.setAttribute('position', new THREE.Float32BufferAttribute(railPos, 3));
    railGeo.setIndex(railIdx);
    railGeo.computeVertexNormals();
    const railMesh = new THREE.Mesh(
      railGeo,
      new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        metalness: 0.78,
        roughness: 0.28,
        side: THREE.DoubleSide,
      })
    );
    scene.add(railMesh);

    // Checkered Start/Finish Strip + Overhead Neon Light Gantry Arch at u = 0
    evalTrackCenter(0, pTmp);
    evalTrackTangent(0, tTmp);
    const startYaw = Math.atan2(tTmp.x, tTmp.z);
    const checkTex = makeCheckeredTexture();
    const startStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(TRACK_HALF_WIDTH * 2, 3.8),
      new THREE.MeshStandardMaterial({ map: checkTex, roughness: 0.45, side: THREE.DoubleSide })
    );
    startStrip.rotation.order = 'YXZ';
    startStrip.rotation.y = startYaw;
    startStrip.rotation.x = -Math.PI / 2;
    startStrip.position.set(pTmp.x, pTmp.y + 0.08, pTmp.z);
    scene.add(startStrip);

    const bannerTex = makeGantryBannerTexture();
    const gantry = new THREE.Group();
    gantry.position.copy(pTmp);
    gantry.rotation.y = startYaw;
    const gantryMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.75, roughness: 0.28 });
    const legGeo = new THREE.BoxGeometry(1.1, 9.2, 1.1);
    const gL = new THREE.Mesh(legGeo, gantryMat);
    gL.position.set(-TRACK_HALF_WIDTH - 1.5, 4.6, 0);
    const gR = new THREE.Mesh(legGeo, gantryMat);
    gR.position.set(TRACK_HALF_WIDTH + 1.5, 4.6, 0);
    const header = new THREE.Mesh(
      new THREE.BoxGeometry(TRACK_HALF_WIDTH * 2 + 4.4, 2.2, 1.4),
      new THREE.MeshStandardMaterial({
        map: bannerTex,
        emissive: 0x0284c7,
        emissiveIntensity: 0.35,
      })
    );
    header.position.set(0, 8.6, 0);
    gantry.add(gL, gR, header);
    scene.add(gantry);

    // Pit Grandstand Bleachers near Start/Finish
    const standGroup = new THREE.Group();
    standGroup.position.set(
      pTmp.x - tTmp.z * (TRACK_HALF_WIDTH + 14),
      pTmp.y,
      pTmp.z + tTmp.x * (TRACK_HALF_WIDTH + 14)
    );
    standGroup.rotation.y = startYaw;
    const tierMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.4, roughness: 0.6 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.4 });
    const standBase = new THREE.Mesh(new THREE.BoxGeometry(10, 6.5, 48), tierMat);
    standBase.position.set(0, 3.25, 0);
    const standRoof = new THREE.Mesh(new THREE.BoxGeometry(12, 0.7, 50), roofMat);
    standRoof.position.set(-1, 7.6, 0);
    standGroup.add(standBase, standRoof);
    scene.add(standGroup);

    // 3 Neon Glowing Speed Boost Pads on circuit
    const boostPadPoints: THREE.Vector3[] = [];
    const boostMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, side: THREE.DoubleSide });
    const boostGeo = new THREE.PlaneGeometry(5.6, 8.0);
    for (const bu of BOOST_PAD_US) {
      const bc = evalTrackCenter(bu, new THREE.Vector3());
      const bt = evalTrackTangent(bu, new THREE.Vector3());
      boostPadPoints.push(bc);
      const pad = new THREE.Mesh(boostGeo, boostMat);
      pad.rotation.order = 'YXZ';
      pad.rotation.y = Math.atan2(bt.x, bt.z);
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(bc.x, bc.y + 0.09, bc.z);
      scene.add(pad);
    }

    // Instanced Roadside Scenery (<50 total draw calls for 60 FPS)
    const dummy = new THREE.Object3D();

    const treeCount = 72;
    const treeGeo = new THREE.ConeGeometry(3.2, 10.5, 7);
    const treeMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85 });
    const treeInst = new THREE.InstancedMesh(treeGeo, treeMat, treeCount);
    for (let i = 0; i < treeCount; i++) {
      const idx = Math.floor((i / treeCount) * TRACK_SAMPLES);
      const c = centerSamplePts[idx];
      const t = centerSampleTans[idx];
      const sideSign = i % 2 === 0 ? 1 : -1;
      const dist = TRACK_HALF_WIDTH + 24 + (i % 5) * 5.0;
      dummy.position.set(c.x - t.z * sideSign * dist, c.y + 3.4, c.z + t.x * sideSign * dist);
      const sc = 0.8 + (i % 4) * 0.25;
      dummy.scale.set(sc, sc, sc);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      treeInst.setMatrixAt(i, dummy.matrix);
    }
    scene.add(treeInst);

    const poleCount = 24;
    const poleGeo = new THREE.BoxGeometry(0.65, 11, 0.65);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.72, roughness: 0.3 });
    const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, poleCount);
    const lampGeo = new THREE.BoxGeometry(1.8, 0.4, 0.9);
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const lampInst = new THREE.InstancedMesh(lampGeo, lampMat, poleCount);
    for (let i = 0; i < poleCount; i++) {
      const idx = Math.floor((i / poleCount) * TRACK_SAMPLES);
      const c = centerSamplePts[idx];
      const t = centerSampleTans[idx];
      const dist = TRACK_HALF_WIDTH + 14.5;
      const sign = i % 2 === 0 ? 1 : -1;
      const px = c.x - t.z * sign * dist;
      const pz = c.z + t.x * sign * dist;
      dummy.position.set(px, c.y + 5.2, pz);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, Math.atan2(t.x, t.z), 0);
      dummy.updateMatrix();
      poleInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(px + t.z * sign * 0.9, c.y + 10.6, pz - t.x * sign * 0.9);
      dummy.updateMatrix();
      lampInst.setMatrixAt(i, dummy.matrix);
    }
    scene.add(poleInst, lampInst);

    // Pre-allocated Tire Skid Marks Pool (InstancedMesh, zero GC)
    const SKID_POOL_SIZE = 96;
    const skidGeo = new THREE.PlaneGeometry(0.42, 1.5);
    skidGeo.rotateX(-Math.PI / 2);
    const skidMat = new THREE.MeshBasicMaterial({
      color: 0x090d16,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const skidInst = new THREE.InstancedMesh(skidGeo, skidMat, SKID_POOL_SIZE);
    skidInst.frustumCulled = false;
    for (let i = 0; i < SKID_POOL_SIZE; i++) {
      dummy.position.set(0, -999, 0);
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      skidInst.setMatrixAt(i, dummy.matrix);
    }
    scene.add(skidInst);
    let skidHead = 0;
    let skidCooldown = 0;

    // Pre-allocated Particle Pool for Nitro Sparks & Drift Smoke (InstancedMesh, zero GC)
    const PARTICLE_POOL_SIZE = 72;
    const partGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
    const partMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });
    const partInst = new THREE.InstancedMesh(partGeo, partMat, PARTICLE_POOL_SIZE);
    partInst.frustumCulled = false;
    const particles: { active: boolean; life: number; x: number; y: number; z: number; vx: number; vy: number; vz: number }[] = [];
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      particles.push({ active: false, life: 0, x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0 });
      dummy.position.set(0, -999, 0);
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      partInst.setMatrixAt(i, dummy.matrix);
    }
    scene.add(partInst);
    let partHead = 0;
    const spawnParticle = (x: number, y: number, z: number, vx: number, vy: number, vz: number) => {
      const p = particles[partHead];
      partHead = (partHead + 1) % PARTICLE_POOL_SIZE;
      p.active = true;
      p.life = 0.42;
      p.x = x;
      p.y = y;
      p.z = z;
      p.vx = vx;
      p.vy = vy;
      p.vz = vz;
    };

    // Player Car Rig
    let playerRig = createRaceCarMesh(liveryRef.current.hex, liveryRef.current.accentHex);
    scene.add(playerRig.group);

    // AI Bot Cars
    interface BotState {
      id: string;
      name: string;
      css: string;
      u: number;
      x: number;
      z: number;
      laneOffset: number;
      speed: number;
      pace: number;
      lap: number;
      finished: boolean;
      finishTimeMs: number;
      nearMissCooldown: number;
      rig: CarRig;
    }

    const activeBots: BotState[] = [];
    const rebuildBots = (desiredBots: number) => {
      for (const b of activeBots) scene.remove(b.rig.group);
      activeBots.length = 0;
      const diffMult = botDiffRef.current === 'apex' ? 1.07 : botDiffRef.current === 'casual' ? 0.85 : 0.98;
      for (let i = 0; i < desiredBots; i++) {
        const prof = BOT_PROFILES[i % BOT_PROFILES.length];
        const rig = createRaceCarMesh(prof.color, prof.accent, { text: prof.name, css: prof.css });
        scene.add(rig.group);
        const startU = (1 - (i + 1) * 0.012) % 1;
        activeBots.push({
          id: `bot-${i}`,
          name: prof.name,
          css: prof.css,
          u: startU,
          x: 0,
          z: 0,
          laneOffset: (i % 2 === 0 ? -1 : 1) * (3.4 + (i % 3) * 1.4),
          speed: 0,
          pace: prof.pace * diffMult,
          lap: 1,
          finished: false,
          finishTimeMs: 0,
          nearMissCooldown: 0,
          rig,
        });
      }
    };

    const activeRemoteCars = new Map<string, CarRig>();

    // Player physics state (with Drift + Combo Score + Boost Timer + Camera Shake)
    const playerState = {
      pos: new THREE.Vector3(),
      yaw: startYaw,
      moveYaw: startYaw,
      speed: 0,
      steerAngle: 0,
      nitro: 100,
      boostTimer: 0,
      shakeTimer: 0,
      u: 0.992,
      lap: 1,
      checkpointHalf: false,
      finished: false,
      finishTimeMs: 0,
      startTimeMs: 0,
      score: 0,
      combo: 1,
      comboTimer: 0,
    };

    const placePlayerOnGrid = () => {
      evalTrackCenter(0.992, pTmp);
      evalTrackTangent(0.992, tTmp);
      playerState.pos.copy(pTmp);
      playerState.yaw = Math.atan2(tTmp.x, tTmp.z);
      playerState.moveYaw = playerState.yaw;
      playerState.speed = 0;
      playerState.steerAngle = 0;
      playerState.nitro = 100;
      playerState.boostTimer = 0;
      playerState.shakeTimer = 0;
      playerState.u = 0.992;
      playerState.lap = 1;
      playerState.checkpointHalf = false;
      playerState.finished = false;
      playerState.finishTimeMs = 0;
      playerState.startTimeMs = performance.now();
      playerState.score = 0;
      playerState.combo = 1;
      playerState.comboTimer = 0;
    };
    placePlayerOnGrid();

    let mountedLiveryId = liveryRef.current.id;
    let appliedQuality = qualityRef.current;
    let lastMode = modeRef.current;
    let lastBotCfgKey = '';

    // Pre-allocated math scratch objects for 60fps zero-GC loop
    const _fwd = new THREE.Vector3();
    const _closestPt = new THREE.Vector3();
    const _camTarget = new THREE.Vector3();
    const _camLook = new THREE.Vector3();
    const _botPos = new THREE.Vector3();
    const _botTan = new THREE.Vector3();

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let lastHudUpdate = 0;
    let lastTelemetryPush = 0;
    let wasSetup = true;
    let fpsAccumulator = 0;
    let fpsFrames = 0;
    let currentFps = 60;
    let lowFpsSeconds = 0;
    let baseFov = w0 < h0 ? 74 : 58;

    const findNearestTrackU = (px: number, pz: number): { u: number; distSq: number } => {
      let bestIdx = 0;
      let bestD = Infinity;
      for (let i = 0; i < TRACK_SAMPLES; i++) {
        const pt = centerSamplePts[i];
        const dx = px - pt.x;
        const dz = pz - pt.z;
        const d = dx * dx + dz * dz;
        if (d < bestD) {
          bestD = d;
          bestIdx = i;
        }
      }
      return { u: bestIdx / TRACK_SAMPLES, distSq: bestD };
    };

    const handleResize = () => {
      if (!mount || disposed) return;
      const w = Math.max(300, mount.clientWidth || window.innerWidth);
      const h = Math.max(240, mount.clientHeight || window.innerHeight);
      renderer.setSize(w, h);
      camera.aspect = w / h;
      baseFov = w < h ? 76 : 58;
      camera.fov = baseFov;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(mount);
    handleResize();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !('fenceSync' in gl)) {
        frameId = window.setTimeout(cb, 24);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          try {
            if (sync) gl.deleteSync(sync);
          } catch {
            // ignore
          }
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 4);
        } else {
          try {
            if (sync) gl.deleteSync(sync);
          } catch {
            // ignore
          }
          frameId = window.setTimeout(cb, 16);
        }
      };
      frameId = window.setTimeout(poll, 4);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const now = performance.now();
      const curPhase = phaseRef.current;

      // FPS meter + Self-healing <45 FPS auto shadow fallback
      fpsAccumulator += dt;
      fpsFrames += 1;
      if (fpsAccumulator >= 0.5) {
        currentFps = Math.round(fpsFrames / fpsAccumulator);
        if (!softGl && currentFps < 45 && qualityRef.current !== 'performance' && curPhase === 'racing') {
          lowFpsSeconds += fpsAccumulator;
          if (lowFpsSeconds >= 2.5) {
            const nextQ: GraphicsQuality = qualityRef.current === 'ultra' ? 'high' : 'performance';
            qualityRef.current = nextQ;
            setQuality(nextQ);
            setAutoFallbackNotice(`Auto-optimized shadows (${nextQ.toUpperCase()}) for smooth 60 FPS`);
            window.setTimeout(() => setAutoFallbackNotice(null), 3200);
            lowFpsSeconds = 0;
          }
        } else {
          lowFpsSeconds = 0;
        }
        fpsAccumulator = 0;
        fpsFrames = 0;
      }

      if (appliedQuality !== qualityRef.current) {
        appliedQuality = qualityRef.current;
        applyQualitySettings(appliedQuality);
      }

      // Sync player livery mesh if changed in setup
      if (mountedLiveryId !== liveryRef.current.id) {
        mountedLiveryId = liveryRef.current.id;
        scene.remove(playerRig.group);
        playerRig = createRaceCarMesh(liveryRef.current.hex, liveryRef.current.accentHex);
        scene.add(playerRig.group);
      }

      // Sync bots count / mode changes
      const botTarget =
        modeRef.current === 'bots'
          ? botCountRef.current
          : fillBotsRef.current
            ? Math.max(0, 5 - remoteMapRef.current.size)
            : 0;
      const cfgKey = `${modeRef.current}-${botTarget}-${botDiffRef.current}`;
      if (cfgKey !== lastBotCfgKey || lastMode !== modeRef.current) {
        lastBotCfgKey = cfgKey;
        lastMode = modeRef.current;
        rebuildBots(botTarget);
      }

      if (curPhase === 'setup' || curPhase === 'countdown') {
        if (!wasSetup && curPhase === 'setup') {
          placePlayerOnGrid();
          rebuildBots(botTarget);
        }
        if (curPhase === 'countdown' && wasSetup) {
          placePlayerOnGrid();
          rebuildBots(botTarget);
          wasSetup = false;
        }
      } else {
        wasSetup = false;
      }

      // Reset car onto track if 'R' pressed
      if (controlsRef.current.resetRequested && curPhase === 'racing') {
        controlsRef.current.resetRequested = false;
        evalTrackCenter(playerState.u, _closestPt);
        evalTrackTangent(playerState.u, _fwd);
        playerState.pos.copy(_closestPt);
        playerState.yaw = Math.atan2(_fwd.x, _fwd.z);
        playerState.moveYaw = playerState.yaw;
        playerState.speed *= 0.45;
      }

      // Physics update during RACING
      const maxBaseSpeed = 74;
      const padBoosting = playerState.boostTimer > 0;
      const frontButtonPressed = controlsRef.current.throttle;
      // When auto-accelerate is ON, front button (W, Up, Touch Gas) triggers Nitro boost!
      const isNitroRequested =
        controlsRef.current.nitro || (autoAccelRef.current && frontButtonPressed);
      const isNitroBoosting =
        curPhase === 'racing' &&
        !playerState.finished &&
        ((isNitroRequested && playerState.nitro > 4) || padBoosting);

      let driftIntensity = 0;

      if (curPhase === 'racing' && !playerState.finished) {
        if (playerState.boostTimer > 0) playerState.boostTimer = Math.max(0, playerState.boostTimer - dt);
        if (playerState.shakeTimer > 0) playerState.shakeTimer = Math.max(0, playerState.shakeTimer - dt);
        if (playerState.comboTimer > 0) {
          playerState.comboTimer -= dt;
          if (playerState.comboTimer <= 0) playerState.combo = 1;
        }

        const brakeInput = controlsRef.current.brake ? 1 : 0;
        const targetMax = isNitroBoosting ? 104 : maxBaseSpeed;

        if (autoAccelRef.current) {
          if (brakeInput) {
            playerState.speed = THREE.MathUtils.damp(playerState.speed, 0, 8.5, dt);
          } else if (frontButtonPressed) {
            // FRONT BUTTON = TURBO NITRO BOOST!
            const nitroTarget = playerState.nitro > 4 ? 104 : 76;
            playerState.speed = THREE.MathUtils.damp(playerState.speed, nitroTarget, 4.5, dt);
          } else {
            // Smooth automatic cruising speed forward (never stalls or crawls)
            const cruiseTarget = 58;
            playerState.speed = THREE.MathUtils.damp(playerState.speed, cruiseTarget, 3.2, dt);
          }
        } else {
          // Manual throttle mode
          const accelInput = frontButtonPressed ? 1 : 0;
          if (accelInput) {
            playerState.speed += (isNitroBoosting ? 52 : 32) * dt;
          } else if (brakeInput) {
            playerState.speed -= 44 * dt;
          } else {
            playerState.speed -= playerState.speed * 1.1 * dt;
          }
        }
        playerState.speed = THREE.MathUtils.clamp(playerState.speed, -20, targetMax);

        if (isNitroRequested && playerState.nitro > 4) {
          playerState.nitro = Math.max(0, playerState.nitro - 25 * dt);
        } else {
          playerState.nitro = Math.min(100, playerState.nitro + 11.5 * dt);
        }

        // --- Correct Steering Polarity: Right = +Yaw (toward +X), Left = -Yaw (toward -X) ---
        const manualSteer = (controlsRef.current.right ? 1 : 0) - (controlsRef.current.left ? 1 : 0);
        let effectiveSteer = manualSteer;

        if (autoTurnRef.current) {
          const lookAheadDist = Math.max(0.02, Math.abs(playerState.speed) * 0.00045);
          const lookAheadU = (playerState.u + lookAheadDist) % 1;
          evalTrackTangent(lookAheadU, _fwd);
          const targetTrackYaw = Math.atan2(_fwd.x, _fwd.z);

          let angErr = targetTrackYaw - playerState.yaw;
          while (angErr > Math.PI) angErr -= Math.PI * 2;
          while (angErr < -Math.PI) angErr += Math.PI * 2;

          evalTrackCenter(playerState.u, _closestPt);
          const latDx = playerState.pos.x - _closestPt.x;
          const latDz = playerState.pos.z - _closestPt.z;
          // Signed distance to the right of the track
          const latRight = latDx * _fwd.z - latDz * _fwd.x;

          const autoSteer = THREE.MathUtils.clamp(angErr * 3.2 - latRight * 0.16, -1, 1);

          if (Math.abs(manualSteer) > 0.05) {
            effectiveSteer = THREE.MathUtils.clamp(manualSteer * 0.85 + autoSteer * 0.35, -1, 1);
          } else {
            effectiveSteer = autoSteer * 0.95;
          }
        }

        playerState.steerAngle = THREE.MathUtils.damp(playerState.steerAngle, effectiveSteer * 0.5, 14, dt);
        const speedFactor = Math.min(1, Math.abs(playerState.speed) / 12);
        const turnSign = playerState.speed >= -0.5 ? 1 : -1;
        playerState.yaw += effectiveSteer * 2.45 * speedFactor * turnSign * dt;

        // Lateral traction slip creates smooth drift feel at high speed turns
        const gripRate = Math.abs(effectiveSteer) > 0 && Math.abs(playerState.speed) > 44 ? 4.2 : 9.5;
        let yawDiff = playerState.yaw - playerState.moveYaw;
        while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
        while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
        playerState.moveYaw += yawDiff * Math.min(1, gripRate * dt);
        driftIntensity = Math.min(1, Math.abs(yawDiff) * 3.2) * (Math.abs(playerState.speed) > 32 ? 1 : 0);

        if (driftIntensity > 0.35) {
          playerState.score += Math.round(dt * 40 * playerState.combo);
        }

        // Forward velocity vector uses drifted heading
        playerState.pos.x += Math.sin(playerState.moveYaw) * playerState.speed * dt;
        playerState.pos.z += Math.cos(playerState.moveYaw) * playerState.speed * dt;

        // Speed Boost Pad Hitbox Detection
        for (let bp = 0; bp < boostPadPoints.length; bp++) {
          const padPt = boostPadPoints[bp];
          const dx = playerState.pos.x - padPt.x;
          const dz = playerState.pos.z - padPt.z;
          if (dx * dx + dz * dz < 28 && playerState.boostTimer <= 0.15) {
            playerState.boostTimer = 1.65;
            playerState.speed = Math.min(104, playerState.speed + 24);
            playerState.nitro = Math.min(100, playerState.nitro + 30);
            playerState.score += 150 * playerState.combo;
            setBoostToast('⚡ TURBO BOOST PAD!');
            window.setTimeout(() => setBoostToast(null), 1200);
          }
        }

        // Tire Skid Marks Pooling during drift
        skidCooldown -= dt;
        if (driftIntensity > 0.42 && skidCooldown <= 0) {
          skidCooldown = 0.045;
          const cosY = Math.cos(playerState.yaw);
          const sinY = Math.sin(playerState.yaw);
          for (const sideS of [-0.95, 0.95]) {
            dummy.position.set(
              playerState.pos.x + cosY * sideS - sinY * 1.35,
              playerState.pos.y + 0.07,
              playerState.pos.z - sinY * sideS - cosY * 1.35
            );
            dummy.rotation.set(0, playerState.yaw, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            skidInst.setMatrixAt(skidHead, dummy.matrix);
            skidHead = (skidHead + 1) % SKID_POOL_SIZE;
          }
          skidInst.instanceMatrix.needsUpdate = true;
        }

        // Nitro Exhaust Particle Pool
        if (isNitroBoosting) {
          const sinY = Math.sin(playerState.yaw);
          const cosY = Math.cos(playerState.yaw);
          spawnParticle(
            playerState.pos.x - sinY * 2.5 + (Math.random() - 0.5) * 0.7,
            playerState.pos.y + 0.38,
            playerState.pos.z - cosY * 2.5 + (Math.random() - 0.5) * 0.7,
            -sinY * 14 + (Math.random() - 0.5) * 3,
            1.4 + Math.random() * 1.5,
            -cosY * 14 + (Math.random() - 0.5) * 3
          );
        }

        // Track boundary & elevation snapping + Guardrail bounce shake
        const nearest = findNearestTrackU(playerState.pos.x, playerState.pos.z);
        evalTrackCenter(nearest.u, _closestPt);
        playerState.pos.y = _closestPt.y;

        const maxOffTrack = TRACK_HALF_WIDTH + 1.85;
        const dist = Math.sqrt(nearest.distSq);
        if (dist > TRACK_HALF_WIDTH) {
          playerState.speed *= 1 - 0.55 * dt;
        }
        if (dist > maxOffTrack) {
          const pushRatio = maxOffTrack / dist;
          playerState.pos.x = _closestPt.x + (playerState.pos.x - _closestPt.x) * pushRatio;
          playerState.pos.z = _closestPt.z + (playerState.pos.z - _closestPt.z) * pushRatio;
          if (Math.abs(playerState.speed) > 45) {
            playerState.shakeTimer = 0.25;
            spawnParticle(playerState.pos.x, playerState.pos.y + 0.6, playerState.pos.z, 0, 6, 0);
          }
          playerState.speed *= 0.85;
        }

        // Lap & progress check
        const prevU = playerState.u;
        playerState.u = nearest.u;
        if (nearest.u > 0.35 && nearest.u < 0.72) {
          playerState.checkpointHalf = true;
        }
        if (prevU > 0.82 && nearest.u < 0.18 && playerState.checkpointHalf) {
          playerState.checkpointHalf = false;
          playerState.score += 500 * playerState.combo;
          if (playerState.lap >= totalLapsRef.current) {
            playerState.finished = true;
            playerState.finishTimeMs = now - playerState.startTimeMs;
            playVictory();

            const finalScore = playerState.score + Math.max(0, Math.round(60000 / Math.max(1000, playerState.finishTimeMs) * 150));
            playerState.score = finalScore;
            try {
              const prevHigh = Number(window.localStorage.getItem(HIGHSCORE_STORAGE_KEY) || 0) || 0;
              if (finalScore > prevHigh) {
                window.localStorage.setItem(HIGHSCORE_STORAGE_KEY, String(finalScore));
                setHighScore(finalScore);
              }
            } catch {
              // ignore
            }

            if (!awardedFinishRef.current) {
              awardedFinishRef.current = true;
              const xpMult = isNewYearDoubleXpWeek() ? 2 : 1;
              void awardRef.current(45 * xpMult, 30);
              setRewardMsg(
                `Race Complete! Earned +${45 * xpMult} XP${xpMult > 1 ? ' (2× New Year Week!)' : ''} & +30 Coins`
              );
            }
            if (wsRef.current?.readyState === WebSocket.OPEN) {
              wsRef.current.send(
                JSON.stringify({
                  type: 'telemetry',
                  roomId: activeRoomIdRef.current,
                  uid: profileRef.current?.uid,
                  name: profileRef.current?.displayName || 'Racer',
                  carColor: liveryRef.current.css,
                  x: playerState.pos.x,
                  y: playerState.pos.y,
                  z: playerState.pos.z,
                  yaw: playerState.yaw,
                  speed: playerState.speed,
                  lap: playerState.lap,
                  progress: totalLapsRef.current + 1,
                  finishedAtMs: Date.now(),
                  nitro: false,
                })
              );
            }
            setPhase('finished');
          } else {
            playerState.lap += 1;
            playCorrect();
          }
        }
      }

      // Update Particle Pool (zero allocations)
      let anyParticleUpdated = false;
      for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
        const p = particles[i];
        if (!p.active) continue;
        anyParticleUpdated = true;
        p.life -= dt;
        if (p.life <= 0) {
          p.active = false;
          dummy.position.set(0, -999, 0);
          dummy.scale.set(0, 0, 0);
        } else {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          const sc = p.life * 2.2;
          dummy.position.set(p.x, p.y, p.z);
          dummy.scale.set(sc, sc, sc);
          dummy.rotation.set(p.life * 5, p.life * 3, 0);
        }
        dummy.updateMatrix();
        partInst.setMatrixAt(i, dummy.matrix);
      }
      if (anyParticleUpdated) partInst.instanceMatrix.needsUpdate = true;

      // Sync Player Mesh + Wheels + Audio
      playerRig.group.position.copy(playerState.pos);
      playerRig.group.rotation.y = playerState.yaw;
      playerRig.frontLeftPivot.rotation.y = playerState.steerAngle;
      playerRig.frontRightPivot.rotation.y = playerState.steerAngle;
      for (const w of playerRig.wheels) {
        w.rotation.x += playerState.speed * dt * 1.1;
      }
      playerRig.tailGlow.emissiveIntensity = controlsRef.current.brake ? 2.8 : 0.85;
      playerRig.nitroFlames[0].visible = isNitroBoosting;
      playerRig.nitroFlames[1].visible = isNitroBoosting;

      if (oscRef.current && gainRef.current) {
        if (mutedRef.current || curPhase === 'paused') {
          gainRef.current.gain.value = 0;
          if (screechGainRef.current) screechGainRef.current.gain.value = 0;
          if (nitroGainRef.current) nitroGainRef.current.gain.value = 0;
        } else {
          const rpmRatio = Math.min(1, Math.abs(playerState.speed) / 98);
          oscRef.current.frequency.value = curPhase === 'racing' ? 68 + rpmRatio * 145 : 52;
          gainRef.current.gain.value = curPhase === 'racing' ? 0.025 + rpmRatio * 0.032 : 0.008;
          if (screechGainRef.current) {
            screechGainRef.current.gain.value = curPhase === 'racing' ? driftIntensity * 0.045 : 0;
          }
          if (nitroGainRef.current) {
            nitroGainRef.current.gain.value = isNitroBoosting ? 0.05 : 0;
          }
        }
      }

      // AI Bots update + Near-Miss Combo Detector
      for (let i = 0; i < activeBots.length; i++) {
        const b = activeBots[i];
        if (b.nearMissCooldown > 0) b.nearMissCooldown -= dt;
        if (curPhase === 'racing' && !b.finished) {
          const playerTotalProgress = playerState.lap - 1 + playerState.u;
          const botTotalProgress = b.lap - 1 + b.u;
          const gap = playerTotalProgress - botTotalProgress;
          const rubber = THREE.MathUtils.clamp(gap * 0.25, -0.09, 0.14);
          const targetSpd = maxBaseSpeed * (b.pace + rubber);
          b.speed = THREE.MathUtils.damp(b.speed, targetSpd, 2.5, dt);
          const du = (b.speed * dt) / 915;
          const prevU = b.u;
          b.u = (b.u + du) % 1;
          if (prevU > 0.85 && b.u < 0.15) {
            if (b.lap >= totalLapsRef.current) {
              b.finished = true;
              b.finishTimeMs = now - playerState.startTimeMs;
            } else {
              b.lap += 1;
            }
          }
        }
        evalTrackCenter(b.u, _botPos);
        evalTrackTangent(b.u, _botTan);
        b.x = _botPos.x - _botTan.z * b.laneOffset;
        b.z = _botPos.z + _botTan.x * b.laneOffset;
        b.rig.group.position.set(b.x, _botPos.y, b.z);
        b.rig.group.rotation.y = Math.atan2(_botTan.x, _botTan.z);
        for (const w of b.rig.wheels) {
          w.rotation.x += b.speed * dt * 1.1;
        }

        // Near-miss combo scoring when overtaking bots cleanly at speed
        if (curPhase === 'racing' && Math.abs(playerState.speed) > 40 && b.nearMissCooldown <= 0) {
          const dx = playerState.pos.x - b.x;
          const dz = playerState.pos.z - b.z;
          const dSq = dx * dx + dz * dz;
          if (dSq > 6.5 && dSq < 26) {
            b.nearMissCooldown = 2.6;
            playerState.combo = Math.min(5, playerState.combo + 1);
            playerState.comboTimer = 4.5;
            playerState.score += 120 * playerState.combo;
            playCoin();
          }
        }
      }

      // Remote Friends Mesh Sync (Same-Server WS Multiplayer)
      const seenRemoteUids = new Set<string>();
      for (const [rUid, snap] of remoteMapRef.current.entries()) {
        seenRemoteUids.add(rUid);
        let rig = activeRemoteCars.get(rUid);
        if (!rig) {
          const colorNum = Number.parseInt(snap.carColor.replace('#', ''), 16) || 0x38bdf8;
          rig = createRaceCarMesh(colorNum, 0xffffff, { text: snap.name, css: snap.carColor || '#38bdf8' });
          scene.add(rig.group);
          activeRemoteCars.set(rUid, rig);
        }
        rig.group.position.x = THREE.MathUtils.lerp(rig.group.position.x, snap.x, 0.35);
        rig.group.position.y = THREE.MathUtils.lerp(rig.group.position.y, snap.y, 0.35);
        rig.group.position.z = THREE.MathUtils.lerp(rig.group.position.z, snap.z, 0.35);
        rig.group.rotation.y = snap.yaw;
        rig.nitroFlames[0].visible = snap.nitro;
        rig.nitroFlames[1].visible = snap.nitro;
        for (const w of rig.wheels) w.rotation.x += snap.speed * dt * 1.1;
      }
      for (const [existingUid, rig] of activeRemoteCars.entries()) {
        if (!seenRemoteUids.has(existingUid)) {
          scene.remove(rig.group);
          activeRemoteCars.delete(existingUid);
        }
      }

      // Multi-View Dynamic Camera + Nitro FOV Warp + Collision Shake
      const desiredFov = baseFov + (isNitroBoosting ? 11 : Math.min(5, Math.abs(playerState.speed) / 22));
      if (Math.abs(camera.fov - desiredFov) > 0.08) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, desiredFov, 1 - Math.exp(-7 * dt));
        camera.updateProjectionMatrix();
      }

      if (curPhase === 'setup') {
        const orbitAngle = now * 0.00035;
        camera.position.set(
          playerState.pos.x + Math.sin(orbitAngle) * 11,
          playerState.pos.y + 4.4,
          playerState.pos.z + Math.cos(orbitAngle) * 11
        );
        camera.lookAt(playerState.pos.x, playerState.pos.y + 0.9, playerState.pos.z);
      } else {
        const camMode = cameraModeRef.current;
        const shakeX = playerState.shakeTimer > 0 ? (Math.random() - 0.5) * 0.45 : 0;
        const shakeY = playerState.shakeTimer > 0 ? (Math.random() - 0.5) * 0.32 : 0;

        if (camMode === 'hood') {
          _camTarget.set(
            playerState.pos.x + Math.sin(playerState.yaw) * 0.8 + shakeX,
            playerState.pos.y + 1.38 + shakeY,
            playerState.pos.z + Math.cos(playerState.yaw) * 0.8
          );
          camera.position.copy(_camTarget);
          _camLook.set(
            playerState.pos.x + Math.sin(playerState.yaw) * 28,
            playerState.pos.y + 1.15,
            playerState.pos.z + Math.cos(playerState.yaw) * 28
          );
          camera.lookAt(_camLook);
        } else {
          const boostDist = isNitroBoosting ? 1.4 : 0;
          const isFar = camMode === 'far';
          const backDist = (camera.aspect < 0.85 ? (isFar ? 14.5 : 10.8) : (isFar ? 13.0 : 9.2)) + boostDist;
          const heightCam = camera.aspect < 0.85 ? (isFar ? 6.4 : 4.8) : (isFar ? 5.6 : 3.9);
          _camTarget.set(
            playerState.pos.x - Math.sin(playerState.yaw) * backDist + shakeX,
            playerState.pos.y + heightCam + shakeY,
            playerState.pos.z - Math.cos(playerState.yaw) * backDist
          );
          camera.position.lerp(_camTarget, 1 - Math.exp(-9.5 * dt));
          _camLook.set(
            playerState.pos.x + Math.sin(playerState.yaw) * 10,
            playerState.pos.y + 1.25,
            playerState.pos.z + Math.cos(playerState.yaw) * 10
          );
          camera.lookAt(_camLook);
        }
      }

      // Telemetry push (~20Hz) in friends mode
      if (
        modeRef.current === 'friends' &&
        curPhase === 'racing' &&
        wsRef.current?.readyState === WebSocket.OPEN &&
        now - lastTelemetryPush > 50
      ) {
        lastTelemetryPush = now;
        const pProgress = playerState.lap - 1 + ((playerState.u + 0.01) % 1);
        wsRef.current.send(
          JSON.stringify({
            type: 'telemetry',
            roomId: activeRoomIdRef.current,
            uid: profileRef.current?.uid,
            name: profileRef.current?.displayName || 'Racer',
            carColor: liveryRef.current.css,
            x: playerState.pos.x,
            y: playerState.pos.y,
            z: playerState.pos.z,
            yaw: playerState.yaw,
            speed: playerState.speed,
            lap: playerState.lap,
            progress: pProgress,
            finishedAtMs: 0,
            nitro: isNitroBoosting,
          })
        );
      }

      // Throttled HUD updates (~10Hz)
      if (now - lastHudUpdate > 100) {
        lastHudUpdate = now;
        const kmh = Math.max(0, Math.round(Math.abs(playerState.speed) * 3.1));
        setHudSpeed(kmh);
        setHudRpmPct(Math.min(100, Math.round(14 + (Math.abs(playerState.speed) / 98) * 86)));
        setHudLap(playerState.lap);
        setHudNitro(Math.round(playerState.nitro));
        setHudFps(currentFps);
        setHudScore(playerState.score);
        setHudCombo(playerState.combo);
        if (curPhase === 'racing') {
          setHudElapsedMs(Math.max(0, now - playerState.startTimeMs));
        }

        // Update Mini-Map Markers
        const markers: MiniMapMarker[] = [
          {
            id: 'player',
            x: playerState.pos.x,
            z: playerState.pos.z,
            css: '#22d3ee',
            isPlayer: true,
          },
          ...activeBots.map((b) => ({
            id: b.id,
            x: b.x,
            z: b.z,
            css: b.css,
            isPlayer: false,
          })),
          ...Array.from(remoteMapRef.current.values()).map((r) => ({
            id: r.uid,
            x: r.x,
            z: r.z,
            css: r.carColor || '#facc15',
            isPlayer: false,
          })),
        ];
        setMiniMarkers(markers);

        // Compute leaderboard rows
        const pProg = playerState.finished
          ? totalLapsRef.current + 1
          : playerState.lap - 1 + ((playerState.u + 0.008) % 1);
        const rows: LeaderboardRow[] = [
          {
            uid: profileRef.current?.uid || 'me',
            name: profileRef.current?.displayName || 'You',
            css: liveryRef.current.css,
            lap: playerState.lap,
            progress: pProg,
            isPlayer: true,
            finished: playerState.finished,
            finishTimeMs: playerState.finishTimeMs,
          },
          ...activeBots.map((b) => ({
            uid: b.id,
            name: b.name,
            css: b.css,
            lap: b.lap,
            progress: b.finished ? totalLapsRef.current + 1 : b.lap - 1 + ((b.u + 0.008) % 1),
            isPlayer: false,
            finished: b.finished,
            finishTimeMs: b.finishTimeMs,
          })),
          ...Array.from(remoteMapRef.current.values()).map((r) => ({
            uid: r.uid,
            name: r.name,
            css: r.carColor || '#38bdf8',
            lap: r.lap,
            progress: r.progress,
            isPlayer: false,
            finished: r.finishedAtMs > 0,
            finishTimeMs: r.finishedAtMs,
          })),
        ];

        rows.sort((a, b) => {
          if (a.finished && b.finished) return a.finishTimeMs - b.finishTimeMs;
          if (a.finished) return -1;
          if (b.finished) return 1;
          return b.progress - a.progress;
        });

        const posIdx = Math.max(0, rows.findIndex((r) => r.isPlayer)) + 1;
        setHudPosition(posIdx);
        setHudTotalRacers(rows.length);
        setStandings(rows);
      }

      renderer.render(scene, camera);
      if (softGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      scene.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        if (m.material) {
          const arr = Array.isArray(m.material) ? m.material : [m.material];
          arr.forEach((mat) => mat.dispose());
        }
      });
      asphaltTex.dispose();
      curbTex.dispose();
      terrainTex.dispose();
      skyTex.dispose();
      envTarget.dispose();
      checkTex.dispose();
      bannerTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, []);

  const startRaceAction = () => {
    playStartGame();
    awardedFinishRef.current = false;
    setRewardMsg(null);
    if (mode === 'friends' && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'start_race', laps: totalLaps }));
    } else {
      setPhase('countdown');
    }
  };

  const resetRaceAction = () => {
    playTap();
    stopEngineAudio();
    if (mode === 'friends' && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'reset_lobby' }));
    }
    setPhase('setup');
  };

  const formatTimer = (ms: number) => {
    const s = Math.floor(ms / 1000);
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    const tenths = Math.floor((ms % 1000) / 100);
    return `${mins}:${String(secs).padStart(2, '0')}.${tenths}`;
  };

  return (
    <div className="relative w-full h-full bg-slate-950 text-white overflow-hidden select-none">
      {/* Live Ultra-HD 3D Circuit Canvas */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {webglError && (
        <div className="absolute inset-0 z-40 flex items-center justify-center p-6 bg-slate-950/90 text-center">
          <div className="max-w-sm rounded-3xl bg-slate-900 border border-rose-500/40 p-6 space-y-3">
            <p className="text-base font-black text-rose-300">Graphics Context Unavailable</p>
            <p className="text-xs text-slate-300">{webglError}</p>
            {onExit && (
              <button
                type="button"
                onClick={onExit}
                className="min-h-[40px] px-5 rounded-xl bg-cyan-500 text-slate-950 text-xs font-black"
              >
                Back to Games
              </button>
            )}
          </div>
        </div>
      )}

      {/* Lobby / Start Menu Modal (no backdrop-blur over WebGL) */}
      {phase === 'setup' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center p-3 pt-14 overflow-y-auto bg-slate-950/75">
          <div className="w-full max-w-xl rounded-3xl bg-slate-900 border border-cyan-500/40 p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2">
                  <span>🏎️</span>
                  Nitro Circuit 3D Ultra-HD
                </h2>
                <p className="text-xs text-slate-300">
                  60 FPS HDR Racing · Drift Combos · AI Rivals or Same-Server Friends
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {highScore > 0 && (
                  <span className="rounded-lg bg-slate-800 border border-slate-700 text-cyan-300 px-2.5 py-1 text-[11px] font-black">
                    Best: {highScore.toLocaleString()}
                  </span>
                )}
                {isNewYearDoubleXpWeek() && (
                  <span className="rounded-lg bg-amber-400 text-slate-950 px-2.5 py-1 text-[11px] font-black">
                    2× New Year EXP
                  </span>
                )}
              </div>
            </div>

            {/* Mode Toggle */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-950 border border-slate-800">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setMode('bots');
                }}
                className={`min-h-[42px] rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition-colors ${
                  mode === 'bots' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Bot className="h-4 w-4" />
                Solo vs AI Bots
              </button>
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setMode('friends');
                }}
                className={`min-h-[42px] rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition-colors ${
                  mode === 'friends' ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Users className="h-4 w-4" />
                Friends Multiplayer Server
              </button>
            </div>

            {/* Car Livery Picker */}
            <div>
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Choose Your Supercar Paint
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {CAR_LIVERIES.map((liv) => {
                  const active = selectedLivery.id === liv.id;
                  return (
                    <button
                      key={liv.id}
                      type="button"
                      onClick={() => {
                        playTap();
                        setSelectedLivery(liv);
                      }}
                      className={`rounded-xl p-2 border text-center transition-all ${
                        active
                          ? 'border-cyan-400 bg-cyan-500/15 ring-2 ring-cyan-400/50'
                          : 'border-slate-700 bg-slate-950 hover:border-slate-500'
                      }`}
                    >
                      <span
                        className="mx-auto block h-5 w-8 rounded-md border border-white/25"
                        style={{ backgroundColor: liv.css }}
                      />
                      <span className="mt-1 block text-[10px] font-bold truncate">{liv.name.split(' ')[0]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Graphics Quality Preset */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-950 border border-slate-800 px-3 py-2">
              <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
                Graphics Quality:
              </span>
              <div className="flex items-center gap-1">
                {(['ultra', 'high', 'performance'] as GraphicsQuality[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => {
                      playTap();
                      setQuality(q);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[10.5px] font-extrabold capitalize transition-colors ${
                      quality === q
                        ? 'bg-cyan-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            {/* Race Settings */}
            {mode === 'bots' ? (
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <span className="block text-[10px] font-bold uppercase text-slate-400 mb-1">AI Rivals</span>
                  <select
                    value={botCount}
                    onChange={(e) => setBotCount(Number(e.target.value))}
                    className="w-full h-10 rounded-xl bg-slate-950 border border-slate-700 px-2.5 text-xs font-bold"
                  >
                    <option value={3}>3 Bots</option>
                    <option value={5}>5 Bots</option>
                    <option value={7}>7 Bots</option>
                  </select>
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Difficulty</span>
                  <select
                    value={botDifficulty}
                    onChange={(e) => setBotDifficulty(e.target.value as 'casual' | 'pro' | 'apex')}
                    className="w-full h-10 rounded-xl bg-slate-950 border border-slate-700 px-2.5 text-xs font-bold"
                  >
                    <option value="casual">Casual</option>
                    <option value="pro">Pro</option>
                    <option value="apex">Apex Legend</option>
                  </select>
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Laps</span>
                  <select
                    value={totalLaps}
                    onChange={(e) => setTotalLaps(Number(e.target.value))}
                    className="w-full h-10 rounded-xl bg-slate-950 border border-slate-700 px-2.5 text-xs font-bold"
                  >
                    <option value={2}>2 Laps</option>
                    <option value={3}>3 Laps</option>
                    <option value={5}>5 Laps</option>
                  </select>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-slate-950 border border-indigo-500/40 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <Wifi className={`h-4 w-4 ${wsConnected ? 'text-emerald-400' : 'text-amber-400'}`} />
                    <span>{wsConnected ? `Connected · Server Room ${activeRoomId}` : 'Connecting to Race Server…'}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      openInviteModal({
                        presetGameId: 'racing3d',
                        presetRoomId: activeRoomId,
                      })
                    }
                    className="h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold inline-flex items-center gap-1"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Invite Friend
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="text-[11px] font-bold text-slate-400">Room Code:</label>
                  <input
                    type="text"
                    maxLength={12}
                    value={roomCodeInput}
                    onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                    className="w-32 h-9 rounded-lg bg-slate-900 border border-slate-700 px-2.5 font-mono text-xs font-bold uppercase"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(activeRoomId).catch(() => {});
                      playTap();
                      setCopiedRoom(true);
                      window.setTimeout(() => setCopiedRoom(false), 1500);
                    }}
                    className="h-9 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copiedRoom ? 'Copied!' : 'Copy'}
                  </button>
                  <label className="ml-auto inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={fillBotsInMp}
                      onChange={(e) => setFillBotsInMp(e.target.checked)}
                      className="rounded"
                    />
                    Add AI Bots
                  </label>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {roomPlayers.length === 0 ? (
                    <span className="text-[11px] text-slate-400">
                      Waiting in grid… share Room Code or click Invite Friend.
                    </span>
                  ) : (
                    roomPlayers.map((p) => (
                      <span
                        key={p.uid}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1 text-[11px] font-bold"
                      >
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: p.carColor }} />
                        <span>{p.name}</span>
                      </span>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Driving Assist & Nitro Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setAutoTurn((p) => !p);
                }}
                className={`p-2.5 rounded-xl border text-left transition-colors flex items-center justify-between ${
                  autoTurn
                    ? 'bg-emerald-500/15 border-emerald-500/50 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-black text-slate-100">
                    <Compass className={`h-4 w-4 ${autoTurn ? 'text-emerald-400' : 'text-slate-500'}`} />
                    <span>Auto-Turn Steering Assist</span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-0.5">Smoothly steers curves & keeps car on track</p>
                </div>
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${autoTurn ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}>
                  {autoTurn ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playTap();
                  setAutoAccelerate((p) => !p);
                }}
                className={`p-2.5 rounded-xl border text-left transition-colors flex items-center justify-between ${
                  autoAccelerate
                    ? 'bg-cyan-500/15 border-cyan-500/50 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-black text-slate-100">
                    <Zap className={`h-4 w-4 ${autoAccelerate ? 'text-cyan-400' : 'text-slate-500'}`} />
                    <span>Auto-Gas + Front Nitro</span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-0.5">Cruises forward; Front / Gas = Nitro Boost!</p>
                </div>
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${autoAccelerate ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}>
                  {autoAccelerate ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-[11px] text-slate-400">
                <span className="text-emerald-300 font-bold">T</span> Auto-Turn ·{' '}
                <span className="text-cyan-300 font-bold">W / Gas</span> Nitro Boost ·{' '}
                <span className="text-slate-200 font-bold">S/Down</span> Brake ·{' '}
                <span className="text-amber-300 font-bold">C</span> Cam ·{' '}
                <span className="text-slate-200 font-bold">Esc</span> Pause
              </p>
              <button
                type="button"
                onClick={startRaceAction}
                className="min-h-[44px] px-6 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 text-white text-sm font-black inline-flex items-center gap-2 shadow-lg active:scale-95"
              >
                <Play className="h-4 w-4 fill-current" />
                {mode === 'friends' ? 'Start Server Race' : 'Start Race'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Countdown Overlay */}
      {phase === 'countdown' && (
        <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center">
          <div className="rounded-3xl bg-slate-950/90 border-2 border-cyan-400 px-12 py-6 text-center shadow-2xl">
            <p className="font-display text-6xl sm:text-7xl font-black tracking-tight text-cyan-300">
              {countdownText}
            </p>
            <p className="mt-1 text-xs font-bold uppercase tracking-widest text-slate-300">Engines Ready</p>
          </div>
        </div>
      )}

      {/* Live Racing Telemetry HUD */}
      {phase === 'racing' && (
        <>
          <div className="pointer-events-none fixed top-14 left-3 right-3 z-20 flex flex-wrap items-start justify-between gap-2">
            {/* Position, Lap, Time, Score/Combo, FPS */}
            <div className="flex flex-col gap-2">
              <div className="rounded-2xl bg-slate-950/88 border border-slate-700 px-3.5 py-2 flex items-center gap-3.5 shadow-lg">
                <div>
                  <p className="text-[9px] font-bold uppercase text-slate-400">Pos</p>
                  <p className="font-display text-lg sm:text-xl font-black text-amber-400 tabular-nums">
                    P{hudPosition}
                    <span className="text-xs text-slate-400">/{hudTotalRacers}</span>
                  </p>
                </div>
                <div className="h-6 w-px bg-slate-800" />
                <div>
                  <p className="text-[9px] font-bold uppercase text-slate-400">Lap</p>
                  <p className="font-display text-lg sm:text-xl font-black text-white tabular-nums">
                    {hudLap}
                    <span className="text-xs text-slate-400">/{totalLaps}</span>
                  </p>
                </div>
                <div className="h-6 w-px bg-slate-800" />
                <div>
                  <p className="text-[9px] font-bold uppercase text-slate-400">Time</p>
                  <p className="font-mono text-xs sm:text-sm font-bold text-cyan-300 tabular-nums">
                    {formatTimer(hudElapsedMs)}
                  </p>
                </div>
                <div className="h-6 w-px bg-slate-800" />
                <div>
                  <p className="text-[9px] font-bold uppercase text-slate-400">Score</p>
                  <p className="font-mono text-xs sm:text-sm font-black text-emerald-300 tabular-nums">
                    {hudScore.toLocaleString()}
                    {hudCombo > 1 ? <span className="ml-1 text-amber-300">×{hudCombo}</span> : ''}
                  </p>
                </div>
              </div>

              {/* 2D Circuit Mini-Map + FPS Pill */}
              <div className="flex items-start gap-2">
                <div className="rounded-2xl bg-slate-950/85 border border-slate-700 p-1.5 shadow-lg">
                  <svg viewBox="-220 -165 440 330" className="w-24 h-18 sm:w-28 sm:h-20">
                    <polygon
                      points={miniMapSvg}
                      fill="none"
                      stroke="#334155"
                      strokeWidth="16"
                      strokeLinejoin="round"
                    />
                    <polygon
                      points={miniMapSvg}
                      fill="none"
                      stroke="#94a3b8"
                      strokeWidth="4"
                      strokeLinejoin="round"
                    />
                    {miniMarkers.map((m) => (
                      <circle
                        key={m.id}
                        cx={m.x}
                        cy={m.z}
                        r={m.isPlayer ? 11 : 8}
                        fill={m.css}
                        stroke="#0f172a"
                        strokeWidth={3}
                      />
                    ))}
                  </svg>
                </div>

                <div className="rounded-xl bg-slate-950/88 border border-slate-700 px-2.5 py-1 text-[10px] font-mono font-bold text-emerald-300 tabular-nums">
                  {hudFps} FPS · {quality.toUpperCase()}
                </div>
              </div>
            </div>

            {/* Right controls + Mini Standings */}
            <div className="flex flex-col items-end gap-2">
              <div className="pointer-events-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCameraMode((p) => (p === 'chase' ? 'hood' : p === 'hood' ? 'far' : 'chase'))}
                  className="h-9 px-2.5 rounded-xl bg-slate-950/90 border border-slate-700 hover:bg-slate-800 text-[11px] font-bold inline-flex items-center gap-1"
                  title="Cycle Camera View (C)"
                >
                  <Camera className="h-3.5 w-3.5 text-cyan-300" />
                  <span className="capitalize">{cameraMode}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    setAutoTurn((p) => {
                      const next = !p;
                      setAssistToast(next ? '⚡ Auto-Turn: ON' : 'Auto-Turn: OFF');
                      window.setTimeout(() => setAssistToast(null), 1800);
                      return next;
                    });
                  }}
                  className={`h-9 px-2.5 rounded-xl border text-[11px] font-black inline-flex items-center gap-1 transition-colors ${
                    autoTurn
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                      : 'bg-slate-950/90 border-slate-700 text-slate-400'
                  }`}
                  title="Toggle Auto-Turn (T)"
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>{autoTurn ? 'Auto-Turn' : 'Manual'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    setAutoAccelerate((p) => {
                      const next = !p;
                      setAssistToast(next ? '🚀 Auto-Gas + Front Nitro: ON' : 'Auto-Gas: OFF');
                      window.setTimeout(() => setAssistToast(null), 1800);
                      return next;
                    });
                  }}
                  className={`h-9 px-2.5 rounded-xl border text-[11px] font-black inline-flex items-center gap-1 transition-colors ${
                    autoAccelerate
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                      : 'bg-slate-950/90 border-slate-700 text-slate-400'
                  }`}
                  title="Toggle Auto-Gas & Front-Nitro (Y)"
                >
                  <Zap className="h-3.5 w-3.5" />
                  <span>{autoAccelerate ? 'Auto-Gas' : 'Manual Gas'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLocalMuted((m) => !m)}
                  className="h-9 w-9 rounded-xl bg-slate-950/90 border border-slate-700 hover:bg-slate-800 flex items-center justify-center"
                  title="Mute/Unmute Engine Audio (M)"
                >
                  {localMuted ? <VolumeX className="h-4 w-4 text-slate-400" /> : <Volume2 className="h-4 w-4 text-cyan-300" />}
                </button>
                <button
                  type="button"
                  onClick={() => setPhase('paused')}
                  className="h-9 w-9 rounded-xl bg-slate-950/90 border border-slate-700 hover:bg-slate-800 flex items-center justify-center"
                  title="Pause Race (Esc)"
                >
                  <Pause className="h-4 w-4 text-amber-300" />
                </button>
              </div>

              <div className="hidden sm:flex flex-col gap-1 rounded-2xl bg-slate-950/85 border border-slate-700 px-3 py-2 min-w-[165px]">
                {standings.slice(0, 4).map((r, i) => (
                  <div
                    key={r.uid}
                    className={`flex items-center justify-between gap-2 text-[11px] font-bold ${
                      r.isPlayer ? 'text-cyan-300' : 'text-slate-300'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <span className="text-slate-400 w-4">{i + 1}.</span>
                      <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: r.css }} />
                      <span className="truncate max-w-[92px]">{r.name}</span>
                    </span>
                    <span className="text-[10px] text-slate-400">L{r.lap}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Boost / Auto-Fallback Toast */}
          {(boostToast || autoFallbackNotice) && (
            <div className="pointer-events-none fixed top-32 left-1/2 -translate-x-1/2 z-30 rounded-xl bg-slate-950/92 border border-cyan-400/60 px-4 py-1.5 text-xs font-black text-cyan-300 shadow-lg">
              {boostToast || autoFallbackNotice}
            </div>
          )}

          {/* Speedometer, RPM & Nitro Gauge + Respawn button */}
          <div className="pointer-events-none fixed bottom-24 sm:bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 rounded-2xl bg-slate-950/90 border border-slate-700 px-4 py-2 shadow-xl">
            <div className="flex items-center gap-2">
              <Gauge className="h-4 w-4 text-cyan-400" />
              <span className="font-display text-2xl font-black tabular-nums text-white">{hudSpeed}</span>
              <div className="flex flex-col">
                <span className="text-[9px] font-bold text-slate-400 leading-none">KM/H</span>
                <div className="mt-1 h-1 w-10 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full ${hudRpmPct > 85 ? 'bg-rose-500' : 'bg-amber-400'}`}
                    style={{ width: `${hudRpmPct}%` }}
                  />
                </div>
              </div>
            </div>
            <div className="h-6 w-px bg-slate-800" />
            <div className="w-24 sm:w-28 space-y-1">
              <div className="flex items-center justify-between text-[9px] font-bold uppercase text-cyan-300">
                <span className="inline-flex items-center gap-0.5">
                  <Zap className="h-3 w-3" /> Nitro
                </span>
                <span>{hudNitro}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-cyan-400 to-blue-500" style={{ width: `${hudNitro}%` }} />
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                controlsRef.current.resetRequested = true;
              }}
              className="pointer-events-auto h-8 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold inline-flex items-center gap-1"
              title="Recover car to track (R)"
            >
              <RotateCcw className="h-3 w-3" />
              Track
            </button>
          </div>

          {/* Mobile & Touch Controls */}
          <div className="pointer-events-none fixed bottom-3 left-3 right-3 z-20 flex items-end justify-between gap-2 sm:opacity-85">
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onPointerDown={() => (controlsRef.current.left = true)}
                onPointerUp={() => (controlsRef.current.left = false)}
                onPointerLeave={() => (controlsRef.current.left = false)}
                onPointerCancel={() => (controlsRef.current.left = false)}
                className="h-14 w-16 rounded-2xl bg-slate-900/90 border border-slate-600 active:bg-cyan-600 text-lg font-black shadow-lg"
                aria-label="Steer Left"
              >
                ◀
              </button>
              <button
                type="button"
                onPointerDown={() => (controlsRef.current.right = true)}
                onPointerUp={() => (controlsRef.current.right = false)}
                onPointerLeave={() => (controlsRef.current.right = false)}
                onPointerCancel={() => (controlsRef.current.right = false)}
                className="h-14 w-16 rounded-2xl bg-slate-900/90 border border-slate-600 active:bg-cyan-600 text-lg font-black shadow-lg"
                aria-label="Steer Right"
              >
                ▶
              </button>
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onPointerDown={() => (controlsRef.current.nitro = true)}
                onPointerUp={() => (controlsRef.current.nitro = false)}
                onPointerLeave={() => (controlsRef.current.nitro = false)}
                onPointerCancel={() => (controlsRef.current.nitro = false)}
                className="h-14 px-4 rounded-2xl bg-cyan-600/95 border border-cyan-300 active:scale-95 text-xs font-black text-slate-950 shadow-lg"
              >
                NITRO
              </button>
              <button
                type="button"
                onPointerDown={() => (controlsRef.current.brake = true)}
                onPointerUp={() => (controlsRef.current.brake = false)}
                onPointerLeave={() => (controlsRef.current.brake = false)}
                onPointerCancel={() => (controlsRef.current.brake = false)}
                className="h-14 px-4 rounded-2xl bg-rose-700/95 border border-rose-400 active:scale-95 text-xs font-black shadow-lg"
              >
                BRAKE
              </button>
              <button
                type="button"
                onPointerDown={() => {
                  controlsRef.current.throttle = true;
                  ensureEngineAudio();
                }}
                onPointerUp={() => (controlsRef.current.throttle = false)}
                onPointerLeave={() => (controlsRef.current.throttle = false)}
                onPointerCancel={() => (controlsRef.current.throttle = false)}
                className={`h-16 w-24 rounded-2xl ${
                  autoAccelerate
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-600 border-2 border-cyan-300 text-white shadow-cyan-500/30'
                    : 'bg-emerald-600/95 border border-emerald-300 text-white'
                } active:scale-95 text-xs font-black shadow-lg flex flex-col items-center justify-center`}
              >
                <span>{autoAccelerate ? 'NITRO 🚀' : 'GAS ⚡'}</span>
                {autoAccelerate && <span className="text-[8px] text-cyan-200 uppercase font-bold tracking-tight">Auto-Drive</span>}
              </button>
            </div>
          </div>
        </>
      )}

      {/* Pause Overlay (Esc) */}
      {phase === 'paused' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/80">
          <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-cyan-400/40 p-6 text-center space-y-4 shadow-2xl">
            <h2 className="font-display text-2xl font-black text-white">Race Paused</h2>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setPhase('racing')}
                className="min-h-[44px] rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black"
              >
                Resume Race (Esc)
              </button>
              <button
                type="button"
                onClick={resetRaceAction}
                className="min-h-[42px] rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold"
              >
                Restart / Pit Setup
              </button>
              {onExit && (
                <button
                  type="button"
                  onClick={onExit}
                  className="min-h-[42px] rounded-xl bg-rose-950/60 border border-rose-700/60 hover:bg-rose-900/60 text-xs font-bold text-rose-200"
                >
                  Exit Arena
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Checkered Flag / Finish Modal */}
      {phase === 'finished' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/80">
          <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-amber-400/50 p-6 text-center space-y-4 shadow-2xl">
            <div className="mx-auto h-14 w-14 rounded-2xl bg-amber-400/20 text-amber-300 flex items-center justify-center">
              <Trophy className="h-8 w-8" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-black text-white flex items-center justify-center gap-2">
                <Flag className="h-5 w-5 text-emerald-400" />
                Finished P{hudPosition}!
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Time: <span className="font-mono font-bold text-cyan-300">{formatTimer(hudElapsedMs)}</span> · Score:{' '}
                <span className="font-mono font-bold text-emerald-300">{hudScore.toLocaleString()}</span>
              </p>
              {rewardMsg && (
                <p className="mt-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 px-3 py-1.5 text-xs font-bold text-emerald-200">
                  {rewardMsg}
                </p>
              )}
            </div>

            <div className="space-y-1.5 text-left max-h-48 overflow-y-auto">
              {standings.map((r, i) => (
                <div
                  key={r.uid}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold ${
                    r.isPlayer ? 'bg-cyan-500/20 border border-cyan-400/50 text-white' : 'bg-slate-950 text-slate-300'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="font-mono text-amber-300 w-5">#{i + 1}</span>
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: r.css }} />
                    <span>{r.name}</span>
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {r.finished && r.finishTimeMs > 0 ? formatTimer(r.finishTimeMs) : `Lap ${r.lap}`}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={resetRaceAction}
                className="flex-1 min-h-[42px] rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black"
              >
                Race Again / Pit
              </button>
              {onExit && (
                <button
                  type="button"
                  onClick={onExit}
                  className="min-h-[42px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold"
                >
                  Exit
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
