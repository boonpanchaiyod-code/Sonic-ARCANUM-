import * as THREE from 'three';
import skyVistaUrl from '../assets/images/forest_sky_vista_1796037317561.jpg';
import forestMeadowUrl from '../assets/images/forest_meadow_tex_1796037340166.jpg';
import forestTrailUrl from '../assets/images/forest_trail_tex_1796037318466.jpg';
import ancientBarkUrl from '../assets/images/ancient_bark_tex_1796037318544.jpg';
import ruinStoneUrl from '../assets/images/ruin_stone_tex_1796037319128.jpg';
import forestCanopyUrl from '../assets/images/forest_canopy_tex_1796037339649.jpg';

export interface ProceduralTextureSet {
  forestGround: THREE.Texture;
  forestBump: THREE.CanvasTexture;
  cobblePath: THREE.Texture;
  bark: THREE.Texture;
  barkBump: THREE.CanvasTexture;
  ruinStone: THREE.Texture;
  canopy: THREE.Texture;
  mushroomRedCap: THREE.CanvasTexture;
  mushroomCyanCap: THREE.CanvasTexture;
  skyDome: THREE.Texture;
  contactShadow: THREE.CanvasTexture;
  particleGlow: THREE.CanvasTexture;
  sunBeam: THREE.CanvasTexture;
  grassTuft: THREE.CanvasTexture;
  slashArc: THREE.CanvasTexture;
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
  repeatY = 1,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Creates an immediately usable CanvasTexture with procedural fallback pixels,
 * then draws the Vite-bundled generated art asset directly onto the exact same
 * canvas dimensions so WebGL never hits glTexSubImage2D dimension mismatches.
 */
function hydrateTextureFromAsset(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  assetUrl: string,
  options: {
    isColor?: boolean;
    repeatX?: number;
    repeatY?: number;
    wrapS?: THREE.Wrapping;
    wrapT?: THREE.Wrapping;
    maxAnisotropy?: number;
  }
): THREE.CanvasTexture {
  const {
    isColor = true,
    repeatX = 1,
    repeatY = 1,
    wrapS = THREE.RepeatWrapping,
    wrapT = THREE.RepeatWrapping,
    maxAnisotropy = 4,
  } = options;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = wrapS;
  tex.wrapT = wrapT;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;

  if (typeof Image !== 'undefined') {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      tex.needsUpdate = true;
    };
    img.src = assetUrl;
  }

  return tex;
}

export function createProceduralTextureSet(maxAnisotropy = 4): ProceduralTextureSet {
  const textures: THREE.CanvasTexture[] = [];

  // Deterministic pseudo-random generator
  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  // 1. Lush Sunlit Emerald Meadow Ground (512x512 hydrated with forest_meadow_tex) + Bump
  const [gCanvas, gCtx] = makeCanvas(512);
  const [gbCanvas, gbCtx] = makeCanvas(256);
  gCtx.fillStyle = '#2d7a42';
  gCtx.fillRect(0, 0, 512, 512);
  gbCtx.fillStyle = '#808080';
  gbCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 420; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 6 + rand() * 24;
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

    const bv = Math.floor(105 + rand() * 65);
    gbCtx.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
    gbCtx.beginPath();
    gbCtx.arc(x * 0.5, y * 0.5, r * 0.4, 0, Math.PI * 2);
    gbCtx.fill();
  }
  const forestGround = hydrateTextureFromAsset(gCanvas, gCtx, forestMeadowUrl, {
    repeatX: 14,
    repeatY: 14,
    wrapS: THREE.MirroredRepeatWrapping,
    wrapT: THREE.MirroredRepeatWrapping,
    maxAnisotropy,
  });
  const forestBump = finalizeTexture(gbCanvas, false, 14, 14, maxAnisotropy);
  forestBump.wrapS = THREE.MirroredRepeatWrapping;
  forestBump.wrapT = THREE.MirroredRepeatWrapping;
  textures.push(forestGround, forestBump);

  // 2. Warm Sunlit Mossy Earth & Stone Forest Trail (512x512 hydrated with forest_trail_tex)
  const [cCanvas, cCtx] = makeCanvas(512);
  cCtx.fillStyle = '#8b6f47';
  cCtx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 5; col++) {
      const ox = ((row % 2) * 24 + col * 52) * 2;
      const oy = row * 84;
      const warm = 138 + Math.floor(rand() * 34);
      cCtx.fillStyle = `rgb(${warm + 14}, ${warm + 4}, ${warm - 14})`;
      cCtx.beginPath();
      cCtx.roundRect(ox, oy, 80, 62, 16);
      cCtx.fill();
    }
  }
  const cobblePath = hydrateTextureFromAsset(cCanvas, cCtx, forestTrailUrl, {
    repeatX: 1.35,
    repeatY: 7.5,
    maxAnisotropy,
  });
  textures.push(cobblePath);

  // 3. Ancient Gnarled Bark (512x512 hydrated with ancient_bark_tex) + Bump
  const [bCanvas, bCtx] = makeCanvas(512);
  const [bbCanvas, bbCtx] = makeCanvas(128);
  bCtx.fillStyle = '#5c3d28';
  bCtx.fillRect(0, 0, 512, 512);
  bbCtx.fillStyle = '#7f7f7f';
  bbCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 70; i++) {
    const x = rand() * 128;
    const w = 2 + rand() * 6;
    bCtx.fillStyle = rand() > 0.5 ? 'rgba(38, 22, 12, 0.55)' : 'rgba(135, 98, 66, 0.4)';
    bCtx.fillRect(x * 4, 0, w * 4, 512);
    const bv = rand() > 0.5 ? 55 : 195;
    bbCtx.fillStyle = `rgba(${bv},${bv},${bv},0.45)`;
    bbCtx.fillRect(x, 0, w, 128);
  }
  const bark = hydrateTextureFromAsset(bCanvas, bCtx, ancientBarkUrl, {
    repeatX: 2,
    repeatY: 2,
    maxAnisotropy,
  });
  const barkBump = finalizeTexture(bbCanvas, false, 2, 2, maxAnisotropy);
  textures.push(bark, barkBump);

  // 4. Weathered Mossy Ruin Stone Masonry (512x512 hydrated with ruin_stone_tex)
  const [rsCanvas, rsCtx] = makeCanvas(512);
  rsCtx.fillStyle = '#64748b';
  rsCtx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 4; c++) {
      rsCtx.fillStyle = r % 2 === 0 ? '#94a3b8' : '#7c8ba1';
      rsCtx.fillRect(c * 128 + 6, r * 84 + 6, 116, 72);
    }
  }
  const ruinStone = hydrateTextureFromAsset(rsCanvas, rsCtx, ruinStoneUrl, {
    repeatX: 1.5,
    repeatY: 2.2,
    maxAnisotropy,
  });
  textures.push(ruinStone);

  // 5. Lush Leafy Forest Canopy (512x512 hydrated with forest_canopy_tex)
  const [cnCanvas, cnCtx] = makeCanvas(512);
  cnCtx.fillStyle = '#15803d';
  cnCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 120; i++) {
    cnCtx.fillStyle = i % 3 === 0 ? '#22c55e' : i % 3 === 1 ? '#166534' : '#84cc16';
    cnCtx.beginPath();
    cnCtx.arc(rand() * 512, rand() * 512, 16 + rand() * 28, 0, Math.PI * 2);
    cnCtx.fill();
  }
  const canopy = hydrateTextureFromAsset(cnCanvas, cnCtx, forestCanopyUrl, {
    repeatX: 2,
    repeatY: 2,
    maxAnisotropy,
  });
  textures.push(canopy);

  // 6. Spotted Red Mushroom Cap (layered painted spots with soft rim highlight)
  const [mrCanvas, mrCtx] = makeCanvas(256);
  const mrGrad = mrCtx.createLinearGradient(0, 0, 0, 256);
  mrGrad.addColorStop(0, '#f87171');
  mrGrad.addColorStop(0.55, '#dc2626');
  mrGrad.addColorStop(1, '#7f1d1d');
  mrCtx.fillStyle = mrGrad;
  mrCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 32; i++) {
    const x = rand() * 256;
    const y = rand() * 210;
    const r = 6 + rand() * 13;
    mrCtx.fillStyle = 'rgba(254, 243, 199, 0.25)';
    mrCtx.beginPath();
    mrCtx.arc(x, y, r + 2.5, 0, Math.PI * 2);
    mrCtx.fill();
    mrCtx.fillStyle = i % 5 === 0 ? '#cffafe' : '#fef9c3';
    mrCtx.beginPath();
    mrCtx.arc(x, y, r, 0, Math.PI * 2);
    mrCtx.fill();
  }
  const mushroomRedCap = finalizeTexture(mrCanvas, true, 1, 1, maxAnisotropy);
  textures.push(mushroomRedCap);

  // 7. Glowing Cyan Mushroom Cap
  const [mcCanvas, mcCtx] = makeCanvas(256);
  const mcGrad = mcCtx.createLinearGradient(0, 0, 0, 256);
  mcGrad.addColorStop(0, '#67e8f9');
  mcGrad.addColorStop(0.6, '#0284c7');
  mcGrad.addColorStop(1, '#1e3a8a');
  mcCtx.fillStyle = mcGrad;
  mcCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 28; i++) {
    const x = rand() * 256;
    const y = rand() * 220;
    const r = 5 + rand() * 11;
    mcCtx.fillStyle = 'rgba(224, 242, 254, 0.92)';
    mcCtx.beginPath();
    mcCtx.arc(x, y, r, 0, Math.PI * 2);
    mcCtx.fill();
  }
  const mushroomCyanCap = finalizeTexture(mcCanvas, true, 1, 1, maxAnisotropy);
  textures.push(mushroomCyanCap);

  // 8. Panoramic Sky & Distant Sky Citadel Dome (1024x512 hydrated with forest_sky_vista)
  const [skyCanvas, skyCtx] = makeCanvas(1024, 512);
  const skyGrad = skyCtx.createLinearGradient(0, 0, 0, 512);
  skyGrad.addColorStop(0, '#1d4ed8');
  skyGrad.addColorStop(0.32, '#3b82f6');
  skyGrad.addColorStop(0.65, '#7dd3fc');
  skyGrad.addColorStop(0.9, '#fef3c7');
  skyGrad.addColorStop(1, '#bae6fd');
  skyCtx.fillStyle = skyGrad;
  skyCtx.fillRect(0, 0, 1024, 512);
  const skyDome = hydrateTextureFromAsset(skyCanvas, skyCtx, skyVistaUrl, {
    repeatX: 1,
    repeatY: 1,
    wrapS: THREE.MirroredRepeatWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    maxAnisotropy,
  });
  textures.push(skyDome);

  // 9. Soft Contact Shadow Disc
  const [sCanvas, sCtx] = makeCanvas(128);
  const sGrad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  sGrad.addColorStop(0, 'rgba(3, 18, 22, 0.72)');
  sGrad.addColorStop(0.55, 'rgba(3, 18, 22, 0.34)');
  sGrad.addColorStop(1, 'rgba(3, 18, 22, 0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadow = finalizeTexture(sCanvas, true, 1, 1, maxAnisotropy);
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;
  textures.push(contactShadow);

  // 10. Particle Glow Sprite
  const [pCanvas, pCtx] = makeCanvas(64);
  const pGrad = pCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  pGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  pGrad.addColorStop(0.45, 'rgba(255, 255, 255, 0.72)');
  pGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  pCtx.fillStyle = pGrad;
  pCtx.fillRect(0, 0, 64, 64);
  const particleGlow = finalizeTexture(pCanvas, true, 1, 1, maxAnisotropy);
  particleGlow.wrapS = THREE.ClampToEdgeWrapping;
  particleGlow.wrapT = THREE.ClampToEdgeWrapping;
  textures.push(particleGlow);

  // 11. Volumetric Sunbeam Shaft Gradient (feathered horizontally & vertically)
  const [beamCanvas, beamCtx] = makeCanvas(128, 256);
  const hGrad = beamCtx.createLinearGradient(0, 0, 128, 0);
  hGrad.addColorStop(0, 'rgba(255, 251, 235, 0)');
  hGrad.addColorStop(0.32, 'rgba(255, 251, 235, 0.55)');
  hGrad.addColorStop(0.5, 'rgba(255, 253, 244, 0.92)');
  hGrad.addColorStop(0.68, 'rgba(255, 251, 235, 0.55)');
  hGrad.addColorStop(1, 'rgba(255, 251, 235, 0)');
  beamCtx.fillStyle = hGrad;
  beamCtx.fillRect(0, 0, 128, 256);
  beamCtx.globalCompositeOperation = 'destination-in';
  const vGrad = beamCtx.createLinearGradient(0, 0, 0, 256);
  vGrad.addColorStop(0, 'rgba(255,255,255,0.08)');
  vGrad.addColorStop(0.28, 'rgba(255,255,255,0.95)');
  vGrad.addColorStop(0.85, 'rgba(255,255,255,0.45)');
  vGrad.addColorStop(1, 'rgba(255,255,255,0)');
  beamCtx.fillStyle = vGrad;
  beamCtx.fillRect(0, 0, 128, 256);
  const sunBeam = finalizeTexture(beamCanvas, true, 1, 1, maxAnisotropy);
  sunBeam.wrapS = THREE.ClampToEdgeWrapping;
  sunBeam.wrapT = THREE.ClampToEdgeWrapping;
  textures.push(sunBeam);

  // 12. Alpha-Cutout Stylized Grass & Fern Tuft Sprite
  const [gtCanvas, gtCtx] = makeCanvas(128, 128);
  gtCtx.clearRect(0, 0, 128, 128);
  const blades = [
    { x0: 64, x1: 18, y1: 38, w: 12, c: '#15803d' },
    { x0: 64, x1: 36, y1: 18, w: 13, c: '#16a34a' },
    { x0: 64, x1: 60, y1: 8, w: 14, c: '#22c55e' },
    { x0: 64, x1: 86, y1: 14, w: 14, c: '#4ade80' },
    { x0: 64, x1: 108, y1: 32, w: 12, c: '#22c55e' },
    { x0: 64, x1: 48, y1: 42, w: 11, c: '#84cc16' },
    { x0: 64, x1: 78, y1: 38, w: 11, c: '#65a30d' },
  ];
  for (const b of blades) {
    gtCtx.fillStyle = b.c;
    gtCtx.beginPath();
    gtCtx.moveTo(b.x0 - b.w * 0.5, 128);
    gtCtx.quadraticCurveTo((b.x0 + b.x1) * 0.5, (128 + b.y1) * 0.45, b.x1, b.y1);
    gtCtx.quadraticCurveTo((b.x0 + b.x1) * 0.5 + b.w * 0.35, (128 + b.y1) * 0.5, b.x0 + b.w * 0.5, 128);
    gtCtx.closePath();
    gtCtx.fill();
  }
  const grassTuft = finalizeTexture(gtCanvas, true, 1, 1, maxAnisotropy);
  grassTuft.wrapS = THREE.ClampToEdgeWrapping;
  grassTuft.wrapT = THREE.ClampToEdgeWrapping;
  textures.push(grassTuft);

  // 13. Luminous Weapon Slash Arc Trail
  const [slCanvas, slCtx] = makeCanvas(256, 128);
  slCtx.clearRect(0, 0, 256, 128);
  const slGrad = slCtx.createLinearGradient(0, 0, 256, 0);
  slGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
  slGrad.addColorStop(0.55, 'rgba(224, 242, 254, 0.72)');
  slGrad.addColorStop(0.88, 'rgba(255, 255, 255, 1)');
  slGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  slCtx.fillStyle = slGrad;
  slCtx.fillRect(0, 12, 256, 104);
  const slashArc = finalizeTexture(slCanvas, true, 1, 1, maxAnisotropy);
  slashArc.wrapS = THREE.ClampToEdgeWrapping;
  slashArc.wrapT = THREE.ClampToEdgeWrapping;
  textures.push(slashArc);

  return {
    forestGround,
    forestBump,
    cobblePath,
    bark,
    barkBump,
    ruinStone,
    canopy,
    mushroomRedCap,
    mushroomCyanCap,
    skyDome,
    contactShadow,
    particleGlow,
    sunBeam,
    grassTuft,
    slashArc,
    dispose: () => {
      textures.forEach((t) => t.dispose());
    },
  };
}
