import * as THREE from 'three';
import { MALL_RELICS, SHOPS, formatAmountNumber, getBillStyle } from './economy.js';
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
  fountainObstacle: { minX: -2.3, maxX: 2.3, minZ: -36.8, maxZ: -32.2 },
  elevatorObstacle: { minX: -1.08, maxX: 1.08, minZ: -20.85, maxZ: -18.45 },
  beltUnloadZone: { x: 0, y: 0, z: -4.2, radius: 2.15 },
  elevatorUnloadZone: { x: 0, y: 0, z: -16.4, radius: 2.35 },
  // Sauber getrennte Zonen (Terminal-Display zeigt Richtung Rolltreppen/Mittelgang, > 3,2 m Abstand zum Van!)
  terminalObstacle: { minX: 6.55, maxX: 7.85, minZ: 4.5, maxZ: 5.7 },
  terminalZone: { x: 6.1, y: 0, z: 3.9, radius: 2.35 },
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
    chamberMinX: -17.1,
    minZ: -31.1,
    maxZ: -28.9,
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
    zoneX: 10.4,
    zoneZ: -8.0,
    zoneRadius: 2.9,
    counterTarget: new THREE.Vector3(14.0, 1.6, -8.0),
  },
  sneaker: {
    side: 'left',
    floor: 1,
    y: 0,
    x: -13.0,
    z: -18.0,
    zoneX: -10.4,
    zoneZ: -18.0,
    zoneRadius: 2.9,
    counterTarget: new THREE.Vector3(-14.0, 1.6, -18.0),
  },
  electronics: {
    side: 'right',
    floor: 1,
    y: 0,
    x: 13.0,
    z: -30.0,
    zoneX: 10.4,
    zoneZ: -30.0,
    zoneRadius: 2.9,
    counterTarget: new THREE.Vector3(14.0, 1.6, -30.0),
  },
  gucci: {
    side: 'left',
    floor: 1,
    y: 0,
    x: -13.0,
    z: -42.0,
    zoneX: -10.4,
    zoneZ: -42.0,
    zoneRadius: 2.9,
    counterTarget: new THREE.Vector3(-14.0, 1.6, -42.0),
  },
  supercar: {
    side: 'right',
    floor: 2,
    y: WORLD_CONFIG.floor2Y,
    x: 13.0,
    z: -32.0,
    zoneX: 10.4,
    zoneZ: -32.0,
    zoneRadius: 3.0,
    counterTarget: new THREE.Vector3(14.0, WORLD_CONFIG.floor2Y + 1.8, -32.0),
  },
  island: {
    side: 'left',
    floor: 2,
    y: WORLD_CONFIG.floor2Y,
    x: -13.0,
    z: -38.0,
    zoneX: -10.4,
    zoneZ: -38.0,
    zoneRadius: 3.0,
    counterTarget: new THREE.Vector3(-14.0, WORLD_CONFIG.floor2Y + 1.8, -38.0),
  },
  space: {
    side: 'back',
    floor: 2,
    y: WORLD_CONFIG.floor2Y,
    x: 0,
    z: -53.5,
    zoneX: 0,
    zoneZ: -50.2,
    zoneRadius: 3.6,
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

function makeLuxuryMarbleTexture(baseHex = '#e6ecf5', altHex = '#f5f8fc', veinHex = '#cbd5e1') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Checkerboard polished marble base
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = altHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillRect(256, 256, 256, 256);

  // Subtle marble veining across tiles
  ctx.strokeStyle = veinHex;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.35;
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    const sx = (i * 73) % 512;
    const sy = (i * 41) % 512;
    ctx.moveTo(sx, sy);
    ctx.bezierCurveTo(sx + 60, sy + 24, sx + 110, sy - 35, sx + 170, sy + 42);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Fine metallic gold-tinted tile borders
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, 256, 256);
  ctx.strokeRect(256, 0, 256, 256);
  ctx.strokeRect(0, 256, 256, 256);
  ctx.strokeRect(256, 256, 256, 256);

  // Subtle corner inlays
  ctx.fillStyle = 'rgba(203, 213, 225, 0.75)';
  for (const [cx, cy] of [
    [256, 256],
    [0, 0],
    [512, 0],
    [0, 512],
    [512, 512],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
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

function makeTruckCashTopTexture(style = getBillStyle(0)) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  function render() {
    ctx.fillStyle = style.color;
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = style.bandColor;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 240, 112);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.ellipse(128, 64, 72, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    drawTintedUELogo(ctx, 128, 64, 150, 82, style.bandColor, 0.94);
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

function makeLockBannerTexture(shop) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  function render() {
    ctx.fillStyle = 'rgba(24, 24, 22, 0.93)';
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 496, 176);

    ctx.fillStyle = '#fca5a5';
    ctx.font = '800 28px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GESPERRT', 256, 52);

    drawCenteredTextWithUE(
      ctx,
      `Ab ${formatAmountNumber(shop.unlockThreshold)}`,
      '',
      256,
      110,
      '900 38px Georgia, serif',
      '#f8f5ec',
      48,
      28,
    );

    ctx.fillStyle = '#d6d3d1';
    ctx.font = '600 21px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Run-Ausgaben zum Öffnen', 256, 158);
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
      new THREE.BoxGeometry(1.3, 1.12, 4.8),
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

    // 3-tier Spezi can pyramid (4 + 3 + 2 + 1 cans!)
    const pyramidRows = [
      { y: 1.3, zs: [-0.45, -0.1, 0.25, 0.6] },
      { y: 1.66, zs: [-0.27, 0.08, 0.43] },
      { y: 2.02, zs: [-0.1, 0.25] },
      { y: 2.38, zs: [0.08] },
    ];
    for (const row of pyramidRows) {
      for (const cz of row.zs) {
        const can = new THREE.Mesh(canGeo, canMats);
        can.position.set(1.32, row.y, cz);
        can.rotation.y = -Math.PI / 2;
        group.add(can);
      }
    }

    // Glowing Spezi vending machine inside Kiosk!
    const speziMachine = buildSpeziVendingMachine();
    speziMachine.position.set(3.8, 0.06, -2.55);
    speziMachine.rotation.y = -Math.PI / 2;
    group.add(speziMachine);

    const shelf = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 2.55, 4.2),
      new THREE.MeshStandardMaterial({ color: '#e0f2fe', roughness: 0.4 }),
    );
    shelf.position.set(4.5, 1.28, 1.1);
    group.add(shelf);
  } else if (shopId === 'sneaker') {
    // Illuminated sneaker gallery pedestals + backlit shoe wall
    const shoeColors = ['#fb923c', '#f43f5e', '#38bdf8', '#facc15'];
    for (let i = 0; i < 4; i++) {
      const zOff = -2.25 + i * 1.5;
      const ped = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 1.05, 0.95),
        new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.25, metalness: 0.4 }),
      );
      ped.position.set(1.55, 0.52, zOff);
      group.add(ped);

      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(1.0, 0.08, 1.0),
        new THREE.MeshStandardMaterial({
          color: '#fb923c',
          emissive: '#fb923c',
          emissiveIntensity: 1.1,
        }),
      );
      trim.position.set(1.55, 1.04, zOff);
      group.add(trim);

      const sole = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.15, 0.78),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 }),
      );
      sole.position.set(1.55, 1.18, zOff);
      group.add(sole);

      const upper = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.26, 0.56),
        new THREE.MeshStandardMaterial({
          color: shoeColors[i],
          emissive: shoeColors[i],
          emissiveIntensity: 0.45,
          roughness: 0.3,
        }),
      );
      upper.position.set(1.55, 1.36, zOff + 0.05);
      group.add(upper);
    }

    // Back glowing sneaker wall bars
    for (let row = 0; row < 3; row++) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.25, 0.08, 6.8),
        new THREE.MeshStandardMaterial({
          color: '#fb923c',
          emissive: '#ea580c',
          emissiveIntensity: 0.95,
        }),
      );
      bar.position.set(4.8, 1.0 + row * 0.85, 0);
      group.add(bar);
    }
  } else if (shopId === 'electronics') {
    // 8K neon TV wall + RGB gaming PC demo table
    const screenColors = ['#38bdf8', '#818cf8', '#22d3ee'];
    for (let i = 0; i < 3; i++) {
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 1.5, 2.2),
        new THREE.MeshStandardMaterial({ color: '#090d16', metalness: 0.7, roughness: 0.2 }),
      );
      frame.position.set(4.5, 2.02, -2.45 + i * 2.45);
      group.add(frame);

      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(2.02, 1.3),
        new THREE.MeshStandardMaterial({
          color: screenColors[i],
          emissive: screenColors[i],
          emissiveIntensity: 0.9,
        }),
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
      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.62, 0.26),
        new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.6, roughness: 0.2 }),
      );
      tower.position.set(1.75, 1.26, -1.35 + i * 1.35);
      group.add(tower);

      const rgbStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.54, 0.08),
        new THREE.MeshStandardMaterial({
          color: screenColors[i],
          emissive: screenColors[i],
          emissiveIntensity: 1.4,
        }),
      );
      rgbStrip.position.set(1.5, 1.26, -1.35 + i * 1.35);
      group.add(rgbStrip);
    }
  } else if (shopId === 'gucci') {
    // Luxury gold marble pillars, velvet display & gilded halo
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      metalness: 0.92,
      roughness: 0.14,
      emissive: '#b45309',
      emissiveIntensity: 0.35,
    });
    for (let i = 0; i < 3; i++) {
      const zOff = -2.1 + i * 2.1;
      const column = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 1.35, 16), goldMat);
      column.position.set(1.8, 0.68, zOff);
      group.add(column);

      const bag = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.46, 0.68),
        new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.18, metalness: 0.45 }),
      );
      bag.position.set(1.8, 1.58, zOff);
      group.add(bag);

      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.16), goldMat);
      clasp.position.set(1.8, 1.6, zOff);
      group.add(clasp);

      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 10, 18, Math.PI), goldMat);
      handle.position.set(1.8, 1.82, zOff);
      handle.rotation.y = Math.PI / 2;
      group.add(handle);
    }

    // Golden back arch
    const arch = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.12, 12, 32, Math.PI), goldMat);
    arch.rotation.y = Math.PI / 2;
    arch.position.set(4.7, 1.35, 0);
    group.add(arch);
  } else if (shopId === 'supercar') {
    // Higher-Poly sculpted aerodynamic red hypercar on glowing showroom turntable
    const spinner = new THREE.Group();
    spinner.position.set(2.45, 0.2, 0);

    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(2.65, 2.85, 0.24, 48),
      new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.72, roughness: 0.18 }),
    );
    spinner.add(disc);

    const neonRim = new THREE.Mesh(
      new THREE.TorusGeometry(2.72, 0.06, 14, 64),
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
      bevelSegments: 5,
      curveSegments: 16,
    });
    chassisGeo.center();
    const chassis = new THREE.Mesh(chassisGeo, carPaint);
    chassis.rotation.y = -Math.PI / 2;
    chassis.position.set(0, 0.74, 0.05);
    spinner.add(chassis);

    // Curved tinted cockpit glass canopy
    const canopy = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 20, 14),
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
      const mirror = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.14, 6, 10), carPaint);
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
      const hl = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.28, 6, 10), headlightMat);
      hl.rotation.z = Math.PI / 2;
      hl.position.set(hx, 0.6, 2.22);
      spinner.add(hl);
    }
    const tailBar = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.05, 1.65, 6, 12),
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
      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.22, 14), metalMat);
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

    // High-segment alloy wheels + red brake calipers
    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 24);
    const wheelMat = new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.7 });
    const rimGeo = new THREE.CylinderGeometry(0.23, 0.23, 0.3, 18);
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
  } else if (shopId === 'island') {
    // Higher-Poly holographic turquoise island with curved palms, villa & pointed megayacht
    const spinner = new THREE.Group();
    spinner.position.set(2.4, 1.05, 0);

    const ocean = new THREE.Mesh(
      new THREE.CylinderGeometry(2.45, 2.45, 0.22, 48),
      new THREE.MeshStandardMaterial({
        color: '#14b8a6',
        emissive: '#0d9488',
        emissiveIntensity: 0.65,
        roughness: 0.12,
      }),
    );
    spinner.add(ocean);

    const holoRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.54, 0.055, 12, 64),
      new THREE.MeshStandardMaterial({
        color: '#5eead4',
        emissive: '#2dd4bf',
        emissiveIntensity: 1.5,
      }),
    );
    holoRing.rotation.x = Math.PI / 2;
    holoRing.position.y = 0.12;
    spinner.add(holoRing);

    // Smooth dome-like tropical sand island + green hillside
    const sand = new THREE.Mesh(
      new THREE.SphereGeometry(1.65, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.48),
      new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.85 }),
    );
    sand.scale.set(1, 0.45, 0.92);
    sand.position.y = 0.08;
    spinner.add(sand);

    const grassCap = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.45),
      new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.7 }),
    );
    grassCap.scale.set(1, 0.42, 0.92);
    grassCap.position.y = 0.34;
    spinner.add(grassCap);

    // Modern luxury villa with infinity pool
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

    // Two detailed curved palm trees with 7 arching fronds each!
    const palm1 = buildCurvedPalmTree(1.05, 0.28);
    palm1.position.set(0.42, 0.65, 0.22);
    const palm2 = buildCurvedPalmTree(0.88, -0.24);
    palm2.position.set(0.18, 0.68, -0.52);
    spinner.add(palm1, palm2);

    // Sleek sculpted megayacht with pointed bow & upper bridge deck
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
      new THREE.CapsuleGeometry(0.14, 0.42, 6, 12),
      new THREE.MeshStandardMaterial({ color: '#0ea5e9', metalness: 0.7, roughness: 0.15 }),
    );
    yachtCabin.rotation.x = Math.PI / 2;
    yachtCabin.position.set(-1.42, 0.44, 0.56);
    spinner.add(yachtHull, yachtCabin);

    spinner.userData.spinSpeed = 0.45;
    group.add(spinner);
    group.userData.spinners = [spinner];
  } else if (shopId === 'space') {
    // Higher-Poly Lathe aerospace rocket with engine bells, curved ogive nose & launch gantry!
    const spinner = new THREE.Group();
    spinner.position.set(0, 0.3, -2.5);

    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(3.3, 3.65, 0.4, 48),
      new THREE.MeshStandardMaterial({ color: '#1e1b4b', metalness: 0.78, roughness: 0.18 }),
    );
    spinner.add(pad);

    // Smooth LatheGeometry multi-stage rocket hull & curved ogive nose fairing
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
      new THREE.LatheGeometry(rocketPts, 28),
      new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        metalness: 0.68,
        roughness: 0.16,
      }),
    );
    spinner.add(rocketHull);

    // Purple interstage accent collar & glowing cockpit band
    const stageBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.96, 1.01, 0.46, 32),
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
      new THREE.TorusGeometry(0.86, 0.075, 12, 36),
      new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#38bdf8',
        emissiveIntensity: 1.65,
      }),
    );
    windowRing.rotation.x = Math.PI / 2;
    windowRing.position.y = 4.25;
    spinner.add(windowRing);

    // 4 sculpted rocket engine nozzle bells + glowing plasma plumes!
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
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 0.42, 16), bellMat);
      bell.position.set(nx, 0.95, nz);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.78, 14), flameMat);
      flame.rotation.x = Math.PI;
      flame.position.set(nx, 0.42, nz);
      spinner.add(bell, flame);
    }

    const ringA = new THREE.Mesh(
      new THREE.TorusGeometry(2.45, 0.08, 14, 64),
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
      new THREE.TorusGeometry(2.9, 0.06, 14, 64),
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

    // Sculpted swept aerodynamic delta fins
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

    spinner.userData.spinSpeed = 0.55;
    group.add(spinner);
    group.userData.spinners = [spinner];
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
  for (const hx of [-0.98, 0.98]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.12), headlightMat);
    hl.position.set(hx, 1.18, 5.84);
    cargoGroup.add(hl);
  }

  // Windschutzscheibe & Seitenspiegel
  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(2.36, 0.88, 0.12),
    new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      metalness: 0.72,
      roughness: 0.12,
      transparent: true,
      opacity: 0.78,
    }),
  );
  windshield.position.set(0, 2.24, 4.78);
  windshield.rotation.x = -0.14;

  for (const mx of [-1.52, 1.52]) {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.2), darkMat);
    mirror.position.set(mx, 2.15, 4.55);
    cargoGroup.add(mirror);
  }
  cargoGroup.add(cabMain, cabStripe, hood, grille, frontBumper, windshield);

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

  // Schattenwurf nur für Karosserie & Türen (NICHT für die 36 Geldpaletten & Banderolen!)
  enableShadows(truck, true, true);

  // =========================================================================
  // 36 GROSSE HUEBENTHALER-GELDPALETTEN ALS 4 INSTANCEDMESHES (252 -> 4 Draw Calls!)
  // =========================================================================
  const initialBillStyle = getBillStyle(0);
  const bandMat = new THREE.MeshStandardMaterial({
    color: initialBillStyle.bandColor,
    emissive: initialBillStyle.bandColor,
    emissiveIntensity: 0.16,
    roughness: 0.32,
  });
  const cashTopMat = new THREE.MeshStandardMaterial({
    map: makeTruckCashTopTexture(initialBillStyle),
    emissive: initialBillStyle.color,
    emissiveIntensity: 0.2,
    roughness: 0.3,
  });

  const bigSpecs = [];
  for (let layer = 0; layer < 4; layer++) {
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        bigSpecs.push([
          -0.82 + col * 0.82,
          1.0 + layer * 0.44,
          -0.25 - row * 1.15,
          (col - 1) * 0.08 + (layer % 2) * 0.05,
        ]);
      }
    }
  }
  const spillSpecs = [
    [-0.9, 0.24, -2.75, 0.32],
    [0.05, 0.24, -2.68, -0.18],
    [0.92, 0.24, -2.82, 0.44],
    [-0.45, 0.58, -2.85, 0.14],
    [0.45, 0.58, -2.85, -0.28],
    [0.0, 0.9, -2.85, 0.48],
    [-1.05, 0.22, -3.45, -0.45],
    [-0.22, 0.24, -3.55, 0.22],
    [0.68, 0.22, -3.48, -0.16],
    [-0.6, 0.22, -4.15, 0.65],
    [0.35, 0.22, -4.1, -0.38],
    [0.0, 0.54, -3.65, 0.12],
  ];

  const cashPileGroup = new THREE.Group();
  truck.add(cashPileGroup);

  const bigPalletGeo = new THREE.BoxGeometry(0.72, 0.4, 0.92);
  const bigStrapGeo = new THREE.BoxGeometry(0.11, 0.42, 0.94);
  const spillGeo = new THREE.BoxGeometry(0.62, 0.32, 0.44);
  const spillStrapGeo = new THREE.BoxGeometry(0.1, 0.34, 0.46);

  const bigPalletInst = new THREE.InstancedMesh(bigPalletGeo, cashTopMat, bigSpecs.length);
  const bigStrapInst = new THREE.InstancedMesh(bigStrapGeo, bandMat, bigSpecs.length);
  const spillInst = new THREE.InstancedMesh(spillGeo, cashTopMat, spillSpecs.length);
  const spillStrapInst = new THREE.InstancedMesh(spillStrapGeo, bandMat, spillSpecs.length);
  for (const inst of [bigPalletInst, bigStrapInst, spillInst, spillStrapInst]) {
    inst.castShadow = false;
    inst.receiveShadow = true;
    cashPileGroup.add(inst);
  }

  const dummy = new THREE.Object3D();
  const strapOffset = new THREE.Vector3();
  bigSpecs.forEach(([cx, cy, cz, rotY], i) => {
    dummy.position.set(cx, cy, cz);
    dummy.rotation.set(0, rotY, 0);
    dummy.updateMatrix();
    bigPalletInst.setMatrixAt(i, dummy.matrix);

    strapOffset.set(-0.16, 0, 0).applyAxisAngle(THREE.Object3D.DEFAULT_UP, rotY);
    dummy.position.set(cx + strapOffset.x, cy, cz + strapOffset.z);
    dummy.updateMatrix();
    bigStrapInst.setMatrixAt(i, dummy.matrix);
  });
  spillSpecs.forEach(([cx, cy, cz, rotY], i) => {
    dummy.position.set(cx, cy, cz);
    dummy.rotation.set(0, rotY, 0);
    dummy.updateMatrix();
    spillInst.setMatrixAt(i, dummy.matrix);

    strapOffset.set(-0.16, 0, 0).applyAxisAngle(THREE.Object3D.DEFAULT_UP, rotY);
    dummy.position.set(cx + strapOffset.x, cy, cz + strapOffset.z);
    dummy.updateMatrix();
    spillStrapInst.setMatrixAt(i, dummy.matrix);
  });
  bigPalletInst.instanceMatrix.needsUpdate = true;
  bigStrapInst.instanceMatrix.needsUpdate = true;
  spillInst.instanceMatrix.needsUpdate = true;
  spillStrapInst.instanceMatrix.needsUpdate = true;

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

  truck.userData = {
    beaconMat,
    leftDoorPivot,
    rightDoorPivot,
    cashPileGroup,
    cashTopMat,
    bandMat,
    bigPalletInst,
    bigStrapInst,
    spillInst,
    spillStrapInst,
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
    car.add(wheelPivot);
    wheels.push(wheelPivot);
  }

  enableShadows(car, true, true);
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
  // ONLY smashed glass shards from the armored truck crash — NO police barrier tape or cones!
  const shardMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    transparent: true,
    opacity: 0.66,
    roughness: 0.1,
    metalness: 0.32,
    side: THREE.DoubleSide,
  });
  const shardCoords = [
    [-3.4, 8.6],
    [-2.5, 9.4],
    [-4.1, 10.1],
    [-1.6, 10.4],
    [-5.2, 10.7],
    [-2.1, 8.2],
    [-0.5, 10.2],
    [-3.8, 11.4],
    [-1.2, 11.2],
  ];
  for (let i = 0; i < shardCoords.length; i++) {
    const [sx, sz] = shardCoords[i];
    const shard = new THREE.Mesh(new THREE.CircleGeometry(0.24 + (i % 3) * 0.11, 3), shardMat);
    shard.rotation.x = -Math.PI / 2;
    shard.rotation.z = i * 1.1;
    shard.position.set(sx, 0.025, sz);
    group.add(shard);
  }
  return group;
}

function buildRealisticOutdoors() {
  const group = new THREE.Group();

  // Architectural glass-and-steel mall entrance canopy overhang
  const canopyMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.6, roughness: 0.3 });
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(16, 0.35, 4.4), canopyMat);
  canopy.position.set(0, 4.6, 13.4);
  canopy.castShadow = true;
  group.add(canopy);
  for (const cx of [-7.4, 7.4]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 4.6, 14), canopyMat);
    post.position.set(cx, 2.3, 15.2);
    post.castShadow = true;
    group.add(post);
  }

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
  const coin = new THREE.Mesh(
    new THREE.CylinderGeometry(1.02, 1.02, 0.2, 32),
    [coinRimMat, coinFaceMat, coinFaceMat],
  );
  coin.rotation.order = 'YXZ';
  coin.rotation.x = Math.PI / 2;
  coin.position.y = 2.95;
  group.add(coin);

  enableShadows(group, true, true);
  group.userData = { coin, jetRing };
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
  ctx.fillText('[F] / [Tab] / [U] ÖFFNEN', 256, 316);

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
  const column = new THREE.Mesh(new THREE.BoxGeometry(0.96, 2.35, 0.56), bodyMat);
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

  const screenFrame = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.96, 0.08), trimMat);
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
  return clouds;
}

function buildChandelier(zPos) {
  const group = new THREE.Group();
  group.position.set(0, WORLD_CONFIG.ceilingY - 1.9, zPos);

  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 2.0, 8),
    new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.85, roughness: 0.2 }),
  );
  rod.position.y = 1.0;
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
  canvas.width = 896;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const W = 896;
  const H = 256;
  ctx.clearRect(0, 0, W, H);

  if (shop.id === 'kiosk') {
    // 1. Kiosk & Süßigkeiten: Retro-Markise + Spezi-Sunset-Dose links + Lollipop-Emblem rechts
    ctx.fillStyle = '#faf3e0';
    ctx.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 56) {
      ctx.fillStyle = (x / 56) % 2 === 0 ? '#dc2626' : '#fef9c3';
      ctx.fillRect(x, 0, 56, 40);
      ctx.beginPath();
      ctx.arc(x + 28, 40, 28, 0, Math.PI);
      ctx.fill();
    }
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, W - 16, H - 16);

    // Retro-Spezi-Emblem links
    drawSpeziSunsetWaves(ctx, 42, 74, 68, 126);
    ctx.strokeStyle = '#1c1330';
    ctx.lineWidth = 5;
    ctx.strokeRect(42, 74, 68, 126);

    // Lollipop-Icon rechts
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(818, 154);
    ctx.lineTo(818, 210);
    ctx.stroke();
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.arc(818, 122, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(818, 122, 20, 0, Math.PI * 1.5);
    ctx.stroke();

    ctx.fillStyle = '#0c4a6e';
    ctx.font = '900 62px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KIOSK & SÜSSIGKEITEN', 456, 128, 635);

    ctx.fillStyle = '#c2410c';
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillText('SNACKS  •  LIMONADE  •  GÖTTERTRUNK', 456, 198);
  } else if (shop.id === 'sneaker') {
    // 2. Sneaker-Store: Urban Streetwear Mattschwarz + Signal-Orange Slash + High-Top-Icon
    ctx.fillStyle = '#141417';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(230, 0);
    ctx.lineTo(162, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(246, 0);
    ctx.lineTo(266, 0);
    ctx.lineTo(198, H);
    ctx.lineTo(178, H);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(32, 160);
    ctx.lineTo(54, 86);
    ctx.lineTo(94, 86);
    ctx.lineTo(106, 122);
    ctx.lineTo(156, 134);
    ctx.quadraticCurveTo(174, 148, 162, 166);
    ctx.lineTo(32, 166);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#141417';
    ctx.fillRect(32, 166, 132, 12);

    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, W - 16, H - 16);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 900 72px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SNEAKER-STORE', 542, 114, 595);

    ctx.fillStyle = '#fb923c';
    ctx.font = '800 27px system-ui, sans-serif';
    ctx.fillText('LIMITED DROPS  •  STREETWEAR', 542, 188);
  } else if (shop.id === 'electronics') {
    // 3. Elektronik-Markt: Tiefblau-Metall + leuchtende PCB-Leiterbahnen + Prozessor-Emblem
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#091124');
    grad.addColorStop(0.55, '#172554');
    grad.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 4;
    for (const cy of [44, 212]) {
      ctx.beginPath();
      ctx.moveTo(26, cy);
      ctx.lineTo(158, cy);
      ctx.lineTo(186, cy + (cy < 100 ? 22 : -22));
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(W - 26, cy);
      ctx.lineTo(W - 110, cy);
      ctx.lineTo(W - 134, cy + (cy < 100 ? 18 : -18));
      ctx.stroke();
    }

    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 5;
    for (let p = 0; p < 4; p++) {
      const py = 92 + p * 22;
      ctx.beginPath();
      ctx.moveTo(34, py);
      ctx.lineTo(54, py);
      ctx.moveTo(140, py);
      ctx.lineTo(160, py);
      ctx.stroke();
    }
    ctx.strokeRect(54, 80, 86, 86);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(74, 100, 46, 46);
    ctx.fillStyle = '#091124';
    ctx.fillRect(86, 112, 22, 22);

    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, W - 16, H - 16);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 62px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ELEKTRONIK-MARKT', 524, 114, 630);

    ctx.fillStyle = '#7dd3fc';
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillText('HIGH-END TECH  •  AUDIO  •  8K', 524, 188);
  } else if (shop.id === 'gucci') {
    // 4. Gucci-Boutique: Pariser Haute-Couture Mattschwarz + Gold-Doppelrahmen + Grün-Rot-Grün-Webstreifen
    ctx.fillStyle = '#0b0b0a';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#14532d';
    ctx.fillRect(24, 24, W - 48, 13);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(24, 37, W - 48, 16);
    ctx.fillStyle = '#14532d';
    ctx.fillRect(24, 53, W - 48, 13);

    ctx.strokeStyle = '#d4a843';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, W - 20, H - 20);
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, W - 48, H - 48);

    ctx.fillStyle = '#f5d77f';
    for (const dx of [74, W - 74]) {
      ctx.beginPath();
      ctx.moveTo(dx, 132);
      ctx.lineTo(dx + 14, 146);
      ctx.lineTo(dx, 160);
      ctx.lineTo(dx - 14, 146);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#f5d77f';
    ctx.font = '700 72px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('G U C C I', 448, 138, 660);

    ctx.fillStyle = '#d4a843';
    ctx.font = '700 25px Georgia, serif';
    ctx.fillText('B O U T I Q U E   •   M I L A N O', 448, 202);
  } else if (shop.id === 'supercar') {
    // 5. Supersportwagen-Showroom: Rosso Corsa Rot + Carbon-Finish + Zielflagge + GT-Wappen
    ctx.fillStyle = '#111113';
    ctx.fillRect(0, 0, W, H);
    const grad = ctx.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0, '#7f1d1d');
    grad.addColorStop(0.52, '#dc2626');
    grad.addColorStop(1, '#18181b');
    ctx.fillStyle = grad;
    ctx.fillRect(10, 10, W - 20, H - 20);

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(48, 62);
    ctx.lineTo(126, 62);
    ctx.lineTo(126, 148);
    ctx.quadraticCurveTo(87, 198, 48, 148);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#15803d';
    ctx.fillRect(48, 62, 26, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(74, 62, 26, 16);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(100, 62, 26, 16);
    ctx.fillStyle = '#111113';
    ctx.font = 'italic 900 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GT', 87, 128);

    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#18181b';
        ctx.fillRect(W - 122 + c * 34, 24 + r * 34, 34, 34);
      }
    }
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, W - 20, H - 20);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 900 58px Georgia, serif';
    ctx.fillText('SUPERSPORTWAGEN', 446, 108, 600);

    ctx.fillStyle = '#fde047';
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillText('HYPERCAR SHOWROOM  •  MODENA', 446, 184);
  } else if (shop.id === 'island') {
    // 6. Privatinsel-Makler: Lagunen-Türkis -> Goldener Sonnenuntergang + Sonne + Palmen-Silhouette
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#0f766e');
    grad.addColorStop(0.62, '#14b8a6');
    grad.addColorStop(1, '#f59e0b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(108, 122, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#042f2e';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(96, 206);
    ctx.quadraticCurveTo(116, 148, 126, 114);
    ctx.stroke();
    ctx.fillStyle = '#065f46';
    for (const ang of [-2.4, -1.7, -0.7, 0.1]) {
      ctx.beginPath();
      ctx.ellipse(
        126 + Math.cos(ang) * 26,
        114 + Math.sin(ang) * 18,
        28,
        8,
        ang,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }

    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, W - 20, H - 20);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 60px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PRIVATINSEL-MAKLER', 514, 110, 640);

    ctx.fillStyle = '#042f2e';
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillText('EXKLUSIVE SÜDSEE-ATOLLE  •  RESORTS', 514, 186);
  } else {
    // 7. Raumfahrt-Kiosk: Weltraum-Indigo + Sternenfeld + gold-violetter Saturn-Ring + Rakete
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#0a061e');
    grad.addColorStop(0.5, '#2e1065');
    grad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#fef9c3';
    for (let i = 0; i < 48; i++) {
      const sx = ((i * 137) % (W - 60)) + 30;
      const sy = ((i * 73) % (H - 50)) + 25;
      ctx.fillRect(sx, sy, i % 3 === 0 ? 4 : 2, i % 3 === 0 ? 4 : 2);
    }

    ctx.strokeStyle = '#d4a843';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(110, 128, 70, 26, -0.38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#c084fc';
    ctx.beginPath();
    ctx.arc(110, 128, 30, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(816, 78);
    ctx.lineTo(834, 128);
    ctx.lineTo(834, 174);
    ctx.lineTo(798, 174);
    ctx.lineTo(798, 128);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(806, 176);
    ctx.lineTo(816, 204);
    ctx.lineTo(826, 176);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, W - 20, H - 20);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 62px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RAUMFAHRT-KIOSK', 474, 110, 595);

    ctx.fillStyle = '#fde047';
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillText('ORBITAL FLIGHTS  •  GALAXY TRAVEL', 474, 186);
  }

  tex.needsUpdate = true;
  return tex;
}

function makeCrackedGlassTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(186, 230, 253, 0.24)';
  ctx.fillRect(0, 0, 512, 512);

  // Realistische Spinnennetz-Glasrisse um die Einschlagsstelle
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.lineWidth = 3;
  const cx = 390;
  const cy = 340;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.12;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    const midR = 110 + (i % 3) * 40;
    const endR = 260 + (i % 4) * 55;
    ctx.lineTo(cx + Math.cos(a) * midR, cy + Math.sin(a) * midR);
    ctx.lineTo(cx + Math.cos(a + 0.08) * endR, cy + Math.sin(a + 0.08) * endR);
    ctx.stroke();
  }
  ctx.lineWidth = 2;
  for (const r of [60, 125, 200]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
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
function buildShatteredEntranceFacade(glassMat, trimMat) {
  const group = new THREE.Group();
  const z = 11.2;

  // Oberer Stahlträger (bündig mit den Seitenwänden bei X = ±13.36)
  const frontHeader = new THREE.Mesh(new THREE.BoxGeometry(26.8, 3.8, 0.6), trimMat);
  frontHeader.position.set(0, 11.9, z);
  group.add(frontHeader);

  // Intakte Scheibe ganz links (-13.1..-10.2) & rechts (+2.4..+13.1) + oberhalb des Einschlags (-10.2..-2.2, y: 4.8..10.0)
  const crackedTex = makeCrackedGlassTexture();
  const crackedGlassMat = new THREE.MeshStandardMaterial({
    map: crackedTex,
    transparent: true,
    opacity: 0.72,
    roughness: 0.14,
    metalness: 0.18,
    side: THREE.DoubleSide,
  });

  const farLeftPane = new THREE.Mesh(new THREE.BoxGeometry(2.9, 10, 0.22), crackedGlassMat);
  farLeftPane.position.set(-11.65, 5, z);
  const centerUpperPane = new THREE.Mesh(new THREE.BoxGeometry(12.6, 5.2, 0.22), crackedGlassMat);
  centerUpperPane.position.set(-3.9, 7.4, z);

  // Rechte Fassade mit echten, geöffneten automatischen Eingangs-Schiebetüren (x = 8.4..11.6, y = 0..3.8) für Besucher!
  const rightMidPane = new THREE.Mesh(new THREE.BoxGeometry(6.0, 10, 0.22), glassMat);
  rightMidPane.position.set(5.4, 5, z);
  const rightEdgePane = new THREE.Mesh(new THREE.BoxGeometry(1.5, 10, 0.22), glassMat);
  rightEdgePane.position.set(12.35, 5, z);
  const entranceUpperPane = new THREE.Mesh(new THREE.BoxGeometry(3.2, 6.2, 0.22), glassMat);
  entranceUpperPane.position.set(10.0, 6.9, z);
  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, 0.36), trimMat);
  doorHeader.position.set(10.0, 3.85, z);
  const slidingDoorMat = new THREE.MeshStandardMaterial({
    color: '#e0f2fe',
    transparent: true,
    opacity: 0.45,
    roughness: 0.1,
    metalness: 0.22,
    side: THREE.DoubleSide,
  });
  for (const dx of [7.65, 12.35]) {
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.5, 3.7, 0.08), slidingDoorMat);
    leaf.position.set(dx, 1.85, z + 0.14);
    const leafFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.7, 0.12), trimMat);
    leafFrame.position.set(dx < 10 ? 8.38 : 11.62, 1.85, z + 0.14);
    group.add(leaf, leafFrame);
  }
  const welcomeMat = new THREE.Mesh(
    new THREE.BoxGeometry(3.1, 0.03, 2.2),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.92 }),
  );
  welcomeMat.position.set(10.0, 0.015, z);
  group.add(farLeftPane, centerUpperPane, rightMidPane, rightEdgePane, entranceUpperPane, doorHeader, welcomeMat);

  // Intakte Vertikal-Pfosten (außerhalb des Einschlags + Türrahmen links/rechts der Eingangstür)
  for (const px of [-10.2, 2.4, 8.4, 11.6]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 10, 0.34), trimMat);
    post.position.set(px, 5, z);
    group.add(post);
  }
  const midTransom = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.22, 0.32), trimMat);
  midTransom.position.set(-3.9, 4.8, z);
  group.add(midTransom);

  // 1) Intakte Scheibe über dem Einschlagsloch (nur sichtbar VOR dem Durchbruch im Intro!)
  const intactImpactPane = new THREE.Mesh(new THREE.BoxGeometry(8.2, 4.8, 0.22), glassMat);
  intactImpactPane.position.set(-6.1, 2.4, z);
  intactImpactPane.visible = false;
  group.add(intactImpactPane);

  // 2) Zersprungene Einschlagsstelle (-10.2..-2.0, y: 0..4.8) mit zackigen Rest-Glasspitzen & verbogenem Pfosten!
  const brokenGroup = new THREE.Group();
  const shardGlassMat = new THREE.MeshStandardMaterial({
    color: '#e0f2fe',
    transparent: true,
    opacity: 0.62,
    roughness: 0.08,
    metalness: 0.28,
    side: THREE.DoubleSide,
  });

  // Zackige dreieckige Glas-Reste rund um das Einschlagsloch im Rahmen
  const jaggedTeeth = [
    // Obere hängende Zacken entlang y = 4.75
    [[-10.1, 4.75], [-8.8, 4.75], [-9.6, 3.35]],
    [[-8.8, 4.75], [-7.1, 4.75], [-7.9, 3.85]],
    [[-7.1, 4.75], [-5.2, 4.75], [-6.1, 4.1]],
    [[-5.2, 4.75], [-3.4, 4.75], [-4.1, 3.6]],
    [[-3.4, 4.75], [-2.0, 4.75], [-2.4, 2.95]],
    // Linke Zacken am Pfosten x = -10.1
    [[-10.1, 3.6], [-10.1, 1.9], [-9.1, 2.65]],
    [[-10.1, 1.9], [-10.1, 0.2], [-8.9, 0.85]],
    // Rechte Zacken am Rand x = -2.0
    [[-2.0, 3.2], [-2.0, 1.5], [-2.95, 2.15]],
    [[-2.0, 1.5], [-2.0, 0.1], [-2.85, 0.65]],
  ];

  for (const [[x1, y1], [x2, y2], [x3, y3]] of jaggedTeeth) {
    const shape = new THREE.Shape();
    shape.moveTo(x1, y1);
    shape.lineTo(x2, y2);
    shape.lineTo(x3, y3);
    shape.closePath();
    const tooth = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false }),
      shardGlassMat,
    );
    tooth.position.z = z - 0.04;
    brokenGroup.add(tooth);
  }

  // Vom Laster nach innen weggeknickter Aluminium-Rahmenpfosten!
  const bentPost = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.8, 0.32), trimMat);
  bentPost.position.set(-5.8, 2.1, z - 0.85);
  bentPost.rotation.x = -0.38;
  bentPost.rotation.z = 0.24;
  brokenGroup.add(bentPost);

  group.add(brokenGroup);

  function setShattered(isBroken) {
    const broken = Boolean(isBroken);
    brokenGroup.visible = broken;
    intactImpactPane.visible = !broken;
    // Auch die Nachbarscheiben zeigen erst NACH dem Aufprall Spinnennetz-Risse!
    farLeftPane.material = broken ? crackedGlassMat : glassMat;
    centerUpperPane.material = broken ? crackedGlassMat : glassMat;
  }

  setShattered(true);
  return { group, setShattered };
}

function createCashParticleSystem(scene) {
  const MAX_PARTICLES = 180;
  const geo = new THREE.BoxGeometry(0.28, 0.03, 0.14);
  // 1 einziges InstancedMesh + MeshBasicMaterial (180 -> 0..1 Draw Call, kein PBR pro Partikel!)
  const mat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const instMesh = new THREE.InstancedMesh(geo, mat, MAX_PARTICLES);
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
      instMesh.setColorAt(activeCount, p.color);
      activeCount += 1;
    }
    instMesh.count = activeCount;
    if (activeCount > 0) {
      instMesh.instanceMatrix.needsUpdate = true;
      if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;
    }
  }

  return { spawn, update };
}

export function buildMallWorld(scene) {
  const mallGroup = new THREE.Group();
  scene.add(mallGroup);

  // Ausgewogener Tageshimmel mit klaren Kontrasten
  scene.background = new THREE.Color('#7dbbe6');
  scene.fog = new THREE.Fog('#c8dfef', 56, 148);

  // Ausbalanciertes, edles Kaufhaus-Tageslicht + effiziente 1024px-Schatten (75 % weniger Shadow-Pixel!)
  const hemiLight = new THREE.HemisphereLight('#f2efe6', '#7b7468', 0.88);
  hemiLight.position.set(0, 20, -20);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#fff5e0', 1.18);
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
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.03;
  scene.add(sunLight, sunLight.target);

  const atriumGlow = new THREE.PointLight('#fff6e5', 0.92, 52, 1.45);
  atriumGlow.position.set(0, 11.2, -34);
  scene.add(atriumGlow);

  const entranceFill = new THREE.PointLight('#fff3dc', 0.65, 26, 1.5);
  entranceFill.position.set(-1.5, 5.2, 4.5);
  scene.add(entranceFill);

  // Blaulicht bleibt immer `visible = true` mit `intensity = 0` -> verhindert Shader-Recompile-Ruckler bei 16 s!
  const policeRedLight = new THREE.PointLight('#ef4444', 0, 32, 1.4);
  policeRedLight.position.set(-4.5, 4.5, 14.5);
  const policeBlueLight = new THREE.PointLight('#3b82f6', 0, 32, 1.4);
  policeBlueLight.position.set(4.5, 4.5, 14.5);
  scene.add(policeRedLight, policeBlueLight);

  // Ziehende Wolken & realistischer Außenbereich vor der Glasfront
  const daylightClouds = buildDaylightClouds();
  mallGroup.add(daylightClouds);
  mallGroup.add(buildRealisticOutdoors());

  // Edler, warmer Elfenbein-Marmor-Boden (Standard-Shader mit IBL-Glanz statt teurem Clearcoat!)
  const groundTex = makeLuxuryMarbleTexture('#d5cec0', '#e6e0d3', '#9d9585');
  groundTex.repeat.set(12, 28);
  const groundFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(29, 68),
    new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: 0.24,
      metalness: 0.1,
    }),
  );
  groundFloor.rotation.x = -Math.PI / 2;
  groundFloor.position.set(0, 0, -21);
  groundFloor.receiveShadow = true;
  mallGroup.add(groundFloor);

  const wallMat = new THREE.MeshStandardMaterial({ color: '#ddd6c7', roughness: 0.62 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#1b2b24', metalness: 0.5, roughness: 0.32 });
  const brassTrimMat = new THREE.MeshStandardMaterial({ color: '#c49a3c', metalness: 0.85, roughness: 0.22 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#cde5f5',
    transparent: true,
    opacity: 0.24,
    roughness: 0.1,
    metalness: 0.22,
    side: THREE.DoubleSide,
  });

  // Bündige Innenwände der Mall exakt an der Laufweg-Kante (X = ±13.15, Z = -53.7) mit präzisen Laden- & Durchgangs-Ausschnitten!
  const addSideWallPanel = (xPos, y1, y2, z1, z2) => {
    const h = y2 - y1;
    const d = z2 - z1;
    if (h <= 0.01 || d <= 0.01) return;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.42, h, d), wallMat);
    panel.position.set(xPos, (y1 + y2) / 2, (z1 + z2) / 2);
    panel.receiveShadow = true;
    mallGroup.add(panel);
  };

  const addBackWallPanel = (zPos, y1, y2, x1, x2) => {
    const h = y2 - y1;
    const w = x2 - x1;
    if (h <= 0.01 || w <= 0.01) return;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.42), wallMat);
    panel.position.set((x1 + x2) / 2, (y1 + y2) / 2, zPos);
    panel.receiveShadow = true;
    mallGroup.add(panel);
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

  // Rechte Mall-Wand (X = +13.15): Ausschnitte für Kiosk (-12.1..-3.9), Elektronik (-34.1..-25.9) & OG Supercar (-36.1..-27.9)
  addSideWallPanel(13.15, 0, f2Y, -3.9, mallFrontZ);
  addSideWallPanel(13.15, 3.45, f2Y, -12.1, -3.9);
  addSideWallPanel(13.15, 0, f2Y, -25.9, -12.1);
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
    [-1]: [8, -2, -12.5, -24, -35.5, -48.5],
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

  // Front entrance glass facade — komplett mit zersprungener Einschlagsstelle!
  const entranceFacade = buildShatteredEntranceFacade(glassMat, trimMat);
  mallGroup.add(entranceFacade.group);

  // Semi-transparent skylight canopy
  const skylightRoof = new THREE.Mesh(
    new THREE.PlaneGeometry(29, 70),
    new THREE.MeshBasicMaterial({
      color: '#dcebf5',
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    }),
  );
  skylightRoof.rotation.x = Math.PI / 2;
  skylightRoof.position.set(0, WORLD_CONFIG.ceilingY, -22);
  mallGroup.add(skylightRoof);

  const archGeo = new THREE.TorusGeometry(13.4, 0.26, 8, 24, Math.PI);
  const sharedBeamGeo = new THREE.BoxGeometry(27.5, 0.45, 0.45);
  for (let z = 8; z >= -52; z -= 10) {
    const beam = new THREE.Mesh(sharedBeamGeo, trimMat);
    beam.position.set(0, WORLD_CONFIG.ceilingY - 0.3, z);
    beam.castShadow = true;
    mallGroup.add(beam);

    const arch = new THREE.Mesh(archGeo, trimMat);
    arch.position.set(0, WORLD_CONFIG.ceilingY - 3.6, z);
    arch.scale.set(1, 0.28, 1);
    mallGroup.add(arch);
  }

  for (const cz of [-6, -24, -36, -48]) {
    mallGroup.add(buildChandelier(cz));
  }

  // =========================================================================
  // FLOOR 2 (OBERSEITE, Y = 5.5) – WIDER GALLERIES (±13.4) & BRASS COVE STRIPS
  // =========================================================================
  const upperFloorTex = makeLuxuryMarbleTexture('#ddd6c7', '#ebe5d8', '#9d9585');
  const slabThickness = 0.55;
  const slabY = WORLD_CONFIG.floor2Y - slabThickness / 2;

  function addUpperSlab(xMin, xMax, zMin, zMax) {
    const w = xMax - xMin;
    const d = zMax - zMin;
    const tex = upperFloorTex.clone();
    tex.needsUpdate = true;
    tex.repeat.set(Math.max(1, w / 2.4), Math.max(1, d / 2.4));
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, slabThickness, d),
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.24,
        metalness: 0.1,
      }),
    );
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

  function addRailing(x1, z1, x2, z2) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) return;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(len, railHeight, 0.12), glassMat);
    panel.position.set((x1 + x2) / 2, railY, (z1 + z2) / 2);
    panel.rotation.y = -Math.atan2(dz, dx);
    mallGroup.add(panel);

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

    // Solides Edelstahl-Trägergehäuse (keine gekippte Textur-Box -> KEINE Seitenstreifen!)
    const housingShape = new THREE.Shape();
    housingShape.moveTo(0, 0);
    housingShape.lineTo(rampLenHoriz, 0);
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
      mallGroup.add(glassRail);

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
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.48, 0.85, 24), potMat);
    pot.position.y = 0.425;
    const potRim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.06, 10, 28), potMat);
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
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.72), woodMat);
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

    const shopBgMat = new THREE.MeshStandardMaterial({
      color: shop.id === 'gucci' || shop.id === 'space' ? '#0f172a' : '#f1f5f9',
      roughness: 0.4,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: shop.color,
      emissive: shop.color,
      emissiveIntensity: 1.15,
      roughness: 0.2,
    });

    const interiorFloor = new THREE.Mesh(
      new THREE.BoxGeometry(alcoveDepth, 0.12, alcoveWidth),
      shopBgMat,
    );
    interiorFloor.position.set(alcoveDepth / 2, 0.06, 0);
    interiorFloor.receiveShadow = true;
    facadeGroup.add(interiorFloor);

    const interiorCeiling = new THREE.Mesh(
      new THREE.BoxGeometry(alcoveDepth, 0.16, alcoveWidth),
      shopBgMat,
    );
    interiorCeiling.position.set(alcoveDepth / 2, alcoveHeight, 0);
    facadeGroup.add(interiorCeiling);

    const backWallShop = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, alcoveHeight, alcoveWidth),
      shopBgMat,
    );
    backWallShop.position.set(alcoveDepth, alcoveHeight / 2, 0);
    backWallShop.receiveShadow = true;
    facadeGroup.add(backWallShop);

    for (const sideZ of [-alcoveWidth / 2, alcoveWidth / 2]) {
      const sideDivider = new THREE.Mesh(
        new THREE.BoxGeometry(alcoveDepth, alcoveHeight, 0.35),
        shopBgMat,
      );
      sideDivider.position.set(alcoveDepth / 2, alcoveHeight / 2, sideZ);
      facadeGroup.add(sideDivider);
    }

    // Glowing ceiling light bar inside each shop alcove
    const shopCeilingLight = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.1, alcoveWidth - 1.2),
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: shop.accentColor,
        emissiveIntensity: 1.1,
      }),
    );
    shopCeilingLight.position.set(2.2, alcoveHeight - 0.12, 0);
    facadeGroup.add(shopCeilingLight);

    // Neon portal archway frame
    const headerBar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.38, alcoveWidth + 0.4), accentMat);
    headerBar.position.set(0.15, alcoveHeight - 0.15, 0);
    facadeGroup.add(headerBar);

    for (const sideZ of [-alcoveWidth / 2, alcoveWidth / 2]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, alcoveHeight, 0.36), accentMat);
      post.position.set(0.15, alcoveHeight / 2, sideZ);
      facadeGroup.add(post);
    }

    // Individuell gestaltetes 3D-Markenschild in echtem Leuchtkasten-Rahmen!
    const signTex = makeShopBrandSignTexture(shop);
    const signWidth = isBack ? 9.8 : isGroundFloor ? 7.0 : 7.4;
    const signHeight = isGroundFloor ? 1.38 : 2.05;
    const signCenterY = isGroundFloor ? alcoveHeight + 0.74 : alcoveHeight + 0.88;

    const signBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, signHeight + 0.14, signWidth + 0.16),
      new THREE.MeshStandardMaterial({ color: '#18181b', metalness: 0.72, roughness: 0.25 }),
    );
    signBox.position.set(0.02, signCenterY, 0);
    facadeGroup.add(signBox);

    const signMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(signWidth, signHeight),
      new THREE.MeshBasicMaterial({ map: signTex, side: THREE.FrontSide }),
    );
    signMesh.rotation.y = -Math.PI / 2;
    signMesh.position.set(-0.12, signCenterY, 0);
    facadeGroup.add(signMesh);

    const props = buildShopProps(shop.id, shop.color);
    if (isBack) {
      props.rotation.y = -Math.PI / 2;
      props.position.set(0.6, 0, 0);
    }
    facadeGroup.add(props);
    if (props.userData.spinners) {
      animatedSpinners.push(...props.userData.spinners);
    }

    const zoneRing = makeZoneRing(shop.color, layout.zoneRadius);
    zoneRing.position.set(layout.zoneX, layout.y, layout.zoneZ);
    shopGroup.add(zoneRing);

    const initiallyUnlocked = shop.unlockThreshold === 0;
    let barrierGroup = null;
    let barrierField = null;
    if (!initiallyUnlocked) {
      barrierGroup = new THREE.Group();
      barrierField = new THREE.Mesh(
        new THREE.PlaneGeometry(alcoveWidth - 0.4, alcoveHeight - 0.3),
        new THREE.MeshBasicMaterial({
          color: '#f43f5e',
          transparent: true,
          opacity: 0.3,
          side: THREE.DoubleSide,
        }),
      );
      barrierField.rotation.y = -Math.PI / 2;
      barrierField.position.set(-0.2, (alcoveHeight - 0.3) / 2, 0);
      barrierGroup.add(barrierField);

      const lockTex = makeLockBannerTexture(shop);
      const lockBanner = new THREE.Mesh(
        new THREE.PlaneGeometry(isGroundFloor ? 4.0 : 4.4, isGroundFloor ? 1.45 : 1.65),
        new THREE.MeshBasicMaterial({ map: lockTex, side: THREE.DoubleSide }),
      );
      lockBanner.rotation.y = -Math.PI / 2;
      lockBanner.position.set(-0.32, alcoveHeight * 0.48, 0);
      barrierGroup.add(lockBanner);

      facadeGroup.add(barrierGroup);
    }

    shopVisuals[shop.id] = {
      shop,
      layout,
      zoneRing,
      barrierGroup,
      barrierField,
      unlocked: initiallyUnlocked,
      openProgress: initiallyUnlocked ? 1 : 0,
    };
  }

  const cashParticles = createCashParticleSystem(scene);
  let animTime = 0;
  let slotSpinVisualTimer = 0;
  let lastTruckVisibleCount = -1;
  const stepMatrix = new THREE.Matrix4();

  function syncUnlockedShops(unlockedIds) {
    for (const shop of SHOPS) {
      const vis = shopVisuals[shop.id];
      const nowUnlocked = unlockedIds.includes(shop.id);
      if (nowUnlocked && !vis.unlocked) {
        vis.unlocked = true;
      } else if (!nowUnlocked && vis.unlocked) {
        vis.unlocked = false;
        vis.openProgress = 0;
        if (vis.barrierGroup) {
          vis.barrierGroup.visible = true;
          vis.barrierGroup.position.y = 0;
          vis.barrierField.material.opacity = 0.3;
        }
      }
    }
  }

  function resetShopVisuals() {
    for (const shop of SHOPS) {
      const vis = shopVisuals[shop.id];
      const unlocked = shop.unlockThreshold === 0;
      vis.unlocked = unlocked;
      vis.openProgress = unlocked ? 1 : 0;
      if (vis.barrierGroup) {
        vis.barrierGroup.visible = !unlocked;
        vis.barrierGroup.position.y = 0;
        vis.barrierField.material.opacity = 0.3;
      }
    }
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
    truck.userData.cashPileGroup.visible = t >= TRUCK_CRASH_IMPACT_T + 0.08;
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
    const { cashTopMat, bandMat } = truck.userData;
    if (cashTopMat) {
      if (cashTopMat.map) cashTopMat.map.dispose();
      cashTopMat.map = makeTruckCashTopTexture(style);
      cashTopMat.emissive.set(style.color);
      cashTopMat.needsUpdate = true;
    }
    if (bandMat) {
      bandMat.color.set(style.bandColor);
      bandMat.emissive.set(style.bandColor);
    }
  }

  /**
   * Lässt den Geldberg im/am Transporter weitgehend linear zu den 50 Mrd. Huebenthalern schrumpfen!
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
    ud.bigStrapInst.count = bigVis;
    ud.spillInst.count = spillVis;
    ud.spillStrapInst.count = spillVis;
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
    const foundSet = new Set(foundRelicIds);
    for (const relic of MALL_RELICS) {
      if (foundSet.has(relic.id)) continue;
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

  const TERMINAL_COLOR_READY = new THREE.Color('#22c55e');
  const TERMINAL_COLOR_IDLE = new THREE.Color('#d4a843');
  let lastTerminalReady = null;

  function update(
    dt,
    timeRemaining,
    activeZoneId,
    { upgradeAffordable = false, onPoliceAudio = null, bustedMode = false, secretDealReady = false } = {},
  ) {
    animTime += dt;

    // Sanfter Wolkenzug
    daylightClouds.position.x = Math.sin(animTime * 0.04) * 6;

    // Mechanisch fahrende 3D-Rolltreppenstufen per InstancedMesh (2 statt 288 Draw Calls!)
    const stepCycleSpeed = 2.6;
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
      policeRedLight.intensity = redOn ? intensity : 0.1;
      policeBlueLight.intensity = redOn ? 0.1 : intensity;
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
      policeRedLight.intensity = 0;
      policeBlueLight.intensity = 0;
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

    for (const shop of SHOPS) {
      const vis = shopVisuals[shop.id];
      const active = activeZoneId === shop.id;
      vis.zoneRing.userData.dashedRing.rotation.z += dt * (active ? 4.2 : 0.7);
      vis.zoneRing.userData.innerFill.material.opacity = vis.unlocked
        ? active
          ? 0.42
          : 0.18 + Math.sin(animTime * 3 + shop.tier) * 0.05
        : 0.05;
      vis.zoneRing.userData.outerRing.material.opacity = vis.unlocked ? 0.94 : 0.25;

      if (vis.barrierGroup && vis.unlocked && vis.openProgress < 1) {
        vis.openProgress = Math.min(1, vis.openProgress + dt * 2.2);
        vis.barrierGroup.position.y = vis.openProgress * 5.2;
        vis.barrierField.material.opacity = Math.max(0, 0.3 * (1 - vis.openProgress));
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

    cashParticles.update(dt);
  }

  return {
    shopVisuals,
    cashParticles,
    syncUnlockedShops,
    resetShopVisuals,
    setShadowsEnabled,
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
