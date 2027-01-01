import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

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
  spinTrigger?: number;
  paused?: boolean;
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

function hexToCss(hex: number): string {
  return `#${hex.toString(16).padStart(6, '0')}`;
}

/**
 * Generates a procedural surface texture so each finish & skin theme looks rich and distinct
 * (brushed metal seams, cyber grid lines, crystal facets, cosmic starfield, plush weave).
 */
function createProceduralShellTexture(def: MorkBuddyDef): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const base = hexToCss(def.bodyHex);
  const accent = hexToCss(def.accentHex);
  const halo = hexToCss(def.haloHex);

  const grad = ctx.createLinearGradient(0, 0, 128, 128);
  grad.addColorStop(0, base);
  grad.addColorStop(0.6, base);
  grad.addColorStop(1, def.finish === 'neon' || def.finish === 'crystal' ? halo : base);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  if (def.earStyle === 'orbit') {
    const rad = ctx.createRadialGradient(64, 64, 6, 64, 64, 70);
    rad.addColorStop(0, `${accent}44`);
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 36; i++) {
      const sx = (i * 37) % 128;
      const sy = (i * 67) % 128;
      ctx.fillStyle = i % 5 === 0 ? halo : '#ffffff';
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.arc(sx, sy, i % 3 === 0 ? 1.5 : 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (def.finish === 'metallic') {
    ctx.strokeStyle = `${accent}45`;
    ctx.lineWidth = 1.5;
    for (let y = 0; y < 128; y += 20) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y);
      ctx.stroke();
    }
    ctx.strokeStyle = `${accent}60`;
    ctx.strokeRect(12, 12, 104, 104);
  } else if (def.finish === 'neon') {
    ctx.strokeStyle = `${accent}66`;
    ctx.lineWidth = 2;
    for (let i = -128; i < 256; i += 22) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 128, 128);
      ctx.stroke();
    }
  } else if (def.finish === 'crystal') {
    for (let i = 0; i < 12; i++) {
      const x1 = (i * 31) % 128;
      const y1 = (i * 49) % 128;
      ctx.fillStyle = i % 2 === 0 ? `${accent}30` : 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + 32, y1 + 10);
      ctx.lineTo(x1 + 12, y1 + 36);
      ctx.closePath();
      ctx.fill();
    }
  } else if (def.finish === 'matte') {
    ctx.fillStyle = 'rgba(15,23,42,0.06)';
    for (let y = 6; y < 128; y += 12) {
      for (let x = 6; x < 128; x += 12) {
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    const band = ctx.createRadialGradient(45, 36, 4, 64, 64, 80);
    band.addColorStop(0, 'rgba(255,255,255,0.45)');
    band.addColorStop(0.55, `${accent}18`);
    band.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, 128, 128);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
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

function drawFaceOverlay(
  ctx: CanvasRenderingContext2D,
  t: number,
  feeling: MorkFeeling,
  eyeColorCss: string,
  blinking: boolean,
  earStyle: MorkEarStyle
) {
  const W = 256;
  const H = 192;
  ctx.clearRect(0, 0, W, H);

  const lX = 86;
  const rX = 170;
  const eY = 86;

  const isSharp = earStyle === 'ninja' || earStyle === 'mecha' || earStyle === 'dragon';

  // Soft cheek blushes (skip harsh pink blush on fierce mecha/dragon unless love/happy)
  if (!isSharp || feeling === 'love' || feeling === 'happy') {
    const blushAlpha =
      feeling === 'love' ? 0.64 : feeling === 'happy' || feeling === 'excited' ? 0.42 : 0.18;
    for (const bx of [52, 204]) {
      const bGrad = ctx.createRadialGradient(bx, 120, 2, bx, 120, 20);
      bGrad.addColorStop(0, `rgba(251, 113, 133, ${blushAlpha})`);
      bGrad.addColorStop(1, 'rgba(251, 113, 133, 0)');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.ellipse(bx, 120, 20, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.save();
  ctx.fillStyle = eyeColorCss;
  ctx.strokeStyle = eyeColorCss;
  ctx.shadowColor = eyeColorCss;
  ctx.shadowBlur = 11;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (feeling === 'dizzy') {
    ctx.lineWidth = 6.5;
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
    ctx.lineWidth = 9;
    for (const cx of [lX, rX]) {
      ctx.beginPath();
      ctx.arc(cx, eY + 11, 20, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  } else if (feeling === 'excited') {
    ctx.fillStyle = '#fde047';
    ctx.shadowColor = '#facc15';
    const pulse = 1 + Math.sin(t * 12) * 0.08;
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
  } else if (earStyle === 'mecha') {
    // Sleek angled mecha visor bar eyes
    ctx.beginPath();
    ctx.moveTo(lX - 24, eY - 12);
    ctx.lineTo(lX + 18, eY - 4);
    ctx.lineTo(lX + 14, eY + 14);
    ctx.lineTo(lX - 22, eY + 12);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(rX + 24, eY - 12);
    ctx.lineTo(rX - 18, eY - 4);
    ctx.lineTo(rX - 14, eY + 14);
    ctx.lineTo(rX + 22, eY + 12);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.shadowBlur = 0;
    ctx.fillRect(lX - 14, eY - 3, 18, 4);
    ctx.fillRect(rX - 4, eY - 3, 18, 4);
  } else if (earStyle === 'ninja') {
    // Fierce narrow glowing shinobi eyes
    for (const [cx, dir] of [[lX, 1], [rX, -1]] as const) {
      ctx.beginPath();
      ctx.moveTo(cx - 22 * dir, eY - 10);
      ctx.lineTo(cx + 20 * dir, eY + 2);
      ctx.lineTo(cx + 12 * dir, eY + 14);
      ctx.lineTo(cx - 20 * dir, eY + 8);
      ctx.closePath();
      ctx.fill();
    }
  } else if (earStyle === 'dragon') {
    // Fierce vertical slit-pupil draconic eyes
    for (const [cx, dir] of [[lX, 1], [rX, -1]] as const) {
      ctx.beginPath();
      ctx.moveTo(cx - 24 * dir, eY - 16);
      ctx.lineTo(cx + 22 * dir, eY + 0);
      ctx.lineTo(cx + 10 * dir, eY + 18);
      ctx.lineTo(cx - 18 * dir, eY + 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#09090b';
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.ellipse(cx + 2 * dir, eY + 3, 4.5, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = eyeColorCss;
      ctx.shadowBlur = 11;
    }
  } else if (earStyle === 'fox') {
    // Cute sly angled fox eyes
    for (const [cx, dir] of [[lX, 1], [rX, -1]] as const) {
      ctx.beginPath();
      ctx.ellipse(cx, eY, 17, 21, dir * -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(cx - 4, eY - 8, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = eyeColorCss;
      ctx.shadowBlur = 11;
    }
  } else {
    const lh = feeling === 'thinking' ? 36 : 44;
    const rh = feeling === 'thinking' ? 28 : 44;
    drawRoundedRect(ctx, lX - 16, eY - lh / 2, 32, lh, 16);
    ctx.fill();
    drawRoundedRect(ctx, rX - 16, eY - rh / 2, 32, rh, 16);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(lX - 5, eY - 9, 6, 0, Math.PI * 2);
    ctx.arc(rX - 5, eY - 9, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Distinct mouths per archetype
  ctx.save();
  ctx.strokeStyle = feeling === 'love' ? '#fda4af' : eyeColorCss;
  ctx.fillStyle = feeling === 'love' ? '#fda4af' : eyeColorCss;
  ctx.shadowColor = feeling === 'love' ? '#fb7185' : eyeColorCss;
  ctx.shadowBlur = 7;
  ctx.lineWidth = 5;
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
  } else if (feeling === 'love' || earStyle === 'cat' || earStyle === 'bunny' || earStyle === 'fox') {
    // Cute cat/bunny/fox ":3" mouth
    ctx.beginPath();
    ctx.arc(mX - 8, mY - 2, 8, 0, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(mX + 8, mY - 2, 8, 0, Math.PI);
    ctx.stroke();
  } else if (earStyle === 'mecha') {
    // Digital audio waveform mouth
    for (let i = -2; i <= 2; i++) {
      const h = i === 0 ? 12 : Math.abs(i) === 1 ? 8 : 5;
      ctx.fillRect(mX + i * 9 - 2, mY - h / 2, 4, h);
    }
  } else if (earStyle === 'dragon') {
    // Little confident fang grin
    ctx.beginPath();
    ctx.moveTo(mX - 18, mY);
    ctx.quadraticCurveTo(mX, mY + 12, mX + 18, mY);
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(mX - 10, mY + 2);
    ctx.lineTo(mX - 6, mY + 11);
    ctx.lineTo(mX - 2, mY + 3);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(mX + 10, mY + 2);
    ctx.lineTo(mX + 6, mY + 11);
    ctx.lineTo(mX + 2, mY + 3);
    ctx.fill();
  } else if (feeling === 'thinking') {
    ctx.beginPath();
    ctx.arc(mX + 3, mY + 2, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (earStyle !== 'ninja') {
    ctx.beginPath();
    ctx.arc(mX, mY - 5, 13, Math.PI * 0.2, Math.PI * 0.8);
    ctx.stroke();
  }
  ctx.restore();
}

function buildFeatheredWing(side: 1 | -1, primaryMat: THREE.Material, accentMat: THREE.Material, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const lengths = [0.78, 0.64, 0.5, 0.36];
  const tilts = [0.28, 0.04, -0.2, -0.44];
  const yOffsets = [0.24, 0.08, -0.07, -0.2];
  lengths.forEach((len, i) => {
    const feather = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.085 * scale, len * scale, 6, 10),
      i === 0 ? accentMat : primaryMat
    );
    feather.scale.set(1.0, 1.0, 0.32);
    feather.position.set(side * (0.28 + i * 0.05) * scale, yOffsets[i] * scale, 0);
    feather.rotation.z = side * -(Math.PI / 2 - tilts[i]);
    g.add(feather);
  });
  return g;
}

function buildDragonWing(side: 1 | -1, boneMat: THREE.Material, membraneMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  // Leading bone arm
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.9, 8), boneMat);
  arm.position.set(side * 0.38, 0.32, -0.04);
  arm.rotation.z = side * -1.05;
  g.add(arm);
  // Bat wing membrane triangles via ExtrudeGeometry
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.12);
  shape.lineTo(0.85 * side, 0.68);
  shape.lineTo(0.95 * side, 0.15);
  shape.quadraticCurveTo(0.66 * side, 0.08, 0.56 * side, -0.24);
  shape.quadraticCurveTo(0.32 * side, -0.1, 0.24 * side, -0.34);
  shape.lineTo(0, -0.08);
  shape.closePath();
  const mem = new THREE.Mesh(new THREE.ShapeGeometry(shape), membraneMat);
  mem.position.set(0, 0, -0.08);
  g.add(mem);
  return g;
}

export function Mork3DBuddyCanvas({
  buddyId,
  feeling,
  size = 84,
  spinTrigger = 0,
  paused = false,
}: Mork3DBuddyCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const feelingRef = useRef<MorkFeeling>(feeling);
  const pausedRef = useRef<boolean>(paused);
  const reactionWiggleRef = useRef<number>(0);
  const spinTargetRef = useRef<number>(0);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    feelingRef.current = feeling;
    if (feeling === 'dizzy' || feeling === 'excited' || feeling === 'love') {
      reactionWiggleRef.current = 1.0;
    } else if (feeling === 'idle') {
      reactionWiggleRef.current = 0;
    }
  }, [feeling]);

  useEffect(() => {
    if (spinTrigger > 0) {
      spinTargetRef.current += Math.PI * 2;
    }
  }, [spinTrigger]);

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
    renderer.setPixelRatio(softGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(size, size);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setClearColor(0x000000, 0);

    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 24);
    camera.position.set(0, 0.08, 4.95);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x334155, 1.75);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfffaf0, 2.2);
    key.position.set(2.5, 3.8, 4.8);
    scene.add(key);
    const rim = new THREE.DirectionalLight(def.accentHex, 1.45);
    rim.position.set(-2.8, 1.5, -2.5);
    scene.add(rim);
    const fill = new THREE.DirectionalLight(def.haloHex, 0.85);
    fill.position.set(1.8, -2.0, 2.2);
    scene.add(fill);

    const root = new THREE.Group();
    scene.add(root);

    const shellTex = createProceduralShellTexture(def);
    const isMetal = def.finish === 'metallic';
    const isNeon = def.finish === 'neon';
    const isCrystal = def.finish === 'crystal';
    const isMatte = def.finish === 'matte';

    const shellMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: shellTex,
      roughness: isMetal ? 0.22 : isCrystal ? 0.06 : isMatte ? 0.78 : 0.2,
      metalness: isMetal ? 0.85 : isCrystal ? 0.22 : 0.06,
      clearcoat: isMatte ? 0.0 : isMetal ? 0.65 : 1.0,
      clearcoatRoughness: isCrystal ? 0.03 : 0.09,
      envMapIntensity: isCrystal ? 1.55 : isMetal ? 1.35 : 1.0,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: def.accentHex,
      emissive: def.accentHex,
      emissiveIntensity: isNeon ? 1.05 : isCrystal ? 0.45 : 0.28,
      roughness: isMatte ? 0.58 : 0.22,
      metalness: isMetal ? 0.78 : 0.3,
    });
    const haloMat = new THREE.MeshStandardMaterial({
      color: def.haloHex,
      emissive: def.haloHex,
      emissiveIntensity: isNeon ? 1.25 : 0.72,
      roughness: 0.18,
      metalness: 0.35,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: isMatte ? 0.68 : 0.3,
      metalness: isMetal ? 0.65 : 0.22,
    });
    const whiteTrimMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.24,
      metalness: 0.12,
    });
    const innerEarMat = new THREE.MeshStandardMaterial({
      color: def.eyeHex,
      emissive: def.eyeHex,
      emissiveIntensity: isNeon ? 0.85 : 0.32,
      roughness: 0.28,
      metalness: 0.12,
    });
    const membraneMat = new THREE.MeshStandardMaterial({
      color: def.accentHex,
      emissive: def.haloHex,
      emissiveIntensity: 0.42,
      roughness: 0.35,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
    });
    const visorGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x070c18,
      roughness: 0.05,
      metalness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.3,
    });

    // Dynamic OLED Face CanvasTexture
    const faceCanvas = document.createElement('canvas');
    faceCanvas.width = 256;
    faceCanvas.height = 192;
    const faceCtx = faceCanvas.getContext('2d')!;
    const eyeColorCss = hexToCss(def.eyeHex);
    drawFaceOverlay(faceCtx, 0, feelingRef.current, eyeColorCss, false, def.earStyle);

    const faceTex = new THREE.CanvasTexture(faceCanvas);
    faceTex.colorSpace = THREE.SRGBColorSpace;
    const faceOverlayMat = new THREE.MeshBasicMaterial({
      map: faceTex,
      transparent: true,
      depthWrite: false,
    });

    // Containers that animate independently
    const head = new THREE.Group();
    head.position.y = 0.28;
    root.add(head);

    const ornament = new THREE.Group();
    head.add(ornament);

    const backProps = new THREE.Group();
    root.add(backProps);

    const wingsToAnimate: Array<{ obj: THREE.Object3D; side: 1 | -1; baseZ: number }> = [];
    const spinners: Array<{ obj: THREE.Object3D; axis: 'x' | 'y' | 'z'; speed: number }> = [];
    let tailPivot: THREE.Object3D | null = null;
    let lHand: THREE.Object3D;
    let rHand: THREE.Object3D;

    // =========================================================================
    // DISTINCT HEAD + VISOR + FACE SILHOUETTES FOR EVERY SINGLE ARCHETYPE!
    // =========================================================================
    if (def.earStyle === 'mecha') {
      // Chamfered angular robot helmet (distinctly non-spherical!)
      const helmet = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.34, 1.38), shellMat);
      helmet.position.set(0, 0.04, 0);
      head.add(helmet);
      // Top armor crest block
      const brow = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.26, 1.48), accentMat);
      brow.position.set(0, 0.62, 0.02);
      head.add(brow);
      // Chin guard plate
      const chin = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.24, 0.34), darkMat);
      chin.position.set(0, -0.58, 0.58);
      head.add(chin);
      // Flat rectangular wide mecha visor + face plane
      const visor = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.72, 0.14), visorGlassMat);
      visor.position.set(0, 0.0, 0.67);
      head.add(visor);
      const facePlane = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.68), faceOverlayMat);
      facePlane.position.set(0, 0.0, 0.75);
      head.add(facePlane);
    } else if (def.earStyle === 'dragon') {
      // Faceted angular draconic skull + projecting snout ridge
      const cranium = new THREE.Mesh(new THREE.DodecahedronGeometry(0.92, 0), shellMat);
      cranium.scale.set(1.06, 0.9, 1.08);
      head.add(cranium);
      // Glowing dragon snout plate
      const snout = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.62, 4), accentMat);
      snout.rotation.x = Math.PI / 2;
      snout.rotation.y = Math.PI / 4;
      snout.scale.set(1.25, 0.75, 0.62);
      snout.position.set(0, -0.22, 0.78);
      head.add(snout);
      const visor = new THREE.Mesh(new THREE.SphereGeometry(0.95, 20, 16), visorGlassMat);
      visor.scale.set(0.76, 0.46, 0.44);
      visor.position.set(0, 0.06, 0.52);
      head.add(visor);
      const facePatchGeo = new THREE.SphereGeometry(1, 20, 14, Math.PI / 2 - 0.92, 1.84, Math.PI / 2 - 0.72, 1.44);
      const facePatch = new THREE.Mesh(facePatchGeo, faceOverlayMat);
      facePatch.scale.set(0.74, 0.48, 0.46);
      facePatch.position.set(0, 0.06, 0.53);
      head.add(facePatch);
    } else if (def.earStyle === 'wing') {
      // Faceted crystal prism Valkyrie head
      const cranium = new THREE.Mesh(new THREE.IcosahedronGeometry(0.88, 1), shellMat);
      cranium.scale.set(1.02, 1.04, 0.96);
      head.add(cranium);
      const visor = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), visorGlassMat);
      visor.scale.set(0.72, 0.56, 0.42);
      visor.position.set(0, -0.02, 0.58);
      head.add(visor);
      const facePatchGeo = new THREE.SphereGeometry(1, 24, 18, Math.PI / 2 - 0.9, 1.8, Math.PI / 2 - 0.76, 1.52);
      const facePatch = new THREE.Mesh(facePatchGeo, faceOverlayMat);
      facePatch.scale.set(0.745, 0.58, 0.44);
      facePatch.position.set(0, -0.02, 0.58);
      head.add(facePatch);
    } else if (def.earStyle === 'crown') {
      // Tall regal rounded-box monarch head
      const cranium = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.88, 1.38, 12), shellMat);
      cranium.position.y = 0.04;
      head.add(cranium);
      const visor = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), visorGlassMat);
      visor.scale.set(0.72, 0.54, 0.4);
      visor.position.set(0, 0.0, 0.62);
      head.add(visor);
      const facePatchGeo = new THREE.SphereGeometry(1, 24, 18, Math.PI / 2 - 0.9, 1.8, Math.PI / 2 - 0.74, 1.48);
      const facePatch = new THREE.Mesh(facePatchGeo, faceOverlayMat);
      facePatch.scale.set(0.745, 0.56, 0.42);
      facePatch.position.set(0, 0.0, 0.62);
      head.add(facePatch);
    } else if (def.earStyle === 'ninja') {
      // Hooded stealth shinobi head with wrapped cloth mask
      const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.88, 24, 20), shellMat);
      cranium.scale.set(1.04, 1.0, 1.02);
      head.add(cranium);
      // Lower face mask
      const mask = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.72, 0.56, 20), darkMat);
      mask.position.set(0, -0.34, 0.14);
      head.add(mask);
      // Narrow glowing horizontal slit visor
      const visor = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.44, 0.24), visorGlassMat);
      visor.position.set(0, 0.08, 0.74);
      head.add(visor);
      const facePlane = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.44), faceOverlayMat);
      facePlane.position.set(0, 0.08, 0.87);
      head.add(facePlane);
    } else {
      // Distinct proportioned head shapes for cat (wide), panda (chubby), fox (sleek), bunny (tall oval), petal (teardrop), orbit (floating pearl), angel (graceful pearl)
      const headScale =
        def.earStyle === 'cat'
          ? ([1.14, 0.92, 0.95] as const)
          : def.earStyle === 'panda'
            ? ([1.2, 0.96, 1.02] as const)
            : def.earStyle === 'bunny'
              ? ([0.92, 1.08, 0.92] as const)
              : def.earStyle === 'fox'
                ? ([1.05, 0.88, 1.06] as const)
                : ([1.0, 1.0, 0.96] as const);

      const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.88, 32, 24), shellMat);
      cranium.scale.set(headScale[0], headScale[1], headScale[2]);
      head.add(cranium);

      const visor = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 22), visorGlassMat);
      visor.scale.set(headScale[0] * 0.7, headScale[1] * 0.56, 0.42);
      visor.position.set(0, -0.02, 0.56 * headScale[2]);
      head.add(visor);

      const facePatchGeo = new THREE.SphereGeometry(1, 24, 18, Math.PI / 2 - 0.92, 1.84, Math.PI / 2 - 0.78, 1.56);
      const facePatch = new THREE.Mesh(facePatchGeo, faceOverlayMat);
      facePatch.scale.set(headScale[0] * 0.725, headScale[1] * 0.585, 0.445);
      facePatch.position.set(0, -0.02, 0.56 * headScale[2]);
      head.add(facePatch);
    }

    // =========================================================================
    // DISTINCT SIGNATURE HEADGEAR, BODIES, LIMBS & BACK PROPS PER ARCHETYPE!
    // =========================================================================
    if (def.earStyle === 'cat') {
      // Sculpted cat ears + whiskers + collar bell + swinging tail
      for (const side of [-1, 1] as const) {
        const eg = new THREE.Group();
        eg.position.set(side * 0.62, 0.74, 0.04);
        eg.rotation.z = side * -0.42;
        eg.rotation.y = side * 0.25;
        eg.add(new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.52, 4), accentMat));
        const inner = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 4), innerEarMat);
        inner.position.set(0, -0.03, 0.09);
        eg.add(inner);
        ornament.add(eg);
        // Cute cheek whiskers
        for (const wy of [-0.08, -0.2]) {
          const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.34, 6), accentMat);
          wh.rotation.z = Math.PI / 2 + side * (wy === -0.08 ? -0.14 : 0.14);
          wh.position.set(side * 0.94, wy, 0.42);
          head.add(wh);
        }
      }
      // Compact body + collar + golden bell
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 0.34, 10, 20), shellMat);
      body.position.set(0, -0.9, 0);
      root.add(body);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.06, 8, 24), accentMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, -0.58, 0.04);
      root.add(collar);
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), haloMat);
      bell.position.set(0, -0.62, 0.4);
      root.add(bell);
      // Curved animated cat tail
      tailPivot = new THREE.Group();
      tailPivot.position.set(0, -1.0, -0.32);
      const tailMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.68, 6, 12), accentMat);
      tailMesh.position.set(0, 0.36, -0.22);
      tailMesh.rotation.x = -0.5;
      tailPivot.add(tailMesh);
      root.add(tailPivot);
      const pawGeo = new THREE.SphereGeometry(0.15, 14, 12);
      lHand = new THREE.Mesh(pawGeo, accentMat);
      rHand = new THREE.Mesh(pawGeo, accentMat);
      lHand.position.set(-0.62, -0.84, 0.14);
      rHand.position.set(0.62, -0.84, 0.14);
      root.add(lHand, rHand);
    } else if (def.earStyle === 'panda') {
      // Big round bear ears + iconic dark cheek eye-patches + bamboo sprig + chunky belly
      for (const side of [-1, 1] as const) {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 16), darkMat);
        ear.scale.set(1, 0.94, 0.68);
        ear.position.set(side * 0.72, 0.74, -0.02);
        const inner = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), accentMat);
        inner.position.set(side * 0.72, 0.74, 0.12);
        ornament.add(ear, inner);
        // Side cheek fur patches framing visor
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), darkMat);
        cheek.scale.set(0.75, 0.9, 0.45);
        cheek.position.set(side * 0.72, -0.1, 0.62);
        head.add(cheek);
      }
      // Floating green bamboo stalk + leaf
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.72, 8), accentMat);
      stalk.position.set(0.82, -0.68, 0.28);
      stalk.rotation.z = -0.35;
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 4), innerEarMat);
      leaf.position.set(0.95, -0.35, 0.28);
      leaf.rotation.z = -1.1;
      root.add(stalk, leaf);
      // Chubby round panda torso
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.56, 22, 18), darkMat);
      body.scale.set(1.08, 0.88, 0.96);
      body.position.set(0, -0.92, 0);
      root.add(body);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.4, 18, 16), whiteTrimMat);
      belly.scale.set(0.95, 0.85, 0.55);
      belly.position.set(0, -0.92, 0.34);
      root.add(belly);
      const pawGeo = new THREE.SphereGeometry(0.18, 14, 12);
      lHand = new THREE.Mesh(pawGeo, darkMat);
      rHand = new THREE.Mesh(pawGeo, darkMat);
      lHand.position.set(-0.68, -0.84, 0.16);
      rHand.position.set(0.68, -0.84, 0.16);
      root.add(lHand, rHand);
    } else if (def.earStyle === 'mecha') {
      // Twin V-fin forehead crest + boxy shoulder armor + dual jetpack thrusters + gauntlets
      for (const side of [-1, 1] as const) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.1, 0.08), haloMat);
        fin.position.set(side * 0.34, 0.86, 0.6);
        fin.rotation.z = side * 0.44;
        ornament.add(fin);
        // Ear sensor pods
        const pod = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.64, 0.36), darkMat);
        pod.position.set(side * 0.94, 0.08, -0.04);
        const ant = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.54, 0.08), accentMat);
        ant.position.set(side * 0.94, 0.62, -0.08);
        ornament.add(pod, ant);
      }
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), haloMat);
      gem.position.set(0, 0.72, 0.74);
      ornament.add(gem);
      // Angular armored torso + reactor core
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.84, 0.74), shellMat);
      torso.position.set(0, -0.88, 0);
      root.add(torso);
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), haloMat);
      core.position.set(0, -0.84, 0.4);
      root.add(core);
      spinners.push({ obj: core, axis: 'z', speed: 1.8 });
      // Shoulder pauldrons
      for (const side of [-1, 1] as const) {
        const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.56), accentMat);
        pauldron.position.set(side * 0.72, -0.62, 0);
        pauldron.rotation.z = side * -0.18;
        root.add(pauldron);
        // Rear jetpack thruster
        const pack = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.54, 8), darkMat);
        pack.position.set(side * 0.32, -0.84, -0.52);
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.32, 8), haloMat);
        flame.rotation.x = Math.PI;
        flame.position.set(side * 0.32, -1.24, -0.52);
        backProps.add(pack, flame);
      }
      const armGeo = new THREE.BoxGeometry(0.28, 0.52, 0.3);
      lHand = new THREE.Mesh(armGeo, darkMat);
      rHand = new THREE.Mesh(armGeo, darkMat);
      lHand.position.set(-0.74, -0.98, 0.12);
      rHand.position.set(0.74, -0.98, 0.12);
      root.add(lHand, rHand);
    } else if (def.earStyle === 'dragon') {
      // Curved swept dragon horns + spine spikes + webbed bat wings + flame-tipped dragon tail
      for (const side of [-1, 1] as const) {
        const h1 = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.56, 10), accentMat);
        h1.position.set(side * 0.58, 0.82, -0.02);
        h1.rotation.set(-0.4, 0, side * -0.58);
        const h2 = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 10), haloMat);
        h2.position.set(side * 0.76, 1.08, -0.22);
        h2.rotation.set(-0.75, 0, side * -0.35);
        ornament.add(h1, h2);
        const wg = buildDragonWing(side, darkMat, membraneMat);
        wg.position.set(side * 0.45, -0.58, -0.28);
        backProps.add(wg);
        wingsToAnimate.push({ obj: wg, side, baseZ: 0 });
      }
      for (let i = 0; i < 3; i++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 4), haloMat);
        spike.position.set(0, 0.84 - i * 0.14, 0.12 - i * 0.36);
        spike.rotation.x = -0.5 - i * 0.28;
        ornament.add(spike);
      }
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.4, 10, 16), shellMat);
      torso.position.set(0, -0.9, 0);
      root.add(torso);
      const chest = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.62, 6), accentMat);
      chest.rotation.x = Math.PI;
      chest.position.set(0, -0.88, 0.28);
      root.add(chest);
      // Spiked tail with glowing flame tip
      tailPivot = new THREE.Group();
      tailPivot.position.set(0, -1.04, -0.3);
      const tailBody = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.9, 8), darkMat);
      tailBody.position.set(0, 0.24, -0.36);
      tailBody.rotation.x = -1.05;
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), haloMat);
      flame.position.set(0, 0.48, -0.76);
      tailPivot.add(tailBody, flame);
      root.add(tailPivot);
      const clawGeo = new THREE.ConeGeometry(0.13, 0.28, 5);
      lHand = new THREE.Mesh(clawGeo, accentMat);
      rHand = new THREE.Mesh(clawGeo, accentMat);
      lHand.rotation.x = Math.PI / 2;
      rHand.rotation.x = Math.PI / 2;
      lHand.position.set(-0.62, -0.86, 0.16);
      rHand.position.set(0.62, -0.86, 0.16);
      root.add(lHand, rHand);
    } else if (def.earStyle === 'orbit') {
      // NO legs/capsule — TRUE floating phantom/ghost tapered cloak + double Saturn rings + 2 moons!
      const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.32, 20), shellMat);
      cloak.position.set(0, -0.92, 0);
      root.add(cloak);
      const cloakHem = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.08, 10, 24), accentMat);
      cloakHem.rotation.x = Math.PI / 2;
      cloakHem.position.set(0, -1.42, 0);
      root.add(cloakHem);
      // Orbiting double Saturn rings + 2 moons
      const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.048, 10, 44), haloMat);
      ringA.rotation.x = 1.2;
      ringA.rotation.y = 0.28;
      const moonA = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 14), accentMat);
      moonA.position.set(1.36, 0, 0);
      ringA.add(moonA);
      const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.58, 0.025, 8, 44), accentMat);
      ringB.rotation.x = 1.38;
      ringB.rotation.y = -0.5;
      const moonB = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), whiteTrimMat);
      moonB.position.set(-1.58, 0, 0);
      ringB.add(moonB);
      ornament.add(ringA, ringB);
      spinners.push({ obj: ringA, axis: 'z', speed: 0.75 });
      spinners.push({ obj: ringB, axis: 'z', speed: -0.55 });
      // Floating astral orb hands
      const orbGeo = new THREE.OctahedronGeometry(0.14, 0);
      lHand = new THREE.Mesh(orbGeo, haloMat);
      rHand = new THREE.Mesh(orbGeo, accentMat);
      lHand.position.set(-0.78, -0.78, 0.14);
      rHand.position.set(0.78, -0.78, 0.14);
      root.add(lHand, rHand);
    } else if (def.earStyle === 'ninja') {
      // Shinobi headband + metal forehead plate + billowing scarf + spinning shuriken!
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.1, 10, 32), accentMat);
      band.rotation.x = Math.PI / 2 - 0.12;
      band.position.set(0, 0.42, 0.02);
      ornament.add(band);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.22, 0.09), whiteTrimMat);
      plate.position.set(0, 0.48, 0.85);
      plate.rotation.x = -0.25;
      ornament.add(plate);
      // Billowing neck scarf + trailing ribbons
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.14, 10, 24), accentMat);
      scarf.rotation.x = Math.PI / 2;
      scarf.position.set(0, -0.5, 0.02);
      root.add(scarf);
      for (const side of [-1, 1] as const) {
        const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.82, 0.06), accentMat);
        ribbon.position.set(side * 0.28, -0.68, -0.68);
        ribbon.rotation.set(-0.62, 0, side * -0.35);
        backProps.add(ribbon);
      }
      // Spinning 4-blade shuriken floating behind the back
      const shuriken = new THREE.Group();
      shuriken.position.set(0, -0.1, -0.92);
      for (let i = 0; i < 4; i++) {
        const blade = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.56, 3), haloMat);
        blade.rotation.z = (i * Math.PI) / 2;
        blade.position.set(Math.sin((-i * Math.PI) / 2) * 0.26, Math.cos((i * Math.PI) / 2) * 0.26, 0);
        shuriken.add(blade);
      }
      shuriken.add(new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.04, 8, 16), whiteTrimMat));
      backProps.add(shuriken);
      spinners.push({ obj: shuriken, axis: 'z', speed: 3.4 });

      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 0.78, 14), darkMat);
      torso.position.set(0, -0.92, 0);
      root.add(torso);
      const sash = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.56), accentMat);
      sash.position.set(0, -1.04, 0);
      sash.rotation.z = 0.22;
      root.add(sash);
      const handGeo = new THREE.SphereGeometry(0.14, 12, 10);
      lHand = new THREE.Mesh(handGeo, darkMat);
      rHand = new THREE.Mesh(handGeo, darkMat);
      lHand.position.set(-0.66, -0.84, 0.16);
      rHand.position.set(0.66, -0.84, 0.16);
      root.add(lHand, rHand);
    } else if (def.earStyle === 'fox') {
      // Tall tipped kitsune ears + shrine bead necklace + FAN OF 3 LUSH TAILS!
      for (const side of [-1, 1] as const) {
        const eg = new THREE.Group();
        eg.position.set(side * 0.54, 0.84, 0.02);
        eg.rotation.z = side * -0.28;
        eg.add(new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.78, 4), shellMat));
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 4), haloMat);
        tip.position.y = 0.28;
        const inner = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.48, 4), innerEarMat);
        inner.position.set(0, -0.04, 0.09);
        eg.add(tip, inner);
        ornament.add(eg);
      }
      // Shrine prayer beads floating around neck
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), i % 2 === 0 ? accentMat : haloMat);
        bead.position.set(Math.cos(a) * 0.56, -0.58 + Math.sin(a) * 0.08, Math.sin(a) * 0.44);
        root.add(bead);
      }
      // 3-tail kitsune fan!
      tailPivot = new THREE.Group();
      tailPivot.position.set(0, -0.96, -0.32);
      for (const ang of [-0.62, 0, 0.62]) {
        const tg = new THREE.Group();
        tg.rotation.z = ang;
        const tBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.62, 8, 12), shellMat);
        tBody.position.set(0, 0.48, -0.28);
        tBody.rotation.x = -0.38;
        const tTip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), accentMat);
        tTip.position.set(0, 0.84, -0.42);
        tg.add(tBody, tTip);
        tailPivot.add(tg);
      }
      root.add(tailPivot);
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.36, 10, 16), shellMat);
      body.position.set(0, -0.9, 0);
      root.add(body);
      const orbGeo = new THREE.SphereGeometry(0.14, 12, 12);
      lHand = new THREE.Mesh(orbGeo, haloMat);
      rHand = new THREE.Mesh(orbGeo, accentMat);
      lHand.position.set(-0.62, -0.82, 0.16);
      rHand.position.set(0.62, -0.82, 0.16);
      root.add(lHand, rHand);
    } else if (def.earStyle === 'angel') {
      // Double golden halo + sweeping wings + flowing robe + floating heart core
      const halo1 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.048, 10, 32), haloMat);
      halo1.rotation.x = Math.PI / 2;
      halo1.position.set(0, 1.18, 0);
      const halo2 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.03, 8, 28), accentMat);
      halo2.rotation.x = Math.PI / 2 - 0.16;
      halo2.position.set(0, 1.24, 0);
      ornament.add(halo1, halo2);
      spinners.push({ obj: halo2, axis: 'z', speed: 1.1 });
      for (const side of [-1, 1] as const) {
        const wg = buildFeatheredWing(side, whiteTrimMat, haloMat, 1.0);
        wg.position.set(side * 0.56, -0.62, -0.34);
        wg.rotation.y = side * -0.28;
        backProps.add(wg);
        wingsToAnimate.push({ obj: wg, side, baseZ: 0 });
      }
      // Flowing royal robe cone
      const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.62, 0.92, 20), whiteTrimMat);
      robe.position.set(0, -0.94, 0);
      root.add(robe);
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), haloMat);
      core.position.set(0, -0.8, 0.42);
      root.add(core);
      spinners.push({ obj: core, axis: 'y', speed: 1.4 });
      const handGeo = new THREE.SphereGeometry(0.13, 12, 10);
      lHand = new THREE.Mesh(handGeo, whiteTrimMat);
      rHand = new THREE.Mesh(handGeo, whiteTrimMat);
      lHand.position.set(-0.66, -0.82, 0.16);
      rHand.position.set(0.66, -0.82, 0.16);
      root.add(lHand, rHand);
    } else if (def.earStyle === 'crown') {
      // Floating jeweled 5-point crown + dramatic flared royal cape + orbiting scepter orb
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.075, 10, 28), haloMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.94;
      ornament.add(band);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.38, 4), accentMat);
        spike.position.set(Math.cos(a) * 0.48, 1.15, Math.sin(a) * 0.48);
        const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), whiteTrimMat);
        jewel.position.set(Math.cos(a) * 0.48, 1.36, Math.sin(a) * 0.48);
        ornament.add(spike, jewel);
      }
      // Flared royal cape behind torso
      const cape = new THREE.Mesh(new THREE.ConeGeometry(0.86, 1.16, 12, 1, true, Math.PI * 0.55, Math.PI * 0.9), membraneMat);
      cape.position.set(0, -0.94, -0.06);
      backProps.add(cape);
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.78, 0.58), shellMat);
      torso.position.set(0, -0.9, 0);
      root.add(torso);
      const mantle = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.09, 10, 24), haloMat);
      mantle.rotation.x = Math.PI / 2;
      mantle.position.set(0, -0.52, 0);
      root.add(mantle);
      // Orbiting royal orb
      const orbGroup = new THREE.Group();
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), haloMat);
      orb.position.set(1.12, -0.35, 0.2);
      orbGroup.add(orb);
      root.add(orbGroup);
      spinners.push({ obj: orbGroup, axis: 'y', speed: 1.25 });
      const handGeo = new THREE.SphereGeometry(0.14, 12, 10);
      lHand = new THREE.Mesh(handGeo, haloMat);
      rHand = new THREE.Mesh(handGeo, haloMat);
      lHand.position.set(-0.62, -0.84, 0.14);
      rHand.position.set(0.62, -0.84, 0.14);
      root.add(lHand, rHand);
    } else if (def.earStyle === 'bunny') {
      // Tall floppy articulated bunny ears + hoverboard disc base + fluffy pom tail
      for (const side of [-1, 1] as const) {
        const eg = new THREE.Group();
        eg.position.set(side * 0.42, 0.96, 0.02);
        eg.rotation.z = side === 1 ? -0.38 : 0.16;
        eg.rotation.x = side === 1 ? 0.28 : -0.05;
        eg.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.72, 8, 14), shellMat));
        const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.52, 6, 10), innerEarMat);
        inner.position.set(0, 0, 0.12);
        eg.add(inner);
        ornament.add(eg);
      }
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.3, 10, 18), shellMat);
      body.position.set(0, -0.84, 0);
      root.add(body);
      // Sporty hovering neon ring board under bunny
      const board = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.62, 0.12, 24), darkMat);
      board.position.set(0, -1.36, 0);
      const boardGlow = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.045, 8, 28), haloMat);
      boardGlow.rotation.x = Math.PI / 2;
      boardGlow.position.set(0, -1.36, 0);
      root.add(board, boardGlow);
      // Fluffy pom-pom tail
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), whiteTrimMat);
      pom.position.set(0, -1.02, -0.44);
      root.add(pom);
      const pawGeo = new THREE.SphereGeometry(0.14, 12, 10);
      lHand = new THREE.Mesh(pawGeo, accentMat);
      rHand = new THREE.Mesh(pawGeo, accentMat);
      lHand.position.set(-0.58, -0.82, 0.14);
      rHand.position.set(0.58, -0.82, 0.14);
      root.add(lHand, rHand);
    } else if (def.earStyle === 'petal') {
      // Flower crown + swaying leaf sprout + flared petal skirt + orbiting blossoms
      const flower = new THREE.Group();
      flower.position.set(0.54, 0.72, 0.34);
      flower.rotation.set(-0.35, 0.45, -0.35);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), accentMat);
        p.scale.set(0.9, 1.4, 0.36);
        p.position.set(Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0);
        p.rotation.z = a - Math.PI / 2;
        flower.add(p);
      }
      flower.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), haloMat));
      ornament.add(flower);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.28, 8), innerEarMat);
      stem.position.set(-0.2, 0.94, 0);
      stem.rotation.z = 0.28;
      ornament.add(stem);
      // Layered petal skirt
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const skirtPetal = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), i % 2 === 0 ? accentMat : haloMat);
        skirtPetal.scale.set(0.9, 1.65, 0.28);
        skirtPetal.position.set(Math.cos(a) * 0.36, -1.04, Math.sin(a) * 0.32);
        skirtPetal.rotation.y = -a + Math.PI / 2;
        skirtPetal.rotation.x = 0.42;
        root.add(skirtPetal);
      }
      // Orbiting tiny blossoms
      const blossomRing = new THREE.Group();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const bp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), haloMat);
        bp.scale.set(1.2, 0.8, 0.35);
        bp.position.set(Math.cos(a) * 1.18, -0.2, Math.sin(a) * 1.18);
        blossomRing.add(bp);
      }
      root.add(blossomRing);
      spinners.push({ obj: blossomRing, axis: 'y', speed: 0.95 });
      const handGeo = new THREE.SphereGeometry(0.12, 12, 10);
      lHand = new THREE.Mesh(handGeo, accentMat);
      rHand = new THREE.Mesh(handGeo, accentMat);
      lHand.position.set(-0.62, -0.82, 0.14);
      rHand.position.set(0.62, -0.82, 0.14);
      root.add(lHand, rHand);
    } else {
      // wing (Frost Valkyrie): crystal brow gem + side feathered wings + orbiting diamond shards + armored corset
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), haloMat);
      gem.position.set(0, 0.72, 0.7);
      ornament.add(gem);
      for (const side of [-1, 1] as const) {
        const wg = buildFeatheredWing(side, shellMat, accentMat, 1.08);
        wg.position.set(side * 0.78, 0.2, -0.32);
        wg.rotation.y = side * -0.38;
        ornament.add(wg);
        wingsToAnimate.push({ obj: wg, side, baseZ: 0 });
      }
      const shardRing = new THREE.Group();
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), i % 2 === 0 ? haloMat : accentMat);
        shard.scale.set(0.7, 1.5, 0.7);
        shard.position.set(Math.cos(a) * 1.14, -0.7, Math.sin(a) * 1.14);
        shardRing.add(shard);
      }
      root.add(shardRing);
      spinners.push({ obj: shardRing, axis: 'y', speed: 1.05 });
      const armor = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.26, 0.84, 8), shellMat);
      armor.position.set(0, -0.9, 0);
      root.add(armor);
      const handGeo = new THREE.OctahedronGeometry(0.14, 0);
      lHand = new THREE.Mesh(handGeo, accentMat);
      rHand = new THREE.Mesh(handGeo, accentMat);
      lHand.position.set(-0.66, -0.82, 0.14);
      rHand.position.set(0.66, -0.82, 0.14);
      root.add(lHand, rHand);
    }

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

      // Calm gentle floating bob when idle; lively only during active user-triggered reactions
      const isActiveReaction = f !== 'idle';
      const bobSpeed = f === 'excited' || f === 'love' ? 5.0 : isActiveReaction ? 3.2 : 1.7;
      const bobAmp = f === 'excited' ? 0.12 : f === 'idle' ? 0.045 : 0.075;
      root.position.y = Math.sin(t * bobSpeed) * bobAmp + 0.04;

      // Smooth spin animation ONLY when user clicks Spin
      if (Math.abs(spinTargetRef.current - root.rotation.y) > 0.01) {
        root.rotation.y = THREE.MathUtils.damp(root.rotation.y, spinTargetRef.current, 6.5, dt);
      } else {
        root.rotation.y = 0;
        spinTargetRef.current = 0;
      }

      // Head stays calmly forward at rest (no unprompted twitching!)
      const targetRotY = f === 'thinking' ? Math.sin(t * 2.2) * 0.18 : 0;
      const targetRotX = f === 'happy' ? -0.07 : 0;
      head.rotation.y = THREE.MathUtils.damp(head.rotation.y, targetRotY, 6, dt);
      head.rotation.x = THREE.MathUtils.damp(head.rotation.x, targetRotX, 6, dt);

      if (f === 'dizzy' || reactionWiggleRef.current > 0.04) {
        reactionWiggleRef.current = Math.max(0, reactionWiggleRef.current - dt * 0.9);
        const amp = f === 'dizzy' ? 0.25 : 0.12 * reactionWiggleRef.current;
        root.rotation.z = Math.sin(t * 20) * amp;
      } else {
        root.rotation.z = THREE.MathUtils.damp(root.rotation.z, 0, 8, dt);
      }

      const blinkWave = t % 4.6;
      const blinking = f === 'idle' && blinkWave > 4.44;
      const nowMs = performance.now();
      const needsAnimDraw = f === 'dizzy' || f === 'love' || f === 'excited' || f === 'talking';
      if (
        f !== lastDrawnFeeling ||
        blinking !== lastBlink ||
        (needsAnimDraw && nowMs - lastFaceDrawMs > (softGl ? 110 : 50))
      ) {
        lastDrawnFeeling = f;
        lastBlink = blinking;
        lastFaceDrawMs = nowMs;
        drawFaceOverlay(faceCtx, t, f, eyeColorCss, blinking, def.earStyle);
        faceTex.needsUpdate = true;
      }

      if (f === 'happy' || f === 'excited' || f === 'guide') {
        const wave = Math.sin(t * 9) * 0.16;
        lHand.position.y = -0.8 - wave;
        rHand.position.y = -0.8 + wave;
      } else {
        lHand.position.y = THREE.MathUtils.damp(lHand.position.y, -0.84, 6, dt);
        rHand.position.y = THREE.MathUtils.damp(rHand.position.y, -0.84, 6, dt);
      }

      if (tailPivot) {
        tailPivot.rotation.y = Math.sin(t * (isActiveReaction ? 6.5 : 2.1)) * (isActiveReaction ? 0.28 : 0.1);
      }
      for (const s of spinners) {
        s.obj.rotation[s.axis] += dt * s.speed * (isActiveReaction ? 1.8 : 1.0);
      }
      if (wingsToAnimate.length > 0) {
        const flap = Math.sin(t * (isActiveReaction ? 7.2 : 2.2)) * (isActiveReaction ? 0.18 : 0.045);
        for (const w of wingsToAnimate) {
          w.obj.rotation.z = w.baseZ + w.side * flap;
        }
      }

      if (!pausedRef.current && !document.hidden) {
        renderer.render(scene, camera);
      }
      if (softGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      faceTex.dispose();
      shellTex.dispose();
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
