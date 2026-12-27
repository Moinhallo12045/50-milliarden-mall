import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createCashBundleBoxGeometry, getSharedCashBundleMaterials } from './cashVisuals.js';
import { mergeColoredParts, prepareGeometryForMerge } from './meshBatcher.js';
import { drawTintedUELogo, onUELogoReady } from './ueLogo.js';

/**
 * Echte Kollektionen & Drops angelehnt an den offiziellen ueclothing.de-Store!
 * Kontrastreiche Colorways & große Front-/Backprints für klare Lesbarkeit im Spiel.
 */
export const UE_MERCH_DROPS = [
  {
    id: 'season1-868',
    designType: '868',
    base: '#141417',
    ink: '#f8fafc',
    accent: '#f5c542',
    backText: '868',
    subText: '86830 • SCHWABMÜNCHEN',
    isHoodie: true,
    pants: '#171717',
  },
  {
    id: 'essential-white',
    designType: 'essential',
    base: '#f4f5f7',
    ink: '#111827',
    accent: '#14422f',
    backText: 'ESSENTIAL',
    subText: 'SEASON // 02',
    isHoodie: true,
    pants: '#1e293b',
  },
  {
    id: 'mother-earth',
    designType: 'motherearth',
    base: '#d88c9a',
    ink: '#fff8f0',
    accent: '#14422f',
    backText: 'MOTHER EARTH',
    subText: 'UE CLOTHING',
    isHoodie: true,
    pants: '#27272a',
  },
  {
    id: 'season2-colors',
    designType: 'colors',
    base: '#18191f',
    ink: '#f8fafc',
    accent: '#facc15',
    backText: 'COLORS',
    subText: 'SEASON 02',
    isHoodie: true,
    pants: '#1e293b',
  },
  {
    id: 'season12-racing',
    designType: 'racing',
    base: '#facc15',
    ink: '#111827',
    accent: '#dc2626',
    backText: 'UE RACING TEAM',
    subText: '868',
    isHoodie: false,
    pants: '#18181b',
  },
  {
    id: 'season8-uetopia',
    designType: 'uetopia',
    base: '#efe6d5',
    ink: '#14422f',
    accent: '#d4a843',
    backText: 'UETOPIA',
    subText: 'SEASON 08',
    isHoodie: true,
    pants: '#27272a',
  },
  {
    id: 'season9-uenlimited',
    designType: 'uenlimited',
    base: '#4a6b8a',
    ink: '#f8fafc',
    accent: '#e2e8f0',
    backText: 'UENLIMITED',
    subText: 'SEASON 09',
    isHoodie: true,
    isZipper: true,
    pants: '#1e293b',
  },
  {
    id: 'special-19degrees',
    designType: '19degrees',
    base: '#1d3c6a',
    ink: '#f8fafc',
    accent: '#7dd3fc',
    backText: '19 DEGREES',
    subText: 'SPECIAL DROP',
    isHoodie: true,
    pants: '#1e293b',
  },
  {
    id: 'season14-uevolution',
    designType: 'uevolution',
    base: '#1b4d38',
    ink: '#faf6ec',
    accent: '#ecc96b',
    backText: 'UEVOLUTION',
    subText: 'EST. 2019',
    isHoodie: true,
    pants: '#1c1917',
  },
  {
    id: 'write-the-future',
    designType: 'future',
    base: '#d95d2b',
    ink: '#fff7ed',
    accent: '#18181b',
    backText: 'WRITE THE FUTURE',
    subText: 'UE STUDIO',
    isHoodie: true,
    pants: '#18181b',
  },
];

// =========================================================================
// GETEILTE GEOMETRIEN & MATERIAL-CACHES (spart > 1.000 GPU-Buffer & ~350 Materialien!)
// =========================================================================
const merchTextureCache = new Map();
const merchTorsoMatCache = new Map();
const uniformTextureCache = new Map();
const uniformTorsoMatCache = new Map();
const standardMatCache = new Map();
const bodyStaticGeoCache = new Map();
const headMergedGeoCache = new Map();
const lowerLegGeoCache = new Map();
const lowerArmGeoCache = new Map();
let cachedCapFrontTexture = null;
let sharedGeos = null;
let sharedMats = null;

function drawUELogoOrFallback(ctx, cx, cy, maxW, maxH, tintColor, alpha = 1) {
  if (drawTintedUELogo(ctx, cx, cy, maxW, maxH, tintColor, alpha)) return true;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = tintColor;
  const fontSize = Math.round(Math.min(maxH * 1.1, maxW * 0.72));
  ctx.font = `900 italic ${fontSize}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ue', cx, cy);
  ctx.restore();
  return false;
}

function getSharedStandardMat(color, roughness = 0.55) {
  const key = `${color}|${roughness}`;
  let mat = standardMatCache.get(key);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({ color, roughness });
    standardMatCache.set(key, mat);
  }
  return mat;
}

function getBlackUECapFrontTexture() {
  if (cachedCapFrontTexture) return cachedCapFrontTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  function render() {
    ctx.clearRect(0, 0, 256, 128);
    drawUELogoOrFallback(ctx, 128, 66, 178, 96, '#ffffff', 0.98);
    tex.needsUpdate = true;
  }

  render();
  onUELogoReady(render);
  cachedCapFrontTexture = tex;
  return tex;
}

function getMerchTorsoTexture(drop) {
  const key = drop.id;
  if (merchTextureCache.has(key)) return merchTextureCache.get(key);

  const W = 1024;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  function drawColorsWord(cx, cy, size) {
    const letters = ['C', 'O', 'L', 'O', 'R', 'S'];
    const palette = ['#f43f5e', '#fb923c', '#facc15', '#22c55e', '#38bdf8', '#a855f7'];
    const spacing = size * 0.7;
    ctx.font = `900 ${size}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const startX = cx - ((letters.length - 1) * spacing) / 2;
    for (let i = 0; i < letters.length; i++) {
      ctx.fillStyle = palette[i % palette.length];
      ctx.fillText(letters[i], startX + i * spacing, cy);
    }
  }

  function render() {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = drop.base;
    ctx.fillRect(0, 0, W, H);

    // Feine Baumwoll-Webstruktur
    ctx.fillStyle = 'rgba(255,255,255,0.028)';
    for (let y = 0; y < H; y += 6) {
      ctx.fillRect(0, y, W, 2);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.04)';
    for (let x = 0; x < W; x += 8) {
      ctx.fillRect(x, 0, 2, H);
    }

    // Gerippter Bund am unteren Saum & Halsausschnitt-Naht
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(0, H - 34, W, 34);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let rx = 0; rx < W; rx += 14) {
      ctx.fillRect(rx, H - 34, 4, 34);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, 0, W, 14);

    // Vorderseite (x = 512) – extragroße, kontrastreiche Brustgrafik (y = 118..336, ±148 px)
    const fx = 512;
    if (drop.designType === '868') {
      ctx.strokeStyle = drop.accent;
      ctx.lineWidth = 10;
      ctx.strokeRect(fx - 146, 118, 292, 214);
      ctx.fillStyle = 'rgba(245, 197, 66, 0.16)';
      ctx.fillRect(fx - 141, 123, 282, 204);
      drawUELogoOrFallback(ctx, fx, 184, 232, 118, drop.ink, 0.99);
      ctx.fillStyle = drop.accent;
      ctx.font = '900 78px Georgia, serif';
      ctx.fillText('868', fx, 282);
    } else if (drop.designType === 'essential') {
      drawUELogoOrFallback(ctx, fx, 186, 286, 146, drop.ink, 0.99);
      ctx.fillStyle = drop.accent;
      ctx.fillRect(fx - 140, 272, 280, 48);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 36px system-ui, sans-serif';
      ctx.fillText('ESSENTIAL', fx, 296);
    } else if (drop.designType === 'motherearth') {
      ctx.strokeStyle = drop.accent;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(fx, 198, 86, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(20, 66, 47, 0.25)';
      ctx.fill();
      ctx.strokeStyle = drop.ink;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(fx, 198, 122, 32, -0.25, 0, Math.PI * 2);
      ctx.stroke();
      drawUELogoOrFallback(ctx, fx, 198, 168, 88, drop.ink, 0.99);
      ctx.fillStyle = drop.accent;
      ctx.font = '900 34px system-ui, sans-serif';
      ctx.fillText('MOTHER EARTH', fx, 316);
    } else if (drop.designType === 'colors') {
      const palette = ['#f43f5e', '#fb923c', '#facc15', '#22c55e', '#38bdf8', '#a855f7'];
      for (let i = 0; i < palette.length; i++) {
        ctx.fillStyle = palette[i];
        ctx.fillRect(fx - 148 + i * 49.3, 304, 50, 24);
      }
      drawUELogoOrFallback(ctx, fx, 174, 260, 134, drop.ink, 0.99);
      drawColorsWord(fx, 266, 72);
    } else if (drop.designType === 'racing') {
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 186, W, 94);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(0, 280, W, 26);
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#f8fafc' : '#111827';
        ctx.fillRect(fx - 144 + i * 24, 166, 24, 20);
      }
      drawUELogoOrFallback(ctx, fx, 118, 224, 96, drop.ink, 0.99);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 40px system-ui, sans-serif';
      ctx.fillText('UE RACING TEAM', fx, 234);
    } else if (drop.designType === 'uetopia') {
      ctx.fillStyle = drop.accent;
      ctx.beginPath();
      ctx.arc(fx, 236, 92, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = drop.ink;
      ctx.fillRect(fx - 140, 238, 280, 12);
      drawUELogoOrFallback(ctx, fx, 176, 214, 108, drop.ink, 0.99);
      ctx.fillStyle = drop.ink;
      ctx.font = '900 50px Georgia, serif';
      ctx.fillText('UETOPIA', fx, 298);
    } else if (drop.designType === 'uenlimited') {
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(fx - 148, 134, 124, 104);
      ctx.fillRect(fx + 24, 134, 124, 104);
      drawUELogoOrFallback(ctx, fx - 86, 186, 108, 66, drop.ink, 0.99);
      ctx.fillStyle = drop.ink;
      ctx.font = '900 58px Georgia, serif';
      ctx.fillText('09', fx + 86, 186);
      ctx.font = '900 28px system-ui, sans-serif';
      ctx.fillStyle = drop.accent;
      ctx.fillText('UENLIMITED', fx - 86, 274);
      ctx.fillText('DROP 09', fx + 86, 274);
    } else if (drop.designType === '19degrees') {
      ctx.strokeStyle = drop.accent;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(fx, 212, 104, 0, Math.PI * 2);
      ctx.stroke();
      drawUELogoOrFallback(ctx, fx, 162, 172, 90, drop.ink, 0.98);
      ctx.fillStyle = drop.accent;
      ctx.font = '900 88px Georgia, serif';
      ctx.fillText('19°', fx, 246);
      ctx.fillStyle = drop.ink;
      ctx.font = '900 32px system-ui, sans-serif';
      ctx.fillText('DEGREES', fx, 326);
    } else if (drop.designType === 'uevolution') {
      ctx.strokeStyle = drop.accent;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(fx, 114);
      ctx.lineTo(fx + 140, 224);
      ctx.lineTo(fx, 334);
      ctx.lineTo(fx - 140, 224);
      ctx.closePath();
      ctx.stroke();
      drawUELogoOrFallback(ctx, fx, 198, 222, 116, drop.ink, 0.99);
      ctx.fillStyle = drop.accent;
      ctx.font = '900 36px Georgia, serif';
      ctx.fillText('UEVOLUTION', fx, 278);
    } else {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(fx - 146, 126, 292, 206);
      ctx.strokeStyle = '#fff7ed';
      ctx.lineWidth = 8;
      ctx.strokeRect(fx - 136, 136, 272, 186);
      drawUELogoOrFallback(ctx, fx, 192, 214, 108, '#fff7ed', 0.99);
      ctx.fillStyle = '#facc15';
      ctx.font = '900 30px system-ui, sans-serif';
      ctx.fillText('WRITE THE FUTURE', fx, 282);
    }

    // Hoodie-Details: kurze Kordeln (überdecken niemals das Brustdesign!) + Kängurutasche / Full-Zip
    if (drop.isHoodie) {
      if (drop.isZipper) {
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(fx - 6, 14, 12, H - 48);
        ctx.fillStyle = '#1e293b';
        for (let zy = 20; zy < H - 42; zy += 12) {
          ctx.fillRect(fx - 4, zy, 8, 4);
        }
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(fx - 8, 122, 16, 26);
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 5;
        ctx.strokeRect(fx - 122, 358, 108, 96);
        ctx.strokeRect(fx + 14, 358, 108, 96);
      } else {
        ctx.strokeStyle = drop.base === '#f4f5f7' || drop.base === '#efe6d5' ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 4;
        ctx.strokeRect(fx - 114, 358, 228, 96);
        ctx.fillStyle = 'rgba(0,0,0,0.08)';
        ctx.fillRect(fx - 112, 360, 224, 92);
      }
      for (const kx of [fx - 26, fx + 26]) {
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.arc(kx, 22, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = drop.ink;
        ctx.fillRect(kx - 4, 22, 8, 66);
      }
    }

    // Rückseite (nahtlos bei x = 0 & x = 1024) – extragroß in y = 152..418 direkt unter der Kapuze!
    for (const bx of [0, W]) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (drop.designType === '868') {
        ctx.strokeStyle = drop.accent;
        ctx.lineWidth = 12;
        ctx.strokeRect(bx - 148, 152, 296, 268);
        ctx.strokeStyle = drop.ink;
        ctx.lineWidth = 5;
        ctx.strokeRect(bx - 134, 166, 268, 240);
        drawUELogoOrFallback(ctx, bx, 224, 232, 114, drop.ink, 0.99);
        ctx.fillStyle = drop.accent;
        ctx.font = '900 132px Georgia, serif';
        ctx.fillText('868', bx, 324);
        ctx.fillStyle = drop.ink;
        ctx.font = '900 24px system-ui, sans-serif';
        ctx.fillText('SCHWABMÜNCHEN', bx, 392);
      } else if (drop.designType === 'essential') {
        ctx.fillStyle = drop.accent;
        ctx.fillRect(bx - 148, 158, 296, 258);
        drawUELogoOrFallback(ctx, bx, 256, 264, 140, '#f8fafc', 0.99);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '900 42px system-ui, sans-serif';
        ctx.fillText('ESSENTIAL 02', bx, 372);
      } else if (drop.designType === 'motherearth') {
        ctx.fillStyle = drop.accent;
        ctx.beginPath();
        ctx.arc(bx, 272, 120, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.arc(bx, 272, 102, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.ellipse(bx - 28, 248, 36, 28, 0.3, 0, Math.PI * 2);
        ctx.ellipse(bx + 32, 296, 32, 26, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = drop.ink;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.ellipse(bx, 272, 144, 38, -0.22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = drop.ink;
        ctx.font = '900 40px system-ui, sans-serif';
        ctx.fillText('MOTHER EARTH', bx, 408);
      } else if (drop.designType === 'colors') {
        const palette = ['#f43f5e', '#fb923c', '#facc15', '#22c55e', '#38bdf8', '#a855f7'];
        for (let i = 0; i < palette.length; i++) {
          ctx.fillStyle = palette[i];
          ctx.fillRect(bx - 148, 158 + i * 28, 296, 24);
        }
        ctx.fillStyle = 'rgba(24,25,31,0.86)';
        ctx.fillRect(bx - 142, 206, 284, 86);
        drawColorsWord(bx, 249, 74);
        drawUELogoOrFallback(ctx, bx, 376, 236, 114, drop.ink, 0.99);
      } else if (drop.designType === 'racing') {
        ctx.fillStyle = drop.ink;
        ctx.fillRect(bx - 148, 156, 296, 262);
        ctx.fillStyle = drop.accent;
        ctx.fillRect(bx - 148, 156, 296, 28);
        ctx.fillRect(bx - 148, 390, 296, 28);
        ctx.fillStyle = '#facc15';
        ctx.font = '900 138px system-ui, sans-serif';
        ctx.fillText('868', bx, 268);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '900 34px system-ui, sans-serif';
        ctx.fillText('UE RACING TEAM', bx, 356);
      } else if (drop.designType === 'uetopia') {
        ctx.fillStyle = drop.accent;
        ctx.beginPath();
        ctx.arc(bx, 304, 126, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = drop.ink;
        ctx.fillRect(bx - 148, 304, 296, 12);
        ctx.fillRect(bx - 122, 326, 244, 9);
        ctx.strokeStyle = drop.ink;
        ctx.lineWidth = 9;
        for (const px of [bx - 76, bx + 76]) {
          ctx.beginPath();
          ctx.moveTo(px, 304);
          ctx.quadraticCurveTo(px + (px < bx ? -18 : 18), 238, px, 206);
          ctx.stroke();
          for (const a of [-1.2, -0.5, 0.5, 1.2]) {
            ctx.beginPath();
            ctx.moveTo(px, 206);
            ctx.lineTo(px + Math.sin(a) * 34, 206 + Math.cos(a) * 18);
            ctx.stroke();
          }
        }
        ctx.fillStyle = drop.ink;
        ctx.font = '900 60px Georgia, serif';
        ctx.fillText('UETOPIA', bx, 378);
        ctx.font = '900 24px system-ui, sans-serif';
        ctx.fillText('SEASON 08', bx, 418);
      } else if (drop.designType === 'uenlimited') {
        ctx.strokeStyle = drop.accent;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(bx, 274, 114, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(bx - 140, 274);
        ctx.lineTo(bx + 140, 274);
        ctx.moveTo(bx, 152);
        ctx.lineTo(bx, 396);
        ctx.stroke();
        drawUELogoOrFallback(ctx, bx, 274, 224, 114, drop.ink, 0.99);
        ctx.fillStyle = drop.ink;
        ctx.font = '900 40px Georgia, serif';
        ctx.fillText('UENLIMITED', bx, 410);
      } else if (drop.designType === '19degrees') {
        ctx.strokeStyle = drop.accent;
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.arc(bx, 278, 118, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(125, 211, 252, 0.2)';
        ctx.fill();
        ctx.fillStyle = drop.ink;
        ctx.font = '900 116px Georgia, serif';
        ctx.fillText('19°', bx, 282);
        ctx.fillStyle = drop.accent;
        ctx.font = '900 34px system-ui, sans-serif';
        ctx.fillText('19 DEGREES', bx, 410);
      } else if (drop.designType === 'uevolution') {
        ctx.fillStyle = drop.accent;
        ctx.beginPath();
        ctx.moveTo(bx, 152);
        ctx.lineTo(bx + 144, 278);
        ctx.lineTo(bx, 404);
        ctx.lineTo(bx - 144, 278);
        ctx.closePath();
        ctx.fill();
        drawUELogoOrFallback(ctx, bx, 278, 220, 114, drop.base, 0.99);
        ctx.fillStyle = drop.ink;
        ctx.font = '900 42px Georgia, serif';
        ctx.fillText('UEVOLUTION', bx, 420);
      } else {
        ctx.fillStyle = drop.accent;
        ctx.fillRect(bx - 148, 156, 296, 260);
        ctx.strokeStyle = drop.ink;
        ctx.lineWidth = 10;
        ctx.strokeRect(bx - 134, 170, 268, 232);
        ctx.fillStyle = '#facc15';
        ctx.font = '900 50px system-ui, sans-serif';
        ctx.fillText('WRITE', bx, 224);
        ctx.fillStyle = drop.ink;
        ctx.fillText('THE', bx, 280);
        ctx.fillStyle = '#facc15';
        ctx.fillText('FUTURE', bx, 336);
        drawUELogoOrFallback(ctx, bx, 386, 152, 70, drop.ink, 0.98);
      }
      ctx.restore();
    }

    tex.needsUpdate = true;
  }

  tex.wrapS = THREE.RepeatWrapping;
  tex.offset.x = 0.5;
  render();
  onUELogoReady(render);
  merchTextureCache.set(key, tex);
  return tex;
}

function getMerchTorsoMaterial(drop) {
  let mat = merchTorsoMatCache.get(drop.id);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      map: getMerchTorsoTexture(drop),
      roughness: 0.52,
    });
    merchTorsoMatCache.set(drop.id, mat);
  }
  return mat;
}

const UNIFORM_SPECS = {
  kiosk: { shirt: '#0284c7', pants: '#1e293b', shoe: '#f8fafc', visorCap: '#f8fafc', longSleeve: false },
  sneaker: { shirt: '#18181b', pants: '#111827', shoe: '#fb923c', sunglasses: true, longSleeve: false },
  electronics: { shirt: '#0f172a', pants: '#1e293b', shoe: '#e2e8f0', headset: true, longSleeve: false },
  gucci: { shirt: '#09090b', pants: '#09090b', shoe: '#111827', longSleeve: true },
  supercar: { shirt: '#b91c1c', pants: '#111827', shoe: '#111827', longSleeve: true },
  island: { shirt: '#0d9488', pants: '#fde68a', shoe: '#78350f', strawHat: true, sunglasses: true, longSleeve: false },
  space: { shirt: '#f1f5f9', pants: '#e2e8f0', shoe: '#94a3b8', longSleeve: true },
};

function getUniformTorsoTexture(role) {
  if (uniformTextureCache.has(role)) return uniformTextureCache.get(role);
  const W = 512;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  function render() {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fx = W / 2;

    if (role === 'kiosk') {
      // Himmelblaues Polo + dunkelblaue Schürze mit Trägern & Namensschild
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#0c4a6e';
      ctx.fillRect(fx - 76, 86, 152, H - 86);
      ctx.fillRect(fx - 64, 18, 18, 72);
      ctx.fillRect(fx + 46, 18, 18, 72);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(fx - 48, 112, 54, 24);
      drawUELogoOrFallback(ctx, fx - 21, 124, 38, 18, '#0284c7', 0.98);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(fx - 64, 178, 128, 42);
      for (const bx of [0, W]) {
        ctx.fillStyle = '#f8fafc';
        ctx.font = '900 32px system-ui, sans-serif';
        ctx.fillText('KIOSK', bx, 126);
        drawUELogoOrFallback(ctx, bx, 176, 74, 38, '#f8fafc', 0.95);
      }
    } else if (role === 'sneaker') {
      // Schwarze Staff-Weste über weißem Shirt + knalloranges Lanyard
      ctx.fillStyle = '#18181b';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(fx - 34, 0, 68, H);
      // Oranges Lanyard + Ausweis
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(fx - 42, 0);
      ctx.lineTo(fx, 128);
      ctx.lineTo(fx + 42, 0);
      ctx.lineTo(fx + 28, 0);
      ctx.lineTo(fx, 102);
      ctx.lineTo(fx - 28, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(fx - 22, 128, 44, 52);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(fx - 16, 134, 32, 30);
      drawUELogoOrFallback(ctx, fx, 149, 28, 16, '#fb923c', 1);
      for (const bx of [0, W]) {
        ctx.fillStyle = '#fb923c';
        ctx.font = '900 28px system-ui, sans-serif';
        ctx.fillText('SNEAKER', bx, 120);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 22px system-ui, sans-serif';
        ctx.fillText('CREW', bx, 154);
      }
    } else if (role === 'electronics') {
      // Tech-Polo + leuchtender Cyan-Streifen + Lanyard
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(0, 118, W, 14);
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(fx - 26, 152, 52, 42);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 18px system-ui, sans-serif';
      ctx.fillText('PRO', fx, 173);
      drawUELogoOrFallback(ctx, fx - 54, 72, 60, 32, '#7dd3fc', 0.98);
      for (const bx of [0, W]) {
        ctx.fillStyle = '#38bdf8';
        ctx.font = '900 28px system-ui, sans-serif';
        ctx.fillText('TECH PRO', bx, 168);
      }
    } else if (role === 'gucci') {
      // Schwarzer Maß-Smoking mit Satin-Revers, weißem Hemd & goldener Krawatte
      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, W, H);
      // Weißes Hemd-Dreieck
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(fx - 46, 0);
      ctx.lineTo(fx + 46, 0);
      ctx.lineTo(fx, 156);
      ctx.closePath();
      ctx.fill();
      // Goldene Krawatte
      ctx.fillStyle = '#d4a843';
      ctx.beginPath();
      ctx.moveTo(fx - 12, 16);
      ctx.lineTo(fx + 12, 16);
      ctx.lineTo(fx + 18, 128);
      ctx.lineTo(fx, 158);
      ctx.lineTo(fx - 18, 128);
      ctx.closePath();
      ctx.fill();
      // Goldenes Einstecktuch
      ctx.fillStyle = '#d4a843';
      ctx.fillRect(fx + 44, 92, 32, 14);
      // Satin-Revers-Kontur
      ctx.strokeStyle = '#3f3f46';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(fx - 52, 0);
      ctx.lineTo(fx, 158);
      ctx.lineTo(fx + 52, 0);
      ctx.stroke();
      for (const bx of [0, W]) {
        ctx.fillStyle = '#d4a843';
        ctx.fillRect(bx - 56, 150, 112, 6);
      }
    } else if (role === 'supercar') {
      // Rot-weiß-schwarzer Motorsport-Showroom-Blazer
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 134, W, 38);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 126, W, 10);
      ctx.fillRect(fx - 26, 0, 52, 126);
      ctx.fillStyle = '#d4a843';
      ctx.fillRect(fx - 8, 12, 16, 104);
      drawUELogoOrFallback(ctx, fx - 54, 78, 56, 30, '#facc15', 0.98);
      for (const bx of [0, W]) {
        ctx.fillStyle = '#f8fafc';
        ctx.font = '900 28px system-ui, sans-serif';
        ctx.fillText('V12 VIP', bx, 102);
      }
    } else if (role === 'island') {
      // Türkis-goldenes Tropical-Resort-Hemd mit Palmenblättern
      ctx.fillStyle = '#0d9488';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fef08a';
      ctx.globalAlpha = 0.72;
      for (const [lx, ly, r] of [
        [80, 70, 26], [190, 180, 30], [320, 82, 28], [410, 190, 26], [250, 120, 20],
      ]) {
        ctx.beginPath();
        ctx.ellipse(lx, ly, r, r * 0.42, 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // Knopfleiste & Resort-Kragen
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(fx - 6, 0, 12, H);
      ctx.fillStyle = '#d4a843';
      for (let by = 46; by < H - 20; by += 42) {
        ctx.beginPath();
        ctx.arc(fx, by, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Space EVA-Raumanzug mit Brust-Kontrollmodul & Status-LEDs
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(0, 178, W, 18);
      ctx.fillStyle = '#475569';
      ctx.fillRect(fx - 64, 58, 128, 106);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(fx - 52, 70, 104, 82);
      // Farbige Status-LEDs & Schalter
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(fx - 40, 84, 22, 14);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(fx - 10, 84, 22, 14);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(fx + 20, 84, 22, 14);
      ctx.fillStyle = '#e879f9';
      ctx.fillRect(fx - 40, 114, 82, 22);
      // Rotes Schulter-Akzentband
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(0, 22, W, 14);
    }

    tex.needsUpdate = true;
  }

  tex.wrapS = THREE.RepeatWrapping;
  tex.offset.x = 0.5;
  render();
  onUELogoReady(render);
  uniformTextureCache.set(role, tex);
  return tex;
}

function getUniformTorsoMaterial(role) {
  let mat = uniformTorsoMatCache.get(role);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      map: getUniformTorsoTexture(role),
      roughness: role === 'space' ? 0.25 : 0.5,
      metalness: role === 'space' ? 0.35 : 0.05,
    });
    uniformTorsoMatCache.set(role, mat);
  }
  return mat;
}

function sculptHumanTubeGeo(geo, height, profileFn) {
  const pos = geo.attributes.position;
  const halfH = height * 0.5;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 1e-5) continue;
    const t = Math.max(0, Math.min(1, (y + halfH) / height));
    const nx = x / r;
    const nz = z / r;
    const sx = Math.sign(nx) * Math.pow(Math.abs(nx), 0.78);
    const sz = Math.sign(nz) * Math.pow(Math.abs(nz), 0.78);
    const p = profileFn(t);
    const outX = sx * r * p.scaleX;
    const outZ = sz * r * p.depth + (nz > 0 && p.chestZ ? p.chestZ * nz : 0);
    const outY = y - (p.shoulderDrop ? p.shoulderDrop * Math.abs(nx) : 0);
    pos.setXYZ(i, outX, outY, outZ);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function getSharedGeos() {
  if (sharedGeos) return sharedGeos;
  const hipJoint = new THREE.SphereGeometry(0.072, 8, 6);
  const thigh = new THREE.CapsuleGeometry(0.074, 0.25, 3, 8);
  const bagCuff = new THREE.BoxGeometry(0.315, 0.055, 0.162);
  const bagHandle = new THREE.TorusGeometry(0.074, 0.015, 5, 10, Math.PI);

  const upperLegParts = [
    prepareGeometryForMerge(hipJoint, null, { stripUv: true }),
    prepareGeometryForMerge(thigh, new THREE.Matrix4().makeTranslation(0, -0.185, 0), { stripUv: true }),
  ];
  const upperLeg = mergeGeometries(upperLegParts, false);
  upperLegParts.forEach((g) => g.dispose());
  upperLeg?.computeBoundingSphere();

  const bagTrimParts = [
    prepareGeometryForMerge(bagCuff, new THREE.Matrix4().makeTranslation(0, -0.055, 0), { stripUv: true }),
    prepareGeometryForMerge(bagHandle, new THREE.Matrix4().makeTranslation(0, -0.03, 0), { stripUv: true }),
  ];
  const bagTrim = mergeGeometries(bagTrimParts, false);
  bagTrimParts.forEach((g) => g.dispose());
  bagTrim?.computeBoundingSphere();

  hipJoint.dispose();
  thigh.dispose();
  bagCuff.dispose();
  bagHandle.dispose();

  // Anatomisch geformte Superellipsen statt runder Tonnen-Zylinder (Brust/Rücken flach, Taille schlank!)
  const torso = sculptHumanTubeGeo(new THREE.CylinderGeometry(0.21, 0.175, 0.56, 12, 3), 0.56, (t) => {
    // 0 = Saum, ~0.28 = schlanke Taille, ~0.7 = Brust, 1.0 = Schulterlinie
    if (t < 0.28) {
      const k = t / 0.28;
      return { scaleX: 0.93 + (0.87 - 0.93) * k, depth: 0.55 + (0.52 - 0.55) * k };
    }
    if (t < 0.7) {
      const k = (t - 0.28) / 0.42;
      return {
        scaleX: 0.87 + (1.02 - 0.87) * k,
        depth: 0.52 + (0.58 - 0.52) * k,
        chestZ: 0.012 * Math.sin(k * Math.PI * 0.85),
      };
    }
    const k = (t - 0.7) / 0.3;
    return {
      scaleX: 1.02 + (1.06 - 1.02) * k,
      depth: 0.58 + (0.52 - 0.58) * k,
      chestZ: 0.008 * (1 - k),
      shoulderDrop: 0.022 * k,
    };
  });

  const pelvis = sculptHumanTubeGeo(new THREE.CylinderGeometry(0.165, 0.155, 0.19, 10, 1), 0.19, () => ({
    scaleX: 0.98,
    depth: 0.55,
  }));

  const hiVis = sculptHumanTubeGeo(new THREE.CylinderGeometry(0.218, 0.184, 0.15, 12, 2), 0.15, (t) => ({
    scaleX: 0.94 + 0.06 * t,
    depth: 0.57 + 0.03 * t,
    chestZ: 0.012 * t,
  }));

  const trapezius = sculptHumanTubeGeo(new THREE.CylinderGeometry(0.085, 0.175, 0.08, 8, 1, true), 0.08, () => ({
    scaleX: 1.05,
    depth: 0.55,
  }));

  sharedGeos = {
    pelvis,
    torso,
    trapezius,
    shoulderCap: new THREE.SphereGeometry(0.092, 8, 6),
    collar: new THREE.TorusGeometry(0.084, 0.024, 4, 8),
    hood: new THREE.SphereGeometry(0.132, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.62),
    patch: new THREE.PlaneGeometry(0.18, 0.1),
    patchBg: new THREE.BoxGeometry(0.21, 0.125, 0.02),
    evaPack: new THREE.BoxGeometry(0.29, 0.36, 0.14),
    evaTank: new THREE.CylinderGeometry(0.055, 0.055, 0.3, 8),
    sunglasses: new THREE.BoxGeometry(0.23, 0.055, 0.04),
    headsetBand: new THREE.TorusGeometry(0.17, 0.014, 4, 12, Math.PI),
    headsetCup: new THREE.BoxGeometry(0.04, 0.08, 0.07),
    headsetMic: new THREE.BoxGeometry(0.016, 0.016, 0.14),
    strawBrim: new THREE.CylinderGeometry(0.29, 0.31, 0.026, 14),
    strawCrown: new THREE.CylinderGeometry(0.15, 0.165, 0.12, 12),
    strawBand: new THREE.CylinderGeometry(0.168, 0.168, 0.032, 12),
    hiVis,
    neck: new THREE.CylinderGeometry(0.06, 0.068, 0.11, 8),
    helmet: new THREE.SphereGeometry(0.218, 12, 9),
    visor: new THREE.SphereGeometry(
      0.19,
      12,
      8,
      -Math.PI * 0.35,
      Math.PI * 0.7,
      Math.PI * 0.28,
      Math.PI * 0.42,
    ),
    head: new THREE.SphereGeometry(0.168, 12, 9),
    eyeWhite: new THREE.SphereGeometry(0.024, 6, 5),
    pupil: new THREE.SphereGeometry(0.014, 5, 4),
    nose: new THREE.SphereGeometry(0.02, 5, 4),
    capDome: new THREE.SphereGeometry(0.174, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.44),
    policeBrim: new THREE.CylinderGeometry(0.173, 0.173, 0.018, 10, 1, false, -Math.PI * 0.42, Math.PI * 0.84),
    ueVisor: new THREE.CylinderGeometry(0.168, 0.17, 0.016, 10, 1, false, -Math.PI * 0.4, Math.PI * 0.8),
    topBtn: new THREE.SphereGeometry(0.018, 5, 4),
    capLogo: new THREE.PlaneGeometry(0.125, 0.068),
    backHair: new THREE.SphereGeometry(0.171, 10, 6, Math.PI * 1.05, Math.PI * 0.9, Math.PI * 0.35, Math.PI * 0.38),
    hair: new THREE.SphereGeometry(0.176, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
    upperLeg,
    kneeJoint: new THREE.SphereGeometry(0.07, 8, 6),
    shin: new THREE.CapsuleGeometry(0.064, 0.24, 3, 8),
    shoe: new THREE.CapsuleGeometry(0.062, 0.12, 3, 8),
    upperArm: new THREE.CapsuleGeometry(0.056, 0.18, 3, 8),
    elbowJoint: new THREE.SphereGeometry(0.051, 7, 5),
    forearm: new THREE.CapsuleGeometry(0.048, 0.17, 3, 8),
    hand: new THREE.SphereGeometry(0.05, 7, 5),
    bagBody: new THREE.BoxGeometry(0.3, 0.36, 0.15),
    bagTrim,
    cashBundle: createCashBundleBoxGeometry(0.26, 0.056, 0.145),
  };
  return sharedGeos;
}

function getSharedMats() {
  if (sharedMats) return sharedMats;
  sharedMats = {
    vertexColor: new THREE.MeshStandardMaterial({
      color: '#ffffff',
      vertexColors: true,
      roughness: 0.52,
    }),
    hiVis: new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: '#eab308',
      emissiveIntensity: 0.75,
      roughness: 0.35,
    }),
    helmet: new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.14, metalness: 0.25 }),
    visor: new THREE.MeshStandardMaterial({
      color: '#facc15',
      metalness: 0.92,
      roughness: 0.08,
      emissive: '#a16207',
      emissiveIntensity: 0.35,
    }),
    capLogo: new THREE.MeshBasicMaterial({
      map: getBlackUECapFrontTexture(),
      transparent: true,
      depthWrite: false,
    }),
    astronautPatch: new THREE.MeshBasicMaterial({
      map: getBlackUECapFrontTexture(),
      transparent: true,
    }),
    bagWhite: new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.45 }),
  };
  return sharedMats;
}

function getBodyStaticGeo(geos, { pantsColor, sleeveColor, skinColor, isHoodie, isAstronaut }) {
  const key = `${pantsColor}|${sleeveColor}|${skinColor}|${isHoodie ? 1 : 0}|${isAstronaut ? 1 : 0}`;
  let geo = bodyStaticGeoCache.get(key);
  if (geo) return geo;
  const parts = [
    { geometry: geos.pelvis, color: pantsColor, position: [0, 0.8, 0] },
    { geometry: geos.trapezius, color: sleeveColor, position: [0, 1.405, 0] },
    { geometry: geos.shoulderCap, color: sleeveColor, position: [-0.215, 1.345, 0], scale: [1.05, 0.82, 0.68] },
    { geometry: geos.shoulderCap, color: sleeveColor, position: [0.215, 1.345, 0], scale: [1.05, 0.82, 0.68] },
    { geometry: geos.collar, color: sleeveColor, position: [0, 1.405, 0], rotation: [Math.PI / 2, 0, 0] },
    { geometry: geos.neck, color: skinColor, position: [0, 1.455, 0] },
  ];
  if (isHoodie) {
    parts.push({
      geometry: geos.hood,
      color: sleeveColor,
      position: [0, 1.37, -0.105],
      rotation: [-0.85, 0, 0],
      scale: [1.08, 0.82, 0.92],
    });
  }
  if (isAstronaut) {
    parts.push(
      { geometry: geos.patchBg, color: '#14422f', position: [0, 1.24, 0.122] },
      { geometry: geos.evaPack, color: '#e2e8f0', position: [0, 1.18, -0.175] },
      { geometry: geos.evaTank, color: '#d4a843', position: [-0.075, 1.18, -0.24] },
      { geometry: geos.evaTank, color: '#d4a843', position: [0.075, 1.18, -0.24] },
    );
  }
  geo = mergeColoredParts(parts);
  bodyStaticGeoCache.set(key, geo);
  return geo;
}

function getHeadMergedGeo(
  geos,
  { skinColor, hairColor, isPolice, wearUECap, visorCapColor = null, sunglasses = false, headset = false, strawHat = false },
) {
  const variant = isPolice
    ? 'police'
    : strawHat
      ? 'straw'
      : visorCapColor
        ? `visor:${visorCapColor}`
        : wearUECap
          ? 'ue'
          : 'hair';
  const key = `${variant}|${skinColor}|${hairColor}|${sunglasses ? 1 : 0}|${headset ? 1 : 0}`;
  let geo = headMergedGeoCache.get(key);
  if (geo) return geo;
  const parts = [
    { geometry: geos.head, color: skinColor, scale: [0.92, 1.04, 0.96] },
    { geometry: geos.eyeWhite, color: '#ffffff', position: [-0.058, 0.008, 0.148] },
    { geometry: geos.eyeWhite, color: '#ffffff', position: [0.058, 0.008, 0.148] },
    { geometry: geos.pupil, color: '#0f172a', position: [-0.058, 0.008, 0.164] },
    { geometry: geos.pupil, color: '#0f172a', position: [0.058, 0.008, 0.164] },
    { geometry: geos.nose, color: skinColor, position: [0, -0.025, 0.168] },
  ];
  if (isPolice) {
    parts.push(
      { geometry: geos.capDome, color: '#172554', position: [0, 0.068, 0], scale: [0.94, 1.0, 0.96] },
      {
        geometry: geos.policeBrim,
        color: '#09090b',
        position: [0, 0.088, 0.072],
        rotation: [-0.14, 0, 0],
        scale: [0.92, 1, 1.26],
      },
    );
  } else if (strawHat) {
    parts.push(
      { geometry: geos.backHair, color: hairColor, scale: [0.93, 1.02, 0.96] },
      { geometry: geos.strawBrim, color: '#fde68a', position: [0, 0.115, 0] },
      { geometry: geos.strawCrown, color: '#fef08a', position: [0, 0.18, 0] },
      { geometry: geos.strawBand, color: '#0d9488', position: [0, 0.135, 0] },
    );
  } else if (visorCapColor) {
    parts.push(
      { geometry: geos.hair, color: hairColor, position: [0, 0.035, -0.014], scale: [0.93, 1.02, 0.96] },
      { geometry: geos.capDome, color: visorCapColor, position: [0, 0.066, 0], scale: [0.94, 1.0, 0.96] },
      {
        geometry: geos.ueVisor,
        color: visorCapColor,
        position: [0, 0.082, 0.08],
        rotation: [-0.16, 0, 0],
        scale: [0.93, 1, 1.32],
      },
    );
  } else if (wearUECap) {
    parts.push(
      { geometry: geos.backHair, color: hairColor, scale: [0.93, 1.02, 0.96] },
      { geometry: geos.capDome, color: '#111214', position: [0, 0.066, 0], scale: [0.94, 1.0, 0.96] },
      {
        geometry: geos.ueVisor,
        color: '#111214',
        position: [0, 0.082, 0.08],
        rotation: [-0.16, 0, 0],
        scale: [0.93, 1, 1.32],
      },
      { geometry: geos.topBtn, color: '#111214', position: [0, 0.242, 0] },
    );
  } else {
    parts.push({ geometry: geos.hair, color: hairColor, position: [0, 0.035, -0.014], scale: [0.93, 1.02, 0.96] });
  }
  if (sunglasses) {
    parts.push({ geometry: geos.sunglasses, color: '#09090b', position: [0, 0.01, 0.16] });
  }
  if (headset) {
    parts.push(
      { geometry: geos.headsetBand, color: '#1e293b', position: [0, 0.05, 0], rotation: [0, 0, 0] },
      { geometry: geos.headsetCup, color: '#38bdf8', position: [-0.165, 0.01, 0] },
      { geometry: geos.headsetMic, color: '#0f172a', position: [-0.14, -0.03, 0.08], rotation: [0, 0.35, 0] },
    );
  }
  geo = mergeColoredParts(parts);
  headMergedGeoCache.set(key, geo);
  return geo;
}

function getLowerLegGeo(geos, { pantsColor, shoeColor }) {
  const key = `${pantsColor}|${shoeColor}`;
  let geo = lowerLegGeoCache.get(key);
  if (geo) return geo;
  geo = mergeColoredParts([
    { geometry: geos.kneeJoint, color: pantsColor },
    { geometry: geos.shin, color: pantsColor, position: [0, -0.175, 0] },
    { geometry: geos.shoe, color: shoeColor, position: [0, -0.34, 0.055], rotation: [Math.PI / 2, 0, 0] },
  ]);
  lowerLegGeoCache.set(key, geo);
  return geo;
}

function getLowerArmGeo(geos, { forearmColor, skinColor }) {
  const key = `${forearmColor}|${skinColor}`;
  let geo = lowerArmGeoCache.get(key);
  if (geo) return geo;
  geo = mergeColoredParts([
    { geometry: geos.elbowJoint, color: forearmColor },
    { geometry: geos.forearm, color: forearmColor, position: [0, -0.125, 0] },
    { geometry: geos.hand, color: skinColor, position: [0, -0.25, 0] },
  ]);
  lowerArmGeoCache.set(key, geo);
  return geo;
}

/**
 * Baut einen detaillierten 3D-Charakter mit geteilten Geometrien & Materialien:
 * - nahtlose Gelenkkugeln an Hüften, Knien & Ellbogen (KEINE Knie-Lücken!)
 * - hoch sitzendes schwarzes ue-Cap mit weißem ue-Logo (Augen 100 % frei!)
 * - authentisches ue-clothing-Streetwear-Merch (Einzelmaterial-Torso = 3× weniger Draw Calls!)
 */
export function buildStylizedCharacter({
  merchDrop = null,
  uniformRole = null,
  shirtColor = '#18181b',
  pantsColor = null,
  skinColor = '#f1c27d',
  shoeColor = '#f8fafc',
  hairColor = '#1e293b',
  wearUECap = true,
  isAstronaut = false,
  isPolice = false,
  hasBag = false,
  allowDynamicBag = false,
  bagColor = '#d4a843',
  carryCash = false,
}) {
  const geos = getSharedGeos();
  const mats = getSharedMats();

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const uniformSpec = uniformRole ? UNIFORM_SPECS[uniformRole] || null : null;
  const activeDrop = isPolice || isAstronaut || uniformSpec ? null : merchDrop;
  const sleeveColor = uniformSpec ? uniformSpec.shirt : activeDrop ? activeDrop.base : shirtColor;
  const finalPantsColor = uniformSpec ? uniformSpec.pants : pantsColor || activeDrop?.pants || '#1c1917';
  const finalShoeColor = uniformSpec ? uniformSpec.shoe : shoeColor;

  const torsoMat = uniformSpec
    ? getUniformTorsoMaterial(uniformRole)
    : activeDrop
      ? getMerchTorsoMaterial(activeDrop)
      : getSharedStandardMat(sleeveColor, 0.48);

  const sleeveMat = getSharedStandardMat(sleeveColor, 0.52);
  const pantsMat = getSharedStandardMat(finalPantsColor, 0.65);

  // Statische Rumpfteile (Becken, Schultern, Kragen, Kapuze, Hals, Patch-Rahmen, EVA-Pack) als 1 Vertex-Color-Mesh
  const bodyStatic = new THREE.Mesh(
    getBodyStaticGeo(geos, {
      pantsColor: finalPantsColor,
      sleeveColor,
      skinColor,
      isHoodie: Boolean(activeDrop?.isHoodie),
      isAstronaut,
    }),
    mats.vertexColor,
  );
  bodyGroup.add(bodyStatic);

  // Oberkörper: Einzelmaterial für Merch-/Uniform-Textur & Shadow-Casting
  const torso = new THREE.Mesh(geos.torso, torsoMat);
  torso.position.y = 1.13;
  bodyGroup.add(torso);

  if (isAstronaut) {
    const patch = new THREE.Mesh(geos.patch, mats.astronautPatch);
    patch.position.set(0, 1.24, 0.134);
    bodyGroup.add(patch);
  }

  if (isPolice) {
    const hiVis = new THREE.Mesh(geos.hiVis, mats.hiVis);
    hiVis.position.y = 1.14;
    bodyGroup.add(hiVis);
  }

  const headPivot = new THREE.Group();
  headPivot.position.y = 1.635;
  bodyGroup.add(headPivot);

  if (isAstronaut) {
    const helmet = new THREE.Mesh(geos.helmet, mats.helmet);
    const visor = new THREE.Mesh(geos.visor, mats.visor);
    visor.rotation.y = Math.PI / 2;
    visor.position.z = 0.04;
    headPivot.add(helmet, visor);
  } else {
    const headMesh = new THREE.Mesh(
      getHeadMergedGeo(geos, {
        skinColor,
        hairColor,
        isPolice,
        wearUECap,
        visorCapColor: uniformSpec?.visorCap || null,
        sunglasses: Boolean(uniformSpec?.sunglasses),
        headset: Boolean(uniformSpec?.headset),
        strawHat: Boolean(uniformSpec?.strawHat),
      }),
      mats.vertexColor,
    );
    headPivot.add(headMesh);

    if (!isPolice && wearUECap && !uniformSpec?.visorCap && !uniformSpec?.strawHat) {
      const capLogo = new THREE.Mesh(geos.capLogo, mats.capLogo);
      capLogo.position.set(0, 0.142, 0.162);
      capLogo.rotation.x = -0.22;
      headPivot.add(capLogo);
    }
  }

  const lowerLegGeo = getLowerLegGeo(geos, { pantsColor: finalPantsColor, shoeColor: finalShoeColor });

  function buildLeg(sideX) {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(sideX, 0.76, 0);

    const upperLeg = new THREE.Mesh(geos.upperLeg, pantsMat);
    hipPivot.add(upperLeg);

    const kneePivot = new THREE.Group();
    kneePivot.position.y = -0.365;
    hipPivot.add(kneePivot);

    const lowerLeg = new THREE.Mesh(lowerLegGeo, mats.vertexColor);
    kneePivot.add(lowerLeg);

    bodyGroup.add(hipPivot);
    return { hipPivot, kneePivot };
  }

  const leftLeg = buildLeg(-0.1);
  const rightLeg = buildLeg(0.1);

  const isLongSleeve = Boolean(activeDrop?.isHoodie || isAstronaut || isPolice || uniformSpec?.longSleeve);
  const forearmColor = isLongSleeve ? sleeveColor : skinColor;
  const lowerArmGeo = getLowerArmGeo(geos, { forearmColor, skinColor });

  let bagGroup = null;
  let bagBodyMat = null;

  function buildArm(sideX, attachBag = false) {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(sideX, 1.34, 0);

    const upperArm = new THREE.Mesh(geos.upperArm, sleeveMat);
    upperArm.position.y = -0.14;
    shoulderPivot.add(upperArm);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.y = -0.275;
    shoulderPivot.add(elbowPivot);

    const lowerArm = new THREE.Mesh(lowerArmGeo, mats.vertexColor);
    elbowPivot.add(lowerArm);

    if (attachBag) {
      bagGroup = new THREE.Group();
      bagGroup.position.set(0.04, -0.31, 0.03);
      bagBodyMat = new THREE.MeshStandardMaterial({ color: bagColor, roughness: 0.4 });
      const bagBody = new THREE.Mesh(geos.bagBody, bagBodyMat);
      bagBody.position.y = -0.22;
      const bagTrim = new THREE.Mesh(geos.bagTrim, mats.bagWhite);
      bagGroup.add(bagBody, bagTrim);
      bagGroup.visible = Boolean(hasBag);
      elbowPivot.add(bagGroup);
    }

    bodyGroup.add(shoulderPivot);
    return { shoulderPivot, elbowPivot };
  }

  const leftArm = buildArm(-0.245, false);
  const rightArm = buildArm(0.245, hasBag || allowDynamicBag);

  let cashStack = null;
  if (carryCash) {
    // 8 gepackte Geldbündel (2 nebeneinander × 4 Lagen) statt einem gestretchten Block!
    const BOT_MAX_BUNDLES = 8;
    cashStack = new THREE.InstancedMesh(
      geos.cashBundle,
      getSharedCashBundleMaterials(0),
      BOT_MAX_BUNDLES,
    );
    const bd = new THREE.Object3D();
    let idx = 0;
    for (let layer = 0; layer < 4; layer++) {
      for (const bx of [-0.14, 0.14]) {
        bd.position.set(bx, -0.06 + layer * 0.059, 0);
        bd.rotation.set(0, (layer % 2 ? 0.05 : -0.04) * (bx < 0 ? 1 : -1), 0);
        bd.updateMatrix();
        cashStack.setMatrixAt(idx++, bd.matrix);
      }
    }
    cashStack.instanceMatrix.needsUpdate = true;
    cashStack.frustumCulled = false;
    cashStack.count = 0;
    cashStack.position.set(0, 1.02, 0.3);
    cashStack.visible = false;
    bodyGroup.add(cashStack);

    leftArm.shoulderPivot.rotation.x = -0.55;
    rightArm.shoulderPivot.rotation.x = -0.55;
    leftArm.elbowPivot.rotation.x = -0.75;
    rightArm.elbowPivot.rotation.x = -0.75;
  }

  // Alle Charaktere haben eigene InstancedMesh-Kontaktschatten unter den Füßen; Torso-Schatten spart 30+ Shadow-Caster
  torso.castShadow = false;
  torso.receiveShadow = true;

  root.userData = {
    bodyGroup,
    headPivot,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    cashStack,
    bagGroup,
    bagBodyMat,
    setBag(visible, colorHex = null) {
      if (!bagGroup) return;
      bagGroup.visible = Boolean(visible);
      if (colorHex && bagBodyMat) {
        bagBodyMat.color.set(colorHex);
      }
    },
  };
  return root;
}

/**
 * Gibt pro-Instanz-Materialien (Tüte / Bot-Cash) sauber frei ohne geteilte Ressourcen zu zerstören.
 */
export function disposeCharacterInstance(root) {
  if (!root?.userData) return;
  if (root.userData.bagBodyMat) {
    root.userData.bagBodyMat.dispose();
    root.userData.bagBodyMat = null;
  }
  if (root.userData.cashStack) {
    root.userData.cashStack.dispose?.();
    root.userData.cashStack = null;
  }
}

/**
 * Natürliche Lauf-Animation ohne Per-Frame-Objekt-Allokation.
 */
export function animateCharacterWalk(root, phase, holdingCashOrOpts = false, intensityArg = 1) {
  let holdingCash = false;
  let intensity = intensityArg;
  if (typeof holdingCashOrOpts === 'object' && holdingCashOrOpts !== null) {
    holdingCash = Boolean(holdingCashOrOpts.holdingCash);
    intensity = holdingCashOrOpts.intensity ?? 1;
  } else {
    holdingCash = Boolean(holdingCashOrOpts);
  }

  const { bodyGroup, leftLeg, rightLeg, leftArm, rightArm } = root.userData;
  const s = Math.sin(phase);
  const c = Math.cos(phase);

  leftLeg.hipPivot.rotation.x = -s * 0.56 * intensity;
  rightLeg.hipPivot.rotation.x = s * 0.56 * intensity;

  leftLeg.kneePivot.rotation.x = Math.max(0, c) * 0.68 * intensity;
  rightLeg.kneePivot.rotation.x = Math.max(0, -c) * 0.68 * intensity;

  bodyGroup.position.y = Math.abs(s) * 0.03 * intensity;

  if (holdingCash) {
    leftArm.shoulderPivot.rotation.x = -0.52 + s * 0.08 * intensity;
    rightArm.shoulderPivot.rotation.x = -0.52 - s * 0.08 * intensity;
    leftArm.elbowPivot.rotation.x = -0.78;
    rightArm.elbowPivot.rotation.x = -0.78;
  } else {
    leftArm.shoulderPivot.rotation.x = s * 0.44 * intensity;
    rightArm.shoulderPivot.rotation.x = -s * 0.44 * intensity;
    leftArm.elbowPivot.rotation.x = -0.18 - Math.max(0, -s) * 0.28 * intensity;
    rightArm.elbowPivot.rotation.x = -0.18 - Math.max(0, s) * 0.28 * intensity;
  }
}

export function relaxCharacterLimbs(root, holdingCashOrOpts = false, dt = 1 / 60) {
  const holdingCash =
    typeof holdingCashOrOpts === 'object' && holdingCashOrOpts !== null
      ? Boolean(holdingCashOrOpts.holdingCash)
      : Boolean(holdingCashOrOpts);

  const { bodyGroup, leftLeg, rightLeg, leftArm, rightArm } = root.userData;
  const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.1) : 1 / 60;
  const damp = Math.pow(0.82, safeDt * 60);

  leftLeg.hipPivot.rotation.x *= damp;
  rightLeg.hipPivot.rotation.x *= damp;
  leftLeg.kneePivot.rotation.x *= damp;
  rightLeg.kneePivot.rotation.x *= damp;
  bodyGroup.position.y *= damp;

  if (holdingCash) {
    leftArm.shoulderPivot.rotation.x = -0.52;
    rightArm.shoulderPivot.rotation.x = -0.52;
    leftArm.elbowPivot.rotation.x = -0.78;
    rightArm.elbowPivot.rotation.x = -0.78;
  } else {
    leftArm.shoulderPivot.rotation.x *= damp;
    rightArm.shoulderPivot.rotation.x *= damp;
    leftArm.elbowPivot.rotation.x = -0.12;
    rightArm.elbowPivot.rotation.x = -0.12;
  }
}
