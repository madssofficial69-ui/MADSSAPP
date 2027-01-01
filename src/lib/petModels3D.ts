import * as THREE from 'three';
import {
  getEffectivePetColors,
  getPetSpecies,
  type AvatarAccessoryId,
  type AvatarMoodId,
  type PetAccessoryId,
  type PetAuraId,
  type PetFinishId,
  type PetSpeciesId,
} from './avatarPet';
import { getMorkBuddy } from './morkCatalog';

export interface BuildPetOptions {
  speciesId: PetSpeciesId;
  accessoryId?: PetAccessoryId;
  stage?: number;
  customPrimary?: string;
  customAccent?: string;
  customNeon?: string;
  finish?: PetFinishId;
  aura?: PetAuraId;
}

export interface BuiltPet {
  root: THREE.Group;
  heads: THREE.Object3D[];
  jaws: THREE.Object3D[];
  wings: THREE.Object3D[];
  tails: THREE.Object3D[];
  eyes: THREE.Mesh[];
  tentacles: THREE.Object3D[];
  pincers: THREE.Object3D[];
  auraGroup?: THREE.Group;
  shieldDome?: THREE.Mesh;
  hitFlashMats: THREE.MeshStandardMaterial[];
  primaryMat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
  accentMat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
  glowMat: THREE.MeshStandardMaterial;
  eyeMat: THREE.MeshBasicMaterial;
  accessoryMesh?: THREE.Object3D;
  radius: number;
}

export interface BuildTrainerOptions {
  morkId?: string;
  avatarColor?: string;
  avatarAccessory?: AvatarAccessoryId;
  avatarMood?: AvatarMoodId;
}

export interface BuiltTrainer {
  root: THREE.Group;
  head: THREE.Object3D;
  lArm: THREE.Object3D;
  rArm: THREE.Object3D;
  wings: THREE.Object3D[];
  halo?: THREE.Object3D;
  mood: AvatarMoodId;
  bodyMat: THREE.MeshStandardMaterial;
}

function hexToNum(hex: string | undefined, fallback = 0x22d3ee): number {
  if (!hex) return fallback;
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return Number.isFinite(n) ? n : fallback;
}

function makeFinishMaterial(
  color: number,
  role: 'primary' | 'accent' | 'obsidian',
  finish: PetFinishId
): THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial {
  if (finish === 'metallic') {
    return new THREE.MeshStandardMaterial({
      color,
      metalness: 0.94,
      roughness: role === 'obsidian' ? 0.16 : 0.14,
    });
  }
  if (finish === 'neon') {
    return new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: role === 'obsidian' ? 0.35 : role === 'accent' ? 0.95 : 0.65,
      metalness: 0.3,
      roughness: 0.2,
    });
  }
  if (finish === 'crystal') {
    return new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.15,
      roughness: 0.08,
      transparent: true,
      opacity: role === 'obsidian' ? 0.9 : 0.84,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    });
  }
  if (finish === 'matte') {
    return new THREE.MeshStandardMaterial({
      color,
      metalness: 0.08,
      roughness: 0.82,
    });
  }
  // default
  return new THREE.MeshStandardMaterial({
    color,
    metalness: role === 'obsidian' ? 0.85 : role === 'accent' ? 0.72 : 0.58,
    roughness: role === 'obsidian' ? 0.24 : 0.22,
  });
}

export function buildPetModel(opts: BuildPetOptions): BuiltPet {
  const {
    speciesId,
    accessoryId = 'none',
    stage = 2,
    finish = 'default',
    aura = 'none',
  } = opts;
  const spec = getPetSpecies(speciesId);
  const cols = getEffectivePetColors(spec.id, opts);

  const root = new THREE.Group();
  const heads: THREE.Object3D[] = [];
  const jaws: THREE.Object3D[] = [];
  const wings: THREE.Object3D[] = [];
  const tails: THREE.Object3D[] = [];
  const eyes: THREE.Mesh[] = [];
  const tentacles: THREE.Object3D[] = [];
  const pincers: THREE.Object3D[] = [];

  const primCol = hexToNum(cols.primary, 0xdc2626);
  const accCol = hexToNum(cols.accent, 0xfb923c);
  const neonCol = hexToNum(cols.neon, 0x22d3ee);

  const obsidianMat = makeFinishMaterial(0x111827, 'obsidian', finish);
  const primaryMat = makeFinishMaterial(primCol, 'primary', finish);
  const accentMat = makeFinishMaterial(accCol, 'accent', finish);
  const glowMat = new THREE.MeshStandardMaterial({
    color: neonCol,
    emissive: neonCol,
    emissiveIntensity: finish === 'neon' ? 2.6 : 1.9,
    metalness: 0.35,
    roughness: 0.15,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: neonCol });
  const toothMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.15,
    roughness: 0.12,
  });

  const hitFlashMats = [obsidianMat, primaryMat, accentMat].filter(
    (m): m is THREE.MeshStandardMaterial => m instanceof THREE.MeshStandardMaterial
  );

  const stageScale = 0.8 + (Math.max(1, Math.min(4, stage)) - 1) * 0.1;

  const makeEyePair = (parent: THREE.Object3D, x: number, y: number, z: number, r = 0.09) => {
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 8), eyeMat);
    eyeL.position.set(-x, y, z);
    const eyeR = eyeL.clone();
    eyeR.position.x = x;
    eyes.push(eyeL, eyeR);
    parent.add(eyeL, eyeR);
  };

  switch (spec.id) {
    case 'cerberus': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.15, 2.5), obsidianMat);
      body.position.y = 1.1;
      root.add(body);
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.36, 2.3), primaryMat);
      spine.position.set(0, 1.78, 0);
      root.add(spine);
      for (const x of [-0.66, 0.66]) {
        for (const z of [-0.88, 0.88]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.05, 0.34), obsidianMat);
          leg.position.set(x, 0.52, z);
          const claw = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 4), accentMat);
          claw.rotation.x = Math.PI / 2;
          claw.position.set(x, 0.14, z + 0.2);
          root.add(leg, claw);
        }
      }
      const angles = [0, -0.42, 0.42];
      const offsets: [number, number, number][] = [
        [0, 1.6, 1.38],
        [-0.64, 1.54, 1.15],
        [0.64, 1.54, 1.15],
      ];
      for (let i = 0; i < 3; i++) {
        const hg = new THREE.Group();
        hg.position.set(...offsets[i]);
        hg.rotation.y = angles[i];
        const skull = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.62, 0.92), primaryMat);
        const snout = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.32, 0.62), obsidianMat);
        snout.position.set(0, -0.08, 0.62);
        const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.58), accentMat);
        jaw.position.set(0, -0.3, 0.6);
        jaws.push(jaw);
        makeEyePair(hg, 0.23, 0.12, 0.44, 0.085);
        const earL = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.5, 4), accentMat);
        earL.position.set(-0.26, 0.44, -0.14);
        earL.rotation.z = 0.2;
        const earR = earL.clone();
        earR.position.x = 0.26;
        earR.rotation.z = -0.2;
        hg.add(skull, snout, jaw, earL, earR);
        root.add(hg);
        heads.push(hg);
      }
      const tail = new THREE.Group();
      tail.position.set(0, 1.25, -1.25);
      for (let i = 0; i < 4; i++) {
        const seg = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.17, 0.42), i % 2 === 0 ? primaryMat : accentMat);
        seg.position.set(0, i * 0.2, -i * 0.34);
        seg.rotation.x = -0.38;
        tail.add(seg);
      }
      root.add(tail);
      tails.push(tail);
      break;
    }

    case 'raptor': {
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.86, 2.5, 6), obsidianMat);
      body.rotation.x = -Math.PI / 3;
      body.position.set(0, 1.4, 0);
      root.add(body);
      const head = new THREE.Group();
      head.position.set(0, 2.1, 0.8);
      const skull = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.15, 5), primaryMat);
      skull.rotation.x = Math.PI / 2;
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.68, 4), accentMat);
      beak.rotation.x = Math.PI / 2 + 0.18;
      beak.position.set(0, -0.15, 0.72);
      makeEyePair(head, 0.22, 0.12, 0.24, 0.08);
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.65, 0.85), glowMat);
      crest.position.set(0, 0.4, -0.14);
      crest.rotation.x = -0.52;
      head.add(skull, beak, crest);
      root.add(head);
      heads.push(head);
      const makeWing = (side: number) => {
        const w = new THREE.Group();
        w.position.set(side * 0.82, 1.58, 0.18);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.14, 0.24), primaryMat);
        arm.position.x = side * 0.78;
        arm.rotation.z = side * 0.14;
        const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.44, 1.7, 3), accentMat);
        f1.rotation.z = side * -Math.PI / 2.3;
        f1.position.set(side * 1.45, -0.1, -0.18);
        const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.35, 3), glowMat);
        f2.rotation.z = side * -Math.PI / 2.6;
        f2.position.set(side * 1.08, -0.25, -0.1);
        w.add(arm, f1, f2);
        return w;
      };
      const wL = makeWing(-1);
      const wR = makeWing(1);
      root.add(wL, wR);
      wings.push(wL, wR);
      for (const s of [-0.42, 0.42]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 1.15, 6), obsidianMat);
        leg.position.set(s, 0.58, -0.2);
        leg.rotation.x = 0.24;
        root.add(leg);
      }
      break;
    }

    case 'panther': {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.78, 2.7, 8), obsidianMat);
      body.rotation.x = Math.PI / 2;
      body.position.set(0, 1.18, 0);
      root.add(body);
      const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.82, 8, 8), primaryMat);
      shoulders.position.set(0, 1.32, 0.68);
      root.add(shoulders);
      const head = new THREE.Group();
      head.position.set(0, 1.56, 1.55);
      const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 0), obsidianMat);
      const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.44), primaryMat);
      muzzle.position.set(0, -0.18, 0.44);
      makeEyePair(head, 0.23, 0.12, 0.38, 0.085);
      const earL = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.38, 4), accentMat);
      earL.position.set(-0.34, 0.4, 0.04);
      const earR = earL.clone();
      earR.position.x = 0.34;
      head.add(skull, muzzle, earL, earR);
      root.add(head);
      heads.push(head);
      for (const x of [-0.62, 0.62]) {
        for (const z of [-0.92, 0.92]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.16, 0.26), obsidianMat);
          leg.position.set(x, 0.58, z);
          root.add(leg);
        }
      }
      const tail = new THREE.Group();
      tail.position.set(0, 1.28, -1.35);
      for (let i = 0; i < 5; i++) {
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.065, 0.38, 6), glowMat);
        seg.position.set(0, Math.sin(i * 0.45) * 0.28, -i * 0.29);
        seg.rotation.x = -0.58;
        tail.add(seg);
      }
      root.add(tail);
      tails.push(tail);
      break;
    }

    case 'wyvern': {
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.92, 2.9, 6), obsidianMat);
      body.rotation.x = Math.PI / 2.3;
      body.position.set(0, 1.5, 0);
      root.add(body);
      const head = new THREE.Group();
      head.position.set(0, 2.1, 1.3);
      const skull = new THREE.Mesh(new THREE.ConeGeometry(0.52, 1.35, 5), primaryMat);
      skull.rotation.x = Math.PI / 2;
      const jaw = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.05, 4), accentMat);
      jaw.rotation.x = Math.PI / 2 + 0.16;
      jaw.position.set(0, -0.22, 0.14);
      jaws.push(jaw);
      makeEyePair(head, 0.24, 0.14, 0.34, 0.095);
      const hL = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.05, 5), accentMat);
      hL.position.set(-0.34, 0.48, -0.28);
      hL.rotation.set(-0.6, 0, -0.3);
      const hR = hL.clone();
      hR.position.x = 0.34;
      hR.rotation.z = 0.3;
      head.add(skull, jaw, hL, hR);
      root.add(head);
      heads.push(head);
      const makeDW = (side: number) => {
        const w = new THREE.Group();
        w.position.set(side * 0.82, 1.8, 0.28);
        const spar = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.16, 0.16), obsidianMat);
        spar.position.x = side * 1.15;
        spar.rotation.z = side * 0.25;
        const web1 = new THREE.Mesh(new THREE.ConeGeometry(0.82, 2.3, 3), primaryMat);
        web1.rotation.z = side * -Math.PI / 2.4;
        web1.position.set(side * 1.65, -0.2, -0.2);
        const web2 = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.8, 3), glowMat);
        web2.rotation.z = side * -Math.PI / 2.8;
        web2.position.set(side * 1.05, -0.38, -0.14);
        w.add(spar, web1, web2);
        return w;
      };
      const wL = makeDW(-1);
      const wR = makeDW(1);
      root.add(wL, wR);
      wings.push(wL, wR);
      const tail = new THREE.Group();
      tail.position.set(0, 1.2, -1.35);
      for (let i = 0; i < 5; i++) {
        const seg = new THREE.Mesh(new THREE.ConeGeometry(0.33 - i * 0.045, 0.78, 5), primaryMat);
        seg.rotation.x = -Math.PI / 2.4;
        seg.position.set(0, -i * 0.14, -i * 0.52);
        tail.add(seg);
      }
      root.add(tail);
      tails.push(tail);
      break;
    }

    case 'kraken': {
      const mantle = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.5, 10), primaryMat);
      mantle.position.set(0, 2.1, 0);
      root.add(mantle);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), eyeMat);
        eye.position.set(Math.cos(a) * 0.68, 1.2, Math.sin(a) * 0.68);
        root.add(eye);
        eyes.push(eye);
      }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const tentacle = new THREE.Group();
        tentacle.position.set(Math.cos(a) * 0.78, 1.0, Math.sin(a) * 0.78);
        for (let j = 0; j < 4; j++) {
          const seg = new THREE.Mesh(
            new THREE.CylinderGeometry(0.15 - j * 0.02, 0.13 - j * 0.02, 0.48, 6),
            j % 2 === 0 ? accentMat : glowMat
          );
          seg.position.set(0, -j * 0.38, j * 0.16);
          seg.rotation.x = 0.35;
          tentacle.add(seg);
        }
        tentacle.rotation.y = a;
        root.add(tentacle);
        tentacles.push(tentacle);
      }
      break;
    }

    case 'trex': {
      const torso = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.75, 2.3), obsidianMat);
      torso.position.set(0, 1.55, 0);
      torso.rotation.x = -0.2;
      root.add(torso);
      const head = new THREE.Group();
      head.position.set(0, 2.35, 1.25);
      const skull = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.92, 1.5), primaryMat);
      skull.position.set(0, 0.2, 0);
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.38, 1.32), accentMat);
      jaw.position.set(0, -0.34, 0.14);
      jaws.push(jaw);
      for (const s of [-0.38, 0.38]) {
        for (const z of [0.2, 0.5, 0.76]) {
          const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 4), toothMat);
          tooth.rotation.x = Math.PI;
          tooth.position.set(s, -0.14, z);
          head.add(tooth);
        }
      }
      makeEyePair(head, 0.46, 0.34, 0.28, 0.11);
      head.add(skull, jaw);
      root.add(head);
      heads.push(head);
      for (const x of [-0.86, 0.86]) {
        const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.08, 0.76), primaryMat);
        thigh.position.set(x, 1.15, -0.2);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.86), obsidianMat);
        foot.position.set(x, 0.14, 0.1);
        root.add(thigh, foot);
      }
      const tail = new THREE.Group();
      tail.position.set(0, 1.48, -1.25);
      for (let i = 0; i < 4; i++) {
        const tSeg = new THREE.Mesh(new THREE.BoxGeometry(0.76 - i * 0.16, 0.66 - i * 0.14, 0.84), obsidianMat);
        tSeg.position.set(0, -i * 0.18, -i * 0.72);
        tail.add(tSeg);
      }
      root.add(tail);
      tails.push(tail);
      break;
    }

    case 'tiger': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.25, 2.45), primaryMat);
      body.position.set(0, 1.22, 0);
      root.add(body);
      for (let i = -2; i <= 2; i++) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.14, 0.15), obsidianMat);
        stripe.position.set(0, 1.82, i * 0.44);
        root.add(stripe);
      }
      const head = new THREE.Group();
      head.position.set(0, 1.56, 1.38);
      const skull = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.78, 0.86), primaryMat);
      const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 0.42), accentMat);
      muzzle.position.set(0, -0.18, 0.46);
      const fangL = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.7, 4), toothMat);
      fangL.position.set(-0.24, -0.52, 0.62);
      const fangR = fangL.clone();
      fangR.position.x = 0.24;
      makeEyePair(head, 0.29, 0.14, 0.36, 0.095);
      head.add(skull, muzzle, fangL, fangR);
      root.add(head);
      heads.push(head);
      for (const x of [-0.62, 0.62]) {
        for (const z of [-0.84, 0.84]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.12, 0.3), primaryMat);
          leg.position.set(x, 0.56, z);
          root.add(leg);
        }
      }
      break;
    }

    case 'basilisk': {
      for (let i = 0; i < 16; i++) {
        const a = i * 0.48;
        const r = 1.28 - i * 0.04;
        const seg = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.34 - i * 0.012, 0),
          i % 2 === 0 ? primaryMat : accentMat
        );
        seg.position.set(Math.cos(a) * r, 0.3 + i * 0.13, Math.sin(a) * r);
        root.add(seg);
      }
      const head = new THREE.Group();
      head.position.set(0, 2.3, 0.88);
      const skull = new THREE.Mesh(new THREE.ConeGeometry(0.52, 1.18, 4), primaryMat);
      skull.rotation.x = Math.PI / 2;
      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.12, 0.86), glowMat);
      hood.position.set(0, 0, -0.18);
      makeEyePair(head, 0.24, 0.14, 0.34, 0.088);
      head.add(skull, hood);
      root.add(head);
      heads.push(head);
      break;
    }

    case 'shark': {
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.92, 3.3, 8), primaryMat);
      body.rotation.x = Math.PI / 2;
      body.position.set(0, 1.5, 0);
      root.add(body);
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.25, 3), accentMat);
      fin.position.set(0, 2.28, -0.1);
      fin.rotation.x = -0.45;
      root.add(fin);
      const finL = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.12, 0.56), obsidianMat);
      finL.position.set(-0.98, 1.3, 0.38);
      finL.rotation.z = -0.3;
      const finR = finL.clone();
      finR.position.x = 0.98;
      finR.rotation.z = 0.3;
      root.add(finL, finR);
      makeEyePair(root, 0.44, 1.6, 1.08, 0.088);
      const tail = new THREE.Group();
      tail.position.set(0, 1.5, -1.75);
      const tFin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.55, 0.68), glowMat);
      tail.add(tFin);
      root.add(tail);
      tails.push(tail);
      break;
    }

    case 'scorpion': {
      const carapace = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.72, 1.75), primaryMat);
      carapace.position.set(0, 0.78, 0);
      root.add(carapace);
      makeEyePair(root, 0.25, 1.08, 0.72, 0.08);
      const makePincer = (side: number) => {
        const p = new THREE.Group();
        p.position.set(side * 0.88, 0.72, 0.85);
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.15, 6), obsidianMat);
        arm.position.set(side * 0.38, 0, 0.38);
        arm.rotation.y = side * 0.55;
        const claw = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.095, 6, 12, Math.PI * 1.3), glowMat);
        claw.position.set(side * 0.78, 0, 0.86);
        p.add(arm, claw);
        return p;
      };
      const pL = makePincer(-1);
      const pR = makePincer(1);
      root.add(pL, pR);
      pincers.push(pL, pR);
      const tail = new THREE.Group();
      tail.position.set(0, 0.88, -0.88);
      for (let i = 0; i < 6; i++) {
        const seg = new THREE.Mesh(new THREE.BoxGeometry(0.33 - i * 0.03, 0.33, 0.42), primaryMat);
        seg.position.set(0, i * 0.34, -Math.sin(i * 0.5) * 0.44);
        seg.rotation.x = -i * 0.28;
        tail.add(seg);
      }
      const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.62, 5), glowMat);
      stinger.position.set(0, 2.05, 0.14);
      stinger.rotation.x = Math.PI / 1.6;
      tail.add(stinger);
      root.add(tail);
      tails.push(tail);
      break;
    }

    // ─── 8 BRAND-NEW 3D APEX PET MODELS ──────────────────────────────────
    case 'phoenix': {
      // Majestic Solar Phoenix with blazing layered wings & long tail plumes
      const torso = new THREE.Mesh(new THREE.OctahedronGeometry(0.88, 1), primaryMat);
      torso.scale.set(0.85, 1.3, 1.0);
      torso.position.set(0, 1.65, 0);
      root.add(torso);
      const chestGlow = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), glowMat);
      chestGlow.position.set(0, 1.72, 0.65);
      root.add(chestGlow);
      const head = new THREE.Group();
      head.position.set(0, 2.55, 0.5);
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 10), primaryMat);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.6, 4), accentMat);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, -0.05, 0.55);
      // Flame crown plumes
      for (let i = -1; i <= 1; i++) {
        const plume = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.72, 4), i === 0 ? glowMat : accentMat);
        plume.position.set(i * 0.2, 0.58, -0.15);
        plume.rotation.set(-0.35, 0, i * -0.22);
        head.add(plume);
      }
      makeEyePair(head, 0.2, 0.08, 0.36, 0.08);
      head.add(skull, beak);
      root.add(head);
      heads.push(head);
      // Blazing layered phoenix wings
      const makePW = (side: number) => {
        const w = new THREE.Group();
        w.position.set(side * 0.68, 1.95, 0.05);
        for (let i = 0; i < 3; i++) {
          const feather = new THREE.Mesh(
            new THREE.ConeGeometry(0.32 - i * 0.05, 2.2 - i * 0.35, 3),
            i === 0 ? primaryMat : i === 1 ? accentMat : glowMat
          );
          feather.rotation.z = side * (-Math.PI / 2.1 + i * 0.22);
          feather.position.set(side * (1.15 - i * 0.12), -i * 0.25, -i * 0.12);
          w.add(feather);
        }
        return w;
      };
      const wL = makePW(-1);
      const wR = makePW(1);
      root.add(wL, wR);
      wings.push(wL, wR);
      // Flowing flame tail
      const tail = new THREE.Group();
      tail.position.set(0, 1.1, -0.7);
      for (let i = -1; i <= 1; i++) {
        const plume = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.9, 4), i === 0 ? glowMat : accentMat);
        plume.rotation.x = -Math.PI / 1.8;
        plume.position.set(i * 0.32, -0.25, -0.85);
        plume.rotation.z = i * 0.2;
        tail.add(plume);
      }
      root.add(tail);
      tails.push(tail);
      break;
    }

    case 'hydra': {
      // Towering 3-neck Electric Hydra
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 1.75, 8), obsidianMat);
      body.position.set(0, 1.0, 0);
      root.add(body);
      const plate = new THREE.Mesh(new THREE.SphereGeometry(0.75, 8, 8), primaryMat);
      plate.position.set(0, 1.35, 0.52);
      root.add(plate);
      const neckSpecs: [number, number, number][] = [
        [0, 0.2, 0],
        [-0.78, -0.1, -0.45],
        [0.78, -0.1, 0.45],
      ];
      neckSpecs.forEach(([ox, oy, rotZ]) => {
        const neck = new THREE.Group();
        neck.position.set(ox, 1.65 + oy, 0.25);
        for (let i = 0; i < 4; i++) {
          const seg = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.38), i % 2 === 0 ? primaryMat : accentMat);
          seg.position.set(ox * i * 0.14, i * 0.34, i * 0.24);
          neck.add(seg);
        }
        const skull = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.05, 5), primaryMat);
        skull.rotation.x = Math.PI / 2;
        skull.position.set(ox * 0.42, 1.35, 1.08);
        const crest = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.52, 4), glowMat);
        crest.position.set(ox * 0.42, 1.68, 0.85);
        crest.rotation.x = -0.5;
        const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), eyeMat);
        eyeL.position.set(ox * 0.42 - 0.18, 1.44, 1.32);
        const eyeR = eyeL.clone();
        eyeR.position.x = ox * 0.42 + 0.18;
        eyes.push(eyeL, eyeR);
        neck.rotation.z = rotZ * 0.25;
        neck.add(skull, crest, eyeL, eyeR);
        root.add(neck);
        heads.push(neck);
      });
      const tail = new THREE.Group();
      tail.position.set(0, 0.9, -1.05);
      for (let i = 0; i < 4; i++) {
        const seg = new THREE.Mesh(new THREE.OctahedronGeometry(0.38 - i * 0.06, 0), glowMat);
        seg.position.set(0, i * 0.16, -i * 0.52);
        tail.add(seg);
      }
      root.add(tail);
      tails.push(tail);
      break;
    }

    case 'golem': {
      // Heavy faceted Crystal Golem with floating shoulder prisms
      const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(1.18, 0), primaryMat);
      torso.position.set(0, 1.65, 0);
      root.add(torso);
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), glowMat);
      core.position.set(0, 1.68, 0.92);
      root.add(core);
      const head = new THREE.Group();
      head.position.set(0, 2.75, 0.22);
      const helm = new THREE.Mesh(new THREE.OctahedronGeometry(0.54, 0), obsidianMat);
      makeEyePair(head, 0.22, 0.06, 0.4, 0.09);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.68, 5), accentMat);
      horn.position.set(0, 0.58, 0);
      head.add(helm, horn);
      root.add(head);
      heads.push(head);
      // Giant floating crystal fists
      for (const s of [-1, 1]) {
        const arm = new THREE.Group();
        arm.position.set(s * 1.48, 1.48, 0.2);
        const shoulder = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), accentMat);
        const fist = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.92, 0.78), primaryMat);
        fist.position.set(s * 0.15, -0.78, 0.28);
        arm.add(shoulder, fist);
        root.add(arm);
        pincers.push(arm);
      }
      for (const s of [-0.62, 0.62]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.95, 0.65), obsidianMat);
        leg.position.set(s, 0.48, 0);
        root.add(leg);
      }
      break;
    }

    case 'kitsune': {
      // Sleek Nine-Tail Spirit Fox with fanning glowing tails
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.72, 1.9, 8), primaryMat);
      body.rotation.x = Math.PI / 2;
      body.position.set(0, 1.12, 0);
      root.add(body);
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.14, 8, 18), accentMat);
      scarf.rotation.x = Math.PI / 2.2;
      scarf.position.set(0, 1.38, 0.68);
      root.add(scarf);
      const head = new THREE.Group();
      head.position.set(0, 1.65, 1.18);
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.56, 10, 10), primaryMat);
      const snout = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.65, 5), accentMat);
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, -0.1, 0.56);
      makeEyePair(head, 0.22, 0.1, 0.44, 0.082);
      const earL = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.68, 4), primaryMat);
      earL.position.set(-0.34, 0.62, -0.05);
      earL.rotation.z = 0.25;
      const earR = earL.clone();
      earR.position.x = 0.34;
      earR.rotation.z = -0.25;
      const tipL = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.28, 4), glowMat);
      tipL.position.set(-0.42, 0.88, -0.05);
      tipL.rotation.z = 0.25;
      const tipR = tipL.clone();
      tipR.position.x = 0.42;
      tipR.rotation.z = -0.25;
      head.add(skull, snout, earL, earR, tipL, tipR);
      root.add(head);
      heads.push(head);
      for (const x of [-0.48, 0.48]) {
        for (const z of [-0.68, 0.68]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.95, 6), primaryMat);
          leg.position.set(x, 0.48, z);
          root.add(leg);
        }
      }
      // 7 fanning spirit tails (reads clearly as Nine-Tail Kitsune!)
      const tailFan = new THREE.Group();
      tailFan.position.set(0, 1.35, -0.95);
      for (let i = -3; i <= 3; i++) {
        const tg = new THREE.Group();
        tg.rotation.z = i * 0.28;
        const shaft = new THREE.Mesh(new THREE.ConeGeometry(0.19, 1.75, 5), i % 2 === 0 ? primaryMat : accentMat);
        shaft.position.set(0, 0.92, -0.15);
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), glowMat);
        orb.position.set(0, 1.76, -0.15);
        tg.add(shaft, orb);
        tailFan.add(tg);
      }
      root.add(tailFan);
      tails.push(tailFan);
      break;
    }

    case 'pegasus': {
      // Storm Pegasus with spiral glowing horn & feathered sky wings
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 2.35, 10), primaryMat);
      body.rotation.x = Math.PI / 2;
      body.position.set(0, 1.48, 0);
      root.add(body);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 1.15, 8), primaryMat);
      neck.position.set(0, 2.08, 0.95);
      neck.rotation.x = -0.35;
      root.add(neck);
      const head = new THREE.Group();
      head.position.set(0, 2.58, 1.28);
      const skull = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.52, 0.95), primaryMat);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.0, 6), glowMat);
      horn.position.set(0, 0.56, 0.35);
      horn.rotation.x = 0.65;
      makeEyePair(head, 0.25, 0.08, 0.24, 0.075);
      head.add(skull, horn);
      root.add(head);
      heads.push(head);
      const makeSW = (side: number) => {
        const w = new THREE.Group();
        w.position.set(side * 0.62, 1.9, 0.22);
        const w1 = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.75), accentMat);
        w1.position.set(side * 1.08, 0.25, -0.1);
        w1.rotation.z = side * 0.32;
        const w2 = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.6, 3), glowMat);
        w2.rotation.z = side * -Math.PI / 2.2;
        w2.position.set(side * 1.75, 0.42, -0.25);
        w.add(w1, w2);
        return w;
      };
      const wL = makeSW(-1);
      const wR = makeSW(1);
      root.add(wL, wR);
      wings.push(wL, wR);
      for (const x of [-0.46, 0.46]) {
        for (const z of [-0.82, 0.82]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 1.35, 6), accentMat);
          leg.position.set(x, 0.68, z);
          root.add(leg);
        }
      }
      const tail = new THREE.Group();
      tail.position.set(0, 1.48, -1.2);
      const plume = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.3, 6), glowMat);
      plume.rotation.x = -Math.PI / 1.5;
      plume.position.set(0, -0.28, -0.5);
      tail.add(plume);
      root.add(tail);
      tails.push(tail);
      break;
    }

    case 'yeti': {
      // Broad-shouldered Frost Yeti brute with ice spikes & massive arms
      const chest = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.68, 1.45), primaryMat);
      chest.position.set(0, 1.78, 0);
      root.add(chest);
      const head = new THREE.Group();
      head.position.set(0, 2.68, 0.35);
      const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), primaryMat);
      const face = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.48, 0.36), obsidianMat);
      face.position.set(0, -0.05, 0.48);
      makeEyePair(head, 0.22, 0.08, 0.66, 0.085);
      const hL = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.72, 5), accentMat);
      hL.position.set(-0.56, 0.42, 0);
      hL.rotation.z = 0.72;
      const hR = hL.clone();
      hR.position.x = 0.56;
      hR.rotation.z = -0.72;
      head.add(skull, face, hL, hR);
      root.add(head);
      heads.push(head);
      for (const s of [-1, 1]) {
        const arm = new THREE.Group();
        arm.position.set(s * 1.38, 1.9, 0.2);
        const upper = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.45, 0.72), primaryMat);
        upper.position.y = -0.58;
        const icicle = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.7, 5), glowMat);
        icicle.position.set(s * 0.2, 0.28, 0);
        arm.add(upper, icicle);
        root.add(arm);
        pincers.push(arm);
      }
      for (const s of [-0.62, 0.62]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.96, 0.74), accentMat);
        leg.position.set(s, 0.48, 0);
        root.add(leg);
      }
      break;
    }

    case 'mantis': {
      // Sleek Blade Mantis with giant glowing plasma scythes
      const abdomen = new THREE.Mesh(new THREE.ConeGeometry(0.68, 2.2, 6), primaryMat);
      abdomen.rotation.x = -Math.PI / 2.6;
      abdomen.position.set(0, 1.18, -0.72);
      root.add(abdomen);
      const thorax = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 1.55, 6), primaryMat);
      thorax.position.set(0, 1.92, 0.38);
      thorax.rotation.x = 0.3;
      root.add(thorax);
      const head = new THREE.Group();
      head.position.set(0, 2.75, 0.75);
      const skull = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.65, 3), accentMat);
      skull.rotation.x = Math.PI;
      makeEyePair(head, 0.32, 0.14, 0.2, 0.13);
      for (const s of [-1, 1]) {
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.15, 4), glowMat);
        ant.position.set(s * 0.24, 0.65, 0.12);
        ant.rotation.z = s * -0.35;
        head.add(ant);
      }
      head.add(skull);
      root.add(head);
      heads.push(head);
      for (const s of [-1, 1]) {
        const arm = new THREE.Group();
        arm.position.set(s * 0.56, 2.15, 0.55);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.95, 0.38), glowMat);
        blade.position.set(s * 0.48, -0.42, 0.72);
        blade.rotation.set(0.65, 0, s * -0.32);
        arm.add(blade);
        root.add(arm);
        pincers.push(arm);
      }
      for (const x of [-0.62, 0.62]) {
        for (const z of [-0.88, 0.1]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 1.25, 5), obsidianMat);
          leg.position.set(x, 0.6, z);
          leg.rotation.z = x < 0 ? 0.28 : -0.28;
          root.add(leg);
        }
      }
      break;
    }

    case 'griffin':
    default: {
      // Royal Obsidian Griffin with golden eagle head & lion body
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.2, 2.45), obsidianMat);
      body.position.set(0, 1.28, 0);
      root.add(body);
      const chest = new THREE.Mesh(new THREE.SphereGeometry(0.84, 8, 8), accentMat);
      chest.position.set(0, 1.5, 0.85);
      root.add(chest);
      const head = new THREE.Group();
      head.position.set(0, 2.22, 1.38);
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.56, 10, 10), accentMat);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.75, 4), glowMat);
      beak.rotation.x = Math.PI / 2 + 0.16;
      beak.position.set(0, -0.1, 0.66);
      makeEyePair(head, 0.24, 0.1, 0.44, 0.09);
      const earL = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.56, 4), accentMat);
      earL.position.set(-0.34, 0.5, -0.18);
      earL.rotation.set(-0.4, 0, 0.28);
      const earR = earL.clone();
      earR.position.x = 0.34;
      earR.rotation.z = -0.28;
      head.add(skull, beak, earL, earR);
      root.add(head);
      heads.push(head);
      const makeGW = (side: number) => {
        const w = new THREE.Group();
        w.position.set(side * 0.78, 1.78, 0.22);
        const top = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.16, 0.82), obsidianMat);
        top.position.set(side * 1.1, 0.28, -0.18);
        top.rotation.z = side * 0.26;
        const trim = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.24), glowMat);
        trim.position.set(side * 1.12, 0.42, 0.2);
        trim.rotation.z = side * 0.26;
        w.add(top, trim);
        return w;
      };
      const wL = makeGW(-1);
      const wR = makeGW(1);
      root.add(wL, wR);
      wings.push(wL, wR);
      for (const x of [-0.6, 0.6]) {
        for (const z of [-0.88, 0.88]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.18, 0.32), z > 0 ? accentMat : obsidianMat);
          leg.position.set(x, 0.58, z);
          root.add(leg);
        }
      }
      const tail = new THREE.Group();
      tail.position.set(0, 1.25, -1.25);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 1.4, 6), obsidianMat);
      shaft.rotation.x = Math.PI / 2.6;
      shaft.position.set(0, 0.2, -0.58);
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 5), glowMat);
      tuft.rotation.x = -Math.PI / 2;
      tuft.position.set(0, 0.42, -1.28);
      tail.add(shaft, tuft);
      root.add(tail);
      tails.push(tail);
      break;
    }

    // ─── 6 BRAND-NEW 3D APEX PET MODELS (24 TOTAL) ─────────────────────────
    case 'leviathan': {
      // Serpentine Tidal Leviathan with dorsal fin ridge & sea crown
      for (let i = 0; i < 10; i++) {
        const seg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.62 - i * 0.04, 0.56 - i * 0.04, 0.55, 8),
          i % 2 === 0 ? primaryMat : accentMat
        );
        seg.rotation.x = Math.PI / 2 - i * 0.08;
        seg.position.set(Math.sin(i * 0.55) * 0.35, 0.72 + Math.sin(i * 0.7) * 0.45, 0.85 - i * 0.32);
        root.add(seg);
        if (i < 6) {
          const fin = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.65, 3), glowMat);
          fin.position.set(Math.sin(i * 0.55) * 0.35, 1.32 + Math.sin(i * 0.7) * 0.45, 0.85 - i * 0.32);
          fin.rotation.x = -0.3;
          root.add(fin);
        }
      }
      const head = new THREE.Group();
      head.position.set(0, 2.25, 1.25);
      const skull = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.35, 6), primaryMat);
      skull.rotation.x = Math.PI / 2;
      const crown = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 6, 16, Math.PI), glowMat);
      crown.position.set(0, 0.38, -0.15);
      crown.rotation.z = Math.PI;
      makeEyePair(head, 0.25, 0.14, 0.32, 0.09);
      head.add(skull, crown);
      root.add(head);
      heads.push(head);
      for (const s of [-1, 1]) {
        const wing = new THREE.Group();
        wing.position.set(s * 0.65, 1.55, 0.55);
        const fin = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.1, 0.65), accentMat);
        fin.position.set(s * 0.72, 0, -0.15);
        fin.rotation.z = s * 0.2;
        wing.add(fin);
        root.add(wing);
        wings.push(wing);
      }
      break;
    }

    case 'anubis': {
      // Golden-Obsidian Solar Anubis warrior with tall jackal ears & sun disc
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.46, 1.6, 8), primaryMat);
      torso.position.set(0, 1.45, 0);
      root.add(torso);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.12, 6, 18), accentMat);
      collar.rotation.x = Math.PI / 2.2;
      collar.position.set(0, 2.15, 0.08);
      root.add(collar);
      const head = new THREE.Group();
      head.position.set(0, 2.65, 0.18);
      const skull = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.72, 0.92), primaryMat);
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.68), accentMat);
      snout.position.set(0, -0.12, 0.64);
      makeEyePair(head, 0.2, 0.12, 0.48, 0.085);
      for (const s of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.05, 4), primaryMat);
        ear.position.set(s * 0.26, 0.78, -0.05);
        ear.rotation.z = s * -0.1;
        head.add(ear);
      }
      const sunDisc = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.09, 8, 24), glowMat);
      sunDisc.position.set(0, 0.62, -0.35);
      head.add(skull, snout, sunDisc);
      root.add(head);
      heads.push(head);
      for (const s of [-1, 1]) {
        const arm = new THREE.Group();
        arm.position.set(s * 0.78, 1.85, 0.12);
        const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 1.1, 6), primaryMat);
        bracer.position.y = -0.45;
        arm.add(bracer);
        if (s === 1) {
          const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6), accentMat);
          staff.position.set(0.12, -0.1, 0.35);
          const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), glowMat);
          orb.position.set(0.12, 1.1, 0.35);
          arm.add(staff, orb);
        }
        root.add(arm);
        pincers.push(arm);
      }
      for (const s of [-0.36, 0.36]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.9, 6), obsidianMat);
        leg.position.set(s, 0.45, 0);
        root.add(leg);
      }
      break;
    }

    case 'fenrir': {
      // Armored Glacier Fenrir wolf with frost spine spikes
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.18, 2.45), primaryMat);
      body.position.set(0, 1.18, 0);
      root.add(body);
      for (let i = -2; i <= 2; i++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.65, 4), glowMat);
        spike.position.set(0, 1.98, i * 0.45);
        spike.rotation.x = -0.25;
        root.add(spike);
      }
      const head = new THREE.Group();
      head.position.set(0, 1.65, 1.42);
      const skull = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.72, 0.96), primaryMat);
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.68), accentMat);
      snout.position.set(0, -0.14, 0.62);
      makeEyePair(head, 0.25, 0.14, 0.48, 0.088);
      for (const s of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.56, 4), accentMat);
        ear.position.set(s * 0.3, 0.52, -0.1);
        ear.rotation.z = s * -0.18;
        head.add(ear);
      }
      head.add(skull, snout);
      root.add(head);
      heads.push(head);
      for (const x of [-0.62, 0.62]) {
        for (const z of [-0.88, 0.88]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.12, 0.32), accentMat);
          leg.position.set(x, 0.56, z);
          root.add(leg);
        }
      }
      const tail = new THREE.Group();
      tail.position.set(0, 1.32, -1.3);
      for (let i = 0; i < 4; i++) {
        const seg = new THREE.Mesh(new THREE.ConeGeometry(0.28 - i * 0.04, 0.62, 5), i % 2 === 0 ? accentMat : glowMat);
        seg.rotation.x = -Math.PI / 2.2;
        seg.position.set(0, i * 0.16, -i * 0.36);
        tail.add(seg);
      }
      root.add(tail);
      tails.push(tail);
      break;
    }

    case 'valkyr': {
      // Tempest Valkyr sky-knight with luminous dual wings & double halo
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.42, 1.48, 8), primaryMat);
      torso.position.set(0, 1.65, 0);
      root.add(torso);
      const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.74, 0.9, 8), accentMat);
      skirt.position.set(0, 0.82, 0);
      root.add(skirt);
      const head = new THREE.Group();
      head.position.set(0, 2.65, 0.08);
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 10), primaryMat);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.16, 0.36), glowMat);
      visor.position.set(0, 0.04, 0.34);
      const halo1 = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.055, 6, 24), glowMat);
      halo1.position.set(0, 0.42, -0.25);
      for (const s of [-1, 1]) {
        const w = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.65, 4), accentMat);
        w.position.set(s * 0.45, 0.32, 0);
        w.rotation.z = s * -0.65;
        head.add(w);
      }
      makeEyePair(head, 0.18, 0.05, 0.42, 0.075);
      head.add(helm, visor, halo1);
      root.add(head);
      heads.push(head);
      for (const s of [-1, 1]) {
        const wing = new THREE.Group();
        wing.position.set(s * 0.56, 2.05, -0.18);
        for (let i = 0; i < 3; i++) {
          const blade = new THREE.Mesh(new THREE.BoxGeometry(1.75 - i * 0.3, 0.14, 0.38), i === 1 ? glowMat : accentMat);
          blade.position.set(s * (0.95 - i * 0.15), 0.25 - i * 0.32, -0.1);
          blade.rotation.z = s * (0.38 - i * 0.16);
          wing.add(blade);
        }
        root.add(wing);
        wings.push(wing);
      }
      for (const s of [-1, 1]) {
        const arm = new THREE.Group();
        arm.position.set(s * 0.72, 1.88, 0.22);
        const sword = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.75, 0.24), glowMat);
        sword.position.set(0, 0.25, 0.45);
        sword.rotation.x = 0.75;
        arm.add(sword);
        root.add(arm);
        pincers.push(arm);
      }
      break;
    }

    case 'behemoth': {
      // Towering Magma Behemoth with curved bull horns & volcanic back plates
      const torso = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.75, 1.85), primaryMat);
      torso.position.set(0, 1.75, 0);
      root.add(torso);
      for (const s of [-0.55, 0, 0.55]) {
        const vent = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.92, 6), glowMat);
        vent.position.set(s, 2.85, -0.35);
        root.add(vent);
      }
      const head = new THREE.Group();
      head.position.set(0, 2.15, 1.18);
      const skull = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.92, 1.05), obsidianMat);
      makeEyePair(head, 0.32, 0.16, 0.54, 0.1);
      for (const s of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.4, 6), accentMat);
        horn.position.set(s * 0.72, 0.45, 0.25);
        horn.rotation.set(0.65, 0, s * -0.55);
        head.add(horn);
      }
      head.add(skull);
      root.add(head);
      heads.push(head);
      for (const s of [-1, 1]) {
        const arm = new THREE.Group();
        arm.position.set(s * 1.42, 1.72, 0.25);
        const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.64, 0), accentMat);
        fist.position.y = -0.82;
        arm.add(fist);
        root.add(arm);
        pincers.push(arm);
      }
      for (const s of [-0.66, 0.66]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.96, 0.78), obsidianMat);
        leg.position.set(s, 0.48, 0);
        root.add(leg);
      }
      break;
    }

    case 'specter': {
      // Floating Void Specter reaper with glowing energy scythe & orbiting dark moons
      const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.35, 10), primaryMat);
      cloak.position.set(0, 1.45, 0);
      root.add(cloak);
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), glowMat);
      core.position.set(0, 1.78, 0.58);
      root.add(core);
      const head = new THREE.Group();
      head.position.set(0, 2.65, 0.12);
      const hood = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.95, 8), obsidianMat);
      makeEyePair(head, 0.18, -0.04, 0.42, 0.085);
      head.add(hood);
      root.add(head);
      heads.push(head);
      // Orbiting void moons
      const moonRing = new THREE.Group();
      moonRing.position.set(0, 1.75, 0);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const moon = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), i === 0 ? glowMat : accentMat);
        moon.position.set(Math.cos(a) * 1.45, 0.25, Math.sin(a) * 1.45);
        moonRing.add(moon);
      }
      root.add(moonRing);
      tails.push(moonRing);
      // Glowing Phantom Scythe
      const arm = new THREE.Group();
      arm.position.set(0.88, 1.82, 0.28);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), obsidianMat);
      pole.rotation.x = 0.35;
      const blade = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.09, 6, 16, Math.PI * 0.85), glowMat);
      blade.position.set(-0.28, 1.05, 0.42);
      blade.rotation.z = 0.85;
      arm.add(pole, blade);
      root.add(arm);
      pincers.push(arm);
      break;
    }
  }

  // ─── 13 3D ACCESSORIES ───────────────────────────────────────────────────
  let accessoryMesh: THREE.Object3D | undefined;
  if (accessoryId && accessoryId !== 'none') {
    accessoryMesh = new THREE.Group();
    accessoryMesh.position.set(0, 2.25, 0.35);

    if (accessoryId === 'fang-mask') {
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.4, 0.52), obsidianMat);
      const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.36, 4), toothMat);
      f1.position.set(-0.26, -0.24, 0.28);
      const f2 = f1.clone();
      f2.position.x = 0.26;
      accessoryMesh.add(mask, f1, f2);
    } else if (accessoryId === 'obsidian-spikes') {
      for (let i = 0; i < 4; i++) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.72, 4), obsidianMat);
        sp.position.set(0, 0.22, -i * 0.46);
        accessoryMesh.add(sp);
      }
    } else if (accessoryId === 'laser-scanner') {
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.18, 0.42), glowMat);
      accessoryMesh.add(visor);
    } else if (accessoryId === 'plasma-horn') {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.19, 1.15, 5), glowMat);
      horn.rotation.x = -0.35;
      horn.position.y = 0.48;
      accessoryMesh.add(horn);
    } else if (accessoryId === 'inferno-halo') {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.08, 8, 28), glowMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.92;
      accessoryMesh.add(halo);
    } else if (accessoryId === 'apex-crown') {
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.54, 0.38, 6), accentMat);
      crown.position.y = 0.65;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const pt = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.4, 4), glowMat);
        pt.position.set(Math.cos(a) * 0.62, 0.96, Math.sin(a) * 0.62);
        accessoryMesh.add(pt);
      }
      accessoryMesh.add(crown);
    } else if (accessoryId === 'cyber-wings') {
      for (const s of [-1, 1]) {
        const cw = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.1, 0.55), glowMat);
        cw.position.set(s * 1.18, -0.35, -0.68);
        cw.rotation.set(0.2, s * -0.25, s * 0.38);
        accessoryMesh.add(cw);
      }
    } else if (accessoryId === 'battle-cape') {
      const cape = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.75, 0.12), primaryMat);
      cape.position.set(0, -1.05, -1.15);
      cape.rotation.x = 0.42;
      const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), accentMat);
      clasp.position.set(0, -0.28, -0.78);
      accessoryMesh.add(cape, clasp);
    } else if (accessoryId === 'twin-blades') {
      for (const s of [-1, 1]) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.4, 0.22), toothMat);
        blade.position.set(s * 0.35, -0.25, -0.82);
        blade.rotation.z = s * 0.68;
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.45, 6), glowMat);
        hilt.position.set(s * 1.05, 0.6, -0.82);
        hilt.rotation.z = s * 0.68;
        accessoryMesh.add(blade, hilt);
      }
    } else if (accessoryId === 'thunder-aura') {
      for (let i = 0; i < 2; i++) {
        const r = new THREE.Mesh(new THREE.TorusGeometry(1.35 + i * 0.28, 0.06, 6, 28), glowMat);
        r.position.y = -0.8;
        r.rotation.set(i === 0 ? Math.PI / 2.2 : 0.7, i * 0.9, 0);
        accessoryMesh.add(r);
      }
    } else if (accessoryId === 'shoulder-gun') {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.45, 8), obsidianMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0.88, -0.25, 0.25);
      const muzzle = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.05, 6, 12), glowMat);
      muzzle.position.set(0.88, -0.25, 0.98);
      accessoryMesh.add(barrel, muzzle);
    } else if (accessoryId === 'samurai-helm') {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.76, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), obsidianMat);
      dome.position.y = 0.55;
      const crest = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.075, 6, 16, Math.PI), accentMat);
      crest.position.set(0, 1.15, 0.36);
      crest.rotation.z = Math.PI;
      accessoryMesh.add(dome, crest);
    }

    root.add(accessoryMesh);
  }

  // ─── 3D AURA RINGS & ORBS ───────────────────────────────────────────────
  let auraGroup: THREE.Group | undefined;
  if (aura && aura !== 'none') {
    const auraColorMap: Record<Exclude<PetAuraId, 'none'>, number> = {
      flame: 0xf97316,
      electric: 0xfacc15,
      frost: 0x38bdf8,
      void: 0xa855f7,
      sakura: 0xf472b6,
      royal: 0xeab308,
    };
    const aCol = auraColorMap[aura];
    auraGroup = new THREE.Group();
    const ringMat = new THREE.MeshBasicMaterial({
      color: aCol,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.72, 2.02, 32), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    auraGroup.add(ring);
    const orbGeo = new THREE.OctahedronGeometry(0.18, 0);
    const orbMat = new THREE.MeshBasicMaterial({ color: aCol });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const orb = new THREE.Mesh(orbGeo, orbMat);
      orb.position.set(Math.cos(a) * 1.85, 1.0 + (i % 2) * 0.55, Math.sin(a) * 1.85);
      auraGroup.add(orb);
    }
    root.add(auraGroup);
  }

  // Translucent battle shield dome (hidden until Shield move active)
  const shieldDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.35, 16, 12),
    new THREE.MeshBasicMaterial({
      color: neonCol,
      wireframe: true,
      transparent: true,
      opacity: 0.0,
    })
  );
  shieldDome.position.y = 1.45;
  shieldDome.visible = false;
  root.add(shieldDome);

  root.scale.setScalar(stageScale);
  return {
    root,
    heads,
    jaws,
    wings,
    tails,
    eyes,
    tentacles,
    pincers,
    auraGroup,
    shieldDome,
    hitFlashMats,
    primaryMat,
    accentMat,
    glowMat,
    eyeMat,
    accessoryMesh,
    radius: 1.85 * stageScale,
  };
}

/** Shared calm idle animation for any BuiltPet (works in BOTH preview & 3D battle arena). */
export function animateBuiltPet(built: BuiltPet, t: number, shieldActive = false): void {
  if (built.wings.length === 2) {
    const flap = Math.sin(t * 6.5) * 0.28;
    built.wings[0].rotation.z = -0.1 + flap;
    built.wings[1].rotation.z = 0.1 - flap;
  }
  built.tails.forEach((tail) => {
    tail.rotation.y = Math.sin(t * 3.8) * 0.25;
  });
  built.jaws.forEach((jaw) => {
    jaw.rotation.x = 0.12 + Math.sin(t * 2.9) * 0.07;
  });
  built.tentacles.forEach((tent, idx) => {
    tent.rotation.z = Math.sin(t * 2.8 + idx) * 0.16;
  });
  built.pincers.forEach((p, idx) => {
    p.rotation.y = (idx === 0 ? -1 : 1) * (0.22 + Math.sin(t * 3.2) * 0.1);
  });
  if (built.auraGroup) {
    built.auraGroup.rotation.y = t * 1.15;
  }
  if (built.shieldDome) {
    built.shieldDome.visible = shieldActive;
    if (shieldActive) {
      built.shieldDome.rotation.y = t * 0.9;
      (built.shieldDome.material as THREE.MeshBasicMaterial).opacity = 0.28 + Math.sin(t * 5) * 0.08;
    }
  }
}

/**
 * Lightweight 3D Trainer Avatar standing beside each pet in the 3D Battle Arena & Preview.
 * Uses the user's ACTUAL equipped 3D Mork skin (1 of the 12 distinct skins!) with zero extra WebGL contexts.
 */
export function buildTrainerAvatar3D(opts: BuildTrainerOptions = {}): BuiltTrainer {
  const def = getMorkBuddy(opts.morkId || 'neko');
  const mood: AvatarMoodId = opts.avatarMood || 'brave';
  const bodyColor =
    opts.avatarColor && /^#[0-9a-fA-F]{6}$/.test(opts.avatarColor)
      ? hexToNum(opts.avatarColor, def.bodyHex)
      : def.bodyHex;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    metalness: def.finish === 'metallic' ? 0.88 : def.finish === 'crystal' ? 0.2 : 0.22,
    roughness: def.finish === 'matte' ? 0.78 : def.finish === 'crystal' ? 0.1 : 0.26,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: def.accentHex,
    metalness: 0.48,
    roughness: 0.22,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: def.eyeHex,
    emissive: def.eyeHex,
    emissiveIntensity: 1.8,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.4 });

  const root = new THREE.Group();
  const wings: THREE.Object3D[] = [];

  // Torso (distinct silhouette per avatar style)
  const torsoGeo =
    def.earStyle === 'mecha'
      ? new THREE.BoxGeometry(0.95, 1.05, 0.72)
      : def.earStyle === 'petal' || def.earStyle === 'angel'
        ? new THREE.ConeGeometry(0.66, 1.25, 10)
        : new THREE.CylinderGeometry(0.42, 0.56, 1.05, 10);
  const torso = new THREE.Mesh(torsoGeo, bodyMat);
  torso.position.y = 0.85;
  root.add(torso);

  // Chest badge / core
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), glowMat);
  core.position.set(0, 0.95, 0.46);
  root.add(core);

  // Feet
  for (const s of [-0.26, 0.26]) {
    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.18, 4, 8), accentMat);
    foot.position.set(s, 0.24, 0.06);
    root.add(foot);
  }

  // Arms
  const armGeo = new THREE.CapsuleGeometry(0.14, 0.42, 4, 8);
  const lArm = new THREE.Mesh(armGeo, accentMat);
  lArm.position.set(-0.62, 0.92, 0.06);
  const rArm = new THREE.Mesh(armGeo, accentMat);
  rArm.position.set(0.62, 0.92, 0.06);
  root.add(lArm, rArm);

  // Head group
  const head = new THREE.Group();
  head.position.set(0, 1.72, 0);
  const headGeo =
    def.earStyle === 'mecha'
      ? new THREE.BoxGeometry(0.92, 0.78, 0.86)
      : new THREE.SphereGeometry(0.5, 12, 10);
  const skull = new THREE.Mesh(headGeo, bodyMat);
  head.add(skull);

  // Face visor
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.3, 0.24), darkMat);
  visor.position.set(0, 0.02, 0.42);
  head.add(visor);
  for (const s of [-0.18, 0.18]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), glowMat);
    eye.position.set(s, 0.02, 0.54);
    head.add(eye);
  }

  // Signature headgear matching the 12 distinct Mork skins
  let halo: THREE.Object3D | undefined;
  if (def.earStyle === 'cat' || def.earStyle === 'fox') {
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.18, def.earStyle === 'fox' ? 0.56 : 0.4, 4), accentMat);
      ear.position.set(s * 0.32, 0.52, 0);
      ear.rotation.z = s * -0.22;
      head.add(ear);
    }
  } else if (def.earStyle === 'bunny') {
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.62, 4, 8), accentMat);
      ear.position.set(s * 0.24, 0.78, 0);
      ear.rotation.z = s * -0.14;
      head.add(ear);
    }
  } else if (def.earStyle === 'panda') {
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), darkMat);
      ear.position.set(s * 0.4, 0.42, 0);
      head.add(ear);
    }
  } else if (def.earStyle === 'dragon' || def.earStyle === 'mecha') {
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.52, 5), glowMat);
      horn.position.set(s * 0.34, 0.55, -0.05);
      horn.rotation.set(-0.3, 0, s * -0.4);
      head.add(horn);
    }
  } else if (def.earStyle === 'ninja') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.08, 6, 16), accentMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.18;
    head.add(band);
  } else if (def.earStyle === 'orbit') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.05, 6, 24), glowMat);
    ring.rotation.x = Math.PI / 2.4;
    head.add(ring);
    halo = ring;
  } else if (def.earStyle === 'crown') {
    const cr = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.3, 0.28, 6), accentMat);
    cr.position.y = 0.52;
    head.add(cr);
  } else if (def.earStyle === 'angel' || def.earStyle === 'wing') {
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.05, 6, 20), glowMat);
    h.rotation.x = Math.PI / 2;
    h.position.y = 0.68;
    head.add(h);
    halo = h;
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 0.08), accentMat);
      w.position.set(s * 0.72, 1.18, -0.36);
      w.rotation.z = s * 0.25;
      root.add(w);
      wings.push(w);
    }
  } else if (def.earStyle === 'petal') {
    const fl = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.08, 6, 12), accentMat);
    fl.rotation.x = Math.PI / 2;
    fl.position.y = 0.46;
    head.add(fl);
  }

  // Customizable Trainer Accessory Overlay
  if (opts.avatarAccessory === 'crown') {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.32, 0.26, 6), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8, roughness: 0.2 }));
    c.position.y = 0.56;
    head.add(c);
  } else if (opts.avatarAccessory === 'halo') {
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.055, 6, 20), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
    h.rotation.x = Math.PI / 2;
    h.position.y = 0.74;
    head.add(h);
    halo = h;
  } else if (opts.avatarAccessory === 'visor') {
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.16, 0.26), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
    v.position.set(0, 0.03, 0.5);
    head.add(v);
  } else if (opts.avatarAccessory === 'wings') {
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.48, 0.08), new THREE.MeshStandardMaterial({ color: def.eyeHex, emissive: def.eyeHex, emissiveIntensity: 0.8 }));
      w.position.set(s * 0.78, 1.25, -0.35);
      w.rotation.z = s * 0.25;
      root.add(w);
      wings.push(w);
    }
  } else if (opts.avatarAccessory === 'cape') {
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.15, 0.08), accentMat);
    cape.position.set(0, 0.78, -0.45);
    cape.rotation.x = 0.22;
    root.add(cape);
  }

  root.add(head);
  return { root, head, lArm, rArm, wings, halo, mood, bodyMat };
}

export function animateBuiltTrainer(tr: BuiltTrainer, t: number, cheer = 0): void {
  const hypeMult = cheer > 0 ? 3.2 : tr.mood === 'hype' || tr.mood === 'fierce' ? 1.5 : 0.8;
  tr.root.position.y = Math.abs(Math.sin(t * 2.6 * hypeMult)) * (cheer > 0 ? 0.35 : 0.06);
  const armWave = Math.sin(t * 4.5 * hypeMult) * (cheer > 0 ? 0.85 : 0.18);
  tr.lArm.rotation.z = cheer > 0 ? 2.1 + armWave * 0.4 : 0.2 + armWave * 0.3;
  tr.rArm.rotation.z = cheer > 0 ? -2.1 - armWave * 0.4 : -0.2 - armWave * 0.3;
  if (tr.halo) tr.halo.rotation.z = t * 1.4;
  tr.wings.forEach((w, i) => {
    w.rotation.z = (i === 0 ? -0.25 : 0.25) + (i === 0 ? 1 : -1) * Math.sin(t * 5) * 0.14;
  });
}
