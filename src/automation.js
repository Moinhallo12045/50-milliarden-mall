import * as THREE from 'three';
import { getBillStyle } from './economy.js';
import { drawTintedUELogo, onUELogoReady } from './ueLogo.js';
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
  // Chevrons point toward Canvas bottom (V=0 => local +Z, matching crate travel direction!)
  for (let y = 44; y < 256; y += 86) {
    ctx.beginPath();
    ctx.moveTo(28, y - 14);
    ctx.lineTo(64, y + 20);
    ctx.lineTo(100, y - 14);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeElevatorSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 144);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 128);

  ctx.fillStyle = '#fef08a';
  ctx.font = '900 40px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GELD-AUFZUG', 256, 54);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '800 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('EG  ⇄  1. STOCK (OG)', 256, 104);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCashCrateTopTexture() {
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
    drawTintedUELogo(ctx, 128, 64, 150, 84, '#14532d', 0.94);
    tex.needsUpdate = true;
  }

  render();
  onUELogoReady(render);
  return tex;
}

function buildTrackGeometry(points, y, beltMat, railMat) {
  const group = new THREE.Group();
  const segments = [];
  let totalLength = 0;

  for (let i = 0; i < points.length - 1; i++) {
    const [x1, z1] = points[i];
    const [x2, z2] = points[i + 1];
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) continue;

    const segTex = beltMat.map.clone();
    segTex.needsUpdate = true;
    segTex.repeat.set(1, Math.max(1, len / 1.4));
    const segMat = beltMat.clone();
    segMat.map = segTex;
    segMat.emissiveMap = segTex;

    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, len), segMat);
    belt.position.set((x1 + x2) / 2, y + 0.04, (z1 + z2) / 2);
    belt.rotation.y = Math.atan2(dx, dz);
    belt.receiveShadow = true;
    group.add(belt);

    // Metallic chrome edge rails
    for (const side of [-0.36, 0.36]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, len), railMat);
      const angle = Math.atan2(dx, dz);
      rail.position.set(
        (x1 + x2) / 2 + Math.cos(angle) * side,
        y + 0.055,
        (z1 + z2) / 2 - Math.sin(angle) * side,
      );
      rail.rotation.y = angle;
      group.add(rail);
    }

    segments.push({ x1, z1, x2, z2, len, startDist: totalLength, tex: segTex });
    totalLength += len;
  }

  function samplePoint(distance) {
    const d = THREE.MathUtils.clamp(distance, 0, totalLength);
    for (const seg of segments) {
      if (d <= seg.startDist + seg.len || seg === segments[segments.length - 1]) {
        const t = seg.len > 0 ? (d - seg.startDist) / seg.len : 0;
        return {
          x: seg.x1 + (seg.x2 - seg.x1) * t,
          z: seg.z1 + (seg.z2 - seg.z1) * t,
          yaw: Math.atan2(seg.x2 - seg.x1, seg.z2 - seg.z1),
        };
      }
    }
    return { x: points[0][0], z: points[0][1], yaw: 0 };
  }

  return { group, segments, totalLength, samplePoint };
}

function makeBeltHubSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#11221b';
  ctx.fillRect(0, 0, 512, 144);
  ctx.strokeStyle = '#d4a843';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 128);

  ctx.fillStyle = '#f4efe2';
  ctx.font = '900 38px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BAND-EINWURF', 256, 54);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '800 24px system-ui, -apple-system, sans-serif';
  ctx.fillText('BARGELD HIER ABLADEN', 256, 104);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const EG_BELT_ROUTES = [
  {
    id: 'vanFeeder',
    shopId: null,
    fullAutoOnly: true,
    y: 0,
    points: [
      [-2.5, 2.2],
      [0.0, -1.2],
      [0.0, -4.2],
    ],
  },
  {
    id: 'hubToElevator',
    shopId: null,
    requiresElevator: true,
    y: 0,
    points: [
      [0.0, -4.2],
      [0.0, -18.5],
    ],
  },
  {
    id: 'kiosk',
    shopId: 'kiosk',
    y: 0,
    points: [
      [0.0, -4.2],
      [1.4, -4.2],
      [1.4, -1.2],
      [7.4, -1.2],
      [7.4, -8.0],
      [12.2, -8.0],
    ],
  },
  {
    id: 'sneaker',
    shopId: 'sneaker',
    y: 0,
    points: [
      [0.0, -4.2],
      [-1.4, -4.2],
      [-1.4, -1.2],
      [-7.4, -1.2],
      [-7.4, -18.0],
      [-12.2, -18.0],
    ],
  },
  {
    id: 'electronics',
    shopId: 'electronics',
    y: 0,
    points: [
      [7.4, -8.0],
      [7.4, -30.0],
      [12.2, -30.0],
    ],
  },
  {
    id: 'gucci',
    shopId: 'gucci',
    y: 0,
    points: [
      [-7.4, -18.0],
      [-7.4, -42.0],
      [-12.2, -42.0],
    ],
  },
];

const OG_BELT_ROUTES = [
  {
    id: 'supercar',
    shopId: 'supercar',
    y: WORLD_CONFIG.floor2Y,
    points: [
      [0.0, -20.8],
      [0.0, -23.1],
      [7.4, -23.1],
      [7.4, -32.0],
      [12.2, -32.0],
    ],
  },
  {
    id: 'island',
    shopId: 'island',
    y: WORLD_CONFIG.floor2Y,
    points: [
      [0.0, -20.8],
      [0.0, -23.1],
      [-7.4, -23.1],
      [-7.4, -38.0],
      [-12.2, -38.0],
    ],
  },
  {
    id: 'space',
    shopId: 'space',
    y: WORLD_CONFIG.floor2Y,
    points: [
      [7.4, -32.0],
      [7.4, -46.8],
      [0.0, -46.8],
      [0.0, -52.4],
    ],
  },
];

export function createAutomationSystem(scene) {
  const root = new THREE.Group();
  scene.add(root);

  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    metalness: 0.9,
    roughness: 0.16,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    metalness: 0.88,
    roughness: 0.18,
    emissive: '#a16207',
    emissiveIntensity: 0.35,
  });
  const shaftGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#bae6fd',
    transparent: true,
    opacity: 0.24,
    roughness: 0.06,
    metalness: 0.15,
    clearcoat: 0.9,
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
      col.castShadow = true;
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

  // Crown cap & sign
  const crown = new THREE.Mesh(new THREE.BoxGeometry(shaftW + 0.25, 0.32, shaftD + 0.25), goldMat);
  crown.position.y = shaftH;
  elevatorGroup.add(crown);

  const signTex = makeElevatorSignTexture();
  const frontSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 0.62),
    new THREE.MeshBasicMaterial({ map: signTex }),
  );
  frontSign.position.set(0, 3.05, shaftD / 2 + 0.04);
  elevatorGroup.add(frontSign);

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

  const crateTopTex = makeCashCrateTopTexture();
  const palletSideMat = new THREE.MeshStandardMaterial({
    color: '#22c55e',
    emissive: '#16a34a',
    emissiveIntensity: 0.35,
    roughness: 0.35,
  });
  const palletTopMat = new THREE.MeshStandardMaterial({
    map: crateTopTex,
    emissive: '#16a34a',
    emissiveIntensity: 0.25,
    roughness: 0.3,
  });
  const palletMats = [
    palletSideMat,
    palletSideMat,
    palletTopMat,
    palletSideMat,
    palletSideMat,
    palletSideMat,
  ];
  const palletGroup = new THREE.Group();
  for (let row = 0; row < 3; row++) {
    for (const px of [-0.36, 0.36]) {
      const stack = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 0.92), palletMats);
      stack.position.set(px, 0.32 + row * 0.36, 0);
      palletGroup.add(stack);
    }
  }
  palletGroup.visible = false;
  car.add(palletGroup);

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

  // Kompakter Einwurf-Trichter-Rahmen & gut lesbares Schild über dem Band-Start (ohne Durchgang zu blockieren!)
  const hopperFrameMat = new THREE.MeshStandardMaterial({
    color: '#143326',
    metalness: 0.45,
    roughness: 0.35,
  });
  const hopperBase = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.28, 1.0), hopperFrameMat);
  hopperBase.position.set(0, 0.14, 0);
  const hopperRim = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.08, 1.12), goldMat);
  hopperRim.position.set(0, 0.3, 0);

  const beltSignTex = makeBeltHubSignTexture();
  const beltSignMat = new THREE.MeshBasicMaterial({ map: beltSignTex, side: THREE.DoubleSide });
  const beltSign = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.5), beltSignMat);
  beltSign.position.set(0, 2.55, 0);
  const beltPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.4, 10), chromeMat);
  beltPostL.position.set(-0.92, 1.2, 0);
  const beltPostR = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.4, 10), chromeMat);
  beltPostR.position.set(0.92, 1.2, 0);

  beltHubGroup.add(beltOuter, beltFill, beltInner, hopperBase, hopperRim, beltSign, beltPostL, beltPostR);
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
    emissiveIntensity: 0.4,
    roughness: 0.35,
  });
  const ogBeltMat = new THREE.MeshStandardMaterial({
    map: ogBeltTex,
    emissive: '#ca8a04',
    emissiveMap: ogBeltTex,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });

  const crateGeo = new THREE.BoxGeometry(0.44, 0.24, 0.32);

  function instantiateBelts(routeDefs, baseMat, isUpper) {
    const list = [];
    for (const def of routeDefs) {
      const built = buildTrackGeometry(def.points, def.y, baseMat, chromeMat);
      built.group.visible = false;
      root.add(built.group);

      // 3 moving cash crates spaced evenly along each conveyor branch!
      const crateCount = Math.max(2, Math.min(5, Math.round(built.totalLength / 4.2)));
      const crates = [];
      for (let i = 0; i < crateCount; i++) {
        const mesh = new THREE.Mesh(crateGeo, palletMats);
        mesh.castShadow = true;
        mesh.visible = false;
        root.add(mesh);
        crates.push({
          mesh,
          dist: (i / crateCount) * built.totalLength,
        });
      }

      list.push({
        ...def,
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

  // =========================================================================
  // 3. STUFE 4 (VOLLAUTOMATIK): ÜBERKOPF-ROHRPOST-PIPELINE & 6 GELD-DROHNEN!
  // =========================================================================
  const fullAutoGroup = new THREE.Group();
  fullAutoGroup.visible = false;
  root.add(fullAutoGroup);

  const tubeMat = new THREE.MeshPhysicalMaterial({
    color: '#fef08a',
    emissive: '#d4a843',
    emissiveIntensity: 0.42,
    transparent: true,
    opacity: 0.34,
    roughness: 0.08,
    metalness: 0.2,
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

  // 6 autonome 3D-Geld-Drohnen mit 4 rotierenden Rotoren & hängender Huebenthaler-Kiste!
  const droneBodyMat = new THREE.MeshStandardMaterial({ color: '#14422f', metalness: 0.65, roughness: 0.25 });
  const rotorMat = new THREE.MeshStandardMaterial({ color: '#d4a843', metalness: 0.85, roughness: 0.2 });
  const drones = [];
  for (let i = 0; i < 6; i++) {
    const drone = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.16, 14), droneBodyMat);
    drone.add(hull);
    const rotors = [];
    for (const [rx, rz] of [
      [-0.42, -0.42],
      [0.42, -0.42],
      [-0.42, 0.42],
      [0.42, 0.42],
    ]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.05), chromeMat);
      arm.position.set(rx * 0.5, 0, rz * 0.5);
      arm.rotation.y = Math.atan2(rz, rx);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.02, 0.06), rotorMat);
      blade.position.set(rx, 0.1, rz);
      drone.add(arm, blade);
      rotors.push(blade);
    }
    const payload = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.28), palletMats);
    payload.position.y = -0.24;
    drone.add(payload);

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

  const elevatorWorldCenter = new THREE.Vector3(0, 1.2, -19.65);
  const beltHubWorldCenter = new THREE.Vector3(
    WORLD_CONFIG.beltUnloadZone.x,
    0.5,
    WORLD_CONFIG.beltUnloadZone.z,
  );

  function notifyManualFeed() {
    feedActivityTimer = 3.2;
  }

  function reset() {
    elevState = 'loading';
    elevTimer = 0;
    elevY = 0.08;
    feedActivityTimer = 0;
    car.position.y = elevY;
    palletGroup.visible = false;
    fullAutoGroup.visible = false;
    beltHubGroup.visible = false;
    deliveryPopupAccum = 0;
    deliveryPopupTimer = 0;
    for (const b of allBelts) {
      b.built.group.visible = false;
      for (const c of b.crates) {
        c.mesh.visible = false;
      }
    }
  }

  function update(dt, { stats, unlockedShopIds, billSizeLevel, activeZoneId, onDeliverFX }) {
    animTime += dt;
    if (feedActivityTimer > 0) {
      feedActivityTimer = Math.max(0, feedActivityTimer - dt);
    }
    const billStyle = getBillStyle(billSizeLevel);
    palletSideMat.color.set(billStyle.color);

    const beltsActive = Boolean(stats?.beltsActive);
    const elevatorActive = Boolean(stats?.elevatorActive);
    const fullAutoActive = Boolean(stats?.fullAutoActive);
    const speedMult = stats?.speedMult ?? 1;
    // Geldkisten & Aufzug transportieren NUR Geld, wenn entweder Vollautomatik (Lv. 3+) aktiv ist
    // ODER der Spieler in der Teilautomatik (Lv. 1–2) gerade Bargeld eingeworfen hat!
    const hasCashFlow = fullAutoActive || feedActivityTimer > 0;

    // Band-Einwurfstation (sichtbar ab Lv. 1 Teilautomatik!)
    beltHubGroup.visible = beltsActive;
    if (beltsActive) {
      const inBeltZone = activeZoneId === 'belt';
      beltInner.rotation.z += dt * (inBeltZone ? 4.4 : hasCashFlow ? 2.2 : 0.7);
      const hubColor = fullAutoActive ? '#facc15' : inBeltZone || hasCashFlow ? '#4ade80' : '#38bdf8';
      beltOuter.material.color.set(hubColor);
      beltFill.material.color.set(hubColor);
      beltFill.material.opacity = inBeltZone ? 0.36 : 0.14 + Math.sin(animTime * 4) * 0.04;
    }

    // Stufe 4 Vollautomatik-Rohrpost & fliegende Geld-Drohnen animieren!
    fullAutoGroup.visible = fullAutoActive;
    if (fullAutoActive) {
      const droneSpeed = 0.24 * speedMult;
      for (const d of drones) {
        d.t += dt * droneSpeed * d.dir;
        if (d.t >= 1) {
          d.t = 1;
          d.dir = -1;
          if (onDeliverFX && stats.targetShop && SHOP_LAYOUTS[stats.targetShop.id]) {
            onDeliverFX(d.mesh.position.clone(), SHOP_LAYOUTS[stats.targetShop.id].counterTarget, stats.targetShop);
          }
        } else if (d.t <= 0) {
          d.t = 0;
          d.dir = 1;
        }
        const curve = pipelineCurves[d.curveIdx];
        const pt = curve.getPointAt(THREE.MathUtils.clamp(d.t, 0, 1));
        d.mesh.position.set(pt.x, pt.y - 0.55 + Math.sin(animTime * 4 + d.curveIdx) * 0.15, pt.z);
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
      palletGroup.visible = false;
      elevState = 'loading';
      elevTimer = 0;
    } else {
      const topY = WORLD_CONFIG.floor2Y + 0.08;
      const travelSpeed = 3.2 * speedMult;
      const dwellTime = Math.max(0.35, 0.75 / speedMult);

      if (elevState === 'loading') {
        elevY = 0.08;
        palletGroup.visible = true;
        elevTimer += dt;
        const fillScale = THREE.MathUtils.clamp(elevTimer / dwellTime, 0.2, 1);
        palletGroup.scale.y = fillScale;
        if (elevTimer >= dwellTime) {
          elevTimer = 0;
          palletGroup.scale.y = 1;
          elevState = 'ascending';
        }
      } else if (elevState === 'ascending') {
        palletGroup.visible = true;
        elevY += travelSpeed * dt;
        if (elevY >= topY) {
          elevY = topY;
          elevTimer = 0;
          elevState = 'unloading';
          if (onDeliverFX && stats.targetShop && SHOP_LAYOUTS[stats.targetShop.id]) {
            const topOrigin = new THREE.Vector3(0, WORLD_CONFIG.floor2Y + 1.4, -20.5);
            onDeliverFX(topOrigin, SHOP_LAYOUTS[stats.targetShop.id].counterTarget, stats.targetShop);
          }
        }
      } else if (elevState === 'unloading') {
        elevY = topY;
        elevTimer += dt;
        const drainScale = THREE.MathUtils.clamp(1 - elevTimer / dwellTime, 0.05, 1);
        palletGroup.scale.y = drainScale;
        if (elevTimer >= dwellTime) {
          elevTimer = 0;
          palletGroup.visible = false;
          elevState = 'descending';
        }
      } else if (elevState === 'descending') {
        palletGroup.visible = false;
        elevY -= travelSpeed * 1.15 * dt;
        if (elevY <= 0.08) {
          elevY = 0.08;
          elevTimer = 0;
          elevState = 'loading';
        }
      }
      car.position.y = elevY;
    }

    // Update Conveyor Belts & Gliding Cash Crates
    const beltMoveSpeed = (hasCashFlow ? 3.6 : 0.75) * speedMult;
    for (const belt of allBelts) {
      const shopOk = belt.shopId === null || unlockedShopIds.includes(belt.shopId);
      let visible = false;
      if (belt.fullAutoOnly) {
        visible = fullAutoActive;
      } else if (belt.requiresElevator || belt.isUpper) {
        visible = elevatorActive && shopOk;
      } else {
        visible = beltsActive && shopOk;
      }
      belt.built.group.visible = visible;

      if (visible) {
        for (const seg of belt.built.segments) {
          // Increasing offset.y scrolls texture from V=1 (-Z) toward V=0 (+Z), matching crates!
          seg.tex.offset.y += dt * beltMoveSpeed * 0.42;
        }
      }

      const showCrates = visible && hasCashFlow;
      for (const crate of belt.crates) {
        crate.mesh.visible = showCrates;
        if (!showCrates) continue;

        crate.dist += beltMoveSpeed * dt;
        if (crate.dist >= belt.built.totalLength) {
          crate.dist -= belt.built.totalLength;
        }
        const pt = belt.built.samplePoint(crate.dist);
        crate.mesh.position.set(pt.x, belt.y + 0.19, pt.z);
        crate.mesh.rotation.y = pt.yaw;
      }
    }

    // Periodic delivery popup accumulation NUR für echte Vollautomatik (Lv. 3+)
    if (fullAutoActive && stats.throughputPerSec > 0) {
      deliveryPopupTimer += dt;
      deliveryPopupAccum += stats.throughputPerSec * dt;
    }
  }

  function consumeDeliveryPopup() {
    if (deliveryPopupTimer < 1.15 || deliveryPopupAccum <= 0) return 0;
    const amt = deliveryPopupAccum;
    deliveryPopupAccum = 0;
    deliveryPopupTimer = 0;
    return amt;
  }

  return {
    reset,
    update,
    notifyManualFeed,
    consumeDeliveryPopup,
    getBeltTargetPos() {
      return beltHubWorldCenter.clone();
    },
    getElevatorTargetPos() {
      return elevatorWorldCenter.clone().setY(Math.max(1.1, elevY + 0.9));
    },
  };
}
