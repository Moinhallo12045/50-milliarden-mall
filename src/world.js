import * as THREE from 'three';
import { SHOPS, formatMoney, getBillStyle } from './economy.js';
import { drawTintedUELogo, onUELogoReady } from './ueLogo.js';

export const WORLD_CONFIG = {
  floor2Y: 5.5,
  ceilingY: 13.8,
  rampStartZ: -3.0,
  rampEndZ: -21.0,
  leftRampX: { min: -5.5, max: -2.7 },
  rightRampX: { min: 2.7, max: 5.5 },
  bounds: { minX: -10.0, maxX: 10.0, minZ: -52.8, maxZ: 10.2 },
  atriumVoid: { minX: -5.2, maxX: 5.2, minZ: -44.0, maxZ: -25.0 },
  truckObstacle: { minX: -8.6, maxX: -2.6, minZ: 2.8, maxZ: 9.8 },
  fountainObstacle: { minX: -2.3, maxX: 2.3, minZ: -36.8, maxZ: -32.2 },
  elevatorObstacle: { minX: -1.08, maxX: 1.08, minZ: -20.85, maxZ: -18.45 },
  elevatorUnloadZone: { x: 0, y: 0, z: -16.6, radius: 2.35 },
  terminalObstacle: { minX: 4.55, maxX: 5.75, minZ: 4.45, maxZ: 5.65 },
  terminalZone: { x: 3.9, y: 0, z: 4.0, radius: 2.45 },
  spawn: { x: 1.8, y: 0, z: 7.4, yaw: 0.16, pitch: -0.04 },
  pickupZone: {
    x: -1.2,
    y: 0,
    z: 2.8,
    radius: 3.4,
    particleOrigin: new THREE.Vector3(-3.3, 1.3, 4.0),
  },
};

export const SHOP_LAYOUTS = {
  kiosk: {
    side: 'right',
    floor: 1,
    y: 0,
    x: 10.5,
    z: -8.0,
    zoneX: 8.1,
    zoneZ: -8.0,
    zoneRadius: 2.9,
    counterTarget: new THREE.Vector3(11.4, 1.6, -8.0),
  },
  sneaker: {
    side: 'left',
    floor: 1,
    y: 0,
    x: -10.5,
    z: -18.0,
    zoneX: -8.1,
    zoneZ: -18.0,
    zoneRadius: 2.9,
    counterTarget: new THREE.Vector3(-11.4, 1.6, -18.0),
  },
  electronics: {
    side: 'right',
    floor: 1,
    y: 0,
    x: 10.5,
    z: -30.0,
    zoneX: 8.1,
    zoneZ: -30.0,
    zoneRadius: 2.9,
    counterTarget: new THREE.Vector3(11.4, 1.6, -30.0),
  },
  gucci: {
    side: 'left',
    floor: 1,
    y: 0,
    x: -10.5,
    z: -42.0,
    zoneX: -8.1,
    zoneZ: -42.0,
    zoneRadius: 2.9,
    counterTarget: new THREE.Vector3(-11.4, 1.6, -42.0),
  },
  supercar: {
    side: 'right',
    floor: 2,
    y: WORLD_CONFIG.floor2Y,
    x: 10.5,
    z: -32.0,
    zoneX: 8.1,
    zoneZ: -32.0,
    zoneRadius: 3.0,
    counterTarget: new THREE.Vector3(11.6, WORLD_CONFIG.floor2Y + 1.8, -32.0),
  },
  island: {
    side: 'left',
    floor: 2,
    y: WORLD_CONFIG.floor2Y,
    x: -10.5,
    z: -38.0,
    zoneX: -8.1,
    zoneZ: -38.0,
    zoneRadius: 3.0,
    counterTarget: new THREE.Vector3(-11.6, WORLD_CONFIG.floor2Y + 1.8, -38.0),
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

function makeEscalatorTexture(direction = 'up') {
  const isUp = direction === 'up';
  const railColor = isUp ? '#22c55e' : '#f97316';
  const chevronColor = isUp ? '#86efac' : '#fdba74';

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 512);

  // Metallic escalator step grooves
  ctx.fillStyle = '#1e293b';
  for (let y = 0; y < 512; y += 16) {
    ctx.fillRect(16, y, 224, 6);
  }

  // Glowing side accent rails
  ctx.fillStyle = railColor;
  ctx.fillRect(0, 0, 14, 512);
  ctx.fillRect(242, 0, 14, 512);

  // Direction chevrons pointing UP (toward -Z) or DOWN (toward +Z)
  ctx.strokeStyle = chevronColor;
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let y = 76; y < 512; y += 128) {
    ctx.beginPath();
    if (isUp) {
      ctx.moveTo(52, y + 36);
      ctx.lineTo(128, y - 22);
      ctx.lineTo(204, y + 36);
    } else {
      ctx.moveTo(52, y - 22);
      ctx.lineTo(128, y + 36);
      ctx.lineTo(204, y - 22);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3.2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeTruckCashTopTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  function render() {
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 240, 112);
    drawTintedUELogo(ctx, 128, 64, 150, 82, '#14532d', 0.94);
    tex.needsUpdate = true;
  }

  render();
  onUELogoReady(render);
  return tex;
}

function makeHazardTapeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 512, 64);
  ctx.fillStyle = '#0f172a';
  for (let x = -64; x < 576; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 28, 0);
    ctx.lineTo(x + 4, 64);
    ctx.lineTo(x - 24, 64);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSignTexture(title, subtitle, accentColor, bgColor = '#0f172a', badgeText = '') {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 768, 256);
  grad.addColorStop(0, bgColor);
  grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 256);

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 12;
  ctx.strokeRect(10, 10, 748, 236);

  if (badgeText) {
    ctx.fillStyle = accentColor;
    ctx.fillRect(36, 28, 175, 44);
    ctx.fillStyle = '#090d16';
    ctx.font = '900 24px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, 123, 51);
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 54px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 384, badgeText ? 128 : 104, 700);

  ctx.fillStyle = accentColor;
  ctx.font = '700 34px system-ui, -apple-system, sans-serif';
  ctx.fillText(subtitle, 384, 198, 700);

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

  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(0, 0, 512, 192);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 140, 512, 24);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BANK-EXPRESS', 256, 66);
  ctx.fillStyle = '#4ade80';
  ctx.font = '800 34px system-ui, -apple-system, sans-serif';
  ctx.fillText('50.000.000.000 €', 256, 114);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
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

function makeMonopolyPosterTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Classic pastel mint board-game card look!
  ctx.fillStyle = '#d1fae5';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#064e3b';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 236);

  // Red banner bar
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(36, 30, 440, 68);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 36px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MONOPOLY-GELD', 256, 65);

  ctx.fillStyle = '#064e3b';
  ctx.font = '800 30px system-ui, -apple-system, sans-serif';
  ctx.fillText('WIRD HIER AKZEPTIERT!', 256, 144);

  ctx.fillStyle = '#047857';
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('GEHE NICHT ÜBER LOS • GIB ALLES AUS', 256, 198);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSpeziCrate() {
  const group = new THREE.Group();
  const crateMat = new THREE.MeshStandardMaterial({ color: '#4c1d95', roughness: 0.55 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.42, 0.54), crateMat);
  box.position.y = 0.21;
  group.add(box);

  const stripeMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.45 });
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.1, 0.56), stripeMat);
  stripe.position.y = 0.22;
  group.add(stripe);

  // Bottle tops peeking out of the crate
  const bottleMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.25 });
  const capMat = new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.6, roughness: 0.3 });
  const neckGeo = new THREE.CylinderGeometry(0.035, 0.045, 0.16, 8);
  const capGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.03, 8);
  for (let ix = -2; ix <= 2; ix++) {
    for (let iz = -1; iz <= 1; iz++) {
      const neck = new THREE.Mesh(neckGeo, bottleMat);
      neck.position.set(ix * 0.13, 0.48, iz * 0.14);
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.set(ix * 0.13, 0.57, iz * 0.14);
      group.add(neck, cap);
    }
  }

  enableShadows(group, true, true);
  return group;
}

function makeSpeziCanTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Iconic sunset retro stripes (purple -> magenta -> red -> orange -> yellow)
  const stripes = ['#4c1d95', '#9333ea', '#e11d48', '#f97316', '#facc15'];
  const bandH = 256 / stripes.length;
  stripes.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(0, i * bandH, 256, bandH + 2);
  });

  // Dark label band + crisp SPEZI text
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(0, 88, 256, 78);
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 50px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SPEZI', 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSpeziMachineFrontTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#2e1065';
  ctx.fillRect(0, 0, 256, 512);

  // Header rainbow sunset stripes
  const stripes = ['#7e22ce', '#e11d48', '#f97316', '#facc15'];
  stripes.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(14, 16 + i * 24, 228, 24);
  });

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(28, 36, 200, 56);
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SPEZI', 128, 65);

  // Chilled glass display with rows of tiny Spezi cans
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(22, 130, 212, 240);
  ctx.strokeStyle = '#f97316';
  ctx.lineWidth = 4;
  ctx.strokeRect(22, 130, 212, 240);

  for (let row = 0; row < 3; row++) {
    const ry = 148 + row * 74;
    ctx.fillStyle = '#334155';
    ctx.fillRect(26, ry + 54, 204, 6);
    for (let col = 0; col < 4; col++) {
      const rx = 38 + col * 48;
      ctx.fillStyle = col % 2 === 0 ? '#f97316' : '#a855f7';
      ctx.fillRect(rx, ry + 6, 30, 46);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(rx, ry + 22, 30, 14);
    }
  }

  // Cheeky slogan badge (no forced UE- prefix!)
  ctx.fillStyle = '#4ade80';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText('EISKALTE SPEZI', 128, 404);
  ctx.fillStyle = '#fda4af';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('0 % MEZZO MIX!', 128, 428);

  // Dispenser slot
  ctx.fillStyle = '#090d16';
  ctx.fillRect(38, 448, 180, 44);
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 3;
  ctx.strokeRect(38, 448, 180, 44);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSpeziVendingMachine() {
  const machine = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: '#3b0764',
    roughness: 0.3,
    metalness: 0.45,
  });
  const frontTex = makeSpeziMachineFrontTexture();
  const frontMat = new THREE.MeshStandardMaterial({
    map: frontTex,
    emissive: '#ffffff',
    emissiveMap: frontTex,
    emissiveIntensity: 0.42,
    roughness: 0.2,
  });

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 2.35, 0.92),
    [bodyMat, bodyMat, bodyMat, bodyMat, frontMat, bodyMat],
  );
  body.position.y = 1.175;
  machine.add(body);

  // Top glowing Spezi neon strip
  const topStrip = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 0.1, 0.96),
    new THREE.MeshStandardMaterial({
      color: '#f97316',
      emissive: '#f97316',
      emissiveIntensity: 1.5,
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

  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = '#f43f5e';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 176);

  ctx.fillStyle = '#fda4af';
  ctx.font = '800 30px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GESPERRT', 256, 54);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 40px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Ab ${formatMoney(shop.unlockThreshold)}`, 256, 112);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('Run-Ausgaben zum Öffnen', 256, 158);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDirectorySteleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 512);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 496);

  ctx.fillStyle = '#facc15';
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('50-MRD.-MALL', 128, 56);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText('WEGWEISER', 128, 86);

  const lines = [
    ['OG (RAMPEN ↑)', '#facc15'],
    ['T7 Raumfahrt', '#c084fc'],
    ['T6 Privatinsel', '#2dd4bf'],
    ['T5 Sportwagen', '#f87171'],
    ['', '#ffffff'],
    ['ERDGESCHOSS', '#38bdf8'],
    ['T4 Gucci', '#f59e0b'],
    ['T3 Elektronik', '#60a5fa'],
    ['T2 Sneaker', '#fb923c'],
    ['T1 Kiosk', '#38bdf8'],
  ];
  let y = 136;
  for (const [text, color] of lines) {
    if (text) {
      ctx.fillStyle = color;
      ctx.font = text.includes('OG') || text.includes('ERD') ? '800 19px system-ui, sans-serif' : '700 20px system-ui, sans-serif';
      ctx.fillText(text, 128, y);
    }
    y += 34;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDoubleSidedSign(width, height, texture) {
  const group = new THREE.Group();
  const frontMat = new THREE.MeshBasicMaterial({ map: texture, side: THREE.FrontSide });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(width, height), frontMat);
  front.position.z = 0.03;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(width, height), frontMat);
  back.rotation.y = Math.PI;
  back.position.z = -0.03;
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.14, height + 0.14, 0.05),
    new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.7, roughness: 0.3 }),
  );
  group.add(frame, front, back);
  return group;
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

    const carPaint = new THREE.MeshPhysicalMaterial({
      color: '#ef4444',
      metalness: 0.75,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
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
      new THREE.SphereGeometry(0.95, 24, 16),
      new THREE.MeshPhysicalMaterial({
        color: '#090d16',
        metalness: 0.92,
        roughness: 0.06,
        clearcoat: 1,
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
      new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.15, clearcoat: 0.9 }),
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
      new THREE.LatheGeometry(rocketPts, 32),
      new THREE.MeshPhysicalMaterial({
        color: '#f8fafc',
        metalness: 0.65,
        roughness: 0.14,
        clearcoat: 0.95,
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
    group.userData.rocketGroup = rocketHull;
    group.userData.rocketSpinner = spinner;
  } else {
    const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), metalMat);
    box.position.set(1.5, 0.5, 0);
    group.add(box);
  }

  enableShadows(group, true, true);
  return group;
}

function buildArmoredTruck() {
  const truck = new THREE.Group();
  truck.position.set(-5.3, 0, 6.2);
  truck.rotation.y = -0.75;

  const hullMat = new THREE.MeshStandardMaterial({
    color: '#254b7a',
    metalness: 0.52,
    roughness: 0.36,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55 });
  const decalTex = makeTruckDecalTexture();
  const decalMat = new THREE.MeshStandardMaterial({ map: decalTex, roughness: 0.38 });

  const cargo = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 2.6, 5.2),
    [decalMat, decalMat, hullMat, hullMat, hullMat, hullMat],
  );
  cargo.position.set(0, 1.9, 0.4);
  cargo.rotation.z = -0.05;
  truck.add(cargo);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.0, 2.2), hullMat);
  cab.position.set(0, 1.55, 3.8);
  cab.rotation.z = -0.05;
  truck.add(cab);

  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 0.85, 0.12),
    new THREE.MeshPhysicalMaterial({
      color: '#38bdf8',
      metalness: 0.8,
      roughness: 0.12,
      transparent: true,
      opacity: 0.78,
    }),
  );
  windshield.position.set(0, 1.95, 4.91);
  truck.add(windshield);

  // Higher-Poly alloy wheels, bumpers & glowing headlights on the armored truck
  const wheelGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.44, 24);
  const rimGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.47, 16);
  const rimMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.2 });
  for (const [wx, wz] of [
    [-1.45, -1.2],
    [1.45, -1.2],
    [-1.45, 3.2],
    [1.45, 3.2],
  ]) {
    const wheel = new THREE.Mesh(wheelGeo, darkMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.56, wz);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(wx, 0.56, wz);
    truck.add(wheel, rim);
  }
  const rearBumper = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 2.75, 6, 12), rimMat);
  rearBumper.rotation.z = Math.PI / 2;
  rearBumper.position.set(0, 0.66, -2.3);
  truck.add(rearBumper);

  // Swung-wide-open rear armored doors
  const doorGeo = new THREE.BoxGeometry(1.25, 2.2, 0.16);
  const leftDoor = new THREE.Mesh(doorGeo, hullMat);
  leftDoor.position.set(-1.68, 1.75, -1.75);
  leftDoor.rotation.y = -1.75;
  truck.add(leftDoor);

  const rightDoor = new THREE.Mesh(doorGeo, hullMat);
  rightDoor.position.set(1.68, 1.75, -1.75);
  rightDoor.rotation.y = 1.75;
  truck.add(rightDoor);

  // Spilling stacks of glowing emerald banknotes
  const cashMat = new THREE.MeshStandardMaterial({
    color: '#22c55e',
    emissive: '#16a34a',
    emissiveIntensity: 0.55,
    roughness: 0.35,
  });
  const bandMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    emissive: '#a16207',
    emissiveIntensity: 0.3,
    roughness: 0.3,
  });
  const stackPositions = [
    [-0.5, 0.9, -2.1],
    [0.15, 0.9, -2.0],
    [0.65, 0.9, -2.2],
    [-0.2, 1.22, -2.0],
    [0.35, 1.22, -2.1],
    [0.1, 0.22, -2.9],
    [-0.55, 0.18, -3.2],
    [0.72, 0.2, -3.15],
    [0.05, 0.45, -3.0],
    [-0.25, 0.2, -3.65],
    [0.42, 0.2, -3.55],
  ];
  const cashTopMat = new THREE.MeshStandardMaterial({
    map: makeTruckCashTopTexture(),
    emissive: '#16a34a',
    emissiveIntensity: 0.28,
    roughness: 0.35,
  });
  const bundleMats = [cashMat, cashMat, cashTopMat, cashMat, cashMat, cashMat];
  for (const [cx, cy, cz] of stackPositions) {
    const bundle = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.26, 0.34), bundleMats);
    bundle.position.set(cx, cy, cz);
    bundle.rotation.y = (cx + cz) * 1.3;
    truck.add(bundle);

    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.36), bandMat);
    strap.position.copy(bundle.position);
    strap.rotation.copy(bundle.rotation);
    strap.translateX(-0.14);
    truck.add(strap);
  }

  // Flashing amber roof beacons (bloom-ready!)
  const beaconMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    emissive: '#f59e0b',
    emissiveIntensity: 2.0,
  });
  const beaconL = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), beaconMat);
  beaconL.position.set(-0.9, 3.35, -1.6);
  const beaconR = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), beaconMat);
  beaconR.position.set(0.9, 3.35, -1.6);
  truck.add(beaconL, beaconR);

  const signTex = makeSignTexture(
    'GELDTRANSPORTER',
    '[E] gedrückt halten – Bargeld aufnehmen',
    '#4ade80',
    '#052e16',
    '50 MRD. €',
  );
  const sign = makeDoubleSidedSign(3.8, 1.25, signTex);
  sign.position.set(0, 4.15, -2.35);
  truck.add(sign);

  enableShadows(truck, true, true);
  truck.userData = { beaconMat };
  return truck;
}

function buildOutsidePoliceCruiser() {
  const car = new THREE.Group();
  car.position.set(2.4, 0, 15.6);
  car.rotation.y = -0.35;

  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.28, metalness: 0.35 });
  const blueMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.3, metalness: 0.4 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.85, 4.6), whiteMat);
  body.position.y = 0.72;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.28, 4.62), blueMat);
  stripe.position.y = 0.72;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.65, 2.2), blueMat);
  cabin.position.set(0, 1.42, -0.15);
  car.add(body, stripe, cabin);

  const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 14);
  for (const [wx, wz] of [
    [-1.05, 1.35],
    [1.05, 1.35],
    [-1.05, -1.35],
    [1.05, -1.35],
  ]) {
    const w = new THREE.Mesh(wheelGeo, darkMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.38, wz);
    car.add(w);
  }

  const redBarMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#ef4444',
    emissiveIntensity: 2.8,
  });
  const blueBarMat = new THREE.MeshStandardMaterial({
    color: '#3b82f6',
    emissive: '#3b82f6',
    emissiveIntensity: 2.8,
  });
  const redBar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.18, 0.32), redBarMat);
  redBar.position.set(-0.36, 1.84, -0.1);
  const blueBar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.18, 0.32), blueBarMat);
  blueBar.position.set(0.36, 1.84, -0.1);
  car.add(redBar, blueBar);

  car.userData = { redBarMat, blueBarMat };
  return car;
}

function buildCrashTapeAndShards() {
  const group = new THREE.Group();

  // Scattered glass shards near smashed entrance
  const shardMat = new THREE.MeshPhysicalMaterial({
    color: '#bae6fd',
    transparent: true,
    opacity: 0.62,
    roughness: 0.08,
    metalness: 0.3,
    side: THREE.DoubleSide,
  });
  const shardCoords = [
    [-2.4, 8.6],
    [-1.8, 9.2],
    [-3.1, 9.7],
    [-0.9, 9.8],
    [-4.2, 10.1],
    [-1.4, 8.1],
    [0.2, 9.6],
  ];
  for (let i = 0; i < shardCoords.length; i++) {
    const [sx, sz] = shardCoords[i];
    const shard = new THREE.Mesh(new THREE.CircleGeometry(0.24 + (i % 3) * 0.1, 3), shardMat);
    shard.rotation.x = -Math.PI / 2;
    shard.rotation.z = i * 1.1;
    shard.position.set(sx, 0.025, sz);
    group.add(shard);
  }

  // Orange traffic cones & yellow-black police barrier tape across front entrance opening
  const coneMat = new THREE.MeshStandardMaterial({
    color: '#f97316',
    emissive: '#c2410c',
    emissiveIntensity: 0.25,
    roughness: 0.4,
  });
  const conePositions = [
    [-2.1, 10.45],
    [2.6, 10.45],
    [5.8, 10.45],
  ];
  for (const [cx, cz] of conePositions) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 10), coneMat);
    cone.position.set(cx, 0.36, cz);
    cone.castShadow = true;
    group.add(cone);
  }

  const tapeTex = makeHazardTapeTexture();
  const tapeMat = new THREE.MeshBasicMaterial({ map: tapeTex, side: THREE.DoubleSide });
  const tape = new THREE.Mesh(new THREE.PlaneGeometry(7.9, 0.14), tapeMat);
  tape.position.set(1.85, 0.56, 10.45);
  group.add(tape);

  return group;
}

function buildAtriumFountain() {
  const group = new THREE.Group();
  group.position.set(0, 0, -34.5);

  // Higher-Poly 32-segment marble fountain with 8 parabolic water spray arcs!
  const marbleMat = new THREE.MeshPhysicalMaterial({
    color: '#f1f5f9',
    roughness: 0.16,
    clearcoat: 0.65,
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

  const grad = ctx.createLinearGradient(0, 0, 512, 384);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 384);

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 12;
  ctx.strokeRect(12, 12, 488, 360);

  ctx.fillStyle = '#facc15';
  ctx.fillRect(42, 36, 428, 56);
  ctx.fillStyle = '#090d16';
  ctx.font = '900 32px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('UPGRADE-TERMINAL', 256, 65);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '800 28px system-ui, -apple-system, sans-serif';
  ctx.fillText('20 % CASHBACK INVESTIEREN', 256, 144);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 24px system-ui, -apple-system, sans-serif';
  ctx.fillText('[1] Kapazität   [2] Tempo', 256, 206);
  ctx.fillText('[3] Kasse       [4] Aufzug', 256, 246);

  ctx.fillStyle = '#4ade80';
  ctx.font = '900 30px system-ui, -apple-system, sans-serif';
  ctx.fillText('[E] / [Tab] / [U] ÖFFNEN', 256, 320);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildUpgradeTerminal() {
  const group = new THREE.Group();
  group.position.set(5.1, 0, 5.05);
  group.rotation.y = -0.78;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    metalness: 0.65,
    roughness: 0.25,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    metalness: 0.85,
    roughness: 0.2,
  });

  // Base pedestal
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.24, 24), bodyMat);
  base.position.y = 0.12;
  const column = new THREE.Mesh(new THREE.BoxGeometry(0.96, 2.35, 0.56), bodyMat);
  column.position.y = 1.32;
  group.add(base, column);

  // Angled glowing touchscreen display
  const screenTex = makeTerminalScreenTexture();
  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissive: '#ffffff',
    emissiveMap: screenTex,
    emissiveIntensity: 0.45,
    roughness: 0.2,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.88), screenMat);
  screen.position.set(0, 1.72, 0.34);
  screen.rotation.x = -0.18;
  group.add(screen);

  const screenFrame = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.96, 0.08), trimMat);
  screenFrame.position.set(0, 1.72, 0.29);
  screenFrame.rotation.x = -0.18;
  group.add(screenFrame);

  // Pulsing top beacon bar (glows bright green/gold when an upgrade is affordable!)
  const beaconMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#38bdf8',
    emissiveIntensity: 0.9,
  });
  const beacon = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.92, 8, 14), beaconMat);
  beacon.rotation.z = Math.PI / 2;
  beacon.position.set(0, 2.62, 0);
  group.add(beacon);

  enableShadows(group, true, true);
  group.userData = { beaconMat };
  return group;
}

function buildGambaBriefcase() {
  const group = new THREE.Group();
  group.visible = false;

  const caseMat = new THREE.MeshPhysicalMaterial({
    color: '#facc15',
    metalness: 0.88,
    roughness: 0.16,
    clearcoat: 1.0,
    emissive: '#ca8a04',
    emissiveIntensity: 0.55,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: '#a855f7',
    emissive: '#d946ef',
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.52, 0.28), caseMat);
  body.position.y = 0.72;
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.79, 0.12, 0.31), accentMat);
  band.position.y = 0.72;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.032, 8, 16, Math.PI), accentMat);
  handle.position.y = 1.02;
  group.add(body, band, handle);

  // Orbiting glowing halo + vertical light beacon beam so you spot Gamba drops instantly!
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.055, 10, 36),
    new THREE.MeshBasicMaterial({ color: '#fde047' }),
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 0.12;
  group.add(halo);

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.68, 7.5, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#fde047',
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  beam.position.y = 3.8;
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

function createCashParticleSystem(scene) {
  const MAX_PARTICLES = 180;
  const geo = new THREE.BoxGeometry(0.28, 0.03, 0.14);
  const particles = [];

  for (let i = 0; i < MAX_PARTICLES; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: '#4ade80',
      emissive: '#22c55e',
      emissiveIntensity: 0.75,
      roughness: 0.3,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.visible = false;
    scene.add(mesh);
    particles.push({
      mesh,
      active: false,
      age: 0,
      life: 0.6,
      start: new THREE.Vector3(),
      end: new THREE.Vector3(),
      arcHeight: 1.0,
      spin: new THREE.Vector3(),
    });
  }

  let cursor = 0;

  function spawn(fromVec, toVec, billSizeLevel = 0, count = 2) {
    const style = getBillStyle(billSizeLevel);
    for (let i = 0; i < count; i++) {
      const p = particles[cursor];
      cursor = (cursor + 1) % MAX_PARTICLES;
      p.active = true;
      p.age = 0;
      p.life = 0.44 + Math.random() * 0.28;
      p.start.copy(fromVec).add(
        new THREE.Vector3(
          (Math.random() - 0.5) * 0.5,
          (Math.random() - 0.5) * 0.35,
          (Math.random() - 0.5) * 0.5,
        ),
      );
      p.end.copy(toVec).add(
        new THREE.Vector3(
          (Math.random() - 0.5) * 0.8,
          (Math.random() - 0.5) * 0.5,
          (Math.random() - 0.5) * 0.8,
        ),
      );
      p.arcHeight = 0.85 + Math.random() * 1.15;
      p.spin.set(
        (Math.random() - 0.5) * 14,
        (Math.random() - 0.5) * 14,
        (Math.random() - 0.5) * 14,
      );
      p.mesh.material.color.set(style.color);
      p.mesh.material.emissive.set(style.color);
      p.mesh.position.copy(p.start);
      p.mesh.visible = true;
    }
  }

  function update(dt) {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = particles[i];
      if (!p.active) continue;
      p.age += dt;
      const t = p.age / p.life;
      if (t >= 1) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.mesh.position.lerpVectors(p.start, p.end, t);
      p.mesh.position.y += Math.sin(t * Math.PI) * p.arcHeight;
      p.mesh.rotation.x += p.spin.x * dt;
      p.mesh.rotation.y += p.spin.y * dt;
      p.mesh.rotation.z += p.spin.z * dt;
      const scale = t < 0.8 ? 1 : (1 - t) * 5;
      p.mesh.scale.setScalar(Math.max(0.05, scale));
    }
  }

  return { spawn, update };
}

export function buildMallWorld(scene) {
  const mallGroup = new THREE.Group();
  scene.add(mallGroup);

  // Bright, crisp sunlit daylight sky & horizon atmosphere (v2.0!)
  scene.background = new THREE.Color('#7ec8f8');
  scene.fog = new THREE.Fog('#c8e6fb', 48, 132);

  // Rich sunlit daylight lighting with soft architectural shadows
  const hemiLight = new THREE.HemisphereLight('#f8fafc', '#94a3b8', 1.32);
  hemiLight.position.set(0, 20, -20);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#fffdf2', 1.48);
  sunLight.position.set(12, 28, 12);
  sunLight.target.position.set(0, 0, -24);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.left = -20;
  sunLight.shadow.camera.right = 20;
  sunLight.shadow.camera.top = 24;
  sunLight.shadow.camera.bottom = -42;
  sunLight.shadow.camera.near = 4;
  sunLight.shadow.camera.far = 75;
  sunLight.shadow.bias = -0.00045;
  sunLight.shadow.normalBias = 0.03;
  scene.add(sunLight, sunLight.target);

  const atriumGlow = new THREE.PointLight('#f0f9ff', 1.35, 52, 1.3);
  atriumGlow.position.set(0, 11.2, -34);
  scene.add(atriumGlow);

  const entranceFill = new THREE.PointLight('#fffbeb', 1.0, 26, 1.4);
  entranceFill.position.set(-1.5, 5.2, 4.5);
  scene.add(entranceFill);

  const policeRedLight = new THREE.PointLight('#ef4444', 1.2, 30, 1.4);
  policeRedLight.position.set(-4.5, 4.5, 13.5);
  const policeBlueLight = new THREE.PointLight('#3b82f6', 1.2, 30, 1.4);
  policeBlueLight.position.set(4.5, 4.5, 13.5);
  scene.add(policeRedLight, policeBlueLight);

  // Daylight sky clouds drifting outside the glass entrance & roof
  const daylightClouds = buildDaylightClouds();
  mallGroup.add(daylightClouds);

  // Polished reflective marble concourse floor
  const groundTex = makeLuxuryMarbleTexture('#dde6f2', '#f1f5fa', '#94a3b8');
  groundTex.repeat.set(10, 28);
  const groundFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 68),
    new THREE.MeshPhysicalMaterial({
      map: groundTex,
      roughness: 0.2,
      metalness: 0.06,
      clearcoat: 0.55,
      clearcoatRoughness: 0.14,
    }),
  );
  groundFloor.rotation.x = -Math.PI / 2;
  groundFloor.position.set(0, 0, -21);
  groundFloor.receiveShadow = true;
  mallGroup.add(groundFloor);

  // Sunlit daylight concrete sidewalk plaza outside the front glass facade
  const outsidePlaza = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 24),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.75 }),
  );
  outsidePlaza.rotation.x = -Math.PI / 2;
  outsidePlaza.position.set(0, -0.02, 22);
  mallGroup.add(outsidePlaza);

  const wallMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.55 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.55, roughness: 0.3 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#bae6fd',
    transparent: true,
    opacity: 0.28,
    roughness: 0.06,
    metalness: 0.15,
    clearcoat: 0.8,
    side: THREE.DoubleSide,
  });

  // Back wall (North, behind Tier 7)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(26, WORLD_CONFIG.ceilingY, 1.2), wallMat);
  backWall.position.set(0, WORLD_CONFIG.ceilingY / 2, -59.5);
  backWall.receiveShadow = true;
  mallGroup.add(backWall);

  // Side corridor walls + architectural columns placed strictly BETWEEN storefronts (never blocking shops!)
  const columnGlowMat = new THREE.MeshStandardMaterial({
    color: '#e0f2fe',
    emissive: '#38bdf8',
    emissiveIntensity: 0.9,
  });
  const pillarZBySide = {
    [-1]: [8, -2, -12.5, -24, -32.2, -48.5],
    [1]: [8, -2, -14, -24, -38.5, -48.5],
  };
  for (const sideSign of [-1, 1]) {
    const outerSideWall = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, WORLD_CONFIG.ceilingY, 72),
      wallMat,
    );
    outerSideWall.position.set(sideSign * 16.5, WORLD_CONFIG.ceilingY / 2, -22);
    mallGroup.add(outerSideWall);

    for (const z of pillarZBySide[sideSign]) {
      // Smooth rounded 20-segment architectural columns with molded base & capital!
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.46, 0.5, WORLD_CONFIG.ceilingY, 20),
        trimMat,
      );
      pillar.position.set(sideSign * 10.6, WORLD_CONFIG.ceilingY / 2, z);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      mallGroup.add(pillar);

      const capRing = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.5, 0.34, 20), trimMat);
      capRing.position.set(sideSign * 10.6, 0.17, z);
      mallGroup.add(capRing);

      const strip = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.055, WORLD_CONFIG.ceilingY - 1.8, 6, 10),
        columnGlowMat,
      );
      strip.position.set(sideSign * 10.12, WORLD_CONFIG.ceilingY / 2, z);
      mallGroup.add(strip);
    }
  }

  // Front entrance glass facade
  const frontGlassLeft = new THREE.Mesh(new THREE.BoxGeometry(7.5, 10, 0.25), glassMat);
  frontGlassLeft.position.set(-7.5, 5, 11.2);
  const frontGlassRight = new THREE.Mesh(new THREE.BoxGeometry(7.5, 10, 0.25), glassMat);
  frontGlassRight.position.set(7.5, 5, 11.2);
  const frontHeader = new THREE.Mesh(new THREE.BoxGeometry(24, 3.8, 0.6), trimMat);
  frontHeader.position.set(0, 11.9, 11.2);
  mallGroup.add(frontGlassLeft, frontGlassRight, frontHeader);

  // Bright sunlit glass skylight canopy (semi-transparent so daylight sky shines in!)
  const skylightRoof = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 70),
    new THREE.MeshBasicMaterial({
      color: '#e0f2fe',
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
    }),
  );
  skylightRoof.rotation.x = Math.PI / 2;
  skylightRoof.position.set(0, WORLD_CONFIG.ceilingY, -22);
  mallGroup.add(skylightRoof);

  const archGeo = new THREE.TorusGeometry(11.1, 0.26, 8, 28, Math.PI);
  for (let z = 8; z >= -52; z -= 10) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(22.5, 0.45, 0.45), trimMat);
    beam.position.set(0, WORLD_CONFIG.ceilingY - 0.3, z);
    beam.castShadow = true;
    mallGroup.add(beam);

    const arch = new THREE.Mesh(archGeo, trimMat);
    arch.position.set(0, WORLD_CONFIG.ceilingY - 3.6, z);
    arch.scale.set(1, 0.32, 1);
    mallGroup.add(arch);
  }

  for (const cz of [-6, -24, -36, -48]) {
    mallGroup.add(buildChandelier(cz));
  }

  // =========================================================================
  // FLOOR 2 (OBERSEITE, Y = 5.5) WITH GLOWING LED COVE STRIPS & GLASS RAILINGS
  // =========================================================================
  const upperFloorTex = makeLuxuryMarbleTexture('#e8eef6', '#f8fafc', '#94a3b8');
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
      new THREE.MeshPhysicalMaterial({
        map: tex,
        roughness: 0.2,
        metalness: 0.08,
        clearcoat: 0.5,
        clearcoatRoughness: 0.15,
      }),
    );
    mesh.position.set((xMin + xMax) / 2, slabY, (zMin + zMax) / 2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mallGroup.add(mesh);
  }

  addUpperSlab(-11.0, 11.0, -25.0, -21.0);
  addUpperSlab(-11.0, -5.2, -44.0, -25.0);
  addUpperSlab(5.2, 11.0, -44.0, -25.0);
  addUpperSlab(-11.0, 11.0, -54.0, -44.0);

  // Subtle warm-cyan LED cove accent lines under Floor 2 atrium balcony rim
  const coveMat = new THREE.MeshStandardMaterial({
    color: '#7dd3fc',
    emissive: '#38bdf8',
    emissiveIntensity: 1.3,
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
  addCoveLine(-10.6, -21.0, 10.6, -21.0);
  addCoveLine(-5.2, -25.0, 5.2, -25.0);
  addCoveLine(-5.2, -44.0, 5.2, -44.0);
  addCoveLine(-5.2, -25.0, -5.2, -44.0);
  addCoveLine(5.2, -25.0, 5.2, -44.0);

  const railHeight = 1.1;
  const railY = WORLD_CONFIG.floor2Y + railHeight / 2;
  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    metalness: 0.92,
    roughness: 0.14,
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

    const topBar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.09, 0.16), chromeMat);
    topBar.position.set((x1 + x2) / 2, WORLD_CONFIG.floor2Y + railHeight, (z1 + z2) / 2);
    topBar.rotation.y = panel.rotation.y;
    mallGroup.add(topBar);
  }

  addRailing(-5.2, -25.0, 5.2, -25.0);
  addRailing(-5.2, -44.0, 5.2, -44.0);
  addRailing(-5.2, -25.0, -5.2, -44.0);
  addRailing(5.2, -25.0, 5.2, -44.0);
  // Front bridge railings leave gaps for Left Escalator (-5.5..-2.7), Right Escalator (2.7..5.5) & Center Elevator (-1.05..1.05)
  addRailing(-10.5, -21.0, -5.5, -21.0);
  addRailing(-2.7, -21.0, -1.05, -21.0);
  addRailing(1.05, -21.0, 2.7, -21.0);
  addRailing(5.5, -21.0, 10.5, -21.0);

  // =========================================================================
  // COUNTER-DIRECTIONAL ESCALATORS: RIGHT = UP (EG->OG), LEFT = DOWN (OG->EG)
  // =========================================================================
  const rampLenHoriz = WORLD_CONFIG.rampStartZ - WORLD_CONFIG.rampEndZ;
  const rampSlopeLen = Math.hypot(rampLenHoriz, WORLD_CONFIG.floor2Y);
  const rampAngle = Math.atan2(WORLD_CONFIG.floor2Y, rampLenHoriz);

  const rampUpTex = makeEscalatorTexture('up');
  const rampDownTex = makeEscalatorTexture('down');

  const rampUpMat = new THREE.MeshStandardMaterial({
    map: rampUpTex,
    emissive: '#22c55e',
    emissiveMap: rampUpTex,
    emissiveIntensity: 0.48,
    roughness: 0.35,
    metalness: 0.25,
  });
  const rampDownMat = new THREE.MeshStandardMaterial({
    map: rampDownTex,
    emissive: '#f97316',
    emissiveMap: rampDownTex,
    emissiveIntensity: 0.48,
    roughness: 0.35,
    metalness: 0.25,
  });
  const rampWallMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.32,
    metalness: 0.48,
  });

  function buildEscalator(xMin, xMax, direction) {
    const isUp = direction === 'up';
    const width = xMax - xMin;
    const centerX = (xMin + xMax) / 2;
    const midZ = (WORLD_CONFIG.rampStartZ + WORLD_CONFIG.rampEndZ) / 2;
    const midY = WORLD_CONFIG.floor2Y / 2;

    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.32, rampSlopeLen),
      isUp ? rampUpMat : rampDownMat,
    );
    deck.position.set(centerX, midY - 0.14, midZ);
    deck.rotation.x = rampAngle;
    deck.receiveShadow = true;
    mallGroup.add(deck);

    const housingShape = new THREE.Shape();
    housingShape.moveTo(0, 0);
    housingShape.lineTo(rampLenHoriz, 0);
    housingShape.lineTo(rampLenHoriz, WORLD_CONFIG.floor2Y);
    housingShape.closePath();

    const housingGeo = new THREE.ExtrudeGeometry(housingShape, {
      depth: width,
      bevelEnabled: false,
    });
    const housing = new THREE.Mesh(housingGeo, rampWallMat);
    housing.rotation.y = Math.PI / 2;
    housing.position.set(xMin, 0, WORLD_CONFIG.rampStartZ);
    housing.castShadow = true;
    housing.receiveShadow = true;
    mallGroup.add(housing);

    for (const sideX of [xMin + 0.08, xMax - 0.08]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, rampSlopeLen), glassMat);
      rail.position.set(sideX, midY + 0.5, midZ);
      rail.rotation.x = rampAngle;
      mallGroup.add(rail);

      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, rampSlopeLen), chromeMat);
      bar.position.set(sideX, midY + 1.0, midZ);
      bar.rotation.x = rampAngle;
      mallGroup.add(bar);
    }
  }

  // Left Escalator = DOWN (OG -> EG), Right Escalator = UP (EG -> OG)
  buildEscalator(WORLD_CONFIG.leftRampX.min, WORLD_CONFIG.leftRampX.max, 'down');
  buildEscalator(WORLD_CONFIG.rightRampX.min, WORLD_CONFIG.rightRampX.max, 'up');

  const upperGuideTex = makeSignTexture(
    'OBERGESCHOSS • LUXUS-ETAGE',
    'Tier 5 Sportwagen  •  Tier 6 Privatinsel  •  Tier 7 Raumfahrt',
    '#facc15',
    '#1e1b4b',
    '↑ OG',
  );
  const upperGuideSign = makeDoubleSidedSign(9.6, 2.2, upperGuideTex);
  upperGuideSign.position.set(0, WORLD_CONFIG.floor2Y + 2.9, -20.8);
  mallGroup.add(upperGuideSign);

  // Subtle authentic Huebi Easter Eggs: Monopoly-Geld Poster + Spezi Crates + 2nd Spezi Machine on OG!
  const monopolyTex = makeMonopolyPosterTexture();
  const monopolyPoster = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 1.7),
    new THREE.MeshBasicMaterial({ map: monopolyTex }),
  );
  monopolyPoster.position.set(-10.06, 2.75, -10.0);
  monopolyPoster.rotation.y = Math.PI / 2;
  mallGroup.add(monopolyPoster);

  const kioskSpeziCrate = buildSpeziCrate();
  kioskSpeziCrate.position.set(9.45, 0, -4.1);
  kioskSpeziCrate.rotation.y = -0.22;
  mallGroup.add(kioskSpeziCrate);

  const upperSpezi = buildSpeziVendingMachine();
  upperSpezi.position.set(-9.4, WORLD_CONFIG.floor2Y, -49.6);
  upperSpezi.rotation.y = Math.PI / 2;
  mallGroup.add(upperSpezi);

  const upperSpeziCrate = buildSpeziCrate();
  upperSpeziCrate.position.set(-9.4, WORLD_CONFIG.floor2Y, -48.1);
  upperSpeziCrate.rotation.y = 0.15;
  mallGroup.add(upperSpeziCrate);

  // =========================================================================
  // CRASHED ARMORED TRUCK + POLICE CRUISER + CRASH TAPE + FOUNTAIN + DECOR
  // =========================================================================
  const truck = buildArmoredTruck();
  mallGroup.add(truck);

  const cruiser = buildOutsidePoliceCruiser();
  mallGroup.add(cruiser);

  mallGroup.add(buildCrashTapeAndShards());

  const pickupRing = makeZoneRing('#22c55e', WORLD_CONFIG.pickupZone.radius);
  pickupRing.position.set(
    WORLD_CONFIG.pickupZone.x,
    WORLD_CONFIG.pickupZone.y,
    WORLD_CONFIG.pickupZone.z,
  );
  mallGroup.add(pickupRing);

  // Physical 3D Upgrade Terminal right beside the Armored Truck + pulsing floor zone!
  const upgradeTerminal = buildUpgradeTerminal();
  mallGroup.add(upgradeTerminal);

  const terminalRing = makeZoneRing('#facc15', WORLD_CONFIG.terminalZone.radius);
  terminalRing.position.set(
    WORLD_CONFIG.terminalZone.x,
    WORLD_CONFIG.terminalZone.y,
    WORLD_CONFIG.terminalZone.z,
  );
  mallGroup.add(terminalRing);

  // Rare glowing Gamba Bonus Briefcase (spawns near Van when Perk unlocked!)
  const gambaBriefcase = buildGambaBriefcase();
  mallGroup.add(gambaBriefcase);
  let gambaActive = false;
  let gambaLifeLeft = 0;

  const fountain = buildAtriumFountain();
  mallGroup.add(fountain);

  // Illuminated Mall Directory Steles & Planters + Benches (safely near pillars/walls)
  const steleTex = makeDirectorySteleTexture();
  const steleScreenMat = new THREE.MeshBasicMaterial({ map: steleTex });
  for (const [sx, sz, rotY] of [
    [-9.6, -2.5, Math.PI / 2],
    [9.6, -2.5, -Math.PI / 2],
  ]) {
    const stele = new THREE.Group();
    stele.position.set(sx, 0, sz);
    stele.rotation.y = rotY;
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.55, 0.24), trimMat);
    body.position.y = 1.28;
    body.castShadow = true;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 2.05), steleScreenMat);
    face.position.set(0, 1.38, 0.13);
    stele.add(body, face);
    mallGroup.add(stele);
  }

  // Lush higher-poly indoor potted palms instead of blocky dodecahedrons
  const potMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.35, metalness: 0.35 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.5 });
  for (const [px, pz] of [
    [-9.2, -50.2],
    [9.2, -50.2],
    [-9.2, -24.5],
    [9.2, -14.2],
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
    enableShadows(planter, true, true);
    mallGroup.add(planter);
  }

  // Modern wooden benches placed cleanly on the wide north VIP deck & ground rear
  for (const [bx, by, bz] of [
    [-6.2, 0, -49.5],
    [6.2, 0, -49.5],
    [-6.8, WORLD_CONFIG.floor2Y, -46.8],
    [6.8, WORLD_CONFIG.floor2Y, -46.8],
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
  let spaceRocketSpinner = null;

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

    const signTex = makeSignTexture(
      shop.name,
      `Basis: ${formatMoney(shop.baseSpendRate)}/Sek. • ${shop.floorLabel}`,
      shop.color,
      shop.id === 'gucci' ? '#09090b' : '#0f172a',
      `TIER ${shop.tier}`,
    );
    const signWidth = isBack ? 9.4 : isGroundFloor ? 6.6 : 7.0;
    const signHeight = isGroundFloor ? 1.32 : 2.0;
    const signCenterY = isGroundFloor ? alcoveHeight + 0.72 : alcoveHeight + 0.85;
    const signMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(signWidth, signHeight),
      new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }),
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
    if (props.userData.rocketSpinner) {
      spaceRocketSpinner = props.userData.rocketSpinner;
    }

    const zoneRing = makeZoneRing(shop.color, layout.zoneRadius);
    zoneRing.position.set(layout.zoneX, layout.y, layout.zoneZ);
    shopGroup.add(zoneRing);

    const barrierGroup = new THREE.Group();
    const barrierField = new THREE.Mesh(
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

    const initiallyUnlocked = shop.unlockThreshold === 0;
    barrierGroup.visible = !initiallyUnlocked;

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

  function syncUnlockedShops(unlockedIds) {
    for (const shop of SHOPS) {
      const vis = shopVisuals[shop.id];
      const nowUnlocked = unlockedIds.includes(shop.id);
      if (nowUnlocked && !vis.unlocked) {
        vis.unlocked = true;
      } else if (!nowUnlocked && vis.unlocked) {
        vis.unlocked = false;
        vis.openProgress = 0;
        vis.barrierGroup.visible = true;
        vis.barrierGroup.position.y = 0;
        vis.barrierField.material.opacity = 0.3;
      }
    }
  }

  function resetShopVisuals() {
    for (const shop of SHOPS) {
      const vis = shopVisuals[shop.id];
      const unlocked = shop.unlockThreshold === 0;
      vis.unlocked = unlocked;
      vis.openProgress = unlocked ? 1 : 0;
      vis.barrierGroup.visible = !unlocked;
      vis.barrierGroup.position.y = 0;
      vis.barrierField.material.opacity = 0.3;
    }
  }

  function spawnGambaBriefcase(lifetimeSec = 18) {
    // Pick a clean visible spot around the Armored Truck plaza
    const spots = [
      [0.8, 1.4],
      [-0.4, 5.2],
      [1.8, 3.2],
      [-2.1, 0.8],
      [2.2, 1.2],
    ];
    const [gx, gz] = spots[Math.floor(Math.random() * spots.length)];
    gambaBriefcase.position.set(gx, 0, gz);
    gambaBriefcase.visible = true;
    gambaActive = true;
    gambaLifeLeft = lifetimeSec;
    return { x: gx, z: gz };
  }

  function clearGambaBriefcase() {
    gambaActive = false;
    gambaLifeLeft = 0;
    gambaBriefcase.visible = false;
  }

  function checkGambaPickup(playerPos) {
    if (!gambaActive || !playerPos || playerPos.y > 1.5) return false;
    const d = Math.hypot(
      playerPos.x - gambaBriefcase.position.x,
      playerPos.z - gambaBriefcase.position.z,
    );
    if (d <= 2.15) {
      const origin = gambaBriefcase.position.clone().add(new THREE.Vector3(0, 1.0, 0));
      clearGambaBriefcase();
      cashParticles.spawn(origin, origin.clone().add(new THREE.Vector3(0, 3.0, 0)), 7, 14);
      return true;
    }
    return false;
  }

  function setRocketLaunchProgress(progress) {
    if (!spaceRocketSpinner) return;
    const t = THREE.MathUtils.clamp(progress, 0, 1);
    spaceRocketSpinner.position.y = 0.3 + t * t * 9.5;
  }

  function spawnVictoryCashRain(billSizeLevel = 7) {
    const atriumCenter = new THREE.Vector3(0, 4.5, -34.5);
    for (const shop of SHOPS) {
      const layout = SHOP_LAYOUTS[shop.id];
      if (!layout) continue;
      cashParticles.spawn(
        layout.counterTarget,
        atriumCenter.clone().add(
          new THREE.Vector3(
            (Math.random() - 0.5) * 8,
            Math.random() * 5,
            (Math.random() - 0.5) * 14,
          ),
        ),
        Math.max(billSizeLevel, shop.tier),
        2,
      );
    }
  }

  function setShadowsEnabled(enabled) {
    sunLight.castShadow = Boolean(enabled);
  }

  function update(dt, timeRemaining, activeZoneId, { upgradeAffordable = false } = {}) {
    animTime += dt;

    // Gentle daylight cloud drift
    daylightClouds.position.x = Math.sin(animTime * 0.04) * 6;

    // Scroll counter-directional escalator belts in opposite directions!
    rampUpTex.offset.y -= dt * 0.78;
    rampDownTex.offset.y += dt * 0.78;

    fountain.userData.coin.rotation.y += dt * 1.15;
    fountain.userData.jetRing.scale.setScalar(1 + Math.sin(animTime * 4) * 0.06);

    for (const spinner of animatedSpinners) {
      spinner.rotation.y += dt * (spinner.userData.spinSpeed ?? 0.5);
    }

    const blink = Math.sin(animTime * 8) > 0;
    truck.userData.beaconMat.emissiveIntensity = blink ? 2.4 : 0.25;

    const urgent = timeRemaining <= 15;
    const strobeSpeed = urgent ? 18 : 7;
    const redOn = Math.sin(animTime * strobeSpeed) > 0;
    const baseIntensity = urgent ? 5.2 : 1.3;
    policeRedLight.intensity = redOn ? baseIntensity : 0.1;
    policeBlueLight.intensity = redOn ? 0.1 : baseIntensity;
    cruiser.userData.redBarMat.emissiveIntensity = redOn ? 3.2 : 0.2;
    cruiser.userData.blueBarMat.emissiveIntensity = redOn ? 0.2 : 3.2;

    const pickupActive = activeZoneId === 'pickup';
    pickupRing.userData.dashedRing.rotation.z += dt * (pickupActive ? 3.5 : 0.8);
    pickupRing.userData.innerFill.material.opacity = pickupActive
      ? 0.36
      : 0.16 + Math.sin(animTime * 3.5) * 0.05;

    // Upgrade Terminal floor ring & top beacon pulse vibrantly when an upgrade is affordable!
    const termActive = activeZoneId === 'terminal';
    const pulse = 0.5 + 0.5 * Math.sin(animTime * (upgradeAffordable ? 7.5 : 2.5));
    terminalRing.userData.dashedRing.rotation.z += dt * (upgradeAffordable ? 3.4 : 0.9);
    terminalRing.userData.outerRing.material.color.set(upgradeAffordable ? '#4ade80' : '#facc15');
    terminalRing.userData.innerFill.material.color.set(upgradeAffordable ? '#4ade80' : '#facc15');
    terminalRing.userData.innerFill.material.opacity = termActive
      ? 0.42
      : upgradeAffordable
        ? 0.18 + pulse * 0.22
        : 0.12;
    upgradeTerminal.userData.beaconMat.color.set(upgradeAffordable ? '#4ade80' : '#38bdf8');
    upgradeTerminal.userData.beaconMat.emissive.set(upgradeAffordable ? '#4ade80' : '#38bdf8');
    upgradeTerminal.userData.beaconMat.emissiveIntensity = upgradeAffordable
      ? 1.1 + pulse * 1.4
      : 0.7;

    // Gamba Briefcase bobbing, rotation & lifetime countdown
    if (gambaActive) {
      gambaLifeLeft -= dt;
      if (gambaLifeLeft <= 0) {
        clearGambaBriefcase();
      } else {
        const hover = 0.74 + Math.sin(animTime * 5.2) * 0.14;
        gambaBriefcase.userData.body.position.y = hover;
        gambaBriefcase.userData.band.position.y = hover;
        gambaBriefcase.userData.handle.position.y = hover + 0.3;
        gambaBriefcase.userData.body.rotation.y += dt * 2.4;
        gambaBriefcase.userData.band.rotation.y += dt * 2.4;
        gambaBriefcase.userData.handle.rotation.y += dt * 2.4;
        gambaBriefcase.userData.halo.rotation.z += dt * 3.8;
      }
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

      if (vis.unlocked && vis.openProgress < 1) {
        vis.openProgress = Math.min(1, vis.openProgress + dt * 2.2);
        vis.barrierGroup.position.y = vis.openProgress * 5.2;
        vis.barrierField.material.opacity = Math.max(0, 0.3 * (1 - vis.openProgress));
        if (vis.openProgress >= 1) {
          vis.barrierGroup.visible = false;
        }
      }
    }

    cashParticles.update(dt);
  }

  return {
    shopVisuals,
    cashParticles,
    syncUnlockedShops,
    resetShopVisuals,
    setShadowsEnabled,
    spawnGambaBriefcase,
    clearGambaBriefcase,
    checkGambaPickup,
    isGambaActive: () => gambaActive,
    setRocketLaunchProgress,
    spawnVictoryCashRain,
    update,
  };
}
