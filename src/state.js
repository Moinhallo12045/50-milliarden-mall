import {
  AUTOMATION_STARTUP_RAMP_SEC,
  AUTOMATION_TIER_RAMP_SEC,
  CASHBACK_RATE,
  DEFAULT_BOT_NAMES,
  GOLD_CASE_DURATION,
  GOAL_AMOUNT,
  LEGACY_START_UPGRADE_MAP,
  LOCKED_FIRST_BOT_NAME,
  PERM_UPGRADES,
  PERM_UPGRADE_IDS,
  POLICE_DELAY_PER_LEVEL,
  SHOPS,
  SLOT_MAX_SPINS_PER_RUN,
  SLOT_MIN_BET,
  TURBO_COOLDOWN,
  TURBO_DURATION,
  calculateKronkorken,
  calculateMaxAffordableUpgrade,
  calculateTotalInvested,
  getAutomationStats,
  getMaxCapacity,
  getNextLockedShop,
  getPermUpgradeCost,
  getPickupRate,
  getRunDuration,
  getShopById,
  getShopSpendRate,
  isPermUpgradeUnlocked,
  isShopUnlocked,
  rollSlotOutcome,
} from './economy.js';

export const STORAGE_KEY = 'mall_50b_save_v1';

// Deterministischer Integritäts-Schlüssel & Multi-Round-Hash (erkennt manuelles Editieren im localStorage)
const INTEGRITY_SALT = '50MrdMall::Huebenthaler::Kronkorken::v3#91a7c4';

const MAX_CANONICAL_DEPTH = 12;
const MAX_SAFE_SAVE_NUMBER = 1e18;

function canonicalStringify(value, depth = 0) {
  if (depth > MAX_CANONICAL_DEPTH) {
    throw new Error('Save depth limit exceeded');
  }
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalStringify(item, depth + 1)).join(',')}]`;
  }
  const keys = Object.keys(value)
    .filter((k) => Object.hasOwn(value, k))
    .sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalStringify(value[k], depth + 1)}`).join(',')}}`;
}

export function computeSaveSignature(meta) {
  const payload = `${INTEGRITY_SALT}|${canonicalStringify(meta)}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b1;
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= ch + ((i * 31) & 0xff);
    h2 = Math.imul(h2 ^ (h2 >>> 13), 0x85ebca6b) >>> 0;
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 0x22468225) >>> 0;
  h2 = Math.imul(h2 ^ (h2 >>> 15), 0xc2b2ae35) >>> 0;
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

function createDefaultPermUpgrades() {
  return {
    autoInteract: 0,
    mobileBanking: 0,
    speed: 0,
    policeDelay: 0,
    billSize: 0,
    goldCaseDrops: 0,
    checkout: 0,
    capacity: 0,
    pickup: 0,
    turboSkill: 0,
    automation: 0,
    logisticsSpeed: 0,
    logisticsCapacity: 0,
    bots: 0,
  };
}

function createDefaultMeta() {
  return {
    version: 4,
    kronkorken: 0,
    cashback: 0,
    runNumber: 1,
    bestRunSpent: 0,
    totalLifetimeSpent: 0,
    victories: 0,
    bestVictorySeconds: null,
    muted: false,
    volume: 0.75,
    mouseSensitivity: 1.0,
    highQuality: true,
    fpsLimit: 60, // 30 | 60 | 0 (Unbegrenzt) — 60 FPS Standard schont 120-Hz-Laptops massiv
    theme: 'dark', // 'dark' | 'light' | 'system' — Darkmode als Standard!
    introSeen: false,
    botNames: [...DEFAULT_BOT_NAMES],
    permUpgrades: createDefaultPermUpgrades(),
  };
}

function createRunState(meta) {
  const duration = getRunDuration(meta.permUpgrades);
  return {
    timeRemaining: duration,
    totalDuration: duration,
    elapsed: 0,
    carriedCash: 0,
    runSpent: 0,
    botSpent: 0,
    automationSpent: 0,
    unlockedShopIds: ['kiosk'],
    victoryTriggered: false,
    victoryIsNewPB: false,
    endlessContinued: false,
    lastKronkorkenEarned: 0,
    slotKronkorkenEarned: 0,
    slotSpins: 0,
    // Aktive Buffs (Goldkoffer + [Q]-Turbo) & Rohrpost-Anlauf-Tracker
    goldCaseTimer: 0,
    goldCasePickups: 0,
    turboActiveTimer: 0,
    turboCooldown: 0,
    tierRampTimer: 0,
  };
}

function sanitizeBotNames(rawNames) {
  const result = [...DEFAULT_BOT_NAMES];
  if (Array.isArray(rawNames)) {
    for (let i = 1; i < result.length; i++) {
      const val = rawNames[i];
      if (typeof val === 'string') {
        const cleaned = val
          .replace(/[<>&"'`]/g, '')
          .trim()
          .slice(0, 20);
        if (cleaned.length > 0) result[i] = cleaned;
      }
    }
  }
  // Bot #1 ist IMMER fest „Thomas“!
  result[0] = LOCKED_FIRST_BOT_NAME;
  return result;
}

function sanitizeMeta(raw) {
  const defaults = createDefaultMeta();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return defaults;

  const num = (v, fallback = 0) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0
      ? Math.min(MAX_SAFE_SAVE_NUMBER, v)
      : fallback;
  const int = (v, fallback = 0) => Math.floor(num(v, fallback));
  const clamp = (v, min, max, fallback) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;

  const perm =
    raw.permUpgrades && typeof raw.permUpgrades === 'object' && !Array.isArray(raw.permUpgrades)
      ? raw.permUpgrades
      : {};

  const permUpgrades = createDefaultPermUpgrades();
  // Inverse Map: neues ID -> altes v3 `start*`-ID (für verlustfreie v3.0–v3.4 -> v3.5 Migration)
  const legacyKeyForNewId = {};
  for (const [legacyKey, newId] of Object.entries(LEGACY_START_UPGRADE_MAP)) {
    legacyKeyForNewId[newId] = legacyKey;
  }
  for (const id of PERM_UPGRADE_IDS) {
    const maxLv = PERM_UPGRADES[id].maxLevel;
    let rawVal = perm[id];
    if (rawVal === undefined && id === 'goldCaseDrops') {
      rawVal = perm.gambaDrops;
    }
    if (rawVal === undefined && legacyKeyForNewId[id]) {
      rawVal = perm[legacyKeyForNewId[id]];
    }
    permUpgrades[id] = Math.min(maxLv, int(rawVal, 0));
  }

  // Skilltree-Abhängigkeiten (`parentId`) beim Laden strikt durchsetzen
  let changed = true;
  let guard = 0;
  while (changed && guard < PERM_UPGRADE_IDS.length) {
    changed = false;
    guard += 1;
    for (const id of PERM_UPGRADE_IDS) {
      const parentId = PERM_UPGRADES[id].parentId;
      if (parentId && permUpgrades[id] > 0 && (permUpgrades[parentId] ?? 0) < 1) {
        permUpgrades[id] = 0;
        changed = true;
      }
    }
  }

  // Einmal-Migration von v1/v2 `hype` -> `kronkorken`
  const rawKronkorken = raw.kronkorken !== undefined ? raw.kronkorken : raw.hype;

  const validTheme = raw.theme === 'light' || raw.theme === 'system' || raw.theme === 'dark'
    ? raw.theme
    : 'dark';
  const validFpsLimit = raw.fpsLimit === 30 || raw.fpsLimit === 0 || raw.fpsLimit === 60
    ? raw.fpsLimit
    : 60;

  return {
    version: 4,
    kronkorken: int(rawKronkorken, 0),
    cashback: num(raw.cashback, 0),
    runNumber: Math.max(1, int(raw.runNumber, 1)),
    bestRunSpent: num(raw.bestRunSpent, 0),
    totalLifetimeSpent: num(raw.totalLifetimeSpent, 0),
    victories: int(raw.victories, 0),
    bestVictorySeconds:
      typeof raw.bestVictorySeconds === 'number' &&
      Number.isFinite(raw.bestVictorySeconds) &&
      raw.bestVictorySeconds > 0
        ? raw.bestVictorySeconds
        : null,
    muted: Boolean(raw.muted),
    volume: clamp(raw.volume, 0, 1, 0.75),
    mouseSensitivity: clamp(raw.mouseSensitivity, 0.4, 2.5, 1.0),
    // Hohe Grafik als Standard (bei Migration von alten Saves ohne v3+-Flag ebenfalls auf true heben)
    highQuality: raw.version >= 3 ? Boolean(raw.highQuality) : true,
    fpsLimit: validFpsLimit,
    theme: validTheme,
    introSeen: Boolean(raw.introSeen),
    botNames: sanitizeBotNames(raw.botNames),
    permUpgrades,
  };
}

export function createGameState(storage = globalThis.localStorage ?? null) {
  const state = {
    meta: createDefaultMeta(),
    run: null,
    // 'title' | 'intro' | 'playing' | 'paused' | 'upgrades' | 'slotmachine' | 'prestige' | 'victory'
    phase: 'title',
    // Kontext für das Skilltree-Overlay: 'police' | 'terminal' | 'title' | 'victory'
    skilltreeContext: 'police',
    tamperDetected: false,
  };

  function getBuffs() {
    return {
      goldCaseTimer: state.run?.goldCaseTimer ?? 0,
      turboActiveTimer: state.run?.turboActiveTimer ?? 0,
    };
  }

  function save() {
    if (!storage) return false;
    try {
      const envelope = {
        format: 'mall50b_v3',
        data: state.meta,
        sig: computeSaveSignature(state.meta),
      };
      storage.setItem(STORAGE_KEY, JSON.stringify(envelope));
      return true;
    } catch {
      return false;
    }
  }

  function load() {
    state.tamperDetected = false;
    if (!storage) {
      state.meta = createDefaultMeta();
    } else {
      try {
        const rawStr = storage.getItem(STORAGE_KEY);
        if (!rawStr) {
          state.meta = createDefaultMeta();
        } else {
          const parsed = JSON.parse(rawStr);
          if (parsed && parsed.format === 'mall50b_v3' && parsed.data && typeof parsed.sig === 'string') {
            const sanitized = sanitizeMeta(parsed.data);
            const expectedSig = computeSaveSignature(sanitized);
            // Fälschungssichere Migration von signierten v3.0–v3.4-Ständen (prüft Original-Signatur vor Migration!)
            const rawMatchesSig =
              parsed.sig === expectedSig || parsed.sig === computeSaveSignature(parsed.data);
            if (!rawMatchesSig) {
              // Manipulation im localStorage erkannt -> sicher zurücksetzen!
              state.tamperDetected = true;
              state.meta = createDefaultMeta();
              save();
            } else {
              state.meta = sanitized;
              if (parsed.sig !== expectedSig) save();
            }
          } else {
            // Unsignierte oder fremde Formate werden nicht mehr akzeptiert (schließt Legacy-Tamper-Bypass)
            state.tamperDetected = true;
            state.meta = createDefaultMeta();
            save();
          }
        }
      } catch {
        state.meta = createDefaultMeta();
      }
    }
    state.run = createRunState(state.meta);
    return state.meta;
  }

  function resetSave() {
    if (storage) {
      try {
        storage.removeItem(STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
    }
    state.tamperDetected = false;
    state.meta = createDefaultMeta();
    state.run = createRunState(state.meta);
    state.phase = 'title';
  }

  function startNewRun() {
    state.run = createRunState(state.meta);
    state.phase = 'playing';
    return state.run;
  }

  function markIntroSeen() {
    if (!state.meta.introSeen) {
      state.meta.introSeen = true;
      save();
    }
  }

  function applySpentAmount(spent) {
    if (spent <= 0) {
      return { spent: 0, newlyUnlocked: [], triggeredVictory: false };
    }

    state.run.runSpent += spent;
    state.meta.cashback += spent * CASHBACK_RATE;

    const newlyUnlocked = [];
    for (const shop of SHOPS) {
      if (
        !state.run.unlockedShopIds.includes(shop.id) &&
        isShopUnlocked(shop, state.run.runSpent)
      ) {
        state.run.unlockedShopIds.push(shop.id);
        newlyUnlocked.push(shop);
      }
    }
    if (newlyUnlocked.length > 0) {
      // Rohrpost-Weiche schwenkt auf den neuen Laden um (verhindert 1-Frame-Kettenreaktion!)
      state.run.tierRampTimer = 0;
    }

    let triggeredVictory = false;
    if (!state.run.victoryTriggered && state.run.runSpent >= GOAL_AMOUNT) {
      state.run.victoryTriggered = true;
      state.meta.victories += 1;
      const isNewPB =
        state.meta.bestVictorySeconds === null ||
        state.run.elapsed < state.meta.bestVictorySeconds;
      state.run.victoryIsNewPB = isNewPB;
      if (isNewPB) {
        state.meta.bestVictorySeconds = state.run.elapsed;
      }
      if (state.run.runSpent > state.meta.bestRunSpent) {
        state.meta.bestRunSpent = state.run.runSpent;
      }
      state.phase = 'victory';
      save();
      triggeredVictory = true;
    }

    return { spent, newlyUnlocked, triggeredVictory };
  }

  function pickupCash(dt) {
    if (dt <= 0) return 0;
    const maxCap = getMaxCapacity(state.meta.permUpgrades);
    const missing = Math.max(0, maxCap - state.run.carriedCash);
    if (missing <= 0) return 0;

    const rate = getPickupRate(state.meta.permUpgrades);
    const added = Math.min(missing, rate * dt);
    state.run.carriedCash += added;
    return added;
  }

  function spendCashAtShop(shopId, dt) {
    if (dt <= 0 || state.run.carriedCash <= 0) {
      return { spent: 0, newlyUnlocked: [], triggeredVictory: false };
    }
    const shop = getShopById(shopId);
    if (!shop || !isShopUnlocked(shop, state.run.runSpent)) {
      return { spent: 0, newlyUnlocked: [], triggeredVictory: false };
    }

    const rate = getShopSpendRate(shop, state.meta.permUpgrades, getBuffs());
    const spent = Math.min(state.run.carriedCash, rate * dt);
    state.run.carriedCash = Math.max(0, state.run.carriedCash - spent);
    return applySpentAmount(spent);
  }

  function spendBotCashAtShop(shopId, amount) {
    if (amount <= 0) {
      return { spent: 0, newlyUnlocked: [], triggeredVictory: false };
    }
    const shop = getShopById(shopId);
    if (!shop || !isShopUnlocked(shop, state.run.runSpent)) {
      return { spent: 0, newlyUnlocked: [], triggeredVictory: false };
    }
    state.run.botSpent += amount;
    return applySpentAmount(amount);
  }

  function spendAutomationCash(dt) {
    if (dt <= 0) {
      return { spent: 0, targetShop: null, newlyUnlocked: [], triggeredVictory: false };
    }
    const stats = getAutomationStats(
      state.meta.permUpgrades,
      state.run.runSpent,
      getBuffs(),
    );
    // Passiver Durchsatz direkt vom Van läuft ERST ab Lv. 3+ (Vollautomatik)!
    if (!stats.fullAutoActive || stats.throughputPerSec <= 0) {
      return { spent: 0, targetShop: stats.targetShop, newlyUnlocked: [], triggeredVictory: false };
    }
    // Physikalischer Anlauf- & Tier-Weichen-Ramp-up (0,15 -> 1,0) + max. 1 Laden-Tier-Schwelle pro Tick
    const startRamp = Math.min(1, 0.15 + 0.85 * (state.run.elapsed / AUTOMATION_STARTUP_RAMP_SEC));
    const tierRamp = Math.min(1, 0.15 + 0.85 * (state.run.tierRampTimer / AUTOMATION_TIER_RAMP_SEC));
    const rampFactor = Math.min(startRamp, tierRamp);
    let amount = stats.throughputPerSec * rampFactor * dt;

    const nextShop = getNextLockedShop(state.run.runSpent);
    if (nextShop && state.run.runSpent + amount > nextShop.unlockThreshold) {
      amount = Math.max(0, nextShop.unlockThreshold - state.run.runSpent + 1);
    }

    state.run.automationSpent += amount;
    const res = applySpentAmount(amount);
    return { ...res, targetShop: stats.targetShop };
  }

  function autoUnloadAtBelt(dt) {
    if (dt <= 0 || state.run.carriedCash <= 0) {
      return { spent: 0, targetShop: null, newlyUnlocked: [], triggeredVictory: false };
    }
    const stats = getAutomationStats(
      state.meta.permUpgrades,
      state.run.runSpent,
      getBuffs(),
    );
    if (!stats.beltsActive || stats.beltUnloadRate <= 0) {
      return { spent: 0, targetShop: stats.targetShop, newlyUnlocked: [], triggeredVictory: false };
    }
    const spent = Math.min(state.run.carriedCash, stats.beltUnloadRate * dt);
    state.run.carriedCash = Math.max(0, state.run.carriedCash - spent);
    const res = applySpentAmount(spent);
    return { ...res, targetShop: stats.targetShop };
  }

  function autoUnloadAtElevator(dt) {
    if (dt <= 0 || state.run.carriedCash <= 0) {
      return { spent: 0, targetShop: null, newlyUnlocked: [], triggeredVictory: false };
    }
    const stats = getAutomationStats(
      state.meta.permUpgrades,
      state.run.runSpent,
      getBuffs(),
    );
    if (!stats.elevatorActive || stats.autoUnloadRate <= 0) {
      return { spent: 0, targetShop: stats.targetShop, newlyUnlocked: [], triggeredVictory: false };
    }
    const spent = Math.min(state.run.carriedCash, stats.autoUnloadRate * dt);
    state.run.carriedCash = Math.max(0, state.run.carriedCash - spent);
    const res = applySpentAmount(spent);
    return { ...res, targetShop: stats.targetShop };
  }

  function triggerGoldCaseDrop() {
    state.run.goldCaseTimer = GOLD_CASE_DURATION;
    state.run.goldCasePickups += 1;
    return { duration: GOLD_CASE_DURATION };
  }

  function activateTurboSkill() {
    if ((state.meta.permUpgrades.turboSkill ?? 0) < 1) {
      return { ok: false, reason: 'locked' };
    }
    if (state.run.turboCooldown > 0) {
      return { ok: false, reason: 'cooldown', remaining: state.run.turboCooldown };
    }
    state.run.turboActiveTimer = TURBO_DURATION;
    state.run.turboCooldown = TURBO_COOLDOWN;
    return { ok: true, duration: TURBO_DURATION, cooldown: TURBO_COOLDOWN };
  }

  /**
   * Geheime Slotmachine hinter dem Huebenthaler-Poster:
   * - Einsatz NUR aus dauerhaftem Cashback (nie Kronkorken!)
   * - Kann Short-Term-Loss verursachen (Niete = 0×), hat aber langfristig positive Quote (~131,6 % EV)
   * - Gewinnt mehr Cashback + Bonus-Kronkorken (gedeckelt je Run gegen Infinite-Glitch)
   */
  function spinSecretSlotmachine(betFraction = 0.25, rand = Math.random()) {
    if (state.run.slotSpins >= SLOT_MAX_SPINS_PER_RUN) {
      return { ok: false, reason: 'spin_limit_reached', maxSpins: SLOT_MAX_SPINS_PER_RUN };
    }
    const frac = Math.min(0.5, Math.max(0.1, Number(betFraction) || 0.25));
    if (state.meta.cashback < SLOT_MIN_BET) {
      return { ok: false, reason: 'insufficient_cashback', minBet: SLOT_MIN_BET };
    }
    const bet = Math.max(SLOT_MIN_BET, Math.floor(state.meta.cashback * frac));
    if (bet > state.meta.cashback + 1e-6) {
      return { ok: false, reason: 'insufficient_cashback', minBet: SLOT_MIN_BET };
    }

    state.meta.cashback = Math.max(0, state.meta.cashback - bet);
    state.run.slotSpins += 1;

    const outcome = rollSlotOutcome(rand);
    const cashbackWon = Math.round(bet * outcome.cashbackMult);
    state.meta.cashback += cashbackWon;

    // Bonus-Kronkorken sind an das Run-Niveau gekoppelt & gedeckelt (verhindert Infinite-Kronkorken-Glitch!)
    const runKronkorkenCap = Math.max(6, Math.floor(calculateKronkorken(state.run.runSpent) * 0.35) + 6);
    const remainingCap = Math.max(0, runKronkorkenCap - state.run.slotKronkorkenEarned);
    let kronkorkenWon = 0;
    if (outcome.kronkorkenBonus > 0 && remainingCap > 0) {
      const scale = Math.max(1, Math.floor(Math.log10(Math.max(100, bet)) - 1));
      kronkorkenWon = Math.min(remainingCap, outcome.kronkorkenBonus * scale);
      if (kronkorkenWon > 0) {
        state.run.slotKronkorkenEarned += kronkorkenWon;
        state.meta.kronkorken += kronkorkenWon;
      }
    }
    save();

    return {
      ok: true,
      bet,
      outcome,
      cashbackWon,
      netCashback: cashbackWon - bet,
      kronkorkenWon,
      capReached: remainingCap <= 0 && outcome.kronkorkenBonus > 0,
    };
  }

  /**
   * Einheitlicher Kauf für alle 14 Skilltree-Knoten (bezahlt je nach Knoten mit Cashback ODER Kronkorken).
   */
  function buyPermUpgrade(upgradeId) {
    const def = PERM_UPGRADES[upgradeId];
    if (!def) return { ok: false, reason: 'unknown' };

    if (!isPermUpgradeUnlocked(upgradeId, state.meta.permUpgrades)) {
      return { ok: false, reason: 'prerequisite_locked', parentId: def.parentId };
    }

    const level = state.meta.permUpgrades[upgradeId] ?? 0;
    if (level >= def.maxLevel) return { ok: false, reason: 'max_level' };

    const cost = getPermUpgradeCost(upgradeId, level);
    if (def.currency === 'cashback') {
      if (state.meta.cashback + 1e-6 < cost) {
        return { ok: false, reason: 'insufficient_cashback', cost, currency: 'cashback' };
      }
      state.meta.cashback = Math.max(0, state.meta.cashback - cost);
    } else {
      if (state.meta.kronkorken < cost) {
        return { ok: false, reason: 'insufficient_kronkorken', cost, currency: 'kronkorken' };
      }
      state.meta.kronkorken -= cost;
    }

    state.meta.permUpgrades[upgradeId] = level + 1;
    // Mid-Run-Kauf von Polizei-Verzögerung verlängert den laufenden Run direkt!
    if (
      upgradeId === 'policeDelay' &&
      state.run &&
      (state.phase === 'playing' || state.phase === 'upgrades')
    ) {
      state.run.totalDuration += POLICE_DELAY_PER_LEVEL;
      state.run.timeRemaining += POLICE_DELAY_PER_LEVEL;
    }
    save();
    return { ok: true, newLevel: level + 1, bought: 1, cost, currency: def.currency };
  }

  /**
   * MAX-Kauf für jeden skalierbaren Skilltree-Knoten (Cashback oder Kronkorken).
   */
  function buyMaxPermUpgrade(upgradeId) {
    const def = PERM_UPGRADES[upgradeId];
    if (!def) return { ok: false, reason: 'unknown' };

    if (!isPermUpgradeUnlocked(upgradeId, state.meta.permUpgrades)) {
      return { ok: false, reason: 'prerequisite_locked', parentId: def.parentId };
    }

    const level = state.meta.permUpgrades[upgradeId] ?? 0;
    if (level >= def.maxLevel) return { ok: false, reason: 'max_level' };

    const budget = def.currency === 'cashback' ? state.meta.cashback : state.meta.kronkorken;
    const { count, totalCost } = calculateMaxAffordableUpgrade(upgradeId, level, budget);
    if (count <= 0) {
      return {
        ok: false,
        reason: def.currency === 'cashback' ? 'insufficient_cashback' : 'insufficient_kronkorken',
        cost: getPermUpgradeCost(upgradeId, level),
        currency: def.currency,
      };
    }

    if (def.currency === 'cashback') {
      state.meta.cashback = Math.max(0, state.meta.cashback - totalCost);
    } else {
      state.meta.kronkorken -= totalCost;
    }
    state.meta.permUpgrades[upgradeId] = level + count;
    if (
      upgradeId === 'policeDelay' &&
      state.run &&
      (state.phase === 'playing' || state.phase === 'upgrades')
    ) {
      const addedSec = count * POLICE_DELAY_PER_LEVEL;
      state.run.totalDuration += addedSec;
      state.run.timeRemaining += addedSec;
    }
    save();
    return { ok: true, newLevel: level + count, bought: count, cost: totalCost, currency: def.currency };
  }

  function respecPermUpgrades() {
    const { kronkorken, cashback } = calculateTotalInvested(state.meta.permUpgrades);
    if (kronkorken <= 0 && cashback <= 0) {
      return { ok: false, refunded: 0, refundedKronkorken: 0, refundedCashback: 0 };
    }
    state.meta.kronkorken += kronkorken;
    state.meta.cashback += cashback;
    state.meta.permUpgrades = createDefaultPermUpgrades();

    // Verhindert Mid-Run-Respec-Exploits (450s-Timer, überdimensioniertes Bargeld, aktive Perk-Buffs)
    if (state.run) {
      const newDuration = getRunDuration(state.meta.permUpgrades);
      state.run.totalDuration = newDuration;
      if (!state.run.endlessContinued) {
        const remainingFromBase = Math.max(0, newDuration - state.run.elapsed);
        const clampedRemaining =
          state.run.timeRemaining > 0
            ? Math.min(state.run.timeRemaining, Math.max(5, remainingFromBase))
            : 0;
        state.run.timeRemaining = clampedRemaining;
      }
      state.run.carriedCash = Math.min(
        state.run.carriedCash,
        getMaxCapacity(state.meta.permUpgrades),
      );
      state.run.goldCaseTimer = 0;
      state.run.turboActiveTimer = 0;
      state.run.turboCooldown = 0;
    }

    save();
    return {
      ok: true,
      refunded: kronkorken,
      refundedKronkorken: kronkorken,
      refundedCashback: cashback,
    };
  }

  function setBotName(index, nextName) {
    // Bot #1 (Index 0) ist IMMER fest „Thomas“ und kann nicht geändert werden!
    if (index === 0) {
      state.meta.botNames[0] = LOCKED_FIRST_BOT_NAME;
      return false;
    }
    if (index < 1 || index >= DEFAULT_BOT_NAMES.length) return false;
    const cleaned =
      typeof nextName === 'string'
        ? nextName
            .replace(/[<>&"'`]/g, '')
            .trim()
            .slice(0, 20)
        : '';
    state.meta.botNames[index] = cleaned || DEFAULT_BOT_NAMES[index];
    save();
    return true;
  }

  function setVolume(nextVol) {
    const clamped = Math.min(1, Math.max(0, Number(nextVol) || 0));
    state.meta.volume = Math.round(clamped * 100) / 100;
    if (state.meta.volume > 0 && state.meta.muted) {
      state.meta.muted = false;
    }
    save();
    return state.meta.volume;
  }

  function setMouseSensitivity(nextSens) {
    const clamped = Math.min(2.5, Math.max(0.4, Number(nextSens) || 1.0));
    state.meta.mouseSensitivity = Math.round(clamped * 100) / 100;
    save();
    return state.meta.mouseSensitivity;
  }

  function tickTimer(dt) {
    if (state.phase !== 'playing' || dt <= 0) {
      return { expired: false };
    }
    state.run.elapsed += dt;
    state.run.tierRampTimer += dt;
    if (state.run.goldCaseTimer > 0) {
      state.run.goldCaseTimer = Math.max(0, state.run.goldCaseTimer - dt);
    }
    if (state.run.turboActiveTimer > 0) {
      state.run.turboActiveTimer = Math.max(0, state.run.turboActiveTimer - dt);
    }
    if (state.run.turboCooldown > 0) {
      state.run.turboCooldown = Math.max(0, state.run.turboCooldown - dt);
    }
    // Im Endlos-Modus läuft kein Polizei-Countdown mehr – der Spieler beendet den Run selbst!
    if (state.run.endlessContinued) {
      return { expired: false };
    }
    state.run.timeRemaining = Math.max(0, state.run.timeRemaining - dt);
    if (state.run.timeRemaining <= 0) {
      finishRunToPrestige('police');
      return { expired: true };
    }
    return { expired: false };
  }

  function finishRunToPrestige(context = 'police') {
    const earned = calculateKronkorken(state.run.runSpent);
    state.run.lastKronkorkenEarned = earned;
    state.meta.kronkorken += earned;
    state.meta.totalLifetimeSpent += state.run.runSpent;
    if (state.run.runSpent > state.meta.bestRunSpent) {
      state.meta.bestRunSpent = state.run.runSpent;
    }
    state.meta.runNumber += 1;
    state.skilltreeContext = context;
    state.phase = 'prestige';
    save();
    return { kronkorkenEarned: earned };
  }

  function setSkilltreeContext(context) {
    if (context === 'police' || context === 'terminal' || context === 'title' || context === 'victory') {
      state.skilltreeContext = context;
    }
  }

  function continueEndlessAfterVictory() {
    state.run.endlessContinued = true;
    state.phase = 'playing';
  }

  function toggleMute() {
    state.meta.muted = !state.meta.muted;
    save();
    return state.meta.muted;
  }

  function setTheme(nextTheme) {
    if (nextTheme !== 'dark' && nextTheme !== 'light' && nextTheme !== 'system') {
      return state.meta.theme;
    }
    state.meta.theme = nextTheme;
    save();
    return state.meta.theme;
  }

  function toggleHighQuality() {
    state.meta.highQuality = !state.meta.highQuality;
    save();
    return state.meta.highQuality;
  }

  function setFpsLimit(nextLimit) {
    if (nextLimit !== 30 && nextLimit !== 60 && nextLimit !== 0) {
      return state.meta.fpsLimit;
    }
    state.meta.fpsLimit = nextLimit;
    save();
    return state.meta.fpsLimit;
  }

  load();

  return {
    get meta() {
      return state.meta;
    },
    get run() {
      return state.run;
    },
    get phase() {
      return state.phase;
    },
    get skilltreeContext() {
      return state.skilltreeContext;
    },
    get tamperDetected() {
      return state.tamperDetected;
    },
    getBuffs,
    setPhase(nextPhase) {
      state.phase = nextPhase;
    },
    setSkilltreeContext,
    load,
    save,
    resetSave,
    startNewRun,
    markIntroSeen,
    pickupCash,
    spendCashAtShop,
    spendBotCashAtShop,
    spendAutomationCash,
    autoUnloadAtBelt,
    autoUnloadAtElevator,
    triggerGoldCaseDrop,
    activateTurboSkill,
    spinSecretSlotmachine,
    buyPermUpgrade,
    buyMaxPermUpgrade,
    respecPermUpgrades,
    setBotName,
    setVolume,
    setMouseSensitivity,
    setTheme,
    tickTimer,
    finishRunToPrestige,
    continueEndlessAfterVictory,
    toggleMute,
    toggleHighQuality,
    setFpsLimit,
  };
}
