import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import './style.css';
import { createAudioEngine } from './audio.js';
import { createAutomationSystem } from './automation.js';
import { createBotManager } from './bots.js';
import {
  RUN_UPGRADES,
  formatMoney,
  getAutomationStats,
  getMaxCapacity,
  isShopUnlocked,
} from './economy.js';
import { createNPCManager } from './npcs.js';
import { createPlayerController } from './player.js';
import { createGameState } from './state.js';
import { createUIController } from './ui.js';
import { SHOP_LAYOUTS, WORLD_CONFIG, buildMallWorld } from './world.js';

const canvas = document.getElementById('game-canvas');

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();

// Subtle luxury environment reflections for clearcoat marble, chrome, gold & supercar paint
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.65;
pmrem.dispose();

const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 145);
scene.add(camera);

// Post-Processing Bloom Pipeline (selective bloom for neon signs, rings, chandeliers & strobes)
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.34, // strength
  0.5, // radius
  0.84, // high threshold so text & marble stay razor-sharp while neon glows
);
const outputPass = new OutputPass();
composer.addPass(renderPass);
composer.addPass(bloomPass);
composer.addPass(outputPass);

const gameState = createGameState();
const audio = createAudioEngine(gameState.meta.muted);
const world = buildMallWorld(scene);
const automation = createAutomationSystem(scene);
const player = createPlayerController(camera);
const bots = createBotManager(scene);
const npcs = createNPCManager(scene);

let activeZone = null;
let activeAction = null;
let lastCountdownWhole = 999;
let particleSpawnAccum = 0;
let spendPopupAccum = 0;
let spendPopupTimer = 0;
let spendPopupShopId = null;
let suppressPauseOnUnlock = false;
let wasPointerLocked = false;
let isDraggingLook = false;
let titleOrbitTime = 0;

function applyGraphicsQuality() {
  const high = gameState.meta.highQuality;
  renderer.shadowMap.enabled = high;
  world.setShadowsEnabled(high);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, high ? 2 : 1.25));
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
}

function requestPointerLockSafe() {
  try {
    if (document.pointerLockElement !== canvas && canvas.requestPointerLock) {
      const maybePromise = canvas.requestPointerLock();
      if (maybePromise && typeof maybePromise.catch === 'function') {
        maybePromise.catch(() => {});
      }
    }
  } catch {
    // PointerLock cooldown fallback handled cleanly by click-to-lock & drag-look
  }
}

function exitPointerLockSafe() {
  try {
    if (document.pointerLockElement && document.exitPointerLock) {
      suppressPauseOnUnlock = true;
      document.exitPointerLock();
    }
  } catch {
    // ignore
  }
}

function flushSpendPopup(force = false) {
  if (spendPopupAccum <= 0 || !spendPopupShopId) return;
  if (!force && spendPopupTimer < 0.28) return;
  const layout = SHOP_LAYOUTS[spendPopupShopId];
  if (layout) {
    const pos = layout.counterTarget.clone().add(
      new THREE.Vector3((Math.random() - 0.5) * 1.1, 0.75, (Math.random() - 0.5) * 1.1),
    );
    ui.spawnFloatingText(pos, `+${formatMoney(spendPopupAccum)}`, '#fde047', false);
  }
  spendPopupAccum = 0;
  spendPopupTimer = 0;
}

function handleShopUnlocks(newlyUnlocked) {
  if (!newlyUnlocked || newlyUnlocked.length === 0) return;
  world.syncUnlockedShops(gameState.run.unlockedShopIds);
  audio.playShopUnlock();
  for (const shop of newlyUnlocked) {
    ui.showToast(
      `Neuer Laden geöffnet: ${shop.name} (${shop.floorLabel} • ${formatMoney(shop.baseSpendRate)}/s)!`,
      shop.color,
    );
  }
}

function handleVictoryTriggered() {
  flushSpendPopup(true);
  audio.playVictoryFanfare();
  player.clearKeys();
  exitPointerLockSafe();
  ui.syncPhase();
}

function handleRunExpired() {
  flushSpendPopup(true);
  audio.playPoliceSiren();
  player.clearKeys();
  exitPointerLockSafe();
  ui.syncPhase();
}

function startRun() {
  audio.unlock();
  gameState.startNewRun();
  player.resetToSpawn();
  world.resetShopVisuals();
  automation.reset();
  ui.clearFloatingTexts();
  bots.syncCount(gameState.meta.permUpgrades.bots ?? 0);
  bots.resetAllBots();
  lastCountdownWhole = Math.ceil(gameState.run.timeRemaining);
  activeZone = null;
  activeAction = null;
  spendPopupAccum = 0;
  spendPopupTimer = 0;
  spendPopupShopId = null;
  ui.syncPhase();
  requestPointerLockSafe();
}

function resumePlaying() {
  audio.unlock();
  gameState.setPhase('playing');
  ui.syncPhase();
  requestPointerLockSafe();
}

function openUpgradesModal() {
  if (gameState.phase !== 'playing') return;
  player.clearKeys();
  gameState.setPhase('upgrades');
  exitPointerLockSafe();
  ui.syncPhase();
}

function closeUpgradesModal() {
  if (gameState.phase !== 'upgrades') return;
  resumePlaying();
}

function buyRunUpgrade(upgradeId) {
  const res = gameState.buyRunUpgrade(upgradeId);
  if (res.ok) {
    audio.playUpgradeBuy();
    const def = RUN_UPGRADES[upgradeId];
    if (upgradeId === 'automation' && res.newLevel === 1) {
      ui.showToast('EG-Fließbänder zu den Läden aktiviert!', '#38bdf8');
    } else if (upgradeId === 'automation' && res.newLevel === 2) {
      ui.showToast('Geld-Aufzug in den 1. Stock & Auto-Abladen aktiv!', '#4ade80');
    } else {
      ui.showToast(`${def.name} auf Lv. ${res.newLevel} verbessert!`, '#facc15');
    }
  } else {
    audio.playError();
  }
}

function buyPermUpgrade(upgradeId) {
  const res = gameState.buyPermUpgrade(upgradeId);
  if (res.ok) {
    audio.playUpgradeBuy();
    if (upgradeId === 'bots') {
      bots.syncCount(gameState.meta.permUpgrades.bots);
    }
  } else {
    audio.playError();
  }
}

function toggleMute() {
  const muted = gameState.toggleMute();
  audio.setMuted(muted);
  ui.syncPhase();
  ui.showToast(muted ? 'Sound stummgeschaltet' : 'Sound aktiviert', '#38bdf8');
}

function toggleGraphics() {
  const high = gameState.toggleHighQuality();
  applyGraphicsQuality();
  ui.syncPhase();
  ui.showToast(
    high ? 'Grafik: Hoch (Bloom & Schatten aktiv)' : 'Grafik: Leistung (Max. FPS)',
    '#38bdf8',
  );
}

function triggerEarlyPrestige() {
  flushSpendPopup(true);
  gameState.finishRunToPrestige();
  audio.playPoliceSiren();
  player.clearKeys();
  exitPointerLockSafe();
  ui.syncPhase();
}

function continueEndless() {
  gameState.continueEndlessAfterVictory();
  ui.syncPhase();
  requestPointerLockSafe();
  ui.showToast('Endlos-Modus aktiv – brich deinen Rekord!', '#facc15');
}

function goToVictoryPrestige() {
  gameState.finishRunToPrestige();
  ui.syncPhase();
}

function openTitlePrestige() {
  gameState.setPhase('prestige');
  ui.syncPhase();
}

function resetSave() {
  gameState.resetSave();
  audio.setMuted(false);
  applyGraphicsQuality();
  bots.syncCount(0);
  world.resetShopVisuals();
  automation.reset();
  ui.clearFloatingTexts();
  player.resetToSpawn();
  ui.syncPhase();
  ui.showToast('Spielstand vollständig zurückgesetzt', '#f43f5e');
}

const ui = createUIController({
  gameState,
  onStartRun: startRun,
  onResume: resumePlaying,
  onCloseUpgrades: closeUpgradesModal,
  onBuyRunUpgrade: buyRunUpgrade,
  onBuyPermUpgrade: buyPermUpgrade,
  onToggleMute: toggleMute,
  onToggleGraphics: toggleGraphics,
  onEarlyPrestige: triggerEarlyPrestige,
  onContinueEndless: continueEndless,
  onVictoryPrestige: goToVictoryPrestige,
  onOpenTitlePrestige: openTitlePrestige,
  onResetSave: resetSave,
});

applyGraphicsQuality();
ui.syncPhase();

// =========================================================================
// INPUT & POINTERLOCK EVENTS
// =========================================================================
canvas.addEventListener('click', () => {
  if (gameState.phase === 'playing' && document.pointerLockElement !== canvas) {
    audio.unlock();
    requestPointerLockSafe();
  }
});

document.addEventListener('pointerlockchange', () => {
  const isLocked = document.pointerLockElement === canvas;
  if (isLocked) {
    wasPointerLocked = true;
    return;
  }
  player.clearKeys();
  const shouldPause = wasPointerLocked && !suppressPauseOnUnlock;
  wasPointerLocked = false;
  suppressPauseOnUnlock = false;
  if (shouldPause && gameState.phase === 'playing') {
    gameState.setPhase('paused');
    ui.syncPhase();
  }
});

canvas.addEventListener('mousedown', (e) => {
  if (e.button === 0 && gameState.phase === 'playing' && document.pointerLockElement !== canvas) {
    isDraggingLook = true;
  }
});

window.addEventListener('mouseup', () => {
  isDraggingLook = false;
});

document.addEventListener('mousemove', (e) => {
  if (
    gameState.phase === 'playing' &&
    (document.pointerLockElement === canvas || isDraggingLook)
  ) {
    player.onMouseMove(e.movementX, e.movementY);
  }
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Tab') {
    e.preventDefault();
    if (gameState.phase === 'playing') openUpgradesModal();
    else if (gameState.phase === 'upgrades') closeUpgradesModal();
    return;
  }

  if (e.code === 'KeyU' && !e.repeat) {
    if (gameState.phase === 'playing') {
      openUpgradesModal();
      return;
    }
    if (gameState.phase === 'upgrades') {
      closeUpgradesModal();
      return;
    }
  }

  if (e.code === 'KeyM' && !e.repeat) {
    toggleMute();
    return;
  }

  if (e.code === 'Escape' && !e.repeat) {
    if (gameState.phase === 'upgrades') {
      closeUpgradesModal();
      return;
    }
    if (gameState.phase === 'paused') {
      resumePlaying();
      return;
    }
    if (gameState.phase === 'playing' && document.pointerLockElement !== canvas) {
      player.clearKeys();
      gameState.setPhase('paused');
      ui.syncPhase();
      return;
    }
  }

  if (!e.repeat && (gameState.phase === 'playing' || gameState.phase === 'upgrades')) {
    if (e.code === 'Digit1') {
      buyRunUpgrade('capacity');
      if (gameState.phase === 'upgrades') ui.renderRunUpgradesModal();
      return;
    }
    if (e.code === 'Digit2') {
      buyRunUpgrade('speed');
      if (gameState.phase === 'upgrades') ui.renderRunUpgradesModal();
      return;
    }
    if (e.code === 'Digit3') {
      buyRunUpgrade('checkout');
      if (gameState.phase === 'upgrades') ui.renderRunUpgradesModal();
      return;
    }
    if (e.code === 'Digit4') {
      buyRunUpgrade('automation');
      if (gameState.phase === 'upgrades') ui.renderRunUpgradesModal();
      return;
    }
  }

  if (gameState.phase === 'playing') {
    player.setKey(e.code, true);
  }
});

window.addEventListener('keyup', (e) => {
  player.setKey(e.code, false);
});

window.addEventListener('blur', () => {
  player.clearKeys();
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

function renderFrame() {
  if (gameState.meta.highQuality) {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }
}

// =========================================================================
// MAIN GAME LOOP
// =========================================================================
const clock = new THREE.Clock();
const handWorldPos = new THREE.Vector3();

function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (gameState.phase === 'title') {
    player.setHandVisible(false);
    titleOrbitTime += dt;
    camera.position.set(
      Math.sin(titleOrbitTime * 0.25) * 4.5,
      3.8 + Math.sin(titleOrbitTime * 0.4) * 0.6,
      8.2,
    );
    camera.lookAt(0, 2.3, -24);
    world.update(dt, gameState.run.totalDuration, null);
    npcs.update(dt, { playerPos: null, timeRemaining: gameState.run.totalDuration, onBubble: null });
    renderFrame();
    return;
  }

  player.setHandVisible(true);

  if (gameState.phase === 'playing') {
    // 1. Timer countdown
    const timerRes = gameState.tickTimer(dt);
    if (timerRes.expired) {
      handleRunExpired();
      world.update(dt, 0, null);
      ui.updateFloatingTexts(dt, camera);
      renderFrame();
      return;
    }

    if (gameState.run.timeRemaining <= 15) {
      const wholeSec = Math.ceil(gameState.run.timeRemaining);
      if (wholeSec < lastCountdownWhole && wholeSec > 0) {
        lastCountdownWhole = wholeSec;
        audio.playCountdownTick(wholeSec);
      }
    }

    // 2. Player movement & zone detection
    const maxCap = getMaxCapacity(gameState.meta.permUpgrades, gameState.run.runUpgrades);
    activeZone = player.update(dt, {
      runUpgrades: gameState.run.runUpgrades,
      billSizeLevel: gameState.meta.permUpgrades.billSize,
      carriedCash: gameState.run.carriedCash,
      maxCapacity: maxCap,
      activeAction,
    });

    // 3. Classical [E] hold interaction at Armored Truck & Shop Buy Zones
    //    + AUTOMATIC unload right at the Glass Cash Elevator (no [E] hold needed!)
    activeAction = null;
    if (activeZone?.type === 'elevator' && gameState.run.carriedCash > 0) {
      const unloadRes = gameState.autoUnloadAtElevator(dt);
      if (unloadRes.spent > 0) {
        activeAction = 'spend';
        if (unloadRes.targetShop) {
          npcs.triggerShopCheer(unloadRes.targetShop.id);
          audio.playCashSpend(unloadRes.targetShop.tier);
          spendPopupShopId = unloadRes.targetShop.id;
          spendPopupAccum += unloadRes.spent;
          spendPopupTimer += dt;
          flushSpendPopup(false);
        }
        particleSpawnAccum += dt;
        if (particleSpawnAccum >= 0.07) {
          particleSpawnAccum = 0;
          player.getHandWorldPosition(handWorldPos);
          world.cashParticles.spawn(
            handWorldPos,
            automation.getElevatorTargetPos(),
            gameState.meta.permUpgrades.billSize,
            2,
          );
        }
        handleShopUnlocks(unloadRes.newlyUnlocked);
        if (unloadRes.triggeredVictory) {
          handleVictoryTriggered();
        }
      }
    } else if (player.keys.interact && activeZone) {
      if (activeZone.type === 'pickup') {
        const gained = gameState.pickupCash(dt);
        if (gained > 0) {
          activeAction = 'pickup';
          const ratio = maxCap > 0 ? gameState.run.carriedCash / maxCap : 0;
          audio.playCashPickup(ratio);
          particleSpawnAccum += dt;
          if (particleSpawnAccum >= 0.08) {
            particleSpawnAccum = 0;
            player.getHandWorldPosition(handWorldPos);
            world.cashParticles.spawn(
              WORLD_CONFIG.pickupZone.particleOrigin,
              handWorldPos,
              gameState.meta.permUpgrades.billSize,
              2,
            );
          }
        }
      } else if (activeZone.type === 'shop') {
        const { shop, layout } = activeZone;
        if (isShopUnlocked(shop, gameState.run.runSpent) && gameState.run.carriedCash > 0) {
          const res = gameState.spendCashAtShop(shop.id, dt);
          if (res.spent > 0) {
            activeAction = 'spend';
            npcs.triggerShopCheer(shop.id);
            audio.playCashSpend(shop.tier);

            spendPopupShopId = shop.id;
            spendPopupAccum += res.spent;
            spendPopupTimer += dt;
            flushSpendPopup(false);

            particleSpawnAccum += dt;
            if (particleSpawnAccum >= 0.075) {
              particleSpawnAccum = 0;
              player.getHandWorldPosition(handWorldPos);
              world.cashParticles.spawn(
                handWorldPos,
                layout.counterTarget,
                gameState.meta.permUpgrades.billSize,
                2,
              );
            }
            handleShopUnlocks(res.newlyUnlocked);
            if (res.triggeredVictory) {
              handleVictoryTriggered();
            }
          }
        }
      }
    } else {
      flushSpendPopup(true);
    }

    // 4. Mitläufer-Bots (NPC helpers)
    if (gameState.phase === 'playing') {
      bots.update(dt, {
        permUpgrades: gameState.meta.permUpgrades,
        runUpgrades: gameState.run.runUpgrades,
        runSpent: gameState.run.runSpent,
        onBotSpend(shopId, amount, originVec, emitParticles, popupAmount) {
          const res = gameState.spendBotCashAtShop(shopId, amount);
          if (emitParticles && SHOP_LAYOUTS[shopId]) {
            npcs.triggerShopCheer(shopId);
            world.cashParticles.spawn(
              originVec,
              SHOP_LAYOUTS[shopId].counterTarget,
              gameState.meta.permUpgrades.billSize,
              1,
            );
            if (popupAmount > 0) {
              ui.spawnFloatingText(
                originVec.clone().add(new THREE.Vector3(0, 1.0, 0)),
                `+${formatMoney(popupAmount)}`,
                '#86efac',
                false,
              );
            }
          }
          handleShopUnlocks(res.newlyUnlocked);
          if (res.triggeredVictory) {
            handleVictoryTriggered();
          }
        },
      });
    }

    // 4b. Conveyors & 1st-Floor Cash Elevator Automation
    if (gameState.phase === 'playing') {
      const autoStats = getAutomationStats(
        gameState.meta.permUpgrades,
        gameState.run.runUpgrades,
        gameState.run.runSpent,
      );
      const autoRes = gameState.spendAutomationCash(dt);
      automation.update(dt, {
        stats: autoStats,
        unlockedShopIds: gameState.run.unlockedShopIds,
        billSizeLevel: gameState.meta.permUpgrades.billSize,
        activeZoneId: activeZone?.id ?? null,
        onDeliverFX(fromPos, toPos, shop) {
          world.cashParticles.spawn(fromPos, toPos, gameState.meta.permUpgrades.billSize, 3);
          if (shop) npcs.triggerShopCheer(shop.id);
        },
      });
      const autoPopup = automation.consumeDeliveryPopup();
      if (autoPopup > 0 && autoStats.targetShop && SHOP_LAYOUTS[autoStats.targetShop.id]) {
        const target = SHOP_LAYOUTS[autoStats.targetShop.id].counterTarget
          .clone()
          .add(new THREE.Vector3(0, 1.0, 0));
        ui.spawnFloatingText(target, `+${formatMoney(autoPopup)}`, '#38bdf8', false);
      }
      handleShopUnlocks(autoRes.newlyUnlocked);
      if (autoRes.triggeredVictory) {
        handleVictoryTriggered();
      }
    }

    // 5. Ambient Mall NPCs (Shopkeepers, Visitors & Entrance Police)
    npcs.update(dt, {
      playerPos: player.pos,
      timeRemaining: gameState.run.timeRemaining,
      onBubble(worldPos, text, color, isSpeech) {
        ui.spawnFloatingText(worldPos, text, color, isSpeech);
      },
    });

    // 6. World animations, 3D Floating Popups & HUD refresh
    world.update(dt, gameState.run.timeRemaining, activeZone?.id ?? null);
    ui.updateFloatingTexts(dt, camera);
    ui.updateHUD({
      floor: player.floor,
      escalatorInfo: player.escalatorInfo,
      activeZone,
      activeAction,
    });
  } else {
    world.update(dt * 0.25, gameState.run.timeRemaining, null);
    npcs.update(dt * 0.25, {
      playerPos: null,
      timeRemaining: gameState.run.timeRemaining,
      onBubble: null,
    });
    ui.updateFloatingTexts(dt, camera);
    ui.updateHUD({
      floor: player.floor,
      escalatorInfo: null,
      activeZone: null,
      activeAction: null,
    });
  }

  renderFrame();
}

tick();
