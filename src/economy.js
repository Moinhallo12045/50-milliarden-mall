export const GOAL_AMOUNT = 50_000_000_000; // 50 Mrd. €
export const BASE_RUN_DURATION = 150; // Sekunden (2:30 Min.)
export const POLICE_DELAY_PER_LEVEL = 25; // Sekunden pro Level
export const CASHBACK_RATE = 0.2; // 20 % Cashback
export const BASE_CARRY_CAPACITY = 500; // 500 € Start-Kapazität
export const BASE_WALK_SPEED = 6; // 6 m/s
export const SPRINT_MULTIPLIER = 1.48;
export const PICKUP_FILL_SECONDS = 0.85; // Volles Inventar am Transporter in ~0,85s
export const ESCALATOR_SPEED = 4.5; // Förderband-Tempo (m/s): Rechts hoch (-Z), Links runter (+Z)

// Action & Escalation constants (v2.0)
export const GAMBA_DURATION = 10; // Sekunden
export const GAMBA_MULTIPLIER = 5; // 5× Ausgabetempo
export const GAMBA_SPAWN_MIN_SEC = 20;
export const GAMBA_SPAWN_MAX_SEC = 30;
export const GAMBA_LIFETIME_SEC = 18;

export const TURBO_DURATION = 6; // Sekunden
export const TURBO_MULTIPLIER = 3; // 3× Kassier-Tempo
export const TURBO_COOLDOWN = 25; // Sekunden Gesamt-Cooldown

export const SPEEDRUN_TARGET_SECONDS = 60; // Sub-60-Sekunden-Anreiz

export const DEFAULT_BOT_NAMES = [
  'Thomas',
  'Alina',
  'Dävid',
  'Basti',
  'Vik',
  'Sephiron',
  'Domtendo',
  'Mezzo-Hater',
  'Spezi-Bot',
  'Monopoly-Boss',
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
    color: '#38bdf8',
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
    color: '#fb923c',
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
    color: '#3b82f6',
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
    color: '#f59e0b',
    accentColor: '#18181b',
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
    color: '#ef4444',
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
    color: '#14b8a6',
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
    color: '#a855f7',
    accentColor: '#f0abfc',
    description: 'Schwerlastraketen, Mond-Grundstücke & Orbit-Hotels',
  },
];

export const RUN_UPGRADES = {
  capacity: {
    id: 'capacity',
    name: 'Tragekapazität',
    hotkey: '1',
    effectLabel: '+50 % Kapazität pro Level',
    baseCost: 100,
    factor: 1.6,
    maxLevel: Infinity,
  },
  speed: {
    id: 'speed',
    name: 'Lauftempo',
    hotkey: '2',
    effectLabel: '+15 % Speed pro Level',
    baseCost: 150,
    factor: 1.8,
    maxLevel: 20,
  },
  checkout: {
    id: 'checkout',
    name: 'Kassier-Tempo',
    hotkey: '3',
    effectLabel: '+25 % Ausgaben/Sek. pro Level',
    baseCost: 200,
    factor: 1.7,
    maxLevel: Infinity,
  },
  automation: {
    id: 'automation',
    name: 'Fließbänder & Aufzug',
    hotkey: '4',
    effectLabel:
      'Lv.1: EG-Fließbänder • Lv.2: 1.-Stock-Aufzug + Auto-Abladen • Lv.3+: +60 % Durchsatz',
    baseCost: 600,
    factor: 2.4,
    maxLevel: Infinity,
  },
};

export const SKILL_BRANCHES = {
  comfort: { id: 'comfort', label: 'Komfort & Zeit', color: '#38bdf8' },
  cash: { id: 'cash', label: 'Kasse & Gamba', color: '#facc15' },
  active: { id: 'active', label: 'Kraft & Active Skill', color: '#f472b6' },
  automation: { id: 'automation', label: 'Automation & Crew', color: '#4ade80' },
};

/**
 * 2D-Hype-Skilltree (10 Knoten über 4 Äste, normalisierte Koordinaten x/y in %).
 * Kern-Upgrades aus v1.4 hängen direkt am zentralen Hype-Kern (100 % Savegame-kompatibel),
 * während spezialisierte Perks (Smartphone-Banking, Gamba-Koffer, [Q]-Turbo) als Ast-Enden verzweigen.
 */
export const PERM_UPGRADES = {
  autoInteract: {
    id: 'autoInteract',
    name: 'Geld-Staubsauger',
    shortName: 'Staubsauger',
    icon: '🧲',
    branch: 'comfort',
    parentId: null,
    x: 28,
    y: 22,
    effectLabel: 'Automatisches Aufnehmen am Van & Ausgeben in allen Läden (kein [E] mehr nötig)',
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
    x: 10,
    y: 22,
    effectLabel: 'Run-Upgrades ([Tab]/[U] & [1]–[4]) von überall öffnen – ohne Terminal am Van',
    baseCost: 4,
    factor: 1.0,
    maxLevel: 1,
  },
  policeDelay: {
    id: 'policeDelay',
    name: 'Polizei-Verzögerung',
    shortName: 'Mehr Zeit',
    icon: '⏱️',
    branch: 'comfort',
    parentId: null,
    x: 22,
    y: 50,
    effectLabel: '+25 Sekunden Polizei-Timer pro Level',
    baseCost: 3,
    factor: 1.8,
    maxLevel: Infinity,
  },
  billSize: {
    id: 'billSize',
    name: 'Schein-Größe',
    shortName: 'Scheine ×2',
    icon: '💶',
    branch: 'cash',
    parentId: null,
    x: 72,
    y: 22,
    effectLabel: 'Multipliziert Geldwert pro Trage-Slot (×2)',
    baseCost: 5,
    factor: 2.5,
    maxLevel: Infinity,
  },
  gambaDrops: {
    id: 'gambaDrops',
    name: 'Gamba-Koffer',
    shortName: 'Gamba 5×',
    icon: '🎰',
    branch: 'cash',
    parentId: 'billSize',
    x: 90,
    y: 22,
    effectLabel: 'Spawnt alle 20–30 s Bonus-Koffer am Van → 10 s lang 5× Ausgabetempo!',
    baseCost: 6,
    factor: 1.0,
    maxLevel: 1,
  },
  startCapacity: {
    id: 'startCapacity',
    name: 'Start-Kapazität',
    shortName: 'Start-Kapa',
    icon: '🎒',
    branch: 'active',
    parentId: null,
    x: 78,
    y: 50,
    effectLabel: 'Erhöht Basis-Tragekapazität (×2)',
    baseCost: 4,
    factor: 2.0,
    maxLevel: Infinity,
  },
  turboSkill: {
    id: 'turboSkill',
    name: 'Turbo-Taste [Q]',
    shortName: 'Turbo [Q]',
    icon: '⚡',
    branch: 'active',
    parentId: 'startCapacity',
    x: 90,
    y: 76,
    effectLabel: 'Aktive [Q]-Fähigkeit: 6 s lang 3× Kassier-Tempo (25 s Cooldown)',
    baseCost: 7,
    factor: 1.0,
    maxLevel: 1,
  },
  bots: {
    id: 'bots',
    name: 'Mitläufer (Bots)',
    shortName: 'Bots',
    icon: '🤖',
    branch: 'automation',
    parentId: null,
    x: 50,
    y: 82,
    effectLabel: '+1 umbenennbarer NPC-Helfer trägt & gibt selbstständig Geld aus',
    baseCost: 10,
    factor: 2.2,
    maxLevel: 12,
  },
  logisticsSpeed: {
    id: 'logisticsSpeed',
    name: 'Aufzug- & Band-Tempo',
    shortName: 'Band-Tempo',
    icon: '🚀',
    branch: 'automation',
    parentId: null,
    x: 27,
    y: 80,
    effectLabel: '+35 % Tempo für Fließbänder & Geld-Aufzug pro Level',
    baseCost: 6,
    factor: 2.0,
    maxLevel: Infinity,
  },
  logisticsCapacity: {
    id: 'logisticsCapacity',
    name: 'Aufzug- & Band-Kapa',
    shortName: 'Band-Kapa',
    icon: '📦',
    branch: 'automation',
    parentId: null,
    x: 71,
    y: 82,
    effectLabel: 'Geld-Kapazität pro Ladung ×2',
    baseCost: 8,
    factor: 2.2,
    maxLevel: Infinity,
  },
};

export const PERM_UPGRADE_IDS = Object.keys(PERM_UPGRADES);

export const BILL_TIERS = [
  { name: '5 €-Schein', color: '#86efac', bandColor: '#166534', label: '5 €' },
  { name: '10 €-Schein', color: '#fda4af', bandColor: '#9f1239', label: '10 €' },
  { name: '20 €-Schein', color: '#93c5fd', bandColor: '#1e40af', label: '20 €' },
  { name: '50 €-Schein', color: '#fdba74', bandColor: '#9a3412', label: '50 €' },
  { name: '100 €-Schein', color: '#4ade80', bandColor: '#14532d', label: '100 €' },
  { name: '200 €-Schein', color: '#fde047', bandColor: '#854d0e', label: '200 €' },
  { name: '500 €-Schein', color: '#d8b4fe', bandColor: '#6b21a8', label: '500 €' },
  { name: 'Gold-Bündel', color: '#facc15', bandColor: '#713f12', label: 'GOLD' },
  { name: 'Platin-Scheck', color: '#67e8f9', bandColor: '#155e75', label: 'PLATIN' },
  { name: 'Diamant-Anleihe', color: '#f472b6', bandColor: '#831843', label: 'DIAMANT' },
];

export function getUpgradeCost(baseCost, factor, level) {
  return Math.round(baseCost * Math.pow(factor, Math.max(0, level)));
}

export function getRunUpgradeCost(upgradeId, level) {
  const def = RUN_UPGRADES[upgradeId];
  if (!def) {
    throw new Error(`Unbekanntes Run-Upgrade: ${upgradeId}`);
  }
  return getUpgradeCost(def.baseCost, def.factor, level);
}

export function getPermUpgradeCost(upgradeId, level) {
  const def = PERM_UPGRADES[upgradeId];
  if (!def) {
    throw new Error(`Unbekanntes Prestige-Upgrade: ${upgradeId}`);
  }
  return getUpgradeCost(def.baseCost, def.factor, level);
}

export function isPermUpgradeUnlocked(upgradeId, permUpgrades) {
  const def = PERM_UPGRADES[upgradeId];
  if (!def) return false;
  if ((permUpgrades?.[upgradeId] ?? 0) > 0) return true;
  if (!def.parentId) return true;
  return (permUpgrades?.[def.parentId] ?? 0) >= 1;
}

export function calculateTotalInvestedHype(permUpgrades) {
  let total = 0;
  for (const id of PERM_UPGRADE_IDS) {
    const level = Math.max(0, Math.floor(permUpgrades?.[id] ?? 0));
    for (let lv = 0; lv < level; lv++) {
      total += getPermUpgradeCost(id, lv);
    }
  }
  return total;
}

export function calculateHype(runSpent) {
  if (!Number.isFinite(runSpent) || runSpent <= 0) return 0;
  return Math.floor(Math.sqrt(runSpent / 1000));
}

export function getRunDuration(permUpgrades) {
  const delayLevel = permUpgrades?.policeDelay ?? 0;
  return BASE_RUN_DURATION + delayLevel * POLICE_DELAY_PER_LEVEL;
}

export function getBillValueMultiplier(permUpgrades) {
  return Math.pow(2, permUpgrades?.billSize ?? 0);
}

export function getStartCapacity(permUpgrades) {
  const startCapMult = Math.pow(2, permUpgrades?.startCapacity ?? 0);
  return BASE_CARRY_CAPACITY * startCapMult * getBillValueMultiplier(permUpgrades);
}

export function getMaxCapacity(permUpgrades, runUpgrades) {
  const runCapMult = Math.pow(1.5, runUpgrades?.capacity ?? 0);
  return getStartCapacity(permUpgrades) * runCapMult;
}

export function getWalkSpeed(runUpgrades) {
  const level = Math.min(RUN_UPGRADES.speed.maxLevel, runUpgrades?.speed ?? 0);
  return BASE_WALK_SPEED * (1 + 0.15 * level);
}

export function getCheckoutMultiplier(runUpgrades) {
  return Math.pow(1.25, runUpgrades?.checkout ?? 0);
}

export function getActiveBoostMultiplier(buffs = null) {
  let mult = 1;
  if (buffs && buffs.gambaTimer > 0) mult *= GAMBA_MULTIPLIER;
  if (buffs && buffs.turboActiveTimer > 0) mult *= TURBO_MULTIPLIER;
  return mult;
}

export function getShopById(shopId) {
  return SHOPS.find((s) => s.id === shopId) ?? null;
}

export function getShopSpendRate(shop, runUpgrades, buffs = null) {
  return shop.baseSpendRate * getCheckoutMultiplier(runUpgrades) * getActiveBoostMultiplier(buffs);
}

export function getPickupRate(permUpgrades, runUpgrades) {
  return getMaxCapacity(permUpgrades, runUpgrades) / PICKUP_FILL_SECONDS;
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
  const moveSpeed = Math.max(5.5, getWalkSpeed(runUpgrades) * 0.85);
  const spendRate = targetShop ? getShopSpendRate(targetShop, runUpgrades, buffs) * 0.65 : 50;
  const pickupRate = maxCapacity / 1.0;
  return { maxCapacity, moveSpeed, spendRate, pickupRate };
}

export function getLogisticsSpeedMultiplier(permUpgrades) {
  return 1 + 0.35 * (permUpgrades?.logisticsSpeed ?? 0);
}

export function getLogisticsCapacityMultiplier(permUpgrades) {
  return Math.pow(2, permUpgrades?.logisticsCapacity ?? 0);
}

export function getHighestUnlockedShopForFloor(runSpent, maxFloor = 2) {
  let highest = SHOPS[0];
  for (const shop of SHOPS) {
    if (shop.floor <= maxFloor && runSpent >= shop.unlockThreshold) {
      highest = shop;
    }
  }
  return highest;
}

/**
 * Berechnet den Status & Durchsatz des temporären Fließband-/Aufzug-Systems
 * kombiniert mit den permanenten Tempo- und Kapazitäts-Upgrades + aktiven Buffs.
 */
export function getAutomationStats(permUpgrades, runUpgrades, runSpent, buffs = null) {
  const level = runUpgrades?.automation ?? 0;
  const beltsActive = level >= 1;
  const elevatorActive = level >= 2;
  const speedMult = getLogisticsSpeedMultiplier(permUpgrades);
  const capacityMult = getLogisticsCapacityMultiplier(permUpgrades);
  const targetShop = getHighestUnlockedShopForFloor(runSpent, elevatorActive ? 2 : 1);

  if (!beltsActive) {
    return {
      level: 0,
      beltsActive: false,
      elevatorActive: false,
      targetShop,
      speedMult,
      capacityMult,
      throughputPerSec: 0,
      autoUnloadRate: 0,
    };
  }

  const runMult = Math.pow(1.6, Math.max(0, level - 1));
  const shopRate = getShopSpendRate(targetShop, runUpgrades, buffs);
  const throughputPerSec = shopRate * 0.45 * runMult * speedMult * capacityMult;
  const autoUnloadRate = elevatorActive ? shopRate * 2.2 * speedMult : 0;

  return {
    level,
    beltsActive,
    elevatorActive,
    targetShop,
    speedMult,
    capacityMult,
    throughputPerSec,
    autoUnloadRate,
  };
}

/**
 * Liefert die Z-Förderbandgeschwindigkeit der gegenläufigen Rolltreppen:
 * - rightRamp: fährt hoch (EG -> OG, Richtung -Z) => -ESCALATOR_SPEED
 * - leftRamp:  fährt runter (OG -> EG, Richtung +Z) => +ESCALATOR_SPEED
 * - ground/upper: 0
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
  const against =
    (conveyorVz < 0 && playerMoveVz > 0.25) || (conveyorVz > 0 && playerMoveVz < -0.25);
  return {
    direction,
    conveyorVz,
    mode: against ? 'against' : 'boost',
    speedDelta: against ? -ESCALATOR_SPEED : ESCALATOR_SPEED,
  };
}

export function formatMoney(value) {
  if (!Number.isFinite(value) || value <= 0) return '0 €';
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';

  if (abs < 10_000) {
    return `${sign}${Math.floor(abs).toLocaleString('de-DE')} €`;
  }
  if (abs < 1_000_000) {
    const k = abs / 1_000;
    return `${sign}${k.toLocaleString('de-DE', {
      minimumFractionDigits: k >= 100 ? 0 : 1,
      maximumFractionDigits: k >= 100 ? 1 : 2,
    })} Tsd. €`;
  }
  if (abs < 1_000_000_000) {
    const m = abs / 1_000_000;
    return `${sign}${m.toLocaleString('de-DE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} Mio. €`;
  }
  if (abs < 1_000_000_000_000) {
    const b = abs / 1_000_000_000;
    return `${sign}${b.toLocaleString('de-DE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} Mrd. €`;
  }
  const t = abs / 1_000_000_000_000;
  return `${sign}${t.toLocaleString('de-DE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} Bio. €`;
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
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return `${mm}:${ss}.${tenths}`;
}
