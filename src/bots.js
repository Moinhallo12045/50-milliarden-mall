import * as THREE from 'three';
import {
  animateCharacterWalk,
  buildStylizedCharacter,
  relaxCharacterLimbs,
} from './characterRig.js';
import { ESCALATOR_SPEED, getBillStyle, getBotStats, getHighestUnlockedShop } from './economy.js';
import { SHOP_LAYOUTS, WORLD_CONFIG, getRampY } from './world.js';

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

function buildRouteToShop(shop, laneJitter) {
  const layout = SHOP_LAYOUTS[shop.id];
  const points = [];

  if (layout.floor === 1) {
    const aisleX = layout.side === 'left' ? -7.4 + laneJitter * 0.4 : 7.4 + laneJitter * 0.4;
    points.push({ x: aisleX, z: 0.6, mode: 'ground' });
    points.push({
      x: layout.zoneX + laneJitter * 0.4,
      z: layout.zoneZ + laneJitter * 0.35,
      mode: 'ground',
    });
  } else {
    // Upper floor route ALWAYS rides the RIGHT (UP) Escalator!
    const rampCenterX = (WORLD_CONFIG.rightRampX.min + WORLD_CONFIG.rightRampX.max) / 2;
    const rampX = rampCenterX + laneJitter * 0.28;
    points.push({ x: rampX, z: -1.8, mode: 'ground' });
    points.push({ x: rampX, z: WORLD_CONFIG.rampStartZ, mode: 'rampUp' });
    points.push({ x: rampX, z: WORLD_CONFIG.rampEndZ, mode: 'rampUp' });
    points.push({ x: rampX, z: -23.2, mode: 'upper' });

    if (layout.side === 'right') {
      points.push({ x: 7.6 + laneJitter * 0.3, z: -23.2, mode: 'upper' });
      points.push({
        x: layout.zoneX + laneJitter * 0.3,
        z: layout.zoneZ + laneJitter * 0.3,
        mode: 'upper',
      });
    } else if (layout.side === 'left') {
      points.push({ x: -7.6 + laneJitter * 0.3, z: -23.2, mode: 'upper' });
      points.push({
        x: layout.zoneX + laneJitter * 0.3,
        z: layout.zoneZ + laneJitter * 0.3,
        mode: 'upper',
      });
    } else {
      points.push({ x: 7.6 + laneJitter * 0.25, z: -23.2, mode: 'upper' });
      points.push({ x: 7.6 + laneJitter * 0.25, z: -47.2, mode: 'upper' });
      points.push({
        x: layout.zoneX + laneJitter * 0.8,
        z: layout.zoneZ + laneJitter * 0.3,
        mode: 'upper',
      });
    }
  }

  return points;
}

function buildRouteToTruck(shop, laneJitter) {
  const layout = SHOP_LAYOUTS[shop.id];
  if (layout.floor === 1) {
    const toShop = buildRouteToShop(shop, laneJitter);
    const reversed = [...toShop].reverse().slice(1);
    reversed.push({
      x: WORLD_CONFIG.pickupZone.x + laneJitter * 0.6,
      z: WORLD_CONFIG.pickupZone.z + laneJitter * 0.5,
      mode: 'ground',
    });
    return reversed;
  }

  // Descending from Upper Floor: ALWAYS ride the LEFT (DOWN) Escalator!
  const rampCenterX = (WORLD_CONFIG.leftRampX.min + WORLD_CONFIG.leftRampX.max) / 2;
  const rampX = rampCenterX + laneJitter * 0.28;
  const points = [];
  if (layout.side === 'right') {
    points.push({ x: 7.6 + laneJitter * 0.3, z: -23.2, mode: 'upper' });
  } else if (layout.side === 'left') {
    points.push({ x: -7.6 + laneJitter * 0.3, z: -23.2, mode: 'upper' });
  } else {
    points.push({ x: -7.6 + laneJitter * 0.25, z: -47.2, mode: 'upper' });
    points.push({ x: -7.6 + laneJitter * 0.25, z: -23.2, mode: 'upper' });
  }

  points.push({ x: rampX, z: -23.2, mode: 'upper' });
  points.push({ x: rampX, z: WORLD_CONFIG.rampEndZ, mode: 'rampDown' });
  points.push({ x: rampX, z: WORLD_CONFIG.rampStartZ, mode: 'rampDown' });
  points.push({ x: rampX, z: -1.8, mode: 'ground' });
  points.push({
    x: WORLD_CONFIG.pickupZone.x + laneJitter * 0.6,
    z: WORLD_CONFIG.pickupZone.z + laneJitter * 0.5,
    mode: 'ground',
  });
  return points;
}

export function createBotManager(scene) {
  const bots = [];

  function syncCount(targetCount) {
    while (bots.length < targetCount) {
      const idx = bots.length;
      const color = BOT_COLORS[idx % BOT_COLORS.length];
      const mesh = buildStylizedCharacter({
        shirtColor: color,
        hatColor: color,
        pantsColor: '#1e293b',
        shoeColor: '#f8fafc',
        carryCash: true,
      });
      const angle = (idx / Math.max(1, targetCount)) * Math.PI * 2;
      mesh.position.set(
        WORLD_CONFIG.pickupZone.x + Math.cos(angle) * 1.1,
        0,
        WORLD_CONFIG.pickupZone.z + Math.sin(angle) * 1.1,
      );
      scene.add(mesh);

      bots.push({
        id: idx,
        mesh,
        state: 'pickingUp',
        carriedCash: 0,
        targetShop: null,
        waypoints: [],
        wpIndex: 0,
        laneJitter: ((idx % 5) - 2) * 0.35,
        walkPhase: idx * 1.3,
        particleAccum: 0,
        popupSpent: 0,
      });
    }

    while (bots.length > targetCount) {
      const removed = bots.pop();
      scene.remove(removed.mesh);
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
      bot.mesh.userData.cashStack.visible = false;
    }
  }

  function moveAlongWaypoints(bot, speed, dt, holdingCash) {
    if (bot.wpIndex >= bot.waypoints.length) return true;
    const wp = bot.waypoints[bot.wpIndex];
    const pos = bot.mesh.position;
    const dx = wp.x - pos.x;
    const dz = wp.z - pos.z;
    const dist = Math.hypot(dx, dz);

    const isOnEscalator = wp.mode === 'rampUp' || wp.mode === 'rampDown';
    const effectiveSpeed = isOnEscalator ? speed + ESCALATOR_SPEED : speed;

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
        pos.y = 0;
      }
    }

    // Proper Hip + Knee walk animation!
    bot.walkPhase += dt * speed * 2.2;
    animateCharacterWalk(bot.mesh, bot.walkPhase, { holdingCash, intensity: 1.0 });

    return bot.wpIndex >= bot.waypoints.length;
  }

  function update(dt, { permUpgrades, runUpgrades, runSpent, onBotSpend }) {
    syncCount(permUpgrades.bots ?? 0);
    if (bots.length === 0) return;

    const bestShop = getHighestUnlockedShop(runSpent);
    const billStyle = getBillStyle(permUpgrades.billSize);

    for (const bot of bots) {
      const activeShop = bot.targetShop ?? bestShop;
      const stats = getBotStats(permUpgrades, runUpgrades, activeShop);
      bot.mesh.userData.cashMat.color.set(billStyle.color);

      if (bot.state === 'pickingUp') {
        relaxCharacterLimbs(bot.mesh, { holdingCash: bot.carriedCash > 0.1 });
        bot.carriedCash = Math.min(stats.maxCapacity, bot.carriedCash + stats.pickupRate * dt);
        const ratio = stats.maxCapacity > 0 ? bot.carriedCash / stats.maxCapacity : 0;
        bot.mesh.userData.cashStack.visible = bot.carriedCash > 0.1;
        bot.mesh.userData.cashStack.scale.y = Math.max(0.18, ratio * 1.35);

        if (bot.carriedCash >= stats.maxCapacity - 0.01) {
          bot.targetShop = bestShop;
          bot.waypoints = buildRouteToShop(bot.targetShop, bot.laneJitter);
          bot.wpIndex = 0;
          bot.state = 'toShop';
        }
      } else if (bot.state === 'toShop') {
        bot.mesh.userData.cashStack.visible = true;
        const arrived = moveAlongWaypoints(bot, stats.moveSpeed, dt, true);
        if (arrived) {
          bot.state = 'spending';
        }
      } else if (bot.state === 'spending') {
        relaxCharacterLimbs(bot.mesh, { holdingCash: bot.carriedCash > 0.1 });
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

          const origin = new THREE.Vector3(
            bot.mesh.position.x,
            bot.mesh.position.y + 1.25,
            bot.mesh.position.z,
          );
          onBotSpend(bot.targetShop.id, spent, origin, emitParticles, popupAmount);
        }

        const ratio = stats.maxCapacity > 0 ? bot.carriedCash / stats.maxCapacity : 0;
        bot.mesh.userData.cashStack.visible = bot.carriedCash > 0.1;
        bot.mesh.userData.cashStack.scale.y = Math.max(0.18, ratio * 1.35);

        if (bot.carriedCash <= 0.01) {
          bot.carriedCash = 0;
          bot.mesh.userData.cashStack.visible = false;
          bot.waypoints = buildRouteToTruck(bot.targetShop ?? bestShop, bot.laneJitter);
          bot.wpIndex = 0;
          bot.state = 'toTruck';
        }
      } else if (bot.state === 'toTruck') {
        bot.mesh.userData.cashStack.visible = false;
        const arrived = moveAlongWaypoints(bot, stats.moveSpeed, dt, false);
        if (arrived) {
          bot.state = 'pickingUp';
        }
      }
    }
  }

  return {
    syncCount,
    resetAllBots,
    update,
    get count() {
      return bots.length;
    },
  };
}
