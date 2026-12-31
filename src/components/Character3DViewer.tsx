import React, { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import * as THREE from 'three';
import { createArenaRenderer, createRadialGlowTexture } from '../lib/threeSetup';
import { playEmoteBeat } from '../lib/sounds';
import { FpsBadge, useFpsMeter } from './GameViewportShell';

export type CharacterGender = 'male' | 'female';
export type HairStyleId = 'spiky' | 'short' | 'ponytail' | 'bob' | 'long' | 'mohawk';
export type GearId = 'none' | 'wings' | 'katana' | 'crown' | 'cape' | 'aura';
export type EmoteId =
  | 'idle'
  | 'victory_dance'
  | 'booyah_wave'
  | 'flex'
  | 'martial_kick'
  | 'backflip'
  | 'throne_sit'
  | 'clap'
  | 'salute'
  | 'laugh'
  | 'pushups'
  | 'moonwalk'
  | 'dab';

export interface CharacterConfig {
  gender: CharacterGender;
  skinHex: string;
  hairStyle: HairStyleId;
  hairHex: string;
  eyeHex: string;
  outfitHex: string;
  accentHex: string;
  pantsHex: string;
  shoeHex: string;
  gear: GearId;
  build: number; // 0.85..1.18
  emote: EmoteId;
}

export const EMOTE_LIST: Array<{
  id: EmoteId;
  label: string;
  emoji: string;
  sound: 'hype' | 'martial' | 'royal' | 'laugh';
}> = [
  { id: 'idle', label: 'Hero Stance', emoji: '🧍', sound: 'hype' },
  { id: 'victory_dance', label: 'Victory Dance', emoji: '🕺', sound: 'hype' },
  { id: 'booyah_wave', label: 'Booyah Wave', emoji: '👋', sound: 'hype' },
  { id: 'flex', label: 'Power Flex', emoji: '💪', sound: 'martial' },
  { id: 'martial_kick', label: 'Martial Kick', emoji: '🥋', sound: 'martial' },
  { id: 'backflip', label: '360 Backflip', emoji: '🤸', sound: 'martial' },
  { id: 'throne_sit', label: 'Throne Pose', emoji: '👑', sound: 'royal' },
  { id: 'clap', label: 'Champion Clap', emoji: '👏', sound: 'hype' },
  { id: 'salute', label: 'Booyah Salute', emoji: '🫡', sound: 'royal' },
  { id: 'laugh', label: 'ROFL Laugh', emoji: '😂', sound: 'laugh' },
  { id: 'pushups', label: 'Pushups', emoji: '🔥', sound: 'martial' },
  { id: 'moonwalk', label: 'Moonwalk', emoji: '✨', sound: 'hype' },
  { id: 'dab', label: 'Legend Dab', emoji: '⚡', sound: 'hype' },
];

export interface Character3DViewerHandle {
  captureSnapshot: () => string | null;
}

function makeIrisTexture(hex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.ellipse(64, 64, 58, 50, 0, 0, Math.PI * 2);
  ctx.fill();
  // Soft eyelid shadow
  ctx.fillStyle = 'rgba(15,23,42,0.16)';
  ctx.fillRect(0, 0, 128, 30);
  // Colored iris gradient
  const grad = ctx.createRadialGradient(64, 68, 6, 64, 68, 38);
  grad.addColorStop(0, '#09090b');
  grad.addColorStop(0.32, '#0f172a');
  grad.addColorStop(0.6, hex);
  grad.addColorStop(1, '#020617');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(64, 68, 34, 38, 0, 0, Math.PI * 2);
  ctx.fill();
  // Specular highlights
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(50, 50, 10, 12, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(78, 82, 5.5, 0, Math.PI * 2);
  ctx.fill();
  // Crisp lash line
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(64, 70, 52, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const Character3DViewer = forwardRef<
  Character3DViewerHandle,
  { config: CharacterConfig; className?: string }
>(function Character3DViewer({ config, className = '' }, ref) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const configRef = useRef<CharacterConfig>(config);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const emoteStartRef = useRef(0);
  const prevEmoteRef = useRef<EmoteId>(config.emote);
  const fps = useFpsMeter(true);

  useEffect(() => {
    configRef.current = config;
    if (config.emote !== prevEmoteRef.current) {
      prevEmoteRef.current = config.emote;
      emoteStartRef.current = performance.now();
      const meta = EMOTE_LIST.find((e) => e.id === config.emote);
      if (config.emote !== 'idle' && meta) {
        playEmoteBeat(meta.sound);
      }
    }
  }, [config]);

  useImperativeHandle(ref, () => ({
    captureSnapshot: () => {
      const renderer = rendererRef.current;
      const scene = sceneRef.current;
      const camera = cameraRef.current;
      if (!renderer || !scene || !camera) return null;
      try {
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL('image/png');
      } catch {
        return null;
      }
    },
  }));

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const handle = createArenaRenderer(mount, {
      bgColor: 0x070d1f,
      fogColor: 0x070d1f,
      fogNear: 10,
      fogFar: 26,
      fov: 38,
    });
    const { scene, camera, renderer } = handle;
    rendererRef.current = renderer;
    sceneRef.current = scene;
    cameraRef.current = camera;

    // 3-point studio lighting with warm/cool contrast
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e1b4b, 1.1);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff7ed, 2.35);
    key.position.set(4, 7.5, 6);
    key.castShadow = !handle.isSoftwareGl;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x22d3ee, 1.5);
    rim.position.set(-5, 4.5, -4);
    scene.add(rim);
    const goldRim = new THREE.DirectionalLight(0xfbbf24, 0.9);
    goldRim.position.set(4, 2.5, -5);
    scene.add(goldRim);

    // Sculpted double-tier metallic studio pedestal + holographic rings
    const pedBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.52, 1.72, 0.16, 48),
      new THREE.MeshPhysicalMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.22, clearcoat: 0.9 })
    );
    pedBase.position.y = -0.22;
    pedBase.receiveShadow = true;
    scene.add(pedBase);

    const pedTop = new THREE.Mesh(
      new THREE.CylinderGeometry(1.32, 1.44, 0.14, 48),
      new THREE.MeshPhysicalMaterial({ color: 0x1e293b, metalness: 0.78, roughness: 0.18, clearcoat: 1.0 })
    );
    pedTop.position.y = -0.07;
    pedTop.receiveShadow = true;
    scene.add(pedTop);

    const pedGlowRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.34, 0.032, 14, 64),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x06b6d4,
        emissiveIntensity: 1.8,
        roughness: 0.2,
      })
    );
    pedGlowRing.rotation.x = Math.PI / 2;
    pedGlowRing.position.y = 0.01;
    scene.add(pedGlowRing);

    const pedGoldRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.55, 0.018, 10, 64),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.0,
        metalness: 0.92,
        roughness: 0.18,
      })
    );
    pedGoldRing.rotation.x = Math.PI / 2;
    pedGoldRing.position.y = -0.14;
    scene.add(pedGoldRing);

    // Contact shadow plane directly under feet
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 1.9),
      new THREE.MeshBasicMaterial({
        map: createRadialGlowTexture('rgba(0,0,0,0.65)', 'rgba(0,0,0,0.22)'),
        transparent: true,
        depthWrite: false,
        opacity: 0.85,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.015;
    scene.add(contactShadow);

    // Ambient floating energy particles
    const particleCount = 42;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 1.05 + Math.random() * 1.1;
      pPositions[i * 3] = Math.cos(ang) * rad;
      pPositions[i * 3 + 1] = 0.1 + Math.random() * 2.7;
      pPositions[i * 3 + 2] = Math.sin(ang) * rad;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: config.accentHex,
      size: 0.055,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // ===== SCULPTED NON-BLOCKY HUMANOID RIG =====
    const root = new THREE.Group();
    scene.add(root);

    const hipPivot = new THREE.Group();
    hipPivot.position.y = 1.0;
    root.add(hipPivot);

    const isFemale = config.gender === 'female';
    const b = config.build;

    const skinMat = new THREE.MeshPhysicalMaterial({
      color: config.skinHex,
      roughness: 0.56,
      metalness: 0.02,
      sheen: 0.25,
      sheenRoughness: 0.65,
    });
    const hairMat = new THREE.MeshPhysicalMaterial({
      color: config.hairHex,
      roughness: 0.34,
      metalness: 0.12,
      sheen: 0.55,
      sheenRoughness: 0.35,
      sheenColor: new THREE.Color(0xffffff),
    });
    const outfitMat = new THREE.MeshPhysicalMaterial({
      color: config.outfitHex,
      roughness: 0.42,
      metalness: 0.18,
      clearcoat: 0.3,
    });
    const accentMat = new THREE.MeshPhysicalMaterial({
      color: config.accentHex,
      emissive: config.accentHex,
      emissiveIntensity: 0.38,
      roughness: 0.22,
      metalness: 0.72,
      clearcoat: 0.8,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: config.pantsHex,
      roughness: 0.72,
      metalness: 0.05,
    });
    const shoeMat = new THREE.MeshPhysicalMaterial({
      color: config.shoeHex,
      roughness: 0.28,
      metalness: 0.32,
      clearcoat: 0.75,
    });
    const soleMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.5,
      metalness: 0.1,
    });
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.92,
      roughness: 0.18,
    });

    // Sculpted Pelvis / Hips
    const pelvis = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.16 * b, isFemale ? 0.28 * b : 0.22 * b, 10, 18),
      pantsMat
    );
    pelvis.rotation.z = Math.PI / 2;
    pelvis.scale.set(1, 1, 0.72);
    pelvis.castShadow = true;
    hipPivot.add(pelvis);

    if (isFemale) {
      const skirt = new THREE.Mesh(
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.24 * b, 0.1),
            new THREE.Vector2(0.32 * b, -0.05),
            new THREE.Vector2(0.45 * b, -0.26),
            new THREE.Vector2(0.48 * b, -0.34),
          ],
          28
        ),
        outfitMat
      );
      skirt.position.y = 0.02;
      skirt.castShadow = true;
      hipPivot.add(skirt);
    }

    // Tactical Belt + Metallic Buckle
    const belt = new THREE.Mesh(
      new THREE.TorusGeometry((isFemale ? 0.24 : 0.265) * b, 0.036, 10, 28),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.55 })
    );
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1.08, 0.72, 1);
    belt.position.y = 0.08;
    hipPivot.add(belt);

    const buckle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 6), accentMat);
    buckle.rotation.x = Math.PI / 2;
    buckle.position.set(0, 0.08, 0.21 * b);
    hipPivot.add(buckle);

    // Sculpted Torso using LatheGeometry for athletic silhouette
    const torsoPivot = new THREE.Group();
    torsoPivot.position.y = 0.1;
    hipPivot.add(torsoPivot);

    const torsoPts = isFemale
      ? [
          new THREE.Vector2(0.19 * b, 0),
          new THREE.Vector2(0.18 * b, 0.16),
          new THREE.Vector2(0.24 * b, 0.34),
          new THREE.Vector2(0.265 * b, 0.48),
          new THREE.Vector2(0.24 * b, 0.62),
          new THREE.Vector2(0.13 * b, 0.69),
        ]
      : [
          new THREE.Vector2(0.21 * b, 0),
          new THREE.Vector2(0.23 * b, 0.18),
          new THREE.Vector2(0.285 * b, 0.42),
          new THREE.Vector2(0.32 * b, 0.58),
          new THREE.Vector2(0.26 * b, 0.69),
          new THREE.Vector2(0.14 * b, 0.72),
        ];
    const chest = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 28), outfitMat);
    chest.scale.set(1.08, 1, 0.68);
    chest.castShadow = true;
    torsoPivot.add(chest);

    // Futuristic jacket collar + glowing chest core strip
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.165, 0.048, 12, 24, Math.PI * 1.45),
      accentMat
    );
    collar.rotation.x = Math.PI / 2;
    collar.rotation.z = Math.PI * 0.78;
    collar.position.set(0, 0.67, -0.02);
    torsoPivot.add(collar);

    const chestTrim = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.36, 8, 12), accentMat);
    chestTrim.position.set(0, 0.38, 0.19 * b);
    torsoPivot.add(chestTrim);

    const coreEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), metalMat);
    coreEmblem.scale.set(1, 1.15, 0.5);
    coreEmblem.position.set(0, 0.47, 0.215 * b);
    torsoPivot.add(coreEmblem);

    // Sculpted Shoulder Armor Pads
    [-1, 1].forEach((side) => {
      const pad = new THREE.Mesh(
        new THREE.SphereGeometry(isFemale ? 0.125 : 0.155, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.6),
        accentMat
      );
      pad.position.set(side * (isFemale ? 0.27 : 0.33) * b, 0.59, 0);
      pad.rotation.z = side * -0.45;
      torsoPivot.add(pad);
    });

    // Head Pivot with Neck, Smooth Face, Anime Irises, Ears & Layered Hair
    const headPivot = new THREE.Group();
    headPivot.position.y = 0.74;
    torsoPivot.add(headPivot);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.105, 0.16, 16), skinMat);
    neck.position.y = 0.04;
    headPivot.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.245, 28, 24), skinMat);
    head.scale.set(0.94, 1.07, 0.96);
    head.position.y = 0.31;
    head.castShadow = true;
    headPivot.add(head);

    // Ears
    [-1, 1].forEach((s) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), skinMat);
      ear.scale.set(0.45, 1.1, 0.75);
      ear.position.set(s * 0.228, 0.3, -0.02);
      headPivot.add(ear);
    });

    // Expressive eyes using smooth sclera sphere + crisp textured iris disc
    const irisTex = makeIrisTexture(config.eyeHex);
    const scleraMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.12, clearcoat: 1.0 });
    const crispEyeGeo = new THREE.CircleGeometry(0.056, 22);
    const crispEyeMat = new THREE.MeshBasicMaterial({ map: irisTex });
    [-1, 1].forEach((s) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 14), scleraMat);
      eye.scale.set(1.0, 0.9, 0.45);
      eye.position.set(s * 0.086, 0.32, 0.212);
      headPivot.add(eye);
      const cEye = new THREE.Mesh(crispEyeGeo, crispEyeMat);
      cEye.position.set(s * 0.086, 0.32, 0.244);
      cEye.rotation.y = s * 0.16;
      headPivot.add(cEye);
      // Brow
      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.065, 4, 8), hairMat);
      brow.rotation.z = Math.PI / 2 + s * -0.1;
      brow.position.set(s * 0.088, 0.408, 0.222);
      headPivot.add(brow);
    });

    // Subtle nose + confident smile
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.06, 8), skinMat);
    nose.rotation.x = Math.PI * 0.42;
    nose.position.set(0, 0.265, 0.246);
    headPivot.add(nose);

    const smile = new THREE.Mesh(
      new THREE.TorusGeometry(0.044, 0.0085, 8, 16, Math.PI * 0.8),
      new THREE.MeshBasicMaterial({ color: 0x9f1239 })
    );
    smile.rotation.z = Math.PI * 1.1;
    smile.position.set(0, 0.22, 0.224);
    headPivot.add(smile);

    // Layered Hair Cap + Sculpted Strands
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.262, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat
    );
    hairCap.scale.set(0.96, 1.06, 1.0);
    hairCap.position.set(0, 0.335, -0.015);
    headPivot.add(hairCap);

    // Front swept bangs
    for (let i = -2; i <= 2; i++) {
      const bang = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.19, 10), hairMat);
      bang.position.set(i * 0.068, 0.47 - Math.abs(i) * 0.015, 0.19 - Math.abs(i) * 0.025);
      bang.rotation.x = 2.45;
      bang.rotation.z = i * -0.18;
      headPivot.add(bang);
    }

    if (config.hairStyle === 'spiky') {
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.28, 10), hairMat);
        spike.position.set(Math.sin(ang) * 0.15, 0.58, Math.cos(ang) * 0.13 - 0.04);
        spike.rotation.z = -Math.sin(ang) * 0.65;
        spike.rotation.x = Math.cos(ang) * 0.45 - 0.2;
        headPivot.add(spike);
      }
    } else if (config.hairStyle === 'mohawk') {
      for (let i = -2; i <= 2; i++) {
        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.32, 8), hairMat);
        fin.position.set(0, 0.62 - Math.abs(i) * 0.04, i * 0.085 - 0.03);
        fin.rotation.x = i * -0.25;
        headPivot.add(fin);
      }
    } else if (config.hairStyle === 'ponytail') {
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.42, 10, 14), hairMat);
      tail.position.set(0, 0.36, -0.32);
      tail.rotation.x = 0.42;
      headPivot.add(tail);
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.02, 8, 18), accentMat);
      tie.position.set(0, 0.46, -0.22);
      headPivot.add(tie);
    } else if (config.hairStyle === 'bob') {
      const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 0.3, 20), hairMat);
      bob.position.set(0, 0.28, -0.05);
      headPivot.add(bob);
    } else if (config.hairStyle === 'long') {
      const flow = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.56, 10, 18), hairMat);
      flow.scale.set(1.06, 1, 0.52);
      flow.position.set(0, 0.14, -0.17);
      headPivot.add(flow);
    }

    // ===== ARTICULATED ARMS (Shoulder -> Upper -> Elbow -> Forearm -> Hand) =====
    const makeArm = (side: -1 | 1) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * (isFemale ? 0.31 : 0.37) * b, 0.56, 0);
      torsoPivot.add(shoulder);

      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.076 * b, 0.28, 10, 14), outfitMat);
      upper.position.y = -0.16;
      upper.castShadow = true;
      shoulder.add(upper);

      const elbow = new THREE.Group();
      elbow.position.y = -0.34;
      shoulder.add(elbow);

      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.064 * b, 0.25, 10, 14), skinMat);
      forearm.position.y = -0.15;
      forearm.castShadow = true;
      elbow.add(forearm);

      const gauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.072 * b, 0.064 * b, 0.11, 14), accentMat);
      gauntlet.position.y = -0.22;
      elbow.add(gauntlet);

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.068 * b, 14, 12), skinMat);
      hand.position.y = -0.31;
      elbow.add(hand);

      return { shoulder, elbow };
    };
    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);

    // ===== ARTICULATED LEGS (Hip -> Thigh -> Knee -> Shin -> Sneaker) =====
    const makeLeg = (side: -1 | 1) => {
      const hip = new THREE.Group();
      hip.position.set(side * (isFemale ? 0.13 : 0.155) * b, -0.04, 0);
      hipPivot.add(hip);

      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.1 * b, 0.36, 10, 16), pantsMat);
      thigh.position.y = -0.23;
      thigh.castShadow = true;
      hip.add(thigh);

      const knee = new THREE.Group();
      knee.position.y = -0.46;
      hip.add(knee);

      const kneePad = new THREE.Mesh(new THREE.SphereGeometry(0.088 * b, 12, 10), accentMat);
      kneePad.scale.set(0.95, 0.9, 0.65);
      kneePad.position.set(0, 0, 0.075);
      knee.add(kneePad);

      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.085 * b, 0.34, 10, 16), pantsMat);
      shin.position.y = -0.22;
      shin.castShadow = true;
      knee.add(shin);

      // Sculpted futuristic sneaker
      const shoeGroup = new THREE.Group();
      shoeGroup.position.set(0, -0.45, 0.06);
      const shoeUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.085 * b, 0.17, 8, 14), shoeMat);
      shoeUpper.rotation.x = Math.PI / 2;
      shoeUpper.scale.set(1, 1, 0.72);
      shoeGroup.add(shoeUpper);
      const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.095 * b, 0.1 * b, 0.04, 14), soleMat);
      sole.scale.set(0.95, 1, 1.42);
      sole.position.y = -0.055;
      shoeGroup.add(sole);
      knee.add(shoeGroup);

      return { hip, knee };
    };
    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);

    // ===== LEGENDARY GEAR ATTACHMENTS =====
    const gearGroup = new THREE.Group();
    torsoPivot.add(gearGroup);
    let auraRing: THREE.Mesh | null = null;
    if (config.gear === 'wings') {
      [-1, 1].forEach((side) => {
        const wing = new THREE.Group();
        wing.position.set(side * 0.14, 0.48, -0.22);
        for (let i = 0; i < 4; i++) {
          const feather = new THREE.Mesh(
            new THREE.ConeGeometry(0.11 - i * 0.015, 0.85 - i * 0.12, 6),
            accentMat
          );
          feather.scale.set(1.2, 1, 0.18);
          feather.position.set(side * (0.28 + i * 0.12), 0.18 - i * 0.16, -i * 0.04);
          feather.rotation.z = side * -(0.85 + i * 0.2);
          wing.add(feather);
        }
        gearGroup.add(wing);
      });
    } else if (config.gear === 'katana') {
      const sheath = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 1.45, 10), new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.2, metalness: 0.8 }));
      sheath.position.set(0, 0.44, -0.24);
      sheath.rotation.z = 0.62;
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.34, 10), accentMat);
      hilt.position.set(-0.49, 1.07, -0.24);
      hilt.rotation.z = 0.62;
      gearGroup.add(sheath, hilt);
    } else if (config.gear === 'crown') {
      const crownBase = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 10, 24), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.95, roughness: 0.14, emissive: 0xd97706, emissiveIntensity: 0.35 }));
      crownBase.rotation.x = Math.PI / 2;
      crownBase.position.y = 0.59;
      headPivot.add(crownBase);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const pt = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.17, 6), new THREE.MeshStandardMaterial({ color: 0xfde047, metalness: 0.95, roughness: 0.12 }));
        pt.position.set(Math.cos(a) * 0.21, 0.68, Math.sin(a) * 0.21);
        headPivot.add(pt);
      }
    } else if (config.gear === 'cape') {
      const cape = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.58, 1.38, 18, 1, true, Math.PI * 0.65, Math.PI * 0.7),
        new THREE.MeshPhysicalMaterial({ color: config.accentHex, side: THREE.DoubleSide, roughness: 0.6, sheen: 0.8 })
      );
      cape.position.set(0, -0.02, -0.04);
      gearGroup.add(cape);
    } else if (config.gear === 'aura') {
      auraRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.88, 0.03, 12, 48),
        new THREE.MeshBasicMaterial({ color: config.accentHex })
      );
      auraRing.position.set(0, 0.38, 0);
      gearGroup.add(auraRing);
    }

    // Orbit Drag controls (smooth damping)
    let targetYaw = 0.25;
    let currentYaw = 0.25;
    let dragging = false;
    let lastX = 0;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      targetYaw += (e.clientX - lastX) * 0.014;
      lastX = e.clientX;
    };
    const onUp = () => {
      dragging = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    camera.position.set(0, 1.48, 4.15);
    camera.lookAt(0, 1.08, 0);

    const resizeObs = new ResizeObserver(() => {
      handle.resize(mount.clientWidth, mount.clientHeight);
    });
    resizeObs.observe(mount);

    let last = performance.now();
    let disposed = false;

    const animate = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now * 0.001;
      const emote = configRef.current.emote;

      // Idle gentle turntable
      if (!dragging && emote === 'idle') {
        targetYaw += dt * 0.28;
      }
      currentYaw = THREE.MathUtils.damp(currentYaw, targetYaw, 8, dt);
      root.rotation.y = currentYaw;
      pedGlowRing.rotation.z = t * 0.45;
      particles.rotation.y = t * 0.18;
      if (auraRing) {
        auraRing.rotation.x = t * 1.4;
        auraRing.rotation.y = t * 0.9;
      }

      // Target pose variables (damped for silky 60fps transitions)
      let hipY = 1.0;
      let rootRotX = 0;
      let rootRotYOff = 0;
      let torsoRotX = 0;
      let torsoRotZ = 0;
      let headRotX = 0;
      let headRotY = Math.sin(t * 0.9) * 0.06;
      let lShX = 0, lShZ = -0.14, lElX = -0.12;
      let rShX = 0, rShZ = 0.14, rElX = -0.12;
      let lHipX = 0, lKnX = 0, rHipX = 0, rKnX = 0;

      if (emote === 'idle') {
        hipY = 1.0 + Math.sin(t * 2.2) * 0.022;
        torsoRotX = Math.sin(t * 2.2) * 0.03;
        lShZ = -0.16 - Math.sin(t * 2.2) * 0.03;
        rShZ = 0.16 + Math.sin(t * 2.2) * 0.03;
      } else if (emote === 'victory_dance') {
        hipY = 1.0 + Math.abs(Math.sin(t * 7.5)) * 0.16;
        torsoRotZ = Math.sin(t * 3.75) * 0.18;
        lShX = -2.2 + Math.sin(t * 7.5) * 0.55;
        rShX = -2.2 - Math.sin(t * 7.5) * 0.55;
        lShZ = -0.55;
        rShZ = 0.55;
        lHipX = Math.sin(t * 7.5) * 0.42;
        rHipX = -Math.sin(t * 7.5) * 0.42;
        lKnX = Math.max(0, -lHipX) * 0.8;
        rKnX = Math.max(0, -rHipX) * 0.8;
      } else if (emote === 'booyah_wave') {
        hipY = 1.0 + Math.sin(t * 3.2) * 0.03;
        rShX = -2.55;
        rShZ = 0.4 + Math.sin(t * 11) * 0.25;
        rElX = -0.45 + Math.sin(t * 11) * 0.28;
        lShZ = -0.25;
        headRotY = -0.12 + Math.sin(t * 3.2) * 0.08;
      } else if (emote === 'flex') {
        hipY = 0.96;
        torsoRotX = -0.1;
        lShZ = -1.45;
        rShZ = 1.45;
        lShX = -0.35;
        rShX = -0.35;
        lElX = -1.65 - Math.sin(t * 6) * 0.18;
        rElX = -1.65 - Math.sin(t * 6) * 0.18;
        lHipX = -0.18;
        rHipX = -0.18;
        lKnX = 0.28;
        rKnX = 0.28;
      } else if (emote === 'martial_kick') {
        const phase = (t * 2.1) % (Math.PI * 2);
        const kick = Math.max(0, Math.sin(phase));
        torsoRotX = -0.25 * kick;
        rHipX = -1.45 * kick;
        rKnX = 0.15;
        lKnX = 0.2 * kick;
        lShX = -0.8;
        rShX = -0.95;
        lElX = -1.2;
        rElX = -1.2;
        hipY = 1.0 + kick * 0.08;
      } else if (emote === 'backflip') {
        const cycle = (t * 1.15) % 1.0;
        const airborne = Math.sin(cycle * Math.PI);
        hipY = 1.0 + airborne * 1.15;
        rootRotX = -cycle * Math.PI * 2;
        lShX = -1.2;
        rShX = -1.2;
        lHipX = -0.75 * airborne;
        rHipX = -0.75 * airborne;
        lKnX = 1.3 * airborne;
        rKnX = 1.3 * airborne;
      } else if (emote === 'throne_sit') {
        hipY = 0.72 + Math.sin(t * 1.8) * 0.015;
        lHipX = -1.25;
        rHipX = -1.1;
        lKnX = 1.3;
        rKnX = 1.25;
        torsoRotX = -0.12;
        rShX = -0.65;
        rElX = -1.1;
        lShZ = -0.45;
      } else if (emote === 'clap') {
        const c = Math.abs(Math.sin(t * 9.5));
        lShX = -1.25;
        rShX = -1.25;
        lShZ = 0.25 - c * 0.45;
        rShZ = -0.25 + c * 0.45;
        lElX = -0.85;
        rElX = -0.85;
        hipY = 1.0 + c * 0.05;
      } else if (emote === 'salute') {
        rShX = -2.1;
        rShZ = 0.25;
        rElX = -1.75;
        lShZ = -0.08;
        torsoRotX = -0.05;
      } else if (emote === 'laugh') {
        const j = Math.sin(t * 14);
        torsoRotX = 0.22 + j * 0.1;
        headRotX = -0.18 + j * 0.12;
        lShX = -0.9;
        rShX = -0.9;
        lElX = -1.1;
        rElX = -1.1;
        hipY = 0.96 + Math.abs(j) * 0.04;
      } else if (emote === 'pushups') {
        const p = (Math.sin(t * 4.5) + 1) * 0.5;
        rootRotX = Math.PI * 0.46;
        hipY = 0.46 + p * 0.24;
        lShX = -1.3;
        rShX = -1.3;
        lElX = -1.2 + p * 0.95;
        rElX = -1.2 + p * 0.95;
      } else if (emote === 'moonwalk') {
        const s = Math.sin(t * 4.2);
        rootRotYOff = Math.PI * 0.35;
        lHipX = s * 0.48;
        rHipX = -s * 0.48;
        lKnX = Math.max(0, s) * 0.55;
        rKnX = Math.max(0, -s) * 0.55;
        hipY = 0.98 + Math.abs(s) * 0.05;
        torsoRotX = 0.08;
        lShX = -s * 0.35;
        rShX = s * 0.35;
      } else if (emote === 'dab') {
        torsoRotX = 0.24;
        torsoRotZ = -0.22;
        headRotX = 0.42;
        headRotY = -0.45;
        lShX = -1.65;
        lShZ = -0.85;
        lElX = -1.45;
        rShX = -1.55;
        rShZ = 1.45;
        rElX = -0.1;
      }

      const k = 12;
      hipPivot.position.y = THREE.MathUtils.damp(hipPivot.position.y, hipY, k, dt);
      root.rotation.x = THREE.MathUtils.damp(root.rotation.x, rootRotX, k, dt);
      root.rotation.y += rootRotYOff * 0; // keep drag yaw pure
      torsoPivot.rotation.x = THREE.MathUtils.damp(torsoPivot.rotation.x, torsoRotX, k, dt);
      torsoPivot.rotation.z = THREE.MathUtils.damp(torsoPivot.rotation.z, torsoRotZ, k, dt);
      headPivot.rotation.x = THREE.MathUtils.damp(headPivot.rotation.x, headRotX, k, dt);
      headPivot.rotation.y = THREE.MathUtils.damp(headPivot.rotation.y, headRotY, k, dt);
      leftArm.shoulder.rotation.x = THREE.MathUtils.damp(leftArm.shoulder.rotation.x, lShX, k, dt);
      leftArm.shoulder.rotation.z = THREE.MathUtils.damp(leftArm.shoulder.rotation.z, lShZ, k, dt);
      leftArm.elbow.rotation.x = THREE.MathUtils.damp(leftArm.elbow.rotation.x, lElX, k, dt);
      rightArm.shoulder.rotation.x = THREE.MathUtils.damp(rightArm.shoulder.rotation.x, rShX, k, dt);
      rightArm.shoulder.rotation.z = THREE.MathUtils.damp(rightArm.shoulder.rotation.z, rShZ, k, dt);
      rightArm.elbow.rotation.x = THREE.MathUtils.damp(rightArm.elbow.rotation.x, rElX, k, dt);
      leftLeg.hip.rotation.x = THREE.MathUtils.damp(leftLeg.hip.rotation.x, lHipX, k, dt);
      leftLeg.knee.rotation.x = THREE.MathUtils.damp(leftLeg.knee.rotation.x, lKnX, k, dt);
      rightLeg.hip.rotation.x = THREE.MathUtils.damp(rightLeg.hip.rotation.x, rHipX, k, dt);
      rightLeg.knee.rotation.x = THREE.MathUtils.damp(rightLeg.knee.rotation.x, rKnX, k, dt);

      renderer.render(scene, camera);
      handle.scheduleNext(animate);
    };

    handle.scheduleNext(animate);

    return () => {
      disposed = true;
      resizeObs.disconnect();
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      irisTex.dispose();
      handle.dispose();
    };
  }, [
    config.gender,
    config.skinHex,
    config.hairStyle,
    config.hairHex,
    config.eyeHex,
    config.outfitHex,
    config.accentHex,
    config.pantsHex,
    config.shoeHex,
    config.gear,
    config.build,
  ]);

  return (
    <div className={`relative w-full h-full overflow-hidden rounded-2xl ${className}`}>
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      <div className="pointer-events-none absolute top-2.5 left-2.5 z-10">
        <FpsBadge fps={fps} />
      </div>
      <div className="pointer-events-none absolute bottom-2 right-2.5 z-10 rounded-lg bg-slate-950/75 border border-cyan-400/35 px-2 py-0.5 text-[10px] font-bold text-cyan-200">
        Drag to Rotate 360°
      </div>
    </div>
  );
});
