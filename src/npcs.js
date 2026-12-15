import * as THREE from 'three';
import { WORLD_CONFIG } from './world.js';

const SKIN_TONES = ['#f1c27d', '#e0ac69', '#c68642', '#ffdbac', '#8d5524'];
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

function buildCharacterMesh({
  shirtColor,
  pantsColor = '#1e293b',
  skinColor = '#f1c27d',
  hatColor = null,
  isAstronaut = false,
  isPolice = false,
  tieColor = null,
  hasBag = false,
  bagColor = '#facc15',
}) {
  const root = new THREE.Group();

  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.5 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.7 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.6 });

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.72, 0.3), shirtMat);
  torso.position.y = 1.08;
  root.add(torso);

  if (tieColor) {
    const tie = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.45, 0.04),
      new THREE.MeshStandardMaterial({
        color: tieColor,
        metalness: 0.8,
        roughness: 0.2,
      }),
    );
    tie.position.set(0, 1.12, 0.16);
    root.add(tie);
  }

  if (isPolice) {
    const hiVis = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.14, 0.32),
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#eab308',
        emissiveIntensity: 0.75,
      }),
    );
    hiVis.position.y = 1.12;
    root.add(hiVis);
  }

  // Head / Astronaut Helmet
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(isAstronaut ? 0.44 : 0.35, isAstronaut ? 0.44 : 0.35, isAstronaut ? 0.44 : 0.35),
    isAstronaut ? new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.2 }) : skinMat,
  );
  head.position.y = 1.66;
  root.add(head);

  if (isAstronaut) {
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.22, 0.06),
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        metalness: 0.9,
        roughness: 0.1,
        emissive: '#a16207',
        emissiveIntensity: 0.4,
      }),
    );
    visor.position.set(0, 1.67, 0.22);
    root.add(visor);
  } else if (hatColor) {
    const hat = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.14, 0.44),
      new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.45 }),
    );
    hat.position.set(0, 1.86, 0.03);
    root.add(hat);
  }

  // Legs
  const legGeo = new THREE.BoxGeometry(0.19, 0.68, 0.21);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.14, 0.36, 0);
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.14, 0.36, 0);
  root.add(leftLeg, rightLeg);

  // Arms (pivoted near shoulder)
  const armGeo = new THREE.BoxGeometry(0.14, 0.56, 0.15);
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.35, 1.36, 0);
  const leftArm = new THREE.Mesh(armGeo, shirtMat);
  leftArm.position.y = -0.24;
  leftArmPivot.add(leftArm);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.35, 1.36, 0);
  const rightArm = new THREE.Mesh(armGeo, shirtMat);
  rightArm.position.y = -0.24;
  rightArmPivot.add(rightArm);

  if (hasBag) {
    const bag = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.34, 0.16),
      new THREE.MeshStandardMaterial({ color: bagColor, roughness: 0.45 }),
    );
    bag.position.set(0.04, -0.58, 0.04);
    rightArmPivot.add(bag);
  }

  root.add(leftArmPivot, rightArmPivot);

  root.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  root.userData = { leftLeg, rightLeg, leftArmPivot, rightArmPivot, head };
  return root;
}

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
    isAstronaut: true,
  },
];

// Safe scenic patrol loops for ambient mall visitors (EG & OG) avoiding obstacles
const VISITOR_PATHS = [
  // EG Right Promenade
  {
    y: 0,
    speed: 1.85,
    points: [
      [6.4, 2.5],
      [6.4, -22.0],
      [6.4, -46.5],
      [4.2, -46.5],
      [4.2, -26.0],
      [6.4, -12.0],
    ],
  },
  // EG Left Promenade
  {
    y: 0,
    speed: 1.75,
    points: [
      [-6.4, -4.5],
      [-6.4, -25.0],
      [-6.4, -47.0],
      [-4.2, -47.0],
      [-4.2, -26.0],
      [-6.4, -10.0],
    ],
  },
  // EG Central Avenue & Fountain Loop
  {
    y: 0,
    speed: 1.65,
    points: [
      [0.0, -4.0],
      [0.0, -25.0],
      [3.6, -29.5],
      [3.6, -39.5],
      [-3.6, -39.5],
      [-3.6, -29.5],
      [0.0, -25.0],
    ],
  },
  // EG South Concourse Stroll
  {
    y: 0,
    speed: 1.55,
    points: [
      [6.8, 5.5],
      [1.2, 5.5],
      [0.8, -1.0],
      [6.8, -1.5],
    ],
  },
  // OG Perimeter Gallery Loop (clockwise around the open atrium!)
  {
    y: WORLD_CONFIG.floor2Y,
    speed: 1.75,
    points: [
      [7.2, -23.0],
      [7.2, -46.5],
      [-7.2, -46.5],
      [-7.2, -23.0],
    ],
  },
  // OG VIP Deck & Counter-Clockwise Loop
  {
    y: WORLD_CONFIG.floor2Y,
    speed: 1.65,
    points: [
      [-6.8, -23.2],
      [-6.8, -48.0],
      [6.8, -48.0],
      [6.8, -23.2],
    ],
  },
];

export function createNPCManager(scene) {
  const npcGroup = new THREE.Group();
  scene.add(npcGroup);

  // 1. Shopkeepers (7)
  const shopkeepers = new Map();
  for (const spec of SHOPKEEPER_SPECS) {
    const mesh = buildCharacterMesh(spec);
    mesh.position.set(spec.x, spec.y, spec.z);
    mesh.rotation.y = spec.rotY;
    npcGroup.add(mesh);
    shopkeepers.set(spec.shopId, {
      mesh,
      baseY: spec.y,
      baseRotY: spec.rotY,
      cheerTimer: 0,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // 2. Ambient Mall Visitors (14 total across EG & OG)
  const visitors = [];
  for (let i = 0; i < 14; i++) {
    const route = VISITOR_PATHS[i % VISITOR_PATHS.length];
    const startIdx = (i * 2) % route.points.length;
    const [sx, sz] = route.points[startIdx];
    const jitter = ((i % 3) - 1) * 0.55;

    const mesh = buildCharacterMesh({
      shirtColor: OUTFIT_COLORS[i % OUTFIT_COLORS.length],
      pantsColor: i % 2 === 0 ? '#1e293b' : '#334155',
      skinColor: SKIN_TONES[i % SKIN_TONES.length],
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
    const mesh = buildCharacterMesh({
      shirtColor: '#1e3a8a',
      pantsColor: '#0f172a',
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

  function update(dt, { playerPos, timeRemaining, onBubble }) {
    time += dt;
    globalBubbleCooldown = Math.max(0, globalBubbleCooldown - dt);

    // Animate Shopkeepers
    for (const keeper of shopkeepers.values()) {
      keeper.phase += dt * 2.6;
      const { leftArmPivot, rightArmPivot } = keeper.mesh.userData;
      if (keeper.cheerTimer > 0) {
        keeper.cheerTimer = Math.max(0, keeper.cheerTimer - dt);
        const wave = Math.sin(time * 18) * 0.55;
        leftArmPivot.rotation.x = -2.4 + wave;
        rightArmPivot.rotation.x = -2.4 - wave;
        keeper.mesh.position.y = keeper.baseY + Math.abs(Math.sin(time * 12)) * 0.14;
      } else {
        leftArmPivot.rotation.x = Math.sin(keeper.phase) * 0.12;
        rightArmPivot.rotation.x = -0.35 + Math.sin(keeper.phase * 1.4) * 0.22;
        keeper.mesh.position.y = keeper.baseY;
      }
    }

    // Animate Browsing Visitors
    for (const v of visitors) {
      const pos = v.mesh.position;
      const { leftLeg, rightLeg, leftArmPivot, rightArmPivot } = v.mesh.userData;
      v.reactionCooldown = Math.max(0, v.reactionCooldown - dt);

      if (v.pauseTimer > 0) {
        v.pauseTimer -= dt;
        leftLeg.rotation.x *= 0.85;
        rightLeg.rotation.x *= 0.85;
        leftArmPivot.rotation.x *= 0.85;
        rightArmPivot.rotation.x *= 0.85;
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
        if (Math.random() < 0.32) {
          v.pauseTimer = 1.0 + Math.random() * 1.5;
        }
      } else {
        const step = Math.min(dist, v.speed * dt);
        pos.x += (dx / dist) * step;
        pos.z += (dz / dist) * step;
        v.mesh.rotation.y = Math.atan2(dx, dz);

        v.walkPhase += dt * v.speed * 2.5;
        const swing = Math.sin(v.walkPhase) * 0.55;
        leftLeg.rotation.x = swing;
        rightLeg.rotation.x = -swing;
        leftArmPivot.rotation.x = -swing * 0.6;
        rightArmPivot.rotation.x = swing * 0.45;
      }

      // Occasional playful reaction bubble when player sprints close by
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
      const { leftArmPivot, rightArmPivot } = off.mesh.userData;
      rightArmPivot.rotation.x = -1.6 + Math.sin(off.phase) * (urgent ? 0.8 : 0.35);
      leftArmPivot.rotation.x = urgent ? -1.4 - Math.sin(off.phase) * 0.6 : -0.35;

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
    update,
    get totalCount() {
      return shopkeepers.size + visitors.length + officers.length;
    },
  };
}
