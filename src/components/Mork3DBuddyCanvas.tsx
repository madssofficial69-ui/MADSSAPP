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

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.45);
  ctx.bezierCurveTo(cx - s * 1.15, cy - s * 0.25, cx - s * 0.65, cy - s * 1.05, cx, cy - s * 0.35);
  ctx.bezierCurveTo(cx + s * 0.65, cy - s * 1.05, cx + s * 1.15, cy - s * 0.25, cx, cy + s * 0.45);
  ctx.closePath();
  ctx.fill();
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, outerR: number, innerR: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

/**
 * Draws crisp, clean OLED expressions onto a transparent canvas that wraps seamlessly
 * over the buddy's smooth 3D dark-glass ellipsoid visor (no hard rectangular seam).
 */
function drawFaceOverlay(
  ctx: CanvasRenderingContext2D,
  t: number,
  feeling: MorkFeeling,
  eyeColorCss: string,
  blinking: boolean
) {
  const W = 256;
  const H = 192;
  ctx.clearRect(0, 0, W, H);

  const lX = 86;
  const rX = 170;
  const eY = 86;

  // Soft cheek blushes
  const blushAlpha =
    feeling === 'love' ? 0.62 : feeling === 'happy' || feeling === 'excited' ? 0.44 : feeling === 'dizzy' ? 0.36 : 0.2;
  for (const bx of [54, 202]) {
    const bGrad = ctx.createRadialGradient(bx, 118, 2, bx, 118, 20);
    bGrad.addColorStop(0, `rgba(251, 113, 133, ${blushAlpha})`);
    bGrad.addColorStop(1, 'rgba(251, 113, 133, 0)');
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.ellipse(bx, 118, 20, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp glowing eyes
  ctx.save();
  ctx.fillStyle = eyeColorCss;
  ctx.strokeStyle = eyeColorCss;
  ctx.shadowColor = eyeColorCss;
  ctx.shadowBlur = 10;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (feeling === 'dizzy') {
    ctx.lineWidth = 6;
    for (const [idx, cx] of [lX, rX].entries()) {
      const dir = idx === 0 ? 1 : -1;
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 4.2; a += 0.28) {
        const rr = 3 + a * 1.75;
        const ang = a * dir + t * 10 * dir;
        const sx = cx + Math.cos(ang) * rr;
        const sy = eY + Math.sin(ang) * rr;
        if (a === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }
  } else if (feeling === 'love') {
    ctx.fillStyle = '#fb7185';
    ctx.shadowColor = '#fb7185';
    const beat = 1 + Math.sin(t * 9) * 0.08;
    drawHeart(ctx, lX, eY + 2, 23 * beat);
    drawHeart(ctx, rX, eY + 2, 23 * beat);
  } else if (feeling === 'happy') {
    ctx.lineWidth = 8.5;
    for (const cx of [lX, rX]) {
      ctx.beginPath();
      ctx.arc(cx, eY + 11, 20, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  } else if (feeling === 'excited') {
    ctx.fillStyle = '#fde047';
    ctx.shadowColor = '#facc15';
    const pulse = 1 + Math.sin(t * 12) * 0.07;
    drawStar(ctx, lX, eY, 24 * pulse, 9.5 * pulse);
    drawStar(ctx, rX, eY, 24 * pulse, 9.5 * pulse);
  } else if (feeling === 'guide') {
    drawRoundedRect(ctx, lX - 16, eY - 22, 32, 44, 16);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(lX - 5, eY - 9, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = eyeColorCss;
    ctx.shadowBlur = 10;
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.arc(rX, eY + 10, 19, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
  } else if (blinking) {
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.moveTo(lX - 18, eY + 3);
    ctx.lineTo(lX + 18, eY + 3);
    ctx.moveTo(rX - 18, eY + 3);
    ctx.lineTo(rX + 18, eY + 3);
    ctx.stroke();
  } else {
    const lh = feeling === 'thinking' ? 36 : 44;
    const rh = feeling === 'thinking' ? 28 : 44;
    drawRoundedRect(ctx, lX - 16, eY - lh / 2, 32, lh, 16);
    ctx.fill();
    drawRoundedRect(ctx, rX - 16, eY - rh / 2, 32, rh, 16);
    ctx.fill();

    // Clean eye highlight dots
    ctx.fillStyle = '#ffffff';
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(lX - 5, eY - 9, 6, 0, Math.PI * 2);
    ctx.arc(rX - 5, eY - 9, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Simple cute mouth (only prominent during reactions; subtle calm smile on idle)
  ctx.save();
  ctx.strokeStyle = feeling === 'love' ? '#fda4af' : eyeColorCss;
  ctx.fillStyle = feeling === 'love' ? '#fda4af' : eyeColorCss;
  ctx.shadowColor = feeling === 'love' ? '#fb7185' : eyeColorCss;
  ctx.shadowBlur = 6;
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  const mX = W / 2;
  const mY = 128;

  if (feeling === 'dizzy') {
    ctx.beginPath();
    ctx.moveTo(mX - 20, mY + Math.sin(t * 13) * 4);
    ctx.quadraticCurveTo(mX - 7, mY - 8, mX, mY);
    ctx.quadraticCurveTo(mX + 7, mY + 8, mX + 20, mY - Math.sin(t * 13) * 4);
    ctx.stroke();
  } else if (feeling === 'talking') {
    const openH = 5 + Math.abs(Math.sin(t * 16)) * 10;
    ctx.beginPath();
    ctx.ellipse(mX, mY + 2, 13, openH, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (feeling === 'excited') {
    ctx.beginPath();
    ctx.arc(mX, mY - 3, 16, 0, Math.PI);
    ctx.fill();
  } else if (feeling === 'love') {
    ctx.beginPath();
    ctx.arc(mX - 8, mY, 8, 0, Math.PI);
    ctx.arc(mX + 8, mY, 8, 0, Math.PI);
    ctx.stroke();
  } else if (feeling === 'thinking') {
    ctx.beginPath();
    ctx.arc(mX + 3, mY + 2, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(mX, mY - 5, 13, Math.PI * 0.2, Math.PI * 0.8);
    ctx.stroke();
  }
  ctx.restore();
}

function buildFeatheredWing(side: 1 | -1, primaryMat: THREE.Material, accentMat: THREE.Material, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const lengths = [0.68, 0.56, 0.42];
  const tilts = [0.22, -0.05, -0.32];
  const yOffsets = [0.16, 0.0, -0.14];
  lengths.forEach((len, i) => {
    const feather = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.08 * scale, len * scale, 6, 10),
      i === 0 ? accentMat : primaryMat
    );
    feather.scale.set(1.0, 1.0, 0.38);
    feather.position.set(side * (0.24 + i * 0.04) * scale, yOffsets[i] * scale, 0);
    feather.rotation.z = side * -(Math.PI / 2 - tilts[i]);
    g.add(feather);
  });
  return g;
}

export function Mork3DBuddyCanvas({ buddyId, feeling, size = 84 }: Mork3DBuddyCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const feelingRef = useRef<MorkFeeling>(feeling);
  const reactionWiggleRef = useRef<number>(0);

  useEffect(() => {
    feelingRef.current = feeling;
    if (feeling === 'dizzy' || feeling === 'excited' || feeling === 'love') {
      reactionWiggleRef.current = 1.0;
    } else if (feeling === 'idle') {
      reactionWiggleRef.current = 0;
    }
  }, [feeling]);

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
    renderer.toneMappingExposure = 1.12;
    renderer.setClearColor(0x000000, 0);

    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 20);
    camera.position.set(0, 0.08, 4.55);

    const hemi = new THREE.HemisphereLight(0xf8fafc, 0x334155, 1.35);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfffaf0, 1.85);
    key.position.set(2.4, 3.6, 4.5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(def.accentHex, 1.15);
    rim.position.set(-2.5, 1.4, -2.5);
    scene.add(rim);

    const root = new THREE.Group();
    scene.add(root);

    // Distinct materials for all 5 finishes (gloss, metallic, neon, crystal, matte)
    const isMetal = def.finish === 'metallic';
    const isNeon = def.finish === 'neon';
    const isCrystal = def.finish === 'crystal';
    const isMatte = def.finish === 'matte';

    const shellMat = new THREE.MeshPhysicalMaterial({
      color: def.bodyHex,
      roughness: isMetal ? 0.2 : isCrystal ? 0.06 : isMatte ? 0.72 : 0.2,
      metalness: isMetal ? 0.86 : isCrystal ? 0.18 : 0.05,
      clearcoat: isMatte ? 0.0 : isMetal ? 0.65 : 1.0,
      clearcoatRoughness: isCrystal ? 0.03 : 0.1,
      envMapIntensity: isCrystal ? 1.55 : isMetal ? 1.3 : 1.0,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: def.accentHex,
      emissive: def.accentHex,
      emissiveIntensity: isNeon ? 0.95 : isCrystal ? 0.45 : 0.22,
      roughness: isMatte ? 0.55 : 0.24,
      metalness: isMetal ? 0.75 : 0.25,
    });
    const haloMat = new THREE.MeshStandardMaterial({
      color: def.haloHex,
      emissive: def.haloHex,
      emissiveIntensity: isNeon ? 1.15 : 0.65,
      roughness: 0.2,
      metalness: 0.3,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: isMatte ? 0.65 : 0.28,
      metalness: isMetal ? 0.6 : 0.2,
    });
    const whiteTrimMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.25,
      metalness: 0.1,
    });
    const innerEarMat = new THREE.MeshStandardMaterial({
      color: def.eyeHex,
      emissive: def.eyeHex,
      emissiveIntensity: isNeon ? 0.8 : 0.3,
      roughness: 0.3,
      metalness: 0.1,
    });
    const visorGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x090f1d,
      roughness: 0.06,
      metalness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.25,
    });

    // Dynamic transparent OLED Face CanvasTexture mapped tightly onto the curved visor cap
    const faceCanvas = document.createElement('canvas');
    faceCanvas.width = 256;
    faceCanvas.height = 192;
    const faceCtx = faceCanvas.getContext('2d')!;
    const eyeColorCss = `#${def.eyeHex.toString(16).padStart(6, '0')}`;
    drawFaceOverlay(faceCtx, 0, feelingRef.current, eyeColorCss, false);

    const faceTex = new THREE.CanvasTexture(faceCanvas);
    faceTex.colorSpace = THREE.SRGBColorSpace;
    const faceOverlayMat = new THREE.MeshBasicMaterial({
      map: faceTex,
      transparent: true,
      depthWrite: false,
    });

    // Clean Chibi Mascot Head
    const head = new THREE.Group();
    head.position.y = 0.24;
    root.add(head);

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.92, 32, 24), shellMat);
    cranium.scale.set(1.06, 0.94, 0.96);
    head.add(cranium);

    // Seamless rounded 3D glass visor embedded smoothly into the front face (no clipping bezel!)
    const visor = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), visorGlassMat);
    visor.scale.set(0.76, 0.56, 0.42);
    visor.position.set(0, -0.02, 0.58);
    head.add(visor);

    // Exact matching curved face overlay sitting 0.025 outside the visor surface
    const facePatchGeo = new THREE.SphereGeometry(1, 24, 18, Math.PI / 2 - 0.92, 1.84, Math.PI / 2 - 0.78, 1.56);
    const facePatch = new THREE.Mesh(facePatchGeo, faceOverlayMat);
    facePatch.scale.set(0.785, 0.585, 0.445);
    facePatch.position.set(0, -0.02, 0.58);
    head.add(facePatch);

    // Subtle tiny side ear-buttons that frame every skin cleanly without bulky headphones
    const sideDotGeo = new THREE.CylinderGeometry(0.16, 0.14, 0.1, 18);
    sideDotGeo.rotateZ(Math.PI / 2);
    const lDot = new THREE.Mesh(sideDotGeo, accentMat);
    lDot.position.set(-0.98, -0.02, 0.02);
    const rDot = new THREE.Mesh(sideDotGeo, accentMat);
    rDot.position.set(0.98, -0.02, 0.02);
    head.add(lDot, rDot);

    // All 12 distinct signature skin ornaments!
    const ornament = new THREE.Group();
    head.add(ornament);
    const wingsToAnimate: Array<{ obj: THREE.Object3D; side: 1 | -1; baseZ: number }> = [];

    switch (def.earStyle) {
      case 'cat': {
        const earOuterGeo = new THREE.ConeGeometry(0.24, 0.48, 4);
        const earInnerGeo = new THREE.ConeGeometry(0.13, 0.3, 4);
        for (const side of [-1, 1] as const) {
          const eg = new THREE.Group();
          eg.position.set(side * 0.6, 0.78, 0.04);
          eg.rotation.z = side * -0.4;
          eg.rotation.y = side * 0.25;
          const outer = new THREE.Mesh(earOuterGeo, accentMat);
          const inner = new THREE.Mesh(earInnerGeo, innerEarMat);
          inner.position.set(0, -0.03, 0.09);
          eg.add(outer, inner);
          ornament.add(eg);
        }
        break;
      }
      case 'panda': {
        const earGeo = new THREE.SphereGeometry(0.27, 18, 16);
        const patchGeo = new THREE.SphereGeometry(0.13, 14, 12);
        for (const side of [-1, 1] as const) {
          const ear = new THREE.Mesh(earGeo, darkMat);
          ear.scale.set(1, 0.94, 0.68);
          ear.position.set(side * 0.68, 0.76, -0.04);
          const inner = new THREE.Mesh(patchGeo, accentMat);
          inner.scale.set(1, 0.9, 0.45);
          inner.position.set(side * 0.68, 0.75, 0.1);
          ornament.add(ear, inner);
        }
        // Subtle panda headband accent bow
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.04, 8, 24, Math.PI), accentMat);
        band.position.set(0, 0.6, 0.25);
        ornament.add(band);
        break;
      }
      case 'petal': {
        // Sakura / flower blossom crown on the side of the head
        const flower = new THREE.Group();
        flower.position.set(0.56, 0.72, 0.32);
        flower.rotation.set(-0.35, 0.45, -0.35);
        const petalGeo = new THREE.SphereGeometry(0.14, 12, 10);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const p = new THREE.Mesh(petalGeo, accentMat);
          p.scale.set(0.9, 1.35, 0.38);
          p.position.set(Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0);
          p.rotation.z = a - Math.PI / 2;
          flower.add(p);
        }
        const center = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), haloMat);
        center.position.z = 0.04;
        flower.add(center);
        ornament.add(flower);
        // Tiny leaf sprout on top
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.22, 8), innerEarMat);
        stem.position.set(-0.18, 0.92, 0);
        stem.rotation.z = 0.25;
        ornament.add(stem);
        break;
      }
      case 'fox': {
        const outerGeo = new THREE.ConeGeometry(0.24, 0.72, 4);
        const tipGeo = new THREE.ConeGeometry(0.12, 0.26, 4);
        const innerGeo = new THREE.ConeGeometry(0.12, 0.44, 4);
        for (const side of [-1, 1] as const) {
          const eg = new THREE.Group();
          eg.position.set(side * 0.56, 0.86, 0.02);
          eg.rotation.z = side * -0.32;
          const outer = new THREE.Mesh(outerGeo, shellMat);
          const tip = new THREE.Mesh(tipGeo, accentMat);
          tip.position.y = 0.26;
          const inner = new THREE.Mesh(innerGeo, innerEarMat);
          inner.position.set(0, -0.04, 0.09);
          eg.add(outer, tip, inner);
          ornament.add(eg);
        }
        break;
      }
      case 'ninja': {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.09, 10, 32), accentMat);
        band.rotation.x = Math.PI / 2 - 0.14;
        band.scale.set(1.06, 0.96, 0.8);
        band.position.set(0, 0.42, 0.02);
        ornament.add(band);
        // Metallic shinobi forehead plate
        const plate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.2, 0.08), whiteTrimMat);
        plate.position.set(0, 0.48, 0.86);
        plate.rotation.x = -0.3;
        ornament.add(plate);
        // Twin trailing headband ribbons at back
        for (const side of [-1, 1] as const) {
          const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.45, 6, 10), accentMat);
          tail.scale.set(0.65, 1, 1.3);
          tail.position.set(side * 0.24, 0.28, -0.96);
          tail.rotation.set(-0.75, 0, side * -0.45);
          ornament.add(tail);
        }
        break;
      }
      case 'wing': {
        for (const side of [-1, 1] as const) {
          const wg = buildFeatheredWing(side, shellMat, accentMat, 1.05);
          wg.position.set(side * 0.78, 0.2, -0.32);
          wg.rotation.y = side * -0.38;
          ornament.add(wg);
          wingsToAnimate.push({ obj: wg, side, baseZ: 0 });
        }
        // Small crest jewel on forehead
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), haloMat);
        gem.position.set(0, 0.68, 0.68);
        ornament.add(gem);
        break;
      }
      case 'crown': {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.065, 10, 28), haloMat);
        band.rotation.x = Math.PI / 2;
        band.position.y = 0.88;
        ornament.add(band);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 4), accentMat);
          spike.position.set(Math.cos(a) * 0.42, 1.06, Math.sin(a) * 0.42);
          const jewel = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), whiteTrimMat);
          jewel.position.set(Math.cos(a) * 0.42, 1.24, Math.sin(a) * 0.42);
          ornament.add(spike, jewel);
        }
        break;
      }
      case 'orbit': {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.26, 0.042, 10, 40), haloMat);
        ring.rotation.x = 1.22;
        ring.rotation.y = 0.32;
        const moon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 14), accentMat);
        moon.position.set(1.26, 0, 0);
        const moonRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 8, 20), whiteTrimMat);
        moonRing.position.copy(moon.position);
        moonRing.rotation.x = Math.PI / 3;
        ornament.add(ring, moon, moonRing);
        break;
      }
      case 'dragon': {
        // Curved dragon horns swept back and outward
        for (const side of [-1, 1] as const) {
          const h1 = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.46, 10), accentMat);
          h1.position.set(side * 0.56, 0.84, -0.02);
          h1.rotation.set(-0.35, 0, side * -0.55);
          const h2 = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.36, 10), haloMat);
          h2.position.set(side * 0.72, 1.06, -0.2);
          h2.rotation.set(-0.7, 0, side * -0.3);
          ornament.add(h1, h2);
        }
        // Small spiky crest down the top center
        for (let i = 0; i < 3; i++) {
          const crest = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 4), accentMat);
          crest.position.set(0, 0.9 - i * 0.08, 0.22 - i * 0.32);
          crest.rotation.x = -0.45 - i * 0.25;
          ornament.add(crest);
        }
        break;
      }
      case 'mecha': {
        // Classic twin V-fin forehead crest
        for (const side of [-1, 1] as const) {
          const fin = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.085, 0.08), accentMat);
          fin.position.set(side * 0.28, 0.78, 0.62);
          fin.rotation.z = side * 0.42;
          fin.rotation.y = side * -0.2;
          ornament.add(fin);
        }
        const crestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), haloMat);
        crestCore.position.set(0, 0.72, 0.68);
        ornament.add(crestCore);
        // Boxy side antenna fins
        for (const side of [-1, 1] as const) {
          const pod = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.24), darkMat);
          pod.position.set(side * 1.0, 0.2, -0.05);
          const ant = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.08), accentMat);
          ant.position.set(side * 1.0, 0.62, -0.08);
          ornament.add(pod, ant);
        }
        break;
      }
      case 'bunny': {
        const outerGeo = new THREE.CapsuleGeometry(0.15, 0.58, 8, 14);
        const innerGeo = new THREE.CapsuleGeometry(0.08, 0.42, 6, 10);
        for (const side of [-1, 1] as const) {
          const eg = new THREE.Group();
          eg.position.set(side * 0.4, 1.04, 0.02);
          eg.rotation.z = side * -0.2;
          const outer = new THREE.Mesh(outerGeo, shellMat);
          const inner = new THREE.Mesh(innerGeo, innerEarMat);
          inner.position.set(0, 0, 0.11);
          eg.add(outer, inner);
          ornament.add(eg);
        }
        break;
      }
      case 'angel': {
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.048, 10, 32), haloMat);
        halo.rotation.x = Math.PI / 2;
        halo.position.set(0, 1.18, 0);
        ornament.add(halo);
        for (const side of [-1, 1] as const) {
          const wg = buildFeatheredWing(side, whiteTrimMat, haloMat, 0.88);
          wg.position.set(side * 0.58, -0.68, -0.34);
          wg.rotation.y = side * -0.32;
          root.add(wg);
          wingsToAnimate.push({ obj: wg, side, baseZ: 0 });
        }
        break;
      }
      default: {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.28, 10), darkMat);
        stem.position.set(0, 0.94, 0);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), accentMat);
        bulb.position.set(0, 1.12, 0);
        ornament.add(stem, bulb);
      }
    }

    // Compact rounded cute torso + tiny floating hands
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.3, 10, 20), shellMat);
    body.position.set(0, -0.88, 0);
    root.add(body);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), accentMat);
    belly.scale.set(1.0, 0.85, 0.45);
    belly.position.set(0, -0.88, 0.31);
    root.add(belly);

    const mittGeo = new THREE.SphereGeometry(0.14, 14, 12);
    const lHand = new THREE.Mesh(mittGeo, shellMat);
    lHand.scale.set(0.95, 1.15, 0.9);
    lHand.position.set(-0.64, -0.84, 0.12);
    const rHand = new THREE.Mesh(mittGeo, shellMat);
    rHand.scale.set(0.95, 1.15, 0.9);
    rHand.position.set(0.64, -0.84, 0.12);
    root.add(lHand, rHand);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let lastFaceDrawMs = 0;
    let lastDrawnFeeling: MorkFeeling = feelingRef.current;
    let lastBlink = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !('fenceSync' in gl)) {
        frameId = window.setTimeout(cb, 90);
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
          frameId = window.setTimeout(poll, 8);
        } else {
          try {
            if (sync) gl.deleteSync(sync);
          } catch {
            // ignore
          }
          frameId = window.setTimeout(cb, 90);
        }
      };
      frameId = window.setTimeout(poll, 8);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.getElapsedTime();
      const f = feelingRef.current;

      // Calm gentle floating bob when idle; lively only during active reactions
      const isActiveReaction = f !== 'idle';
      const bobSpeed = f === 'excited' || f === 'love' ? 4.8 : isActiveReaction ? 3.2 : 1.8;
      const bobAmp = f === 'excited' ? 0.11 : f === 'idle' ? 0.04 : 0.07;
      root.position.y = Math.sin(t * bobSpeed) * bobAmp + 0.04;

      // Keep head calmly straight forward when idle (no random twitching from unrelated mouse movement)
      const targetRotY = f === 'thinking' ? Math.sin(t * 2.1) * 0.16 : 0;
      const targetRotX = f === 'happy' ? -0.06 : 0;
      head.rotation.y = THREE.MathUtils.damp(head.rotation.y, targetRotY, 6, dt);
      head.rotation.x = THREE.MathUtils.damp(head.rotation.x, targetRotX, 6, dt);

      // Shake/wiggle ONLY when actually dizzy/excited/love
      if (f === 'dizzy' || reactionWiggleRef.current > 0.04) {
        reactionWiggleRef.current = Math.max(0, reactionWiggleRef.current - dt * 0.9);
        const amp = f === 'dizzy' ? 0.24 : 0.12 * reactionWiggleRef.current;
        root.rotation.z = Math.sin(t * 20) * amp;
      } else {
        root.rotation.z = THREE.MathUtils.damp(root.rotation.z, 0, 8, dt);
      }

      // Redraw face only on blink/feeling change or while animating a reaction
      const blinkWave = t % 4.6;
      const blinking = f === 'idle' && blinkWave > 4.44;
      const nowMs = performance.now();
      const needsAnimDraw =
        f === 'dizzy' || f === 'love' || f === 'excited' || f === 'talking';
      if (
        f !== lastDrawnFeeling ||
        blinking !== lastBlink ||
        (needsAnimDraw && nowMs - lastFaceDrawMs > (softGl ? 110 : 50))
      ) {
        lastDrawnFeeling = f;
        lastBlink = blinking;
        lastFaceDrawMs = nowMs;
        drawFaceOverlay(faceCtx, t, f, eyeColorCss, blinking);
        faceTex.needsUpdate = true;
      }

      // Hands stay calm at rest; wave gently only during active happy/excited/guide reactions
      if (f === 'happy' || f === 'excited' || f === 'guide') {
        const wave = Math.sin(t * 8.5) * 0.14;
        lHand.position.y = -0.82 - wave;
        rHand.position.y = -0.82 + wave;
      } else {
        lHand.position.y = THREE.MathUtils.damp(lHand.position.y, -0.84, 6, dt);
        rHand.position.y = THREE.MathUtils.damp(rHand.position.y, -0.84, 6, dt);
      }

      // Gentle orbit/wing ambient life
      if (def.earStyle === 'orbit') {
        ornament.rotation.y += dt * 0.85;
      }
      if (wingsToAnimate.length > 0) {
        const flap = Math.sin(t * (isActiveReaction ? 6.5 : 2.2)) * (isActiveReaction ? 0.14 : 0.04);
        for (const w of wingsToAnimate) {
          w.obj.rotation.z = w.baseZ + w.side * flap;
        }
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
      faceTex.dispose();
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
