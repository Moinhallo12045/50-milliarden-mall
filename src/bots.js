import * as THREE from 'three';
import { getSharedCashBundleMaterials } from './cashVisuals.js';
import {
  UE_MERCH_DROPS,
  animateCharacterWalk,
  buildStylizedCharacter,
  disposeCharacterInstance,
  relaxCharacterLimbs,
} from './characterRig.js';
import { createContactShadowTexture } from './graphicsAssets.js';
import {
  DEFAULT_BOT_NAMES,
  DEFAULT_BOT_ROLES,
  LOCKED_FIRST_BOT_NAME,
  SHOPS,
  getBillStyle,
  getBotStats,
  getEscalatorSpeed,
  getFunnelBufferCapacity,
  getShopBufferCapacity,
  getThomasBreakCooldownRange,
  getThomasBreakDuration,
  getTotalBotCount,
  hasCrewControl,
  isShopUnlocked,
  selectBotTargetShop,
  selectCashierTargetShop,
} from './economy.js';
import { resolveBoxCollision } from './player.js';
import { SHOP_LAYOUTS, WORLD_CONFIG, getRampY } from './world.js';

const BOT_COLLISION_RADIUS = 0.36;
const BOT_PATH_CLEARANCE = 0.4;

export const BOT_ESCALATOR_BOXES = [
  // Linker Rolltreppen-Kasten
  {
    minX: WORLD_CONFIG.leftRampX.min - 0.42,
    maxX: WORLD_CONFIG.leftRampX.max + 0.42,
    minZ: WORLD_CONFIG.rampEndZ - 0.45,
    maxZ: WORLD_CONFIG.rampStartZ + 1.35,
  },
  // Rechter Rolltreppen-Kasten
  {
    minX: WORLD_CONFIG.rightRampX.min - 0.42,
    maxX: WORLD_CONFIG.rightRampX.max + 0.42,
    minZ: WORLD_CONFIG.rampEndZ - 0.45,
    maxZ: WORLD_CONFIG.rampStartZ + 1.35,
  },
  // Aufzugsschacht zwischen den Rolltreppen (11 cm Puffer zu den Rolltreppenboxen nach Radius-Expansion!)
  {
    minX: -1.35,
    maxX: 1.35,
    minZ: -21.2,
    maxZ: -18.0,
  },
];

export function segmentIntersectsBox2D(ax, az, bx, bz, box) {
  let t0 = 0;
  let t1 = 1;
  const dx = bx - ax;
  const dz = bz - az;
  const checks = [
    [-dx, ax - box.minX],
    [dx, box.maxX - ax],
    [-dz, az - box.minZ],
    [dz, box.maxZ - az],
  ];
  for (let i = 0; i < 4; i++) {
    const [p, q] = checks[i];
    if (Math.abs(p) < 1e-8) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return false;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return false;
        if (r < t1) t1 = r;
      }
    }
  }
  return t0 <= t1;
}

function segmentHitsBotObstacle(ax, az, bx, bz, padding = BOT_PATH_CLEARANCE) {
  for (let i = 0; i < BOT_ESCALATOR_BOXES.length; i++) {
    const b = BOT_ESCALATOR_BOXES[i];
    const inflated =
      padding > 0
        ? {
            minX: b.minX - padding,
            maxX: b.maxX + padding,
            minZ: b.minZ - padding,
            maxZ: b.maxZ + padding,
          }
        : b;
    if (segmentIntersectsBox2D(ax, az, bx, bz, inflated)) {
      return true;
    }
  }
  return false;
}

function isPolylineSafe(pts) {
  for (let i = 0; i < pts.length - 1; i++) {
    if (segmentHitsBotObstacle(pts[i].x, pts[i].z, pts[i + 1].x, pts[i + 1].z)) {
      return false;
    }
  }
  return true;
}

function polylineLength(pts) {
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    total += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z);
  }
  return total;
}

export function appendSafeGroundPath(points, fromPos, targetPos, laneJitter = 0) {
  const start = fromPos ?? (points.length > 0 ? points[points.length - 1] : null);
  const goal = { x: targetPos.x, z: targetPos.z, mode: 'ground' };
  if (!start || !segmentHitsBotObstacle(start.x, start.z, goal.x, goal.z)) {
    points.push(goal);
    return points;
  }

  const eastX = 8.8 + laneJitter * 0.35;
  const westX = -8.8 + laneJitter * 0.35;
  const frontZ = 0.6;
  const backZ = -23.6;

  const candidates = [
    // Kürzeste 1-Ecke-Wege über Ost-/Westgang & Vorderfoyer
    [start, { x: eastX, z: frontZ, mode: 'ground' }, goal],
    [start, { x: westX, z: frontZ, mode: 'ground' }, goal],
    [start, { x: eastX, z: backZ, mode: 'ground' }, goal],
    [start, { x: westX, z: backZ, mode: 'ground' }, goal],
    // Direkt über Vorderfoyer
    [start, { x: start.x, z: frontZ, mode: 'ground' }, { x: goal.x, z: frontZ, mode: 'ground' }, goal],
    [start, { x: start.x, z: backZ, mode: 'ground' }, { x: goal.x, z: backZ, mode: 'ground' }, goal],
    [start, { x: eastX, z: start.z, mode: 'ground' }, { x: eastX, z: frontZ, mode: 'ground' }, goal],
    [start, { x: eastX, z: start.z, mode: 'ground' }, { x: eastX, z: backZ, mode: 'ground' }, goal],
    [start, { x: eastX, z: start.z, mode: 'ground' }, { x: eastX, z: goal.z, mode: 'ground' }, goal],
    [start, { x: westX, z: start.z, mode: 'ground' }, { x: westX, z: frontZ, mode: 'ground' }, goal],
    [start, { x: westX, z: start.z, mode: 'ground' }, { x: westX, z: backZ, mode: 'ground' }, goal],
    [start, { x: westX, z: start.z, mode: 'ground' }, { x: westX, z: goal.z, mode: 'ground' }, goal],
    [
      start,
      { x: eastX, z: start.z, mode: 'ground' },
      { x: eastX, z: frontZ, mode: 'ground' },
      { x: westX, z: frontZ, mode: 'ground' },
      { x: westX, z: goal.z, mode: 'ground' },
      goal,
    ],
    [
      start,
      { x: westX, z: start.z, mode: 'ground' },
      { x: westX, z: frontZ, mode: 'ground' },
      { x: eastX, z: frontZ, mode: 'ground' },
      { x: eastX, z: goal.z, mode: 'ground' },
      goal,
    ],
    [
      start,
      { x: eastX, z: start.z, mode: 'ground' },
      { x: eastX, z: backZ, mode: 'ground' },
      { x: westX, z: backZ, mode: 'ground' },
      { x: westX, z: goal.z, mode: 'ground' },
      goal,
    ],
    [
      start,
      { x: westX, z: start.z, mode: 'ground' },
      { x: westX, z: backZ, mode: 'ground' },
      { x: eastX, z: backZ, mode: 'ground' },
      { x: eastX, z: goal.z, mode: 'ground' },
      goal,
    ],
  ];

  let best = null;
  let bestLen = Infinity;
  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i];
    if (!isPolylineSafe(c)) continue;
    const len = polylineLength(c);
    if (len < bestLen) {
      bestLen = len;
      best = c;
    }
  }

  if (best) {
    for (let i = 1; i < best.length; i++) {
      points.push(best[i]);
    }
  } else {
    points.push({ x: start.x >= 0 ? eastX : westX, z: frontZ, mode: 'ground' });
    points.push({ x: goal.x >= 0 ? eastX : westX, z: frontZ, mode: 'ground' });
    points.push(goal);
  }
  return points;
}

const BOT_COLORS = [
  '#f43f5e',
  '#38bdf8',
  '#facc15',
  '#a855f7',
  '#22c55e',
  '#fb923c',
  '#ec4899',
  '#14b8a6',
  '#60a5fa',
  '#eab308',
  '#c084fc',
  '#34d399',
];

const THOMAS_BREAK_LINES = [
  'Kurz in den Pausenraum… 🥤',
  'Ab auf die Couch im Pausenraum! 😴',
  'Erstmal ’ne kalte Spezi holen… 🥤',
  'Thomas braucht ’ne Pause!',
  'Bin kurz im Pausenraum! 🥤',
];

const THOMAS_RESUME_LINES = [
  'Spezi leer, weiter geht’s… 🥤',
  'Okay, bin wieder am Start! 💪',
  'War gemütlich, zurück an die Arbeit!',
];

const THOMAS_DETOUR_LINES = [
  'Äh… falscher Gang! 😅',
  'Kurz bei der Spezi-Kiste gucken… 🥤',
  'Warte, ich lauf kurz ’nen Bogen… 🤔',
];

function makeNametagTexture(name, accentColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');

  // Rounded dark glass pill background
  const r = 28;
  ctx.beginPath();
  ctx.moveTo(12 + r, 12);
  ctx.lineTo(372 - r, 12);
  ctx.quadraticCurveTo(372, 12, 372, 12 + r);
  ctx.lineTo(372, 84 - r);
  ctx.quadraticCurveTo(372, 84, 372 - r, 84);
  ctx.lineTo(12 + r, 84);
  ctx.quadraticCurveTo(12, 84, 12, 84 - r);
  ctx.lineTo(12, 12 + r);
  ctx.quadraticCurveTo(12, 12, 12 + r, 12);
  ctx.closePath();

  ctx.fillStyle = 'rgba(247, 243, 232, 0.94)';
  ctx.fill();
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = '#181816';
  ctx.font = '900 36px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 192, 50, 320);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNametagSprite(name, accentColor) {
  const tex = makeNametagTexture(name, accentColor);
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.45, 0.36, 1);
  sprite.position.set(0, 2.22, 0);
  return sprite;
}

export function buildRouteToShop(shop, laneJitter, fromPos = null) {
  const layout = SHOP_LAYOUTS[shop.id];
  const points = [];
  const start = fromPos ?? { x: WORLD_CONFIG.pickupZone.x, z: WORLD_CONFIG.pickupZone.z };

  if (layout.floor === 1) {
    const aisleX = layout.side === 'left' ? -8.8 + laneJitter * 0.45 : 8.8 + laneJitter * 0.45;
    const target = {
      x: layout.zoneX + laneJitter * 0.4,
      z: layout.zoneZ + laneJitter * 0.35,
      mode: 'ground',
    };
    const approach = { x: aisleX, z: start.z > -1.8 ? 0.6 : start.z, mode: 'ground' };
    if (segmentHitsBotObstacle(start.x, start.z, target.x, target.z)) {
      appendSafeGroundPath(points, start, approach, laneJitter);
      appendSafeGroundPath(points, approach, target, laneJitter);
    } else {
      points.push(target);
    }
  } else {
    const rampCenterX = (WORLD_CONFIG.rightRampX.min + WORLD_CONFIG.rightRampX.max) / 2;
    const rampX = rampCenterX + laneJitter * 0.25;
    const rampEntry = { x: rampX, z: -1.4, mode: 'ground' };
    appendSafeGroundPath(points, start, rampEntry, laneJitter);
    points.push({ x: rampX, z: WORLD_CONFIG.rampStartZ, mode: 'rampUp' });
    points.push({ x: rampX, z: WORLD_CONFIG.rampEndZ, mode: 'rampUp' });
    points.push({ x: rampX, z: -23.2, mode: 'upper' });

    if (layout.side === 'right') {
      points.push({ x: 9.2 + laneJitter * 0.3, z: -23.2, mode: 'upper' });
      points.push({
        x: layout.zoneX + laneJitter * 0.3,
        z: layout.zoneZ + laneJitter * 0.3,
        mode: 'upper',
      });
    } else if (layout.side === 'left') {
      points.push({ x: -9.2 + laneJitter * 0.3, z: -23.2, mode: 'upper' });
      points.push({
        x: layout.zoneX + laneJitter * 0.3,
        z: layout.zoneZ + laneJitter * 0.3,
        mode: 'upper',
      });
    } else {
      points.push({ x: 9.2 + laneJitter * 0.25, z: -23.2, mode: 'upper' });
      points.push({ x: 9.2 + laneJitter * 0.25, z: -47.2, mode: 'upper' });
      points.push({
        x: layout.zoneX + laneJitter * 0.8,
        z: layout.zoneZ + laneJitter * 0.3,
        mode: 'upper',
      });
    }
  }

  return points;
}

export function buildRouteToTruck(shop, laneJitter, fromPos = null) {
  const layout = SHOP_LAYOUTS[shop.id];
  const truckTarget = {
    x: WORLD_CONFIG.pickupZone.x + laneJitter * 0.6,
    z: WORLD_CONFIG.pickupZone.z + laneJitter * 0.5,
    mode: 'ground',
  };
  if (layout.floor === 1) {
    const start = fromPos ?? { x: layout.zoneX, z: layout.zoneZ };
    const points = [];
    appendSafeGroundPath(points, start, truckTarget, laneJitter);
    return points;
  }

  const rampCenterX = (WORLD_CONFIG.leftRampX.min + WORLD_CONFIG.leftRampX.max) / 2;
  const rampX = rampCenterX + laneJitter * 0.25;
  const points = [];
  if (layout.side === 'right') {
    points.push({ x: 9.2 + laneJitter * 0.3, z: -23.2, mode: 'upper' });
  } else if (layout.side === 'left') {
    points.push({ x: -9.2 + laneJitter * 0.3, z: -23.2, mode: 'upper' });
  } else {
    points.push({ x: -9.2 + laneJitter * 0.25, z: -47.2, mode: 'upper' });
    points.push({ x: -9.2 + laneJitter * 0.25, z: -23.2, mode: 'upper' });
  }

  points.push({ x: rampX, z: -23.2, mode: 'upper' });
  points.push({ x: rampX, z: WORLD_CONFIG.rampEndZ, mode: 'rampDown' });
  points.push({ x: rampX, z: WORLD_CONFIG.rampStartZ, mode: 'rampDown' });
  const rampExit = { x: rampX, z: -1.4, mode: 'rampDown' };
  points.push(rampExit);
  appendSafeGroundPath(points, rampExit, truckTarget, laneJitter);
  return points;
}

export function buildRouteBetweenShops(fromShop, toShop, laneJitter, fromPos = null) {
  if (!fromShop || fromShop.id === toShop.id) {
    return buildRouteToShop(toShop, laneJitter, fromPos);
  }
  const fromLayout = SHOP_LAYOUTS[fromShop.id];
  const toLayout = SHOP_LAYOUTS[toShop.id];
  if (!fromLayout || !toLayout) {
    return buildRouteToShop(toShop, laneJitter, fromPos);
  }

  // Etagenwechsel EG -> OG über rechte Rolltreppe
  if (fromLayout.floor === 1 && toLayout.floor === 2) {
    return buildRouteToShop(toShop, laneJitter, fromPos ?? { x: fromLayout.zoneX, z: fromLayout.zoneZ });
  }

  const points = [];
  if (fromLayout.floor === 1 && toLayout.floor === 1) {
    const start = fromPos ?? { x: fromLayout.zoneX, z: fromLayout.zoneZ };
    const target = {
      x: toLayout.zoneX + laneJitter * 0.4,
      z: toLayout.zoneZ + laneJitter * 0.35,
      mode: 'ground',
    };
    appendSafeGroundPath(points, start, target, laneJitter);
    return points;
  }

  if (fromLayout.floor === 2 && toLayout.floor === 2) {
    if (fromLayout.side === 'right') {
      points.push({ x: 9.2 + laneJitter * 0.3, z: -23.2, mode: 'upper' });
    } else if (fromLayout.side === 'left') {
      points.push({ x: -9.2 + laneJitter * 0.3, z: -23.2, mode: 'upper' });
    } else {
      const sideX = toLayout.side === 'left' ? -9.2 : 9.2;
      points.push({ x: sideX + laneJitter * 0.25, z: -47.2, mode: 'upper' });
      points.push({ x: sideX + laneJitter * 0.25, z: -23.2, mode: 'upper' });
    }
    if (toLayout.side === 'right') {
      points.push({ x: 9.2 + laneJitter * 0.3, z: -23.2, mode: 'upper' });
    } else if (toLayout.side === 'left') {
      points.push({ x: -9.2 + laneJitter * 0.3, z: -23.2, mode: 'upper' });
    } else {
      points.push({ x: 9.2 + laneJitter * 0.25, z: -23.2, mode: 'upper' });
      points.push({ x: 9.2 + laneJitter * 0.25, z: -47.2, mode: 'upper' });
    }
    points.push({
      x: toLayout.zoneX + laneJitter * 0.3,
      z: toLayout.zoneZ + laneJitter * 0.3,
      mode: 'upper',
    });
    return points;
  }

  // Etagenwechsel OG -> EG über linke Rolltreppe
  const rampCenterX = (WORLD_CONFIG.leftRampX.min + WORLD_CONFIG.leftRampX.max) / 2;
  const rampX = rampCenterX + laneJitter * 0.25;
  if (fromLayout.side === 'right') {
    points.push({ x: 9.2 + laneJitter * 0.3, z: -23.2, mode: 'upper' });
  } else if (fromLayout.side === 'left') {
    points.push({ x: -9.2 + laneJitter * 0.3, z: -23.2, mode: 'upper' });
  } else {
    points.push({ x: -9.2 + laneJitter * 0.25, z: -47.2, mode: 'upper' });
    points.push({ x: -9.2 + laneJitter * 0.25, z: -23.2, mode: 'upper' });
  }
  points.push({ x: rampX, z: -23.2, mode: 'upper' });
  points.push({ x: rampX, z: WORLD_CONFIG.rampEndZ, mode: 'rampDown' });
  points.push({ x: rampX, z: WORLD_CONFIG.rampStartZ, mode: 'rampDown' });
  const rampExit = { x: rampX, z: -1.4, mode: 'rampDown' };
  points.push(rampExit);
  const target = {
    x: toLayout.zoneX + laneJitter * 0.4,
    z: toLayout.zoneZ + laneJitter * 0.35,
    mode: 'ground',
  };
  appendSafeGroundPath(points, rampExit, target, laneJitter);
  return points;
}

export function buildRouteToBreakRoom(fromPos, laneJitter = 0) {
  const br = WORLD_CONFIG.thomasBreakRoom;
  const points = [];
  const start = fromPos ?? { x: WORLD_CONFIG.pickupZone.x, z: WORLD_CONFIG.pickupZone.z };
  const approach = { x: br.doorApproach.x, z: br.doorApproach.z, mode: 'ground' };
  appendSafeGroundPath(points, start, approach, laneJitter);
  points.push({ x: br.seatPos.x, z: br.seatPos.z, mode: 'ground' });
  return points;
}

export function buildRouteFromBreakRoom(targetPos, laneJitter = 0) {
  const br = WORLD_CONFIG.thomasBreakRoom;
  const approach = { x: br.doorApproach.x, z: br.doorApproach.z, mode: 'ground' };
  const points = [approach];
  if (targetPos) {
    appendSafeGroundPath(points, approach, targetPos, laneJitter);
  }
  return points;
}

export function buildRouteToFunnel(laneJitter, fromPos = null) {
  const points = [];
  const start = fromPos ?? { x: WORLD_CONFIG.pickupZone.x, z: WORLD_CONFIG.pickupZone.z };
  const target = {
    x: WORLD_CONFIG.beltUnloadZone.x + laneJitter * 0.75,
    z: WORLD_CONFIG.beltUnloadZone.z + 1.35 + Math.abs(laneJitter) * 0.25,
    mode: 'ground',
  };
  appendSafeGroundPath(points, start, target, laneJitter);
  return points;
}

export function buildRouteFromFunnelToTruck(laneJitter, fromPos = null) {
  const points = [];
  const start = fromPos ?? {
    x: WORLD_CONFIG.beltUnloadZone.x,
    z: WORLD_CONFIG.beltUnloadZone.z + 1.35,
  };
  const target = {
    x: WORLD_CONFIG.pickupZone.x + laneJitter * 0.6,
    z: WORLD_CONFIG.pickupZone.z + laneJitter * 0.5,
    mode: 'ground',
  };
  appendSafeGroundPath(points, start, target, laneJitter);
  return points;
}

export function hasAvailableFunnelBuffer(
  permUpgrades,
  runSpent,
  shopBuffers,
  shopAutomation,
  funnelBuffer = null,
) {
  if ((permUpgrades?.conveyorEG ?? 0) < 1) return false;
  if (shopBuffers == null || shopAutomation == null) return true;
  const hasOG = (permUpgrades?.moneyElevator ?? 0) >= 1;
  const fullAutoInfra = hasOG && (permUpgrades?.fullAutomation ?? 0) >= 1;
  let hasEligibleShop = false;
  for (const shop of SHOPS) {
    if (!isShopUnlocked(shop, runSpent)) continue;
    if (shop.floor === 2 && !hasOG) continue;
    const entry = shopAutomation?.[shop.id];
    const s1 = entry?.stage1Level ?? 0;
    if (s1 < 1) continue;
    if (fullAutoInfra && (entry?.stage2Level ?? 0) >= 1 && (entry?.stage3Level ?? 0) >= 1) continue;
    hasEligibleShop = true;
    const bufLv = entry?.bufferLevel ?? 0;
    const cap = getShopBufferCapacity(shop, s1, permUpgrades, bufLv);
    const cur = shopBuffers?.[shop.id] ?? 0;
    if (cur < cap - 0.01) return true;
  }
  if (hasEligibleShop && funnelBuffer !== null) {
    return funnelBuffer < getFunnelBufferCapacity(permUpgrades) - 0.01;
  }
  return false;
}

export function createBotManager(scene) {
  const bots = [];
  const scratchOrigin = new THREE.Vector3();
  const scratchBubble = new THREE.Vector3();
  let lastBillColor = '';

  const shadowGeo = new THREE.PlaneGeometry(0.92, 0.92);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: createContactShadowTexture(),
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const MAX_BOT_SHADOWS = 16;
  const botShadowsInst = new THREE.InstancedMesh(shadowGeo, shadowMat, MAX_BOT_SHADOWS);
  botShadowsInst.userData.noAO = true;
  botShadowsInst.frustumCulled = false;
  botShadowsInst.count = 0;
  const shadowMatrix = new THREE.Matrix4();

  function syncBotShadows() {
    let idx = 0;
    for (let i = 0; i < bots.length && idx < MAX_BOT_SHADOWS; i++) {
      const m = bots[i].mesh;
      if (m.visible) {
        shadowMatrix.makeTranslation(m.position.x, m.position.y + 0.024, m.position.z);
        botShadowsInst.setMatrixAt(idx++, shadowMatrix);
      }
    }
    botShadowsInst.count = idx;
    if (idx > 0) {
      if (!botShadowsInst.parent) scene.add(botShadowsInst);
      botShadowsInst.instanceMatrix.needsUpdate = true;
    }
  }

  function syncCount(targetCount, botNames = DEFAULT_BOT_NAMES) {
    const countChanged = bots.length !== targetCount;
    while (bots.length < targetCount) {
      const idx = bots.length;
      const color = BOT_COLORS[idx % BOT_COLORS.length];
      const name = idx === 0 ? LOCKED_FIRST_BOT_NAME : (botNames[idx] ?? DEFAULT_BOT_NAMES[idx] ?? `Bot ${idx + 1}`);
      const drop = UE_MERCH_DROPS[idx % UE_MERCH_DROPS.length];
      const mesh = buildStylizedCharacter({
        merchDrop: drop,
        wearUECap: true,
        shoeColor: '#f8fafc',
        carryCash: true,
      });
      const nametag = createNametagSprite(name, color);
      mesh.add(nametag);

      const angle = (idx / Math.max(1, targetCount)) * Math.PI * 2;
      mesh.position.set(
        WORLD_CONFIG.pickupZone.x + Math.cos(angle) * 1.1,
        0,
        WORLD_CONFIG.pickupZone.z + Math.sin(angle) * 1.1,
      );
      scene.add(mesh);

      bots.push({
        id: idx,
        name,
        color,
        mesh,
        nametag,
        state: 'pickingUp',
        carriedCash: 0,
        targetShop: null,
        waypoints: [],
        wpIndex: 0,
        laneJitter: ((idx % 5) - 2) * 0.35,
        walkPhase: idx * 1.3,
        particleAccum: 0,
        popupSpent: 0,
        // Thomas-Unzuverlässigkeits-Zustand (häufigere/längere Spezi-Pausen & Pausenraum-Besuche)
        thomasBreakTimer: 0,
        thomasBreakCooldown: 6.5 + Math.random() * 4.5,
        thomasPickupDelay: idx === 0 ? 0.8 : 0,
        thomasResumeState: null,
      });
    }

    while (bots.length > targetCount) {
      const removed = bots.pop();
      if (removed.nametag?.material?.map) {
        removed.nametag.material.map.dispose();
      }
      if (removed.nametag?.material) {
        removed.nametag.material.dispose();
      }
      disposeCharacterInstance(removed.mesh);
      scene.remove(removed.mesh);
    }

    if (countChanged) {
      lastBillColor = '';
      syncNames(botNames);
      syncBotShadows();
    }
  }

  function syncNames(botNames = DEFAULT_BOT_NAMES) {
    for (let i = 0; i < bots.length; i++) {
      const bot = bots[i];
      const nextName =
        i === 0 ? LOCKED_FIRST_BOT_NAME : (botNames[i] ?? DEFAULT_BOT_NAMES[i] ?? `Bot ${i + 1}`);
      if (bot.name !== nextName) {
        bot.name = nextName;
        if (bot.nametag.material.map) {
          bot.nametag.material.map.dispose();
        }
        bot.nametag.material.map = makeNametagTexture(nextName, bot.color);
        bot.nametag.material.needsUpdate = true;
      }
    }
  }

  function resetAllBots() {
    for (let i = 0; i < bots.length; i++) {
      const bot = bots[i];
      const angle = (i / Math.max(1, bots.length)) * Math.PI * 2;
      bot.mesh.position.set(
        WORLD_CONFIG.pickupZone.x + Math.cos(angle) * 1.1,
        0,
        WORLD_CONFIG.pickupZone.z + Math.sin(angle) * 1.1,
      );
      bot.state = 'pickingUp';
      bot.carriedCash = 0;
      bot.targetShop = null;
      bot.waypoints = [];
      bot.wpIndex = 0;
      bot.particleAccum = 0;
      bot.popupSpent = 0;
      bot.thomasBreakTimer = 0;
      bot.thomasBreakCooldown = 6.5 + Math.random() * 4.5;
      bot.thomasPickupDelay = i === 0 ? 0.8 : 0;
      bot.thomasResumeState = null;
      bot.mesh.userData.cashStack.visible = false;
    }
  }

  function moveAlongWaypoints(bot, speed, dt, holdingCash, escalatorSpeed) {
    if (bot.wpIndex >= bot.waypoints.length) return true;
    const wp = bot.waypoints[bot.wpIndex];
    const pos = bot.mesh.position;
    const dx = wp.x - pos.x;
    const dz = wp.z - pos.z;
    const dist = Math.hypot(dx, dz);

    const isOnEscalator = wp.mode === 'rampUp' || wp.mode === 'rampDown';
    const effectiveSpeed = isOnEscalator ? speed + escalatorSpeed : speed;

    if (dist < 0.25) {
      pos.x = wp.x;
      pos.z = wp.z;
      bot.wpIndex += 1;
    } else {
      const step = Math.min(dist, effectiveSpeed * dt);
      pos.x += (dx / dist) * step;
      pos.z += (dz / dist) * step;
      bot.mesh.rotation.y = Math.atan2(dx, dz);
    }

    if (wp.mode === 'upper') {
      pos.y = WORLD_CONFIG.floor2Y;
    } else if (isOnEscalator) {
      pos.y = getRampY(pos.z);
    } else {
      if (pos.z < WORLD_CONFIG.rampStartZ && pos.z > WORLD_CONFIG.rampEndZ && pos.y > 0.05) {
        pos.y = getRampY(pos.z);
      } else {
        // Sicherheitsnetz: Bots können niemals durch die Rolltreppen-Kästen oder den Aufzug laufen!
        for (let i = 0; i < BOT_ESCALATOR_BOXES.length; i++) {
          resolveBoxCollision(pos, BOT_ESCALATOR_BOXES[i], BOT_COLLISION_RADIUS);
        }
        pos.y = 0;
      }
    }

    bot.walkPhase += dt * speed * 2.2;
    animateCharacterWalk(bot.mesh, bot.walkPhase, holdingCash, 1.0);

    return bot.wpIndex >= bot.waypoints.length;
  }

  function update(
    dt,
    {
      permUpgrades,
      meta = null,
      runSpent,
      buffs,
      botNames,
      botRoles = DEFAULT_BOT_ROLES,
      shopBuffers = null,
      shopAutomation = null,
      funnelBuffer = null,
      onBotSpend,
      onBotBufferSpend = null,
      onBotFunnelFeed = null,
      onBotBubble,
      onThomasBreak,
      shouldStop = null,
    },
  ) {
    const targetCount = getTotalBotCount(permUpgrades);
    if (bots.length !== targetCount) {
      syncCount(targetCount, botNames);
    }
    if (bots.length === 0) {
      botShadowsInst.count = 0;
      return;
    }

    const activeFlashSaleShopId =
      buffs && buffs.flashSaleTimer > 0 && buffs.flashSaleShopId ? buffs.flashSaleShopId : null;
    const billStyle = getBillStyle(permUpgrades);
    const escalatorSpeed = getEscalatorSpeed(permUpgrades);
    const thomasBreakDur = getThomasBreakDuration(permUpgrades);
    const thomasCdRange = getThomasBreakCooldownRange(permUpgrades);
    const billColorChanged = lastBillColor !== billStyle.color;
    const bundleMats = getSharedCashBundleMaterials(billStyle);
    if (billColorChanged) {
      lastBillColor = billStyle.color;
    }

    const crewControlActive = hasCrewControl(permUpgrades);
    const funnelHasSpace = hasAvailableFunnelBuffer(
      permUpgrades,
      runSpent,
      shopBuffers,
      shopAutomation,
      funnelBuffer,
    );
    const isBotOnRamp = (bot) => {
      const wp = bot.waypoints[bot.wpIndex];
      if (wp && (wp.mode === 'rampUp' || wp.mode === 'rampDown')) return true;
      return bot.mesh.position.y > 0.05 && bot.mesh.position.y < WORLD_CONFIG.floor2Y - 0.1;
    };
    const isBotInBreakRoom = (bot) =>
      Boolean(WORLD_CONFIG.thomasBreakRoom) &&
      bot.mesh.position.x > WORLD_CONFIG.thomasBreakRoom.wallX - 0.25 &&
      bot.mesh.position.y < 0.5;
    const buildSafeShopRouteFromBot = (bot, target) => {
      if (isBotInBreakRoom(bot)) {
        const targetLayout = SHOP_LAYOUTS[target.id];
        if (targetLayout.floor === 1) {
          return buildRouteFromBreakRoom(
            { x: targetLayout.zoneX + bot.laneJitter * 0.4, z: targetLayout.zoneZ },
            bot.laneJitter,
          );
        }
        const r = buildRouteToShop(target, bot.laneJitter, WORLD_CONFIG.thomasBreakRoom.doorApproach);
        r.unshift({
          x: WORLD_CONFIG.thomasBreakRoom.doorApproach.x,
          z: WORLD_CONFIG.thomasBreakRoom.doorApproach.z,
          mode: 'ground',
        });
        return r;
      }
      if (bot.mesh.position.y >= WORLD_CONFIG.floor2Y - 0.5) {
        const fromShop =
          bot.targetShop && SHOP_LAYOUTS[bot.targetShop.id]?.floor === 2
            ? bot.targetShop
            : { id: bot.mesh.position.x < 0 ? 'island' : 'supercar' };
        return buildRouteBetweenShops(fromShop, target, bot.laneJitter, bot.mesh.position);
      }
      return buildRouteBetweenShops(null, target, bot.laneJitter, bot.mesh.position);
    };

    for (const bot of bots) {
      if (shouldStop?.()) break;
      let roleId = crewControlActive ? (botRoles[bot.id] ?? 'allrounder') : 'allrounder';
      if (roleId === 'funnelFeeder' && (permUpgrades?.conveyorEG ?? 0) < 1) roleId = 'allrounder';
      const escalatorsRepaired = (permUpgrades?.escalatorRepair ?? 1) >= 1;
      const preferredShop = selectBotTargetShop(
        roleId,
        runSpent,
        activeFlashSaleShopId,
        escalatorsRepaired,
      );
      const activeShop = bot.targetShop ?? preferredShop;
      const stats = getBotStats(permUpgrades, activeShop, buffs, meta);
      if (bot.mesh.userData.cashStack && bot.mesh.userData.cashStack.material !== bundleMats) {
        bot.mesh.userData.cashStack.material = bundleMats;
      }

      // Thomas (Bot #1) arbeitet deutlich unzuverlässiger: läuft bei Pausen im EG aktiv in
      // seinen verglasten Pausenraum (und entspannt kurz vor Ort, falls er gerade im 1. OG ist)!
      const isThomas = bot.id === 0 || bot.name.trim().toLowerCase() === 'thomas';
      if (isThomas && bot.state === 'toBreakRoom') {
        const arrived = moveAlongWaypoints(
          bot,
          stats.moveSpeed * 0.92,
          dt,
          bot.carriedCash > 0.1,
          escalatorSpeed,
        );
        if (arrived) {
          bot.state = 'inBreakRoom';
          bot.thomasBreakTimer = thomasBreakDur * (0.85 + Math.random() * 0.35);
          bot.mesh.rotation.y = -Math.PI * 0.45;
          if (onThomasBreak) {
            onThomasBreak(bot.mesh.position);
          }
        }
        continue;
      }
      if (isThomas && bot.state === 'inBreakRoom') {
        bot.thomasBreakTimer = Math.max(0, bot.thomasBreakTimer - dt);
        relaxCharacterLimbs(bot.mesh, bot.carriedCash > 0.1, dt);
        if (bot.thomasBreakTimer <= 0) {
          if (onBotBubble) {
            const line =
              THOMAS_RESUME_LINES[Math.floor(Math.random() * THOMAS_RESUME_LINES.length)];
            scratchBubble.set(bot.mesh.position.x, bot.mesh.position.y + 2.55, bot.mesh.position.z);
            onBotBubble(scratchBubble, `Thomas: ${line}`, null);
          }
          const resume = bot.thomasResumeState || 'toTruck';
          bot.thomasResumeState = null;
          if (resume === 'toFunnel' && roleId === 'funnelFeeder' && bot.carriedCash > 0.01) {
            bot.waypoints = buildRouteFromBreakRoom(
              {
                x: WORLD_CONFIG.beltUnloadZone.x + bot.laneJitter * 0.75,
                z: WORLD_CONFIG.beltUnloadZone.z + 1.35,
              },
              bot.laneJitter,
            );
            bot.wpIndex = 0;
            bot.state = 'toFunnel';
          } else if (roleId === 'shopCashier') {
            const target = selectCashierTargetShop(
              runSpent,
              shopBuffers,
              shopAutomation,
              activeFlashSaleShopId,
              escalatorsRepaired,
            );
            bot.targetShop = target;
            bot.waypoints = buildSafeShopRouteFromBot(bot, target);
            bot.wpIndex = 0;
            bot.state = 'toShop';
          } else if (resume === 'toShop' && bot.targetShop && bot.carriedCash > 0.01) {
            bot.waypoints = buildSafeShopRouteFromBot(bot, bot.targetShop);
            bot.wpIndex = 0;
            bot.state = 'toShop';
          } else {
            bot.waypoints = buildRouteFromBreakRoom(
              {
                x: WORLD_CONFIG.pickupZone.x + bot.laneJitter * 0.6,
                z: WORLD_CONFIG.pickupZone.z + bot.laneJitter * 0.5,
              },
              bot.laneJitter,
            );
            bot.wpIndex = 0;
            bot.state = 'toTruck';
          }
        }
        continue;
      }

      if (
        isThomas &&
        (bot.state === 'toShop' ||
          bot.state === 'toTruck' ||
          bot.state === 'spending' ||
          bot.state === 'cashiering' ||
          bot.state === 'toFunnel' ||
          bot.state === 'feedingFunnel')
      ) {
        if (bot.thomasBreakTimer > 0) {
          bot.thomasBreakTimer = Math.max(0, bot.thomasBreakTimer - dt);
          relaxCharacterLimbs(
            bot.mesh,
            bot.state === 'toShop' ||
              bot.state === 'spending' ||
              bot.state === 'cashiering' ||
              bot.state === 'toFunnel' ||
              bot.state === 'feedingFunnel',
            dt,
          );
          continue;
        }
        bot.thomasBreakCooldown -= dt;
        if (bot.thomasBreakCooldown <= 0) {
          bot.thomasBreakCooldown =
            thomasCdRange.min + Math.random() * (thomasCdRange.max - thomasCdRange.min);
          if (onBotBubble) {
            const line =
              THOMAS_BREAK_LINES[Math.floor(Math.random() * THOMAS_BREAK_LINES.length)];
            scratchBubble.set(bot.mesh.position.x, bot.mesh.position.y + 2.55, bot.mesh.position.z);
            onBotBubble(scratchBubble, `Thomas: ${line}`, null);
          }
          // Im EG (außerhalb von Rolltreppen) läuft Thomas aktiv in seinen verglasten Pausenraum!
          if (bot.mesh.position.y < 0.05 && !isBotOnRamp(bot) && !isBotInBreakRoom(bot)) {
            bot.thomasResumeState =
              bot.state === 'feedingFunnel' || bot.state === 'toFunnel'
                ? 'toFunnel'
                : bot.state === 'spending' || bot.state === 'toShop' || bot.state === 'cashiering'
                  ? 'toShop'
                  : 'toTruck';
            bot.waypoints = buildRouteToBreakRoom(bot.mesh.position, bot.laneJitter);
            bot.wpIndex = 0;
            bot.state = 'toBreakRoom';
          } else {
            bot.thomasBreakTimer = thomasBreakDur * (0.85 + Math.random() * 0.35);
            if (onThomasBreak) {
              onThomasBreak(bot.mesh.position);
            }
          }
          continue;
        }
      }

      // Flash-Sale-Jäger lenken auf dem EG-Hinweg sofort um, sobald ein EG-Flash-Sale startet!
      if (
        roleId === 'flashHunter' &&
        activeFlashSaleShopId &&
        bot.state === 'toShop' &&
        bot.targetShop?.id !== activeFlashSaleShopId &&
        bot.mesh.position.y < 0.05 &&
        !isBotOnRamp(bot) &&
        preferredShop.floor === 1
      ) {
        bot.targetShop = preferredShop;
        bot.waypoints = buildSafeShopRouteFromBot(bot, preferredShop);
        bot.wpIndex = 0;
      }

      // Laden-Kassierer: bleiben an Läden mit gefülltem Band-Puffer & verkaufen ohne Van-Wege
      if (roleId === 'shopCashier' && !isBotOnRamp(bot)) {
        if (
          bot.state === 'pickingUp' ||
          bot.state === 'toTruck' ||
          bot.state === 'toFunnel' ||
          bot.state === 'feedingFunnel'
        ) {
          bot.carriedCash = 0;
          bot.mesh.userData.cashStack.visible = false;
          bot.mesh.userData.cashStack.count = 0;
          const target = selectCashierTargetShop(
            runSpent,
            shopBuffers,
            shopAutomation,
            activeFlashSaleShopId,
            escalatorsRepaired,
          );
          bot.targetShop = target;
          bot.waypoints = buildSafeShopRouteFromBot(bot, target);
          bot.wpIndex = 0;
          bot.state = 'toShop';
        } else if (bot.state === 'spending') {
          bot.state = 'cashiering';
        }
      }

      // Sofortiger Rollenwechsel auf Trichter-Füller im EG (außerhalb von Rolltreppen)
      if (roleId === 'funnelFeeder' && bot.state === 'toShop' && bot.mesh.position.y < 0.05 && !isBotOnRamp(bot)) {
        bot.targetShop = null;
        if (bot.carriedCash > 0.01) {
          bot.waypoints = isBotInBreakRoom(bot)
            ? buildRouteFromBreakRoom(
                {
                  x: WORLD_CONFIG.beltUnloadZone.x + bot.laneJitter * 0.75,
                  z: WORLD_CONFIG.beltUnloadZone.z + 1.35,
                },
                bot.laneJitter,
              )
            : buildRouteToFunnel(bot.laneJitter, bot.mesh.position);
          bot.wpIndex = 0;
          bot.state = 'toFunnel';
        } else {
          bot.waypoints = isBotInBreakRoom(bot)
            ? buildRouteFromBreakRoom(
                {
                  x: WORLD_CONFIG.pickupZone.x + bot.laneJitter * 0.6,
                  z: WORLD_CONFIG.pickupZone.z + bot.laneJitter * 0.5,
                },
                bot.laneJitter,
              )
            : buildRouteFromFunnelToTruck(bot.laneJitter, bot.mesh.position);
          bot.wpIndex = 0;
          bot.state = 'toTruck';
        }
      }

      if (bot.state === 'pickingUp') {
        relaxCharacterLimbs(bot.mesh, bot.carriedCash > 0.1, dt);
        if (isThomas && bot.thomasPickupDelay > 0) {
          bot.thomasPickupDelay = Math.max(0, bot.thomasPickupDelay - dt);
          continue;
        }
        const pickupSpeedFactor = isThomas ? 0.78 : 1.0;
        bot.carriedCash = Math.min(
          stats.maxCapacity,
          bot.carriedCash + stats.pickupRate * pickupSpeedFactor * dt,
        );
        const ratio = stats.maxCapacity > 0 ? bot.carriedCash / stats.maxCapacity : 0;
        const bundleCount = bot.carriedCash > 0.1 ? Math.max(1, Math.min(8, Math.ceil(ratio * 8))) : 0;
        bot.mesh.userData.cashStack.visible = bundleCount > 0;
        bot.mesh.userData.cashStack.count = bundleCount;

        if (bot.carriedCash >= stats.maxCapacity - 0.01) {
          if (roleId === 'funnelFeeder') {
            bot.targetShop = null;
            bot.waypoints = buildRouteToFunnel(bot.laneJitter);
            bot.wpIndex = 0;
            bot.state = 'toFunnel';
          } else {
            bot.targetShop = preferredShop;
            let route = buildRouteToShop(bot.targetShop, bot.laneJitter, bot.mesh.position);
            // Thomas trödelt auf EG-Touren mit 25 % Chance kurz vor der Spezi-Kiste / seinem Pausenraum (kollisionsfrei geroutet!)
            if (isThomas && bot.targetShop.floor === 1 && Math.random() < 0.25) {
              const detourPt =
                Math.random() < 0.5
                  ? { x: 8.6, z: -3.2, mode: 'ground' }
                  : { x: 8.8, z: -19.0, mode: 'ground' };
              const targetLayout = SHOP_LAYOUTS[bot.targetShop.id];
              const shopGoal = {
                x: targetLayout.zoneX + bot.laneJitter * 0.4,
                z: targetLayout.zoneZ + bot.laneJitter * 0.35,
                mode: 'ground',
              };
              const safeDetourRoute = [];
              appendSafeGroundPath(safeDetourRoute, bot.mesh.position, detourPt, bot.laneJitter);
              appendSafeGroundPath(safeDetourRoute, detourPt, shopGoal, bot.laneJitter);
              route = safeDetourRoute;
              if (onBotBubble) {
                const detourLine =
                  THOMAS_DETOUR_LINES[Math.floor(Math.random() * THOMAS_DETOUR_LINES.length)];
                scratchBubble.set(bot.mesh.position.x, bot.mesh.position.y + 2.55, bot.mesh.position.z);
                onBotBubble(scratchBubble, `Thomas: ${detourLine}`, null);
              }
            }
            bot.waypoints = route;
            bot.wpIndex = 0;
            bot.state = 'toShop';
          }
        }
      } else if (bot.state === 'toFunnel') {
        if (roleId !== 'funnelFeeder') {
          if (bot.carriedCash > 0.01) {
            bot.targetShop = preferredShop;
            bot.waypoints = buildRouteToShop(preferredShop, bot.laneJitter, bot.mesh.position);
            bot.wpIndex = 0;
            bot.state = 'toShop';
          } else {
            bot.waypoints = buildRouteFromFunnelToTruck(bot.laneJitter, bot.mesh.position);
            bot.wpIndex = 0;
            bot.state = 'toTruck';
          }
          continue;
        }
        bot.mesh.userData.cashStack.visible = bot.carriedCash > 0.1;
        const walkSpeedFactor = isThomas ? 0.88 : 1.0;
        const arrived = moveAlongWaypoints(
          bot,
          stats.moveSpeed * walkSpeedFactor,
          dt,
          bot.carriedCash > 0.1,
          escalatorSpeed,
        );
        if (arrived) {
          bot.state = 'feedingFunnel';
          bot.particleAccum = 0;
        }
      } else if (bot.state === 'feedingFunnel') {
        if (roleId !== 'funnelFeeder') {
          if (bot.carriedCash > 0.01) {
            bot.targetShop = preferredShop;
            bot.waypoints = buildRouteToShop(preferredShop, bot.laneJitter, bot.mesh.position);
            bot.wpIndex = 0;
            bot.state = 'toShop';
          } else {
            bot.waypoints = buildRouteFromFunnelToTruck(bot.laneJitter, bot.mesh.position);
            bot.wpIndex = 0;
            bot.state = 'toTruck';
          }
          continue;
        }
        bot.mesh.rotation.y = Math.atan2(
          WORLD_CONFIG.beltUnloadZone.x - bot.mesh.position.x,
          WORLD_CONFIG.beltUnloadZone.z - bot.mesh.position.z,
        );
        if (funnelHasSpace) {
          relaxCharacterLimbs(bot.mesh, true, dt);
          const visualFeedRate = Math.max(stats.maxCapacity / 1.4, stats.spendRate * 0.65);
          bot.carriedCash = Math.max(0, bot.carriedCash - visualFeedRate * dt);
          bot.particleAccum += dt;
          if (bot.particleAccum >= 0.22) {
            bot.particleAccum = 0;
            if (onBotFunnelFeed) {
              scratchOrigin.set(
                bot.mesh.position.x,
                bot.mesh.position.y + 1.25,
                bot.mesh.position.z,
              );
              onBotFunnelFeed(scratchOrigin);
            }
          }
          const ratio = stats.maxCapacity > 0 ? bot.carriedCash / stats.maxCapacity : 0;
          const bundleCount =
            bot.carriedCash > 0.1 ? Math.max(1, Math.min(8, Math.ceil(ratio * 8))) : 0;
          bot.mesh.userData.cashStack.visible = bundleCount > 0;
          bot.mesh.userData.cashStack.count = bundleCount;

          if (bot.carriedCash <= 0.01) {
            bot.carriedCash = 0;
            bot.mesh.userData.cashStack.visible = false;
            bot.mesh.userData.cashStack.count = 0;
            bot.waypoints = buildRouteFromFunnelToTruck(bot.laneJitter);
            bot.wpIndex = 0;
            bot.state = 'toTruck';
          }
        } else {
          relaxCharacterLimbs(bot.mesh, bot.carriedCash > 0.1, dt);
          const ratio = stats.maxCapacity > 0 ? bot.carriedCash / stats.maxCapacity : 0;
          const bundleCount =
            bot.carriedCash > 0.1 ? Math.max(1, Math.min(8, Math.ceil(ratio * 8))) : 0;
          bot.mesh.userData.cashStack.visible = bundleCount > 0;
          bot.mesh.userData.cashStack.count = bundleCount;
        }
      } else if (bot.state === 'toShop') {
        bot.mesh.userData.cashStack.visible = roleId !== 'shopCashier' || bot.carriedCash > 0.1;
        const walkSpeedFactor = isThomas ? 0.88 : 1.0;
        const arrived = moveAlongWaypoints(
          bot,
          stats.moveSpeed * walkSpeedFactor,
          dt,
          roleId !== 'shopCashier' || bot.carriedCash > 0.1,
          escalatorSpeed,
        );
        if (arrived) {
          bot.state = roleId === 'shopCashier' ? 'cashiering' : 'spending';
        }
      } else if (bot.state === 'cashiering') {
        if (roleId !== 'shopCashier') {
          bot.waypoints = buildRouteToTruck(bot.targetShop ?? preferredShop, bot.laneJitter);
          bot.wpIndex = 0;
          bot.state = 'toTruck';
          continue;
        }
        if (bot.carriedCash > 0.01 && bot.targetShop) {
          relaxCharacterLimbs(bot.mesh, true, dt);
          const spent = Math.min(bot.carriedCash, stats.spendRate * dt);
          if (spent > 0) {
            bot.carriedCash -= spent;
            bot.particleAccum += dt;
            bot.popupSpent += spent;
            const emitParticles = bot.particleAccum >= 0.3;
            let popupAmount = 0;
            if (emitParticles) {
              bot.particleAccum = 0;
              popupAmount = bot.popupSpent;
              bot.popupSpent = 0;
            }
            scratchOrigin.set(bot.mesh.position.x, bot.mesh.position.y + 1.25, bot.mesh.position.z);
            onBotSpend(bot.targetShop.id, spent, scratchOrigin, emitParticles, popupAmount);
          }
          continue;
        }
        const curBuf = bot.targetShop ? (shopBuffers?.[bot.targetShop.id] ?? 0) : 0;
        if (curBuf > 0.01 && onBotBufferSpend) {
          relaxCharacterLimbs(bot.mesh, true, dt);
          bot.mesh.userData.cashStack.visible = true;
          bot.mesh.userData.cashStack.count = 2;
          const maxSpend = stats.spendRate * dt;
          const expectedSpent = Math.min(curBuf, maxSpend);
          bot.particleAccum += dt;
          bot.popupSpent += expectedSpent;
          const emitParticles = bot.particleAccum >= 0.3;
          let popupAmount = 0;
          if (emitParticles) {
            bot.particleAccum = 0;
            popupAmount = bot.popupSpent;
            bot.popupSpent = 0;
          }
          scratchOrigin.set(bot.mesh.position.x, bot.mesh.position.y + 1.25, bot.mesh.position.z);
          onBotBufferSpend(bot.targetShop.id, maxSpend, scratchOrigin, emitParticles, popupAmount);
        } else {
          const nextTarget = selectCashierTargetShop(
            runSpent,
            shopBuffers,
            shopAutomation,
            activeFlashSaleShopId,
            escalatorsRepaired,
          );
          if (
            nextTarget &&
            nextTarget.id !== bot.targetShop?.id &&
            (shopBuffers?.[nextTarget.id] ?? 0) > 0.01
          ) {
            bot.waypoints = buildRouteBetweenShops(
              bot.targetShop,
              nextTarget,
              bot.laneJitter,
              bot.mesh.position,
            );
            bot.targetShop = nextTarget;
            bot.wpIndex = 0;
            bot.state = 'toShop';
          } else {
            relaxCharacterLimbs(bot.mesh, false, dt);
            bot.mesh.userData.cashStack.visible = false;
            bot.mesh.userData.cashStack.count = 0;
          }
        }
      } else if (bot.state === 'spending') {
        relaxCharacterLimbs(bot.mesh, bot.carriedCash > 0.1, dt);
        const spent = Math.min(bot.carriedCash, stats.spendRate * dt);
        if (spent > 0 && bot.targetShop) {
          bot.carriedCash -= spent;
          bot.particleAccum += dt;
          bot.popupSpent += spent;
          const emitParticles = bot.particleAccum >= 0.3;
          let popupAmount = 0;
          if (emitParticles) {
            bot.particleAccum = 0;
            popupAmount = bot.popupSpent;
            bot.popupSpent = 0;
          }

          scratchOrigin.set(
            bot.mesh.position.x,
            bot.mesh.position.y + 1.25,
            bot.mesh.position.z,
          );
          onBotSpend(bot.targetShop.id, spent, scratchOrigin, emitParticles, popupAmount);
        }

        const ratio = stats.maxCapacity > 0 ? bot.carriedCash / stats.maxCapacity : 0;
        const bundleCount = bot.carriedCash > 0.1 ? Math.max(1, Math.min(8, Math.ceil(ratio * 8))) : 0;
        bot.mesh.userData.cashStack.visible = bundleCount > 0;
        bot.mesh.userData.cashStack.count = bundleCount;

        if (bot.carriedCash <= 0.01) {
          bot.carriedCash = 0;
          bot.mesh.userData.cashStack.visible = false;
          bot.mesh.userData.cashStack.count = 0;
          bot.waypoints = buildRouteToTruck(bot.targetShop ?? preferredShop, bot.laneJitter);
          bot.wpIndex = 0;
          bot.state = 'toTruck';
        }
      } else if (bot.state === 'toTruck') {
        bot.mesh.userData.cashStack.visible = false;
        const walkSpeedFactor = isThomas ? 0.9 : 1.0;
        const arrived = moveAlongWaypoints(
          bot,
          stats.moveSpeed * walkSpeedFactor,
          dt,
          false,
          escalatorSpeed,
        );
        if (arrived) {
          if (isThomas) {
            bot.thomasPickupDelay = 0.55 + Math.random() * 0.85;
          }
          bot.state = 'pickingUp';
        }
      }
    }
    syncBotShadows();
  }

  return {
    syncCount,
    syncNames,
    resetAllBots,
    update,
    get count() {
      return bots.length;
    },
  };
}
