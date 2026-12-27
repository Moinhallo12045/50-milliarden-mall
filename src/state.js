import {
  AUTOMATION_STARTUP_RAMP_SEC,
  BILL_TIERS,
  BOT_ROLE_IDS,
  DEFAULT_BOT_NAMES,
  DEFAULT_BOT_ROLES,
  FIRST_TIME_EVENT_IDS,
  GOAL_AMOUNT,
  LEGACY_KIOSK_STAGE1_BASE_COST,
  LEGACY_START_UPGRADE_MAP,
  LEGACY_V4_UPGRADE_DEFS,
  LOCKED_FIRST_BOT_NAME,
  MALL_PHANTOM_DELAY_BONUS,
  MALL_RELICS,
  MALL_RELIC_IDS,
  OG_SHOP_IDS,
  PERM_UPGRADES,
  PERM_UPGRADE_IDS,
  POLICE_DELAY_PER_LEVEL,
  RELIC_FIRST_FIND_KK,
  SECRET_DEAL_MIN_CASHBACK,
  SECRET_DEAL_MIN_RUN_SPENT,
  SHOPS,
  SHOP_AUTO_MAX_LEVEL,
  SHOP_AUTO_STAGE_DEFS,
  SLOT_MAX_SPINS_PER_RUN,
  SLOT_MIN_BET,
  SPEZI_HYPE_DURATION,
  TRAFFIC_JAM_DELAY_PER_LEVEL,
  calculateKronkorken,
  calculateLegacyV4Invested,
  calculateMaxAffordableUpgrade,
  calculateTotalInvested,
  createDefaultShopAutomation,
  getAutomationStats,
  getCashbackRate,
  getEffectiveBillTier,
  getFlashSaleConfig,
  getGoldCaseConfig,
  getActiveCarrierType,
  getEffectiveCarryCapacity,
  getMaxCapacity,
  getNextLockedShop,
  getPermUpgradeCost,
  getPickupRate,
  getRunDuration,
  getShopAutoStageCost,
  getShopAutoStageMaxLevel,
  getFunnelBufferCapacity,
  getFunnelUnloadRate,
  getShopBufferCapacity,
  getShopBuyMachineRate,
  getShopById,
  getShopFullAutoRate,
  getShopSpendRate,
  getSkillParentIds,
  getTurboConfig,
  getUpgradeCost,
  hasCrewControl,
  getFunnelFeederShare,
  getTotalBotCount,
  isPermUpgradeUnlocked,
  isShopAutoStageUnlocked,
  isShopUnlocked,
  rollSlotOutcome,
} from './economy.js';

export const STORAGE_KEY = 'mall_50b_save_v1';
export const SETTINGS_STORAGE_KEY = 'mall_50b_settings_v1';
export const SAVE_SLOT_COUNT = 3;
export const SLOT_STORAGE_KEYS = [
  STORAGE_KEY,
  'mall_50b_save_slot2_v1',
  'mall_50b_save_slot3_v1',
];

export function getSlotStorageKey(slotIndex = 0) {
  const idx = clampSlotIndex(slotIndex);
  return SLOT_STORAGE_KEYS[idx];
}

function clampSlotIndex(slotIndex) {
  const n = Math.floor(Number(slotIndex));
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(SAVE_SLOT_COUNT - 1, n);
}

// Deterministischer Integritäts-Schlüssel & Multi-Round-Hash (erkennt manuelles Editieren im localStorage)
const INTEGRITY_SALT = '50MrdMall::Huebenthaler::Kronkorken::v3#91a7c4';

const MAX_CANONICAL_DEPTH = 12;
const MAX_SAFE_SAVE_NUMBER = 1e18;

const LEGACY_V4_PARENTS = {
  mobileBanking: 'autoInteract',
  goldCaseDrops: 'billSize',
  turboSkill: 'capacity',
  logisticsSpeed: 'automation',
  logisticsCapacity: 'automation',
};

const VALID_SHOP_IDS = new Set(SHOPS.map((s) => s.id));
const VALID_RELIC_IDS = new Set(MALL_RELIC_IDS);
const VALID_EVENT_IDS = new Set(FIRST_TIME_EVENT_IDS);
const VALID_BOT_ROLES = new Set(BOT_ROLE_IDS);

function createDefaultGlobalSettings() {
  return {
    muted: false,
    volume: 0.75,
    mouseSensitivity: 1.0,
    graphicsQuality: 'high', // 'low' | 'high' | 'ultra'
    highQuality: true,
    fpsLimit: 60, // 30 | 60 | 0 (Unbegrenzt)
    theme: 'dark', // 'dark' | 'light' | 'system'
    inputMode: 'auto', // 'auto' | 'desktop' | 'touch'
    activeSlot: 0,
  };
}

function sanitizeGlobalSettings(raw) {
  const defaults = createDefaultGlobalSettings();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return defaults;
  const clamp = (v, min, max, fallback) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
  const validTheme =
    raw.theme === 'light' || raw.theme === 'system' || raw.theme === 'dark' ? raw.theme : 'dark';
  const validFpsLimit =
    raw.fpsLimit === 30 || raw.fpsLimit === 0 || raw.fpsLimit === 60 ? raw.fpsLimit : 60;
  const fallbackHigh = raw.highQuality === undefined ? true : Boolean(raw.highQuality);
  const validGraphicsQuality =
    raw.graphicsQuality === 'low' ||
    raw.graphicsQuality === 'high' ||
    raw.graphicsQuality === 'ultra'
      ? raw.graphicsQuality
      : fallbackHigh
        ? 'high'
        : 'low';
  const validInputMode =
    raw.inputMode === 'desktop' || raw.inputMode === 'touch' || raw.inputMode === 'auto'
      ? raw.inputMode
      : 'auto';
  return {
    muted: Boolean(raw.muted),
    volume: Math.round(clamp(raw.volume, 0, 1, 0.75) * 100) / 100,
    mouseSensitivity: Math.round(clamp(raw.mouseSensitivity, 0.4, 2.5, 1.0) * 100) / 100,
    graphicsQuality: validGraphicsQuality,
    highQuality: validGraphicsQuality !== 'low',
    fpsLimit: validFpsLimit,
    theme: validTheme,
    inputMode: validInputMode,
    activeSlot: clampSlotIndex(raw.activeSlot ?? 0),
  };
}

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

export function createDefaultPermUpgrades() {
  const result = {};
  for (const id of PERM_UPGRADE_IDS) {
    result[id] = 0;
  }
  return result;
}

function createDefaultMeta(settings = createDefaultGlobalSettings()) {
  return {
    version: 10,
    kronkorken: 0,
    cashback: 0,
    runNumber: 1,
    bestRunSpent: 0,
    totalLifetimeSpent: 0,
    victories: 0,
    bestVictorySeconds: null,
    muted: settings.muted,
    volume: settings.volume,
    mouseSensitivity: settings.mouseSensitivity,
    graphicsQuality: settings.graphicsQuality,
    highQuality: settings.highQuality,
    fpsLimit: settings.fpsLimit,
    theme: settings.theme,
    inputMode: settings.inputMode,
    introSeen: false,
    botNames: [...DEFAULT_BOT_NAMES],
    botRoles: [...DEFAULT_BOT_ROLES],
    permUpgrades: createDefaultPermUpgrades(),
    shopAutomation: createDefaultShopAutomation(),
    // Sammel-Buch, Geheimnisse, Erst-Events & 2. Ending
    foundRelics: [],
    discoveredShopIds: ['kiosk'],
    highestBillTier: 0,
    flashSalesClaimed: 0,
    totalSlotSpins: 0,
    secretEndingUnlocked: false,
    seenEvents: [],
  };
}

function createEmptyShopBuffers() {
  const buffers = {};
  for (const shop of SHOPS) {
    buffers[shop.id] = 0;
  }
  return buffers;
}

function calculateShopAutomationInvested(shopAutomation) {
  let cashback = 0;
  if (!shopAutomation) return 0;
  for (const shop of SHOPS) {
    const entry = shopAutomation[shop.id];
    if (!entry) continue;
    for (const stage of [1, 2, 3, 4]) {
      const key = SHOP_AUTO_STAGE_DEFS[stage].key;
      const maxLv = getShopAutoStageMaxLevel(stage);
      const lv = Math.max(0, Math.min(maxLv, Math.floor(entry[key] ?? 0)));
      for (let i = 0; i < lv; i++) {
        cashback += getShopAutoStageCost(shop.id, stage, i);
      }
    }
  }
  return cashback;
}

function sanitizeShopAutomation(rawAuto, permUpgrades, intFn) {
  const out = createDefaultShopAutomation();
  let refundedStage1Cashback = 0;
  const hasEG = (permUpgrades?.conveyorEG ?? 0) >= 1;
  const hasOG = hasEG && (permUpgrades?.moneyElevator ?? 0) >= 1;
  const hasFull = hasOG && (permUpgrades?.fullAutomation ?? 0) >= 1;
  if (!rawAuto || typeof rawAuto !== 'object' || Array.isArray(rawAuto)) {
    if (hasEG) out.kiosk.stage1Level = 1;
    return { shopAutomation: out, refundedStage1Cashback };
  }
  const maxS1 = getShopAutoStageMaxLevel(1);
  const maxBuf = getShopAutoStageMaxLevel(4);
  const maxS2 = getShopAutoStageMaxLevel(2);
  const maxS3 = getShopAutoStageMaxLevel(3);

  for (const shop of SHOPS) {
    const src = rawAuto[shop.id];
    if (!src || typeof src !== 'object') {
      if (shop.id === 'kiosk' && hasEG) {
        out.kiosk.stage1Level = 1;
      }
      continue;
    }
    const floorOk = shop.floor === 1 ? hasEG : hasOG;
    const rawS1 = floorOk ? Math.min(SHOP_AUTO_MAX_LEVEL, intFn(src.stage1Level, 0)) : 0;
    if (rawS1 > maxS1) {
      for (let lv = maxS1; lv < rawS1; lv++) {
        refundedStage1Cashback +=
          shop.id === 'kiosk'
            ? getUpgradeCost(LEGACY_KIOSK_STAGE1_BASE_COST, 2.25, lv)
            : getShopAutoStageCost(shop.id, 1, lv);
      }
    }
    const s1 = shop.id === 'kiosk' && hasEG ? 1 : Math.min(maxS1, rawS1);
    const bufLv = s1 >= 1 ? Math.min(maxBuf, intFn(src.bufferLevel, 0)) : 0;
    const s2 = s1 >= 1 ? Math.min(maxS2, intFn(src.stage2Level, 0)) : 0;
    const s3 = s2 >= 1 && hasFull ? Math.min(maxS3, intFn(src.stage3Level, 0)) : 0;
    out[shop.id] = { stage1Level: s1, bufferLevel: bufLv, stage2Level: s2, stage3Level: s3 };
  }
  if (hasEG) {
    out.kiosk.stage1Level = Math.max(1, out.kiosk.stage1Level);
  }
  return { shopAutomation: out, refundedStage1Cashback };
}

function isMetaEmpty(meta) {
  if (!meta) return true;
  const hasAnyUpgrade = PERM_UPGRADE_IDS.some((id) => (meta.permUpgrades?.[id] ?? 0) > 0);
  const hasAnyShopAuto = SHOPS.some((s) => (meta.shopAutomation?.[s.id]?.stage1Level ?? 0) > 0);
  return (
    meta.runNumber <= 1 &&
    meta.kronkorken <= 0 &&
    meta.cashback <= 0 &&
    meta.bestRunSpent <= 0 &&
    meta.totalLifetimeSpent <= 0 &&
    meta.victories <= 0 &&
    !meta.introSeen &&
    !meta.secretEndingUnlocked &&
    (meta.foundRelics?.length ?? 0) === 0 &&
    (meta.totalSlotSpins ?? 0) === 0 &&
    (meta.flashSalesClaimed ?? 0) === 0 &&
    (meta.seenEvents?.length ?? 0) === 0 &&
    !hasAnyUpgrade &&
    !hasAnyShopAuto
  );
}

function createRunState(meta) {
  const duration = getRunDuration(meta.permUpgrades);
  return {
    timeRemaining: duration,
    totalDuration: duration,
    elapsed: 0,
    carriedCash: 0,
    parkedCarrier: null,
    funnelBuffer: 0,
    shopBuffers: createEmptyShopBuffers(),
    runSpent: 0,
    botSpent: 0,
    automationSpent: 0,
    runCashbackEarned: 0,
    unlockedShopIds: ['kiosk'],
    policeChaseActive: false,
    policeChaseElapsed: 0,
    policeReinforcementCount: 0,
    victoryTriggered: false,
    victoryIsNewPB: false,
    secretEndingTriggered: false,
    endlessContinued: false,
    lastKronkorkenEarned: 0,
    slotKronkorkenEarned: 0,
    slotSpins: 0,
    // Aktive Buffs (Goldkoffer, [Q]-Turbo, VIP-Flash-Sale, Thomas' Spezi-Hype) & Anlauf-Tracker
    goldCaseTimer: 0,
    goldCasePickups: 0,
    turboActiveTimer: 0,
    turboCooldown: 0,
    flashSaleShopId: null,
    flashSaleTimer: 0,
    flashSaleBonusClaimed: false,
    speziHypeTimer: 0,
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
  result[0] = LOCKED_FIRST_BOT_NAME;
  return result;
}

function sanitizeBotRoles(rawRoles) {
  const result = [...DEFAULT_BOT_ROLES];
  if (Array.isArray(rawRoles)) {
    for (let i = 0; i < result.length; i++) {
      const val = rawRoles[i];
      if (typeof val === 'string' && VALID_BOT_ROLES.has(val)) {
        result[i] = val;
      }
    }
  }
  return result;
}

function sanitizeStringList(rawList, allowedSet, fallback = []) {
  const out = [...fallback];
  if (Array.isArray(rawList)) {
    for (const item of rawList) {
      if (typeof item === 'string' && allowedSet.has(item) && !out.includes(item)) {
        out.push(item);
      }
    }
  }
  return out;
}

/**
 * Best-Effort-Migration von v3/v4-Spielständen (14 Knoten) auf den tiefen Skilltree (38 Knoten).
 */
function migrateLegacyPermUpgrades(rawPerm, rawCashback, rawKronkorken, intFn) {
  const legacyKeyForNewId = {};
  for (const [legacyKey, v4Id] of Object.entries(LEGACY_START_UPGRADE_MAP)) {
    legacyKeyForNewId[v4Id] = legacyKey;
  }

  const v4Perm = {};
  let hadAnyLegacyUpgrade = false;
  for (const [id, def] of Object.entries(LEGACY_V4_UPGRADE_DEFS)) {
    let rawVal = rawPerm[id];
    if (rawVal === undefined && id === 'goldCaseDrops') {
      rawVal = rawPerm.gambaDrops;
    }
    if (rawVal === undefined && legacyKeyForNewId[id]) {
      rawVal = rawPerm[legacyKeyForNewId[id]];
    }
    const clamped = Math.min(def.maxLevel, intFn(rawVal, 0));
    v4Perm[id] = clamped;
    if (clamped > 0) hadAnyLegacyUpgrade = true;
  }

  for (const [childId, parentId] of Object.entries(LEGACY_V4_PARENTS)) {
    if (v4Perm[childId] > 0 && (v4Perm[parentId] ?? 0) < 1) {
      v4Perm[childId] = 0;
    }
  }

  const oldInvested = calculateLegacyV4Invested(v4Perm);
  let budgetCB = rawCashback + oldInvested.cashback;
  let budgetKK = rawKronkorken + oldInvested.kronkorken;

  const permUpgrades = createDefaultPermUpgrades();

  const desiredPlan = [
    ['speed', Math.min(4, Math.max(v4Perm.speed, v4Perm.autoInteract || v4Perm.policeDelay ? 1 : 0))],
    ['autoInteract', v4Perm.autoInteract >= 1 ? 1 : 0],
    ['mobileBanking', v4Perm.mobileBanking >= 1 ? 1 : 0],
    [
      'sprintShoes',
      v4Perm.speed > 4
        ? Math.min(4, Math.ceil((v4Perm.speed - 4) / 4))
        : v4Perm.policeDelay >= 1
          ? 1
          : 0,
    ],
    ['policeDelay', Math.min(4, v4Perm.policeDelay)],
    ['trafficJam', v4Perm.policeDelay > 4 ? Math.min(3, Math.ceil((v4Perm.policeDelay - 4) / 2.5)) : 0],

    ['checkout', Math.min(4, Math.max(v4Perm.checkout, v4Perm.billSize ? 1 : 0))],
    ['billSize', Math.min(5, v4Perm.billSize)],
    ['goldCaseDrops', v4Perm.goldCaseDrops >= 1 ? 1 : 0],
    ['vipBills', v4Perm.billSize > 5 ? Math.min(5, Math.ceil((v4Perm.billSize - 5) / 2.2)) : 0],
    ['expressScanner', v4Perm.checkout > 4 ? Math.min(4, Math.ceil((v4Perm.checkout - 4) / 3)) : 0],
    ['cashbackCard', v4Perm.checkout > 14 ? Math.min(3, Math.ceil((v4Perm.checkout - 14) / 3)) : 0],
    ['vipCheckout', v4Perm.checkout > 18 ? Math.min(3, Math.ceil((v4Perm.checkout - 18) / 2)) : 0],

    ['capacity', Math.min(5, Math.max(v4Perm.capacity, v4Perm.pickup || v4Perm.turboSkill ? 1 : 0))],
    ['pickup', Math.min(5, Math.max(v4Perm.pickup, v4Perm.turboSkill ? 1 : 0))],
    ['turboSkill', v4Perm.turboSkill >= 1 ? 1 : 0],
    ['bulkScoop', v4Perm.pickup > 5 ? Math.min(4, Math.ceil((v4Perm.pickup - 5) / 6)) : 0],
    ['moneyTrolley', v4Perm.capacity > 5 ? Math.min(4, Math.ceil((v4Perm.capacity - 5) / 3)) : 0],
    ['forkliftPallet', v4Perm.capacity > 17 ? Math.min(4, Math.ceil((v4Perm.capacity - 17) / 3)) : 0],

    ['conveyorEG', v4Perm.automation >= 1 || v4Perm.bots >= 1 ? 1 : 0],
    ['escalatorRepair', v4Perm.automation >= 2 ? 1 : 0],
    ['moneyElevator', v4Perm.automation >= 2 ? 1 : 0],
    ['fullAutomation', v4Perm.automation >= 3 ? 1 : 0],
    ['logisticsSpeed', v4Perm.automation >= 3 ? Math.min(5, Math.ceil(v4Perm.logisticsSpeed / 3)) : 0],
    [
      'logisticsCapacity',
      v4Perm.automation >= 3
        ? Math.min(5, Math.ceil(Math.max(v4Perm.logisticsCapacity, Math.max(0, v4Perm.automation - 3)) / 3))
        : 0,
    ],
    ['bots', Math.min(4, v4Perm.bots)],
    ['crewExpansion', v4Perm.bots > 4 ? Math.min(4, Math.ceil((v4Perm.bots - 4) / 2)) : 0],
  ];

  let mappedNodes = 0;
  for (const [id, targetLv] of desiredPlan) {
    const def = PERM_UPGRADES[id];
    if (!def || targetLv <= 0) continue;
    const goal = Math.min(def.maxLevel, targetLv);
    let boughtAny = false;
    while (permUpgrades[id] < goal) {
      if (!isPermUpgradeUnlocked(id, permUpgrades)) break;
      const cost = getPermUpgradeCost(id, permUpgrades[id]);
      if (def.currency === 'cashback') {
        if (budgetCB + 1e-6 < cost) break;
        budgetCB = Math.max(0, budgetCB - cost);
      } else {
        if (budgetKK < cost) break;
        budgetKK -= cost;
      }
      permUpgrades[id] += 1;
      boughtAny = true;
    }
    if (boughtAny) mappedNodes += 1;
  }

  return {
    permUpgrades,
    cashback: Math.min(MAX_SAFE_SAVE_NUMBER, Math.max(0, budgetCB)),
    kronkorken: Math.min(MAX_SAFE_SAVE_NUMBER, Math.max(0, Math.floor(budgetKK))),
    migrationSummary: hadAnyLegacyUpgrade
      ? {
          migrated: true,
          mappedNodes,
          remainingCashback: Math.max(0, Math.floor(budgetCB - rawCashback)),
          remainingKronkorken: Math.max(0, Math.floor(budgetKK - rawKronkorken)),
        }
      : null,
  };
}

function sanitizeMeta(raw) {
  const defaults = createDefaultMeta();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { meta: defaults, migrationSummary: null };
  }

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

  const rawKronkorken = int(raw.kronkorken !== undefined ? raw.kronkorken : raw.hype, 0);
  const rawCashback = num(raw.cashback, 0);

  let permUpgrades;
  let finalCashback = rawCashback;
  let finalKronkorken = rawKronkorken;
  let migrationSummary = null;

  if ((raw.version ?? 0) < 5) {
    const migrated = migrateLegacyPermUpgrades(perm, rawCashback, rawKronkorken, int);
    permUpgrades = migrated.permUpgrades;
    finalCashback = migrated.cashback;
    finalKronkorken = migrated.kronkorken;
    migrationSummary = migrated.migrationSummary;
  } else {
    permUpgrades = createDefaultPermUpgrades();
    for (const id of PERM_UPGRADE_IDS) {
      const maxLv = PERM_UPGRADES[id].maxLevel;
      permUpgrades[id] = Math.min(maxLv, int(perm[id], 0));
    }
  }

  // Skilltree-Abhängigkeiten (`parentId` & Multi-Parent `parentIds`) strikt durchsetzen
  let changed = true;
  let guard = 0;
  while (changed && guard < PERM_UPGRADE_IDS.length) {
    changed = false;
    guard += 1;
    for (const id of PERM_UPGRADE_IDS) {
      if (permUpgrades[id] <= 0) continue;
      const parents = getSkillParentIds(id);
      if (parents.some((pid) => (permUpgrades[pid] ?? 0) < 1)) {
        permUpgrades[id] = 0;
        changed = true;
      }
    }
  }

  const validTheme =
    raw.theme === 'light' || raw.theme === 'system' || raw.theme === 'dark' ? raw.theme : 'dark';
  const validFpsLimit =
    raw.fpsLimit === 30 || raw.fpsLimit === 0 || raw.fpsLimit === 60 ? raw.fpsLimit : 60;

  const bestRunSpent = num(raw.bestRunSpent, 0);
  const defaultDiscoveredShops = SHOPS.filter((s) => bestRunSpent >= s.unlockThreshold).map((s) => s.id);
  const discoveredShopIds = sanitizeStringList(
    raw.discoveredShopIds,
    VALID_SHOP_IDS,
    defaultDiscoveredShops.length > 0 ? defaultDiscoveredShops : ['kiosk'],
  );
  // Bestehende Spielstände mit entdecktem OG-Laden oder Geld-Aufzug behalten die reparierten Rolltreppen
  if (
    (permUpgrades.escalatorRepair ?? 0) < 1 &&
    (OG_SHOP_IDS.some((sid) => discoveredShopIds.includes(sid)) ||
      (permUpgrades.moneyElevator ?? 0) >= 1)
  ) {
    permUpgrades.escalatorRepair = 1;
  }
  const foundRelics = sanitizeStringList(raw.foundRelics, VALID_RELIC_IDS, []);
  const seenEvents = sanitizeStringList(raw.seenEvents, VALID_EVENT_IDS, []);
  const currentBillTier = Math.min(BILL_TIERS.length - 1, getEffectiveBillTier(permUpgrades));
  const highestBillTier = Math.min(
    BILL_TIERS.length - 1,
    Math.max(int(raw.highestBillTier, 0), currentBillTier),
  );

  const validInputMode =
    raw.inputMode === 'desktop' || raw.inputMode === 'touch' || raw.inputMode === 'auto'
      ? raw.inputMode
      : 'auto';
  const { shopAutomation, refundedStage1Cashback } = sanitizeShopAutomation(
    raw.shopAutomation,
    permUpgrades,
    int,
  );
  if ((raw.version ?? 0) < 10 && refundedStage1Cashback > 0) {
    finalCashback = Math.min(MAX_SAFE_SAVE_NUMBER, finalCashback + refundedStage1Cashback);
  }

  const fallbackHighQuality =
    raw.version >= 3 && raw.highQuality !== undefined ? Boolean(raw.highQuality) : true;
  const resolvedGraphicsQuality =
    raw.graphicsQuality === 'low' ||
    raw.graphicsQuality === 'high' ||
    raw.graphicsQuality === 'ultra'
      ? raw.graphicsQuality
      : fallbackHighQuality
        ? 'high'
        : 'low';

  return {
    meta: {
      version: 10,
      kronkorken: finalKronkorken,
      cashback: finalCashback,
      runNumber: Math.max(1, int(raw.runNumber, 1)),
      bestRunSpent,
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
      graphicsQuality: resolvedGraphicsQuality,
      highQuality: resolvedGraphicsQuality !== 'low',
      fpsLimit: validFpsLimit,
      theme: validTheme,
      inputMode: validInputMode,
      introSeen: Boolean(raw.introSeen),
      botNames: sanitizeBotNames(raw.botNames),
      botRoles: sanitizeBotRoles(raw.botRoles),
      permUpgrades,
      shopAutomation,
      foundRelics,
      discoveredShopIds,
      highestBillTier,
      flashSalesClaimed: int(raw.flashSalesClaimed, 0),
      totalSlotSpins: int(raw.totalSlotSpins, 0),
      secretEndingUnlocked: Boolean(raw.secretEndingUnlocked),
      seenEvents,
    },
    migrationSummary,
  };
}

export function createGameState(storage = globalThis.localStorage ?? null) {
  const state = {
    settings: createDefaultGlobalSettings(),
    activeSlot: 0,
    meta: createDefaultMeta(),
    run: null,
    // 'title' | 'intro' | 'playing' | 'paused' | 'upgrades' | 'slotmachine' | 'secretDeal' | 'secretEnding' | 'prestige' | 'victory'
    phase: 'title',
    // Kontext für das Skilltree-Overlay: 'police' | 'terminal' | 'title' | 'victory'
    skilltreeContext: 'police',
    tamperDetected: false,
    migrationSummary: null,
  };

  let runStartMetaSnapshot = null;

  function cloneShopAutomation(src) {
    const out = {};
    for (const [k, v] of Object.entries(src || {})) {
      out[k] = {
        stage1Level: v?.stage1Level ?? 0,
        bufferLevel: v?.bufferLevel ?? 0,
        stage2Level: v?.stage2Level ?? 0,
        stage3Level: v?.stage3Level ?? 0,
      };
    }
    return out;
  }

  function snapshotRunMeta(meta) {
    return {
      cashback: meta.cashback,
      kronkorken: meta.kronkorken,
      permUpgrades: { ...(meta.permUpgrades || {}) },
      shopAutomation: cloneShopAutomation(meta.shopAutomation),
      totalLifetimeSpent: meta.totalLifetimeSpent,
      bestRunSpent: meta.bestRunSpent,
      victories: meta.victories,
      bestVictorySeconds: meta.bestVictorySeconds,
      secretEndingUnlocked: meta.secretEndingUnlocked,
      foundRelics: Array.isArray(meta.foundRelics) ? [...meta.foundRelics] : [],
      discoveredShopIds: Array.isArray(meta.discoveredShopIds) ? [...meta.discoveredShopIds] : ['kiosk'],
      flashSalesClaimed: meta.flashSalesClaimed,
      totalSlotSpins: meta.totalSlotSpins,
    };
  }

  function restoreMetaFromSnapshot(targetMeta, snap) {
    if (!targetMeta || !snap) return;
    targetMeta.cashback = snap.cashback;
    targetMeta.kronkorken = snap.kronkorken;
    targetMeta.permUpgrades = { ...snap.permUpgrades };
    targetMeta.shopAutomation = cloneShopAutomation(snap.shopAutomation);
    targetMeta.totalLifetimeSpent = snap.totalLifetimeSpent;
    targetMeta.bestRunSpent = snap.bestRunSpent;
    targetMeta.victories = snap.victories;
    targetMeta.bestVictorySeconds = snap.bestVictorySeconds;
    targetMeta.secretEndingUnlocked = snap.secretEndingUnlocked;
    targetMeta.foundRelics = [...snap.foundRelics];
    targetMeta.discoveredShopIds = Array.isArray(snap.discoveredShopIds)
      ? [...snap.discoveredShopIds]
      : ['kiosk'];
    targetMeta.flashSalesClaimed = snap.flashSalesClaimed;
    targetMeta.totalSlotSpins = snap.totalSlotSpins;
  }

  function buildMetaForPersistence(meta, slotIndex) {
    if (runStartMetaSnapshot !== null && slotIndex === state.activeSlot) {
      const safe = { ...meta };
      restoreMetaFromSnapshot(safe, runStartMetaSnapshot);
      return safe;
    }
    return meta;
  }

  function applyGlobalSettingsToMeta(meta = state.meta) {
    if (!meta) return;
    meta.muted = state.settings.muted;
    meta.volume = state.settings.volume;
    meta.mouseSensitivity = state.settings.mouseSensitivity;
    meta.graphicsQuality = state.settings.graphicsQuality;
    meta.highQuality = state.settings.highQuality;
    meta.fpsLimit = state.settings.fpsLimit;
    meta.theme = state.settings.theme;
    meta.inputMode = state.settings.inputMode;
  }

  function saveSettings() {
    if (!storage) return false;
    try {
      state.settings.activeSlot = state.activeSlot;
      storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(state.settings));
      return true;
    } catch {
      return false;
    }
  }

  function loadSettings() {
    if (!storage) {
      state.settings = createDefaultGlobalSettings();
      state.activeSlot = 0;
      return false;
    }
    try {
      const rawStr = storage.getItem(SETTINGS_STORAGE_KEY);
      if (!rawStr) {
        state.settings = createDefaultGlobalSettings();
        state.activeSlot = 0;
        return false;
      }
      state.settings = sanitizeGlobalSettings(JSON.parse(rawStr));
      state.activeSlot = state.settings.activeSlot;
      return true;
    } catch {
      state.settings = createDefaultGlobalSettings();
      state.activeSlot = 0;
      return false;
    }
  }

  function readSlotEnvelope(slotIndex) {
    const key = getSlotStorageKey(slotIndex);
    if (!storage) {
      return { exists: false, tampered: false, meta: createDefaultMeta(state.settings), migrationSummary: null, needsResave: false };
    }
    try {
      const rawStr = storage.getItem(key);
      if (!rawStr) {
        return { exists: false, tampered: false, meta: createDefaultMeta(state.settings), migrationSummary: null, needsResave: false };
      }
      const parsed = JSON.parse(rawStr);
      if (parsed && parsed.format === 'mall50b_v3' && parsed.data && typeof parsed.sig === 'string') {
        const { meta: sanitized, migrationSummary } = sanitizeMeta(parsed.data);
        const expectedSig = computeSaveSignature(sanitized);
        // Fälschungssichere Migration von signierten v3/v4/v5/v6-Ständen (prüft Original-Signatur vor Migration!)
        const rawMatchesSig =
          parsed.sig === expectedSig || parsed.sig === computeSaveSignature(parsed.data);
        if (!rawMatchesSig) {
          return {
            exists: true,
            tampered: true,
            meta: createDefaultMeta(state.settings),
            migrationSummary: null,
            needsResave: true,
          };
        }
        return {
          exists: true,
          tampered: false,
          meta: sanitized,
          migrationSummary,
          needsResave: parsed.sig !== expectedSig,
        };
      }
      return {
        exists: true,
        tampered: true,
        meta: createDefaultMeta(state.settings),
        migrationSummary: null,
        needsResave: true,
      };
    } catch {
      return { exists: false, tampered: false, meta: createDefaultMeta(state.settings), migrationSummary: null, needsResave: false };
    }
  }

  function getBuffs() {
    return {
      goldCaseTimer: state.run?.goldCaseTimer ?? 0,
      turboActiveTimer: state.run?.turboActiveTimer ?? 0,
      flashSaleShopId: state.run?.flashSaleShopId ?? null,
      flashSaleTimer: state.run?.flashSaleTimer ?? 0,
      speziHypeTimer: state.run?.speziHypeTimer ?? 0,
    };
  }

  function save(slotIndex = state.activeSlot) {
    if (!storage) return false;
    try {
      applyGlobalSettingsToMeta(state.meta);
      const dataToSave = buildMetaForPersistence(state.meta, slotIndex);
      const envelope = {
        format: 'mall50b_v3',
        data: dataToSave,
        sig: computeSaveSignature(dataToSave),
      };
      storage.setItem(getSlotStorageKey(slotIndex), JSON.stringify(envelope));
      saveSettings();
      return true;
    } catch {
      return false;
    }
  }

  function load(slotIndex = null) {
    const hadStoredSettings = loadSettings();
    if (slotIndex !== null && slotIndex !== undefined) {
      state.activeSlot = clampSlotIndex(slotIndex);
      state.settings.activeSlot = state.activeSlot;
    }
    state.tamperDetected = false;
    state.migrationSummary = null;

    const slotResult = readSlotEnvelope(state.activeSlot);
    if (slotResult.tampered) {
      state.tamperDetected = true;
      state.meta = createDefaultMeta(state.settings);
      save(state.activeSlot);
    } else {
      // Erst-Migration globaler Settings aus bestehendem Legacy-Slot 1, falls noch kein Settings-Key existiert
      if (!hadStoredSettings && slotResult.exists) {
        state.settings = sanitizeGlobalSettings({
          ...slotResult.meta,
          activeSlot: state.activeSlot,
        });
        saveSettings();
      }
      state.meta = slotResult.meta;
      applyGlobalSettingsToMeta(state.meta);
      state.migrationSummary = slotResult.migrationSummary;
      if (slotResult.needsResave) {
        save(state.activeSlot);
      }
    }
    state.run = createRunState(state.meta);
    return state.meta;
  }

  function selectSlot(slotIndex) {
    const nextIdx = clampSlotIndex(slotIndex);
    runStartMetaSnapshot = null;
    state.activeSlot = nextIdx;
    state.settings.activeSlot = nextIdx;
    saveSettings();
    load(nextIdx);
    state.phase = 'title';
    return state.meta;
  }

  function wipeSlot(slotIndex = state.activeSlot) {
    const idx = clampSlotIndex(slotIndex);
    if (storage) {
      try {
        storage.removeItem(getSlotStorageKey(idx));
      } catch {
        // ignore storage errors
      }
    }
    if (idx === state.activeSlot) {
      runStartMetaSnapshot = null;
      state.tamperDetected = false;
      state.migrationSummary = null;
      state.meta = createDefaultMeta(state.settings);
      applyGlobalSettingsToMeta(state.meta);
      state.run = createRunState(state.meta);
      state.phase = 'title';
    }
    saveSettings();
    return true;
  }

  function resetSave() {
    wipeSlot(state.activeSlot);
  }

  function getSlotSummaries() {
    const summaries = [];
    for (let i = 0; i < SAVE_SLOT_COUNT; i++) {
      const isActive = i === state.activeSlot;
      if (isActive) {
        const key = getSlotStorageKey(i);
        const hasStored = Boolean(storage?.getItem?.(key));
        const empty = !hasStored && isMetaEmpty(state.meta);
        summaries.push({
          slotIndex: i,
          label: `Slot ${i + 1}`,
          active: true,
          isEmpty: empty || isMetaEmpty(state.meta),
          runNumber: state.meta.runNumber,
          kronkorken: state.meta.kronkorken,
          cashback: state.meta.cashback,
          victories: state.meta.victories,
          bestRunSpent: state.meta.bestRunSpent,
          bestVictorySeconds: state.meta.bestVictorySeconds,
          foundRelicsCount: state.meta.foundRelics.length,
          secretEndingUnlocked: state.meta.secretEndingUnlocked,
        });
      } else {
        const res = readSlotEnvelope(i);
        const m = res.meta;
        const empty = !res.exists || res.tampered || isMetaEmpty(m);
        summaries.push({
          slotIndex: i,
          label: `Slot ${i + 1}`,
          active: false,
          isEmpty: empty,
          runNumber: empty ? 1 : m.runNumber,
          kronkorken: empty ? 0 : m.kronkorken,
          cashback: empty ? 0 : m.cashback,
          victories: empty ? 0 : m.victories,
          bestRunSpent: empty ? 0 : m.bestRunSpent,
          bestVictorySeconds: empty ? null : m.bestVictorySeconds,
          foundRelicsCount: empty ? 0 : m.foundRelics.length,
          secretEndingUnlocked: empty ? false : m.secretEndingUnlocked,
        });
      }
    }
    return summaries;
  }

  function hasSeenEvent(eventId) {
    return state.meta.seenEvents.includes(eventId);
  }

  function markEventSeen(eventId) {
    if (!VALID_EVENT_IDS.has(eventId)) return false;
    if (state.meta.seenEvents.includes(eventId)) return false;
    state.meta.seenEvents.push(eventId);
    save();
    return true;
  }

  function startNewRun() {
    runStartMetaSnapshot = snapshotRunMeta(state.meta);
    state.run = createRunState(state.meta);
    state.phase = 'playing';
    return state.run;
  }

  function hasActiveUnfinishedRun() {
    return runStartMetaSnapshot !== null;
  }

  function abandonActiveRun() {
    if (runStartMetaSnapshot !== null) {
      restoreMetaFromSnapshot(state.meta, runStartMetaSnapshot);
      runStartMetaSnapshot = null;
    }
    state.run = createRunState(state.meta);
    state.phase = 'title';
    save();
    return { abandoned: true };
  }

  function markIntroSeen() {
    if (!state.meta.introSeen) {
      state.meta.introSeen = true;
      save();
    }
  }

  function applySpentAmount(spent, { inFlashSale = false } = {}) {
    if (spent <= 0) {
      return { spent: 0, newlyUnlocked: [], triggeredVictory: false };
    }

    state.run.runSpent += spent;
    const earnedCashback = spent * getCashbackRate(state.meta.permUpgrades, { inFlashSale });
    state.meta.cashback += earnedCashback;
    state.run.runCashbackEarned += earnedCashback;

    const newlyUnlocked = [];
    for (const shop of SHOPS) {
      if (
        !state.run.unlockedShopIds.includes(shop.id) &&
        isShopUnlocked(shop, state.run.runSpent)
      ) {
        state.run.unlockedShopIds.push(shop.id);
        newlyUnlocked.push(shop);
        if (!state.meta.discoveredShopIds.includes(shop.id)) {
          state.meta.discoveredShopIds.push(shop.id);
        }
      }
    }
    if (newlyUnlocked.length > 0) {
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
      state.run.wonRunUnsettled = true;
      runStartMetaSnapshot = null;
      save();
      triggeredVictory = true;
    }

    return { spent, newlyUnlocked, triggeredVictory };
  }

  function pickupCash(dt) {
    if (dt <= 0) return 0;
    const maxCap = getEffectiveCarryCapacity(
      state.meta.permUpgrades,
      state.run.parkedCarrier?.type ?? null,
    );
    const missing = Math.max(0, maxCap - state.run.carriedCash);
    if (missing <= 0) return 0;

    const rate = getPickupRate(state.meta.permUpgrades);
    const added = Math.min(missing, rate * dt);
    state.run.carriedCash += added;
    return added;
  }

  function parkCarrier({ type, x, y, z, yaw, floor = 1 }) {
    if (!state.run) return { ok: false, reason: 'no_run' };
    if (state.run.parkedCarrier) return { ok: false, reason: 'already_parked' };
    const resolvedType = type || getActiveCarrierType(state.meta.permUpgrades);
    if (!resolvedType) return { ok: false, reason: 'no_carrier' };
    const parkedCash = Math.max(0, state.run.carriedCash ?? 0);
    state.run.parkedCarrier = {
      type: resolvedType,
      x: Number.isFinite(x) ? x : 0,
      y: Number.isFinite(y) ? y : 0,
      z: Number.isFinite(z) ? z : 0,
      yaw: Number.isFinite(yaw) ? yaw : 0,
      floor: floor === 2 ? 2 : 1,
      cash: parkedCash,
    };
    state.run.carriedCash = 0;
    return { ok: true, type: resolvedType, cashStored: parkedCash };
  }

  function pickupParkedCarrier() {
    if (!state.run?.parkedCarrier) return { ok: false, reason: 'none_parked' };
    const { type, cash } = state.run.parkedCarrier;
    const maxCap = getMaxCapacity(state.meta.permUpgrades);
    const recovered = Math.max(0, cash ?? 0);
    state.run.carriedCash = Math.min(maxCap, (state.run.carriedCash ?? 0) + recovered);
    state.run.parkedCarrier = null;
    return { ok: true, type, cashRecovered: recovered };
  }

  function depositCashToShopBuffer(shopId) {
    const shop = getShopById(shopId);
    const perm = state.meta.permUpgrades;
    const empty = { deposited: 0, bufferAfter: 0, bufferCap: 0, bufferFull: false };
    if (!shop || !state.run || !isShopUnlocked(shop, state.run.runSpent)) return empty;
    const hasEG = (perm?.conveyorEG ?? 0) >= 1;
    const floorAllowed = shop.floor === 1 ? hasEG : hasEG && (perm?.moneyElevator ?? 0) >= 1;
    if (!floorAllowed) return empty;
    const auto = state.meta.shopAutomation?.[shopId];
    const s1 = auto?.stage1Level ?? 0;
    if (s1 < 1) return empty;
    const bufLv = auto?.bufferLevel ?? 0;
    const cap = getShopBufferCapacity(shop, s1, perm, bufLv);
    const cur = state.run.shopBuffers?.[shopId] ?? 0;
    const free = Math.max(0, cap - cur);
    const hand = Math.max(0, state.run.carriedCash ?? 0);
    if (free <= 0.001 || hand <= 0.001) {
      return {
        deposited: 0,
        bufferAfter: cur,
        bufferCap: cap,
        bufferFull: free <= 0.001,
      };
    }
    const deposited = Math.min(hand, free);
    state.run.carriedCash = Math.max(0, hand - deposited);
    state.run.shopBuffers[shopId] = cur + deposited;
    const after = state.run.shopBuffers[shopId];
    return {
      deposited,
      bufferAfter: after,
      bufferCap: cap,
      bufferFull: after >= cap - 0.01,
    };
  }

  function isRunActivePhase() {
    return (
      state.phase === 'playing' ||
      state.phase === 'upgrades' ||
      state.phase === 'paused' ||
      state.phase === 'slotmachine' ||
      state.phase === 'secretDeal'
    );
  }

  function spendCashAtShop(shopId, dt) {
    const bufferAmt = state.run.shopBuffers?.[shopId] ?? 0;
    if (dt <= 0 || (state.run.carriedCash <= 0 && bufferAmt <= 0)) {
      return {
        spent: 0,
        spentFromBuffer: 0,
        newlyUnlocked: [],
        triggeredVictory: false,
        flashSaleClaimed: false,
        flashSaleBonusKK: 0,
      };
    }
    const shop = getShopById(shopId);
    if (!shop || !isShopUnlocked(shop, state.run.runSpent)) {
      return {
        spent: 0,
        spentFromBuffer: 0,
        newlyUnlocked: [],
        triggeredVictory: false,
        flashSaleClaimed: false,
        flashSaleBonusKK: 0,
      };
    }

    const inFlashSale =
      state.run.flashSaleTimer > 0 && state.run.flashSaleShopId === shopId;

    const rate = getShopSpendRate(shop, state.meta.permUpgrades, getBuffs(), state.meta);
    const maxSpend = rate * dt;
    // Stufe-1-Puffer am Laden wird beim Kassieren zuerst abgearbeitet, danach das Geld in der Hand!
    const spentFromBuffer = Math.min(bufferAmt, maxSpend);
    if (spentFromBuffer > 0) {
      state.run.shopBuffers[shopId] = Math.max(0, bufferAmt - spentFromBuffer);
    }
    const remainingBudget = Math.max(0, maxSpend - spentFromBuffer);
    const spentFromHand = Math.min(state.run.carriedCash, remainingBudget);
    state.run.carriedCash = Math.max(0, state.run.carriedCash - spentFromHand);
    const spent = spentFromBuffer + spentFromHand;

    // Synergie „Turbo-Kassensturm“: aktives Ausgeben kühlt den [Q]-Turbo doppelt so schnell ab!
    if (spent > 0 && (state.meta.permUpgrades.synTurboRush ?? 0) >= 1 && state.run.turboCooldown > 0) {
      state.run.turboCooldown = Math.max(0, state.run.turboCooldown - dt);
    }

    let flashSaleClaimed = false;
    let flashSaleBonusKK = 0;
    if (spent > 0 && inFlashSale && !state.run.flashSaleBonusClaimed) {
      state.run.flashSaleBonusClaimed = true;
      state.meta.flashSalesClaimed += 1;
      flashSaleClaimed = true;
      const cfg = getFlashSaleConfig(state.meta.permUpgrades);
      if (cfg.bonusKronkorken > 0) {
        flashSaleBonusKK = cfg.bonusKronkorken;
        state.meta.kronkorken += flashSaleBonusKK;
      }
      save();
    }

    const res = applySpentAmount(spent, { inFlashSale });
    return { ...res, spentFromBuffer, flashSaleClaimed, flashSaleBonusKK };
  }

  function spendBotCashAtShop(shopId, amount) {
    if (amount <= 0) {
      return { spent: 0, newlyUnlocked: [], triggeredVictory: false };
    }
    const shop = getShopById(shopId);
    if (!shop || !isShopUnlocked(shop, state.run.runSpent)) {
      return { spent: 0, newlyUnlocked: [], triggeredVictory: false };
    }
    const inFlashSale = state.run.flashSaleTimer > 0 && state.run.flashSaleShopId === shopId;
    // Bots können zusätzlich einen Teil eines wartenden Stufe-1-Puffers am Laden mit abkassieren!
    const buf = state.run.shopBuffers?.[shopId] ?? 0;
    const extraFromBuffer = buf > 0 ? Math.min(buf, amount * 0.5) : 0;
    if (extraFromBuffer > 0) {
      state.run.shopBuffers[shopId] = Math.max(0, buf - extraFromBuffer);
    }
    const total = amount + extraFromBuffer;
    state.run.botSpent += total;
    return applySpentAmount(total, { inFlashSale });
  }

  function spendBotBufferAtShop(shopId, maxAmount) {
    if (maxAmount <= 0) {
      return { spent: 0, newlyUnlocked: [], triggeredVictory: false };
    }
    const shop = getShopById(shopId);
    if (!shop || !isShopUnlocked(shop, state.run.runSpent)) {
      return { spent: 0, newlyUnlocked: [], triggeredVictory: false };
    }
    const buf = state.run.shopBuffers?.[shopId] ?? 0;
    if (buf <= 0) {
      return { spent: 0, newlyUnlocked: [], triggeredVictory: false };
    }
    const spent = Math.min(buf, maxAmount);
    state.run.shopBuffers[shopId] = Math.max(0, buf - spent);
    const inFlashSale = state.run.flashSaleTimer > 0 && state.run.flashSaleShopId === shopId;
    state.run.botSpent += spent;
    return applySpentAmount(spent, { inFlashSale });
  }

  /**
   * Verteilt ein Budget gleichmäßig auf alle angegebenen Laden-Puffer (Water-Filling).
   * Überschuss voller Puffer fließt im selben Tick in die übrigen freien Läden weiter.
   */
  function distributeEvenlyToShopBuffers(targets, budget) {
    if (budget <= 0 || targets.length === 0) {
      return { totalTransferred: 0, filledShops: [] };
    }
    const remaining = new Map(targets.map((t) => [t.shop.id, t.free]));
    const allocated = new Map();
    let left = budget;
    let active = targets.map((t) => t.shop);

    while (left > 1e-6 && active.length > 0) {
      const share = left / active.length;
      const nextActive = [];
      let usedThisRound = 0;

      for (const shop of active) {
        const avail = remaining.get(shop.id) ?? 0;
        if (avail <= 1e-6) continue;
        const give = Math.min(avail, share);
        if (give > 0) {
          allocated.set(shop.id, (allocated.get(shop.id) ?? 0) + give);
          remaining.set(shop.id, avail - give);
          usedThisRound += give;
        }
        if (remaining.get(shop.id) > 1e-6) {
          nextActive.push(shop);
        }
      }

      if (usedThisRound <= 1e-9) break;
      left = Math.max(0, left - usedThisRound);
      active = nextActive;
    }

    let totalTransferred = 0;
    const filledShops = [];
    for (const t of targets) {
      const add = allocated.get(t.shop.id) ?? 0;
      if (add > 0) {
        state.run.shopBuffers[t.shop.id] = (state.run.shopBuffers[t.shop.id] ?? 0) + add;
        totalTransferred += add;
        filledShops.push(t.shop);
      }
    }
    return { totalTransferred, filledShops };
  }

  function collectEligibleFunnelTargets({ allowUpperFloor = false, excludeFullAuto = false } = {}) {
    const perm = state.meta.permUpgrades;
    const hasOG = (perm.moneyElevator ?? 0) >= 1;
    const fullAutoInfra = hasOG && (perm.fullAutomation ?? 0) >= 1;
    const eligibleShops = [];
    const targets = [];
    let totalCap = 0;
    let totalBefore = 0;

    for (const shop of SHOPS) {
      if (!isShopUnlocked(shop, state.run.runSpent)) continue;
      if (shop.floor === 2 && (!hasOG || !allowUpperFloor)) continue;
      const entry = state.meta.shopAutomation?.[shop.id];
      const s1 = entry?.stage1Level ?? 0;
      if (s1 < 1) continue;
      if (excludeFullAuto && fullAutoInfra && (entry?.stage2Level ?? 0) >= 1 && (entry?.stage3Level ?? 0) >= 1) {
        continue;
      }
      const bufLv = entry?.bufferLevel ?? 0;
      const cap = getShopBufferCapacity(shop, s1, perm, bufLv);
      const cur = state.run.shopBuffers?.[shop.id] ?? 0;
      const free = Math.max(0, cap - cur);
      eligibleShops.push(shop);
      totalCap += cap;
      totalBefore += cur;
      if (free > 0.01) {
        targets.push({ shop, free, cap });
      }
    }

    return { eligibleShops, targets, totalCap, totalBefore };
  }

  /**
   * Reicht zwischengespeichertes Geld aus dem Trichter-Puffer automatisch
   * gleichmäßig an freie Laden-Puffer weiter.
   */
  function drainFunnelBuffer(dt) {
    const perm = state.meta.permUpgrades;
    const curFunnel = state.run.funnelBuffer ?? 0;
    if (dt <= 0 || curFunnel <= 1e-6 || (perm.conveyorEG ?? 0) < 1) return 0;
    const { targets } = collectEligibleFunnelTargets({
      allowUpperFloor: (perm.moneyElevator ?? 0) >= 1,
      excludeFullAuto: false,
    });
    if (targets.length === 0) return 0;
    const budget = Math.min(curFunnel, getFunnelUnloadRate(perm) * dt);
    const { totalTransferred } = distributeEvenlyToShopBuffers(targets, budget);
    if (totalTransferred > 0) {
      state.run.funnelBuffer = Math.max(0, curFunnel - totalTransferred);
    }
    return totalTransferred;
  }

  /**
   * Trichter-Zubringer (Skill + Crew-Aufgabe): wirft vom Geldtransporter aus automatisch Geld
   * gleichmäßig in die Puffer aller freigeschalteten Läden ohne aktive Stufe-3-Vollautomatik.
   * Überschuss landet im Trichter-Puffer (bis zur Kapazitätsgrenze).
   */
  function feedFunnelFromVan(dt, buffs, stats) {
    const perm = state.meta.permUpgrades;
    if ((perm.conveyorEG ?? 0) < 1) return 0;
    let feederBots = 0;
    if (hasCrewControl(perm)) {
      const total = getTotalBotCount(perm);
      for (let i = 0; i < total; i++) {
        if (state.meta.botRoles?.[i] === 'funnelFeeder') feederBots++;
      }
    }
    const share = getFunnelFeederShare(perm, feederBots);
    if (share <= 0) return 0;
    const { eligibleShops, targets } = collectEligibleFunnelTargets({
      allowUpperFloor: (perm.moneyElevator ?? 0) >= 1,
      excludeFullAuto: true,
    });
    if (eligibleShops.length === 0) return 0;
    const budget = getFunnelUnloadRate(perm) * share * dt;
    const { totalTransferred } = distributeEvenlyToShopBuffers(targets, budget);
    const overflow = Math.max(0, budget - totalTransferred);
    let storedInFunnel = 0;
    if (overflow > 1e-6) {
      const funnelCap = getFunnelBufferCapacity(perm);
      const curFunnel = state.run.funnelBuffer ?? 0;
      const freeFunnel = Math.max(0, funnelCap - curFunnel);
      storedInFunnel = Math.min(overflow, freeFunnel);
      if (storedInFunnel > 0) {
        state.run.funnelBuffer = curFunnel + storedInFunnel;
      }
    }
    return totalTransferred + storedInFunnel;
  }

  /**
   * Verarbeitet pro Tick alle individuell freigeschalteten Laden-Kaufmaschinen (Stufe 2)
   * sowie Vollautomatik-Läden ab Geldtransporter (Stufe 3).
   */
  function spendAutomationCash(dt) {
    if (dt <= 0) {
      return {
        spent: 0,
        machineSpent: 0,
        fullAutoSpent: 0,
        funnelFed: 0,
        funnelDrained: 0,
        activeShopIds: [],
        targetShop: null,
        newlyUnlocked: [],
        triggeredVictory: false,
      };
    }
    const buffs = getBuffs();
    const stats = getAutomationStats(
      state.meta.permUpgrades,
      state.run.runSpent,
      buffs,
      state.meta,
    );

    const startRamp = Math.min(1, 0.15 + 0.85 * (state.run.elapsed / AUTOMATION_STARTUP_RAMP_SEC));
    const computeRampFactor = () => {
      const tierRamp = Math.min(1, 0.15 + 0.85 * (state.run.tierRampTimer / stats.tierRampSec));
      return Math.min(startRamp, tierRamp);
    };
    let rampFactor = computeRampFactor();

    const funnelDrained = drainFunnelBuffer(dt);
    const funnelFed = feedFunnelFromVan(dt, buffs, stats);

    let totalMachineSpent = 0;
    let totalFullAutoSpent = 0;
    const activeShopIds = [];
    const allUnlocked = [];
    let triggeredVictory = false;
    let lastShop = stats.targetShop;

    for (const shop of SHOPS) {
      if (triggeredVictory) break;
      if (!isShopUnlocked(shop, state.run.runSpent)) continue;
      const entry = state.meta.shopAutomation?.[shop.id];
      if (!entry) continue;
      const floorAllowed = shop.floor === 1 ? stats.beltsActive : stats.elevatorActive;
      if (!floorAllowed || (entry.stage1Level ?? 0) < 1) continue;

      const inFlashSale =
        state.run.flashSaleTimer > 0 && state.run.flashSaleShopId === shop.id;

      // STUFE 2: 3D-Kaufmaschine am Band-Ende kauft Geld aus dem Laden-Puffer automatisch aus!
      const s2 = entry.stage2Level ?? 0;
      const curBuf = state.run.shopBuffers?.[shop.id] ?? 0;
      if (s2 >= 1 && curBuf > 0) {
        const machineRate = getShopBuyMachineRate(shop, s2, state.meta.permUpgrades, buffs, state.meta);
        const mSpent = Math.min(curBuf, machineRate * dt);
        if (mSpent > 0) {
          state.run.shopBuffers[shop.id] = Math.max(0, curBuf - mSpent);
          totalMachineSpent += mSpent;
          state.run.automationSpent += mSpent;
          activeShopIds.push(shop.id);
          lastShop = shop;
          const res = applySpentAmount(mSpent, { inFlashSale });
          if (res.newlyUnlocked.length > 0) {
            allUnlocked.push(...res.newlyUnlocked);
            rampFactor = computeRampFactor();
          }
          if (res.triggeredVictory) {
            triggeredVictory = true;
            break;
          }
        }
      }

      // STUFE 3: Vollautomatik ab Geldtransporter liefert & kauft komplett selbstständig!
      const s3 = entry.stage3Level ?? 0;
      if (stats.fullAutoInfra && s2 >= 1 && s3 >= 1) {
        const fullRate = getShopFullAutoRate(shop, s3, state.meta.permUpgrades, buffs, state.meta);
        let fAmount = fullRate * rampFactor * dt;
        const nextShop = getNextLockedShop(state.run.runSpent);
        if (nextShop && state.run.runSpent + fAmount > nextShop.unlockThreshold) {
          fAmount = Math.max(0, nextShop.unlockThreshold - state.run.runSpent + 1);
        }
        if (fAmount > 0) {
          totalFullAutoSpent += fAmount;
          state.run.automationSpent += fAmount;
          if (!activeShopIds.includes(shop.id)) activeShopIds.push(shop.id);
          lastShop = shop;
          const res = applySpentAmount(fAmount, { inFlashSale });
          if (res.newlyUnlocked.length > 0) {
            allUnlocked.push(...res.newlyUnlocked);
            rampFactor = computeRampFactor();
          }
          if (res.triggeredVictory) {
            triggeredVictory = true;
            break;
          }
        }
      }
    }

    return {
      spent: totalMachineSpent + totalFullAutoSpent,
      machineSpent: totalMachineSpent,
      fullAutoSpent: totalFullAutoSpent,
      funnelFed,
      funnelDrained,
      activeShopIds,
      targetShop: lastShop,
      newlyUnlocked: allUnlocked,
      triggeredVictory,
    };
  }

  function transferCashToBeltBuffer(dt, { allowUpperFloor = false } = {}) {
    const perm = state.meta.permUpgrades;
    const funnelCap = getFunnelBufferCapacity(perm);
    const curFunnel = state.run.funnelBuffer ?? 0;
    if (dt <= 0 || state.run.carriedCash <= 0) {
      return {
        transferred: 0,
        transferredToShops: 0,
        storedInFunnel: 0,
        spent: 0,
        targetShop: null,
        targetShops: [],
        bufferAfter: 0,
        bufferCap: 0,
        bufferFull: false,
        shopsFull: false,
        funnelBufferAfter: curFunnel,
        funnelBufferCap: funnelCap,
        funnelFull: funnelCap > 0 && curFunnel >= funnelCap - 0.01,
        noShopUnlocked: false,
        newlyUnlocked: [],
        triggeredVictory: false,
      };
    }
    const hasEG = (perm.conveyorEG ?? 0) >= 1;
    if (!hasEG) {
      return {
        transferred: 0,
        transferredToShops: 0,
        storedInFunnel: 0,
        spent: 0,
        targetShop: null,
        targetShops: [],
        bufferAfter: 0,
        bufferCap: 0,
        bufferFull: false,
        shopsFull: false,
        funnelBufferAfter: curFunnel,
        funnelBufferCap: funnelCap,
        funnelFull: false,
        noShopUnlocked: true,
        newlyUnlocked: [],
        triggeredVictory: false,
      };
    }

    // Alle freigeschalteten Läden auf erlaubter Etage mit Stufe 1 sammeln & gleichmäßig befüllen!
    const { eligibleShops, targets, totalCap, totalBefore } = collectEligibleFunnelTargets({
      allowUpperFloor,
      excludeFullAuto: false,
    });

    if (eligibleShops.length === 0) {
      return {
        transferred: 0,
        transferredToShops: 0,
        storedInFunnel: 0,
        spent: 0,
        targetShop: null,
        targetShops: [],
        bufferAfter: 0,
        bufferCap: 0,
        bufferFull: false,
        shopsFull: false,
        funnelBufferAfter: curFunnel,
        funnelBufferCap: funnelCap,
        funnelFull: funnelCap > 0 && curFunnel >= funnelCap - 0.01,
        noShopUnlocked: true,
        newlyUnlocked: [],
        triggeredVictory: false,
      };
    }

    const rate = getFunnelUnloadRate(perm);
    const budget = Math.min(state.run.carriedCash, rate * dt);
    const { totalTransferred: transferredToShops, filledShops } =
      distributeEvenlyToShopBuffers(targets, budget);

    // Überlauf, der gerade nicht in die Laden-Puffer passt, wird im Trichter-Puffer zwischengespeichert!
    const overflow = Math.max(0, budget - transferredToShops);
    let storedInFunnel = 0;
    if (overflow > 1e-6 && funnelCap > 0) {
      const freeFunnel = Math.max(0, funnelCap - curFunnel);
      storedInFunnel = Math.min(overflow, freeFunnel);
      if (storedInFunnel > 0) {
        state.run.funnelBuffer = curFunnel + storedInFunnel;
      }
    }

    const totalTransferred = transferredToShops + storedInFunnel;
    state.run.carriedCash = Math.max(0, state.run.carriedCash - totalTransferred);
    const totalAfter = totalBefore + transferredToShops;
    const funnelAfter = state.run.funnelBuffer ?? 0;
    const shopsFull = totalCap > 0 && totalAfter >= totalCap - 0.01;
    const funnelFull = funnelCap > 0 && funnelAfter >= funnelCap - 0.01;

    return {
      transferred: totalTransferred,
      transferredToShops,
      storedInFunnel,
      spent: 0,
      targetShop: filledShops[filledShops.length - 1] ?? eligibleShops[eligibleShops.length - 1],
      targetShops: filledShops,
      bufferAfter: totalAfter,
      bufferCap: totalCap,
      bufferFull: shopsFull && (funnelCap <= 0 || funnelFull),
      shopsFull,
      funnelBufferAfter: funnelAfter,
      funnelBufferCap: funnelCap,
      funnelFull,
      noShopUnlocked: false,
      newlyUnlocked: [],
      triggeredVictory: false,
    };
  }

  function autoUnloadAtBelt(dt) {
    return transferCashToBeltBuffer(dt, {
      allowUpperFloor: (state.meta.permUpgrades.moneyElevator ?? 0) >= 1,
    });
  }

  function autoUnloadAtElevator(dt) {
    if ((state.meta.permUpgrades.moneyElevator ?? 0) < 1) {
      return {
        transferred: 0,
        spent: 0,
        targetShop: null,
        bufferAfter: 0,
        bufferCap: 0,
        bufferFull: false,
        noShopUnlocked: true,
        newlyUnlocked: [],
        triggeredVictory: false,
      };
    }
    return transferCashToBeltBuffer(dt, { allowUpperFloor: true });
  }

  function buyShopAutoStage(shopId, stage) {
    const shop = getShopById(shopId);
    if (!shop || (stage !== 1 && stage !== 2 && stage !== 3 && stage !== 4)) {
      return { ok: false, reason: 'invalid' };
    }
    const unlockCheck = isShopAutoStageUnlocked(
      shopId,
      stage,
      state.meta.shopAutomation,
      state.meta.permUpgrades,
    );
    if (!unlockCheck.ok) {
      return { ok: false, ...unlockCheck };
    }

    const entry = state.meta.shopAutomation[shopId];
    const key = SHOP_AUTO_STAGE_DEFS[stage].key;
    const level = entry[key] ?? 0;
    if (level >= getShopAutoStageMaxLevel(stage)) {
      return { ok: false, reason: 'max_level' };
    }

    const cost = getShopAutoStageCost(shopId, stage, level);
    if (state.meta.cashback + 1e-6 < cost) {
      return { ok: false, reason: 'insufficient_cashback', cost };
    }

    state.meta.cashback = Math.max(0, state.meta.cashback - cost);
    entry[key] = level + 1;
    save();
    return { ok: true, shopId, stage, newLevel: level + 1, cost };
  }

  function triggerGoldCaseDrop() {
    const cfg = getGoldCaseConfig(state.meta.permUpgrades);
    state.run.goldCaseTimer = cfg.duration;
    state.run.goldCasePickups += 1;
    return { duration: cfg.duration, multiplier: cfg.multiplier };
  }

  function triggerFlashSale(shopId) {
    const shop = getShopById(shopId);
    if (!shop || !isShopUnlocked(shop, state.run.runSpent)) {
      return { ok: false, reason: 'shop_locked' };
    }
    const cfg = getFlashSaleConfig(state.meta.permUpgrades);
    state.run.flashSaleShopId = shop.id;
    state.run.flashSaleTimer = cfg.duration;
    state.run.flashSaleBonusClaimed = false;
    return {
      ok: true,
      shop,
      duration: cfg.duration,
      multiplier: cfg.multiplier,
      cashbackBonus: cfg.cashbackBonus,
    };
  }

  function triggerSpeziHype() {
    if ((state.meta.permUpgrades.synSpeziHype ?? 0) < 1) {
      return { ok: false, reason: 'locked' };
    }
    state.run.speziHypeTimer = SPEZI_HYPE_DURATION;
    return { ok: true, duration: SPEZI_HYPE_DURATION };
  }

  function collectRelic(relicId) {
    const relic = MALL_RELICS.find((r) => r.id === relicId);
    if (!relic) return { ok: false, reason: 'unknown' };
    if (state.meta.foundRelics.includes(relicId)) {
      return { ok: false, reason: 'already_found', relic };
    }
    state.meta.foundRelics.push(relicId);
    state.meta.kronkorken += RELIC_FIRST_FIND_KK;
    save();
    const totalFound = state.meta.foundRelics.length;
    return {
      ok: true,
      relic,
      totalFound,
      totalRelics: MALL_RELICS.length,
      allFound: totalFound >= MALL_RELICS.length,
      bonusKronkorken: RELIC_FIRST_FIND_KK,
    };
  }

  function canSignSecretDeal() {
    const relicsReady = state.meta.foundRelics.length >= MALL_RELICS.length;
    const fundsReady =
      (state.run?.runSpent ?? 0) >= SECRET_DEAL_MIN_RUN_SPENT ||
      state.meta.cashback >= SECRET_DEAL_MIN_CASHBACK;
    return {
      ok: relicsReady && fundsReady,
      relicsReady,
      fundsReady,
      foundCount: state.meta.foundRelics.length,
      requiredRelics: MALL_RELICS.length,
    };
  }

  function signSecretMallDeal() {
    const check = canSignSecretDeal();
    if (!check.relicsReady) {
      return { ok: false, reason: 'missing_relics', ...check };
    }
    if (!check.fundsReady) {
      return { ok: false, reason: 'insufficient_funds', ...check };
    }
    const firstTime = !state.meta.secretEndingUnlocked;
    state.meta.secretEndingUnlocked = true;
    state.run.secretEndingTriggered = true;
    state.run.wonRunUnsettled = true;
    state.phase = 'secretEnding';
    runStartMetaSnapshot = null;
    save();
    return {
      ok: true,
      firstTime,
      elapsed: state.run.elapsed,
      runSpent: state.run.runSpent,
    };
  }

  function activateTurboSkill() {
    if ((state.meta.permUpgrades.turboSkill ?? 0) < 1) {
      return { ok: false, reason: 'locked' };
    }
    if (state.run.turboCooldown > 0) {
      return { ok: false, reason: 'cooldown', remaining: state.run.turboCooldown };
    }
    const cfg = getTurboConfig(state.meta.permUpgrades);
    state.run.turboActiveTimer = cfg.duration;
    state.run.turboCooldown = cfg.cooldown;
    return { ok: true, duration: cfg.duration, cooldown: cfg.cooldown, multiplier: cfg.multiplier };
  }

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
    state.meta.totalSlotSpins += 1;

    const outcome = rollSlotOutcome(rand);
    const cashbackWon = Math.round(bet * outcome.cashbackMult);
    state.meta.cashback += cashbackWon;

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

  function applyMidRunTimeExtension(upgradeId, count) {
    if (!state.run || (state.phase !== 'playing' && state.phase !== 'upgrades')) return;
    let addedSec = 0;
    if (upgradeId === 'policeDelay') addedSec = count * POLICE_DELAY_PER_LEVEL;
    else if (upgradeId === 'trafficJam') addedSec = count * TRAFFIC_JAM_DELAY_PER_LEVEL;
    else if (upgradeId === 'mallPhantom') addedSec = count * MALL_PHANTOM_DELAY_BONUS;
    if (addedSec > 0) {
      state.run.totalDuration += addedSec;
      state.run.timeRemaining += addedSec;
    }
  }

  function syncHighestBillTier() {
    const tier = Math.min(BILL_TIERS.length - 1, getEffectiveBillTier(state.meta.permUpgrades));
    if (tier > state.meta.highestBillTier) {
      state.meta.highestBillTier = tier;
    }
  }

  function syncIncludedShopBands() {
    if ((state.meta.permUpgrades.conveyorEG ?? 0) >= 1) {
      if (!state.meta.shopAutomation.kiosk) {
        state.meta.shopAutomation.kiosk = { stage1Level: 1, bufferLevel: 0, stage2Level: 0, stage3Level: 0 };
      } else {
        state.meta.shopAutomation.kiosk.stage1Level = Math.max(
          1,
          state.meta.shopAutomation.kiosk.stage1Level ?? 0,
        );
      }
    }
  }

  function buyPermUpgrade(upgradeId) {
    const def = PERM_UPGRADES[upgradeId];
    if (!def) return { ok: false, reason: 'unknown' };

    if (def.currency === 'kronkorken' && isRunActivePhase()) {
      return { ok: false, reason: 'kronkorken_only_outside_run', currency: 'kronkorken' };
    }

    if (!isPermUpgradeUnlocked(upgradeId, state.meta.permUpgrades, state.meta)) {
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
    syncIncludedShopBands();
    syncHighestBillTier();
    applyMidRunTimeExtension(upgradeId, 1);
    save();
    return { ok: true, newLevel: level + 1, bought: 1, cost, currency: def.currency };
  }

  function buyMaxPermUpgrade(upgradeId) {
    const def = PERM_UPGRADES[upgradeId];
    if (!def) return { ok: false, reason: 'unknown' };

    if (def.currency === 'kronkorken' && isRunActivePhase()) {
      return { ok: false, reason: 'kronkorken_only_outside_run', currency: 'kronkorken' };
    }

    if (!isPermUpgradeUnlocked(upgradeId, state.meta.permUpgrades, state.meta)) {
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
    syncIncludedShopBands();
    syncHighestBillTier();
    applyMidRunTimeExtension(upgradeId, count);
    save();
    return { ok: true, newLevel: level + count, bought: count, cost: totalCost, currency: def.currency };
  }

  function respecPermUpgrades() {
    if (isRunActivePhase()) {
      return {
        ok: false,
        reason: 'respec_only_outside_run',
        refunded: 0,
        refundedKronkorken: 0,
        refundedCashback: 0,
      };
    }
    const { kronkorken, cashback } = calculateTotalInvested(state.meta.permUpgrades);
    const shopAutoCashback = calculateShopAutomationInvested(state.meta.shopAutomation);
    const totalCashback = cashback + shopAutoCashback;
    if (kronkorken <= 0 && totalCashback <= 0) {
      return { ok: false, refunded: 0, refundedKronkorken: 0, refundedCashback: 0 };
    }
    state.meta.kronkorken += kronkorken;
    state.meta.cashback += totalCashback;
    state.meta.permUpgrades = createDefaultPermUpgrades();
    state.meta.shopAutomation = createDefaultShopAutomation();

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
        getEffectiveCarryCapacity(state.meta.permUpgrades, null),
      );
      state.run.parkedCarrier = null;
      state.run.shopBuffers = createEmptyShopBuffers();
      state.run.funnelBuffer = 0;
      state.run.goldCaseTimer = 0;
      state.run.turboActiveTimer = 0;
      state.run.turboCooldown = 0;
      state.run.speziHypeTimer = 0;
    }

    save();
    return {
      ok: true,
      refunded: kronkorken,
      refundedKronkorken: kronkorken,
      refundedCashback: totalCashback,
    };
  }

  function setBotName(index, nextName) {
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

  function setBotRole(index, nextRole) {
    if (!hasCrewControl(state.meta.permUpgrades)) return false;
    if (index < 0 || index >= DEFAULT_BOT_ROLES.length) return false;
    if (typeof nextRole !== 'string' || !VALID_BOT_ROLES.has(nextRole)) return false;
    state.meta.botRoles[index] = nextRole;
    save();
    return true;
  }

  function setAllBotRoles(nextRole) {
    if (!hasCrewControl(state.meta.permUpgrades)) return false;
    if (typeof nextRole !== 'string' || !VALID_BOT_ROLES.has(nextRole)) return false;
    state.meta.botRoles = DEFAULT_BOT_ROLES.map(() => nextRole);
    save();
    return true;
  }

  function setVolume(nextVol) {
    const clamped = Math.min(1, Math.max(0, Number(nextVol) || 0));
    state.settings.volume = Math.round(clamped * 100) / 100;
    if (state.settings.volume > 0 && state.settings.muted) {
      state.settings.muted = false;
    }
    applyGlobalSettingsToMeta();
    saveSettings();
    return state.meta.volume;
  }

  function setMouseSensitivity(nextSens) {
    const clamped = Math.min(2.5, Math.max(0.4, Number(nextSens) || 1.0));
    state.settings.mouseSensitivity = Math.round(clamped * 100) / 100;
    applyGlobalSettingsToMeta();
    saveSettings();
    return state.meta.mouseSensitivity;
  }

  function startPoliceChase() {
    if (!state.run || state.run.policeChaseActive || state.run.endlessContinued) {
      return { started: false };
    }
    state.run.timeRemaining = 0;
    state.run.policeChaseActive = true;
    state.run.policeChaseElapsed = 0;
    return { started: true };
  }

  function tickTimer(dt) {
    if (state.phase !== 'playing' || dt <= 0) {
      return { expired: false, chaseStarted: false, chaseActive: false };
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
    if (state.run.flashSaleTimer > 0) {
      state.run.flashSaleTimer = Math.max(0, state.run.flashSaleTimer - dt);
      if (state.run.flashSaleTimer <= 0) {
        state.run.flashSaleShopId = null;
        state.run.flashSaleBonusClaimed = false;
      }
    }
    if (state.run.speziHypeTimer > 0) {
      state.run.speziHypeTimer = Math.max(0, state.run.speziHypeTimer - dt);
    }
    if (state.run.endlessContinued) {
      return { expired: false, chaseStarted: false, chaseActive: false };
    }
    if (state.run.policeChaseActive) {
      state.run.policeChaseElapsed += dt;
      return { expired: false, chaseStarted: false, chaseActive: true };
    }
    state.run.timeRemaining = Math.max(0, state.run.timeRemaining - dt);
    if (state.run.timeRemaining <= 0) {
      startPoliceChase();
      return { expired: true, chaseStarted: true, chaseActive: true };
    }
    return { expired: false, chaseStarted: false, chaseActive: false };
  }

  function hasUnsettledWonRun() {
    if (!state.run) return false;
    if (state.run.wonRunUnsettled) return true;
    const isWon = Boolean(state.run.victoryTriggered || state.run.secretEndingTriggered);
    return isWon && state.run.runSpent > (state.run.settledSpent || 0);
  }

  function settleWonRun() {
    if (!hasUnsettledWonRun()) {
      return { kronkorkenEarned: 0, totalKronkorkenEarned: 0, settled: false };
    }
    const totalEarned = calculateKronkorken(state.run.runSpent);
    const deltaKk = Math.max(0, totalEarned - (state.run.settledKronkorken || 0));
    const deltaSpent = Math.max(0, state.run.runSpent - (state.run.settledSpent || 0));
    state.run.lastKronkorkenEarned = totalEarned;
    state.run.settledKronkorken = totalEarned;
    state.run.settledSpent = state.run.runSpent;
    state.run.wonRunUnsettled = false;
    state.meta.kronkorken += deltaKk;
    state.meta.totalLifetimeSpent += deltaSpent;
    if (state.run.runSpent > state.meta.bestRunSpent) {
      state.meta.bestRunSpent = state.run.runSpent;
    }
    if (!state.run.settledRunCounted) {
      state.meta.runNumber += 1;
      state.run.settledRunCounted = true;
    }
    runStartMetaSnapshot = null;
    save();
    return { kronkorkenEarned: deltaKk, totalKronkorkenEarned: totalEarned, settled: true };
  }

  function finishRunToPrestige(context = 'police') {
    const totalEarned = calculateKronkorken(state.run.runSpent);
    const deltaKk = Math.max(0, totalEarned - (state.run.settledKronkorken || 0));
    const deltaSpent = Math.max(0, state.run.runSpent - (state.run.settledSpent || 0));
    state.run.lastKronkorkenEarned = totalEarned;
    state.run.settledKronkorken = totalEarned;
    state.run.settledSpent = state.run.runSpent;
    state.run.wonRunUnsettled = false;
    state.meta.kronkorken += deltaKk;
    state.meta.totalLifetimeSpent += deltaSpent;
    if (state.run.runSpent > state.meta.bestRunSpent) {
      state.meta.bestRunSpent = state.run.runSpent;
    }
    if (!state.run.settledRunCounted) {
      state.meta.runNumber += 1;
      state.run.settledRunCounted = true;
    }
    state.skilltreeContext = context;
    state.run.policeChaseActive = false;
    state.phase = 'prestige';
    runStartMetaSnapshot = null;
    save();
    return { kronkorkenEarned: totalEarned };
  }

  function setSkilltreeContext(context) {
    if (context === 'police' || context === 'terminal' || context === 'title' || context === 'victory') {
      state.skilltreeContext = context;
    }
  }

  function continueEndlessAfterVictory() {
    state.run.endlessContinued = true;
    state.run.policeChaseActive = false;
    state.run.policeChaseElapsed = 0;
    state.phase = 'playing';
  }

  function toggleMute() {
    state.settings.muted = !state.settings.muted;
    applyGlobalSettingsToMeta();
    saveSettings();
    return state.meta.muted;
  }

  function setTheme(nextTheme) {
    if (nextTheme !== 'dark' && nextTheme !== 'light' && nextTheme !== 'system') {
      return state.meta.theme;
    }
    state.settings.theme = nextTheme;
    applyGlobalSettingsToMeta();
    saveSettings();
    return state.meta.theme;
  }

  function setGraphicsQuality(nextQuality) {
    if (nextQuality !== 'low' && nextQuality !== 'high' && nextQuality !== 'ultra') {
      return state.meta.graphicsQuality;
    }
    state.settings.graphicsQuality = nextQuality;
    state.settings.highQuality = nextQuality !== 'low';
    applyGlobalSettingsToMeta();
    saveSettings();
    return state.meta.graphicsQuality;
  }

  function toggleHighQuality() {
    const next = state.settings.graphicsQuality === 'low' ? 'high' : 'low';
    setGraphicsQuality(next);
    return state.meta.highQuality;
  }

  function setFpsLimit(nextLimit) {
    if (nextLimit !== 30 && nextLimit !== 60 && nextLimit !== 0) {
      return state.meta.fpsLimit;
    }
    state.settings.fpsLimit = nextLimit;
    applyGlobalSettingsToMeta();
    saveSettings();
    return state.meta.fpsLimit;
  }

  function setInputMode(nextMode) {
    if (nextMode !== 'auto' && nextMode !== 'desktop' && nextMode !== 'touch') {
      return state.meta.inputMode;
    }
    state.settings.inputMode = nextMode;
    applyGlobalSettingsToMeta();
    saveSettings();
    return state.meta.inputMode;
  }

  load();

  return {
    get meta() {
      return state.meta;
    },
    get settings() {
      return state.settings;
    },
    get activeSlot() {
      return state.activeSlot;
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
    get migrationSummary() {
      return state.migrationSummary;
    },
    getBuffs,
    setPhase(nextPhase) {
      state.phase = nextPhase;
    },
    setSkilltreeContext,
    load,
    save,
    selectSlot,
    wipeSlot,
    getSlotSummaries,
    hasSeenEvent,
    markEventSeen,
    resetSave,
    startNewRun,
    hasActiveUnfinishedRun,
    hasUnsettledWonRun,
    settleWonRun,
    abandonActiveRun,
    markIntroSeen,
    pickupCash,
    parkCarrier,
    pickupParkedCarrier,
    depositCashToShopBuffer,
    spendCashAtShop,
    spendBotCashAtShop,
    spendBotBufferAtShop,
    spendAutomationCash,
    autoUnloadAtBelt,
    autoUnloadAtElevator,
    triggerGoldCaseDrop,
    triggerFlashSale,
    triggerSpeziHype,
    collectRelic,
    canSignSecretDeal,
    signSecretMallDeal,
    activateTurboSkill,
    spinSecretSlotmachine,
    buyPermUpgrade,
    buyMaxPermUpgrade,
    buyShopAutoStage,
    isRunActivePhase,
    respecPermUpgrades,
    setBotName,
    setBotRole,
    setAllBotRoles,
    setVolume,
    setMouseSensitivity,
    setTheme,
    setInputMode,
    startPoliceChase,
    tickTimer,
    finishRunToPrestige,
    continueEndlessAfterVictory,
    toggleMute,
    setGraphicsQuality,
    toggleHighQuality,
    setFpsLimit,
  };
}
