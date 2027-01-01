import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { probeSoftwareGl, scheduleSoftwareSafeFrame } from '../lib/threeSetup';
import {
  getEffectivePetColors,
  type AvatarAccessoryId,
  type AvatarMoodId,
  type PetAccessoryId,
  type PetAuraId,
  type PetFinishId,
  type PetMoveAnimStyle,
  type PetSpeciesId,
} from '../lib/avatarPet';
import {
  animateBuiltPet,
  animateBuiltTrainer,
  buildPetModel,
  buildTrainerAvatar3D,
  type BuiltPet,
  type BuiltTrainer,
} from '../lib/petModels3D';
import { getMorkBuddy } from '../lib/morkCatalog';
import { playPetRoar } from '../lib/sounds';

export interface MovePreviewCue {
  animStyle: PetMoveAnimStyle;
  color: string;
  seed: number;
}

interface Pet3DCanvasProps {
  speciesId: PetSpeciesId;
  accessoryId?: PetAccessoryId;
  stage?: number;
  customPrimary?: string;
  customAccent?: string;
  customNeon?: string;
  finish?: PetFinishId;
  aura?: PetAuraId;
  showTrainer?: boolean;
  trainerMorkId?: string;
  avatarColor?: string;
  avatarAccessory?: AvatarAccessoryId;
  avatarMood?: AvatarMoodId;
  movePreview?: MovePreviewCue | null;
  interactive?: boolean;
  autoRotate?: boolean;
  className?: string;
  onRoar?: () => void;
}

function hexToNum(hex: string | undefined, fallback = 0x22d3ee): number {
  if (!hex) return fallback;
  const n = parseInt(hex.replace('#', ''), 16);
  return Number.isFinite(n) ? n : fallback;
}

function disposeGroupResources(obj: THREE.Object3D): void {
  const seenGeo = new Set<THREE.BufferGeometry>();
  const seenMat = new Set<THREE.Material>();
  obj.traverse((child) => {
    const m = child as THREE.Mesh;
    if (m.geometry && !seenGeo.has(m.geometry)) {
      seenGeo.add(m.geometry);
      m.geometry.dispose();
    }
    if (m.material) {
      const arr = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of arr) {
        if (!seenMat.has(mat)) {
          seenMat.add(mat);
          mat.dispose();
        }
      }
    }
  });
}

export function Pet3DCanvas({
  speciesId,
  accessoryId = 'none',
  stage = 2,
  customPrimary,
  customAccent,
  customNeon,
  finish = 'default',
  aura = 'none',
  showTrainer = false,
  trainerMorkId = 'neko',
  avatarColor,
  avatarAccessory = 'none',
  avatarMood = 'brave',
  movePreview = null,
  interactive = true,
  autoRotate = true,
  className = '',
  onRoar,
}: Pet3DCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);
  const rotYRef = useRef(0);
  const targetRotYRef = useRef(0);
  const rotXRef = useRef(0);
  const targetRotXRef = useRef(0);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const movedRef = useRef(false);

  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;
  const showTrainerRef = useRef(showTrainer);
  showTrainerRef.current = showTrainer;

  const sceneRefs = useRef<{
    stageGroup: THREE.Group;
    camera: THREE.PerspectiveCamera;
    rimLight: THREE.PointLight;
    shadowMesh: THREE.Mesh;
    shadowMat: THREE.MeshBasicMaterial;
    burstRing: THREE.Mesh;
    builtPet: BuiltPet | null;
    builtTrainer: BuiltTrainer | null;
  } | null>(null);

  const latestColorsRef = useRef({ customPrimary, customAccent, customNeon, avatarColor });
  latestColorsRef.current = { customPrimary, customAccent, customNeon, avatarColor };

  const moveAnimRef = useRef<{ timer: number; style: PetMoveAnimStyle; color: number }>({
    timer: 0,
    style: 'lunge',
    color: 0x22d3ee,
  });

  useEffect(() => {
    if (movePreview && movePreview.seed > 0) {
      moveAnimRef.current = {
        timer: 0.75,
        style: movePreview.animStyle,
        color: hexToNum(movePreview.color, 0x22d3ee),
      };
    }
  }, [movePreview]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!interactive) return;
    isDraggingRef.current = true;
    movedRef.current = false;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - lastPointerRef.current.x;
    const dy = e.clientY - lastPointerRef.current.y;
    if (Math.abs(dx) + Math.abs(dy) > 2) movedRef.current = true;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    targetRotYRef.current += dx * 0.015;
    targetRotXRef.current = Math.max(-0.45, Math.min(0.45, targetRotXRef.current + dy * 0.01));
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    isDraggingRef.current = false;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleClick = () => {
    if (movedRef.current) return;
    playPetRoar(speciesId);
    moveAnimRef.current = { timer: 0.45, style: 'lunge', color: hexToNum(customNeon, 0x22d3ee) };
    onRoar?.();
  };

  // Persistent single WebGLRenderer + studio lights (created once per mount = 0 context churn)
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const width = mount.clientWidth || 320;
    const height = mount.clientHeight || 260;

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

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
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
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 60);

    // Lightweight studio rig (no PMREM/RoomEnvironment GPU stall)
    const hemiLight = new THREE.HemisphereLight(0xf1f5f9, 0x0f172a, 1.75);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.35);
    keyLight.position.set(4, 6.5, 5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 1.0);
    fillLight.position.set(-4, 3, 2);
    scene.add(fillLight);

    const rimLight = new THREE.PointLight(0x22d3ee, 10, 18);
    rimLight.position.set(-3.5, 2.4, -3);
    scene.add(rimLight);

    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const shadowGeo = new THREE.RingGeometry(0.4, 2.6, 32);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.03;
    stageGroup.add(shadowMesh);

    const burstGeo = new THREE.TorusGeometry(0.6, 0.08, 8, 24);
    const burstMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0,
    });
    const burstRing = new THREE.Mesh(burstGeo, burstMat);
    burstRing.rotation.x = Math.PI / 2;
    burstRing.position.set(0, 0.45, 0.2);
    burstRing.visible = false;
    stageGroup.add(burstRing);

    sceneRefs.current = {
      stageGroup,
      camera,
      rimLight,
      shadowMesh,
      shadowMat,
      burstRing,
      builtPet: null,
      builtTrainer: null,
    };

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const onResize = () => {
      if (!mount || disposed) return;
      const w = mount.clientWidth || 320;
      const h = mount.clientHeight || 260;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, true);
    };
    window.addEventListener('resize', onResize);

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.getElapsedTime();

      if (!document.hidden) {
        if (autoRotateRef.current && !isDraggingRef.current) {
          targetRotYRef.current += dt * 0.42;
        }
        rotYRef.current = THREE.MathUtils.damp(rotYRef.current, targetRotYRef.current, 9.0, dt);
        rotXRef.current = THREE.MathUtils.damp(rotXRef.current, targetRotXRef.current, 9.0, dt);
        stageGroup.rotation.y = rotYRef.current;
        stageGroup.rotation.x = rotXRef.current;

        const mv = moveAnimRef.current;
        let yOffset = Math.sin(t * 2.5) * 0.045;
        let zOffset = showTrainerRef.current ? 0.3 : 0;
        let shieldOn = false;

        if (mv.timer > 0) {
          mv.timer = Math.max(0, mv.timer - dt);
          const p = 1 - mv.timer / 0.75;
          burstMat.color.setHex(mv.color);
          burstRing.visible = true;
          burstRing.scale.setScalar(0.8 + p * 3.2);
          burstMat.opacity = Math.max(0, 1 - p);

          if (mv.style === 'lunge') {
            zOffset += Math.sin(p * Math.PI) * 1.45;
            yOffset += Math.sin(p * Math.PI) * 0.28;
          } else if (mv.style === 'slam' || mv.style === 'storm') {
            yOffset += Math.sin(p * Math.PI) * 1.25;
          } else if (mv.style === 'shield') {
            shieldOn = true;
          } else if (mv.style === 'heal') {
            burstRing.position.y = 0.2 + p * 2.6;
          } else {
            zOffset -= Math.sin(p * Math.PI) * 0.35;
          }
        } else {
          burstRing.visible = false;
          burstRing.position.y = 0.45;
        }

        const built = sceneRefs.current?.builtPet;
        if (built) {
          built.root.position.y = yOffset;
          built.root.position.z = zOffset;
          animateBuiltPet(built, t, shieldOn);
        }
        const trainer = sceneRefs.current?.builtTrainer;
        if (trainer) {
          animateBuiltTrainer(trainer, t, mv.timer > 0 ? 1 : 0);
        }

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
      sceneRefs.current = null;
      disposeGroupResources(scene);
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, []);

  // Swap only Pet/Trainer models when structural props change (zero renderer teardown!)
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;

    if (refs.builtPet) {
      refs.stageGroup.remove(refs.builtPet.root);
      disposeGroupResources(refs.builtPet.root);
      refs.builtPet = null;
    }
    if (refs.builtTrainer) {
      refs.stageGroup.remove(refs.builtTrainer.root);
      disposeGroupResources(refs.builtTrainer.root);
      refs.builtTrainer = null;
    }

    const {
      customPrimary: cp,
      customAccent: ca,
      customNeon: cn,
      avatarColor: ac,
    } = latestColorsRef.current;

    refs.camera.position.set(0, showTrainer ? 1.85 : 1.5, showTrainer ? 7.2 : 5.8);
    refs.camera.lookAt(showTrainer ? 0.35 : 0, 1.35, 0);
    refs.shadowMesh.scale.setScalar(showTrainer ? 1.25 : 0.92);
    refs.burstRing.position.x = showTrainer ? -0.65 : 0;

    const built = buildPetModel({
      speciesId,
      accessoryId,
      stage,
      customPrimary: cp,
      customAccent: ca,
      customNeon: cn,
      finish,
      aura,
    });
    if (showTrainer) {
      built.root.position.set(-0.65, 0, 0.3);
    }
    refs.stageGroup.add(built.root);
    refs.builtPet = built;

    if (showTrainer) {
      const trainer = buildTrainerAvatar3D({
        morkId: trainerMorkId,
        avatarColor: ac,
        avatarAccessory,
        avatarMood,
      });
      trainer.root.position.set(2.05, 0, -0.55);
      trainer.root.rotation.y = -0.35;
      refs.stageGroup.add(trainer.root);
      refs.builtTrainer = trainer;
    }
  }, [speciesId, accessoryId, stage, finish, aura, showTrainer, trainerMorkId, avatarAccessory, avatarMood]);

  // 60 FPS In-Place Color Picker Updates (Zero geometry or WebGL rebuilds!)
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    const cols = getEffectivePetColors(speciesId, { customPrimary, customAccent, customNeon });
    const primNum = hexToNum(cols.primary, 0xdc2626);
    const accNum = hexToNum(cols.accent, 0xfb923c);
    const neonNum = hexToNum(cols.neon, 0x22d3ee);

    refs.rimLight.color.setHex(neonNum);
    refs.shadowMat.color.setHex(neonNum);

    if (refs.builtPet) {
      refs.builtPet.primaryMat.color.setHex(primNum);
      if (finish === 'neon') refs.builtPet.primaryMat.emissive.setHex(primNum);
      refs.builtPet.accentMat.color.setHex(accNum);
      if (finish === 'neon') refs.builtPet.accentMat.emissive.setHex(accNum);
      refs.builtPet.glowMat.color.setHex(neonNum);
      refs.builtPet.glowMat.emissive.setHex(neonNum);
      refs.builtPet.eyeMat.color.setHex(neonNum);
      if (refs.builtPet.shieldDome) {
        (refs.builtPet.shieldDome.material as THREE.MeshBasicMaterial).color.setHex(neonNum);
      }
    }

    if (refs.builtTrainer) {
      const def = getMorkBuddy(trainerMorkId || 'neko');
      const bodyCol =
        avatarColor && /^#[0-9a-fA-F]{6}$/.test(avatarColor) ? hexToNum(avatarColor, def.bodyHex) : def.bodyHex;
      refs.builtTrainer.bodyMat.color.setHex(bodyCol);
    }
  }, [speciesId, finish, customPrimary, customAccent, customNeon, avatarColor, trainerMorkId]);

  return (
    <div
      className={`relative select-none cursor-grab active:cursor-grabbing ${className}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onClick={handleClick}
      title="Drag to orbit in 3D · Tap to roar!"
    >
      <div ref={mountRef} className="h-full w-full" />
      <div className="pointer-events-none absolute bottom-1.5 left-2 px-1.5 py-0.5 rounded bg-black/60 text-[9px] font-black tracking-widest text-cyan-300 border border-cyan-500/30 uppercase">
        3D · Drag to Orbit
      </div>
    </div>
  );
}
