import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export interface ArenaRendererHandle {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  isSoftwareGl: boolean;
  scheduleNext: (fn: () => void) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

export function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Subzero|Warp|Basic Render|Mesa OffScreen/i.test(
      rendererStr
    );
  } catch {
    return false;
  }
}

export function probeSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!probeGl) return true;
    const soft = detectSoftwareGl(probeGl);
    probeGl.getExtension('WEBGL_lose_context')?.loseContext();
    return soft;
  } catch {
    return false;
  }
}

/**
 * Waits for GPU command completion via WebGL2 fenceSync on software renderers
 * before pausing 80ms and scheduling the next frame, avoiding main-thread stalls.
 */
export function scheduleSoftwareSafeFrame(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  cb: () => void,
  setTimer: (id: number) => void,
  isDisposed: () => boolean
): void {
  if (isDisposed()) return;
  if (!isSoftwareGl) {
    setTimer(window.requestAnimationFrame(cb));
    return;
  }
  const gl = renderer.getContext() as WebGL2RenderingContext | null;
  if (gl && typeof gl.fenceSync === 'function' && typeof gl.getSyncParameter === 'function') {
    try {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (sync) {
        gl.flush();
        const start = performance.now();
        const poll = () => {
          if (isDisposed()) {
            try {
              gl.deleteSync(sync);
            } catch {
              // ignore
            }
            return;
          }
          const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED && performance.now() - start < 240) {
            setTimer(window.setTimeout(poll, 5));
          } else {
            try {
              gl.deleteSync(sync);
            } catch {
              // ignore
            }
            setTimer(window.setTimeout(cb, 80));
          }
        };
        setTimer(window.setTimeout(poll, 5));
        return;
      }
    } catch {
      // fall through
    }
  }
  setTimer(window.setTimeout(cb, 80));
}

export function applyStudioEnvironment(renderer: THREE.WebGLRenderer, scene: THREE.Scene): THREE.Texture | null {
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = new RoomEnvironment();
    const envRT = pmrem.fromScene(env, 0.04);
    scene.environment = envRT.texture;
    env.dispose();
    pmrem.dispose();
    return envRT.texture;
  } catch {
    return null;
  }
}

export function createArenaRenderer(
  mount: HTMLElement,
  opts: { bgColor: number; fogColor: number; fogNear: number; fogFar: number; fov?: number }
): ArenaRendererHandle {
  const width = Math.max(280, mount.clientWidth || 640);
  const height = Math.max(260, mount.clientHeight || 420);

  const isSoftwareGl = probeSoftwareGl();

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, true);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = !isSoftwareGl;
  if (!isSoftwareGl) {
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.touchAction = 'none';
  mount.innerHTML = '';
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(opts.bgColor);
  scene.fog = new THREE.Fog(opts.fogColor, opts.fogNear, opts.fogFar);

  const envTex = applyStudioEnvironment(renderer, scene);
  const camera = new THREE.PerspectiveCamera(opts.fov ?? 58, width / height, 0.1, 260);

  let disposed = false;
  let pendingId = 0;

  const scheduleNext = (fn: () => void) => {
    scheduleSoftwareSafeFrame(
      renderer,
      isSoftwareGl,
      fn,
      (id) => {
        pendingId = id;
      },
      () => disposed
    );
  };

  const resize = (nextW: number, nextH: number) => {
    const w = Math.max(240, nextW);
    const h = Math.max(200, nextH);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, true);
  };

  const dispose = () => {
    disposed = true;
    if (pendingId) {
      window.cancelAnimationFrame(pendingId);
      window.clearTimeout(pendingId);
    }
    if (envTex) envTex.dispose();
    scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) {
        mesh.geometry.dispose();
      }
      if (mesh.material) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          const anyMat = m as THREE.MeshStandardMaterial;
          if (anyMat.map) anyMat.map.dispose();
          if (anyMat.roughnessMap) anyMat.roughnessMap.dispose();
          if (anyMat.normalMap) anyMat.normalMap.dispose();
          if (anyMat.emissiveMap) anyMat.emissiveMap.dispose();
          m.dispose();
        });
      }
    });
    renderer.dispose();
    if (renderer.domElement.parentNode === mount) {
      mount.removeChild(renderer.domElement);
    }
  };

  return {
    renderer,
    scene,
    camera,
    isSoftwareGl,
    scheduleNext,
    resize,
    dispose,
  };
}

export function createGridTexture(baseHex: string, lineHex: string, cells = 4, maxAniso = 8): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  // Subtle micro-panel sheen
  ctx.fillStyle = 'rgba(255,255,255,0.025)';
  ctx.fillRect(0, 0, size / 2, size / 2);
  ctx.fillRect(size / 2, size / 2, size / 2, size / 2);
  ctx.strokeStyle = lineHex;
  ctx.lineWidth = 3;
  const step = size / cells;
  for (let i = 0; i <= cells; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRadialGlowTexture(innerRgba: string, midRgba: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, innerRgba);
  grad.addColorStop(0.45, midRgba);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
