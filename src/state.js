import {
  CASHBACK_RATE,
  DEFAULT_BOT_NAMES,
  GAMBA_DURATION,
  GOAL_AMOUNT,
  PERM_UPGRADES,
  PERM_UPGRADE_IDS,
  RUN_UPGRADES,
  SHOPS,
  TURBO_COOLDOWN,
  TURBO_DURATION,
  calculateHype,
  calculateTotalInvestedHype,
  getAutomationStats,
  getMaxCapacity,
  getPermUpgradeCost,
  getPickupRate,
  getRunDuration,
  getRunUpgradeCost,
  getShopById,
  getShopSpendRate,
  isPermUpgradeUnlocked,
  isShopUnlocked,
} from './economy.js';

export const STORAGE_KEY = 'mall_50b_save_v1';

function createDefaultPermUpgrades() {
  return {
    autoInteract: 0,
    mobileBanking: 0,
    policeDelay: 0,
    billSize: 0,
    gambaDrops: 0,
    startCapacity: 0,
    turboSkill: 0,
    bots: 0,
    logisticsSpeed: 0,
    logisticsCapacity: 0,
  };
}

function createDefaultMeta() {
  return {
    version: 2,
    hype: 0,
    runNumber: 1,
    bestRunSpent: 0,
    totalLifetimeSpent: 0,
    victories: 0,
    bestVictorySeconds: null,
    muted: false,
    highQuality: true,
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
    cashback: 0,
    botSpent: 0,
    automationSpent: 0,
    unlockedShopIds: ['kiosk'],
    victoryTriggered: false,
    victoryIsNewPB: false,
    endlessContinued: false,
    lastHypeEarned: 0,
    // Active Escalation Buffs (v2.0)
    gambaTimer: 0,
    gambaPickups: 0,
    turboActiveTimer: 0,
    turboCooldown: 0,
    runUpgrades: {
      capacity: 0,
      speed: 0,
      checkout: 0,
      automation: 0,
    },
  };
}

function sanitizeBotNames(rawNames) {
  const result = [...DEFAULT_BOT_NAMES];
  if (!Array.isArray(rawNames)) return result;
  for (let i = 0; i < result.length; i++) {
    const val = rawNames[i];
    if (typeof val === 'string') {
      const cleaned = val.trim().slice(0, 20);
      if (cleaned.length > 0) result[i] = cleaned;
    }
  }
  return result;
}

function sanitizeMeta(raw) {
  const defaults = createDefaultMeta();
  if (!raw || typeof raw !== 'object') return defaults;

  const num = (v, fallback = 0) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : fallback;
  const int = (v, fallback = 0) => Math.floor(num(v, fallback));

  const perm = raw.permUpgrades && typeof raw.permUpgrades === 'object' ? raw.permUpgrades : {};
  const permUpgrades = createDefaultPermUpgrades();
  for (const id of PERM_UPGRADE_IDS) {
    const maxLv = PERM_UPGRADES[id].maxLevel;
    permUpgrades[id] = Math.min(maxLv, int(perm[id], 0));
  }

  return {
    version: 2,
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
    introSeen: Boolean(raw.introSeen),
    botNames: sanitizeBotNames(raw.botNames),
    permUpgrades,
  };
}

export function createGameState(storage = globalThis.localStorage ?? null) {
  const state = {
    meta: createDefaultMeta(),
    run: null,
    // 'title' | 'intro' | 'playing' | 'paused' | 'upgrades' | 'prestige' | 'outro' | 'victory'
    phase: 'title',
  };

  function getBuffs() {
    return {
      gambaTimer: state.run?.gambaTimer ?? 0,
      turboActiveTimer: state.run?.turboActiveTimer ?? 0,
    };
  }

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

    const rate = getShopSpendRate(shop, state.run.runUpgrades, getBuffs());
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
      state.run.runUpgrades,
      state.run.runSpent,
      getBuffs(),
    );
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
    const stats = getAutomationStats(
      state.meta.permUpgrades,
      state.run.runUpgrades,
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

  function triggerGambaDrop() {
    state.run.gambaTimer = GAMBA_DURATION;
    state.run.gambaPickups += 1;
    return { duration: GAMBA_DURATION };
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

    if (!isPermUpgradeUnlocked(upgradeId, state.meta.permUpgrades)) {
      return { ok: false, reason: 'prerequisite_locked', parentId: def.parentId };
    }

    const level = state.meta.permUpgrades[upgradeId] ?? 0;
    if (level >= def.maxLevel) return { ok: false, reason: 'max_level' };

    const cost = getPermUpgradeCost(upgradeId, level);
    if (state.meta.hype < cost) return { ok: false, reason: 'insufficient_hype', cost };

    state.meta.hype -= cost;
    state.meta.permUpgrades[upgradeId] = level + 1;
    save();
    return { ok: true, newLevel: level + 1, cost };
  }

  function respecPermUpgrades() {
    const refunded = calculateTotalInvestedHype(state.meta.permUpgrades);
    if (refunded <= 0) return { ok: false, refunded: 0 };
    state.meta.hype += refunded;
    state.meta.permUpgrades = createDefaultPermUpgrades();
    save();
    return { ok: true, refunded };
  }

  function setBotName(index, nextName) {
    if (index < 0 || index >= DEFAULT_BOT_NAMES.length) return false;
    const cleaned = typeof nextName === 'string' ? nextName.trim().slice(0, 20) : '';
    state.meta.botNames[index] = cleaned || DEFAULT_BOT_NAMES[index];
    save();
    return true;
  }

  function tickTimer(dt) {
    if (state.phase !== 'playing' || dt <= 0) {
      return { expired: false };
    }
    state.run.elapsed += dt;
    state.run.timeRemaining = Math.max(0, state.run.timeRemaining - dt);
    if (state.run.gambaTimer > 0) {
      state.run.gambaTimer = Math.max(0, state.run.gambaTimer - dt);
    }
    if (state.run.turboActiveTimer > 0) {
      state.run.turboActiveTimer = Math.max(0, state.run.turboActiveTimer - dt);
    }
    if (state.run.turboCooldown > 0) {
      state.run.turboCooldown = Math.max(0, state.run.turboCooldown - dt);
    }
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
    getBuffs,
    setPhase(nextPhase) {
      state.phase = nextPhase;
    },
    load,
    save,
    resetSave,
    startNewRun,
    markIntroSeen,
    pickupCash,
    spendCashAtShop,
    spendBotCashAtShop,
    spendAutomationCash,
    autoUnloadAtElevator,
    triggerGambaDrop,
    activateTurboSkill,
    buyRunUpgrade,
    buyPermUpgrade,
    respecPermUpgrades,
    setBotName,
    tickTimer,
    finishRunToPrestige,
    continueEndlessAfterVictory,
    toggleMute,
    toggleHighQuality,
  };
}
