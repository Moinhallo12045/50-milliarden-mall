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
  GAMBA_LIFETIME_SEC,
  GAMBA_SPAWN_MAX_SEC,
  GAMBA_SPAWN_MIN_SEC,
  RUN_UPGRADES,
  formatInteger,
  formatMoney,
  getAutomationStats,
  getMaxCapacity,
  getRunUpgradeCost,
  isShopUnlocked,
} from './economy.js';
import { createNPCManager } from './npcs.js';
import { createPlayerController } from './player.js';
import { createGameState } from './state.js';
import { createUIController } from './ui.js';
import { SHOP_LAYOUTS, WORLD_CONFIG, buildMallWorld } from './world.js';

const INTRO_DURATION = 4.6;
const OUTRO_DURATION = 5.2;

const canvas = document.getElementById('game-canvas');

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();

// Bright luxury daylight environment reflections for clearcoat marble, chrome, gold & supercar paint
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.72;
pmrem.dispose();

const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 165);
scene.add(camera);

// Selective Bloom Pipeline tuned for bright daylight: sky stays crisp while neon signs, Gamba & rocket plasma glow
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.26, // strength
  0.45, // radius
  0.9, // high threshold for bright daylight clarity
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
let nextGambaSpawnIn = 12;
let cutsceneTimer = 0;
let outroRainAccum = 0;

// Sliding 1.0-second window for Live €/s display in HUD
const spendHistory = [];

function recordSpend(amount) {
  if (amount > 0) {
    spendHistory.push({ t: gameState.run.elapsed, amt: amount });
  }
}

function getLiveSpendPerSec() {
  const cutoff = gameState.run.elapsed - 1.0;
  let sum = 0;
  let firstValid = 0;
  while (firstValid < spendHistory.length && spendHistory[firstValid].t < cutoff) {
    firstValid += 1;
  }
  if (firstValid > 0) {
    spendHistory.splice(0, firstValid);
  }
  for (let i = 0; i < spendHistory.length; i++) {
    sum += spendHistory[i].amt;
  }
  return sum;
}

function scheduleNextGambaSpawn(initial = false) {
  if (initial) {
    return 11 + Math.random() * 4;
  }
  return (
    GAMBA_SPAWN_MIN_SEC +
    Math.random() * (GAMBA_SPAWN_MAX_SEC - GAMBA_SPAWN_MIN_SEC)
  );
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

function hasAffordableRunUpgrade() {
  const { run } = gameState;
  for (const key of ['capacity', 'speed', 'checkout', 'automation']) {
    const def = RUN_UPGRADES[key];
    const level = run.runUpgrades[key] ?? 0;
    if (level >= def.maxLevel) continue;
    const cost = getRunUpgradeCost(key, level);
    if (run.cashback + 1e-6 >= cost) return true;
  }
  return false;
}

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
  player.clearKeys();
  exitPointerLockSafe();
  cutsceneTimer = 0;
  outroRainAccum = 0;
  gameState.setPhase('outro');
  player.setHandVisible(false);
  audio.playVictoryFanfare();
  audio.playRocketIgnition();
  npcs.triggerAllCheer(OUTRO_DURATION + 1.0);
  world.spawnVictoryCashRain(gameState.meta.permUpgrades.billSize);
  ui.setCutsceneCaption('50 MILLIARDEN AUSGEGEBEN! Geldregen in der Mall & Raketenstart!');
  ui.syncPhase();
}

function handleRunExpired() {
  flushSpendPopup(true);
  audio.playPoliceSiren();
  player.clearKeys();
  exitPointerLockSafe();
  ui.syncPhase();
}

function prepareRunWorld() {
  gameState.startNewRun();
  player.resetToSpawn();
  world.resetShopVisuals();
  world.clearGambaBriefcase();
  world.setRocketLaunchProgress(0);
  automation.reset();
  ui.clearFloatingTexts();
  bots.syncCount(gameState.meta.permUpgrades.bots ?? 0, gameState.meta.botNames);
  bots.resetAllBots();
  lastCountdownWhole = Math.ceil(gameState.run.timeRemaining);
  activeZone = null;
  activeAction = null;
  spendPopupAccum = 0;
  spendPopupTimer = 0;
  spendPopupShopId = null;
  spendHistory.length = 0;
  nextGambaSpawnIn = scheduleNextGambaSpawn(true);
}

function startRun({ forceIntro = false } = {}) {
  audio.unlock();
  const shouldPlayIntro =
    forceIntro || (!gameState.meta.introSeen && gameState.phase === 'title');
  prepareRunWorld();

  if (shouldPlayIntro) {
    cutsceneTimer = 0;
    gameState.setPhase('intro');
    player.setHandVisible(false);
    audio.playIntroCrashCue();
    ui.setCutsceneCaption(
      'ALARM! Geldtransporter kracht vor die Mall – 50 Mrd. € liegen frei!',
    );
    ui.syncPhase();
  } else {
    player.setHandVisible(true);
    ui.syncPhase();
    requestPointerLockSafe();
  }
}

function finishIntroCutscene() {
  gameState.markIntroSeen();
  player.resetToSpawn();
  player.setHandVisible(true);
  gameState.setPhase('playing');
  ui.syncPhase();
  requestPointerLockSafe();
}

function finishOutroCutscene() {
  world.setRocketLaunchProgress(0);
  gameState.setPhase('victory');
  ui.syncPhase();
}

function skipCutscene() {
  if (gameState.phase === 'intro') {
    finishIntroCutscene();
  } else if (gameState.phase === 'outro') {
    finishOutroCutscene();
  }
}

function resumePlaying() {
  audio.unlock();
  gameState.setPhase('playing');
  ui.syncPhase();
  requestPointerLockSafe();
}

function openUpgradesModal() {
  if (gameState.phase !== 'playing') return;
  if (!canAccessRunUpgrades()) {
    audio.playError();
    ui.showToast(
      'Gehe zum 3D-Terminal rechts neben dem Van (oder schalte „Smartphone-Banking“ frei)',
      '#facc15',
    );
    return;
  }
  player.clearKeys();
  gameState.setPhase('upgrades');
  exitPointerLockSafe();
  ui.syncPhase();
}

function closeUpgradesModal() {
  if (gameState.phase !== 'upgrades') return;
  resumePlaying();
}

function buyRunUpgrade(upgradeId, { checkAccess = false } = {}) {
  if (checkAccess && !canAccessRunUpgrades()) {
    audio.playError();
    ui.showToast(
      'Schnell-Kauf [1]–[4] nur am Upgrade-Terminal oder mit „Smartphone-Banking“!',
      '#facc15',
    );
    return;
  }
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
      bots.syncCount(gameState.meta.permUpgrades.bots, gameState.meta.botNames);
    }
  } else {
    audio.playError();
  }
}

function handleRespecHype() {
  const res = gameState.respecPermUpgrades();
  if (res.ok) {
    audio.playRespec();
    bots.syncCount(0, gameState.meta.botNames);
    ui.showToast(
      `↺ 100 % Respec: +${formatInteger(res.refunded)} Hype vollständig erstattet!`,
      '#38bdf8',
    );
  } else {
    audio.playError();
  }
}

function handleBotNameChange(index, nextName) {
  gameState.setBotName(index, nextName);
  bots.syncNames(gameState.meta.botNames);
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
  player.setHandVisible(true);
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
  bots.syncCount(0, gameState.meta.botNames);
  world.resetShopVisuals();
  world.clearGambaBriefcase();
  world.setRocketLaunchProgress(0);
  automation.reset();
  ui.clearFloatingTexts();
  player.resetToSpawn();
  spendHistory.length = 0;
  ui.syncPhase();
  ui.showToast('Spielstand vollständig zurückgesetzt', '#f43f5e');
}

const ui = createUIController({
  gameState,
  onStartRun: () => startRun({ forceIntro: false }),
  onReplayIntro: () => startRun({ forceIntro: true }),
  onSkipCutscene: skipCutscene,
  onResume: resumePlaying,
  onCloseUpgrades: closeUpgradesModal,
  onBuyRunUpgrade: (id) => buyRunUpgrade(id, { checkAccess: false }),
  onBuyPermUpgrade: buyPermUpgrade,
  onRespecHype: handleRespecHype,
  onBotNameChange: handleBotNameChange,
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
  // Never steal keystrokes while the player edits Bot names!
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') {
    return;
  }

  // Close How-to-Play modal cleanly on Escape
  if (ui.isHowtoOpen()) {
    if (e.code === 'Escape' && !e.repeat) {
      ui.closeHowto();
    }
    return;
  }

  // Allow skipping Intro & Outro cutscenes with Space / Enter / Escape
  if (gameState.phase === 'intro' || gameState.phase === 'outro') {
    if (!e.repeat && (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape')) {
      e.preventDefault();
      skipCutscene();
    }
    return;
  }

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

  // Pressing [E] inside the 3D Upgrade Terminal opens the Run-Upgrades modal
  if (
    e.code === 'KeyE' &&
    !e.repeat &&
    gameState.phase === 'playing' &&
    activeZone?.type === 'terminal'
  ) {
    openUpgradesModal();
    return;
  }

  // Active [Q] Turbo Skill (6s 3x Checkout Speed, 25s Cooldown)
  if (e.code === 'KeyQ' && !e.repeat && gameState.phase === 'playing') {
    const res = gameState.activateTurboSkill();
    if (res.ok) {
      audio.playTurboBoost();
      ui.showToast('⚡ TURBO AKTIV! 6 Sek. lang 3× Kassier-Tempo!', '#38bdf8');
    } else if (res.reason === 'cooldown') {
      audio.playError();
      ui.showToast(`Turbo lädt noch (${res.remaining.toFixed(1)} s)`, '#94a3b8');
    }
    return;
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
    const checkAccess = gameState.phase === 'playing';
    if (e.code === 'Digit1') {
      buyRunUpgrade('capacity', { checkAccess });
      if (gameState.phase === 'upgrades') ui.renderRunUpgradesModal();
      return;
    }
    if (e.code === 'Digit2') {
      buyRunUpgrade('speed', { checkAccess });
      if (gameState.phase === 'upgrades') ui.renderRunUpgradesModal();
      return;
    }
    if (e.code === 'Digit3') {
      buyRunUpgrade('checkout', { checkAccess });
      if (gameState.phase === 'upgrades') ui.renderRunUpgradesModal();
      return;
    }
    if (e.code === 'Digit4') {
      buyRunUpgrade('automation', { checkAccess });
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

function smoothstep(t) {
  const c = THREE.MathUtils.clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

// =========================================================================
// MAIN GAME LOOP
// =========================================================================
const clock = new THREE.Clock();
const handWorldPos = new THREE.Vector3();
const camPosA = new THREE.Vector3();
const camPosB = new THREE.Vector3();
const camLookA = new THREE.Vector3();
const camLookB = new THREE.Vector3();
const camLookCur = new THREE.Vector3();

function updateIntroCutscene(dt) {
  cutsceneTimer += dt;
  const t = cutsceneTimer;

  if (t < 1.75) {
    const p = smoothstep(t / 1.75);
    camPosA.set(4.5, 2.9, 17.8);
    camPosB.set(0.8, 2.4, 11.4);
    camera.position.lerpVectors(camPosA, camPosB, p);
    camLookA.set(-4.6, 1.8, 6.2);
    camLookB.set(-3.2, 1.9, 4.4);
    camLookCur.lerpVectors(camLookA, camLookB, p);
    camera.lookAt(camLookCur);
  } else if (t < 3.35) {
    ui.setCutsceneCaption('Gib alle 50 Mrd. € aus, bevor die Polizei die Mall stürmt!');
    const p = smoothstep((t - 1.75) / 1.6);
    camPosA.set(0.8, 2.4, 11.4);
    camPosB.set(0.6, 3.1, 3.2);
    camera.position.lerpVectors(camPosA, camPosB, p);
    camLookA.set(-3.2, 1.9, 4.4);
    camLookB.set(0, 2.5, -24);
    camLookCur.lerpVectors(camLookA, camLookB, p);
    camera.lookAt(camLookCur);
  } else {
    ui.setCutsceneCaption('LOS GEHT’S – Bargeld schnappen & Shoppen!');
    const p = smoothstep((t - 3.35) / (INTRO_DURATION - 3.35));
    camPosA.set(0.6, 3.1, 3.2);
    camPosB.set(WORLD_CONFIG.spawn.x, 1.68, WORLD_CONFIG.spawn.z);
    camera.position.lerpVectors(camPosA, camPosB, p);
    camLookA.set(0, 2.5, -24);
    camLookB.set(-1.4, 1.4, -12);
    camLookCur.lerpVectors(camLookA, camLookB, p);
    camera.lookAt(camLookCur);
  }

  world.update(dt, 10, null, { upgradeAffordable: false });
  npcs.update(dt, { playerPos: null, timeRemaining: 10, onBubble: null });

  if (cutsceneTimer >= INTRO_DURATION) {
    finishIntroCutscene();
  }
}

function updateOutroCutscene(dt) {
  cutsceneTimer += dt;
  const p = smoothstep(cutsceneTimer / OUTRO_DURATION);

  // Epic upward camera sweep through the sunlit Atrium watching the Cash Rain & Space Rocket launch!
  camPosA.set(0, 4.2, -16.5);
  camPosB.set(4.8, 9.6, -30.5);
  camera.position.lerpVectors(camPosA, camPosB, p);

  const launchProgress = THREE.MathUtils.clamp((cutsceneTimer - 1.0) / 3.9, 0, 1);
  world.setRocketLaunchProgress(launchProgress);

  camLookCur.set(0, 6.2 + launchProgress * 5.8, -55);
  camera.lookAt(camLookCur);

  outroRainAccum += dt;
  if (outroRainAccum >= 0.42) {
    outroRainAccum = 0;
    world.spawnVictoryCashRain(gameState.meta.permUpgrades.billSize);
  }

  world.update(dt, gameState.run.totalDuration, null, { upgradeAffordable: false });
  npcs.update(dt, { playerPos: null, timeRemaining: gameState.run.totalDuration, onBubble: null });

  if (cutsceneTimer >= OUTRO_DURATION) {
    finishOutroCutscene();
  }
}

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
    world.update(dt, gameState.run.totalDuration, null, { upgradeAffordable: false });
    npcs.update(dt, { playerPos: null, timeRemaining: gameState.run.totalDuration, onBubble: null });
    renderFrame();
    return;
  }

  if (gameState.phase === 'intro') {
    player.setHandVisible(false);
    updateIntroCutscene(dt);
    renderFrame();
    return;
  }

  if (gameState.phase === 'outro') {
    player.setHandVisible(false);
    updateOutroCutscene(dt);
    renderFrame();
    return;
  }

  player.setHandVisible(true);

  if (gameState.phase === 'playing') {
    // 1. Timer & active buff/cooldown countdown
    const timerRes = gameState.tickTimer(dt);
    if (timerRes.expired) {
      handleRunExpired();
      world.update(dt, 0, null, { upgradeAffordable: false });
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

    // 2b. „Gamba“-Drops spawner & proximity pickup check
    if ((gameState.meta.permUpgrades.gambaDrops ?? 0) >= 1) {
      if (!world.isGambaActive()) {
        nextGambaSpawnIn -= dt;
        if (nextGambaSpawnIn <= 0) {
          world.spawnGambaBriefcase(GAMBA_LIFETIME_SEC);
          audio.playGambaSpawn();
          ui.showToast('🎰 GAMBA-KOFFER am Geldtransporter gespawnt! (5× Tempo)', '#facc15');
          nextGambaSpawnIn = scheduleNextGambaSpawn(false);
        }
      } else if (world.checkGambaPickup(player.pos)) {
        gameState.triggerGambaDrop();
        audio.playGambaJackpot();
        ui.showToast('🎰 GAMBA JACKPOT! 10 Sek. lang 5× Ausgabetempo!', '#facc15');
        nextGambaSpawnIn = scheduleNextGambaSpawn(false);
      }
    }

    // 3. Pickup & Shop Spend ([E] OR automatic with „Geld-Staubsauger“ perk!)
    //    + Automatic unload at the Glass Cash Elevator
    const hasAutoE = (gameState.meta.permUpgrades.autoInteract ?? 0) >= 1;
    activeAction = null;

    if (activeZone?.type === 'elevator' && gameState.run.carriedCash > 0) {
      const unloadRes = gameState.autoUnloadAtElevator(dt);
      if (unloadRes.spent > 0) {
        activeAction = 'spend';
        recordSpend(unloadRes.spent);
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
    } else if (activeZone && (hasAutoE || player.keys.interact)) {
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
            recordSpend(res.spent);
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
      } else {
        flushSpendPopup(true);
      }
    } else {
      flushSpendPopup(true);
    }

    const buffs = gameState.getBuffs();

    // 4. Mitläufer-Bots (with 3D Nametags & Thomas-Gag speech bubbles)
    if (gameState.phase === 'playing') {
      bots.update(dt, {
        permUpgrades: gameState.meta.permUpgrades,
        runUpgrades: gameState.run.runUpgrades,
        runSpent: gameState.run.runSpent,
        buffs,
        botNames: gameState.meta.botNames,
        onBotSpend(shopId, amount, originVec, emitParticles, popupAmount) {
          const res = gameState.spendBotCashAtShop(shopId, amount);
          recordSpend(res.spent);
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
        onBotBubble(worldPos, text, color) {
          ui.spawnFloatingText(worldPos, text, color, true);
        },
      });
    }

    // 4b. Conveyors & 1st-Floor Cash Elevator Automation
    if (gameState.phase === 'playing') {
      const autoStats = getAutomationStats(
        gameState.meta.permUpgrades,
        gameState.run.runUpgrades,
        gameState.run.runSpent,
        buffs,
      );
      const autoRes = gameState.spendAutomationCash(dt);
      recordSpend(autoRes.spent);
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

    // 6. World animations (including pulsing 3D Terminal & Gamba briefcase), Floating Popups & HUD
    world.update(dt, gameState.run.timeRemaining, activeZone?.id ?? null, {
      upgradeAffordable: hasAffordableRunUpgrade(),
    });
    ui.updateFloatingTexts(dt, camera);
    ui.updateHUD({
      floor: player.floor,
      activeZone,
      activeAction,
      liveSpendPerSec: getLiveSpendPerSec(),
    });
  } else {
    world.update(dt * 0.25, gameState.run.timeRemaining, null, {
      upgradeAffordable: false,
    });
    npcs.update(dt * 0.25, {
      playerPos: null,
      timeRemaining: gameState.run.timeRemaining,
      onBubble: null,
    });
    ui.updateFloatingTexts(dt, camera);
    ui.updateHUD({
      floor: player.floor,
      activeZone: null,
      activeAction: null,
      liveSpendPerSec: 0,
    });
  }

  renderFrame();
}

tick();
