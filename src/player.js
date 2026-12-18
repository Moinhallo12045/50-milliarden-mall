import * as THREE from 'three';
import {
  SHOPS,
  getBillStyle,
  getEscalatorConveyorVz,
  getSprintMultiplier,
  getWalkSpeed,
} from './economy.js';
import { drawTintedUELogo, onUELogoReady } from './ueLogo.js';
import { SHOP_LAYOUTS, WORLD_CONFIG, getRampY } from './world.js';

const EYE_HEIGHT = 1.68;
export const PLAYER_RADIUS = 0.45;
const MAX_STACK_BUNDLES = 16;

function makeBillTexture(style) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  function render() {
    ctx.clearRect(0, 0, 512, 256);

    // Rich banknote base
    ctx.fillStyle = style.color;
    ctx.fillRect(0, 0, 512, 256);

    // Ornate banknote inner & outer framing lines
    ctx.strokeStyle = style.bandColor;
    ctx.lineWidth = 14;
    ctx.strokeRect(14, 14, 484, 228);
    ctx.lineWidth = 4;
    ctx.strokeRect(30, 30, 452, 196);

    // Subtle guilloche oval emblem in the middle
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.beginPath();
    ctx.ellipse(256, 128, 138, 86, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sleek currency strap on the side (leaves center open for the real UE logo!)
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(72, 0, 54, 256);
    ctx.fillStyle = style.bandColor;
    ctx.fillRect(78, 0, 42, 256);

    // Genuine handwritten UE logo right in the center of the bill (no text!)
    drawTintedUELogo(ctx, 276, 128, 220, 128, style.bandColor, 0.96);

    tex.needsUpdate = true;
  }

  render();
  onUELogoReady(render);
  return tex;
}

export function resolveBoxCollision(pos, box, radius = PLAYER_RADIUS) {
  const minX = box.minX - radius;
  const maxX = box.maxX + radius;
  const minZ = box.minZ - radius;
  const maxZ = box.maxZ + radius;

  if (pos.x <= minX || pos.x >= maxX || pos.z <= minZ || pos.z >= maxZ) {
    return false;
  }

  const pushLeft = Math.abs(pos.x - minX);
  const pushRight = Math.abs(maxX - pos.x);
  const pushBack = Math.abs(pos.z - minZ);
  const pushFront = Math.abs(maxZ - pos.z);
  const minPush = Math.min(pushLeft, pushRight, pushBack, pushFront);

  if (minPush === pushLeft) pos.x = minX;
  else if (minPush === pushRight) pos.x = maxX;
  else if (minPush === pushBack) pos.z = minZ;
  else pos.z = maxZ;
  return true;
}

/**
 * Präzise 2D-OBB-Kollision (gedrehte Hitbox in der XZ-Ebene, z. B. für den schräg stehenden Geldtransporter).
 */
export function resolveOrientedBoxCollision(pos, obb, radius = PLAYER_RADIUS) {
  const cos = Math.cos(obb.rotY);
  const sin = Math.sin(obb.rotY);
  const dx = pos.x - obb.centerX;
  const dz = pos.z - obb.centerZ;

  const localPos = {
    x: dx * cos - dz * sin,
    z: dx * sin + dz * cos,
  };

  if (!resolveBoxCollision(localPos, obb, radius)) {
    return false;
  }

  pos.x = obb.centerX + localPos.x * cos + localPos.z * sin;
  pos.z = obb.centerZ - localPos.x * sin + localPos.z * cos;
  return true;
}

export function createEscalatorObstacles(config = WORLD_CONFIG) {
  const { leftRampX, rightRampX, rampStartZ, rampEndZ } = config;
  const buildForRamp = (rampX) => ({
    body: {
      minX: rampX.min,
      maxX: rampX.max,
      minZ: rampEndZ - 0.15,
      maxZ: rampStartZ - 0.55,
    },
    groundSideLeft: {
      minX: rampX.min - 0.04,
      maxX: rampX.min + 0.24,
      minZ: rampEndZ - 0.15,
      maxZ: rampStartZ + 1.25,
    },
    groundSideRight: {
      minX: rampX.max - 0.24,
      maxX: rampX.max + 0.04,
      minZ: rampEndZ - 0.15,
      maxZ: rampStartZ + 1.25,
    },
    upperSideLeft: {
      minX: rampX.min - 0.04,
      maxX: rampX.min + 0.24,
      minZ: rampEndZ - 1.25,
      maxZ: rampEndZ + 0.05,
    },
    upperSideRight: {
      minX: rampX.max - 0.24,
      maxX: rampX.max + 0.04,
      minZ: rampEndZ - 1.25,
      maxZ: rampEndZ + 0.05,
    },
  });
  return {
    left: buildForRamp(leftRampX),
    right: buildForRamp(rightRampX),
  };
}

/**
 * Reine, testbare Bewegungs- & Kollisionsauflösung über EG, Rolltreppen und 1. OG.
 */
export function resolvePlayerSurfaceMovement(
  pos,
  surface,
  prevX,
  prevZ,
  config = WORLD_CONFIG,
  escalatorObstacles = createEscalatorObstacles(config),
) {
  const {
    bounds,
    leftRampX,
    rightRampX,
    rampStartZ,
    rampEndZ,
    floor2Y,
    atriumVoid,
    secretPassage,
  } = config;

  const isInsideChannel = (x, rampX) => x >= rampX.min + 0.2 && x <= rampX.max - 0.2;

  if (surface === 'ground') {
    // Nur bewusstes Vorwärts-Betreten durch den vorderen Einstiegskanal startet die Rolltreppe!
    const enteringFromFront = prevZ > rampStartZ - 0.2 && pos.z <= rampStartZ - 0.08;
    if (enteringFromFront && isInsideChannel(prevX, leftRampX) && isInsideChannel(pos.x, leftRampX)) {
      pos.x = THREE.MathUtils.clamp(pos.x, leftRampX.min + 0.36, leftRampX.max - 0.36);
      pos.z = Math.min(pos.z, rampStartZ - 0.14);
      pos.y = getRampY(pos.z);
      return 'leftRamp';
    }
    if (enteringFromFront && isInsideChannel(prevX, rightRampX) && isInsideChannel(pos.x, rightRampX)) {
      pos.x = THREE.MathUtils.clamp(pos.x, rightRampX.min + 0.36, rightRampX.max - 0.36);
      pos.z = Math.min(pos.z, rampStartZ - 0.14);
      pos.y = getRampY(pos.z);
      return 'rightRamp';
    }

    // Anti-Tunneling-Schutz: Wer seitlich von außen gegen eine Rolltreppe läuft, darf auch bei hohem Lauftempo
    // niemals durch die schmale Balustrade in den Einstiegskanal gedrückt werden!
    const blockSideEntry = (rampX) => {
      const inRampZ =
        pos.z >= rampEndZ - 0.15 - PLAYER_RADIUS && pos.z <= rampStartZ + 1.25 + PLAYER_RADIUS;
      if (!inRampZ) return;
      const rightOuter = rampX.max + 0.04 + PLAYER_RADIUS;
      const leftOuter = rampX.min - 0.04 - PLAYER_RADIUS;
      if (prevX >= rampX.max && pos.x < rightOuter) {
        pos.x = rightOuter;
      } else if (prevX <= rampX.min && pos.x > leftOuter) {
        pos.x = leftOuter;
      }
    };
    blockSideEntry(leftRampX);
    blockSideEntry(rightRampX);

    // Seitenwangen (Balustraden bis zur Kammplatte) & massiver Unterbau dichten beide Rolltreppen im EG komplett ab
    resolveBoxCollision(pos, escalatorObstacles.left.groundSideLeft, PLAYER_RADIUS);
    resolveBoxCollision(pos, escalatorObstacles.left.groundSideRight, PLAYER_RADIUS);
    resolveBoxCollision(pos, escalatorObstacles.left.body, PLAYER_RADIUS);
    resolveBoxCollision(pos, escalatorObstacles.right.groundSideLeft, PLAYER_RADIUS);
    resolveBoxCollision(pos, escalatorObstacles.right.groundSideRight, PLAYER_RADIUS);
    resolveBoxCollision(pos, escalatorObstacles.right.body, PLAYER_RADIUS);

    if (config.truckObstacle.rotY !== undefined) {
      resolveOrientedBoxCollision(pos, config.truckObstacle, PLAYER_RADIUS);
    } else {
      resolveBoxCollision(pos, config.truckObstacle, PLAYER_RADIUS);
    }
    resolveBoxCollision(pos, config.fountainObstacle, PLAYER_RADIUS);
    resolveBoxCollision(pos, config.elevatorObstacle, PLAYER_RADIUS);
    resolveBoxCollision(pos, config.terminalObstacle, PLAYER_RADIUS);

    // Durchlaufbare Geheimwand hinter dem „Huebenthaler“-Poster (x < -12.35 bei z: -32..-28)
    const inSecretDoorway = pos.z >= secretPassage.minZ && pos.z <= secretPassage.maxZ;
    if (inSecretDoorway) {
      pos.x = THREE.MathUtils.clamp(pos.x, secretPassage.chamberMinX, bounds.maxX);
    } else {
      pos.x = THREE.MathUtils.clamp(pos.x, bounds.minX, bounds.maxX);
    }
    if (pos.x < bounds.minX - 0.15) {
      pos.z = THREE.MathUtils.clamp(pos.z, secretPassage.minZ, secretPassage.maxZ);
    } else {
      pos.z = THREE.MathUtils.clamp(pos.z, bounds.minZ, bounds.maxZ);
    }
    pos.y = 0;
    return 'ground';
  }

  if (surface === 'leftRamp') {
    pos.x = THREE.MathUtils.clamp(pos.x, leftRampX.min + 0.36, leftRampX.max - 0.36);
    if (pos.z > rampStartZ - 0.02) {
      pos.z = rampStartZ + 0.35;
      pos.y = 0;
      return 'ground';
    }
    if (pos.z < rampEndZ + 0.02) {
      pos.z = rampEndZ - 0.35;
      pos.y = floor2Y;
      return 'upper';
    }
    pos.y = getRampY(pos.z);
    return 'leftRamp';
  }

  if (surface === 'rightRamp') {
    pos.x = THREE.MathUtils.clamp(pos.x, rightRampX.min + 0.36, rightRampX.max - 0.36);
    if (pos.z > rampStartZ - 0.02) {
      pos.z = rampStartZ + 0.35;
      pos.y = 0;
      return 'ground';
    }
    if (pos.z < rampEndZ + 0.02) {
      pos.z = rampEndZ - 0.35;
      pos.y = floor2Y;
      return 'upper';
    }
    pos.y = getRampY(pos.z);
    return 'rightRamp';
  }

  // surface === 'upper'
  if (pos.z >= rampEndZ + 0.08) {
    const enteringFromTop = prevZ <= rampEndZ + 0.2;
    if (enteringFromTop && isInsideChannel(prevX, leftRampX) && isInsideChannel(pos.x, leftRampX)) {
      pos.x = THREE.MathUtils.clamp(pos.x, leftRampX.min + 0.36, leftRampX.max - 0.36);
      pos.z = Math.max(pos.z, rampEndZ + 0.14);
      pos.y = getRampY(pos.z);
      return 'leftRamp';
    }
    if (enteringFromTop && isInsideChannel(prevX, rightRampX) && isInsideChannel(pos.x, rightRampX)) {
      pos.x = THREE.MathUtils.clamp(pos.x, rightRampX.min + 0.36, rightRampX.max - 0.36);
      pos.z = Math.max(pos.z, rampEndZ + 0.14);
      pos.y = getRampY(pos.z);
      return 'rightRamp';
    }
    pos.z = rampEndZ - 0.25;
  }

  resolveBoxCollision(pos, escalatorObstacles.left.upperSideLeft, PLAYER_RADIUS);
  resolveBoxCollision(pos, escalatorObstacles.left.upperSideRight, PLAYER_RADIUS);
  resolveBoxCollision(pos, escalatorObstacles.right.upperSideLeft, PLAYER_RADIUS);
  resolveBoxCollision(pos, escalatorObstacles.right.upperSideRight, PLAYER_RADIUS);
  resolveBoxCollision(pos, atriumVoid, PLAYER_RADIUS);

  pos.x = THREE.MathUtils.clamp(pos.x, bounds.minX, bounds.maxX);
  pos.z = THREE.MathUtils.clamp(pos.z, bounds.minZ, rampEndZ + 0.1);
  pos.y = floor2Y;
  return 'upper';
}

function buildHandCashStack(camera) {
  const handRoot = new THREE.Group();
  handRoot.position.set(0.42, -0.34, -0.74);
  handRoot.rotation.set(0.18, -0.26, 0.06);
  camera.add(handRoot);

  // Higher-Poly sculpted sleeve, watchband, palm & articulated fingers holding the cash stack
  const sleeveMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#f1c27d', roughness: 0.55 });
  const goldWatchMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    metalness: 0.88,
    roughness: 0.18,
  });

  const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.28, 8, 16), sleeveMat);
  sleeve.rotation.x = Math.PI / 2;
  sleeve.position.set(0.04, -0.085, 0.26);
  handRoot.add(sleeve);

  const watchBand = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.014, 8, 20), goldWatchMat);
  watchBand.position.set(0.03, -0.08, 0.13);
  handRoot.add(watchBand);

  const palm = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.11, 8, 16), skinMat);
  palm.rotation.z = Math.PI / 2;
  palm.scale.set(0.58, 1, 1.12);
  palm.position.set(0, -0.055, 0.02);
  handRoot.add(palm);

  // Curved thumb + 4 fingers cradling the cash bundle
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.08, 6, 10), skinMat);
  thumb.rotation.set(0.45, 0, -0.75);
  thumb.position.set(-0.12, -0.02, 0.01);
  handRoot.add(thumb);

  for (let fi = 0; fi < 4; fi++) {
    const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.075, 6, 10), skinMat);
    finger.rotation.x = Math.PI / 2 - 0.25;
    finger.position.set(-0.07 + fi * 0.048, -0.055, -0.09);
    handRoot.add(finger);
  }

  const stackGroup = new THREE.Group();
  stackGroup.position.set(0, -0.015, 0);
  handRoot.add(stackGroup);

  let currentBillLevel = -1;
  const bundleMat = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.1 });

  // 16 Hand-Geldstapel als 1 einziger InstancedMesh Draw-Call (statt bis zu 16×6 = 96 Draw Calls!)
  const bundleGeo = new THREE.BoxGeometry(0.26, 0.026, 0.14);
  const stackInstanced = new THREE.InstancedMesh(bundleGeo, bundleMat, MAX_STACK_BUNDLES);
  stackInstanced.frustumCulled = false;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < MAX_STACK_BUNDLES; i++) {
    dummy.position.set(
      Math.sin(i * 1.9) * 0.008,
      i * 0.027,
      Math.cos(i * 2.3) * 0.006,
    );
    dummy.rotation.set(0, Math.sin(i * 1.4) * 0.06, 0);
    dummy.updateMatrix();
    stackInstanced.setMatrixAt(i, dummy.matrix);
  }
  stackInstanced.instanceMatrix.needsUpdate = true;
  stackInstanced.count = 0;
  stackGroup.add(stackInstanced);

  function applyBillStyle(billSizeLevel) {
    if (billSizeLevel === currentBillLevel) return;
    currentBillLevel = billSizeLevel;
    const style = getBillStyle(billSizeLevel);
    if (bundleMat.map) bundleMat.map.dispose();
    bundleMat.map = makeBillTexture(style);
    bundleMat.needsUpdate = true;
  }

  applyBillStyle(0);

  return {
    handRoot,
    stackInstanced,
    applyBillStyle,
  };
}

export function createPlayerController(camera) {
  const pos = new THREE.Vector3(WORLD_CONFIG.spawn.x, WORLD_CONFIG.spawn.y, WORLD_CONFIG.spawn.z);
  let yaw = WORLD_CONFIG.spawn.yaw;
  let pitch = WORLD_CONFIG.spawn.pitch;
  let surface = 'ground'; // 'ground' | 'leftRamp' | 'rightRamp' | 'upper'
  let bobTimer = 0;
  let actionPulse = 0;

  const keys = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
    interact: false,
  };

  // Virtuelle Touch-Eingaben (Phone & Tablet)
  const virtualInput = {
    moveX: 0,
    moveZ: 0,
    sprint: false,
    interact: false,
  };

  const hand = buildHandCashStack(camera);

  const escalatorObstacles = createEscalatorObstacles(WORLD_CONFIG);

  function syncCamera(bobOffset = 0) {
    camera.position.set(pos.x, pos.y + EYE_HEIGHT + bobOffset, pos.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
    camera.rotation.z = 0;
  }

  function resetToSpawn() {
    pos.set(WORLD_CONFIG.spawn.x, WORLD_CONFIG.spawn.y, WORLD_CONFIG.spawn.z);
    yaw = WORLD_CONFIG.spawn.yaw;
    pitch = WORLD_CONFIG.spawn.pitch;
    surface = 'ground';
    bobTimer = 0;
    actionPulse = 0;
    clearKeys();
    syncCamera(0);
  }

  function clearKeys() {
    keys.forward = false;
    keys.backward = false;
    keys.left = false;
    keys.right = false;
    keys.sprint = false;
    keys.interact = false;
    virtualInput.moveX = 0;
    virtualInput.moveZ = 0;
    virtualInput.sprint = false;
    virtualInput.interact = false;
  }

  function setVirtualMove(mx, mz) {
    const cx = THREE.MathUtils.clamp(Number(mx) || 0, -1, 1);
    const cz = THREE.MathUtils.clamp(Number(mz) || 0, -1, 1);
    virtualInput.moveX = Math.abs(cx) < 0.08 ? 0 : cx;
    virtualInput.moveZ = Math.abs(cz) < 0.08 ? 0 : cz;
    virtualInput.sprint = Math.hypot(virtualInput.moveX, virtualInput.moveZ) > 0.85;
  }

  function setVirtualInteract(pressed) {
    virtualInput.interact = Boolean(pressed);
  }

  function setKey(code, pressed) {
    switch (code) {
      case 'KeyW':
      case 'ArrowUp':
        keys.forward = pressed;
        break;
      case 'KeyS':
      case 'ArrowDown':
        keys.backward = pressed;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        keys.left = pressed;
        break;
      case 'KeyD':
      case 'ArrowRight':
        keys.right = pressed;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        keys.sprint = pressed;
        break;
      case 'KeyF':
        keys.interact = pressed;
        break;
      default:
        break;
    }
  }

  let mouseSensitivity = 1.0;

  function setMouseSensitivity(nextSens) {
    mouseSensitivity = THREE.MathUtils.clamp(Number(nextSens) || 1.0, 0.4, 2.5);
  }

  function onMouseMove(dx, dy) {
    // Filtert nur echte Browser-/PointerLock-Acquire-Warp-Spikes, kappt schnelle Drehungen aber sanft statt sie zu verwerfen
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
    if (Math.abs(dx) > 650 || Math.abs(dy) > 650) return;
    const clampedDx = THREE.MathUtils.clamp(dx, -180, 180);
    const clampedDy = THREE.MathUtils.clamp(dy, -180, 180);
    const sensitivity = 0.0021 * mouseSensitivity;
    yaw -= clampedDx * sensitivity;
    pitch = THREE.MathUtils.clamp(pitch - clampedDy * sensitivity, -1.3, 1.3);
  }

  function resolveMovement(prevX, prevZ) {
    surface = resolvePlayerSurfaceMovement(
      pos,
      surface,
      prevX,
      prevZ,
      WORLD_CONFIG,
      escalatorObstacles,
    );
  }

  function detectActiveZone() {
    // 1. Armored Truck Pickup Zone (EG)
    const pz = WORLD_CONFIG.pickupZone;
    if (Math.abs(pos.y - pz.y) < 1.6) {
      const dist = Math.hypot(pos.x - pz.x, pos.z - pz.z);
      if (dist <= pz.radius) {
        return { type: 'pickup', id: 'pickup' };
      }
    }

    // 2. Physical 3D Upgrade Terminal beside Armored Truck (EG)
    const tz = WORLD_CONFIG.terminalZone;
    if (Math.abs(pos.y - tz.y) < 1.6) {
      const dist = Math.hypot(pos.x - tz.x, pos.z - tz.z);
      if (dist <= tz.radius) {
        return { type: 'terminal', id: 'terminal' };
      }
    }

    // 2b. EG-Fließband-Einwurfstation (Teilautomatik Lv. 1+)
    const bz = WORLD_CONFIG.beltUnloadZone;
    if (Math.abs(pos.y - bz.y) < 1.6) {
      const dist = Math.hypot(pos.x - bz.x, pos.z - bz.z);
      if (dist <= bz.radius) {
        return { type: 'belt', id: 'belt' };
      }
    }

    // 3. Cash Elevator Auto-Unload Zone right between the escalators (EG)
    const ez = WORLD_CONFIG.elevatorUnloadZone;
    if (Math.abs(pos.y - ez.y) < 1.6) {
      const dist = Math.hypot(pos.x - ez.x, pos.z - ez.z);
      if (dist <= ez.radius) {
        return { type: 'elevator', id: 'elevator' };
      }
    }

    // 4. Versteckte Geheimkammer-Slotmachine & Mall-Kaufvertrag-Pult hinter dem Huebenthaler-Poster!
    const sz = WORLD_CONFIG.slotZone;
    if (Math.abs(pos.y - sz.y) < 1.6) {
      const dist = Math.hypot(pos.x - sz.x, pos.z - sz.z);
      if (dist <= sz.radius) {
        return { type: 'slotmachine', id: 'slotmachine' };
      }
    }

    const dz = WORLD_CONFIG.secretDealZone;
    if (dz && Math.abs(pos.y - dz.y) < 1.6) {
      const dist = Math.hypot(pos.x - dz.x, pos.z - dz.z);
      if (dist <= dz.radius) {
        return { type: 'secretDeal', id: 'secretDeal' };
      }
    }

    // 5. Any of the 7 Shops
    for (const shop of SHOPS) {
      const layout = SHOP_LAYOUTS[shop.id];
      if (Math.abs(pos.y - layout.y) > 1.8) continue;
      const dist = Math.hypot(pos.x - layout.zoneX, pos.z - layout.zoneZ);
      if (dist <= layout.zoneRadius) {
        return { type: 'shop', id: shop.id, shop, layout };
      }
    }

    return null;
  }

  function update(
    dt,
    { permUpgrades, buffs = null, billSizeLevel, carriedCash, maxCapacity, activeAction },
  ) {
    const moveZ = THREE.MathUtils.clamp(
      (keys.forward ? 1 : 0) - (keys.backward ? 1 : 0) + virtualInput.moveZ,
      -1,
      1,
    );
    const moveX = THREE.MathUtils.clamp(
      (keys.right ? 1 : 0) - (keys.left ? 1 : 0) + virtualInput.moveX,
      -1,
      1,
    );
    const moveMag = Math.min(1, Math.hypot(moveX, moveZ));
    const isMoving = moveMag > 0.05;
    const sprinting = (keys.sprint || virtualInput.sprint) && isMoving;

    let playerVx = 0;
    let playerVz = 0;

    if (isMoving) {
      const baseSpeed = getWalkSpeed(permUpgrades, buffs);
      const speed = (sprinting ? baseSpeed * getSprintMultiplier(permUpgrades) : baseSpeed) * moveMag;

      const forwardX = -Math.sin(yaw);
      const forwardZ = -Math.cos(yaw);
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);

      const rawX = forwardX * moveZ + rightX * moveX;
      const rawZ = forwardZ * moveZ + rightZ * moveX;
      const len = Math.hypot(rawX, rawZ) || 1;
      playerVx = (rawX / len) * speed;
      playerVz = (rawZ / len) * speed;
    }

    // Gegenläufige Rolltreppen-Physik mit weichem Einstiegs-Puffer (man ist am unteren/oberen Ende NIE gefangen!)
    let conveyorVz = getEscalatorConveyorVz(surface, permUpgrades);
    if (conveyorVz !== 0) {
      const distFromBottom = WORLD_CONFIG.rampStartZ - pos.z;
      const distFromTop = pos.z - WORLD_CONFIG.rampEndZ;
      const nearEdge = Math.min(distFromBottom, distFromTop);
      if (nearEdge < 1.35) {
        const rampIn = THREE.MathUtils.clamp(nearEdge / 1.35, 0, 1);
        // Wer am Einstieg sofort rückwärts/entgegensteuert, kommt ohne Sog direkt runter!
        if (Math.abs(playerVz) > 0.25 && Math.sign(playerVz) !== Math.sign(conveyorVz)) {
          conveyorVz = 0;
        } else {
          conveyorVz *= rampIn;
        }
      }
    }
    const totalVx = playerVx;
    const totalVz = playerVz + conveyorVz;

    if (totalVx !== 0 || totalVz !== 0) {
      const prevX = pos.x;
      const prevZ = pos.z;
      pos.x += totalVx * dt;
      pos.z += totalVz * dt;
      resolveMovement(prevX, prevZ);
    }

    if (isMoving) {
      bobTimer += dt * (sprinting ? 12.5 : 8.5);
    } else {
      bobTimer = 0;
    }

    const bobY = isMoving ? Math.sin(bobTimer) * 0.045 : 0;
    syncCamera(bobY);

    // Animate First-Person hand & growing cash stack (1 Draw Call via InstancedMesh!)
    hand.applyBillStyle(billSizeLevel);
    const fillRatio = maxCapacity > 0 ? THREE.MathUtils.clamp(carriedCash / maxCapacity, 0, 1) : 0;
    const visibleCount = carriedCash > 0.01 ? Math.max(1, Math.ceil(fillRatio * MAX_STACK_BUNDLES)) : 0;
    hand.stackInstanced.count = visibleCount;

    if (activeAction === 'spend' || activeAction === 'pickup') {
      actionPulse += dt * 16;
    } else {
      actionPulse = Math.max(0, actionPulse - dt * 10);
    }

    const swayX = isMoving ? Math.cos(bobTimer * 0.5) * 0.016 : 0;
    const swayY = isMoving ? Math.abs(Math.sin(bobTimer * 0.5)) * 0.016 : 0;
    const thrust = activeAction ? Math.sin(actionPulse) * 0.032 : 0;

    hand.handRoot.position.set(0.42 + swayX, -0.35 - swayY + thrust * 0.35, -0.74 - thrust);
    hand.handRoot.rotation.set(
      0.18 + (activeAction === 'spend' ? -0.14 : 0),
      -0.26,
      0.06 + swayX * 1.4,
    );

    return detectActiveZone();
  }

  function getHandWorldPosition(targetVec = new THREE.Vector3()) {
    hand.handRoot.getWorldPosition(targetVec);
    return targetVec;
  }

  function setHandVisible(visible) {
    hand.handRoot.visible = Boolean(visible);
  }

  resetToSpawn();

  return {
    pos,
    keys,
    get yaw() {
      return yaw;
    },
    get floor() {
      return surface === 'upper' ? 2 : 1;
    },
    get surface() {
      return surface;
    },
    setKey,
    clearKeys,
    setVirtualMove,
    setVirtualInteract,
    get isInteracting() {
      return keys.interact || virtualInput.interact;
    },
    setMouseSensitivity,
    onMouseMove,
    resetToSpawn,
    update,
    detectActiveZone,
    getHandWorldPosition,
    setHandVisible,
  };
}
