import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { createLuxuryMallEnvironment } from './graphicsAssets.js';
import './style.css';
import { createAudioEngine } from './audio.js';
import { createFramePacer } from './framePacer.js';
import { createAutomationSystem } from './automation.js';
import { createBotManager } from './bots.js';
import {
  isDocumentFullscreen,
  isFullscreenSupported,
  readRuntimeDeviceProfile,
  requestMobileFullscreen,
  toggleMobileFullscreen,
} from './deviceInput.js';
import {
  BOT_ROLES,
  FIRST_TIME_EVENTS,
  FLASH_SALE_CASHBACK_BONUS,
  GOAL_AMOUNT,
  PERM_UPGRADES,
  SHOPS,
  SHOP_AUTO_STAGE_DEFS,
  formatAmountNumber,
  formatInteger,
  getActiveCarrierType,
  getAutomationStats,
  getEffectiveBillTier,
  getEffectiveCarryCapacity,
  getFlashSaleConfig,
  getGoldCaseConfig,
  getMaxCapacity,
  getShopById,
  getSprintMultiplier,
  getTotalBotCount,
  getTurboConfig,
  getWalkSpeed,
  isShopUnlocked,
} from './economy.js';
import {
  RESUME_UNLOCK_GRACE_MS,
  isTextEditingElement,
  resolveMenuKeyAction,
  resolvePointerUnlockAction,
  shouldAllowPointerLock,
  shouldShowVirtualCursor,
} from './menuController.js';
import { createNPCManager } from './npcs.js';
import { createPlayerController } from './player.js';
import { createGameState } from './state.js';
import { createUIController } from './ui.js';
import { createVirtualCursor } from './virtualCursor.js';
import { SHOP_LAYOUTS, TRUCK_CRASH_IMPACT_T, WORLD_CONFIG, buildMallWorld } from './world.js';

const INTRO_DURATION = 4.9;
const BUSTED_DURATION = 1.05;

const canvas = document.getElementById('game-canvas');

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'default',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
// Ausbalancierte Belichtung für sattes, blendfreies Kaufhaus-Tageslicht
renderer.toneMappingExposure = 0.86;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;

const scene = new THREE.Scene();
scene.environment = createLuxuryMallEnvironment(renderer);
scene.environmentIntensity = 0.56;

const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 185);
scene.add(camera);

// Lazy Post-Processing: 4× MSAA EffectComposer, Half-Res GTAO & Bloom NUR bei Grafik „Ultra“!
let composer = null;
let composerRenderTarget = null;
let gtaoPass = null;
let bloomPass = null;
let outputPass = null;

function isTransparentForAO(object) {
  const mat = object.material;
  if (!mat) return false;
  if (Array.isArray(mat)) {
    return mat.some((m) => m && (m.transparent || m.depthWrite === false));
  }
  return Boolean(mat.transparent || mat.depthWrite === false);
}

function ensureComposer(dprCap) {
  const pixelRatio = Math.min(window.devicePixelRatio || 1, dprCap);
  const w = Math.max(1, window.innerWidth);
  const h = Math.max(1, window.innerHeight);
  const halfW = Math.max(1, Math.floor(w * 0.5));
  const halfH = Math.max(1, Math.floor(h * 0.5));

  if (!composer) {
    composerRenderTarget = new THREE.WebGLRenderTarget(
      Math.max(1, Math.floor(w * pixelRatio)),
      Math.max(1, Math.floor(h * pixelRatio)),
      { type: THREE.HalfFloatType, samples: 4 },
    );
    composer = new EffectComposer(renderer, composerRenderTarget);
    const renderPass = new RenderPass(scene, camera);

    gtaoPass = new GTAOPass(scene, camera, halfW, halfH);
    gtaoPass.output = GTAOPass.OUTPUT.Default;
    gtaoPass.blendIntensity = 0.48;
    gtaoPass.updateGtaoMaterial({
      radius: 0.72,
      distanceExponent: 1.8,
      thickness: 1.2,
      scale: 1.15,
      samples: 8,
      distanceFallOff: 0.9,
    });
    gtaoPass.updatePdMaterial({
      lumaPhi: 10,
      depthPhi: 2,
      normalPhi: 3,
      radius: 6,
      samples: 8,
    });
    gtaoPass.overrideVisibility = function overrideVisibilityNoHalos() {
      const cache = this._visibilityCache;
      this.scene.traverse((object) => {
        cache.set(object, object.visible);
        if (
          object.isPoints ||
          object.isLine ||
          object.isSprite ||
          object.userData?.noAO ||
          object === camera ||
          (object.isMesh && isTransparentForAO(object))
        ) {
          object.visible = false;
        }
      });
    };

    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(halfW, halfH),
      0.18,
      0.42,
      0.95,
    );
    outputPass = new OutputPass();
    composer.addPass(renderPass);
    composer.addPass(gtaoPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);
  }
  composer.setPixelRatio(pixelRatio);
  composer.setSize(w, h);
  gtaoPass.setSize(halfW, halfH);
  bloomPass.setSize(halfW, halfH);
}

function disposeComposer() {
  if (gtaoPass) {
    gtaoPass.gtaoMaterial?.dispose();
    gtaoPass.blendMaterial?.dispose();
    gtaoPass.dispose();
    gtaoPass = null;
  }
  if (bloomPass) {
    bloomPass.dispose();
    bloomPass = null;
  }
  if (outputPass) {
    outputPass.dispose?.();
    outputPass = null;
  }
  if (composerRenderTarget) {
    composerRenderTarget.dispose();
    composerRenderTarget = null;
  }
  if (composer) {
    composer.dispose();
    composer = null;
  }
}

const gameState = createGameState();
const audio = createAudioEngine(gameState.meta.muted, gameState.meta.volume);
const world = buildMallWorld(scene);
world.syncPermUpgrades(gameState.meta.permUpgrades);
const automation = createAutomationSystem(scene);
automation.carveGroundFloor(world.groundFloor);
const player = createPlayerController(camera, scene);
player.setMouseSensitivity(gameState.meta.mouseSensitivity);
const bots = createBotManager(scene);
const npcs = createNPCManager(scene);

let activeZone = null;
let activeAction = null;
let bufferDepositCooldown = 0;
let lastPhoneAnimTs = 0;
let phoneAnimActive = false;
let lastCountdownWhole = 999;
let escalatorHintCooldown = 0;
let policeReinforcementNotified = 0;
let particleSpawnAccum = 0;
let spendPopupAccum = 0;
let spendPopupTimer = 0;
let spendPopupShopId = null;

// Automatisches Maus-Capturing (PointerLock + Free-Look-Fallback) & Menü-Schutz
let suppressPauseOnUnlock = false;
let wasPointerLocked = false;
let lastEscapeUnlockAt = 0;
let lastPointerUnlockAt = 0;
let lastPauseOpenedAt = 0;
let lastUnlockCloseAt = 0;
let ignoreUnlockPauseUntil = 0;
let lastFallbackMouse = null;
let lastMouseRelockAttemptAt = 0;
let pointerLockErrorCount = 0;
let relockTimerId = null;
let relockSecondTimerId = null;
let deferredLockTimerId = null;
let slotSoundTimerId = null;
let lastCapturingState = null;
let wasIn3DLookMode = false;

const virtualCursor = createVirtualCursor({
  doc: document,
  win: window,
  getViewportSize: () => ({
    width: window.visualViewport?.width || window.innerWidth || 1280,
    height: window.visualViewport?.height || window.innerHeight || 720,
  }),
});

let titleOrbitTime = 0;
let nextGoldCaseSpawnIn = 12;
let nextFlashSaleIn = 18;
let cutsceneTimer = 0;
let bustedTimer = 0;
let crashCueTriggered = false;
let crashShakeTimer = 0;
let recentShopEvent = null; // { shop, timer }
let terminalGuideTimer = 0;
let touchAutoInteractZone = null; // 'pickup' | shopId – Direkt-Tap-Aktion auf Mobile/iPad
let staticSceneDirty = true;
let lastStaticPhase = null;
let shadowFrameCounter = 0;
let isWindowFocused = typeof document.hasFocus === 'function' ? document.hasFocus() : true;
let deviceProfile = readRuntimeDeviceProfile(gameState.meta.inputMode);

function markStaticSceneDirty() {
  staticSceneDirty = true;
  renderer.shadowMap.needsUpdate = true;
}

function prewarmShaders() {
  try {
    const hiddenObjects = [];
    scene.traverse((obj) => {
      if (!obj.visible) {
        hiddenObjects.push(obj);
        obj.visible = true;
      }
    });
    renderer.compile(scene, camera);
    for (let i = 0; i < hiddenObjects.length; i++) {
      hiddenObjects[i].visible = false;
    }
    renderFrame({ forceShadow: true });
  } catch {
    // Fallback: Shader kompilieren regulär beim ersten Sichtbarwerden
  }
}

const spendHistory = [];
let spendHistoryHead = 0;

function recordSpend(amount) {
  if (amount > 0) {
    spendHistory.push({ t: gameState.run.elapsed, amt: amount });
  }
}

function getLiveSpendPerSec() {
  const cutoff = gameState.run.elapsed - 1.0;
  while (spendHistoryHead < spendHistory.length && spendHistory[spendHistoryHead].t < cutoff) {
    spendHistoryHead += 1;
  }
  let sum = 0;
  for (let i = spendHistoryHead; i < spendHistory.length; i++) {
    sum += spendHistory[i].amt;
  }
  if (spendHistoryHead > 64 && spendHistoryHead * 2 >= spendHistory.length) {
    spendHistory.splice(0, spendHistoryHead);
    spendHistoryHead = 0;
  }
  return sum;
}

function scheduleNextGoldCaseSpawn(initial = false) {
  const cfg = getGoldCaseConfig(gameState.meta.permUpgrades);
  if (initial) return Math.min(cfg.spawnMinSec, 11) + Math.random() * 4;
  return cfg.spawnMinSec + Math.random() * (cfg.spawnMaxSec - cfg.spawnMinSec);
}

function scheduleNextFlashSale(initial = false) {
  const cfg = getFlashSaleConfig(gameState.meta.permUpgrades);
  if (initial) return Math.min(cfg.spawnMinSec, 16) + Math.random() * 6;
  return cfg.spawnMinSec + Math.random() * (cfg.spawnMaxSec - cfg.spawnMinSec);
}

function pickFlashSaleShop() {
  const unlocked = SHOPS.filter((s) => isShopUnlocked(s, gameState.run.runSpent));
  if (unlocked.length === 0) return null;
  // Wähle bevorzugt aus den 2 stärksten aktuell freigeschalteten Läden (relevant in jeder Spielphase!)
  const pool = unlocked.length > 2 ? unlocked.slice(-2) : unlocked;
  return pool[Math.floor(Math.random() * pool.length)];
}

function hasMobileBanking() {
  return (gameState.meta.permUpgrades.mobileBanking ?? 0) >= 1;
}

function canAccessRunUpgrades() {
  return (
    gameState.phase === 'upgrades' ||
    hasMobileBanking() ||
    activeZone?.type === 'terminal'
  );
}

function getCurrentDprCap() {
  const quality =
    gameState.meta.graphicsQuality ?? (gameState.meta.highQuality ? 'high' : 'low');
  return quality === 'ultra' ? 1.75 : quality === 'low' ? 1.0 : 1.25;
}

function applyGraphicsQuality() {
  const quality =
    gameState.meta.graphicsQuality ?? (gameState.meta.highQuality ? 'high' : 'low');
  const isLow = quality === 'low';
  const isUltra = quality === 'ultra';
  const dprCap = getCurrentDprCap();
  renderer.shadowMap.enabled = !isLow;
  world.setShadowsEnabled(!isLow);
  world.setShadowMapSize?.(isUltra ? 2048 : 1024);
  world.setHighQuality?.(!isLow);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (isUltra) {
    ensureComposer(dprCap);
  } else {
    disposeComposer();
  }
  markStaticSceneDirty();
}

function syncCaptureMode() {
  const openSubModal = ui.getOpenSubModal();
  const isLocked = document.pointerLockElement === canvas;
  const capturing =
    gameState.phase === 'playing' &&
    !openSubModal &&
    !deviceProfile.useTouchControls &&
    !deviceProfile.needsLandscape;
  if (capturing !== lastCapturingState) {
    lastCapturingState = capturing;
    document.body.classList.toggle('playing-capture', capturing);
  }
  if (!capturing) {
    lastFallbackMouse = null;
  }

  const showCursor = shouldShowVirtualCursor({
    phase: gameState.phase,
    openSubModal,
    isPointerLocked: isLocked,
    useTouchControls: deviceProfile.useTouchControls,
    needsLandscape: deviceProfile.needsLandscape,
  });
  virtualCursor.setActive(showCursor, { center: showCursor && wasIn3DLookMode });
  wasIn3DLookMode = capturing;

  ui.updateTouchControlsVisibility();
}

function isAnyPlayBlockingModalOpen() {
  return (
    ui.isSettingsOpen() ||
    ui.isHowtoOpen() ||
    ui.isCreditsOpen() ||
    ui.isFeedbackOpen() ||
    ui.isCollectionOpen() ||
    ui.isCrewRolesOpen() ||
    ui.isEventModalOpen() ||
    ui.isRelicDocOpen() ||
    ui.isFirstRunIntroOpen()
  );
}

function clearRelockTimers() {
  if (relockTimerId) {
    window.clearTimeout(relockTimerId);
    relockTimerId = null;
  }
  if (relockSecondTimerId) {
    window.clearTimeout(relockSecondTimerId);
    relockSecondTimerId = null;
  }
}

function requestPointerLockSafe({ allowDeferredRetry = true } = {}) {
  syncCaptureMode();
  if (
    !shouldAllowPointerLock({
      phase: gameState.phase,
      openSubModal: ui.getOpenSubModal(),
      useTouchControls: deviceProfile.useTouchControls,
      needsLandscape: deviceProfile.needsLandscape,
    })
  ) {
    return;
  }
  if (document.pointerLockElement === canvas) {
    clearRelockTimers();
    return;
  }
  clearRelockTimers();

  const attempt = () => {
    if (
      !shouldAllowPointerLock({
        phase: gameState.phase,
        openSubModal: ui.getOpenSubModal(),
        useTouchControls: deviceProfile.useTouchControls,
        needsLandscape: deviceProfile.needsLandscape,
      }) ||
      document.pointerLockElement === canvas
    ) {
      return;
    }
    // In der Desktop-App (Electron) uebernimmt der User-Gesture-IPC-Handler exklusiv (kein Doppel-Lock!)
    if (window.desktopApp?.lockPointer) {
      window.desktopApp.lockPointer();
      return;
    }
    try {
      if (canvas.requestPointerLock) {
        const maybePromise = canvas.requestPointerLock();
        if (maybePromise && typeof maybePromise.catch === 'function') {
          maybePromise.catch(() => {
            // Free-Look-Fallback uebernimmt nahtlos bis zur naechsten Eingabe
          });
        }
      }
    } catch {
      // Free-Look-Fallback uebernimmt nahtlos
    }
  };

  attempt();

  if (allowDeferredRetry) {
    // 1. Kurz-Retry (falls Electron-IPC-Drossel oder Fokus-Timing den ersten Lock geschluckt hat)
    relockTimerId = window.setTimeout(() => {
      relockTimerId = null;
      attempt();
    }, 220);

    // 2. Cooldown-Retry nach dem Chromium-/Electron-PointerLock-Cooldown (~1,25 s nach Escape/Unlock)
    const lastUnlock = Math.max(lastEscapeUnlockAt, lastPointerUnlockAt);
    const elapsedSinceUnlock = lastUnlock > 0 ? performance.now() - lastUnlock : 9999;
    const secondDelay = elapsedSinceUnlock < 1380 ? Math.max(360, 1400 - elapsedSinceUnlock) : 1380;
    relockSecondTimerId = window.setTimeout(() => {
      relockSecondTimerId = null;
      attempt();
    }, secondDelay);
  }
}

function exitPointerLockSafe() {
  clearRelockTimers();
  if (deferredLockTimerId) {
    window.clearTimeout(deferredLockTimerId);
    deferredLockTimerId = null;
  }
  lastFallbackMouse = null;
  lastPointerUnlockAt = performance.now();
  try {
    if (document.pointerLockElement && document.exitPointerLock) {
      suppressPauseOnUnlock = true;
      document.exitPointerLock();
    } else {
      wasPointerLocked = false;
      suppressPauseOnUnlock = false;
    }
  } catch {
    wasPointerLocked = false;
    suppressPauseOnUnlock = false;
  }
  syncCaptureMode();
}

function openPauseMenu() {
  if (gameState.phase !== 'playing') return;
  touchAutoInteractZone = null;
  lastPauseOpenedAt = performance.now();
  player.clearKeys();
  gameState.save();
  gameState.setPhase('paused');
  exitPointerLockSafe();
  ui.syncPhase();
}

function pauseFromFocusLoss() {
  if (gameState.phase !== 'playing') return;
  if (performance.now() < ignoreUnlockPauseUntil) return;
  openPauseMenu();
}

const scratchPopupPos = new THREE.Vector3();

function flushSpendPopup(force = false) {
  if (spendPopupAccum <= 0 || !spendPopupShopId) return;
  if (!force && spendPopupTimer < 0.28) return;
  const layout = SHOP_LAYOUTS[spendPopupShopId];
  if (layout) {
    scratchPopupPos.set(
      layout.counterTarget.x + (Math.random() - 0.5) * 1.1,
      layout.counterTarget.y + 0.75,
      layout.counterTarget.z + (Math.random() - 0.5) * 1.1,
    );
    ui.spawnFloatingText(scratchPopupPos, `+${formatAmountNumber(spendPopupAccum)}`, null, false, true);
  }
  spendPopupAccum = 0;
  spendPopupTimer = 0;
}

function syncWorldBillStyle() {
  world.setBillStyle(getEffectiveBillTier(gameState.meta.permUpgrades));
}

function maybeTriggerFirstTimeEvent(eventId, opts = {}) {
  const def = FIRST_TIME_EVENTS[eventId];
  if (!def) return false;
  const allowedPhases = Array.isArray(opts.allowedPhases) ? opts.allowedPhases : ['playing'];
  if (!allowedPhases.includes(gameState.phase)) return false;
  if (ui.getOpenSubModal()) return false;
  if (gameState.hasSeenEvent(eventId)) return false;

  gameState.markEventSeen(eventId);
  if (gameState.phase === 'playing') {
    player.clearKeys();
  }
  ui.openEventModal(def, opts);
  syncCaptureMode();
  markStaticSceneDirty();
  return true;
}

const AUTOMATION_UNLOCK_GUIDES = {
  conveyorEG: {
    eventId: 'automationUnlocked',
    actionLabel: '📦 Zur Laden-Logistik',
    floor: 1,
  },
  moneyElevator: {
    eventId: 'moneyElevatorUnlocked',
    actionLabel: '🛗 Laden-Logistik (1. OG)',
    floor: 2,
  },
  fullAutomation: {
    eventId: 'fullAutomationUnlocked',
    actionLabel: '📦 Zur Laden-Logistik',
    floor: 1,
  },
};

function maybeTriggerAutomationUnlockGuide(upgradeId) {
  const guide = AUTOMATION_UNLOCK_GUIDES[upgradeId];
  if (!guide) return false;
  if ((gameState.meta.permUpgrades[upgradeId] ?? 0) < 1) return false;
  return maybeTriggerFirstTimeEvent(guide.eventId, {
    allowedPhases: ['upgrades', 'prestige'],
    actionLabel: guide.actionLabel,
    onAction: () => ui.openLogisticsTab(guide.floor),
  });
}

function handleShopUnlocks(newlyUnlocked) {
  if (!newlyUnlocked || newlyUnlocked.length === 0) return;
  world.syncUnlockedShops(gameState.run.unlockedShopIds);
  audio.playShopUnlock();
  for (const shop of newlyUnlocked) {
    recentShopEvent = { shop, timer: 9.5 };
    ui.showToast(
      `Neuer Laden geöffnet: ${shop.name} (${shop.floorLabel} • ${formatAmountNumber(shop.baseSpendRate)}/s)!`,
      shop.color,
    );
  }
  const firstShop = newlyUnlocked[0];
  if (firstShop) {
    maybeTriggerFirstTimeEvent('firstShopUnlock', {
      customTitle: `${firstShop.name} (${firstShop.floorLabel}) geöffnet!`,
    });
  }
}

// Sieg-Screen direkt bei 50 Mrd. Huebenthalern
function handleVictoryTriggered() {
  flushSpendPopup(true);
  player.clearKeys();
  audio.playVictoryFanfare();
  npcs.triggerAllCheer(3.0);
  world.updateTruckCashVisual(0);
  gameState.setPhase('victory');
  ui.syncPhase();
  syncCaptureMode();
}

const bustedLookFrom = new THREE.Vector3();
const bustedLookTarget = new THREE.Vector3();
const bustedLookCur = new THREE.Vector3();
const bustedDirScratch = new THREE.Vector3();

function handlePoliceAudioCallback(kind) {
  if (kind === 'screech') audio.playTireScreech();
  else if (kind === 'door') audio.playPoliceDoorOpen();
}

function maybeStartFirstRunIntro() {
  if (gameState.phase !== 'playing') return false;
  if ((gameState.meta.runNumber ?? 1) > 1) return false;
  if (gameState.hasSeenEvent('firstRunIntro')) return false;
  if (ui.getOpenSubModal()) return false;
  gameState.markEventSeen('firstRunIntro');
  player.clearKeys();
  ui.openFirstRunIntro();
  syncCaptureMode();
  markStaticSceneDirty();
  return true;
}

function maybeStartSkilltreeTour() {
  if (gameState.phase !== 'upgrades' && gameState.phase !== 'prestige') return false;
  if (gameState.hasSeenEvent('skilltreeTour')) return false;
  if (ui.getOpenSubModal()) return false;
  gameState.markEventSeen('skilltreeTour');
  ui.openSkilltreeTour({ force: true });
  syncCaptureMode();
  markStaticSceneDirty();
  return true;
}

function finishBustedSequence() {
  if (gameState.phase !== 'busted') return;
  camera.fov = 72;
  camera.updateProjectionMatrix();
  gameState.finishRunToPrestige('police');
  ui.syncPhase();
  maybeStartSkilltreeTour();
  syncCaptureMode();
  markStaticSceneDirty();
}

function startPoliceChase() {
  gameState.startPoliceChase();
  audio.playPoliceSiren();
  policeReinforcementNotified = 0;
  ui.showToast(
    '🚨 POLIZEI STÜRMT DIE MALL! Lauf weg – du kannst weiter ausgeben, bis sie dich erwischen!',
    '#b91c1c',
  );
  ui.syncPhase();
}

function handlePlayerCaught(officer = null) {
  if (gameState.phase !== 'playing') return;
  flushSpendPopup(true);
  audio.playPoliceSiren();
  player.clearKeys();
  player.setHandVisible(false);

  camera.getWorldDirection(bustedDirScratch);
  bustedLookFrom.copy(camera.position).addScaledVector(bustedDirScratch, 4.0);
  const leadTarget = npcs.beginPoliceBust(player.pos, player.yaw, handleNpcBubbleCallback, officer);
  bustedLookTarget.copy(leadTarget);
  bustedTimer = 0;

  gameState.setPhase('busted');
  ui.setCutsceneCaption('🚨 ERWISCHT! „Hände hoch – der Run ist vorbei!“');
  ui.syncPhase();
  syncCaptureMode();
}

function prepareRunWorld() {
  gameState.startNewRun();
  camera.fov = 72;
  camera.updateProjectionMatrix();
  player.resetToSpawn();
  world.resetShopVisuals();
  world.syncPermUpgrades(gameState.meta.permUpgrades);
  world.clearGoldCase();
  world.setFlashSaleShop(null);
  world.syncCollectedRelics(gameState.meta.foundRelics);
  syncWorldBillStyle();
  world.setTruckCrashProgress(1);
  world.updateTruckCashVisual(1);
  automation.reset();
  npcs.resetPolice();
  ui.clearFloatingTexts();
  bots.syncCount(getTotalBotCount(gameState.meta.permUpgrades), gameState.meta.botNames);
  bots.resetAllBots();
  lastCountdownWhole = Math.ceil(gameState.run.timeRemaining);
  escalatorHintCooldown = 0;
  policeReinforcementNotified = 0;
  activeZone = null;
  activeAction = null;
  touchAutoInteractZone = null;
  recentShopEvent = null;
  terminalGuideTimer = 0;
  spendPopupAccum = 0;
  spendPopupTimer = 0;
  spendPopupShopId = null;
  spendHistory.length = 0;
  spendHistoryHead = 0;
  nextGoldCaseSpawnIn = scheduleNextGoldCaseSpawn(true);
  nextFlashSaleIn = scheduleNextFlashSale(true);
}

function shouldAutoMobileFullscreen() {
  return !window.desktopApp && deviceProfile.useTouchControls && isFullscreenSupported();
}

function syncMobileFullscreenUI() {
  ui.syncFullscreenButton({
    supported: shouldAutoMobileFullscreen(),
    active: isDocumentFullscreen(),
  });
}

function maybeEnterMobileFullscreen() {
  if (!shouldAutoMobileFullscreen() || isDocumentFullscreen()) return;
  requestMobileFullscreen({ lockLandscape: deviceProfile.deviceType === 'phone' }).then(() => {
    syncMobileFullscreenUI();
  });
}

function handleTouchFullscreen() {
  if (!isFullscreenSupported()) return;
  toggleMobileFullscreen({ lockLandscape: deviceProfile.deviceType === 'phone' }).then(() => {
    syncMobileFullscreenUI();
  });
}

function handleViewportResize() {
  const vv = window.visualViewport;
  const w = Math.max(1, Math.round(vv?.width || window.innerWidth));
  const h = Math.max(1, Math.round(vv?.height || window.innerHeight));
  const pixelRatio = Math.min(window.devicePixelRatio || 1, getCurrentDprCap());
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(w, h);
  if (composer && bloomPass) {
    const halfW = Math.max(1, Math.floor(w * 0.5));
    const halfH = Math.max(1, Math.floor(h * 0.5));
    composer.setPixelRatio(pixelRatio);
    composer.setSize(w, h);
    gtaoPass?.setSize(halfW, halfH);
    bloomPass.setSize(halfW, halfH);
  }
  virtualCursor.handleResize();
  refreshDeviceProfile();
  syncMobileFullscreenUI();
}

function startRun({ forceIntro = false } = {}) {
  audio.unlock();
  maybeEnterMobileFullscreen();
  const shouldPlayIntro =
    forceIntro || (!gameState.meta.introSeen && gameState.phase === 'title');
  prepareRunWorld();

  if (shouldPlayIntro) {
    cutsceneTimer = 0;
    crashCueTriggered = false;
    crashShakeTimer = 0;
    world.setTruckCrashProgress(0);
    gameState.setPhase('intro');
    player.setHandVisible(false);
    ui.setCutsceneCaption('ACHTUNG! Ein Geldtransporter verliert die Kontrolle auf der Straße…');
    ui.syncPhase();
    syncCaptureMode();
  } else {
    world.setTruckCrashProgress(1);
    player.setHandVisible(true);
    ui.syncPhase();
    if (!maybeStartFirstRunIntro()) {
      requestPointerLockSafe();
    }
  }
}

function finishIntroCutscene() {
  gameState.markIntroSeen();
  world.setTruckCrashProgress(1);
  player.resetToSpawn();
  player.setHandVisible(true);
  gameState.setPhase('playing');
  ui.syncPhase();
  if (!maybeStartFirstRunIntro()) {
    requestPointerLockSafe();
  }
}

function skipCutscene() {
  if (gameState.phase === 'intro') {
    finishIntroCutscene();
  } else if (gameState.phase === 'busted') {
    finishBustedSequence();
  }
}

function resumePlaying({ fromKeyboard = false } = {}) {
  audio.unlock();
  maybeEnterMobileFullscreen();
  if (document.activeElement && typeof document.activeElement.blur === 'function') {
    document.activeElement.blur();
  }
  player.clearKeys();
  lastFallbackMouse = null;
  ignoreUnlockPauseUntil = performance.now() + RESUME_UNLOCK_GRACE_MS;
  gameState.setPhase('playing');
  ui.syncPhase();
  syncCaptureMode();

  if (deferredLockTimerId) {
    window.clearTimeout(deferredLockTimerId);
    deferredLockTimerId = null;
  }
  if (fromKeyboard) {
    // Kurz nach Escape-/Hotkey-Verarbeitung locken, damit der Browser Escape nicht als PointerLock-Abbruch wertet!
    deferredLockTimerId = window.setTimeout(() => {
      deferredLockTimerId = null;
      if (gameState.phase === 'playing') {
        requestPointerLockSafe();
      }
    }, 45);
  } else {
    requestPointerLockSafe();
  }
}

function returnToMainMenu() {
  if (document.activeElement && typeof document.activeElement.blur === 'function') {
    document.activeElement.blur();
  }
  player.clearKeys();
  exitPointerLockSafe();
  if (gameState.hasActiveUnfinishedRun()) {
    const lostCashback = gameState.run?.runCashbackEarned ?? 0;
    gameState.abandonActiveRun();
    syncWorldAfterSlotChange();
    if (lostCashback > 0) {
      ui.showToast('Run abgebrochen – Cashback & Upgrades dieses Runs wurden verworfen', '#b91c1c');
    }
    syncCaptureMode();
    return;
  }
  if (gameState.hasUnsettledWonRun?.()) {
    const settled = gameState.settleWonRun();
    if (settled?.kronkorkenEarned > 0) {
      ui.showToast(
        `Run abgeschlossen: +${formatInteger(settled.kronkorkenEarned)} Kronkorken gutgeschrieben!`,
        '#14422f',
      );
    }
  }
  gameState.save();
  world.setTruckCrashProgress(1);
  gameState.setPhase('title');
  ui.syncPhase();
  syncCaptureMode();
}

function openUpgradesModal() {
  if (gameState.phase !== 'playing') return;
  if (gameState.run?.policeChaseActive) {
    audio.playError();
    ui.showToast('🚨 Polizei verfolgt dich – keine Zeit für Menüs!', '#b91c1c');
    return;
  }
  if (!canAccessRunUpgrades()) {
    audio.playError();
    terminalGuideTimer = 8.0;
    ui.showToast(
      'Gehe zum gelben Terminal rechts beim Eingang (Pfeil oben zeigt den Weg!)',
      '#b8892e',
    );
    return;
  }
  const viaMobileBanking =
    activeZone?.type !== 'terminal' && (gameState.meta.permUpgrades.mobileBanking ?? 0) >= 1;
  player.clearKeys();
  gameState.save();
  gameState.setSkilltreeContext('terminal');
  gameState.setPhase('upgrades');
  document.activeElement?.blur?.();
  if (viaMobileBanking) {
    player.setPhoneOverlayActive(true);
    phoneAnimActive = true;
    lastPhoneAnimTs = performance.now();
    staticSceneDirty = true;
  }
  ui.syncPhase();
  maybeStartSkilltreeTour();
  syncCaptureMode();
}

function closeUpgradesModal({ fromKeyboard = false } = {}) {
  if (gameState.phase !== 'upgrades') return;
  player.setPhoneOverlayActive(false);
  phoneAnimActive = true;
  lastPhoneAnimTs = performance.now();
  resumePlaying({ fromKeyboard });
}

function openSlotmachineModal() {
  if (gameState.phase !== 'playing') return;
  if (gameState.run?.policeChaseActive) {
    audio.playError();
    ui.showToast('🚨 Polizei verfolgt dich – keine Zeit für Menüs!', '#b91c1c');
    return;
  }
  player.clearKeys();
  gameState.setPhase('slotmachine');
  document.activeElement?.blur?.();
  ui.syncPhase();
  syncCaptureMode();
}

function closeSlotmachineModal({ fromKeyboard = false } = {}) {
  if (gameState.phase !== 'slotmachine') return;
  if (slotSoundTimerId) {
    window.clearTimeout(slotSoundTimerId);
    slotSoundTimerId = null;
  }
  resumePlaying({ fromKeyboard });
}

function openSecretDealModal() {
  if (gameState.phase !== 'playing') return;
  if (gameState.run?.policeChaseActive) {
    audio.playError();
    ui.showToast('🚨 Polizei verfolgt dich – keine Zeit für Menüs!', '#b91c1c');
    return;
  }
  player.clearKeys();
  gameState.save();
  gameState.setPhase('secretDeal');
  document.activeElement?.blur?.();
  ui.syncPhase();
  syncCaptureMode();
}

function closeSecretDealModal({ fromKeyboard = false } = {}) {
  if (gameState.phase !== 'secretDeal') return;
  resumePlaying({ fromKeyboard });
}

function handleSignSecretDeal() {
  const res = gameState.signSecretMallDeal();
  if (!res.ok) {
    audio.playError();
    ui.showToast('Alle 5 Akten und die Notar-Anzahlung werden benötigt!', '#b91c1c');
    return;
  }
  flushSpendPopup(true);
  player.clearKeys();
  audio.playSecretEndingFanfare();
  npcs.triggerAllCheer(4.0);
  ui.syncPhase();
  syncCaptureMode();
  ui.showToast('📜 Geheimes Ending freigeschaltet: +25 % Ausgabetempo in allen Runs!', '#b8892e');
}

function openCollectionModal() {
  if (gameState.phase === 'playing' && gameState.run?.policeChaseActive) {
    audio.playError();
    ui.showToast('🚨 Polizei verfolgt dich – keine Zeit für Menüs!', '#b91c1c');
    return;
  }
  if (gameState.phase === 'playing') {
    player.clearKeys();
    gameState.save();
  }
  document.activeElement?.blur?.();
  ui.openCollection();
  syncCaptureMode();
  markStaticSceneDirty();
}

function handleCloseCollection() {
  if (
    gameState.phase === 'playing' &&
    !ui.isEventModalOpen() &&
    !ui.isRelicDocOpen() &&
    !ui.isFirstRunIntroOpen()
  ) {
    resumePlaying({ fromKeyboard: true });
  } else {
    syncCaptureMode();
    markStaticSceneDirty();
  }
}

function handleCloseFirstRunIntro() {
  if (gameState.phase === 'playing' && !ui.getOpenSubModal()) {
    resumePlaying({ fromKeyboard: true });
  } else {
    syncCaptureMode();
    markStaticSceneDirty();
  }
}

function handleCloseSkilltreeTour() {
  for (const upgradeId of ['conveyorEG', 'moneyElevator', 'fullAutomation']) {
    if (maybeTriggerAutomationUnlockGuide(upgradeId)) {
      return;
    }
  }
  syncCaptureMode();
  markStaticSceneDirty();
}

function handleCloseEventModal() {
  if (gameState.phase === 'playing' && !ui.getOpenSubModal()) {
    resumePlaying({ fromKeyboard: true });
  } else {
    syncCaptureMode();
    markStaticSceneDirty();
  }
}

function handleCloseRelicDoc({ fromCollection = false } = {}) {
  if (!fromCollection && gameState.phase === 'playing' && !ui.getOpenSubModal()) {
    resumePlaying({ fromKeyboard: true });
  } else {
    syncCaptureMode();
    markStaticSceneDirty();
  }
}

function handleSpinSlotmachine(betFraction) {
  const res = gameState.spinSecretSlotmachine(betFraction);
  if (!res.ok) {
    audio.playError();
    ui.showToast(
      res.reason === 'spin_limit_reached'
        ? `Automat-Limit für diesen Run erreicht (${res.maxSpins} Spins) – im nächsten Run wieder bereit!`
        : 'Mindestens 50 Cashback zum Spielen nötig!',
      '#b91c1c',
    );
    return res;
  }
  world.triggerSlotReelSpin();
  audio.playSlotSpin();
  if (slotSoundTimerId) window.clearTimeout(slotSoundTimerId);
  slotSoundTimerId = window.setTimeout(() => {
    slotSoundTimerId = null;
    if (gameState.phase !== 'slotmachine') return;
    if (res.outcome.cashbackMult === 0) {
      audio.playSlotLoss();
    } else {
      audio.playSlotWin(res.outcome.id === 'mega');
    }
  }, 660);
  return res;
}

function showUpgradeBoughtToast(upgradeId, newLevel, boughtCount = 1) {
  const def = PERM_UPGRADES[upgradeId];
  if (!def) return;
  if (upgradeId === 'conveyorEG' && newLevel === 1 && boughtCount === 1) {
    ui.showToast('Freigeschaltet: EG-Einwurf-Trichter inkl. Kiosk-Band!', '#14422f');
  } else if (upgradeId === 'escalatorRepair') {
    ui.showToast('🛠️ Rolltreppen repariert – das 1. Obergeschoss ist jetzt offen!', '#14422f');
  } else if (upgradeId === 'moneyElevator') {
    ui.showToast('Freigeschaltet: 1.-OG-Geld-Aufzug (OG in „Laden-Logistik“)!', '#14422f');
  } else if (upgradeId === 'fullAutomation') {
    ui.showToast('Freigeschaltet: Van-Ansaugbrücke (Stufe 3 pro Laden bereit)!', '#b8892e');
  } else if (upgradeId === 'crewControl') {
    ui.showToast('📋 Tab „Crew-Kontrolle“ direkt im Terminal freigeschaltet!', '#b8892e');
  } else if (def.isSynergy) {
    ui.showToast(`🔗 Synergie verknüpft: ${def.name}!`, '#b8892e');
  } else if (def.isKeystone) {
    ui.showToast(`Meilenstein freigeschaltet: ${def.name}!`, '#b8892e');
  } else if (boughtCount > 1) {
    ui.showToast(`${def.name} +${boughtCount} Lv. (MAX-Kauf auf Lv. ${newLevel})!`, '#14422f');
  } else if (def.maxLevel === 1) {
    ui.showToast(`Freigeschaltet: ${def.name}!`, '#14422f');
  } else {
    ui.showToast(`${def.name} auf Lv. ${newLevel} verbessert!`, '#14422f');
  }
}

function buyPermUpgrade(upgradeId) {
  const res = gameState.buyPermUpgrade(upgradeId);
  if (res.ok) {
    const def = PERM_UPGRADES[upgradeId];
    if (def?.isSynergy || def?.isKeystone) {
      audio.playSynergyUnlock();
    } else {
      audio.playUpgradeBuy();
    }
    if (upgradeId === 'bots' || upgradeId === 'crewExpansion') {
      bots.syncCount(getTotalBotCount(gameState.meta.permUpgrades), gameState.meta.botNames);
    }
    world.syncPermUpgrades(gameState.meta.permUpgrades);
    syncWorldBillStyle();
    showUpgradeBoughtToast(upgradeId, res.newLevel, 1);
    maybeTriggerAutomationUnlockGuide(upgradeId);
  } else {
    audio.playError();
    if (res.reason === 'kronkorken_only_outside_run') {
      ui.showToast('🔒 Kronkorken-Upgrades sind nur außerhalb eines Runs möglich!', '#b8892e');
    }
  }
}

function buyMaxPermUpgrade(upgradeId) {
  const res = gameState.buyMaxPermUpgrade(upgradeId);
  if (res.ok) {
    const def = PERM_UPGRADES[upgradeId];
    if (def?.isSynergy || def?.isKeystone) {
      audio.playSynergyUnlock();
    } else {
      audio.playUpgradeBuy();
    }
    if (upgradeId === 'bots' || upgradeId === 'crewExpansion') {
      bots.syncCount(getTotalBotCount(gameState.meta.permUpgrades), gameState.meta.botNames);
    }
    world.syncPermUpgrades(gameState.meta.permUpgrades);
    syncWorldBillStyle();
    showUpgradeBoughtToast(upgradeId, res.newLevel, res.bought);
    maybeTriggerAutomationUnlockGuide(upgradeId);
  } else {
    audio.playError();
    if (res.reason === 'kronkorken_only_outside_run') {
      ui.showToast('🔒 Kronkorken-Upgrades sind nur außerhalb eines Runs möglich!', '#b8892e');
    }
  }
}

function buyShopAutoStage(shopId, stage) {
  const res = gameState.buyShopAutoStage(shopId, stage);
  if (res.ok) {
    const shop = getShopById(shopId);
    const stDef = SHOP_AUTO_STAGE_DEFS[stage];
    if (res.newLevel === 1 && stage === 3) {
      audio.playSynergyUnlock();
    } else {
      audio.playUpgradeBuy();
    }
    const label = res.newLevel === 1 ? 'freigeschaltet' : `auf Lv. ${res.newLevel}`;
    ui.showToast(
      `${stDef?.icon ?? '⚙️'} ${shop?.shortName ?? shopId}: ${stDef?.name ?? `Stufe ${stage}`} ${label}!`,
      '#14422f',
    );
  } else {
    audio.playError();
  }
}

function handleRespecKronkorken() {
  const res = gameState.respecPermUpgrades();
  if (res.ok) {
    audio.playRespec();
    bots.syncCount(0, gameState.meta.botNames);
    world.syncPermUpgrades(gameState.meta.permUpgrades);
    syncWorldBillStyle();
    const parts = [];
    if (res.refundedCashback > 0) parts.push(`+${formatAmountNumber(res.refundedCashback)} Cashback`);
    if (res.refundedKronkorken > 0) parts.push(`+${formatInteger(res.refundedKronkorken)} Kronkorken`);
    ui.showToast(
      `↺ Skilltree & Logistik zurückgesetzt: ${parts.join(' & ')} erstattet!`,
      '#14422f',
    );
  } else {
    audio.playError();
    if (res.reason === 'respec_only_outside_run') {
      ui.showToast('🔒 Respec ist nur außerhalb eines Runs (Hauptmenü / Run-Ende) möglich!', '#b8892e');
    }
  }
}

function handleBotNameChange(index, nextName) {
  if (gameState.setBotName(index, nextName)) {
    bots.syncNames(gameState.meta.botNames);
  }
}

function handleBotRoleChange(index, nextRole) {
  if (gameState.setBotRole(index, nextRole)) {
    const roleDef = BOT_ROLES[nextRole];
    const botName = gameState.meta.botNames[index] || `Bot #${index + 1}`;
    if (roleDef) {
      ui.showToast(`${botName}: Aufgabe → ${roleDef.icon} ${roleDef.label}`, '#14422f');
    }
  }
}

function handleAllBotRolesChange(nextRole) {
  if (gameState.setAllBotRoles(nextRole)) {
    const roleDef = BOT_ROLES[nextRole];
    if (roleDef) {
      ui.showToast(`Gesamte Crew (inkl. Thomas): ${roleDef.icon} ${roleDef.label}`, '#14422f');
    }
  }
}

function refreshDeviceProfile() {
  deviceProfile = readRuntimeDeviceProfile(gameState.meta.inputMode);
  if (deviceProfile.needsLandscape || deviceProfile.useTouchControls) {
    player.clearKeys();
    exitPointerLockSafe();
  }
  ui.syncDeviceProfile(deviceProfile);
  syncMobileFullscreenUI();
  syncCaptureMode();
  markStaticSceneDirty();
}

function handleInputModeChange(nextMode) {
  const saved = gameState.setInputMode(nextMode);
  refreshDeviceProfile();
  const labels = {
    auto: 'Automatisch (Geräte-Weiche)',
    desktop: 'Desktop (WASD & Maus)',
    touch: 'Touch-Steuerung',
  };
  ui.showToast(`Eingabe-Modus: ${labels[saved] || saved}`, '#14422f');
}

function triggerTurboAction() {
  const res = gameState.activateTurboSkill();
  if (res.ok) {
    const multFmt = Number.isInteger(res.multiplier)
      ? String(res.multiplier)
      : res.multiplier.toFixed(1).replace('.', ',');
    audio.playTurboBoost();
    ui.showToast(`⚡ TURBO AKTIV! ${res.duration} Sek. lang ${multFmt}× Kassier-Tempo!`, '#0369a1');
  } else if (res.reason === 'cooldown') {
    audio.playError();
    ui.showToast(`Turbo lädt noch (${res.remaining.toFixed(1).replace('.', ',')} s)`, '#787163');
  } else if (res.reason === 'locked') {
    audio.playError();
    ui.showToast('⚡ Turbo [Q] erst im Skilltree (Ast „Kraft & Turbo“) freischalten!', '#b8892e');
  }
}

const touchRaycaster = new THREE.Raycaster();
const touchNdc = new THREE.Vector2();
const touchTestCenter = new THREE.Vector3();
const touchTestVec = new THREE.Vector3();

const CARRIER_LABELS = {
  basket: 'Einkaufskorb',
  trolley: 'Einkaufswagen',
  forklift: 'Hubwagen',
};

function isNearParkedCarrier(maxDist = 2.8) {
  const parked = gameState.run?.parkedCarrier;
  if (!parked) return false;
  if (Math.abs(player.pos.y - parked.y) > 1.8) return false;
  return Math.hypot(player.pos.x - parked.x, player.pos.z - parked.z) <= maxDist;
}

function toggleCarrierPark() {
  if (gameState.phase !== 'playing') return;
  const parked = gameState.run?.parkedCarrier;
  if (parked) {
    if (!isNearParkedCarrier(2.8)) {
      const lbl = CARRIER_LABELS[parked.type] ?? 'Träger';
      ui.showToast(`Gehe näher an deinen abgestellten ${lbl} heran ([E]).`, '#b8892e');
      return;
    }
    const res = gameState.pickupParkedCarrier();
    if (res.ok) {
      const lbl = CARRIER_LABELS[res.type] ?? 'Träger';
      audio.playCashPickup(0.75);
      ui.showToast(
        res.cashRecovered > 0.01
          ? `🛒 ${lbl} aufgenommen (+${formatAmountNumber(res.cashRecovered)} HT)`
          : `🛒 ${lbl} aufgenommen`,
        '#14422f',
      );
    }
    return;
  }

  const activeCarrier = getActiveCarrierType(gameState.meta.permUpgrades);
  if (!activeCarrier) {
    ui.showToast('Noch kein Korb, Einkaufswagen oder Hubwagen zum Abstellen freigeschaltet.', '#b8892e');
    return;
  }
  if (player.surface === 'leftRamp' || player.surface === 'rightRamp') {
    ui.showToast('Auf der Rolltreppe kannst du nichts abstellen.', '#b8892e');
    return;
  }
  const offset = activeCarrier === 'forklift' ? 0.94 : activeCarrier === 'trolley' ? 0.88 : 0.72;
  const px = player.pos.x - Math.sin(player.yaw) * offset;
  const pz = player.pos.z - Math.cos(player.yaw) * offset;
  const res = gameState.parkCarrier({
    type: activeCarrier,
    x: px,
    y: player.pos.y,
    z: pz,
    yaw: player.yaw,
    floor: player.floor,
  });
  if (res.ok) {
    const lbl = CARRIER_LABELS[res.type] ?? 'Träger';
    audio.playButtonClick?.();
    ui.showToast(
      res.cashStored > 0.01
        ? `🅿️ ${lbl} abgestellt (${formatAmountNumber(res.cashStored)} HT bleiben drin) – [E] zum Aufnehmen`
        : `🅿️ ${lbl} abgestellt – [E] zum Aufnehmen`,
      '#14422f',
    );
  }
}

function performBufferDeposit(shop, layout) {
  if (!shop || !layout) return false;
  const res = gameState.depositCashToShopBuffer(shop.id);
  if (res.deposited <= 0.001) {
    if (res.bufferFull) {
      ui.showToast(`📦 Pufferkiste bei ${shop.shortName} ist voll!`, '#b8892e');
    } else if ((gameState.run.carriedCash ?? 0) <= 0.01) {
      ui.showToast('Kein Bargeld dabei – hol dir Nachschub am Transporter!', '#b8892e');
    }
    return false;
  }
  activeAction = 'spend';
  player.triggerBasketPour();
  audio.playCashSpend(shop.tier);
  const effectiveBillTier = getEffectiveBillTier(gameState.meta.permUpgrades);
  player.getHandWorldPosition(handWorldPos);
  const bufferBox = WORLD_CONFIG.shopAutomationObstacles?.[shop.id]?.bufferBox;
  if (bufferBox) {
    bufferOriginScratch.set(
      (bufferBox.minX + bufferBox.maxX) * 0.5,
      layout.y + 0.65,
      (bufferBox.minZ + bufferBox.maxZ) * 0.5,
    );
    world.cashParticles.spawn(handWorldPos, bufferOriginScratch, effectiveBillTier, 8);
  }
  scratchPopupPos.set(
    bufferBox ? (bufferBox.minX + bufferBox.maxX) * 0.5 : layout.bufferZoneX ?? layout.zoneX,
    layout.y + 1.25,
    bufferBox ? (bufferBox.minZ + bufferBox.maxZ) * 0.5 : layout.bufferZoneZ ?? layout.zoneZ,
  );
  ui.spawnFloatingText(
    scratchPopupPos,
    `+${formatAmountNumber(res.deposited)}`,
    '#f59e0b',
    false,
    true,
  );
  if (res.bufferFull) {
    ui.showToast(
      `📦 ${formatAmountNumber(res.deposited)} HT in ${shop.shortName}-Puffer gekippt (jetzt voll).`,
      '#14422f',
    );
  } else {
    ui.showToast(
      `📦 ${formatAmountNumber(res.deposited)} HT in ${shop.shortName}-Puffer gekippt!`,
      '#14422f',
    );
  }
  return true;
}

function triggerZoneTapAction(zone) {
  if (!zone) return false;
  if (zone.type === 'terminal') {
    touchAutoInteractZone = null;
    openUpgradesModal();
    return true;
  }
  if (zone.type === 'slotmachine') {
    touchAutoInteractZone = null;
    openSlotmachineModal();
    return true;
  }
  if (zone.type === 'secretDeal') {
    touchAutoInteractZone = null;
    openSecretDealModal();
    return true;
  }
  if (zone.type === 'pickup') {
    const maxCap = getEffectiveCarryCapacity(
      gameState.meta.permUpgrades,
      gameState.run.parkedCarrier?.type ?? null,
    );
    if (gameState.run.carriedCash >= maxCap - 0.01) {
      touchAutoInteractZone = null;
      ui.showToast('Hände voll – tippe einen Laden an, um auszugeben!', '#14422f');
      return true;
    }
    touchAutoInteractZone = touchAutoInteractZone === 'pickup' ? null : 'pickup';
    return true;
  }
  if (zone.type === 'shopBuffer' && zone.shop) {
    touchAutoInteractZone = null;
    performBufferDeposit(zone.shop, zone.layout);
    return true;
  }
  if (zone.type === 'shop' && zone.shop) {
    const shop = zone.shop;
    if (!isShopUnlocked(shop, gameState.run.runSpent)) {
      const missing = Math.max(0, shop.unlockThreshold - gameState.run.runSpent);
      ui.showToast(`🔒 ${shop.name}: noch ${formatAmountNumber(missing)} HT Run-Ausgaben nötig`, '#b8892e');
      return true;
    }
    const hasCash = gameState.run.carriedCash > 0.01 || (gameState.run.shopBuffers?.[shop.id] ?? 0) > 0.01;
    if (!hasCash) {
      touchAutoInteractZone = null;
      ui.showToast('Kein Bargeld dabei – tippe den Geldtransporter an!', '#b8892e');
      return true;
    }
    touchAutoInteractZone = touchAutoInteractZone === shop.id ? null : shop.id;
    return true;
  }
  return false;
}

function handleTouchPromptTap() {
  if (gameState.phase !== 'playing' || !activeZone) return;
  audio.unlock();
  triggerZoneTapAction(activeZone);
}

function handleTouchWorldTap(clientX, clientY) {
  if (gameState.phase !== 'playing' || isAnyPlayBlockingModalOpen() || deviceProfile.needsLandscape) {
    return;
  }
  audio.unlock();

  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  touchNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  touchNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  touchRaycaster.setFromCamera(touchNdc, camera);
  const ray = touchRaycaster.ray;

  // Prüfe alle interaktiven 3D-Objekte der Mall entlang des Tip-Strahls (leichtgewichtig, 0-GC)
  const candidates = [
    {
      type: 'terminal',
      id: 'terminal',
      x: WORLD_CONFIG.terminalZone.x,
      y: WORLD_CONFIG.terminalZone.y + 1.15,
      z: WORLD_CONFIG.terminalZone.z,
      radius: 1.75,
      interactDist: 4.5,
      label: 'Terminal',
    },
    {
      type: 'pickup',
      id: 'pickup',
      x: WORLD_CONFIG.pickupZone.x,
      y: WORLD_CONFIG.pickupZone.y + 1.25,
      z: WORLD_CONFIG.pickupZone.z,
      radius: 3.1,
      interactDist: 5.5,
      label: 'Geldtransporter',
    },
    {
      type: 'slotmachine',
      id: 'slotmachine',
      x: WORLD_CONFIG.slotZone.x,
      y: WORLD_CONFIG.slotZone.y + 1.15,
      z: WORLD_CONFIG.slotZone.z,
      radius: 1.45,
      interactDist: 4.2,
      label: 'Automat',
    },
  ];
  if (WORLD_CONFIG.secretDealZone) {
    candidates.push({
      type: 'secretDeal',
      id: 'secretDeal',
      x: WORLD_CONFIG.secretDealZone.x,
      y: WORLD_CONFIG.secretDealZone.y + 1.05,
      z: WORLD_CONFIG.secretDealZone.z,
      radius: 1.45,
      interactDist: 4.2,
      label: 'Vertragspult',
    });
  }
  const gcPos = world.getGoldCasePosition();
  if (gcPos) {
    candidates.push({
      type: 'goldCase',
      id: 'goldCase',
      x: gcPos.x,
      y: gcPos.y + 0.35,
      z: gcPos.z,
      radius: 1.25,
      interactDist: 6.0,
      label: 'Goldkoffer',
    });
  }
  for (const shop of SHOPS) {
    const layout = SHOP_LAYOUTS[shop.id];
    if (!layout) continue;
    candidates.push({
      type: 'shop',
      id: shop.id,
      shop,
      x: layout.counterTarget.x,
      y: layout.counterTarget.y + 0.6,
      z: layout.counterTarget.z,
      radius: 2.55,
      interactDist: 5.2,
      label: shop.shortName,
    });
  }

  let bestHit = null;
  let bestRayT = Infinity;

  for (const c of candidates) {
    touchTestCenter.set(c.x, c.y, c.z);
    touchTestVec.subVectors(touchTestCenter, ray.origin);
    const t = touchTestVec.dot(ray.direction);
    if (t < 0.2 || t > 18) continue;
    const distSq = ray.distanceSqToPoint(touchTestCenter);
    if (distSq <= c.radius * c.radius && t < bestRayT) {
      bestRayT = t;
      bestHit = c;
    }
  }

  if (bestHit) {
    const playerDist = Math.hypot(
      player.pos.x - bestHit.x,
      player.pos.z - bestHit.z,
    );
    const sameFloor = Math.abs(player.pos.y - (bestHit.y - 1.0)) < 2.6;

    if (bestHit.type === 'goldCase') {
      if (playerDist <= bestHit.interactDist && sameFloor && world.isGoldCaseActive()) {
        world.clearGoldCase();
        const dropRes = gameState.triggerGoldCaseDrop();
        audio.playGoldCasePickup();
        ui.showToast(
          `💼 GOLDKOFFER EINGESAMMELT! ${dropRes.duration} Sek. lang ${dropRes.multiplier}× Ausgabetempo!`,
          '#b8892e',
        );
        nextGoldCaseSpawnIn = scheduleNextGoldCaseSpawn(false);
      } else {
        ui.showToast('💼 Geh näher zum Goldkoffer!', '#b8892e');
      }
      return;
    }

    if (bestHit.type === 'terminal') {
      if (activeZone?.type === 'terminal' || (playerDist <= bestHit.interactDist && sameFloor) || hasMobileBanking()) {
        openUpgradesModal();
      } else {
        terminalGuideTimer = 6.0;
        ui.showToast('🖥️ Geh näher ans gelbe Terminal beim Eingang!', '#b8892e');
      }
      return;
    }

    if (bestHit.type === 'slotmachine' || bestHit.type === 'secretDeal') {
      if (activeZone?.type === bestHit.type || (playerDist <= bestHit.interactDist && sameFloor)) {
        triggerZoneTapAction(bestHit);
      } else {
        ui.showToast(`Geh näher zum ${bestHit.label}!`, '#b8892e');
      }
      return;
    }

    if (bestHit.type === 'pickup') {
      if (activeZone?.type === 'pickup') {
        triggerZoneTapAction(activeZone);
      } else {
        ui.showToast('💵 Lauf näher an den Geldtransporter!', '#b8892e');
      }
      return;
    }

    if (bestHit.type === 'shop') {
      if (activeZone?.type === 'shop' && activeZone.id === bestHit.id) {
        triggerZoneTapAction(activeZone);
      } else if (!isShopUnlocked(bestHit.shop, gameState.run.runSpent)) {
        const missing = Math.max(0, bestHit.shop.unlockThreshold - gameState.run.runSpent);
        ui.showToast(
          `🔒 ${bestHit.shop.name}: noch ${formatAmountNumber(missing)} HT Run-Ausgaben nötig`,
          '#b8892e',
        );
      } else {
        ui.showToast(`🛍️ Geh näher zu ${bestHit.shop.name}!`, bestHit.shop.color);
      }
      return;
    }
  }

  // Fallback: Wer direkt in einer aktiven Zone steht und auf den Bildschirm tippt, löst diese Zone direkt aus!
  if (activeZone) {
    triggerZoneTapAction(activeZone);
  }
}

function toggleMute() {
  const muted = gameState.toggleMute();
  audio.setMuted(muted);
  ui.syncPhase();
  ui.showToast(muted ? 'Sound stummgeschaltet' : 'Sound aktiviert', '#14422f');
}

function handleVolumeChange(vol) {
  const savedVol = gameState.setVolume(vol);
  audio.setVolume(savedVol);
  audio.setMuted(gameState.meta.muted);
}

function handleSensitivityChange(sens) {
  const savedSens = gameState.setMouseSensitivity(sens);
  player.setMouseSensitivity(savedSens);
}

function handleThemeChange(nextTheme) {
  gameState.setTheme(nextTheme);
  ui.applyTheme(gameState.meta.theme);
  markStaticSceneDirty();
}

function handleFpsLimitChange(nextLimit) {
  const saved = gameState.setFpsLimit(nextLimit);
  const label = saved === 0 ? 'Unbegrenzt (Display-Hz)' : `${saved} FPS`;
  ui.showToast(`Bildrate auf ${label} eingestellt`, '#14422f');
}

function handleGraphicsQualityChange(nextQuality) {
  const quality = gameState.setGraphicsQuality(nextQuality);
  applyGraphicsQuality();
  ui.syncPhase();
  const labels = {
    low: 'Grafik: Leistung (Ohne Schatten)',
    high: 'Grafik: Hoch (Empfohlen · Kühl)',
    ultra: 'Grafik: Ultra (GTAO & Bloom)',
  };
  ui.showToast(labels[quality] ?? labels.high, '#14422f');
}

function toggleGraphics() {
  const high = gameState.toggleHighQuality();
  applyGraphicsQuality();
  ui.syncPhase();
  ui.showToast(
    high ? 'Grafik: Hoch (Empfohlen · Kühl)' : 'Grafik: Leistung (Ohne Schatten)',
    '#14422f',
  );
}

function triggerEarlyPrestige() {
  flushSpendPopup(true);
  gameState.finishRunToPrestige('police');
  audio.playPoliceSiren();
  player.clearKeys();
  ui.syncPhase();
  maybeStartSkilltreeTour();
  syncCaptureMode();
}

function continueEndless() {
  gameState.continueEndlessAfterVictory();
  npcs.resetPolice();
  player.setHandVisible(true);
  ui.syncPhase();
  ui.showToast('Endlos-Modus aktiv – kein Polizei-Limit, brich deinen Rekord!', '#b8892e');
  if (!maybeTriggerFirstTimeEvent('endlessMode')) {
    requestPointerLockSafe();
  }
}

function goToVictoryPrestige() {
  gameState.finishRunToPrestige('victory');
  ui.syncPhase();
  maybeStartSkilltreeTour();
  syncCaptureMode();
  markStaticSceneDirty();
}

function openTitlePrestige() {
  gameState.setSkilltreeContext('title');
  gameState.setPhase('prestige');
  ui.syncPhase();
  maybeStartSkilltreeTour();
  syncCaptureMode();
  markStaticSceneDirty();
}

function syncWorldAfterSlotChange() {
  bots.syncCount(0, gameState.meta.botNames);
  world.resetShopVisuals();
  world.syncPermUpgrades(gameState.meta.permUpgrades);
  world.clearGoldCase();
  world.setFlashSaleShop(null);
  world.syncCollectedRelics(gameState.meta.foundRelics);
  syncWorldBillStyle();
  world.setTruckCrashProgress(1);
  world.updateTruckCashVisual(1);
  automation.reset();
  npcs.resetPolice();
  camera.fov = 72;
  camera.updateProjectionMatrix();
  ui.clearFloatingTexts();
  player.resetToSpawn();
  spendHistory.length = 0;
  spendHistoryHead = 0;
  recentShopEvent = null;
  terminalGuideTimer = 0;
  ui.syncPhase();
  markStaticSceneDirty();
}

function handleSelectSlot(slotIndex) {
  gameState.selectSlot(slotIndex);
  syncWorldAfterSlotChange();
  ui.showToast(`Speicher-Slot ${gameState.activeSlot + 1} ausgewählt`, '#14422f');
}

function handleWipeSlot(slotIndex) {
  const idx = Number.isInteger(slotIndex) ? slotIndex : gameState.activeSlot;
  const wipedActive = idx === gameState.activeSlot;
  gameState.wipeSlot(idx);
  if (wipedActive) {
    syncWorldAfterSlotChange();
  } else {
    ui.syncPhase();
  }
  ui.showToast(`Slot ${idx + 1} vollständig zurückgesetzt (Settings bleiben erhalten)`, '#b91c1c');
}

function resetSave() {
  handleWipeSlot(gameState.activeSlot);
}

function quitDesktopApp() {
  if (window.desktopApp?.quit) {
    window.desktopApp.quit();
  }
}

const ui = createUIController({
  gameState,
  onStartRun: () => startRun({ forceIntro: false }),
  onReplayIntro: () => startRun({ forceIntro: true }),
  onSkipCutscene: skipCutscene,
  onResume: resumePlaying,
  onReturnToMainMenu: returnToMainMenu,
  onCloseUpgrades: closeUpgradesModal,
  onBuyPermUpgrade: (id) => buyPermUpgrade(id),
  onBuyMaxPermUpgrade: buyMaxPermUpgrade,
  onBuyShopAutoStage: buyShopAutoStage,
  onRespecKronkorken: handleRespecKronkorken,
  onBotNameChange: handleBotNameChange,
  onBotRoleChange: handleBotRoleChange,
  onAllBotRolesChange: handleAllBotRolesChange,
  onToggleMute: toggleMute,
  onVolumeChange: handleVolumeChange,
  onSensitivityChange: handleSensitivityChange,
  onThemeChange: handleThemeChange,
  onFpsLimitChange: handleFpsLimitChange,
  onInputModeChange: handleInputModeChange,
  onGraphicsQualityChange: handleGraphicsQualityChange,
  onToggleGraphics: toggleGraphics,
  onTouchMove: (mx, mz) => player.setVirtualMove(mx, mz),
  onTouchLook: (dx, dy) => {
    if (gameState.phase === 'playing' && !ui.getOpenSubModal() && !deviceProfile.needsLandscape) {
      player.onMouseMove(dx, dy);
    }
  },
  onTouchWorldTap: handleTouchWorldTap,
  onTouchPromptTap: handleTouchPromptTap,
  onTouchTurbo: triggerTurboAction,
  onTouchSkilltree: openUpgradesModal,
  onTouchPause: openPauseMenu,
  onTouchFullscreen: handleTouchFullscreen,
  onEarlyPrestige: triggerEarlyPrestige,
  onContinueEndless: continueEndless,
  onVictoryPrestige: goToVictoryPrestige,
  onOpenTitlePrestige: openTitlePrestige,
  onResetSave: resetSave,
  onSelectSlot: handleSelectSlot,
  onWipeSlot: handleWipeSlot,
  onSpinSlotmachine: handleSpinSlotmachine,
  onCloseSlotmachine: closeSlotmachineModal,
  onSignSecretDeal: handleSignSecretDeal,
  onCloseSecretDeal: closeSecretDealModal,
  onCloseCollection: handleCloseCollection,
  onCloseEventModal: handleCloseEventModal,
  onCloseRelicDoc: handleCloseRelicDoc,
  onCloseFirstRunIntro: handleCloseFirstRunIntro,
  onCloseSkilltreeTour: handleCloseSkilltreeTour,
  onModalStateChange: syncCaptureMode,
  onQuitApp: quitDesktopApp,
});

applyGraphicsQuality();
world.syncCollectedRelics(gameState.meta.foundRelics);
syncWorldBillStyle();
ui.syncPhase();
refreshDeviceProfile();
syncMobileFullscreenUI();

// =========================================================================
// LOADING SCREEN SEQUENZ
// =========================================================================
{
  const tips = [
    'Tipp: Nutze rechts die Hoch-Rolltreppe für einen Tempo-Boost ins Luxus-Obergeschoss!',
    'Tipp: Wenn ein Laden beim VIP-Flash-Sale aufleuchtet, sprinte dorthin für 4× Ausgabetempo und Extra-Cashback!',
    'Tipp: Bot #1 ist Thomas – verbinde seine Crew im Skilltree per Synergie-Brücke für starke Spezi-Hype-Buffs!',
    'Tipp: Über EG-Fließbänder und den 1.-OG-Aufzug lädst du blitzschnell ab – danach übernimmt die Vollautomatik direkt ab Van!',
    'Gerücht aus der Mall: Manche Ecken und Wände im Kaufhaus verbergen mehr, als man auf den ersten Blick sieht…',
    'Tipp: Im Trophäen-Buch ([C]) findest du deinen Fortschritt, alle gesammelten Akten und Meilensteine.',
  ];
  const initialIdx = Math.floor(Math.random() * tips.length);
  ui.setTitleTips(tips, initialIdx);
  ui.setLoadingProgress(28, '50 Milliarden Huebenthaler werden verladen…', tips[initialIdx]);
  window.setTimeout(() => {
    ui.setLoadingProgress(68, 'Rolltreppen & Spezi-Automaten werden hochgefahren…');
    prewarmShaders();
  }, 320);
  window.setTimeout(() => {
    ui.setLoadingProgress(100, 'Kaufhaus eröffnet!');
    ui.hideLoadingScreen();
    if (gameState.tamperDetected) {
      ui.showToast('Spielstand-Integrität verletzt – Stand wurde sicher zurückgesetzt.', '#b91c1c');
    } else if (gameState.migrationSummary?.migrated) {
      const m = gameState.migrationSummary;
      const parts = [];
      if (m.remainingCashback > 0) parts.push(`+${formatAmountNumber(m.remainingCashback)} Cashback`);
      if (m.remainingKronkorken > 0) parts.push(`+${formatInteger(m.remainingKronkorken)} KK`);
      const suffix = parts.length > 0 ? ` (${parts.join(' & ')} Restguthaben erstattet)` : '';
      ui.showToast(`Spielstand in den Skilltree übertragen${suffix}`, '#14422f');
    }
  }, 900);
}

// =========================================================================
// INPUT, AUTOMATISCHES MAUS-CAPTURING & AUTO-PAUSE BEI TAB-/FENSTERWECHSEL
// =========================================================================
window.addEventListener('pointerdown', (e) => {
  if (deviceProfile.useTouchControls || e.pointerType === 'touch') return;
  pointerLockErrorCount = 0;
  if (
    gameState.phase === 'playing' &&
    !isAnyPlayBlockingModalOpen() &&
    document.pointerLockElement !== canvas
  ) {
    audio.unlock();
    requestPointerLockSafe({ allowDeferredRetry: false });
  }
});

// Beim ersten Klick in Nicht-Pause-Menüs (z. B. Hauptmenü) Button-Aktion durchlassen & sofort PointerLock einrasten
window.addEventListener('click', (e) => {
  if (!e.isTrusted || deviceProfile.useTouchControls || deviceProfile.needsLandscape) return;
  pointerLockErrorCount = 0;
  if (document.pointerLockElement === canvas) return;
  if (
    ui.isSkilltreeTourOpen() ||
    ui.isFirstRunIntroOpen() ||
    e.target?.closest?.('#skilltree-tour-card, #overlay-first-run-intro')
  ) {
    return;
  }
  if (
    !shouldAllowPointerLock({
      phase: gameState.phase,
      openSubModal: ui.getOpenSubModal(),
      useTouchControls: deviceProfile.useTouchControls,
      needsLandscape: deviceProfile.needsLandscape,
    })
  ) {
    return;
  }
  audio.unlock();
  virtualCursor.setPosition(e.clientX, e.clientY);
  requestPointerLockSafe({ allowDeferredRetry: false });
});

document.addEventListener('pointerlockchange', () => {
  const isLocked = document.pointerLockElement === canvas;
  if (isLocked) {
    wasPointerLocked = true;
    pointerLockErrorCount = 0;
    lastFallbackMouse = null;
    clearRelockTimers();
    syncCaptureMode();
    return;
  }
  const nowMs = performance.now();
  lastPointerUnlockAt = nowMs;
  const wasProgrammatic = suppressPauseOnUnlock;
  if (!wasProgrammatic && gameState.phase === 'playing') {
    lastEscapeUnlockAt = nowMs;
  }
  player.clearKeys();
  const unlockAction = resolvePointerUnlockAction({
    phase: gameState.phase,
    openSubModal: ui.getOpenSubModal(),
    skilltreeContext: gameState.skilltreeContext,
    wasPointerLocked,
    wasProgrammatic,
    hasFocus: typeof document.hasFocus === 'function' ? document.hasFocus() : true,
    isHidden: Boolean(document.hidden),
    nowMs,
    ignoreUnlockPauseUntil,
  });
  wasPointerLocked = false;
  suppressPauseOnUnlock = false;

  switch (unlockAction.type) {
    case 'openPause':
      lastPauseOpenedAt = nowMs;
      gameState.save();
      gameState.setPhase('paused');
      ui.syncPhase();
      break;
    case 'closeSubModal':
      lastUnlockCloseAt = nowMs;
      ignoreUnlockPauseUntil = nowMs + RESUME_UNLOCK_GRACE_MS;
      ui.closeSubModal(unlockAction.modal);
      break;
    case 'closeUpgrades':
      lastUnlockCloseAt = nowMs;
      closeUpgradesModal({ fromKeyboard: true });
      break;
    case 'closeSlotmachine':
      lastUnlockCloseAt = nowMs;
      closeSlotmachineModal({ fromKeyboard: true });
      break;
    case 'closeSecretDeal':
      lastUnlockCloseAt = nowMs;
      closeSecretDealModal({ fromKeyboard: true });
      break;
    case 'returnToMainMenu':
      lastUnlockCloseAt = nowMs;
      returnToMainMenu();
      break;
    default:
      break;
  }
  syncCaptureMode();
});

document.addEventListener('pointerlockerror', () => {
  syncCaptureMode();
  pointerLockErrorCount += 1;
  // Backoff + Cap (max. 2 automatische Retries), verhindert Endlosschleifen bei Wayland / Cooldown / fehlender User-Gesture
  if (pointerLockErrorCount > 2) {
    clearRelockTimers();
    return;
  }
  if (
    shouldAllowPointerLock({
      phase: gameState.phase,
      openSubModal: ui.getOpenSubModal(),
      useTouchControls: deviceProfile.useTouchControls,
      needsLandscape: deviceProfile.needsLandscape,
    })
  ) {
    clearRelockTimers();
    const backoffMs = pointerLockErrorCount === 1 ? 380 : 1450;
    relockTimerId = window.setTimeout(() => {
      relockTimerId = null;
      requestPointerLockSafe({ allowDeferredRetry: false });
    }, backoffMs);
  }
});

document.addEventListener('mouseleave', () => {
  lastFallbackMouse = null;
});

window.addEventListener('focus', () => {
  isWindowFocused = true;
  framePacer.reset(0);
  markStaticSceneDirty();
  lastFallbackMouse = null;
  pointerLockErrorCount = 0;
  if (
    shouldAllowPointerLock({
      phase: gameState.phase,
      openSubModal: ui.getOpenSubModal(),
      useTouchControls: deviceProfile.useTouchControls,
      needsLandscape: deviceProfile.needsLandscape,
    }) &&
    document.pointerLockElement !== canvas
  ) {
    requestPointerLockSafe();
  }
});

document.addEventListener('mousemove', (e) => {
  if (virtualCursor.isActive()) return;
  if (gameState.phase !== 'playing') return;
  if (deviceProfile.useTouchControls || deviceProfile.needsLandscape) return;
  if (isAnyPlayBlockingModalOpen()) {
    return;
  }

  if (document.pointerLockElement === canvas) {
    lastFallbackMouse = null;
    player.onMouseMove(e.movementX, e.movementY);
    return;
  }

  // In der Desktop-App sofort bei Mausbewegung erneut echtes PointerLock einrasten (kein Anstoßen am Fensterrand!)
  const nowMs = performance.now();
  if (window.desktopApp?.lockPointer && nowMs - lastMouseRelockAttemptAt > 320) {
    lastMouseRelockAttemptAt = nowMs;
    requestPointerLockSafe({ allowDeferredRetry: false });
  }

  // Nahtloser Free-Look-Fallback während des kurzen Cooldowns (nutzt am Fensterrand zusätzlich movementX)
  if (lastFallbackMouse !== null) {
    let rawDx = e.clientX - lastFallbackMouse.x;
    let rawDy = e.clientY - lastFallbackMouse.y;
    if (rawDx === 0 && typeof e.movementX === 'number' && e.movementX !== 0) {
      rawDx = e.movementX;
    }
    if (rawDy === 0 && typeof e.movementY === 'number' && e.movementY !== 0) {
      rawDy = e.movementY;
    }
    const dx = Math.max(-120, Math.min(120, rawDx));
    const dy = Math.max(-120, Math.min(120, rawDy));
    if (dx !== 0 || dy !== 0) {
      player.onMouseMove(dx, dy);
    }
  }
  lastFallbackMouse = { x: e.clientX, y: e.clientY };
});

// Auto-Pause bei Tab-Wechsel oder Fensterverlust + zuverlässiges Speichern beim Verlassen!
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    gameState.save();
    if (gameState.phase === 'playing') {
      pauseFromFocusLoss();
    }
  }
});

window.addEventListener('beforeunload', () => {
  if (gameState.hasUnsettledWonRun?.()) {
    gameState.settleWonRun();
  } else {
    gameState.save();
  }
});

window.addEventListener('pagehide', () => {
  if (gameState.hasUnsettledWonRun?.()) {
    gameState.settleWonRun();
  } else {
    gameState.save();
  }
});

window.addEventListener('blur', () => {
  isWindowFocused = false;
  player.clearKeys();
  if (gameState.phase === 'playing') {
    pauseFromFocusLoss();
  }
});

window.addEventListener('keydown', (e) => {
  const action = resolveMenuKeyAction({
    code: e.code,
    repeat: e.repeat,
    phase: gameState.phase,
    skilltreeContext: gameState.skilltreeContext,
    activeZoneType: activeZone?.type ?? null,
    isPointerLocked: document.pointerLockElement === canvas,
    openSubModal: ui.getOpenSubModal(),
    isTextInputFocused: isTextEditingElement(document.activeElement),
    nowMs: performance.now(),
    lastPauseOpenedAt,
    lastUnlockCloseAt,
  });

  if (action.preventDefault) {
    e.preventDefault();
  }

  switch (action.type) {
    case 'closeSubModal':
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
      ui.closeSubModal(action.modal);
      return;
    case 'advanceSubModal':
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
      ui.advanceSubModal(action.modal);
      return;
    case 'skipCutscene':
      skipCutscene();
      return;
    case 'skipBusted':
      finishBustedSequence();
      return;
    case 'openUpgrades':
      openUpgradesModal();
      return;
    case 'closeUpgrades':
      closeUpgradesModal({ fromKeyboard: action.fromKeyboard });
      return;
    case 'openSlotmachine':
      openSlotmachineModal();
      return;
    case 'closeSlotmachine':
      closeSlotmachineModal({ fromKeyboard: action.fromKeyboard });
      return;
    case 'openSecretDeal':
      openSecretDealModal();
      return;
    case 'closeSecretDeal':
      closeSecretDealModal({ fromKeyboard: action.fromKeyboard });
      return;
    case 'openCollection':
      openCollectionModal();
      return;
    case 'openPause':
      openPauseMenu();
      return;
    case 'resumePlaying':
      resumePlaying({ fromKeyboard: action.fromKeyboard });
      return;
    case 'returnToMainMenu':
      returnToMainMenu();
      return;
    case 'toggleCarrierPark':
      toggleCarrierPark();
      return;
    case 'activateTurbo':
      triggerTurboAction();
      return;
    case 'toggleMute':
      toggleMute();
      return;
    case 'gameKey':
      pointerLockErrorCount = 0;
      if (document.pointerLockElement !== canvas) {
        audio.unlock();
        requestPointerLockSafe({ allowDeferredRetry: false });
      }
      player.setKey(e.code, true);
      return;
    default:
      return;
  }
});

window.addEventListener('keyup', (e) => {
  player.setKey(e.code, false);
});

window.addEventListener('resize', handleViewportResize);
window.visualViewport?.addEventListener('resize', handleViewportResize);
document.addEventListener('fullscreenchange', () => {
  handleViewportResize();
  syncMobileFullscreenUI();
});
document.addEventListener('webkitfullscreenchange', () => {
  handleViewportResize();
  syncMobileFullscreenUI();
});

window.addEventListener('orientationchange', () => {
  window.setTimeout(handleViewportResize, 80);
});

function renderFrame({ forceShadow = false, dynamicShadow = false } = {}) {
  const quality =
    gameState.meta.graphicsQuality ?? (gameState.meta.highQuality ? 'high' : 'low');
  if (quality !== 'low' && renderer.shadowMap.enabled) {
    if (dynamicShadow) {
      shadowFrameCounter += 1;
    }
    if (forceShadow || (dynamicShadow && shadowFrameCounter % 4 === 0)) {
      renderer.shadowMap.needsUpdate = true;
    }
  }
  if (quality === 'ultra' && composer) {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }
}

function smoothstep(t) {
  const c = THREE.MathUtils.clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

// =========================================================================
// EVENT-RICHTUNGS-PFEIL BERECHNUNG (ZERO-ALLOCATION)
// =========================================================================
const scratchArrowTarget = new THREE.Vector3();
const scratchArrowInfo = { label: '', dist: 0, angleDeg: 0 };

function computeEventArrowInfo() {
  let targetPos = null;
  let label = '';

  const gcPos = world.getGoldCasePosition();
  const flashShopId = gameState.run.flashSaleTimer > 0 ? gameState.run.flashSaleShopId : null;
  if (gcPos) {
    targetPos = gcPos;
    label = '💼 Goldkoffer (5×)';
  } else if (flashShopId && SHOP_LAYOUTS[flashShopId]) {
    const saleLayout = SHOP_LAYOUTS[flashShopId];
    const saleShop = getShopById(flashShopId);
    scratchArrowTarget.set(saleLayout.zoneX, saleLayout.y, saleLayout.zoneZ);
    targetPos = scratchArrowTarget;
    label = `⚡ FLASH-SALE: ${saleShop?.shortName ?? flashShopId} (4×)`;
  } else if (terminalGuideTimer > 0 && activeZone?.type !== 'terminal') {
    const tz = WORLD_CONFIG.terminalZone;
    scratchArrowTarget.set(tz.x, tz.y, tz.z);
    targetPos = scratchArrowTarget;
    label = '🖥️ Terminal';
  } else if (recentShopEvent && SHOP_LAYOUTS[recentShopEvent.shop.id]) {
    const layout = SHOP_LAYOUTS[recentShopEvent.shop.id];
    scratchArrowTarget.set(layout.zoneX, layout.y, layout.zoneZ);
    targetPos = scratchArrowTarget;
    label = `🛍️ ${recentShopEvent.shop.shortName} (${recentShopEvent.shop.floorLabel})`;
  }

  if (!targetPos) return null;

  const dx = targetPos.x - player.pos.x;
  const dz = targetPos.z - player.pos.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 2.6) return null;

  const yaw = player.yaw;
  const forwardX = -Math.sin(yaw);
  const forwardZ = -Math.cos(yaw);
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);

  const fDot = dx * forwardX + dz * forwardZ;
  const rDot = dx * rightX + dz * rightZ;
  scratchArrowInfo.label = label;
  scratchArrowInfo.dist = dist;
  scratchArrowInfo.angleDeg = Math.atan2(rDot, fDot) * (180 / Math.PI);
  return scratchArrowInfo;
}

// Wiederverwendbare Hot-Loop-Callbacks (0 Per-Frame-Closure-Allokationen!)
function handleBotSpendCallback(shopId, amount, originVec, emitParticles, popupAmount) {
  const res = gameState.spendBotCashAtShop(shopId, amount);
  recordSpend(res.spent);
  if (emitParticles && SHOP_LAYOUTS[shopId]) {
    npcs.triggerShopCheer(shopId);
    world.cashParticles.spawn(
      originVec,
      SHOP_LAYOUTS[shopId].counterTarget,
      getEffectiveBillTier(gameState.meta.permUpgrades),
      1,
    );
    if (popupAmount > 0) {
      scratchPopupPos.set(originVec.x, originVec.y + 1.0, originVec.z);
      ui.spawnFloatingText(scratchPopupPos, `+${formatAmountNumber(popupAmount)}`, null, false, true);
    }
  }
  handleShopUnlocks(res.newlyUnlocked);
  if (res.triggeredVictory) {
    handleVictoryTriggered();
  }
}

function handleBotBufferSpendCallback(shopId, maxAmount, originVec, emitParticles, popupAmount) {
  const res = gameState.spendBotBufferAtShop(shopId, maxAmount);
  if (res.spent <= 0) return 0;
  recordSpend(res.spent);
  if (emitParticles && SHOP_LAYOUTS[shopId]) {
    npcs.triggerShopCheer(shopId);
    world.cashParticles.spawn(
      originVec,
      SHOP_LAYOUTS[shopId].counterTarget,
      getEffectiveBillTier(gameState.meta.permUpgrades),
      1,
    );
    if (popupAmount > 0) {
      scratchPopupPos.set(originVec.x, originVec.y + 1.0, originVec.z);
      ui.spawnFloatingText(scratchPopupPos, `+${formatAmountNumber(popupAmount)}`, null, false, true);
    }
  }
  handleShopUnlocks(res.newlyUnlocked);
  if (res.triggeredVictory) {
    handleVictoryTriggered();
  }
  return res.spent;
}

function handleBotFunnelFeedCallback(originVec) {
  world.cashParticles.spawn(
    originVec,
    automation.getBeltTargetPos(),
    getEffectiveBillTier(gameState.meta.permUpgrades),
    1,
  );
  automation.notifyManualFeed();
}

function handleBotBubbleCallback(worldPos, text, color) {
  ui.spawnFloatingText(worldPos, text, color, true);
}

function handleThomasBreakCallback() {
  if ((gameState.meta.permUpgrades.synSpeziHype ?? 0) < 1) return;
  const res = gameState.triggerSpeziHype();
  if (res.ok) {
    audio.playSpeziFizz();
    ui.showToast('🥤 SPEZI-HYPE! Thomas teilt Spezi – 8 s lang +50 % Kasse & +35 % Tempo!', '#b8892e');
    maybeTriggerFirstTimeEvent('speziHype');
  }
}

function handleAutoDeliverFX(fromPos, toPos, shop) {
  world.cashParticles.spawn(fromPos, toPos, getEffectiveBillTier(gameState.meta.permUpgrades), 3);
  if (shop) npcs.triggerShopCheer(shop.id);
}

function handleNpcBubbleCallback(worldPos, text, color, isSpeech) {
  ui.spawnFloatingText(worldPos, text, color, isSpeech);
}

// =========================================================================
// MAIN GAME LOOP & ECHTE CRASH-INTRO-CUTSCENE
// =========================================================================
const handWorldPos = new THREE.Vector3();
const bufferOriginScratch = new THREE.Vector3();
const camPosA = new THREE.Vector3();
const camPosB = new THREE.Vector3();
const camLookA = new THREE.Vector3();
const camLookB = new THREE.Vector3();
const camLookCur = new THREE.Vector3();

function updateIntroCutscene(dt) {
  cutsceneTimer += dt;
  const t = cutsceneTimer;

  // Phase 1 (0..2.35s): Transporter rast über die Straße & zerschlägt EXAKT beim Front-Aufprall (TRUCK_CRASH_IMPACT_T = 0.50) die Glasfront!
  const crashT = THREE.MathUtils.clamp(t / 2.35, 0, 1);
  const truckPose = world.setTruckCrashProgress(crashT);

  if (!crashCueTriggered && crashT >= TRUCK_CRASH_IMPACT_T) {
    crashCueTriggered = true;
    crashShakeTimer = 0.45;
    audio.playGlassCrash();
    world.spawnGlassBurst(new THREE.Vector3(-5.6, 2.0, 11.0));
    world.cashParticles.spawn(
      new THREE.Vector3(-5.4, 2.0, 9.2),
      new THREE.Vector3(-1.4, 2.4, 1.4),
      getEffectiveBillTier(gameState.meta.permUpgrades),
      32,
    );
    ui.setCutsceneCaption('KRACH!! Die Glasfront zerspringt – 50 Milliarden Huebenthaler liegen frei!');
  }

  if (t < 2.45) {
    // Action-Kamerafahrt schräg von außen auf den heranrasenden Van & exakt die intakte Glasfront bei z = 11,2
    const p = smoothstep(t / 2.45);
    camPosA.set(6.4, 2.4, 22.0);
    camPosB.set(3.2, 2.3, 12.6);
    camera.position.lerpVectors(camPosA, camPosB, p);
    const lookZ = Math.max(6.2, truckPose.z - 2.4);
    camera.lookAt(truckPose.x, 1.85, lookZ);
  } else if (t < 3.85) {
    // Fließender Schwenk durch die zersprungene Fassade am offenen Geld-Laderaum vorbei in die Mall!
    ui.setCutsceneCaption('Schnapp dir das Geld und gib alles aus, bevor die Polizei eintrifft!');
    const p = smoothstep((t - 2.45) / 1.4);
    camPosA.set(2.8, 2.2, 12.6);
    camPosB.set(0.9, 2.8, 3.0);
    camera.position.lerpVectors(camPosA, camPosB, p);
    camLookA.set(-5.8, 1.85, 6.2);
    camLookB.set(0, 2.6, -24);
    camLookCur.lerpVectors(camLookA, camLookB, p);
    camera.lookAt(camLookCur);
  } else {
    ui.setCutsceneCaption('LOS GEHT’S – ab in die 50-Milliarden-Mall!');
    const p = smoothstep((t - 3.85) / (INTRO_DURATION - 3.85));
    camPosA.set(0.9, 2.8, 3.0);
    camPosB.set(WORLD_CONFIG.spawn.x, 1.68, WORLD_CONFIG.spawn.z);
    camera.position.lerpVectors(camPosA, camPosB, p);
    camLookA.set(0, 2.6, -24);
    camLookB.set(-1.4, 1.4, -12);
    camLookCur.lerpVectors(camLookA, camLookB, p);
    camera.lookAt(camLookCur);
  }

  // Dynamischer Aufprall-Camera-Shake für 0,45 s direkt beim Glasdurchbruch!
  if (crashShakeTimer > 0) {
    crashShakeTimer = Math.max(0, crashShakeTimer - dt);
    const amp = (crashShakeTimer / 0.45) * 0.24;
    camera.position.x += (Math.random() - 0.5) * amp;
    camera.position.y += (Math.random() - 0.5) * amp;
  }

  // Im Intro KEINE Polizei draußen
  world.update(dt, 150, null, { upgradeAffordable: false });
  npcs.update(dt, { playerPos: null, timeRemaining: 150, onBubble: null });

  if (cutsceneTimer >= INTRO_DURATION) {
    finishIntroCutscene();
  }
}

function updateBustedSequence(dt) {
  bustedTimer += dt;
  const lookT = smoothstep(bustedTimer / 0.72);
  bustedLookCur.lerpVectors(bustedLookFrom, bustedLookTarget, lookT);
  camera.lookAt(bustedLookCur);

  const zoomT = smoothstep(bustedTimer / 0.95);
  camera.fov = THREE.MathUtils.lerp(72, 64, zoomT);
  camera.updateProjectionMatrix();

  npcs.updatePoliceBust(dt, bustedTimer, player.pos);
  world.update(dt, 0, null, { upgradeAffordable: false, bustedMode: true });
  ui.updateFloatingTexts(dt, camera);

  if (bustedTimer >= BUSTED_DURATION) {
    finishBustedSequence();
  }
}

const framePacer = createFramePacer();

function tick(now = performance.now()) {
  requestAnimationFrame(tick);

  // Tab/Fenster im Hintergrund -> 0 % GPU- & CPU-Last!
  if (document.hidden) {
    framePacer.reset(now);
    return;
  }

  const phase = gameState.phase;
  const anyModalOpen =
    ui.isSettingsOpen() ||
    ui.isHowtoOpen() ||
    ui.isCreditsOpen() ||
    ui.isFeedbackOpen() ||
    ui.isCollectionOpen() ||
    ui.isCrewRolesOpen() ||
    ui.isEventModalOpen() ||
    ui.isRelicDocOpen() ||
    ui.isFirstRunIntroOpen();
  const isStaticMenuPhase =
    deviceProfile.needsLandscape ||
    phase === 'paused' ||
    phase === 'upgrades' ||
    phase === 'slotmachine' ||
    phase === 'secretDeal' ||
    phase === 'secretEnding' ||
    phase === 'prestige' ||
    phase === 'victory' ||
    (phase === 'playing' &&
      (ui.isCollectionOpen() ||
        ui.isCrewRolesOpen() ||
        ui.isEventModalOpen() ||
        ui.isRelicDocOpen() ||
        ui.isFirstRunIntroOpen())) ||
    (phase === 'title' && (anyModalOpen || !isWindowFocused));

  if (lastStaticPhase !== phase) {
    lastStaticPhase = phase;
    staticSceneDirty = true;
  }

  // Im Pause-/Upgrade-/Skilltree-/Einstellungs-Menü: nur 1× statisch rendern (Ausnahme: laufende Smartphone-Hochheb-Animation), danach 0 % GPU-Last!
  if (isStaticMenuPhase) {
    if (phoneAnimActive && phase === 'upgrades') {
      const animDt = Math.min(0.05, Math.max(0.001, (now - (lastPhoneAnimTs || now)) / 1000));
      lastPhoneAnimTs = now;
      phoneAnimActive = player.updatePhoneAnimation(animDt);
      staticSceneDirty = true;
    }
    if (staticSceneDirty) {
      staticSceneDirty = false;
      ui.updateFloatingTexts(0, camera);
      ui.updateEventArrow(null);
      syncCaptureMode();
      renderFrame({ forceShadow: !phoneAnimActive });
    }
    framePacer.reset(now);
    return;
  }

  // VSync-bewusstes Frame-Pacing: native Hz ohne Jitter-Drops; unfokussiert 20 FPS (100 % Echtzeit); Titelmenü sanfte 30 FPS
  const baseFps = phase === 'title' ? 30 : (gameState.meta.fpsLimit ?? 60);
  const targetFps = !isWindowFocused ? 20 : baseFps;
  const paced = framePacer.step(now, targetFps);
  if (!paced.shouldRender) {
    return;
  }
  const dt = paced.dt;

  if (phase === 'title') {
    player.setHandVisible(false);
    titleOrbitTime += dt;
    camera.position.set(
      3.5 + Math.sin(titleOrbitTime * 0.22) * 4.2,
      4.0 + Math.sin(titleOrbitTime * 0.36) * 0.55,
      8.0,
    );
    camera.lookAt(-1.0, 2.3, -24);
    world.update(dt, gameState.run.totalDuration, null, { upgradeAffordable: false });
    npcs.update(dt, { playerPos: null, timeRemaining: gameState.run.totalDuration, onBubble: null });
    renderFrame();
    return;
  }

  if (phase === 'intro') {
    player.setHandVisible(false);
    updateIntroCutscene(dt);
    renderFrame({ dynamicShadow: true });
    return;
  }

  if (phase === 'busted') {
    player.setHandVisible(false);
    updateBustedSequence(dt);
    renderFrame({ dynamicShadow: true });
    return;
  }

  player.setHandVisible(true);

  if (phase === 'playing') {
    // 1. Timer & Buff-Countdown
    const timerRes = gameState.tickTimer(dt);
    if (timerRes.chaseStarted) {
      startPoliceChase();
    }

    if (!gameState.run.endlessContinued && !gameState.run.policeChaseActive && gameState.run.timeRemaining <= 15) {
      const wholeSec = Math.ceil(gameState.run.timeRemaining);
      if (wholeSec < lastCountdownWhole && wholeSec > 0) {
        lastCountdownWhole = wholeSec;
        audio.playCountdownTick(wholeSec);
      }
    }

    if (recentShopEvent) {
      recentShopEvent.timer -= dt;
      if (recentShopEvent.timer <= 0) recentShopEvent = null;
    }
    if (terminalGuideTimer > 0) {
      terminalGuideTimer = activeZone?.type === 'terminal' ? 0 : Math.max(0, terminalGuideTimer - dt);
    }

    // 2. Spielerbewegung & Zonenerkennung
    const fullMaxCap = getMaxCapacity(gameState.meta.permUpgrades);
    const maxCap = getEffectiveCarryCapacity(
      gameState.meta.permUpgrades,
      gameState.run.parkedCarrier?.type ?? null,
    );
    const effectiveBillTier = getEffectiveBillTier(gameState.meta.permUpgrades);
    const moveBuffs = gameState.getBuffs();
    bufferDepositCooldown = Math.max(0, bufferDepositCooldown - dt);
    if (phoneAnimActive) {
      phoneAnimActive = player.updatePhoneAnimation(dt);
    }
    activeZone = player.update(dt, {
      permUpgrades: gameState.meta.permUpgrades,
      buffs: moveBuffs,
      billSizeLevel: effectiveBillTier,
      carriedCash: gameState.run.carriedCash,
      maxCapacity: maxCap,
      fullMaxCapacity: fullMaxCap,
      activeAction,
      shopAutomation: gameState.meta.shopAutomation,
      unlockedShopIds: gameState.run.unlockedShopIds,
      parkedCarrier: gameState.run.parkedCarrier,
    });

    escalatorHintCooldown = Math.max(0, escalatorHintCooldown - dt);
    if (
      (gameState.meta.permUpgrades.escalatorRepair ?? 0) < 1 &&
      player.floor === 1 &&
      escalatorHintCooldown <= 0
    ) {
      const barrierZ = WORLD_CONFIG.rampStartZ + 0.85;
      const inLeft =
        player.pos.x >= WORLD_CONFIG.leftRampX.min - 0.45 &&
        player.pos.x <= WORLD_CONFIG.leftRampX.max + 0.45;
      const inRight =
        player.pos.x >= WORLD_CONFIG.rightRampX.min - 0.45 &&
        player.pos.x <= WORLD_CONFIG.rightRampX.max + 0.45;
      if ((inLeft || inRight) && Math.abs(player.pos.z - barrierZ) < 0.75) {
        escalatorHintCooldown = 4.5;
        ui.showToast(
          '🚧 Rolltreppen außer Betrieb – erst im Skilltree reparieren (nach allen 4 EG-Läden)!',
          '#b8892e',
        );
      }
    }

    // 2a. Versteckte Mall-Akten einsammeln (öffnen sich direkt als lesbares Pause-Dokument!)
    const hitRelic = world.checkRelicPickup(player.pos, gameState.meta.foundRelics);
    if (hitRelic) {
      const relicRes = gameState.collectRelic(hitRelic.id);
      if (relicRes.ok) {
        world.syncCollectedRelics(gameState.meta.foundRelics);
        audio.playRelicFound();
        ui.showToast(
          `📄 Akte #${relicRes.relic.number}: ${relicRes.relic.title} (${relicRes.totalFound}/${relicRes.totalRelics})`,
          '#b8892e',
        );
        player.clearKeys();
        ui.openRelicDoc(relicRes.relic, { fromCollection: false, isFirstFind: true });
        syncCaptureMode();
        markStaticSceneDirty();
      }
    }

    // 2a-bis. Erstmalige Entdeckung der Geheimkammer & Turbo-[Q]-Hinweis
    if (
      player.floor === 1 &&
      player.pos.x < WORLD_CONFIG.secretPassage.wallX - 0.55
    ) {
      maybeTriggerFirstTimeEvent('secretChamber');
    }
    if ((gameState.meta.permUpgrades.turboSkill ?? 0) >= 1) {
      maybeTriggerFirstTimeEvent('turboUnlocked');
    }

    // 2b. Goldkoffer-Bonus spawnen & einsammeln
    if ((gameState.meta.permUpgrades.goldCaseDrops ?? 0) >= 1) {
      const gcCfg = getGoldCaseConfig(gameState.meta.permUpgrades);
      if (!world.isGoldCaseActive()) {
        nextGoldCaseSpawnIn -= dt;
        if (nextGoldCaseSpawnIn <= 0) {
          world.spawnGoldCase(gcCfg.lifetimeSec);
          audio.playGoldCaseSpawn();
          ui.showToast('💼 GOLDKOFFER am Geldtransporter gespawnt! (5× Tempo)', '#b8892e');
          nextGoldCaseSpawnIn = scheduleNextGoldCaseSpawn(false);
          maybeTriggerFirstTimeEvent('goldCase');
        }
      } else if (world.checkGoldCasePickup(player.pos, gcCfg.pickupRadius)) {
        const dropRes = gameState.triggerGoldCaseDrop();
        audio.playGoldCasePickup();
        ui.showToast(
          `💼 GOLDKOFFER EINGESAMMELT! ${dropRes.duration} Sek. lang ${dropRes.multiplier}× Ausgabetempo!`,
          '#b8892e',
        );
        nextGoldCaseSpawnIn = scheduleNextGoldCaseSpawn(false);
      }
    }

    // 2c. Aktive VIP-Flash-Sales in freigeschalteten Läden (4× Tempo & Extra-Cashback!)
    if (gameState.run.flashSaleTimer > 0 && gameState.run.flashSaleShopId) {
      world.setFlashSaleShop(gameState.run.flashSaleShopId);
    } else {
      if (world.isFlashSaleActive()) {
        world.setFlashSaleShop(null);
      }
      nextFlashSaleIn -= dt;
      if (nextFlashSaleIn <= 0) {
        const saleShop = pickFlashSaleShop();
        if (saleShop) {
          const saleRes = gameState.triggerFlashSale(saleShop.id);
          if (saleRes.ok) {
            world.setFlashSaleShop(saleShop.id);
            audio.playFlashSale();
            const bonusPct = Math.round((saleRes.cashbackBonus ?? FLASH_SALE_CASHBACK_BONUS) * 100);
            ui.showToast(
              `⚡ VIP-FLASH-SALE bei ${saleShop.name} (${saleShop.floorLabel})! ${saleRes.duration} s lang ${saleRes.multiplier}× Tempo & +${bonusPct} % Cashback!`,
              '#b8892e',
            );
            maybeTriggerFirstTimeEvent('flashSale', {
              customTitle: `VIP-Flash-Sale bei ${saleShop.name}!`,
            });
          }
        }
        nextFlashSaleIn = scheduleNextFlashSale(false);
      }
    }

    // 3. Aufnehmen & Ausgeben ([F], Mobile-Direkt-Tap auf Objekt ODER automatisch mit „Geld-Staubsauger“!)
    const hasAutoE = (gameState.meta.permUpgrades.autoInteract ?? 0) >= 1;
    if (touchAutoInteractZone) {
      const stillInZone =
        (touchAutoInteractZone === 'pickup' && activeZone?.type === 'pickup') ||
        (activeZone?.type === 'shop' && activeZone.id === touchAutoInteractZone);
      if (!stillInZone) {
        touchAutoInteractZone = null;
      }
    }
    const isTouchAutoInteracting = Boolean(touchAutoInteractZone);
    activeAction = null;

    if ((activeZone?.type === 'belt' || activeZone?.type === 'elevator') && gameState.run.carriedCash > 0) {
      const unloadRes =
        activeZone.type === 'belt'
          ? gameState.autoUnloadAtBelt(dt)
          : gameState.autoUnloadAtElevator(dt);
      if (unloadRes.transferred > 0) {
        activeAction = 'spend';
        automation.notifyManualFeed();
        audio.playCashPickup(0.55);
        particleSpawnAccum += dt;
        if (particleSpawnAccum >= 0.07) {
          particleSpawnAccum = 0;
          player.getHandWorldPosition(handWorldPos);
          world.cashParticles.spawn(
            handWorldPos,
            activeZone.type === 'belt'
              ? automation.getBeltTargetPos()
              : automation.getElevatorTargetPos(),
            effectiveBillTier,
            2,
          );
        }
      }
    } else if (activeZone && (hasAutoE || player.isInteracting || isTouchAutoInteracting)) {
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
              effectiveBillTier,
              2,
            );
          }
        }
        if (gameState.run.carriedCash >= maxCap - 0.01 && touchAutoInteractZone === 'pickup') {
          touchAutoInteractZone = null;
        }
      } else if (activeZone.type === 'shopBuffer') {
        if (player.isInteracting && bufferDepositCooldown <= 0) {
          performBufferDeposit(activeZone.shop, activeZone.layout);
          bufferDepositCooldown = 0.45;
        }
      } else if (activeZone.type === 'shop') {
        const { shop, layout } = activeZone;
        const hasCashOrBuffer =
          gameState.run.carriedCash > 0 || (gameState.run.shopBuffers?.[shop.id] ?? 0) > 0;
        if (isShopUnlocked(shop, gameState.run.runSpent) && hasCashOrBuffer) {
          const res = gameState.spendCashAtShop(shop.id, dt);
          if (res.spent > 0) {
            activeAction = 'spend';
            recordSpend(res.spent);
            npcs.triggerShopCheer(shop.id);
            audio.playCashSpend(shop.tier);

            if (spendPopupShopId && spendPopupShopId !== shop.id && spendPopupAccum > 0) {
              flushSpendPopup(true);
            }
            spendPopupShopId = shop.id;
            spendPopupAccum += res.spent;
            spendPopupTimer += dt;
            flushSpendPopup(false);

            particleSpawnAccum += dt;
            if (particleSpawnAccum >= 0.075) {
              particleSpawnAccum = 0;
              const spentFromBuffer = res.spentFromBuffer ?? 0;
              const spentFromHand = Math.max(0, res.spent - spentFromBuffer);
              const bufferBox = WORLD_CONFIG.shopAutomationObstacles?.[shop.id]?.bufferBox;
              const hasBufferOrigin = Boolean(bufferBox);
              if (hasBufferOrigin) {
                bufferOriginScratch.set(
                  (bufferBox.minX + bufferBox.maxX) * 0.5,
                  layout.y + 0.95,
                  (bufferBox.minZ + bufferBox.maxZ) * 0.5,
                );
              }
              if (spentFromBuffer > 0.0001 && spentFromHand > 0.0001) {
                if (hasBufferOrigin) {
                  world.cashParticles.spawn(
                    bufferOriginScratch,
                    layout.counterTarget,
                    effectiveBillTier,
                    1,
                  );
                }
                player.getHandWorldPosition(handWorldPos);
                world.cashParticles.spawn(
                  handWorldPos,
                  layout.counterTarget,
                  effectiveBillTier,
                  1,
                );
              } else if (spentFromBuffer > 0.0001 && hasBufferOrigin) {
                world.cashParticles.spawn(
                  bufferOriginScratch,
                  layout.counterTarget,
                  effectiveBillTier,
                  2,
                );
              } else if (spentFromHand > 0.0001) {
                player.getHandWorldPosition(handWorldPos);
                world.cashParticles.spawn(
                  handWorldPos,
                  layout.counterTarget,
                  effectiveBillTier,
                  2,
                );
              }
            }
            if (res.flashSaleClaimed) {
              if (res.flashSaleBonusKK > 0) {
                audio.playSynergyUnlock();
                ui.showToast(
                  `⚡ VIP-Flash-Sale bei ${shop.shortName}: +${res.flashSaleBonusKK} Kronkorken & Extra-Cashback!`,
                  '#b8892e',
                );
              } else {
                ui.showToast(`⚡ VIP-Flash-Sale bei ${shop.shortName}: 4× Tempo & Extra-Cashback!`, '#b8892e');
              }
            }
            handleShopUnlocks(res.newlyUnlocked);
            if (res.triggeredVictory) {
              handleVictoryTriggered();
            }
          }
          if (
            touchAutoInteractZone === shop.id &&
            gameState.run.carriedCash <= 0.01 &&
            (gameState.run.shopBuffers?.[shop.id] ?? 0) <= 0.01
          ) {
            touchAutoInteractZone = null;
          }
        }
      } else {
        flushSpendPopup(true);
      }
    } else {
      flushSpendPopup(true);
    }

    const buffs = gameState.getBuffs();

    // 4. Mitläufer-Bots (Bot #1 immer Thomas – alle Bots inkl. Thomas mit zuweisbaren Rollen!)
    if (gameState.phase === 'playing') {
      bots.update(dt, {
        permUpgrades: gameState.meta.permUpgrades,
        runSpent: gameState.run.runSpent,
        buffs,
        meta: gameState.meta,
        botNames: gameState.meta.botNames,
        botRoles: gameState.meta.botRoles,
        shopBuffers: gameState.run.shopBuffers,
        shopAutomation: gameState.meta.shopAutomation,
        funnelBuffer: gameState.run.funnelBuffer,
        onBotSpend: handleBotSpendCallback,
        onBotBufferSpend: handleBotBufferSpendCallback,
        onBotFunnelFeed: handleBotFunnelFeedCallback,
        onBotBubble: handleBotBubbleCallback,
        onThomasBreak: handleThomasBreakCallback,
        shouldStop: () => gameState.phase !== 'playing',
      });
    }

    // 4b. 4-Stufen-Automatisierung (EG-Bänder -> 1.-OG-Aufzug -> Vollautomatik-Rohrpost & Drohnen!)
    let autoStats = null;
    if (gameState.phase === 'playing') {
      autoStats = getAutomationStats(
        gameState.meta.permUpgrades,
        gameState.run.runSpent,
        buffs,
        gameState.meta,
      );
      const autoRes = gameState.spendAutomationCash(dt);
      if (autoRes.funnelFed > 0 || autoRes.funnelDrained > 0) {
        automation.notifyManualFeed();
      }
      recordSpend(autoRes.spent);
      automation.update(dt, {
        stats: autoStats,
        unlockedShopIds: gameState.run.unlockedShopIds,
        billSizeLevel: effectiveBillTier,
        activeZoneId: activeZone?.id ?? null,
        spentThisTick: autoRes.spent,
        shopAutomation: gameState.meta.shopAutomation,
        shopBuffers: gameState.run.shopBuffers,
        funnelBuffer: gameState.run.funnelBuffer,
        permUpgrades: gameState.meta.permUpgrades,
        onDeliverFX: handleAutoDeliverFX,
      });
      const autoPopup = automation.consumeDeliveryPopup();
      const popupShop = autoRes.targetShop ?? autoStats.targetShop;
      if (autoPopup > 0 && popupShop && SHOP_LAYOUTS[popupShop.id]) {
        const ct = SHOP_LAYOUTS[popupShop.id].counterTarget;
        scratchPopupPos.set(ct.x, ct.y + 1.0, ct.z);
        ui.spawnFloatingText(scratchPopupPos, `+${formatAmountNumber(autoPopup)}`, 'var(--branch-comfort)', false, true);
      }
      handleShopUnlocks(autoRes.newlyUnlocked);
      if (autoRes.triggeredVictory) {
        handleVictoryTriggered();
      }
    }

    // 5. Geldberg im Transporter linear zu 50 Mrd. schrumpfen lassen!
    const remainingRatio = Math.max(0, 1 - (gameState.run.runSpent + gameState.run.carriedCash) / GOAL_AMOUNT);
    world.updateTruckCashVisual(remainingRatio);

    // 6. Ambient Mall-NPCs (Polizei erst ab 16 s; aktive Verfolgung bei timeRemaining <= 0 — im Endlos-Modus nie!)
    const effectivePoliceTimer = gameState.run.endlessContinued
      ? 999
      : gameState.run.policeChaseActive
        ? 0
        : gameState.run.timeRemaining;
    const playerSprintSpeed =
      getWalkSpeed(gameState.meta.permUpgrades, buffs) *
      getSprintMultiplier(gameState.meta.permUpgrades);
    npcs.update(dt, {
      playerPos: player.pos,
      timeRemaining: effectivePoliceTimer,
      onBubble: handleNpcBubbleCallback,
      policeChaseActive: Boolean(gameState.run.policeChaseActive),
      policeChaseElapsed: gameState.run.policeChaseElapsed ?? 0,
      playerSprintSpeed,
      escalatorsRepaired: (gameState.meta.permUpgrades.escalatorRepair ?? 0) >= 1,
      onPoliceCaught: handlePlayerCaught,
      onPoliceReinforcement: (count) => {
        gameState.run.policeReinforcementCount = count;
        if (count > policeReinforcementNotified) {
          policeReinforcementNotified = count;
          audio.playPoliceSiren();
          ui.showToast(`🚨 Verstärkung trifft ein! (${count} Polizisten in der Mall)`, '#b91c1c');
        }
      },
    });

    // 7. HUD (liefert `anyAffordable` ohne doppelte Schleife), Event-Pfeil, Floating Popups & World
    const upgradeAffordable = ui.updateHUD({
      floor: player.floor,
      activeZone,
      activeAction,
      nearParkedCarrier: isNearParkedCarrier(2.8),
      liveSpendPerSec: getLiveSpendPerSec(),
      precomputedBuffs: buffs,
      precomputedAutoStats: autoStats,
    });
    world.update(dt, effectivePoliceTimer, activeZone?.id ?? null, {
      upgradeAffordable,
      secretDealReady: gameState.canSignSecretDeal().ok,
      bustedMode: Boolean(gameState.run.policeChaseActive),
      activeZoneType: activeZone?.type ?? null,
      shopAutomation: gameState.meta.shopAutomation,
      permUpgrades: gameState.meta.permUpgrades,
      onPoliceAudio: handlePoliceAudioCallback,
    });
    ui.updateFloatingTexts(dt, camera);
    ui.updateEventArrow(computeEventArrowInfo());
  }

  const policeMoving =
    phase === 'playing' &&
    !gameState.run.endlessContinued &&
    (gameState.run.policeChaseActive ||
      (gameState.run.timeRemaining <= 16.5 && gameState.run.timeRemaining >= 9.5));
  renderFrame({ dynamicShadow: policeMoving });
}

tick();
