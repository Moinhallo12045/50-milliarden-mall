export const GOAL_AMOUNT = 50_000_000_000; // 50 Mrd. Huebenthaler
export const BASE_RUN_DURATION = 150; // Sekunden (2:30 Min.)
export const POLICE_DELAY_PER_LEVEL = 25; // Sekunden pro Level
export const CASHBACK_RATE = 0.2; // 20 % Cashback
export const BASE_CARRY_CAPACITY = 500; // 500 Huebenthaler Start-Kapazität
export const BASE_PICKUP_RATE = 260; // Feste Aufhebe-Rate (Huebenthaler / Sek.), upgradable!
export const BASE_WALK_SPEED = 6; // 6 m/s
export const SPRINT_MULTIPLIER = 1.48;
export const ESCALATOR_SPEED = 4.5; // Förderband-Tempo (m/s): Rechts hoch (-Z), Links runter (+Z)

// Action & Escalation constants (v3.0 — ohne Glücksspiel-Begriffe!)
export const GOLD_CASE_DURATION = 10; // Sekunden
export const GOLD_CASE_MULTIPLIER = 5; // 5× Ausgabetempo
export const GOLD_CASE_SPAWN_MIN_SEC = 20;
export const GOLD_CASE_SPAWN_MAX_SEC = 30;
export const GOLD_CASE_LIFETIME_SEC = 18;

export const TURBO_DURATION = 6; // Sekunden
export const TURBO_MULTIPLIER = 3; // 3× Kassier-Tempo
export const TURBO_COOLDOWN = 25; // Sekunden Gesamt-Cooldown

export const SPEEDRUN_TARGET_SECONDS = 60; // Sub-60-Sekunden-Anreiz

// Slotmachine (Geheimes Easter-Egg hinter dem Huebenthaler-Poster):
// Einsatz NUR in Cashback (niemals Kronkorken!), echte Short-Term-Loss-Nieten,
// aber langfristig positive Auszahlungsquote (~131,6 % Cashback-EV + Bonus-Kronkorken).
export const SLOT_MIN_BET = 50;
export const SLOT_OUTCOMES = [
  {
    id: 'miss',
    label: 'Knapp daneben!',
    weight: 42,
    cashbackMult: 0,
    kronkorkenBonus: 0,
    reels: ['🍋', '🪙', '🥤'],
    color: '#b91c1c',
  },
  {
    id: 'even',
    label: 'Einsatz zurück',
    weight: 20,
    cashbackMult: 1.0,
    kronkorkenBonus: 0,
    reels: ['🪙', '🪙', '🍋'],
    color: '#92400e',
  },
  {
    id: 'win',
    label: 'Huebenthaler-Treffer!',
    weight: 20,
    cashbackMult: 2.0,
    kronkorkenBonus: 1,
    reels: ['🪙', '🪙', '🪙'],
    color: '#15803d',
  },
  {
    id: 'big',
    label: 'Göttertrunk-Serie!',
    weight: 13,
    cashbackMult: 3.2,
    kronkorkenBonus: 3,
    reels: ['🥤', '🥤', '🥤'],
    color: '#c2410c',
  },
  {
    id: 'mega',
    label: 'SPEZI-SEVEN!',
    weight: 5,
    cashbackMult: 6.0,
    kronkorkenBonus: 6,
    reels: ['7️⃣', '7️⃣', '7️⃣'],
    color: '#a16207',
  },
];

// Bot #1 (Index 0) ist IMMER fest „Thomas“ (nicht umbenennbar)!
export const LOCKED_FIRST_BOT_NAME = 'Thomas';

export const DEFAULT_BOT_NAMES = [
  LOCKED_FIRST_BOT_NAME,
  'Alina',
  'Dävid',
  'Basti',
  'Vik',
  'Sephiron',
  'Domtendo',
  'Mezzo-Hater',
  'Spezi-Bot',
  'Huebenthaler-Boss',
  'Weddit-Mod',
  'Rild-Runner',
];

export const SHOPS = [
  {
    id: 'kiosk',
    tier: 1,
    floor: 1,
    floorLabel: 'EG',
    name: 'Kiosk & Süßigkeiten',
    shortName: 'Kiosk',
    baseSpendRate: 50,
    unlockThreshold: 0,
    color: '#0284c7',
    accentColor: '#bae6fd',
    description: 'Eiskalte Spezi, Snacks & Rubbellose am Mall-Eingang',
  },
  {
    id: 'sneaker',
    tier: 2,
    floor: 1,
    floorLabel: 'EG',
    name: 'Sneaker-Store',
    shortName: 'Sneaker',
    baseSpendRate: 500,
    unlockThreshold: 2_000,
    color: '#ea580c',
    accentColor: '#fed7aa',
    description: 'Limitierte Collector-Sneaker direkt aus dem Regal',
  },
  {
    id: 'electronics',
    tier: 3,
    floor: 1,
    floorLabel: 'EG',
    name: 'Elektronik-Markt',
    shortName: 'Elektronik',
    baseSpendRate: 5_000,
    unlockThreshold: 25_000,
    color: '#2563eb',
    accentColor: '#bfdbfe',
    description: '8K-Fernseher, High-End-PCs & goldene Smartphones',
  },
  {
    id: 'gucci',
    tier: 4,
    floor: 1,
    floorLabel: 'EG',
    name: 'Gucci-Boutique',
    shortName: 'Boutique',
    baseSpendRate: 50_000,
    unlockThreshold: 300_000,
    color: '#d97706',
    accentColor: '#fef3c7',
    description: 'Haute Couture, Diamant-Uhren & VIP-Handtaschen',
  },
  {
    id: 'supercar',
    tier: 5,
    floor: 2,
    floorLabel: 'OG',
    name: 'Supersportwagen-Showroom',
    shortName: 'Sportwagen',
    baseSpendRate: 1_000_000,
    unlockThreshold: 5_000_000,
    color: '#dc2626',
    accentColor: '#fecaca',
    description: 'Hypercars & Einzelstücke direkt im Obergeschoss',
  },
  {
    id: 'island',
    tier: 6,
    floor: 2,
    floorLabel: 'OG',
    name: 'Privatinsel-Makler',
    shortName: 'Privatinsel',
    baseSpendRate: 50_000_000,
    unlockThreshold: 250_000_000,
    color: '#0d9488',
    accentColor: '#99f6e4',
    description: 'Südsee-Atolle inklusive Megayacht & Landebahn',
  },
  {
    id: 'space',
    tier: 7,
    floor: 2,
    floorLabel: 'OG',
    name: 'Raumfahrt-Kiosk',
    shortName: 'Raumfahrt',
    baseSpendRate: 1_000_000_000,
    unlockThreshold: 5_000_000_000,
    color: '#7c3aed',
    accentColor: '#e9d5ff',
    description: 'Schwerlastraketen, Mond-Grundstücke & Orbit-Hotels',
  },
];

export const RUN_UPGRADE_IDS = ['capacity', 'speed', 'checkout', 'automation', 'pickup'];

export const RUN_UPGRADES = {
  capacity: {
    id: 'capacity',
    name: 'Tragekapazität',
    hotkey: '1',
    effectLabel: '+50 % Tragekapazität pro Level',
    baseCost: 100,
    factor: 1.6,
    maxLevel: Infinity,
  },
  speed: {
    id: 'speed',
    name: 'Lauftempo',
    hotkey: '2',
    effectLabel: '+15 % Lauftempo pro Level',
    baseCost: 150,
    factor: 1.8,
    maxLevel: 20,
  },
  checkout: {
    id: 'checkout',
    name: 'Kassier-Tempo',
    hotkey: '3',
    effectLabel: '+25 % Ausgaben/Sek. in allen Läden',
    baseCost: 200,
    factor: 1.7,
    maxLevel: Infinity,
  },
  automation: {
    id: 'automation',
    name: 'Maschinen & Logistik',
    hotkey: '4',
    effectLabel:
      'Lv. 1: EG-Fließbänder (Teilautomatik – Einwurf) • Lv. 2: + 1.-OG-Aufzug (Teilautomatik) • Lv. 3: Vollautomatik ab Van (Rohrpost & Drohnen) • Lv. 4+: +65 %',
    baseCost: 500,
    factor: 2.35,
    maxLevel: Infinity,
  },
  pickup: {
    id: 'pickup',
    name: 'Aufhebe-Tempo',
    hotkey: '5',
    effectLabel: '+60 % Aufhebe-Rate pro Sekunde am Transporter',
    baseCost: 120,
    factor: 1.65,
    maxLevel: Infinity,
  },
};

export const SKILL_BRANCHES = {
  comfort: { id: 'comfort', label: 'Komfort & Tempo', color: '#0369a1' },
  cash: { id: 'cash', label: 'Kasse & Bonus', color: '#b45309' },
  active: { id: 'active', label: 'Kraft & Turbo', color: '#be185d' },
  automation: { id: 'automation', label: 'Automation & Crew', color: '#15803d' },
};

/**
 * 2D-Kronkorken-Skilltree (14 Knoten über 4 Äste, normalisierte Koordinaten x/y in %).
 * Beinhaltet Start-Level-Knoten für ALLE 5 Run-Upgrades + Komfort- & Action-Perks.
 */
export const PERM_UPGRADES = {
  // --- Ast 1: Komfort & Tempo (oben links) ---
  autoInteract: {
    id: 'autoInteract',
    name: 'Geld-Staubsauger',
    shortName: 'Staubsauger',
    icon: '🧲',
    branch: 'comfort',
    parentId: null,
    x: 31,
    y: 22,
    effectLabel: 'Automatisches Aufnehmen am Van & Ausgeben in allen Läden (kein [F] mehr nötig)',
    baseCost: 2,
    factor: 1.0,
    maxLevel: 1,
  },
  mobileBanking: {
    id: 'mobileBanking',
    name: 'Smartphone-Banking',
    shortName: 'Mobile-App',
    icon: '📱',
    branch: 'comfort',
    parentId: 'autoInteract',
    x: 11,
    y: 16,
    effectLabel: 'Run-Upgrades ([Tab]/[U] & [1]–[5]) von überall öffnen – ohne Terminal am Van',
    baseCost: 4,
    factor: 1.0,
    maxLevel: 1,
  },
  startSpeed: {
    id: 'startSpeed',
    name: 'Start-Lauftempo',
    shortName: 'Start-Speed',
    icon: '👟',
    branch: 'comfort',
    parentId: null,
    x: 12,
    y: 38,
    effectLabel: '+1 Start-Level Lauftempo ab Sekunde 0 jedes Runs',
    baseCost: 4,
    factor: 1.9,
    maxLevel: 10,
  },
  policeDelay: {
    id: 'policeDelay',
    name: 'Polizei-Verzögerung',
    shortName: 'Mehr Zeit',
    icon: '⏱️',
    branch: 'comfort',
    parentId: null,
    x: 27,
    y: 48,
    effectLabel: '+25 Sekunden bis zum Eintreffen der Polizei pro Level',
    baseCost: 3,
    factor: 1.8,
    maxLevel: Infinity,
  },

  // --- Ast 2: Kasse & Bonus (oben rechts) ---
  billSize: {
    id: 'billSize',
    name: 'Schein-Größe',
    shortName: 'Scheine ×2',
    icon: '💶',
    branch: 'cash',
    parentId: null,
    x: 69,
    y: 22,
    effectLabel: 'Multipliziert Geldwert pro Trage-Slot & Aufhebe-Rate (×2)',
    baseCost: 5,
    factor: 2.5,
    maxLevel: Infinity,
  },
  goldCaseDrops: {
    id: 'goldCaseDrops',
    name: 'Goldkoffer',
    shortName: 'Goldkoffer 5×',
    icon: '💼',
    branch: 'cash',
    parentId: 'billSize',
    x: 89,
    y: 16,
    effectLabel: 'Spawnt alle 20–30 s einen Goldkoffer am Van → 10 s lang 5× Ausgabetempo!',
    baseCost: 6,
    factor: 1.0,
    maxLevel: 1,
  },
  startCheckout: {
    id: 'startCheckout',
    name: 'Start-Kassier-Tempo',
    shortName: 'Start-Kasse',
    icon: '🧾',
    branch: 'cash',
    parentId: null,
    x: 88,
    y: 38,
    effectLabel: '+1 Start-Level Kassier-Tempo in jedem neuen Run',
    baseCost: 5,
    factor: 2.0,
    maxLevel: 15,
  },

  // --- Ast 3: Kraft & Turbo (unten rechts) ---
  startCapacity: {
    id: 'startCapacity',
    name: 'Start-Kapazität',
    shortName: 'Start-Kapa',
    icon: '🎒',
    branch: 'active',
    parentId: null,
    x: 73,
    y: 52,
    effectLabel: 'Verdoppelt deine Basis-Tragekapazität (×2 pro Level)',
    baseCost: 4,
    factor: 2.0,
    maxLevel: Infinity,
  },
  startPickup: {
    id: 'startPickup',
    name: 'Start-Aufhebe-Tempo',
    shortName: 'Start-Pickup',
    icon: '🤲',
    branch: 'active',
    parentId: null,
    x: 88,
    y: 64,
    effectLabel: '+1 Start-Level Aufhebe-Geschwindigkeit am Transporter',
    baseCost: 4,
    factor: 1.9,
    maxLevel: 15,
  },
  turboSkill: {
    id: 'turboSkill',
    name: 'Turbo-Taste [Q]',
    shortName: 'Turbo [Q]',
    icon: '⚡',
    branch: 'active',
    parentId: 'startCapacity',
    x: 84,
    y: 85,
    effectLabel: 'Aktive [Q]-Fähigkeit: 6 s lang 3× Kassier-Tempo (25 s Cooldown)',
    baseCost: 7,
    factor: 1.0,
    maxLevel: 1,
  },

  // --- Ast 4: Automation & Crew (unten links & Mitte) ---
  bots: {
    id: 'bots',
    name: 'Mitläufer (Bots)',
    shortName: 'Helfer-Bots',
    icon: '🤖',
    branch: 'automation',
    parentId: null,
    x: 50,
    y: 84,
    effectLabel: '+1 NPC-Helfer (Bot #1 ist immer Thomas, ab #2 frei umbenennbar)',
    baseCost: 10,
    factor: 2.2,
    maxLevel: 12,
  },
  startAutomation: {
    id: 'startAutomation',
    name: 'Start-Maschinen',
    shortName: 'Start-Auto',
    icon: '⚙️',
    branch: 'automation',
    parentId: null,
    x: 13,
    y: 66,
    effectLabel: '+1 Start-Stufe Maschinen (Lv.1 EG-Einwurf, Lv.2 Aufzug, Lv.3 Vollautomatik)',
    baseCost: 8,
    factor: 2.6,
    maxLevel: 5,
  },
  logisticsSpeed: {
    id: 'logisticsSpeed',
    name: 'Maschinen-Tempo',
    shortName: 'Logistik-Speed',
    icon: '🚀',
    branch: 'automation',
    parentId: null,
    x: 32,
    y: 82,
    effectLabel: '+35 % Tempo für Fließbänder, Geld-Aufzug & Vollautomatik-Drohnen',
    baseCost: 6,
    factor: 2.0,
    maxLevel: Infinity,
  },
  logisticsCapacity: {
    id: 'logisticsCapacity',
    name: 'Maschinen-Kapazität',
    shortName: 'Logistik-Kapa',
    icon: '📦',
    branch: 'automation',
    parentId: null,
    x: 66,
    y: 82,
    effectLabel: '×2 Durchsatz für Fließbänder, Aufzug & Vollautomatik-Pipeline',
    baseCost: 8,
    factor: 2.4,
    maxLevel: Infinity,
  },
};

export const PERM_UPGRADE_IDS = Object.keys(PERM_UPGRADES);

export const BILL_TIERS = [
  { label: '5', name: '5er-Schein', color: '#4ade80', bandColor: '#14532d' },
  { label: '10', name: '10er-Schein', color: '#f87171', bandColor: '#7f1d1d' },
  { label: '20', name: '20er-Schein', color: '#60a5fa', bandColor: '#1e3a8a' },
  { label: '50', name: '50er-Schein', color: '#fb923c', bandColor: '#7c2d12' },
  { label: '100', name: '100er-Schein', color: '#34d399', bandColor: '#064e3b' },
  { label: '200', name: '200er-Schein', color: '#facc15', bandColor: '#713f12' },
  { label: '500', name: '500er-Schein', color: '#c084fc', bandColor: '#581c87' },
  { label: 'GOLD', name: 'Gold-Schein', color: '#fde047', bandColor: '#854d0e' },
  { label: 'DIAMANT', name: 'Diamant-Schein', color: '#38bdf8', bandColor: '#0c4a6e' },
];

export function calculateKronkorken(runSpent) {
  if (!Number.isFinite(runSpent) || runSpent < 1000) return 0;
  return Math.floor(Math.sqrt(runSpent / 1000));
}

// Alias for backward compatibility in any helper
export const calculateHype = calculateKronkorken;

export function getUpgradeCost(baseCost, factor, currentLevel) {
  return Math.round(baseCost * Math.pow(factor, currentLevel));
}

export function getRunUpgradeCost(upgradeId, currentLevel) {
  const def = RUN_UPGRADES[upgradeId];
  if (!def) throw new Error(`Unknown run upgrade: ${upgradeId}`);
  return getUpgradeCost(def.baseCost, def.factor, currentLevel);
}

export function getPermUpgradeCost(upgradeId, currentLevel) {
  const def = PERM_UPGRADES[upgradeId];
  if (!def) throw new Error(`Unknown perm upgrade: ${upgradeId}`);
  return getUpgradeCost(def.baseCost, def.factor, currentLevel);
}

export function isPermUpgradeUnlocked(upgradeId, permUpgrades) {
  const def = PERM_UPGRADES[upgradeId];
  if (!def) return false;
  if ((permUpgrades?.[upgradeId] ?? 0) > 0) return true;
  if (!def.parentId) return true;
  return (permUpgrades?.[def.parentId] ?? 0) >= 1;
}

export function calculateTotalInvestedKronkorken(permUpgrades) {
  let total = 0;
  for (const id of PERM_UPGRADE_IDS) {
    const level = Math.max(0, Math.floor(permUpgrades?.[id] ?? 0));
    for (let lv = 0; lv < level; lv++) {
      total += getPermUpgradeCost(id, lv);
    }
  }
  return total;
}

export function getRunDuration(permUpgrades) {
  return BASE_RUN_DURATION + (permUpgrades?.policeDelay ?? 0) * POLICE_DELAY_PER_LEVEL;
}

export function getBillValueMultiplier(permUpgrades) {
  return Math.pow(2, permUpgrades?.billSize ?? 0);
}

export function getStartCapacity(permUpgrades) {
  return (
    BASE_CARRY_CAPACITY *
    Math.pow(2, permUpgrades?.startCapacity ?? 0) *
    getBillValueMultiplier(permUpgrades)
  );
}

export function getMaxCapacity(permUpgrades, runUpgrades) {
  const startCap = getStartCapacity(permUpgrades);
  const runMult = Math.pow(1.5, runUpgrades?.capacity ?? 0);
  return startCap * runMult;
}

export function getEffectiveSpeedLevel(permUpgrades, runUpgrades) {
  return (permUpgrades?.startSpeed ?? 0) + (runUpgrades?.speed ?? 0);
}

export function getWalkSpeed(runUpgrades, permUpgrades = null) {
  const level = (runUpgrades?.speed ?? 0) + (permUpgrades?.startSpeed ?? 0);
  const mult = Math.min(4.0, 1 + 0.15 * level);
  return BASE_WALK_SPEED * mult;
}

export function getCheckoutMultiplier(runUpgrades, permUpgrades = null) {
  const level = (runUpgrades?.checkout ?? 0) + (permUpgrades?.startCheckout ?? 0);
  return Math.pow(1.25, level);
}

export function getEffectivePickupLevel(permUpgrades, runUpgrades) {
  return (permUpgrades?.startPickup ?? 0) + (runUpgrades?.pickup ?? 0);
}

/**
 * Feste Aufhebe-Rate (Huebenthaler / Sek.), skaliert mit Schein-Größe & Aufhebe-Tempo-Upgrades!
 */
export function getPickupRate(permUpgrades, runUpgrades) {
  const level = getEffectivePickupLevel(permUpgrades, runUpgrades);
  return BASE_PICKUP_RATE * getBillValueMultiplier(permUpgrades) * Math.pow(1.6, level);
}

export function getActiveBoostMultiplier(buffs = null) {
  let mult = 1;
  if (buffs && buffs.goldCaseTimer > 0) mult *= GOLD_CASE_MULTIPLIER;
  if (buffs && buffs.turboActiveTimer > 0) mult *= TURBO_MULTIPLIER;
  return mult;
}

export function getShopById(shopId) {
  return SHOPS.find((s) => s.id === shopId) ?? null;
}

export function getShopSpendRate(shop, runUpgrades, buffs = null, permUpgrades = null) {
  return (
    shop.baseSpendRate *
    getCheckoutMultiplier(runUpgrades, permUpgrades) *
    getActiveBoostMultiplier(buffs)
  );
}

export function isShopUnlocked(shop, runSpent) {
  return runSpent >= shop.unlockThreshold;
}

export function getHighestUnlockedShop(runSpent) {
  let highest = SHOPS[0];
  for (const shop of SHOPS) {
    if (runSpent >= shop.unlockThreshold) {
      highest = shop;
    }
  }
  return highest;
}

export function getNextLockedShop(runSpent) {
  for (const shop of SHOPS) {
    if (runSpent < shop.unlockThreshold) {
      return shop;
    }
  }
  return null;
}

export function getBillStyle(billSizeLevel) {
  const idx = Math.max(0, Math.min(BILL_TIERS.length - 1, billSizeLevel ?? 0));
  return BILL_TIERS[idx];
}

export function getBotStats(permUpgrades, runUpgrades, targetShop, buffs = null) {
  const maxCapacity = getMaxCapacity(permUpgrades, runUpgrades) * 0.65;
  const moveSpeed = Math.max(5.5, getWalkSpeed(runUpgrades, permUpgrades) * 0.85);
  const spendRate = targetShop
    ? getShopSpendRate(targetShop, runUpgrades, buffs, permUpgrades) * 0.65
    : 50;
  const pickupRate = Math.max(getPickupRate(permUpgrades, runUpgrades) * 0.75, maxCapacity / 1.8);
  return { maxCapacity, moveSpeed, spendRate, pickupRate };
}

export function getLogisticsSpeedMultiplier(permUpgrades) {
  return 1 + 0.35 * (permUpgrades?.logisticsSpeed ?? 0);
}

export function getLogisticsCapacityMultiplier(permUpgrades) {
  return Math.pow(2, permUpgrades?.logisticsCapacity ?? 0);
}

export function getEffectiveAutomationLevel(permUpgrades, runUpgrades) {
  return (permUpgrades?.startAutomation ?? 0) + (runUpgrades?.automation ?? 0);
}

/**
 * 4-Stufen-Automatisierung (nur Geld-Transport & -Verkauf, Run-Upgrades bleiben Selbstkauf):
 * - Lv. 0: Handarbeit (+ optionale Mitläufer-Bots) – alles selbst tragen & abgeben
 * - Lv. 1: Teilautomatik 1 (EG-Fließbänder mit Einwurfstation – KEIN passiver Durchsatz ab Van!)
 * - Lv. 2: Teilautomatik 2 (+ Gläserner 1.-Stock-Aufzug & OG-Bänder – weiterhin manuell füttern!)
 * - Lv. 3+: Echte Vollautomatik (Van-Zuführung, Überkopf-Rohrpost & 6 Drohnen übernehmen den GANZEN Prozess!)
 */
export function getAutomationStats(permUpgrades, runUpgrades, runSpent, buffs = null) {
  const autoLv = getEffectiveAutomationLevel(permUpgrades, runUpgrades);
  const beltsActive = autoLv >= 1;
  const elevatorActive = autoLv >= 2;
  const fullAutoActive = autoLv >= 3;

  let targetShop = SHOPS[0];
  for (const shop of SHOPS) {
    if (!isShopUnlocked(shop, runSpent)) continue;
    if (!elevatorActive && shop.floor > 1) continue;
    targetShop = shop;
  }

  const speedMult = getLogisticsSpeedMultiplier(permUpgrades);
  const capacityMult = getLogisticsCapacityMultiplier(permUpgrades);
  const checkoutMult = getCheckoutMultiplier(runUpgrades, permUpgrades);
  const boostMult = getActiveBoostMultiplier(buffs);

  // Passiver End-to-End-Durchsatz direkt vom Van greift ERST ab Lv. 3 (Vollautomatik)!
  const fullAutoMult = fullAutoActive ? 2.4 * Math.pow(1.65, autoLv - 3) : 0;
  const throughputPerSec = fullAutoActive
    ? targetShop.baseSpendRate * fullAutoMult * speedMult * capacityMult * checkoutMult * boostMult
    : 0;

  // Teilautomatik-Ablade-Tempo an der Band-Einwurfstation (Lv. 1+ EG, ab Lv. 2+ auch 1. OG)
  const beltUnloadRate = beltsActive
    ? targetShop.baseSpendRate *
      (fullAutoActive ? 2.4 : elevatorActive ? 1.85 : 1.45) *
      speedMult *
      checkoutMult *
      boostMult
    : 0;

  // Aufzug-Ablade-Tempo direkt am 1.-Stock-Geld-Aufzug (ab Lv. 2+)
  const autoUnloadRate = elevatorActive ? beltUnloadRate : 0;

  const stageLabel = fullAutoActive
    ? 'Stufe 4: Vollautomatik (ab Van)'
    : elevatorActive
      ? 'Stufe 3: Teilautomatik (Aufzug & Bänder)'
      : beltsActive
        ? 'Stufe 3: Teilautomatik (EG-Fließbänder)'
        : (permUpgrades?.bots ?? 0) > 0
          ? 'Stufe 2: Helfer-Bots'
          : 'Stufe 1: Handarbeit';

  return {
    level: autoLv,
    beltsActive,
    elevatorActive,
    fullAutoActive,
    stageLabel,
    targetShop,
    speedMult,
    capacityMult,
    throughputPerSec,
    beltUnloadRate,
    autoUnloadRate,
  };
}

/**
 * Berechnet, wie viele Level man mit dem vorhandenen Cashback maximal kaufen kann (MAX-Buy QoL).
 */
export function calculateMaxAffordableRunUpgrade(upgradeId, currentLevel, cashback) {
  const def = RUN_UPGRADES[upgradeId];
  if (!def || cashback <= 0) return { count: 0, totalCost: 0 };

  let level = currentLevel;
  let remaining = cashback;
  let count = 0;
  let totalCost = 0;

  while (level < def.maxLevel && count < 100) {
    const cost = getRunUpgradeCost(upgradeId, level);
    if (remaining + 1e-6 < cost) break;
    remaining -= cost;
    totalCost += cost;
    level += 1;
    count += 1;
  }

  return { count, totalCost };
}

/**
 * Wählt anhand eines Zufallswertes [0, 1) ein Slotmachine-Ergebnis mit positiver Auszahlungsquote.
 */
export function rollSlotOutcome(rand = Math.random()) {
  const totalWeight = SLOT_OUTCOMES.reduce((acc, o) => acc + o.weight, 0);
  let target = Math.max(0, Math.min(0.999999, rand)) * totalWeight;
  for (const outcome of SLOT_OUTCOMES) {
    target -= outcome.weight;
    if (target < 0) return outcome;
  }
  return SLOT_OUTCOMES[0];
}

export function getSlotExpectedReturnRatio() {
  const totalWeight = SLOT_OUTCOMES.reduce((acc, o) => acc + o.weight, 0);
  return SLOT_OUTCOMES.reduce((acc, o) => acc + (o.weight / totalWeight) * o.cashbackMult, 0);
}

/**
 * Gegenläufige Rolltreppen:
 * - Rechte Rolltreppe (`rightRamp`): fährt HOCH ins 1. OG (Richtung -Z)
 * - Linke Rolltreppe (`leftRamp`): fährt RUNTER ins EG (Richtung +Z)
 */
export function getEscalatorConveyorVz(surface) {
  if (surface === 'rightRamp') return -ESCALATOR_SPEED;
  if (surface === 'leftRamp') return ESCALATOR_SPEED;
  return 0;
}

export function getEscalatorState(surface, playerMoveVz = 0) {
  const conveyorVz = getEscalatorConveyorVz(surface);
  if (conveyorVz === 0) return null;

  const direction = conveyorVz < 0 ? 'up' : 'down';
  const movingAgainst =
    Math.abs(playerMoveVz) > 0.25 && Math.sign(playerMoveVz) !== Math.sign(conveyorVz);
  const mode = movingAgainst ? 'against' : 'boost';

  return {
    direction,
    mode,
    conveyorVz,
    speedDelta: movingAgainst ? -ESCALATOR_SPEED : ESCALATOR_SPEED,
  };
}

/**
 * Formatiert den reinen Zahlenwert (ohne Währungssymbol) – ideal zum Kombinieren mit dem echten ue-Logo!
 */
export function formatAmountNumber(amount) {
  if (!Number.isFinite(amount) || amount <= 0) return '0';
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';

  if (abs >= 1_000_000_000_000) {
    return `${sign}${(abs / 1_000_000_000_000).toFixed(2).replace('.', ',')} Bio.`;
  }
  if (abs >= 1_000_000_000) {
    return `${sign}${(abs / 1_000_000_000).toFixed(2).replace('.', ',')} Mrd.`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${(abs / 1_000_000).toFixed(2).replace('.', ',')} Mio.`;
  }
  if (abs >= 10_000) {
    return `${sign}${(abs / 1_000).toFixed(1).replace('.', ',')} Tsd.`;
  }
  return `${sign}${Math.floor(abs).toLocaleString('de-DE')}`;
}

/**
 * Plaintext-Formatierung (z. B. für Logs, Accessibility & Tests) mit „HT“ (Huebenthaler).
 */
export function formatMoney(amount) {
  return `${formatAmountNumber(amount)} HT`;
}

export function formatInteger(value) {
  if (!Number.isFinite(value)) return '0';
  return Math.floor(value).toLocaleString('de-DE');
}

export function formatTimer(seconds) {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const tenths = Math.floor((clamped - Math.floor(clamped)) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}
