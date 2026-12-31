import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import {
  getMorkBuddy,
  isValidMorkId,
  MORK_BUDDIES,
  type MorkBuddyDef,
  type MorkBuddyRarity,
  type MorkEarStyle,
  type MorkFinishType,
} from '../lib/morkCatalog';

export {
  getMorkBuddy,
  isValidMorkId,
  MORK_BUDDIES,
  type MorkBuddyDef,
  type MorkBuddyRarity,
  type MorkEarStyle,
  type MorkFinishType,
};

export type MorkBuddyId = string;
export type MorkFeeling = 'idle' | 'happy' | 'thinking' | 'talking' | 'guide' | 'love' | 'dizzy' | 'excited';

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

    const isMetal = def.finish === 'metallic';
    const isNeon = def.finish === 'neon';
    const isCrystal = def.finish === 'crystal';
    const isMatte = def.finish === 'matte';

    const shellMat = new THREE.MeshPhysicalMaterial({
      color: def.bodyHex,
      roughness: isMetal ? 0.16 : isCrystal ? 0.08 : isMatte ? 0.62 : 0.22,
      metalness: isMetal ? 0.82 : isCrystal ? 0.25 : isMatte ? 0.05 : 0.1,
      clearcoat: isMatte ? 0.25 : 0.95,
      clearcoatRoughness: isCrystal ? 0.04 : 0.12,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: def.accentHex,
      emissive: def.accentHex,
      emissiveIntensity: isNeon ? 1.05 : isCrystal ? 0.65 : 0.45,
      roughness: isMetal ? 0.18 : 0.26,
      metalness: isMetal ? 0.85 : 0.55,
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
    } else if (def.earStyle === 'panda') {
      const pandaEarGeo = new THREE.SphereGeometry(0.27, 16, 14);
      const lEar = new THREE.Mesh(pandaEarGeo, visorMat);
      lEar.scale.set(1, 0.9, 0.65);
      lEar.position.set(-0.62, 0.8, -0.02);
      const rEar = new THREE.Mesh(pandaEarGeo, visorMat);
      rEar.scale.set(1, 0.9, 0.65);
      rEar.position.set(0.62, 0.8, -0.02);
      const bambooLeaf = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 4), accentMat);
      bambooLeaf.position.set(0.18, 0.96, 0.25);
      bambooLeaf.rotation.z = -0.45;
      ornament.add(lEar, rEar, bambooLeaf);
    } else if (def.earStyle === 'ninja') {
      const headband = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.09, 10, 28), accentMat);
      headband.rotation.x = Math.PI / 2;
      headband.position.set(0, 0.44, 0.04);
      const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), haloMat);
      crest.position.set(0, 0.46, 0.86);
      const tail1 = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.55, 4), accentMat);
      tail1.position.set(0.32, 0.38, -0.92);
      tail1.rotation.x = -1.25;
      tail1.rotation.z = -0.35;
      const tail2 = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.46, 4), haloMat);
      tail2.position.set(0.16, 0.28, -0.9);
      tail2.rotation.x = -1.38;
      tail2.rotation.z = -0.15;
      ornament.add(headband, crest, tail1, tail2);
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
    } else if (def.earStyle === 'dragon') {
      const hornGeo = new THREE.ConeGeometry(0.16, 0.78, 6);
      const lHorn = new THREE.Mesh(hornGeo, haloMat);
      lHorn.position.set(-0.56, 0.96, -0.05);
      lHorn.rotation.z = 0.46;
      lHorn.rotation.x = -0.22;
      const rHorn = new THREE.Mesh(hornGeo, haloMat);
      rHorn.position.set(0.56, 0.96, -0.05);
      rHorn.rotation.z = -0.46;
      rHorn.rotation.x = -0.22;
      const browGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), accentMat);
      browGem.position.set(0, 0.58, 0.8);
      ornament.add(lHorn, rHorn, browGem);
    } else if (def.earStyle === 'mecha') {
      const finGeo = new THREE.BoxGeometry(0.1, 0.72, 0.14);
      const lFin = new THREE.Mesh(finGeo, accentMat);
      lFin.position.set(-0.48, 0.95, 0.2);
      lFin.rotation.z = 0.58;
      const rFin = new THREE.Mesh(finGeo, accentMat);
      rFin.position.set(0.48, 0.95, 0.2);
      rFin.rotation.z = -0.58;
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.22), haloMat);
      crest.position.set(0, 0.88, 0.32);
      ornament.add(lFin, rFin, crest);
    } else if (def.earStyle === 'bunny') {
      const earGeo = new THREE.CapsuleGeometry(0.14, 0.62, 6, 12);
      const lEar = new THREE.Mesh(earGeo, shellMat);
      lEar.position.set(-0.42, 1.12, 0.02);
      lEar.rotation.z = 0.22;
      const rEar = new THREE.Mesh(earGeo, shellMat);
      rEar.position.set(0.42, 1.12, 0.02);
      rEar.rotation.z = -0.22;
      const tipGeo = new THREE.SphereGeometry(0.12, 10, 10);
      const lTip = new THREE.Mesh(tipGeo, accentMat);
      lTip.position.set(-0.5, 1.44, 0.05);
      const rTip = new THREE.Mesh(tipGeo, accentMat);
      rTip.position.set(0.5, 1.44, 0.05);
      ornament.add(lEar, rEar, lTip, rTip);
    } else if (def.earStyle === 'angel') {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.045, 10, 28), haloMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, 1.18, 0);
      const wingGeo = new THREE.BoxGeometry(0.65, 0.24, 0.08);
      const lWing = new THREE.Mesh(wingGeo, accentMat);
      lWing.position.set(-1.08, 0.35, -0.35);
      lWing.rotation.z = 0.45;
      const rWing = new THREE.Mesh(wingGeo, accentMat);
      rWing.position.set(1.08, 0.35, -0.35);
      rWing.rotation.z = -0.45;
      ornament.add(halo, lWing, rWing);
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
