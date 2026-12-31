import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  applyStudioEnvironment,
  probeSoftwareGl,
  scheduleSoftwareSafeFrame,
} from '../lib/threeSetup';
import { getPetSpecies, type PetAccessoryId, type PetSpeciesId } from '../lib/avatarPet';
import { playPetRoar } from '../lib/sounds';

interface Pet3DCanvasProps {
  speciesId: PetSpeciesId;
  accessoryId?: PetAccessoryId;
  stage?: number; // 1 to 4
  interactive?: boolean;
  autoRotate?: boolean;
  className?: string;
  onRoar?: () => void;
}

interface BuiltPet {
  root: THREE.Group;
  heads: THREE.Object3D[];
  jaws: THREE.Object3D[];
  wings: THREE.Object3D[];
  tails: THREE.Object3D[];
  eyes: THREE.Mesh[];
  tentacles: THREE.Object3D[];
  pincers: THREE.Object3D[];
  accessoryMesh?: THREE.Object3D;
}

const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _euler = new THREE.Euler();

function hexToNum(hex: string): number {
  return parseInt(hex.replace('#', ''), 16) || 0x22d3ee;
}

function buildPetModel(
  speciesId: PetSpeciesId,
  accessoryId: PetAccessoryId = 'none',
  stage = 1
): BuiltPet {
  const spec = getPetSpecies(speciesId);
  const root = new THREE.Group();
  const heads: THREE.Object3D[] = [];
  const jaws: THREE.Object3D[] = [];
  const wings: THREE.Object3D[] = [];
  const tails: THREE.Object3D[] = [];
  const eyes: THREE.Mesh[] = [];
  const tentacles: THREE.Object3D[] = [];
  const pincers: THREE.Object3D[] = [];

  const primCol = hexToNum(spec.primary);
  const accCol = hexToNum(spec.accent);
  const neonCol = hexToNum(spec.neonColor);

  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.88,
    roughness: 0.22,
  });
  const primaryMat = new THREE.MeshStandardMaterial({
    color: primCol,
    metalness: 0.65,
    roughness: 0.25,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accCol,
    metalness: 0.72,
    roughness: 0.2,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: neonCol,
    emissive: neonCol,
    emissiveIntensity: 2.2,
    metalness: 0.4,
    roughness: 0.15,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: neonCol });
  const toothMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.2,
    roughness: 0.1,
  });

  const stageScale = 0.85 + (stage - 1) * 0.12;

  switch (speciesId) {
    case 'cerberus': {
      // 3-headed cyber hellhound
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 2.6), obsidianMat);
      body.position.y = 1.1;
      root.add(body);

      // Spine armor
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.4, 2.4), primaryMat);
      spine.position.set(0, 1.8, 0);
      root.add(spine);

      // 4 Legs
      for (let x of [-0.7, 0.7]) {
        for (let z of [-0.9, 0.9]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.1, 0.35), obsidianMat);
          leg.position.set(x, 0.55, z);
          const claw = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.35, 4), accentMat);
          claw.rotation.x = Math.PI / 2;
          claw.position.set(x, 0.15, z + 0.2);
          root.add(leg, claw);
        }
      }

      // Triple heads: Center, Left (-30 deg), Right (+30 deg)
      const angles = [0, -0.42, 0.42];
      const offsets = [
        new THREE.Vector3(0, 1.6, 1.4),
        new THREE.Vector3(-0.65, 1.55, 1.2),
        new THREE.Vector3(0.65, 1.55, 1.2),
      ];

      for (let i = 0; i < 3; i++) {
        const headGroup = new THREE.Group();
        headGroup.position.copy(offsets[i]);
        headGroup.rotation.y = angles[i];

        const skull = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, 0.95), primaryMat);
        const snout = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.65), obsidianMat);
        snout.position.set(0, -0.1, 0.65);

        // Lower jaw
        const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.18, 0.6), accentMat);
        jaw.position.set(0, -0.32, 0.62);
        jaws.push(jaw);

        // Glowing eyes
        const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), eyeMat);
        eyeL.position.set(-0.24, 0.12, 0.45);
        const eyeR = eyeL.clone();
        eyeR.position.x = 0.24;
        eyes.push(eyeL, eyeR);

        // Ears
        const earL = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 4), accentMat);
        earL.position.set(-0.28, 0.45, -0.15);
        earL.rotation.z = 0.2;
        const earR = earL.clone();
        earR.position.x = 0.28;
        earR.rotation.z = -0.2;

        headGroup.add(skull, snout, jaw, eyeL, eyeR, earL, earR);
        root.add(headGroup);
        heads.push(headGroup);
      }

      // Spiked tail
      const tail = new THREE.Group();
      tail.position.set(0, 1.3, -1.3);
      for (let i = 0; i < 4; i++) {
        const seg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.45), i % 2 === 0 ? primaryMat : accentMat);
        seg.position.set(0, i * 0.22, -i * 0.35);
        seg.rotation.x = -0.4;
        tail.add(seg);
      }
      root.add(tail);
      tails.push(tail);
      break;
    }

    case 'raptor': {
      // Cyber Raptor Bird
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.6, 6), obsidianMat);
      body.rotation.x = -Math.PI / 3;
      body.position.set(0, 1.4, 0);
      root.add(body);

      const head = new THREE.Group();
      head.position.set(0, 2.1, 0.8);
      const skull = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.2, 5), primaryMat);
      skull.rotation.x = Math.PI / 2;
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.7, 4), accentMat);
      beak.rotation.x = Math.PI / 2 + 0.18;
      beak.position.set(0, -0.15, 0.75);

      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), eyeMat);
      eyeL.position.set(-0.22, 0.12, 0.25);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.22;
      eyes.push(eyeL, eyeR);

      // Cyber Crest
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.7, 0.9), glowMat);
      crest.position.set(0, 0.42, -0.15);
      crest.rotation.x = -0.55;

      head.add(skull, beak, eyeL, eyeR, crest);
      root.add(head);
      heads.push(head);

      // Wings
      const makeWing = (side: number) => {
        const w = new THREE.Group();
        w.position.set(side * 0.85, 1.6, 0.2);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, 0.24), primaryMat);
        arm.position.x = side * 0.8;
        arm.rotation.z = side * 0.15;
        const feather1 = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.8, 3), accentMat);
        feather1.rotation.z = side * -Math.PI / 2.3;
        feather1.position.set(side * 1.5, -0.1, -0.2);
        const feather2 = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.4, 3), glowMat);
        feather2.rotation.z = side * -Math.PI / 2.6;
        feather2.position.set(side * 1.1, -0.25, -0.1);
        w.add(arm, feather1, feather2);
        return w;
      };
      const wL = makeWing(-1);
      const wR = makeWing(1);
      root.add(wL, wR);
      wings.push(wL, wR);

      // Legs / Talons
      for (let s of [-0.45, 0.45]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 1.2, 6), obsidianMat);
        leg.position.set(s, 0.6, -0.2);
        leg.rotation.x = 0.25;
        root.add(leg);
      }
      break;
    }

    case 'panther': {
      // Sleek midnight shadow panther
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 2.8, 8), obsidianMat);
      body.rotation.x = Math.PI / 2;
      body.position.set(0, 1.2, 0);
      root.add(body);

      // Shoulders
      const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.85, 8, 8), primaryMat);
      shoulders.position.set(0, 1.35, 0.7);
      root.add(shoulders);

      // Head
      const head = new THREE.Group();
      head.position.set(0, 1.6, 1.6);
      const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6, 0), obsidianMat);
      const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.32, 0.45), primaryMat);
      muzzle.position.set(0, -0.18, 0.45);
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), eyeMat);
      eyeL.position.set(-0.24, 0.12, 0.4);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.24;
      eyes.push(eyeL, eyeR);

      const earL = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.4, 4), accentMat);
      earL.position.set(-0.35, 0.4, 0.05);
      const earR = earL.clone();
      earR.position.x = 0.35;
      head.add(skull, muzzle, eyeL, eyeR, earL, earR);
      root.add(head);
      heads.push(head);

      // 4 Legs
      for (let x of [-0.65, 0.65]) {
        for (let z of [-0.95, 0.95]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.2, 0.28), obsidianMat);
          leg.position.set(x, 0.6, z);
          root.add(leg);
        }
      }

      // Coiled Tail
      const tail = new THREE.Group();
      tail.position.set(0, 1.3, -1.4);
      for (let i = 0; i < 5; i++) {
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.4, 6), glowMat);
        seg.position.set(0, Math.sin(i * 0.4) * 0.3, -i * 0.3);
        seg.rotation.x = -0.6;
        tail.add(seg);
      }
      root.add(tail);
      tails.push(tail);
      break;
    }

    case 'wyvern': {
      // Full 3D Infernal Wyvern / Dragon
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.95, 3.0, 6), obsidianMat);
      body.rotation.x = Math.PI / 2.3;
      body.position.set(0, 1.5, 0);
      root.add(body);

      const head = new THREE.Group();
      head.position.set(0, 2.1, 1.35);
      const skull = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.4, 5), primaryMat);
      skull.rotation.x = Math.PI / 2;
      const jaw = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.1, 4), accentMat);
      jaw.rotation.x = Math.PI / 2 + 0.16;
      jaw.position.set(0, -0.22, 0.15);
      jaws.push(jaw);

      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), eyeMat);
      eyeL.position.set(-0.25, 0.14, 0.35);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.25;
      eyes.push(eyeL, eyeR);

      // Dual Horns
      const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.1, 5), accentMat);
      hornL.position.set(-0.35, 0.5, -0.3);
      hornL.rotation.set(-0.6, 0, -0.3);
      const hornR = hornL.clone();
      hornR.position.x = 0.35;
      hornR.rotation.z = 0.3;

      head.add(skull, jaw, eyeL, eyeR, hornL, hornR);
      root.add(head);
      heads.push(head);

      // Huge Articulated Wings
      const makeDragonWing = (side: number) => {
        const w = new THREE.Group();
        w.position.set(side * 0.85, 1.8, 0.3);
        const spar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 0.18), obsidianMat);
        spar.position.x = side * 1.2;
        spar.rotation.z = side * 0.25;
        const web1 = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.4, 3), primaryMat);
        web1.rotation.z = side * -Math.PI / 2.4;
        web1.position.set(side * 1.7, -0.2, -0.2);
        const web2 = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.9, 3), glowMat);
        web2.rotation.z = side * -Math.PI / 2.8;
        web2.position.set(side * 1.1, -0.4, -0.15);
        w.add(spar, web1, web2);
        return w;
      };
      const wL = makeDragonWing(-1);
      const wR = makeDragonWing(1);
      root.add(wL, wR);
      wings.push(wL, wR);

      // Spiked Dragon Tail
      const tail = new THREE.Group();
      tail.position.set(0, 1.2, -1.4);
      for (let i = 0; i < 5; i++) {
        const seg = new THREE.Mesh(new THREE.ConeGeometry(0.35 - i * 0.05, 0.8, 5), primaryMat);
        seg.rotation.x = -Math.PI / 2.4;
        seg.position.set(0, -i * 0.15, -i * 0.55);
        tail.add(seg);
      }
      root.add(tail);
      tails.push(tail);
      break;
    }

    case 'kraken': {
      // Abyssal deep-sea kraken
      const mantle = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.6, 12), primaryMat);
      mantle.position.set(0, 2.1, 0);
      root.add(mantle);

      // Eye cluster
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), eyeMat);
        eye.position.set(Math.cos(a) * 0.72, 1.2, Math.sin(a) * 0.72);
        root.add(eye);
        eyes.push(eye);
      }

      // 8 Radial Tentacles
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const tentacle = new THREE.Group();
        tentacle.position.set(Math.cos(a) * 0.8, 1.0, Math.sin(a) * 0.8);
        for (let j = 0; j < 5; j++) {
          const seg = new THREE.Mesh(
            new THREE.CylinderGeometry(0.16 - j * 0.02, 0.14 - j * 0.02, 0.5, 6),
            j % 2 === 0 ? accentMat : glowMat
          );
          seg.position.set(0, -j * 0.42, j * 0.15);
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
      // Heavy obsidian T-Rex
      const torso = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.8, 2.4), obsidianMat);
      torso.position.set(0, 1.6, 0);
      torso.rotation.x = -0.2;
      root.add(torso);

      // Massive Jaw Head
      const head = new THREE.Group();
      head.position.set(0, 2.4, 1.3);
      const skull = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.95, 1.6), primaryMat);
      skull.position.set(0, 0.2, 0);
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.4, 1.4), accentMat);
      jaw.position.set(0, -0.35, 0.15);
      jaws.push(jaw);

      // Teeth
      for (let s of [-0.4, 0.4]) {
        for (let z of [0.2, 0.5, 0.8]) {
          const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 4), toothMat);
          tooth.rotation.x = Math.PI;
          tooth.position.set(s, -0.15, z);
          head.add(tooth);
        }
      }

      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), eyeMat);
      eyeL.position.set(-0.48, 0.35, 0.3);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.48;
      eyes.push(eyeL, eyeR);

      head.add(skull, jaw, eyeL, eyeR);
      root.add(head);
      heads.push(head);

      // Big Legs
      for (let x of [-0.9, 0.9]) {
        const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.1, 0.8), primaryMat);
        thigh.position.set(x, 1.2, -0.2);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.25, 0.9), obsidianMat);
        foot.position.set(x, 0.15, 0.1);
        root.add(thigh, foot);
      }

      // Tail
      const tail = new THREE.Group();
      tail.position.set(0, 1.5, -1.3);
      for (let i = 0; i < 4; i++) {
        const tSeg = new THREE.Mesh(new THREE.BoxGeometry(0.8 - i * 0.18, 0.7 - i * 0.15, 0.9), obsidianMat);
        tSeg.position.set(0, -i * 0.2, -i * 0.75);
        tail.add(tSeg);
      }
      root.add(tail);
      tails.push(tail);
      break;
    }

    case 'tiger': {
      // Saber-toothed Bloodfang Tiger
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.3, 2.5), primaryMat);
      body.position.set(0, 1.25, 0);
      root.add(body);

      // Stripes on back
      for (let i = -2; i <= 2; i++) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.15, 0.16), obsidianMat);
        stripe.position.set(0, 1.85, i * 0.45);
        root.add(stripe);
      }

      const head = new THREE.Group();
      head.position.set(0, 1.6, 1.4);
      const skull = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 0.9), primaryMat);
      const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.4, 0.45), accentMat);
      muzzle.position.set(0, -0.2, 0.48);

      // Dual Sabertooth Fangs
      const fangL = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.75, 4), toothMat);
      fangL.position.set(-0.25, -0.55, 0.65);
      const fangR = fangL.clone();
      fangR.position.x = 0.25;

      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), eyeMat);
      eyeL.position.set(-0.3, 0.15, 0.38);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.3;
      eyes.push(eyeL, eyeR);

      head.add(skull, muzzle, fangL, fangR, eyeL, eyeR);
      root.add(head);
      heads.push(head);

      // 4 Legs
      for (let x of [-0.65, 0.65]) {
        for (let z of [-0.85, 0.85]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.15, 0.32), primaryMat);
          leg.position.set(x, 0.58, z);
          root.add(leg);
        }
      }
      break;
    }

    case 'basilisk': {
      // Coiled Neon Viper / Basilisk
      for (let i = 0; i < 18; i++) {
        const a = i * 0.45;
        const r = 1.35 - i * 0.04;
        const seg = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.36 - i * 0.012, 0),
          i % 2 === 0 ? primaryMat : accentMat
        );
        seg.position.set(Math.cos(a) * r, 0.3 + i * 0.12, Math.sin(a) * r);
        root.add(seg);
      }

      // Hooded Head
      const head = new THREE.Group();
      head.position.set(0, 2.3, 0.9);
      const skull = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.2, 4), primaryMat);
      skull.rotation.x = Math.PI / 2;
      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.9), glowMat);
      hood.position.set(0, 0, -0.2);

      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), eyeMat);
      eyeL.position.set(-0.25, 0.15, 0.35);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.25;
      eyes.push(eyeL, eyeR);

      head.add(skull, hood, eyeL, eyeR);
      root.add(head);
      heads.push(head);
      break;
    }

    case 'shark': {
      // Cyber Great White Shark
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.95, 3.4, 8), primaryMat);
      body.rotation.x = Math.PI / 2;
      body.position.set(0, 1.5, 0);
      root.add(body);

      // Dorsal Fin
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.3, 3), accentMat);
      fin.position.set(0, 2.3, -0.1);
      fin.rotation.x = -0.45;
      root.add(fin);

      // Pectoral Fins
      const finL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.6), obsidianMat);
      finL.position.set(-1.0, 1.3, 0.4);
      finL.rotation.set(0, 0, -0.3);
      const finR = finL.clone();
      finR.position.x = 1.0;
      finR.rotation.z = 0.3;
      root.add(finL, finR);

      // Eyes
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), eyeMat);
      eyeL.position.set(-0.45, 1.6, 1.1);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.45;
      eyes.push(eyeL, eyeR);
      root.add(eyeL, eyeR);

      // Caudal Tail
      const tail = new THREE.Group();
      tail.position.set(0, 1.5, -1.8);
      const tFin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.6, 0.7), glowMat);
      tail.add(tFin);
      root.add(tail);
      tails.push(tail);
      break;
    }

    case 'scorpion':
    default: {
      // Volt Scorpion
      const carapace = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.75, 1.8), primaryMat);
      carapace.position.set(0, 0.8, 0);
      root.add(carapace);

      // Head Eyes
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), eyeMat);
      eyeL.position.set(-0.25, 1.1, 0.75);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.25;
      eyes.push(eyeL, eyeR);
      root.add(eyeL, eyeR);

      // Dual Pincers
      const makePincer = (side: number) => {
        const p = new THREE.Group();
        p.position.set(side * 0.9, 0.75, 0.9);
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.2, 6), obsidianMat);
        arm.position.set(side * 0.4, 0, 0.4);
        arm.rotation.y = side * 0.55;
        const claw = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.1, 6, 12, Math.PI * 1.3), glowMat);
        claw.position.set(side * 0.8, 0, 0.9);
        p.add(arm, claw);
        return p;
      };
      const pL = makePincer(-1);
      const pR = makePincer(1);
      root.add(pL, pR);
      pincers.push(pL, pR);

      // Curved Stinger Tail
      const tail = new THREE.Group();
      tail.position.set(0, 0.9, -0.9);
      for (let i = 0; i < 6; i++) {
        const seg = new THREE.Mesh(new THREE.BoxGeometry(0.35 - i * 0.03, 0.35, 0.45), primaryMat);
        seg.position.set(0, i * 0.35, -Math.sin(i * 0.5) * 0.45);
        seg.rotation.x = -i * 0.28;
        tail.add(seg);
      }
      const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.65, 5), glowMat);
      stinger.position.set(0, 2.1, 0.15);
      stinger.rotation.x = Math.PI / 1.6;
      tail.add(stinger);
      root.add(tail);
      tails.push(tail);
      break;
    }
  }

  // 3D Accessory Attachment
  let accessoryMesh: THREE.Object3D | undefined;
  if (accessoryId && accessoryId !== 'none') {
    accessoryMesh = new THREE.Group();
    accessoryMesh.position.set(0, 2.2, 0.4);

    if (accessoryId === 'fang-mask') {
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4, 0.5), obsidianMat);
      const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.35, 4), toothMat);
      f1.position.set(-0.25, -0.22, 0.28);
      const f2 = f1.clone();
      f2.position.x = 0.25;
      accessoryMesh.add(mask, f1, f2);
    } else if (accessoryId === 'obsidian-spikes') {
      for (let i = 0; i < 4; i++) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7, 4), obsidianMat);
        sp.position.set(0, 0.2, -i * 0.45);
        accessoryMesh.add(sp);
      }
    } else if (accessoryId === 'laser-scanner') {
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.18, 0.4), glowMat);
      accessoryMesh.add(visor);
    } else if (accessoryId === 'plasma-horn') {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.1, 5), glowMat);
      horn.rotation.x = -0.4;
      horn.position.y = 0.45;
      accessoryMesh.add(horn);
    } else if (accessoryId === 'inferno-halo') {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.08, 8, 36), glowMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.85;
      accessoryMesh.add(halo);
    } else if (accessoryId === 'apex-crown') {
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.55, 0.4, 6), accentMat);
      crown.position.y = 0.6;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const pt = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.4, 4), glowMat);
        pt.position.set(Math.cos(a) * 0.65, 0.9, Math.sin(a) * 0.65);
        accessoryMesh.add(pt);
      }
      accessoryMesh.add(crown);
    }
    root.add(accessoryMesh);
  }

  root.scale.setScalar(stageScale);
  return { root, heads, jaws, wings, tails, eyes, tentacles, pincers, accessoryMesh };
}

export function Pet3DCanvas({
  speciesId,
  accessoryId = 'none',
  stage = 1,
  interactive = true,
  autoRotate = true,
  className = '',
  onRoar,
}: Pet3DCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const spec = getPetSpecies(speciesId);
  const [isDragging, setIsDragging] = useState(false);
  const rotYRef = useRef(0);
  const targetRotYRef = useRef(0);
  const rotXRef = useRef(0);
  const targetRotXRef = useRef(0);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const [roarPulse, setRoarPulse] = useState(0);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!interactive) return;
    setIsDragging(true);
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - lastPointerRef.current.x;
    const dy = e.clientY - lastPointerRef.current.y;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    targetRotYRef.current += dx * 0.015;
    targetRotXRef.current = Math.max(-0.5, Math.min(0.5, targetRotXRef.current + dy * 0.01));
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    setIsDragging(false);
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
  };

  const triggerRoar = () => {
    playPetRoar(speciesId);
    setRoarPulse((p) => p + 1);
    onRoar?.();
  };

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const width = mount.clientWidth || 320;
    const height = mount.clientHeight || 320;

    const isSoftwareGl = probeSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: true,
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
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
    const envTex = applyStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 50);
    camera.position.set(0, 1.4, 5.8);
    camera.lookAt(0, 1.2, 0);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x0f172a, 1.6);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(hexToNum(spec.neonColor), 8, 16);
    rimLight.position.set(-3.5, 2, -3);
    scene.add(rimLight);

    // Soft grounded contact shadow ring
    const shadowGeo = new THREE.RingGeometry(0.3, 2.4, 32);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.02;
    scene.add(shadowMesh);

    // 3D Pet Assembly
    const built = buildPetModel(speciesId, accessoryId, stage);
    scene.add(built.root);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const onResize = () => {
      if (!mount) return;
      const w = mount.clientWidth || 320;
      const h = mount.clientHeight || 320;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, true);
    };
    window.addEventListener('resize', onResize);

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.getElapsedTime();

      // Exponential damping rotation
      if (autoRotate && !isDragging) {
        targetRotYRef.current += dt * 0.45;
      }
      rotYRef.current = THREE.MathUtils.damp(rotYRef.current, targetRotYRef.current, 9.0, dt);
      rotXRef.current = THREE.MathUtils.damp(rotXRef.current, targetRotXRef.current, 9.0, dt);
      built.root.rotation.y = rotYRef.current;
      built.root.rotation.x = rotXRef.current;

      // Idle breathing / hover
      const breath = Math.sin(t * 2.8) * 0.05;
      built.root.position.y = breath;

      // Articulated idle movements
      if (built.wings.length === 2) {
        const flap = Math.sin(t * 7.5) * 0.35;
        built.wings[0].rotation.z = -0.15 + flap;
        built.wings[1].rotation.z = 0.15 - flap;
      }
      built.tails.forEach((tail) => {
        tail.rotation.y = Math.sin(t * 4.2) * 0.28;
      });
      built.jaws.forEach((jaw) => {
        jaw.rotation.x = 0.15 + Math.sin(t * 3.1) * 0.08;
      });
      built.tentacles.forEach((tent, idx) => {
        tent.rotation.z = Math.sin(t * 3.0 + idx) * 0.18;
      });
      built.pincers.forEach((p, idx) => {
        p.rotation.y = (idx === 0 ? -1 : 1) * (0.3 + Math.sin(t * 3.5) * 0.12);
      });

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
  }, [speciesId, accessoryId, stage, autoRotate, isDragging]);

  return (
    <div
      className={`relative select-none cursor-grab active:cursor-grabbing ${className}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onClick={triggerRoar}
      title="Drag to orbit in 3D · Tap to roar!"
    >
      <div ref={mountRef} className="h-full w-full" />
      {/* 3D Badge Indicator */}
      <div className="pointer-events-none absolute bottom-1.5 left-2 px-1.5 py-0.5 rounded bg-black/60 text-[9px] font-black tracking-widest text-cyan-300 border border-cyan-500/30 uppercase">
        3D · Drag to Orbit
      </div>
    </div>
  );
}
