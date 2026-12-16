import * as THREE from 'three';
import {
  UE_MERCH_DROPS,
  animateCharacterWalk,
  buildStylizedCharacter,
  relaxCharacterLimbs,
} from './characterRig.js';
import { WORLD_CONFIG } from './world.js';

const SKIN_TONES = ['#f1c27d', '#e0ac69', '#c68642', '#ffdbac', '#8d5524'];
const HAIR_COLORS = ['#1e293b', '#451a03', '#78350f', '#ca8a04', '#09090b'];
const OUTFIT_COLORS = [
  '#ef4444',
  '#3b82f6',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#8b5cf6',
  '#06b6d4',
  '#f97316',
  '#84cc16',
  '#6366f1',
];
const BAG_COLORS = ['#f43f5e', '#facc15', '#38bdf8', '#a855f7', '#fb923c', '#22c55e'];

const REACTION_LINES = [
  'Rild!! 🔥',
  'Erstmal Spezi! 🥤',
  'Sind das echte Huebenthaler?! 😱',
  'Geldregen! 💸',
  'Kein Mezzo Mix hier!',
  '50 Milliarden?!',
  'Krasses Tempo!',
  'Luxus pur! ✨',
];

const POLICE_URGENT_LINES = ['STEHEN BLEIBEN! 🚨', 'ZUGRIFF IN KÜRZE!', 'UMSTELLT DIE MALL!'];

const SHOPKEEPER_SPECS = [
  {
    shopId: 'kiosk',
    x: 15.0,
    y: 0,
    z: -8.0,
    rotY: -Math.PI / 2,
    shirtColor: '#0284c7',
    hatColor: '#ffffff',
    skinColor: SKIN_TONES[0],
  },
  {
    shopId: 'sneaker',
    x: -15.0,
    y: 0,
    z: -18.0,
    rotY: Math.PI / 2,
    shirtColor: '#ea580c',
    hatColor: '#0f172a',
    skinColor: SKIN_TONES[2],
  },
  {
    shopId: 'electronics',
    x: 15.0,
    y: 0,
    z: -30.0,
    rotY: -Math.PI / 2,
    shirtColor: '#2563eb',
    hatColor: '#1e293b',
    skinColor: SKIN_TONES[3],
  },
  {
    shopId: 'gucci',
    x: -15.0,
    y: 0,
    z: -42.0,
    rotY: Math.PI / 2,
    shirtColor: '#09090b',
    pantsColor: '#09090b',
    shoeColor: '#111827',
    tieColor: '#d4a843',
    skinColor: SKIN_TONES[1],
  },
  {
    shopId: 'supercar',
    x: 14.6,
    y: WORLD_CONFIG.floor2Y,
    z: -29.2,
    rotY: -Math.PI / 2 - 0.25,
    shirtColor: '#dc2626',
    pantsColor: '#111827',
    shoeColor: '#111827',
    tieColor: '#ffffff',
    skinColor: SKIN_TONES[0],
  },
  {
    shopId: 'island',
    x: -14.6,
    y: WORLD_CONFIG.floor2Y,
    z: -35.2,
    rotY: Math.PI / 2 + 0.25,
    shirtColor: '#0d9488',
    pantsColor: '#fde68a',
    hatColor: '#fef08a',
    skinColor: SKIN_TONES[4],
  },
  {
    shopId: 'space',
    x: 3.6,
    y: WORLD_CONFIG.floor2Y,
    z: -55.0,
    rotY: -0.3,
    shirtColor: '#f8fafc',
    pantsColor: '#e2e8f0',
    shoeColor: '#94a3b8',
    isAstronaut: true,
  },
];

// Kollisionsfreie Patrouillenrouten in der breiteren Mall – KEIN Segment schneidet Rolltreppen (±2.6..±5.6, z:-1.6..-22.4), Aufzug oder Brunnen!
const VISITOR_PATHS = [
  // EG Rechte Promenade (bleibt strikt bei X >= 7.6, weit weg von rechter Rolltreppe X <= 5.6!)
  {
    y: 0,
    speed: 1.85,
    points: [
      [8.6, 2.0],
      [8.6, -24.5],
      [8.6, -47.0],
      [6.4, -47.0],
      [6.4, -26.0],
      [7.8, -22.5],
      [7.8, 2.0],
    ],
  },
  // EG Linke Promenade (bleibt strikt bei X <= -7.6, weit weg von linker Rolltreppe X >= -5.6!)
  {
    y: 0,
    speed: 1.75,
    points: [
      [-8.6, -3.5],
      [-8.6, -24.5],
      [-8.6, -47.0],
      [-6.4, -47.0],
      [-6.4, -26.0],
      [-7.8, -22.5],
      [-7.8, -3.5],
    ],
  },
  // EG Atrium- & Brunnen-Schleife (bleibt strikt südlich/nördlich um Brunnen & zwischen Aufzug und Rolltreppen bei X = ±1.75!)
  {
    y: 0,
    speed: 1.65,
    points: [
      [1.75, -1.0],
      [1.75, -24.5],
      [3.8, -29.5],
      [3.8, -39.5],
      [-3.8, -39.5],
      [-3.8, -29.5],
      [-1.75, -24.5],
      [-1.75, -1.0],
    ],
  },
  // EG Süd-Promenade vor den Rolltreppen (Z >= 0.2, weit weg vom Terminal X=7.2 & Van X=-6.5)
  {
    y: 0,
    speed: 1.55,
    points: [
      [3.4, 2.2],
      [1.4, 5.2],
      [1.4, 0.2],
      [3.4, 0.2],
    ],
  },
  // OG Breite Galerie-Runde (X = ±9.2)
  {
    y: WORLD_CONFIG.floor2Y,
    speed: 1.75,
    points: [
      [9.2, -23.4],
      [9.2, -47.0],
      [-9.2, -47.0],
      [-9.2, -23.4],
    ],
  },
  // OG VIP-Deck Gegenrunde (X = ±8.2)
  {
    y: WORLD_CONFIG.floor2Y,
    speed: 1.65,
    points: [
      [-8.2, -23.4],
      [-8.2, -48.5],
      [8.2, -48.5],
      [8.2, -23.4],
    ],
  },
];

export function createNPCManager(scene) {
  const npcGroup = new THREE.Group();
  scene.add(npcGroup);

  // 1. Shopkeepers (7) — Option 3B: ALLE Verkäufer tragen schwarzes ue-Cap & echte ue-clothing-Merch-Drops!
  const shopkeepers = new Map();
  const shopMerchIndex = {
    kiosk: 8, // Spezi Sunset Drop
    sneaker: 4, // ue racing team
    electronics: 1, // 19degrees Marine
    gucci: 0, // 868 Black Hoodie
    supercar: 6, // Write The Future
    island: 7, // uetopia Cream
    space: 2,
  };
  for (const spec of SHOPKEEPER_SPECS) {
    const drop = UE_MERCH_DROPS[shopMerchIndex[spec.shopId] ?? 0];
    const mesh = buildStylizedCharacter({
      ...spec,
      merchDrop: spec.isAstronaut ? null : drop,
      wearUECap: !spec.isAstronaut,
    });
    mesh.position.set(spec.x, spec.y, spec.z);
    mesh.rotation.y = spec.rotY;
    npcGroup.add(mesh);
    shopkeepers.set(spec.shopId, {
      mesh,
      baseY: spec.y,
      cheerTimer: 0,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // 2. Ambient Mall Visitors (14) — alle mit schwarzem ue-Cap & bunter ue-clothing-Kollektion!
  const visitors = [];
  for (let i = 0; i < 14; i++) {
    const route = VISITOR_PATHS[i % VISITOR_PATHS.length];
    const startIdx = (i * 2) % route.points.length;
    const [sx, sz] = route.points[startIdx];
    const jitter = ((i % 3) - 1) * 0.38;
    const drop = UE_MERCH_DROPS[i % UE_MERCH_DROPS.length];

    const mesh = buildStylizedCharacter({
      merchDrop: drop,
      skinColor: SKIN_TONES[i % SKIN_TONES.length],
      hairColor: HAIR_COLORS[i % HAIR_COLORS.length],
      wearUECap: true,
      hasBag: i % 2 === 0,
      bagColor: BAG_COLORS[i % BAG_COLORS.length],
    });
    mesh.position.set(sx + jitter, route.y, sz + jitter);
    npcGroup.add(mesh);

    visitors.push({
      mesh,
      route,
      wpIndex: (startIdx + 1) % route.points.length,
      jitter,
      speed: route.speed * (0.88 + (i % 4) * 0.08),
      pauseTimer: 0,
      walkPhase: i * 1.1,
      reactionCooldown: 3 + (i % 5) * 2.5,
    });
  }

  // 3. Polizisten (2) — erscheinen ERST ab timeRemaining <= 16 s mit dem Streifenwagen!
  const officers = [];
  const officerSpecs = [
    { x: 0.4, z: 13.8, rotY: Math.PI - 0.15 },
    { x: 4.8, z: 14.0, rotY: Math.PI + 0.2 },
  ];
  for (let i = 0; i < officerSpecs.length; i++) {
    const sp = officerSpecs[i];
    const mesh = buildStylizedCharacter({
      shirtColor: '#1e3a8a',
      pantsColor: '#0f172a',
      shoeColor: '#09090b',
      skinColor: SKIN_TONES[(i + 1) % SKIN_TONES.length],
      hatColor: '#172554',
      isPolice: true,
    });
    mesh.position.set(sp.x, 0, sp.z);
    mesh.rotation.y = sp.rotY;
    mesh.visible = false;
    npcGroup.add(mesh);
    officers.push({ mesh, targetX: sp.x, targetZ: sp.z, phase: i * 2.1, shoutCooldown: 4 + i * 3 });
  }

  let time = 0;
  let globalBubbleCooldown = 0;

  function triggerShopCheer(shopId) {
    const keeper = shopkeepers.get(shopId);
    if (keeper) {
      keeper.cheerTimer = 0.75;
    }
  }

  function triggerAllCheer(duration = 1.5) {
    for (const keeper of shopkeepers.values()) {
      keeper.cheerTimer = Math.max(keeper.cheerTimer, duration);
    }
  }

  function update(dt, { playerPos, timeRemaining, onBubble }) {
    time += dt;
    globalBubbleCooldown = Math.max(0, globalBubbleCooldown - dt);

    // Animate Shopkeepers (happy wave & elbow bend when cheering!)
    for (const keeper of shopkeepers.values()) {
      keeper.phase += dt * 2.6;
      const { leftArm, rightArm } = keeper.mesh.userData;
      if (keeper.cheerTimer > 0) {
        keeper.cheerTimer = Math.max(0, keeper.cheerTimer - dt);
        const wave = Math.sin(time * 18) * 0.45;
        leftArm.shoulderPivot.rotation.x = -2.4 + wave;
        rightArm.shoulderPivot.rotation.x = -2.4 - wave;
        leftArm.elbowPivot.rotation.x = -0.45;
        rightArm.elbowPivot.rotation.x = -0.45;
        keeper.mesh.position.y = keeper.baseY + Math.abs(Math.sin(time * 12)) * 0.12;
      } else {
        leftArm.shoulderPivot.rotation.x = Math.sin(keeper.phase) * 0.1;
        rightArm.shoulderPivot.rotation.x = -0.35 + Math.sin(keeper.phase * 1.4) * 0.18;
        leftArm.elbowPivot.rotation.x = -0.2;
        rightArm.elbowPivot.rotation.x = -0.35;
        keeper.mesh.position.y = keeper.baseY;
      }
    }

    // Animate Browsing Visitors with proper Hip + Knee walk cycle!
    for (const v of visitors) {
      const pos = v.mesh.position;
      v.reactionCooldown = Math.max(0, v.reactionCooldown - dt);

      if (v.pauseTimer > 0) {
        v.pauseTimer -= dt;
        relaxCharacterLimbs(v.mesh, { holdingCash: false });
        continue;
      }

      const [txRaw, tzRaw] = v.route.points[v.wpIndex];
      const tx = txRaw + v.jitter;
      const tz = tzRaw + v.jitter;
      const dx = tx - pos.x;
      const dz = tz - pos.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.35) {
        v.wpIndex = (v.wpIndex + 1) % v.route.points.length;
        if (Math.random() < 0.3) {
          v.pauseTimer = 1.0 + Math.random() * 1.4;
        }
      } else {
        const step = Math.min(dist, v.speed * dt);
        pos.x += (dx / dist) * step;
        pos.z += (dz / dist) * step;
        v.mesh.rotation.y = Math.atan2(dx, dz);

        v.walkPhase += dt * v.speed * 3.1;
        animateCharacterWalk(v.mesh, v.walkPhase, { holdingCash: false, intensity: 0.92 });
      }

      if (
        onBubble &&
        playerPos &&
        globalBubbleCooldown <= 0 &&
        v.reactionCooldown <= 0 &&
        Math.abs(playerPos.y - pos.y) < 1.5
      ) {
        const pDist = Math.hypot(playerPos.x - pos.x, playerPos.z - pos.z);
        if (pDist < 5.8) {
          v.reactionCooldown = 14;
          globalBubbleCooldown = 4.2;
          const line = REACTION_LINES[Math.floor(Math.random() * REACTION_LINES.length)];
          // null = nutze immer kontraststarke Theme-Farbe für 100 % lesbare Sprechblasen!
          onBubble(new THREE.Vector3(pos.x, pos.y + 2.25, pos.z), line, null, true);
        }
      }
    }

    // Polizisten erscheinen erst, wenn der Streifenwagen in den letzten 16 Sekunden eintrifft!
    const policeArriving = timeRemaining <= 16;
    const arriveT = policeArriving ? THREE.MathUtils.clamp((16 - timeRemaining) / 11, 0, 1) : 0;
    for (let i = 0; i < officers.length; i++) {
      const off = officers[i];
      off.mesh.visible = policeArriving;
      if (!policeArriving) continue;

      off.mesh.position.x = THREE.MathUtils.lerp(off.targetX + 12, off.targetX, arriveT);
      off.mesh.position.z = THREE.MathUtils.lerp(20.5, off.targetZ, arriveT);
      off.phase += dt * 11;
      off.shoutCooldown = Math.max(0, off.shoutCooldown - dt);
      const { leftArm, rightArm } = off.mesh.userData;
      rightArm.shoulderPivot.rotation.x = -1.6 + Math.sin(off.phase) * 0.7;
      rightArm.elbowPivot.rotation.x = -0.35;
      leftArm.shoulderPivot.rotation.x = -1.35 - Math.sin(off.phase) * 0.5;
      leftArm.elbowPivot.rotation.x = -0.25;

      if (arriveT > 0.35 && onBubble && globalBubbleCooldown <= 0 && off.shoutCooldown <= 0) {
        off.shoutCooldown = 6;
        globalBubbleCooldown = 3.2;
        const line = POLICE_URGENT_LINES[i % POLICE_URGENT_LINES.length];
        onBubble(
          new THREE.Vector3(off.mesh.position.x, 2.35, off.mesh.position.z),
          line,
          '#ef4444',
          true,
        );
      }
    }
  }

  return {
    triggerShopCheer,
    triggerAllCheer,
    update,
    get totalCount() {
      return shopkeepers.size + visitors.length + officers.length;
    },
  };
}
