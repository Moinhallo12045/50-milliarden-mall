import * as THREE from 'three';
import {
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
  'Ist das Monopoly-Geld?! 😱',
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
    x: 12.5,
    y: 0,
    z: -8.0,
    rotY: -Math.PI / 2,
    shirtColor: '#38bdf8',
    hatColor: '#ffffff',
    skinColor: SKIN_TONES[0],
  },
  {
    shopId: 'sneaker',
    x: -12.6,
    y: 0,
    z: -18.0,
    rotY: Math.PI / 2,
    shirtColor: '#fb923c',
    hatColor: '#0f172a',
    skinColor: SKIN_TONES[2],
  },
  {
    shopId: 'electronics',
    x: 12.6,
    y: 0,
    z: -30.0,
    rotY: -Math.PI / 2,
    shirtColor: '#2563eb',
    hatColor: '#1e293b',
    skinColor: SKIN_TONES[3],
  },
  {
    shopId: 'gucci',
    x: -12.6,
    y: 0,
    z: -42.0,
    rotY: Math.PI / 2,
    shirtColor: '#09090b',
    pantsColor: '#09090b',
    shoeColor: '#111827',
    tieColor: '#facc15',
    skinColor: SKIN_TONES[1],
  },
  {
    shopId: 'supercar',
    x: 12.2,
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
    x: -12.2,
    y: WORLD_CONFIG.floor2Y,
    z: -35.2,
    rotY: Math.PI / 2 + 0.25,
    shirtColor: '#14b8a6',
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

// Safe scenic patrol loops for ambient mall visitors (EG & OG), routed cleanly around the Cash Elevator!
const VISITOR_PATHS = [
  // EG Right Promenade
  {
    y: 0,
    speed: 1.85,
    points: [
      [6.6, 2.5],
      [6.6, -22.0],
      [6.6, -46.5],
      [4.2, -46.5],
      [4.2, -26.0],
      [6.6, -12.0],
    ],
  },
  // EG Left Promenade
  {
    y: 0,
    speed: 1.75,
    points: [
      [-6.6, -4.5],
      [-6.6, -25.0],
      [-6.6, -47.0],
      [-4.2, -47.0],
      [-4.2, -26.0],
      [-6.6, -10.0],
    ],
  },
  // EG Fountain & Side-Pass Loop (passes cleanly beside the Cash Elevator at X = ±1.85!)
  {
    y: 0,
    speed: 1.65,
    points: [
      [1.85, -4.0],
      [1.85, -24.0],
      [3.6, -29.5],
      [3.6, -39.5],
      [-3.6, -39.5],
      [-3.6, -29.5],
      [-1.85, -24.0],
      [-1.85, -4.0],
    ],
  },
  // EG South Concourse Stroll
  {
    y: 0,
    speed: 1.55,
    points: [
      [6.8, 5.5],
      [1.4, 5.5],
      [1.2, -1.0],
      [6.8, -1.5],
    ],
  },
  // OG Perimeter Gallery Loop
  {
    y: WORLD_CONFIG.floor2Y,
    speed: 1.75,
    points: [
      [7.2, -23.4],
      [7.2, -46.5],
      [-7.2, -46.5],
      [-7.2, -23.4],
    ],
  },
  // OG VIP Deck & Counter-Clockwise Loop
  {
    y: WORLD_CONFIG.floor2Y,
    speed: 1.65,
    points: [
      [-6.8, -23.4],
      [-6.8, -48.0],
      [6.8, -48.0],
      [6.8, -23.4],
    ],
  },
];

export function createNPCManager(scene) {
  const npcGroup = new THREE.Group();
  scene.add(npcGroup);

  // 1. Shopkeepers (7)
  const shopkeepers = new Map();
  for (const spec of SHOPKEEPER_SPECS) {
    const mesh = buildStylizedCharacter(spec);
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

  // 2. Ambient Mall Visitors (14 across EG & OG)
  const visitors = [];
  for (let i = 0; i < 14; i++) {
    const route = VISITOR_PATHS[i % VISITOR_PATHS.length];
    const startIdx = (i * 2) % route.points.length;
    const [sx, sz] = route.points[startIdx];
    const jitter = ((i % 3) - 1) * 0.38;

    const mesh = buildStylizedCharacter({
      shirtColor: OUTFIT_COLORS[i % OUTFIT_COLORS.length],
      pantsColor: i % 2 === 0 ? '#1e293b' : '#334155',
      skinColor: SKIN_TONES[i % SKIN_TONES.length],
      hairColor: HAIR_COLORS[i % HAIR_COLORS.length],
      hatColor: i % 3 === 0 ? OUTFIT_COLORS[(i + 3) % OUTFIT_COLORS.length] : null,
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

  // 3. Entrance Police Officers behind hazard tape (2)
  const officers = [];
  const officerSpecs = [
    { x: 0.4, z: 11.7, rotY: Math.PI - 0.15 },
    { x: 4.1, z: 11.8, rotY: Math.PI + 0.2 },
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
    npcGroup.add(mesh);
    officers.push({ mesh, phase: i * 2.1, shoutCooldown: 4 + i * 3 });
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
          onBubble(new THREE.Vector3(pos.x, pos.y + 2.25, pos.z), line, '#f8fafc', true);
        }
      }
    }

    // Animate Entrance Police Officers
    const urgent = timeRemaining <= 15;
    for (let i = 0; i < officers.length; i++) {
      const off = officers[i];
      off.phase += dt * (urgent ? 12 : 4.2);
      off.shoutCooldown = Math.max(0, off.shoutCooldown - dt);
      const { leftArm, rightArm } = off.mesh.userData;
      rightArm.shoulderPivot.rotation.x = -1.6 + Math.sin(off.phase) * (urgent ? 0.75 : 0.32);
      rightArm.elbowPivot.rotation.x = -0.35;
      leftArm.shoulderPivot.rotation.x = urgent ? -1.4 - Math.sin(off.phase) * 0.55 : -0.35;
      leftArm.elbowPivot.rotation.x = -0.25;

      if (urgent && onBubble && globalBubbleCooldown <= 0 && off.shoutCooldown <= 0) {
        off.shoutCooldown = 7;
        globalBubbleCooldown = 3.2;
        const line = POLICE_URGENT_LINES[i % POLICE_URGENT_LINES.length];
        onBubble(
          new THREE.Vector3(off.mesh.position.x, 2.35, off.mesh.position.z),
          line,
          '#fda4af',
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
