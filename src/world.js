import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createCashBundleBoxGeometry, getSharedCashBundleMaterials } from './cashVisuals.js';
import { MALL_RELICS, SHOPS, formatAmountNumber, getBillStyle } from './economy.js';
import {
  createArchitecturalWallPBR,
  createAtriumDustMotes,
  createLuxuryMarblePBR,
  createSkyDome,
  createSunbeamShafts,
} from './graphicsAssets.js';
import { batchStaticSubtree, freezeStaticTransforms, mergeColoredParts } from './meshBatcher.js';
import { drawTintedUELogo, onUELogoReady } from './ueLogo.js';

export const TRUCK_CRASH_IMPACT_T = 0.5;

export const WORLD_CONFIG = {
  floor2Y: 5.5,
  ceilingY: 13.8,
  // Echte 3D-Rolltreppen-Stufenstrecke (-3.4..-20.6) + flache Sicherheits-Kammplatten an beiden Enden!
  rampStartZ: -3.4,
  rampEndZ: -20.6,
  rampBottomSafetyZ: -1.6,
  rampTopSafetyZ: -22.4,
  leftRampX: { min: -5.6, max: -2.6 },
  rightRampX: { min: 2.6, max: 5.6 },
  // Deutlich breitere Mall (±13.0 Innenbreite -> großzügige Laufwege in EG & OG!)
  bounds: { minX: -12.35, maxX: 12.35, minZ: -52.8, maxZ: 10.2 },
  atriumVoid: { minX: -5.4, maxX: 5.4, minZ: -44.0, maxZ: -25.0 },
  // Präzise gedrehte Hitbox (OBB), exakt passend zu Position (-6.5, 6.2), Rotation (-0.75 rad) & Karosserie-Maßen des Transporters
  truckObstacle: {
    centerX: -6.5,
    centerZ: 6.2,
    rotY: -0.75,
    minX: -1.65,
    maxX: 1.65,
    minZ: -2.55,
    maxZ: 6.05,
  },
  // Weit aufgerissene Hecktüren des Transporters (lokal z = -2.18..-3.5)
  truckDoorObstacles: [
    { centerX: -6.5, centerZ: 6.2, rotY: -0.75, minX: -1.62, maxX: -1.28, minZ: -3.5, maxZ: -2.18 },
    { centerX: -6.5, centerZ: 6.2, rotY: -0.75, minX: 1.28, maxX: 1.62, minZ: -3.5, maxZ: -2.18 },
  ],
  fountainObstacle: { minX: -2.3, maxX: 2.3, minZ: -36.8, maxZ: -32.2 },
  fountainCircle: { x: 0, z: -34.5, radius: 2.35 },
  elevatorObstacle: { minX: -1.08, maxX: 1.08, minZ: -20.85, maxZ: -18.45 },
  beltUnloadZone: { x: 0, y: 0, z: -4.2, radius: 2.15 },
  funnelObstacle: { minX: -0.7, maxX: 0.7, minZ: -4.78, maxZ: -3.62 },
  shopAutomationObstacles: {
    kiosk: {
      floor: 1,
      bufferBox: { minX: 11.19, maxX: 12.05, minZ: -8.43, maxZ: -7.57 },
      machineBox: { minX: 12.06, maxX: 12.69, minZ: -8.38, maxZ: -7.62 },
    },
    sneaker: {
      floor: 1,
      bufferBox: { minX: -12.05, maxX: -11.19, minZ: -18.43, maxZ: -17.57 },
      machineBox: { minX: -12.69, maxX: -12.06, minZ: -18.38, maxZ: -17.62 },
    },
    electronics: {
      floor: 1,
      bufferBox: { minX: 11.19, maxX: 12.05, minZ: -30.43, maxZ: -29.57 },
      machineBox: { minX: 12.06, maxX: 12.69, minZ: -30.38, maxZ: -29.62 },
    },
    gucci: {
      floor: 1,
      bufferBox: { minX: -12.05, maxX: -11.19, minZ: -42.43, maxZ: -41.57 },
      machineBox: { minX: -12.69, maxX: -12.06, minZ: -42.38, maxZ: -41.62 },
    },
    supercar: {
      floor: 2,
      bufferBox: { minX: 11.19, maxX: 12.05, minZ: -32.43, maxZ: -31.57 },
      machineBox: { minX: 12.06, maxX: 12.69, minZ: -32.38, maxZ: -31.62 },
    },
    island: {
      floor: 2,
      bufferBox: { minX: -12.05, maxX: -11.19, minZ: -38.43, maxZ: -37.57 },
      machineBox: { minX: -12.69, maxX: -12.06, minZ: -38.38, maxZ: -37.62 },
    },
    space: {
      floor: 2,
      bufferBox: { minX: -0.43, maxX: 0.43, minZ: -52.25, maxZ: -51.39 },
      machineBox: { minX: -0.38, maxX: 0.38, minZ: -52.89, maxZ: -52.26 },
    },
  },
  // 12 Wand-Säulen (EG & 1. OG) gegen Clipping in Säulen & LED-Leisten
  wallPillarCircles: [
    { x: -13.0, z: 8, radius: 0.54 },
    { x: -13.0, z: -2, radius: 0.54 },
    { x: -13.0, z: -12.5, radius: 0.54 },
    { x: -13.0, z: -24, radius: 0.54 },
    { x: -13.0, z: -32.7, radius: 0.54 },
    { x: -13.0, z: -48.5, radius: 0.54 },
    { x: 13.0, z: 8, radius: 0.54 },
    { x: 13.0, z: -2, radius: 0.54 },
    { x: 13.0, z: -14, radius: 0.54 },
    { x: 13.0, z: -24, radius: 0.54 },
    { x: 13.0, z: -38.5, radius: 0.54 },
    { x: 13.0, z: -48.5, radius: 0.54 },
  ],
  elevatorUnloadZone: { x: 0, y: 0, z: -16.4, radius: 2.35 },
  // Sauber getrennte Zonen (Terminal-Display zeigt Richtung Rolltreppen/Mittelgang, > 3,2 m Abstand zum Van!)
  terminalObstacle: { minX: 6.45, maxX: 7.95, minZ: 4.35, maxZ: 5.85 },
  terminalCircle: { x: 7.2, z: 5.1, radius: 0.78 },
  terminalZone: { x: 6.1, y: 0, z: 3.9, radius: 2.35 },
  groundCircles: [
    { x: -11.6, z: -50.2, radius: 0.68 },
    { x: 11.6, z: -50.2, radius: 0.68 },
    { x: -11.6, z: -24.5, radius: 0.68 },
    { x: 11.6, z: -14.2, radius: 0.68 },
    // Umgekippter Deko-Kübel am rechten Rand des Crash-Durchbruchs
    { x: -3.45, z: 9.95, radius: 0.52 },
  ],
  groundObstacles: [
    // 2 EG-Bänke
    { minX: -8.8, maxX: -6.4, minZ: -49.88, maxZ: -49.12 },
    { minX: 6.4, maxX: 8.8, minZ: -49.88, maxZ: -49.12 },
    // EG-Kiosk-Spezikiste
    { minX: 11.15, maxX: 12.05, minZ: -4.45, maxZ: -3.75 },
    // Geheimkammer: Slotmachine & Vertragspult
    { minX: -17.5, maxX: -16.35, minZ: -29.8, maxZ: -28.2 },
    { minX: -17.3, maxX: -16.4, minZ: -31.65, maxZ: -30.55 },
    // Geheimkammer: feste Westwand-Flanken links & rechts vom Poster-Durchgang (-31.5..-28.5)
    { minX: -13.38, maxX: -12.9, minZ: -32.75, maxZ: -31.5 },
    { minX: -13.38, maxX: -12.9, minZ: -28.5, maxZ: -27.25 },
    // Thomas’ Pausenraum: Front-Glaswände (dichten seitliches Durchlaufen ab, Tür -20.25..-17.75 bleibt frei!)
    { minX: 12.9, maxX: 13.38, minZ: -22.5, maxZ: -20.25 },
    { minX: 12.9, maxX: 13.38, minZ: -17.75, maxZ: -15.5 },
    // Thomas’ Pausenraum: Couch, Couchtisch, Süd-Zeile (Kühlschrank, Kiste, Kaffeebar)
    { minX: 16.52, maxX: 17.85, minZ: -21.0, maxZ: -18.2 },
    { minX: 15.05, maxX: 15.85, minZ: -20.32, maxZ: -18.88 },
    { minX: 13.85, maxX: 17.85, minZ: -17.05, maxZ: -15.6 },
  ],
  upperObstacles: [
    // 2 OG-Bänke
    { minX: -9.4, maxX: -7.0, minZ: -47.18, maxZ: -46.42 },
    { minX: 7.0, maxX: 9.4, minZ: -47.18, maxZ: -46.42 },
    // OG-Spezi-Automat & Kiste
    { minX: -12.35, maxX: -11.3, minZ: -50.2, maxZ: -49.0 },
    { minX: -12.25, maxX: -11.35, minZ: -48.45, maxZ: -47.75 },
    // 1. OG Front-Glasgeländer entlang Z = -20.6 (lässt Rolltreppen & Aufzug frei!)
    { minX: -13.0, maxX: -5.6, minZ: -20.66, maxZ: -20.54 },
    { minX: -2.6, maxX: -1.05, minZ: -20.66, maxZ: -20.54 },
    { minX: 1.05, maxX: 2.6, minZ: -20.66, maxZ: -20.54 },
    { minX: 5.6, maxX: 13.0, minZ: -20.66, maxZ: -20.54 },
  ],
  // Spawn-Position am Südeingang: Van (links), 3D-Terminal (rechts), Kiosk & Rolltreppen sind ab Sekunde 0 gleichzeitig im Sichtfeld!
  spawn: { x: 1.4, y: 0, z: 9.2, yaw: 0.0, pitch: -0.05 },
  pickupZone: {
    x: -2.5,
    y: 0,
    z: 2.9,
    radius: 3.05,
    particleOrigin: new THREE.Vector3(-4.5, 1.3, 4.1),
  },
  // Versteckte Geheimkammer hinter dem durchlaufbaren „Huebenthaler“-Poster (links im EG)
  secretPassage: {
    wallX: -12.35,
    chamberMinX: -17.65,
    minZ: -31.05,
    maxZ: -28.95,
    roomMinZ: -32.05,
    roomMaxZ: -27.95,
  },
  // Verglaster „Thomas’ Pausenraum“ an der Ostwand im EG zwischen Kiosk & Elektronik
  thomasBreakRoom: {
    wallX: 12.35,
    roomMinX: 13.35,
    roomMaxX: 17.2,
    roomMinZ: -21.8,
    roomMaxZ: -16.2,
    doorMinZ: -19.8,
    doorMaxZ: -18.2,
    doorApproach: { x: 10.6, z: -19.0 },
    seatPos: { x: 15.65, z: -19.6 },
  },
  slotZone: { x: -15.3, y: 0, z: -29.0, radius: 1.45 },
  secretDealZone: { x: -15.3, y: 0, z: -31.1, radius: 1.45 },
};

export const SHOP_LAYOUTS = {
  kiosk: {
    side: 'right',
    floor: 1,
    y: 0,
    x: 13.0,
    z: -8.0,
    zoneX: 11.15,
    zoneZ: -5.95,
    zoneRadius: 1.45,
    bufferZoneX: 10.75,
    bufferZoneZ: -8.55,
    bufferZoneRadius: 1.15,
    counterTarget: new THREE.Vector3(14.0, 1.6, -8.0),
  },
  sneaker: {
    side: 'left',
    floor: 1,
    y: 0,
    x: -13.0,
    z: -18.0,
    zoneX: -11.15,
    zoneZ: -15.95,
    zoneRadius: 1.45,
    bufferZoneX: -10.75,
    bufferZoneZ: -18.55,
    bufferZoneRadius: 1.15,
    counterTarget: new THREE.Vector3(-14.0, 1.6, -18.0),
  },
  electronics: {
    side: 'right',
    floor: 1,
    y: 0,
    x: 13.0,
    z: -30.0,
    zoneX: 11.15,
    zoneZ: -27.95,
    zoneRadius: 1.45,
    bufferZoneX: 10.75,
    bufferZoneZ: -30.55,
    bufferZoneRadius: 1.15,
    counterTarget: new THREE.Vector3(14.0, 1.6, -30.0),
  },
  gucci: {
    side: 'left',
    floor: 1,
    y: 0,
    x: -13.0,
    z: -42.0,
    zoneX: -11.15,
    zoneZ: -39.95,
    zoneRadius: 1.45,
    bufferZoneX: -10.75,
    bufferZoneZ: -42.55,
    bufferZoneRadius: 1.15,
    counterTarget: new THREE.Vector3(-14.0, 1.6, -42.0),
  },
  supercar: {
    side: 'right',
    floor: 2,
    y: WORLD_CONFIG.floor2Y,
    x: 13.0,
    z: -32.0,
    zoneX: 11.15,
    zoneZ: -29.95,
    zoneRadius: 1.5,
    bufferZoneX: 10.75,
    bufferZoneZ: -32.55,
    bufferZoneRadius: 1.15,
    counterTarget: new THREE.Vector3(14.0, WORLD_CONFIG.floor2Y + 1.8, -32.0),
  },
  island: {
    side: 'left',
    floor: 2,
    y: WORLD_CONFIG.floor2Y,
    x: -13.0,
    z: -38.0,
    zoneX: -11.15,
    zoneZ: -35.95,
    zoneRadius: 1.5,
    bufferZoneX: -10.75,
    bufferZoneZ: -38.55,
    bufferZoneRadius: 1.15,
    counterTarget: new THREE.Vector3(-14.0, WORLD_CONFIG.floor2Y + 1.8, -38.0),
  },
  space: {
    side: 'back',
    floor: 2,
    y: WORLD_CONFIG.floor2Y,
    x: 0,
    z: -53.5,
    zoneX: 2.15,
    zoneZ: -51.4,
    zoneRadius: 1.65,
    bufferZoneX: -0.65,
    bufferZoneZ: -50.85,
    bufferZoneRadius: 1.25,
    counterTarget: new THREE.Vector3(0, WORLD_CONFIG.floor2Y + 2.4, -55.5),
  },
};

export function getRampY(z) {
  const t = THREE.MathUtils.clamp(
    (WORLD_CONFIG.rampStartZ - z) / (WORLD_CONFIG.rampStartZ - WORLD_CONFIG.rampEndZ),
    0,
    1,
  );
  return t * WORLD_CONFIG.floor2Y;
}

function enableShadows(obj, cast = true, receive = true) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

function drawCenteredTextWithUE(
  ctx,
  prefix,
  suffix,
  cx,
  cy,
  font,
  color,
  logoW = 46,
  logoH = 28,
) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  const gap = 8;
  const wPre = prefix ? ctx.measureText(prefix).width : 0;
  const wSuf = suffix ? ctx.measureText(suffix).width : 0;
  const totalW = wPre + gap + logoW + (suffix ? gap + wSuf : 0);
  let x = cx - totalW / 2;

  ctx.textAlign = 'left';
  if (prefix) {
    ctx.fillText(prefix, x, cy);
    x += wPre + gap;
  }
  const drawn = drawTintedUELogo(ctx, x + logoW / 2, cy, logoW, logoH, color, 0.98);
  if (!drawn) {
    ctx.fillText('HT', x, cy);
  }
  x += logoW + gap;
  if (suffix) {
    ctx.fillText(suffix, x, cy);
  }
}

function makeEscalatorTreadTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#272c35';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#3f4756';
  for (let x = 8; x < 256; x += 12) {
    ctx.fillRect(x, 0, 5, 128);
  }
  ctx.fillStyle = '#d4a843';
  ctx.fillRect(0, 0, 256, 8);
  ctx.fillRect(0, 120, 256, 8);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeCombPlateTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 0, 256, 128);
  // Subtle ribbed stainless steel safety deck + thin yellow-black safety edge strip
  ctx.fillStyle = '#cbd5e1';
  for (let x = 6; x < 256; x += 14) {
    ctx.fillRect(x, 18, 6, 92);
  }
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 256, 12);
  ctx.fillStyle = '#18181b';
  for (let x = 0; x < 256; x += 32) {
    ctx.fillRect(x, 0, 16, 12);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeTruckDecalTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  function render() {
    ctx.fillStyle = '#18362a';
    ctx.fillRect(0, 0, 512, 192);
    ctx.fillStyle = '#d4a843';
    ctx.fillRect(0, 144, 512, 20);
    ctx.fillStyle = '#f8f5ec';
    ctx.font = '900 42px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BANK-EXPRESS', 256, 62);
    drawCenteredTextWithUE(
      ctx,
      '50.000.000.000',
      '',
      256,
      112,
      '800 32px system-ui, -apple-system, sans-serif',
      '#86efac',
      50,
      28,
    );
    tex.needsUpdate = true;
  }

  render();
  onUELogoReady(render);
  return tex;
}

function makeUECoinTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  function render() {
    const grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 256);
    grad.addColorStop(0, '#fef08a');
    grad.addColorStop(0.65, '#facc15');
    grad.addColorStop(1, '#ca8a04');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Embossed outer coin rings
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(256, 256, 222, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(256, 256, 198, 0, Math.PI * 2);
    ctx.stroke();

    // Real handwritten UE logo embossed on the golden coin (subtle highlight + deep bronze)
    drawTintedUELogo(ctx, 259, 259, 310, 200, '#fef08a', 0.65);
    drawTintedUELogo(ctx, 256, 256, 310, 200, '#451a03', 0.96);

    tex.needsUpdate = true;
  }

  render();
  onUELogoReady(render);
  return tex;
}

/**
 * Zeichnet das ikonische 5-Farben-Sunset-Wellenmuster (Gelb -> Orange -> Rot -> Pink -> Lila)
 * auf tiefem Dunkelblau/Dunkelbraun – unverkennbar für alle Spezi-Dosen, Kästen & Automaten!
 */
function drawSpeziSunsetWaves(ctx, x, y, w, h) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  ctx.fillStyle = '#1c1330';
  ctx.fillRect(x, y, w, h);

  const bands = ['#fde047', '#f97316', '#e11d48', '#db2777', '#6d28d9'];
  const bandH = (h * 0.68) / bands.length;
  const startY = y + h * 0.16;

  bands.forEach((col, i) => {
    const by = startY + i * bandH;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x, by + bandH * 1.4);
    for (let sx = 0; sx <= w; sx += 16) {
      const wave = Math.sin((sx / w) * Math.PI * 2.2 - i * 0.25) * (bandH * 0.42);
      ctx.lineTo(x + sx, by + wave);
    }
    ctx.lineTo(x + w, by + bandH * 1.65);
    for (let sx = w; sx >= 0; sx -= 16) {
      const wave = Math.sin((sx / w) * Math.PI * 2.2 - i * 0.25) * (bandH * 0.42);
      ctx.lineTo(x + sx, by + bandH * 1.15 + wave);
    }
    ctx.closePath();
    ctx.fill();
  });

  ctx.restore();
}

function makeHuebenthalerPosterTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  function render() {
    // Banknoten-Creme + klassischer Gold-/Tannengrün-Rahmen (versteckte Durchgangstür!)
    ctx.fillStyle = '#f5efe0';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#14422f';
    ctx.lineWidth = 14;
    ctx.strokeRect(14, 14, 484, 484);
    ctx.strokeStyle = '#b8892e';
    ctx.lineWidth = 4;
    ctx.strokeRect(30, 30, 452, 452);

    ctx.fillStyle = '#14422f';
    ctx.fillRect(52, 52, 408, 84);
    ctx.fillStyle = '#f8f5ec';
    ctx.font = '900 40px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('HUEBENTHALER', 256, 95);

    ctx.fillStyle = '#181816';
    ctx.font = '800 30px system-ui, -apple-system, sans-serif';
    ctx.fillText('WERDEN HIER AKZEPTIERT!', 256, 186);

    drawTintedUELogo(ctx, 256, 286, 210, 120, '#14422f', 0.94);

    ctx.fillStyle = '#8a621c';
    ctx.font = '700 22px Georgia, serif';
    ctx.fillText('OFFIZIELLES ZAHLUNGSMITTEL', 256, 392);
    ctx.fillStyle = '#57534e';
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText('50 MILLIARDEN • KEIN ZURÜCK', 256, 434);

    tex.needsUpdate = true;
  }

  render();
  onUELogoReady(render);
  return tex;
}

function makeSpeziCrateSideTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  drawSpeziSunsetWaves(ctx, 0, 0, 256, 128);
  ctx.fillStyle = '#1c1330';
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(128, 64, 72, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SPEZI', 128, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSpeziCrate() {
  const group = new THREE.Group();
  const crateBaseMat = new THREE.MeshStandardMaterial({ color: '#1c1330', roughness: 0.45 });
  const sideTex = makeSpeziCrateSideTexture();
  const crateSideMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.4 });
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.42, 0.54),
    [crateSideMat, crateSideMat, crateBaseMat, crateBaseMat, crateSideMat, crateSideMat],
  );
  box.position.y = 0.21;
  group.add(box);

  // Braun-Glas-Flaschenhälse mit gezackten Sunset-Kronkorken
  const bottleMat = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.2, metalness: 0.1 });
  const capMat = new THREE.MeshStandardMaterial({ color: '#f97316', metalness: 0.72, roughness: 0.22 });
  const neckGeo = new THREE.CylinderGeometry(0.035, 0.045, 0.16, 10);
  const capGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.032, 12);
  for (let ix = -2; ix <= 2; ix++) {
    for (let iz = -1; iz <= 1; iz++) {
      const neck = new THREE.Mesh(neckGeo, bottleMat);
      neck.position.set(ix * 0.13, 0.48, iz * 0.14);
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.set(ix * 0.13, 0.57, iz * 0.14);
      group.add(neck, cap);
    }
  }

  box.castShadow = true;
  box.receiveShadow = true;
  return group;
}

function makeSpeziCanTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Unverkennbare Retro-Sunset-Wellen (Gelb -> Orange -> Rot -> Pink -> Lila auf Dunkelblau)
  drawSpeziSunsetWaves(ctx, 0, 0, 256, 256);

  // Retro-Oval-Emblem mit Goldrand & klarer Schrift
  ctx.fillStyle = '#1c1330';
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(128, 128, 92, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fef08a';
  ctx.font = '900 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SPEZI', 128, 118);

  ctx.fillStyle = '#fb923c';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText('GÖTTERTRUNK', 128, 152);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSpeziMachineFrontTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1c1330';
  ctx.fillRect(0, 0, 256, 512);

  // Großes unverkennbares Sunset-Wellen-Banner im oberen Drittel!
  drawSpeziSunsetWaves(ctx, 10, 12, 236, 122);

  ctx.fillStyle = '#1c1330';
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(128, 73, 86, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fef08a';
  ctx.font = '900 40px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SPEZI', 128, 66);
  ctx.fillStyle = '#fb923c';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText('DAS ORIGINAL-GEFÜHL', 128, 92);

  // Gekühlte Glasvitrine mit Reihen von Sunset-Spezi-Dosen
  ctx.fillStyle = '#120c20';
  ctx.fillRect(20, 146, 216, 224);
  ctx.strokeStyle = '#f97316';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 146, 216, 224);

  for (let row = 0; row < 3; row++) {
    const ry = 160 + row * 70;
    ctx.fillStyle = '#334155';
    ctx.fillRect(24, ry + 52, 208, 6);
    for (let col = 0; col < 4; col++) {
      const rx = 34 + col * 49;
      drawSpeziSunsetWaves(ctx, rx, ry + 4, 32, 46);
      ctx.fillStyle = '#1c1330';
      ctx.fillRect(rx + 2, ry + 20, 28, 12);
    }
  }

  // Augenzwinkernder Hinweis
  ctx.fillStyle = '#fde047';
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillText('EISKALTER GÖTTERTRUNK', 128, 400);
  ctx.fillStyle = '#fda4af';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText('0 % MEZZO MIX!', 128, 424);

  // Ausgabefach
  ctx.fillStyle = '#090710';
  ctx.fillRect(36, 444, 184, 46);
  ctx.strokeStyle = '#f97316';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 444, 184, 46);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSpeziVendingMachine() {
  const machine = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: '#1c1330',
    roughness: 0.28,
    metalness: 0.48,
  });
  const frontTex = makeSpeziMachineFrontTexture();
  const frontMat = new THREE.MeshStandardMaterial({
    map: frontTex,
    emissive: '#ffffff',
    emissiveMap: frontTex,
    emissiveIntensity: 0.38,
    roughness: 0.2,
  });

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 2.35, 0.92),
    [bodyMat, bodyMat, bodyMat, bodyMat, frontMat, bodyMat],
  );
  body.position.y = 1.175;
  machine.add(body);

  const topStrip = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 0.1, 0.96),
    new THREE.MeshStandardMaterial({
      color: '#f97316',
      emissive: '#f97316',
      emissiveIntensity: 1.25,
    }),
  );
  topStrip.position.y = 2.38;
  machine.add(topStrip);

  enableShadows(machine, true, true);
  return machine;
}

function makeShopShutterTexture(shop) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Transparent background so upper security grille lets dimmed interior glow through
  ctx.clearRect(0, 0, 512, 512);

  // Solid brushed metallic lower slats (lower 62%)
  for (let y = 0; y < 512; y += 24) {
    const isGrilleZone = y >= 48 && y < 216;
    if (isGrilleZone) {
      // Security Rollgitter: slender bars with see-through openings
      ctx.fillStyle = 'rgba(30, 41, 59, 0.92)';
      ctx.fillRect(0, y, 512, 8);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.fillRect(0, y + 1, 512, 2);
      for (let x = 24; x < 512; x += 64) {
        ctx.fillStyle = 'rgba(51, 65, 85, 0.92)';
        ctx.fillRect(x, y, 6, 24);
      }
    } else {
      const grad = ctx.createLinearGradient(0, y, 0, y + 24);
      grad.addColorStop(0, '#475569');
      grad.addColorStop(0.25, '#334155');
      grad.addColorStop(0.85, '#1e293b');
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, y, 512, 24);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(0, y + 2, 512, 2);
    }
  }

  // Subtle shop-accent stripe & brass seam near lower third
  ctx.fillStyle = shop.color;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(0, 344, 512, 10);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#d4a843';
  ctx.fillRect(0, 354, 512, 4);

  // Side vertical guide rail shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
  ctx.fillRect(0, 0, 14, 512);
  ctx.fillRect(498, 0, 14, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeElectronicsScreenTexture(variant = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 512, 320);
  if (variant === 0) {
    grad.addColorStop(0, '#0c4a6e');
    grad.addColorStop(0.5, '#0284c7');
    grad.addColorStop(1, '#0f172a');
  } else if (variant === 1) {
    grad.addColorStop(0, '#312e81');
    grad.addColorStop(0.5, '#7c3aed');
    grad.addColorStop(1, '#090d16');
  } else {
    grad.addColorStop(0, '#064e3b');
    grad.addColorStop(0.5, '#0891b2');
    grad.addColorStop(1, '#0f172a');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 320);

  // Subtle decorative glow rings & waves
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(256, 160, 55 + i * 38, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.fillRect(48, 224, 416, 56);
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.fillText(variant === 0 ? '8K OLED' : variant === 1 ? '240 Hz PRO' : 'RAYTRACE', 256, 138);
  ctx.fillStyle = variant === 0 ? '#7dd3fc' : variant === 1 ? '#e879f9' : '#6ee7b7';
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText(variant === 0 ? 'ULTRA HDR SHOWCASE' : variant === 1 ? 'GAMING DISPLAY SERIES' : 'NEURAL GRAPHICS ENGINE', 256, 252);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSupercarSpecTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 320);
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 304);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(28, 30, 456, 52);
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 32px system-ui, sans-serif';
  ctx.fillText('V12 HYPERCAR • GT', 256, 56);
  ctx.textAlign = 'left';
  ctx.font = '700 28px system-ui, sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('LEISTUNG:', 42, 132);
  ctx.fillText('0–100 KM/H:', 42, 188);
  ctx.fillText('TOPSPEED:', 42, 244);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#facc15';
  ctx.font = '900 30px Georgia, serif';
  ctx.fillText('1.250 PS', 468, 132);
  ctx.fillText('2,1 s', 468, 188);
  ctx.fillText('412 KM/H', 468, 244);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeIslandMapTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 280;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#083344';
  ctx.fillRect(0, 0, 512, 280);
  ctx.strokeStyle = '#2dd4bf';
  ctx.lineWidth = 3;
  for (let x = 0; x <= 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 280);
    ctx.stroke();
  }
  for (let y = 0; y <= 280; y += 56) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.ellipse(275, 146, 78, 38, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.ellipse(268, 142, 50, 22, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillText('PRIVATE ISLAND CONCIERGE', 256, 36);
  ctx.fillStyle = '#5eead4';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('18° 12′ N  •  64° 48′ W', 256, 248);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSpaceConsoleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 280;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#09071a';
  ctx.fillRect(0, 0, 512, 280);
  ctx.strokeStyle = '#a855f7';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 264);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(42, 232);
  ctx.quadraticCurveTo(210, 190, 466, 52);
  ctx.stroke();
  ctx.fillStyle = '#e879f9';
  ctx.beginPath();
  ctx.arc(320, 128, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'left';
  ctx.font = '900 24px system-ui, sans-serif';
  ctx.fillText('ORBIT TELEMETRY', 32, 46);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '700 20px monospace';
  ctx.fillText('ALT: 408 KM  •  NOMINAL', 32, 246);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLockBannerTexture(shop) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  function render() {
    ctx.fillStyle = 'rgba(15, 19, 24, 0.94)';
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = '#d4a843';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 176);
    ctx.fillStyle = shop.color;
    ctx.fillRect(16, 16, 480, 10);

    ctx.fillStyle = '#fcd34d';
    ctx.font = '800 24px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BOUTIQUE GESCHLOSSEN', 256, 52);

    drawCenteredTextWithUE(
      ctx,
      `Eröffnet ab ${formatAmountNumber(shop.unlockThreshold)}`,
      '',
      256,
      108,
      '900 34px Georgia, serif',
      '#f8f5ec',
      42,
      24,
    );

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 19px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Run-Ausgaben zum Freischalten', 256, 156);
    tex.needsUpdate = true;
  }

  render();
  onUELogoReady(render);
  return tex;
}

function makeZoneRing(colorHex, radius) {
  const group = new THREE.Group();

  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(radius - 0.24, radius, 48),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
    }),
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.04;
  group.add(outerRing);

  const innerFill = new THREE.Mesh(
    new THREE.CircleGeometry(radius - 0.26, 40),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.16,
    }),
  );
  innerFill.rotation.x = -Math.PI / 2;
  innerFill.position.y = 0.03;
  group.add(innerFill);

  const dashedRing = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.56, radius * 0.64, 24),
    new THREE.MeshBasicMaterial({
      color: '#ffffff',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
    }),
  );
  dashedRing.rotation.x = -Math.PI / 2;
  dashedRing.position.y = 0.05;
  group.add(dashedRing);

  group.userData = { outerRing, innerFill, dashedRing };
  return group;
}

function buildCurvedPalmTree(scale = 1, leanX = 0.22) {
  const palm = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.8 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: '#16a34a',
    roughness: 0.5,
    side: THREE.DoubleSide,
  });

  // Curved segmented trunk using CatmullRomCurve3 + TubeGeometry
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.45 * scale, 0.55 * scale, 0.06 * scale),
    new THREE.Vector3(leanX * scale, 1.25 * scale, 0),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.095 * scale, 10, false), trunkMat);
  palm.add(trunk);

  // 7 arching curved palm fronds around the crown!
  const topPos = curve.getPoint(1);
  const crown = new THREE.Group();
  crown.position.copy(topPos);
  palm.add(crown);

  const frondShape = new THREE.Shape();
  frondShape.moveTo(0, 0);
  frondShape.quadraticCurveTo(0.22 * scale, 0.14 * scale, 0.85 * scale, -0.04 * scale);
  frondShape.quadraticCurveTo(0.32 * scale, -0.06 * scale, 0, 0);
  const frondGeo = new THREE.ExtrudeGeometry(frondShape, {
    depth: 0.03 * scale,
    bevelEnabled: false,
    curveSegments: 10,
  });

  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2;
    const frond = new THREE.Mesh(frondGeo, leafMat);
    frond.rotation.y = angle;
    frond.rotation.z = -0.32 - (i % 2) * 0.14;
    crown.add(frond);
  }

  return palm;
}

const COUNTER_SCANNER_PLACEMENTS = {
  kiosk: { pos: [1.12, 1.16, 1.35], rotY: Math.PI / 2 },
  sneaker: { pos: [2.62, 0.98, 2.55], rotY: Math.PI / 2 },
  electronics: { pos: [1.32, 0.945, -2.02], rotY: Math.PI / 2 },
  gucci: { pos: [3.2, 0.96, 2.15], rotY: Math.PI / 2 },
  supercar: { pos: [0.85, 1.08, -1.55], rotY: Math.PI / 2 },
  island: { pos: [1.0, 0.96, -2.55], rotY: Math.PI / 2 },
  space: { pos: [-3.65, 0.98, -1.45], rotY: 0 },
};

function buildCounterExpressScanner() {
  const group = new THREE.Group();
  group.userData.noAO = true;

  const baseMat = new THREE.MeshStandardMaterial({
    color: '#18181b',
    metalness: 0.65,
    roughness: 0.3,
  });
  const emeraldMat = new THREE.MeshStandardMaterial({
    color: '#14422f',
    metalness: 0.45,
    roughness: 0.32,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#d4a843',
    metalness: 0.85,
    roughness: 0.22,
  });

  // Theken-Standfuß + geneigter Hals + klassischer Scan-Kopf
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.036, 0.2), baseMat);
  foot.position.set(0, 0.018, 0);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.2, 10), baseMat);
  stem.position.set(0, 0.12, 0.025);
  stem.rotation.x = -0.25;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.095, 0.15), emeraldMat);
  head.position.set(0, 0.24, -0.02);
  head.rotation.x = 0.18;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.018, 0.16), brassMat);
  trim.position.set(0, 0.285, -0.025);
  trim.rotation.x = 0.18;
  const windowPane = new THREE.Mesh(
    new THREE.BoxGeometry(0.105, 0.058, 0.012),
    new THREE.MeshBasicMaterial({ color: '#09090b' }),
  );
  windowPane.position.set(0, 0.236, -0.095);
  windowPane.rotation.x = 0.18;

  const beamMat = new THREE.MeshBasicMaterial({
    color: '#4ade80',
    transparent: true,
    opacity: 0.16,
  });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.008, 0.42), beamMat);
  beam.position.set(0, 0.275, -0.305);
  beam.rotation.x = 0.18;

  group.add(foot, stem, head, trim, windowPane, beam);
  group.visible = false;
  group.userData.beamMat = beamMat;
  return group;
}

function buildShopProps(shopId, accentColor) {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    metalness: 0.75,
    roughness: 0.22,
  });

  if (shopId === 'kiosk') {
    // Striped kiosk awning + counter + POS screen + Spezi pyramid & vending machine
    const awningColors = ['#38bdf8', '#f8fafc'];
    for (let i = 0; i < 8; i++) {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(1.0, 0.12, 0.92),
        new THREE.MeshStandardMaterial({ color: awningColors[i % 2], roughness: 0.45 }),
      );
      stripe.position.set(0.45, 3.05, -3.2 + i * 0.92);
      stripe.rotation.z = -0.26;
      group.add(stripe);
    }

    const counter = new THREE.Mesh(
      new RoundedBoxGeometry(1.3, 1.12, 4.8, 2, 0.06),
      new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.3, metalness: 0.15 }),
    );
    counter.position.set(1.35, 0.56, 0);
    group.add(counter);

    // Glowing register terminal
    const posScreen = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.36, 0.48),
      new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#38bdf8',
        emissiveIntensity: 0.9,
      }),
    );
    posScreen.position.set(1.15, 1.38, -1.4);
    posScreen.rotation.y = 0.35;
    group.add(posScreen);

    // Iconic Spezi can pyramid right on the Kiosk counter + chilled Spezi vending machine!
    const speziTex = makeSpeziCanTexture();
    const canSideMat = new THREE.MeshStandardMaterial({
      map: speziTex,
      roughness: 0.25,
      metalness: 0.35,
    });
    const canCapMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      metalness: 0.85,
      roughness: 0.2,
    });
    const canGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.36, 14);
    const canMats = [canSideMat, canCapMat, canCapMat];

    // 3-tier Spezi can pyramid (4 + 3 + 2 + 1 cans!) als 1 InstancedMesh statt 10 Einzel-Meshes
    const pyramidRows = [
      { y: 1.3, zs: [-0.45, -0.1, 0.25, 0.6] },
      { y: 1.66, zs: [-0.27, 0.08, 0.43] },
      { y: 2.02, zs: [-0.1, 0.25] },
      { y: 2.38, zs: [0.08] },
    ];
    const pyramidCans = new THREE.InstancedMesh(canGeo, canMats, 10);
    const canDummy = new THREE.Object3D();
    let canIdx = 0;
    for (const row of pyramidRows) {
      for (const cz of row.zs) {
        canDummy.position.set(1.32, row.y, cz);
        canDummy.rotation.set(0, -Math.PI / 2, 0);
        canDummy.updateMatrix();
        pyramidCans.setMatrixAt(canIdx++, canDummy.matrix);
      }
    }
    pyramidCans.instanceMatrix.needsUpdate = true;
    group.add(pyramidCans);

    // Glowing Spezi vending machine inside Kiosk!
    const speziMachine = buildSpeziVendingMachine();
    speziMachine.position.set(3.8, 0.06, -2.55);
    speziMachine.rotation.y = -Math.PI / 2;
    group.add(speziMachine);

    const shelfWoodMat = new THREE.MeshStandardMaterial({ color: '#3b2314', roughness: 0.6 });
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.55, 4.2), shelfWoodMat);
    shelf.position.set(4.78, 1.28, 1.1);
    group.add(shelf);
    // 3 dunkle horizontale Regalböden + Seitenwangen, damit alle Dosen/Flaschen sauber stehen
    for (let row = 0; row < 3; row++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.07, 4.24), shelfWoodMat);
      plank.position.set(4.42, 0.65 + row * 0.58, 1.1);
      group.add(plank);
    }
    for (const sz of [-1.0, 3.2]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.58, 2.55, 0.1), shelfWoodMat);
      side.position.set(4.42, 1.28, sz);
      group.add(side);
    }
    // Beleuchtete Kiosk-Preistafel über dem Rückwandregal
    const menuCanvas = document.createElement('canvas');
    menuCanvas.width = 512;
    menuCanvas.height = 96;
    const mctx = menuCanvas.getContext('2d');
    mctx.fillStyle = '#0c1f33';
    mctx.fillRect(0, 0, 512, 96);
    mctx.strokeStyle = '#d4a843';
    mctx.lineWidth = 6;
    mctx.strokeRect(4, 4, 504, 88);
    mctx.fillStyle = '#fef08a';
    mctx.textAlign = 'center';
    mctx.textBaseline = 'middle';
    mctx.font = '900 32px system-ui, sans-serif';
    mctx.fillText('SNACKS  •  SPEZI  •  EIS', 256, 48);
    const menuTex = new THREE.CanvasTexture(menuCanvas);
    menuTex.colorSpace = THREE.SRGBColorSpace;
    const menuBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 0.68),
      new THREE.MeshBasicMaterial({ map: menuTex }),
    );
    menuBoard.rotation.y = -Math.PI / 2;
    menuBoard.position.set(4.62, 2.86, 1.1);
    group.add(menuBoard);

    // Messing-Arbeitsplatte + dunkler Sockel + Kartenleser + echt gerahmte Glas-Snackvitrine
    const counterBase = new THREE.Mesh(
      new RoundedBoxGeometry(1.34, 0.14, 4.84, 1, 0.03),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4 }),
    );
    counterBase.position.set(1.35, 0.07, 0);
    const counterTop = new THREE.Mesh(
      new RoundedBoxGeometry(1.42, 0.08, 4.9, 1, 0.025),
      new THREE.MeshStandardMaterial({ color: '#d4a843', metalness: 0.72, roughness: 0.28 }),
    );
    counterTop.position.set(1.35, 1.12, 0);
    const cardReader = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.14, 0.16),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.35 }),
    );
    cardReader.position.set(0.95, 1.22, -0.92);
    const vitrineFrameMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.7, roughness: 0.3 });
    const vitrineGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.52, 1.26),
      new THREE.MeshStandardMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.28, roughness: 0.08 }),
    );
    vitrineGlass.position.set(1.22, 1.42, 1.55);
    for (const [vx, vz] of [
      [-0.28, -0.63],
      [0.28, -0.63],
      [-0.28, 0.63],
      [0.28, 0.63],
    ]) {
      const vp = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.54, 0.035), vitrineFrameMat);
      vp.position.set(1.22 + vx, 1.42, 1.55 + vz);
      group.add(vp);
    }
    const vitrineTop = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.03, 1.3), vitrineFrameMat);
    vitrineTop.position.set(1.22, 1.69, 1.55);
    const snackPalette = ['#f97316', '#facc15', '#f43f5e', '#22c55e'];
    for (let i = 0; i < 4; i++) {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.18, 0.2),
        new THREE.MeshStandardMaterial({ color: snackPalette[i], roughness: 0.45 }),
      );
      box.position.set(1.22, 1.25, 1.14 + i * 0.27);
      group.add(box);
    }
    group.add(counterBase, counterTop, cardReader, vitrineGlass, vitrineTop);

    // Dosen-Reihen im Rückwandregal
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 5; col++) {
        const bottle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.075, 0.075, 0.26, 8),
          new THREE.MeshStandardMaterial({ color: snackPalette[(row + col) % 4], roughness: 0.32 }),
        );
        bottle.position.set(4.18, 0.8 + row * 0.58, -0.45 + col * 0.72);
        group.add(bottle);
      }
    }
  } else if (shopId === 'sneaker') {
    // Illuminated sneaker gallery pedestals + sculpted multi-part sneakers + backlit shoe wall
    const shoeColors = ['#fb923c', '#f43f5e', '#38bdf8', '#facc15'];
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.25, metalness: 0.4 });
    const glowTrimMat = new THREE.MeshStandardMaterial({
      color: '#fb923c',
      emissive: '#fb923c',
      emissiveIntensity: 1.05,
    });
    for (let i = 0; i < 4; i++) {
      const zOff = -2.25 + i * 1.5;
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, 0.95), darkMat);
      ped.position.set(1.55, 0.52, zOff);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 1.0), glowTrimMat);
      trim.position.set(1.55, 1.04, zOff);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.76), whiteMat);
      sole.position.set(1.55, 1.15, zOff);
      const upperMat = new THREE.MeshStandardMaterial({ color: shoeColors[i], roughness: 0.32 });
      const toeBox = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.15, 0.34), upperMat);
      toeBox.position.set(1.55, 1.26, zOff - 0.16);
      const heelCup = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.32, 0.34), upperMat);
      heelCup.position.set(1.55, 1.35, zOff + 0.15);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.07, 0.52), whiteMat);
      stripe.position.set(1.55, 1.26, zOff + 0.02);
      group.add(ped, trim, sole, toeBox, heelCup, stripe);
    }

    // Back glowing sneaker wall bars + bunte Display-Schuhe auf den Regalen
    for (let row = 0; row < 3; row++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 6.8), glowTrimMat);
      bar.position.set(4.78, 1.0 + row * 0.85, 0);
      group.add(bar);
      for (let col = 0; col < 3; col++) {
        const pair = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.2, 0.52),
          new THREE.MeshStandardMaterial({ color: shoeColors[(row + col) % 4], roughness: 0.34 }),
        );
        pair.position.set(4.68, 1.14 + row * 0.85, -2.0 + col * 2.0);
        group.add(pair);
      }
    }
    // Matte schwarze Kassentheke rechts
    const desk = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.98, 1.55), darkMat);
    desk.position.set(2.8, 0.49, 2.55);
    group.add(desk);
  } else if (shopId === 'electronics') {
    // 8K neon TV wall with rich Canvas demo artwork + gaming monitors, keyboards & RGB towers
    const screenColors = ['#38bdf8', '#818cf8', '#22d3ee'];
    for (let i = 0; i < 3; i++) {
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 1.54, 2.24),
        new THREE.MeshStandardMaterial({ color: '#090d16', metalness: 0.7, roughness: 0.2 }),
      );
      frame.position.set(4.5, 2.02, -2.45 + i * 2.45);
      group.add(frame);

      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(2.04, 1.32),
        new THREE.MeshBasicMaterial({ map: makeElectronicsScreenTexture(i) }),
      );
      screen.rotation.y = -Math.PI / 2;
      screen.position.set(4.39, 2.02, -2.45 + i * 2.45);
      group.add(screen);
    }

    const demoTable = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.95, 4.4),
      new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.5, roughness: 0.25 }),
    );
    demoTable.position.set(1.75, 0.47, 0);
    group.add(demoTable);

    for (let i = 0; i < 3; i++) {
      const zPos = -1.35 + i * 1.35;
      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.62, 0.26),
        new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.6, roughness: 0.2 }),
      );
      tower.position.set(1.98, 1.26, zPos + 0.28);
      const rgbStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.54, 0.08),
        new THREE.MeshStandardMaterial({
          color: screenColors[i],
          emissive: screenColors[i],
          emissiveIntensity: 1.4,
        }),
      );
      rgbStrip.position.set(1.75, 1.26, zPos + 0.28);
      const monitor = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.46, 0.72),
        new THREE.MeshStandardMaterial({
          color: screenColors[i],
          emissive: screenColors[i],
          emissiveIntensity: 0.85,
        }),
      );
      monitor.position.set(1.88, 1.28, zPos - 0.18);
      const keyboard = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.04, 0.48),
        new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: screenColors[i], emissiveIntensity: 0.45 }),
      );
      keyboard.position.set(1.42, 0.97, zPos - 0.18);
      group.add(tower, rgbStrip, monitor, keyboard);
    }
  } else if (shopId === 'gucci') {
    // Luxury marble & brass display cases with glass vitrines, bags & emerald velvet backdrop
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      metalness: 0.9,
      roughness: 0.15,
      emissive: '#b45309',
      emissiveIntensity: 0.3,
    });
    const marblePedMat = new THREE.MeshStandardMaterial({ color: '#f5f0e6', roughness: 0.25 });
    const glassCaseMat = new THREE.MeshStandardMaterial({
      color: '#fffbeb',
      transparent: true,
      opacity: 0.26,
      roughness: 0.08,
      depthWrite: false,
    });
    const glassCaseParts = [];
    for (let i = 0; i < 3; i++) {
      const zOff = -2.1 + i * 2.1;
      const column = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.48, 1.22, 12), marblePedMat);
      column.position.set(1.8, 0.61, zOff);
      const colRim = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.08, 12), goldMat);
      colRim.position.set(1.8, 1.24, zOff);
      glassCaseParts.push({
        geometry: new THREE.BoxGeometry(0.76, 0.84, 0.84),
        color: '#fffbeb',
        position: [1.8, 1.7, zOff],
      });
      const bag = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.42, 0.62),
        new THREE.MeshStandardMaterial({ color: i === 1 ? '#14422f' : '#09090b', roughness: 0.18, metalness: 0.42 }),
      );
      bag.position.set(1.8, 1.5, zOff);
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.14), goldMat);
      clasp.position.set(1.8, 1.52, zOff);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.036, 6, 12, Math.PI), goldMat);
      handle.position.set(1.8, 1.72, zOff);
      handle.rotation.y = Math.PI / 2;
      group.add(column, colRim, bag, clasp, handle);
    }
    const mergedCases = new THREE.Mesh(mergeColoredParts(glassCaseParts), glassCaseMat);
    for (const p of glassCaseParts) p.geometry.dispose();
    group.add(mergedCases);

    // Golden back arch + emerald velvet panel
    const velvetBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 3.0, 3.3),
      new THREE.MeshStandardMaterial({ color: '#14422f', roughness: 0.85 }),
    );
    velvetBack.position.set(4.78, 1.5, 0);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.11, 8, 22, Math.PI), goldMat);
    arch.rotation.y = Math.PI / 2;
    arch.position.set(4.66, 1.35, 0);
    const counter = new THREE.Mesh(new RoundedBoxGeometry(0.88, 0.96, 1.9, 2, 0.05), marblePedMat);
    counter.position.set(3.4, 0.48, 2.35);
    group.add(velvetBack, arch, counter);
  } else if (shopId === 'supercar') {
    // Higher-Poly sculpted aerodynamic red hypercar on glowing showroom turntable + spec board & velvet stanchions
    const spinner = new THREE.Group();
    spinner.position.set(2.45, 0.2, 0);

    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(2.65, 2.85, 0.24, 32),
      new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.72, roughness: 0.18 }),
    );
    spinner.add(disc);

    const neonRim = new THREE.Mesh(
      new THREE.TorusGeometry(2.72, 0.06, 8, 36),
      new THREE.MeshStandardMaterial({
        color: '#ef4444',
        emissive: '#ef4444',
        emissiveIntensity: 1.5,
      }),
    );
    neonRim.rotation.x = Math.PI / 2;
    neonRim.position.y = 0.13;
    spinner.add(neonRim);

    const carPaint = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      metalness: 0.78,
      roughness: 0.14,
      emissive: '#7f1d1d',
      emissiveIntensity: 0.2,
    });
    const carbonMat = new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.65, roughness: 0.25 });

    // Aerodynamic beveled side-profile extruded chassis!
    const profile = new THREE.Shape();
    profile.moveTo(-2.15, 0.26);
    profile.lineTo(2.2, 0.26);
    profile.quadraticCurveTo(2.38, 0.36, 2.15, 0.56);
    profile.quadraticCurveTo(1.45, 0.74, 0.85, 0.82);
    profile.quadraticCurveTo(0.25, 1.24, -0.45, 1.22);
    profile.quadraticCurveTo(-1.35, 1.12, -2.05, 0.86);
    profile.lineTo(-2.18, 0.52);
    profile.closePath();

    const chassisGeo = new THREE.ExtrudeGeometry(profile, {
      depth: 1.84,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.09,
      bevelSegments: 3,
      curveSegments: 12,
    });
    chassisGeo.center();
    const chassis = new THREE.Mesh(chassisGeo, carPaint);
    chassis.rotation.y = -Math.PI / 2;
    chassis.position.set(0, 0.74, 0.05);
    spinner.add(chassis);

    // Curved tinted cockpit glass canopy
    const canopy = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 14, 10),
      new THREE.MeshStandardMaterial({
        color: '#090d16',
        metalness: 0.92,
        roughness: 0.08,
      }),
    );
    canopy.scale.set(0.84, 0.44, 1.28);
    canopy.position.set(0, 1.02, -0.1);
    spinner.add(canopy);

    // Side mirrors
    for (const mx of [-1.05, 1.05]) {
      const mirror = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.14, 4, 8), carPaint);
      mirror.rotation.z = Math.PI / 2;
      mirror.position.set(mx, 0.88, 0.45);
      spinner.add(mirror);
    }

    // Glowing LED headlights, neon rear light bar & twin chrome exhausts
    const headlightMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#e0f2fe',
      emissiveIntensity: 2.2,
    });
    for (const hx of [-0.66, 0.66]) {
      const hl = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.28, 4, 8), headlightMat);
      hl.rotation.z = Math.PI / 2;
      hl.position.set(hx, 0.6, 2.22);
      spinner.add(hl);
    }
    const tailBar = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.05, 1.65, 4, 8),
      new THREE.MeshStandardMaterial({
        color: '#ff1e42',
        emissive: '#ff1e42',
        emissiveIntensity: 2.2,
      }),
    );
    tailBar.rotation.z = Math.PI / 2;
    tailBar.position.set(0, 0.74, -2.14);
    spinner.add(tailBar);

    for (const ex of [-0.32, 0.32]) {
      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.22, 10), metalMat);
      exhaust.rotation.x = Math.PI / 2;
      exhaust.position.set(ex, 0.42, -2.15);
      spinner.add(exhaust);
    }

    // Carbon rear wing on sculpted twin pylons
    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.07, 0.4), carbonMat);
    spoiler.position.set(0, 1.24, -1.92);
    spoiler.rotation.x = 0.08;
    spinner.add(spoiler);
    for (const px of [-0.62, 0.62]) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.26), carbonMat);
      pylon.position.set(px, 1.06, -1.9);
      spinner.add(pylon);
    }

    // Alloy wheels + red brake calipers
    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 16);
    const wheelMat = new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.7 });
    const rimGeo = new THREE.CylinderGeometry(0.23, 0.23, 0.3, 12);
    const caliperMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.3 });
    for (const [wx, wz] of [
      [-0.98, 1.32],
      [0.98, 1.32],
      [-0.98, -1.28],
      [0.98, -1.28],
    ]) {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.4, wz);
      const rim = new THREE.Mesh(rimGeo, metalMat);
      rim.rotation.z = Math.PI / 2;
      rim.position.set(wx, 0.4, wz);
      const cal = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.12), caliperMat);
      cal.position.set(wx * 0.96, 0.44, wz - 0.1);
      spinner.add(wheel, rim, cal);
    }

    spinner.userData.spinSpeed = 0.55;
    group.add(spinner);
    group.userData.spinners = [spinner];

    // Showroom Spec-Board + 4 Messing-Absperrpfosten mit Samtkordel
    const brassMat = new THREE.MeshStandardMaterial({ color: '#d4a843', metalness: 0.85, roughness: 0.22 });
    const ropeMat = new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.8 });
    for (const sz of [-2.4, 2.4]) {
      const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.92, 8), brassMat);
      p1.position.set(0.65, 0.46, sz);
      const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.92, 8), brassMat);
      p2.position.set(2.45, 0.46, sz * 1.15);
      const rope = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.055, 0.055), ropeMat);
      rope.position.set(1.55, 0.78, sz * 1.07);
      rope.rotation.y = sz < 0 ? 0.19 : -0.19;
      group.add(p1, p2, rope);
    }
    const specStand = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.08, 0.78), carbonMat);
    specStand.position.set(0.85, 0.54, -1.55);
    const specScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.82, 0.52),
      new THREE.MeshBasicMaterial({ map: makeSupercarSpecTexture() }),
    );
    specScreen.rotation.y = -Math.PI / 2;
    specScreen.rotation.z = 0;
    specScreen.position.set(0.75, 1.18, -1.55);
    group.add(specStand, specScreen);
  } else if (shopId === 'island') {
    // Higher-Poly holographic turquoise island with curved palms, villa, megayacht & concierge desk
    const spinner = new THREE.Group();
    spinner.position.set(2.4, 1.05, 0);

    const ocean = new THREE.Mesh(
      new THREE.CylinderGeometry(2.45, 2.45, 0.22, 32),
      new THREE.MeshStandardMaterial({
        color: '#14b8a6',
        emissive: '#0d9488',
        emissiveIntensity: 0.65,
        roughness: 0.12,
      }),
    );
    spinner.add(ocean);

    const holoRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.54, 0.055, 8, 36),
      new THREE.MeshStandardMaterial({
        color: '#5eead4',
        emissive: '#2dd4bf',
        emissiveIntensity: 1.5,
      }),
    );
    holoRing.rotation.x = Math.PI / 2;
    holoRing.position.y = 0.12;
    spinner.add(holoRing);

    const sand = new THREE.Mesh(
      new THREE.SphereGeometry(1.65, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.48),
      new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.85 }),
    );
    sand.scale.set(1, 0.45, 0.92);
    sand.position.y = 0.08;
    spinner.add(sand);

    const grassCap = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.45),
      new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.7 }),
    );
    grassCap.scale.set(1, 0.42, 0.92);
    grassCap.position.y = 0.34;
    spinner.add(grassCap);

    const villa = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.46, 0.7),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.25 }),
    );
    villa.position.set(-0.32, 0.84, -0.1);
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.08, 0.82),
      new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.35 }),
    );
    roof.position.set(-0.32, 1.1, -0.1);
    const villaGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.88, 0.18, 0.42),
      new THREE.MeshStandardMaterial({
        color: '#fef08a',
        emissive: '#facc15',
        emissiveIntensity: 1.25,
      }),
    );
    villaGlow.position.set(-0.32, 0.82, -0.1);
    spinner.add(villa, roof, villaGlow);

    const palm1 = buildCurvedPalmTree(1.05, 0.28);
    palm1.position.set(0.42, 0.65, 0.22);
    const palm2 = buildCurvedPalmTree(0.88, -0.24);
    palm2.position.set(0.18, 0.68, -0.52);
    spinner.add(palm1, palm2);

    const hullShape = new THREE.Shape();
    hullShape.moveTo(-0.24, -0.58);
    hullShape.lineTo(0.24, -0.58);
    hullShape.quadraticCurveTo(0.26, 0.25, 0, 0.68);
    hullShape.quadraticCurveTo(-0.26, 0.25, -0.24, -0.58);
    const yachtHull = new THREE.Mesh(
      new THREE.ExtrudeGeometry(hullShape, { depth: 0.2, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03 }),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.16, metalness: 0.2 }),
    );
    yachtHull.rotation.x = Math.PI / 2;
    yachtHull.position.set(-1.42, 0.34, 0.62);
    const yachtCabin = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.14, 0.42, 4, 8),
      new THREE.MeshStandardMaterial({ color: '#0ea5e9', metalness: 0.7, roughness: 0.15 }),
    );
    yachtCabin.rotation.x = Math.PI / 2;
    yachtCabin.position.set(-1.42, 0.44, 0.56);
    spinner.add(yachtHull, yachtCabin);

    spinner.userData.spinSpeed = 0.45;
    group.add(spinner);
    group.userData.spinners = [spinner];

    // Reise-Concierge-Theke + Weltkarten-Display an der Rückwand
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.96, 1.8),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.28 }),
    );
    desk.position.set(1.15, 0.48, -2.55);
    const mapScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 1.75),
      new THREE.MeshBasicMaterial({ map: makeIslandMapTexture() }),
    );
    mapScreen.rotation.y = -Math.PI / 2;
    mapScreen.position.set(4.78, 2.35, 0);
    group.add(desk, mapScreen);
  } else if (shopId === 'space') {
    // Higher-Poly Lathe aerospace rocket + mission-control consoles + compact launch gantry
    const spinner = new THREE.Group();
    spinner.position.set(0, 0.3, -2.5);

    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(3.3, 3.65, 0.4, 32),
      new THREE.MeshStandardMaterial({ color: '#1e1b4b', metalness: 0.78, roughness: 0.18 }),
    );
    spinner.add(pad);

    const rocketPts = [
      new THREE.Vector2(0.0, 1.05),
      new THREE.Vector2(1.02, 1.15),
      new THREE.Vector2(1.0, 2.9),
      new THREE.Vector2(0.86, 3.3),
      new THREE.Vector2(0.84, 4.75),
      new THREE.Vector2(0.76, 5.35),
      new THREE.Vector2(0.48, 6.0),
      new THREE.Vector2(0.16, 6.45),
      new THREE.Vector2(0.0, 6.65),
    ];
    const rocketHull = new THREE.Mesh(
      new THREE.LatheGeometry(rocketPts, 20),
      new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        metalness: 0.68,
        roughness: 0.16,
      }),
    );
    spinner.add(rocketHull);

    const stageBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.96, 1.01, 0.46, 20),
      new THREE.MeshStandardMaterial({
        color: '#a855f7',
        emissive: '#9333ea',
        emissiveIntensity: 0.75,
        metalness: 0.5,
      }),
    );
    stageBand.position.y = 3.05;
    spinner.add(stageBand);

    const windowRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.86, 0.075, 8, 24),
      new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#38bdf8',
        emissiveIntensity: 1.65,
      }),
    );
    windowRing.rotation.x = Math.PI / 2;
    windowRing.position.y = 4.25;
    spinner.add(windowRing);

    const bellMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.85, roughness: 0.25 });
    const flameMat = new THREE.MeshStandardMaterial({
      color: '#f0abfc',
      emissive: '#d946ef',
      emissiveIntensity: 2.2,
    });
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const nx = Math.cos(a) * 0.45;
      const nz = Math.sin(a) * 0.45;
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 0.42, 12), bellMat);
      bell.position.set(nx, 0.95, nz);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.78, 10), flameMat);
      flame.rotation.x = Math.PI;
      flame.position.set(nx, 0.42, nz);
      spinner.add(bell, flame);
    }

    const ringA = new THREE.Mesh(
      new THREE.TorusGeometry(2.45, 0.08, 8, 36),
      new THREE.MeshStandardMaterial({
        color: '#e879f9',
        emissive: '#e879f9',
        emissiveIntensity: 1.6,
      }),
    );
    ringA.position.y = 3.1;
    ringA.rotation.x = Math.PI / 3;
    spinner.add(ringA);

    const ringB = new THREE.Mesh(
      new THREE.TorusGeometry(2.9, 0.06, 8, 36),
      new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#38bdf8',
        emissiveIntensity: 1.4,
      }),
    );
    ringB.position.y = 3.1;
    ringB.rotation.x = -Math.PI / 4;
    ringB.rotation.y = Math.PI / 4;
    spinner.add(ringB);

    const finShape = new THREE.Shape();
    finShape.moveTo(0, 0);
    finShape.lineTo(1.15, -0.25);
    finShape.quadraticCurveTo(0.85, 0.85, 0, 1.55);
    finShape.closePath();
    const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.14, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03 });
    const finMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: '#7e22ce',
      emissiveIntensity: 0.65,
    });
    for (let i = 0; i < 4; i++) {
      const fin = new THREE.Mesh(finGeo, finMat);
      const angle = (i * Math.PI) / 2;
      fin.position.set(Math.cos(angle) * 0.92, 1.15, Math.sin(angle) * 0.92);
      fin.rotation.y = -angle;
      spinner.add(fin);
    }

    spinner.scale.setScalar(0.76);
    spinner.userData.spinSpeed = 0.55;
    group.add(spinner);
    group.userData.spinners = [spinner];

    // Kompakter Launch-Gantry-Turm + Zwillings-Mission-Control-Konsolen (sauber innerhalb des Alkovens)
    const gantryMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.72, roughness: 0.32 });
    const gantryMast = new THREE.Mesh(new THREE.BoxGeometry(0.38, 4.95, 0.38), gantryMat);
    gantryMast.position.set(2.85, 2.475, -2.5);
    const gantryArm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 0.2), gantryMat);
    gantryArm.position.set(2.15, 3.85, -2.5);
    group.add(gantryMast, gantryArm);

    const consoleTex = makeSpaceConsoleTexture();
    for (const cx of [-4.15, 4.15]) {
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.98, 0.88), gantryMat);
      desk.position.set(cx, 0.49, -1.65);
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(1.38, 0.76),
        new THREE.MeshBasicMaterial({ map: consoleTex }),
      );
      screen.rotation.y = 0;
      screen.position.set(cx, 1.44, -1.18);
      group.add(desk, screen);
    }
  } else {
    const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), metalMat);
    box.position.set(1.5, 0.5, 0);
    group.add(box);
  }

  enableShadows(group, false, true);
  return group;
}

function buildArmoredTruck() {
  const truck = new THREE.Group();
  truck.position.set(-6.5, 0, 6.2);
  truck.rotation.y = -0.75;

  // Helle, edle Zweifarb-Banktransporter-Karosserie (Silber-Weiß + Smaragdgrün + Messing-Gold) statt schwarzem Kasten!
  const bodyWhiteMat = new THREE.MeshStandardMaterial({
    color: '#e8edf2',
    metalness: 0.38,
    roughness: 0.22,
  });
  const emeraldStripeMat = new THREE.MeshStandardMaterial({
    color: '#14532d',
    metalness: 0.42,
    roughness: 0.3,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#d4a843',
    metalness: 0.85,
    roughness: 0.22,
  });
  const interiorMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    roughness: 0.68,
    metalness: 0.35,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.62 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.9, roughness: 0.16 });
  const decalTex = makeTruckDecalTexture();
  const decalMat = new THREE.MeshStandardMaterial({ map: decalTex, roughness: 0.32 });

  // =========================================================================
  // HOHLER, OFFENER LADERAUM (separate Wände, Dach & Boden -> KEINE Rückwand!)
  // =========================================================================
  const cargoGroup = new THREE.Group();
  cargoGroup.rotation.z = -0.04;
  truck.add(cargoGroup);

  // Laderaumboden (Y = 0.72) & Dach (Y = 3.22)
  const cargoFloor = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.2, 5.2), interiorMat);
  cargoFloor.position.set(0, 0.72, 0.4);
  const cargoRoof = new THREE.Mesh(new THREE.BoxGeometry(3.02, 0.22, 5.26), bodyWhiteMat);
  cargoRoof.position.set(0, 3.22, 0.4);
  // Geripptes Dach-Detail + grüner Zierstreifen
  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 4.9), emeraldStripeMat);
  roofTrim.position.set(0, 3.36, 0.4);
  cargoGroup.add(cargoFloor, cargoRoof, roofTrim);

  // Linke & rechte Außenwände mit BANK-EXPRESS-Aufdruck (offen nach hinten bei Z = -2.2!)
  const wallGeo = new THREE.BoxGeometry(0.14, 2.42, 5.2);
  const leftWall = new THREE.Mesh(wallGeo, [
    interiorMat,
    decalMat,
    bodyWhiteMat,
    bodyWhiteMat,
    bodyWhiteMat,
    bodyWhiteMat,
  ]);
  leftWall.position.set(-1.42, 1.98, 0.4);

  const rightWall = new THREE.Mesh(wallGeo, [
    decalMat,
    interiorMat,
    bodyWhiteMat,
    bodyWhiteMat,
    bodyWhiteMat,
    bodyWhiteMat,
  ]);
  rightWall.position.set(1.42, 1.98, 0.4);

  // Vordere Trennwand zur Fahrerkabine (Z = +2.94)
  const bulkhead = new THREE.Mesh(new THREE.BoxGeometry(2.86, 2.42, 0.14), interiorMat);
  bulkhead.position.set(0, 1.98, 2.94);

  // Stabiler Heck-Türrahmen (links, rechts & oben — Mitte komplett offen!)
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.18, 0.18), brassMat);
  frameTop.position.set(0, 3.16, -2.18);
  for (const fx of [-1.42, 1.42]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.52, 0.18), brassMat);
    post.position.set(fx, 1.98, -2.18);
    cargoGroup.add(post);
  }
  cargoGroup.add(leftWall, rightWall, bulkhead, frameTop);

  // Emissive Deckenleuchte im Laderaum (statt extra PointLight auf jedem Mall-Pixel!)
  const bayLamp = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.06, 2.2),
    new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fef08a', emissiveIntensity: 1.5 }),
  );
  bayLamp.position.set(0, 3.09, -0.4);
  cargoGroup.add(bayLamp);

  // =========================================================================
  // GEFORMTE FAHRERKABINE (Motorhaube, Kühlergrill, Scheinwerfer, Spiegel!)
  // =========================================================================
  const cabMain = new THREE.Mesh(new THREE.BoxGeometry(2.74, 2.15, 1.85), bodyWhiteMat);
  cabMain.position.set(0, 1.82, 3.85);
  const cabStripe = new THREE.Mesh(new THREE.BoxGeometry(2.78, 0.36, 1.88), emeraldStripeMat);
  cabStripe.position.set(0, 1.38, 3.85);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.58, 1.15, 1.15), bodyWhiteMat);
  hood.position.set(0, 1.32, 5.25);
  hood.rotation.x = 0.08;

  // Verchromter Kühlergrill + vordere Stoßstange + leuchtende Scheinwerfer
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.65, 0.12), rimMat);
  grille.position.set(0, 1.16, 5.84);
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.32, 0.34), darkMat);
  frontBumper.position.set(0, 0.68, 5.88);
  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#fef9c3',
    emissiveIntensity: 2.2,
  });
  const brokenHeadlightMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.78,
    metalness: 0.25,
  });
  const leftHeadlight = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.12), headlightMat);
  leftHeadlight.position.set(-0.98, 1.18, 5.84);
  const rightHeadlightMat = headlightMat.clone();
  const rightHeadlight = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.12), rightHeadlightMat);
  rightHeadlight.position.set(0.98, 1.18, 5.84);
  cargoGroup.add(leftHeadlight, rightHeadlight);

  // Windschutzscheibe & Seitenspiegel (im Crash-Zustand rissig / abgeknickt!)
  const windshieldIntactMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    metalness: 0.72,
    roughness: 0.12,
    transparent: true,
    opacity: 0.78,
  });
  const windshieldCrackedMat = new THREE.MeshStandardMaterial({
    color: '#94a3b8',
    map: makeCrackedGlassTexture(),
    metalness: 0.45,
    roughness: 0.24,
    transparent: true,
    opacity: 0.88,
  });
  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(2.36, 0.88, 0.12),
    windshieldIntactMat,
  );
  windshield.position.set(0, 2.24, 4.78);
  windshield.rotation.x = -0.14;

  const leftMirror = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.2), darkMat);
  leftMirror.position.set(-1.52, 2.15, 4.55);
  const rightMirror = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.2), darkMat);
  rightMirror.position.set(1.52, 2.15, 4.55);
  cargoGroup.add(leftMirror, rightMirror, cabMain, cabStripe, hood, grille, frontBumper, windshield);

  // Leichter aufsteigender Kühlerdampf über der aufgesprungenen Motorhaube (1 InstancedMesh)
  const STEAM_COUNT = 10;
  const steamGeo = new THREE.IcosahedronGeometry(0.18, 0);
  const steamMat = new THREE.MeshBasicMaterial({
    color: '#e2e8f0',
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const steamInst = new THREE.InstancedMesh(steamGeo, steamMat, STEAM_COUNT);
  steamInst.userData.noAO = true;
  steamInst.castShadow = false;
  steamInst.receiveShadow = false;
  steamInst.frustumCulled = false;
  const steamSeeds = [];
  for (let i = 0; i < STEAM_COUNT; i++) {
    steamSeeds.push({
      phase: i / STEAM_COUNT,
      driftX: (i % 2 === 0 ? 1 : -1) * (0.14 + (i % 3) * 0.08),
      driftZ: 0.12 + (i % 4) * 0.07,
    });
  }
  cargoGroup.add(steamInst);

  // Alufelgen, Reifen & Heck-Trittstufe
  const wheelGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.44, 24);
  const rimGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.47, 16);
  for (const [wx, wz] of [
    [-1.45, -1.15],
    [1.45, -1.15],
    [-1.45, 4.25],
    [1.45, 4.25],
  ]) {
    const wheel = new THREE.Mesh(wheelGeo, darkMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.56, wz);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(wx, 0.56, wz);
    truck.add(wheel, rim);
  }
  const rearBumper = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 2.78, 6, 12), rimMat);
  rearBumper.rotation.z = Math.PI / 2;
  rearBumper.position.set(0, 0.56, -2.32);
  truck.add(rearBumper);

  // Gepanzerte Hecktüren (weit aufgerissen -> voller Blick in den geldgefüllten Laderaum!)
  const leftDoorPivot = new THREE.Group();
  leftDoorPivot.position.set(-1.38, 1.98, -2.18);
  const rightDoorPivot = new THREE.Group();
  rightDoorPivot.position.set(1.38, 1.98, -2.18);

  const doorGeo = new THREE.BoxGeometry(1.32, 2.32, 0.14);
  const leftDoor = new THREE.Mesh(doorGeo, bodyWhiteMat);
  leftDoor.position.set(0.66, 0, 0);
  const leftDoorStripe = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.34, 0.16), emeraldStripeMat);
  leftDoorStripe.position.set(0.66, -0.35, 0);
  leftDoorPivot.add(leftDoor, leftDoorStripe);
  leftDoorPivot.rotation.y = 1.68;

  const rightDoor = new THREE.Mesh(doorGeo, bodyWhiteMat);
  rightDoor.position.set(-0.66, 0, 0);
  const rightDoorStripe = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.34, 0.16), emeraldStripeMat);
  rightDoorStripe.position.set(-0.66, -0.35, 0);
  rightDoorPivot.add(rightDoor, rightDoorStripe);
  rightDoorPivot.rotation.y = -1.68;
  truck.add(leftDoorPivot, rightDoorPivot);

  // Schattenwurf gezielt nur für Haupt-Karosserie & Türen (statt 33 winzigen Einzelteilen!)
  for (const m of [cargoFloor, cargoRoof, leftWall, rightWall, cabMain, hood, leftDoor, rightDoor]) {
    m.castShadow = true;
    m.receiveShadow = true;
  }
  bulkhead.receiveShadow = true;
  cabStripe.receiveShadow = true;
  frontBumper.receiveShadow = true;
  rearBumper.receiveShadow = true;

  // =========================================================================
  // GEPACKTE HUEBENTHALER-GELDBÜNDEL (KEINE GESTRETCHTEN BLÖCKE! 2 INSTANCEDMESHES!)
  // =========================================================================
  const initialBillStyle = getBillStyle(0);
  const initialBundleMats = getSharedCashBundleMaterials(initialBillStyle);

  const bigSpecs = [];
  // 6 Schichten × 6 Spalten × 5 Reihen = 180 sauber gepackte Geldbündel im Laderaum
  for (let layer = 0; layer < 6; layer++) {
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 6; col++) {
        bigSpecs.push([
          -1.0 + col * 0.4 + ((layer + row) % 2 ? 0.015 : -0.015),
          0.88 + layer * 0.095,
          0.25 - row * 0.44,
          ((col + row + layer) % 3 - 1) * 0.05,
        ]);
      }
    }
  }
  const spillSpecs = [];
  const spillPiles = [
    [-0.95, -2.72, 3, 0.28],
    [-0.45, -2.8, 4, -0.15],
    [0.08, -2.68, 5, 0.12],
    [0.58, -2.78, 4, -0.24],
    [1.02, -2.85, 3, 0.36],
    [-1.08, -3.42, 3, -0.42],
    [-0.52, -3.48, 4, 0.22],
    [0.02, -3.55, 4, -0.18],
    [0.62, -3.45, 3, 0.32],
    [-0.65, -4.12, 3, 0.55],
    [-0.08, -4.08, 3, -0.26],
    [0.45, -4.15, 2, 0.42],
  ];
  for (const [px, pz, count, baseRot] of spillPiles) {
    for (let s = 0; s < count; s++) {
      spillSpecs.push([
        px + Math.sin(s * 2.1 + px) * 0.05,
        0.048 + s * 0.092,
        pz + Math.cos(s * 1.9 + pz) * 0.04,
        baseRot + (s % 2 ? 0.09 : -0.07),
      ]);
    }
  }

  const cashPileGroup = new THREE.Group();
  truck.add(cashPileGroup);

  const truckBundleGeo = createCashBundleBoxGeometry(0.35, 0.086, 0.19);
  const bigPalletInst = new THREE.InstancedMesh(truckBundleGeo, initialBundleMats, bigSpecs.length);
  const spillInst = new THREE.InstancedMesh(truckBundleGeo, initialBundleMats, spillSpecs.length);
  for (const inst of [bigPalletInst, spillInst]) {
    inst.castShadow = false;
    inst.receiveShadow = true;
    cashPileGroup.add(inst);
  }

  const dummy = new THREE.Object3D();
  bigSpecs.forEach(([cx, cy, cz, rotY], i) => {
    dummy.position.set(cx, cy, cz);
    dummy.rotation.set(0, rotY, 0);
    dummy.updateMatrix();
    bigPalletInst.setMatrixAt(i, dummy.matrix);
  });
  spillSpecs.forEach(([cx, cy, cz, rotY], i) => {
    dummy.position.set(cx, cy, cz);
    dummy.rotation.set(0, rotY, 0);
    dummy.updateMatrix();
    spillInst.setMatrixAt(i, dummy.matrix);
  });
  bigPalletInst.instanceMatrix.needsUpdate = true;
  spillInst.instanceMatrix.needsUpdate = true;

  // Blinkende Warnleuchten auf dem Dach
  const beaconMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    emissive: '#f59e0b',
    emissiveIntensity: 2.0,
  });
  const beaconL = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), beaconMat);
  beaconL.position.set(-0.95, 3.55, -1.65);
  const beaconR = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), beaconMat);
  beaconR.position.set(0.95, 3.55, -1.65);
  truck.add(beaconL, beaconR);

  batchStaticSubtree(truck, {
    exclude: new Set([
      leftDoorPivot,
      rightDoorPivot,
      cashPileGroup,
      hood,
      frontBumper,
      windshield,
      leftHeadlight,
      leftMirror,
      steamInst,
    ]),
    excludeMaterials: new Set([beaconMat, rightHeadlightMat]),
    freezeStatic: true,
  });

  function setDamaged(damaged) {
    const d = Boolean(damaged);
    windshield.material = d ? windshieldCrackedMat : windshieldIntactMat;
    leftHeadlight.material = d ? brokenHeadlightMat : headlightMat;
    if (d) {
      hood.position.set(0, 1.44, 5.22);
      hood.rotation.set(-0.14, 0, 0.08);
      frontBumper.position.set(0, 0.56, 5.86);
      frontBumper.rotation.set(0, 0.09, -0.11);
      leftMirror.position.set(-1.54, 1.98, 4.5);
      leftMirror.rotation.set(0.18, 0, 0.55);
      steamInst.visible = true;
    } else {
      hood.position.set(0, 1.32, 5.25);
      hood.rotation.set(0.08, 0, 0);
      frontBumper.position.set(0, 0.68, 5.88);
      frontBumper.rotation.set(0, 0, 0);
      leftMirror.position.set(-1.52, 2.15, 4.55);
      leftMirror.rotation.set(0, 0, 0);
      steamInst.visible = false;
      rightHeadlightMat.emissiveIntensity = 2.2;
    }
  }
  hood.castShadow = false;
  frontBumper.castShadow = false;
  leftHeadlight.castShadow = false;
  leftMirror.castShadow = false;
  windshield.castShadow = false;
  setDamaged(true);

  truck.userData = {
    beaconMat,
    rightHeadlightMat,
    steamInst,
    steamSeeds,
    setDamaged,
    leftDoorPivot,
    rightDoorPivot,
    cashPileGroup,
    bigPalletInst,
    spillInst,
    bigCount: bigSpecs.length,
    totalCashUnits: bigSpecs.length + spillSpecs.length,
  };
  return truck;
}

function createPoliceCruiserAssets() {
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.28, metalness: 0.32 });
  const blueMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.28, metalness: 0.42 });
  const neonStripeMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    emissive: '#eab308',
    emissiveIntensity: 0.35,
    roughness: 0.3,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.12,
    metalness: 0.65,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.8 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.22 });
  const bumperMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.5 });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fef08a',
    emissiveIntensity: 2.2,
  });

  // "POLIZEI" Motorhauben- & Seiten-Label
  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 256;
  labelCanvas.height = 64;
  const ctx = labelCanvas.getContext('2d');
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 256, 7);
  ctx.fillRect(0, 57, 256, 7);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 34px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('POLIZEI', 128, 33);
  const labelTex = new THREE.CanvasTexture(labelCanvas);
  labelTex.colorSpace = THREE.SRGBColorSpace;
  const labelMat = new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.3, metalness: 0.25 });

  return {
    whiteMat,
    blueMat,
    neonStripeMat,
    glassMat,
    tireMat,
    rimMat,
    bumperMat,
    headlightMat,
    labelMat,
    tireGeo: new THREE.CylinderGeometry(0.38, 0.38, 0.28, 16),
    rimGeo: new THREE.CylinderGeometry(0.22, 0.22, 0.3, 12),
    spokeGeo: new THREE.BoxGeometry(0.32, 0.38, 0.06),
  };
}

function buildPoliceCruiser(assets, startPos, startYaw) {
  const car = new THREE.Group();
  car.position.set(startPos.x, 0, startPos.z);
  car.rotation.y = startYaw;
  car.visible = false;

  // Chassis-Pivot für realistisches Brems-Nicken & Kurvenneigung
  const chassis = new THREE.Group();
  car.add(chassis);

  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.68, 4.7), assets.whiteMat);
  lowerBody.position.set(0, 0.66, 0);
  const blueStripe = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.28, 4.72), assets.blueMat);
  blueStripe.position.set(0, 0.72, 0);
  const yellowAccent = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.07, 4.74), assets.neonStripeMat);
  yellowAccent.position.set(0, 0.56, 0);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.66, 2.25), assets.whiteMat);
  cabin.position.set(0, 1.32, -0.18);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.56, 0.14), assets.glassMat);
  windshield.position.set(0, 1.32, 0.94);
  windshield.rotation.x = -0.34;
  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.52, 0.12), assets.glassMat);
  rearGlass.position.set(0, 1.32, -1.28);
  rearGlass.rotation.x = 0.28;
  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.48, 1.95), assets.glassMat);
  sideGlass.position.set(0, 1.33, -0.18);

  // POLIZEI-Schriftzug auf Motorhaube & Seiten
  const hoodSign = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.34), assets.labelMat);
  hoodSign.rotation.x = -Math.PI / 2;
  hoodSign.position.set(0, 1.015, 1.55);
  const leftSign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.34), assets.labelMat);
  leftSign.rotation.y = -Math.PI / 2;
  leftSign.position.set(-1.095, 0.72, -0.82);
  const rightSign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.34), assets.labelMat);
  rightSign.rotation.y = Math.PI / 2;
  rightSign.position.set(1.095, 0.72, -0.82);

  // Stoßfänger + Rammschutz vorne
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.34, 0.26), assets.bumperMat);
  frontBumper.position.set(0, 0.44, 2.38);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.32, 0.22), assets.bumperMat);
  rearBumper.position.set(0, 0.44, -2.36);

  // Scheinwerfer (+Z = vorne) & Rück-/Bremslichter (-Z = hinten)
  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: '#dc2626',
    emissive: '#ef4444',
    emissiveIntensity: 0.7,
  });
  for (const sx of [-0.74, 0.74]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.12), assets.headlightMat);
    hl.position.set(sx, 0.76, 2.34);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.2, 0.12), brakeLightMat);
    tl.position.set(sx, 0.76, -2.34);
    chassis.add(hl, tl);
  }

  // Bewegliche Vordertüren (Scharnier vorn bei z = +0.62, schwingen nach außen auf!)
  const leftDoorPivot = new THREE.Group();
  leftDoorPivot.position.set(-1.06, 0.82, 0.62);
  const leftDoorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.78, 1.18), assets.blueMat);
  leftDoorPanel.position.set(0, -0.08, -0.59);
  const leftDoorWindow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.96), assets.glassMat);
  leftDoorWindow.position.set(0.03, 0.48, -0.58);
  leftDoorPivot.add(leftDoorPanel, leftDoorWindow);

  const rightDoorPivot = new THREE.Group();
  rightDoorPivot.position.set(1.06, 0.82, 0.62);
  const rightDoorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.78, 1.18), assets.blueMat);
  rightDoorPanel.position.set(0, -0.08, -0.59);
  const rightDoorWindow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.96), assets.glassMat);
  rightDoorWindow.position.set(-0.03, 0.48, -0.58);
  rightDoorPivot.add(rightDoorPanel, rightDoorWindow);

  // Dach-Blaulichtbalken mit unabhängigen Emissive-Materialien
  const lightBarBase = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 0.36), assets.bumperMat);
  lightBarBase.position.set(0, 1.69, -0.1);
  const redBarMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#ef4444',
    emissiveIntensity: 2.6,
  });
  const blueBarMat = new THREE.MeshStandardMaterial({
    color: '#3b82f6',
    emissive: '#3b82f6',
    emissiveIntensity: 2.6,
  });
  const redBar = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.2, 0.32), redBarMat);
  redBar.position.set(-0.38, 1.82, -0.1);
  const blueBar = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.2, 0.32), blueBarMat);
  blueBar.position.set(0.38, 1.82, -0.1);

  chassis.add(
    lowerBody,
    blueStripe,
    yellowAccent,
    cabin,
    windshield,
    rearGlass,
    sideGlass,
    hoodSign,
    leftSign,
    rightSign,
    frontBumper,
    rearBumper,
    leftDoorPivot,
    rightDoorPivot,
    lightBarBase,
    redBar,
    blueBar,
  );

  // 4 einzeln drehende Räder mit sichtbaren Felgenspeichen
  const wheels = [];
  for (const [wx, wz] of [
    [-1.06, 1.42],
    [1.06, 1.42],
    [-1.06, -1.42],
    [1.06, -1.42],
  ]) {
    const wheelPivot = new THREE.Group();
    wheelPivot.position.set(wx, 0.38, wz);
    const tire = new THREE.Mesh(assets.tireGeo, assets.tireMat);
    tire.rotation.z = Math.PI / 2;
    const rim = new THREE.Mesh(assets.rimGeo, assets.rimMat);
    rim.rotation.z = Math.PI / 2;
    const spoke = new THREE.Mesh(assets.spokeGeo, assets.bumperMat);
    wheelPivot.add(tire, rim, spoke);
    batchStaticSubtree(wheelPivot, { freezeStatic: true });
    car.add(wheelPivot);
    wheels.push(wheelPivot);
  }

  for (const m of [lowerBody, cabin, leftDoorPanel, rightDoorPanel]) {
    m.castShadow = true;
    m.receiveShadow = true;
  }
  blueStripe.receiveShadow = true;
  frontBumper.receiveShadow = true;
  rearBumper.receiveShadow = true;

  batchStaticSubtree(chassis, {
    exclude: new Set([leftDoorPivot, rightDoorPivot]),
    excludeMaterials: new Set([redBarMat, blueBarMat, brakeLightMat]),
    freezeStatic: true,
  });
  car.userData = {
    chassis,
    wheels,
    leftDoorPivot,
    rightDoorPivot,
    redBarMat,
    blueBarMat,
    brakeLightMat,
    prevX: startPos.x,
    prevZ: startPos.z,
    screechPlayed: false,
    doorPlayed: false,
  };
  return car;
}

function buildCrashShards() {
  const group = new THREE.Group();

  // 1) 110 glitzernde 3D-Sicherheitsglasscherben als 1 InstancedMesh (kegelförmig durch die Einbruchszone!)
  const shardPositions = new Float32Array([
    0.0, 0.0, -0.18,
    0.16, 0.0, 0.12,
    -0.14, 0.0, 0.15,
    0.0, 0.032, -0.18,
    0.16, 0.032, 0.12,
    -0.14, 0.032, 0.15,
  ]);
  const shardGeo = new THREE.BufferGeometry();
  shardGeo.setAttribute('position', new THREE.BufferAttribute(shardPositions, 3));
  shardGeo.setIndex([
    0, 1, 2,
    3, 5, 4,
    0, 3, 1,
    1, 3, 4,
    1, 4, 2,
    2, 4, 5,
    2, 5, 0,
    0, 5, 3,
  ]);
  shardGeo.computeVertexNormals();

  const shardMat = new THREE.MeshStandardMaterial({
    color: '#d8f1ff',
    transparent: true,
    opacity: 0.72,
    roughness: 0.06,
    metalness: 0.4,
    side: THREE.DoubleSide,
  });
  const SHARD_COUNT = 110;
  const shardsInst = new THREE.InstancedMesh(shardGeo, shardMat, SHARD_COUNT);
  shardsInst.userData.noAO = true;
  shardsInst.castShadow = false;
  shardsInst.receiveShadow = false;

  const dummy = new THREE.Object3D();
  let seed = 9137;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < SHARD_COUNT; i++) {
    // Kegel von der Einschlagsstelle (-6.1, 11.4) bis zur Schleuderzone (-6.2, 5.2)
    const t = Math.pow(rand(), 0.85);
    const spread = 1.2 + t * 4.4;
    const sx = THREE.MathUtils.lerp(-6.1, -6.2, t) + (rand() - 0.5) * spread * 2;
    const sz = THREE.MathUtils.lerp(11.4, 5.2, t) + (rand() - 0.5) * 1.4;
    const scaleXZ = 0.35 + rand() * 1.25;
    const scaleY = 0.6 + rand() * 0.8;
    dummy.position.set(sx, 0.012 + rand() * 0.008, sz);
    dummy.rotation.set(
      (rand() - 0.5) * 0.14,
      rand() * Math.PI * 2,
      (rand() - 0.5) * 0.14,
    );
    dummy.scale.set(scaleXZ, scaleY, scaleXZ * (0.65 + rand() * 0.6));
    dummy.updateMatrix();
    shardsInst.setMatrixAt(i, dummy.matrix);
  }
  shardsInst.instanceMatrix.needsUpdate = true;
  group.add(shardsInst);

  // 2) Zwei dunkle Gummi-Bremsspuren bereits ab der Straße (z ≈ 21.0) über Bordstein bis zu den Van-Reifen
  const skidMat = new THREE.MeshBasicMaterial({
    color: '#18181b',
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const xOff of [-1.2, 1.2]) {
    const skidCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.3 + xOff, 0.02, 21.0),
      new THREE.Vector3(-3.9 + xOff, 0.02, 18.2),
      new THREE.Vector3(-4.5 + xOff, 0.02, 14.5),
      new THREE.Vector3(-5.6 + xOff * 0.96, 0.02, 11.1),
      new THREE.Vector3(-6.2 + xOff * 0.88, 0.02, 8.6),
      new THREE.Vector3(-6.5 + xOff * 0.72, 0.02, 6.2),
    ]);
    const pts = skidCurve.getPoints(14);
    const verts = [];
    const idx = [];
    const halfW = 0.22;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      const prev = pts[Math.max(0, i - 1)];
      const tx = next.x - prev.x;
      const tz = next.z - prev.z;
      const len = Math.hypot(tx, tz) || 1;
      const nx = (-tz / len) * halfW;
      const nz = (tx / len) * halfW;
      verts.push(p.x - nx, p.y, p.z - nz, p.x + nx, p.y, p.z + nz);
      if (i < pts.length - 1) {
        const b = i * 2;
        idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const skidGeo = new THREE.BufferGeometry();
    skidGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    skidGeo.setIndex(idx);
    const skid = new THREE.Mesh(skidGeo, skidMat);
    skid.userData.noAO = true;
    group.add(skid);
  }

  // 3) Abgerissener Aluminium-Eingangstürflügel auf dem Boden mit gesprungener Scheibe, Griff & Trittleiste
  const aluMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.82, roughness: 0.24 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#1b2b24', metalness: 0.55, roughness: 0.3 });
  const crackedPaneMat = new THREE.MeshStandardMaterial({
    map: makeCrackedGlassTexture(),
    transparent: true,
    opacity: 0.78,
    roughness: 0.12,
    metalness: 0.25,
    side: THREE.DoubleSide,
  });
  const fallenDoor = new THREE.Group();
  fallenDoor.position.set(-2.85, 0.06, 9.25);
  fallenDoor.rotation.set(0.04, 0.52, -0.05);
  const fPane = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.04, 2.52), crackedPaneMat);
  const fL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 2.68), aluMat);
  fL.position.x = -0.78;
  const fR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 2.68), aluMat);
  fR.position.x = 0.78;
  const fT = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.09, 0.14), aluMat);
  fT.position.z = -1.3;
  const fB = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.1, 0.24), trimMat);
  fB.position.z = 1.24;
  // Gebogener Edelstahl-Stoßgriff & Sicherheitsstreifen
  const fHandle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.85), aluMat);
  fHandle.position.set(-0.48, 0.09, -0.1);
  fHandle.rotation.y = 0.12;
  const fStripe = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.05, 0.1), trimMat);
  fStripe.position.set(0, 0.015, 0.02);
  fallenDoor.add(fPane, fL, fR, fT, fB, fHandle, fStripe);
  group.add(fallenDoor);

  for (const [dx, dz, len, ry, rz] of [
    [-7.9, 9.9, 2.0, 0.32, 0.05],
    [-4.7, 10.5, 1.55, -0.68, -0.04],
    [-3.15, 7.6, 1.25, 1.15, 0.04],
    [-8.6, 8.2, 0.95, 0.84, -0.03],
  ]) {
    const debris = new THREE.Mesh(new THREE.BoxGeometry(len, 0.075, 0.11), aluMat);
    debris.position.set(dx, 0.045, dz);
    debris.rotation.set(0.02, ry, rz);
    group.add(debris);
  }

  // 4) Gerissene Marmorfliesen & Steinstaub an der Einschlagsstelle
  const crackCanvas = document.createElement('canvas');
  crackCanvas.width = 256;
  crackCanvas.height = 256;
  const cctx = crackCanvas.getContext('2d');
  cctx.clearRect(0, 0, 256, 256);
  const dustGrad = cctx.createRadialGradient(128, 128, 8, 128, 128, 122);
  dustGrad.addColorStop(0, 'rgba(226,232,240,0.42)');
  dustGrad.addColorStop(0.65, 'rgba(203,213,225,0.16)');
  dustGrad.addColorStop(1, 'rgba(203,213,225,0)');
  cctx.fillStyle = dustGrad;
  cctx.fillRect(0, 0, 256, 256);
  cctx.strokeStyle = 'rgba(30,41,59,0.72)';
  cctx.lineWidth = 2.6;
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + 0.15;
    cctx.beginPath();
    cctx.moveTo(128, 128);
    cctx.lineTo(128 + Math.cos(a + 0.1) * 52, 128 + Math.sin(a + 0.1) * 52);
    cctx.lineTo(128 + Math.cos(a - 0.12) * 114, 128 + Math.sin(a - 0.12) * 114);
    cctx.stroke();
  }
  const crackFloorTex = new THREE.CanvasTexture(crackCanvas);
  crackFloorTex.colorSpace = THREE.SRGBColorSpace;
  const crackFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 3.8),
    new THREE.MeshBasicMaterial({ map: crackFloorTex, transparent: true, depthWrite: false }),
  );
  crackFloor.rotation.x = -Math.PI / 2;
  crackFloor.position.set(-6.2, 0.022, 9.8);
  crackFloor.userData.noAO = true;
  group.add(crackFloor);

  // 5) Dunkler Kühlmittel-/Ölfleck unter dem vorderen Motorblock (teilt transparent-Bucket mit Bremsspuren!)
  const oilMat = new THREE.MeshBasicMaterial({
    color: '#090d16',
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const oilMain = new THREE.Mesh(new THREE.CircleGeometry(0.95, 16), oilMat);
  oilMain.rotation.x = -Math.PI / 2;
  oilMain.scale.set(1.35, 0.88, 1);
  oilMain.position.set(-9.9, 0.024, 9.9);
  oilMain.userData.noAO = true;
  const oilSub = new THREE.Mesh(new THREE.CircleGeometry(0.45, 12), oilMat);
  oilSub.rotation.x = -Math.PI / 2;
  oilSub.position.set(-8.85, 0.024, 10.25);
  oilSub.userData.noAO = true;
  group.add(oilMain, oilSub);

  // 6) Verrutschte, leicht geknickte Eingangsmatte hinter der linken Tür
  const matSlipped = new THREE.Mesh(
    new THREE.BoxGeometry(2.85, 0.032, 1.95),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.96 }),
  );
  matSlipped.position.set(-6.4, 0.02, 10.45);
  matSlipped.rotation.set(0.01, 0.34, 0.015);
  group.add(matSlipped);

  // 7) Ausgebrochene Bordstein-Betonstücke (z = 18.2) & abgerissene schwarze Tür-Dichtungsgummis
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.92 });
  for (const [bx, bz, sx, sy, sz, ry] of [
    [-4.8, 17.85, 0.34, 0.14, 0.24, 0.5],
    [-5.35, 17.6, 0.26, 0.1, 0.2, 1.2],
    [-4.35, 17.45, 0.22, 0.12, 0.18, 2.1],
    [-5.1, 18.05, 0.42, 0.08, 0.26, 0.3],
  ]) {
    const chunk = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), concreteMat);
    chunk.position.set(bx, sy / 2, bz);
    chunk.rotation.set(0.06, ry, -0.05);
    group.add(chunk);
  }
  const sealMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.85 });
  for (const [gx, gz, len, ry] of [
    [-7.1, 10.6, 1.45, 0.82],
    [-5.2, 9.5, 1.15, -0.54],
  ]) {
    const seal = new THREE.Mesh(new THREE.BoxGeometry(len, 0.035, 0.06), sealMat);
    seal.position.set(gx, 0.025, gz);
    seal.rotation.y = ry;
    group.add(seal);
  }

  // 8) Umgekippter Deko-Kübel mit verschütteter Erde & gekippter Pflanze am rechten Rand des Durchbruchs
  const knockedPot = new THREE.Group();
  knockedPot.position.set(-3.45, 0.34, 9.95);
  knockedPot.rotation.set(0.12, -0.72, -1.48);
  const potBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.26, 0.68, 12),
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45 }),
  );
  const potPlant = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 0.95, 7),
    new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.78 }),
  );
  potPlant.position.y = 0.66;
  knockedPot.add(potBody, potPlant);
  group.add(knockedPot);

  const soilMat = new THREE.MeshStandardMaterial({ color: '#3f2e21', roughness: 0.95 });
  for (const [sx, sz, r] of [
    [-3.95, 9.55, 0.42],
    [-4.25, 9.85, 0.26],
  ]) {
    const soil = new THREE.Mesh(new THREE.CircleGeometry(r, 10), soilMat);
    soil.rotation.x = -Math.PI / 2;
    soil.position.set(sx, 0.026, sz);
    group.add(soil);
  }

  batchStaticSubtree(group, { exclude: new Set([fPane, crackFloor]), allowTransparent: true, freezeStatic: true });
  return group;
}

function buildRealisticOutdoors() {
  const group = new THREE.Group();

  // Architectural glass-and-steel mall entrance canopy overhang (24.4 m wide, posts at ±11.4 so truck crashes cleanly!)
  const canopyMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.6, roughness: 0.3 });
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(24.4, 0.32, 4.4), canopyMat);
  canopy.position.set(0, 5.05, 13.4);
  canopy.castShadow = true;
  group.add(canopy);
  for (const cx of [-11.4, 11.4]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 5.05, 14), canopyMat);
    post.position.set(cx, 2.525, 15.2);
    post.castShadow = true;
    group.add(post);
  }

  // Sicherheits-Poller am Vorplatz (z = 16.4): 4 dauerhaft aufrecht + 2 in der Unfallspur umgeknickt!
  const bollardMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.65, roughness: 0.32 });
  const bollardBandMat = new THREE.MeshStandardMaterial({ color: '#d4a843', metalness: 0.82, roughness: 0.24 });
  const addBollard = (target, x, bent = false) => {
    const b = new THREE.Group();
    b.position.set(x, 0, 16.4);
    if (bent) {
      b.rotation.set(-1.29, x < -6 ? 0.16 : -0.14, 0.08);
    }
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.92, 10), bollardMat);
    shaft.position.y = 0.46;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.1, 10), bollardBandMat);
    band.position.y = 0.78;
    b.add(shaft, band);
    target.add(b);
  };
  for (const bx of [-10.0, -1.8, 3.2, 6.8]) {
    addBollard(group, bx, false);
  }
  const intactBollards = new THREE.Group();
  const damagedBollards = new THREE.Group();
  for (const bx of [-7.2, -4.8]) {
    addBollard(intactBollards, bx, false);
    addBollard(damagedBollards, bx, true);
  }
  batchStaticSubtree(intactBollards, { freezeStatic: true });
  batchStaticSubtree(damagedBollards, { freezeStatic: true });
  intactBollards.visible = false;
  group.add(intactBollards, damagedBollards);
  group.userData = {
    intactBollards,
    damagedBollards,
    setBollardsDamaged(damaged) {
      intactBollards.visible = !damaged;
      damagedBollards.visible = Boolean(damaged);
    },
  };

  // Tiled warm-stone sidewalk + raised concrete curb (z = 11..18)
  const sidewalk = new THREE.Mesh(
    new THREE.PlaneGeometry(110, 7.2),
    new THREE.MeshStandardMaterial({ color: '#cbc4b6', roughness: 0.85 }),
  );
  sidewalk.rotation.x = -Math.PI / 2;
  sidewalk.position.set(0, -0.02, 14.6);
  sidewalk.receiveShadow = true;
  group.add(sidewalk);

  const curb = new THREE.Mesh(
    new THREE.BoxGeometry(110, 0.18, 0.35),
    new THREE.MeshStandardMaterial({ color: '#a8a29e', roughness: 0.8 }),
  );
  curb.position.set(0, 0.04, 18.2);
  group.add(curb);

  // Two-lane dark asphalt street (z = 18.2..30.2) with dashed center markings & crosswalk!
  const asphalt = new THREE.Mesh(
    new THREE.PlaneGeometry(130, 12.2),
    new THREE.MeshStandardMaterial({ color: '#2b303a', roughness: 0.9 }),
  );
  asphalt.rotation.x = -Math.PI / 2;
  asphalt.position.set(0, -0.04, 24.3);
  asphalt.receiveShadow = true;
  group.add(asphalt);

  const stripeMat = new THREE.MeshBasicMaterial({ color: '#f5f5f4' });
  for (let x = -48; x <= 48; x += 6.5) {
    if (Math.abs(x) < 4.5) continue; // leave crosswalk clear
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.22), stripeMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, -0.02, 24.3);
    group.add(dash);
  }
  // Crosswalk stripes right in front of the Mall entrance
  for (let z = 19.6; z <= 29.0; z += 1.45) {
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 0.62), stripeMat);
    bar.rotation.x = -Math.PI / 2;
    bar.position.set(0, -0.02, z);
    group.add(bar);
  }

  // Opposite sidewalk, lush lawn & parking lot (z = 30.4..68)
  const grassMat = new THREE.MeshStandardMaterial({ color: '#4d7c4f', roughness: 0.92 });
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(150, 56), grassMat);
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(0, -0.05, 58);
  group.add(lawn);

  const parkingLot = new THREE.Mesh(
    new THREE.PlaneGeometry(54, 14),
    new THREE.MeshStandardMaterial({ color: '#3b4250', roughness: 0.88 }),
  );
  parkingLot.rotation.x = -Math.PI / 2;
  parkingLot.position.set(0, -0.03, 38.2);
  group.add(parkingLot);

  for (let px = -22; px <= 22; px += 4.4) {
    const bayLine = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 5.4), stripeMat);
    bayLine.rotation.x = -Math.PI / 2;
    bayLine.position.set(px, -0.015, 35.8);
    group.add(bayLine);
  }

  // 3 colorful parked cars in the opposite parking lot
  const carColors = ['#b91c1c', '#1d4ed8', '#eab308'];
  const parkedCoords = [
    [-15.4, 35.6],
    [-6.6, 35.6],
    [11.0, 35.6],
  ];
  parkedCoords.forEach(([cx, cz], idx) => {
    const car = new THREE.Group();
    car.position.set(cx, 0, cz);
    const paint = new THREE.MeshStandardMaterial({ color: carColors[idx], roughness: 0.3, metalness: 0.45 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 4.1), paint);
    body.position.y = 0.62;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.56, 2.0), paint);
    roof.position.set(0, 1.2, -0.15);
    car.add(body, roof);
    group.add(car);
  });

  // Outdoor multi-canopy trees & street lamps along both sidewalks
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4423', roughness: 0.85 });
  const leafMatA = new THREE.MeshStandardMaterial({ color: '#2f6f3e', roughness: 0.8 });
  const leafMatB = new THREE.MeshStandardMaterial({ color: '#3f8a4c', roughness: 0.8 });
  const treeCoords = [
    [-16, 15.2],
    [-24, 16.0],
    [16, 15.2],
    [24, 16.0],
    [-28, 33.5],
    [-19, 44.5],
    [4, 46.0],
    [22, 43.5],
    [30, 33.0],
  ];
  for (let i = 0; i < treeCoords.length; i++) {
    const [tx, tz] = treeCoords[i];
    const tree = new THREE.Group();
    tree.position.set(tx, 0, tz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 2.8, 10), trunkMat);
    trunk.position.y = 1.4;
    const c1 = new THREE.Mesh(new THREE.SphereGeometry(1.65, 14, 12), i % 2 === 0 ? leafMatA : leafMatB);
    c1.position.y = 3.5;
    const c2 = new THREE.Mesh(new THREE.SphereGeometry(1.2, 12, 10), leafMatB);
    c2.position.set(0.8, 3.0, 0.4);
    const c3 = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 10), leafMatA);
    c3.position.set(-0.75, 3.1, -0.35);
    tree.add(trunk, c1, c2, c3);
    group.add(tree);
  }

  // Street lamps along the curb
  const poleMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.7, roughness: 0.3 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fef08a',
    emissiveIntensity: 0.8,
  });
  for (const lx of [-13, 13, -28, 28]) {
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0, 17.5);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 6.2, 10), poleMat);
    pole.position.y = 3.1;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.2), poleMat);
    arm.position.set(0, 6.1, 0.55);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.52), lampGlowMat);
    head.position.set(0, 6.02, 1.05);
    lamp.add(pole, arm, head);
    group.add(lamp);
  }

  // Distant city-skyline building silhouettes on the horizon (z = 56..68)
  const bldgColors = ['#94a3b8', '#7e8fa6', '#64748b', '#8798ad', '#738296'];
  const skylineSpecs = [
    [-44, 60, 11, 18, 8],
    [-31, 63, 12, 24, 9],
    [-17, 61, 10, 15, 8],
    [-4, 64, 13, 28, 10],
    [11, 62, 11, 20, 8],
    [25, 60, 12, 16, 9],
    [39, 63, 14, 25, 10],
  ];
  skylineSpecs.forEach(([bx, bz, bw, bh, bd], idx) => {
    const bldg = new THREE.Mesh(
      new THREE.BoxGeometry(bw, bh, bd),
      new THREE.MeshStandardMaterial({ color: bldgColors[idx % bldgColors.length], roughness: 0.85 }),
    );
    bldg.position.set(bx, bh / 2 - 0.1, bz);
    group.add(bldg);
  });

  // Dynamische Upgrade-Deko auf der Straße (Pylonen für policeDelay, Absperrung für trafficJam)
  const coneOrangeMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.45 });
  const coneWhiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 });
  const policeConesGroup = new THREE.Group();
  policeConesGroup.visible = false;
  const policeConeGeo = new THREE.ConeGeometry(0.24, 0.72, 6);
  const policeBandGeo = new THREE.CylinderGeometry(0.11, 0.16, 0.14, 6);
  for (const [cx, cz] of [
    [-11.5, 19.6],
    [-9.2, 20.4],
    [9.2, 20.4],
    [11.5, 19.6],
    [-12.8, 22.0],
    [12.8, 22.0],
  ]) {
    const cone = new THREE.Mesh(policeConeGeo, coneOrangeMat);
    cone.position.set(cx, 0.36, cz);
    const band = new THREE.Mesh(policeBandGeo, coneWhiteMat);
    band.position.set(cx, 0.42, cz);
    policeConesGroup.add(cone, band);
  }
  batchStaticSubtree(policeConesGroup, { freezeStatic: true });
  group.add(policeConesGroup);

  const barrierRedMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.4 });
  const jerseyMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.88 });
  const trafficJamBarrierGroup = new THREE.Group();
  trafficJamBarrierGroup.visible = false;
  for (const [bx, bz, rotY] of [
    [-16.0, 24.5, 0.18],
    [15.0, 21.5, -0.22],
  ]) {
    const bGroup = new THREE.Group();
    bGroup.position.set(bx, 0, bz);
    bGroup.rotation.y = rotY;
    const jersey = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.85, 0.6), jerseyMat);
    jersey.position.y = 0.425;
    const board = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.34, 0.12), barrierRedMat);
    board.position.y = 1.05;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.36, 0.14), coneWhiteMat);
    stripe.position.y = 1.05;
    bGroup.add(jersey, board, stripe);
    trafficJamBarrierGroup.add(bGroup);
  }
  batchStaticSubtree(trafficJamBarrierGroup, { freezeStatic: true });
  group.add(trafficJamBarrierGroup);

  group.userData.policeConesGroup = policeConesGroup;
  group.userData.trafficJamBarrierGroup = trafficJamBarrierGroup;

  return group;
}

function makeSlotReelStripTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#faf6eb';
  ctx.fillRect(0, 0, 128, 512);

  const symbols = ['7', 'SPEZI', 'UE', 'GOLD', '7', 'SPEZI', 'UE', 'GOLD'];
  const colors = ['#dc2626', '#f97316', '#14422f', '#ca8a04'];
  symbols.forEach((sym, i) => {
    const y = i * 64;
    ctx.strokeStyle = '#d6cfc0';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, y + 4, 120, 56);
    ctx.fillStyle = colors[i % colors.length];
    ctx.font = sym.length > 2 ? '900 26px Georgia, serif' : '900 38px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sym, 64, y + 32);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBreakRoomSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#143326';
  ctx.fillRect(0, 0, 1024, 192);
  drawSpeziSunsetWaves(ctx, 18, 18, 160, 156);
  ctx.strokeStyle = '#d4a843';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 1004, 172);

  ctx.fillStyle = '#f7f3e8';
  ctx.font = '900 54px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('☕ THOMAS’ PAUSENRAUM', 580, 74);

  ctx.fillStyle = '#fde68a';
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText('NUR FÜR THOMAS • SPEZI-ZONE', 580, 134);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeEmployeeOfMonthTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f7f3e8';
  ctx.fillRect(0, 0, 384, 512);
  ctx.strokeStyle = '#14422f';
  ctx.lineWidth = 14;
  ctx.strokeRect(18, 18, 348, 476);
  ctx.strokeStyle = '#d4a843';
  ctx.lineWidth = 5;
  ctx.strokeRect(32, 32, 320, 448);

  ctx.fillStyle = '#14422f';
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MITARBEITER', 192, 86);
  ctx.fillText('DES MONATS', 192, 120);

  // Stilisierte Spezi-Dose & Stern
  drawSpeziSunsetWaves(ctx, 112, 160, 160, 130);
  ctx.fillStyle = '#1c1330';
  ctx.font = '900 40px Georgia, serif';
  ctx.fillText('THOMAS', 192, 354);

  ctx.fillStyle = '#b45309';
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText('42 PAUSEN / RUN', 192, 404);
  ctx.fillStyle = '#475569';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('„Kurz Spezi…“', 192, 442);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildThomasBreakRoom(glassMat, trimMat, brassTrimMat) {
  const group = new THREE.Group();
  const minX = 13.15;
  const maxX = 17.85;
  const minZ = -22.4;
  const maxZ = -15.6;
  const midX = (minX + maxX) / 2;
  const midZ = (minZ + maxZ) / 2;
  const depthX = maxX - minX;
  const widthZ = maxZ - minZ;
  const height = 3.45;

  const woodFloorMat = new THREE.MeshStandardMaterial({ color: '#8f6239', roughness: 0.62 });
  const wallMat = new THREE.MeshStandardMaterial({ color: '#efe9dc', roughness: 0.72 });
  const couchMat = new THREE.MeshStandardMaterial({ color: '#14422f', roughness: 0.78 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: '#d4a843', roughness: 0.7 });
  const woodDarkMat = new THREE.MeshStandardMaterial({ color: '#5c3b20', roughness: 0.55 });
  const fridgeMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.55, roughness: 0.25 });
  const fridgeGlowMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#f97316',
    emissiveIntensity: 0.9,
  });
  const ceilLightMat = new THREE.MeshStandardMaterial({
    color: '#fffbeb',
    emissive: '#fde68a',
    emissiveIntensity: 0.9,
  });

  // Holzboden, Innenwände & warme Decke
  const floor = new THREE.Mesh(new THREE.BoxGeometry(depthX, 0.1, widthZ), woodFloorMat);
  floor.position.set(midX, 0.05, midZ);
  floor.receiveShadow = true;
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(depthX, 0.14, widthZ), wallMat);
  ceiling.position.set(midX, height, midZ);
  const ceilLamp = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.06, 3.8), ceilLightMat);
  ceilLamp.position.set(midX, height - 0.09, midZ);
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, height, widthZ), wallMat);
  backWall.position.set(maxX, height / 2, midZ);
  const northWall = new THREE.Mesh(new THREE.BoxGeometry(depthX, height, 0.24), wallMat);
  northWall.position.set(midX, height / 2, minZ);
  const southWall = new THREE.Mesh(new THREE.BoxGeometry(depthX, height, 0.24), wallMat);
  southWall.position.set(midX, height / 2, maxZ);
  group.add(floor, ceiling, ceilLamp, backWall, northWall, southWall);

  // Verglaste Front zur Mall (x = 13.15): niedrige Brüstung + Sichtfenster + 2,4 m offene Tür (-20.2..-17.8)
  const breakGlassParts = [];
  for (const [z1, z2] of [
    [minZ, -20.2],
    [-17.8, maxZ],
  ]) {
    const segW = z2 - z1;
    const cz = (z1 + z2) / 2;
    const kneeWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.95, segW), wallMat);
    kneeWall.position.set(minX, 0.475, cz);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, segW + 0.06), brassTrimMat);
    sill.position.set(minX, 0.97, cz);
    breakGlassParts.push({
      geometry: new THREE.BoxGeometry(0.08, height - 1.0, segW),
      color: '#ffffff',
      position: [minX, 1.0 + (height - 1.0) / 2, cz],
    });
    group.add(kneeWall, sill);
  }
  const mergedBreakGlass = new THREE.Mesh(mergeColoredParts(breakGlassParts), glassMat);
  for (const p of breakGlassParts) p.geometry.dispose();
  group.add(mergedBreakGlass);
  for (const pz of [-20.2, -17.8]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, height, 0.16), trimMat);
    post.position.set(minX, height / 2, pz);
    group.add(post);
  }

  // Leuchtschild über der offenen Pausenraum-Tür
  const signBox = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.15, 6.2), trimMat);
  signBox.position.set(13.02, height + 0.72, midZ);
  const signFace = new THREE.Mesh(
    new THREE.PlaneGeometry(6.0, 1.0),
    new THREE.MeshBasicMaterial({ map: makeBreakRoomSignTexture() }),
  );
  signFace.rotation.y = -Math.PI / 2;
  signFace.position.set(12.88, height + 0.72, midZ);
  group.add(signBox, signFace);

  // Smaragdgrüne Couch an der Rückwand + 2 Kissen
  const couchSeat = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.44, 2.75, 2, 0.08), couchMat);
  couchSeat.position.set(17.0, 0.28, -19.6);
  const couchBack = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.72, 2.75, 2, 0.06), couchMat);
  couchBack.position.set(17.36, 0.72, -19.6);
  const armN = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.56, 0.22, 1, 0.05), couchMat);
  armN.position.set(17.0, 0.48, -20.88);
  const armS = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.56, 0.22, 1, 0.05), couchMat);
  armS.position.set(17.0, 0.48, -18.32);
  const pillow1 = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.34, 0.44, 1, 0.06), cushionMat);
  pillow1.position.set(17.16, 0.68, -20.42);
  pillow1.rotation.z = 0.22;
  const pillow2 = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.34, 0.44, 1, 0.06), cushionMat);
  pillow2.position.set(17.16, 0.68, -18.78);
  pillow2.rotation.z = 0.22;
  group.add(couchSeat, couchBack, armN, armS, pillow1, pillow2);

  // Holztisch mit Spezi-Dose & Kaffeetasse (leicht nach innen gerückt für freien Türbereich)
  const tableTop = new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.08, 1.44, 1, 0.025), woodDarkMat);
  tableTop.position.set(15.45, 0.54, -19.6);
  for (const [lx, lz] of [
    [-0.31, -0.62],
    [0.31, -0.62],
    [-0.31, 0.62],
    [0.31, 0.62],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), trimMat);
    leg.position.set(15.45 + lx, 0.25, -19.6 + lz);
    group.add(leg);
  }
  const speziCan = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.18, 10),
    new THREE.MeshStandardMaterial({ color: '#f97316', metalness: 0.5, roughness: 0.28 }),
  );
  speziCan.position.set(15.4, 0.67, -19.35);
  const mug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.055, 0.13, 10),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 }),
  );
  mug.position.set(15.54, 0.645, -19.85);
  group.add(tableTop, speziCan, mug);

  // Beleuchteter Spezi-Kühlschrank & kompakte Spezi-Kiste
  const fridgeBody = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.88, 0.86), fridgeMat);
  fridgeBody.position.set(16.9, 0.94, -16.6);
  const fridgeFront = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.55, 0.7), fridgeGlowMat);
  fridgeFront.position.set(16.5, 1.0, -16.6);
  const crateTex = makeSpeziCrateSideTexture();
  const crateMat = new THREE.MeshStandardMaterial({ map: crateTex, roughness: 0.45 });
  const speziCrate = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.42, 0.54), crateMat);
  speziCrate.position.set(15.8, 0.26, -16.5);
  group.add(fridgeBody, fridgeFront, speziCrate);

  // Kleine Kaffeebar/Theke mit Kaffeemaschine
  const counter = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.9, 0.66, 2, 0.045), woodDarkMat);
  counter.position.set(14.4, 0.45, -16.2);
  const coffeeMachine = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.32), fridgeMat);
  coffeeMachine.position.set(14.4, 1.11, -16.2);
  const coffeeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.06), brassTrimMat);
  coffeeGlow.position.set(14.4, 1.16, -16.38);
  group.add(counter, coffeeMachine, coffeeGlow);

  // Gerahmtes „Mitarbeiter des Monats: Thomas“-Poster an der Rückwand
  const posterFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.38, 1.06), brassTrimMat);
  posterFrame.position.set(17.68, 2.05, -19.6);
  const posterFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.94, 1.26),
    new THREE.MeshBasicMaterial({ map: makeEmployeeOfMonthTexture() }),
  );
  posterFace.rotation.y = -Math.PI / 2;
  posterFace.position.set(17.62, 2.05, -19.6);
  group.add(posterFrame, posterFace);

  return group;
}

function buildSecretSlotChamber() {
  const group = new THREE.Group();
  // Hidden golden parlor right behind the pass-through Huebenthaler poster at x = -13.0, z = -30.0!
  const cx = -15.6;
  const cz = -30.0;

  const velvetMat = new THREE.MeshStandardMaterial({ color: '#4c1121', roughness: 0.85 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#2b1b14', roughness: 0.55 });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#d4a843',
    metalness: 0.88,
    roughness: 0.2,
  });

  // Floor carpet & ceiling (großzügig für Slotmachine + Mall-Kaufvertrag-Pult!)
  const floor = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.12, 5.4), velvetMat);
  floor.position.set(cx, 0.04, cz);
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.16, 5.4), darkWoodMat);
  ceil.position.set(cx, 3.6, cz);
  group.add(floor, ceil);

  // Back wall (-X) and side walls (±Z)
  const backW = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.6, 5.4), darkWoodMat);
  backW.position.set(-18.3, 1.8, cz);
  const sideN = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.6, 0.24), darkWoodMat);
  sideN.position.set(cx, 1.8, cz - 2.65);
  const sideS = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.6, 0.24), darkWoodMat);
  sideS.position.set(cx, 1.8, cz + 2.65);
  group.add(backW, sideN, sideS);

  // Emissives Decken-Lichtpanel in der Geheimkammer (spart ein permanentes PointLight auf jedem Mall-Pixel!)
  const roomLightPanel = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.08, 2.6),
    new THREE.MeshStandardMaterial({
      color: '#fef3c7',
      emissive: '#fde68a',
      emissiveIntensity: 1.8,
      roughness: 0.2,
    }),
  );
  roomLightPanel.position.set(-15.8, 3.44, cz);
  group.add(roomLightPanel);

  // Classic Brass & Emerald 3D Slotmachine facing +X (südliche Hälfte der Kammer)
  const machine = new THREE.Group();
  machine.position.set(-16.9, 0, -29.0);
  machine.rotation.y = Math.PI / 2;

  const cabMat = new THREE.MeshStandardMaterial({
    color: '#14422f',
    metalness: 0.45,
    roughness: 0.28,
  });
  const baseCab = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.35, 1.05), cabMat);
  baseCab.position.y = 1.18;
  const brassTrim = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.14, 1.14), brassMat);
  brassTrim.position.y = 2.38;
  const marquee = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.48, 0.82),
    new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#d4a843',
      emissiveIntensity: 0.85,
      roughness: 0.25,
    }),
  );
  marquee.position.set(0, 2.66, 0);
  machine.add(baseCab, brassTrim, marquee);

  // 3 spinning 3D reel cylinders
  const reelTex = makeSlotReelStripTexture();
  const reelMat = new THREE.MeshStandardMaterial({ map: reelTex, roughness: 0.35 });
  const reels = [];
  for (const rx of [-0.42, 0, 0.42]) {
    const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.34, 24), reelMat);
    reel.rotation.z = Math.PI / 2;
    reel.position.set(rx, 1.62, 0.38);
    machine.add(reel);
    reels.push(reel);
  }

  // Brass lever arm on right side of machine
  const leverPivot = new THREE.Group();
  leverPivot.position.set(0.82, 1.38, 0.1);
  const leverStick = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.65, 10), brassMat);
  leverStick.position.y = 0.32;
  const leverKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 14),
    new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.2, metalness: 0.35 }),
  );
  leverKnob.position.y = 0.66;
  leverPivot.add(leverStick, leverKnob);
  machine.add(leverPivot);

  group.add(machine);

  // Subtle golden interaction ring for Slotmachine
  const slotRing = makeZoneRing('#d4a843', WORLD_CONFIG.slotZone.radius);
  slotRing.position.set(WORLD_CONFIG.slotZone.x, 0, WORLD_CONFIG.slotZone.z);
  group.add(slotRing);

  // Geheimes Mall-Übernahme-Vertragspult (nördliche Hälfte der Kammer)
  const lectern = new THREE.Group();
  lectern.position.set(-16.8, 0, -31.1);
  lectern.rotation.y = Math.PI / 2;
  const pedBase = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 0.72), brassMat);
  pedBase.position.y = 0.07;
  const pedColumn = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.12, 0.42), darkWoodMat);
  pedColumn.position.y = 0.68;
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.12, 0.78), darkWoodMat);
  deskTop.position.set(0, 1.28, 0.04);
  deskTop.rotation.x = 0.26;
  const contractPaper = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.03, 0.48),
    new THREE.MeshStandardMaterial({
      color: '#fef3c7',
      emissive: '#f59e0b',
      emissiveIntensity: 0.45,
      roughness: 0.35,
    }),
  );
  contractPaper.position.set(0, 1.35, 0.05);
  contractPaper.rotation.x = 0.26;
  const dealSealMat = new THREE.MeshStandardMaterial({
    color: '#d4a843',
    emissive: '#d4a843',
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.65,
  });
  const waxSeal = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 16), dealSealMat);
  waxSeal.position.set(0.16, 1.38, 0.14);
  waxSeal.rotation.x = 0.26;
  lectern.add(pedBase, pedColumn, deskTop, contractPaper, waxSeal);
  group.add(lectern);

  const dealRing = makeZoneRing('#34b87f', WORLD_CONFIG.secretDealZone.radius);
  dealRing.position.set(WORLD_CONFIG.secretDealZone.x, 0, WORLD_CONFIG.secretDealZone.z);
  group.add(dealRing);

  enableShadows(machine, true, true);
  enableShadows(lectern, true, true);
  group.userData = { reels, leverPivot, slotRing, dealRing, dealSealMat, contractPaper };
  return group;
}

function buildRelicFolderMesh(relic) {
  const group = new THREE.Group();
  group.position.set(relic.x, relic.y, relic.z);

  const folderGroup = new THREE.Group();
  folderGroup.position.y = 0.92;
  const coverMat = new THREE.MeshStandardMaterial({
    color: '#d4a843',
    emissive: '#b8892e',
    emissiveIntensity: 0.55,
    metalness: 0.65,
    roughness: 0.25,
  });
  const folder = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.68, 0.1), coverMat);
  const paperEdge = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.62, 0.115),
    new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.4 }),
  );
  const seal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.125, 16),
    new THREE.MeshStandardMaterial({
      color: '#dc2626',
      emissive: '#ef4444',
      emissiveIntensity: 0.6,
      roughness: 0.3,
    }),
  );
  seal.rotation.x = Math.PI / 2;
  folderGroup.add(folder, paperEdge, seal);
  group.add(folderGroup);

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.48, 2.2, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#fde047',
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  beam.position.y = 1.1;
  group.add(beam);

  const ring = makeZoneRing('#facc15', 1.1);
  group.add(ring);

  group.userData = { relic, folderGroup, ring };
  return group;
}

function buildFlashSaleBeacon() {
  const group = new THREE.Group();
  group.visible = false;

  const outerHalo = new THREE.Mesh(
    new THREE.RingGeometry(2.6, 3.25, 36),
    new THREE.MeshBasicMaterial({
      color: '#f472b6',
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  outerHalo.rotation.x = -Math.PI / 2;
  outerHalo.position.y = 0.08;

  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(2.7, 2.9, 3.8, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  pillar.position.y = 1.95;

  const orb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.42, 0),
    new THREE.MeshStandardMaterial({
      color: '#fde047',
      emissive: '#f472b6',
      emissiveIntensity: 1.5,
      metalness: 0.6,
      roughness: 0.2,
    }),
  );
  orb.position.y = 2.85;

  group.add(outerHalo, pillar, orb);
  group.userData = { outerHalo, pillar, orb };
  return group;
}

function buildAtriumFountain() {
  const group = new THREE.Group();
  group.position.set(0, 0, -34.5);

  // Higher-Poly 32-segment marble fountain with 8 parabolic water spray arcs!
  const marbleMat = new THREE.MeshStandardMaterial({
    color: '#f1f5f9',
    roughness: 0.18,
    metalness: 0.12,
  });
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.35, 0.72, 32), marbleMat);
  basin.position.y = 0.36;
  const basinLip = new THREE.Mesh(new THREE.TorusGeometry(2.14, 0.12, 12, 40), marbleMat);
  basinLip.rotation.x = Math.PI / 2;
  basinLip.position.y = 0.72;
  group.add(basin, basinLip);

  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(1.96, 1.96, 0.12, 32),
    new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.85,
      roughness: 0.08,
    }),
  );
  water.position.y = 0.7;
  group.add(water);

  // 8 parabolic glowing water arcs arching into the pool!
  const arcWaterMat = new THREE.MeshStandardMaterial({
    color: '#e0f2fe',
    emissive: '#38bdf8',
    emissiveIntensity: 1.2,
    transparent: true,
    opacity: 0.78,
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const jetCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.48, 1.72, Math.sin(a) * 0.48),
      new THREE.Vector3(Math.cos(a) * 1.15, 2.05, Math.sin(a) * 1.15),
      new THREE.Vector3(Math.cos(a) * 1.65, 0.74, Math.sin(a) * 1.65),
    ]);
    const jet = new THREE.Mesh(new THREE.TubeGeometry(jetCurve, 12, 0.035, 8, false), arcWaterMat);
    group.add(jet);
  }

  const jetRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.22, 0.05, 10, 40),
    new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      emissive: '#38bdf8',
      emissiveIntensity: 1.5,
    }),
  );
  jetRing.rotation.x = Math.PI / 2;
  jetRing.position.y = 0.8;
  group.add(jetRing);

  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 1.55, 24), marbleMat);
  pillar.position.y = 1.32;
  group.add(pillar);

  // Gestufter Messing-Drehsockel oben auf der Marmorsäule (kein Marmor-Clipping!)
  const pedestalBrassMat = new THREE.MeshStandardMaterial({
    color: '#c49a3c',
    metalness: 0.86,
    roughness: 0.22,
  });
  const capitalPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.44, 0.12, 16), marbleMat);
  capitalPlate.position.y = 2.14;
  const turntableBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.42, 0.1, 16),
    pedestalBrassMat,
  );
  turntableBase.position.y = 2.25;
  group.add(capitalPlate, turntableBase);

  const coinRimMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    metalness: 0.92,
    roughness: 0.14,
    emissive: '#ca8a04',
    emissiveIntensity: 0.45,
  });
  const coinFaceTex = makeUECoinTexture();
  const coinFaceMat = new THREE.MeshStandardMaterial({
    map: coinFaceTex,
    metalness: 0.72,
    roughness: 0.22,
    emissive: '#a16207',
    emissiveIntensity: 0.28,
  });

  // Rotierende Einheit: Drehachse + U-Fassung + Riesen-Huebenthaler-Münze bündig auf y = 2.44 m
  const coinAssembly = new THREE.Group();
  const spindle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.1, 0.18, 10),
    pedestalBrassMat,
  );
  spindle.position.y = 2.38;
  const cradleBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.24), pedestalBrassMat);
  cradleBase.position.y = 2.46;
  const cradleCheekGeo = new THREE.BoxGeometry(0.3, 0.14, 0.04);
  const cradleFront = new THREE.Mesh(cradleCheekGeo, pedestalBrassMat);
  cradleFront.position.set(0, 2.52, 0.115);
  const cradleBack = new THREE.Mesh(cradleCheekGeo, pedestalBrassMat);
  cradleBack.position.set(0, 2.52, -0.115);
  const coin = new THREE.Mesh(
    new THREE.CylinderGeometry(1.02, 1.02, 0.2, 32),
    [coinRimMat, coinFaceMat, coinFaceMat],
  );
  coin.rotation.order = 'YXZ';
  coin.rotation.x = Math.PI / 2;
  coin.position.y = 3.46;
  coinAssembly.add(spindle, cradleBase, cradleFront, cradleBack, coin);
  group.add(coinAssembly);

  const jet = group.children; // water jets & glow ring don't cast shadows
  enableShadows(group, true, true);
  for (let i = 0; i < jet.length; i++) {
    const c = jet[i];
    if (c.material?.transparent || c === jetRing) {
      c.castShadow = false;
    }
  }
  coin.castShadow = false;
  spindle.castShadow = false;
  cradleBase.castShadow = false;
  cradleFront.castShadow = false;
  cradleBack.castShadow = false;
  group.userData = { coin: coinAssembly, jetRing };
  return group;
}

function makeTerminalScreenTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f5efe0';
  ctx.fillRect(0, 0, 512, 384);

  ctx.strokeStyle = '#14422f';
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, 488, 360);
  ctx.strokeStyle = '#b8892e';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 464, 336);

  ctx.fillStyle = '#14422f';
  ctx.fillRect(42, 38, 428, 56);
  ctx.fillStyle = '#f8f5ec';
  ctx.font = '900 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('UPGRADE-TERMINAL', 256, 66);

  ctx.fillStyle = '#8a621c';
  ctx.font = '800 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('SKILLTREE • CASHBACK & KRONKORKEN', 256, 134);

  ctx.fillStyle = '#1c1917';
  ctx.font = '700 21px system-ui, -apple-system, sans-serif';
  ctx.fillText('Komfort & Tempo  •  Kasse & Bonus', 256, 194);
  ctx.fillText('Kraft & Turbo  •  Automation & Crew', 256, 238);

  ctx.fillStyle = '#14422f';
  ctx.font = '900 27px system-ui, -apple-system, sans-serif';
  ctx.fillText('[F] / [U] ÖFFNEN', 256, 316);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildUpgradeTerminal() {
  const group = new THREE.Group();
  // Rechts neben dem Transporter, mit Front-Display sauber Richtung Rolltreppen & Mittelgang gedreht!
  group.position.set(7.2, 0, 5.1);
  group.rotation.y = -2.44;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: '#14422f',
    metalness: 0.45,
    roughness: 0.28,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#d4a843',
    metalness: 0.86,
    roughness: 0.2,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.24, 24), bodyMat);
  base.position.y = 0.12;
  const column = new THREE.Mesh(new RoundedBoxGeometry(0.96, 2.35, 0.56, 2, 0.07), bodyMat);
  column.position.y = 1.32;
  group.add(base, column);

  const screenTex = makeTerminalScreenTexture();
  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissive: '#ffffff',
    emissiveMap: screenTex,
    emissiveIntensity: 0.22,
    roughness: 0.25,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.88), screenMat);
  screen.position.set(0, 1.72, 0.34);
  screen.rotation.x = -0.18;
  group.add(screen);

  const screenFrame = new THREE.Mesh(new RoundedBoxGeometry(1.26, 0.96, 0.08, 1, 0.03), trimMat);
  screenFrame.position.set(0, 1.72, 0.29);
  screenFrame.rotation.x = -0.18;
  group.add(screenFrame);

  const beaconMat = new THREE.MeshStandardMaterial({
    color: '#d4a843',
    emissive: '#d4a843',
    emissiveIntensity: 0.85,
  });
  const beacon = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.92, 8, 14), beaconMat);
  beacon.rotation.z = Math.PI / 2;
  beacon.position.set(0, 2.62, 0);
  group.add(beacon);

  enableShadows(group, true, true);
  group.userData = { beaconMat };
  return group;
}

function buildGoldCaseBriefcase() {
  const group = new THREE.Group();
  group.visible = false;

  const caseMat = new THREE.MeshStandardMaterial({
    color: '#eab308',
    metalness: 0.9,
    roughness: 0.16,
    emissive: '#b45309',
    emissiveIntensity: 0.42,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: '#14422f',
    metalness: 0.5,
    roughness: 0.25,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.52, 0.28), caseMat);
  body.position.y = 0.72;
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.79, 0.12, 0.31), accentMat);
  band.position.y = 0.72;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.032, 8, 16, Math.PI), accentMat);
  handle.position.y = 1.02;
  group.add(body, band, handle);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.055, 10, 36),
    new THREE.MeshBasicMaterial({ color: '#facc15' }),
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 0.12;
  group.add(halo);

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.68, 7.2, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#fde047',
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  beam.position.y = 3.6;
  group.add(beam);

  group.userData = { body, band, handle, halo, beam };
  return group;
}

function buildDaylightClouds() {
  const clouds = new THREE.Group();
  const cloudMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.88,
  });
  const cloudCenters = [
    [-16, 15, 28, 1.3],
    [6, 17, 34, 1.5],
    [22, 14, 29, 1.1],
    [-4, 19, -76, 1.8],
    [18, 18, -72, 1.4],
  ];
  for (const [cx, cy, cz, sc] of cloudCenters) {
    const c = new THREE.Group();
    c.position.set(cx, cy, cz);
    for (const [px, py, pz, r] of [
      [0, 0, 0, 2.2],
      [-2.1, -0.4, 0.3, 1.6],
      [2.2, -0.3, -0.2, 1.7],
      [0.8, 0.7, 0.2, 1.5],
    ]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r * sc, 14, 10), cloudMat);
      puff.position.set(px * sc, py * sc, pz * sc);
      c.add(puff);
    }
    clouds.add(c);
  }
  batchStaticSubtree(clouds, { allowTransparent: true, freezeStatic: false });
  return clouds;
}

function buildChandelier(zPos) {
  const group = new THREE.Group();
  group.position.set(0, WORLD_CONFIG.ceilingY - 1.9, zPos);

  // Verlängerte Aufhängestange bis bündig an den Firstträger des Satteldach-Oberlichts (y = ceilingY + 3.05)
  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 5.0, 8),
    new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.85, roughness: 0.2 }),
  );
  rod.position.y = 2.5;
  group.add(rod);

  const outerHalo = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.09, 12, 48),
    new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#facc15',
      emissiveIntensity: 1.45,
    }),
  );
  outerHalo.rotation.x = Math.PI / 2;
  group.add(outerHalo);

  const innerHalo = new THREE.Mesh(
    new THREE.TorusGeometry(1.5, 0.07, 10, 36),
    new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      emissive: '#38bdf8',
      emissiveIntensity: 1.35,
    }),
  );
  innerHalo.rotation.x = Math.PI / 2;
  innerHalo.position.y = -0.45;
  group.add(innerHalo);

  return group;
}

/**
 * 7 individuell handdesignte, reine Laden-Markenschilder OHNE Spiel-Infos (/Sek., EG/OG, Tier):
 * Jeder Laden trägt sein eigenes authentisches Kaufhaus-Logo, Farbsystem & Markendesign!
 */
function makeShopBrandSignTexture(shop) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 288;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const W = 1024;
  const H = 288;
  ctx.clearRect(0, 0, W, H);

  const drawCornerBrackets = (color, inset = 22, len = 26, lw = 3) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    const pts = [
      [inset, inset + len, inset, inset, inset + len, inset],
      [W - inset - len, inset, W - inset, inset, W - inset, inset + len],
      [inset, H - inset - len, inset, H - inset, inset + len, H - inset],
      [W - inset - len, H - inset, W - inset, H - inset, W - inset, H - inset - len],
    ];
    for (const [x1, y1, x2, y2, x3, y3] of pts) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x3, y3);
      ctx.stroke();
    }
    ctx.restore();
  };

  if (shop.id === 'kiosk') {
    // 1. Kiosk & Süßigkeiten: Tief-Marine + edle Sunset-Akzentkante + Spezi-Emblem links + Lollipop rechts
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0a2540');
    bg.addColorStop(0.55, '#0f3c61');
    bg.addColorStop(1, '#102a43');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Feine Markisen-Akzentleiste oben
    const topBar = ctx.createLinearGradient(0, 0, W, 0);
    topBar.addColorStop(0, '#dc2626');
    topBar.addColorStop(0.38, '#f97316');
    topBar.addColorStop(0.7, '#facc15');
    topBar.addColorStop(1, '#0284c7');
    ctx.fillStyle = topBar;
    ctx.fillRect(0, 0, W, 14);
    ctx.fillRect(0, H - 14, W, 14);

    // Spezi-Sunset-Plakette links
    ctx.save();
    ctx.fillStyle = '#fef9ee';
    ctx.beginPath();
    ctx.roundRect(42, 62, 108, 164, 18);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(52, 72, 88, 144, 12);
    ctx.clip();
    drawSpeziSunsetWaves(ctx, 52, 72, 88, 144);
    ctx.restore();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(42, 62, 108, 164, 18);
    ctx.stroke();

    // Minimalistisches Lollipop-Siegel rechts
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(924, 168);
    ctx.lineTo(924, 226);
    ctx.stroke();
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.arc(924, 128, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(924, 128, 22, 0, Math.PI * 1.5);
    ctx.stroke();

    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.font = '900 66px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KIOSK & SÜẞIGKEITEN', 534, 126, 680);
    ctx.fillStyle = '#fffbeb';
    ctx.fillText('KIOSK & SÜẞIGKEITEN', 532, 122, 680);

    ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(212, 168);
    ctx.lineTo(852, 168);
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('SNACKS   •   LIMONADE   •   GÖTTERTRUNK', 532, 208);
  } else if (shop.id === 'sneaker') {
    // 2. Sneaker-Store: Urban Carbon + schräge Signal-Orange-Sektion + High-Top-Emblem
    ctx.fillStyle = '#111216';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(246, 0);
    ctx.lineTo(176, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fdba74';
    ctx.beginPath();
    ctx.moveTo(260, 0);
    ctx.lineTo(278, 0);
    ctx.lineTo(208, H);
    ctx.lineTo(190, H);
    ctx.closePath();
    ctx.fill();

    // Sneaker-Silhouette
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(38, 174);
    ctx.lineTo(62, 92);
    ctx.lineTo(106, 92);
    ctx.lineTo(118, 132);
    ctx.lineTo(172, 146);
    ctx.quadraticCurveTo(192, 162, 178, 182);
    ctx.lineTo(38, 182);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#111216';
    ctx.fillRect(38, 182, 144, 13);

    drawCornerBrackets('#fb923c', 18, 28, 4);

    ctx.fillStyle = 'rgba(234, 88, 12, 0.45)';
    ctx.font = 'italic 900 80px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SNEAKER-STORE', 606, 124, 670);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('SNEAKER-STORE', 602, 120, 670);

    ctx.strokeStyle = 'rgba(251, 146, 60, 0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(286, 168);
    ctx.lineTo(920, 168);
    ctx.stroke();

    ctx.fillStyle = '#fdba74';
    ctx.font = '800 25px system-ui, sans-serif';
    ctx.fillText('LIMITED DROPS   •   STREETWEAR   •   ARCHIVE', 602, 208);
  } else if (shop.id === 'electronics') {
    // 3. Elektronik-Markt: Tiefblau-Schiefer + präzise PCB-Leiterbahnen + Chip-Emblem
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#050b18');
    grad.addColorStop(0.5, '#0f2147');
    grad.addColorStop(1, '#172554');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.48)';
    ctx.lineWidth = 3.5;
    for (const cy of [46, 242]) {
      ctx.beginPath();
      ctx.moveTo(28, cy);
      ctx.lineTo(188, cy);
      ctx.lineTo(216, cy + (cy < 120 ? 20 : -20));
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(W - 28, cy);
      ctx.lineTo(W - 140, cy);
      ctx.lineTo(W - 168, cy + (cy < 120 ? 20 : -20));
      ctx.stroke();
    }

    // Prozessor-Icon
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 5;
    for (let p = 0; p < 4; p++) {
      const py = 104 + p * 26;
      ctx.beginPath();
      ctx.moveTo(42, py);
      ctx.lineTo(66, py);
      ctx.moveTo(156, py);
      ctx.lineTo(180, py);
      ctx.stroke();
    }
    ctx.strokeRect(66, 88, 90, 96);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(88, 112, 46, 48);
    ctx.fillStyle = '#050b18';
    ctx.fillRect(100, 124, 22, 24);

    drawCornerBrackets('#38bdf8', 18, 30, 4);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 68px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ELEKTRONIK-MARKT', 586, 122, 710);

    ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(232, 168);
    ctx.lineTo(942, 168);
    ctx.stroke();

    ctx.fillStyle = '#7dd3fc';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('HIGH-END TECH   •   STUDIO AUDIO   •   8K OLED', 586, 208);
  } else if (shop.id === 'gucci') {
    // 4. Gucci-Boutique: Mattschwarz-Haute-Couture + Webstreifen + edler Gold-Doppelrahmen
    ctx.fillStyle = '#090908';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#14532d';
    ctx.fillRect(28, 28, W - 56, 14);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(28, 42, W - 56, 18);
    ctx.fillStyle = '#14532d';
    ctx.fillRect(28, 60, W - 56, 14);

    ctx.strokeStyle = '#d4a843';
    ctx.lineWidth = 7;
    ctx.strokeRect(12, 12, W - 24, H - 24);
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, W - 56, H - 56);

    ctx.fillStyle = '#f5d77f';
    for (const dx of [96, W - 96]) {
      ctx.beginPath();
      ctx.moveTo(dx, 146);
      ctx.lineTo(dx + 16, 162);
      ctx.lineTo(dx, 178);
      ctx.lineTo(dx - 16, 162);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#f5d77f';
    ctx.font = '700 84px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('G U C C I', 512, 152, 710);

    ctx.fillStyle = '#d4a843';
    ctx.font = '700 24px Georgia, serif';
    ctx.fillText('B O U T I Q U E   •   M I L A N O   •   V I P', 512, 224);
  } else if (shop.id === 'supercar') {
    // 5. Supersportwagen-Showroom: Rosso Corsa Verlauf + Carbon + GT-Wappen + Zielflagge
    const grad = ctx.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0, '#5c1111');
    grad.addColorStop(0.5, '#c81e1e');
    grad.addColorStop(1, '#141519');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // GT-Wappen links
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(56, 68);
    ctx.lineTo(148, 68);
    ctx.lineTo(148, 168);
    ctx.quadraticCurveTo(102, 226, 56, 168);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#15803d';
    ctx.fillRect(56, 68, 31, 18);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(87, 68, 30, 18);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(117, 68, 31, 18);
    ctx.fillStyle = '#111113';
    ctx.font = 'italic 900 40px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GT', 102, 146);

    // Kompakte Zielflagge rechts
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#18181b';
        ctx.fillRect(W - 134 + c * 36, 36 + r * 36, 36, 36);
      }
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 5;
    ctx.strokeRect(12, 12, W - 24, H - 24);

    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.font = 'italic 900 66px Georgia, serif';
    ctx.fillText('SUPERSPORTWAGEN', 518, 124, 670);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('SUPERSPORTWAGEN', 514, 120, 670);

    ctx.fillStyle = '#fde047';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('HYPERCAR SHOWROOM   •   MODENA', 514, 206);
  } else if (shop.id === 'island') {
    // 6. Privatinsel-Makler: Lagunen-Türkis -> Gold-Horizont + Sonne + Palmen-Silhouette
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#0b524d');
    grad.addColorStop(0.6, '#0d9488');
    grad.addColorStop(1, '#d97706');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(124, 136, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#042f2e';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(110, 232);
    ctx.quadraticCurveTo(132, 166, 144, 128);
    ctx.stroke();
    ctx.fillStyle = '#064e3b';
    for (const ang of [-2.4, -1.7, -0.7, 0.1]) {
      ctx.beginPath();
      ctx.ellipse(
        144 + Math.cos(ang) * 30,
        128 + Math.sin(ang) * 20,
        32,
        9,
        ang,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }

    drawCornerBrackets('#fef3c7', 18, 30, 4);

    ctx.fillStyle = 'rgba(4,47,46,0.45)';
    ctx.font = '900 66px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PRIVATINSEL-MAKLER', 586, 124, 710);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PRIVATINSEL-MAKLER', 582, 120, 710);

    ctx.fillStyle = '#fef3c7';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('EXKLUSIVE SÜDSEE-ATOLLE   •   RESORTS', 582, 206);
  } else {
    // 7. Raumfahrt-Kiosk: Tiefraum-Indigo + Sternenfeld + Gold-Saturn + Rakete
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#070418');
    grad.addColorStop(0.5, '#2e1065');
    grad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#fef9c3';
    for (let i = 0; i < 60; i++) {
      const sx = ((i * 151) % (W - 60)) + 30;
      const sy = ((i * 83) % (H - 50)) + 25;
      ctx.fillRect(sx, sy, i % 4 === 0 ? 4 : 2, i % 4 === 0 ? 4 : 2);
    }

    ctx.strokeStyle = '#d4a843';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(126, 144, 78, 28, -0.36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#c084fc';
    ctx.beginPath();
    ctx.arc(126, 144, 34, 0, Math.PI * 2);
    ctx.fill();

    // Minimalistische Rakete rechts
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(924, 78);
    ctx.lineTo(944, 134);
    ctx.lineTo(944, 186);
    ctx.lineTo(904, 186);
    ctx.lineTo(904, 134);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(912, 188);
    ctx.lineTo(924, 224);
    ctx.lineTo(936, 188);
    ctx.closePath();
    ctx.fill();

    drawCornerBrackets('#c084fc', 18, 30, 4);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 70px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RAUMFAHRT-KIOSK', 536, 122, 660);

    ctx.strokeStyle = 'rgba(192, 132, 252, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(234, 168);
    ctx.lineTo(852, 168);
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('ORBITAL FLIGHTS   •   GALAXY TRAVEL', 536, 208);
  }

  tex.needsUpdate = true;
  return tex;
}

function makeCitylightPosterTexture(kind) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const W = 512;
  const H = 640;

  if (kind === 'goettertrunk') {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1b1133');
    bg.addColorStop(0.55, '#3b1548');
    bg.addColorStop(1, '#120a24');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(46, 56, W - 92, 270, 24);
    ctx.clip();
    drawSpeziSunsetWaves(ctx, 46, 56, W - 92, 270);
    ctx.restore();

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(46, 56, W - 92, 270, 24);
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.font = '900 46px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GÖTTERTRUNK', W / 2, 392);

    ctx.fillStyle = '#f9a8d4';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('EISKALT IM KIOSK', W / 2, 444);

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(96, 490);
    ctx.lineTo(W - 96, 490);
    ctx.stroke();

    ctx.fillStyle = '#fde68a';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText('LIMITIERTES KRONKORKEN-ANGEBOT', W / 2, 536);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText('ERDGESCHOSS  •  RECHTS', W / 2, 578);
  } else if (kind === 'huebenthaler50b') {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0c291e');
    bg.addColorStop(0.55, '#14422f');
    bg.addColorStop(1, '#091f16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = '#d4a843';
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, W - 40, H - 40);
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    ctx.fillStyle = '#f5d77f';
    ctx.font = '800 24px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('50-MILLIARDEN-MALL', W / 2, 92);

    ctx.fillStyle = '#fef9c3';
    ctx.font = '900 72px Georgia, serif';
    ctx.fillText('50 MRD.', W / 2, 182);

    drawTintedUELogo(ctx, W / 2, 316, 236, 134, '#facc15', 0.96);

    ctx.fillStyle = '#fef3c7';
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.fillText('ALLES MUSS RAUS!', W / 2, 456);

    ctx.fillStyle = '#d4a843';
    ctx.font = '700 20px Georgia, serif';
    ctx.fillText('KEIN ZURÜCK  •  NUR HUEBENTHALER', W / 2, 526);
    ctx.fillStyle = 'rgba(254, 243, 199, 0.78)';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText('OPEN END SHOPPING', W / 2, 574);
  } else if (kind === 'streetwear868') {
    ctx.fillStyle = '#0e0e11';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#d4a843';
    ctx.fillRect(0, 0, W, 16);
    ctx.fillRect(0, H - 16, W, 16);

    ctx.strokeStyle = 'rgba(212, 168, 67, 0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(30, 44, W - 60, H - 88);

    drawTintedUELogo(ctx, W / 2, 176, 190, 108, '#f8fafc', 0.95);

    ctx.fillStyle = '#facc15';
    ctx.font = '900 118px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('868', W / 2, 326);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 36px system-ui, sans-serif';
    ctx.fillText('STREETWEAR', W / 2, 424);

    ctx.fillStyle = '#d4a843';
    ctx.fillRect(106, 466, W - 212, 4);

    ctx.fillStyle = '#e5e7eb';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText('NEUE KOLLEKTION', W / 2, 514);
    ctx.fillStyle = '#9ca3af';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText('LIMITED HOODIE DROP  •  MALL EDITION', W / 2, 560);
  } else if (kind === 'thomasMonth') {
    ctx.fillStyle = '#f5efe0';
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = '#14422f';
    ctx.lineWidth = 12;
    ctx.strokeRect(18, 18, W - 36, H - 36);
    ctx.strokeStyle = '#b8892e';
    ctx.lineWidth = 4;
    ctx.strokeRect(34, 34, W - 72, H - 72);

    ctx.fillStyle = '#14422f';
    ctx.fillRect(54, 58, W - 108, 72);
    ctx.fillStyle = '#fef9c3';
    ctx.font = '900 24px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MITARBEITER DES MONATS', W / 2, 94);

    // Kleines Porträt-Medaillon (Thomas mit Cap)
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(W / 2, 260, 96, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b8892e';
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.fillStyle = '#14422f';
    ctx.beginPath();
    ctx.arc(W / 2, 314, 52, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath();
    ctx.arc(W / 2, 248, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(W / 2, 232, 38, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(W / 2 - 4, 224, 48, 10);

    ctx.fillStyle = '#14422f';
    ctx.font = '900 54px Georgia, serif';
    ctx.fillText('THOMAS', W / 2, 422);

    ctx.fillStyle = '#9a3412';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('GERADE IN SPEZI-PAUSE', W / 2, 486);

    ctx.fillStyle = '#57534e';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText('PAUSENRAUM: EG OSTWAND', W / 2, 548);
  } else if (kind === 'upperFloorWayfinding') {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0f2920');
    bg.addColorStop(1, '#18181b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = '#d4a843';
    ctx.lineWidth = 8;
    ctx.strokeRect(20, 20, W - 40, H - 40);

    ctx.fillStyle = '#facc15';
    ctx.font = '900 78px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('↑ 1. OG', W / 2, 134);

    ctx.strokeStyle = '#d4a843';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(64, 212);
    ctx.lineTo(W - 64, 212);
    ctx.stroke();

    const items = [
      ['SUPERSPORTWAGEN', 'RECHTS  →', '#f87171'],
      ['PRIVATINSEL-MAKLER', '←  LINKS', '#2dd4bf'],
      ['RAUMFAHRT-KIOSK', '↑  NORDWAND', '#c084fc'],
    ];
    items.forEach(([title, dir, color], i) => {
      const yy = 294 + i * 96;
      ctx.fillStyle = color;
      ctx.font = '900 30px system-ui, sans-serif';
      ctx.fillText(title, W / 2, yy);
      ctx.fillStyle = '#e5e7eb';
      ctx.font = '700 20px system-ui, sans-serif';
      ctx.fillText(dir, W / 2, yy + 34);
    });

    ctx.fillStyle = '#fde68a';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText('AUFZUG & ROLLTREPPEN IN DER MITTE', W / 2, 578);
  } else {
    // speziVip
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#1e1b4b');
    bg.addColorStop(0.5, '#0f3d2e');
    bg.addColorStop(1, '#111827');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 8;
    ctx.strokeRect(20, 20, W - 40, H - 40);

    // Gold-/VIP-Karten-Grafik
    ctx.save();
    ctx.translate(W / 2, 210);
    ctx.rotate(-0.08);
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.roundRect(-145, -88, 290, 176, 18);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.roundRect(-114, -22, 48, 36, 6);
    ctx.fill();
    drawTintedUELogo(ctx, 64, -34, 88, 50, '#facc15', 0.95);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('BLACK VIP', -114, 52);
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#facc15';
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.fillText('SPEZI-CLUB VIP', W / 2, 392);

    ctx.fillStyle = '#fde68a';
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillText('CASHBACK OHNE LIMIT', W / 2, 448);

    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText('MOBILE-BANKING  •  TASTE [U]', W / 2, 540);
  }

  tex.needsUpdate = true;
  return tex;
}

function makeCrackedGlassTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(186, 230, 253, 0.22)';
  ctx.fillRect(0, 0, 512, 512);

  // Dichter Sicherheitsglas-Krümel-/Crazing-Rand nahe der Einschlagsstelle
  const cx = 390;
  const cy = 340;
  const crazing = ctx.createRadialGradient(cx, cy, 4, cx, cy, 115);
  crazing.addColorStop(0, 'rgba(248, 252, 255, 0.85)');
  crazing.addColorStop(0.45, 'rgba(224, 242, 254, 0.42)');
  crazing.addColorStop(1, 'rgba(224, 242, 254, 0)');
  ctx.fillStyle = crazing;
  ctx.beginPath();
  ctx.arc(cx, cy, 115, 0, Math.PI * 2);
  ctx.fill();

  // 22 radiale Sicherheitsglas-Risslinien mit geknickten Zwischenpunkten
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = 2.6;
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + (i % 2 === 0 ? 0.06 : -0.04);
    const r1 = 55 + (i % 4) * 26;
    const r2 = 145 + (i % 3) * 42;
    const r3 = 275 + (i % 5) * 46;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a + 0.04) * r1, cy + Math.sin(a + 0.04) * r1);
    ctx.lineTo(cx + Math.cos(a - 0.05) * r2, cy + Math.sin(a - 0.05) * r2);
    ctx.lineTo(cx + Math.cos(a + 0.09) * r3, cy + Math.sin(a + 0.09) * r3);
    ctx.stroke();

    // Sekundäre feine Haarrisse
    if (i % 2 === 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(240, 249, 255, 0.6)';
      ctx.lineWidth = 1.3;
      const bx = cx + Math.cos(a + 0.04) * r1;
      const by = cy + Math.sin(a + 0.04) * r1;
      const forkA = a + (i % 4 === 0 ? 0.28 : -0.26);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(forkA) * 95, by + Math.sin(forkA) * 95);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 4 unregelmäßige Spinnennetz-Ringe
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.lineWidth = 1.9;
  for (const r of [42, 92, 152, 224]) {
    ctx.beginPath();
    for (let s = 0; s <= 18; s++) {
      const a = (s / 18) * Math.PI * 2;
      const jitter = Math.sin(s * 3.7 + r * 0.1) * (r * 0.07);
      const px = cx + Math.cos(a) * (r + jitter);
      const py = cy + Math.sin(a) * (r + jitter);
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Baut die komplette vordere Mall-Glasfassade:
 * - Intakte Scheiben rechts & oben + Aluminiumpfosten
 * - Zustand `intactPane` (für das Crash-Intro vor dem Aufprall!)
 * - Zustand `brokenImpactGroup` (zackiges Einschlagsloch, dreieckige Restscherben im Rahmen,
 *   gesprungene Nachbarscheibe & geknickter Stahlpfosten genau dort, wo der Van durchgekracht ist!)
 */
function makeEntranceSignTexture(label = 'EINGANG', accent = '#10b981') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 112;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0c1612';
  ctx.fillRect(0, 0, 512, 112);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 502, 102);
  ctx.fillStyle = accent;
  ctx.fillRect(28, 30, 14, 52);
  ctx.fillRect(470, 30, 14, 52);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 48px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 57);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildShatteredEntranceFacade(glassMat, trimMat) {
  const group = new THREE.Group();
  const z = 11.2;

  const aluMat = new THREE.MeshStandardMaterial({
    color: '#94a3b8',
    metalness: 0.82,
    roughness: 0.24,
  });
  const darkHousingMat = new THREE.MeshStandardMaterial({
    color: '#18181b',
    metalness: 0.68,
    roughness: 0.3,
  });
  const brassEdgingMat = new THREE.MeshStandardMaterial({
    color: '#d4a843',
    metalness: 0.85,
    roughness: 0.22,
  });

  // Oberer Stahlträger (bündig mit den Seitenwänden bei X = ±13.36)
  const frontHeader = new THREE.Mesh(new THREE.BoxGeometry(26.8, 3.8, 0.6), trimMat);
  frontHeader.position.set(0, 11.9, z);
  group.add(frontHeader);

  // Intakte Scheibe ganz links (-13.1..-10.2) & rechts (+2.4..+13.1) + oberhalb des Einschlags (-10.2..-2.2, y: 4.8..10.0)
  const crackedTex = makeCrackedGlassTexture();
  const crackedGlassMat = new THREE.MeshStandardMaterial({
    map: crackedTex,
    transparent: true,
    opacity: 0.76,
    roughness: 0.12,
    metalness: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const farLeftPane = new THREE.Mesh(new THREE.BoxGeometry(2.9, 10, 0.22), crackedGlassMat);
  farLeftPane.position.set(-11.65, 5, z);
  const centerUpperPane = new THREE.Mesh(new THREE.BoxGeometry(12.6, 5.2, 0.22), crackedGlassMat);
  centerUpperPane.position.set(-3.9, 7.4, z);

  // Rechte Fassade: realistische automatische Mall-Schiebetür (x = 8.4..11.6, y = 0..3.8)
  const rightMidPane = new THREE.Mesh(new THREE.BoxGeometry(6.0, 10, 0.22), glassMat);
  rightMidPane.position.set(5.4, 5, z);
  const rightEdgePane = new THREE.Mesh(new THREE.BoxGeometry(1.5, 10, 0.22), glassMat);
  rightEdgePane.position.set(12.35, 5, z);
  const entranceUpperPane = new THREE.Mesh(new THREE.BoxGeometry(3.2, 6.2, 0.22), glassMat);
  entranceUpperPane.position.set(10.0, 6.9, z);

  // Alu-Antriebskasten + Bewegungsmelder + leuchtendes „EINGANG“-Schild (rechts)
  const rightOperator = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.42, 0.44), aluMat);
  rightOperator.position.set(10.0, 3.92, z + 0.04);
  const rightSensor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.14), darkHousingMat);
  rightSensor.position.set(10.0, 3.88, z + 0.28);
  const rightSensorLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.04, 0.04),
    new THREE.MeshBasicMaterial({ color: '#10b981' }),
  );
  rightSensorLed.position.set(10.0, 3.88, z + 0.36);

  const entranceSignTex = makeEntranceSignTexture('EINGANG', '#10b981');
  const exitSignTex = makeEntranceSignTexture('AUSGANG', '#10b981');
  const entranceSignFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.55, 0.56),
    new THREE.MeshBasicMaterial({ map: entranceSignTex, side: THREE.FrontSide }),
  );
  entranceSignFace.position.set(10.0, 4.46, z + 0.22);
  const entranceSignBack = new THREE.Mesh(
    new THREE.PlaneGeometry(2.55, 0.56),
    new THREE.MeshBasicMaterial({ map: exitSignTex, side: THREE.FrontSide }),
  );
  entranceSignBack.rotation.y = Math.PI;
  entranceSignBack.position.set(10.0, 4.46, z + 0.02);
  const entranceSignBox = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.68, 0.18), darkHousingMat);
  entranceSignBox.position.set(10.0, 4.46, z + 0.12);
  const innerSensor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.14), darkHousingMat);
  innerSensor.position.set(10.0, 3.88, z - 0.18);
  const innerSensorLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.04, 0.04),
    new THREE.MeshBasicMaterial({ color: '#10b981' }),
  );
  innerSensorLed.position.set(10.0, 3.88, z - 0.26);

  // Zwei voll gerahmte geöffnete Schiebetürflügel mit Sicherheitsstreifen & Edelstahl-Stoßgriffen
  const slidingDoorMat = new THREE.MeshStandardMaterial({
    color: '#dff3ff',
    transparent: true,
    opacity: 0.42,
    roughness: 0.08,
    metalness: 0.28,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const frostStripeMat = new THREE.MeshStandardMaterial({
    color: '#f1f5f9',
    transparent: true,
    opacity: 0.62,
    roughness: 0.45,
  });
  for (const dx of [7.6, 12.4]) {
    const isLeft = dx < 10;
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.52, 3.55, 0.06), slidingDoorMat);
    leaf.position.set(dx, 1.84, z + 0.16);
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 3.68, 0.11), aluMat);
    frameL.position.set(dx - 0.77, 1.84, z + 0.16);
    const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 3.68, 0.11), aluMat);
    frameR.position.set(dx + 0.77, 1.84, z + 0.16);
    const frameT = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.1, 0.11), aluMat);
    frameT.position.set(dx, 3.64, z + 0.16);
    const frameB = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.22, 0.12), aluMat);
    frameB.position.set(dx, 0.11, z + 0.16);
    const frostStripe = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.14, 0.08), frostStripeMat);
    frostStripe.position.set(dx, 1.48, z + 0.16);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.88, 0.14), aluMat);
    handle.position.set(dx + (isLeft ? 0.56 : -0.56), 1.32, z + 0.16);
    group.add(leaf, frameL, frameR, frameT, frameB, frostStripe, handle);
  }
  // Dezente Sicherheits-Streifen auch auf den angrenzenden Fix-Scheiben rechts
  for (const [fx, fw] of [
    [5.4, 5.8],
    [12.35, 1.4],
  ]) {
    const sideFrost = new THREE.Mesh(new THREE.BoxGeometry(fw, 0.14, 0.26), frostStripeMat);
    sideFrost.position.set(fx, 1.48, z);
    group.add(sideFrost);
  }

  // Eingelassene Eingangsmatte mit umlaufender Messing-Einfassung
  const welcomeMat = new THREE.Mesh(
    new THREE.BoxGeometry(3.15, 0.03, 2.2),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.94 }),
  );
  welcomeMat.position.set(10.0, 0.015, z);
  const matBorder = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.025, 2.38), brassEdgingMat);
  matBorder.position.set(10.0, 0.01, z);

  group.add(
    farLeftPane,
    centerUpperPane,
    rightMidPane,
    rightEdgePane,
    entranceUpperPane,
    rightOperator,
    rightSensor,
    rightSensorLed,
    innerSensor,
    innerSensorLed,
    entranceSignBox,
    entranceSignFace,
    entranceSignBack,
    welcomeMat,
    matBorder,
  );

  // Intakte Vertikal-Pfosten (ohne -2.0, damit der Transporter im Intro durch keinen Pfeiler fährt!)
  for (const px of [-10.2, 2.4, 8.4, 11.6]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 10, 0.34), trimMat);
    post.position.set(px, 5, z);
    group.add(post);
  }
  // Intakter rechter Abschnitt des Mittel-Querträgers (-2.0..+2.4)
  const midTransom = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.22, 0.32), trimMat);
  midTransom.position.set(0.2, 4.8, z);
  group.add(midTransom);

  // Linkes Eingangsportal: massiver Alu-Türantriebskasten + schief abgerissenes beidseitiges Schild!
  const leftOperator = new THREE.Mesh(new THREE.BoxGeometry(8.3, 0.34, 0.42), aluMat);
  leftOperator.position.set(-6.1, 4.92, z + 0.04);
  const leftSignPivot = new THREE.Group();
  leftSignPivot.position.set(-4.85, 5.9, z + 0.12);
  const leftSignBox = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.68, 0.18), darkHousingMat);
  leftSignBox.position.set(-1.25, -0.34, 0);
  const leftSignFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.55, 0.56),
    new THREE.MeshBasicMaterial({ map: makeEntranceSignTexture('HAUPTEINGANG', '#d4a843'), side: THREE.FrontSide }),
  );
  leftSignFace.position.set(-1.25, -0.34, 0.1);
  const leftSignBack = new THREE.Mesh(
    new THREE.PlaneGeometry(2.55, 0.56),
    new THREE.MeshBasicMaterial({ map: makeEntranceSignTexture('AUSGANG', '#d4a843'), side: THREE.FrontSide }),
  );
  leftSignBack.rotation.y = Math.PI;
  leftSignBack.position.set(-1.25, -0.34, -0.1);
  const rodR = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), aluMat);
  rodR.position.set(-0.12, -0.32, 0);
  leftSignPivot.add(leftSignBox, leftSignFace, leftSignBack, rodR);
  batchStaticSubtree(leftSignPivot, { exclude: new Set([leftSignFace, leftSignBack]), freezeStatic: false });
  group.add(leftOperator, leftSignPivot);

  // 1) Intakte 4-teilige Mall-Automatiktür (sichtbar VOR dem Aufprall im Intro!)
  const intactGroup = new THREE.Group();
  for (const px of [-9.15, -7.1, -5.1, -3.05]) {
    const isDoorLeaf = px === -7.1 || px === -5.1;
    const w = 1.98;
    const pane = new THREE.Mesh(new THREE.BoxGeometry(w, 4.58, 0.08), glassMat);
    pane.position.set(px, 2.34, z + (isDoorLeaf ? 0.06 : 0));
    const fL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 4.68, 0.13), aluMat);
    fL.position.set(px - w / 2, 2.34, z + (isDoorLeaf ? 0.06 : 0));
    const fR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 4.68, 0.13), aluMat);
    fR.position.set(px + w / 2, 2.34, z + (isDoorLeaf ? 0.06 : 0));
    const fT = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.12, 0.13), aluMat);
    fT.position.set(px, 4.62, z + (isDoorLeaf ? 0.06 : 0));
    const fB = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.22, 0.14), aluMat);
    fB.position.set(px, 0.11, z + (isDoorLeaf ? 0.06 : 0));
    const frost = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, 0.14, 0.1), frostStripeMat);
    frost.position.set(px, 1.48, z + (isDoorLeaf ? 0.06 : 0));
    intactGroup.add(pane, fL, fR, fT, fB, frost);
    if (isDoorLeaf) {
      const hdl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.92, 0.16), aluMat);
      hdl.position.set(px + (px < -6.1 ? 0.72 : -0.72), 1.32, z + 0.06);
      intactGroup.add(hdl);
    }
  }
  const intactTransom = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.22, 0.32), aluMat);
  intactTransom.position.set(-6.1, 4.74, z);
  intactGroup.add(intactTransom);
  intactGroup.visible = false;
  group.add(intactGroup);

  // 2) Realistisch durchbrochene Einschlagsstelle (-10.2..-2.0, y: 0..4.75)
  const brokenGroup = new THREE.Group();
  const thickShardMat = new THREE.MeshStandardMaterial({
    color: '#d8f1ff',
    transparent: true,
    opacity: 0.7,
    roughness: 0.08,
    metalness: 0.32,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  function makeThickGlassWedge(x1, y1, x2, y2, x3, y3, tilt) {
    const t = 0.04;
    const verts = new Float32Array([
      x1, y1, -t, x2, y2, -t, x3, y3, tilt - t,
      x1, y1, t, x2, y2, t, x3, y3, tilt + t,
    ]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    geo.setIndex([
      0, 1, 2, 3, 5, 4,
      0, 3, 1, 1, 3, 4,
      1, 4, 2, 2, 4, 5,
      2, 5, 0, 0, 5, 3,
    ]);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, thickShardMat);
    m.position.z = z - 0.02;
    return m;
  }

  // Feine, realistische 18–32 cm Sicherheitsglas-Randreste sauber in den Alu-Nuten (keine riesigen Zacken!)
  const rimChips = [
    [[-10.08, 4.72], [-9.25, 4.72], [-9.72, 4.4], -0.06],
    [[-8.95, 4.72], [-8.05, 4.72], [-8.48, 4.46], -0.04],
    [[-7.8, 4.72], [-6.95, 4.72], [-7.4, 4.48], -0.05],
    [[-6.7, 4.72], [-5.65, 4.72], [-6.12, 4.42], -0.06],
    [[-5.4, 4.72], [-4.35, 4.72], [-4.85, 4.46], -0.04],
    [[-4.05, 4.72], [-3.05, 4.72], [-3.48, 4.38], -0.06],
    [[-2.95, 4.72], [-2.12, 4.72], [-2.42, 4.32], -0.07],
    [[-10.08, 4.1], [-10.08, 3.25], [-9.8, 3.7], -0.05],
    [[-10.08, 2.35], [-10.08, 1.55], [-9.82, 1.95], -0.04],
    [[-2.12, 4.05], [-2.12, 3.1], [-2.44, 3.6], -0.05],
    [[-2.12, 2.6], [-2.12, 1.7], [-2.38, 2.15], -0.04],
    [[-2.12, 1.1], [-2.12, 0.25], [-2.34, 0.65], -0.04],
  ];
  for (const [[x1, y1], [x2, y2], [x3, y3], tilt] of rimChips) {
    brokenGroup.add(makeThickGlassWedge(x1, y1, x2, y2, x3, y3, tilt));
  }

  // Rechter äußerer Rahmenpfosten (im Crash-Zustand nur oben/unten als verbogener Stumpf bzw. Seitenpfosten)
  const rightStub = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.72, 0.3), trimMat);
  rightStub.position.set(-2.0, 2.36, z);
  brokenGroup.add(rightStub);

  // V-förmig nach innen geknickter zweigeteilter Alu-Querträger + herabhängende Kabel/Dichtungen
  const bentTransomL = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.18, 0.24), aluMat);
  bentTransomL.position.set(-8.15, 4.46, z - 0.42);
  bentTransomL.rotation.set(-0.2, 0.16, -0.16);
  const bentTransomR = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.18, 0.24), aluMat);
  bentTransomR.position.set(-3.9, 4.4, z - 0.48);
  bentTransomR.rotation.set(-0.24, -0.18, 0.18);
  brokenGroup.add(bentTransomL, bentTransomR);

  for (const [cx, cy, cz, len, rz] of [
    [-6.6, 3.82, z - 0.72, 0.95, 0.22],
    [-5.55, 3.92, z - 0.68, 0.78, -0.28],
  ]) {
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, len, 6), darkHousingMat);
    cable.position.set(cx, cy, cz);
    cable.rotation.set(0.18, 0, rz);
    brokenGroup.add(cable);
  }

  // Links noch sichtbar am oberen Scharnierpfosten (x = -10.1) hängender, nach innen aufgerissener Türflügel
  const hangingDoorPivot = new THREE.Group();
  hangingDoorPivot.position.set(-10.04, 3.72, z - 0.14);
  hangingDoorPivot.rotation.set(0.14, 0.82, -0.18);
  const hGlass = new THREE.Mesh(new THREE.BoxGeometry(1.48, 3.32, 0.05), crackedGlassMat);
  hGlass.position.set(0.76, -1.72, 0);
  const hFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.48, 0.11), aluMat);
  hFrameL.position.set(0.05, -1.72, 0);
  const hFrameR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.48, 0.11), aluMat);
  hFrameR.position.set(1.48, -1.72, 0);
  const hFrameT = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.12, 0.11), aluMat);
  hFrameT.position.set(0.76, -0.02, 0);
  const hFrameB = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.2, 0.12), aluMat);
  hFrameB.position.set(0.76, -3.38, 0);
  const hHandle = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.82, 0.14), aluMat);
  hHandle.position.set(1.24, -2.05, 0);
  hangingDoorPivot.add(hGlass, hFrameL, hFrameR, hFrameT, hFrameB, hHandle);
  brokenGroup.add(hangingDoorPivot);

  // Abgerissene, leicht verdrehte Boden-Führungsschiene
  const floorTrack = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.075, 0.2), aluMat);
  floorTrack.position.set(-6.1, 0.038, z - 0.22);
  floorTrack.rotation.y = 0.08;
  brokenGroup.add(floorTrack);

  batchStaticSubtree(brokenGroup, { allowTransparent: true, freezeStatic: true });
  group.add(brokenGroup);

  function setShattered(isBroken) {
    const broken = Boolean(isBroken);
    brokenGroup.visible = broken;
    intactGroup.visible = !broken;
    leftSignPivot.rotation.z = broken ? 0.21 : 0;
    farLeftPane.material = broken ? crackedGlassMat : glassMat;
    centerUpperPane.material = broken ? crackedGlassMat : glassMat;
  }

  setShattered(true);
  batchStaticSubtree(group, {
    exclude: new Set([
      intactGroup,
      brokenGroup,
      farLeftPane,
      centerUpperPane,
      entranceSignFace,
      entranceSignBack,
      leftSignPivot,
    ]),
    allowTransparent: true,
    freezeStatic: true,
  });
  return { group, setShattered };
}

function createCashParticleSystem(scene) {
  const MAX_PARTICLES = 180;
  // Gleiche gepackten Euro-Geldbündel (Banderole + ue-Logo) wie in Händen, Läden & Drohnen (1 Draw Call!)
  const geo = createCashBundleBoxGeometry(0.34, 0.082, 0.19);
  // 1 einziges InstancedMesh; das Material wechselt mit der aktuellen Schein-Stufe
  const instMesh = new THREE.InstancedMesh(geo, getSharedCashBundleMaterials(0), MAX_PARTICLES);
  instMesh.frustumCulled = false;
  instMesh.count = 0;
  scene.add(instMesh);

  const particles = [];
  for (let i = 0; i < MAX_PARTICLES; i++) {
    particles.push({
      active: false,
      age: 0,
      life: 0.6,
      start: new THREE.Vector3(),
      end: new THREE.Vector3(),
      rot: new THREE.Euler(),
      arcHeight: 1.0,
      spin: new THREE.Vector3(),
      color: new THREE.Color(getBillStyle(0).color),
    });
  }

  let cursor = 0;
  const dummy = new THREE.Object3D();

  function spawn(fromVec, toVec, billSizeLevel = 0, count = 2) {
    const style = getBillStyle(billSizeLevel);
    instMesh.material = getSharedCashBundleMaterials(style);
    for (let i = 0; i < count; i++) {
      const p = particles[cursor];
      cursor = (cursor + 1) % MAX_PARTICLES;
      p.active = true;
      p.age = 0;
      p.life = 0.44 + Math.random() * 0.28;
      p.start.set(
        fromVec.x + (Math.random() - 0.5) * 0.5,
        fromVec.y + (Math.random() - 0.5) * 0.35,
        fromVec.z + (Math.random() - 0.5) * 0.5,
      );
      p.end.set(
        toVec.x + (Math.random() - 0.5) * 0.8,
        toVec.y + (Math.random() - 0.5) * 0.5,
        toVec.z + (Math.random() - 0.5) * 0.8,
      );
      p.rot.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      p.arcHeight = 0.85 + Math.random() * 1.15;
      p.spin.set(
        (Math.random() - 0.5) * 14,
        (Math.random() - 0.5) * 14,
        (Math.random() - 0.5) * 14,
      );
      p.color.set(style.color);
    }
  }

  function update(dt) {
    let activeCount = 0;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = particles[i];
      if (!p.active) continue;
      p.age += dt;
      const t = p.age / p.life;
      if (t >= 1) {
        p.active = false;
        continue;
      }
      dummy.position.lerpVectors(p.start, p.end, t);
      dummy.position.y += Math.sin(t * Math.PI) * p.arcHeight;
      p.rot.x += p.spin.x * dt;
      p.rot.y += p.spin.y * dt;
      p.rot.z += p.spin.z * dt;
      dummy.rotation.copy(p.rot);
      const scale = t < 0.8 ? 1 : (1 - t) * 5;
      dummy.scale.setScalar(Math.max(0.05, scale));
      dummy.updateMatrix();
      instMesh.setMatrixAt(activeCount, dummy.matrix);
      activeCount += 1;
    }
    instMesh.count = activeCount;
    if (activeCount > 0) {
      instMesh.instanceMatrix.needsUpdate = true;
    }
  }

  return { spawn, update };
}

export function buildMallWorld(scene) {
  const mallGroup = new THREE.Group();
  scene.add(mallGroup);

  // Ausgewogener Tageshimmel mit klarem Sky-Dome & warmem Horizont
  scene.background = new THREE.Color('#7dbbe6');
  scene.fog = new THREE.Fog('#dbe8f2', 62, 162);

  const skyDome = createSkyDome();
  mallGroup.add(skyDome);

  // Volumetrische Sonnenstrahlen & sanft driftende Staubpartikel (bei Grafik „Hoch“ aktiv)
  const sunbeams = createSunbeamShafts();
  const dustMotes = createAtriumDustMotes();
  mallGroup.add(sunbeams, dustMotes);

  // Hochwertiges Kaufhaus-Tageslicht (reduzierte, blendfreie Sonne) + weiche 2048px-Schatten
  const hemiLight = new THREE.HemisphereLight('#eef6ff', '#8f806b', 0.82);
  hemiLight.position.set(0, 20, -20);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#fff3d6', 0.95);
  sunLight.position.set(16, 30, 14);
  sunLight.target.position.set(0, 0, -24);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.left = -26;
  sunLight.shadow.camera.right = 26;
  sunLight.shadow.camera.top = 28;
  sunLight.shadow.camera.bottom = -46;
  sunLight.shadow.camera.near = 4;
  sunLight.shadow.camera.far = 85;
  sunLight.shadow.bias = -0.00035;
  sunLight.shadow.normalBias = 0.025;
  scene.add(sunLight, sunLight.target);

  const atriumGlow = new THREE.PointLight('#ffefd2', 0.85, 52, 1.45);
  atriumGlow.position.set(0, 11.2, -34);
  scene.add(atriumGlow);

  const entranceFill = new THREE.PointLight('#fff3dc', 0.65, 26, 1.5);
  entranceFill.position.set(-1.5, 5.2, 4.5);
  scene.add(entranceFill);

  // 1 einziges Blaulicht bleibt immer `visible = true` mit `intensity = 0` -> verhindert Shader-Recompile & halbiert Fragment-Kosten!
  const POLICE_RED_COLOR = new THREE.Color('#ef4444');
  const POLICE_BLUE_COLOR = new THREE.Color('#3b82f6');
  const policeStrobeLight = new THREE.PointLight('#ef4444', 0, 36, 1.4);
  policeStrobeLight.position.set(-4.2, 4.5, 14.5);
  scene.add(policeStrobeLight);

  // Ziehende Wolken & realistischer Außenbereich vor der Glasfront
  const daylightClouds = buildDaylightClouds();
  mallGroup.add(daylightClouds);
  const outdoors = buildRealisticOutdoors();
  mallGroup.add(outdoors);

  // Hochglanz-Elfenbein-Marmor-Boden mit echten PBR-Maps & Clearcoat-Versiegelung
  const groundPBR = createLuxuryMarblePBR('#d8d0c2', '#ebe5d8', '#9e9585');
  groundPBR.map.repeat.set(12, 28);
  groundPBR.roughnessMap.repeat.set(12, 28);
  groundPBR.bumpMap.repeat.set(12, 28);
  const groundFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(29, 68),
    new THREE.MeshStandardMaterial({
      map: groundPBR.map,
      roughnessMap: groundPBR.roughnessMap,
      bumpMap: groundPBR.bumpMap,
      bumpScale: 0.015,
      roughness: 0.24,
      metalness: 0.12,
    }),
  );
  groundFloor.rotation.x = -Math.PI / 2;
  groundFloor.position.set(0, 0, -21);
  groundFloor.receiveShadow = true;
  mallGroup.add(groundFloor);

  const wallPBR = createArchitecturalWallPBR();
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallPBR.map,
    roughnessMap: wallPBR.roughnessMap,
    bumpMap: wallPBR.bumpMap,
    bumpScale: 0.022,
    roughness: 0.72,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#1b2b24', metalness: 0.5, roughness: 0.32 });
  const brassTrimMat = new THREE.MeshStandardMaterial({ color: '#c49a3c', metalness: 0.85, roughness: 0.22 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#cde5f5',
    transparent: true,
    opacity: 0.22,
    roughness: 0.06,
    metalness: 0.16,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  function applyBoxWorldUVs(geo, w, h, d, tileSize = 2.6) {
    const uv = geo.attributes.uv;
    if (!uv) return;
    const faceScales = [
      [d / tileSize, h / tileSize], // +x
      [d / tileSize, h / tileSize], // -x
      [w / tileSize, d / tileSize], // +y
      [w / tileSize, d / tileSize], // -y
      [w / tileSize, h / tileSize], // +z
      [w / tileSize, h / tileSize], // -z
    ];
    for (let f = 0; f < 6; f++) {
      const [su, sv] = faceScales[f];
      for (let v = 0; v < 4; v++) {
        const idx = f * 4 + v;
        uv.setXY(idx, uv.getX(idx) * su, uv.getY(idx) * sv);
      }
    }
    uv.needsUpdate = true;
  }

  // Bündige Innenwände der Mall exakt an der Laufweg-Kante (X = ±13.15, Z = -53.7) mit präzisen Laden- & Durchgangs-Ausschnitten!
  const addSideWallPanel = (xPos, y1, y2, z1, z2) => {
    const h = y2 - y1;
    const d = z2 - z1;
    if (h <= 0.01 || d <= 0.01) return;
    const geo = new THREE.BoxGeometry(0.42, h, d);
    applyBoxWorldUVs(geo, 0.42, h, d);
    const panel = new THREE.Mesh(geo, wallMat);
    panel.position.set(xPos, (y1 + y2) / 2, (z1 + z2) / 2);
    panel.receiveShadow = true;
    mallGroup.add(panel);

    if (Math.abs(y1) < 0.01 || Math.abs(y1 - WORLD_CONFIG.floor2Y) < 0.01) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, d), trimMat);
      base.position.set(xPos, y1 + 0.08, (z1 + z2) / 2);
      const brass = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.035, d), brassTrimMat);
      brass.position.set(xPos, y1 + 0.175, (z1 + z2) / 2);
      mallGroup.add(base, brass);
    }
  };

  const addBackWallPanel = (zPos, y1, y2, x1, x2) => {
    const h = y2 - y1;
    const w = x2 - x1;
    if (h <= 0.01 || w <= 0.01) return;
    const geo = new THREE.BoxGeometry(w, h, 0.42);
    applyBoxWorldUVs(geo, w, h, 0.42);
    const panel = new THREE.Mesh(geo, wallMat);
    panel.position.set((x1 + x2) / 2, (y1 + y2) / 2, zPos);
    panel.receiveShadow = true;
    mallGroup.add(panel);

    if (Math.abs(y1) < 0.01 || Math.abs(y1 - WORLD_CONFIG.floor2Y) < 0.01) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, 0.48), trimMat);
      base.position.set((x1 + x2) / 2, y1 + 0.08, zPos);
      const brass = new THREE.Mesh(new THREE.BoxGeometry(w, 0.035, 0.5), brassTrimMat);
      brass.position.set((x1 + x2) / 2, y1 + 0.175, zPos);
      mallGroup.add(base, brass);
    }
  };

  const mallFrontZ = 11.2;
  const mallBackZ = -53.7;
  const ceilY = WORLD_CONFIG.ceilingY;
  const f2Y = WORLD_CONFIG.floor2Y;

  // Rückwand (Nordwand bündig bei Z = -53.7; OG-Ausschnitt exakt für Tier 7 Raumfahrt X = -5.75..+5.75, Y = 5.5..11.1)
  addBackWallPanel(mallBackZ, 0, f2Y, -13.36, 13.36);
  addBackWallPanel(mallBackZ, f2Y, ceilY, -13.36, -5.75);
  addBackWallPanel(mallBackZ, f2Y, ceilY, 5.75, 13.36);
  addBackWallPanel(mallBackZ, f2Y + 5.6, ceilY, -5.75, 5.75);

  // Rechte Mall-Wand (X = +13.15): Ausschnitte für Kiosk (-12.1..-3.9), Thomas’ Pausenraum (-22.4..-15.6), Elektronik (-34.1..-25.9) & OG Supercar (-36.1..-27.9)
  addSideWallPanel(13.15, 0, f2Y, -3.9, mallFrontZ);
  addSideWallPanel(13.15, 3.45, f2Y, -12.1, -3.9);
  addSideWallPanel(13.15, 0, f2Y, -15.6, -12.1);
  addSideWallPanel(13.15, 3.45, f2Y, -22.4, -15.6);
  addSideWallPanel(13.15, 0, f2Y, -25.9, -22.4);
  addSideWallPanel(13.15, 3.45, f2Y, -34.1, -25.9);
  addSideWallPanel(13.15, 0, f2Y, mallBackZ, -34.1);

  addSideWallPanel(13.15, f2Y, ceilY, -27.9, mallFrontZ);
  addSideWallPanel(13.15, f2Y + 4.5, ceilY, -36.1, -27.9);
  addSideWallPanel(13.15, f2Y, ceilY, mallBackZ, -36.1);

  // Linke Mall-Wand (X = -13.15): Ausschnitte für Sneaker (-22.1..-13.9), Poster-Durchgang (-31.5..-28.5), Gucci (-46.1..-37.9) & OG Insel (-42.1..-33.9)
  addSideWallPanel(-13.15, 0, f2Y, -13.9, mallFrontZ);
  addSideWallPanel(-13.15, 3.45, f2Y, -22.1, -13.9);
  addSideWallPanel(-13.15, 0, f2Y, -28.5, -22.1);
  addSideWallPanel(-13.15, 3.35, f2Y, -31.5, -28.5);
  addSideWallPanel(-13.15, 0, f2Y, -37.9, -31.5);
  addSideWallPanel(-13.15, 3.45, f2Y, -46.1, -37.9);
  addSideWallPanel(-13.15, 0, f2Y, mallBackZ, -46.1);

  addSideWallPanel(-13.15, f2Y, ceilY, -33.9, mallFrontZ);
  addSideWallPanel(-13.15, f2Y + 4.5, ceilY, -42.1, -33.9);
  addSideWallPanel(-13.15, f2Y, ceilY, mallBackZ, -42.1);

  // Dekorative Säulen bündig an den Seitenwänden (±13.0) zwischen den Läden
  const columnGlowMat = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: '#d4a843',
    emissiveIntensity: 0.65,
  });
  const pillarZBySide = {
    [-1]: [8, -2, -12.5, -24, -32.7, -48.5],
    [1]: [8, -2, -14, -24, -38.5, -48.5],
  };
  const sharedPillarGeo = new THREE.CylinderGeometry(0.46, 0.5, WORLD_CONFIG.ceilingY, 16);
  const sharedCapRingGeo = new THREE.CylinderGeometry(0.62, 0.5, 0.34, 16);
  const sharedStripGeo = new THREE.CapsuleGeometry(0.05, WORLD_CONFIG.ceilingY - 1.8, 4, 8);
  for (const sideSign of [-1, 1]) {
    for (const z of pillarZBySide[sideSign]) {
      const pillar = new THREE.Mesh(sharedPillarGeo, trimMat);
      pillar.position.set(sideSign * 13.0, WORLD_CONFIG.ceilingY / 2, z);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      mallGroup.add(pillar);

      const capRing = new THREE.Mesh(sharedCapRingGeo, brassTrimMat);
      capRing.position.set(sideSign * 13.0, 0.17, z);
      mallGroup.add(capRing);

      const strip = new THREE.Mesh(sharedStripGeo, columnGlowMat);
      strip.position.set(sideSign * 12.52, WORLD_CONFIG.ceilingY / 2, z);
      mallGroup.add(strip);
    }
  }

  // =========================================================================
  // WAND-DEKO: BELEUCHTETE CITYLIGHT-POSTER (HUEBI-KANAL), WANDLEUCHTEN & ZIERLEISTEN
  // =========================================================================
  const posterTexCache = {
    goettertrunk: makeCitylightPosterTexture('goettertrunk'),
    huebenthaler50b: makeCitylightPosterTexture('huebenthaler50b'),
    streetwear868: makeCitylightPosterTexture('streetwear868'),
    thomasMonth: makeCitylightPosterTexture('thomasMonth'),
    upperFloorWayfinding: makeCitylightPosterTexture('upperFloorWayfinding'),
    speziVip: makeCitylightPosterTexture('speziVip'),
  };
  const posterMatCache = Object.fromEntries(
    Object.entries(posterTexCache).map(([k, tex]) => [
      k,
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.FrontSide }),
    ]),
  );
  const lightboxBodyGeo = new THREE.BoxGeometry(1.76, 2.18, 0.12);
  const lightboxBrassTopGeo = new THREE.BoxGeometry(1.82, 0.06, 0.15);
  const lightboxPlaneGeo = new THREE.PlaneGeometry(1.6, 2.0);
  const sconceBracketGeo = new THREE.BoxGeometry(0.16, 0.08, 0.16);
  const sconceLampGeo = new THREE.BoxGeometry(0.11, 0.44, 0.09);
  const sconceCapGeo = new THREE.BoxGeometry(0.15, 0.045, 0.13);

  function addWallCitylight(x, y, z, rotY, kind, withSconces = true) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const frame = new THREE.Mesh(lightboxBodyGeo, trimMat);
    const topBrass = new THREE.Mesh(lightboxBrassTopGeo, brassTrimMat);
    topBrass.position.y = 1.1;
    const botBrass = new THREE.Mesh(lightboxBrassTopGeo, brassTrimMat);
    botBrass.position.y = -1.1;
    const poster = new THREE.Mesh(lightboxPlaneGeo, posterMatCache[kind]);
    poster.position.z = 0.066;
    g.add(frame, topBrass, botBrass, poster);
    if (withSconces) {
      for (const sx of [-1.22, 1.22]) {
        const bracket = new THREE.Mesh(sconceBracketGeo, brassTrimMat);
        bracket.position.set(sx, 0.18, 0.08);
        const lamp = new THREE.Mesh(sconceLampGeo, columnGlowMat);
        lamp.position.set(sx, 0.42, 0.11);
        const capTop = new THREE.Mesh(sconceCapGeo, brassTrimMat);
        capTop.position.set(sx, 0.65, 0.11);
        const capBot = new THREE.Mesh(sconceCapGeo, brassTrimMat);
        capBot.position.set(sx, 0.19, 0.11);
        g.add(bracket, lamp, capTop, capBot);
      }
    }
    mallGroup.add(g);
  }

  // Rechte EG-Wand (X = +12.90, Blick nach -X -> rotY = -Math.PI/2)
  addWallCitylight(12.9, 2.55, 3.0, -Math.PI / 2, 'goettertrunk', true);
  addWallCitylight(12.9, 2.55, -41.5, -Math.PI / 2, 'huebenthaler50b', true);
  addWallCitylight(12.9, 2.55, -45.5, -Math.PI / 2, 'speziVip', false);

  // Linke EG-Wand (X = -12.90, Blick nach +X -> rotY = +Math.PI/2) — Geheimkammer-Poster bei Z=-30 bleibt komplett frei!
  addWallCitylight(-12.9, 2.55, 3.0, Math.PI / 2, 'huebenthaler50b', true);
  addWallCitylight(-12.9, 2.55, -5.6, Math.PI / 2, 'streetwear868', true);
  addWallCitylight(-12.9, 2.55, -9.6, Math.PI / 2, 'thomasMonth', false);
  addWallCitylight(-12.9, 2.55, -26.2, Math.PI / 2, 'upperFloorWayfinding', false);
  addWallCitylight(-12.9, 2.55, -35.3, Math.PI / 2, 'speziVip', false);

  // Nordwand EG (Z = -53.45, Blick nach +Z -> rotY = 0)
  addWallCitylight(-7.2, 2.55, -53.45, 0, 'speziVip', true);
  addWallCitylight(0, 2.55, -53.45, 0, 'huebenthaler50b', true);
  addWallCitylight(7.2, 2.55, -53.45, 0, 'upperFloorWayfinding', true);

  // 1. OG Seitenwände (Y = floor2Y + 2.55)
  addWallCitylight(12.9, f2Y + 2.55, 3.0, -Math.PI / 2, 'upperFloorWayfinding', true);
  addWallCitylight(12.9, f2Y + 2.55, -8.0, -Math.PI / 2, 'streetwear868', true);
  addWallCitylight(12.9, f2Y + 2.55, -19.0, -Math.PI / 2, 'goettertrunk', true);
  addWallCitylight(12.9, f2Y + 2.55, -43.5, -Math.PI / 2, 'huebenthaler50b', true);

  addWallCitylight(-12.9, f2Y + 2.55, 3.0, Math.PI / 2, 'speziVip', true);
  addWallCitylight(-12.9, f2Y + 2.55, -7.2, Math.PI / 2, 'thomasMonth', true);
  addWallCitylight(-12.9, f2Y + 2.55, -18.2, Math.PI / 2, 'upperFloorWayfinding', true);
  addWallCitylight(-12.9, f2Y + 2.55, -45.5, Math.PI / 2, 'streetwear868', false);

  // Dezente horizontale Messing-Brüstungsleisten auf freien EG-/OG-Wandabschnitten
  const addWallDadoRail = (x, y, z, len, isBack = false) => {
    const geo = isBack ? new THREE.BoxGeometry(len, 0.05, 0.06) : new THREE.BoxGeometry(0.06, 0.05, len);
    const rail = new THREE.Mesh(geo, brassTrimMat);
    rail.position.set(x, y, z);
    mallGroup.add(rail);
  };
  addWallDadoRail(12.92, 1.15, 3.6, 14.5);
  addWallDadoRail(12.92, 1.15, -43.8, 19.0);
  addWallDadoRail(-12.92, 1.15, -1.4, 24.4);
  addWallDadoRail(-12.92, 1.15, -26.2, 4.2);
  addWallDadoRail(-12.92, 1.15, -35.3, 4.8);
  addWallDadoRail(0, 1.15, -53.46, 25.8, true);
  addWallDadoRail(12.92, f2Y + 1.15, -8.4, 38.2);
  addWallDadoRail(-12.92, f2Y + 1.15, -11.4, 44.2);

  // Front entrance glass facade — komplett mit zersprungener Einschlagsstelle!
  const entranceFacade = buildShatteredEntranceFacade(glassMat, trimMat);
  mallGroup.add(entranceFacade.group);

  // =========================================================================
  // ECHTES LUXUS-MALL-DACH: SEITEN-DECKEN, SATTELDACH-OBERLICHT & AUSSEN-ATTIKA
  // =========================================================================
  const roofY = WORLD_CONFIG.ceilingY;
  const skylightHalfW = 5.4;
  const skylightMinZ = -49.5;
  const skylightMaxZ = 7.0;
  const skylightLen = skylightMaxZ - skylightMinZ;
  const skylightMidZ = (skylightMinZ + skylightMaxZ) / 2;
  const ridgeRise = 3.05;
  const slopeAngle = Math.atan2(ridgeRise, skylightHalfW);
  const slopeLen = Math.hypot(skylightHalfW, ridgeRise);

  const ceilingMat = new THREE.MeshStandardMaterial({
    color: '#e6dfd2',
    roughness: 0.72,
    metalness: 0.04,
  });
  const roofExtMat = new THREE.MeshStandardMaterial({
    color: '#24302b',
    roughness: 0.55,
    metalness: 0.35,
  });
  const recessedLightMat = new THREE.MeshStandardMaterial({
    color: '#fffbeb',
    emissive: '#fde68a',
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });
  const skylightGlassMat = new THREE.MeshStandardMaterial({
    color: '#d4ebf8',
    transparent: true,
    opacity: 0.28,
    roughness: 0.08,
    metalness: 0.18,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // A) Solide, geschlossene Deckenplatten rund um das Atrium-Oberlicht (Dicke 0,62 m)
  const roofSlabH = 0.62;
  const roofSlabY = roofY + roofSlabH * 0.5;
  const addCeilingSlab = (xMin, xMax, zMin, zMax) => {
    const w = xMax - xMin;
    const d = zMax - zMin;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, roofSlabH, d), ceilingMat);
    slab.position.set((xMin + xMax) / 2, roofSlabY, (zMin + zMax) / 2);
    slab.castShadow = true;
    slab.receiveShadow = true;
    mallGroup.add(slab);
  };
  addCeilingSlab(-13.6, -skylightHalfW, -54.0, 11.5);
  addCeilingSlab(skylightHalfW, 13.6, -54.0, 11.5);
  addCeilingSlab(-skylightHalfW, skylightHalfW, skylightMaxZ, 11.5);
  addCeilingSlab(-skylightHalfW, skylightHalfW, -54.0, skylightMinZ);

  // Innenkanten-Einfassung (dunkle Smaragd-Blende + Messing-Kranz) rund um die Oberlicht-Öffnung
  for (const sx of [-skylightHalfW, skylightHalfW]) {
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, skylightLen + 0.5), trimMat);
    fascia.position.set(sx, roofY + 0.3, skylightMidZ);
    const brassLip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, skylightLen + 0.54), brassTrimMat);
    brassLip.position.set(sx, roofY - 0.04, skylightMidZ);
    mallGroup.add(fascia, brassLip);
  }
  for (const sz of [skylightMinZ, skylightMaxZ]) {
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(skylightHalfW * 2 + 0.4, 0.72, 0.28), trimMat);
    fascia.position.set(0, roofY + 0.3, sz);
    const brassLip = new THREE.Mesh(new THREE.BoxGeometry(skylightHalfW * 2 + 0.44, 0.09, 0.32), brassTrimMat);
    brassLip.position.set(0, roofY - 0.04, sz);
    mallGroup.add(fascia, brassLip);
  }

  // Durchgehende eingelassene warme Decken-Lichtbänder & Quer-Kassettenbalken über den Seitengalerien
  for (const sideSign of [-1, 1]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 56), recessedLightMat);
    strip.position.set(sideSign * 9.3, roofY - 0.02, skylightMidZ);
    mallGroup.add(strip);
    for (let z = 6; z >= -44; z -= 10) {
      const coffer = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.26, 0.32), trimMat);
      coffer.position.set(sideSign * 9.45, roofY - 0.13, z);
      mallGroup.add(coffer);
    }
  }

  // B) Erhöhtes Satteldach-Glas-Oberlicht + Stahl-/Messing-Fachwerk
  const skylightGlassGroup = new THREE.Group();
  const slopePaneGeo = new THREE.PlaneGeometry(slopeLen, skylightLen);
  slopePaneGeo.rotateX(-Math.PI / 2);

  const leftGlassSlope = new THREE.Mesh(slopePaneGeo, skylightGlassMat);
  leftGlassSlope.position.set(-skylightHalfW * 0.5, roofY + ridgeRise * 0.5, skylightMidZ);
  leftGlassSlope.rotation.z = slopeAngle;

  const rightGlassSlope = new THREE.Mesh(slopePaneGeo.clone(), skylightGlassMat);
  rightGlassSlope.position.set(skylightHalfW * 0.5, roofY + ridgeRise * 0.5, skylightMidZ);
  rightGlassSlope.rotation.z = -slopeAngle;
  skylightGlassGroup.add(leftGlassSlope, rightGlassSlope);

  // Geschlossene dreieckige Glas-Giebelwände vorn & hinten
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-skylightHalfW, 0);
  gableShape.lineTo(skylightHalfW, 0);
  gableShape.lineTo(0, ridgeRise);
  gableShape.closePath();
  const gableGeo = new THREE.ShapeGeometry(gableShape);
  for (const gz of [skylightMaxZ, skylightMinZ]) {
    const gable = new THREE.Mesh(gableGeo, skylightGlassMat);
    gable.position.set(0, roofY, gz);
    skylightGlassGroup.add(gable);
  }
  batchStaticSubtree(skylightGlassGroup, { allowTransparent: true, freezeStatic: true });
  mallGroup.add(skylightGlassGroup);

  // Durchgehender Firstträger + Messing-Unterleiste & seitliche Längspfetten
  const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, skylightLen + 0.3), trimMat);
  ridgeBeam.position.set(0, roofY + ridgeRise, skylightMidZ);
  const ridgeBrass = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, skylightLen + 0.32), brassTrimMat);
  ridgeBrass.position.set(0, roofY + ridgeRise - 0.18, skylightMidZ);
  mallGroup.add(ridgeBeam, ridgeBrass);

  for (const sideSign of [-1, 1]) {
    const purlin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, skylightLen + 0.2), trimMat);
    purlin.position.set(sideSign * skylightHalfW * 0.5, roofY + ridgeRise * 0.5, skylightMidZ);
    purlin.rotation.z = -sideSign * slopeAngle;
    mallGroup.add(purlin);
  }

  // 10 Dachbinder-Spanten mit Sparren, Zugband & Messing-Hängepfosten
  const trussCount = 10;
  for (let i = 0; i < trussCount; i++) {
    const tz = skylightMaxZ - (i / (trussCount - 1)) * skylightLen;
    const rafterL = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.22, 0.2), trimMat);
    rafterL.position.set(-skylightHalfW * 0.5, roofY + ridgeRise * 0.5, tz);
    rafterL.rotation.z = slopeAngle;

    const rafterR = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.22, 0.2), trimMat);
    rafterR.position.set(skylightHalfW * 0.5, roofY + ridgeRise * 0.5, tz);
    rafterR.rotation.z = -slopeAngle;

    const tieBeam = new THREE.Mesh(new THREE.BoxGeometry(skylightHalfW * 2, 0.16, 0.16), trimMat);
    tieBeam.position.set(0, roofY + 0.15, tz);

    const kingPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, ridgeRise - 0.15, 0.14), brassTrimMat);
    kingPost.position.set(0, roofY + 0.15 + (ridgeRise - 0.15) * 0.5, tz);

    mallGroup.add(rafterL, rafterR, tieBeam, kingPost);
  }

  // C) Umlaufende Außen-Dachattika (Parapet-Krone sichtbar von außen & im Crash-Intro)
  const parapetH = 0.93;
  const parapetY = roofY + roofSlabH + parapetH * 0.5;
  const parapetCapY = roofY + roofSlabH + parapetH + 0.05;
  for (const sz of [11.3, -53.8]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(27.2, parapetH, 0.52), roofExtMat);
    p.position.set(0, parapetY, sz);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(27.36, 0.1, 0.64), brassTrimMat);
    cap.position.set(0, parapetCapY, sz);
    mallGroup.add(p, cap);
  }
  for (const sx of [-13.4, 13.4]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.52, parapetH, 65.5), roofExtMat);
    p.position.set(sx, parapetY, -21.25);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.1, 65.66), brassTrimMat);
    cap.position.set(sx, parapetCapY, -21.25);
    mallGroup.add(p, cap);
  }

  for (const cz of [-6, -24, -36, -48]) {
    mallGroup.add(buildChandelier(cz));
  }

  // =========================================================================
  // FLOOR 2 (OBERSEITE, Y = 5.5) – WIDER GALLERIES (±13.4) & BRASS COVE STRIPS
  // =========================================================================
  const upperFloorPBR = createLuxuryMarblePBR('#ddd6c7', '#ebe5d8', '#9d9585');
  const upperFloorMat = new THREE.MeshStandardMaterial({
    map: upperFloorPBR.map,
    roughnessMap: upperFloorPBR.roughnessMap,
    bumpMap: upperFloorPBR.bumpMap,
    bumpScale: 0.014,
    roughness: 0.24,
    metalness: 0.12,
  });
  const slabThickness = 0.55;
  const slabY = WORLD_CONFIG.floor2Y - slabThickness / 2;

  function addUpperSlab(xMin, xMax, zMin, zMax) {
    const w = xMax - xMin;
    const d = zMax - zMin;
    const geo = new THREE.BoxGeometry(w, slabThickness, d);
    applyBoxWorldUVs(geo, w, slabThickness, d, 2.4);
    const mesh = new THREE.Mesh(geo, upperFloorMat);
    mesh.position.set((xMin + xMax) / 2, slabY, (zMin + zMax) / 2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mallGroup.add(mesh);
  }

  addUpperSlab(-13.4, 13.4, -25.0, -20.6);
  addUpperSlab(-13.4, -5.4, -44.0, -25.0);
  addUpperSlab(5.4, 13.4, -44.0, -25.0);
  addUpperSlab(-13.4, 13.4, -54.0, -44.0);

  const coveMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#d4a843',
    emissiveIntensity: 0.95,
  });
  function addCoveLine(x1, z1, x2, z2) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.1, 0.12), coveMat);
    bar.position.set((x1 + x2) / 2, WORLD_CONFIG.floor2Y - 0.52, (z1 + z2) / 2);
    bar.rotation.y = -Math.atan2(dz, dx);
    mallGroup.add(bar);
  }
  addCoveLine(-13.0, -20.6, 13.0, -20.6);
  addCoveLine(-5.4, -25.0, 5.4, -25.0);
  addCoveLine(-5.4, -44.0, 5.4, -44.0);
  addCoveLine(-5.4, -25.0, -5.4, -44.0);
  addCoveLine(5.4, -25.0, 5.4, -44.0);

  const railHeight = 1.1;
  const railY = WORLD_CONFIG.floor2Y + railHeight / 2;
  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    metalness: 0.9,
    roughness: 0.16,
  });

  const mallGlassGroup = new THREE.Group();
  mallGroup.add(mallGlassGroup);

  function addRailing(x1, z1, x2, z2) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) return;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(len, railHeight, 0.12), glassMat);
    panel.position.set((x1 + x2) / 2, railY, (z1 + z2) / 2);
    panel.rotation.y = -Math.atan2(dz, dx);
    mallGlassGroup.add(panel);

    const topBar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.09, 0.16), brassTrimMat);
    topBar.position.set((x1 + x2) / 2, WORLD_CONFIG.floor2Y + railHeight, (z1 + z2) / 2);
    topBar.rotation.y = panel.rotation.y;
    mallGroup.add(topBar);
  }

  addRailing(-5.4, -25.0, 5.4, -25.0);
  addRailing(-5.4, -44.0, 5.4, -44.0);
  addRailing(-5.4, -25.0, -5.4, -44.0);
  addRailing(5.4, -25.0, 5.4, -44.0);
  // Front bridge railings leave gaps for Left Escalator (-5.6..-2.6), Right Escalator (2.6..5.6) & Center Elevator (-1.05..1.05)
  addRailing(-13.0, -20.6, -5.6, -20.6);
  addRailing(-2.6, -20.6, -1.05, -20.6);
  addRailing(1.05, -20.6, 2.6, -20.6);
  addRailing(5.6, -20.6, 13.0, -20.6);

  // =========================================================================
  // ECHTE 3D-ROLLTREPPEN: MECHANISCHE STUFEN + SICHERHEITS-KAMMPLATTEN (0 STREIFEN!)
  // =========================================================================
  const rampLenHoriz = WORLD_CONFIG.rampStartZ - WORLD_CONFIG.rampEndZ;
  const rampSlopeLen = Math.hypot(rampLenHoriz, WORLD_CONFIG.floor2Y);
  const rampAngle = Math.atan2(WORLD_CONFIG.floor2Y, rampLenHoriz);

  const treadTex = makeEscalatorTreadTexture();
  const combPlateTex = makeCombPlateTexture();
  const steelMat = new THREE.MeshStandardMaterial({
    color: '#64748b',
    metalness: 0.78,
    roughness: 0.26,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: '#1f242d',
    metalness: 0.55,
    roughness: 0.42,
  });
  const blackHandrailMat = new THREE.MeshStandardMaterial({
    color: '#111317',
    roughness: 0.35,
    metalness: 0.15,
  });
  const stepTopMat = new THREE.MeshStandardMaterial({
    map: treadTex,
    roughness: 0.45,
    metalness: 0.4,
  });
  const combPlateMat = new THREE.MeshStandardMaterial({
    map: combPlateTex,
    roughness: 0.35,
    metalness: 0.72,
  });

  const animatedEscalators = [];

  function buildRealEscalator(xMin, xMax, direction) {
    const isUp = direction === 'up';
    const width = xMax - xMin;
    const centerX = (xMin + xMax) / 2;
    const midZ = (WORLD_CONFIG.rampStartZ + WORLD_CONFIG.rampEndZ) / 2;
    const midY = WORLD_CONFIG.floor2Y / 2;
    const accentHex = isUp ? '#22c55e' : '#f97316';

    // Freitragender, schlanker schräger Edelstahl-Trägerkörper (Truss) direkt unter den Stufen
    const trussDepth = 0.88;
    const xFoot = (trussDepth / WORLD_CONFIG.floor2Y) * rampLenHoriz;
    const housingShape = new THREE.Shape();
    housingShape.moveTo(0, 0);
    housingShape.lineTo(xFoot, 0);
    housingShape.lineTo(rampLenHoriz, WORLD_CONFIG.floor2Y - trussDepth);
    housingShape.lineTo(rampLenHoriz, WORLD_CONFIG.floor2Y);
    housingShape.closePath();

    const housingGeo = new THREE.ExtrudeGeometry(housingShape, {
      depth: width,
      bevelEnabled: false,
    });
    const housing = new THREE.Mesh(housingGeo, steelMat);
    housing.rotation.y = Math.PI / 2;
    housing.position.set(xMin, 0, WORLD_CONFIG.rampStartZ);
    housing.castShadow = true;
    housing.receiveShadow = true;
    mallGroup.add(housing);

    // 2 schlanke dunkle Längs-Untergurte / Revisionsleisten entlang der freitragenden Unterseite
    const underLen = Math.hypot(rampLenHoriz - xFoot, WORLD_CONFIG.floor2Y - trussDepth);
    const underMidZ = WORLD_CONFIG.rampStartZ - (xFoot + rampLenHoriz) * 0.5;
    const underMidY = (WORLD_CONFIG.floor2Y - trussDepth) * 0.5;
    const underTrimGeo = new THREE.BoxGeometry(0.14, 0.06, underLen);
    for (const offX of [-width * 0.34, width * 0.34]) {
      const underTrim = new THREE.Mesh(underTrimGeo, darkMetalMat);
      underTrim.position.set(centerX + offX, underMidY - 0.015, underMidZ);
      underTrim.rotation.x = rampAngle;
      mallGroup.add(underTrim);
    }

    // Dunkle schräge Unterwanne unter den beweglichen 3D-Stufen (rein Anthrazit!)
    const bed = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.3, 0.24, rampSlopeLen),
      darkMetalMat,
    );
    bed.position.set(centerX, midY - 0.18, midZ);
    bed.rotation.x = rampAngle;
    mallGroup.add(bed);

    // 24 echte horizontale 3D-Treppenstufen als 1 InstancedMesh pro Rolltreppe (288 -> 2 Draw Calls!)
    const stepCount = 24;
    const stepW = width - 0.34;
    const stepD = rampLenHoriz / stepCount + 0.08;
    const stepH = WORLD_CONFIG.floor2Y / stepCount + 0.06;
    const stepGeo = new THREE.BoxGeometry(stepW, stepH, stepD);
    const stepInst = new THREE.InstancedMesh(stepGeo, stepTopMat, stepCount);
    stepInst.castShadow = false;
    stepInst.receiveShadow = true;
    stepInst.frustumCulled = false;
    mallGroup.add(stepInst);

    // Flache Metall-Sicherheits-Kammplatten am unteren & oberen Ende (kein Sog -> nie gefangen!)
    const safetyDepth = WORLD_CONFIG.rampBottomSafetyZ - WORLD_CONFIG.rampStartZ; // 1.8 m
    const bottomPlate = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.06, safetyDepth),
      [steelMat, steelMat, combPlateMat, steelMat, steelMat, steelMat],
    );
    bottomPlate.position.set(
      centerX,
      0.03,
      (WORLD_CONFIG.rampBottomSafetyZ + WORLD_CONFIG.rampStartZ) / 2,
    );
    bottomPlate.receiveShadow = true;
    mallGroup.add(bottomPlate);

    const topPlate = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.06, safetyDepth),
      [steelMat, steelMat, combPlateMat, steelMat, steelMat, steelMat],
    );
    topPlate.position.set(
      centerX,
      WORLD_CONFIG.floor2Y + 0.03,
      (WORLD_CONFIG.rampEndZ + WORLD_CONFIG.rampTopSafetyZ) / 2,
    );
    topPlate.receiveShadow = true;
    mallGroup.add(topPlate);

    // Dezente grüne (↑) bzw. orange (↓) Sockel-LED-Linie innen an der Balustrade + Glas + schwarzer Handlauf
    const innerLedMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 1.1,
    });
    for (const sideX of [xMin + 0.1, xMax - 0.1]) {
      // Gebürstete Edelstahl-Sockelwange
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, rampSlopeLen + 0.4), steelMat);
      skirt.position.set(sideX, midY + 0.18, midZ);
      skirt.rotation.x = rampAngle;
      mallGroup.add(skirt);

      // Dezente schmale Richtungs-LED-Leiste auf der Innenseite
      const innerOffset = sideX < centerX ? 0.1 : -0.1;
      const ledLine = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, rampSlopeLen), innerLedMat);
      ledLine.position.set(sideX + innerOffset, midY + 0.24, midZ);
      ledLine.rotation.x = rampAngle;
      mallGroup.add(ledLine);

      // Glasbalustrade + durchgängiger schwarzer Gummihandlauf
      const glassRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.88, rampSlopeLen + 0.4), glassMat);
      glassRail.position.set(sideX, midY + 0.72, midZ);
      glassRail.rotation.x = rampAngle;
      mallGlassGroup.add(glassRail);

      const handrail = new THREE.Mesh(
        new THREE.BoxGeometry(0.15, 0.11, rampSlopeLen + 0.5),
        blackHandrailMat,
      );
      handrail.position.set(sideX, midY + 1.18, midZ);
      handrail.rotation.x = rampAngle;
      mallGroup.add(handrail);

      // Verlängerte Einstiegs-Enden der Balustrade über die flachen Kammplatten
      for (const [endZ, endY] of [
        [WORLD_CONFIG.rampStartZ + 0.65, 0.52],
        [WORLD_CONFIG.rampEndZ - 0.65, WORLD_CONFIG.floor2Y + 0.52],
      ]) {
        const endPost = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 1.15), steelMat);
        endPost.position.set(sideX, endY, endZ);
        const endCap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 1.2), blackHandrailMat);
        endCap.position.set(sideX, endY + 0.56, endZ);
        mallGroup.add(endPost, endCap);
      }
    }

    animatedEscalators.push({
      centerX,
      direction,
      stepInst,
      stepCount,
      stepH,
      phase: 0,
    });
  }

  // Linke Rolltreppe = RUNTER (OG -> EG), Rechte Rolltreppe = HOCH (EG -> OG)
  buildRealEscalator(WORLD_CONFIG.leftRampX.min, WORLD_CONFIG.leftRampX.max, 'down');
  buildRealEscalator(WORLD_CONFIG.rightRampX.min, WORLD_CONFIG.rightRampX.max, 'up');

  // Rolltreppen-Express Leuchtstreifen (sichtbar ab escalatorExpress >= 1)
  const escalatorTurboGroup = new THREE.Group();
  escalatorTurboGroup.visible = false;

  // Rolltreppen-Absperrungen (sichtbar solange escalatorRepair < 1)
  const escalatorBarriersGroup = new THREE.Group();
  escalatorBarriersGroup.visible = false;
  const barrierHazardCanvas = document.createElement('canvas');
  barrierHazardCanvas.width = 512;
  barrierHazardCanvas.height = 96;
  const bCtx = barrierHazardCanvas.getContext('2d');
  bCtx.fillStyle = '#facc15';
  bCtx.fillRect(0, 0, 512, 96);
  bCtx.fillStyle = '#111827';
  for (let hx = -96; hx < 608; hx += 64) {
    bCtx.beginPath();
    bCtx.moveTo(hx, 0);
    bCtx.lineTo(hx + 32, 0);
    bCtx.lineTo(hx - 16, 96);
    bCtx.lineTo(hx - 48, 96);
    bCtx.closePath();
    bCtx.fill();
  }
  const barrierTapeTex = new THREE.CanvasTexture(barrierHazardCanvas);
  barrierTapeTex.colorSpace = THREE.SRGBColorSpace;
  barrierTapeTex.wrapS = THREE.RepeatWrapping;
  barrierTapeTex.repeat.set(2, 1);
  const barrierTapeMat = new THREE.MeshStandardMaterial({
    map: barrierTapeTex,
    roughness: 0.45,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });

  const barrierSignCanvas = document.createElement('canvas');
  barrierSignCanvas.width = 512;
  barrierSignCanvas.height = 192;
  const bsCtx = barrierSignCanvas.getContext('2d');
  bsCtx.fillStyle = '#111827';
  bsCtx.fillRect(0, 0, 512, 192);
  bsCtx.strokeStyle = '#facc15';
  bsCtx.lineWidth = 10;
  bsCtx.strokeRect(8, 8, 496, 176);
  bsCtx.fillStyle = '#facc15';
  bsCtx.font = 'bold 46px system-ui, sans-serif';
  bsCtx.textAlign = 'center';
  bsCtx.textBaseline = 'middle';
  bsCtx.fillText('AUẞER BETRIEB', 256, 72);
  bsCtx.fillStyle = '#f8fafc';
  bsCtx.font = '600 28px system-ui, sans-serif';
  bsCtx.fillText('1. OG im Skilltree öffnen', 256, 132);
  const barrierSignTex = new THREE.CanvasTexture(barrierSignCanvas);
  barrierSignTex.colorSpace = THREE.SRGBColorSpace;
  const barrierSignMat = new THREE.MeshStandardMaterial({
    map: barrierSignTex,
    emissive: '#facc15',
    emissiveMap: barrierSignTex,
    emissiveIntensity: 0.25,
    roughness: 0.35,
  });

  const barrierPostMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.4,
    metalness: 0.7,
  });
  const barrierBaseMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    roughness: 0.5,
    metalness: 0.15,
  });

  for (const rampX of [WORLD_CONFIG.leftRampX, WORLD_CONFIG.rightRampX]) {
    const cx = (rampX.min + rampX.max) * 0.5;
    const width = rampX.max - rampX.min;
    const bz = WORLD_CONFIG.rampStartZ + 1.05;
    for (const px of [rampX.min + 0.36, rampX.max - 0.36]) {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.1, 10), barrierBaseMat);
      base.position.set(px, 0.05, bz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.02, 8), barrierPostMat);
      pole.position.set(px, 0.56, bz);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), barrierBaseMat);
      cap.position.set(px, 1.08, bz);
      escalatorBarriersGroup.add(base, pole, cap);
    }
    const tapeTop = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.65, 0.14), barrierTapeMat);
    tapeTop.position.set(cx, 0.92, bz);
    const tapeLow = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.65, 0.11), barrierTapeMat);
    tapeLow.position.set(cx, 0.46, bz);
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.58, 0.06), [
      barrierPostMat,
      barrierPostMat,
      barrierPostMat,
      barrierPostMat,
      barrierSignMat,
      barrierSignMat,
    ]);
    signBoard.position.set(cx, 1.24, bz + 0.02);
    escalatorBarriersGroup.add(tapeTop, tapeLow, signBoard);
  }
  mallGroup.add(escalatorBarriersGroup);
  const turboStripMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0ea5e9',
    emissiveIntensity: 1.75,
    roughness: 0.2,
  });
  for (const rampX of [WORLD_CONFIG.leftRampX, WORLD_CONFIG.rightRampX]) {
    for (const sideX of [rampX.min + 0.08, rampX.max - 0.08]) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.09, rampSlopeLen),
        turboStripMat,
      );
      strip.position.set(
        sideX,
        WORLD_CONFIG.floor2Y / 2 + 1.08,
        (WORLD_CONFIG.rampStartZ + WORLD_CONFIG.rampEndZ) / 2,
      );
      strip.rotation.x = rampAngle;
      escalatorTurboGroup.add(strip);
    }
  }
  batchStaticSubtree(escalatorTurboGroup, { freezeStatic: true });
  mallGroup.add(escalatorTurboGroup);

  // =========================================================================
  // GEHEIMKAMMER HINTER DEM DURCHLAUFBAREN „HUEBENTHALER“-POSTER + SPEZI-DEKO
  // =========================================================================
  const huebenthalerPosterTex = makeHuebenthalerPosterTexture();
  const huebenthalerPoster = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3.45),
    new THREE.MeshBasicMaterial({ map: huebenthalerPosterTex, side: THREE.DoubleSide }),
  );
  // Hängt bündig vor dem versteckten Durchgang (x = -12.92, z = -30.0) – einfach hindurchlaufen!
  huebenthalerPoster.position.set(-12.92, 1.725, -30.0);
  huebenthalerPoster.rotation.y = Math.PI / 2;
  mallGroup.add(huebenthalerPoster);

  const secretSlotChamber = buildSecretSlotChamber();
  mallGroup.add(secretSlotChamber);

  // Verglaster „Thomas’ Pausenraum“ im EG (Ostwand z = -22.4..-15.6, Tür z = -20.2..-17.8)
  const thomasBreakRoomMesh = buildThomasBreakRoom(glassMat, trimMat, brassTrimMat);
  mallGroup.add(thomasBreakRoomMesh);

  const kioskSpeziCrate = buildSpeziCrate();
  kioskSpeziCrate.position.set(11.6, 0, -4.1);
  kioskSpeziCrate.rotation.y = -0.22;
  mallGroup.add(kioskSpeziCrate);

  const upperSpezi = buildSpeziVendingMachine();
  upperSpezi.position.set(-11.8, WORLD_CONFIG.floor2Y, -49.6);
  upperSpezi.rotation.y = Math.PI / 2;
  mallGroup.add(upperSpezi);

  const upperSpeziCrate = buildSpeziCrate();
  upperSpeziCrate.position.set(-11.8, WORLD_CONFIG.floor2Y, -48.1);
  upperSpeziCrate.rotation.y = 0.15;
  mallGroup.add(upperSpeziCrate);

  // =========================================================================
  // CRASHED ARMORED TRUCK + SCHERBEN + TERMINAL + GOLDKOFFER + FOUNTAIN
  // =========================================================================
  const truck = buildArmoredTruck();
  mallGroup.add(truck);

  const policeAssets = createPoliceCruiserAssets();
  const policeCruisers = [
    {
      mesh: buildPoliceCruiser(policeAssets, { x: 42, z: 21.0 }, -Math.PI / 2),
      startTime: 16.0,
      arriveDuration: 5.4,
      doorDelay: 0.2,
      startX: 42,
      endX: 6.2,
      startZ: 21.0,
      endZ: 17.6,
      startYaw: -Math.PI / 2,
      endYaw: -2.28,
      turnSign: 1,
    },
    {
      mesh: buildPoliceCruiser(policeAssets, { x: -44, z: 25.2 }, Math.PI / 2),
      startTime: 13.8,
      arriveDuration: 5.4,
      doorDelay: 0.2,
      startX: -44,
      endX: -3.8,
      startZ: 25.2,
      endZ: 19.0,
      startYaw: Math.PI / 2,
      endYaw: 2.38,
      turnSign: -1,
    },
  ];
  for (const unit of policeCruisers) {
    mallGroup.add(unit.mesh);
  }

  const crashShards = buildCrashShards();
  mallGroup.add(crashShards);

  const pickupRing = makeZoneRing('#15803d', WORLD_CONFIG.pickupZone.radius);
  pickupRing.position.set(
    WORLD_CONFIG.pickupZone.x,
    WORLD_CONFIG.pickupZone.y,
    WORLD_CONFIG.pickupZone.z,
  );
  mallGroup.add(pickupRing);

  // Physisches 3D-Upgrade-Terminal sauber getrennt rechts neben dem Van
  const upgradeTerminal = buildUpgradeTerminal();
  mallGroup.add(upgradeTerminal);

  const terminalRing = makeZoneRing('#d4a843', WORLD_CONFIG.terminalZone.radius);
  terminalRing.position.set(
    WORLD_CONFIG.terminalZone.x,
    WORLD_CONFIG.terminalZone.y,
    WORLD_CONFIG.terminalZone.z,
  );
  mallGroup.add(terminalRing);

  // Goldkoffer-Bonus am Transporter
  const goldCaseBriefcase = buildGoldCaseBriefcase();
  mallGroup.add(goldCaseBriefcase);
  let goldCaseActive = false;
  let goldCaseLifeLeft = 0;

  // 5 versteckte Mall-Akten (Mini-Lore + Schlüssel zum 2. Ending)
  const relicMeshes = {};
  for (const relic of MALL_RELICS) {
    const mesh = buildRelicFolderMesh(relic);
    mallGroup.add(mesh);
    relicMeshes[relic.id] = mesh;
  }

  // VIP-Flash-Sale 3D-Beacon (wiederverwendbar für jeden freigeschalteten Laden)
  const flashSaleBeacon = buildFlashSaleBeacon();
  mallGroup.add(flashSaleBeacon);
  let activeFlashSaleShopId = null;

  const fountain = buildAtriumFountain();
  mallGroup.add(fountain);

  const potMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.35, metalness: 0.35 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#8a5a2b', roughness: 0.55 });
  for (const [px, pz] of [
    [-11.6, -50.2],
    [11.6, -50.2],
    [-11.6, -24.5],
    [11.6, -14.2],
  ]) {
    const planter = new THREE.Group();
    planter.position.set(px, 0, pz);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.48, 0.85, 16), potMat);
    pot.position.y = 0.425;
    const potRim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.06, 6, 18), potMat);
    potRim.rotation.x = Math.PI / 2;
    potRim.position.y = 0.85;
    const palm = buildCurvedPalmTree(1.25, px < 0 ? 0.2 : -0.2);
    palm.position.y = 0.72;
    planter.add(pot, potRim, palm);
    pot.castShadow = true;
    pot.receiveShadow = true;
    mallGroup.add(planter);
  }

  for (const [bx, by, bz] of [
    [-7.6, 0, -49.5],
    [7.6, 0, -49.5],
    [-8.2, WORLD_CONFIG.floor2Y, -46.8],
    [8.2, WORLD_CONFIG.floor2Y, -46.8],
  ]) {
    const bench = new THREE.Group();
    bench.position.set(bx, by, bz);
    const seat = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.14, 0.72, 1, 0.04), woodMat);
    seat.position.y = 0.48;
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.45, 0.62), chromeMat);
    legL.position.set(-0.95, 0.22, 0);
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.45, 0.62), chromeMat);
    legR.position.set(0.95, 0.22, 0);
    bench.add(seat, legL, legR);
    enableShadows(bench, true, true);
    mallGroup.add(bench);
  }

  // =========================================================================
  // ALL 7 SHOPS (FACADES, NEON ARCHES, SIGNS, PROPS, BUY ZONES, BARRIERS)
  // =========================================================================
  const shopVisuals = {};
  const animatedSpinners = [];
  const counterScanners = [];
  const signHousingMat = new THREE.MeshStandardMaterial({
    color: '#18181b',
    metalness: 0.74,
    roughness: 0.24,
  });

  for (const shop of SHOPS) {
    const layout = SHOP_LAYOUTS[shop.id];
    const shopGroup = new THREE.Group();
    mallGroup.add(shopGroup);

    const isBack = layout.side === 'back';
    const isLeft = layout.side === 'left';

    const facadeGroup = new THREE.Group();
    facadeGroup.position.set(layout.x, layout.y, layout.z);
    if (isLeft) {
      facadeGroup.rotation.y = Math.PI;
    } else if (isBack) {
      facadeGroup.rotation.y = Math.PI / 2;
    }
    shopGroup.add(facadeGroup);

    const isGroundFloor = layout.floor === 1;
    const alcoveWidth = isBack ? 11.5 : 8.2;
    // Keep Ground Floor alcove + sign strictly below Floor 2 ceiling slab (Y = 4.95m)!
    const alcoveHeight = isBack ? 5.6 : isGroundFloor ? 3.45 : 4.5;
    const alcoveDepth = 5.4;

    const shopTheme = {
      kiosk: { floor: '#1e293b', wall: '#122b44', ceil: '#e2e8f0' },
      sneaker: { floor: '#18181b', wall: '#1e2430', ceil: '#111827' },
      electronics: { floor: '#0f172a', wall: '#131c31', ceil: '#0b1120' },
      gucci: { floor: '#111317', wall: '#0e261d', ceil: '#111827' },
      supercar: { floor: '#141821', wall: '#1a202c', ceil: '#0f172a' },
      island: { floor: '#e6dbc6', wall: '#0b3b49', ceil: '#e0f2fe' },
      space: { floor: '#0c0a20', wall: '#09071a', ceil: '#09071a' },
    }[shop.id] || { floor: '#1e293b', wall: '#1e293b', ceil: '#0f172a' };

    const shopFloorMat = new THREE.MeshStandardMaterial({ color: shopTheme.floor, roughness: 0.36, metalness: 0.12 });
    const shopWallMat = new THREE.MeshStandardMaterial({ color: shopTheme.wall, roughness: 0.58 });
    const shopCeilMat = new THREE.MeshStandardMaterial({ color: shopTheme.ceil, roughness: 0.5 });
    const accentMat = new THREE.MeshStandardMaterial({
      color: shop.color,
      emissive: shop.color,
      emissiveIntensity: 1.15,
      roughness: 0.2,
    });

    const interiorFloor = new THREE.Mesh(
      new THREE.BoxGeometry(alcoveDepth, 0.12, alcoveWidth),
      shopFloorMat,
    );
    interiorFloor.position.set(alcoveDepth / 2, 0.06, 0);
    interiorFloor.receiveShadow = true;
    facadeGroup.add(interiorFloor);

    const interiorCeiling = new THREE.Mesh(
      new THREE.BoxGeometry(alcoveDepth, 0.16, alcoveWidth),
      shopCeilMat,
    );
    interiorCeiling.position.set(alcoveDepth / 2, alcoveHeight, 0);
    facadeGroup.add(interiorCeiling);

    const backWallShop = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, alcoveHeight, alcoveWidth),
      shopWallMat,
    );
    backWallShop.position.set(alcoveDepth, alcoveHeight / 2, 0);
    backWallShop.receiveShadow = true;
    facadeGroup.add(backWallShop);

    for (const sideZ of [-alcoveWidth / 2, alcoveWidth / 2]) {
      const sideDivider = new THREE.Mesh(
        new THREE.BoxGeometry(alcoveDepth, alcoveHeight, 0.35),
        shopWallMat,
      );
      sideDivider.position.set(alcoveDepth / 2, alcoveHeight / 2, sideZ);
      facadeGroup.add(sideDivider);
    }

    const initiallyUnlocked = shop.unlockThreshold === 0;

    // Glowing ceiling light bar inside each shop alcove (dimmed while locked!)
    const ceilingLightMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: shop.accentColor,
      emissiveIntensity: initiallyUnlocked ? 1.15 : 0.22,
    });
    const shopCeilingLight = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.1, alcoveWidth - 1.2),
      ceilingLightMat,
    );
    shopCeilingLight.position.set(2.2, alcoveHeight - 0.12, 0);
    facadeGroup.add(shopCeilingLight);

    // Neon portal archway frame + edler gebürsteter Gunmetal-Rollgitter-Kasten mit Goldleiste
    const headerBar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.38, alcoveWidth + 0.4), accentMat);
    headerBar.position.set(0.15, alcoveHeight - 0.15, 0);
    facadeGroup.add(headerBar);

    const shutterHousing = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.42, alcoveWidth + 0.12),
      new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.72, roughness: 0.3 }),
    );
    shutterHousing.position.set(-0.08, alcoveHeight - 0.22, 0);
    const housingTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.06, alcoveWidth + 0.14),
      brassTrimMat,
    );
    housingTrim.position.set(-0.08, alcoveHeight - 0.42, 0);
    facadeGroup.add(shutterHousing, housingTrim);

    for (const sideZ of [-alcoveWidth / 2, alcoveWidth / 2]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, alcoveHeight, 0.36), accentMat);
      post.position.set(0.15, alcoveHeight / 2, sideZ);
      facadeGroup.add(post);
    }

    // Status-LED links am Portalrahmen (rot/amber wenn geschlossen, smaragdgrün wenn offen!)
    const statusLedMat = new THREE.MeshStandardMaterial({
      color: initiallyUnlocked ? '#10b981' : '#f59e0b',
      emissive: initiallyUnlocked ? '#10b981' : '#f59e0b',
      emissiveIntensity: 1.8,
      roughness: 0.2,
    });
    const statusLed = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.12), statusLedMat);
    statusLed.position.set(-0.14, 1.9, -alcoveWidth / 2);
    facadeGroup.add(statusLed);

    // Individuell gestaltetes, plastisches 3D-Markenschild mit Messing-Gesims, Rundkappen & Stechschild!
    const signTex = makeShopBrandSignTexture(shop);
    const signWidth = isBack ? 9.8 : isGroundFloor ? 7.0 : 7.4;
    const signHeight = isGroundFloor ? 1.38 : 2.05;
    const signCenterY = isGroundFloor ? alcoveHeight + 0.74 : alcoveHeight + 0.88;

    const signBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, signHeight + 0.14, signWidth + 0.08),
      signHousingMat,
    );
    signBox.position.set(0.03, signCenterY, 0);
    facadeGroup.add(signBox);

    // Abgerundete seitliche Abschlusskappen (schlanke 6-Segment-Zylinder)
    const endCapGeo = new THREE.CylinderGeometry(0.14, 0.14, signHeight + 0.14, 6);
    for (const sideZ of [-(signWidth + 0.08) / 2, (signWidth + 0.08) / 2]) {
      const cap = new THREE.Mesh(endCapGeo, signHousingMat);
      cap.position.set(0.03, signCenterY, sideZ);
      facadeGroup.add(cap);
    }

    // Messing-Gesims oben & unten + farbige Neon-Akzent-Leiste darunter
    const corniceGeo = new THREE.BoxGeometry(0.32, 0.065, signWidth + 0.28);
    const topCornice = new THREE.Mesh(corniceGeo, brassTrimMat);
    topCornice.position.set(0.01, signCenterY + signHeight / 2 + 0.09, 0);
    const botCornice = new THREE.Mesh(corniceGeo, brassTrimMat);
    botCornice.position.set(0.01, signCenterY - signHeight / 2 - 0.09, 0);
    const neonUnderBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 0.045, signWidth - 0.2),
      accentMat,
    );
    neonUnderBar.position.set(-0.11, signCenterY - signHeight / 2 - 0.07, 0);
    facadeGroup.add(topCornice, botCornice, neonUnderBar);

    const signMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(signWidth, signHeight),
      new THREE.MeshBasicMaterial({ map: signTex, side: THREE.FrontSide }),
    );
    signMesh.rotation.y = -Math.PI / 2;
    signMesh.position.set(-0.115, signCenterY, 0);
    facadeGroup.add(signMesh);

    // Kompaktes Ausleger-/Stechschild links am Portalpfosten für bessere Sichtbarkeit entlang des Gangs
    if (!isBack) {
      const bladeZ = -alcoveWidth / 2 - 0.14;
      const bladeY = isGroundFloor ? 2.85 : 3.25;
      const bladeArm = new THREE.Mesh(
        new THREE.BoxGeometry(0.72, 0.045, 0.045),
        brassTrimMat,
      );
      bladeArm.position.set(-0.36, bladeY + 0.34, bladeZ);
      const bladeArmBot = new THREE.Mesh(
        new THREE.BoxGeometry(0.72, 0.045, 0.045),
        brassTrimMat,
      );
      bladeArmBot.position.set(-0.36, bladeY - 0.34, bladeZ);
      const bladePanel = new THREE.Mesh(
        new THREE.BoxGeometry(0.66, 0.6, 0.055),
        accentMat,
      );
      bladePanel.position.set(-0.44, bladeY, bladeZ);
      const bladeCore = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.5, 0.075),
        signHousingMat,
      );
      bladeCore.position.set(-0.44, bladeY, bladeZ);
      facadeGroup.add(bladeArm, bladeArmBot, bladePanel, bladeCore);
    }

    const props = buildShopProps(shop.id, shop.color);
    if (isBack) {
      props.rotation.y = -Math.PI / 2;
      props.position.set(0.6, 0, 0);
    }
    const scannerPlacement = COUNTER_SCANNER_PLACEMENTS[shop.id];
    if (scannerPlacement) {
      const counterScanner = buildCounterExpressScanner();
      counterScanner.position.set(
        scannerPlacement.pos[0],
        scannerPlacement.pos[1],
        scannerPlacement.pos[2],
      );
      counterScanner.rotation.y = scannerPlacement.rotY;
      props.add(counterScanner);
      counterScanners.push({
        shopId: shop.id,
        group: counterScanner,
        beamMat: counterScanner.userData.beamMat,
      });
    }
    facadeGroup.add(props);
    if (props.userData.spinners) {
      animatedSpinners.push(...props.userData.spinners);
    }

    const zoneRing = makeZoneRing(shop.color, layout.zoneRadius);
    zoneRing.position.set(layout.zoneX, layout.y, layout.zoneZ);
    shopGroup.add(zoneRing);

    const bufferZoneRing = makeZoneRing('#f59e0b', layout.bufferZoneRadius ?? 1.15);
    bufferZoneRing.position.set(
      layout.bufferZoneX ?? layout.zoneX,
      layout.y + 0.004,
      layout.bufferZoneZ ?? layout.zoneZ,
    );
    bufferZoneRing.visible = false;
    shopGroup.add(bufferZoneRing);

    let barrierGroup = null;
    let barrierField = null;
    let shutterPivot = null;
    let lockBanner = null;
    if (!initiallyUnlocked) {
      barrierGroup = new THREE.Group();
      const curtainH = alcoveHeight - 0.42;
      const curtainW = alcoveWidth - 0.36;

      // Aufrollendes Sicherheits-Rollgitter (Pivot ganz oben am Rolltorkasten!)
      shutterPivot = new THREE.Group();
      shutterPivot.position.set(-0.16, alcoveHeight - 0.38, 0);

      barrierField = new THREE.Mesh(
        new THREE.PlaneGeometry(curtainW, curtainH),
        new THREE.MeshStandardMaterial({
          map: makeShopShutterTexture(shop),
          transparent: true,
          opacity: 0.96,
          metalness: 0.65,
          roughness: 0.36,
          side: THREE.DoubleSide,
        }),
      );
      barrierField.rotation.y = -Math.PI / 2;
      barrierField.position.set(0, -curtainH / 2, 0);
      shutterPivot.add(barrierField);

      const bottomBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.14, curtainW + 0.08),
        new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.85, roughness: 0.22 }),
      );
      bottomBar.position.set(0, -curtainH, 0);
      shutterPivot.add(bottomBar);
      barrierGroup.add(shutterPivot);

      const lockTex = makeLockBannerTexture(shop);
      lockBanner = new THREE.Mesh(
        new THREE.PlaneGeometry(isGroundFloor ? 4.0 : 4.4, isGroundFloor ? 1.45 : 1.65),
        new THREE.MeshBasicMaterial({ map: lockTex, transparent: true, opacity: 1, side: THREE.DoubleSide }),
      );
      lockBanner.rotation.y = -Math.PI / 2;
      lockBanner.position.set(-0.32, alcoveHeight * 0.46, 0);
      barrierGroup.add(lockBanner);

      facadeGroup.add(barrierGroup);
    }

    shopVisuals[shop.id] = {
      shop,
      layout,
      zoneRing,
      bufferZoneRing,
      barrierGroup,
      barrierField,
      shutterPivot,
      lockBanner,
      ceilingLightMat,
      statusLedMat,
      unlocked: initiallyUnlocked,
      openProgress: initiallyUnlocked ? 1 : 0,
    };
  }

  const cashParticles = createCashParticleSystem(scene);
  let animTime = 0;
  let slotSpinVisualTimer = 0;
  let lastTruckVisibleCount = -1;
  const stepMatrix = new THREE.Matrix4();
  const steamPos = new THREE.Vector3();
  const steamQuat = new THREE.Quaternion();
  const steamScale = new THREE.Vector3();

  batchStaticSubtree(mallGlassGroup, { allowTransparent: true, freezeStatic: true });
  // Statische Mall-Geometrien materialweise zusammenfassen & Matrix-Updates einfrieren
  const dynamicMallExclude = new Set([
    skyDome,
    sunbeams,
    dustMotes,
    groundFloor,
    daylightClouds,
    mallGlassGroup,
    outdoors.userData.intactBollards,
    outdoors.userData.damagedBollards,
    outdoors.userData.policeConesGroup,
    outdoors.userData.trafficJamBarrierGroup,
    escalatorTurboGroup,
    entranceFacade.group,
    skylightGlassGroup,
    crashShards,
    truck,
    ...policeCruisers.map((u) => u.mesh),
    fountain.userData.coin,
    fountain.userData.jetRing,
    pickupRing,
    terminalRing,
    goldCaseBriefcase,
    flashSaleBeacon,
    ...Object.values(relicMeshes),
    ...secretSlotChamber.userData.reels,
    secretSlotChamber.userData.leverPivot,
    secretSlotChamber.userData.slotRing,
    secretSlotChamber.userData.dealRing,
    ...animatedSpinners,
    ...counterScanners.map((s) => s.group),
    ...animatedEscalators.map((e) => e.stepInst),
  ]);
  for (const vis of Object.values(shopVisuals)) {
    dynamicMallExclude.add(vis.zoneRing);
    if (vis.bufferZoneRing) {
      dynamicMallExclude.add(vis.bufferZoneRing);
    }
    if (vis.barrierGroup) {
      dynamicMallExclude.add(vis.barrierGroup);
    }
  }
  const dynamicMallMaterials = new Set([
    upgradeTerminal.userData.beaconMat,
    secretSlotChamber.userData.dealSealMat,
  ]);
  for (const vis of Object.values(shopVisuals)) {
    if (vis.ceilingLightMat) dynamicMallMaterials.add(vis.ceilingLightMat);
    if (vis.statusLedMat) dynamicMallMaterials.add(vis.statusLedMat);
  }
  for (const spinner of animatedSpinners) {
    batchStaticSubtree(spinner, { freezeStatic: false });
  }
  batchStaticSubtree(mallGroup, {
    exclude: dynamicMallExclude,
    excludeMaterials: dynamicMallMaterials,
    allowTransparent: false,
    freezeStatic: true,
  });
  freezeStaticTransforms(mallGroup, dynamicMallExclude);

  function applyShopLockVisual(vis, unlocked) {
    if (vis.ceilingLightMat) {
      vis.ceilingLightMat.emissiveIntensity = unlocked ? 1.15 : 0.22;
    }
    if (vis.statusLedMat) {
      vis.statusLedMat.color.set(unlocked ? '#10b981' : '#f59e0b');
      vis.statusLedMat.emissive.set(unlocked ? '#10b981' : '#f59e0b');
    }
  }

  let escalatorExpressActive = false;
  let escalatorsRepaired = true;
  let expressScannerActive = false;

  function syncCounterScanners() {
    for (let i = 0; i < counterScanners.length; i++) {
      const sc = counterScanners[i];
      const vis = shopVisuals[sc.shopId];
      sc.group.visible = expressScannerActive && Boolean(vis?.unlocked);
    }
  }

  function syncUnlockedShops(unlockedIds) {
    for (const shop of SHOPS) {
      const vis = shopVisuals[shop.id];
      const nowUnlocked = unlockedIds.includes(shop.id);
      if (nowUnlocked && !vis.unlocked) {
        vis.unlocked = true;
        if (vis.barrierGroup && vis.openProgress < 1) {
          // Nur Status-LED sofort umschalten; Innenlicht blendet weich mit der Rollgitter-Animation hoch (kein 1-Frame-Blitz!)
          if (vis.statusLedMat) {
            vis.statusLedMat.color.set('#10b981');
            vis.statusLedMat.emissive.set('#10b981');
          }
        } else {
          applyShopLockVisual(vis, true);
        }
      } else if (!nowUnlocked && vis.unlocked) {
        vis.unlocked = false;
        vis.openProgress = 0;
        applyShopLockVisual(vis, false);
        if (vis.barrierGroup) {
          vis.barrierGroup.visible = true;
          if (vis.shutterPivot) vis.shutterPivot.scale.y = 1;
          if (vis.lockBanner) vis.lockBanner.material.opacity = 1;
          if (vis.barrierField) vis.barrierField.material.opacity = 0.96;
        }
      }
    }
    syncCounterScanners();
  }

  function resetShopVisuals() {
    for (const shop of SHOPS) {
      const vis = shopVisuals[shop.id];
      const unlocked = shop.unlockThreshold === 0;
      vis.unlocked = unlocked;
      vis.openProgress = unlocked ? 1 : 0;
      applyShopLockVisual(vis, unlocked);
      if (vis.barrierGroup) {
        vis.barrierGroup.visible = !unlocked;
        if (vis.shutterPivot) vis.shutterPivot.scale.y = 1;
        if (vis.lockBanner) vis.lockBanner.material.opacity = 1;
        if (vis.barrierField) vis.barrierField.material.opacity = 0.96;
      }
    }
    syncCounterScanners();
  }

  /**
   * Animiert den Geldtransporter im Crash-Intro:
   * - 0..TRUCK_CRASH_IMPACT_T (0.50): Rast draußen auf der Straße Richtung Glasfront (z = 11,2).
   *   Da die Front-Stoßstange bei lokal +5,88 liegt (rotY = PI -> Welt z = tz - 5,88),
   *   berührt die Stoßstange EXAKT bei t = 0.50 (tz = 17,08) die intakte Scheibe bei z = 11,2!
   * - TRUCK_CRASH_IMPACT_T..1.0: Scheibe zerspringt exakt im Aufprallmoment, Transporter
   *   bricht in die Mall ein, schleudert seitlich ins Finale (-6.5, 0, 6.2) und reißt die Hecktüren auf!
   */
  function setTruckCrashProgress(progress) {
    const t = THREE.MathUtils.clamp(progress, 0, 1);
    const IMPACT_Z = 11.2 + 5.88; // 17.08 -> Front-Stoßstange exakt auf Glasfassade z = 11.2!

    let tx;
    let tz;
    let rotY;
    let doorT = 0;

    if (t <= TRUCK_CRASH_IMPACT_T) {
      const u = t / TRUCK_CRASH_IMPACT_T;
      const uAccel = Math.pow(u, 1.15);
      tx = THREE.MathUtils.lerp(-2.4, -5.6, uAccel);
      tz = THREE.MathUtils.lerp(34.5, IMPACT_Z, uAccel);
      rotY = Math.PI;
    } else {
      const v = (t - TRUCK_CRASH_IMPACT_T) / (1 - TRUCK_CRASH_IMPACT_T);
      const skid = 1 - Math.pow(1 - v, 3);
      const smoothV = v * v * (3 - 2 * v);
      tx = THREE.MathUtils.lerp(-5.6, -6.5, skid);
      tz = THREE.MathUtils.lerp(IMPACT_Z, 6.2, skid);
      rotY = THREE.MathUtils.lerp(Math.PI, Math.PI * 2 - 0.75, smoothV);
      doorT = THREE.MathUtils.clamp((v - 0.12) / 0.52, 0, 1);
    }

    truck.position.set(tx, 0, tz);
    truck.rotation.y = rotY;

    // Hecktüren fliegen erst NACH dem Durchbruch nach hinten-außen auf (Schriftzug bleibt 100 % lesbar!)
    truck.userData.leftDoorPivot.rotation.y = 1.68 * doorT;
    truck.userData.rightDoorPivot.rotation.y = -1.68 * doorT;
    const shattered = t >= TRUCK_CRASH_IMPACT_T;
    truck.userData.cashPileGroup.visible = t >= TRUCK_CRASH_IMPACT_T + 0.14;
    if (truck.userData.spillInst) {
      truck.userData.spillInst.visible = t >= 0.88;
    }
    if (truck.userData.setDamaged) {
      truck.userData.setDamaged(shattered);
    }
    if (outdoors.userData.setBollardsDamaged) {
      outdoors.userData.setBollardsDamaged(t >= 0.42);
    }
    crashShards.visible = shattered;
    entranceFacade.setShattered(shattered);
    return { x: tx, z: tz, shattered };
  }

  // Dynamisches 3D-Glassplitter-Partikelsystem für den Crash-Durchbruch im Intro!
  const glassShardsPool = [];
  const shardFlyGeo = new THREE.TetrahedronGeometry(0.18, 0);
  const shardFlyMat = new THREE.MeshStandardMaterial({
    color: '#e0f2fe',
    transparent: true,
    opacity: 0.78,
    roughness: 0.1,
    metalness: 0.32,
  });
  for (let i = 0; i < 42; i++) {
    const m = new THREE.Mesh(shardFlyGeo, shardFlyMat);
    m.visible = false;
    scene.add(m);
    glassShardsPool.push({
      mesh: m,
      vel: new THREE.Vector3(),
      spin: new THREE.Vector3(),
      life: 0,
    });
  }

  function spawnGlassBurst(origin = new THREE.Vector3(-5.8, 2.2, 10.8)) {
    for (const s of glassShardsPool) {
      s.mesh.position.set(
        origin.x + (Math.random() - 0.5) * 4.5,
        origin.y + (Math.random() - 0.5) * 2.8,
        origin.z + (Math.random() - 0.5) * 0.6,
      );
      s.vel.set(
        (Math.random() - 0.5) * 8.5,
        2.5 + Math.random() * 5.5,
        -6.5 - Math.random() * 9.5,
      );
      s.spin.set(
        (Math.random() - 0.5) * 16,
        (Math.random() - 0.5) * 16,
        (Math.random() - 0.5) * 16,
      );
      s.life = 1.6 + Math.random() * 0.9;
      s.mesh.visible = true;
    }
  }

  let lastTruckBillTier = 0;

  function setBillStyle(billSizeLevel = 0) {
    const tier = Math.max(0, Math.floor(billSizeLevel || 0));
    if (tier === lastTruckBillTier) return;
    lastTruckBillTier = tier;
    const style = getBillStyle(tier);
    const mats = getSharedCashBundleMaterials(style);
    if (truck.userData.bigPalletInst) truck.userData.bigPalletInst.material = mats;
    if (truck.userData.spillInst) truck.userData.spillInst.material = mats;
  }

  /**
   * Lässt die gepackten Geldbündel im/am Transporter linear zu den 50 Mrd. Huebenthalern schrumpfen!
   */
  function updateTruckCashVisual(remainingRatio) {
    const r = THREE.MathUtils.clamp(remainingRatio, 0, 1);
    const ud = truck.userData;
    const total = ud.totalCashUnits;
    const visibleCount = r <= 0.0001 ? 0 : Math.max(1, Math.ceil(r * total));
    if (visibleCount === lastTruckVisibleCount) return;
    lastTruckVisibleCount = visibleCount;

    const bigVis = Math.min(ud.bigCount, visibleCount);
    const spillVis = Math.max(0, visibleCount - ud.bigCount);
    ud.bigPalletInst.count = bigVis;
    ud.spillInst.count = spillVis;
  }

  function spawnGoldCase(lifetimeSec = 18) {
    const spots = [
      [0.6, 1.4],
      [-0.6, 5.2],
      [1.9, 3.2],
      [-2.1, 0.2],
      [2.4, 0.8],
    ];
    const [gx, gz] = spots[Math.floor(Math.random() * spots.length)];
    goldCaseBriefcase.position.set(gx, 0, gz);
    goldCaseBriefcase.visible = true;
    goldCaseActive = true;
    goldCaseLifeLeft = lifetimeSec;
    return { x: gx, z: gz };
  }

  function clearGoldCase() {
    goldCaseActive = false;
    goldCaseLifeLeft = 0;
    goldCaseBriefcase.visible = false;
  }

  function checkGoldCasePickup(playerPos, pickupRadius = 2.15) {
    if (!goldCaseActive || !playerPos || playerPos.y > 1.5) return false;
    const d = Math.hypot(
      playerPos.x - goldCaseBriefcase.position.x,
      playerPos.z - goldCaseBriefcase.position.z,
    );
    if (d <= pickupRadius) {
      const origin = goldCaseBriefcase.position.clone().add(new THREE.Vector3(0, 1.0, 0));
      clearGoldCase();
      cashParticles.spawn(origin, origin.clone().add(new THREE.Vector3(0, 3.0, 0)), 7, 14);
      return true;
    }
    return false;
  }

  function getGoldCasePosition() {
    return goldCaseActive ? goldCaseBriefcase.position : null;
  }

  function syncCollectedRelics(foundRelicIds = []) {
    const foundSet = new Set(foundRelicIds);
    for (const relic of MALL_RELICS) {
      if (relicMeshes[relic.id]) {
        relicMeshes[relic.id].visible = !foundSet.has(relic.id);
      }
    }
  }

  function checkRelicPickup(playerPos, foundRelicIds = []) {
    if (!playerPos) return null;
    for (const relic of MALL_RELICS) {
      if (foundRelicIds.includes(relic.id)) continue;
      if (Math.abs(playerPos.y - relic.y) > 1.7) continue;
      const dist = Math.hypot(playerPos.x - relic.x, playerPos.z - relic.z);
      if (dist <= 1.85) {
        if (relicMeshes[relic.id]) relicMeshes[relic.id].visible = false;
        const origin = new THREE.Vector3(relic.x, relic.y + 1.0, relic.z);
        cashParticles.spawn(origin, origin.clone().add(new THREE.Vector3(0, 2.8, 0)), 7, 12);
        return relic;
      }
    }
    return null;
  }

  function setFlashSaleShop(shopId) {
    activeFlashSaleShopId = shopId ?? null;
    if (!activeFlashSaleShopId || !SHOP_LAYOUTS[activeFlashSaleShopId]) {
      flashSaleBeacon.visible = false;
      return;
    }
    const layout = SHOP_LAYOUTS[activeFlashSaleShopId];
    flashSaleBeacon.position.set(layout.zoneX, layout.y, layout.zoneZ);
    flashSaleBeacon.visible = true;
  }

  function triggerSlotReelSpin() {
    slotSpinVisualTimer = 1.25;
  }

  function setShadowsEnabled(enabled) {
    sunLight.castShadow = Boolean(enabled);
  }

  function setShadowMapSize(size) {
    const next = size === 2048 ? 2048 : 1024;
    if (sunLight.shadow.mapSize.width === next && sunLight.shadow.mapSize.height === next) return;
    sunLight.shadow.mapSize.set(next, next);
    if (sunLight.shadow.map) {
      sunLight.shadow.map.dispose();
      sunLight.shadow.map = null;
    }
  }

  function syncPermUpgrades(permUpgrades) {
    const p = permUpgrades ?? {};
    escalatorExpressActive = (p.escalatorExpress ?? 0) >= 1;
    escalatorsRepaired = (p.escalatorRepair ?? 0) >= 1;
    expressScannerActive = (p.expressScanner ?? 0) >= 1;
    escalatorTurboGroup.visible = escalatorExpressActive && escalatorsRepaired;
    escalatorBarriersGroup.visible = !escalatorsRepaired;
    syncCounterScanners();
    if (outdoors.userData.policeConesGroup) {
      outdoors.userData.policeConesGroup.visible = (p.policeDelay ?? 0) >= 1;
    }
    if (outdoors.userData.trafficJamBarrierGroup) {
      outdoors.userData.trafficJamBarrierGroup.visible = (p.trafficJam ?? 0) >= 1;
    }
  }

  function setHighQuality(high) {
    const on = Boolean(high);
    sunbeams.visible = on;
    dustMotes.visible = on;
  }

  const TERMINAL_COLOR_READY = new THREE.Color('#22c55e');
  const TERMINAL_COLOR_IDLE = new THREE.Color('#d4a843');
  let lastTerminalReady = null;

  function update(
    dt,
    timeRemaining,
    activeZoneId,
    {
      upgradeAffordable = false,
      onPoliceAudio = null,
      bustedMode = false,
      secretDealReady = false,
      activeZoneType = null,
      shopAutomation = null,
      permUpgrades = null,
    } = {},
  ) {
    animTime += dt;

    // Sanfter Wolkenzug & schwebende Atrium-Staubpartikel
    daylightClouds.position.x = Math.sin(animTime * 0.04) * 6;
    if (dustMotes.visible) {
      dustMotes.userData.update(dt);
    }

    // Mechanisch fahrende 3D-Rolltreppenstufen per InstancedMesh (stehen still, solange nicht repariert!)
    const stepCycleSpeed = escalatorsRepaired ? (escalatorExpressActive ? 4.3 : 2.6) : 0;
    for (const esc of animatedEscalators) {
      const dir = esc.direction === 'up' ? 1 : -1;
      const count = esc.stepCount;
      esc.phase = (esc.phase + dt * stepCycleSpeed * dir + count) % count;
      for (let i = 0; i < count; i++) {
        const u = ((i + esc.phase) % count) / count;
        const z = THREE.MathUtils.lerp(WORLD_CONFIG.rampStartZ, WORLD_CONFIG.rampEndZ, u);
        const y = u * WORLD_CONFIG.floor2Y - esc.stepH * 0.48;
        stepMatrix.makeTranslation(esc.centerX, y, z);
        esc.stepInst.setMatrixAt(i, stepMatrix);
      }
      esc.stepInst.instanceMatrix.needsUpdate = true;
    }

    fountain.userData.coin.rotation.y += dt * 1.15;
    fountain.userData.jetRing.scale.setScalar(1 + Math.sin(animTime * 4) * 0.06);

    for (const spinner of animatedSpinners) {
      spinner.rotation.y += dt * (spinner.userData.spinSpeed ?? 0.5);
    }

    const blink = Math.sin(animTime * 8) > 0;
    truck.userData.beaconMat.emissiveIntensity = blink ? 2.2 : 0.2;

    // Leichter Flacker-Effekt am rechten Scheinwerfer + aufsteigender Kühlerdampf am Unfall-Van
    if (truck.userData.steamInst?.visible) {
      const seeds = truck.userData.steamSeeds;
      for (let i = 0; i < seeds.length; i++) {
        const s = seeds[i];
        const age = (animTime * 0.42 + s.phase) % 1;
        const sc = (0.65 + age * 2.1) * (1 - age * 0.45);
        steamPos.set(
          s.driftX * age * 2.2 + Math.sin(animTime * 1.8 + i) * 0.08,
          1.78 + age * 2.15,
          5.22 + s.driftZ * age * 1.5,
        );
        steamScale.set(sc, sc * 0.88, sc);
        stepMatrix.compose(steamPos, steamQuat, steamScale);
        truck.userData.steamInst.setMatrixAt(i, stepMatrix);
      }
      truck.userData.steamInst.instanceMatrix.needsUpdate = true;
      if (truck.userData.rightHeadlightMat) {
        const flicker = Math.sin(animTime * 23) * Math.sin(animTime * 7.3) > 0.68 ? 0.35 : 2.1;
        truck.userData.rightHeadlightMat.emissiveIntensity = flicker;
      }
    }

    // POLIZEI-EINSATZ: 2 Streifenwagen rasen in den letzten 16 s mit drehenden Rädern, Brems-Nicken & öffnenden Türen vor die Mall!
    const policeArriving = timeRemaining <= 16;
    if (policeArriving) {
      let maxEased = 0;
      const strobeSpeed = bustedMode ? 30 : 18;
      const redOn = Math.sin(animTime * strobeSpeed) > 0;

      for (let i = 0; i < policeCruisers.length; i++) {
        const unit = policeCruisers[i];
        const car = unit.mesh;
        const ud = car.userData;
        const unitElapsed = unit.startTime - timeRemaining;
        const active = bustedMode || unitElapsed >= 0;
        car.visible = active;
        if (!active) {
          ud.screechPlayed = false;
          ud.doorPlayed = false;
          continue;
        }

        const rawT = bustedMode ? 1 : THREE.MathUtils.clamp(unitElapsed / unit.arriveDuration, 0, 1);
        const eased = 1 - Math.pow(1 - rawT, 2.35);
        maxEased = Math.max(maxEased, eased);

        const nextX = THREE.MathUtils.lerp(unit.startX, unit.endX, eased);
        // Leichter Schlenker am Ende beim Einbiegen auf den Vorplatz
        const swerveT = THREE.MathUtils.smoothstep(rawT, 0.45, 1.0);
        const nextZ = THREE.MathUtils.lerp(unit.startZ, unit.endZ, swerveT);
        const yawT = THREE.MathUtils.smoothstep(rawT, 0.56, 0.98);
        const nextYaw = THREE.MathUtils.lerp(unit.startYaw, unit.endYaw, yawT);

        const moveDist = Math.hypot(nextX - ud.prevX, nextZ - ud.prevZ);
        ud.prevX = nextX;
        ud.prevZ = nextZ;

        car.position.set(nextX, 0, nextZ);
        car.rotation.y = nextYaw;

        // Drehende Räder proportional zur zurückgelegten Distanz
        if (moveDist > 0.0005 && !bustedMode) {
          const wheelSpin = moveDist / 0.38;
          for (let wi = 0; wi < ud.wheels.length; wi++) {
            ud.wheels[wi].rotation.x += wheelSpin;
          }
        }

        // Dynamisches Brems-Nicken & Kurven-Wanken kurz vor dem Stillstand
        const braking = !bustedMode && rawT > 0.66 && rawT < 1.0;
        const brakePhase = braking ? (rawT - 0.66) / 0.34 : 0;
        const brakePulse = braking ? Math.sin(brakePhase * Math.PI) : 0;
        const turnRoll = !bustedMode && rawT > 0.52 && rawT < 0.96
          ? Math.sin(((rawT - 0.52) / 0.44) * Math.PI) * 0.055 * unit.turnSign
          : 0;
        ud.chassis.rotation.x = brakePulse * 0.072;
        ud.chassis.position.y = -brakePulse * 0.045;
        ud.chassis.rotation.z = turnRoll;
        ud.brakeLightMat.emissiveIntensity = 0.65 + brakePulse * 3.4;

        if (braking && !ud.screechPlayed) {
          ud.screechPlayed = true;
          onPoliceAudio?.('screech', i);
        }

        // Türen schwingen nach dem Abbremsen auf!
        const doorElapsed = bustedMode ? 1 : unitElapsed - unit.arriveDuration - unit.doorDelay;
        const doorT = THREE.MathUtils.clamp(doorElapsed / 0.72, 0, 1);
        const doorOpen = 1 - Math.pow(1 - doorT, 3);
        ud.leftDoorPivot.rotation.y = doorOpen * 1.18;
        ud.rightDoorPivot.rotation.y = -doorOpen * 1.18;
        if (doorT > 0.15 && !ud.doorPlayed && !bustedMode) {
          ud.doorPlayed = true;
          onPoliceAudio?.('door', i);
        }

        // Versetztes Stroboskop-Blaulicht zwischen Wagen 1 und Wagen 2
        const unitRed = i % 2 === 0 ? redOn : !redOn;
        ud.redBarMat.emissiveIntensity = unitRed ? 3.5 : 0.15;
        ud.blueBarMat.emissiveIntensity = unitRed ? 0.15 : 3.5;
      }

      const intensity = bustedMode ? 6.5 : 2.0 + maxEased * 3.4;
      policeStrobeLight.color.copy(redOn ? POLICE_RED_COLOR : POLICE_BLUE_COLOR);
      policeStrobeLight.position.x = redOn ? -4.2 : 4.2;
      policeStrobeLight.intensity = intensity;
    } else {
      for (const unit of policeCruisers) {
        const car = unit.mesh;
        const ud = car.userData;
        if (car.visible) {
          car.visible = false;
          car.position.set(unit.startX, 0, unit.startZ);
          car.rotation.y = unit.startYaw;
          ud.prevX = unit.startX;
          ud.prevZ = unit.startZ;
          ud.chassis.rotation.set(0, 0, 0);
          ud.chassis.position.y = 0;
          ud.leftDoorPivot.rotation.y = 0;
          ud.rightDoorPivot.rotation.y = 0;
          ud.brakeLightMat.emissiveIntensity = 0.65;
          ud.screechPlayed = false;
          ud.doorPlayed = false;
        }
      }
      policeStrobeLight.intensity = 0;
    }

    const pickupActive = activeZoneId === 'pickup';
    pickupRing.userData.dashedRing.rotation.z += dt * (pickupActive ? 3.5 : 0.8);
    pickupRing.userData.innerFill.material.opacity = pickupActive
      ? 0.36
      : 0.16 + Math.sin(animTime * 3.5) * 0.05;

    const termActive = activeZoneId === 'terminal';
    const pulse = 0.5 + 0.5 * Math.sin(animTime * (upgradeAffordable ? 7.5 : 2.5));
    terminalRing.userData.dashedRing.rotation.z += dt * (upgradeAffordable ? 3.4 : 0.9);
    if (lastTerminalReady !== upgradeAffordable) {
      lastTerminalReady = upgradeAffordable;
      const col = upgradeAffordable ? TERMINAL_COLOR_READY : TERMINAL_COLOR_IDLE;
      terminalRing.userData.outerRing.material.color.copy(col);
      terminalRing.userData.innerFill.material.color.copy(col);
      upgradeTerminal.userData.beaconMat.color.copy(col);
      upgradeTerminal.userData.beaconMat.emissive.copy(col);
    }
    terminalRing.userData.innerFill.material.opacity = termActive
      ? 0.42
      : upgradeAffordable
        ? 0.18 + pulse * 0.22
        : 0.12;
    upgradeTerminal.userData.beaconMat.emissiveIntensity = upgradeAffordable
      ? 1.0 + pulse * 1.2
      : 0.65;

    // Goldkoffer-Animation & Lebensdauer
    if (goldCaseActive) {
      goldCaseLifeLeft -= dt;
      if (goldCaseLifeLeft <= 0) {
        clearGoldCase();
      } else {
        const hover = 0.74 + Math.sin(animTime * 5.2) * 0.14;
        goldCaseBriefcase.userData.body.position.y = hover;
        goldCaseBriefcase.userData.band.position.y = hover;
        goldCaseBriefcase.userData.handle.position.y = hover + 0.3;
        goldCaseBriefcase.userData.body.rotation.y += dt * 2.4;
        goldCaseBriefcase.userData.band.rotation.y += dt * 2.4;
        goldCaseBriefcase.userData.handle.rotation.y += dt * 2.4;
        goldCaseBriefcase.userData.halo.rotation.z += dt * 3.8;
      }
    }

    // Geheime 3D-Slotmachine & Mall-Übernahme-Pult
    const slotRing = secretSlotChamber.userData.slotRing;
    const slotActive = activeZoneId === 'slotmachine';
    slotRing.userData.dashedRing.rotation.z += dt * (slotActive ? 3.5 : 0.8);
    const dealRing = secretSlotChamber.userData.dealRing;
    const dealActive = activeZoneId === 'secretDeal';
    const dealReady = Boolean(secretDealReady);
    dealRing.userData.dashedRing.rotation.z += dt * (dealActive || dealReady ? 3.2 : 0.7);
    secretSlotChamber.userData.dealSealMat.emissiveIntensity = dealReady
      ? 1.1 + Math.sin(animTime * 6.0) * 0.55
      : 0.45;
    if (slotSpinVisualTimer > 0) {
      slotSpinVisualTimer = Math.max(0, slotSpinVisualTimer - dt);
      secretSlotChamber.userData.reels.forEach((reel, idx) => {
        reel.rotation.x += dt * (14 + idx * 4.5);
      });
      secretSlotChamber.userData.leverPivot.rotation.x = Math.sin(slotSpinVisualTimer * 5) * 0.65;
    } else {
      secretSlotChamber.userData.leverPivot.rotation.x = THREE.MathUtils.lerp(
        secretSlotChamber.userData.leverPivot.rotation.x,
        0,
        Math.min(1, dt * 8),
      );
    }

    // Versteckte Mall-Akten animieren (schweben & rotieren sanft)
    for (const relic of MALL_RELICS) {
      const m = relicMeshes[relic.id];
      if (!m || !m.visible) continue;
      m.userData.folderGroup.position.y = 0.92 + Math.sin(animTime * 3.1 + relic.number) * 0.12;
      m.userData.folderGroup.rotation.y += dt * 1.45;
      m.userData.ring.userData.dashedRing.rotation.z += dt * 1.6;
    }

    // VIP-Flash-Sale 3D-Beacon animieren
    if (flashSaleBeacon.visible) {
      flashSaleBeacon.userData.orb.rotation.y += dt * 2.8;
      flashSaleBeacon.userData.orb.position.y = 2.85 + Math.sin(animTime * 5.2) * 0.22;
      const salePulse = 1 + Math.sin(animTime * 6.5) * 0.06;
      flashSaleBeacon.userData.outerHalo.scale.set(salePulse, salePulse, 1);
      flashSaleBeacon.userData.pillar.material.opacity = 0.11 + Math.sin(animTime * 6.5) * 0.05;
    }

    const hasEGConveyor = (permUpgrades?.conveyorEG ?? 0) >= 1;
    const hasMoneyElevator = (permUpgrades?.moneyElevator ?? 0) >= 1;
    for (const shop of SHOPS) {
      const vis = shopVisuals[shop.id];
      const active = activeZoneId === shop.id && activeZoneType !== 'shopBuffer';
      vis.zoneRing.userData.dashedRing.rotation.z += dt * (active ? 4.2 : 0.7);
      vis.zoneRing.userData.innerFill.material.opacity = vis.unlocked
        ? active
          ? 0.42
          : 0.18 + Math.sin(animTime * 3 + shop.tier) * 0.05
        : 0.05;
      vis.zoneRing.userData.outerRing.material.opacity = vis.unlocked ? 0.94 : 0.25;

      if (vis.bufferZoneRing) {
        const floorAllowed = shop.floor === 1 ? hasEGConveyor : hasEGConveyor && hasMoneyElevator;
        const bufferActive =
          vis.unlocked && floorAllowed && (shopAutomation?.[shop.id]?.stage1Level ?? 0) >= 1;
        vis.bufferZoneRing.visible = bufferActive;
        if (bufferActive) {
          const isBufHover = activeZoneId === shop.id && activeZoneType === 'shopBuffer';
          vis.bufferZoneRing.userData.dashedRing.rotation.z += dt * (isBufHover ? 4.6 : 0.95);
          vis.bufferZoneRing.userData.innerFill.material.opacity = isBufHover
            ? 0.45
            : 0.16 + Math.sin(animTime * 3.4 + shop.tier) * 0.05;
          vis.bufferZoneRing.userData.outerRing.material.opacity = isBufHover ? 0.98 : 0.78;
        }
      }

      if (vis.barrierGroup && vis.unlocked && vis.openProgress < 1) {
        vis.openProgress = Math.min(1, vis.openProgress + dt * 1.45);
        const eased = 1 - Math.pow(1 - vis.openProgress, 2);
        if (vis.shutterPivot) {
          vis.shutterPivot.scale.y = Math.max(0.02, 1 - eased);
        }
        if (vis.lockBanner) {
          vis.lockBanner.material.opacity = Math.max(0, 1 - eased * 1.8);
        }
        if (vis.ceilingLightMat) {
          vis.ceilingLightMat.emissiveIntensity = 0.22 + eased * 0.93;
        }
        if (vis.openProgress >= 1) {
          vis.barrierGroup.visible = false;
        }
      }
    }

    // Fliegende 3D-Glassplitter beim Intro-Crash animieren
    for (const s of glassShardsPool) {
      if (s.life <= 0) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.mesh.visible = false;
        continue;
      }
      s.vel.y -= 13.5 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      if (s.mesh.position.y < 0.08) {
        s.mesh.position.y = 0.08;
        s.vel.y *= -0.28;
        s.vel.x *= 0.75;
        s.vel.z *= 0.75;
      }
      s.mesh.rotation.x += s.spin.x * dt;
      s.mesh.rotation.y += s.spin.y * dt;
      s.mesh.rotation.z += s.spin.z * dt;
    }

    // Theken-Scanner-Laser: hellrot beim Abkassieren im jeweiligen Laden, sonst dezent grün
    for (let i = 0; i < counterScanners.length; i++) {
      const sc = counterScanners[i];
      if (!sc.group.visible) continue;
      const scanning = activeZoneType === 'shop' && activeZoneId === sc.shopId;
      sc.beamMat.color.set(scanning ? '#ef4444' : '#4ade80');
      sc.beamMat.opacity = scanning ? 0.78 : 0.16;
    }

    cashParticles.update(dt);
  }

  return {
    groundFloor,
    shopVisuals,
    cashParticles,
    syncUnlockedShops,
    resetShopVisuals,
    setShadowsEnabled,
    setShadowMapSize,
    setHighQuality,
    syncPermUpgrades,
    getUpgradeVisualState() {
      return {
        escalatorExpress: escalatorTurboGroup.visible,
        policeCones: Boolean(outdoors.userData.policeConesGroup?.visible),
        trafficJamBarrier: Boolean(outdoors.userData.trafficJamBarrierGroup?.visible),
      };
    },
    setTruckCrashProgress,
    spawnGlassBurst,
    setBillStyle,
    updateTruckCashVisual,
    spawnGoldCase,
    clearGoldCase,
    checkGoldCasePickup,
    isGoldCaseActive: () => goldCaseActive,
    getGoldCasePosition,
    syncCollectedRelics,
    checkRelicPickup,
    setFlashSaleShop,
    isFlashSaleActive: () => flashSaleBeacon.visible,
    triggerSlotReelSpin,
    update,
  };
}
