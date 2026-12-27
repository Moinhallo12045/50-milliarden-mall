import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createCashBundleBoxGeometry, getSharedCashBundleMaterials } from './cashVisuals.js';
import { SHOPS, getBillStyle, getFunnelBufferCapacity, getShopBufferCapacity } from './economy.js';
import { batchStaticSubtree } from './meshBatcher.js';
import { SHOP_LAYOUTS, WORLD_CONFIG } from './world.js';

const SHOP_BY_ID = new Map(SHOPS.map((s) => [s.id, s]));

function makeConveyorBeltTexture(accentHex = '#38bdf8') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 512);

  // Dezente dunkle Gummilatten
  ctx.fillStyle = '#1e293b';
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(20, y, 216, 20);
  }

  // Klare Seiten-Leuchtstreifen
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 14, 512);
  ctx.fillRect(242, 0, 14, 512);

  // Gestochen scharfe, symmetrische Chevrons (zeigen nach V=1 = Laufrichtung)
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let y = 84; y < 512; y += 170) {
    ctx.beginPath();
    ctx.moveTo(56, y + 28);
    ctx.lineTo(128, y - 36);
    ctx.lineTo(200, y + 28);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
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

function computeBisectorRightNormal(pts, i) {
  const n = pts.length;
  const hasPrev = i > 0;
  const hasNext = i < n - 1;
  let tx1 = 0;
  let tz1 = 0;
  let tx2 = 0;
  let tz2 = 0;
  if (hasPrev) {
    const dx = pts[i][0] - pts[i - 1][0];
    const dz = pts[i][1] - pts[i - 1][1];
    const len = Math.hypot(dx, dz) || 1;
    tx1 = dx / len;
    tz1 = dz / len;
  }
  if (hasNext) {
    const dx = pts[i + 1][0] - pts[i][0];
    const dz = pts[i + 1][1] - pts[i][1];
    const len = Math.hypot(dx, dz) || 1;
    tx2 = dx / len;
    tz2 = dz / len;
  }
  let tx = hasPrev && hasNext ? tx1 + tx2 : hasNext ? tx2 : tx1;
  let tz = hasPrev && hasNext ? tz1 + tz2 : hasNext ? tz2 : tz1;
  const len = Math.hypot(tx, tz) || 1;
  tx /= len;
  tz /= len;
  // Rechts-Normale in XZ-Ebene
  const rx = -tz;
  const rz = tx;
  let miter = 1;
  if (hasPrev && hasNext) {
    const segNx = -tz1;
    const segNz = tx1;
    const denom = Math.max(0.72, rx * segNx + rz * segNz);
    miter = Math.min(1.25, 1 / denom);
  }
  return [rx * miter, rz * miter];
}

export function buildRibbonStripGeometry(pts, yTop, halfWidth, height = 0.055, uvScale = 1.35, widthSegs = 4) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  const n = pts.length;
  const segs = Math.max(1, Math.floor(widthSegs));
  const rowVerts = segs + 1;
  const dists = [0];
  for (let i = 1; i < n; i++) {
    dists.push(dists[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }

  const leftPts = [];
  const rightPts = [];
  for (let i = 0; i < n; i++) {
    const [rx, rz] = computeBisectorRightNormal(pts, i);
    leftPts.push([pts[i][0] - rx * halfWidth, pts[i][1] - rz * halfWidth]);
    rightPts.push([pts[i][0] + rx * halfWidth, pts[i][1] + rz * halfWidth]);
  }

  // Oberseite quer in `widthSegs` Streifen unterteilt -> kein diagonaler Pfeil-Knick in engen 90°-Kurven!
  for (let i = 0; i < n; i++) {
    const v = dists[i] / uvScale;
    const lx = leftPts[i][0];
    const lz = leftPts[i][1];
    const dx = rightPts[i][0] - lx;
    const dz = rightPts[i][1] - lz;
    for (let w = 0; w <= segs; w++) {
      const u = w / segs;
      positions.push(lx + dx * u, yTop, lz + dz * u);
      normals.push(0, 1, 0);
      uvs.push(u, v);
    }
  }
  for (let i = 0; i < n - 1; i++) {
    const base = i * rowVerts;
    const nextBase = base + rowVerts;
    for (let w = 0; w < segs; w++) {
      // CCW von oben (+Y) betrachtet -> Normale zeigt exakt nach +Y
      indices.push(base + w, base + w + 1, nextBase + w);
      indices.push(base + w + 1, nextBase + w + 1, nextBase + w);
    }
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
  for (let i = 0; i < pts.length; i++) {
    const [rx, rz] = computeBisectorRightNormal(pts, i);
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

function trimPolylineEnd(pts, trimLen) {
  if (!Array.isArray(pts) || pts.length < 2 || trimLen <= 0) return pts;
  const out = pts.map((p) => [p[0], p[1]]);
  let remaining = trimLen;
  while (out.length > 1 && remaining > 0) {
    const a = out[out.length - 2];
    const b = out[out.length - 1];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len <= remaining + 1e-4) {
      out.pop();
      remaining -= len;
    } else {
      const t = (len - remaining) / len;
      out[out.length - 1] = [a[0] + dx * t, a[1] + dz * t];
      remaining = 0;
    }
  }
  return out;
}

function buildTrackGeometry(
  points,
  floorY,
  beltMat,
  railMat,
  _rollerMat,
  glassCoverMat = null,
  recess = 0,
  trimVisualEnd = 0,
) {
  // Eingelassen (recess > 0): Tunnel liegt `recess` m unter dem Boden, Glasdach bündig im Boden.
  // Sonst: flacher Glas-Tunnel, der um TUNNEL_HEIGHT aus dem Boden ragt.
  const y = floorY - recess;
  const tunnelTop = recess > 0 ? floorY : floorY + TUNNEL_HEIGHT;
  const group = new THREE.Group();
  const { pts } = subdivideRoundedPath(points, 0.9, 14);
  const visualPts = trimVisualEnd > 0 ? trimPolylineEnd(pts, trimVisualEnd) : pts;
  const segments = [];
  let totalLength = 0;

  // Flach im Boden eingelassenes, abgerundetes Förderband mit 4-fach unterteilter Breite für verzerrungsfreie Pfeile!
  const beltGeo = buildRibbonStripGeometry(visualPts, y + 0.008, 0.34, 0.006, 1.35, 4);
  const beltMesh = new THREE.Mesh(beltGeo, beltMat);
  beltMesh.receiveShadow = true;
  group.add(beltMesh);

  // Bündige Chrom-Boden-Einlassleisten links & rechts (keine erhöhten Schienen!)
  for (const side of [-0.365, 0.365]) {
    const railPts = buildOffsetPoints(visualPts, side);
    const railGeo = buildRibbonStripGeometry(railPts, y + 0.014, 0.028, 0.012, 1.35, 1);
    const railMesh = new THREE.Mesh(railGeo, railMat);
    group.add(railMesh);
  }

  // Flacher Glas-Tunnel: dunkle Seitenwände, goldene Randleiste & Glasdach über dem Förderband
  if (glassCoverMat) {
    const { wall, rim } = getTunnelMaterials();
    for (const side of [-0.365, 0.365]) {
      const wallMesh = new THREE.Mesh(
        buildWallStripGeometry(visualPts, side, y, tunnelTop),
        wall,
      );
      group.add(wallMesh);
      const rimPts = buildOffsetPoints(visualPts, side);
      const rimMesh = new THREE.Mesh(
        buildRibbonStripGeometry(rimPts, tunnelTop + 0.004, 0.022, 0.012, 1.35, 1),
        rim,
      );
      group.add(rimMesh);
    }
    const glassGeo = buildRibbonStripGeometry(
      visualPts,
      tunnelTop - (recess > 0 ? 0.002 : 0),
      0.355,
      0.005,
      1.35,
      1,
    );
    const glassMesh = new THREE.Mesh(glassGeo, glassCoverMat);
    glassMesh.renderOrder = 2;
    group.add(glassMesh);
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

  batchStaticSubtree(group, { freezeStatic: true });
  return { group, segments, totalLength, samplePoint, pts, maskPts: visualPts };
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
      [0.0, -3.72],
    ],
  },
  {
    id: 'hubToElevator',
    shopId: null,
    requiresElevator: true,
    y: 0,
    points: [
      [0.0, -4.68],
      [0.0, -18.5],
    ],
  },
  {
    id: 'egRightTrunk',
    shopId: null,
    trunkFor: ['kiosk', 'electronics'],
    y: 0,
    points: [
      [0.56, -4.2],
      [1.62, -4.2],
      [1.62, -0.75],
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
      [-0.56, -4.2],
      [-1.62, -4.2],
      [-1.62, -0.75],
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

  batchStaticSubtree(group, {
    exclude: new Set([turntableGroup, ...Object.values(sides), ...Object.values(arrows)]),
    freezeStatic: true,
  });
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
  const packedBundleGeo = createCashBundleBoxGeometry(0.34, 0.082, 0.19);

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

  batchStaticSubtree(car, {
    exclude: new Set([palletInst]),
    excludeMaterials: new Set([carLightMat]),
    freezeStatic: true,
  });
  batchStaticSubtree(elevatorGroup, {
    exclude: new Set([car]),
    excludeMaterials: new Set([shaftLedMat]),
    freezeStatic: true,
  });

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
    new THREE.RingGeometry(1.12, 1.26, 28),
    new THREE.MeshBasicMaterial({
      color: '#facc15',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55,
    }),
  );
  beltInner.rotation.x = -Math.PI / 2;
  beltInner.position.y = 0.012;

  beltOuter.position.y = 0.01;
  beltFill.position.y = 0.008;

  // Hohler 4-seitiger Einwurf-Trichter mit dunklem Schacht & Gitterstäben (ohne Pfosten in den Bändern!)
  const hopperFrameMat = new THREE.MeshStandardMaterial({
    color: '#143326',
    metalness: 0.48,
    roughness: 0.34,
  });
  const chuteDarkMat = new THREE.MeshStandardMaterial({
    color: '#091410',
    roughness: 0.85,
  });
  const hopperBase = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.14, 1.04), hopperFrameMat);
  hopperBase.position.set(0, 0.07, 0);
  const chuteHole = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.04, 0.74), chuteDarkMat);
  chuteHole.position.set(0, 0.16, 0);
  // 4 separate Messing-Randleisten rund um den offenen Einwurfschacht
  const rimN = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.08, 0.14), goldMat);
  rimN.position.set(0, 0.2, -0.45);
  const rimS = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.08, 0.14), goldMat);
  rimS.position.set(0, 0.2, 0.45);
  const rimW = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.82), goldMat);
  rimW.position.set(-0.59, 0.2, 0);
  const rimE = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.82), goldMat);
  rimE.position.set(0.59, 0.2, 0);
  beltHubGroup.add(hopperBase, chuteHole, rimN, rimS, rimW, rimE);

  // Dezente Einwurf-Gitterstäbe im Schacht
  for (const gx of [-0.28, -0.09, 0.09, 0.28]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.72), chromeMat);
    bar.position.set(gx, 0.19, 0);
    beltHubGroup.add(bar);
  }

  // 4 bündige Tunnel-Übergangsmuffen an allen Ausgängen (Ost/West/Nord/Süd)
  for (const [mx, mz, mw, md] of [
    [-0.66, 0, 0.14, 0.82],
    [0.66, 0, 0.14, 0.82],
    [0, -0.54, 0.82, 0.14],
    [0, 0.54, 0.82, 0.14],
  ]) {
    const collar = new THREE.Mesh(new THREE.BoxGeometry(mw, 0.1, md), hopperFrameMat);
    collar.position.set(mx, 0.05, mz);
    const collarRim = new THREE.Mesh(new THREE.BoxGeometry(mw + 0.02, 0.025, md + 0.02), goldMat);
    collarRim.position.set(mx, 0.105, mz);
    beltHubGroup.add(collar, collarRim);
  }

  // 4 schlanke Eckstreben komplett außerhalb aller Bänder + schwebendes LED-Portal-Dach
  const hopperArchLedMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#38bdf8',
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });
  for (const [px, pz] of [
    [-0.64, -0.52],
    [0.64, -0.52],
    [-0.64, 0.52],
    [0.64, 0.52],
  ]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.32, 8), chromeMat);
    post.position.set(px, 0.66, pz);
    beltHubGroup.add(post);
  }
  const hopperArchBar = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.09, 1.16), hopperFrameMat);
  hopperArchBar.position.set(0, 1.36, 0);
  const hopperArchLed = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.045, 0.96), hopperArchLedMat);
  hopperArchLed.position.set(0, 1.3, 0);

  // Sichtbarer 3D-Trichter-Puffer (30 gepackte Geldbündel in 5 Lagen über den Gitterstäben)
  const FUNNEL_MAX_BUNDLES = 30;
  const funnelBufferStack = new THREE.InstancedMesh(
    packedBundleGeo,
    bundleMaterials,
    FUNNEL_MAX_BUNDLES,
  );
  const funnelBufDummy = new THREE.Object3D();
  let funnelBiIdx = 0;
  for (let layer = 0; layer < 5; layer++) {
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 2; col++) {
        funnelBufDummy.position.set(
          -0.2 + col * 0.4 + (layer % 2 ? 0.014 : -0.014),
          0.235 + layer * 0.086,
          -0.22 + row * 0.22,
        );
        funnelBufDummy.rotation.set(0, ((col + row + layer) % 3 - 1) * 0.05, 0);
        funnelBufDummy.updateMatrix();
        funnelBufferStack.setMatrixAt(funnelBiIdx++, funnelBufDummy.matrix);
      }
    }
  }
  funnelBufferStack.instanceMatrix.needsUpdate = true;
  funnelBufferStack.frustumCulled = false;
  funnelBufferStack.castShadow = false;
  funnelBufferStack.count = 0;
  funnelBufferStack.visible = false;

  // Trichter-Ausbaustufen: Lv. 2+ Turbinen & Einlauf-Flügel, Lv. 4+ Verteiler-Krone & LED-Säulen
  const hopperTier2Group = new THREE.Group();
  hopperTier2Group.visible = false;
  for (const sx of [-0.78, 0.78]) {
    const turbine = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.56, 10), hopperFrameMat);
    turbine.rotation.x = Math.PI / 2;
    turbine.position.set(sx, 0.34, 0);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.76), goldMat);
    wing.position.set(sx * 0.94, 0.25, 0);
    wing.rotation.z = sx < 0 ? -0.45 : 0.45;
    hopperTier2Group.add(turbine, wing);
  }
  batchStaticSubtree(hopperTier2Group, { freezeStatic: true });

  const hopperTier4Group = new THREE.Group();
  hopperTier4Group.visible = false;
  const crownBase = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 1.28), goldMat);
  crownBase.position.set(0, 1.46, 0);
  hopperTier4Group.add(crownBase);
  for (const [px, pz] of [
    [-0.64, -0.52],
    [0.64, -0.52],
    [-0.64, 0.52],
    [0.64, 0.52],
  ]) {
    const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(0.025, 1.0, 0.025), hopperArchLedMat);
    ledStrip.position.set(px, 0.68, pz);
    hopperTier4Group.add(ledStrip);
  }
  const hopperCrownSpinner = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.036, 5, 12), goldMat);
  hopperCrownSpinner.position.set(0, 1.72, 0);
  hopperTier4Group.add(hopperCrownSpinner);
  batchStaticSubtree(hopperTier4Group, {
    exclude: new Set([hopperCrownSpinner]),
    excludeMaterials: new Set([hopperArchLedMat]),
    freezeStatic: true,
  });

  beltHubGroup.add(
    beltOuter,
    beltFill,
    beltInner,
    hopperArchBar,
    hopperArchLed,
    funnelBufferStack,
    hopperTier2Group,
    hopperTier4Group,
  );
  batchStaticSubtree(beltHubGroup, {
    exclude: new Set([
      beltOuter,
      beltFill,
      beltInner,
      hopperArchLed,
      funnelBufferStack,
      hopperTier2Group,
      hopperTier4Group,
    ]),
    freezeStatic: true,
  });
  root.add(beltHubGroup);

  // Trichter-Zubringer-Rohrpost (Van → Einwurf-Trichter, sichtbar ab funnelFeeder >= 1)
  const feederPipeGroup = new THREE.Group();
  feederPipeGroup.visible = false;
  const feederCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.0, 1.85, 3.0),
    new THREE.Vector3(-1.4, 3.15, -0.5),
    new THREE.Vector3(0, 1.52, -4.2),
  ]);
  const feederPipeMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    emissive: '#0ea5e9',
    emissiveIntensity: 0.32,
    transparent: true,
    opacity: 0.34,
    roughness: 0.1,
    metalness: 0.25,
  });
  const feederPipeMesh = new THREE.Mesh(
    new THREE.TubeGeometry(feederCurve, 14, 0.16, 6, false),
    feederPipeMat,
  );
  feederPipeGroup.add(feederPipeMesh);
  for (const tCol of [0.06, 0.94]) {
    const pt = feederCurve.getPointAt(tCol);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.032, 5, 10), goldMat);
    collar.position.copy(pt);
    feederPipeGroup.add(collar);
  }
  const feederBoostCollars = new THREE.Group();
  feederBoostCollars.visible = false;
  for (const tCol of [0.3, 0.5, 0.7]) {
    const pt = feederCurve.getPointAt(tCol);
    const boostRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 5, 10), goldMat);
    boostRing.position.copy(pt);
    feederBoostCollars.add(boostRing);
  }
  batchStaticSubtree(feederBoostCollars, { freezeStatic: true });
  feederPipeGroup.add(feederBoostCollars);
  const FEEDER_CAPSULE_COUNT = 4;
  const feederCapsulesInst = new THREE.InstancedMesh(
    packedBundleGeo,
    bundleMaterials,
    FEEDER_CAPSULE_COUNT,
  );
  feederCapsulesInst.frustumCulled = false;
  feederCapsulesInst.castShadow = false;
  feederPipeGroup.add(feederCapsulesInst);
  const feederCapDummy = new THREE.Object3D();
  const feederCapPos = new THREE.Vector3();
  root.add(feederPipeGroup);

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
      const trimEnd = def.shopId ? 1.85 : 0;
      const built = buildTrackGeometry(
        def.points,
        def.y,
        baseMat,
        chromeMat,
        goldMat,
        channelGlassMat,
        recess,
        trimEnd,
      );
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
  // 2B. PRO-LADEN 3D-FUNKTIONS-VISUALS: PUFFER (ST. 1), AUTO-KASSE (ST. 2), DROHNEN-DOCK (ST. 3)
  // =========================================================================
  const shopRigs = {};
  const makeAutoCheckoutScreenTexture = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 256, 160);
    grad.addColorStop(0, '#052e16');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 160);
    ctx.strokeStyle = '#d4a843';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 248, 152);
    ctx.fillStyle = '#34d399';
    ctx.fillRect(18, 20, 220, 26);
    ctx.fillStyle = '#052e16';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 18px system-ui, sans-serif';
    ctx.fillText('AUTO-KASSE • AKTIV', 128, 33);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 italic 38px system-ui, sans-serif';
    ctx.fillText('ue', 128, 86);
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(26, 130);
    ctx.lineTo(74, 130);
    ctx.lineTo(94, 108);
    ctx.lineTo(118, 142);
    ctx.lineTo(142, 118);
    ctx.lineTo(166, 132);
    ctx.lineTo(230, 132);
    ctx.stroke();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
  const checkoutScreenTex = makeAutoCheckoutScreenTexture();
  const checkoutScreenMat = new THREE.MeshBasicMaterial({ map: checkoutScreenTex });

  const machineBodyMat = new THREE.MeshStandardMaterial({
    color: '#0f2b20',
    metalness: 0.6,
    roughness: 0.28,
  });
  const machineDarkMat = new THREE.MeshStandardMaterial({
    color: '#18181b',
    metalness: 0.68,
    roughness: 0.3,
  });
  const scannerGlassMat = new THREE.MeshStandardMaterial({
    color: '#a7f3d0',
    transparent: true,
    opacity: 0.28,
    roughness: 0.08,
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
  const bufferTrayGeo = new THREE.BoxGeometry(0.84, 0.08, 0.84);
  const crateLongWallBaseGeo = new THREE.BoxGeometry(0.84, 0.16, 0.045);
  const crateShortWallBaseGeo = new THREE.BoxGeometry(0.045, 0.16, 0.75);
  const crateLongRimGeo = new THREE.BoxGeometry(0.86, 0.048, 0.06);
  const crateShortRimGeo = new THREE.BoxGeometry(0.06, 0.048, 0.76);
  const cratePostGeo = new THREE.BoxGeometry(0.055, 0.44, 0.055);
  const crateWindowLongGeo = new THREE.BoxGeometry(0.73, 0.24, 0.018);
  const crateWindowShortGeo = new THREE.BoxGeometry(0.018, 0.24, 0.73);
  const rampRailGeo = new THREE.BoxGeometry(0.032, 0.21, 1.0);
  const rampRimGeo = new THREE.BoxGeometry(0.028, 0.022, 1.0);
  const rampDeckBackGeo = new THREE.BoxGeometry(0.70, 0.04, 1.0);
  const rampLipGeo = new THREE.BoxGeometry(0.68, 0.025, 0.28);
  const rampLipRailGeo = new THREE.BoxGeometry(0.03, 0.058, 0.28);
  const rampFrontWallGeo = new THREE.BoxGeometry(0.73, 0.58, 0.04);
  const rampShaftCapGeo = new THREE.BoxGeometry(0.74, 0.22, 0.04);
  const rampArchTopGeo = new THREE.BoxGeometry(0.76, 0.026, 0.036);
  const rampArchSideGeo = new THREE.BoxGeometry(0.028, 0.23, 0.036);
  const rampWedgeShape = new THREE.Shape();
  rampWedgeShape.moveTo(-1.85, 0);
  rampWedgeShape.lineTo(-1.02, 0.58);
  rampWedgeShape.lineTo(-1.02, 0);
  rampWedgeShape.closePath();
  const rampWedgeGeo = new THREE.ShapeGeometry(rampWedgeShape);
  const rampSideMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    metalness: 0.58,
    roughness: 0.36,
    side: THREE.DoubleSide,
  });
  const armRailGeo = new THREE.BoxGeometry(0.04, 0.04, 0.62);
  const armBridgeGeo = new THREE.BoxGeometry(0.28, 0.055, 0.12);
  const armRodGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.56, 6);
  const clawBarGeo = new THREE.BoxGeometry(0.26, 0.045, 0.16);
  const clawJawGeo = new THREE.BoxGeometry(0.032, 0.13, 0.11);
  const chuteDeckGeo = new THREE.BoxGeometry(0.44, 0.04, 1.12);
  const chuteRailGeo = new THREE.BoxGeometry(0.038, 0.085, 1.12);
  const chuteLedGeo = new THREE.BoxGeometry(0.045, 0.015, 1.04);
  const BUFFER_MAX_BUNDLES = 30;
  const plinthGeo = new RoundedBoxGeometry(0.76, 0.12, 0.62, 1, 0.03);
  const machineChassisGeo = new RoundedBoxGeometry(0.68, 0.8, 0.52, 1, 0.045);
  const machineHeadGeo = new RoundedBoxGeometry(0.7, 0.42, 0.5, 1, 0.045);
  const cornerRibGeo = new THREE.BoxGeometry(0.06, 1.24, 0.06);
  const screenHousingGeo = new RoundedBoxGeometry(0.62, 0.36, 0.06, 1, 0.02);
  const screenFaceGeo = new THREE.PlaneGeometry(0.58, 0.32);
  const slotBezelGeo = new THREE.BoxGeometry(0.38, 0.085, 0.05);
  const slotHoleGeo = new THREE.BoxGeometry(0.3, 0.03, 0.06);
  const scanBayGeo = new THREE.BoxGeometry(0.52, 0.28, 0.1);
  const scannerBarGeo = new THREE.BoxGeometry(0.46, 0.028, 0.05);
  const dockRingGeo = new THREE.CylinderGeometry(0.32, 0.36, 0.05, 16);
  const dockLegGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.22, 6);
  const haloGeo = new THREE.TorusGeometry(0.3, 0.032, 5, 12);
  const quantumCrownGeo = new THREE.TorusGeometry(0.22, 0.028, 5, 10);
  const quantumCrownMat = new THREE.MeshStandardMaterial({
    color: '#c084fc',
    emissive: '#a855f7',
    emissiveIntensity: 1.8,
    metalness: 0.72,
    roughness: 0.16,
  });
  const crownArchGeo = new THREE.TorusGeometry(0.24, 0.03, 5, 8, Math.PI);
  const bufDummy = new THREE.Object3D();
  const scratchMachineOutPos = new THREE.Vector3();

  for (const belt of allBelts) {
    if (!belt.shopId) continue;
    const endPt = belt.points[belt.points.length - 1];
    const prevPt = belt.points[belt.points.length - 2] ?? endPt;
    const dirYaw = Math.atan2(endPt[0] - prevPt[0], endPt[1] - prevPt[1]);

    const rigGroup = new THREE.Group();
    rigGroup.position.set(endPt[0], belt.y, endPt[1]);
    rigGroup.rotation.y = dirYaw;
    rigGroup.visible = false;

    // Geschlossene Glasdach-Auslauf-Rampe: setzt den Bodenkanal nahtlos fort & kippt Bündel in die Kiste
    const rampStartZ = -1.85;
    const rampTopZ = -1.02;
    const rampStartY = belt.isUpper ? 0.015 : -0.18;
    const rampTopY = 0.58;
    const rampDz = rampTopZ - rampStartZ;
    const rampDy = rampTopY - rampStartY;
    const rampLen = Math.hypot(rampDz, rampDy);
    const rampPitch = -Math.atan2(rampDy, rampDz);
    const rampMidZ = (rampStartZ + rampTopZ) * 0.5;
    const rampMidY = (rampStartY + rampTopY) * 0.5;
    const rampGlassHeight = 0.21;

    const rampGroup = new THREE.Group();
    // Bündiger Schacht-Abschluss im EG-Bodenkanal (verhindert Blick ins Leere)
    if (!belt.isUpper) {
      const shaftCap = new THREE.Mesh(rampShaftCapGeo, machineDarkMat);
      shaftCap.position.set(0, -0.10, rampStartZ + 0.01);
      rampGroup.add(shaftCap);
    }

    // Geschlossenes Keil-Gehäuse unter der Rampe (keine offenen Lücken oder Beine)
    for (const sx of [-0.365, 0.365]) {
      const wedge = new THREE.Mesh(rampWedgeGeo, rampSideMat);
      wedge.position.set(sx, 0, 0);
      wedge.rotation.y = -Math.PI / 2;
      rampGroup.add(wedge);
    }
    const frontWall = new THREE.Mesh(rampFrontWallGeo, machineDarkMat);
    frontWall.position.set(0, rampTopY * 0.5, rampTopZ - 0.01);
    rampGroup.add(frontWall);

    // Schräger Tunnel-Rahmen mit dunklen Seitenwänden & goldenen Randleisten (nahtlos bei x = ±0.365)
    const rampBody = new THREE.Group();
    rampBody.position.set(0, rampMidY, rampMidZ);
    rampBody.rotation.x = rampPitch;
    const rampBack = new THREE.Mesh(rampDeckBackGeo, machineDarkMat);
    rampBack.scale.set(1, 1, rampLen);
    rampBack.position.set(0, -0.022, 0);
    rampBody.add(rampBack);
    for (const sx of [-0.365, 0.365]) {
      const side = new THREE.Mesh(rampRailGeo, machineDarkMat);
      side.scale.set(1, 1, rampLen);
      side.position.set(sx, rampGlassHeight * 0.5, 0);
      const topRim = new THREE.Mesh(rampRimGeo, goldMat);
      topRim.scale.set(1, 1, rampLen);
      topRim.position.set(sx, rampGlassHeight + 0.008, 0);
      rampBody.add(side, topRim);
    }
    // Messing-Übergangsbügel am oberen Tunnel-Auslass
    const exitTop = new THREE.Mesh(rampArchTopGeo, goldMat);
    exitTop.position.set(0, rampGlassHeight + 0.008, rampLen * 0.5 - 0.01);
    rampBody.add(exitTop);
    for (const sx of [-0.365, 0.365]) {
      const exitSide = new THREE.Mesh(rampArchSideGeo, goldMat);
      exitSide.position.set(sx, rampGlassHeight * 0.5, rampLen * 0.5 - 0.01);
      rampBody.add(exitSide);
    }
    rampGroup.add(rampBody);

    // Bündiger Messing-Übergangsrahmen am Boden-Tunnel-Ausgang (z = -1.85)
    const entryTop = new THREE.Mesh(rampArchTopGeo, goldMat);
    entryTop.position.set(0, 0.014, rampStartZ);
    rampGroup.add(entryTop);

    // Laufendes Förderband-Deck auf der Rampe (+V zeigt nach +Z in Richtung Kiste)
    const rampBeltGeo = new THREE.PlaneGeometry(0.68, rampLen);
    rampBeltGeo.rotateX(-Math.PI / 2);
    rampBeltGeo.rotateY(Math.PI);
    const rampBeltMesh = new THREE.Mesh(rampBeltGeo, belt.isUpper ? ogBeltMat : egBeltMat);
    rampBeltMesh.position.set(0, rampMidY + 0.004, rampMidZ);
    rampBeltMesh.rotation.x = rampPitch;

    // Durchgehendes schräges Glasdach über dem oberirdischen Rampen-Tunnel
    const rampGlassGeo = new THREE.PlaneGeometry(0.71, rampLen);
    rampGlassGeo.rotateX(-Math.PI / 2);
    const cosPitch = rampDz / rampLen;
    const sinPitch = rampDy / rampLen;
    const rampGlassMesh = new THREE.Mesh(rampGlassGeo, channelGlassMat);
    rampGlassMesh.position.set(
      0,
      rampMidY + rampGlassHeight * cosPitch,
      rampMidZ - rampGlassHeight * sinPitch,
    );
    rampGlassMesh.rotation.x = rampPitch;
    rampGlassMesh.renderOrder = 2;

    // Schlanke Übergabe-Rutsche vom oberen Tunnel-Auslass in die offene Pufferkiste
    const lipGroup = new THREE.Group();
    lipGroup.position.set(0, 0.535, -0.90);
    lipGroup.rotation.x = 0.32;
    const lipPlate = new THREE.Mesh(rampLipGeo, machineDarkMat);
    lipGroup.add(lipPlate);
    for (const sx of [-0.34, 0.34]) {
      const lRail = new THREE.Mesh(rampLipRailGeo, machineDarkMat);
      lRail.position.set(sx, 0.022, 0);
      const lRim = new THREE.Mesh(rampRimGeo, goldMat);
      lRim.scale.set(1, 1, 0.28);
      lRim.position.set(sx, 0.052, 0);
      lipGroup.add(lRail, lRim);
    }
    const lipTip = new THREE.Mesh(rampArchTopGeo, goldMat);
    lipTip.scale.set(0.92, 0.7, 0.6);
    lipTip.position.set(0, 0.004, 0.13);
    lipGroup.add(lipTip);
    rampGroup.add(lipGroup);

    batchStaticSubtree(rampGroup, { freezeStatic: true });
    rigGroup.add(rampGroup, rampBeltMesh, rampGlassMesh);

    // Stufe 1: Echte, oben offene 3D-Pufferkiste mit Acryl-Sichtfenstern & 30 gepackten Geldbündeln
    const crateBoxGroup = new THREE.Group();
    crateBoxGroup.position.set(0, 0, -0.58);
    const tray = new THREE.Mesh(bufferTrayGeo, machineDarkMat);
    tray.position.set(0, 0.04, 0);
    crateBoxGroup.add(tray);

    for (const sz of [-0.398, 0.398]) {
      const baseW = new THREE.Mesh(crateLongWallBaseGeo, machineBodyMat);
      baseW.position.set(0, 0.16, sz);
      const rimW = new THREE.Mesh(crateLongRimGeo, goldMat);
      rimW.position.set(0, 0.50, sz);
      const winW = new THREE.Mesh(crateWindowLongGeo, scannerGlassMat);
      winW.position.set(0, 0.36, sz);
      crateBoxGroup.add(baseW, rimW, winW);
    }
    for (const sx of [-0.398, 0.398]) {
      const baseW = new THREE.Mesh(crateShortWallBaseGeo, machineBodyMat);
      baseW.position.set(sx, 0.16, 0);
      const rimW = new THREE.Mesh(crateShortRimGeo, goldMat);
      rimW.position.set(sx, 0.50, 0);
      const winW = new THREE.Mesh(crateWindowShortGeo, scannerGlassMat);
      winW.position.set(sx, 0.36, 0);
      crateBoxGroup.add(baseW, rimW, winW);
    }
    for (const [cx, cz] of [[-0.392, -0.392], [0.392, -0.392], [-0.392, 0.392], [0.392, 0.392]]) {
      const post = new THREE.Mesh(cratePostGeo, goldMat);
      post.position.set(cx, 0.30, cz);
      crateBoxGroup.add(post);
    }
    batchStaticSubtree(crateBoxGroup, { freezeStatic: true });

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
    rigGroup.add(crateBoxGroup, bufferStack);

    // Stufe 2: Schlanker Luxus-Auto-Kasse Kiosk (100 % unbeschnittener Touchscreen, Schein-Einzug & Scan-Kammer!)
    const machineGroup = new THREE.Group();
    machineGroup.position.set(0, 0, 0.18);
    machineGroup.visible = false;

    const plinth = new THREE.Mesh(plinthGeo, chromeMat);
    plinth.position.set(0, 0.06, 0);
    const chassis = new THREE.Mesh(machineChassisGeo, machineBodyMat);
    chassis.position.set(0, 0.52, 0);
    const headBlock = new THREE.Mesh(machineHeadGeo, machineDarkMat);
    headBlock.position.set(0, 1.12, 0.02);
    const headTrim = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.045, 0.54), goldMat);
    headTrim.position.set(0, 1.34, 0.02);

    for (const [rx, rz] of [
      [-0.34, -0.25],
      [0.34, -0.25],
      [-0.34, 0.25],
      [0.34, 0.25],
    ]) {
      const rib = new THREE.Mesh(cornerRibGeo, goldMat);
      rib.position.set(rx, 0.72, rz);
      machineGroup.add(rib);
    }

    // Frei liegender, 100 % unbeschnittener Touchscreen vorne auf dem Kiosk-Kopf
    const screenHousing = new THREE.Mesh(screenHousingGeo, machineDarkMat);
    screenHousing.position.set(0, 1.11, -0.26);
    const screenMesh = new THREE.Mesh(screenFaceGeo, checkoutScreenMat);
    screenMesh.position.set(0, 1.11, -0.305);
    screenMesh.rotation.y = Math.PI;

    // Messing-Schein-Einzug klar unterhalb des Displays
    const slotBezel = new THREE.Mesh(slotBezelGeo, goldMat);
    slotBezel.position.set(0, 0.72, -0.27);
    const slotHole = new THREE.Mesh(slotHoleGeo, machineDarkMat);
    slotHole.position.set(0, 0.72, -0.28);

    // Puffer-Ausbau-Käfige (sitzen auf dem oberen Kistenrand bei y = 0.52 bzw. y = 0.96)
    const bufferCageTier2 = new THREE.Group();
    bufferCageTier2.position.set(0, 0.52, -0.58);
    bufferCageTier2.visible = false;
    for (const [cx, cz] of [[-0.43, -0.43], [0.43, -0.43], [-0.43, 0.43], [0.43, 0.43]]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.44, 0.04), goldMat);
      p.position.set(cx, 0.22, cz);
      bufferCageTier2.add(p);
    }
    for (const rz of [-0.43, 0.43]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.032, 0.032), goldMat);
      rail.position.set(0, 0.42, rz);
      bufferCageTier2.add(rail);
    }
    batchStaticSubtree(bufferCageTier2, { freezeStatic: true });
    rigGroup.add(bufferCageTier2);

    const bufferCageTier4 = new THREE.Group();
    bufferCageTier4.position.set(0, 0.96, -0.58);
    bufferCageTier4.visible = false;
    for (const [cx, cz] of [[-0.43, -0.43], [0.43, -0.43], [-0.43, 0.43], [0.43, 0.43]]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.44, 0.04), goldMat);
      p.position.set(cx, 0.22, cz);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), scannerLaserMat);
      cap.position.set(cx, 0.44, cz);
      bufferCageTier4.add(p, cap);
    }
    for (const rz of [-0.43, 0.43]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.032, 0.032), goldMat);
      rail.position.set(0, 0.42, rz);
      bufferCageTier4.add(rail);
    }
    batchStaticSubtree(bufferCageTier4, { freezeStatic: true });
    rigGroup.add(bufferCageTier4);

    // Getönte Scan-Kammer + animierter grüner Laser-Balken
    const scanBay = new THREE.Mesh(scanBayGeo, scannerGlassMat);
    scanBay.position.set(0, 0.44, -0.26);
    const scanner = new THREE.Mesh(scannerBarGeo, scannerLaserMat);
    scanner.position.set(0, 0.44, -0.31);

    // Auto-Kasse Ausbaustufen (Lv. 2+ Rippen & Doppel-Laser, Lv. 4+ VIP-Goldkrone)
    const machineTier2 = new THREE.Group();
    machineTier2.visible = false;
    for (const fx of [-0.38, 0.38]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.62, 0.28), goldMat);
      fin.position.set(fx, 0.62, 0.02);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.24, 6), chromeMat);
      ant.position.set(fx * 0.65, 1.46, 0.08);
      machineTier2.add(fin, ant);
    }
    const scanner2 = new THREE.Mesh(scannerBarGeo, scannerLaserMat);
    scanner2.position.set(0, 0.44, -0.31);
    machineTier2.add(scanner2);
    batchStaticSubtree(machineTier2, { exclude: new Set([scanner2]), freezeStatic: true });

    const machineTier4 = new THREE.Group();
    machineTier4.visible = false;
    const crownTop = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.56), goldMat);
    crownTop.position.set(0, 1.41, 0.02);
    const crownArch = new THREE.Mesh(crownArchGeo, goldMat);
    crownArch.position.set(0, 1.44, -0.22);
    machineTier4.add(crownTop, crownArch);
    batchStaticSubtree(machineTier4, { freezeStatic: true });

    // Linear-Greifarm: fährt auf Schienen über die Kiste, greift Geldbündel & führt sie in den Schein-Einzug
    const armRails = new THREE.Group();
    for (const sx of [-0.14, 0.14]) {
      const rail = new THREE.Mesh(armRailGeo, goldMat);
      rail.position.set(sx, 0.91, -0.54);
      armRails.add(rail);
    }
    batchStaticSubtree(armRails, { freezeStatic: true });

    const armCarriage = new THREE.Group();
    armCarriage.position.set(0, 0.91, -0.34);
    const carriageBody = new THREE.Mesh(armBridgeGeo, machineDarkMat);
    const armDrop = new THREE.Group();
    const dropRod = new THREE.Mesh(armRodGeo, chromeMat);
    dropRod.position.set(0, 0.16, 0);
    const clawBar = new THREE.Mesh(clawBarGeo, goldMat);
    clawBar.position.set(0, -0.10, 0);
    const jawL = new THREE.Mesh(clawJawGeo, machineDarkMat);
    jawL.position.set(-0.11, -0.17, 0);
    const jawR = new THREE.Mesh(clawJawGeo, machineDarkMat);
    jawR.position.set(0.11, -0.17, 0);
    const armBundle = new THREE.Mesh(packedBundleGeo, bundleMaterials);
    armBundle.position.set(0, -0.19, 0);
    armBundle.visible = false;
    armDrop.add(dropRod, clawBar, jawL, jawR, armBundle);
    armCarriage.add(carriageBody, armDrop);

    // Tresen-Ausgabe-Brücke: bringt geprüfte Geldbündel sichtbar vom Automaten zum Ladentresen
    const chuteGroup = new THREE.Group();
    const chuteFrame = new THREE.Group();
    chuteFrame.position.set(0, 0.95, 0.79);
    chuteFrame.rotation.x = -Math.atan2(0.22, 1.10);
    const chuteDeck = new THREE.Mesh(chuteDeckGeo, machineDarkMat);
    chuteFrame.add(chuteDeck);
    for (const sx of [-0.23, 0.23]) {
      const cRail = new THREE.Mesh(chuteRailGeo, goldMat);
      cRail.position.set(sx, 0.032, 0);
      chuteFrame.add(cRail);
    }
    const chuteLed = new THREE.Mesh(chuteLedGeo, scannerLaserMat);
    chuteLed.position.set(0, 0.025, 0);
    chuteFrame.add(chuteLed);
    batchStaticSubtree(chuteFrame, { freezeStatic: true });

    const counterBundle = new THREE.Mesh(packedBundleGeo, bundleMaterials);
    counterBundle.position.set(0, 0.90, 0.30);
    counterBundle.visible = false;
    chuteGroup.add(chuteFrame, counterBundle);

    machineGroup.add(
      plinth,
      chassis,
      headBlock,
      headTrim,
      screenHousing,
      screenMesh,
      slotBezel,
      slotHole,
      scanBay,
      scanner,
      machineTier2,
      machineTier4,
      armRails,
      armCarriage,
      chuteGroup,
    );
    batchStaticSubtree(machineGroup, {
      exclude: new Set([scanner, screenMesh, machineTier2, machineTier4, armCarriage, chuteGroup]),
      freezeStatic: true,
    });
    rigGroup.add(machineGroup);

    // Stufe 3: Runde Drohnen-Landeplattform auf 3 Stützen + schwebender Energie-Halo & Kern-Kristall!
    const stage3Group = new THREE.Group();
    stage3Group.position.set(0, 1.38, 0.18);
    stage3Group.visible = false;
    const dockRing = new THREE.Mesh(dockRingGeo, goldMat);
    dockRing.position.set(0, 0.16, 0);
    for (let li = 0; li < 3; li++) {
      const a = (li * Math.PI * 2) / 3;
      const leg = new THREE.Mesh(dockLegGeo, chromeMat);
      leg.position.set(Math.cos(a) * 0.24, 0.04, Math.sin(a) * 0.24);
      stage3Group.add(leg);
    }
    const halo = new THREE.Mesh(haloGeo, stage3HaloMat);
    halo.position.y = 0.42;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), scannerLaserMat);
    orb.position.y = 0.42;

    const stage3Tier3 = new THREE.Group();
    stage3Tier3.visible = false;
    const halo2 = new THREE.Mesh(haloGeo, goldMat);
    halo2.position.y = 0.42;
    halo2.scale.setScalar(1.22);
    for (let pi = 0; pi < 3; pi++) {
      const a = (pi * Math.PI * 2) / 3;
      const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.34, 6), goldMat);
      pylon.position.set(Math.cos(a) * 0.31, 0.32, Math.sin(a) * 0.31);
      stage3Tier3.add(pylon);
    }
    stage3Tier3.add(halo2);

    const stage3Tier5 = new THREE.Group();
    stage3Tier5.visible = false;
    const quantumCrown = new THREE.Mesh(quantumCrownGeo, quantumCrownMat);
    quantumCrown.position.y = 0.42;
    stage3Tier5.add(quantumCrown);

    stage3Group.add(dockRing, halo, orb, stage3Tier3, stage3Tier5);
    rigGroup.add(stage3Group);

    root.add(rigGroup);
    shopRigs[belt.shopId] = {
      yaw: dirYaw,
      rigGroup,
      rampBeltMesh,
      bufferStack,
      bufferCageTier2,
      bufferCageTier4,
      machineGroup,
      machineTier2,
      machineTier4,
      scanner,
      scanner2,
      armCarriage,
      armDrop,
      armBundle,
      counterBundle,
      armPhase: 0,
      deliverFxCooldown: 0,
      stage3Group,
      stage3Tier3,
      stage3Tier5,
      halo,
      halo2,
      orb,
      quantumCrown,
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
  crateDummy.rotation.order = 'YXZ';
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
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.22, 7, false), tubeMat);
    fullAutoGroup.add(tube);
  }

  // Turbo-Rohrpost-Beschleunigerringe (sichtbar ab logisticsSpeed >= 1)
  const turboPipeRingsGroup = new THREE.Group();
  turboPipeRingsGroup.visible = false;
  const turboPipeRingGeo = new THREE.TorusGeometry(0.32, 0.036, 5, 10);
  for (const curve of pipelineCurves) {
    for (const tPos of [0.25, 0.5, 0.75]) {
      const p = curve.getPointAt(tPos);
      const ring = new THREE.Mesh(turboPipeRingGeo, goldMat);
      ring.position.copy(p);
      turboPipeRingsGroup.add(ring);
    }
  }
  batchStaticSubtree(turboPipeRingsGroup, { freezeStatic: true });
  fullAutoGroup.add(turboPipeRingsGroup);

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
    new THREE.TorusGeometry(0.54, 0.04, 6, 16),
    new THREE.MeshStandardMaterial({
      color: '#4ade80',
      emissive: '#22c55e',
      emissiveIntensity: 1.6,
    }),
  );
  intakeGlow.position.set(0, 0.88, 0);
  vanIntakePortal.add(intakeL, intakeR, intakeBeam, intakeGlow);
  batchStaticSubtree(vanIntakePortal, { exclude: new Set([intakeGlow]), freezeStatic: true });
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
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.045, 6, 18), quantumRingMat);
    ring.position.set(qx, qy, qz);
    quantumGroup.add(ring);
    quantumRings.push(ring);
  }
  root.add(quantumGroup);

  // 6 autonome 3D-Geld-Drohnen mit 4 rotierenden Rotoren & hängender Huebenthaler-Kiste!
  const droneBodyMat = new THREE.MeshStandardMaterial({ color: '#14422f', metalness: 0.65, roughness: 0.25 });
  const rotorMat = new THREE.MeshStandardMaterial({ color: '#d4a843', metalness: 0.85, roughness: 0.2 });
  const droneHullGeo = new THREE.CylinderGeometry(0.32, 0.26, 0.16, 8);
  const droneArmGeo = new THREE.BoxGeometry(0.56, 0.05, 0.05);
  const droneBladeGeo = new THREE.BoxGeometry(0.34, 0.02, 0.06);
  const dronePayloadGeo = createCashBundleBoxGeometry(0.34, 0.082, 0.19);
  const DRONE_COUNT = 10;
  const PAYLOADS_PER_DRONE = 2;
  const dronePayloadsInst = new THREE.InstancedMesh(
    dronePayloadGeo,
    bundleMaterials,
    DRONE_COUNT * PAYLOADS_PER_DRONE,
  );
  dronePayloadsInst.frustumCulled = false;
  dronePayloadsInst.castShadow = false;
  fullAutoGroup.add(dronePayloadsInst);
  const dronePayloadDummy = new THREE.Object3D();
  const drones = [];
  for (let i = 0; i < DRONE_COUNT; i++) {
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
    batchStaticSubtree(drone, { exclude: new Set(rotors), freezeStatic: true });

    fullAutoGroup.add(drone);
    drones.push({
      mesh: drone,
      rotors,
      curveIdx: i % pipelineCurves.length,
      t: (i / DRONE_COUNT) % 1,
      dir: i % 2 === 0 ? 1 : -1,
    });
  }

  const shopVis = {};
  let lastHubColor = '';
  let lastUnloadActive = null;
  let lastShaftLedColor = '';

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
    turboPipeRingsGroup.visible = false;
    feederPipeGroup.visible = false;
    feederBoostCollars.visible = false;
    quantumGroup.visible = false;
    beltHubGroup.visible = false;
    hopperTier2Group.visible = false;
    hopperTier4Group.visible = false;
    funnelBufferStack.visible = false;
    funnelBufferStack.count = 0;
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
      rig.bufferCageTier2.visible = false;
      rig.bufferCageTier4.visible = false;
      rig.machineGroup.visible = false;
      rig.machineTier2.visible = false;
      rig.machineTier4.visible = false;
      rig.armBundle.visible = false;
      rig.counterBundle.visible = false;
      rig.armPhase = 0;
      rig.deliverFxCooldown = 0;
      rig.stage3Group.visible = false;
      rig.stage3Tier3.visible = false;
      rig.stage3Tier5.visible = false;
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
      funnelBuffer = 0,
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
      funnelBufferStack.material = bundleMaterials;
      feederCapsulesInst.material = bundleMaterials;
      for (const rig of Object.values(shopRigs)) {
        rig.bufferStack.material = bundleMaterials;
        rig.armBundle.material = bundleMaterials;
        rig.counterBundle.material = bundleMaterials;
      }
      dronePayloadsInst.material = bundleMaterials;
    }

    const beltsActive = Boolean(stats?.beltsActive);
    const elevatorActive = Boolean(stats?.elevatorActive);
    const fullAutoActive = Boolean(stats?.fullAutoActive);
    const quantumActive = Boolean(stats?.quantumActive);
    const speedMult = stats?.speedMult ?? 1;
    // Geldkisten & Aufzug transportieren NUR Geld, wenn entweder Vollautomatik (Stufe 3+) aktiv ist
    // ODER der Spieler in der Teilautomatik (Stufe 1–2) gerade Bargeld eingeworfen hat!
    const hasCashFlow = fullAutoActive || feedActivityTimer > 0;

    // Stufe 1: Band-Einwurfstation & Sortier-Torbogen (+ Ausbaustufen Lv. 2+ / Lv. 4+)
    beltHubGroup.visible = beltsActive;
    const egLevel = permUpgrades?.conveyorEG ?? 0;
    hopperTier2Group.visible = beltsActive && egLevel >= 2;
    hopperTier4Group.visible = beltsActive && egLevel >= 4;
    if (beltsActive && egLevel >= 4) {
      hopperCrownSpinner.rotation.y += dt * 1.9;
      hopperCrownSpinner.rotation.x = Math.PI * 0.35 + Math.sin(animTime * 2.1) * 0.25;
    }

    // Trichter-Zubringer-Rohrpost (Van → Einwurf-Trichter)
    const feederLv = permUpgrades?.funnelFeeder ?? 0;
    feederPipeGroup.visible = beltsActive && feederLv >= 1;
    feederBoostCollars.visible = feederPipeGroup.visible && feederLv >= 3;
    if (feederPipeGroup.visible) {
      const capSpeed = 0.28 + feederLv * 0.08;
      for (let fi = 0; fi < FEEDER_CAPSULE_COUNT; fi++) {
        const ft = (animTime * capSpeed + fi / FEEDER_CAPSULE_COUNT) % 1;
        feederCurve.getPointAt(ft, feederCapPos);
        feederCapDummy.position.copy(feederCapPos);
        feederCapDummy.rotation.set(0, animTime * 1.5 + fi, 0);
        feederCapDummy.updateMatrix();
        feederCapsulesInst.setMatrixAt(fi, feederCapDummy.matrix);
      }
      feederCapsulesInst.instanceMatrix.needsUpdate = true;
    }

    if (beltsActive) {
      const funnelCap = stats?.funnelBufferCap ?? getFunnelBufferCapacity(permUpgrades);
      const funnelRatio = funnelCap > 0 ? THREE.MathUtils.clamp(funnelBuffer / funnelCap, 0, 1) : 0;
      const hasFunnelBuffer = funnelBuffer > 0.05;
      const isFunnelFull = hasFunnelBuffer && funnelRatio >= 0.99;
      const visibleFunnelBundles = hasFunnelBuffer
        ? Math.max(1, Math.min(FUNNEL_MAX_BUNDLES, Math.ceil(funnelRatio * FUNNEL_MAX_BUNDLES)))
        : 0;
      funnelBufferStack.visible = visibleFunnelBundles > 0;
      funnelBufferStack.count = visibleFunnelBundles;

      const inBeltZone = activeZoneId === 'belt';
      beltInner.rotation.z += dt * (inBeltZone ? 4.4 : hasCashFlow || hasFunnelBuffer ? 2.2 : 0.7);
      const hubColor = isFunnelFull
        ? '#f97316'
        : hasFunnelBuffer
          ? '#f59e0b'
          : quantumActive
            ? '#c084fc'
            : fullAutoActive
              ? '#facc15'
              : inBeltZone || hasCashFlow
                ? '#4ade80'
                : '#38bdf8';
      if (hubColor !== lastHubColor) {
        lastHubColor = hubColor;
        beltOuter.material.color.set(hubColor);
        beltFill.material.color.set(hubColor);
        hopperArchLedMat.color.set(hubColor);
        hopperArchLedMat.emissive.set(hubColor);
      }
      hopperArchLedMat.emissiveIntensity = isFunnelFull
        ? 1.55 + Math.sin(animTime * 8) * 0.35
        : hasFunnelBuffer
          ? 1.25 + Math.sin(animTime * 4.5) * 0.2
          : 1.1;
      beltFill.material.opacity = inBeltZone ? 0.36 : 0.14 + Math.sin(animTime * 4) * 0.04;
    } else {
      funnelBufferStack.visible = false;
      funnelBufferStack.count = 0;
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
    turboPipeRingsGroup.visible = fullAutoActive && (permUpgrades?.logisticsSpeed ?? 0) >= 1;
    if (fullAutoActive) {
      intakeGlow.rotation.z += dt * (quantumActive ? 4.8 : 2.6);
      const droneSpeed = (quantumActive ? 0.32 : 0.24) * speedMult;
      const activeDrones = Math.min(
        DRONE_COUNT,
        4 + (permUpgrades?.logisticsCapacity ?? 0) + (quantumActive ? 1 : 0),
      );
      dronePayloadsInst.count = activeDrones * PAYLOADS_PER_DRONE;
      for (let di = 0; di < drones.length; di++) {
        const d = drones[di];
        const isActive = di < activeDrones;
        d.mesh.visible = isActive;
        if (!isActive) continue;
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
        const py = scratchDronePos.y - 0.55 + Math.sin(animTime * 4 + d.curveIdx) * 0.15;
        d.mesh.position.set(scratchDronePos.x, py, scratchDronePos.z);
        for (const r of d.rotors) {
          r.rotation.y += dt * 26;
        }
        for (let pi = 0; pi < PAYLOADS_PER_DRONE; pi++) {
          dronePayloadDummy.position.set(scratchDronePos.x, py - 0.17 - pi * 0.086, scratchDronePos.z);
          dronePayloadDummy.rotation.set(0, pi * 0.06, 0);
          dronePayloadDummy.updateMatrix();
          dronePayloadsInst.setMatrixAt(di * PAYLOADS_PER_DRONE + pi, dronePayloadDummy.matrix);
        }
      }
      dronePayloadsInst.instanceMatrix.needsUpdate = true;
    }

    // Update Auto-Unload Pad visual state
    const inZone = activeZoneId === 'elevator';
    unloadInner.rotation.z += dt * (elevatorActive ? (inZone ? 4.2 : 1.3) : 0.25);
    if (lastUnloadActive !== elevatorActive) {
      lastUnloadActive = elevatorActive;
      const uCol = elevatorActive ? '#4ade80' : '#facc15';
      unloadOuter.material.color.set(uCol);
      unloadFill.material.color.set(uCol);
    }
    unloadOuter.material.opacity = elevatorActive ? 0.92 : 0.28;
    unloadFill.material.opacity = elevatorActive
      ? inZone
        ? 0.4
        : 0.16 + Math.sin(animTime * 4) * 0.05
      : 0.06;

    for (let si = 0; si < SHOPS.length; si++) {
      const shop = SHOPS[si];
      const floorActive = shop.floor === 1 ? beltsActive : elevatorActive;
      shopVis[shop.id] =
        floorActive &&
        unlockedShopIds.includes(shop.id) &&
        (shopAutomation?.[shop.id]?.stage1Level ?? 0) >= 1;
    }
    const anyOgBeltVis = Boolean(shopVis.supercar || shopVis.island || shopVis.space);
    const highestOgVisShop = shopVis.space
      ? SHOPS.find((s) => s.id === 'space')
      : shopVis.island
        ? SHOPS.find((s) => s.id === 'island')
        : shopVis.supercar
          ? SHOPS.find((s) => s.id === 'supercar')
          : null;

    // Update Glass Elevator Car animation (fährt nur, wenn mindestens ein OG-Laden ein aktives Band hat!)
    const elevatorRunning = elevatorActive && anyOgBeltVis && hasCashFlow;
    const shaftColor = elevatorRunning ? '#4ade80' : elevatorActive ? '#facc15' : '#38bdf8';
    if (shaftColor !== lastShaftLedColor) {
      lastShaftLedColor = shaftColor;
      shaftLedMat.emissive.set(shaftColor);
    }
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
          const elevDeliverShop =
            (stats.targetShop?.floor === 2 ? stats.targetShop : null) ?? highestOgVisShop;
          if (onDeliverFX && elevDeliverShop && SHOP_LAYOUTS[elevDeliverShop.id]) {
            onDeliverFX(scratchElevTopOrigin, SHOP_LAYOUTS[elevDeliverShop.id].counterTarget, elevDeliverShop);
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
    if (elevatorActive && anyOgBeltVis) ogBeltTex.offset.y -= beltDelta;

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
          const shopObj = SHOP_BY_ID.get(belt.shopId);
          const bufAmt = shopBuffers?.[belt.shopId] ?? 0;
          const bufLv = shopAuto?.bufferLevel ?? 0;
          const bufCap = shopObj ? getShopBufferCapacity(shopObj, s1, permUpgrades, bufLv) : 1;
          const bufRatio = bufCap > 0 ? THREE.MathUtils.clamp(bufAmt / bufCap, 0, 1) : 0;
          const visibleBundles = bufAmt > 0.05 ? Math.max(1, Math.min(BUFFER_MAX_BUNDLES, Math.ceil(bufRatio * BUFFER_MAX_BUNDLES))) : 0;
          rig.bufferStack.visible = visibleBundles > 0;
          rig.bufferStack.count = visibleBundles;
          rig.bufferCageTier2.visible = bufLv >= 2;
          rig.bufferCageTier4.visible = bufLv >= 4;

          const hasMachine = s2 >= 1;
          rig.machineGroup.visible = hasMachine;
          rig.machineTier2.visible = hasMachine && s2 >= 2;
          rig.machineTier4.visible = hasMachine && s2 >= 4;
          if (rig.deliverFxCooldown > 0) {
            rig.deliverFxCooldown = Math.max(0, rig.deliverFxCooldown - dt);
          }
          if (hasMachine) {
            const activeMachine = bufAmt > 0.05 || (fullAutoActive && s3 >= 1);
            const scanSpeed = activeMachine ? 9.5 : 2.2;
            rig.scanner.position.y = 0.44 + Math.sin(animTime * scanSpeed) * 0.1;
            if (s2 >= 2) {
              rig.scanner2.position.y = 0.44 - Math.sin(animTime * scanSpeed) * 0.1;
            }
            if (activeMachine) {
              const prevPhase = rig.armPhase;
              const cycleRate = Math.min(2.2, (0.72 + s2 * 0.12) * Math.max(0.85, Math.min(1.6, speedMult)));
              rig.armPhase = (rig.armPhase + dt * cycleRate) % 1;
              const p = rig.armPhase;
              const layerTopY = Math.min(0.46, 0.12 + (visibleBundles / BUFFER_MAX_BUNDLES) * 0.34);
              const targetDropY = layerTopY - 0.72; // Greifbacken erreichen Stapeloberkante in armCarriage-Raum

              if (p < 0.30) {
                const t = p / 0.30;
                const e = t * t * (3 - 2 * t);
                rig.armCarriage.position.z = THREE.MathUtils.lerp(-0.32, -0.76, e);
                rig.armDrop.position.y = THREE.MathUtils.lerp(-0.02, targetDropY, Math.max(0, (t - 0.35) / 0.65));
                rig.armBundle.visible = false;
              } else if (p < 0.58) {
                const t = (p - 0.30) / 0.28;
                const e = t * t * (3 - 2 * t);
                rig.armCarriage.position.z = THREE.MathUtils.lerp(-0.76, -0.32, Math.max(0, (t - 0.25) / 0.75));
                rig.armDrop.position.y = THREE.MathUtils.lerp(targetDropY, -0.02, Math.min(1, t / 0.55));
                rig.armBundle.visible = true;
              } else {
                const t = (p - 0.58) / 0.42;
                rig.armCarriage.position.z = -0.32;
                rig.armDrop.position.y = THREE.MathUtils.lerp(-0.02, 0.0, t);
                rig.armBundle.visible = false;
              }

              if (p >= 0.60 && p <= 0.98) {
                const ct = (p - 0.60) / 0.38;
                rig.counterBundle.visible = true;
                rig.counterBundle.position.set(
                  0,
                  THREE.MathUtils.lerp(0.92, 1.12, ct),
                  THREE.MathUtils.lerp(0.32, 1.30, ct),
                );
                rig.counterBundle.rotation.x = -Math.atan2(0.22, 1.10);
              } else {
                rig.counterBundle.visible = false;
              }

              const crossedFinish = (prevPhase < 0.96 && rig.armPhase >= 0.96) || rig.armPhase < prevPhase;
              if (crossedFinish && onDeliverFX && rig.deliverFxCooldown <= 0 && SHOP_LAYOUTS[belt.shopId]) {
                rig.deliverFxCooldown = 0.55;
                const sinY = Math.sin(rig.yaw);
                const cosY = Math.cos(rig.yaw);
                scratchMachineOutPos.set(
                  rig.rigGroup.position.x + sinY * 1.52,
                  rig.rigGroup.position.y + 1.12,
                  rig.rigGroup.position.z + cosY * 1.52,
                );
                onDeliverFX(scratchMachineOutPos, SHOP_LAYOUTS[belt.shopId].counterTarget, shopObj);
              }
            } else {
              rig.armPhase = 0;
              rig.armCarriage.position.z = -0.32;
              rig.armDrop.position.y = 0;
              rig.armBundle.visible = false;
              rig.counterBundle.visible = false;
            }
          } else {
            rig.armPhase = 0;
            rig.armBundle.visible = false;
            rig.counterBundle.visible = false;
          }

          const hasStage3 = Boolean(stats?.fullAutoInfra && s2 >= 1 && s3 >= 1);
          rig.stage3Group.visible = hasStage3;
          rig.stage3Tier3.visible = hasStage3 && s3 >= 3;
          rig.stage3Tier5.visible = hasStage3 && (s3 >= 5 || quantumActive);
          if (hasStage3) {
            rig.halo.rotation.y += dt * 3.2;
            rig.halo.rotation.x = Math.PI * 0.35 + Math.sin(animTime * 2.5) * 0.25;
            rig.orb.rotation.y -= dt * 4.0;
            if (s3 >= 3) {
              rig.halo2.rotation.y -= dt * 2.6;
              rig.halo2.rotation.z = Math.PI * 0.35 + Math.cos(animTime * 2.1) * 0.28;
            }
            if (s3 >= 5 || quantumActive) {
              rig.quantumCrown.rotation.y += dt * 3.8;
              rig.quantumCrown.rotation.x = Math.sin(animTime * 3.0) * 0.55;
            }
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
        const rem = belt.built.totalLength - crate.dist;
        // Am Laden-Ende: Bündel fährt die Rampe aus dem Boden hoch & kippt in die 3D-Pufferkiste!
        if (belt.shopId && rem < 0.58) {
          continue;
        }
        belt.built.samplePoint(crate.dist, scratchSample);
        let cratePosY = belt.crateY;
        let cratePitch = 0;
        if (belt.shopId && rem <= 1.85) {
          if (rem >= 1.02) {
            // Phase A: Rampen-Aufstieg aus dem Boden unter dem schrägen Glasdach bis zum Auslass
            const t = (1.85 - rem) / (1.85 - 1.02);
            const targetTopY = belt.y + 0.615;
            cratePosY = THREE.MathUtils.lerp(belt.crateY, targetTopY, t);
            cratePitch = -Math.atan2(targetTopY - belt.crateY, 0.83);
          } else {
            // Phase B: Kipp-Parabel über die Rutsche in die Pufferkiste
            const t = (1.02 - rem) / (1.02 - 0.58);
            cratePosY = THREE.MathUtils.lerp(belt.y + 0.615, belt.y + 0.30, t) + Math.sin(t * Math.PI) * 0.08;
            cratePitch = THREE.MathUtils.lerp(-0.35, 0.62, t);
          }
        }
        crateDummy.position.set(scratchSample.x, cratePosY, scratchSample.z);
        crateDummy.rotation.set(cratePitch, scratchSample.yaw, 0);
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
  let floorMaskBeltBits = -1;
  let floorMaskJuncBits = -1;

  function repaintFloorMask() {
    if (!floorMaskCanvas) return;
    let beltBits = 0;
    for (let i = 0; i < allBelts.length; i++) {
      const b = allBelts[i];
      if (!b.isUpper && b.built.group.visible) beltBits |= 1 << i;
    }
    let juncBits = 0;
    for (let i = 0; i < junctions.length; i++) {
      const j = junctions[i];
      if (!j.isUpper && j.built.group.visible) juncBits |= 1 << i;
    }
    if (beltBits === floorMaskBeltBits && juncBits === floorMaskJuncBits) return;
    floorMaskBeltBits = beltBits;
    floorMaskJuncBits = juncBits;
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
    for (let i = 0; i < allBelts.length; i++) {
      if ((beltBits & (1 << i)) === 0) continue;
      const b = allBelts[i];
      ctx.beginPath();
      (b.built.maskPts || b.built.pts).forEach(([x, z], idx) => {
        const px = ((x + FLOOR_W / 2) / FLOOR_W) * w;
        const pz = ((z - FLOOR_CENTER_Z + FLOOR_D / 2) / FLOOR_D) * h;
        if (idx === 0) ctx.moveTo(px, pz);
        else ctx.lineTo(px, pz);
      });
      ctx.stroke();
    }
    // Weichen-Kammern bündig aus dem Marmorboden ausschneiden
    const halfPxX = (CHANNEL_HALF_WIDTH / FLOOR_W) * w;
    const halfPxZ = (CHANNEL_HALF_WIDTH / FLOOR_D) * h;
    for (let i = 0; i < junctions.length; i++) {
      if ((juncBits & (1 << i)) === 0) continue;
      const j = junctions[i];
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
    floorMaskBeltBits = -1;
    floorMaskJuncBits = -1;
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
    getShopRigDebugState(shopId) {
      const rig = shopRigs[shopId];
      if (!rig) return null;
      return {
        visible: rig.rigGroup.visible,
        bufferBundles: rig.bufferStack.count,
        machineVisible: rig.machineGroup.visible,
        armPhase: rig.armPhase,
        armBundleVisible: rig.armBundle.visible,
        counterBundleVisible: rig.counterBundle.visible,
      };
    },
  };
}
