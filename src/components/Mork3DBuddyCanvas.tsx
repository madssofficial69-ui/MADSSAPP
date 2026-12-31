import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type MorkBuddyId = 'neko' | 'sakura' | 'kitsune' | 'valkyrie' | 'phoenix' | 'astral';
export type MorkFeeling = 'idle' | 'happy' | 'thinking' | 'talking' | 'guide' | 'love' | 'dizzy' | 'excited';

export interface MorkBuddyDef {
  id: MorkBuddyId;
  name: string;
  minLevel: number;
  emoji: string;
  tagline: string;
  bodyHex: number;
  accentHex: number;
  eyeHex: number;
  haloHex: number;
  swatch: string;
  earStyle: 'cat' | 'petal' | 'fox' | 'wing' | 'crown' | 'orbit';
}

export const MORK_BUDDIES: MorkBuddyDef[] = [
  {
    id: 'neko',
    name: 'Neko-Mork',
    minLevel: 1,
    emoji: '😺',
    tagline: 'Cyber-cat chibi buddy',
    bodyHex: 0xf8fafc,
    accentHex: 0x38bdf8,
    eyeHex: 0x06b6d4,
    haloHex: 0x6366f1,
    swatch: 'from-cyan-400 to-indigo-600',
    earStyle: 'cat',
  },
  {
    id: 'sakura',
    name: 'Sakura Sprite',
    minLevel: 5,
    emoji: '🌸',
    tagline: 'Blossom anime spirit',
    bodyHex: 0xfff1f2,
    accentHex: 0xf472b6,
    eyeHex: 0xec4899,
    haloHex: 0xfda4af,
    swatch: 'from-pink-400 to-rose-500',
    earStyle: 'petal',
  },
  {
    id: 'kitsune',
    name: 'Volt Kitsune',
    minLevel: 10,
    emoji: '🦊',
    tagline: 'Electric fox guardian',
    bodyHex: 0xfefce8,
    accentHex: 0xfacc15,
    eyeHex: 0xf97316,
    haloHex: 0xfde047,
    swatch: 'from-amber-400 to-orange-500',
    earStyle: 'fox',
  },
  {
    id: 'valkyrie',
    name: 'Frost Valkyrie',
    minLevel: 20,
    emoji: '❄️',
    tagline: 'Crystal sky angel',
    bodyHex: 0xf0f9ff,
    accentHex: 0x7dd3fc,
    eyeHex: 0x2563eb,
    haloHex: 0x38bdf8,
    swatch: 'from-sky-300 to-blue-600',
    earStyle: 'wing',
  },
  {
    id: 'phoenix',
    name: 'Solar Phoenix',
    minLevel: 35,
    emoji: '🔥',
    tagline: 'Blazing star sovereign',
    bodyHex: 0x1e1b2e,
    accentHex: 0xf97316,
    eyeHex: 0xfacc15,
    haloHex: 0xef4444,
    swatch: 'from-red-500 via-orange-500 to-amber-400',
    earStyle: 'crown',
  },
  {
    id: 'astral',
    name: 'Nebula Astral',
    minLevel: 50,
    emoji: '🌌',
    tagline: 'Cosmic galaxy deity',
    bodyHex: 0x0f172a,
    accentHex: 0xc084fc,
    eyeHex: 0x38bdf8,
    haloHex: 0xf472b6,
    swatch: 'from-violet-600 via-fuchsia-500 to-cyan-400',
    earStyle: 'orbit',
  },
];

export function getMorkBuddy(id: string): MorkBuddyDef {
  return MORK_BUDDIES.find((b) => b.id === id) ?? MORK_BUDDIES[0];
}

interface Mork3DBuddyCanvasProps {
  buddyId: MorkBuddyId;
  feeling: MorkFeeling;
  size?: number;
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

export function Mork3DBuddyCanvas({ buddyId, feeling, size = 84 }: Mork3DBuddyCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const feelingRef = useRef<MorkFeeling>(feeling);
  const lookRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const shakeRef = useRef<number>(0);

  useEffect(() => {
    feelingRef.current = feeling;
    if (feeling === 'dizzy') shakeRef.current = 1.0;
  }, [feeling]);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const el = mountRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const nx = Math.max(-1, Math.min(1, (e.clientX - cx) / 260));
      const ny = Math.max(-1, Math.min(1, (e.clientY - cy) / 260));
      lookRef.current.x = nx;
      lookRef.current.y = ny;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const def = getMorkBuddy(buddyId);
    const softGl = isSoftwareGlProbe();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !softGl,
        alpha: true,
        powerPreference: 'low-power',
      });
    } catch {
      return;
    }
    renderer.setPixelRatio(softGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(size, size);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setClearColor(0x000000, 0);

    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 20);
    camera.position.set(0, 0.22, 4.15);

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x312e81, 1.35);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff7ed, 1.85);
    key.position.set(2.5, 3.5, 4);
    scene.add(key);
    const rim = new THREE.DirectionalLight(def.accentHex, 1.4);
    rim.position.set(-2.5, 1.5, -2.5);
    scene.add(rim);

    // Composite Anime Chibi Buddy Group
    const root = new THREE.Group();
    scene.add(root);

    const shellMat = new THREE.MeshPhysicalMaterial({
      color: def.bodyHex,
      roughness: 0.22,
      metalness: 0.08,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: def.accentHex,
      emissive: def.accentHex,
      emissiveIntensity: 0.45,
      roughness: 0.28,
      metalness: 0.55,
    });
    const visorMat = new THREE.MeshPhysicalMaterial({
      color: 0x0b1120,
      roughness: 0.08,
      metalness: 0.4,
      clearcoat: 1.0,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: def.eyeHex });
    const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const blushMat = new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.5 });
    const haloMat = new THREE.MeshStandardMaterial({
      color: def.haloHex,
      emissive: def.haloHex,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.6,
    });

    // Head (chibi anime rounded sphere)
    const head = new THREE.Group();
    root.add(head);

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.86, 26, 22), shellMat);
    cranium.scale.set(1.06, 0.94, 0.96);
    head.add(cranium);

    // Glossy anime visor face plate
    const visor = new THREE.Mesh(new THREE.SphereGeometry(0.76, 24, 20), visorMat);
    visor.scale.set(0.95, 0.72, 0.55);
    visor.position.set(0, -0.02, 0.49);
    head.add(visor);

    // Expressive big anime eyes + starlight glints
    const eyeGeo = new THREE.SphereGeometry(0.155, 16, 14);
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.scale.set(0.88, 1.18, 0.35);
    leftEye.position.set(-0.27, 0.02, 0.88);
    head.add(leftEye);

    const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.scale.set(0.88, 1.18, 0.35);
    rightEye.position.set(0.27, 0.02, 0.88);
    head.add(rightEye);

    const glintGeo = new THREE.SphereGeometry(0.052, 10, 10);
    const leftGlint = new THREE.Mesh(glintGeo, glintMat);
    leftGlint.position.set(-0.23, 0.09, 0.93);
    head.add(leftGlint);

    const rightGlint = new THREE.Mesh(glintGeo, glintMat);
    rightGlint.position.set(0.31, 0.09, 0.93);
    head.add(rightGlint);

    // Anime blush cheeks
    const blushGeo = new THREE.SphereGeometry(0.095, 12, 10);
    const leftBlush = new THREE.Mesh(blushGeo, blushMat);
    leftBlush.scale.set(1.4, 0.58, 0.3);
    leftBlush.position.set(-0.41, -0.15, 0.82);
    head.add(leftBlush);

    const rightBlush = new THREE.Mesh(blushGeo, blushMat);
    rightBlush.scale.set(1.4, 0.58, 0.3);
    rightBlush.position.set(0.41, -0.15, 0.82);
    head.add(rightBlush);

    // Cute smile arc
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.024, 8, 18, Math.PI), eyeMat);
    mouth.rotation.z = Math.PI;
    mouth.position.set(0, -0.17, 0.9);
    head.add(mouth);

    // Ear headphones pods
    const podGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.14, 16);
    podGeo.rotateZ(Math.PI / 2);
    const lPod = new THREE.Mesh(podGeo, accentMat);
    lPod.position.set(-0.92, 0.02, 0.02);
    head.add(lPod);
    const rPod = new THREE.Mesh(podGeo, accentMat);
    rPod.position.set(0.92, 0.02, 0.02);
    head.add(rPod);

    // Signature ears/halo/wings per buddy form
    const ornament = new THREE.Group();
    head.add(ornament);

    if (def.earStyle === 'cat' || def.earStyle === 'fox') {
      const h = def.earStyle === 'fox' ? 0.72 : 0.48;
      const earGeo = new THREE.ConeGeometry(0.24, h, 4);
      const lEar = new THREE.Mesh(earGeo, accentMat);
      lEar.position.set(-0.56, 0.88, 0.02);
      lEar.rotation.z = 0.38;
      const rEar = new THREE.Mesh(earGeo, accentMat);
      rEar.position.set(0.56, 0.88, 0.02);
      rEar.rotation.z = -0.38;
      ornament.add(lEar, rEar);
    } else if (def.earStyle === 'petal') {
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const petal = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), haloMat);
        petal.scale.set(0.65, 1.4, 0.35);
        petal.position.set(Math.cos(ang) * 0.78, 1.05 + Math.sin(ang) * 0.14, Math.sin(ang) * 0.25);
        ornament.add(petal);
      }
    } else if (def.earStyle === 'wing') {
      const wGeo = new THREE.ConeGeometry(0.32, 0.98, 4);
      const lWing = new THREE.Mesh(wGeo, haloMat);
      lWing.position.set(-1.12, 0.48, -0.3);
      lWing.rotation.z = 1.15;
      const rWing = new THREE.Mesh(wGeo, haloMat);
      rWing.position.set(1.12, 0.48, -0.3);
      rWing.rotation.z = -1.15;
      ornament.add(lWing, rWing);
    } else if (def.earStyle === 'crown') {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.06, 10, 24), haloMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.94;
      ornament.add(band);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 4), accentMat);
        spike.position.set(Math.cos(a) * 0.48, 1.12, Math.sin(a) * 0.48);
        ornament.add(spike);
      }
    } else if (def.earStyle === 'orbit') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.045, 10, 36), haloMat);
      ring.rotation.x = 1.25;
      ring.rotation.y = 0.35;
      ornament.add(ring);
      const moon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), accentMat);
      moon.position.set(1.22, 0, 0);
      ornament.add(moon);
    }

    // Small hovering cyber torso + floating hands
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.32, 8, 16), shellMat);
    body.position.set(0, -0.92, 0);
    root.add(body);

    const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), accentMat);
    chestGem.position.set(0, -0.86, 0.39);
    root.add(chestGem);

    const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), accentMat);
    lHand.position.set(-0.74, -0.82, 0.25);
    const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), accentMat);
    rHand.position.set(0.74, -0.82, 0.25);
    root.add(lHand, rHand);

    // Subtle energy base halo
    const hoverRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.032, 8, 28), haloMat);
    hoverRing.rotation.x = Math.PI / 2;
    hoverRing.position.y = -1.32;
    root.add(hoverRing);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !('fenceSync' in gl)) {
        frameId = window.setTimeout(cb, 80);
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
          frameId = window.setTimeout(poll, 6);
        } else {
          try {
            if (sync) gl.deleteSync(sync);
          } catch {
            // ignore
          }
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.getElapsedTime();
      const f = feelingRef.current;

      // Floating bob
      const bobSpeed = f === 'excited' || f === 'love' ? 5.2 : f === 'thinking' ? 3.2 : 2.3;
      const bobAmp = f === 'excited' ? 0.16 : 0.095;
      root.position.y = Math.sin(t * bobSpeed) * bobAmp + 0.14;

      // Head tracks cursor smoothly
      const targetRotY = lookRef.current.x * 0.45 + (f === 'thinking' ? Math.sin(t * 2) * 0.12 : 0);
      const targetRotX = lookRef.current.y * 0.28;
      head.rotation.y = THREE.MathUtils.damp(head.rotation.y, targetRotY, 6, dt);
      head.rotation.x = THREE.MathUtils.damp(head.rotation.x, targetRotX, 6, dt);

      // Dizzy spin shake
      if (f === 'dizzy' || shakeRef.current > 0.05) {
        shakeRef.current = Math.max(0, shakeRef.current - dt * 0.85);
        root.rotation.z = Math.sin(t * 24) * 0.28 * (f === 'dizzy' ? 1 : shakeRef.current);
      } else {
        root.rotation.z = THREE.MathUtils.damp(root.rotation.z, 0, 8, dt);
      }

      // Expressive anime eyes (blink + mood scale)
      const blinkWave = t % 4.1;
      const blinking = blinkWave > 3.92;
      const eyeScaleY = blinking
        ? 0.12
        : f === 'happy' || f === 'love'
          ? 0.55
          : f === 'dizzy'
            ? 1.35
            : f === 'thinking'
              ? 0.78
              : 1.18;
      leftEye.scale.y = THREE.MathUtils.damp(leftEye.scale.y, eyeScaleY, 18, dt);
      rightEye.scale.y = THREE.MathUtils.damp(rightEye.scale.y, eyeScaleY, 18, dt);

      // Blush opacity spikes when happy/love/dizzy
      blushMat.opacity = f === 'love' || f === 'happy' ? 0.92 : f === 'dizzy' ? 0.78 : 0.35;

      // Floating hands wave
      const wave = f === 'happy' || f === 'excited' || f === 'guide' ? Math.sin(t * 9) * 0.26 : Math.sin(t * 2.5) * 0.06;
      lHand.position.y = -0.82 - wave;
      rHand.position.y = -0.82 + wave;

      // Ornament & hover ring spin
      if (def.earStyle === 'orbit' || def.earStyle === 'petal') {
        ornament.rotation.y += dt * 1.15;
      }
      chestGem.rotation.y += dt * 1.8;
      hoverRing.rotation.z += dt * 0.8;

      renderer.render(scene, camera);
      if (softGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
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
  }, [buddyId, size]);

  return (
    <div
      ref={mountRef}
      style={{ width: size, height: size }}
      className="select-none pointer-events-none flex items-center justify-center"
    />
  );
}
