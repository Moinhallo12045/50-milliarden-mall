import {
  CASHBACK_RATE,
  GOAL_AMOUNT,
  PERM_UPGRADES,
  RUN_UPGRADES,
  SHOPS,
  calculateHype,
  getAutomationStats,
  getMaxCapacity,
  getPermUpgradeCost,
  getPickupRate,
  getRunDuration,
  getRunUpgradeCost,
  getShopById,
  getShopSpendRate,
  isShopUnlocked,
} from './economy.js';

export const STORAGE_KEY = 'mall_50b_save_v1';

function createDefaultMeta() {
  return {
    version: 1,
    hype: 0,
    runNumber: 1,
    bestRunSpent: 0,
    totalLifetimeSpent: 0,
    victories: 0,
    bestVictorySeconds: null,
    muted: false,
    highQuality: true,
    permUpgrades: {
      billSize: 0,
      policeDelay: 0,
      startCapacity: 0,
      bots: 0,
      logisticsSpeed: 0,
      logisticsCapacity: 0,
    },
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
    cashback: 0,
    botSpent: 0,
    automationSpent: 0,
    unlockedShopIds: ['kiosk'],
    victoryTriggered: false,
    endlessContinued: false,
    lastHypeEarned: 0,
    runUpgrades: {
      capacity: 0,
      speed: 0,
      checkout: 0,
      automation: 0,
    },
  };
}

function sanitizeMeta(raw) {
  const defaults = createDefaultMeta();
  if (!raw || typeof raw !== 'object') return defaults;

  const num = (v, fallback = 0) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : fallback;
  const int = (v, fallback = 0) => Math.floor(num(v, fallback));

  const perm = raw.permUpgrades && typeof raw.permUpgrades === 'object' ? raw.permUpgrades : {};

  return {
    version: 1,
    hype: int(raw.hype, 0),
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
    highQuality: raw.highQuality === undefined ? true : Boolean(raw.highQuality),
    permUpgrades: {
      billSize: int(perm.billSize, 0),
      policeDelay: int(perm.policeDelay, 0),
      startCapacity: int(perm.startCapacity, 0),
      bots: Math.min(PERM_UPGRADES.bots.maxLevel, int(perm.bots, 0)),
      logisticsSpeed: int(perm.logisticsSpeed, 0),
      logisticsCapacity: int(perm.logisticsCapacity, 0),
    },
  };
}

export function createGameState(storage = globalThis.localStorage ?? null) {
  const state = {
    meta: createDefaultMeta(),
    run: null,
    phase: 'title', // 'title' | 'playing' | 'paused' | 'upgrades' | 'prestige' | 'victory'
  };

  function load() {
    if (!storage) {
      state.meta = createDefaultMeta();
    } else {
      try {
        const raw = storage.getItem(STORAGE_KEY);
        state.meta = raw ? sanitizeMeta(JSON.parse(raw)) : createDefaultMeta();
      } catch {
        state.meta = createDefaultMeta();
      }
    }
    state.run = createRunState(state.meta);
    return state.meta;
  }

  function save() {
    if (!storage) return false;
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(state.meta));
      return true;
    } catch {
      return false;
    }
  }

  function resetSave() {
    if (storage) {
      try {
        storage.removeItem(STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
    }
    state.meta = createDefaultMeta();
    state.run = createRunState(state.meta);
    state.phase = 'title';
  }

  function startNewRun() {
    state.run = createRunState(state.meta);
    state.phase = 'playing';
    return state.run;
  }

  function applySpentAmount(spent) {
    if (spent <= 0) {
      return { spent: 0, newlyUnlocked: [], triggeredVictory: false };
    }

    state.run.runSpent += spent;
    state.run.cashback += spent * CASHBACK_RATE;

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

    let triggeredVictory = false;
    if (!state.run.victoryTriggered && state.run.runSpent >= GOAL_AMOUNT) {
      state.run.victoryTriggered = true;
      state.meta.victories += 1;
      if (
        state.meta.bestVictorySeconds === null ||
        state.run.elapsed < state.meta.bestVictorySeconds
      ) {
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
    const maxCap = getMaxCapacity(state.meta.permUpgrades, state.run.runUpgrades);
    const missing = Math.max(0, maxCap - state.run.carriedCash);
    if (missing <= 0) return 0;

    const rate = getPickupRate(state.meta.permUpgrades, state.run.runUpgrades);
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

    const rate = getShopSpendRate(shop, state.run.runUpgrades);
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
    const stats = getAutomationStats(state.meta.permUpgrades, state.run.runUpgrades, state.run.runSpent);
    if (!stats.beltsActive || stats.throughputPerSec <= 0) {
      return { spent: 0, targetShop: stats.targetShop, newlyUnlocked: [], triggeredVictory: false };
    }
    const amount = stats.throughputPerSec * dt;
    state.run.automationSpent += amount;
    const res = applySpentAmount(amount);
    return { ...res, targetShop: stats.targetShop };
  }

  function autoUnloadAtElevator(dt) {
    if (dt <= 0 || state.run.carriedCash <= 0) {
      return { spent: 0, targetShop: null, newlyUnlocked: [], triggeredVictory: false };
    }
    const stats = getAutomationStats(state.meta.permUpgrades, state.run.runUpgrades, state.run.runSpent);
    if (!stats.elevatorActive || stats.autoUnloadRate <= 0) {
      return { spent: 0, targetShop: stats.targetShop, newlyUnlocked: [], triggeredVictory: false };
    }
    const spent = Math.min(state.run.carriedCash, stats.autoUnloadRate * dt);
    state.run.carriedCash = Math.max(0, state.run.carriedCash - spent);
    const res = applySpentAmount(spent);
    return { ...res, targetShop: stats.targetShop };
  }

  function buyRunUpgrade(upgradeId) {
    const def = RUN_UPGRADES[upgradeId];
    if (!def) return { ok: false, reason: 'unknown' };

    const level = state.run.runUpgrades[upgradeId] ?? 0;
    if (level >= def.maxLevel) return { ok: false, reason: 'max_level' };

    const cost = getRunUpgradeCost(upgradeId, level);
    if (state.run.cashback + 1e-6 < cost) return { ok: false, reason: 'insufficient_funds', cost };

    state.run.cashback = Math.max(0, state.run.cashback - cost);
    state.run.runUpgrades[upgradeId] = level + 1;
    return { ok: true, newLevel: level + 1, cost };
  }

  function buyPermUpgrade(upgradeId) {
    const def = PERM_UPGRADES[upgradeId];
    if (!def) return { ok: false, reason: 'unknown' };

    const level = state.meta.permUpgrades[upgradeId] ?? 0;
    if (level >= def.maxLevel) return { ok: false, reason: 'max_level' };

    const cost = getPermUpgradeCost(upgradeId, level);
    if (state.meta.hype < cost) return { ok: false, reason: 'insufficient_hype', cost };

    state.meta.hype -= cost;
    state.meta.permUpgrades[upgradeId] = level + 1;
    save();
    return { ok: true, newLevel: level + 1, cost };
  }

  function tickTimer(dt) {
    if (state.phase !== 'playing' || dt <= 0) {
      return { expired: false };
    }
    state.run.elapsed += dt;
    state.run.timeRemaining = Math.max(0, state.run.timeRemaining - dt);
    if (state.run.timeRemaining <= 0) {
      finishRunToPrestige();
      return { expired: true };
    }
    return { expired: false };
  }

  function finishRunToPrestige() {
    const hypeEarned = calculateHype(state.run.runSpent);
    state.run.lastHypeEarned = hypeEarned;
    state.meta.hype += hypeEarned;
    state.meta.totalLifetimeSpent += state.run.runSpent;
    if (state.run.runSpent > state.meta.bestRunSpent) {
      state.meta.bestRunSpent = state.run.runSpent;
    }
    state.meta.runNumber += 1;
    state.phase = 'prestige';
    save();
    return { hypeEarned };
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

  function toggleHighQuality() {
    state.meta.highQuality = !state.meta.highQuality;
    save();
    return state.meta.highQuality;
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
    setPhase(nextPhase) {
      state.phase = nextPhase;
    },
    load,
    save,
    resetSave,
    startNewRun,
    pickupCash,
    spendCashAtShop,
    spendBotCashAtShop,
    spendAutomationCash,
    autoUnloadAtElevator,
    buyRunUpgrade,
    buyPermUpgrade,
    tickTimer,
    finishRunToPrestige,
    continueEndlessAfterVictory,
    toggleMute,
    toggleHighQuality,
  };
}
