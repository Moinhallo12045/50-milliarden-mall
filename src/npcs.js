import * as THREE from 'three';
import {
  UE_MERCH_DROPS,
  animateCharacterWalk,
  buildStylizedCharacter,
  relaxCharacterLimbs,
} from './characterRig.js';
import { createContactShadowTexture } from './graphicsAssets.js';
import { WORLD_CONFIG, getRampY } from './world.js';

const SKIN_TONES = ['#f1c27d', '#e0ac69', '#c68642', '#ffdbac', '#8d5524'];
const HAIR_COLORS = ['#1e293b', '#451a03', '#78350f', '#ca8a04', '#09090b'];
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

const PANIC_LINES = [
  'OH NEIN, POLIZEI! 😱',
  'Alle raus hier!! 🏃',
  'Schnell zum Ausgang! 🚨',
  'Ich hab nichts gesehen! 🙈',
  'Nix wie weg! 💨',
  'Räumung! Raus hier! 🚪',
];

const POLICE_URGENT_LINES = [
  'POLIZEI! STEHEN BLEIBEN! 🚨',
  'HÄNDE HOCH! 🚔',
  'UMSTELLT DIE MALL!',
  'KEINE BEWEGUNG!',
];

const SHOPKEEPER_SPECS = [
  {
    shopId: 'kiosk',
    x: 15.65,
    y: 0,
    z: -8.2,
    rotY: -Math.PI / 2 + 0.14,
    shirtColor: '#0284c7',
    hatColor: '#ffffff',
    skinColor: SKIN_TONES[0],
  },
  {
    shopId: 'sneaker',
    x: -15.85,
    y: 0,
    z: -20.2,
    rotY: Math.PI / 2 - 0.18,
    shirtColor: '#ea580c',
    hatColor: '#0f172a',
    skinColor: SKIN_TONES[2],
  },
  {
    shopId: 'electronics',
    x: 16.05,
    y: 0,
    z: -30.0,
    rotY: -Math.PI / 2,
    shirtColor: '#2563eb',
    hatColor: '#1e293b',
    skinColor: SKIN_TONES[3],
  },
  {
    shopId: 'gucci',
    x: -16.2,
    y: 0,
    z: -41.6,
    rotY: Math.PI / 2 - 0.12,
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
    x: -15.25,
    y: WORLD_CONFIG.floor2Y,
    z: -35.45,
    rotY: Math.PI / 2 + 0.18,
    shirtColor: '#0d9488',
    pantsColor: '#fde68a',
    hatColor: '#fef08a',
    skinColor: SKIN_TONES[4],
  },
  {
    shopId: 'space',
    x: 2.95,
    y: WORLD_CONFIG.floor2Y,
    z: -54.75,
    rotY: -0.25,
    shirtColor: '#f8fafc',
    pantsColor: '#e2e8f0',
    shoeColor: '#94a3b8',
    isAstronaut: true,
  },
];

// =========================================================================
// KOLLISIONSFREIES WEGPUNKT-NETZ MIT RUNDEN KURVEN & EIN-/AUSGANG
// (KEIN Segment schneidet Rolltreppen ±2.6..±5.6/z:-1.6..-22.4, Aufzug,
//  Brunnen, Terminal oder Transporter!)
// =========================================================================
const EG_GRAPH = {
  nodes: {
    // Draußen: Gehweg & Vorplatz
    out_east: { x: 18.8, z: 16.0, isExit: true },
    out_door: { x: 10.0, z: 15.2 },
    out_west: { x: 2.2, z: 16.2 },
    out_far_west: { x: -15.0, z: 16.4, isExit: true },

    // Geöffnete Glas-Schiebetüren rechts in der Fassade (x = 8.4..11.6, z = 11.2)
    door: { x: 10.0, z: 11.2, strictLane: true },
    foyer_east: { x: 9.8, z: 7.4 },
    foyer_mid: { x: 9.6, z: 1.2 },
    foyer_center: { x: 1.8, z: 0.4 },
    west_front: { x: -8.8, z: -0.3 },

    // Ost-Promenade & Läden (X ≈ 9.0, sicher rechts der Rolltreppe X <= 5.6)
    east_kiosk: { x: 9.6, z: -8.0, shopStop: true, bagColor: '#0284c7', faceX: 13.0, faceZ: -8.0 },
    east_mid: { x: 8.8, z: -19.5 },
    east_elec: { x: 9.6, z: -30.0, shopStop: true, bagColor: '#2563eb', faceX: 13.0, faceZ: -30.0 },
    east_north: { x: 8.8, z: -44.2 },

    // Nord-Promenade hinter dem Brunnen
    north_center: { x: 0.0, z: -45.5 },

    // West-Promenade & Läden (X ≈ -9.0, sicher links der Rolltreppe X >= -5.6)
    west_north: { x: -8.8, z: -44.2 },
    west_gucci: { x: -9.6, z: -41.5, shopStop: true, bagColor: '#d4a843', faceX: -13.0, faceZ: -41.5 },
    west_mid: { x: -8.8, z: -28.0 },
    west_sneaker: { x: -9.6, z: -18.0, shopStop: true, bagColor: '#ea580c', faceX: -13.0, faceZ: -18.0 },
    west_south: { x: -8.8, z: -3.5 },

    // Brunnen-Platz im Zentrum (weit weg von Brunnen ±2.3 / z:-32.2..-36.8 & Rolltreppen)
    fountain_se: { x: 4.6, z: -26.8, browseStop: true, faceX: 0, faceZ: -34.5 },
    fountain_ne: { x: 4.6, z: -40.6, browseStop: true, faceX: 0, faceZ: -34.5 },
    fountain_nw: { x: -4.6, z: -40.6, browseStop: true, faceX: 0, faceZ: -34.5 },
    fountain_sw: { x: -4.6, z: -26.8, browseStop: true, faceX: 0, faceZ: -34.5 },
  },
  edges: [
    ['out_east', 'out_door'],
    ['out_door', 'out_west'],
    ['out_west', 'out_far_west'],
    ['out_door', 'door'],
    ['door', 'foyer_east'],
    ['foyer_east', 'foyer_mid'],
    ['foyer_mid', 'foyer_center'],
    ['foyer_center', 'west_front'],
    ['west_front', 'west_south'],
    ['west_south', 'west_sneaker'],
    ['west_sneaker', 'west_mid'],
    ['west_mid', 'west_gucci'],
    ['west_gucci', 'west_north'],
    ['west_north', 'north_center'],
    ['north_center', 'east_north'],
    ['east_north', 'east_elec'],
    ['east_elec', 'east_mid'],
    ['east_mid', 'east_kiosk'],
    ['east_kiosk', 'foyer_mid'],
    // Querverbindungen über den zentralen Brunnenplatz für echte Routen-Vielfalt!
    ['east_mid', 'fountain_se'],
    ['east_elec', 'fountain_se'],
    ['east_elec', 'fountain_ne'],
    ['east_north', 'fountain_ne'],
    ['north_center', 'fountain_ne'],
    ['north_center', 'fountain_nw'],
    ['west_gucci', 'fountain_nw'],
    ['west_mid', 'fountain_sw'],
    ['west_sneaker', 'fountain_sw'],
    ['fountain_se', 'fountain_ne'],
    ['fountain_ne', 'fountain_nw'],
    ['fountain_nw', 'fountain_sw'],
    ['fountain_sw', 'fountain_se'],
  ],
  exits: ['out_east', 'out_far_west'],
  destinations: ['east_kiosk', 'west_sneaker', 'east_elec', 'west_gucci', 'fountain_se', 'fountain_nw'],
};

const OG_GRAPH = {
  nodes: {
    og_se: { x: 9.2, z: -24.2 },
    og_supercar: { x: 9.6, z: -32.0, shopStop: true, bagColor: '#dc2626', faceX: 13.0, faceZ: -32.0 },
    og_ne: { x: 9.2, z: -45.1 },
    og_ne_turn: { x: 5.8, z: -48.0 },
    og_space: { x: 0.0, z: -48.0, shopStop: true, bagColor: '#a855f7', faceX: 0.0, faceZ: -52.5 },
    og_nw_turn: { x: -5.8, z: -48.0 },
    og_nw: { x: -9.2, z: -45.1 },
    og_island: { x: -9.6, z: -38.0, shopStop: true, bagColor: '#14b8a6', faceX: -13.0, faceZ: -38.0 },
    og_sw: { x: -9.2, z: -24.2 },
    og_bridge: { x: 0.0, z: -23.6, browseStop: true, faceX: 0.0, faceZ: -34.5 },
  },
  edges: [
    ['og_se', 'og_supercar'],
    ['og_supercar', 'og_ne'],
    ['og_ne', 'og_ne_turn'],
    ['og_ne_turn', 'og_space'],
    ['og_space', 'og_nw_turn'],
    ['og_nw_turn', 'og_nw'],
    ['og_nw', 'og_island'],
    ['og_island', 'og_sw'],
    ['og_sw', 'og_bridge'],
    ['og_bridge', 'og_se'],
  ],
  destinations: ['og_supercar', 'og_island', 'og_space', 'og_bridge'],
};

function buildAdjacency(graph) {
  const adj = {};
  for (const id of Object.keys(graph.nodes)) {
    adj[id] = [];
  }
  for (const [a, b] of graph.edges) {
    const na = graph.nodes[a];
    const nb = graph.nodes[b];
    const dist = Math.hypot(nb.x - na.x, nb.z - na.z);
    adj[a].push({ to: b, dist });
    adj[b].push({ to: a, dist });
  }
  return adj;
}

const EG_ADJ = buildAdjacency(EG_GRAPH);
const OG_ADJ = buildAdjacency(OG_GRAPH);

/**
 * Findet einen kollisionsfreien Pfad im Graphen mit leicht randomisierten Kantengewichten,
 * damit Besucher zwischen denselben Zielen nicht immer exakt dieselbe Route laufen!
 */
function findVariedPath(graph, adj, startId, goalId) {
  if (startId === goalId) return [startId];
  const dist = { [startId]: 0 };
  const prev = {};
  const visited = new Set();
  const queue = [{ id: startId, cost: 0 }];

  while (queue.length > 0) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (visited.has(cur.id)) continue;
    visited.add(cur.id);
    if (cur.id === goalId) break;

    for (const edge of adj[cur.id]) {
      if (visited.has(edge.to)) continue;
      // Zufällige Variation (0.72×..1.45×) erzeugt natürliche Abwechslung zwischen Ost-, West- & Brunnen-Routen!
      const jitterCost = edge.dist * (0.72 + Math.random() * 0.73);
      const nextCost = cur.cost + jitterCost;
      if (dist[edge.to] === undefined || nextCost < dist[edge.to]) {
        dist[edge.to] = nextCost;
        prev[edge.to] = cur.id;
        queue.push({ id: edge.to, cost: nextCost });
      }
    }
  }

  if (prev[goalId] === undefined) return [startId];
  const path = [];
  let cur = goalId;
  while (cur !== undefined) {
    path.push(cur);
    cur = prev[cur];
  }
  path.reverse();
  return path;
}

/**
 * Rundet jede Kurve entlang der Wegpunkte mit weichen quadratischen Bézier-Bögen ab,
 * sodass NPCs geschmeidig um Ecken biegen statt ruckartig im 90°-Winkel umzuklappen!
 */
function buildRoundedWaypoints(nodeIds, graph, laneOffset, cornerRadius = 1.65, stepsPerCorner = 6) {
  const raw = nodeIds.map((id) => {
    const n = graph.nodes[id];
    const off = n.strictLane ? laneOffset * 0.35 : laneOffset;
    return {
      id,
      x: n.x + off,
      z: n.z + off * 0.45,
      node: n,
    };
  });

  if (raw.length <= 2) {
    return raw.map((pt, idx) => ({
      x: pt.x,
      z: pt.z,
      stopMeta: idx === raw.length - 1 ? pt.node : null,
    }));
  }

  const out = [{ x: raw[0].x, z: raw[0].z, stopMeta: null }];

  for (let i = 1; i < raw.length - 1; i++) {
    const pPrev = raw[i - 1];
    const pCurr = raw[i];
    const pNext = raw[i + 1];

    const vInX = pCurr.x - pPrev.x;
    const vInZ = pCurr.z - pPrev.z;
    const lenIn = Math.hypot(vInX, vInZ);
    const vOutX = pNext.x - pCurr.x;
    const vOutZ = pNext.z - pCurr.z;
    const lenOut = Math.hypot(vOutX, vOutZ);

    if (lenIn < 0.25 || lenOut < 0.25) {
      out.push({ x: pCurr.x, z: pCurr.z, stopMeta: pCurr.node.shopStop || pCurr.node.browseStop ? pCurr.node : null });
      continue;
    }

    const uxIn = vInX / lenIn;
    const uzIn = vInZ / lenIn;
    const uxOut = vOutX / lenOut;
    const uzOut = vOutZ / lenOut;
    const dot = uxIn * uxOut + uzIn * uzOut;

    // Falls der Besucher hier kurz anhält (Laden/Brunnen) oder geradeaus weitergeht: Punkt direkt ansteuern
    const isStop = Boolean(pCurr.node.shopStop || pCurr.node.browseStop);
    if (dot > 0.96 || isStop) {
      out.push({ x: pCurr.x, z: pCurr.z, stopMeta: isStop ? pCurr.node : null });
      continue;
    }

    // Weiche runde Ecke per quadratischer Bézier-Kurve (A -> Kontrollpunkt pCurr -> B)
    const d = Math.min(cornerRadius, lenIn * 0.4, lenOut * 0.4);
    const ax = pCurr.x - uxIn * d;
    const az = pCurr.z - uzIn * d;
    const bx = pCurr.x + uxOut * d;
    const bz = pCurr.z + uzOut * d;

    for (let s = 0; s <= stepsPerCorner; s++) {
      const t = s / stepsPerCorner;
      const omt = 1 - t;
      const qx = omt * omt * ax + 2 * omt * t * pCurr.x + t * t * bx;
      const qz = omt * omt * az + 2 * omt * t * pCurr.z + t * t * bz;
      out.push({ x: qx, z: qz, stopMeta: null });
    }
  }

  const last = raw[raw.length - 1];
  out.push({
    x: last.x,
    z: last.z,
    stopMeta: last.node.shopStop || last.node.browseStop ? last.node : null,
  });
  return out;
}

function lerpAngle(current, target, maxStep) {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  if (Math.abs(diff) <= maxStep) return target;
  return current + Math.sign(diff) * maxStep;
}

export function createNPCManager(scene) {
  const npcGroup = new THREE.Group();
  scene.add(npcGroup);

  const shadowGeo = new THREE.PlaneGeometry(0.92, 0.92);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: createContactShadowTexture(),
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const npcShadowsInst = new THREE.InstancedMesh(shadowGeo, shadowMat, 35);
  npcShadowsInst.userData.noAO = true;
  npcShadowsInst.frustumCulled = false;
  npcShadowsInst.count = 0;
  npcGroup.add(npcShadowsInst);
  const shadowMatrix = new THREE.Matrix4();

  // 1. Shopkeepers (7) – jeweils mit eigener Laden-Uniform & passenden Accessoires
  const shopkeepers = new Map();
  const cappedRoles = new Set(['kiosk', 'sneaker']);
  for (const spec of SHOPKEEPER_SPECS) {
    const mesh = buildStylizedCharacter({
      ...spec,
      uniformRole: spec.shopId,
      merchDrop: null,
      wearUECap: cappedRoles.has(spec.shopId),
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

  // 2. Ambient Mall Visitors (16: 12 EG mit Ein-/Ausgang & dynamischen Tüten + 4 OG)
  //    Alle tragen schwarze ue-Caps & bunte ue-clothing-Kollektion!
  const visitors = [];

  function pickRandomDistinct(list, count, avoidId = null) {
    const pool = list.filter((x) => x !== avoidId);
    const chosen = [];
    while (chosen.length < count && pool.length > 0) {
      const idx = Math.floor(Math.random() * pool.length);
      chosen.push(pool.splice(idx, 1)[0]);
    }
    return chosen;
  }

  function planVisitorTrip(v, isInitial = false) {
    if (v.isUpper) {
      const startNode = v.lastNodeId || OG_GRAPH.destinations[Math.floor(Math.random() * OG_GRAPH.destinations.length)];
      const stops = pickRandomDistinct(OG_GRAPH.destinations, 2, startNode);
      let fullNodeIds = [startNode];
      let cur = startNode;
      for (const target of stops) {
        const seg = findVariedPath(OG_GRAPH, OG_ADJ, cur, target);
        fullNodeIds = fullNodeIds.concat(seg.slice(1));
        cur = target;
      }
      v.lastNodeId = cur;
      v.waypoints = buildRoundedWaypoints(fullNodeIds, OG_GRAPH, v.laneOffset, 1.8, 6);
      // OG-Besucher starten ~50 % mit Tüte und bekommen beim nächsten Shop garantiert eine Tüte!
      if (isInitial) {
        const hasInitialBag = Math.random() < 0.55;
        v.hasBag = hasInitialBag;
        v.mesh.userData.setBag(hasInitialBag, BAG_COLORS[Math.floor(Math.random() * BAG_COLORS.length)]);
      }
    } else {
      // EG-Besucher: Kommen von draußen durch die Eingangstüren, besuchen 2–3 zufällige Läden/Brunnen & gehen wieder raus!
      const entryExit = EG_GRAPH.exits[Math.floor(Math.random() * EG_GRAPH.exits.length)];
      const leaveExit =
        Math.random() < 0.65
          ? EG_GRAPH.exits.find((e) => e !== entryExit) || entryExit
          : entryExit;
      const stopCount = 2 + (Math.random() < 0.45 ? 1 : 0);
      const stops = pickRandomDistinct(EG_GRAPH.destinations, stopCount);
      // Mindestens 1 echter Laden-Stop, damit Besucher ohne Tüte eine Einkaufstüte bekommen!
      const shopNodes = ['east_kiosk', 'west_sneaker', 'east_elec', 'west_gucci'];
      if (!stops.some((s) => shopNodes.includes(s))) {
        stops[0] = shopNodes[Math.floor(Math.random() * shopNodes.length)];
      }

      let fullNodeIds = [entryExit];
      let cur = entryExit;
      for (const target of stops) {
        const seg = findVariedPath(EG_GRAPH, EG_ADJ, cur, target);
        fullNodeIds = fullNodeIds.concat(seg.slice(1));
        cur = target;
      }
      const exitSeg = findVariedPath(EG_GRAPH, EG_ADJ, cur, leaveExit);
      fullNodeIds = fullNodeIds.concat(exitSeg.slice(1));

      v.lastNodeId = leaveExit;
      v.waypoints = buildRoundedWaypoints(fullNodeIds, EG_GRAPH, v.laneOffset, 1.75, 6);

      // ~45 % kommen BEREITS mit Einkaufstüte rein (und gehen mit Tüte wieder raus),
      // ~55 % kommen ohne Tüte rein, shoppen an einem Laden und gehen MIT Tüte wieder raus!
      const arrivesWithBag = Math.random() < 0.45;
      v.hasBag = arrivesWithBag;
      const startBagColor = BAG_COLORS[Math.floor(Math.random() * BAG_COLORS.length)];
      v.mesh.userData.setBag(arrivesWithBag, startBagColor);
    }

    if (isInitial && v.waypoints.length > 2) {
      // Direkt zum Start lebendig über die gesamte Mall & den Eingang verteilen!
      const startWp = Math.floor(Math.random() * (v.waypoints.length - 1));
      const p0 = v.waypoints[startWp];
      const p1 = v.waypoints[startWp + 1];
      v.mesh.position.set(p0.x, v.floorY, p0.z);
      v.mesh.rotation.y = Math.atan2(p1.x - p0.x, p1.z - p0.z);
      v.wpIndex = startWp + 1;
      // Falls bereits hinter einem Laden-Stopp gestartet: trägt schon seine Einkaufstüte!
      if (!v.hasBag && startWp > v.waypoints.length * 0.42) {
        v.hasBag = true;
        v.mesh.userData.setBag(true, BAG_COLORS[Math.floor(Math.random() * BAG_COLORS.length)]);
      }
    } else {
      const p0 = v.waypoints[0];
      const p1 = v.waypoints[1] || p0;
      v.mesh.position.set(p0.x, v.floorY, p0.z);
      v.mesh.rotation.y = Math.atan2(p1.x - p0.x, p1.z - p0.z);
      v.wpIndex = 1;
    }
  }

  for (let i = 0; i < 16; i++) {
    const isUpper = i >= 12;
    const drop = UE_MERCH_DROPS[i % UE_MERCH_DROPS.length];
    const laneOffset = ((i % 5) - 2) * 0.28;

    const mesh = buildStylizedCharacter({
      merchDrop: drop,
      skinColor: SKIN_TONES[i % SKIN_TONES.length],
      hairColor: HAIR_COLORS[i % HAIR_COLORS.length],
      wearUECap: true,
      hasBag: false,
      allowDynamicBag: true,
      bagColor: BAG_COLORS[i % BAG_COLORS.length],
    });
    npcGroup.add(mesh);

    const visitor = {
      mesh,
      isUpper,
      floorY: isUpper ? WORLD_CONFIG.floor2Y : 0,
      laneOffset,
      waypoints: [],
      wpIndex: 1,
      lastNodeId: null,
      hasBag: false,
      speed: (isUpper ? 1.65 : 1.78) * (0.86 + (i % 5) * 0.07),
      pauseTimer: 0,
      pauseLookYaw: null,
      walkPhase: i * 1.15,
      reactionCooldown: 3 + (i % 5) * 2.5,
      evacuating: false,
      evacuated: false,
      evacStage: null,
    };
    planVisitorTrip(visitor, true);
    visitors.push(visitor);
  }

  // 3. Polizisten (8) — starten an den 2 Streifenwagen vor dem Eingang und schwärmen ab Timer = 0
  //    (aktive Verfolgungsjagd) in Wellen in die Mall aus!
  const officers = [];
  const officerSpecs = [
    {
      // Welle 1 – Wagen 1 (Ost, Mall-seitige Tür)
      waveDelay: 0,
      laneOffset: -0.75,
      speedFactor: 1.0,
      waypoints: [
        { x: 7.3, z: 16.3 },
        { x: 9.0, z: 14.0 },
        { x: 9.4, z: 10.6 },
        { x: 9.2, z: 8.6 },
      ],
    },
    {
      // Welle 1 – Wagen 2 (West, Mall-seitige Tür) -> durch die zersprungene Glasfront
      waveDelay: 0,
      laneOffset: 0.75,
      speedFactor: 1.03,
      waypoints: [
        { x: -5.0, z: 17.8 },
        { x: -2.6, z: 14.2 },
        { x: -2.5, z: 10.6 },
        { x: -2.0, z: 8.6 },
      ],
    },
    {
      // Welle 1 – Wagen 2 (West, Straßen-seitige Tür)
      waveDelay: 0,
      laneOffset: 0.0,
      speedFactor: 0.96,
      waypoints: [
        { x: -2.6, z: 20.2 },
        { x: 0.8, z: 17.4 },
        { x: 6.2, z: 14.2 },
        { x: 9.5, z: 10.6 },
        { x: 8.8, z: 8.6 },
      ],
    },
    {
      // Verstärkung 1 (+6 s) – Wagen 1 (Ost, Straßen-seitige Tür)
      waveDelay: 6,
      laneOffset: -1.1,
      speedFactor: 1.02,
      waypoints: [
        { x: 5.1, z: 18.9 },
        { x: 8.6, z: 19.6 },
        { x: 10.2, z: 14.6 },
        { x: 9.6, z: 10.6 },
        { x: 9.2, z: 8.6 },
      ],
    },
    {
      // Verstärkung 2 (+12 s) – West-Eingang
      waveDelay: 12,
      laneOffset: 1.15,
      speedFactor: 1.06,
      waypoints: [
        { x: -4.2, z: 18.2 },
        { x: -2.5, z: 14.0 },
        { x: -2.4, z: 10.6 },
        { x: -1.8, z: 8.6 },
      ],
    },
    {
      // Verstärkung 3 (+18 s) – Ost-Schiebetür
      waveDelay: 18,
      laneOffset: -0.4,
      speedFactor: 1.08,
      waypoints: [
        { x: 6.8, z: 16.8 },
        { x: 9.1, z: 13.8 },
        { x: 9.4, z: 10.6 },
        { x: 9.0, z: 8.6 },
      ],
    },
    {
      // Verstärkung 4 (+24 s) – West-Durchbruch
      waveDelay: 24,
      laneOffset: 0.45,
      speedFactor: 1.12,
      waypoints: [
        { x: -3.2, z: 19.4 },
        { x: -2.4, z: 13.6 },
        { x: -2.4, z: 10.6 },
        { x: -1.5, z: 8.6 },
      ],
    },
    {
      // Verstärkung 5 (+30 s) – Ost-Schiebetür (Spezialeinheit)
      waveDelay: 30,
      laneOffset: 0.9,
      speedFactor: 1.16,
      waypoints: [
        { x: 6.0, z: 18.0 },
        { x: 9.4, z: 14.2 },
        { x: 9.4, z: 10.6 },
        { x: 9.2, z: 8.6 },
      ],
    },
  ];
  for (let i = 0; i < officerSpecs.length; i++) {
    const sp = officerSpecs[i];
    const startPt = sp.waypoints[0];
    const mesh = buildStylizedCharacter({
      shirtColor: '#1e3a8a',
      pantsColor: '#0f172a',
      shoeColor: '#09090b',
      skinColor: SKIN_TONES[(i + 1) % SKIN_TONES.length],
      isPolice: true,
    });
    mesh.position.set(startPt.x, 0, startPt.z);
    mesh.rotation.y = Math.PI;
    mesh.visible = false;
    npcGroup.add(mesh);
    officers.push({
      mesh,
      waveDelay: sp.waveDelay,
      laneOffset: sp.laneOffset,
      speedFactor: sp.speedFactor,
      speed: 7.4 * sp.speedFactor,
      waypoints: sp.waypoints,
      wpIndex: 1,
      walkPhase: i * 1.4,
      stancePhase: i * 1.7,
      shoutCooldown: 1.5 + i * 1.1,
      deployed: false,
      bustStartX: 0,
      bustStartZ: 0,
      bustEndX: 0,
      bustEndZ: 0,
      bustY: 0,
      bustOnRamp: false,
      bustActive: false,
    });
  }
  let announcedWaveCount = 0;

  function poseOfficerHaltStance(mesh, phase) {
    const { leftLeg, rightLeg, leftArm, rightArm, bodyGroup } = mesh.userData;
    const breathe = Math.sin(phase * 3.2) * 0.04;
    if (bodyGroup) bodyGroup.position.y = breathe * 0.25;
    leftLeg.hipPivot.rotation.x = -0.18;
    leftLeg.kneePivot.rotation.x = 0.2;
    rightLeg.hipPivot.rotation.x = 0.22;
    rightLeg.kneePivot.rotation.x = 0.12;
    // Rechter Arm gestreckt nach vorn/oben („HALT! HÄNDE HOCH!“), linker Arm am Funkgerät/Gürtel
    rightArm.shoulderPivot.rotation.x = -1.78 + Math.sin(phase * 5.5) * 0.14;
    rightArm.elbowPivot.rotation.x = -0.22;
    leftArm.shoulderPivot.rotation.x = -0.68 + breathe;
    leftArm.elbowPivot.rotation.x = -1.15;
  }

  function resetPolice() {
    announcedWaveCount = 0;
    for (let i = 0; i < officers.length; i++) {
      const off = officers[i];
      const startPt = off.waypoints[0];
      off.mesh.visible = false;
      off.mesh.position.set(startPt.x, 0, startPt.z);
      off.mesh.rotation.y = Math.PI;
      off.wpIndex = 1;
      off.walkPhase = i * 1.4;
      off.shoutCooldown = 1.5 + i * 1.1;
      off.deployed = false;
      off.bustActive = false;
      relaxCharacterLimbs(off.mesh, false);
    }
    // Besucher nach Ende einer Verfolgungsjagd wieder normal in die Mall zurücksetzen
    for (let i = 0; i < visitors.length; i++) {
      const v = visitors[i];
      if (v.evacuating || v.evacuated || !v.mesh.visible) {
        v.evacuating = false;
        v.evacuated = false;
        v.evacStage = null;
        v.pauseTimer = 0;
        v.mesh.visible = true;
        planVisitorTrip(v, true);
      }
    }
  }

  /**
   * Positioniert die Zugriffs-Sequenz (~1,05 s).
   * Wenn `caughtOfficer` aus der aktiven Verfolgungsjagd übergeben wird, bleibt er exakt an seiner
   * Position stehen (kein Teleport!) und die Kamera zoomt direkt auf ihn zu.
   */
  function beginPoliceBust(playerPos, playerYaw, onBubble, caughtOfficer = null) {
    if (caughtOfficer && caughtOfficer.mesh) {
      const cp = caughtOfficer.mesh.position;
      for (const off of officers) {
        off.bustActive = off.deployed && off.mesh.visible;
        off.bustStartX = off.mesh.position.x;
        off.bustStartZ = off.mesh.position.z;
        off.bustEndX = off.mesh.position.x;
        off.bustEndZ = off.mesh.position.z;
        off.bustY = off.mesh.position.y;
        off.bustOnRamp =
          off.mesh.position.y > 0.25 && off.mesh.position.y < WORLD_CONFIG.floor2Y - 0.25;
      }
      caughtOfficer.mesh.rotation.y = Math.atan2(playerPos.x - cp.x, playerPos.z - cp.z);
      poseOfficerHaltStance(caughtOfficer.mesh, 0);
      const leadTarget = new THREE.Vector3(cp.x, cp.y + 1.55, cp.z);
      if (onBubble) {
        scratchBubblePos.set(leadTarget.x, leadTarget.y + 0.8, leadTarget.z);
        onBubble(scratchBubblePos, 'ERWISCHT! HÄNDE HOCH! 🚨', '#ef4444', true);
      }
      return leadTarget;
    }
    const { bounds, atriumVoid, secretPassage, thomasBreakRoom } = WORLD_CONFIG;
    const onRamp = playerPos.y > 0.3 && playerPos.y < WORLD_CONFIG.floor2Y - 0.3;
    const isUpper = !onRamp && playerPos.y >= WORLD_CONFIG.floor2Y - 0.3;
    const inSecretRoom = !onRamp && !isUpper && playerPos.x < bounds.minX - 0.15;
    const inBreakRoom = !onRamp && !isUpper && playerPos.x > bounds.maxX + 0.15;
    const floorY = isUpper ? WORLD_CONFIG.floor2Y : 0;

    let minX = bounds.minX + 0.8;
    let maxX = bounds.maxX - 0.8;
    let minZ = bounds.minZ + 0.8;
    let maxZ = isUpper ? WORLD_CONFIG.rampEndZ - 0.85 : bounds.maxZ - 0.8;

    if (inSecretRoom && secretPassage) {
      minX = secretPassage.chamberMinX + 0.6;
      maxX = -13.6;
      minZ = (secretPassage.roomMinZ ?? secretPassage.minZ) + 0.4;
      maxZ = (secretPassage.roomMaxZ ?? secretPassage.maxZ) - 0.4;
    } else if (inBreakRoom && thomasBreakRoom) {
      minX = 13.6;
      maxX = thomasBreakRoom.roomMaxX - 0.6;
      minZ = thomasBreakRoom.roomMinZ + 0.4;
      maxZ = thomasBreakRoom.roomMaxZ - 0.4;
    }

    const clampBustPoint = (px, pz) => {
      let cx = THREE.MathUtils.clamp(px, minX, maxX);
      let cz = THREE.MathUtils.clamp(pz, minZ, maxZ);
      if (isUpper && atriumVoid) {
        const pad = 0.65;
        if (
          cx > atriumVoid.minX - pad &&
          cx < atriumVoid.maxX + pad &&
          cz > atriumVoid.minZ - pad &&
          cz < atriumVoid.maxZ + pad
        ) {
          const dLeft = Math.abs(cx - (atriumVoid.minX - pad));
          const dRight = Math.abs(atriumVoid.maxX + pad - cx);
          const dBack = Math.abs(cz - (atriumVoid.minZ - pad));
          const dFront = Math.abs(atriumVoid.maxZ + pad - cz);
          const m = Math.min(dLeft, dRight, dBack, dFront);
          if (m === dLeft) cx = atriumVoid.minX - pad;
          else if (m === dRight) cx = atriumVoid.maxX + pad;
          else if (m === dBack) cz = atriumVoid.minZ - pad;
          else cz = atriumVoid.maxZ + pad;
        }
      }
      return { x: cx, z: cz };
    };

    // Bevorzugt in Richtung Blickrichtung (oder Richtung Tür/Hallenmitte, falls nahe einer Wand)
    let dirX = -Math.sin(playerYaw);
    let dirZ = -Math.cos(playerYaw);
    if (onRamp) {
      // Auf Rolltreppen kommen die Polizisten über die Rampen-Achse entgegen
      dirX = 0;
      dirZ = playerPos.z > -12 ? -1 : 1;
    } else if (inSecretRoom) {
      dirX = 1;
      dirZ = 0;
    } else if (inBreakRoom) {
      dirX = -1;
      dirZ = 0;
    } else {
      const probeX = playerPos.x + dirX * 4.4;
      const probeZ = playerPos.z + dirZ * 4.4;
      if (probeX < minX || probeX > maxX || probeZ < minZ || probeZ > maxZ) {
        const targetCx = isUpper ? (playerPos.x < 0 ? -8.5 : 8.5) : 0;
        const targetCz = isUpper ? -34 : -22;
        const toCenterX = targetCx - playerPos.x;
        const toCenterZ = targetCz - playerPos.z;
        const len = Math.hypot(toCenterX, toCenterZ) || 1;
        dirX = toCenterX / len;
        dirZ = toCenterZ / len;
      }
    }
    const sideX = -dirZ;
    const sideZ = dirX;

    const leadTarget = new THREE.Vector3();
    for (let i = 0; i < officers.length; i++) {
      const off = officers[i];
      if (i < 2) {
        const lateral = onRamp ? (i === 0 ? -0.45 : 0.45) : i === 0 ? -0.65 : 0.95;
        const startDist = inSecretRoom || inBreakRoom ? (i === 0 ? 3.2 : 3.7) : i === 0 ? 4.8 : 5.5;
        const endDist = inSecretRoom || inBreakRoom ? (i === 0 ? 1.55 : 1.95) : i === 0 ? 2.15 : 2.65;

        const rawStartX = onRamp
          ? THREE.MathUtils.clamp(
              playerPos.x + lateral,
              playerPos.x < 0 ? WORLD_CONFIG.leftRampX.min + 0.65 : WORLD_CONFIG.rightRampX.min + 0.65,
              playerPos.x < 0 ? WORLD_CONFIG.leftRampX.max - 0.65 : WORLD_CONFIG.rightRampX.max - 0.65,
            )
          : playerPos.x + dirX * startDist + sideX * lateral;
        const rawStartZ = onRamp
          ? THREE.MathUtils.clamp(playerPos.z + dirZ * startDist, WORLD_CONFIG.rampEndZ, WORLD_CONFIG.rampStartZ)
          : playerPos.z + dirZ * startDist + sideZ * lateral;
        const rawEndX = onRamp
          ? rawStartX
          : playerPos.x + dirX * endDist + sideX * lateral * 0.85;
        const rawEndZ = onRamp
          ? THREE.MathUtils.clamp(playerPos.z + dirZ * endDist, WORLD_CONFIG.rampEndZ, WORLD_CONFIG.rampStartZ)
          : playerPos.z + dirZ * endDist + sideZ * lateral * 0.85;

        const clampedStart = onRamp ? { x: rawStartX, z: rawStartZ } : clampBustPoint(rawStartX, rawStartZ);
        const clampedEnd = onRamp ? { x: rawEndX, z: rawEndZ } : clampBustPoint(rawEndX, rawEndZ);

        off.bustStartX = clampedStart.x;
        off.bustStartZ = clampedStart.z;
        off.bustEndX = clampedEnd.x;
        off.bustEndZ = clampedEnd.z;
        off.bustOnRamp = onRamp;
        off.bustY = onRamp ? getRampY(off.bustStartZ) : floorY;
        off.bustActive = true;
        off.mesh.visible = true;
        off.mesh.position.set(off.bustStartX, off.bustY, off.bustStartZ);
        off.mesh.rotation.y = Math.atan2(playerPos.x - off.bustStartX, playerPos.z - off.bustStartZ);
        if (i === 0) {
          const endY = onRamp ? getRampY(off.bustEndZ) : floorY;
          leadTarget.set(off.bustEndX, endY + 1.55, off.bustEndZ);
        }
      } else {
        off.bustActive = false;
      }
    }

    if (onBubble) {
      scratchBubblePos.set(leadTarget.x, leadTarget.y + 0.85, leadTarget.z);
      onBubble(scratchBubblePos, 'POLIZEI! HÄNDE HOCH! 🚨', '#ef4444', true);
    }
    return leadTarget;
  }

  function updatePoliceBust(dt, elapsed, playerPos) {
    const sprintT = THREE.MathUtils.clamp(elapsed / 0.88, 0, 1);
    const eased = 1 - Math.pow(1 - sprintT, 2.4);
    for (let i = 0; i < officers.length; i++) {
      const off = officers[i];
      if (!off?.bustActive) continue;
      const nx = THREE.MathUtils.lerp(off.bustStartX, off.bustEndX, eased);
      const nz = THREE.MathUtils.lerp(off.bustStartZ, off.bustEndZ, eased);
      const distMove = Math.hypot(off.bustEndX - off.bustStartX, off.bustEndZ - off.bustStartZ);
      const ny = off.bustOnRamp ? getRampY(nz) : off.bustY;
      off.bustY = ny;
      off.mesh.position.set(nx, ny, nz);
      const faceYaw = Math.atan2(playerPos.x - nx, playerPos.z - nz);
      off.mesh.rotation.y = lerpAngle(off.mesh.rotation.y, faceYaw, dt * 12);

      if (distMove > 0.15 && sprintT < 0.94) {
        off.walkPhase += dt * 19.5;
        animateCharacterWalk(off.mesh, off.walkPhase, false, 1.38);
      } else {
        off.stancePhase += dt;
        poseOfficerHaltStance(off.mesh, off.stancePhase);
      }
    }
    syncContactShadows();
  }

  function syncContactShadows() {
    let idx = 0;
    for (const keeper of shopkeepers.values()) {
      if (keeper.mesh.visible && idx < 35) {
        shadowMatrix.makeTranslation(keeper.mesh.position.x, keeper.baseY + 0.024, keeper.mesh.position.z);
        npcShadowsInst.setMatrixAt(idx++, shadowMatrix);
      }
    }
    for (let i = 0; i < visitors.length; i++) {
      const v = visitors[i];
      if (v.mesh.visible && idx < 35) {
        shadowMatrix.makeTranslation(v.mesh.position.x, v.floorY + 0.024, v.mesh.position.z);
        npcShadowsInst.setMatrixAt(idx++, shadowMatrix);
      }
    }
    for (let i = 0; i < officers.length; i++) {
      const off = officers[i];
      if (off.mesh.visible && idx < 35) {
        shadowMatrix.makeTranslation(off.mesh.position.x, off.mesh.position.y + 0.024, off.mesh.position.z);
        npcShadowsInst.setMatrixAt(idx++, shadowMatrix);
      }
    }
    npcShadowsInst.count = idx;
    npcShadowsInst.instanceMatrix.needsUpdate = true;
  }

  let time = 0;
  let globalBubbleCooldown = 0;
  const scratchBubblePos = new THREE.Vector3();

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

  function computeOfficerChaseTarget(pos, playerPos, laneOffset, escalatorsRepaired) {
    const f2Y = WORLD_CONFIG.floor2Y;
    const { atriumVoid, secretPassage, thomasBreakRoom, rampStartZ, rampEndZ } = WORLD_CONFIG;
    const offOnRamp = pos.y > 0.25 && pos.y < f2Y - 0.25;
    const offUpper = !offOnRamp && pos.y >= f2Y - 0.25;
    const offInSecret = !offOnRamp && !offUpper && pos.x < -13.05;
    const offInBreak = !offOnRamp && !offUpper && pos.x > 13.05;

    const pUpper = playerPos.y >= f2Y - 0.5;
    const pInSecret = !pUpper && playerPos.x < -12.6;
    const pInBreak = !pUpper && playerPos.x > 12.6;

    // 1. Auf Rolltreppe immer sauber entlang der Achse fertigfahren
    if (offOnRamp) {
      if (pos.x >= 0) {
        return { x: 4.1, z: rampEndZ - 1.2, mode: 'rampUp' };
      }
      return { x: -4.1, z: rampStartZ + 1.4, mode: 'rampDown' };
    }

    // 2. Zuerst aus Nebenräumen durch die Tür heraus, falls Spieler nicht mehr drin ist
    if (offInSecret && !pInSecret) {
      return { x: -11.5, z: -30.0, mode: 'ground' };
    }
    if (offInBreak && !pInBreak) {
      return { x: 11.5, z: -19.0, mode: 'ground' };
    }

    // 3. Etagenwechsel über die Rolltreppen
    if (!offUpper && pUpper && escalatorsRepaired) {
      if (pos.z > -1.2 || Math.abs(pos.x - 4.1) > 1.35) {
        // Über den Ost- oder Westgang kollisionsfrei zum Fuß der rechten Rolltreppe
        if (pos.z < -22.5) {
          return { x: 8.8, z: -23.6, mode: 'ground' };
        }
        if (pos.x < 1.5 && pos.z < -1.0) {
          return { x: -8.6, z: 0.4, mode: 'ground' };
        }
        if (pos.z < -1.8) {
          return { x: 8.8, z: 0.4, mode: 'ground' };
        }
        return { x: 4.1, z: rampStartZ + 1.15, mode: 'ground' };
      }
      return { x: 4.1, z: rampEndZ - 1.2, mode: 'rampUp' };
    }

    if (offUpper && !pUpper) {
      if (pos.z < -22.8 || Math.abs(pos.x + 4.1) > 1.35) {
        if (pos.z < -23.2 && pos.x > -5.8) {
          if (pos.x < 0 && pos.z > -44.2) {
            return { x: -8.4, z: -34.0, mode: 'upper' };
          }
          if (pos.z < -44.0) {
            return { x: -8.4, z: -46.2, mode: 'upper' };
          }
          return { x: 8.4, z: -22.2, mode: 'upper' };
        }
        return { x: -4.1, z: rampEndZ - 1.15, mode: 'upper' };
      }
      return { x: -4.1, z: rampStartZ + 1.4, mode: 'rampDown' };
    }

    // 4. Im 1. OG sauber um das Atrium-Loch herumsteuern
    if (offUpper && pUpper) {
      const midX = (pos.x + playerPos.x) * 0.5;
      const midZ = (pos.z + playerPos.z) * 0.5;
      const crossesVoid =
        midX > atriumVoid.minX - 0.5 &&
        midX < atriumVoid.maxX + 0.5 &&
        midZ > atriumVoid.minZ - 0.5 &&
        midZ < atriumVoid.maxZ + 0.5;
      if (crossesVoid) {
        const goBack = pos.z + playerPos.z < (atriumVoid.minZ + atriumVoid.maxZ);
        if (goBack) {
          return { x: pos.x < 0 ? -8.4 : 8.4, z: atriumVoid.minZ - 1.8, mode: 'upper' };
        }
        return { x: pos.x < 0 ? -8.4 : 8.4, z: atriumVoid.maxZ + 1.8, mode: 'upper' };
      }
      return {
        x: THREE.MathUtils.clamp(playerPos.x + laneOffset * 0.35, -11.6, 11.6),
        z: THREE.MathUtils.clamp(playerPos.z, -51.6, rampEndZ - 0.9),
        mode: 'upper',
      };
    }

    // 5. Im EG: In Geheimkammer / Pausenraum durch die Tür folgen
    if (pInSecret && !offInSecret) {
      if (Math.abs(pos.z + 30.0) > 1.8 || pos.x > -10.0) {
        if (pos.x > -6.8 && pos.z < -0.5 && pos.z > -23.0) {
          return { x: 8.8, z: -23.6, mode: 'ground' };
        }
        return { x: -11.5, z: -30.0, mode: 'ground' };
      }
      return {
        x: Math.max((secretPassage.chamberMinX ?? -17.6) + 0.8, playerPos.x),
        z: THREE.MathUtils.clamp(playerPos.z, -31.2, -28.8),
        mode: 'ground',
      };
    }

    if (pInBreak && !offInBreak) {
      if (Math.abs(pos.z + 19.0) > 1.8 || pos.x < 10.0) {
        if (pos.x < 6.8 && pos.z < -0.5 && pos.z > -23.0) {
          return { x: -8.8, z: 0.4, mode: 'ground' };
        }
        return { x: 11.5, z: -19.0, mode: 'ground' };
      }
      return {
        x: Math.min((thomasBreakRoom.roomMaxX ?? 17.5) - 0.8, playerPos.x),
        z: THREE.MathUtils.clamp(playerPos.z, thomasBreakRoom.roomMinZ + 0.8, thomasBreakRoom.roomMaxZ - 0.8),
        mode: 'ground',
      };
    }

    // 6. Im EG: Rolltreppen-Mittelblock & Brunnen sauber umlaufen
    const tx = THREE.MathUtils.clamp(playerPos.x + laneOffset * 0.4, -11.6, 11.6);
    const tz = THREE.MathUtils.clamp(playerPos.z, -51.4, 9.6);
    const minX = Math.min(pos.x, tx);
    const maxX = Math.max(pos.x, tx);
    const minZ = Math.min(pos.z, tz);
    const maxZ = Math.max(pos.z, tz);
    const hitsCenterBlock = maxX > -6.0 && minX < 6.0 && maxZ > -22.8 && minZ < -1.2;
    if (hitsCenterBlock && Math.abs(pos.x) < 6.4) {
      const sideX = pos.x + playerPos.x >= 0 ? 8.8 : -8.8;
      if (Math.abs(pos.z) > 12) return { x: sideX, z: -23.6, mode: 'ground' };
      return { x: sideX, z: 0.4, mode: 'ground' };
    }
    if (hitsCenterBlock && Math.abs(tx) < 6.0) {
      const sideX = pos.x >= 0 ? 8.8 : -8.8;
      if (tz < -12) return { x: sideX, z: -23.6, mode: 'ground' };
      return { x: sideX, z: 0.4, mode: 'ground' };
    }
    return { x: tx, z: tz, mode: 'ground' };
  }

  function update(
    dt,
    {
      playerPos,
      timeRemaining,
      onBubble,
      policeChaseActive = false,
      policeChaseElapsed = 0,
      playerSprintSpeed = 8.8,
      escalatorsRepaired = true,
      onPoliceCaught = null,
      onPoliceReinforcement = null,
    },
  ) {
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

    // Animate Browsing Visitors (oder panische Evakuierung Richtung Ausgang bei Polizei-Einsatz!)
    const findNearestGraphNode = (graph, px, pz) => {
      let bestId = null;
      let bestDist = Infinity;
      for (const [id, n] of Object.entries(graph.nodes)) {
        const d = Math.hypot(n.x - px, n.z - pz);
        if (d < bestDist) {
          bestDist = d;
          bestId = id;
        }
      }
      return bestId;
    };

    const startGroundEvacuation = (v) => {
      const pos = v.mesh.position;
      const startId = findNearestGraphNode(EG_GRAPH, pos.x, pos.z) || 'foyer_mid';
      const exitId = pos.x >= 0 ? 'out_east' : 'out_far_west';
      const nodeIds = findVariedPath(EG_GRAPH, EG_ADJ, startId, exitId);
      v.waypoints = buildRoundedWaypoints(nodeIds, EG_GRAPH, v.laneOffset * 0.6, 1.4, 4);
      v.wpIndex = 0;
      v.evacStage = 'egExit';
      v.isUpper = false;
      v.floorY = 0;
    };

    for (const v of visitors) {
      if (v.evacuated) continue;
      const pos = v.mesh.position;
      v.reactionCooldown = Math.max(0, v.reactionCooldown - dt);

      if (policeChaseActive && !v.evacuating) {
        v.evacuating = true;
        v.pauseTimer = 0;
        v.pauseLookYaw = null;
        v.reactionCooldown = Math.random() * 1.6;
        if (v.isUpper) {
          const startId = findNearestGraphNode(OG_GRAPH, pos.x, pos.z) || 'og_bridge';
          const nodeIds = findVariedPath(OG_GRAPH, OG_ADJ, startId, 'og_sw');
          v.waypoints = buildRoundedWaypoints(nodeIds, OG_GRAPH, v.laneOffset * 0.4, 1.4, 4);
          v.wpIndex = 0;
          v.evacStage = 'ogToRamp';
        } else {
          startGroundEvacuation(v);
        }
      }

      if (v.evacuating) {
        const panicSpeed = v.speed * (v.evacStage === 'ogToRamp' ? 2.2 : 2.45);
        if (v.evacStage === 'rampDown') {
          const rampX = (WORLD_CONFIG.leftRampX.min + WORLD_CONFIG.leftRampX.max) * 0.5;
          const targetZ = WORLD_CONFIG.rampStartZ + 0.9;
          const dx = rampX - pos.x;
          const dz = targetZ - pos.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.35) {
            pos.y = 0;
            startGroundEvacuation(v);
          } else {
            const step = Math.min(dist, panicSpeed * dt);
            pos.x += (dx / dist) * step;
            pos.z += (dz / dist) * step;
            pos.y = getRampY(pos.z);
            v.floorY = pos.y;
            v.mesh.rotation.y = lerpAngle(v.mesh.rotation.y, Math.atan2(dx, dz), dt * 10);
            v.walkPhase += dt * panicSpeed * 3.1;
            animateCharacterWalk(v.mesh, v.walkPhase, false, 1.25);
          }
        } else if (v.evacStage === 'ogWait') {
          relaxCharacterLimbs(v.mesh, false, dt);
        } else if (v.wpIndex >= v.waypoints.length) {
          if (v.evacStage === 'ogToRamp') {
            if (escalatorsRepaired) {
              v.evacStage = 'rampDown';
            } else {
              v.evacStage = 'ogWait';
            }
          } else {
            v.evacuated = true;
            v.mesh.visible = false;
            continue;
          }
        } else {
          const wp = v.waypoints[v.wpIndex];
          const dx = wp.x - pos.x;
          const dz = wp.z - pos.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.35) {
            v.wpIndex += 1;
          } else {
            const step = Math.min(dist, panicSpeed * dt);
            pos.x += (dx / dist) * step;
            pos.z += (dz / dist) * step;
            v.mesh.rotation.y = lerpAngle(v.mesh.rotation.y, Math.atan2(dx, dz), dt * 10);
            v.walkPhase += dt * panicSpeed * 3.1;
            animateCharacterWalk(v.mesh, v.walkPhase, false, 1.25);
          }
        }

        if (
          onBubble &&
          playerPos &&
          globalBubbleCooldown <= 0 &&
          v.reactionCooldown <= 0 &&
          Math.abs(playerPos.y - pos.y) < 1.8
        ) {
          const pDist = Math.hypot(playerPos.x - pos.x, playerPos.z - pos.z);
          if (pDist < 7.5) {
            v.reactionCooldown = 6.5;
            globalBubbleCooldown = 2.6;
            const line = PANIC_LINES[Math.floor(Math.random() * PANIC_LINES.length)];
            scratchBubblePos.set(pos.x, pos.y + 2.25, pos.z);
            onBubble(scratchBubblePos, line, '#f97316', true);
          }
        }
        continue;
      }

      if (v.pauseTimer > 0) {
        v.pauseTimer -= dt;
        if (v.pauseLookYaw !== null) {
          v.mesh.rotation.y = lerpAngle(v.mesh.rotation.y, v.pauseLookYaw, dt * 5.2);
        }
        relaxCharacterLimbs(v.mesh, false, dt);
        continue;
      }

      if (v.wpIndex >= v.waypoints.length) {
        planVisitorTrip(v, false);
        continue;
      }

      const wp = v.waypoints[v.wpIndex];
      const dx = wp.x - pos.x;
      const dz = wp.z - pos.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.28) {
        v.wpIndex += 1;
        if (wp.stopMeta) {
          // Kurz am Laden oder Brunnen verweilen & am Laden eine farblich passende Einkaufstüte mitnehmen!
          if (wp.stopMeta.shopStop) {
            v.pauseTimer = 1.4 + Math.random() * 1.8;
            v.pauseLookYaw = Math.atan2(wp.stopMeta.faceX - pos.x, wp.stopMeta.faceZ - pos.z);
            v.hasBag = true;
            v.mesh.userData.setBag(true, wp.stopMeta.bagColor || BAG_COLORS[0]);
          } else if (wp.stopMeta.browseStop && Math.random() < 0.55) {
            v.pauseTimer = 1.0 + Math.random() * 1.3;
            v.pauseLookYaw = Math.atan2(wp.stopMeta.faceX - pos.x, wp.stopMeta.faceZ - pos.z);
          }
        }
        if (v.wpIndex >= v.waypoints.length) {
          planVisitorTrip(v, false);
        }
      } else {
        const step = Math.min(dist, v.speed * dt);
        pos.x += (dx / dist) * step;
        pos.z += (dz / dist) * step;
        const targetYaw = Math.atan2(dx, dz);
        v.mesh.rotation.y = lerpAngle(v.mesh.rotation.y, targetYaw, dt * 7.5);

        v.walkPhase += dt * v.speed * 3.1;
        animateCharacterWalk(v.mesh, v.walkPhase, false, 0.92);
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
          scratchBubblePos.set(pos.x, pos.y + 2.25, pos.z);
          onBubble(scratchBubblePos, line, null, true);
        }
      }
    }

    // Polizei-Einsatz: Erst ab aktiver Verfolgungsjagd (Timer = 0) strömen Polizisten vom Eingang herein!
    if (!policeChaseActive) {
      if (officers[0]?.deployed || officers[0]?.mesh.visible) {
        resetPolice();
      }
    } else {
      const baseChaseSpeed = Math.max(6.8, playerSprintSpeed * 0.88);
      const escalationMult = 1 + Math.max(0, policeChaseElapsed) * 0.018;
      let activeCount = 0;

      for (let i = 0; i < officers.length; i++) {
        const off = officers[i];
        if (policeChaseElapsed < off.waveDelay) {
          off.mesh.visible = false;
          continue;
        }
        activeCount += 1;
        if (!off.deployed) {
          off.deployed = true;
          const startPt = off.waypoints[0];
          off.mesh.position.set(startPt.x, 0, startPt.z);
          off.wpIndex = 1;
          off.mesh.visible = true;
        }

        const pos = off.mesh.position;
        off.shoutCooldown = Math.max(0, off.shoutCooldown - dt);
        const speed = baseChaseSpeed * escalationMult * off.speedFactor;
        let moving = false;

        if (off.wpIndex < off.waypoints.length) {
          const wp = off.waypoints[off.wpIndex];
          const dx = wp.x - pos.x;
          const dz = wp.z - pos.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.35) {
            off.wpIndex += 1;
          } else {
            const step = Math.min(dist, speed * dt);
            pos.x += (dx / dist) * step;
            pos.z += (dz / dist) * step;
            pos.y = 0;
            const targetYaw = Math.atan2(dx, dz);
            off.mesh.rotation.y = lerpAngle(off.mesh.rotation.y, targetYaw, dt * 11);
            moving = true;
          }
        } else if (playerPos) {
          const target = computeOfficerChaseTarget(pos, playerPos, off.laneOffset, escalatorsRepaired);
          const dx = target.x - pos.x;
          const dz = target.z - pos.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.12) {
            const step = Math.min(dist, speed * dt);
            pos.x += (dx / dist) * step;
            pos.z += (dz / dist) * step;
            if (target.mode === 'rampUp' || target.mode === 'rampDown') {
              pos.y = getRampY(pos.z);
            } else if (target.mode === 'upper') {
              pos.y = WORLD_CONFIG.floor2Y;
            } else {
              pos.y = 0;
            }
            const targetYaw = Math.atan2(dx, dz);
            off.mesh.rotation.y = lerpAngle(off.mesh.rotation.y, targetYaw, dt * 11);
            moving = true;
          } else if (target.mode === 'rampUp') {
            pos.y = WORLD_CONFIG.floor2Y;
          } else if (target.mode === 'rampDown') {
            pos.y = 0;
          }
        }

        if (moving) {
          off.walkPhase += dt * speed * 3.1;
          animateCharacterWalk(off.mesh, off.walkPhase, false, 1.32);
        } else {
          off.stancePhase += dt;
          poseOfficerHaltStance(off.mesh, off.stancePhase);
        }

        if (onBubble && globalBubbleCooldown <= 0 && off.shoutCooldown <= 0) {
          off.shoutCooldown = 4.2;
          globalBubbleCooldown = 2.4;
          const line = POLICE_URGENT_LINES[i % POLICE_URGENT_LINES.length];
          scratchBubblePos.set(pos.x, pos.y + 2.35, pos.z);
          onBubble(scratchBubblePos, line, '#ef4444', true);
        }

        // Aktiver Fang-Check: gleiche Etage & < 1,4 m Distanz
        if (playerPos && onPoliceCaught && off.wpIndex >= off.waypoints.length) {
          const dy = Math.abs(pos.y - playerPos.y);
          const xzDist = Math.hypot(playerPos.x - pos.x, playerPos.z - pos.z);
          if (dy < 1.6 && xzDist < 1.4) {
            syncContactShadows();
            onPoliceCaught(off);
            return;
          }
        }
      }

      if (activeCount > announcedWaveCount) {
        const isReinforcement = announcedWaveCount > 0;
        announcedWaveCount = activeCount;
        if (isReinforcement && onPoliceReinforcement) {
          onPoliceReinforcement(activeCount);
        }
      }
    }
    syncContactShadows();
  }

  syncContactShadows();

  return {
    triggerShopCheer,
    triggerAllCheer,
    resetPolice,
    beginPoliceBust,
    updatePoliceBust,
    update,
    get totalCount() {
      return shopkeepers.size + visitors.length + officers.length;
    },
  };
}
