import React, { useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import {
  Crosshair,
  Crown,
  Flame,
  Orbit,
  ShieldAlert,
  Skull,
  Sparkles,
  Swords,
  Wind,
  Zap,
} from 'lucide-react';
import * as THREE from 'three';
import {
  applyStudioEnvironment,
  probeSoftwareGl,
  scheduleSoftwareSafeFrame,
} from '../lib/threeSetup';
import { playDangerEntry, playEntryEffect, playPetRoar } from '../lib/sounds';
import type { EntryAnimationDef } from '../lib/entryAnimations';
import {
  getEntryVisualConfig,
  type EntryFloorMode,
  type EntryOverlayFx,
  type EntrySceneType,
  type EntryVisualConfig,
} from '../lib/entryVisuals';

type DangerGroup = EntryAnimationDef['group'];

interface Dangerous3DEntryOverlayProps {
  memberName: string;
  entryId?: string;
  entryName: string;
  petName?: string;
  petSpeciesId?: string;
  group?: DangerGroup;
  rarity?: EntryAnimationDef['rarity'];
  onDone: () => void;
}

function seededRand(seed: number): () => number {
  let s = seed || 1337;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function SceneBadgeIcon({ scene, className }: { scene: EntrySceneType; className?: string }) {
  switch (scene) {
    case 'katana':
    case 'phantom-blade':
    case 'shuriken-star':
    case 'chrome-sentinel':
      return <Swords className={className} />;
    case 'blackhole':
    case 'planet-orbit':
    case 'warp-tunnel':
    case 'chimera-rings':
    case 'eclipse':
      return <Orbit className={className} />;
    case 'hellgate':
    case 'sovereign':
      return <Skull className={className} />;
    case 'dragon':
    case 'volcano':
    case 'meteor':
    case 'supernova':
      return <Flame className={className} />;
    case 'orbital-beam':
    case 'radar-sonar':
    case 'recoil-cannon':
    case 'code-monolith':
      return <Crosshair className={className} />;
    case 'thunder':
    case 'bolt-arc':
    case 'coil-surge':
    case 'mech-reactor':
      return <Zap className={className} />;
    case 'cyclone-blades':
    case 'vortex-tornado':
    case 'tsunami':
    case 'aurora-ribbons':
      return <Wind className={className} />;
    case 'vault-gate':
    case 'viper':
    case 'tectonic':
    case 'glitch-cubes':
      return <ShieldAlert className={className} />;
    case 'diamond-prism':
    case 'nova-star':
    case 'petal-vortex':
    case 'nebula-cloud':
    case 'frost-crystal':
      return <Sparkles className={className} />;
    default:
      return <Crown className={className} />;
  }
}

interface BuiltScene {
  root: THREE.Group;
  spinners: { obj: THREE.Object3D; axis: 'x' | 'y' | 'z'; speed: number }[];
  wings: THREE.Object3D[];
  doors: THREE.Object3D[];
  pulseMeshes: THREE.Object3D[];
  rings: THREE.Mesh[];
  floaters: { obj: THREE.Object3D; baseY: number; phase: number; amp: number }[];
}

function buildSceneAssembly(cfg: EntryVisualConfig): BuiltScene {
  const root = new THREE.Group();
  const spinners: BuiltScene['spinners'] = [];
  const wings: THREE.Object3D[] = [];
  const doors: THREE.Object3D[] = [];
  const pulseMeshes: THREE.Object3D[] = [];
  const rings: THREE.Mesh[] = [];
  const floaters: BuiltScene['floaters'] = [];
  const rand = seededRand(cfg.seed);

  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x0b1020,
    metalness: 0.9,
    roughness: 0.18,
  });
  const primaryMat = new THREE.MeshStandardMaterial({
    color: cfg.primary,
    emissive: cfg.primary,
    emissiveIntensity: 1.85,
    metalness: 0.45,
    roughness: 0.2,
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: cfg.secondary,
    emissive: cfg.secondary,
    emissiveIntensity: 1.55,
    metalness: 0.52,
    roughness: 0.24,
  });
  const hiMat = new THREE.MeshStandardMaterial({
    color: cfg.highlight,
    emissive: cfg.highlight,
    emissiveIntensity: 1.35,
    metalness: 0.3,
    roughness: 0.15,
  });
  const wireMat = new THREE.MeshBasicMaterial({
    color: cfg.secondary,
    wireframe: true,
    transparent: true,
    opacity: 0.55,
  });

  switch (cfg.scene) {
    case 'phantom-blade': {
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.45, 7.6, 4), primaryMat);
      blade.position.y = 0.4;
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.16, 6.2, 0.14), darkMat);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.2, 0.32), hiMat);
      guard.position.y = -1.9;
      const aura1 = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.05, 8, 40), primaryMat);
      aura1.rotation.x = Math.PI * 0.42;
      const aura2 = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.04, 8, 40), secondaryMat);
      aura2.rotation.y = Math.PI * 0.38;
      root.add(blade, spine, guard, aura1, aura2);
      spinners.push({ obj: aura1, axis: 'z', speed: 2.8 }, { obj: aura2, axis: 'z', speed: -2.1 });
      break;
    }

    case 'katana': {
      for (let i = 0; i < 2; i++) {
        const sword = new THREE.Group();
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 7.6, 0.08), darkMat);
        const edge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 7.9, 0.12), i === 0 ? primaryMat : secondaryMat);
        const guard = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.18, 0.26), hiMat);
        guard.position.y = -1.8;
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.8, 8), darkMat);
        hilt.position.y = -2.8;
        sword.add(blade, edge, guard, hilt);
        sword.rotation.z = i === 0 ? Math.PI / 3.8 : -Math.PI / 3.8;
        root.add(sword);
        spinners.push({ obj: sword, axis: 'z', speed: i === 0 ? 1.8 : -1.8 });
      }
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), hiMat);
      root.add(core);
      pulseMeshes.push(core);
      break;
    }

    case 'shuriken-star': {
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.22, 16), darkMat);
      hub.rotation.x = Math.PI / 2;
      const center = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.1, 8, 24), hiMat);
      root.add(hub, center);
      const bladeCount = 6;
      const star = new THREE.Group();
      for (let i = 0; i < bladeCount; i++) {
        const a = (i / bladeCount) * Math.PI * 2;
        const arm = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.8, 4), i % 2 === 0 ? primaryMat : secondaryMat);
        arm.position.set(Math.cos(a) * 2.1, Math.sin(a) * 2.1, 0);
        arm.rotation.z = a - Math.PI / 2 + 0.32;
        star.add(arm);
      }
      root.add(star);
      spinners.push({ obj: star, axis: 'z', speed: 6.2 });
      break;
    }

    case 'bolt-arc':
    case 'thunder': {
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 0), hiMat);
      root.add(core);
      pulseMeshes.push(core);
      const boltCount = cfg.scene === 'thunder' ? 4 : 3;
      for (let b = 0; b < boltCount; b++) {
        const g = new THREE.Group();
        const xOff = (b - (boltCount - 1) / 2) * 1.9;
        for (let s = 0; s < 6; s++) {
          const seg = new THREE.Mesh(
            new THREE.BoxGeometry(0.22, 1.5, 0.22),
            s % 2 === 0 ? primaryMat : secondaryMat
          );
          seg.position.set(xOff + (s % 2 === 0 ? -0.35 : 0.35), 3.75 - s * 1.4, (rand() - 0.5) * 0.4);
          seg.rotation.z = s % 2 === 0 ? -0.46 : 0.46;
          g.add(seg);
        }
        root.add(g);
        floaters.push({ obj: g, baseY: 0, phase: b * 1.6, amp: 0.35 });
      }
      const arc = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.08, 8, 36), primaryMat);
      root.add(arc);
      spinners.push({ obj: arc, axis: 'x', speed: 3.1 });
      break;
    }

    case 'shock-sphere': {
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 2), primaryMat);
      const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(2.35, 1), wireMat);
      const band1 = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.12, 10, 48), secondaryMat);
      const band2 = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.08, 10, 48), hiMat);
      band2.rotation.x = Math.PI / 2;
      root.add(core, shell, band1, band2);
      pulseMeshes.push(core);
      spinners.push(
        { obj: shell, axis: 'y', speed: -2.4 },
        { obj: band1, axis: 'x', speed: 3.2 },
        { obj: band2, axis: 'y', speed: 2.9 }
      );
      break;
    }

    case 'armor-card': {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(3.6, 5.1, 0.24), darkMat);
      const trimT = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.18, 0.32), primaryMat);
      trimT.position.y = 2.6;
      const trimB = trimT.clone();
      trimB.position.y = -2.6;
      const trimL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 5.3, 0.32), secondaryMat);
      trimL.position.x = -1.85;
      const trimR = trimL.clone();
      trimR.position.x = 1.85;
      const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(1.0, 0), hiMat);
      emblem.position.z = 0.4;
      const card = new THREE.Group();
      card.add(plate, trimT, trimB, trimL, trimR, emblem);
      root.add(card);
      spinners.push({ obj: card, axis: 'y', speed: 2.7 }, { obj: emblem, axis: 'z', speed: 4.0 });
      break;
    }

    case 'vault-gate':
    case 'curtain-hall': {
      const isCurtain = cfg.scene === 'curtain-hall';
      const panelGeo = new THREE.BoxGeometry(3.2, 6.2, isCurtain ? 0.28 : 0.6);
      const leftDoor = new THREE.Mesh(panelGeo, isCurtain ? primaryMat : darkMat);
      leftDoor.position.set(-1.62, 0, 0);
      const rightDoor = new THREE.Mesh(panelGeo, isCurtain ? secondaryMat : darkMat);
      rightDoor.position.set(1.62, 0, 0);
      if (!isCurtain) {
        const sL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 6.2, 0.72), primaryMat);
        sL.position.x = 1.4;
        leftDoor.add(sL);
        const sR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 6.2, 0.72), secondaryMat);
        sR.position.x = -1.4;
        rightDoor.add(sR);
      }
      const core = new THREE.Mesh(
        isCurtain ? new THREE.OctahedronGeometry(1.3, 0) : new THREE.TorusGeometry(1.6, 0.2, 8, 8),
        hiMat
      );
      root.add(leftDoor, rightDoor, core);
      doors.push(leftDoor, rightDoor);
      spinners.push({ obj: core, axis: 'z', speed: 2.6 });
      break;
    }

    case 'recoil-cannon': {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.05, 5.2, 12), darkMat);
      barrel.rotation.x = Math.PI / 2;
      const muzzle = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.16, 10, 24), primaryMat);
      muzzle.position.z = 2.6;
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 16), hiMat);
      core.position.z = 2.4;
      const finRing = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.4, 2.4), secondaryMat);
        fin.position.set(Math.cos(a) * 1.55, Math.sin(a) * 1.55, 0.3);
        fin.rotation.z = a - Math.PI / 2;
        finRing.add(fin);
      }
      root.add(barrel, muzzle, core, finRing);
      pulseMeshes.push(core);
      spinners.push({ obj: finRing, axis: 'z', speed: 3.4 });
      break;
    }

    case 'vortex-tornado':
    case 'cyclone-blades': {
      const levels = 11;
      for (let i = 0; i < levels; i++) {
        const radius = 0.55 + i * 0.29;
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(radius, cfg.scene === 'cyclone-blades' ? 0.08 : 0.11, 8, cfg.scene === 'cyclone-blades' ? 6 : 36),
          i % 2 === 0 ? primaryMat : secondaryMat
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = -3.0 + i * 0.58;
        root.add(ring);
        spinners.push({ obj: ring, axis: 'z', speed: (i % 2 === 0 ? 1 : -1) * (3.2 + i * 0.32) });
      }
      break;
    }

    case 'glitch-cubes': {
      for (let i = 0; i < 20; i++) {
        const size = 0.45 + rand() * 0.9;
        const cube = new THREE.Mesh(
          new THREE.BoxGeometry(size, size, size),
          i % 3 === 0 ? primaryMat : i % 3 === 1 ? secondaryMat : wireMat
        );
        const bx = (rand() - 0.5) * 6.4;
        const by = (rand() - 0.5) * 4.8;
        const bz = (rand() - 0.5) * 3.8;
        cube.position.set(bx, by, bz);
        root.add(cube);
        spinners.push({ obj: cube, axis: i % 2 === 0 ? 'x' : 'y', speed: 1.5 + rand() * 4 });
        floaters.push({ obj: cube, baseY: by, phase: rand() * Math.PI * 2, amp: 0.45 });
      }
      break;
    }

    case 'orbital-beam': {
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 24, 18), primaryMat);
      const outer = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 24, 16, 1, true), wireMat);
      const ret1 = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.11, 8, 48), primaryMat);
      const ret2 = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.09, 8, 6), secondaryMat);
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), hiMat);
      root.add(beam, outer, ret1, ret2, core);
      spinners.push(
        { obj: outer, axis: 'y', speed: 3.0 },
        { obj: ret1, axis: 'x', speed: 1.8 },
        { obj: ret2, axis: 'z', speed: -3.2 },
        { obj: core, axis: 'y', speed: 4.1 }
      );
      break;
    }

    case 'coil-surge': {
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.95, 24, 24), hiMat);
      root.add(core);
      pulseMeshes.push(core);
      for (let i = 0; i < 6; i++) {
        const torus = new THREE.Mesh(
          new THREE.TorusGeometry(1.5 + i * 0.42, 0.08, 8, 42),
          i % 2 === 0 ? primaryMat : secondaryMat
        );
        torus.rotation.x = i * 0.48;
        torus.rotation.y = i * 0.65;
        root.add(torus);
        spinners.push({ obj: torus, axis: i % 2 === 0 ? 'y' : 'x', speed: (i % 2 === 0 ? 1 : -1) * (2.6 + i * 0.25) });
      }
      break;
    }

    case 'code-monolith': {
      const mono = new THREE.Mesh(new THREE.BoxGeometry(2.1, 5.8, 0.9), darkMat);
      root.add(mono);
      for (let i = 0; i < 9; i++) {
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(1.6 + rand() * 1.6, 0.14, 1.04),
          i % 2 === 0 ? primaryMat : secondaryMat
        );
        bar.position.y = -2.4 + i * 0.6;
        root.add(bar);
        floaters.push({ obj: bar, baseY: bar.position.y, phase: i * 0.7, amp: 0.18 });
      }
      const frame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 6.4, 1.4), wireMat);
      root.add(frame);
      spinners.push({ obj: frame, axis: 'y', speed: -1.1 });
      break;
    }

    case 'mech-reactor': {
      const core = new THREE.Mesh(new THREE.SphereGeometry(1.1, 24, 24), hiMat);
      const hexOuter = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.24, 8, 6), darkMat);
      const hexGlow = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.12, 8, 6), primaryMat);
      const inner = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.1, 8, 3), secondaryMat);
      root.add(core, hexOuter, hexGlow, inner);
      pulseMeshes.push(core);
      spinners.push(
        { obj: hexGlow, axis: 'z', speed: 2.2 },
        { obj: inner, axis: 'z', speed: -3.8 }
      );
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.4, 0.35), secondaryMat);
        strut.position.set(Math.cos(a) * 2.9, Math.sin(a) * 2.9, 0);
        strut.rotation.z = a - Math.PI / 2;
        root.add(strut);
      }
      break;
    }

    case 'radar-sonar': {
      for (let i = 0; i < 4; i++) {
        const r = new THREE.Mesh(
          new THREE.TorusGeometry(1.0 + i * 0.85, 0.06, 8, 48),
          i % 2 === 0 ? primaryMat : secondaryMat
        );
        root.add(r);
        rings.push(r);
      }
      const arm = new THREE.Group();
      const needle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.6, 0.12), hiMat);
      needle.position.y = 1.8;
      arm.add(needle);
      root.add(arm);
      spinners.push({ obj: arm, axis: 'z', speed: 4.2 });
      const blip = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), secondaryMat);
      blip.position.set(1.6, 1.2, 0.1);
      root.add(blip);
      pulseMeshes.push(blip);
      break;
    }

    case 'synth-sun': {
      const sun = new THREE.Mesh(new THREE.CircleGeometry(2.6, 40), primaryMat);
      sun.position.z = -1.2;
      root.add(sun);
      for (let i = 0; i < 5; i++) {
        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(5.6, 0.18 + i * 0.05, 0.1),
          new THREE.MeshBasicMaterial({ color: cfg.bg })
        );
        stripe.position.set(0, -0.35 - i * 0.45, -1.0);
        root.add(stripe);
      }
      const arc = new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.09, 8, 48), secondaryMat);
      arc.position.z = -0.8;
      root.add(arc);
      spinners.push({ obj: arc, axis: 'z', speed: 1.4 });
      break;
    }

    case 'quantum-twins': {
      const tL = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 1), primaryMat);
      tL.position.x = -2.0;
      const tR = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 1), secondaryMat);
      tR.position.x = 2.0;
      const link = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.07, 8, 48), hiMat);
      const orbit = new THREE.Group();
      orbit.add(tL, tR, link);
      root.add(orbit);
      spinners.push(
        { obj: orbit, axis: 'y', speed: 3.1 },
        { obj: tL, axis: 'z', speed: 3.5 },
        { obj: tR, axis: 'z', speed: -3.5 }
      );
      break;
    }

    case 'warp-tunnel': {
      for (let i = 0; i < 9; i++) {
        const portal = new THREE.Mesh(
          new THREE.TorusGeometry(1.2 + i * 0.42, 0.08, 8, 36),
          i % 2 === 0 ? primaryMat : secondaryMat
        );
        portal.position.z = -6 + i * 1.45;
        root.add(portal);
        spinners.push({ obj: portal, axis: 'z', speed: (i % 2 === 0 ? 1 : -1) * 2.8 });
      }
      break;
    }

    case 'nova-star':
    case 'supernova': {
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(cfg.scene === 'supernova' ? 1.5 : 1.0, 1), hiMat);
      root.add(core);
      pulseMeshes.push(core);
      const spikes = cfg.scene === 'supernova' ? 14 : 8;
      for (let i = 0; i < spikes; i++) {
        const theta = (i / spikes) * Math.PI * 2;
        const phi = ((i % 3) - 1) * 0.65;
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(0.24, cfg.scene === 'supernova' ? 4.4 : 3.2, 4),
          i % 2 === 0 ? primaryMat : secondaryMat
        );
        const dir = new THREE.Vector3(Math.cos(theta) * Math.cos(phi), Math.sin(phi), Math.sin(theta) * Math.cos(phi));
        cone.position.copy(dir).multiplyScalar(1.8);
        cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        root.add(cone);
      }
      break;
    }

    case 'planet-orbit': {
      const planet = new THREE.Mesh(new THREE.SphereGeometry(1.55, 28, 22), primaryMat);
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.22, 8, 56), secondaryMat);
      ring1.rotation.x = Math.PI * 0.42;
      const moon = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 16), hiMat);
      moon.position.set(3.2, 0.8, 0);
      const moonPivot = new THREE.Group();
      moonPivot.add(moon);
      root.add(planet, ring1, moonPivot);
      spinners.push(
        { obj: moonPivot, axis: 'y', speed: 2.8 },
        { obj: ring1, axis: 'z', speed: 1.5 }
      );
      break;
    }

    case 'nebula-cloud': {
      for (let i = 0; i < 14; i++) {
        const orb = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.75 + rand() * 0.85, 1),
          i % 3 === 0 ? primaryMat : i % 3 === 1 ? secondaryMat : hiMat
        );
        orb.material = orb.material.clone();
        (orb.material as THREE.MeshStandardMaterial).transparent = true;
        (orb.material as THREE.MeshStandardMaterial).opacity = 0.52;
        const a = (i / 14) * Math.PI * 2;
        const r = 0.8 + rand() * 2.2;
        orb.position.set(Math.cos(a) * r, (rand() - 0.5) * 2.4, Math.sin(a) * r);
        root.add(orb);
        pulseMeshes.push(orb);
      }
      break;
    }

    case 'eclipse': {
      const corona = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.28, 12, 64), primaryMat);
      const corona2 = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.08, 10, 64), secondaryMat);
      const disk = new THREE.Mesh(
        new THREE.CircleGeometry(1.98, 48),
        new THREE.MeshBasicMaterial({ color: 0x020003 })
      );
      disk.position.z = 0.1;
      root.add(corona, corona2, disk);
      pulseMeshes.push(corona);
      spinners.push({ obj: corona2, axis: 'z', speed: 1.5 });
      break;
    }

    case 'blackhole': {
      const hole = new THREE.Mesh(
        new THREE.SphereGeometry(1.38, 32, 24),
        new THREE.MeshBasicMaterial({ color: 0x010004 })
      );
      const acc1 = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.24, 12, 64), primaryMat);
      acc1.rotation.x = Math.PI * 0.43;
      const acc2 = new THREE.Mesh(new THREE.TorusGeometry(3.3, 0.1, 10, 64), secondaryMat);
      acc2.rotation.x = -Math.PI * 0.34;
      acc2.rotation.y = Math.PI * 0.22;
      const photon = new THREE.Mesh(new THREE.TorusGeometry(1.68, 0.08, 8, 52), hiMat);
      root.add(hole, acc1, acc2, photon);
      spinners.push(
        { obj: acc1, axis: 'z', speed: 3.4 },
        { obj: acc2, axis: 'z', speed: -2.4 },
        { obj: photon, axis: 'y', speed: 2.0 }
      );
      break;
    }

    case 'aurora-ribbons': {
      for (let i = 0; i < 4; i++) {
        const rib = new THREE.Mesh(
          new THREE.TorusGeometry(2.1 + i * 0.55, 0.14, 6, 48, Math.PI * 1.35),
          i % 2 === 0 ? primaryMat : i === 1 ? secondaryMat : hiMat
        );
        rib.position.y = -0.8 + i * 0.65;
        rib.rotation.z = i * 0.6;
        root.add(rib);
        spinners.push({ obj: rib, axis: 'y', speed: (i % 2 === 0 ? 1 : -1) * 1.2 });
      }
      break;
    }

    case 'meteor':
    case 'volcano':
    case 'tectonic': {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.7, 0), darkMat);
      const lava = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 1), primaryMat);
      root.add(rock, lava);
      pulseMeshes.push(lava);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const spike = new THREE.Mesh(
          new THREE.ConeGeometry(0.36, 2.3, 5),
          i % 2 === 0 ? primaryMat : secondaryMat
        );
        spike.position.set(Math.cos(a) * 2.3, Math.sin(a) * 2.3, (i % 3 - 1) * 0.6);
        spike.rotation.z = a - Math.PI / 2;
        root.add(spike);
        floaters.push({ obj: spike, baseY: spike.position.y, phase: i * 0.8, amp: 0.25 });
      }
      break;
    }

    case 'frost-crystal':
    case 'diamond-prism': {
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(1.9, 0), hiMat);
      gem.scale.set(0.85, 1.55, 0.85);
      const shell = new THREE.Mesh(new THREE.OctahedronGeometry(2.55, 0), wireMat);
      shell.scale.set(0.95, 1.65, 0.95);
      root.add(gem, shell);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const shard = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.45, 0),
          i % 2 === 0 ? primaryMat : secondaryMat
        );
        shard.scale.set(0.5, 1.7, 0.5);
        shard.position.set(Math.cos(a) * 2.7, (i % 2 - 0.5) * 1.4, Math.sin(a) * 2.7);
        root.add(shard);
        floaters.push({ obj: shard, baseY: shard.position.y, phase: a, amp: 0.4 });
      }
      spinners.push({ obj: gem, axis: 'y', speed: 2.0 }, { obj: shell, axis: 'y', speed: -1.4 });
      break;
    }

    case 'tsunami': {
      for (let i = 0; i < 7; i++) {
        const wave = new THREE.Mesh(
          new THREE.TorusGeometry(1.2 + i * 0.48, 0.14, 10, 40, Math.PI * 1.2),
          i % 2 === 0 ? primaryMat : secondaryMat
        );
        wave.position.set(0, -1.5 + i * 0.45, -i * 0.35);
        wave.rotation.z = -0.3 + i * 0.1;
        root.add(wave);
        floaters.push({ obj: wave, baseY: wave.position.y, phase: i * 0.55, amp: 0.38 });
      }
      break;
    }

    case 'petal-vortex': {
      const center = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), hiMat);
      root.add(center);
      const vortex = new THREE.Group();
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2;
        const r = 1.4 + (i % 4) * 0.55;
        const petal = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.26, 0),
          i % 2 === 0 ? primaryMat : secondaryMat
        );
        petal.scale.set(1.5, 0.25, 0.8);
        petal.position.set(Math.cos(a) * r, (rand() - 0.5) * 3.0, Math.sin(a) * r);
        petal.rotation.set(rand() * 2, a, rand() * 2);
        vortex.add(petal);
      }
      root.add(vortex);
      spinners.push({ obj: vortex, axis: 'y', speed: 2.5 });
      break;
    }

    case 'viper': {
      const fL = new THREE.Mesh(new THREE.ConeGeometry(0.26, 2.3, 5), primaryMat);
      fL.position.set(-0.7, 0.3, 0.6);
      fL.rotation.z = Math.PI + 0.18;
      const fR = new THREE.Mesh(new THREE.ConeGeometry(0.26, 2.3, 5), secondaryMat);
      fR.position.set(0.7, 0.3, 0.6);
      fR.rotation.z = Math.PI - 0.18;
      root.add(fL, fR);
      const coil = new THREE.Group();
      for (let i = 0; i < 26; i++) {
        const a = i * 0.55;
        const r = 1.65 + Math.sin(i * 0.35) * 0.45;
        const seg = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), i % 2 === 0 ? primaryMat : secondaryMat);
        seg.position.set(Math.cos(a) * r, -3.2 + i * 0.26, Math.sin(a) * r);
        coil.add(seg);
      }
      root.add(coil);
      spinners.push({ obj: coil, axis: 'y', speed: 2.8 });
      break;
    }

    case 'dragon': {
      const skull = new THREE.Mesh(new THREE.ConeGeometry(1.05, 3.4, 6), darkMat);
      skull.rotation.x = Math.PI / 2;
      const eL = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), hiMat);
      eL.position.set(-0.44, 0.26, 1.05);
      const eR = eL.clone();
      eR.position.x = 0.44;
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.2, 5), primaryMat);
      horn.rotation.x = -Math.PI * 0.35;
      horn.position.set(0, 1.2, -0.5);
      root.add(skull, eL, eR, horn);
      const mkWing = (side: number) => {
        const w = new THREE.Group();
        const spar = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.22, 0.22), darkMat);
        spar.position.set(side * 2.0, 0.5, 0);
        spar.rotation.z = side * 0.26;
        const b1 = new THREE.Mesh(new THREE.ConeGeometry(0.95, 3.6, 4), primaryMat);
        b1.rotation.z = side * -Math.PI * 0.42;
        b1.position.set(side * 2.6, 0.05, -0.2);
        const b2 = new THREE.Mesh(new THREE.ConeGeometry(0.75, 2.7, 4), secondaryMat);
        b2.rotation.z = side * -Math.PI * 0.62;
        b2.position.set(side * 1.7, -0.55, -0.15);
        w.add(spar, b1, b2);
        return w;
      };
      const wL = mkWing(-1);
      const wR = mkWing(1);
      root.add(wL, wR);
      wings.push(wL, wR);
      break;
    }

    case 'hellgate': {
      const pL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 7.2, 1.1), darkMat);
      pL.position.set(-3.3, 0, 0);
      const pR = pL.clone();
      pR.position.x = 3.3;
      const arch = new THREE.Mesh(new THREE.BoxGeometry(7.7, 0.85, 1.25), darkMat);
      arch.position.set(0, 3.55, 0);
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.25, 1), primaryMat);
      root.add(pL, pR, arch, core);
      const upperJaw = new THREE.Group();
      const lowerJaw = new THREE.Group();
      for (let i = -2; i <= 2; i++) {
        const tf = new THREE.Mesh(new THREE.ConeGeometry(0.28, i === 0 ? 1.8 : 1.35, 5), primaryMat);
        tf.rotation.z = Math.PI;
        tf.position.set(i * 0.92, 1.9, 0.35);
        upperJaw.add(tf);
        const bf = new THREE.Mesh(new THREE.ConeGeometry(0.28, i === 0 ? 1.7 : 1.25, 5), secondaryMat);
        bf.position.set(i * 0.92, -1.9, 0.35);
        lowerJaw.add(bf);
      }
      root.add(upperJaw, lowerJaw);
      doors.push(upperJaw, lowerJaw);
      spinners.push({ obj: core, axis: 'y', speed: 2.5 });
      break;
    }

    case 'chimera-rings': {
      for (let i = 0; i < 4; i++) {
        const m = i % 3 === 0 ? primaryMat : i % 3 === 1 ? secondaryMat : hiMat;
        const r = new THREE.Mesh(new THREE.TorusGeometry(1.4 + i * 0.62, 0.14, 10, 48), m);
        r.rotation.set(i * 0.55, i * 0.72, 0);
        root.add(r);
        spinners.push({ obj: r, axis: i % 2 === 0 ? 'x' : 'y', speed: (i % 2 === 0 ? 1 : -1) * (2.2 + i * 0.45) });
      }
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), hiMat);
      root.add(core);
      pulseMeshes.push(core);
      break;
    }

    case 'champion-hammer': {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 6.2, 10), darkMat);
      handle.position.y = -0.7;
      const head = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.65, 1.65), darkMat);
      head.position.y = 1.9;
      const capL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.8, 1.8), primaryMat);
      capL.position.set(-1.75, 1.9, 0);
      const capR = capL.clone();
      capR.position.x = 1.75;
      const belt = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.28, 1.82), secondaryMat);
      belt.position.y = 1.9;
      const hammer = new THREE.Group();
      hammer.add(handle, head, capL, capR, belt);
      hammer.rotation.z = -0.35;
      root.add(hammer);
      spinners.push({ obj: hammer, axis: 'y', speed: 2.0 });
      break;
    }

    case 'chrome-sentinel': {
      const shield = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 1.6, 0.35, 6), hiMat);
      shield.rotation.x = Math.PI / 2;
      const inner = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), secondaryMat);
      inner.position.z = 0.5;
      const bladeL = new THREE.Mesh(new THREE.ConeGeometry(0.28, 6.4, 4), primaryMat);
      bladeL.position.x = -2.35;
      bladeL.rotation.z = 0.2;
      const bladeR = bladeL.clone();
      bladeR.position.x = 2.35;
      bladeR.rotation.z = -0.2;
      root.add(shield, inner, bladeL, bladeR);
      spinners.push({ obj: inner, axis: 'z', speed: 4.0 });
      break;
    }

    case 'gold-monarch':
    case 'titan-crown':
    case 'sovereign':
    default: {
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.2, 0), cfg.scene === 'gold-monarch' ? hiMat : darkMat);
      const crownBase = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.2, 10, 8), primaryMat);
      crownBase.rotation.x = Math.PI / 2.2;
      crownBase.position.y = 0.85;
      root.add(core, crownBase);
      const spikes = cfg.scene === 'sovereign' ? 10 : 8;
      for (let i = 0; i < spikes; i++) {
        const a = (i / spikes) * Math.PI * 2;
        const p = new THREE.Mesh(
          new THREE.ConeGeometry(0.26, 1.65, 5),
          i % 2 === 0 ? primaryMat : i % 3 === 0 ? hiMat : secondaryMat
        );
        p.position.set(Math.cos(a) * 2.15, 1.55, Math.sin(a) * 2.15);
        root.add(p);
        floaters.push({ obj: p, baseY: 1.55, phase: a, amp: 0.2 });
      }
      if (cfg.scene === 'sovereign') {
        const halo = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.08, 8, 64), hiMat);
        const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 7.2, 0.1), primaryMat);
        h1.rotation.z = Math.PI / 4;
        const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 7.2, 0.1), secondaryMat);
        h2.rotation.z = -Math.PI / 4;
        root.add(halo, h1, h2);
        spinners.push(
          { obj: halo, axis: 'x', speed: 2.2 },
          { obj: h1, axis: 'z', speed: 2.1 },
          { obj: h2, axis: 'z', speed: -2.1 }
        );
      }
      pulseMeshes.push(core);
      break;
    }
  }

  if (cfg.hasShockRings) {
    for (let i = 0; i < 3; i++) {
      const sw = new THREE.Mesh(
        new THREE.TorusGeometry(1.4, 0.09, 10, 48),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? cfg.primary : cfg.secondary,
          transparent: true,
          opacity: 0.9,
        })
      );
      sw.userData.delay = i * 0.26;
      root.add(sw);
      rings.push(sw);
    }
  }

  return { root, spinners, wings, doors, pulseMeshes, rings, floaters };
}

function buildFloor(
  mode: EntryFloorMode,
  cfg: EntryVisualConfig,
  scene: THREE.Scene
): ((t: number) => void) | null {
  if (mode === 'none') return null;

  if (mode === 'grid') {
    const grid = new THREE.GridHelper(56, 30, cfg.primary, cfg.secondary);
    grid.position.y = -4.2;
    scene.add(grid);
    return (t) => {
      grid.position.z = (t * 17) % 4;
    };
  }

  if (mode === 'starfield') {
    const count = 240;
    const positions = new Float32Array(count * 3);
    const rand = seededRand(cfg.seed + 91);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * 60;
      positions[i * 3 + 1] = (rand() - 0.5) * 42;
      positions[i * 3 + 2] = -25 + rand() * 36;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ color: cfg.highlight, size: 0.22, transparent: true, opacity: 0.9 });
    const stars = new THREE.Points(geo, mat);
    scene.add(stars);
    return (t) => {
      stars.rotation.z = t * 0.08;
      stars.position.z = (t * 4.5) % 10;
    };
  }

  if (mode === 'ring-pedestal') {
    const group = new THREE.Group();
    group.position.y = -3.8;
    for (let i = 0; i < 3; i++) {
      const r = new THREE.Mesh(
        new THREE.TorusGeometry(2.6 + i * 1.45, 0.08, 8, 56),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? cfg.primary : cfg.secondary,
          transparent: true,
          opacity: 0.72 - i * 0.16,
        })
      );
      r.rotation.x = Math.PI / 2;
      group.add(r);
    }
    scene.add(group);
    return (t) => {
      group.rotation.y = t * 1.1;
    };
  }

  if (mode === 'magma-floor') {
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60, 12, 12),
      new THREE.MeshBasicMaterial({
        color: cfg.primary,
        wireframe: true,
        transparent: true,
        opacity: 0.42,
      })
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = -4.0;
    scene.add(plane);
    return (t) => {
      plane.position.z = (t * 8) % 5;
      plane.position.y = -4.0 + Math.sin(t * 4.5) * 0.18;
    };
  }

  if (mode === 'water-plane') {
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60, 16, 16),
      new THREE.MeshStandardMaterial({
        color: cfg.primary,
        emissive: cfg.secondary,
        emissiveIntensity: 0.35,
        metalness: 0.85,
        roughness: 0.15,
        wireframe: true,
        transparent: true,
        opacity: 0.5,
      })
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = -3.8;
    scene.add(plane);
    return (t) => {
      plane.rotation.z = Math.sin(t * 0.6) * 0.08;
      plane.position.y = -3.8 + Math.sin(t * 3.0) * 0.25;
    };
  }

  // horizon-lines
  const group = new THREE.Group();
  for (let i = 0; i < 12; i++) {
    const line = new THREE.Mesh(
      new THREE.BoxGeometry(48, 0.06, 0.06),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? cfg.primary : cfg.secondary, transparent: true, opacity: 0.55 })
    );
    line.position.set(0, -3.5, -i * 2.4);
    group.add(line);
  }
  scene.add(group);
  return (t) => {
    group.position.z = (t * 14) % 4.8;
  };
}

function OverlayFxLayer({ fx, cfg }: { fx: EntryOverlayFx; cfg: EntryVisualConfig }) {
  if (fx === 'none') return null;

  if (fx === 'slash-diag') {
    return (
      <motion.div
        initial={{ scaleX: 0, opacity: 1 }}
        animate={{ scaleX: [0, 1.4, 0], opacity: [1, 1, 0] }}
        transition={{ duration: 0.62, times: [0, 0.38, 1] }}
        style={{ background: `linear-gradient(90deg, transparent, ${cfg.primaryHex}, ${cfg.highlightHex}, transparent)` }}
        className="pointer-events-none absolute left-[-15%] top-1/2 h-2.5 w-[130%] -rotate-12"
      />
    );
  }

  if (fx === 'slash-cross') {
    return (
      <>
        <motion.div
          initial={{ scaleX: 0, opacity: 1 }}
          animate={{ scaleX: [0, 1.4, 0], opacity: [1, 0.9, 0] }}
          transition={{ duration: 0.55, times: [0, 0.36, 1] }}
          style={{ background: `linear-gradient(90deg, transparent, ${cfg.primaryHex}, ${cfg.highlightHex}, transparent)` }}
          className="pointer-events-none absolute left-[-15%] top-1/2 h-2 w-[130%] -rotate-[24deg]"
        />
        <motion.div
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: [0, 1.4, 0], opacity: [0, 1, 0] }}
          transition={{ duration: 0.55, delay: 0.14, times: [0, 0.36, 1] }}
          style={{ background: `linear-gradient(90deg, transparent, ${cfg.secondaryHex}, ${cfg.highlightHex}, transparent)` }}
          className="pointer-events-none absolute left-[-15%] top-1/2 h-2 w-[130%] rotate-[24deg]"
        />
      </>
    );
  }

  if (fx === 'glass-shatter') {
    return (
      <motion.svg
        initial={{ opacity: 0, scale: 0.84 }}
        animate={{ opacity: [0, 0.88, 0.55, 0], scale: [0.84, 1.04, 1.04, 1.08] }}
        transition={{ duration: 1.9, times: [0, 0.12, 0.65, 1] }}
        viewBox="0 0 1000 600"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full"
      >
        <g stroke={cfg.highlightHex} strokeOpacity="0.7" strokeWidth="1.8" fill="none">
          <path d="M500 300 L420 210 L310 170 L180 60" />
          <path d="M500 300 L590 220 L710 190 L860 95" />
          <path d="M500 300 L440 390 L330 450 L190 560" />
          <path d="M500 300 L610 385 L760 440 L920 530" />
          <path d="M500 300 L500 165 L470 40" />
          <path d="M500 300 L360 315 L120 340" />
          <path d="M500 300 L650 295 L890 275" />
        </g>
      </motion.svg>
    );
  }

  if (fx === 'scanlines') {
    return (
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage: `repeating-linear-gradient(0deg, transparent, transparent 3px, ${cfg.primaryHex}33 4px)`,
        }}
      />
    );
  }

  if (fx === 'glitch-bars') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {[12, 31, 56, 74, 88].map((top, i) => (
          <motion.div
            key={top}
            initial={{ x: i % 2 === 0 ? '-100%' : '100%', opacity: 0.85 }}
            animate={{ x: i % 2 === 0 ? '110%' : '-110%', opacity: [0.85, 0.9, 0] }}
            transition={{ duration: 0.42 + i * 0.08, delay: i * 0.09, repeat: 1 }}
            style={{
              top: `${top}%`,
              height: `${4 + (i % 3) * 5}px`,
              backgroundColor: i % 2 === 0 ? cfg.primaryHex : cfg.secondaryHex,
            }}
            className="absolute inset-x-0 opacity-70"
          />
        ))}
      </div>
    );
  }

  if (fx === 'speed-lines') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {Array.from({ length: 14 }).map((_, i) => (
          <motion.div
            key={i}
            initial={{ x: '-40%', opacity: 0 }}
            animate={{ x: '130%', opacity: [0, 0.85, 0] }}
            transition={{ duration: 0.46 + (i % 4) * 0.12, delay: i * 0.05, repeat: 2 }}
            style={{
              top: `${6 + i * 6.5}%`,
              width: `${18 + (i % 3) * 14}%`,
              background: `linear-gradient(90deg, transparent, ${i % 2 === 0 ? cfg.primaryHex : cfg.highlightHex}, transparent)`,
            }}
            className="absolute h-0.5 rounded-full"
          />
        ))}
      </div>
    );
  }

  if (fx === 'radar-sweep') {
    return (
      <motion.div
        initial={{ rotate: 0, opacity: 0.85 }}
        animate={{ rotate: 360, opacity: [0.85, 0.65, 0] }}
        transition={{ duration: 1.8, ease: 'linear' }}
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <div
          className="h-[140vmax] w-[140vmax] rounded-full"
          style={{
            background: `conic-gradient(from 0deg, ${cfg.primaryHex}55 0deg, transparent 58deg, transparent 360deg)`,
          }}
        />
      </motion.div>
    );
  }

  if (fx === 'frost-corners') {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0.85, 0.55, 0] }}
        transition={{ duration: 2.2 }}
        className="pointer-events-none absolute inset-0"
        style={{
          boxShadow: `inset 0 0 110px 28px ${cfg.primaryHex}aa, inset 0 0 22px 6px ${cfg.highlightHex}88`,
        }}
      />
    );
  }

  if (fx === 'eclipse-corona') {
    return (
      <motion.div
        initial={{ scale: 0.72, opacity: 0 }}
        animate={{ scale: [0.72, 1.06, 1.18], opacity: [0, 0.9, 0] }}
        transition={{ duration: 2.3 }}
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <div
          className="h-[58vmin] w-[58vmin] rounded-full"
          style={{
            boxShadow: `0 0 90px 22px ${cfg.primaryHex}aa, inset 0 0 60px 10px ${cfg.secondaryHex}99`,
            border: `2px solid ${cfg.highlightHex}99`,
          }}
        />
      </motion.div>
    );
  }

  if (fx === 'lightning-flash') {
    return (
      <motion.div
        initial={{ opacity: 0.95 }}
        animate={{ opacity: [0.95, 0, 0.82, 0, 0.55, 0] }}
        transition={{ duration: 0.85, times: [0, 0.16, 0.28, 0.48, 0.62, 1] }}
        style={{ backgroundColor: cfg.highlightHex }}
        className="pointer-events-none absolute inset-0 mix-blend-screen"
      />
    );
  }

  if (fx === 'curtain-split') {
    return (
      <>
        <motion.div
          initial={{ x: '0%' }}
          animate={{ x: '-105%' }}
          transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
          style={{ background: `linear-gradient(90deg, ${cfg.bgHex}, ${cfg.primaryHex}aa)` }}
          className="pointer-events-none absolute inset-y-0 left-0 w-1/2"
        />
        <motion.div
          initial={{ x: '0%' }}
          animate={{ x: '105%' }}
          transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
          style={{ background: `linear-gradient(270deg, ${cfg.bgHex}, ${cfg.secondaryHex}aa)` }}
          className="pointer-events-none absolute inset-y-0 right-0 w-1/2"
        />
      </>
    );
  }

  if (fx === 'prism-beams') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {[-34, -12, 14, 36].map((deg, i) => (
          <motion.div
            key={deg}
            initial={{ opacity: 0, rotate: deg }}
            animate={{ opacity: [0, 0.45, 0], rotate: deg + (i % 2 === 0 ? 10 : -10) }}
            transition={{ duration: 1.8, delay: i * 0.08 }}
            style={{
              background: `linear-gradient(180deg, transparent, ${i % 2 === 0 ? cfg.primaryHex : cfg.highlightHex}, transparent)`,
            }}
            className="absolute -top-1/4 left-1/2 h-[150vh] w-16 -translate-x-1/2"
          />
        ))}
      </div>
    );
  }

  if (fx === 'tidal-wave') {
    return (
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: ['100%', '20%', '100%'] }}
        transition={{ duration: 1.9, times: [0, 0.42, 1], ease: 'easeInOut' }}
        style={{
          background: `linear-gradient(0deg, ${cfg.primaryHex}cc 0%, ${cfg.secondaryHex}55 60%, transparent 100%)`,
        }}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[70vh]"
      />
    );
  }

  if (fx === 'heat-vignette') {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0.9, 0.45, 0] }}
        transition={{ duration: 2.1 }}
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at center, transparent 36%, ${cfg.primaryHex}99 100%)`,
        }}
      />
    );
  }

  if (fx === 'aurora-band') {
    return (
      <motion.div
        initial={{ x: '-30%', opacity: 0 }}
        animate={{ x: ['-30%', '20%', '40%'], opacity: [0, 0.6, 0] }}
        transition={{ duration: 2.4 }}
        className="pointer-events-none absolute inset-0"
        style={{
          background: `linear-gradient(115deg, transparent 15%, ${cfg.primaryHex}55 40%, ${cfg.secondaryHex}55 58%, ${cfg.highlightHex}44 72%, transparent 90%)`,
        }}
      />
    );
  }

  // shock-pulse
  return (
    <motion.div
      initial={{ scale: 0.2, opacity: 0.95 }}
      animate={{ scale: 2.4, opacity: 0 }}
      transition={{ duration: 1.15, ease: 'easeOut' }}
      className="pointer-events-none absolute inset-0 flex items-center justify-center"
    >
      <div
        className="h-[52vmin] w-[52vmin] rounded-full"
        style={{ border: `5px solid ${cfg.primaryHex}` }}
      />
    </motion.div>
  );
}

const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _euler = new THREE.Euler();

export function Dangerous3DEntryOverlay({
  memberName,
  entryId,
  entryName,
  petName,
  petSpeciesId,
  group = 'Royal',
  rarity = 'legendary',
  onDone,
}: Dangerous3DEntryOverlayProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  const cfg = useMemo(
    () => getEntryVisualConfig(entryId, entryName, group),
    [entryId, entryName, group]
  );

  // Lock body scroll while true full-screen animation plays
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Audio & auto-exit timer
  useEffect(() => {
    if (entryId) {
      playEntryEffect(entryId);
    } else {
      playDangerEntry(group);
    }
    const roarTimer = window.setTimeout(() => {
      if (petSpeciesId) playPetRoar(petSpeciesId);
    }, 260);
    const exitTimer = window.setTimeout(() => {
      doneRef.current();
    }, cfg.durationMs);
    return () => {
      window.clearTimeout(roarTimer);
      window.clearTimeout(exitTimer);
    };
  }, [entryId, group, petSpeciesId, cfg.durationMs]);

  // Dedicated 3D scene setup per entry visual config
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const getSize = () => ({
      w: Math.max(320, Math.round(window.visualViewport?.width || window.innerWidth)),
      h: Math.max(320, Math.round(window.visualViewport?.height || window.innerHeight)),
    });
    const { w: width, h: height } = getSize();

    const isSoftwareGl = probeSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      return;
    }
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, true);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(cfg.bg);
    scene.fog = new THREE.FogExp2(cfg.bg, cfg.fogDensity);
    const envTex = applyStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(cfg.fov, width / height, 0.1, 150);
    camera.position.set(0, 0.25, 13.5);

    scene.add(new THREE.HemisphereLight(cfg.primary, cfg.bg, 1.7));
    const key = new THREE.DirectionalLight(cfg.highlight, 2.2);
    key.position.set(6, 9, 10);
    scene.add(key);
    const rim = new THREE.PointLight(cfg.secondary, 11, 34);
    rim.position.set(-5.5, -3, 6.5);
    scene.add(rim);

    const built = buildSceneAssembly(cfg);
    built.root.scale.setScalar(0.18);
    scene.add(built.root);

    const updateFloor = buildFloor(cfg.floor, cfg, scene);

    // Optional volumetric diagonal beams only on entries that specify them
    let beamA: THREE.Mesh | null = null;
    let beamB: THREE.Mesh | null = null;
    if (cfg.hasBeams) {
      const beamMat = new THREE.MeshBasicMaterial({
        color: cfg.primary,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const beamGeo = new THREE.ConeGeometry(4.6, 22, 16, 1, true);
      beamA = new THREE.Mesh(beamGeo, beamMat);
      beamA.position.set(-4.6, 2.4, -7.8);
      beamA.rotation.z = -0.58;
      beamB = new THREE.Mesh(beamGeo, beamMat);
      beamB.position.set(4.6, 2.4, -7.8);
      beamB.rotation.z = 0.58;
      scene.add(beamA, beamB);
    }

    // Instanced particle system tuned to each entry's particle mode
    const rand = seededRand(cfg.seed + 404);
    const pCount = cfg.particleCount;
    const pGeo =
      cfg.particles === 'warp-streaks'
        ? new THREE.BoxGeometry(0.08, 0.08, 1.9)
        : cfg.particles === 'petal-drift'
          ? new THREE.OctahedronGeometry(0.18, 0)
          : cfg.particles === 'voxel-float'
            ? new THREE.BoxGeometry(0.24, 0.24, 0.24)
            : new THREE.OctahedronGeometry(0.15, 0);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const particles = new THREE.InstancedMesh(pGeo, pMat, pCount);
    particles.frustumCulled = false;

    const pData = Array.from({ length: pCount }, (_, i) => {
      const ang = rand() * Math.PI * 2;
      const elev = (rand() - 0.5) * Math.PI;
      const spd = 4.2 + rand() * 13.5;
      const col = new THREE.Color(
        i % 3 === 0 ? cfg.primary : i % 3 === 1 ? cfg.secondary : cfg.highlight
      );
      particles.setColorAt(i, col);
      return {
        ang,
        elev,
        spd,
        radius: 1.5 + rand() * 6.5,
        bx: (rand() - 0.5) * 16,
        by: (rand() - 0.5) * 11,
        bz: (rand() - 0.5) * 16,
        rx: (rand() - 0.5) * 9,
        ry: (rand() - 0.5) * 9,
        sc: 0.65 + rand() * 1.25,
      };
    });
    if (particles.instanceColor) particles.instanceColor.needsUpdate = true;
    scene.add(particles);

    const onResize = () => {
      const { w, h } = getSize();
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, true);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    window.visualViewport?.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.getElapsedTime();

      // Entry-specific camera choreography
      const shakeBase = cfg.camera === 'quake' ? 0.68 : 0.34;
      const shake = t < 0.55 ? shakeBase * (1 - t / 0.65) : 0.03;
      let cx = 0;
      let cy = 0.2;
      let cz = 7.4;

      switch (cfg.camera) {
        case 'dive-top':
          cy = THREE.MathUtils.lerp(7.5, 0.3, Math.min(1, t / 0.62));
          cz = THREE.MathUtils.lerp(13.2, 7.2, Math.min(1, t / 0.68));
          break;
        case 'sweep-left':
          cx = THREE.MathUtils.lerp(9.5, 0, Math.min(1, t / 0.65));
          cz = THREE.MathUtils.lerp(10.5, 7.1, Math.min(1, t / 0.72));
          break;
        case 'sweep-right':
          cx = THREE.MathUtils.lerp(-9.5, 0, Math.min(1, t / 0.65));
          cz = THREE.MathUtils.lerp(10.5, 7.1, Math.min(1, t / 0.72));
          break;
        case 'spiral-in': {
          const p = Math.min(1, t / 0.9);
          const a = (1 - p) * Math.PI * 1.4;
          const r = THREE.MathUtils.lerp(12.5, 7.2, p);
          cx = Math.sin(a) * r * 0.55;
          cy = (1 - p) * 3.2;
          cz = Math.cos(a) * r;
          break;
        }
        case 'orbit-arc':
          cx = Math.sin(t * 0.95) * 4.2;
          cy = 0.5 + Math.cos(t * 0.8) * 1.1;
          cz = 7.6;
          break;
        case 'warp-zoom':
          cz = t < 0.7 ? THREE.MathUtils.lerp(19.0, 6.2, t / 0.7) : 6.2 + Math.sin(t * 1.8) * 0.5;
          break;
        case 'rise-bottom':
          cy = THREE.MathUtils.lerp(-6.2, 0.25, Math.min(1, t / 0.72));
          cz = 7.8;
          break;
        case 'recoil-snap':
          cz = t < 0.25 ? THREE.MathUtils.lerp(14.5, 5.5, t / 0.25) : 5.5 + Math.sin(t * 2.2) * 0.5 + 1.4;
          break;
        case 'quake':
          cz = THREE.MathUtils.lerp(12.5, 7.0, Math.min(1, t / 0.55));
          cx = Math.sin(t * 48) * shake * 1.4;
          cy = Math.cos(t * 42) * shake * 1.2;
          break;
        case 'slam':
        default:
          cz = t < 0.65 ? THREE.MathUtils.lerp(15.2, 7.1, t / 0.65) : 7.1 + Math.sin(t * 1.6) * 0.4;
          break;
      }

      camera.position.set(
        cx + (Math.random() - 0.5) * shake,
        cy + (Math.random() - 0.5) * shake,
        cz
      );
      camera.lookAt(0, 0, 0);

      // Centerpiece scale arrival
      const targetScale = t < 0.3 ? Math.min(1.18, t * 4.2) : 1.0;
      built.root.scale.setScalar(THREE.MathUtils.damp(built.root.scale.x, targetScale, 8.2, dt));

      if (cfg.scene === 'vault-gate' || cfg.scene === 'hellgate' || cfg.scene === 'curtain-hall') {
        built.root.rotation.y = Math.sin(t * 1.2) * 0.16;
      } else {
        built.root.rotation.y += dt * cfg.spinSpeed * (t < 0.7 ? 1.5 : 0.42);
      }

      built.spinners.forEach((s) => {
        s.obj.rotation[s.axis] += dt * s.speed;
      });
      built.floaters.forEach((f) => {
        f.obj.position.y = f.baseY + Math.sin(t * 3.1 + f.phase) * f.amp;
      });
      built.pulseMeshes.forEach((m) => {
        const sc = 0.94 + Math.sin(t * 6.5) * 0.12;
        m.scale.setScalar(sc);
      });

      if (built.wings.length === 2) {
        const flap = Math.sin(t * 12) * 0.46;
        built.wings[0].rotation.y = flap;
        built.wings[1].rotation.y = -flap;
      }
      if (built.doors.length === 2) {
        if (cfg.scene === 'hellgate') {
          const clamp = Math.sin(t * 7.2) * 0.42;
          built.doors[0].position.y = -0.35 + Math.abs(clamp);
          built.doors[1].position.y = 0.35 - Math.abs(clamp);
        } else {
          const open = Math.min(2.6, t * 3.1);
          built.doors[0].position.x = -1.62 - open;
          built.doors[1].position.x = 1.62 + open;
        }
      }

      built.rings.forEach((r) => {
        const delay = typeof r.userData.delay === 'number' ? r.userData.delay : null;
        if (delay !== null) {
          const lt = Math.max(0, t - delay);
          r.scale.setScalar(0.65 + lt * 5.0);
          const mat = r.material as THREE.MeshBasicMaterial;
          mat.opacity = Math.max(0, 0.92 - lt * 0.68);
        } else {
          r.rotation.z += dt * 1.9;
        }
      });

      if (beamA && beamB) {
        beamA.rotation.z = -0.58 + Math.sin(t * 2.0) * 0.18;
        beamB.rotation.z = 0.58 - Math.sin(t * 2.0) * 0.18;
      }
      if (updateFloor) updateFloor(t);

      // Update particles according to mode
      const bt = Math.max(0, t - 0.05);
      for (let i = 0; i < pCount; i++) {
        const d = pData[i];
        let px = 0;
        let py = 0;
        let pz = 0;
        let sc = d.sc;

        switch (cfg.particles) {
          case 'rise-embers':
            px = d.bx + Math.sin(t * 2.5 + d.ang) * 0.8;
            py = ((d.by + t * d.spd * 0.85 + 6) % 13) - 6;
            pz = d.bz * 0.5;
            break;
          case 'fall-snow':
          case 'rain-burst':
            px = d.bx + Math.sin(t * 1.8 + d.ang) * 0.4;
            py = 6.5 - ((t * (cfg.particles === 'rain-burst' ? d.spd * 1.5 : d.spd * 0.45) + i) % 13);
            pz = d.bz * 0.5;
            break;
          case 'warp-streaks':
            px = Math.cos(d.ang) * d.radius;
            py = Math.sin(d.ang) * d.radius;
            pz = ((d.bz + t * d.spd * 3.1 + 12) % 24) - 10;
            break;
          case 'inward-suck': {
            const r = Math.max(0.25, d.radius * 1.7 - ((t * d.spd * 0.55) % (d.radius * 1.7)));
            const a = d.ang + t * 2.2;
            px = Math.cos(a) * r;
            py = Math.sin(a) * r * 0.72;
            pz = d.bz * 0.25;
            break;
          }
          case 'vortex-orbit': {
            const a = d.ang + t * (1.8 + d.spd * 0.14);
            px = Math.cos(a) * d.radius;
            py = d.by * 0.65 + Math.sin(a * 2) * 0.5;
            pz = Math.sin(a) * d.radius;
            break;
          }
          case 'side-slash':
            px = ((d.bx + t * d.spd * 2.3 + 9) % 18) - 9;
            py = d.by * 0.8;
            pz = d.bz * 0.3;
            break;
          case 'petal-drift':
            px = d.bx + Math.sin(t * 1.7 + d.ang) * 1.6;
            py = 5.5 - ((t * 2.1 + i * 0.4) % 11);
            pz = Math.cos(t * 1.3 + d.ang) * 2.8;
            break;
          case 'voxel-float':
            px = d.bx * 0.8;
            py = d.by * 0.75 + Math.sin(t * 2.2 + d.ang) * 0.9;
            pz = d.bz * 0.45;
            break;
          case 'explode':
          default:
            px = Math.cos(d.ang) * Math.cos(d.elev) * d.spd * bt;
            py = Math.sin(d.elev) * d.spd * bt;
            pz = Math.abs(Math.sin(d.ang)) * d.spd * bt - 1.5;
            sc = d.sc * Math.max(0.01, 1 - bt * 0.38);
            break;
        }

        _pos.set(px, py, pz);
        _euler.set(d.rx * t, d.ry * t, cfg.particles === 'petal-drift' ? t * 2 : 0);
        _quat.setFromEuler(_euler);
        _scale.setScalar(sc);
        _mat4.compose(_pos, _quat, _scale);
        particles.setMatrixAt(i, _mat4);
      }
      particles.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);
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
      window.removeEventListener('orientationchange', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
      if (envTex) envTex.dispose();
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
  }, [cfg]);

  const fadeSec = cfg.durationMs / 1000;
  const overlay = (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 1, 1, 0] }}
      transition={{ duration: fadeSec, times: [0, 0.08, 0.86, 1] }}
      onClick={onDone}
      style={{ backgroundColor: cfg.bgHex }}
      className="fixed inset-0 w-screen h-[100dvh] z-[99999] cursor-pointer overflow-hidden select-none"
    >
      {/* Dynamic CSS fallback visible when WebGL isn't available */}
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
        style={{
          background: `radial-gradient(circle at 50% 48%, ${cfg.primaryHex}55 0%, ${cfg.secondaryHex}30 38%, ${cfg.bgHex} 78%)`,
        }}
      >
        <motion.div
          initial={{ scale: 0.28, opacity: 0.9, rotate: -22 }}
          animate={{ scale: [0.28, 1.35, 1.75], opacity: [0.9, 0.5, 0], rotate: [-22, 24, 60] }}
          transition={{ duration: 1.7, ease: 'easeOut' }}
          style={{ borderColor: cfg.primaryHex }}
          className="h-[46vmin] w-[46vmin] rounded-full border-4"
        />
      </div>

      {/* Edge-to-edge Full-Screen 3D WebGL Canvas */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Unique Per-Entry Impact Tint */}
      <motion.div
        initial={{ opacity: 0.85 }}
        animate={{ opacity: [0.85, 0.14, 0.35, 0.08] }}
        transition={{ duration: 1.45, times: [0, 0.25, 0.5, 1] }}
        style={{
          background: `linear-gradient(135deg, ${cfg.primaryHex}44 0%, transparent 50%, ${cfg.secondaryHex}3a 100%)`,
        }}
        className="pointer-events-none absolute inset-0"
      />

      {/* Per-Entry Overlay FX (unique per animation, no longer same cracks on all 50!) */}
      <OverlayFxLayer fx={cfg.overlayFx} cfg={cfg} />

      {/* Clean Foreground Title Overlay with safe-area padding */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between pt-safe pb-safe py-10 sm:py-14 px-6 text-center">
        <motion.div
          initial={{ y: -24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.32 }}
          style={{
            borderColor: `${cfg.primaryHex}cc`,
            color: cfg.highlightHex,
          }}
          className="px-4 py-1.5 rounded-lg border bg-black/75 text-[11px] sm:text-xs font-black tracking-[0.24em] uppercase inline-flex items-center gap-2 backdrop-blur-sm"
        >
          <SceneBadgeIcon scene={cfg.scene} className="h-3.5 w-3.5" />
          {cfg.tagline} · {rarity}
        </motion.div>

        <motion.div
          initial={{ scale: 0.58, opacity: 0 }}
          animate={{ scale: [0.58, 1.08, 1], opacity: 1 }}
          transition={{ duration: 0.44, delay: 0.1 }}
          className="space-y-2 max-w-4xl drop-shadow-[0_12px_34px_rgba(0,0,0,0.95)]"
        >
          <h2
            className="font-display text-3xl sm:text-5xl md:text-6xl font-black tracking-tight uppercase text-white"
            style={{ textShadow: `0 0 28px ${cfg.primaryHex}aa` }}
          >
            {entryName}
          </h2>
          <p className="text-xs sm:text-base font-extrabold text-white/90 tracking-[0.2em] uppercase">
            {memberName} HAS ENTERED
            {petName ? ` · ${petName}` : ''}
          </p>
        </motion.div>

        <div className="text-[11px] font-bold text-white/60 tracking-[0.2em] uppercase">
          Tap anywhere to skip
        </div>
      </div>
    </motion.div>
  );

  if (typeof document === 'undefined') return overlay;
  return createPortal(overlay, document.body);
}
