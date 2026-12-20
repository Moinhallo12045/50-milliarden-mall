import * as THREE from 'three';
import { getSharedCashBundleMaterials } from './cashVisuals.js';
import {
  UE_MERCH_DROPS,
  animateCharacterWalk,
  buildStylizedCharacter,
  disposeCharacterInstance,
  relaxCharacterLimbs,
} from './characterRig.js';
import {
  DEFAULT_BOT_NAMES,
  DEFAULT_BOT_ROLES,
  LOCKED_FIRST_BOT_NAME,
  getBillStyle,
  getBotStats,
  getEscalatorSpeed,
  getThomasBreakCooldownRange,
  getThomasBreakDuration,
  getTotalBotCount,
  hasCrewControl,
  isFunnelFeederUnlocked,
  selectBotTargetShop,
} from './economy.js';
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

const THOMAS_BREAK_LINES = [
  'Kurz Spezi-Pause… 🥤',
  'Moment, bin kurz AFK 😴',
  'Thomas braucht ’ne Pause!',
  'Erstmal ’nen Schluck Göttertrunk… 🥤',
  'Wo war nochmal der Laden? 🤔',
  'Uff, kurz durchatmen… 😅',
];

const THOMAS_DETOUR_LINES = [
  'Äh… falscher Gang! 😅',
  'Kurz bei der Spezi-Kiste gucken… 🥤',
  'Warte, ich lauf kurz ’nen Bogen… 🤔',
];

function makeNametagTexture(name, accentColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');

  // Rounded dark glass pill background
  const r = 28;
  ctx.beginPath();
  ctx.moveTo(12 + r, 12);
  ctx.lineTo(372 - r, 12);
  ctx.quadraticCurveTo(372, 12, 372, 12 + r);
  ctx.lineTo(372, 84 - r);
  ctx.quadraticCurveTo(372, 84, 372 - r, 84);
  ctx.lineTo(12 + r, 84);
  ctx.quadraticCurveTo(12, 84, 12, 84 - r);
  ctx.lineTo(12, 12 + r);
  ctx.quadraticCurveTo(12, 12, 12 + r, 12);
  ctx.closePath();

  ctx.fillStyle = 'rgba(247, 243, 232, 0.94)';
  ctx.fill();
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = '#181816';
  ctx.font = '900 36px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 192, 50, 320);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNametagSprite(name, accentColor) {
  const tex = makeNametagTexture(name, accentColor);
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.45, 0.36, 1);
  sprite.position.set(0, 2.22, 0);
  return sprite;
}

function buildRouteToShop(shop, laneJitter) {
  const layout = SHOP_LAYOUTS[shop.id];
  const points = [];

  if (layout.floor === 1) {
    const aisleX = layout.side === 'left' ? -8.8 + laneJitter * 0.45 : 8.8 + laneJitter * 0.45;
    points.push({ x: aisleX, z: 0.6, mode: 'ground' });
    points.push({
      x: layout.zoneX + laneJitter * 0.4,
      z: layout.zoneZ + laneJitter * 0.35,
      mode: 'ground',
    });
  } else {
    const rampCenterX = (WORLD_CONFIG.rightRampX.min + WORLD_CONFIG.rightRampX.max) / 2;
    const rampX = rampCenterX + laneJitter * 0.25;
    points.push({ x: rampX, z: -1.4, mode: 'ground' });
    points.push({ x: rampX, z: WORLD_CONFIG.rampStartZ, mode: 'rampUp' });
    points.push({ x: rampX, z: WORLD_CONFIG.rampEndZ, mode: 'rampUp' });
    points.push({ x: rampX, z: -23.2, mode: 'upper' });

    if (layout.side === 'right') {
      points.push({ x: 9.2 + laneJitter * 0.3, z: -23.2, mode: 'upper' });
      points.push({
        x: layout.zoneX + laneJitter * 0.3,
        z: layout.zoneZ + laneJitter * 0.3,
        mode: 'upper',
      });
    } else if (layout.side === 'left') {
      points.push({ x: -9.2 + laneJitter * 0.3, z: -23.2, mode: 'upper' });
      points.push({
        x: layout.zoneX + laneJitter * 0.3,
        z: layout.zoneZ + laneJitter * 0.3,
        mode: 'upper',
      });
    } else {
      points.push({ x: 9.2 + laneJitter * 0.25, z: -23.2, mode: 'upper' });
      points.push({ x: 9.2 + laneJitter * 0.25, z: -47.2, mode: 'upper' });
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

  const rampCenterX = (WORLD_CONFIG.leftRampX.min + WORLD_CONFIG.leftRampX.max) / 2;
  const rampX = rampCenterX + laneJitter * 0.25;
  const points = [];
  if (layout.side === 'right') {
    points.push({ x: 9.2 + laneJitter * 0.3, z: -23.2, mode: 'upper' });
  } else if (layout.side === 'left') {
    points.push({ x: -9.2 + laneJitter * 0.3, z: -23.2, mode: 'upper' });
  } else {
    points.push({ x: -9.2 + laneJitter * 0.25, z: -47.2, mode: 'upper' });
    points.push({ x: -9.2 + laneJitter * 0.25, z: -23.2, mode: 'upper' });
  }

  points.push({ x: rampX, z: -23.2, mode: 'upper' });
  points.push({ x: rampX, z: WORLD_CONFIG.rampEndZ, mode: 'rampDown' });
  points.push({ x: rampX, z: WORLD_CONFIG.rampStartZ, mode: 'rampDown' });
  points.push({ x: rampX, z: -1.4, mode: 'ground' });
  points.push({
    x: WORLD_CONFIG.pickupZone.x + laneJitter * 0.6,
    z: WORLD_CONFIG.pickupZone.z + laneJitter * 0.5,
    mode: 'ground',
  });
  return points;
}

export function createBotManager(scene) {
  const bots = [];
  const scratchOrigin = new THREE.Vector3();
  const scratchBubble = new THREE.Vector3();
  let lastBillColor = '';

  function syncCount(targetCount, botNames = DEFAULT_BOT_NAMES) {
    const countChanged = bots.length !== targetCount;
    while (bots.length < targetCount) {
      const idx = bots.length;
      const color = BOT_COLORS[idx % BOT_COLORS.length];
      const name = idx === 0 ? LOCKED_FIRST_BOT_NAME : (botNames[idx] ?? DEFAULT_BOT_NAMES[idx] ?? `Bot ${idx + 1}`);
      const drop = UE_MERCH_DROPS[idx % UE_MERCH_DROPS.length];
      const mesh = buildStylizedCharacter({
        merchDrop: drop,
        wearUECap: true,
        shoeColor: '#f8fafc',
        carryCash: true,
      });
      const nametag = createNametagSprite(name, color);
      mesh.add(nametag);

      const angle = (idx / Math.max(1, targetCount)) * Math.PI * 2;
      mesh.position.set(
        WORLD_CONFIG.pickupZone.x + Math.cos(angle) * 1.1,
        0,
        WORLD_CONFIG.pickupZone.z + Math.sin(angle) * 1.1,
      );
      scene.add(mesh);

      bots.push({
        id: idx,
        name,
        color,
        mesh,
        nametag,
        state: 'pickingUp',
        carriedCash: 0,
        targetShop: null,
        waypoints: [],
        wpIndex: 0,
        laneJitter: ((idx % 5) - 2) * 0.35,
        walkPhase: idx * 1.3,
        particleAccum: 0,
        popupSpent: 0,
        // Thomas-Unzuverlässigkeits-Zustand (häufigere/längere Spezi-Pausen & kurze Trödel-Phasen)
        thomasBreakTimer: 0,
        thomasBreakCooldown: 6.5 + Math.random() * 4.5,
        thomasPickupDelay: idx === 0 ? 0.8 : 0,
      });
    }

    while (bots.length > targetCount) {
      const removed = bots.pop();
      if (removed.nametag?.material?.map) {
        removed.nametag.material.map.dispose();
      }
      if (removed.nametag?.material) {
        removed.nametag.material.dispose();
      }
      disposeCharacterInstance(removed.mesh);
      scene.remove(removed.mesh);
    }

    if (countChanged) {
      lastBillColor = '';
      syncNames(botNames);
    }
  }

  function syncNames(botNames = DEFAULT_BOT_NAMES) {
    for (let i = 0; i < bots.length; i++) {
      const bot = bots[i];
      const nextName =
        i === 0 ? LOCKED_FIRST_BOT_NAME : (botNames[i] ?? DEFAULT_BOT_NAMES[i] ?? `Bot ${i + 1}`);
      if (bot.name !== nextName) {
        bot.name = nextName;
        if (bot.nametag.material.map) {
          bot.nametag.material.map.dispose();
        }
        bot.nametag.material.map = makeNametagTexture(nextName, bot.color);
        bot.nametag.material.needsUpdate = true;
      }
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
      bot.thomasBreakTimer = 0;
      bot.thomasBreakCooldown = 6.5 + Math.random() * 4.5;
      bot.thomasPickupDelay = i === 0 ? 0.8 : 0;
      bot.mesh.userData.cashStack.visible = false;
    }
  }

  function moveAlongWaypoints(bot, speed, dt, holdingCash, escalatorSpeed) {
    if (bot.wpIndex >= bot.waypoints.length) return true;
    const wp = bot.waypoints[bot.wpIndex];
    const pos = bot.mesh.position;
    const dx = wp.x - pos.x;
    const dz = wp.z - pos.z;
    const dist = Math.hypot(dx, dz);

    const isOnEscalator = wp.mode === 'rampUp' || wp.mode === 'rampDown';
    const effectiveSpeed = isOnEscalator ? speed + escalatorSpeed : speed;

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

    bot.walkPhase += dt * speed * 2.2;
    animateCharacterWalk(bot.mesh, bot.walkPhase, holdingCash, 1.0);

    return bot.wpIndex >= bot.waypoints.length;
  }

  function update(
    dt,
    {
      permUpgrades,
      meta = null,
      runSpent,
      buffs,
      botNames,
      botRoles = DEFAULT_BOT_ROLES,
      onBotSpend,
      onBotBubble,
      onThomasBreak,
    },
  ) {
    const targetCount = getTotalBotCount(permUpgrades);
    if (bots.length !== targetCount) {
      syncCount(targetCount, botNames);
    }
    if (bots.length === 0) return;

    const activeFlashSaleShopId =
      buffs && buffs.flashSaleTimer > 0 && buffs.flashSaleShopId ? buffs.flashSaleShopId : null;
    const billStyle = getBillStyle(permUpgrades);
    const escalatorSpeed = getEscalatorSpeed(permUpgrades);
    const thomasBreakDur = getThomasBreakDuration(permUpgrades);
    const thomasCdRange = getThomasBreakCooldownRange(permUpgrades);
    const billColorChanged = lastBillColor !== billStyle.color;
    const bundleMats = getSharedCashBundleMaterials(billStyle);
    if (billColorChanged) {
      lastBillColor = billStyle.color;
    }

    const crewControlActive = hasCrewControl(permUpgrades);
    for (const bot of bots) {
      let roleId = crewControlActive ? (botRoles[bot.id] ?? 'allrounder') : 'allrounder';
      if (roleId === 'funnelFeeder' && !isFunnelFeederUnlocked(permUpgrades)) roleId = 'allrounder';
      const preferredShop = selectBotTargetShop(roleId, runSpent, activeFlashSaleShopId);
      const activeShop = bot.targetShop ?? preferredShop;
      const stats = getBotStats(permUpgrades, activeShop, buffs, meta);
      if (bot.mesh.userData.cashStack && bot.mesh.userData.cashStack.material !== bundleMats) {
        bot.mesh.userData.cashStack.material = bundleMats;
      }

      // Thomas (Bot #1) arbeitet deutlich unzuverlässiger: häufigere & längere Spezi-Pausen,
      // leichtes Vertrödeln am Van und gelegentliche kleine Umwege!
      const isThomas = bot.id === 0 || bot.name.trim().toLowerCase() === 'thomas';
      if (isThomas && (bot.state === 'toShop' || bot.state === 'toTruck' || bot.state === 'spending')) {
        if (bot.thomasBreakTimer > 0) {
          bot.thomasBreakTimer = Math.max(0, bot.thomasBreakTimer - dt);
          relaxCharacterLimbs(bot.mesh, bot.state === 'toShop' || bot.state === 'spending');
          continue;
        }
        bot.thomasBreakCooldown -= dt;
        if (bot.thomasBreakCooldown <= 0) {
          bot.thomasBreakTimer = thomasBreakDur * (0.85 + Math.random() * 0.35);
          bot.thomasBreakCooldown =
            thomasCdRange.min + Math.random() * (thomasCdRange.max - thomasCdRange.min);
          if (onThomasBreak) {
            onThomasBreak(bot.mesh.position);
          }
          if (onBotBubble) {
            const line =
              THOMAS_BREAK_LINES[Math.floor(Math.random() * THOMAS_BREAK_LINES.length)];
            scratchBubble.set(bot.mesh.position.x, bot.mesh.position.y + 2.55, bot.mesh.position.z);
            onBotBubble(scratchBubble, `Thomas: ${line}`, null);
          }
          continue;
        }
      }

      // Flash-Sale-Jäger lenken auf dem EG-Hinweg sofort um, sobald ein EG-Flash-Sale startet!
      if (
        roleId === 'flashHunter' &&
        activeFlashSaleShopId &&
        bot.state === 'toShop' &&
        bot.targetShop?.id !== activeFlashSaleShopId &&
        bot.mesh.position.y < 0.5 &&
        preferredShop.floor === 1
      ) {
        bot.targetShop = preferredShop;
        bot.waypoints = buildRouteToShop(preferredShop, bot.laneJitter);
        bot.wpIndex = 0;
      }

      // Trichter-Zubringer bleiben am Geldtransporter und speisen den Trichter automatisch (siehe state.js)
      if (roleId === 'funnelFeeder' && bot.state === 'pickingUp') {
        relaxCharacterLimbs(bot.mesh, false);
        bot.carriedCash = 0;
        bot.mesh.userData.cashStack.visible = false;
        bot.mesh.userData.cashStack.count = 0;
        continue;
      }

      if (bot.state === 'pickingUp') {
        relaxCharacterLimbs(bot.mesh, bot.carriedCash > 0.1);
        if (isThomas && bot.thomasPickupDelay > 0) {
          bot.thomasPickupDelay = Math.max(0, bot.thomasPickupDelay - dt);
          continue;
        }
        const pickupSpeedFactor = isThomas ? 0.78 : 1.0;
        bot.carriedCash = Math.min(
          stats.maxCapacity,
          bot.carriedCash + stats.pickupRate * pickupSpeedFactor * dt,
        );
        const ratio = stats.maxCapacity > 0 ? bot.carriedCash / stats.maxCapacity : 0;
        const bundleCount = bot.carriedCash > 0.1 ? Math.max(1, Math.min(8, Math.ceil(ratio * 8))) : 0;
        bot.mesh.userData.cashStack.visible = bundleCount > 0;
        bot.mesh.userData.cashStack.count = bundleCount;

        if (bot.carriedCash >= stats.maxCapacity - 0.01) {
          bot.targetShop = preferredShop;
          const route = buildRouteToShop(bot.targetShop, bot.laneJitter);
          // Thomas trödelt auf EG-Touren mit 25 % Chance kurz zur Spezi-Kiste / Richtung Brunnen
          if (isThomas && bot.targetShop.floor === 1 && Math.random() < 0.25) {
            const detourPt =
              Math.random() < 0.5
                ? { x: 8.6, z: -3.2, mode: 'ground' }
                : { x: 0.4, z: -26.2, mode: 'ground' };
            route.unshift(detourPt);
            if (onBotBubble) {
              const detourLine =
                THOMAS_DETOUR_LINES[Math.floor(Math.random() * THOMAS_DETOUR_LINES.length)];
              scratchBubble.set(bot.mesh.position.x, bot.mesh.position.y + 2.55, bot.mesh.position.z);
              onBotBubble(scratchBubble, `Thomas: ${detourLine}`, null);
            }
          }
          bot.waypoints = route;
          bot.wpIndex = 0;
          bot.state = 'toShop';
        }
      } else if (bot.state === 'toShop') {
        bot.mesh.userData.cashStack.visible = true;
        const walkSpeedFactor = isThomas ? 0.88 : 1.0;
        const arrived = moveAlongWaypoints(
          bot,
          stats.moveSpeed * walkSpeedFactor,
          dt,
          true,
          escalatorSpeed,
        );
        if (arrived) {
          bot.state = 'spending';
        }
      } else if (bot.state === 'spending') {
        relaxCharacterLimbs(bot.mesh, bot.carriedCash > 0.1);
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

          scratchOrigin.set(
            bot.mesh.position.x,
            bot.mesh.position.y + 1.25,
            bot.mesh.position.z,
          );
          onBotSpend(bot.targetShop.id, spent, scratchOrigin, emitParticles, popupAmount);
        }

        const ratio = stats.maxCapacity > 0 ? bot.carriedCash / stats.maxCapacity : 0;
        const bundleCount = bot.carriedCash > 0.1 ? Math.max(1, Math.min(8, Math.ceil(ratio * 8))) : 0;
        bot.mesh.userData.cashStack.visible = bundleCount > 0;
        bot.mesh.userData.cashStack.count = bundleCount;

        if (bot.carriedCash <= 0.01) {
          bot.carriedCash = 0;
          bot.mesh.userData.cashStack.visible = false;
          bot.mesh.userData.cashStack.count = 0;
          bot.waypoints = buildRouteToTruck(bot.targetShop ?? preferredShop, bot.laneJitter);
          bot.wpIndex = 0;
          bot.state = 'toTruck';
        }
      } else if (bot.state === 'toTruck') {
        bot.mesh.userData.cashStack.visible = false;
        const walkSpeedFactor = isThomas ? 0.9 : 1.0;
        const arrived = moveAlongWaypoints(
          bot,
          stats.moveSpeed * walkSpeedFactor,
          dt,
          false,
          escalatorSpeed,
        );
        if (arrived) {
          if (isThomas) {
            bot.thomasPickupDelay = 0.55 + Math.random() * 0.85;
          }
          bot.state = 'pickingUp';
        }
      }
    }
  }

  return {
    syncCount,
    syncNames,
    resetAllBots,
    update,
    get count() {
      return bots.length;
    },
  };
}
