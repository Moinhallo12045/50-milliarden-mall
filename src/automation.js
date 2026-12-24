import * as THREE from 'three';
import { getSharedCashBundleMaterials } from './cashVisuals.js';
import { SHOPS, getBillStyle, getShopBufferCapacity } from './economy.js';
import { SHOP_LAYOUTS, WORLD_CONFIG } from './world.js';

function makeConveyorBeltTexture(accentHex = '#38bdf8') {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 128, 256);

  ctx.fillStyle = '#1e293b';
  for (let y = 0; y < 256; y += 32) {
    ctx.fillRect(10, y, 108, 12);
  }

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 8, 256);
  ctx.fillRect(120, 0, 8, 256);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Chevrons point toward Canvas top (V=1 => forward along ribbon distance, matching crate travel direction!)
  for (let y = 44; y < 256; y += 86) {
    ctx.beginPath();
    ctx.moveTo(28, y + 14);
    ctx.lineTo(64, y - 20);
    ctx.lineTo(100, y + 14);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Rundet alle eckigen Wegpunkte einer Förderband-Route mit glatten Kurven-Bögen (quadratische Bézier-Fillets) ab.
 */
export function subdivideRoundedPath(points, cornerRadius = 0.78, arcSegments = 6) {
  if (!Array.isArray(points) || points.length < 3) {
    return { pts: points || [], corners: [] };
  }
  const out = [points[0]];
  const corners = [];

  for (let i = 1; i < points.length - 1; i++) {
    const [px, pz] = points[i - 1];
    const [cx, cz] = points[i];
    const [nx, nz] = points[i + 1];

    const v1x = cx - px;
    const v1z = cz - pz;
    const len1 = Math.hypot(v1x, v1z);
    const v2x = nx - cx;
    const v2z = nz - cz;
    const len2 = Math.hypot(v2x, v2z);

    if (len1 < 0.08 || len2 < 0.08) {
      out.push([cx, cz]);
      continue;
    }

    const u1x = v1x / len1;
    const u1z = v1z / len1;
    const u2x = v2x / len2;
    const u2z = v2z / len2;

    // Fast kollinear -> keine Kurve nötig
    const dot = u1x * u2x + u1z * u2z;
    if (dot > 0.98) {
      out.push([cx, cz]);
      continue;
    }

    const r = Math.min(cornerRadius, len1 * 0.44, len2 * 0.44);
    const ax = cx - u1x * r;
    const az = cz - u1z * r;
    const bx = cx + u2x * r;
    const bz = cz + u2z * r;

    // Kurven-Mittelpunkt für dekorative Umlenkrolle merken
    const midX = 0.25 * ax + 0.5 * cx + 0.25 * bx;
    const midZ = 0.25 * az + 0.5 * cz + 0.25 * bz;
    corners.push([midX, midZ]);

    for (let s = 0; s <= arcSegments; s++) {
      const t = s / arcSegments;
      const mt = 1 - t;
      const x = mt * mt * ax + 2 * mt * t * cx + t * t * bx;
      const z = mt * mt * az + 2 * mt * t * cz + t * t * bz;
      out.push([x, z]);
    }
  }

  out.push(points[points.length - 1]);
  return { pts: out, corners };
}

export function buildRibbonStripGeometry(pts, yTop, halfWidth, height = 0.055, uvScale = 1.35) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  const n = pts.length;
  const dists = [0];
  for (let i = 1; i < n; i++) {
    dists.push(dists[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }

  const leftPts = [];
  const rightPts = [];
  for (let i = 0; i < n; i++) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(n - 1, i + 1)];
    const tx = next[0] - prev[0];
    const tz = next[1] - prev[1];
    const tLen = Math.hypot(tx, tz) || 1;
    // Rechts-Normale in XZ-Ebene
    const rx = -tz / tLen;
    const rz = tx / tLen;
    leftPts.push([pts[i][0] - rx * halfWidth, pts[i][1] - rz * halfWidth]);
    rightPts.push([pts[i][0] + rx * halfWidth, pts[i][1] + rz * halfWidth]);
  }

  // Oberseite (kontinuierliches UV-V entlang der echten Bogenlänge -> Pfeile & Latten folgen der Kurve!)
  for (let i = 0; i < n; i++) {
    const v = dists[i] / uvScale;
    positions.push(leftPts[i][0], yTop, leftPts[i][1]);
    normals.push(0, 1, 0);
    uvs.push(0, v);

    positions.push(rightPts[i][0], yTop, rightPts[i][1]);
    normals.push(0, 1, 0);
    uvs.push(1, v);
  }
  for (let i = 0; i < n - 1; i++) {
    const base = i * 2;
    // CCW von oben (+Y) betrachtet -> Normale zeigt exakt nach +Y (kein Back-Face-Culling!)
    indices.push(base, base + 1, base + 2);
    indices.push(base + 1, base + 3, base + 2);
  }

  // Seitliche Blenden (links & rechts heruntergezogen bis yTop - height)
  const addSideWall = (edgePts, flip) => {
    const startIdx = positions.length / 3;
    for (let i = 0; i < n; i++) {
      const v = dists[i] / uvScale;
      positions.push(edgePts[i][0], yTop, edgePts[i][1]);
      normals.push(0, 0.5, 0.5);
      uvs.push(0, v);

      positions.push(edgePts[i][0], yTop - height, edgePts[i][1]);
      normals.push(0, 0.5, 0.5);
      uvs.push(0.1, v);
    }
    for (let i = 0; i < n - 1; i++) {
      const b = startIdx + i * 2;
      if (flip) {
        indices.push(b, b + 1, b + 2);
        indices.push(b + 1, b + 3, b + 2);
      } else {
        indices.push(b, b + 2, b + 1);
        indices.push(b + 1, b + 2, b + 3);
      }
    }
  };
  addSideWall(leftPts, false);
  addSideWall(rightPts, true);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildOffsetPoints(pts, offset) {
  const out = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(n - 1, i + 1)];
    const tx = next[0] - prev[0];
    const tz = next[1] - prev[1];
    const tLen = Math.hypot(tx, tz) || 1;
    const rx = -tz / tLen;
    const rz = tx / tLen;
    out.push([pts[i][0] + rx * offset, pts[i][1] + rz * offset]);
  }
  return out;
}

/**
 * Senkrechter Wand-Streifen (Doppelseitig) entlang eines Pfades – bildet die Seitenwände des Förder-Tunnels.
 */
function buildWallStripGeometry(pts, offset, yBottom, yTop) {
  const line = buildOffsetPoints(pts, offset);
  const positions = [];
  const indices = [];
  for (let i = 0; i < line.length; i++) {
    positions.push(line[i][0], yBottom, line[i][1], line[i][0], yTop, line[i][1]);
  }
  for (let i = 0; i < line.length - 1; i++) {
    const a = i * 2;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const TUNNEL_HEIGHT = 0.085;
const CHANNEL_RECESS = 0.2;
const CHANNEL_HALF_WIDTH = 0.375;
export const JUNCTION_HALF = 0.365;
const MASK_PX_PER_M = 48;
let tunnelWallMat = null;
let tunnelRimMat = null;

function getTunnelMaterials() {
  if (!tunnelWallMat) {
    tunnelWallMat = new THREE.MeshStandardMaterial({
      color: '#0a1712',
      metalness: 0.6,
      roughness: 0.35,
      side: THREE.DoubleSide,
    });
    tunnelRimMat = new THREE.MeshStandardMaterial({
      color: '#d4af37',
      emissive: '#f5c542',
      emissiveIntensity: 0.55,
      metalness: 0.8,
      roughness: 0.3,
    });
  }
  return { wall: tunnelWallMat, rim: tunnelRimMat };
}

function buildTrackGeometry(points, floorY, beltMat, railMat, rollerMat, glassCoverMat = null, recess = 0) {
  // Eingelassen (recess > 0): Tunnel liegt `recess` m unter dem Boden, Glasdach bündig im Boden.
  // Sonst: flacher Glas-Tunnel, der um TUNNEL_HEIGHT aus dem Boden ragt.
  const y = floorY - recess;
  const tunnelTop = recess > 0 ? floorY : floorY + TUNNEL_HEIGHT;
  const group = new THREE.Group();
  const { pts, corners } = subdivideRoundedPath(points, 0.85, 10);
  const segments = [];
  let totalLength = 0;

  // Flach im Boden eingelassenes, abgerundetes Förderband (bündig, keine Stolperkante!)
  const beltGeo = buildRibbonStripGeometry(pts, y + 0.008, 0.34, 0.006, 1.35);
  const beltMesh = new THREE.Mesh(beltGeo, beltMat);
  beltMesh.receiveShadow = true;
  group.add(beltMesh);

  // Bündige Chrom-Boden-Einlassleisten links & rechts (keine erhöhten Schienen!)
  for (const side of [-0.365, 0.365]) {
    const railPts = buildOffsetPoints(pts, side);
    const railGeo = buildRibbonStripGeometry(railPts, y + 0.014, 0.028, 0.012, 1.35);
    const railMesh = new THREE.Mesh(railGeo, railMat);
    group.add(railMesh);
  }

  // Flacher Glas-Tunnel: dunkle Seitenwände, goldene Randleiste & Glasdach über dem Förderband
  if (glassCoverMat) {
    const { wall, rim } = getTunnelMaterials();
    for (const side of [-0.365, 0.365]) {
      const wallMesh = new THREE.Mesh(
        buildWallStripGeometry(pts, side, y, tunnelTop),
        wall,
      );
      group.add(wallMesh);
      const rimPts = buildOffsetPoints(pts, side);
      const rimMesh = new THREE.Mesh(
        buildRibbonStripGeometry(rimPts, tunnelTop + 0.004, 0.022, 0.012, 1.35),
        rim,
      );
      group.add(rimMesh);
    }
    const glassGeo = buildRibbonStripGeometry(pts, tunnelTop - (recess > 0 ? 0.002 : 0), 0.355, 0.005, 1.35);
    const glassMesh = new THREE.Mesh(glassGeo, glassCoverMat);
    glassMesh.renderOrder = 2;
    group.add(glassMesh);
  }

  // Flache, bündige Messing-Umlenkpunkte in jeder abgerundeten Kurve unter der Glasscheibe
  if (rollerMat && corners.length > 0) {
    const capGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.006, 10);
    for (const [cx, cz] of corners) {
      const cap = new THREE.Mesh(capGeo, rollerMat);
      cap.position.set(cx, y + 0.01, cz);
      group.add(cap);
    }
  }

  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, z1] = pts[i];
    const [x2, z2] = pts[i + 1];
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.01) continue;
    const angle = Math.atan2(dx, dz);
    segments.push({ x1, z1, x2, z2, len, yaw: angle, startDist: totalLength });
    totalLength += len;
  }

  function samplePoint(distance, out) {
    const d = THREE.MathUtils.clamp(distance, 0, totalLength);
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      if (d <= seg.startDist + seg.len || i === segments.length - 1) {
        const t = seg.len > 0 ? (d - seg.startDist) / seg.len : 0;
        out.x = seg.x1 + (seg.x2 - seg.x1) * t;
        out.z = seg.z1 + (seg.z2 - seg.z1) * t;
        // Sanfte Kurven-Rotation zwischen benachbarten Segmenten
        const nextSeg = segments[Math.min(segments.length - 1, i + 1)];
        let dYaw = nextSeg.yaw - seg.yaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        out.yaw = seg.yaw + dYaw * t;
        return out;
      }
    }
    out.x = pts[0][0];
    out.z = pts[0][1];
    out.yaw = 0;
    return out;
  }

  return { group, segments, totalLength, samplePoint, pts };
}

const J = JUNCTION_HALF;

const EG_BELT_ROUTES = [
  {
    id: 'vanFeeder',
    shopId: null,
    fullAutoOnly: true,
    y: 0,
    points: [
      [-2.5, 2.2],
      [-0.8, -0.5],
      [0.0, -3.7],
    ],
  },
  {
    id: 'hubToElevator',
    shopId: null,
    requiresElevator: true,
    y: 0,
    points: [
      [0.0, -4.7],
      [0.0, -18.5],
    ],
  },
  {
    id: 'egRightTrunk',
    shopId: null,
    trunkFor: ['kiosk', 'electronics'],
    y: 0,
    points: [
      [0.6, -4.2],
      [1.55, -3.25],
      [1.55, -0.75],
      [7.4, -0.75],
      [7.4, -8.0 + J],
    ],
  },
  {
    id: 'kiosk',
    shopId: 'kiosk',
    y: 0,
    points: [
      [7.4 + J, -8.0],
      [12.2, -8.0],
    ],
  },
  {
    id: 'electronics',
    shopId: 'electronics',
    y: 0,
    points: [
      [7.4, -8.0 - J],
      [7.4, -30.0],
      [12.2, -30.0],
    ],
  },
  {
    id: 'egLeftTrunk',
    shopId: null,
    trunkFor: ['sneaker', 'gucci'],
    y: 0,
    points: [
      [-0.6, -4.2],
      [-1.55, -3.25],
      [-1.55, -0.75],
      [-7.4, -0.75],
      [-7.4, -18.0 + J],
    ],
  },
  {
    id: 'sneaker',
    shopId: 'sneaker',
    y: 0,
    points: [
      [-7.4 - J, -18.0],
      [-12.2, -18.0],
    ],
  },
  {
    id: 'gucci',
    shopId: 'gucci',
    y: 0,
    points: [
      [-7.4, -18.0 - J],
      [-7.4, -42.0],
      [-12.2, -42.0],
    ],
  },
];

const OG_BELT_ROUTES = [
  {
    id: 'ogTrunk',
    shopId: null,
    trunkFor: ['supercar', 'island', 'space'],
    y: WORLD_CONFIG.floor2Y,
    points: [
      [0.0, -20.8],
      [0.0, -23.1 + J],
    ],
  },
  {
    id: 'ogRightTrunk',
    shopId: null,
    trunkFor: ['supercar', 'space'],
    y: WORLD_CONFIG.floor2Y,
    points: [
      [0.0 + J, -23.1],
      [7.4, -23.1],
      [7.4, -32.0 + J],
    ],
  },
  {
    id: 'supercar',
    shopId: 'supercar',
    y: WORLD_CONFIG.floor2Y,
    points: [
      [7.4 + J, -32.0],
      [12.2, -32.0],
    ],
  },
  {
    id: 'space',
    shopId: 'space',
    y: WORLD_CONFIG.floor2Y,
    points: [
      [7.4, -32.0 - J],
      [7.4, -46.8],
      [0.0, -46.8],
      [0.0, -52.4],
    ],
  },
  {
    id: 'island',
    shopId: 'island',
    y: WORLD_CONFIG.floor2Y,
    points: [
      [0.0 - J, -23.1],
      [-7.4, -23.1],
      [-7.4, -38.0],
      [-12.2, -38.0],
    ],
  },
];

const JUNCTION_DEFS = [
  {
    id: 'junc_eg_right',
    x: 7.4,
    z: -8.0,
    floorY: 0,
    isUpper: false,
    accentHex: '#38bdf8',
  },
  {
    id: 'junc_eg_left',
    x: -7.4,
    z: -18.0,
    floorY: 0,
    isUpper: false,
    accentHex: '#38bdf8',
  },
  {
    id: 'junc_og_center',
    x: 0.0,
    z: -23.1,
    floorY: WORLD_CONFIG.floor2Y,
    isUpper: true,
    accentHex: '#facc15',
  },
  {
    id: 'junc_og_right',
    x: 7.4,
    z: -32.0,
    floorY: WORLD_CONFIG.floor2Y,
    isUpper: true,
    accentHex: '#facc15',
  },
];

export const BELT_NETWORK_LAYOUT = {
  egRoutes: EG_BELT_ROUTES,
  ogRoutes: OG_BELT_ROUTES,
  junctions: JUNCTION_DEFS,
};

/**
 * Berechnet für jede Weichen-Kammer, ob sie sichtbar ist und welche der 4 Anschluss-Seiten offen sind.
 */
export function computeJunctionOpenSides(id, vis = {}) {
  if (id === 'junc_eg_right') {
    const east = Boolean(vis.kiosk);
    const north = Boolean(vis.electronics);
    return { visible: east || north, north, south: east || north, east, west: false };
  }
  if (id === 'junc_eg_left') {
    const west = Boolean(vis.sneaker);
    const north = Boolean(vis.gucci);
    return { visible: west || north, north, south: west || north, east: false, west };
  }
  if (id === 'junc_og_center') {
    const east = Boolean(vis.supercar || vis.space);
    const west = Boolean(vis.island);
    return { visible: east || west, north: false, south: east || west, east, west };
  }
  if (id === 'junc_og_right') {
    const east = Boolean(vis.supercar);
    const north = Boolean(vis.space);
    return { visible: east || north, north, south: east || north, east, west: false };
  }
  return { visible: false, north: false, south: false, east: false, west: false };
}

/**
 * Erstellt eine bündige Glas-Weichen-Kammer (T-Kreuzung) mit drehender Messing-Verteilerscheibe,
 * dynamisch ausblendbaren Seitenwänden und leuchtenden Richtungs-Chevrons unter Sicherheitsglas.
 */
function buildJunctionGeometry({ x, z, floorY, recess, accentHex, glassCoverMat, goldMat, chromeMat }) {
  const y = floorY - recess;
  const tunnelTop = recess > 0 ? floorY : floorY + TUNNEL_HEIGHT;
  const { wall, rim } = getTunnelMaterials();
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.visible = false;

  const baseMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    metalness: 0.45,
    roughness: 0.45,
  });
  const basePlate = new THREE.Mesh(
    new THREE.BoxGeometry(JUNCTION_HALF * 2, 0.012, JUNCTION_HALF * 2),
    baseMat,
  );
  basePlate.position.set(0, y + 0.002, 0);
  basePlate.receiveShadow = true;
  group.add(basePlate);

  // Drehende Messing-Verteilerscheibe auf dem Kammer-Boden
  const turntableGroup = new THREE.Group();
  turntableGroup.position.set(0, y + 0.012, 0);
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.28, 0.008, 24), baseMat);
  const spokeA = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.006, 0.045), goldMat);
  spokeA.position.y = 0.005;
  const spokeB = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.006, 0.46), goldMat);
  spokeB.position.y = 0.005;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.016, 14), goldMat);
  hub.position.y = 0.006;
  turntableGroup.add(disk, spokeA, spokeB, hub);
  group.add(turntableGroup);

  // 4 dynamische Seitenabschlüsse (werden ausgeblendet, sobald ein Tunnel an dieser Seite anschließt)
  const wallH = Math.max(0.02, tunnelTop - y);
  const sides = {};
  const sideConfigs = [
    ['north', 0, -JUNCTION_HALF, 0],
    ['south', 0, JUNCTION_HALF, Math.PI],
    ['east', JUNCTION_HALF, 0, -Math.PI / 2],
    ['west', -JUNCTION_HALF, 0, Math.PI / 2],
  ];
  for (const [dir, sx, sz, rotY] of sideConfigs) {
    const sg = new THREE.Group();
    sg.position.set(sx, 0, sz);
    sg.rotation.y = rotY;
    const wMesh = new THREE.Mesh(new THREE.PlaneGeometry(JUNCTION_HALF * 2, wallH), wall);
    wMesh.position.set(0, y + wallH / 2, 0);
    const rMesh = new THREE.Mesh(
      new THREE.BoxGeometry(JUNCTION_HALF * 2 + 0.044, 0.012, 0.044),
      rim,
    );
    rMesh.position.set(0, tunnelTop + 0.004, 0);
    const cMesh = new THREE.Mesh(
      new THREE.BoxGeometry(JUNCTION_HALF * 2, 0.012, 0.056),
      chromeMat,
    );
    cMesh.position.set(0, y + 0.014, 0);
    sg.add(wMesh, rMesh, cMesh);
    group.add(sg);
    sides[dir] = sg;
  }

  // 4 dezente Richtungs-Chevrons auf dem Kammer-Boden (nur auf aktiven Ausgängen sichtbar)
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, 0.11);
  arrowShape.lineTo(0.095, -0.04);
  arrowShape.lineTo(0.04, -0.04);
  arrowShape.lineTo(0, 0.025);
  arrowShape.lineTo(-0.04, -0.04);
  arrowShape.lineTo(-0.095, -0.04);
  arrowShape.closePath();
  const arrowGeo = new THREE.ShapeGeometry(arrowShape);
  const arrowMat = new THREE.MeshBasicMaterial({
    color: accentHex,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
  });
  const arrows = {};
  const arrowConfigs = [
    ['north', 0, -0.23, 0],
    ['south', 0, 0.23, Math.PI],
    ['east', 0.23, 0, -Math.PI / 2],
    ['west', -0.23, 0, Math.PI / 2],
  ];
  for (const [dir, ax, az, rotZ] of arrowConfigs) {
    const aMesh = new THREE.Mesh(arrowGeo, arrowMat);
    aMesh.rotation.x = -Math.PI / 2;
    aMesh.rotation.z = rotZ;
    aMesh.position.set(ax, y + 0.016, az);
    aMesh.visible = false;
    group.add(aMesh);
    arrows[dir] = aMesh;
  }

  // 4 winzige Messing-Eckbolzen für saubere Abschlüsse
  const boltGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.014, 10);
  for (const bx of [-JUNCTION_HALF, JUNCTION_HALF]) {
    for (const bz of [-JUNCTION_HALF, JUNCTION_HALF]) {
      const bolt = new THREE.Mesh(boltGeo, goldMat);
      bolt.position.set(bx, tunnelTop + 0.004, bz);
      group.add(bolt);
    }
  }

  // Bündiges Sicherheitsglas-Dach
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.71, 0.71), glassCoverMat);
  glass.rotation.x = -Math.PI / 2;
  glass.position.set(0, tunnelTop - (recess > 0 ? 0.002 : 0), 0);
  glass.renderOrder = 2;
  group.add(glass);

  return { group, turntableGroup, sides, arrows };
}

export function createAutomationSystem(scene) {
  const root = new THREE.Group();
  scene.add(root);

  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    metalness: 0.9,
    roughness: 0.16,
    side: THREE.DoubleSide,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    metalness: 0.88,
    roughness: 0.18,
    emissive: '#a16207',
    emissiveIntensity: 0.35,
  });
  const shaftGlassMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    transparent: true,
    opacity: 0.24,
    roughness: 0.08,
    metalness: 0.25,
    side: THREE.DoubleSide,
  });

  // =========================================================================
  // 1. GLASS PANORAMA CASH ELEVATOR RIGHT BETWEEN THE TWO ESCALATORS
  // =========================================================================
  const elevatorGroup = new THREE.Group();
  elevatorGroup.position.set(0, 0, -19.65);
  root.add(elevatorGroup);

  const shaftW = 2.04;
  const shaftD = 2.1;
  const shaftH = 8.95;

  // 4 sleek rounded corner columns + top golden crown
  const cornerGeo = new THREE.CylinderGeometry(0.08, 0.08, shaftH, 14);
  for (const sx of [-shaftW / 2, shaftW / 2]) {
    for (const sz of [-shaftD / 2, shaftD / 2]) {
      const col = new THREE.Mesh(cornerGeo, chromeMat);
      col.position.set(sx, shaftH / 2, sz);
      elevatorGroup.add(col);
    }
  }

  // Side glass panels (left & right walls, leaving front EG + back OG doorway open!)
  for (const sx of [-shaftW / 2, shaftW / 2]) {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(shaftD, shaftH), shaftGlassMat);
    pane.rotation.y = Math.PI / 2;
    pane.position.set(sx, shaftH / 2, 0);
    elevatorGroup.add(pane);
  }
  // Upper front glass panel (above EG doorway)
  const frontUpperPane = new THREE.Mesh(
    new THREE.PlaneGeometry(shaftW, shaftH - 2.6),
    shaftGlassMat,
  );
  frontUpperPane.position.set(0, 2.6 + (shaftH - 2.6) / 2, shaftD / 2);
  elevatorGroup.add(frontUpperPane);

  // Back lower glass panel (below OG bridge landing)
  const backLowerPane = new THREE.Mesh(
    new THREE.PlaneGeometry(shaftW, WORLD_CONFIG.floor2Y),
    shaftGlassMat,
  );
  backLowerPane.position.set(0, WORLD_CONFIG.floor2Y / 2, -shaftD / 2);
  elevatorGroup.add(backLowerPane);

  // Crown cap (clean ohne zusätzliches Schild!)
  const crown = new THREE.Mesh(new THREE.BoxGeometry(shaftW + 0.25, 0.32, shaftD + 0.25), goldMat);
  crown.position.y = shaftH;
  elevatorGroup.add(crown);

  // Status LED strips along front shaft posts (dim when standby, bright gold/cyan when active!)
  const shaftLedMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#38bdf8',
    emissiveIntensity: 0.3,
  });
  for (const sx of [-shaftW / 2 + 0.05, shaftW / 2 - 0.05]) {
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, shaftH - 0.4, 0.05), shaftLedMat);
    led.position.set(sx, shaftH / 2, shaftD / 2 + 0.03);
    elevatorGroup.add(led);
  }

  // Hoist cables
  const cableMat = new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.85, roughness: 0.3 });
  const cableGeo = new THREE.CylinderGeometry(0.02, 0.02, shaftH, 8);
  for (const cx of [-0.45, 0.45]) {
    const cable = new THREE.Mesh(cableGeo, cableMat);
    cable.position.set(cx, shaftH / 2, 0);
    elevatorGroup.add(cable);
  }

  // Animated Glass Elevator Car with stacked UE cash pallets!
  const car = new THREE.Group();
  car.position.y = 0.08;
  elevatorGroup.add(car);

  const carFloor = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.14, 1.76), goldMat);
  carFloor.position.y = 0.07;
  const carRoof = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.12, 1.76), chromeMat);
  carRoof.position.y = 2.18;
  car.add(carFloor, carRoof);

  const carLightMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#facc15',
    emissiveIntensity: 1.4,
  });
  const carLight = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 1.1), carLightMat);
  carLight.position.y = 2.1;
  car.add(carLight);

  const initialBillStyle = getBillStyle(0);
  let bundleMaterials = getSharedCashBundleMaterials(initialBillStyle);
  const packedBundleGeo = new THREE.BoxGeometry(0.34, 0.082, 0.19);

  // Gepackte Geldbündel im Glas-Aufzug (36 einzelne Bündel statt gestretchter Blöcke!)
  const ELEV_BUNDLE_COUNT = 36;
  const palletInst = new THREE.InstancedMesh(packedBundleGeo, bundleMaterials, ELEV_BUNDLE_COUNT);
  const elevDummy = new THREE.Object3D();
  let elevIdx = 0;
  for (let layer = 0; layer < 4; layer++) {
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        elevDummy.position.set(
          -0.42 + col * 0.42 + (layer % 2 ? 0.015 : -0.015),
          0.18 + layer * 0.088,
          -0.28 + row * 0.28,
        );
        elevDummy.rotation.set(0, ((col + row + layer) % 3 - 1) * 0.04, 0);
        elevDummy.updateMatrix();
        palletInst.setMatrixAt(elevIdx++, elevDummy.matrix);
      }
    }
  }
  palletInst.instanceMatrix.needsUpdate = true;
  palletInst.count = 0;
  palletInst.visible = false;
  car.add(palletInst);

  // Auto-Unload Floor Ring right in front of the elevator (X = 0, Z = -16.6)
  const unloadRingGroup = new THREE.Group();
  unloadRingGroup.position.set(
    WORLD_CONFIG.elevatorUnloadZone.x,
    0,
    WORLD_CONFIG.elevatorUnloadZone.z,
  );
  const unloadOuter = new THREE.Mesh(
    new THREE.RingGeometry(
      WORLD_CONFIG.elevatorUnloadZone.radius - 0.22,
      WORLD_CONFIG.elevatorUnloadZone.radius,
      40,
    ),
    new THREE.MeshBasicMaterial({
      color: '#facc15',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.35,
    }),
  );
  unloadOuter.rotation.x = -Math.PI / 2;
  unloadOuter.position.y = 0.04;
  const unloadFill = new THREE.Mesh(
    new THREE.CircleGeometry(WORLD_CONFIG.elevatorUnloadZone.radius - 0.24, 36),
    new THREE.MeshBasicMaterial({
      color: '#facc15',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.08,
    }),
  );
  unloadFill.rotation.x = -Math.PI / 2;
  unloadFill.position.y = 0.03;
  const unloadInner = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.32, 24),
    new THREE.MeshBasicMaterial({
      color: '#ffffff',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.35,
    }),
  );
  unloadInner.rotation.x = -Math.PI / 2;
  unloadInner.position.y = 0.05;
  unloadRingGroup.add(unloadOuter, unloadFill, unloadInner);
  root.add(unloadRingGroup);

  // =========================================================================
  // 1b. EG-FLIESSBAND-EINWURFSTATION (Teilautomatik Lv. 1+ bei X = 0, Z = -4.2)
  // =========================================================================
  const beltHubGroup = new THREE.Group();
  beltHubGroup.position.set(
    WORLD_CONFIG.beltUnloadZone.x,
    0,
    WORLD_CONFIG.beltUnloadZone.z,
  );
  beltHubGroup.visible = false;

  const beltOuter = new THREE.Mesh(
    new THREE.RingGeometry(
      WORLD_CONFIG.beltUnloadZone.radius - 0.2,
      WORLD_CONFIG.beltUnloadZone.radius,
      40,
    ),
    new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    }),
  );
  beltOuter.rotation.x = -Math.PI / 2;
  beltOuter.position.y = 0.04;

  const beltFill = new THREE.Mesh(
    new THREE.CircleGeometry(WORLD_CONFIG.beltUnloadZone.radius - 0.22, 36),
    new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.14,
    }),
  );
  beltFill.rotation.x = -Math.PI / 2;
  beltFill.position.y = 0.03;

  const beltInner = new THREE.Mesh(
    new THREE.RingGeometry(1.02, 1.18, 24),
    new THREE.MeshBasicMaterial({
      color: '#facc15',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55,
    }),
  );
  beltInner.rotation.x = -Math.PI / 2;
  beltInner.position.y = 0.05;

  // Kompakter Einwurf-Trichter-Rahmen + Funktions-Torbogen (Stufe 1 Visual!)
  const hopperFrameMat = new THREE.MeshStandardMaterial({
    color: '#143326',
    metalness: 0.45,
    roughness: 0.35,
  });
  const hopperBase = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.28, 1.0), hopperFrameMat);
  hopperBase.position.set(0, 0.14, 0);
  const hopperRim = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.08, 1.12), goldMat);
  hopperRim.position.set(0, 0.3, 0);
  const hopperArchLedMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#38bdf8',
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });
  const hopperArchL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.35, 10), chromeMat);
  hopperArchL.position.set(-0.72, 0.68, 0);
  const hopperArchR = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.35, 10), chromeMat);
  hopperArchR.position.set(0.72, 0.68, 0);
  const hopperArchBar = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.1, 0.14), hopperFrameMat);
  hopperArchBar.position.set(0, 1.36, 0);
  const hopperArchLed = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.05, 0.16), hopperArchLedMat);
  hopperArchLed.position.set(0, 1.29, 0);

  beltHubGroup.add(
    beltOuter,
    beltFill,
    beltInner,
    hopperBase,
    hopperRim,
    hopperArchL,
    hopperArchR,
    hopperArchBar,
    hopperArchLed,
  );
  root.add(beltHubGroup);

  // =========================================================================
  // 2. DYNAMIC 3D CONVEYOR BELT NETWORKS (EG & OG) WITH MOVING CASH CRATES
  // =========================================================================
  const egBeltTex = makeConveyorBeltTexture('#38bdf8');
  const ogBeltTex = makeConveyorBeltTexture('#facc15');
  const egBeltMat = new THREE.MeshStandardMaterial({
    map: egBeltTex,
    emissive: '#0284c7',
    emissiveMap: egBeltTex,
    emissiveIntensity: 0.62,
    roughness: 0.32,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const ogBeltMat = new THREE.MeshStandardMaterial({
    map: ogBeltTex,
    emissive: '#ca8a04',
    emissiveMap: ogBeltTex,
    emissiveIntensity: 0.62,
    roughness: 0.32,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const channelGlassMat = new THREE.MeshStandardMaterial({
    color: '#9cc7f0',
    transparent: true,
    opacity: 0.3,
    roughness: 0.06,
    metalness: 0.35,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Flache Geldbündel-Pakete, die sauber UNTER der bündigen Boden-Glasscheibe durchgleiten!
  const crateGeo = new THREE.BoxGeometry(0.34, 0.05, 0.19);
  let totalCrateSlots = 0;

  function instantiateBelts(routeDefs, baseMat, isUpper) {
    const list = [];
    // Erdgeschoss-Tunnel liegen 20 cm tief im Boden, die Etagen-Tunnel ragen flach heraus
    const recess = isUpper ? 0 : CHANNEL_RECESS;
    for (const def of routeDefs) {
      const built = buildTrackGeometry(def.points, def.y, baseMat, chromeMat, goldMat, channelGlassMat, recess);
      built.group.visible = false;
      root.add(built.group);

      const crateCount = Math.max(2, Math.min(5, Math.round(built.totalLength / 4.2)));
      const crates = [];
      for (let i = 0; i < crateCount; i++) {
        crates.push({
          dist: (i / crateCount) * built.totalLength,
        });
      }
      totalCrateSlots += crateCount;

      list.push({
        ...def,
        crateY: def.y - recess + 0.036,
        isUpper,
        built,
        crates,
      });
    }
    return list;
  }

  const allBelts = [
    ...instantiateBelts(EG_BELT_ROUTES, egBeltMat, false),
    ...instantiateBelts(OG_BELT_ROUTES, ogBeltMat, true),
  ];

  // Bündige Glas-Weichen-Kammern an allen 4 T-Kreuzungen (EG & OG)
  const junctions = JUNCTION_DEFS.map((def) => {
    const built = buildJunctionGeometry({
      x: def.x,
      z: def.z,
      floorY: def.floorY,
      recess: def.isUpper ? 0 : CHANNEL_RECESS,
      accentHex: def.accentHex,
      glassCoverMat: channelGlassMat,
      goldMat,
      chromeMat,
    });
    root.add(built.group);
    return { ...def, built };
  });

  // =========================================================================
  // 2B. PRO-LADEN 3D-FUNKTIONS-VISUALS: PUFFER (ST. 1), KAUFMASCHINE (ST. 2), DROHNEN-KOPF (ST. 3)
  // =========================================================================
  const shopRigs = {};
  const machineBodyMat = new THREE.MeshStandardMaterial({
    color: '#143326',
    metalness: 0.55,
    roughness: 0.3,
  });
  const machineGlassMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0284c7',
    emissiveIntensity: 0.75,
    roughness: 0.12,
    metalness: 0.3,
  });
  const scannerLaserMat = new THREE.MeshStandardMaterial({
    color: '#4ade80',
    emissive: '#22c55e',
    emissiveIntensity: 2.0,
  });
  const stage3HaloMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    emissive: '#eab308',
    emissiveIntensity: 1.6,
    metalness: 0.8,
    roughness: 0.18,
  });
  const bufferTrayGeo = new THREE.BoxGeometry(0.95, 0.08, 0.95);
  const BUFFER_MAX_BUNDLES = 30;
  const machineChassisGeo = new THREE.BoxGeometry(0.92, 1.32, 0.72);
  const machineVisorGeo = new THREE.BoxGeometry(0.74, 0.34, 0.08);
  const scannerBarGeo = new THREE.BoxGeometry(0.68, 0.04, 0.09);
  const haloGeo = new THREE.TorusGeometry(0.36, 0.04, 8, 22);
  const bufDummy = new THREE.Object3D();

  for (const belt of allBelts) {
    if (!belt.shopId) continue;
    const endPt = belt.points[belt.points.length - 1];
    const prevPt = belt.points[belt.points.length - 2] ?? endPt;
    const dirYaw = Math.atan2(endPt[0] - prevPt[0], endPt[1] - prevPt[1]);

    const rigGroup = new THREE.Group();
    rigGroup.position.set(endPt[0], belt.y, endPt[1]);
    rigGroup.rotation.y = dirYaw;
    rigGroup.visible = false;

    // Stufe 1: Puffer-Ablage + gepackte 3D-Geldbündel (30 einzelne Bündel in 5 Lagen – kein gestretchter Block!)
    const tray = new THREE.Mesh(bufferTrayGeo, chromeMat);
    tray.position.set(0, 0.04, -0.58);
    const bufferStack = new THREE.InstancedMesh(packedBundleGeo, bundleMaterials, BUFFER_MAX_BUNDLES);
    bufferStack.position.set(0, 0.08, -0.58);
    let biIdx = 0;
    for (let layer = 0; layer < 5; layer++) {
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 2; col++) {
          bufDummy.position.set(
            -0.2 + col * 0.4 + (layer % 2 ? 0.014 : -0.014),
            0.045 + layer * 0.086,
            -0.24 + row * 0.24,
          );
          bufDummy.rotation.set(0, ((col + row + layer) % 3 - 1) * 0.05, 0);
          bufDummy.updateMatrix();
          bufferStack.setMatrixAt(biIdx++, bufDummy.matrix);
        }
      }
    }
    bufferStack.instanceMatrix.needsUpdate = true;
    bufferStack.count = 0;
    bufferStack.visible = false;
    rigGroup.add(tray, bufferStack);

    // Stufe 2: 3D-Kaufmaschine am Band-Ende mit animiertem Scanner-Balken!
    const machineGroup = new THREE.Group();
    machineGroup.position.set(0, 0, 0.18);
    machineGroup.visible = false;
    const chassis = new THREE.Mesh(machineChassisGeo, machineBodyMat);
    chassis.position.set(0, 0.66, 0);
    const topCap = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.1, 0.78), goldMat);
    topCap.position.set(0, 1.35, 0);
    const visor = new THREE.Mesh(machineVisorGeo, machineGlassMat);
    visor.position.set(0, 0.92, -0.35);
    const scanner = new THREE.Mesh(scannerBarGeo, scannerLaserMat);
    scanner.position.set(0, 0.92, -0.37);
    machineGroup.add(chassis, topCap, visor, scanner);
    rigGroup.add(machineGroup);

    // Stufe 3: Leuchtender Vollautomatik-Drohnen-Empfänger oben auf der Kaufmaschine!
    const stage3Group = new THREE.Group();
    stage3Group.position.set(0, 1.72, 0.18);
    stage3Group.visible = false;
    const halo = new THREE.Mesh(haloGeo, stage3HaloMat);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), scannerLaserMat);
    stage3Group.add(halo, orb);
    rigGroup.add(stage3Group);

    root.add(rigGroup);
    shopRigs[belt.shopId] = {
      rigGroup,
      bufferStack,
      machineGroup,
      scanner,
      stage3Group,
      halo,
      orb,
    };
  }

  // Alle ~30 Förderband-Kisten als EIN einziges InstancedMesh (spart ~180 Draw Calls + ~30 Shadow-Draws!)
  const cratesInstanced = new THREE.InstancedMesh(crateGeo, bundleMaterials, Math.max(1, totalCrateSlots));
  cratesInstanced.frustumCulled = false;
  cratesInstanced.castShadow = false;
  cratesInstanced.receiveShadow = true;
  cratesInstanced.count = 0;
  root.add(cratesInstanced);
  const crateDummy = new THREE.Object3D();
  const scratchSample = { x: 0, z: 0, yaw: 0 };
  const scratchDronePos = new THREE.Vector3();
  const scratchElevTopOrigin = new THREE.Vector3(0, WORLD_CONFIG.floor2Y + 1.4, -20.5);

  // =========================================================================
  // 3. STUFE 4 (VOLLAUTOMATIK): ÜBERKOPF-ROHRPOST-PIPELINE & 6 GELD-DROHNEN!
  // =========================================================================
  const fullAutoGroup = new THREE.Group();
  fullAutoGroup.visible = false;
  root.add(fullAutoGroup);

  const tubeMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#d4a843',
    emissiveIntensity: 0.42,
    transparent: true,
    opacity: 0.34,
    roughness: 0.1,
    metalness: 0.25,
  });

  // Leuchtende Überkopf-Rohrpostbögen vom Geldtransporter quer durch das Atrium nach oben!
  const pipelineArcs = [
    [new THREE.Vector3(-4.2, 2.8, 4.0), new THREE.Vector3(-2.0, 9.2, -16), new THREE.Vector3(0, 9.6, -52.5)],
    [new THREE.Vector3(-4.2, 2.8, 4.0), new THREE.Vector3(6.5, 8.8, -14), new THREE.Vector3(12.2, 7.6, -32.0)],
    [new THREE.Vector3(-4.2, 2.8, 4.0), new THREE.Vector3(-7.0, 8.8, -16), new THREE.Vector3(-12.2, 7.6, -38.0)],
  ];
  const pipelineCurves = pipelineArcs.map((pts) => new THREE.CatmullRomCurve3(pts));
  for (const curve of pipelineCurves) {
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.22, 10, false), tubeMat);
    fullAutoGroup.add(tube);
  }

  // Stufe 3 Funktions-Visual: 3D-Van-Ansaugbrücke / Förderportal direkt am Geldtransporter!
  const vanIntakePortal = new THREE.Group();
  vanIntakePortal.position.set(-2.5, 0, 2.2);
  vanIntakePortal.rotation.y = -0.58;
  const intakePostGeo = new THREE.BoxGeometry(0.14, 1.65, 0.18);
  const intakeL = new THREE.Mesh(intakePostGeo, hopperFrameMat);
  intakeL.position.set(-0.78, 0.82, 0);
  const intakeR = new THREE.Mesh(intakePostGeo, hopperFrameMat);
  intakeR.position.set(0.78, 0.82, 0);
  const intakeBeam = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.18, 0.24), goldMat);
  intakeBeam.position.set(0, 1.68, 0);
  const intakeGlow = new THREE.Mesh(
    new THREE.TorusGeometry(0.54, 0.04, 8, 24),
    new THREE.MeshStandardMaterial({
      color: '#4ade80',
      emissive: '#22c55e',
      emissiveIntensity: 1.6,
    }),
  );
  intakeGlow.position.set(0, 0.88, 0);
  vanIntakePortal.add(intakeL, intakeR, intakeBeam, intakeGlow);
  fullAutoGroup.add(vanIntakePortal);

  // Stufe 4 Funktions-Visual: Rotierende Quanten-Transfer-Ringe über Hub, Aufzug & Van-Brücke!
  const quantumGroup = new THREE.Group();
  quantumGroup.visible = false;
  const quantumRingMat = new THREE.MeshStandardMaterial({
    color: '#c084fc',
    emissive: '#a855f7',
    emissiveIntensity: 1.8,
    metalness: 0.7,
    roughness: 0.15,
  });
  const quantumRings = [];
  for (const [qx, qy, qz, radius] of [
    [0, 2.25, -4.2, 0.92],
    [0, WORLD_CONFIG.floor2Y + 2.4, -19.65, 1.15],
    [-2.5, 2.35, 2.2, 0.95],
  ]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.045, 10, 28), quantumRingMat);
    ring.position.set(qx, qy, qz);
    quantumGroup.add(ring);
    quantumRings.push(ring);
  }
  root.add(quantumGroup);

  // 6 autonome 3D-Geld-Drohnen mit 4 rotierenden Rotoren & hängender Huebenthaler-Kiste!
  const droneBodyMat = new THREE.MeshStandardMaterial({ color: '#14422f', metalness: 0.65, roughness: 0.25 });
  const rotorMat = new THREE.MeshStandardMaterial({ color: '#d4a843', metalness: 0.85, roughness: 0.2 });
  const droneHullGeo = new THREE.CylinderGeometry(0.32, 0.26, 0.16, 14);
  const droneArmGeo = new THREE.BoxGeometry(0.56, 0.05, 0.05);
  const droneBladeGeo = new THREE.BoxGeometry(0.34, 0.02, 0.06);
  const dronePayloadGeo = new THREE.BoxGeometry(0.34, 0.082, 0.19);
  const drones = [];
  const dronePayloadMeshes = [];
  for (let i = 0; i < 6; i++) {
    const drone = new THREE.Group();
    const hull = new THREE.Mesh(droneHullGeo, droneBodyMat);
    drone.add(hull);
    const rotors = [];
    for (const [rx, rz] of [
      [-0.42, -0.42],
      [0.42, -0.42],
      [-0.42, 0.42],
      [0.42, 0.42],
    ]) {
      const arm = new THREE.Mesh(droneArmGeo, chromeMat);
      arm.position.set(rx * 0.5, 0, rz * 0.5);
      arm.rotation.y = Math.atan2(rz, rx);
      const blade = new THREE.Mesh(droneBladeGeo, rotorMat);
      blade.position.set(rx, 0.1, rz);
      drone.add(arm, blade);
      rotors.push(blade);
    }
    // 2 gestapelte echte Geldbündel unter jeder Drohne!
    for (let pi = 0; pi < 2; pi++) {
      const payload = new THREE.Mesh(dronePayloadGeo, bundleMaterials);
      payload.position.y = -0.17 - pi * 0.086;
      payload.rotation.y = pi * 0.06;
      drone.add(payload);
      dronePayloadMeshes.push(payload);
    }

    fullAutoGroup.add(drone);
    drones.push({
      mesh: drone,
      rotors,
      curveIdx: i % pipelineCurves.length,
      t: (i / 6) % 1,
      dir: i % 2 === 0 ? 1 : -1,
    });
  }

  // Elevator state machine: 'loading' -> 'ascending' -> 'unloading' -> 'descending'
  let elevState = 'loading';
  let elevTimer = 0;
  let elevY = 0.08;
  let animTime = 0;
  let feedActivityTimer = 0;
  let deliveryPopupAccum = 0;
  let deliveryPopupTimer = 0;
  let lastBillSizeLevel = -1;

  const elevatorWorldCenter = new THREE.Vector3(0, 1.2, -19.65);
  const beltHubWorldCenter = new THREE.Vector3(
    WORLD_CONFIG.beltUnloadZone.x,
    0.5,
    WORLD_CONFIG.beltUnloadZone.z,
  );
  const elevTargetScratch = new THREE.Vector3();

  function notifyManualFeed() {
    feedActivityTimer = 3.2;
  }

  function reset() {
    elevState = 'loading';
    elevTimer = 0;
    elevY = 0.08;
    feedActivityTimer = 0;
    car.position.y = elevY;
    palletInst.visible = false;
    palletInst.count = 0;
    fullAutoGroup.visible = false;
    quantumGroup.visible = false;
    beltHubGroup.visible = false;
    cratesInstanced.count = 0;
    deliveryPopupAccum = 0;
    deliveryPopupTimer = 0;
    for (const b of allBelts) {
      b.built.group.visible = false;
    }
    for (const j of junctions) {
      j.built.group.visible = false;
    }
    repaintFloorMask();
    for (const rig of Object.values(shopRigs)) {
      rig.rigGroup.visible = false;
      rig.bufferStack.visible = false;
      rig.bufferStack.count = 0;
      rig.machineGroup.visible = false;
      rig.stage3Group.visible = false;
    }
  }

  function update(
    dt,
    {
      stats,
      unlockedShopIds,
      billSizeLevel,
      activeZoneId,
      onDeliverFX,
      spentThisTick = 0,
      shopAutomation = null,
      shopBuffers = null,
      permUpgrades = null,
    },
  ) {
    animTime += dt;
    if (feedActivityTimer > 0) {
      feedActivityTimer = Math.max(0, feedActivityTimer - dt);
    }
    if (billSizeLevel !== lastBillSizeLevel) {
      lastBillSizeLevel = billSizeLevel;
      const billStyle = getBillStyle(billSizeLevel);
      bundleMaterials = getSharedCashBundleMaterials(billStyle);
      cratesInstanced.material = bundleMaterials;
      palletInst.material = bundleMaterials;
      for (const rig of Object.values(shopRigs)) {
        rig.bufferStack.material = bundleMaterials;
      }
      for (const pm of dronePayloadMeshes) {
        pm.material = bundleMaterials;
      }
    }

    const beltsActive = Boolean(stats?.beltsActive);
    const elevatorActive = Boolean(stats?.elevatorActive);
    const fullAutoActive = Boolean(stats?.fullAutoActive);
    const quantumActive = Boolean(stats?.quantumActive);
    const speedMult = stats?.speedMult ?? 1;
    // Geldkisten & Aufzug transportieren NUR Geld, wenn entweder Vollautomatik (Stufe 3+) aktiv ist
    // ODER der Spieler in der Teilautomatik (Stufe 1–2) gerade Bargeld eingeworfen hat!
    const hasCashFlow = fullAutoActive || feedActivityTimer > 0;

    // Stufe 1: Band-Einwurfstation & Sortier-Torbogen
    beltHubGroup.visible = beltsActive;
    if (beltsActive) {
      const inBeltZone = activeZoneId === 'belt';
      beltInner.rotation.z += dt * (inBeltZone ? 4.4 : hasCashFlow ? 2.2 : 0.7);
      const hubColor = quantumActive
        ? '#c084fc'
        : fullAutoActive
          ? '#facc15'
          : inBeltZone || hasCashFlow
            ? '#4ade80'
            : '#38bdf8';
      beltOuter.material.color.set(hubColor);
      beltFill.material.color.set(hubColor);
      beltFill.material.opacity = inBeltZone ? 0.36 : 0.14 + Math.sin(animTime * 4) * 0.04;
      hopperArchLedMat.color.set(hubColor);
      hopperArchLedMat.emissive.set(hubColor);
    }

    // Stufe 4: Quanten-Transfer-Ringe animieren
    quantumGroup.visible = quantumActive;
    if (quantumActive) {
      for (let qi = 0; qi < quantumRings.length; qi++) {
        quantumRings[qi].rotation.x = Math.PI * 0.35 + Math.sin(animTime * 2.2 + qi) * 0.35;
        quantumRings[qi].rotation.y += dt * (2.4 + qi * 0.45);
      }
    }

    // Stufe 3 Vollautomatik: Van-Ansaugportal, Rohrpost & fliegende Geld-Drohnen animieren!
    fullAutoGroup.visible = fullAutoActive;
    if (fullAutoActive) {
      intakeGlow.rotation.z += dt * (quantumActive ? 4.8 : 2.6);
      const droneSpeed = (quantumActive ? 0.32 : 0.24) * speedMult;
      for (const d of drones) {
        d.t += dt * droneSpeed * d.dir;
        if (d.t >= 1) {
          d.t = 1;
          d.dir = -1;
          if (onDeliverFX && stats.targetShop && SHOP_LAYOUTS[stats.targetShop.id]) {
            onDeliverFX(d.mesh.position, SHOP_LAYOUTS[stats.targetShop.id].counterTarget, stats.targetShop);
          }
        } else if (d.t <= 0) {
          d.t = 0;
          d.dir = 1;
        }
        const curve = pipelineCurves[d.curveIdx];
        curve.getPointAt(THREE.MathUtils.clamp(d.t, 0, 1), scratchDronePos);
        d.mesh.position.set(
          scratchDronePos.x,
          scratchDronePos.y - 0.55 + Math.sin(animTime * 4 + d.curveIdx) * 0.15,
          scratchDronePos.z,
        );
        for (const r of d.rotors) {
          r.rotation.y += dt * 26;
        }
      }
    }

    // Update Auto-Unload Pad visual state
    const inZone = activeZoneId === 'elevator';
    unloadInner.rotation.z += dt * (elevatorActive ? (inZone ? 4.2 : 1.3) : 0.25);
    unloadOuter.material.color.set(elevatorActive ? '#4ade80' : '#facc15');
    unloadOuter.material.opacity = elevatorActive ? 0.92 : 0.28;
    unloadFill.material.color.set(elevatorActive ? '#4ade80' : '#facc15');
    unloadFill.material.opacity = elevatorActive
      ? inZone
        ? 0.4
        : 0.16 + Math.sin(animTime * 4) * 0.05
      : 0.06;

    // Update Glass Elevator Car animation (fährt aktiv bei Vollautomatik ODER manuellem Einwurf!)
    const elevatorRunning = elevatorActive && hasCashFlow;
    shaftLedMat.emissive.set(elevatorRunning ? '#4ade80' : elevatorActive ? '#facc15' : '#38bdf8');
    shaftLedMat.emissiveIntensity = elevatorRunning ? 1.65 : elevatorActive ? 0.85 : 0.3;
    carLightMat.emissiveIntensity = elevatorRunning ? 1.85 : elevatorActive ? 0.9 : 0.45;

    if (!elevatorRunning) {
      elevY = THREE.MathUtils.lerp(elevY, 0.08, Math.min(1, dt * 4));
      car.position.y = elevY;
      palletInst.visible = false;
      palletInst.count = 0;
      elevState = 'loading';
      elevTimer = 0;
    } else {
      const topY = WORLD_CONFIG.floor2Y + 0.08;
      const travelSpeed = 3.2 * speedMult;
      const dwellTime = Math.max(0.35, 0.75 / speedMult);

      if (elevState === 'loading') {
        elevY = 0.08;
        palletInst.visible = true;
        elevTimer += dt;
        const fillRatio = THREE.MathUtils.clamp(elevTimer / dwellTime, 0.1, 1);
        palletInst.count = Math.max(1, Math.min(ELEV_BUNDLE_COUNT, Math.ceil(fillRatio * ELEV_BUNDLE_COUNT)));
        if (elevTimer >= dwellTime) {
          elevTimer = 0;
          palletInst.count = ELEV_BUNDLE_COUNT;
          elevState = 'ascending';
        }
      } else if (elevState === 'ascending') {
        palletInst.visible = true;
        palletInst.count = ELEV_BUNDLE_COUNT;
        elevY += travelSpeed * dt;
        if (elevY >= topY) {
          elevY = topY;
          elevTimer = 0;
          elevState = 'unloading';
          if (onDeliverFX && stats.targetShop && SHOP_LAYOUTS[stats.targetShop.id]) {
            onDeliverFX(scratchElevTopOrigin, SHOP_LAYOUTS[stats.targetShop.id].counterTarget, stats.targetShop);
          }
        }
      } else if (elevState === 'unloading') {
        elevY = topY;
        elevTimer += dt;
        const drainRatio = THREE.MathUtils.clamp(1 - elevTimer / dwellTime, 0, 1);
        palletInst.count = Math.max(0, Math.ceil(drainRatio * ELEV_BUNDLE_COUNT));
        palletInst.visible = palletInst.count > 0;
        if (elevTimer >= dwellTime) {
          elevTimer = 0;
          palletInst.visible = false;
          palletInst.count = 0;
          elevState = 'descending';
        }
      } else if (elevState === 'descending') {
        palletInst.visible = false;
        palletInst.count = 0;
        elevY -= travelSpeed * 1.15 * dt;
        if (elevY <= 0.08) {
          elevY = 0.08;
          elevTimer = 0;
          elevState = 'loading';
        }
      }
      car.position.y = elevY;
    }

    // Update Conveyor Belts & Instanced Gliding Cash Crates + Pro-Laden 3D-Visuals (Stufe 1/2/3!)
    const beltMoveSpeed = (hasCashFlow ? 3.6 : 0.75) * speedMult;
    const beltDelta = dt * beltMoveSpeed * 0.42;
    if (beltsActive) egBeltTex.offset.y -= beltDelta;
    if (elevatorActive) ogBeltTex.offset.y -= beltDelta;

    const shopVis = {};
    for (const shop of SHOPS) {
      const floorActive = shop.floor === 1 ? beltsActive : elevatorActive;
      shopVis[shop.id] =
        floorActive &&
        unlockedShopIds.includes(shop.id) &&
        (shopAutomation?.[shop.id]?.stage1Level ?? 0) >= 1;
    }
    const anyOgBeltVis = Boolean(shopVis.supercar || shopVis.island || shopVis.space);

    // Bündige Glas-Weichen-Kammern & dynamische Seitenwände synchronisieren
    for (const j of junctions) {
      const state = computeJunctionOpenSides(j.id, shopVis);
      j.built.group.visible = state.visible;
      if (!state.visible) continue;
      for (const dir of ['north', 'south', 'east', 'west']) {
        j.built.sides[dir].visible = !state[dir];
        j.built.arrows[dir].visible = Boolean(state[dir] && dir !== 'south');
      }
      j.built.turntableGroup.rotation.y += dt * (hasCashFlow ? 2.4 : 0.45) * speedMult;
    }

    let activeCrateCount = 0;
    for (let bi = 0; bi < allBelts.length; bi++) {
      const belt = allBelts[bi];
      const shopAuto = belt.shopId ? shopAutomation?.[belt.shopId] : null;
      const s1 = shopAuto?.stage1Level ?? 0;
      const s2 = shopAuto?.stage2Level ?? 0;
      const s3 = shopAuto?.stage3Level ?? 0;

      let visible = false;
      if (belt.fullAutoOnly) {
        visible = fullAutoActive;
      } else if (belt.id === 'hubToElevator') {
        visible = elevatorActive && anyOgBeltVis;
      } else if (Array.isArray(belt.trunkFor)) {
        visible = belt.trunkFor.some((id) => shopVis[id]);
      } else if (belt.shopId) {
        visible = Boolean(shopVis[belt.shopId]);
      }
      belt.built.group.visible = visible;

      // Pro-Laden 3D-Puffer (St. 1), 3D-Kaufmaschine (St. 2) & Drohnen-Empfänger (St. 3) synchronisieren
      if (belt.shopId && shopRigs[belt.shopId]) {
        const rig = shopRigs[belt.shopId];
        rig.rigGroup.visible = visible;
        if (visible) {
          const shopObj = SHOPS.find((s) => s.id === belt.shopId);
          const bufAmt = shopBuffers?.[belt.shopId] ?? 0;
          const bufLv = shopAuto?.bufferLevel ?? 0;
          const bufCap = shopObj ? getShopBufferCapacity(shopObj, s1, permUpgrades, bufLv) : 1;
          const bufRatio = bufCap > 0 ? THREE.MathUtils.clamp(bufAmt / bufCap, 0, 1) : 0;
          const visibleBundles = bufAmt > 0.05 ? Math.max(1, Math.min(BUFFER_MAX_BUNDLES, Math.ceil(bufRatio * BUFFER_MAX_BUNDLES))) : 0;
          rig.bufferStack.visible = visibleBundles > 0;
          rig.bufferStack.count = visibleBundles;

          const hasMachine = s2 >= 1;
          rig.machineGroup.visible = hasMachine;
          if (hasMachine) {
            const activeMachine = bufAmt > 0.05 || (fullAutoActive && s3 >= 1);
            rig.scanner.position.y =
              0.92 + Math.sin(animTime * (activeMachine ? 9.5 : 2.2)) * 0.12;
          }

          const hasStage3 = Boolean(stats?.fullAutoInfra && s2 >= 1 && s3 >= 1);
          rig.stage3Group.visible = hasStage3;
          if (hasStage3) {
            rig.halo.rotation.y += dt * 3.2;
            rig.halo.rotation.x = Math.PI * 0.35 + Math.sin(animTime * 2.5) * 0.25;
            rig.orb.rotation.y -= dt * 4.0;
          }
        }
      }

      const beltHasFlow =
        belt.shopId && stats?.fullAutoInfra && s3 >= 1
          ? true
          : hasCashFlow;
      if (!visible || !beltHasFlow) continue;
      for (let ci = 0; ci < belt.crates.length; ci++) {
        const crate = belt.crates[ci];
        crate.dist += beltMoveSpeed * dt;
        if (crate.dist >= belt.built.totalLength) {
          crate.dist -= belt.built.totalLength;
        }
        belt.built.samplePoint(crate.dist, scratchSample);
        crateDummy.position.set(scratchSample.x, belt.crateY, scratchSample.z);
        crateDummy.rotation.set(0, scratchSample.yaw, 0);
        crateDummy.updateMatrix();
        cratesInstanced.setMatrixAt(activeCrateCount, crateDummy.matrix);
        activeCrateCount += 1;
      }
    }
    cratesInstanced.count = activeCrateCount;
    repaintFloorMask();
    if (activeCrateCount > 0) {
      cratesInstanced.instanceMatrix.needsUpdate = true;
    }

    // Periodic delivery popup accumulation für Kaufmaschinen (St. 2) & Vollautomatik (St. 3)
    if (spentThisTick > 0) {
      deliveryPopupTimer += dt;
      deliveryPopupAccum += spentThisTick;
    }
  }

  function consumeDeliveryPopup() {
    if (deliveryPopupTimer < 1.15 || deliveryPopupAccum <= 0) return 0;
    const amt = deliveryPopupAccum;
    deliveryPopupAccum = 0;
    deliveryPopupTimer = 0;
    return amt;
  }

  // Schneidet die Erdgeschoss-Förderkanäle per Alpha-Maske aus dem Marmorboden (nur dort, wo gerade ein Tunnel sichtbar ist)
  const FLOOR_W = 29;
  const FLOOR_D = 68;
  const FLOOR_CENTER_Z = -21;
  let floorMaskCanvas = null;
  let floorMaskTex = null;
  let floorMaskKey = '';

  function repaintFloorMask() {
    if (!floorMaskCanvas) return;
    const visibleBelts = allBelts.filter((b) => !b.isUpper && b.built.group.visible);
    const visibleJunctions = junctions.filter((j) => !j.isUpper && j.built.group.visible);
    const key = [
      ...visibleBelts.map((b) => b.id),
      ...visibleJunctions.map((j) => j.id),
    ].join('|');
    if (key === floorMaskKey) return;
    floorMaskKey = key;
    const ctx = floorMaskCanvas.getContext('2d');
    const w = floorMaskCanvas.width;
    const h = floorMaskCanvas.height;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#000000';
    ctx.fillStyle = '#000000';
    ctx.lineWidth = CHANNEL_HALF_WIDTH * 2 * MASK_PX_PER_M;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'butt';
    for (const b of visibleBelts) {
      ctx.beginPath();
      b.built.pts.forEach(([x, z], i) => {
        const px = ((x + FLOOR_W / 2) / FLOOR_W) * w;
        const pz = ((z - FLOOR_CENTER_Z + FLOOR_D / 2) / FLOOR_D) * h;
        if (i === 0) ctx.moveTo(px, pz);
        else ctx.lineTo(px, pz);
      });
      ctx.stroke();
    }
    // Weichen-Kammern bündig aus dem Marmorboden ausschneiden
    const halfPxX = (CHANNEL_HALF_WIDTH / FLOOR_W) * w;
    const halfPxZ = (CHANNEL_HALF_WIDTH / FLOOR_D) * h;
    for (const j of visibleJunctions) {
      const px = ((j.x + FLOOR_W / 2) / FLOOR_W) * w;
      const pz = ((j.z - FLOOR_CENTER_Z + FLOOR_D / 2) / FLOOR_D) * h;
      ctx.fillRect(px - halfPxX, pz - halfPxZ, halfPxX * 2, halfPxZ * 2);
    }
    floorMaskTex.needsUpdate = true;
  }

  function carveGroundFloor(floorMesh) {
    const mat = floorMesh?.material;
    if (!mat || floorMaskCanvas) return;
    floorMaskCanvas = document.createElement('canvas');
    floorMaskCanvas.width = Math.round(FLOOR_W * MASK_PX_PER_M);
    floorMaskCanvas.height = Math.round(FLOOR_D * MASK_PX_PER_M);
    floorMaskTex = new THREE.CanvasTexture(floorMaskCanvas);
    floorMaskTex.minFilter = THREE.LinearFilter;
    floorMaskTex.generateMipmaps = false;
    mat.alphaMap = floorMaskTex;
    mat.alphaTest = 0.5;
    mat.needsUpdate = true;
    floorMaskKey = '\u0000';
    repaintFloorMask();
  }

  return {
    reset,
    update,
    carveGroundFloor,
    notifyManualFeed,
    consumeDeliveryPopup,
    getBeltTargetPos() {
      return beltHubWorldCenter;
    },
    getElevatorTargetPos() {
      return elevTargetScratch.copy(elevatorWorldCenter).setY(Math.max(1.1, elevY + 0.9));
    },
  };
}
