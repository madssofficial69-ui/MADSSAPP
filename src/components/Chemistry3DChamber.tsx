import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Flame, RotateCcw, Sparkles, Wind } from 'lucide-react';
import { createArenaRenderer } from '../lib/threeSetup';
import { playLabBoom, playLabFizz, playLabPour, playLabSpark, playTap } from '../lib/sounds';

export type LabEffectKind = 'fizz' | 'sparks' | 'precipitate' | 'layers' | 'foam' | 'glow' | 'smoke' | 'calm';

interface Chemistry3DChamberProps {
  liquidColor: string;
  layerColor?: string;
  particleColor: string;
  effect: LabEffectKind;
  tempDelta: number;
  title: string;
  equation: string;
  /** Increment this number to trigger the pouring flask + reaction animation. */
  mixTrigger?: number;
  /** When false, liquid sits calm waiting for the user to click Mix & Start Reaction. */
  reactionStarted?: boolean;
}

function createTileWallTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#dbeafe';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 4; i++) {
    const p = i * 64;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBenchTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.12)';
    ctx.fillRect(Math.random() * size, Math.random() * size, 3, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function Chemistry3DChamber({
  liquidColor,
  layerColor,
  particleColor,
  effect,
  tempDelta,
  title,
  equation,
  mixTrigger = 0,
  reactionStarted = true,
}: Chemistry3DChamberProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [stirring, setStirring] = useState(true);
  const [heating, setHeating] = useState(tempDelta > 5);
  const [burstSeed, setBurstSeed] = useState(0);

  const stateRef = useRef({
    liquidColor,
    layerColor,
    particleColor,
    effect,
    stirring,
    heating,
    tempDelta,
    reactionStarted,
    orbitAngle: 0.25,
    orbitPitch: 0.16,
    pourTimer: 0,
  });

  useEffect(() => {
    stateRef.current.liquidColor = liquidColor;
    stateRef.current.layerColor = layerColor;
    stateRef.current.particleColor = particleColor;
    stateRef.current.effect = effect;
    stateRef.current.tempDelta = tempDelta;
    stateRef.current.reactionStarted = reactionStarted;
  }, [liquidColor, layerColor, particleColor, effect, tempDelta, reactionStarted]);

  useEffect(() => {
    if (mixTrigger > 0 || burstSeed > 0) {
      stateRef.current.pourTimer = 1.65;
      playLabPour();
      window.setTimeout(() => {
        if (effect === 'sparks') playLabSpark();
        else if (effect === 'smoke' || Math.abs(tempDelta) > 15) playLabBoom();
        else playLabFizz();
      }, 520);
    }
  }, [mixTrigger, burstSeed, effect, tempDelta]);

  useEffect(() => {
    stateRef.current.stirring = stirring;
    stateRef.current.heating = heating;
  }, [stirring, heating]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const handle = createArenaRenderer(mount, {
      bgColor: 0xe8edf2,
      fogColor: 0xdbe3ec,
      fogNear: 14,
      fogFar: 32,
      fov: 42,
    });
    const { scene, camera, renderer } = handle;

    // Realistic Daylight Classroom Laboratory Lighting
    scene.add(new THREE.HemisphereLight(0xf8fafc, 0x94a3b8, 1.35));
    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.9);
    keyLight.position.set(5, 8, 6);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.7);
    fillLight.position.set(-4, 4, 2);
    scene.add(fillLight);

    // ===== FULL 3D LABORATORY ROOM =====
    const tileTex = createTileWallTexture();
    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 9),
      new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.42, metalness: 0.08 })
    );
    backWall.position.set(0, 2.8, -3.4);
    scene.add(backWall);

    const benchTex = createBenchTexture();
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(14, 0.35, 6.4),
      new THREE.MeshStandardMaterial({ map: benchTex, roughness: 0.36, metalness: 0.25 })
    );
    bench.position.set(0, -0.18, -0.5);
    scene.add(bench);

    // Front light-oak cabinet edge
    const cabinet = new THREE.Mesh(
      new THREE.BoxGeometry(14, 2.4, 5.8),
      new THREE.MeshStandardMaterial({ color: 0x9c8265, roughness: 0.78 })
    );
    cabinet.position.set(0, -1.55, -0.6);
    scene.add(cabinet);

    // Wall Shelves + Colorful Reagent Bottles
    const shelfMat = new THREE.MeshStandardMaterial({ color: 0x78502e, roughness: 0.65 });
    const shelf1 = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.14, 0.9), shelfMat);
    shelf1.position.set(0, 2.35, -2.9);
    const shelf2 = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.14, 0.9), shelfMat);
    shelf2.position.set(0, 3.65, -2.9);
    scene.add(shelf1, shelf2);

    const bottleColors = [0x38bdf8, 0xef4444, 0x22c55e, 0xa855f7, 0xf59e0b, 0xec4899, 0x14b8a6, 0xeab308];
    const bottleGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.58, 12);
    const capGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.14, 10);
    const capMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });

    [2.72, 4.02].forEach((sy, rIdx) => {
      for (let i = 0; i < 8; i++) {
        const bx = -2.8 + i * 0.8;
        const bCol = bottleColors[(i + rIdx * 3) % bottleColors.length];
        const bottle = new THREE.Mesh(
          bottleGeo,
          new THREE.MeshStandardMaterial({
            color: bCol,
            emissive: bCol,
            emissiveIntensity: 0.04,
            transparent: true,
            opacity: 0.82,
            roughness: 0.16,
          })
        );
        bottle.position.set(bx, sy, -2.85);
        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.set(bx, sy + 0.34, -2.85);
        scene.add(bottle, cap);
      }
    });

    // Test tube rack (right side of bench)
    const rack = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.18, 0.65),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 })
    );
    rack.position.set(2.85, 0.09, -0.5);
    scene.add(rack);
    [0x22c55e, 0x3b82f6, 0xf43f5e, 0xa855f7].forEach((col, i) => {
      const tube = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 0.95, 12),
        new THREE.MeshStandardMaterial({ color: col, transparent: true, opacity: 0.76, emissive: col, emissiveIntensity: 0.04, roughness: 0.14 })
      );
      tube.position.set(2.25 + i * 0.4, 0.55, -0.5);
      scene.add(tube);
    });

    // Bunsen burner base under main beaker
    const burnerBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.8, 0.18, 20),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.3 })
    );
    burnerBase.position.y = 0.09;
    scene.add(burnerBase);

    const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 });
    const flameCone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.58, 12), flameMat);
    flameCone.position.y = 0.32;
    scene.add(flameCone);

    // ===== MAIN GLASS REACTION BEAKER =====
    const beakerGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 0.92, 1.95, 28, 1, true),
      new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.28,
        roughness: 0.08,
        metalness: 0.1,
        clearcoat: 0.7,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    beakerGlass.position.y = 1.25;
    scene.add(beakerGlass);

    const rimTorus = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.04, 10, 32),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.65, roughness: 0.2 })
    );
    rimTorus.rotation.x = Math.PI / 2;
    rimTorus.position.y = 2.22;
    scene.add(rimTorus);

    // Primary reacting liquid
    const liquidMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(liquidColor),
      emissive: new THREE.Color(liquidColor),
      emissiveIntensity: 0.24,
      transparent: true,
      opacity: 0.85,
      roughness: 0.16,
    });
    const liquidMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 1.05, 24), liquidMat);
    liquidMesh.position.y = 0.84;
    scene.add(liquidMesh);

    // Optional density top layer
    const topLayerMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(layerColor || liquidColor),
      transparent: true,
      opacity: 0.78,
      roughness: 0.18,
    });
    const topLayerMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.36, 24), topLayerMat);
    topLayerMesh.position.y = 1.54;
    topLayerMesh.visible = false;
    scene.add(topLayerMesh);

    // Pouring Donor Flask (animates in & tilts when Mix & Start Reaction is clicked!)
    const pourGroup = new THREE.Group();
    const donorFlask = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.56, 0.92, 18),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.5, roughness: 0.1 })
    );
    const donorLiquid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.5, 0.52, 16),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.35 })
    );
    donorLiquid.position.y = -0.16;
    pourGroup.add(donorFlask, donorLiquid);
    pourGroup.position.set(-1.75, 2.75, 0);
    pourGroup.visible = false;
    scene.add(pourGroup);

    // Pouring liquid stream cylinder
    const streamMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.04, 1.65, 10),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.88 })
    );
    streamMesh.position.set(-0.28, 1.9, 0);
    streamMesh.visible = false;
    scene.add(streamMesh);

    // Stirring glass rod
    const stirRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 2.5, 10),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5, roughness: 0.15 })
    );
    stirRod.position.set(0.22, 1.62, 0);
    stirRod.rotation.z = -0.16;
    scene.add(stirRod);

    // Reactive particles (bubbles, sparks, foam, smoke, precipitate)
    const PART_COUNT = 54;
    const partGeo = new THREE.SphereGeometry(0.075, 8, 8);
    const partMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
    const particles = Array.from({ length: PART_COUNT }, () => {
      const m = new THREE.Mesh(partGeo, partMat.clone());
      m.position.set((Math.random() - 0.5) * 1.3, 0.4 + Math.random() * 1.5, (Math.random() - 0.5) * 1.3);
      scene.add(m);
      return {
        mesh: m,
        vx: (Math.random() - 0.5) * 0.45,
        vy: 0.5 + Math.random() * 1.1,
        vz: (Math.random() - 0.5) * 0.45,
        life: Math.random(),
      };
    });

    // Pointer orbit
    let dragging = false;
    let lastX = 0;
    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      stateRef.current.orbitAngle -= (e.clientX - lastX) * 0.01;
      stateRef.current.orbitAngle = Math.max(-0.95, Math.min(0.95, stateRef.current.orbitAngle));
      lastX = e.clientX;
    };
    const onUp = () => {
      dragging = false;
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const ro = new ResizeObserver(() => handle.resize(mount.clientWidth, mount.clientHeight));
    ro.observe(mount);

    let lastTime = performance.now();
    let disposed = false;

    const animate = () => {
      if (disposed) return;
      if (document.hidden) {
        lastTime = performance.now();
        handle.scheduleNext(animate);
        return;
      }
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const s = stateRef.current;

      // Orbit camera inside lab room
      camera.position.set(
        Math.sin(s.orbitAngle) * 5.6,
        2.15,
        Math.cos(s.orbitAngle) * 5.6
      );
      camera.lookAt(0, 1.45, -0.35);

      // Update liquid colors smoothly
      liquidMat.color.lerp(new THREE.Color(s.liquidColor), 0.12);
      liquidMat.emissive.lerp(new THREE.Color(s.liquidColor), 0.12);
      liquidMat.emissiveIntensity = s.effect === 'glow' && s.reactionStarted ? 0.65 + Math.sin(now * 0.008) * 0.25 : 0.22;

      topLayerMesh.visible = s.effect === 'layers' && Boolean(s.layerColor) && s.reactionStarted;
      if (topLayerMesh.visible && s.layerColor) {
        topLayerMat.color.set(s.layerColor);
      }

      // Pouring flask animation on Mix click
      if (s.pourTimer > 0) {
        s.pourTimer = Math.max(0, s.pourTimer - dt);
        pourGroup.visible = true;
        const p = 1 - s.pourTimer / 1.65;
        const tilt = p < 0.7 ? Math.sin((p / 0.7) * Math.PI * 0.5) * 1.45 : (1 - (p - 0.7) / 0.3) * 1.45;
        pourGroup.position.set(-1.15 + Math.sin(p * Math.PI) * 0.22, 2.95, 0);
        pourGroup.rotation.z = -tilt;
        streamMesh.visible = p > 0.16 && p < 0.76;
        (donorLiquid.material as THREE.MeshStandardMaterial).color.set(s.particleColor);
        (streamMesh.material as THREE.MeshBasicMaterial).color.set(s.particleColor);
      } else {
        pourGroup.visible = false;
        streamMesh.visible = false;
      }

      // Bunsen flame
      flameCone.visible = s.heating;
      if (s.heating) {
        flameCone.scale.set(1 + Math.sin(now * 0.03) * 0.08, 1 + Math.cos(now * 0.04) * 0.16, 1);
      }

      // Stirring rod
      if (s.stirring && s.reactionStarted) {
        const ang = now * 0.0055;
        stirRod.position.x = Math.cos(ang) * 0.38;
        stirRod.position.z = Math.sin(ang) * 0.38;
      }

      // Particles reaction behavior
      const activeFx = s.reactionStarted ? s.effect : 'calm';
      const pCol = new THREE.Color(s.particleColor);
      particles.forEach((p) => {
        p.life += dt * (activeFx === 'sparks' ? 1.8 : activeFx === 'foam' ? 1.15 : activeFx === 'calm' ? 0.22 : 0.9);
        const m = p.mesh;
        (m.material as THREE.MeshBasicMaterial).color.copy(pCol);

        if (activeFx === 'calm') {
          m.visible = false;
          return;
        }
        m.visible = true;

        if (activeFx === 'precipitate') {
          m.position.y -= dt * 0.7;
          if (m.position.y < 0.35) {
            m.position.set((Math.random() - 0.5) * 1.35, 1.35, (Math.random() - 0.5) * 1.35);
          }
          m.scale.setScalar(0.8);
        } else if (activeFx === 'sparks') {
          m.position.x += p.vx * dt * 2.4;
          m.position.y += p.vy * dt * 2.6;
          m.position.z += p.vz * dt * 2.4;
          m.scale.setScalar(Math.max(0.1, 1.1 - p.life));
          if (p.life > 1) {
            p.life = 0;
            m.position.set((Math.random() - 0.5) * 0.7, 1.35, (Math.random() - 0.5) * 0.7);
          }
        } else if (activeFx === 'smoke' || activeFx === 'foam') {
          m.position.y += dt * (activeFx === 'foam' ? 1.25 : 0.95);
          m.position.x += Math.sin(now * 0.004 + p.vx * 10) * dt * 0.25;
          m.scale.setScalar(activeFx === 'foam' ? 1.65 : 2.1);
          if (m.position.y > (activeFx === 'foam' ? 2.65 : 3.2)) {
            m.position.set((Math.random() - 0.5) * 1.1, 1.1, (Math.random() - 0.5) * 1.1);
          }
        } else {
          // fizz / glow / layers bubbles
          m.position.y += dt * (s.heating ? 1.4 : 0.85);
          m.scale.setScalar(0.6 + (p.life % 0.6));
          if (m.position.y > 1.55) {
            m.position.set((Math.random() - 0.5) * 1.35, 0.38, (Math.random() - 0.5) * 1.35);
          }
        }
      });

      renderer.render(scene, camera);
      handle.scheduleNext(animate);
    };

    handle.scheduleNext(animate);

    return () => {
      disposed = true;
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      tileTex.dispose();
      benchTex.dispose();
      handle.dispose();
    };
  }, []);

  return (
    <div className="rounded-3xl border border-cyan-500/30 bg-slate-950 overflow-hidden shadow-2xl">
      <div className="relative h-[300px] sm:h-[360px] w-full">
        <div ref={mountRef} className="w-full h-full" />

        {/* Overlay Info Badge */}
        <div className="pointer-events-none absolute top-3 left-3 max-w-[75%] rounded-xl bg-slate-950/80 border border-white/15 px-3 py-1.5">
          <p className="text-xs font-black text-cyan-300 truncate">{title}</p>
          <p className="text-[10px] font-mono text-slate-300 truncate">{equation}</p>
        </div>

        <div className="pointer-events-none absolute top-3 right-3 rounded-xl bg-slate-950/80 border border-white/15 px-2.5 py-1 text-[10px] font-bold text-slate-300">
          3D Lab • Drag to turn
        </div>

        {!reactionStarted && (
          <div className="pointer-events-none absolute bottom-3 inset-x-3 text-center">
            <span className="inline-block px-3 py-1.5 rounded-xl bg-amber-500/90 text-slate-950 font-black text-xs shadow-lg">
              ⏳ Ready — Click &quot;Mix &amp; Start Reaction&quot; to pour!
            </span>
          </div>
        )}
      </div>

      {/* Tactile 3D Lab Bench Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 bg-slate-900 border-t border-white/10">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              playTap();
              setHeating((h) => !h);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1 cursor-pointer ${
              heating
                ? 'bg-orange-500 text-slate-950 border-orange-200'
                : 'bg-slate-800 text-slate-200 border-white/15'
            }`}
          >
            <Flame className="w-3.5 h-3.5" /> Burner {heating ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={() => {
              playTap();
              setStirring((st) => !st);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1 cursor-pointer ${
              stirring
                ? 'bg-cyan-500 text-slate-950 border-cyan-200'
                : 'bg-slate-800 text-slate-200 border-white/15'
            }`}
          >
            <Wind className="w-3.5 h-3.5" /> Stir {stirring ? 'ON' : 'OFF'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            playTap();
            setBurstSeed((s) => s + 1);
          }}
          className="px-3 py-1.5 rounded-xl text-xs font-black bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-300/40 flex items-center gap-1 cursor-pointer"
        >
          {burstSeed > 0 ? <RotateCcw className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
          Replay Pour
        </button>
      </div>
    </div>
  );
}
