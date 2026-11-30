import * as THREE from 'three';

export interface ProceduralTextureSet {
  forestGround: THREE.CanvasTexture;
  forestBump: THREE.CanvasTexture;
  cobblePath: THREE.CanvasTexture;
  bark: THREE.CanvasTexture;
  barkBump: THREE.CanvasTexture;
  mushroomRedCap: THREE.CanvasTexture;
  mushroomCyanCap: THREE.CanvasTexture;
  skyDome: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  particleGlow: THREE.CanvasTexture;
  dispose: () => void;
}

export function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext | null): boolean {
  if (!gl) return true;
  try {
    if (typeof navigator !== 'undefined' && navigator.webdriver === true) {
      return true;
    }
    if (
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('software') === '1'
    ) {
      return true;
    }
    const baseRenderer = String(gl.getParameter(gl.RENDERER) || '');
    if (/SwiftShader|llvmpipe|Software|Mesa|WARP/i.test(baseRenderer)) {
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const unmasked = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      if (/SwiftShader|llvmpipe|Software|Mesa|WARP/i.test(unmasked)) {
        return true;
      }
    }
    return false;
  } catch {
    return true;
  }
}

/**
 * Software-WebGL frame pacer: inserts a GPU fence / flush when available
 * and waits cooldownMs before invoking the next render step so headless
 * CPU SwiftShader never queues up backlogged frames.
 */
export function scheduleAfterDraw(
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  cooldownMs: number,
  callback: () => void
): number {
  try {
    if ('fenceSync' in gl && typeof (gl as WebGL2RenderingContext).fenceSync === 'function') {
      const gl2 = gl as WebGL2RenderingContext;
      const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl2.flush();
      if (sync) {
        gl2.deleteSync(sync);
      }
    } else {
      gl.flush();
    }
  } catch {
    // Ignore sync errors on restricted contexts
  }
  return window.setTimeout(callback, cooldownMs);
}

function makeCanvas(width: number, height = width): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextureSet(): ProceduralTextureSet {
  const textures: THREE.CanvasTexture[] = [];

  // Deterministic pseudo-random generator
  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  // 1. Sunlit Emerald Meadow Ground + Bump
  const [gCanvas, gCtx] = makeCanvas(256);
  const [gbCanvas, gbCtx] = makeCanvas(256);
  gCtx.fillStyle = '#2d7a42';
  gCtx.fillRect(0, 0, 256, 256);
  gbCtx.fillStyle = '#808080';
  gbCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 480; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 3 + rand() * 14;
    const shade = rand();
    gCtx.fillStyle =
      shade < 0.42
        ? 'rgba(74, 173, 88, 0.42)'
        : shade < 0.78
          ? 'rgba(34, 102, 54, 0.36)'
          : 'rgba(132, 204, 82, 0.30)';
    gCtx.beginPath();
    gCtx.arc(x, y, r, 0, Math.PI * 2);
    gCtx.fill();

    const bv = Math.floor(110 + rand() * 60);
    gbCtx.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
    gbCtx.beginPath();
    gbCtx.arc(x, y, r * 0.8, 0, Math.PI * 2);
    gbCtx.fill();
  }
  // Tiny meadow clover/flower accents
  for (let i = 0; i < 45; i++) {
    const fx = rand() * 256;
    const fy = rand() * 256;
    gCtx.fillStyle = i % 3 === 0 ? '#fde68a' : i % 3 === 1 ? '#bae6fd' : '#fbcfe8';
    gCtx.beginPath();
    gCtx.arc(fx, fy, 1.8, 0, Math.PI * 2);
    gCtx.fill();
  }
  const forestGround = finalizeTexture(gCanvas, true, 7, 7);
  const forestBump = finalizeTexture(gbCanvas, false, 7, 7);
  textures.push(forestGround, forestBump);

  // 2. Warm Sunlit Cobblestone Path
  const [cCanvas, cCtx] = makeCanvas(256);
  cCtx.fillStyle = '#6c7258';
  cCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 5; col++) {
      const ox = (row % 2) * 24 + col * 52 + (rand() - 0.5) * 6;
      const oy = row * 42 + (rand() - 0.5) * 4;
      const w = 44 + (rand() - 0.5) * 6;
      const h = 34 + (rand() - 0.5) * 5;
      const warm = 132 + Math.floor(rand() * 38);
      cCtx.fillStyle = `rgb(${warm + 14}, ${warm + 6}, ${warm - 10})`;
      cCtx.beginPath();
      cCtx.roundRect(ox, oy, w, h, 8);
      cCtx.fill();
      cCtx.strokeStyle = 'rgba(42, 58, 36, 0.58)';
      cCtx.lineWidth = 2;
      cCtx.stroke();
    }
  }
  const cobblePath = finalizeTexture(cCanvas, true, 2, 7);
  textures.push(cobblePath);

  // 3. Ancient Tree Bark + Bump
  const [bCanvas, bCtx] = makeCanvas(128);
  const [bbCanvas, bbCtx] = makeCanvas(128);
  bCtx.fillStyle = '#5c3d28';
  bCtx.fillRect(0, 0, 128, 128);
  bbCtx.fillStyle = '#7f7f7f';
  bbCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 70; i++) {
    const x = rand() * 128;
    const w = 2 + rand() * 6;
    bCtx.fillStyle = rand() > 0.5 ? 'rgba(38, 22, 12, 0.55)' : 'rgba(135, 98, 66, 0.4)';
    bCtx.fillRect(x, 0, w, 128);
    const bv = rand() > 0.5 ? 55 : 195;
    bbCtx.fillStyle = `rgba(${bv},${bv},${bv},0.45)`;
    bbCtx.fillRect(x, 0, w, 128);
  }
  const bark = finalizeTexture(bCanvas, true, 2, 2);
  const barkBump = finalizeTexture(bbCanvas, false, 2, 2);
  textures.push(bark, barkBump);

  // 4. Spotted Red Mushroom Cap
  const [mrCanvas, mrCtx] = makeCanvas(256);
  const mrGrad = mrCtx.createLinearGradient(0, 0, 0, 256);
  mrGrad.addColorStop(0, '#ef4444');
  mrGrad.addColorStop(0.7, '#dc2626');
  mrGrad.addColorStop(1, '#991b1b');
  mrCtx.fillStyle = mrGrad;
  mrCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 28; i++) {
    const x = rand() * 256;
    const y = rand() * 210;
    const r = 7 + rand() * 14;
    mrCtx.fillStyle = i % 4 === 0 ? '#a5f3fc' : '#fef3c7';
    mrCtx.beginPath();
    mrCtx.arc(x, y, r, 0, Math.PI * 2);
    mrCtx.fill();
  }
  const mushroomRedCap = finalizeTexture(mrCanvas, true, 1, 1);
  textures.push(mushroomRedCap);

  // 5. Glowing Cyan Mushroom Cap
  const [mcCanvas, mcCtx] = makeCanvas(256);
  const mcGrad = mcCtx.createLinearGradient(0, 0, 0, 256);
  mcGrad.addColorStop(0, '#38bdf8');
  mcGrad.addColorStop(0.7, '#0284c7');
  mcGrad.addColorStop(1, '#0369a1');
  mcCtx.fillStyle = mcGrad;
  mcCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 26; i++) {
    const x = rand() * 256;
    const y = rand() * 220;
    const r = 6 + rand() * 12;
    mcCtx.fillStyle = '#e0f2fe';
    mcCtx.beginPath();
    mcCtx.arc(x, y, r, 0, Math.PI * 2);
    mcCtx.fill();
  }
  const mushroomCyanCap = finalizeTexture(mcCanvas, true, 1, 1);
  textures.push(mushroomCyanCap);

  // 6. Sunlit Cerulean Sky Dome + Soft Fantasy Clouds
  const [skyCanvas, skyCtx] = makeCanvas(512, 256);
  const skyGrad = skyCtx.createLinearGradient(0, 0, 0, 256);
  skyGrad.addColorStop(0, '#1d4ed8');
  skyGrad.addColorStop(0.32, '#3b82f6');
  skyGrad.addColorStop(0.62, '#7dd3fc');
  skyGrad.addColorStop(0.84, '#e0f2fe');
  skyGrad.addColorStop(1, '#bae6fd');
  skyCtx.fillStyle = skyGrad;
  skyCtx.fillRect(0, 0, 512, 256);

  // Fluffy sunlit cumulus cloud bands near mid-horizon
  for (let c = 0; c < 18; c++) {
    const cx = (c / 18) * 512 + (rand() - 0.5) * 26;
    const cy = 112 + (rand() - 0.5) * 34;
    const cr = 18 + rand() * 24;
    const cloudGrad = skyCtx.createRadialGradient(cx, cy - 4, cr * 0.2, cx, cy, cr);
    cloudGrad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
    cloudGrad.addColorStop(0.65, 'rgba(224, 242, 254, 0.55)');
    cloudGrad.addColorStop(1, 'rgba(224, 242, 254, 0)');
    skyCtx.fillStyle = cloudGrad;
    skyCtx.beginPath();
    skyCtx.arc(cx, cy, cr, 0, Math.PI * 2);
    skyCtx.fill();
  }
  const skyDome = finalizeTexture(skyCanvas, true, 1, 1);
  skyDome.wrapS = THREE.RepeatWrapping;
  skyDome.wrapT = THREE.ClampToEdgeWrapping;
  textures.push(skyDome);

  // 7. Soft Contact Shadow Disc
  const [sCanvas, sCtx] = makeCanvas(128);
  const sGrad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  sGrad.addColorStop(0, 'rgba(3, 18, 22, 0.65)');
  sGrad.addColorStop(0.6, 'rgba(3, 18, 22, 0.28)');
  sGrad.addColorStop(1, 'rgba(3, 18, 22, 0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadow = finalizeTexture(sCanvas, true, 1, 1);
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;
  textures.push(contactShadow);

  // 8. Particle Glow Sprite
  const [pCanvas, pCtx] = makeCanvas(64);
  const pGrad = pCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  pGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  pGrad.addColorStop(0.45, 'rgba(255, 255, 255, 0.72)');
  pGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  pCtx.fillStyle = pGrad;
  pCtx.fillRect(0, 0, 64, 64);
  const particleGlow = finalizeTexture(pCanvas, true, 1, 1);
  particleGlow.wrapS = THREE.ClampToEdgeWrapping;
  particleGlow.wrapT = THREE.ClampToEdgeWrapping;
  textures.push(particleGlow);

  return {
    forestGround,
    forestBump,
    cobblePath,
    bark,
    barkBump,
    mushroomRedCap,
    mushroomCyanCap,
    skyDome,
    contactShadow,
    particleGlow,
    dispose: () => {
      textures.forEach((t) => t.dispose());
    },
  };
}
