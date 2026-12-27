import * as THREE from 'three';
import { createCashBundleBoxGeometry, getSharedCashBundleMaterials } from './cashVisuals.js';
import {
  SHOPS,
  getBillStyle,
  getEscalatorConveyorVz,
  getSprintMultiplier,
  getWalkSpeed,
} from './economy.js';
import { mergeColoredParts } from './meshBatcher.js';
import { SHOP_LAYOUTS, WORLD_CONFIG, getRampY } from './world.js';

const EYE_HEIGHT = 1.68;
export const PLAYER_RADIUS = 0.45;
const MAX_STACK_BUNDLES = 16;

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
 * Sanfte 2D-Kreiskollision in der XZ-Ebene (z. B. für Brunnen, Terminal, Palmenkübel).
 */
export function resolveCircleCollision(pos, circle, radius = PLAYER_RADIUS) {
  const minDist = circle.radius + radius;
  const dx = pos.x - circle.x;
  const dz = pos.z - circle.z;
  const distSq = dx * dx + dz * dz;
  if (distSq >= minDist * minDist) {
    return false;
  }
  if (distSq < 1e-8) {
    pos.x = circle.x + minDist;
    return true;
  }
  const dist = Math.sqrt(distSq);
  const scale = minDist / dist;
  pos.x = circle.x + dx * scale;
  pos.z = circle.z + dz * scale;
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
  const { leftRampX, rightRampX, rampStartZ, rampEndZ, floor2Y } = config;
  const clearT = Math.min(0.85, Math.max(0.45, (2.4 + 0.92) / floor2Y));
  const underClearZ = rampStartZ - clearT * (rampStartZ - rampEndZ);
  const buildForRamp = (rampX) => ({
    body: {
      minX: rampX.min,
      maxX: rampX.max,
      minZ: underClearZ,
      maxZ: rampStartZ - 0.55,
    },
    groundSideLeft: {
      minX: rampX.min - 0.04,
      maxX: rampX.min + 0.2,
      minZ: underClearZ,
      maxZ: rampStartZ + 1.25,
    },
    groundSideRight: {
      minX: rampX.max - 0.2,
      maxX: rampX.max + 0.04,
      minZ: underClearZ,
      maxZ: rampStartZ + 1.25,
    },
    upperSideLeft: {
      minX: rampX.min - 0.04,
      maxX: rampX.min + 0.2,
      minZ: rampEndZ - 1.25,
      maxZ: rampEndZ + 0.05,
    },
    upperSideRight: {
      minX: rampX.max - 0.2,
      maxX: rampX.max + 0.04,
      minZ: rampEndZ - 1.25,
      maxZ: rampEndZ + 0.05,
    },
  });
  return {
    underClearZ,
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
  dynamicState = null,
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
    thomasBreakRoom,
  } = config;

  const isInsideChannel = (x, rampX) => x >= rampX.min + 0.32 && x <= rampX.max - 0.32;
  const isWithinRampOuter = (x, rampX) => x >= rampX.min && x <= rampX.max;

  const resolveShopAutomationObstacles = (floorNum) => {
    const obstaclesByShop = config.shopAutomationObstacles;
    if (!obstaclesByShop || !dynamicState) return;
    const perm = dynamicState.permUpgrades;
    const hasEG = (perm?.conveyorEG ?? 0) >= 1;
    const floorAllowed = floorNum === 1 ? hasEG : hasEG && (perm?.moneyElevator ?? 0) >= 1;
    if (!floorAllowed) return;
    const unlockedSet = Array.isArray(dynamicState.unlockedShopIds)
      ? new Set(dynamicState.unlockedShopIds)
      : null;
    const shopAuto = dynamicState.shopAutomation;
    if (!shopAuto) return;
    for (const [shopId, entry] of Object.entries(obstaclesByShop)) {
      if (entry.floor !== floorNum) continue;
      if (unlockedSet && !unlockedSet.has(shopId)) continue;
      const auto = shopAuto[shopId];
      if (!auto || (auto.stage1Level ?? 0) < 1) continue;
      // Von der Wand Richtung Gang auflösen -> schiebt den Spieler immer sauber in den freien Laufweg
      if ((auto.stage2Level ?? 0) >= 1) {
        resolveBoxCollision(pos, entry.machineBox, PLAYER_RADIUS);
      }
      resolveBoxCollision(pos, entry.bufferBox, PLAYER_RADIUS);
    }
  };

  const resolveVehicleFrontObstacles = (floorNum) => {
    if (!dynamicState?.carryingVehicle || !Number.isFinite(dynamicState?.yaw)) return;
    const yaw = dynamicState.yaw;
    const frontOffset = dynamicState.frontOffset ?? 0.82;
    const vehicleRadius = dynamicState.vehicleRadius ?? 0.42;
    const frontPos = {
      x: pos.x - Math.sin(yaw) * frontOffset,
      z: pos.z - Math.cos(yaw) * frontOffset,
    };
    const origX = frontPos.x;
    const origZ = frontPos.z;

    if (floorNum === 1) {
      if (config.truckObstacle.rotY !== undefined) {
        resolveOrientedBoxCollision(frontPos, config.truckObstacle, vehicleRadius);
      } else {
        resolveBoxCollision(frontPos, config.truckObstacle, vehicleRadius);
      }
      if (config.truckDoorObstacles) {
        for (const door of config.truckDoorObstacles) {
          resolveOrientedBoxCollision(frontPos, door, vehicleRadius);
        }
      }
      if (config.fountainCircle) {
        resolveCircleCollision(frontPos, config.fountainCircle, vehicleRadius);
      } else {
        resolveBoxCollision(frontPos, config.fountainObstacle, vehicleRadius);
      }
      resolveBoxCollision(frontPos, config.elevatorObstacle, vehicleRadius);
      if (config.funnelObstacle && (dynamicState?.permUpgrades?.conveyorEG ?? 0) >= 1) {
        resolveBoxCollision(frontPos, config.funnelObstacle, vehicleRadius);
      }
      if (config.terminalCircle) {
        resolveCircleCollision(frontPos, config.terminalCircle, vehicleRadius);
      } else {
        resolveBoxCollision(frontPos, config.terminalObstacle, vehicleRadius);
      }
      const obstaclesByShop = config.shopAutomationObstacles;
      if (obstaclesByShop && (dynamicState?.permUpgrades?.conveyorEG ?? 0) >= 1 && dynamicState.shopAutomation) {
        const unlockedSet = Array.isArray(dynamicState.unlockedShopIds)
          ? new Set(dynamicState.unlockedShopIds)
          : null;
        for (const [shopId, entry] of Object.entries(obstaclesByShop)) {
          if (entry.floor !== 1) continue;
          if (unlockedSet && !unlockedSet.has(shopId)) continue;
          const auto = dynamicState.shopAutomation[shopId];
          if (!auto || (auto.stage1Level ?? 0) < 1) continue;
          if ((auto.stage2Level ?? 0) >= 1) {
            resolveBoxCollision(frontPos, entry.machineBox, vehicleRadius);
          }
          resolveBoxCollision(frontPos, entry.bufferBox, vehicleRadius);
        }
      }
      if (config.wallPillarCircles) {
        for (const circle of config.wallPillarCircles) {
          resolveCircleCollision(frontPos, circle, vehicleRadius);
        }
      }
      if (config.groundCircles) {
        for (const circle of config.groundCircles) {
          resolveCircleCollision(frontPos, circle, vehicleRadius);
        }
      }
      if (config.groundObstacles) {
        for (const box of config.groundObstacles) {
          resolveBoxCollision(frontPos, box, vehicleRadius);
        }
      }
      // Außenwände (Geheimkammer & Thomas' Pausenraum nicht blockieren)
      const inSecretDoor = pos.z >= secretPassage.minZ && pos.z <= secretPassage.maxZ;
      const inBreakDoor =
        thomasBreakRoom && pos.z >= thomasBreakRoom.doorMinZ && pos.z <= thomasBreakRoom.doorMaxZ;
      if (!inSecretDoor && pos.x >= bounds.minX - 0.1) {
        frontPos.x = Math.max(frontPos.x, bounds.minX + vehicleRadius * 0.25);
      }
      if (!inBreakDoor && pos.x <= bounds.maxX + 0.1) {
        frontPos.x = Math.min(frontPos.x, bounds.maxX - vehicleRadius * 0.25);
      }
      if (frontPos.z < bounds.minZ + vehicleRadius * 0.25) {
        frontPos.z = bounds.minZ + vehicleRadius * 0.25;
      }
      if (frontPos.z > bounds.maxZ - vehicleRadius * 0.25) {
        frontPos.z = bounds.maxZ - vehicleRadius * 0.25;
      }
    } else if (floorNum === 2) {
      resolveBoxCollision(frontPos, config.elevatorObstacle, vehicleRadius);
      const obstaclesByShop = config.shopAutomationObstacles;
      if (
        obstaclesByShop &&
        (dynamicState?.permUpgrades?.conveyorEG ?? 0) >= 1 &&
        (dynamicState?.permUpgrades?.moneyElevator ?? 0) >= 1 &&
        dynamicState.shopAutomation
      ) {
        const unlockedSet = Array.isArray(dynamicState.unlockedShopIds)
          ? new Set(dynamicState.unlockedShopIds)
          : null;
        for (const [shopId, entry] of Object.entries(obstaclesByShop)) {
          if (entry.floor !== 2) continue;
          if (unlockedSet && !unlockedSet.has(shopId)) continue;
          const auto = dynamicState.shopAutomation[shopId];
          if (!auto || (auto.stage1Level ?? 0) < 1) continue;
          if ((auto.stage2Level ?? 0) >= 1) {
            resolveBoxCollision(frontPos, entry.machineBox, vehicleRadius);
          }
          resolveBoxCollision(frontPos, entry.bufferBox, vehicleRadius);
        }
      }
      if (config.wallPillarCircles) {
        for (const circle of config.wallPillarCircles) {
          resolveCircleCollision(frontPos, circle, vehicleRadius);
        }
      }
      if (config.upperObstacles) {
        for (const box of config.upperObstacles) {
          resolveBoxCollision(frontPos, box, vehicleRadius);
        }
      }
      resolveBoxCollision(frontPos, atriumVoid, vehicleRadius);
      frontPos.x = THREE.MathUtils.clamp(frontPos.x, bounds.minX + vehicleRadius * 0.2, bounds.maxX - vehicleRadius * 0.2);
      frontPos.z = Math.max(frontPos.z, bounds.minZ + vehicleRadius * 0.2);
    }

    const pushDx = frontPos.x - origX;
    const pushDz = frontPos.z - origZ;
    if (pushDx !== 0 || pushDz !== 0) {
      pos.x += pushDx;
      pos.z += pushDz;
      // Spieler anschließend nochmals sauber gegen eigene Hindernisse auflösen (nie in Wände drücken!)
      if (floorNum === 1) {
        if (config.funnelObstacle && (dynamicState?.permUpgrades?.conveyorEG ?? 0) >= 1) {
          resolveBoxCollision(pos, config.funnelObstacle, PLAYER_RADIUS);
        }
        if (config.fountainCircle) {
          resolveCircleCollision(pos, config.fountainCircle, PLAYER_RADIUS);
        }
        resolveBoxCollision(pos, config.elevatorObstacle, PLAYER_RADIUS);
        if (config.terminalCircle) {
          resolveCircleCollision(pos, config.terminalCircle, PLAYER_RADIUS);
        }
        resolveShopAutomationObstacles(1);
        pos.x = THREE.MathUtils.clamp(pos.x, secretPassage.chamberMinX, thomasBreakRoom ? thomasBreakRoom.roomMaxX : bounds.maxX);
        pos.z = THREE.MathUtils.clamp(pos.z, bounds.minZ, bounds.maxZ);
      } else {
        resolveBoxCollision(pos, config.elevatorObstacle, PLAYER_RADIUS);
        resolveShopAutomationObstacles(2);
        resolveBoxCollision(pos, atriumVoid, PLAYER_RADIUS);
        pos.x = THREE.MathUtils.clamp(pos.x, bounds.minX, bounds.maxX);
      }
    }
  };

  if (surface === 'ground') {
    const escalatorsRepaired = (dynamicState?.permUpgrades?.escalatorRepair ?? 1) >= 1;
    // Bewusstes Betreten über den vorderen Einstiegskanal (nur bei reparierten Rolltreppen!)
    const enteringFromFront = prevZ >= rampStartZ - 0.35 && pos.z <= rampStartZ - 0.05;
    if (escalatorsRepaired && enteringFromFront && isWithinRampOuter(prevX, leftRampX) && isInsideChannel(pos.x, leftRampX)) {
      pos.x = THREE.MathUtils.clamp(pos.x, leftRampX.min + 0.66, leftRampX.max - 0.66);
      pos.z = Math.min(pos.z, rampStartZ - 0.14);
      pos.y = getRampY(pos.z);
      return 'leftRamp';
    }
    if (escalatorsRepaired && enteringFromFront && isWithinRampOuter(prevX, rightRampX) && isInsideChannel(pos.x, rightRampX)) {
      pos.x = THREE.MathUtils.clamp(pos.x, rightRampX.min + 0.66, rightRampX.max - 0.66);
      pos.z = Math.min(pos.z, rampStartZ - 0.14);
      pos.y = getRampY(pos.z);
      return 'rightRamp';
    }
    if (!escalatorsRepaired) {
      const barrierZ = rampStartZ + 0.85;
      if (pos.z < barrierZ && pos.z >= rampEndZ - 0.5) {
        if (isWithinRampOuter(pos.x, leftRampX) || isWithinRampOuter(pos.x, rightRampX)) {
          if (prevZ >= barrierZ - 0.25) {
            pos.z = barrierZ + PLAYER_RADIUS * 0.2;
          }
        }
      }
    }

    // Anti-Tunneling-Schutz: Wer seitlich von außen gegen eine Rolltreppe läuft, darf auch bei hohem Lauftempo
    // niemals durch die schmale Balustrade in den Einstiegskanal gedrückt werden (nur flacher vorderer Bereich!)
    const underClearZ = escalatorObstacles.underClearZ ?? (rampEndZ - 0.15);
    const blockSideEntry = (rampX) => {
      const inRampZ =
        pos.z >= underClearZ - PLAYER_RADIUS && pos.z <= rampStartZ + 1.25;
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
    if (config.truckDoorObstacles) {
      for (const door of config.truckDoorObstacles) {
        resolveOrientedBoxCollision(pos, door, PLAYER_RADIUS);
      }
    }
    if (config.fountainCircle) {
      resolveCircleCollision(pos, config.fountainCircle, PLAYER_RADIUS);
    } else {
      resolveBoxCollision(pos, config.fountainObstacle, PLAYER_RADIUS);
    }
    resolveBoxCollision(pos, config.elevatorObstacle, PLAYER_RADIUS);
    if (config.funnelObstacle && (dynamicState?.permUpgrades?.conveyorEG ?? 0) >= 1) {
      resolveBoxCollision(pos, config.funnelObstacle, PLAYER_RADIUS);
    }
    resolveShopAutomationObstacles(1);
    if (config.terminalCircle) {
      resolveCircleCollision(pos, config.terminalCircle, PLAYER_RADIUS);
    } else {
      resolveBoxCollision(pos, config.terminalObstacle, PLAYER_RADIUS);
    }

    // Raum-/Türstatus VOR Wand-Säulen & Hindernissen bestimmen -> verhindert Teleport durch Overshoot!
    const secretRoomMinZ = secretPassage.roomMinZ ?? secretPassage.minZ;
    const secretRoomMaxZ = secretPassage.roomMaxZ ?? secretPassage.maxZ;
    const prevInSecretDoorway = prevZ >= secretPassage.minZ && prevZ <= secretPassage.maxZ;
    const inSecretDoorway = pos.z >= secretPassage.minZ && pos.z <= secretPassage.maxZ;
    const wasDeepInSecretChamber =
      prevX < -13.15 && prevZ >= secretRoomMinZ && prevZ <= secretRoomMaxZ;
    const wasInSecretThreshold =
      prevX < bounds.minX - 0.15 && !wasDeepInSecretChamber && prevInSecretDoorway;
    const allowSecretX =
      wasDeepInSecretChamber || wasInSecretThreshold || (prevInSecretDoorway && inSecretDoorway);

    const prevInBreakRoomDoorway =
      thomasBreakRoom && prevZ >= thomasBreakRoom.doorMinZ && prevZ <= thomasBreakRoom.doorMaxZ;
    const inBreakRoomDoorway =
      thomasBreakRoom && pos.z >= thomasBreakRoom.doorMinZ && pos.z <= thomasBreakRoom.doorMaxZ;
    const wasDeepInBreakRoom =
      thomasBreakRoom &&
      prevX > 13.15 &&
      prevZ >= thomasBreakRoom.roomMinZ &&
      prevZ <= thomasBreakRoom.roomMaxZ;
    const wasInBreakRoomThreshold =
      thomasBreakRoom &&
      prevX > bounds.maxX + 0.15 &&
      !wasDeepInBreakRoom &&
      prevInBreakRoomDoorway;
    const allowBreakRoomX =
      Boolean(thomasBreakRoom) &&
      (wasDeepInBreakRoom || wasInBreakRoomThreshold || (prevInBreakRoomDoorway && inBreakRoomDoorway));

    // Pre-Clamp vor Säulen/Flankenwänden: verhindert, dass schnelles Sprinten hinter eine Säule (±13.0) schießt
    if (!allowSecretX && pos.x < bounds.minX) {
      pos.x = bounds.minX;
    }
    if (!allowBreakRoomX && pos.x > bounds.maxX) {
      pos.x = bounds.maxX;
    }

    if (config.wallPillarCircles) {
      for (const circle of config.wallPillarCircles) {
        resolveCircleCollision(pos, circle, PLAYER_RADIUS);
      }
    }
    if (config.groundCircles) {
      for (const circle of config.groundCircles) {
        resolveCircleCollision(pos, circle, PLAYER_RADIUS);
      }
    }
    if (config.groundObstacles) {
      for (const box of config.groundObstacles) {
        resolveBoxCollision(pos, box, PLAYER_RADIUS);
      }
    }

    // Anti-Tunneling für Geheimkammer-Seitenwände & Front-Glaswände von Thomas’ Pausenraum (ohne Türrahmen-Teleport!)
    if (wasDeepInSecretChamber && !inSecretDoorway) {
      pos.x = Math.min(pos.x, -13.38 - PLAYER_RADIUS);
    } else if (wasInSecretThreshold && !inSecretDoorway) {
      pos.z = THREE.MathUtils.clamp(pos.z, secretPassage.minZ, secretPassage.maxZ);
    }
    if (wasDeepInBreakRoom && !inBreakRoomDoorway) {
      pos.x = Math.max(pos.x, 13.38 + PLAYER_RADIUS);
    } else if (wasInBreakRoomThreshold && !inBreakRoomDoorway) {
      pos.z = THREE.MathUtils.clamp(pos.z, thomasBreakRoom.doorMinZ, thomasBreakRoom.doorMaxZ);
    }

    const minAllowedX = allowSecretX ? secretPassage.chamberMinX : bounds.minX;
    const maxAllowedX = allowBreakRoomX ? thomasBreakRoom.roomMaxX : bounds.maxX;

    pos.x = THREE.MathUtils.clamp(pos.x, minAllowedX, maxAllowedX);

    if (allowSecretX && pos.x < bounds.minX - 0.15) {
      pos.z = THREE.MathUtils.clamp(pos.z, secretRoomMinZ, secretRoomMaxZ);
    } else if (allowBreakRoomX && pos.x > bounds.maxX + 0.15) {
      pos.z = THREE.MathUtils.clamp(pos.z, thomasBreakRoom.roomMinZ, thomasBreakRoom.roomMaxZ);
    } else {
      pos.z = THREE.MathUtils.clamp(pos.z, bounds.minZ, bounds.maxZ);
    }
    resolveVehicleFrontObstacles(1);
    pos.y = 0;
    return 'ground';
  }

  if (surface === 'leftRamp') {
    pos.x = THREE.MathUtils.clamp(pos.x, leftRampX.min + 0.66, leftRampX.max - 0.66);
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
    pos.x = THREE.MathUtils.clamp(pos.x, rightRampX.min + 0.66, rightRampX.max - 0.66);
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
  // Anti-Tunneling an den oberen Rolltreppen-Seitenbalustraden (analog EG)
  const blockUpperSideEntry = (rampX) => {
    const inUpperSideZ = pos.z >= rampEndZ - 1.25 - PLAYER_RADIUS;
    if (!inUpperSideZ) return;
    const rightOuter = rampX.max + 0.04 + PLAYER_RADIUS;
    const leftOuter = rampX.min - 0.04 - PLAYER_RADIUS;
    if (prevX >= rampX.max && pos.x < rightOuter) {
      pos.x = rightOuter;
    } else if (prevX <= rampX.min && pos.x > leftOuter) {
      pos.x = leftOuter;
    }
  };
  blockUpperSideEntry(leftRampX);
  blockUpperSideEntry(rightRampX);

  const inLeftChannel = isWithinRampOuter(prevX, leftRampX) && isInsideChannel(pos.x, leftRampX);
  const inRightChannel = isWithinRampOuter(prevX, rightRampX) && isInsideChannel(pos.x, rightRampX);
  if (pos.z >= rampEndZ - 0.02) {
    const enteringFromTop = prevZ <= rampEndZ + 0.25;
    if (enteringFromTop && inLeftChannel) {
      pos.x = THREE.MathUtils.clamp(pos.x, leftRampX.min + 0.66, leftRampX.max - 0.66);
      pos.z = Math.max(pos.z, rampEndZ + 0.14);
      pos.y = getRampY(pos.z);
      return 'leftRamp';
    }
    if (enteringFromTop && inRightChannel) {
      pos.x = THREE.MathUtils.clamp(pos.x, rightRampX.min + 0.66, rightRampX.max - 0.66);
      pos.z = Math.max(pos.z, rampEndZ + 0.14);
      pos.y = getRampY(pos.z);
      return 'rightRamp';
    }
    pos.z = rampEndZ - 0.06 - PLAYER_RADIUS;
  }

  resolveBoxCollision(pos, escalatorObstacles.left.upperSideLeft, PLAYER_RADIUS);
  resolveBoxCollision(pos, escalatorObstacles.left.upperSideRight, PLAYER_RADIUS);
  resolveBoxCollision(pos, escalatorObstacles.right.upperSideLeft, PLAYER_RADIUS);
  resolveBoxCollision(pos, escalatorObstacles.right.upperSideRight, PLAYER_RADIUS);
  resolveBoxCollision(pos, config.elevatorObstacle, PLAYER_RADIUS);
  resolveShopAutomationObstacles(2);
  // Pre-Clamp vor OG-Wand-Säulen gegen Overshoot hinter ±13.0
  pos.x = THREE.MathUtils.clamp(pos.x, bounds.minX, bounds.maxX);
  if (config.wallPillarCircles) {
    for (const circle of config.wallPillarCircles) {
      resolveCircleCollision(pos, circle, PLAYER_RADIUS);
    }
  }
  if (config.upperObstacles) {
    for (const box of config.upperObstacles) {
      resolveBoxCollision(pos, box, PLAYER_RADIUS);
    }
  }
  resolveBoxCollision(pos, atriumVoid, PLAYER_RADIUS);

  pos.x = THREE.MathUtils.clamp(pos.x, bounds.minX, bounds.maxX);
  const maxUpperZ = inLeftChannel || inRightChannel ? rampEndZ : rampEndZ - 0.06 - PLAYER_RADIUS;
  pos.z = THREE.MathUtils.clamp(pos.z, bounds.minZ, maxUpperZ);
  resolveVehicleFrontObstacles(2);
  pos.y = floor2Y;
  return 'upper';
}

function makePhoneScreenTexture() {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 192;
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return null;
  const grad = ctx.createLinearGradient(0, 0, 0, 192);
  grad.addColorStop(0, '#0f3626');
  grad.addColorStop(1, '#081c14');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 192);
  ctx.strokeStyle = '#d4a843';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 120, 184);
  ctx.fillStyle = '#34d399';
  ctx.fillRect(14, 16, 100, 18);
  ctx.fillStyle = '#052e16';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BANKING [U]', 64, 25);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'italic bold 36px system-ui, sans-serif';
  ctx.fillText('ue', 64, 88);
  ctx.strokeStyle = '#4ade80';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(16, 146);
  ctx.lineTo(40, 134);
  ctx.lineTo(62, 140);
  ctx.lineTo(86, 118);
  ctx.lineTo(112, 124);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildBasketGeometryParts(includeHandleArch = true) {
  const parts = [
    // Bodenplatte des Einkaufskorbs
    { geometry: new THREE.BoxGeometry(0.32, 0.016, 0.21), color: '#14422f', position: [0, 0.008, 0] },
    // 4 Seitenwände (unten geschlossen, oben umlaufender Gold-Rand)
    { geometry: new THREE.BoxGeometry(0.32, 0.075, 0.014), color: '#14422f', position: [0, 0.048, -0.10] },
    { geometry: new THREE.BoxGeometry(0.32, 0.075, 0.014), color: '#14422f', position: [0, 0.048, 0.10] },
    { geometry: new THREE.BoxGeometry(0.014, 0.075, 0.21), color: '#14422f', position: [-0.155, 0.048, 0] },
    { geometry: new THREE.BoxGeometry(0.014, 0.075, 0.21), color: '#14422f', position: [0.155, 0.048, 0] },
    // Ecken-Pfosten bis zum Rand
    { geometry: new THREE.BoxGeometry(0.018, 0.12, 0.018), color: '#14422f', position: [-0.155, 0.07, -0.10] },
    { geometry: new THREE.BoxGeometry(0.018, 0.12, 0.018), color: '#14422f', position: [0.155, 0.07, -0.10] },
    { geometry: new THREE.BoxGeometry(0.018, 0.12, 0.018), color: '#14422f', position: [-0.155, 0.07, 0.10] },
    { geometry: new THREE.BoxGeometry(0.018, 0.12, 0.018), color: '#14422f', position: [0.155, 0.07, 0.10] },
    // Goldener oberer Korbrand
    { geometry: new THREE.BoxGeometry(0.34, 0.016, 0.018), color: '#d4a843', position: [0, 0.132, -0.102] },
    { geometry: new THREE.BoxGeometry(0.34, 0.016, 0.018), color: '#d4a843', position: [0, 0.132, 0.102] },
    { geometry: new THREE.BoxGeometry(0.018, 0.016, 0.22), color: '#d4a843', position: [-0.16, 0.132, 0] },
    { geometry: new THREE.BoxGeometry(0.018, 0.016, 0.22), color: '#d4a843', position: [0.16, 0.132, 0] },
  ];
  if (includeHandleArch) {
    // Zwei seitlich angelegte Bügelgriffe (liegen sauber am Rand, ohne den Geldbündeln im Weg zu stehen)
    parts.push(
      { geometry: new THREE.BoxGeometry(0.28, 0.014, 0.018), color: '#111827', position: [0, 0.146, -0.095] },
      { geometry: new THREE.BoxGeometry(0.28, 0.014, 0.018), color: '#111827', position: [0, 0.146, 0.095] },
    );
  }
  return parts;
}

function buildHandCashStack(camera, scene = null) {
  const equipRoot = new THREE.Group();
  equipRoot.userData.noAO = true;
  camera.add(equipRoot);

  // Bodengebundener Welt-Container für Einkaufswagen, Hubwagen & abgestellten Einkaufskorb
  const worldCarrierRoot = new THREE.Group();
  worldCarrierRoot.userData.noAO = true;
  if (scene && typeof scene.add === 'function') {
    scene.add(worldCarrierRoot);
  } else {
    camera.add(worldCarrierRoot);
  }

  const handRoot = new THREE.Group();
  handRoot.position.set(0.42, -0.34, -0.74);
  handRoot.rotation.set(0.18, -0.26, 0.06);
  handRoot.userData.noAO = true;
  equipRoot.add(handRoot);

  // 1) Sakko-Ärmel & weiße Hemdmanschette (1 Vertex-Color-Mesh)
  const cuffParts = [
    {
      geometry: new THREE.CylinderGeometry(0.067, 0.088, 0.34, 18),
      color: '#132a21',
      position: [0.028, -0.082, 0.312],
      rotation: [Math.PI / 2 - 0.06, 0, 0],
      scale: [1.08, 1, 0.84],
    },
    {
      geometry: new THREE.CylinderGeometry(0.056, 0.062, 0.085, 18),
      color: '#f8fafc',
      position: [0.016, -0.068, 0.16],
      rotation: [Math.PI / 2 - 0.06, 0, 0],
      scale: [1.08, 1, 0.78],
    },
  ];
  const cuffMesh = new THREE.Mesh(
    mergeColoredParts(cuffParts),
    new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.62 }),
  );
  for (const part of cuffParts) part.geometry.dispose();
  handRoot.add(cuffMesh);

  // 2) Goldene Armbanduhr mit Gehäuse & Zifferblatt außen auf dem Handrücken (-Y),
  //    innen (+Y) nur das eng anliegende Goldarmband mit flacher Faltschließe
  const watchMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    vertexColors: true,
    metalness: 0.86,
    roughness: 0.2,
  });
  const watchParts = [
    {
      geometry: new THREE.TorusGeometry(0.056, 0.008, 12, 28),
      color: '#d4a843',
      position: [0.012, -0.064, 0.116],
      rotation: [0.06, 0, 0],
      scale: [1.06, 0.69, 1.0],
    },
    // Flache Faltschließe auf der Handgelenk-Innenseite (+Y)
    {
      geometry: new THREE.BoxGeometry(0.026, 0.006, 0.018),
      color: '#e5bc55',
      position: [0.012, -0.024, 0.116],
      rotation: [0.06, 0, 0],
    },
    // Uhrengehäuse & smaragdgrünes Zifferblatt auf der Außenseite (-Y)
    {
      geometry: new THREE.CylinderGeometry(0.028, 0.028, 0.014, 20),
      color: '#d4a843',
      position: [0.012, -0.105, 0.116],
      rotation: [0.06, 0, 0],
    },
    {
      geometry: new THREE.CylinderGeometry(0.022, 0.022, 0.016, 20),
      color: '#0d3b29',
      position: [0.012, -0.106, 0.116],
      rotation: [0.06, 0, 0],
    },
    {
      geometry: new THREE.BoxGeometry(0.012, 0.003, 0.0025),
      color: '#fde047',
      position: [0.014, -0.115, 0.113],
      rotation: [0.06, 0.6, 0],
    },
    {
      geometry: new THREE.BoxGeometry(0.017, 0.003, 0.002),
      color: '#fde047',
      position: [0.009, -0.115, 0.119],
      rotation: [0.06, -0.85, 0],
    },
    // Manschettenknopf an der Außenkante
    {
      geometry: new THREE.SphereGeometry(0.01, 10, 8),
      color: '#facc15',
      position: [-0.044, -0.072, 0.156],
    },
  ];
  const watchMesh = new THREE.Mesh(mergeColoredParts(watchParts), watchMat);
  for (const part of watchParts) part.geometry.dispose();
  handRoot.add(watchMesh);

  // 3) Organisch modellierte rechte Hand (Handfläche nach oben, durchgehende konische Finger)
  const skinColor = '#e8bc8e';
  const palmShape = new THREE.Shape();
  palmShape.moveTo(0.036, 0.072);
  palmShape.bezierCurveTo(0.05, 0.042, 0.058, -0.008, 0.054, -0.048);
  palmShape.bezierCurveTo(0.046, -0.062, 0.008, -0.07, -0.022, -0.068);
  palmShape.bezierCurveTo(-0.048, -0.066, -0.062, -0.056, -0.064, -0.042);
  palmShape.bezierCurveTo(-0.066, -0.012, -0.064, 0.034, -0.038, 0.072);
  palmShape.quadraticCurveTo(0, 0.08, 0.036, 0.072);

  const palmGeo = new THREE.ExtrudeGeometry(palmShape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.011,
    bevelSize: 0.011,
    bevelSegments: 4,
    curveSegments: 16,
  });

  const handParts = [
    // Weiche Handgelenk-Verbindung nahtlos in die Manschette
    {
      geometry: new THREE.CylinderGeometry(0.048, 0.046, 0.105, 16),
      color: skinColor,
      position: [0.008, -0.062, 0.095],
      rotation: [Math.PI / 2 - 0.08, 0, 0],
      scale: [1.14, 1, 0.68],
    },
    // Abgerundete anatomische Handfläche
    {
      geometry: palmGeo,
      color: skinColor,
      position: [0, -0.044, 0.002],
      rotation: [Math.PI / 2, 0, 0],
    },
    // Daumenballen (Thenar) & Kleinfingerballen (Hypothenar)
    {
      geometry: new THREE.SphereGeometry(0.032, 12, 10),
      color: skinColor,
      position: [-0.044, -0.044, 0.018],
      rotation: [0, 0.28, 0],
      scale: [0.95, 0.56, 1.38],
    },
    {
      geometry: new THREE.SphereGeometry(0.026, 10, 8),
      color: skinColor,
      position: [0.036, -0.045, 0.016],
      scale: [0.85, 0.52, 1.32],
    },
  ];

  const appendTaperedFinger = (points, baseRadius, tipRadius, tubularSegs = 12, radialSegs = 10) => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const tubeGeo = new THREE.TubeGeometry(curve, tubularSegs, baseRadius, radialSegs, false);
    const posAttr = tubeGeo.attributes.position;
    const stride = radialSegs + 1;
    const center = new THREE.Vector3();
    const vertex = new THREE.Vector3();
    for (let i = 0; i <= tubularSegs; i++) {
      const t = i / tubularSegs;
      curve.getPointAt(t, center);
      const factor = THREE.MathUtils.lerp(1.0, tipRadius / baseRadius, t);
      for (let j = 0; j < stride; j++) {
        const idx = i * stride + j;
        vertex.fromBufferAttribute(posAttr, idx).sub(center).multiplyScalar(factor).add(center);
        posAttr.setXYZ(idx, vertex.x, vertex.y, vertex.z);
      }
    }
    tubeGeo.computeVertexNormals();
    handParts.push(
      { geometry: tubeGeo, color: skinColor },
      {
        geometry: new THREE.SphereGeometry(tipRadius, radialSegs, 8),
        color: skinColor,
        position: points[points.length - 1],
      },
    );
  };

  // 4 durchgehende, leicht gebogene Finger (keine Nägel auf der Handinnenfläche!)
  appendTaperedFinger(
    [
      [-0.05, -0.05, -0.042],
      [-0.054, -0.046, -0.095],
      [-0.053, -0.032, -0.146],
    ],
    0.0148,
    0.0114,
  );
  appendTaperedFinger(
    [
      [-0.017, -0.051, -0.045],
      [-0.018, -0.047, -0.104],
      [-0.017, -0.03, -0.16],
    ],
    0.0155,
    0.012,
  );
  appendTaperedFinger(
    [
      [0.017, -0.05, -0.043],
      [0.019, -0.045, -0.099],
      [0.021, -0.029, -0.15],
    ],
    0.0146,
    0.0112,
  );
  appendTaperedFinger(
    [
      [0.047, -0.048, -0.038],
      [0.052, -0.042, -0.084],
      [0.056, -0.026, -0.126],
    ],
    0.0128,
    0.0098,
  );
  // Opponierbarer Daumen aus dem Daumenballen
  appendTaperedFinger(
    [
      [-0.052, -0.046, 0.024],
      [-0.086, -0.034, -0.008],
      [-0.108, -0.012, -0.048],
    ],
    0.0178,
    0.0132,
  );

  const normalSkinMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    vertexColors: true,
    roughness: 0.62,
  });
  const goldSkinMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    metalness: 0.9,
    roughness: 0.16,
    emissive: '#a16207',
    emissiveIntensity: 0.22,
  });
  const skinMesh = new THREE.Mesh(mergeColoredParts(handParts), normalSkinMat);
  for (const part of handParts) part.geometry.dispose();
  handRoot.add(skinMesh);

  // Kompakter 3D-Einkaufskorb sauber über Handfläche & Finger-/Daumenspitzen (sichtbar ab capacity Lv. 1)
  const basketMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    vertexColors: true,
    roughness: 0.36,
    metalness: 0.42,
  });
  const backpackTrayParts = [
    // Griff-Sockel verbindet Korb-Unterseite bündig mit der Handfläche
    { geometry: new THREE.CylinderGeometry(0.042, 0.036, 0.032, 8), color: '#14422f', position: [0, -0.012, -0.018] },
    ...buildBasketGeometryParts(true).map((p) => ({
      ...p,
      position: [p.position[0], p.position[1] + 0.004, p.position[2] - 0.036],
    })),
  ];
  const backpackTrayMesh = new THREE.Mesh(mergeColoredParts(backpackTrayParts), basketMat);
  for (const p of backpackTrayParts) p.geometry.dispose();
  backpackTrayMesh.visible = false;
  handRoot.add(backpackTrayMesh);

  // VIP-Cashback- / Platin-Schwarz-Karte neben dem Daumen
  const vipCardEmeraldMat = new THREE.MeshStandardMaterial({
    color: '#0f4c35',
    emissive: '#065f46',
    emissiveIntensity: 0.35,
    metalness: 0.72,
    roughness: 0.22,
  });
  const vipCardBlackMat = new THREE.MeshStandardMaterial({
    color: '#111827',
    emissive: '#64748b',
    emissiveIntensity: 0.25,
    metalness: 0.92,
    roughness: 0.14,
  });
  const vipCardMesh = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.004, 0.056), vipCardEmeraldMat);
  vipCardMesh.position.set(-0.11, -0.005, -0.07);
  vipCardMesh.rotation.set(0.24, 0.38, -0.22);
  vipCardMesh.visible = false;
  handRoot.add(vipCardMesh);

  const stackGroup = new THREE.Group();
  stackGroup.position.set(0, -0.014, -0.015);
  handRoot.add(stackGroup);

  let currentBillLevel = -1;

  // 16 gepackte Hand-Geldbündel als InstancedMesh mit ue-Logo auf Ober- UND Seitenflächen!
  const bundleGeo = createCashBundleBoxGeometry(0.26, 0.032, 0.14);
  const stackInstanced = new THREE.InstancedMesh(
    bundleGeo,
    getSharedCashBundleMaterials(0),
    MAX_STACK_BUNDLES,
  );
  stackInstanced.frustumCulled = false;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < MAX_STACK_BUNDLES; i++) {
    dummy.position.set(
      Math.sin(i * 1.9) * 0.008,
      i * 0.033,
      Math.cos(i * 2.3) * 0.006,
    );
    dummy.rotation.set(0, Math.sin(i * 1.4) * 0.06, 0);
    dummy.updateMatrix();
    stackInstanced.setMatrixAt(i, dummy.matrix);
  }
  stackInstanced.instanceMatrix.needsUpdate = true;
  stackInstanced.count = 0;
  stackGroup.add(stackInstanced);

  // =========================================================================
  // ABGESTELLTER 3D-EINKAUFSKORB (Welt-Objekt, sichtbar bei parkedCarrier.type === 'basket')
  // =========================================================================
  const parkedBasketRoot = new THREE.Group();
  parkedBasketRoot.visible = false;
  parkedBasketRoot.userData.noAO = true;
  worldCarrierRoot.add(parkedBasketRoot);

  const parkedBasketParts = buildBasketGeometryParts(true).map((p) => ({
    ...p,
    position: [p.position[0] * 1.45, p.position[1] * 1.45, p.position[2] * 1.45],
    scale: [1.45, 1.45, 1.45],
  }));
  const parkedBasketMesh = new THREE.Mesh(mergeColoredParts(parkedBasketParts), basketMat);
  for (const p of parkedBasketParts) p.geometry.dispose();
  parkedBasketRoot.add(parkedBasketMesh);

  const parkedBasketCashInst = new THREE.InstancedMesh(
    bundleGeo,
    getSharedCashBundleMaterials(0),
    MAX_STACK_BUNDLES,
  );
  parkedBasketCashInst.frustumCulled = false;
  for (let i = 0; i < MAX_STACK_BUNDLES; i++) {
    dummy.position.set(
      Math.sin(i * 1.9) * 0.02,
      0.045 + i * 0.034,
      Math.cos(i * 2.3) * 0.015,
    );
    dummy.rotation.set(0, Math.sin(i * 1.4) * 0.08, 0);
    dummy.updateMatrix();
    parkedBasketCashInst.setMatrixAt(i, dummy.matrix);
  }
  parkedBasketCashInst.instanceMatrix.needsUpdate = true;
  parkedBasketCashInst.count = 0;
  parkedBasketRoot.add(parkedBasketCashInst);

  // =========================================================================
  // ZENTRALER BODENGEBUNDENER 3D-EINKAUFSWAGEN (sichtbar ab moneyTrolley >= 1)
  // =========================================================================
  const trolleyRoot = new THREE.Group();
  trolleyRoot.visible = false;
  trolleyRoot.userData.noAO = true;
  worldCarrierRoot.add(trolleyRoot);

  // Korb liegt auf echter Welt-Höhe y ≈ 0.62..0.92, Griff auf y ≈ 1.02, Räder exakt auf y = 0.0
  const TROLLEY_BASKET_Y = 0.66;
  const trolleyMetalParts = [
    // Bodenplatte des Drahtkorbs
    { geometry: new THREE.BoxGeometry(0.72, 0.016, 0.48), color: '#94a3b8', position: [0, TROLLEY_BASKET_Y - 0.02, -0.08] },
    // Obere & mittlere Korb-Rahmen
    { geometry: new THREE.BoxGeometry(0.74, 0.022, 0.022), color: '#e2e8f0', position: [0, TROLLEY_BASKET_Y + 0.24, -0.32] },
    { geometry: new THREE.BoxGeometry(0.74, 0.022, 0.022), color: '#e2e8f0', position: [0, TROLLEY_BASKET_Y + 0.24, 0.16] },
    { geometry: new THREE.BoxGeometry(0.022, 0.022, 0.5), color: '#e2e8f0', position: [-0.36, TROLLEY_BASKET_Y + 0.24, -0.08] },
    { geometry: new THREE.BoxGeometry(0.022, 0.022, 0.5), color: '#e2e8f0', position: [0.36, TROLLEY_BASKET_Y + 0.24, -0.08] },
    { geometry: new THREE.BoxGeometry(0.74, 0.014, 0.014), color: '#cbd5e1', position: [0, TROLLEY_BASKET_Y + 0.11, -0.32] },
    { geometry: new THREE.BoxGeometry(0.74, 0.014, 0.014), color: '#cbd5e1', position: [0, TROLLEY_BASKET_Y + 0.11, 0.16] },
    { geometry: new THREE.BoxGeometry(0.014, 0.014, 0.5), color: '#cbd5e1', position: [-0.36, TROLLEY_BASKET_Y + 0.11, -0.08] },
    { geometry: new THREE.BoxGeometry(0.014, 0.014, 0.5), color: '#cbd5e1', position: [0.36, TROLLEY_BASKET_Y + 0.11, -0.08] },
    // Schiebegriff & Seitenholme
    { geometry: new THREE.CylinderGeometry(0.02, 0.02, 0.72, 8), color: '#e2e8f0', position: [0, TROLLEY_BASKET_Y + 0.36, 0.24], rotation: [0, 0, Math.PI / 2] },
    { geometry: new THREE.CylinderGeometry(0.018, 0.018, 0.16, 6), color: '#cbd5e1', position: [-0.35, TROLLEY_BASKET_Y + 0.30, 0.2], rotation: [0.55, 0, 0] },
    { geometry: new THREE.CylinderGeometry(0.018, 0.018, 0.16, 6), color: '#cbd5e1', position: [0.35, TROLLEY_BASKET_Y + 0.30, 0.2], rotation: [0.55, 0, 0] },
    // Untergestell (Bodenrahmen & 2 schräge Tragholme)
    { geometry: new THREE.BoxGeometry(0.68, 0.024, 0.024), color: '#94a3b8', position: [0, 0.14, -0.28] },
    { geometry: new THREE.BoxGeometry(0.68, 0.024, 0.024), color: '#94a3b8', position: [0, 0.14, 0.18] },
    { geometry: new THREE.BoxGeometry(0.024, 0.024, 0.48), color: '#94a3b8', position: [-0.33, 0.14, -0.05] },
    { geometry: new THREE.BoxGeometry(0.024, 0.024, 0.48), color: '#94a3b8', position: [0.33, 0.14, -0.05] },
    { geometry: new THREE.CylinderGeometry(0.018, 0.018, 0.56, 6), color: '#cbd5e1', position: [-0.33, 0.40, 0.14], rotation: [-0.14, 0, 0] },
    { geometry: new THREE.CylinderGeometry(0.018, 0.018, 0.56, 6), color: '#cbd5e1', position: [0.33, 0.40, 0.14], rotation: [-0.14, 0, 0] },
    { geometry: new THREE.CylinderGeometry(0.014, 0.014, 0.52, 6), color: '#cbd5e1', position: [-0.33, 0.39, -0.26], rotation: [0.1, 0, 0] },
    { geometry: new THREE.CylinderGeometry(0.014, 0.014, 0.52, 6), color: '#cbd5e1', position: [0.33, 0.39, -0.26], rotation: [0.1, 0, 0] },
  ];
  // 4 Rollen/Räder (stehen exakt auf y = 0)
  for (const [wx, wz] of [[-0.31, -0.25], [0.31, -0.25], [-0.31, 0.16], [0.31, 0.16]]) {
    trolleyMetalParts.push(
      // Rad-Gabel
      { geometry: new THREE.BoxGeometry(0.036, 0.065, 0.036), color: '#94a3b8', position: [wx, 0.10, wz] },
      // Reifen (schwarz/dunkelgrau)
      { geometry: new THREE.CylinderGeometry(0.055, 0.055, 0.032, 8), color: '#18181b', position: [wx, 0.055, wz], rotation: [0, 0, Math.PI / 2] },
    );
  }
  // Vertikale Korb-Gitterstreben (vorn, hinten, seitlich)
  for (const gx of [-0.36, -0.24, -0.12, 0, 0.12, 0.24, 0.36]) {
    trolleyMetalParts.push(
      { geometry: new THREE.CylinderGeometry(0.008, 0.008, 0.26, 6), color: '#cbd5e1', position: [gx, TROLLEY_BASKET_Y + 0.11, -0.32] },
      { geometry: new THREE.CylinderGeometry(0.008, 0.008, 0.26, 6), color: '#cbd5e1', position: [gx, TROLLEY_BASKET_Y + 0.11, 0.16] },
    );
  }
  for (const gz of [-0.22, -0.08, 0.06]) {
    trolleyMetalParts.push(
      { geometry: new THREE.CylinderGeometry(0.008, 0.008, 0.26, 6), color: '#cbd5e1', position: [-0.36, TROLLEY_BASKET_Y + 0.11, gz] },
      { geometry: new THREE.CylinderGeometry(0.008, 0.008, 0.26, 6), color: '#cbd5e1', position: [0.36, TROLLEY_BASKET_Y + 0.11, gz] },
    );
  }
  const trolleyMetalMesh = new THREE.Mesh(
    mergeColoredParts(trolleyMetalParts),
    new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, metalness: 0.78, roughness: 0.24 }),
  );
  for (const p of trolleyMetalParts) p.geometry.dispose();
  trolleyRoot.add(trolleyMetalMesh);

  const trolleyAccentParts = [
    { geometry: new THREE.CylinderGeometry(0.025, 0.025, 0.56, 8), color: '#14422f', position: [0, TROLLEY_BASKET_Y + 0.36, 0.24], rotation: [0, 0, Math.PI / 2] },
    { geometry: new THREE.BoxGeometry(0.236, 0.086, 0.022), color: '#14422f', position: [0, TROLLEY_BASKET_Y + 0.18, -0.330] },
    { geometry: new THREE.BoxGeometry(0.26, 0.106, 0.012), color: '#d4a843', position: [0, TROLLEY_BASKET_Y + 0.18, -0.330] },
    { geometry: new THREE.BoxGeometry(0.08, 0.07, 0.026), color: '#d4a843', position: [-0.36, TROLLEY_BASKET_Y + 0.24, -0.32] },
    { geometry: new THREE.BoxGeometry(0.08, 0.07, 0.026), color: '#d4a843', position: [0.36, TROLLEY_BASKET_Y + 0.24, -0.32] },
  ];
  const trolleyAccentMesh = new THREE.Mesh(
    mergeColoredParts(trolleyAccentParts),
    new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.38, metalness: 0.4 }),
  );
  for (const p of trolleyAccentParts) p.geometry.dispose();
  trolleyRoot.add(trolleyAccentMesh);

  // Gold-Trim-Upgrade ab moneyTrolley >= 3
  const trolleyGoldParts = [
    { geometry: new THREE.BoxGeometry(0.76, 0.03, 0.032), color: '#facc15', position: [0, TROLLEY_BASKET_Y + 0.245, -0.322] },
    { geometry: new THREE.BoxGeometry(0.76, 0.03, 0.032), color: '#facc15', position: [0, TROLLEY_BASKET_Y + 0.245, 0.162] },
    { geometry: new THREE.BoxGeometry(0.032, 0.03, 0.51), color: '#facc15', position: [-0.362, TROLLEY_BASKET_Y + 0.245, -0.08] },
    { geometry: new THREE.BoxGeometry(0.032, 0.03, 0.51), color: '#facc15', position: [0.362, TROLLEY_BASKET_Y + 0.245, -0.08] },
  ];
  const trolleyGoldTrim = new THREE.Mesh(
    mergeColoredParts(trolleyGoldParts),
    new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.9, roughness: 0.16 }),
  );
  for (const p of trolleyGoldParts) p.geometry.dispose();
  trolleyGoldTrim.visible = false;
  trolleyRoot.add(trolleyGoldTrim);

  // Getrennte linke & rechte Schiebehand am Einkaufswagen
  const leftHandGeo = new THREE.SphereGeometry(0.044, 8, 6);
  leftHandGeo.scale(1.15, 0.82, 0.95);
  const trolleyLeftHandMesh = new THREE.Mesh(leftHandGeo, normalSkinMat);
  trolleyLeftHandMesh.position.set(-0.22, TROLLEY_BASKET_Y + 0.365, 0.255);
  const trolleyRightHandMesh = new THREE.Mesh(leftHandGeo, normalSkinMat);
  trolleyRightHandMesh.position.set(0.22, TROLLEY_BASKET_Y + 0.365, 0.255);
  trolleyRoot.add(trolleyLeftHandMesh, trolleyRightHandMesh);

  // 36 gepackte Geldbündel IM Einkaufswagen-Korb
  const TROLLEY_MAX_BUNDLES = 36;
  const cartBundleGeo = createCashBundleBoxGeometry(0.155, 0.052, 0.125);
  const trolleyCashInst = new THREE.InstancedMesh(
    cartBundleGeo,
    getSharedCashBundleMaterials(0),
    TROLLEY_MAX_BUNDLES,
  );
  trolleyCashInst.frustumCulled = false;
  let tcIdx = 0;
  for (let layer = 0; layer < 3; layer++) {
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        dummy.position.set(
          -0.255 + col * 0.17 + (layer % 2 ? 0.006 : -0.006),
          TROLLEY_BASKET_Y + 0.02 + layer * 0.056,
          -0.22 + row * 0.14,
        );
        dummy.rotation.set(0, ((col + row + layer) % 3 - 1) * 0.05, 0);
        dummy.updateMatrix();
        trolleyCashInst.setMatrixAt(tcIdx++, dummy.matrix);
      }
    }
  }
  trolleyCashInst.instanceMatrix.needsUpdate = true;
  trolleyCashInst.count = 0;
  trolleyRoot.add(trolleyCashInst);

  // =========================================================================
  // ZENTRALE BODENGEBUNDENE 3D-HUBWAGEN-PALETTE (sichtbar ab forkliftPallet >= 1)
  // =========================================================================
  const forkliftRoot = new THREE.Group();
  forkliftRoot.visible = false;
  forkliftRoot.userData.noAO = true;
  worldCarrierRoot.add(forkliftRoot);

  const FORK_Y = 0.12;
  const forkliftParts = [
    // Zwei gelbe Hubwagen-Gabelzinken
    { geometry: new THREE.BoxGeometry(0.15, 0.045, 0.64), color: '#eab308', position: [-0.23, FORK_Y - 0.015, -0.1] },
    { geometry: new THREE.BoxGeometry(0.15, 0.045, 0.64), color: '#eab308', position: [0.23, FORK_Y - 0.015, -0.1] },
    // 4 Hubwagen-Rollen (exakt auf y = 0.0)
    { geometry: new THREE.CylinderGeometry(0.05, 0.05, 0.04, 8), color: '#18181b', position: [-0.23, 0.05, -0.34], rotation: [0, 0, Math.PI / 2] },
    { geometry: new THREE.CylinderGeometry(0.05, 0.05, 0.04, 8), color: '#18181b', position: [0.23, 0.05, -0.34], rotation: [0, 0, Math.PI / 2] },
    { geometry: new THREE.CylinderGeometry(0.055, 0.055, 0.042, 8), color: '#18181b', position: [-0.14, 0.055, 0.24], rotation: [0, 0, Math.PI / 2] },
    { geometry: new THREE.CylinderGeometry(0.055, 0.055, 0.042, 8), color: '#18181b', position: [0.14, 0.055, 0.24], rotation: [0, 0, Math.PI / 2] },
    // Querträger hinten über den Rollen
    { geometry: new THREE.BoxGeometry(0.68, 0.09, 0.10), color: '#eab308', position: [0, 0.11, 0.24] },
    // Dunkles Stahl-Schutzgitter & Deichsel-Griff auf echter Griffhöhe y ≈ 1.04
    { geometry: new THREE.BoxGeometry(0.82, 0.04, 0.05), color: '#18181b', position: [0, 1.0, 0.25] },
    { geometry: new THREE.BoxGeometry(0.045, 0.88, 0.05), color: '#18181b', position: [-0.36, 0.56, 0.24] },
    { geometry: new THREE.BoxGeometry(0.045, 0.88, 0.05), color: '#18181b', position: [0.36, 0.56, 0.24] },
    { geometry: new THREE.CylinderGeometry(0.026, 0.026, 0.56, 8), color: '#d4a843', position: [0, 1.04, 0.27], rotation: [0, 0, Math.PI / 2] },
    // Klassische hölzerne Euro-Palette auf den Gabeln
    { geometry: new THREE.BoxGeometry(0.84, 0.024, 0.14), color: '#9a6b3e', position: [0, FORK_Y + 0.055, -0.32] },
    { geometry: new THREE.BoxGeometry(0.84, 0.024, 0.14), color: '#9a6b3e', position: [0, FORK_Y + 0.055, -0.12] },
    { geometry: new THREE.BoxGeometry(0.84, 0.024, 0.14), color: '#9a6b3e', position: [0, FORK_Y + 0.055, 0.08] },
    { geometry: new THREE.BoxGeometry(0.11, 0.045, 0.54), color: '#78502c', position: [-0.34, FORK_Y + 0.022, -0.12] },
    { geometry: new THREE.BoxGeometry(0.11, 0.045, 0.54), color: '#78502c', position: [0, FORK_Y + 0.022, -0.12] },
    { geometry: new THREE.BoxGeometry(0.11, 0.045, 0.54), color: '#78502c', position: [0.34, FORK_Y + 0.022, -0.12] },
  ];
  const forkliftMesh = new THREE.Mesh(
    mergeColoredParts(forkliftParts),
    new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.45, metalness: 0.35 }),
  );
  for (const p of forkliftParts) p.geometry.dispose();
  forkliftRoot.add(forkliftMesh);

  // Getrennte linke & rechte Hand am Hubwagen
  const forkHandGeo = new THREE.SphereGeometry(0.046, 8, 6);
  forkHandGeo.scale(1.15, 0.82, 0.95);
  const forkliftLeftHandMesh = new THREE.Mesh(forkHandGeo, normalSkinMat);
  forkliftLeftHandMesh.position.set(-0.22, 1.045, 0.28);
  const forkliftRightHandMesh = new THREE.Mesh(forkHandGeo, normalSkinMat);
  forkliftRightHandMesh.position.set(0.22, 1.045, 0.28);
  forkliftRoot.add(forkliftLeftHandMesh, forkliftRightHandMesh);

  // 60 gepackte Geldbündel AUF der Hubwagen-Palette
  const PALLET_MAX_BUNDLES = 60;
  const palletCashInst = new THREE.InstancedMesh(
    cartBundleGeo,
    getSharedCashBundleMaterials(0),
    PALLET_MAX_BUNDLES,
  );
  palletCashInst.frustumCulled = false;
  let pcIdx = 0;
  for (let layer = 0; layer < 5; layer++) {
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        dummy.position.set(
          -0.27 + col * 0.18 + (layer % 2 ? 0.008 : -0.008),
          FORK_Y + 0.095 + layer * 0.056,
          -0.26 + row * 0.145,
        );
        dummy.rotation.set(0, ((col + row + layer) % 3 - 1) * 0.04, 0);
        dummy.updateMatrix();
        palletCashInst.setMatrixAt(pcIdx++, dummy.matrix);
      }
    }
  }
  palletCashInst.instanceMatrix.needsUpdate = true;
  palletCashInst.count = 0;
  forkliftRoot.add(palletCashInst);

  // =========================================================================
  // LINKE HAND-GADGETS: SCANNER, TURBO & SMARTPHONE
  // =========================================================================
  const leftGadgetRoot = new THREE.Group();
  leftGadgetRoot.position.set(-0.47, -0.39, -0.78);
  leftGadgetRoot.rotation.set(0.1, 0.3, -0.05);
  leftGadgetRoot.userData.noAO = true;
  equipRoot.add(leftGadgetRoot);

  // Express-Scanner (expressScanner >= 1) – sauber oben rechts am Gadget-Cluster
  const scannerGroup = new THREE.Group();
  scannerGroup.position.set(0.095, 0.095, 0.02);
  scannerGroup.visible = false;
  const scanParts = [
    { geometry: new THREE.BoxGeometry(0.055, 0.048, 0.1), color: '#18181b', position: [0, 0, 0] },
    { geometry: new THREE.BoxGeometry(0.06, 0.014, 0.028), color: '#d4a843', position: [0, 0.028, -0.02] },
  ];
  const scanBody = new THREE.Mesh(
    mergeColoredParts(scanParts),
    new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, metalness: 0.7, roughness: 0.25 }),
  );
  for (const p of scanParts) p.geometry.dispose();
  const scannerBeamMat = new THREE.MeshBasicMaterial({
    color: '#4ade80',
    transparent: true,
    opacity: 0.22,
  });
  const scannerBeam = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.008, 0.34), scannerBeamMat);
  scannerBeam.position.set(0, 0, -0.22);
  scannerGroup.add(scanBody, scannerBeam);
  leftGadgetRoot.add(scannerGroup);

  // Turbo-Energie-Spule (turboSkill >= 1 + turboOverclock >= 1) – sauber links seitlich
  const turboCoilGroup = new THREE.Group();
  turboCoilGroup.position.set(-0.115, 0.095, 0.02);
  turboCoilGroup.visible = false;
  const turboCoilMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0284c7',
    emissiveIntensity: 1.2,
    metalness: 0.75,
    roughness: 0.2,
  });
  const turboCoilMain = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.01, 8, 18), turboCoilMat);
  const turboOverclockRing = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.008, 8, 18), turboCoilMat);
  turboOverclockRing.rotation.y = Math.PI / 2;
  turboOverclockRing.visible = false;
  turboCoilGroup.add(turboCoilMain, turboOverclockRing);
  leftGadgetRoot.add(turboCoilGroup);

  // Smartphone-Banking (mobileBanking >= 1) – wird nur beim Öffnen des Skilltrees außerhalb des Terminals hochgehoben!
  const phoneGroup = new THREE.Group();
  phoneGroup.visible = false;
  const phoneBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.185, 0.014),
    new THREE.MeshStandardMaterial({ color: '#d4a843', metalness: 0.85, roughness: 0.18 }),
  );
  const phoneTex = makePhoneScreenTexture();
  const phoneScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.096, 0.165),
    phoneTex
      ? new THREE.MeshBasicMaterial({ map: phoneTex })
      : new THREE.MeshBasicMaterial({ color: '#10b981' }),
  );
  phoneScreen.position.z = 0.008;
  // Eigene rechte Halte-Hand am Smartphone (ersetzt während der Animation die Hand/rechte Griffhand -> nie 3 Hände!)
  const phoneHandGeo = new THREE.SphereGeometry(0.042, 8, 6);
  phoneHandGeo.scale(0.85, 1.15, 0.8);
  const phoneHandMesh = new THREE.Mesh(phoneHandGeo, normalSkinMat);
  phoneHandMesh.position.set(0.058, -0.02, -0.012);
  phoneGroup.add(phoneBody, phoneScreen, phoneHandMesh);
  equipRoot.add(phoneGroup);

  function applyBillStyle(billSizeLevel) {
    if (billSizeLevel === currentBillLevel) return;
    currentBillLevel = billSizeLevel;
    const style = getBillStyle(billSizeLevel);
    const mats = getSharedCashBundleMaterials(style);
    stackInstanced.material = mats;
    parkedBasketCashInst.material = mats;
    trolleyCashInst.material = mats;
    palletCashInst.material = mats;
  }

  applyBillStyle(0);

  return {
    equipRoot,
    worldCarrierRoot,
    handRoot,
    stackGroup,
    stackInstanced,
    skinMesh,
    normalSkinMat,
    goldSkinMat,
    backpackTrayMesh,
    parkedBasketRoot,
    parkedBasketCashInst,
    vipCardMesh,
    vipCardEmeraldMat,
    vipCardBlackMat,
    trolleyRoot,
    trolleyGoldTrim,
    trolleyLeftHandMesh,
    trolleyRightHandMesh,
    trolleyCashInst,
    TROLLEY_MAX_BUNDLES,
    forkliftRoot,
    forkliftLeftHandMesh,
    forkliftRightHandMesh,
    palletCashInst,
    PALLET_MAX_BUNDLES,
    leftGadgetRoot,
    scannerGroup,
    scannerBeamMat,
    turboCoilGroup,
    turboCoilMat,
    turboOverclockRing,
    phoneGroup,
    phoneHandMesh,
    applyBillStyle,
  };
}

export function createPlayerController(camera, scene = null) {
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

  const hand = buildHandCashStack(camera, scene);
  let phoneTargetActive = false;
  let phoneAnim = 0;
  let pourAnimTimer = 0;
  let lastParkedCarrier = null;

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

  function resolveMovement(prevX, prevZ, dynamicState = null) {
    surface = resolvePlayerSurfaceMovement(
      pos,
      surface,
      prevX,
      prevZ,
      WORLD_CONFIG,
      escalatorObstacles,
      dynamicState,
    );
  }

  function detectZoneAt(testX, testZ, testY, dynamicState = null) {
    // 1. Armored Truck Pickup Zone (EG)
    const pz = WORLD_CONFIG.pickupZone;
    if (Math.abs(testY - pz.y) < 1.6) {
      const dist = Math.hypot(testX - pz.x, testZ - pz.z);
      if (dist <= pz.radius) {
        return { type: 'pickup', id: 'pickup' };
      }
    }

    // 2. Physical 3D Upgrade Terminal beside Armored Truck (EG)
    const tz = WORLD_CONFIG.terminalZone;
    if (Math.abs(testY - tz.y) < 1.6) {
      const dist = Math.hypot(testX - tz.x, testZ - tz.z);
      if (dist <= tz.radius) {
        return { type: 'terminal', id: 'terminal' };
      }
    }

    // 2b. EG-Fließband-Einwurfstation (Teilautomatik Lv. 1+)
    const bz = WORLD_CONFIG.beltUnloadZone;
    if (Math.abs(testY - bz.y) < 1.6) {
      const dist = Math.hypot(testX - bz.x, testZ - bz.z);
      if (dist <= bz.radius) {
        return { type: 'belt', id: 'belt' };
      }
    }

    // 3. Cash Elevator Auto-Unload Zone right between the escalators (EG)
    const ez = WORLD_CONFIG.elevatorUnloadZone;
    if (Math.abs(testY - ez.y) < 1.6) {
      const dist = Math.hypot(testX - ez.x, testZ - ez.z);
      if (dist <= ez.radius) {
        return { type: 'elevator', id: 'elevator' };
      }
    }

    // 4. Versteckte Geheimkammer-Slotmachine & Mall-Kaufvertrag-Pult hinter dem Huebenthaler-Poster!
    //    Bei Überlappung gewinnt das nähere Objekt.
    const sz = WORLD_CONFIG.slotZone;
    const dz = WORLD_CONFIG.secretDealZone;
    const slotDist =
      sz && Math.abs(testY - sz.y) < 1.6 ? Math.hypot(testX - sz.x, testZ - sz.z) : Infinity;
    const dealDist =
      dz && Math.abs(testY - dz.y) < 1.6 ? Math.hypot(testX - dz.x, testZ - dz.z) : Infinity;
    const inSlot = sz && slotDist <= sz.radius;
    const inDeal = dz && dealDist <= dz.radius;
    if (inSlot || inDeal) {
      if (inDeal && (!inSlot || dealDist < slotDist)) {
        return { type: 'secretDeal', id: 'secretDeal' };
      }
      return { type: 'slotmachine', id: 'slotmachine' };
    }

    // 5. Any of the 7 Shops (Tresen-Zone + kompakte Pufferkisten-Zone bei aktiver Pufferkiste)
    const perm = dynamicState?.permUpgrades ?? null;
    const shopAuto = dynamicState?.shopAutomation ?? null;
    const unlockedSet = Array.isArray(dynamicState?.unlockedShopIds)
      ? new Set(dynamicState.unlockedShopIds)
      : null;
    const hasEGConveyor = (perm?.conveyorEG ?? 0) >= 1;
    const hasElevator = (perm?.moneyElevator ?? 0) >= 1;

    let bestZone = null;
    let bestDist = Infinity;
    for (const shop of SHOPS) {
      const layout = SHOP_LAYOUTS[shop.id];
      if (Math.abs(testY - layout.y) > 1.8) continue;
      const dist = Math.hypot(testX - layout.zoneX, testZ - layout.zoneZ);
      if (dist <= layout.zoneRadius && dist < bestDist) {
        bestDist = dist;
        bestZone = { type: 'shop', id: shop.id, shop, layout };
      }
      const bufX = layout.bufferZoneX;
      const bufZ = layout.bufferZoneZ;
      const bufR = layout.bufferZoneRadius ?? 1.15;
      if (bufX !== undefined && bufZ !== undefined) {
        const floorAllowed = shop.floor === 1 ? hasEGConveyor : hasEGConveyor && hasElevator;
        const isUnlocked = !unlockedSet || unlockedSet.has(shop.id);
        const hasBuffer = floorAllowed && isUnlocked && (shopAuto?.[shop.id]?.stage1Level ?? 0) >= 1;
        if (hasBuffer) {
          const bufDist = Math.hypot(testX - bufX, testZ - bufZ);
          if (bufDist <= bufR && bufDist < bestDist) {
            bestDist = bufDist;
            bestZone = { type: 'shopBuffer', id: shop.id, shop, layout };
          }
        }
      }
    }

    return bestZone;
  }

  function detectActiveZone(dynamicState = null) {
    const carrierType = dynamicState?.carryingCarrierType ?? equipMode;
    if (carrierType === 'trolley' || carrierType === 'forklift') {
      const vehicleOffset = carrierType === 'forklift' ? 0.94 : 0.88;
      const vx = pos.x - Math.sin(yaw) * vehicleOffset;
      const vz = pos.z - Math.cos(yaw) * vehicleOffset;
      const vehicleZone = detectZoneAt(vx, vz, pos.y, dynamicState);
      if (vehicleZone) return vehicleZone;
    }
    return detectZoneAt(pos.x, pos.z, pos.y, dynamicState);
  }

  let equipMode = 'hand';

  function updatePhoneVisual(dt = 0) {
    const target = phoneTargetActive ? 1 : 0;
    if (dt > 0) {
      const step = dt / 0.22;
      if (phoneAnim < target) phoneAnim = Math.min(1, phoneAnim + step);
      else if (phoneAnim > target) phoneAnim = Math.max(0, phoneAnim - step);
    }
    const eased = 1 - Math.pow(1 - phoneAnim, 2);
    const showPhone = phoneAnim > 0.02;
    hand.phoneGroup.visible = showPhone;
    if (showPhone) {
      hand.phoneGroup.position.set(
        THREE.MathUtils.lerp(0.32, 0.22, eased),
        THREE.MathUtils.lerp(-0.56, -0.1, eased),
        THREE.MathUtils.lerp(-0.46, -0.5, eased),
      );
      hand.phoneGroup.rotation.set(
        THREE.MathUtils.lerp(-0.55, -0.06, eased),
        -0.16,
        THREE.MathUtils.lerp(0.22, 0.02, eased),
      );
    }
    // Nie 3 Hände gleichzeitig: bei hochgehobenem Smartphone lässt die rechte Hand los!
    const phoneTakesRightHand = phoneAnim > 0.05;
    if (equipMode === 'hand') {
      hand.handRoot.visible = !phoneTakesRightHand;
    } else {
      hand.handRoot.visible = false;
    }
    if (hand.trolleyRoot.visible) {
      const isParkedTrolley = lastParkedCarrier?.type === 'trolley';
      hand.trolleyLeftHandMesh.visible = !isParkedTrolley;
      hand.trolleyRightHandMesh.visible = !isParkedTrolley && !phoneTakesRightHand;
    }
    if (hand.forkliftRoot.visible) {
      const isParkedForklift = lastParkedCarrier?.type === 'forklift';
      hand.forkliftLeftHandMesh.visible = !isParkedForklift;
      hand.forkliftRightHandMesh.visible = !isParkedForklift && !phoneTakesRightHand;
    }
    return Math.abs(phoneAnim - target) > 0.001;
  }

  function syncEquipment(permUpgrades, buffs, action, dt, isMoving, swayX, swayY, thrust, parkedCarrier = null) {
    const p = permUpgrades ?? {};
    lastParkedCarrier = parkedCarrier;
    const parkedType = parkedCarrier?.type ?? null;
    const hasForklift = (p.forkliftPallet ?? 0) >= 1 && parkedType !== 'forklift' && parkedType !== 'trolley';
    const hasTrolley = !hasForklift && (p.moneyTrolley ?? 0) >= 1 && parkedType !== 'trolley' && parkedType !== 'forklift';
    equipMode = hasForklift ? 'forklift' : hasTrolley ? 'trolley' : 'hand';

    const showParkedBasket = parkedType === 'basket';
    const showParkedTrolley = parkedType === 'trolley';
    const showParkedForklift = parkedType === 'forklift';

    hand.parkedBasketRoot.visible = showParkedBasket;
    hand.trolleyRoot.visible = equipMode === 'trolley' || showParkedTrolley;
    hand.forkliftRoot.visible = equipMode === 'forklift' || showParkedForklift;

    const isGolden = (p.hyperHands ?? 0) >= 1;
    const skinMat = isGolden ? hand.goldSkinMat : hand.normalSkinMat;
    hand.skinMesh.material = skinMat;
    hand.trolleyLeftHandMesh.material = skinMat;
    hand.trolleyRightHandMesh.material = skinMat;
    hand.forkliftLeftHandMesh.material = skinMat;
    hand.forkliftRightHandMesh.material = skinMat;
    hand.phoneHandMesh.material = skinMat;

    const hasTray = (p.capacity ?? 0) >= 1 && parkedType !== 'basket';
    hand.backpackTrayMesh.visible = hasTray;
    if (hasTray) {
      hand.stackGroup.position.set(0, 0.03, -0.036);
      hand.vipCardMesh.position.set(-0.175, 0.028, -0.055);
    } else {
      hand.stackGroup.position.set(0, -0.014, -0.015);
      hand.vipCardMesh.position.set(-0.11, -0.005, -0.07);
    }
    const hasBlackCard = (p.blackCard ?? 0) >= 1;
    const hasCashbackCard = (p.cashbackCard ?? 0) >= 1;
    hand.vipCardMesh.visible = hasBlackCard || hasCashbackCard;
    hand.vipCardMesh.material = hasBlackCard ? hand.vipCardBlackMat : hand.vipCardEmeraldMat;
    hand.trolleyGoldTrim.visible = (p.moneyTrolley ?? 0) >= 3;

    // Linke Gadgets
    const hasScanner = (p.expressScanner ?? 0) >= 1;
    hand.scannerGroup.visible = hasScanner;
    if (hasScanner) {
      const scanning = action === 'spend';
      hand.scannerBeamMat.opacity = scanning ? 0.88 : 0.18;
      hand.scannerBeamMat.color.set(scanning ? '#ef4444' : '#4ade80');
    }

    const hasTurbo = (p.turboSkill ?? 0) >= 1;
    hand.turboCoilGroup.visible = hasTurbo;
    hand.turboOverclockRing.visible = hasTurbo && (p.turboOverclock ?? 0) >= 1;
    if (hasTurbo) {
      const turboOn = (buffs?.turboActiveTimer ?? 0) > 0;
      hand.turboCoilGroup.rotation.z += dt * (turboOn ? 12 : 2.2);
      hand.turboCoilMat.emissive.set(turboOn ? '#f97316' : '#0284c7');
      hand.turboCoilMat.emissiveIntensity = turboOn ? 2.8 : 1.05;
    }

    // Reinkipp-Animation beim Befüllen einer Laden-Pufferkiste
    if (pourAnimTimer > 0) {
      pourAnimTimer = Math.max(0, pourAnimTimer - dt);
    }
    const pourPhase = pourAnimTimer > 0 ? Math.sin((pourAnimTimer / 0.36) * Math.PI) : 0;

    // Hand-Position (inkl. Kipp-Rotation)
    hand.handRoot.position.set(
      0.42 + swayX - pourPhase * 0.14,
      -0.35 - swayY + thrust * 0.35 + pourPhase * 0.08,
      -0.74 - thrust - pourPhase * 0.06,
    );
    hand.handRoot.rotation.set(
      0.18 + (action === 'spend' ? -0.14 : 0) - pourPhase * 0.32,
      -0.26 + pourPhase * 0.18,
      0.06 + swayX * 1.4 + pourPhase * 0.72,
    );

    // Bodengebundene Positionierung von Einkaufswagen & Hubwagen (nur yaw, KEIN pitch!)
    const forwardX = -Math.sin(yaw);
    const forwardZ = -Math.cos(yaw);
    if (showParkedBasket) {
      hand.parkedBasketRoot.position.set(parkedCarrier.x, parkedCarrier.y, parkedCarrier.z);
      hand.parkedBasketRoot.rotation.set(0, parkedCarrier.yaw ?? 0, 0);
    }
    if (equipMode === 'trolley') {
      const offset = 0.88;
      hand.trolleyRoot.position.set(pos.x + forwardX * offset, pos.y, pos.z + forwardZ * offset);
      hand.trolleyRoot.rotation.set(0, yaw, 0);
    } else if (showParkedTrolley) {
      hand.trolleyRoot.position.set(parkedCarrier.x, parkedCarrier.y, parkedCarrier.z);
      hand.trolleyRoot.rotation.set(0, parkedCarrier.yaw ?? 0, 0);
    }
    if (equipMode === 'forklift') {
      const offset = 0.94;
      hand.forkliftRoot.position.set(pos.x + forwardX * offset, pos.y, pos.z + forwardZ * offset);
      hand.forkliftRoot.rotation.set(0, yaw, 0);
    } else if (showParkedForklift) {
      hand.forkliftRoot.position.set(parkedCarrier.x, parkedCarrier.y, parkedCarrier.z);
      hand.forkliftRoot.rotation.set(0, parkedCarrier.yaw ?? 0, 0);
    }

    hand.leftGadgetRoot.position.set(
      -0.47 - swayX * 0.55,
      -0.39 - swayY * 0.65 + thrust * 0.2,
      -0.78 - thrust * 0.45,
    );

    updatePhoneVisual(dt);
  }

  function update(
    dt,
    {
      permUpgrades,
      buffs = null,
      billSizeLevel,
      carriedCash,
      maxCapacity,
      activeAction,
      shopAutomation = null,
      unlockedShopIds = null,
      parkedCarrier = null,
      fullMaxCapacity = null,
    },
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

    // Gegenläufige Rolltreppen-Physik mit weichem Einstiegs-Puffer (nur am Einstieg, am Ausstieg voller Schub!)
    let conveyorVz = getEscalatorConveyorVz(surface, permUpgrades);
    if (conveyorVz !== 0) {
      const distFromBottom = WORLD_CONFIG.rampStartZ - pos.z;
      const distFromTop = pos.z - WORLD_CONFIG.rampEndZ;
      const distFromEntry = conveyorVz < 0 ? distFromBottom : distFromTop;
      if (distFromEntry < 1.35) {
        const rampIn = THREE.MathUtils.clamp(distFromEntry / 1.35, 0, 1);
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

    const parkedType = parkedCarrier?.type ?? null;
    const carryingVehicle =
      ((permUpgrades?.forkliftPallet ?? 0) >= 1 || (permUpgrades?.moneyTrolley ?? 0) >= 1) &&
      parkedType !== 'trolley' &&
      parkedType !== 'forklift';

    if (totalVx !== 0 || totalVz !== 0) {
      const prevX = pos.x;
      const prevZ = pos.z;
      pos.x += totalVx * dt;
      pos.z += totalVz * dt;
      resolveMovement(prevX, prevZ, {
        permUpgrades,
        shopAutomation,
        unlockedShopIds,
        carryingVehicle,
        yaw,
      });
    } else if (carryingVehicle) {
      // Auch reines Drehen vor einem Hindernis darf den Wagen nicht hineindrehen
      resolveMovement(pos.x, pos.z, {
        permUpgrades,
        shopAutomation,
        unlockedShopIds,
        carryingVehicle,
        yaw,
      });
    }

    if (isMoving) {
      bobTimer += dt * (sprinting ? 12.5 : 8.5);
    } else {
      bobTimer = 0;
    }

    const bobY = isMoving ? Math.sin(bobTimer) * 0.045 : 0;
    syncCamera(bobY);

    // Animate First-Person equipment (hand / shopping cart / pallet jack + left gadgets)
    hand.applyBillStyle(billSizeLevel);
    const fillRatio = maxCapacity > 0 ? THREE.MathUtils.clamp(carriedCash / maxCapacity, 0, 1) : 0;

    if (activeAction === 'spend' || activeAction === 'pickup') {
      actionPulse += dt * 16;
    } else {
      actionPulse = Math.max(0, actionPulse - dt * 10);
    }

    const swayX = isMoving ? Math.cos(bobTimer * 0.5) * 0.016 : 0;
    const swayY = isMoving ? Math.abs(Math.sin(bobTimer * 0.5)) * 0.016 : 0;
    const thrust = activeAction ? Math.sin(actionPulse) * 0.032 : 0;

    syncEquipment(permUpgrades, buffs, activeAction, dt, isMoving, swayX, swayY, thrust, parkedCarrier);

    const hasCash = carriedCash > 0.01;
    const parkedCap = Math.max(1, fullMaxCapacity ?? maxCapacity);
    const parkedRatio =
      parkedCarrier && parkedCarrier.cash > 0.01
        ? THREE.MathUtils.clamp(parkedCarrier.cash / parkedCap, 0, 1)
        : 0;
    const hasParkedCash = parkedRatio > 0;

    hand.stackInstanced.count =
      equipMode === 'hand' && hasCash ? Math.max(1, Math.ceil(fillRatio * MAX_STACK_BUNDLES)) : 0;
    hand.parkedBasketCashInst.count =
      parkedCarrier?.type === 'basket' && hasParkedCash
        ? Math.max(1, Math.ceil(parkedRatio * MAX_STACK_BUNDLES))
        : 0;
    hand.trolleyCashInst.count =
      equipMode === 'trolley' && hasCash
        ? Math.max(1, Math.ceil(fillRatio * hand.TROLLEY_MAX_BUNDLES))
        : parkedCarrier?.type === 'trolley' && hasParkedCash
          ? Math.max(1, Math.ceil(parkedRatio * hand.TROLLEY_MAX_BUNDLES))
          : 0;
    hand.palletCashInst.count =
      equipMode === 'forklift' && hasCash
        ? Math.max(1, Math.ceil(fillRatio * hand.PALLET_MAX_BUNDLES))
        : parkedCarrier?.type === 'forklift' && hasParkedCash
          ? Math.max(1, Math.ceil(parkedRatio * hand.PALLET_MAX_BUNDLES))
          : 0;

    return detectActiveZone({ permUpgrades, shopAutomation, unlockedShopIds });
  }

  function getHandWorldPosition(targetVec = new THREE.Vector3()) {
    const activeTarget =
      equipMode === 'forklift'
        ? hand.forkliftRoot
        : equipMode === 'trolley'
          ? hand.trolleyRoot
          : hand.handRoot;
    activeTarget.getWorldPosition(targetVec);
    if (equipMode === 'trolley') targetVec.y += 0.78;
    else if (equipMode === 'forklift') targetVec.y += 0.35;
    return targetVec;
  }

  function setHandVisible(visible) {
    const show = Boolean(visible);
    hand.equipRoot.visible = show;
    if (!show) {
      hand.trolleyRoot.visible = false;
      hand.forkliftRoot.visible = false;
      hand.parkedBasketRoot.visible = false;
    }
  }

  function setPhoneOverlayActive(active, { instant = false } = {}) {
    phoneTargetActive = Boolean(active);
    if (instant) {
      phoneAnim = phoneTargetActive ? 1 : 0;
    }
    updatePhoneVisual(0);
  }

  function updatePhoneAnimation(dt) {
    return updatePhoneVisual(dt);
  }

  function triggerBasketPour() {
    pourAnimTimer = 0.36;
  }

  function getEquipmentState() {
    return {
      mode: equipMode,
      backpackTray: hand.backpackTrayMesh.visible,
      basket: hand.backpackTrayMesh.visible,
      vipCard: hand.vipCardMesh.visible,
      goldenHands: hand.skinMesh.material === hand.goldSkinMat,
      trolleyGoldTrim: hand.trolleyGoldTrim.visible,
      phone: hand.phoneGroup.visible,
      scanner: hand.scannerGroup.visible,
      turboCoil: hand.turboCoilGroup.visible,
      turboOverclock: hand.turboOverclockRing.visible,
      visibleHands:
        (hand.handRoot.visible ? 1 : 0) +
        (hand.trolleyRoot.visible && hand.trolleyLeftHandMesh.visible ? 1 : 0) +
        (hand.trolleyRoot.visible && hand.trolleyRightHandMesh.visible ? 1 : 0) +
        (hand.forkliftRoot.visible && hand.forkliftLeftHandMesh.visible ? 1 : 0) +
        (hand.forkliftRoot.visible && hand.forkliftRightHandMesh.visible ? 1 : 0) +
        (hand.phoneGroup.visible ? 1 : 0),
    };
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
    setPhoneOverlayActive,
    updatePhoneAnimation,
    triggerBasketPour,
    getEquipmentState,
  };
}
