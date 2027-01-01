// Procedural CanvasTexture generators for Nitro Circuit 3D Racing.
// Zero external URLs; proper SRGBColorSpace & anisotropy applied for razor-sharp grazing angles.

import * as THREE from 'three';

export function makeHdrSkyTexture(timeOfDay: 'sunset' | 'day' = 'sunset'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, c.height);
  if (timeOfDay === 'sunset') {
    grad.addColorStop(0.0, '#0c2348');
    grad.addColorStop(0.28, '#1e4d82');
    grad.addColorStop(0.45, '#e89566');
    grad.addColorStop(0.51, '#ffcf87');
    grad.addColorStop(0.56, '#b8a99a');
    grad.addColorStop(1.0, '#273828');
  } else {
    grad.addColorStop(0.0, '#0f3d7a');
    grad.addColorStop(0.32, '#3a86c8');
    grad.addColorStop(0.49, '#cce8ff');
    grad.addColorStop(0.55, '#a8b8aa');
    grad.addColorStop(1.0, '#2f452d');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);

  // Soft solar disc + bloom glow
  const sx = 355;
  const sy = timeOfDay === 'sunset' ? 112 : 64;
  const sunGlow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 76);
  sunGlow.addColorStop(0, 'rgba(255,252,232,1)');
  sunGlow.addColorStop(0.2, timeOfDay === 'sunset' ? 'rgba(255,204,132,0.85)' : 'rgba(255,248,215,0.75)');
  sunGlow.addColorStop(0.6, timeOfDay === 'sunset' ? 'rgba(249,115,22,0.22)' : 'rgba(186,230,253,0.22)');
  sunGlow.addColorStop(1, 'rgba(255,190,100,0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, c.width, c.height);

  // Soft scattered cloud wisps
  ctx.fillStyle = timeOfDay === 'sunset' ? 'rgba(255,224,194,0.22)' : 'rgba(255,255,255,0.3)';
  for (let i = 0; i < 24; i++) {
    const cx = (i * 41 + 23) % c.width;
    const cy = 22 + (i % 5) * 16;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 24 + (i % 4) * 10, 4.5 + (i % 2) * 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}

export function makeAsphaltTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#2d333e';
  ctx.fillRect(0, 0, 512, 512);

  // Fine stone aggregate micro-grain
  for (let i = 0; i < 14000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 30 + Math.floor(Math.random() * 44);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Darkened rubberized racing line grooves
  const groove = ctx.createLinearGradient(0, 0, 512, 0);
  groove.addColorStop(0.0, 'rgba(0,0,0,0)');
  groove.addColorStop(0.24, 'rgba(10,12,18,0.28)');
  groove.addColorStop(0.36, 'rgba(0,0,0,0)');
  groove.addColorStop(0.64, 'rgba(0,0,0,0)');
  groove.addColorStop(0.76, 'rgba(10,12,18,0.28)');
  groove.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = groove;
  ctx.fillRect(0, 0, 512, 512);

  // Crisp track edge lines
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(18, 0, 12, 512);
  ctx.fillRect(482, 0, 12, 512);

  // Subtle dashed center lane divider
  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  for (let y = 16; y < 512; y += 96) {
    ctx.fillRect(252, y, 8, 52);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 56);
  tex.anisotropy = maxAniso;
  return tex;
}

export function makeCurbTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const stripes = 8;
  const h = c.height / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#f8fafc';
    ctx.fillRect(0, i * h, 64, h);
    // Subtle weathering edge
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(0, i * h, 6, h);
    ctx.fillRect(58, i * h, 6, h);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 64);
  tex.anisotropy = maxAniso;
  return tex;
}

export function makeTerrainTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#335c33';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle mowed grass stripes
  for (let x = 0; x < 256; x += 32) {
    ctx.fillStyle = (x / 32) % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(x, 0, 32, 256);
  }
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.fillStyle = Math.random() > 0.5 ? '#2b4f2b' : '#43753d';
    ctx.fillRect(x, y, 2, 3);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  tex.anisotropy = maxAniso;
  return tex;
}

export function makeCheckeredTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const sz = 16;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 16; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#f8fafc' : '#0f172a';
      ctx.fillRect(x * sz, y * sz, sz, sz);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeGantryBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.5, '#0e7490');
  grad.addColorStop(1, '#0f172a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 88);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MADSS GRAND PRIX', 256, 48);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeNameplateSprite(label: string, accentCss: string): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.beginPath();
  ctx.roundRect(14, 10, 228, 44, 14);
  ctx.fill();
  ctx.strokeStyle = accentCss;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label.slice(0, 14), 128, 32);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(4.1, 1.0, 1);
  sp.position.set(0, 2.55, 0);
  return sp;
}
