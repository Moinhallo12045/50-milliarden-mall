export const GOAL_AMOUNT = 50_000_000_000; // 50 Mrd. Huebenthaler
export const BASE_RUN_DURATION = 150; // Sekunden (2:30 Min.)
export const POLICE_DELAY_PER_LEVEL = 35; // Sekunden pro Level (Polizei-Verzögerung)
export const TRAFFIC_JAM_DELAY_PER_LEVEL = 55; // Sekunden pro Level (Innenstadt-Stau)
export const MALL_PHANTOM_DELAY_BONUS = 60; // Sekunden Bonus (Mall-Phantom)
export const CASHBACK_RATE = 0.1; // 10 % Basis-Cashback auf alle Ausgaben
export const BASE_CARRY_CAPACITY = 500; // 500 Huebenthaler Start-Kapazität
export const BASE_PICKUP_RATE = 260; // Basis-Aufhebe-Rate (Huebenthaler / Sek.)
export const BASE_WALK_SPEED = 6; // 6 m/s
export const SPRINT_MULTIPLIER = 1.48;
export const ESCALATOR_SPEED = 4.5; // Förderband-Tempo (m/s): Rechts hoch (-Z), Links runter (+Z)

// Physikalischer Rohrpost-/Drohnen-Anlauf je Run & Laden-Stufe
export const AUTOMATION_STARTUP_RAMP_SEC = 2.0;
export const AUTOMATION_TIER_RAMP_SEC = 1.0;

// Goldkoffer & Turbo-Boost (Basiswerte)
export const GOLD_CASE_DURATION = 10; // Sekunden
export const GOLD_CASE_MULTIPLIER = 5; // 5× Ausgabetempo
export const GOLD_CASE_SPAWN_MIN_SEC = 20;
export const GOLD_CASE_SPAWN_MAX_SEC = 30;
export const GOLD_CASE_LIFETIME_SEC = 18;
export const GOLD_CASE_PICKUP_RADIUS = 2.15;

export const TURBO_DURATION = 6; // Sekunden
export const TURBO_MULTIPLIER = 3; // 3× Kassier-Tempo
export const TURBO_COOLDOWN = 25; // Sekunden Gesamt-Cooldown

export const SPEEDRUN_TARGET_SECONDS = 60; // Late-Game-Ziel: Sub-60s
export const SPEEDRUN_LEGEND_SECONDS = 30; // Endgame-Krone: Sub-30s (mehrstündiger Ausbau!)

// Geheime Slotmachine hinter dem Huebenthaler-Poster:
// Einsatz in Cashback, bis zu 10 Spins pro Run, positive Auszahlungsquote (~131,6 % EV) + Bonus-Kronkorken.
export const SLOT_MIN_BET = 50;
export const SLOT_MAX_SPINS_PER_RUN = 10;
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
    baseSpendRate: 40,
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
    baseSpendRate: 280,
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
    baseSpendRate: 2_200,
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
    baseSpendRate: 20_000,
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
    baseSpendRate: 360_000,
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
    baseSpendRate: 14_000_000,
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
    baseSpendRate: 185_000_000,
    unlockThreshold: 5_000_000_000,
    color: '#7c3aed',
    accentColor: '#e9d5ff',
    description: 'Schwerlastraketen, Mond-Grundstücke & Orbit-Hotels',
  },
];

// Mapping für Legacy-v3.0–v3.4-Spielstände (`start*` -> v4-Basis-IDs)
export const LEGACY_START_UPGRADE_MAP = {
  startCapacity: 'capacity',
  startSpeed: 'speed',
  startCheckout: 'checkout',
  startPickup: 'pickup',
  startAutomation: 'automation',
};

// Exakte Kostentabelle der v3.5–v3.7-Knoten für verlustfreie Best-Effort-Migration (v4 -> v5)
export const LEGACY_V4_UPGRADE_DEFS = {
  autoInteract: { currency: 'kronkorken', baseCost: 2, factor: 1.0, maxLevel: 1 },
  mobileBanking: { currency: 'kronkorken', baseCost: 4, factor: 1.0, maxLevel: 1 },
  speed: { currency: 'cashback', baseCost: 180, factor: 2.25, maxLevel: 20 },
  policeDelay: { currency: 'kronkorken', baseCost: 3, factor: 1.85, maxLevel: 12 },
  billSize: { currency: 'kronkorken', baseCost: 5, factor: 2.5, maxLevel: 16 },
  goldCaseDrops: { currency: 'kronkorken', baseCost: 6, factor: 1.0, maxLevel: 1 },
  checkout: { currency: 'cashback', baseCost: 250, factor: 2.35, maxLevel: 25 },
  capacity: { currency: 'cashback', baseCost: 50, factor: 2.2, maxLevel: 30 },
  pickup: { currency: 'cashback', baseCost: 140, factor: 2.2, maxLevel: 30 },
  turboSkill: { currency: 'kronkorken', baseCost: 7, factor: 1.0, maxLevel: 1 },
  automation: { currency: 'cashback', baseCost: 1_200, factor: 4.8, maxLevel: 12 },
  logisticsSpeed: { currency: 'kronkorken', baseCost: 8, factor: 2.05, maxLevel: 15 },
  logisticsCapacity: { currency: 'kronkorken', baseCost: 12, factor: 2.2, maxLevel: 15 },
  bots: { currency: 'kronkorken', baseCost: 10, factor: 2.45, maxLevel: 12 },
};

// Virtuelle Pixel-Bühne für die interaktive Pan-&-Zoom-Skilltree-Karte (kollisionsfrei geplant)
export const SKILLTREE_STAGE = {
  width: 1760,
  height: 660,
  coreX: 960,
  coreY: 330,
  nodeWidth: 142,
  nodeHeight: 46,
  coreRadius: 35,
};

export const SKILL_BRANCHES = {
  comfort: {
    id: 'comfort',
    label: 'Komfort & Tempo',
    shortLabel: 'Komfort',
    color: 'var(--branch-comfort)',
    focusX: 470,
    focusY: 195,
  },
  cash: {
    id: 'cash',
    label: 'Kasse & Bonus',
    shortLabel: 'Kasse',
    color: 'var(--branch-cash)',
    focusX: 1380,
    focusY: 190,
  },
  active: {
    id: 'active',
    label: 'Kraft & Turbo',
    shortLabel: 'Kraft',
    color: 'var(--branch-active)',
    focusX: 1380,
    focusY: 470,
  },
  automation: {
    id: 'automation',
    label: 'Automation & Crew',
    shortLabel: 'Automation',
    color: 'var(--branch-automation)',
    focusX: 470,
    focusY: 485,
  },
};

/**
 * Tiefer Skilltree (34 Knoten über 4 Äste, 4–5 Tiefenstufen, max. Lv. 1–5 pro Knoten):
 * - 4 Einstiegs-Knoten am Kern (Cashback), daraus verzweigte Pfade mit spezialisierten
 *   Cashback-Stufen, Kronkorken-Perks und 4 Endgame-Meilensteinen (Keystones).
 */
export const PERM_UPGRADES = {
  // =========================================================================
  // AST 1 (NW): KOMFORT & TEMPO — 8 Knoten, Tiefe 5
  // =========================================================================
  speed: {
    id: 'speed',
    name: 'Laufschuhe',
    shortName: 'Laufschuhe',
    icon: '👟',
    currency: 'cashback',
    branch: 'comfort',
    tier: 1,
    parentId: null,
    x: 804,
    y: 222,
    effectLabel: '+15 % Lauftempo pro Level durch die gesamte Mall (max. Lv. 4)',
    baseCost: 80,
    factor: 2.4,
    maxLevel: 4,
  },
  autoInteract: {
    id: 'autoInteract',
    name: 'Geld-Staubsauger',
    shortName: 'Staubsauger',
    icon: '🧲',
    currency: 'kronkorken',
    branch: 'comfort',
    tier: 2,
    parentId: 'speed',
    x: 628,
    y: 128,
    effectLabel: 'Nimmt am Van automatisch auf & gibt in allen Läden selbstständig aus',
    baseCost: 2,
    factor: 1.0,
    maxLevel: 1,
  },
  mobileBanking: {
    id: 'mobileBanking',
    name: 'Smartphone-Banking',
    shortName: 'Mobile-App',
    icon: '📱',
    currency: 'kronkorken',
    branch: 'comfort',
    tier: 3,
    parentId: 'autoInteract',
    x: 452,
    y: 96,
    effectLabel: 'Öffnet den Skilltree ([Tab]/[U]) jederzeit von überall in der Mall',
    baseCost: 4,
    factor: 1.0,
    maxLevel: 1,
  },
  escalatorExpress: {
    id: 'escalatorExpress',
    name: 'Rolltreppen-Express',
    shortName: 'Rolltreppen',
    icon: '🎢',
    currency: 'kronkorken',
    branch: 'comfort',
    tier: 4,
    parentId: 'mobileBanking',
    x: 276,
    y: 96,
    effectLabel: '+65 % Rolltreppen-Schub zwischen EG & OG sowie +18 % Lauftempo',
    baseCost: 14,
    factor: 1.0,
    maxLevel: 1,
  },
  sprintShoes: {
    id: 'sprintShoes',
    name: 'Sprint-Sohlen',
    shortName: 'Sprint-Sohlen',
    icon: '💨',
    currency: 'cashback',
    branch: 'comfort',
    tier: 2,
    parentId: 'speed',
    x: 628,
    y: 256,
    effectLabel: '+16 % Lauftempo & +10 % stärkerer [Shift]-Sprint pro Level (max. Lv. 4)',
    baseCost: 1_400,
    factor: 3.2,
    maxLevel: 4,
  },
  policeDelay: {
    id: 'policeDelay',
    name: 'Polizei-Verzögerung',
    shortName: 'Mehr Zeit',
    icon: '⏱️',
    currency: 'kronkorken',
    branch: 'comfort',
    tier: 3,
    parentId: 'sprintShoes',
    x: 452,
    y: 256,
    effectLabel: '+35 Sekunden bis zum Eintreffen der Polizei pro Level (max. Lv. 4)',
    baseCost: 3,
    factor: 2.1,
    maxLevel: 4,
  },
  trafficJam: {
    id: 'trafficJam',
    name: 'Innenstadt-Stau',
    shortName: 'Stadt-Stau',
    icon: '🚦',
    currency: 'kronkorken',
    branch: 'comfort',
    tier: 4,
    parentId: 'policeDelay',
    x: 276,
    y: 256,
    effectLabel: 'Blockiert die Zufahrt: +55 Sekunden pro Level auf den Polizei-Timer (max. Lv. 3)',
    baseCost: 26,
    factor: 2.6,
    maxLevel: 3,
  },
  mallPhantom: {
    id: 'mallPhantom',
    name: 'Mall-Phantom',
    shortName: 'Mall-Phantom',
    icon: '👻',
    currency: 'kronkorken',
    branch: 'comfort',
    tier: 5,
    isKeystone: true,
    parentId: 'trafficJam',
    x: 100,
    y: 256,
    effectLabel: 'Endgame-Meilenstein: +60 Sek. Run-Zeit, +38 % Lauftempo & +12 % Sprint-Schub',
    baseCost: 120,
    factor: 1.0,
    maxLevel: 1,
  },

  // =========================================================================
  // AST 2 (NE): KASSE & BONUS — 9 Knoten, Tiefe 4
  // =========================================================================
  checkout: {
    id: 'checkout',
    name: 'Schnellkasse',
    shortName: 'Schnellkasse',
    icon: '🧾',
    currency: 'cashback',
    branch: 'cash',
    tier: 1,
    parentId: null,
    x: 1116,
    y: 212,
    effectLabel: '+25 % Ausgabetempo in allen Läden pro Level (max. Lv. 4)',
    baseCost: 180,
    factor: 2.5,
    maxLevel: 4,
  },
  billSize: {
    id: 'billSize',
    name: 'Große Scheine',
    shortName: 'Große Scheine',
    icon: '💶',
    currency: 'kronkorken',
    branch: 'cash',
    tier: 2,
    parentId: 'checkout',
    x: 1292,
    y: 140,
    effectLabel: 'Verdoppelt Geldwert pro Trage-Slot & Aufhebe-Rate (×2 pro Stufe, max. Lv. 5)',
    baseCost: 4,
    factor: 2.3,
    maxLevel: 5,
  },
  goldCaseDrops: {
    id: 'goldCaseDrops',
    name: 'Goldkoffer',
    shortName: 'Goldkoffer 5×',
    icon: '💼',
    currency: 'kronkorken',
    branch: 'cash',
    tier: 3,
    parentId: 'billSize',
    x: 1468,
    y: 92,
    effectLabel: 'Spawnt alle 20–30 s einen Goldkoffer am Van → 10 s lang 5× Ausgabetempo',
    baseCost: 6,
    factor: 1.0,
    maxLevel: 1,
  },
  goldCaseMagnet: {
    id: 'goldCaseMagnet',
    name: 'Goldkoffer-Magnet',
    shortName: 'Koffer-Magnet',
    icon: '🌟',
    currency: 'kronkorken',
    branch: 'cash',
    tier: 4,
    parentId: 'goldCaseDrops',
    x: 1644,
    y: 92,
    effectLabel: 'Goldkoffer spawnen öfter (14–22 s), halten 14 s lang & größerer Sammel-Radius',
    baseCost: 35,
    factor: 1.0,
    maxLevel: 1,
  },
  vipBills: {
    id: 'vipBills',
    name: 'Edel-Scheine',
    shortName: 'Edel-Scheine',
    icon: '💎',
    currency: 'kronkorken',
    branch: 'cash',
    tier: 3,
    parentId: 'billSize',
    x: 1468,
    y: 182,
    effectLabel: 'Vervierfacht Scheinwert & Aufhebe-Rate (500er → Gold → Diamant → Platin, ×4, max. Lv. 5)',
    baseCost: 45,
    factor: 2.9,
    maxLevel: 5,
  },
  blackCard: {
    id: 'blackCard',
    name: 'Platin-Schwarz-Karte',
    shortName: 'Schwarz-Karte',
    icon: '💳',
    currency: 'kronkorken',
    branch: 'cash',
    tier: 4,
    isKeystone: true,
    parentId: 'vipBills',
    x: 1644,
    y: 182,
    effectLabel: 'Endgame-Meilenstein: ×2 Scheinwert, +50 % Kassier-Tempo & +4 % Extra-Cashback',
    baseCost: 240,
    factor: 1.0,
    maxLevel: 1,
  },
  expressScanner: {
    id: 'expressScanner',
    name: 'Express-Scanner',
    shortName: 'Scanner',
    icon: '🏷️',
    currency: 'cashback',
    branch: 'cash',
    tier: 2,
    parentId: 'checkout',
    x: 1292,
    y: 268,
    effectLabel: '+40 % Ausgabetempo in allen Läden pro Level (max. Lv. 4)',
    baseCost: 2_800,
    factor: 3.4,
    maxLevel: 4,
  },
  cashbackCard: {
    id: 'cashbackCard',
    name: 'VIP-Cashback-Karte',
    shortName: 'Cashback +%',
    icon: '🪙',
    currency: 'cashback',
    branch: 'cash',
    tier: 3,
    parentId: 'expressScanner',
    x: 1468,
    y: 268,
    effectLabel: '+2 % Cashback-Quote auf alle Mall-Ausgaben pro Level (10 % → bis 16 %, max. Lv. 3)',
    baseCost: 45_000,
    factor: 4.0,
    maxLevel: 3,
  },
  vipCheckout: {
    id: 'vipCheckout',
    name: 'VIP-Privatkasse',
    shortName: 'VIP-Kasse',
    icon: '👑',
    currency: 'cashback',
    branch: 'cash',
    tier: 4,
    parentId: 'cashbackCard',
    x: 1644,
    y: 268,
    effectLabel: '+80 % Ausgabetempo in allen Läden pro Level (max. Lv. 3)',
    baseCost: 1_200_000,
    factor: 4.5,
    maxLevel: 3,
  },

  // =========================================================================
  // AST 3 (SE): KRAFT & TURBO — 8 Knoten, Tiefe 4
  // =========================================================================
  capacity: {
    id: 'capacity',
    name: 'Geld-Rucksack',
    shortName: 'Rucksack',
    icon: '🎒',
    currency: 'cashback',
    branch: 'active',
    tier: 1,
    parentId: null,
    x: 1116,
    y: 444,
    effectLabel: '+50 % Tragekapazität pro Level (max. Lv. 5, stapelt mit Schein-Größe)',
    baseCost: 50,
    factor: 2.2,
    maxLevel: 5,
  },
  pickup: {
    id: 'pickup',
    name: 'Schnell-Greifer',
    shortName: 'Greifer',
    icon: '🤲',
    currency: 'cashback',
    branch: 'active',
    tier: 2,
    parentId: 'capacity',
    x: 1292,
    y: 412,
    effectLabel: '+55 % Aufhebe-Tempo pro Sekunde am Transporter (max. Lv. 5)',
    baseCost: 140,
    factor: 2.3,
    maxLevel: 5,
  },
  turboSkill: {
    id: 'turboSkill',
    name: 'Turbo-Taste [Q]',
    shortName: 'Turbo [Q]',
    icon: '⚡',
    currency: 'kronkorken',
    branch: 'active',
    tier: 3,
    parentId: 'pickup',
    x: 1468,
    y: 378,
    effectLabel: 'Aktive [Q]-Fähigkeit: 6 s lang 3× Kassier-Tempo (25 s Cooldown)',
    baseCost: 7,
    factor: 1.0,
    maxLevel: 1,
  },
  turboOverclock: {
    id: 'turboOverclock',
    name: 'Turbo-Overclock',
    shortName: 'Overclock',
    icon: '🔥',
    currency: 'kronkorken',
    branch: 'active',
    tier: 4,
    parentId: 'turboSkill',
    x: 1644,
    y: 378,
    effectLabel: '+2 s Turbo-Dauer, +0,5× Stärke & −4 s Cooldown pro Level (max. Lv. 2)',
    baseCost: 28,
    factor: 3.0,
    maxLevel: 2,
  },
  bulkScoop: {
    id: 'bulkScoop',
    name: 'Saug-Greifer',
    shortName: 'Saug-Greifer',
    icon: '🌪️',
    currency: 'cashback',
    branch: 'active',
    tier: 3,
    parentId: 'pickup',
    x: 1468,
    y: 468,
    effectLabel: '×2,4 Aufhebe-Tempo pro Level am Geldtransporter (max. Lv. 4)',
    baseCost: 6_000,
    factor: 3.8,
    maxLevel: 4,
  },
  moneyTrolley: {
    id: 'moneyTrolley',
    name: 'Geld-Trolley',
    shortName: 'Geld-Trolley',
    icon: '🛒',
    currency: 'cashback',
    branch: 'active',
    tier: 2,
    parentId: 'capacity',
    x: 1292,
    y: 566,
    effectLabel: '×2,1 Tragekapazität pro Level (max. Lv. 4)',
    baseCost: 3_500,
    factor: 3.6,
    maxLevel: 4,
  },
  forkliftPallet: {
    id: 'forkliftPallet',
    name: 'Hubwagen-Palette',
    shortName: 'Hubwagen',
    icon: '🏗️',
    currency: 'cashback',
    branch: 'active',
    tier: 3,
    parentId: 'moneyTrolley',
    x: 1468,
    y: 566,
    effectLabel: '×3,0 Tragekapazität & ×2,4 Aufhebe-Tempo pro Level (max. Lv. 4)',
    baseCost: 250_000,
    factor: 4.8,
    maxLevel: 4,
  },
  hyperHands: {
    id: 'hyperHands',
    name: 'Goldene Hände',
    shortName: 'Goldene Hände',
    icon: '✨',
    currency: 'kronkorken',
    branch: 'active',
    tier: 4,
    isKeystone: true,
    parentId: 'forkliftPallet',
    x: 1644,
    y: 566,
    effectLabel: 'Endgame-Meilenstein: ×2,5 Tragekapazität & ×3,0 Aufhebe-Tempo',
    baseCost: 160,
    factor: 1.0,
    maxLevel: 1,
  },

  // =========================================================================
  // AST 4 (SW): AUTOMATION & CREW — 9 Knoten, Tiefe 5
  // =========================================================================
  conveyorEG: {
    id: 'conveyorEG',
    name: 'EG-Fließbänder',
    shortName: 'EG-Bänder',
    icon: '⚙️',
    currency: 'cashback',
    branch: 'automation',
    tier: 1,
    parentId: null,
    x: 804,
    y: 444,
    effectLabel: 'Schaltet EG-Fließbänder samt Band-Einwurfstation zum schnellen Abladen frei',
    baseCost: 1_000,
    factor: 1.0,
    maxLevel: 1,
  },
  moneyElevator: {
    id: 'moneyElevator',
    name: '1.-OG-Geld-Aufzug',
    shortName: 'Geld-Aufzug',
    icon: '🛗',
    currency: 'cashback',
    branch: 'automation',
    tier: 2,
    parentId: 'conveyorEG',
    x: 628,
    y: 404,
    effectLabel: 'Aktiviert den gläsernen Geld-Aufzug & die OG-Bänder ins Obergeschoss',
    baseCost: 8_000,
    factor: 1.0,
    maxLevel: 1,
  },
  fullAutomation: {
    id: 'fullAutomation',
    name: 'Vollautomatik ab Van',
    shortName: 'Vollautomatik',
    icon: '🛸',
    currency: 'cashback',
    branch: 'automation',
    tier: 3,
    parentId: 'moneyElevator',
    x: 452,
    y: 404,
    effectLabel: 'Rohrpost & fliegende Geld-Drohnen liefern selbstständig ab Transporter (22 % Basis)',
    baseCost: 45_000,
    factor: 1.0,
    maxLevel: 1,
  },
  logisticsSpeed: {
    id: 'logisticsSpeed',
    name: 'Turbo-Rohrpost',
    shortName: 'Turbo-Rohrpost',
    icon: '🚀',
    currency: 'kronkorken',
    branch: 'automation',
    tier: 4,
    parentId: 'fullAutomation',
    x: 276,
    y: 368,
    effectLabel: '+45 % Tempo für Fließbänder, Geld-Aufzug & Vollautomatik-Drohnen (max. Lv. 5)',
    baseCost: 10,
    factor: 2.4,
    maxLevel: 5,
  },
  logisticsCapacity: {
    id: 'logisticsCapacity',
    name: 'Drohnen-Schwarm',
    shortName: 'Drohnen-Schwarm',
    icon: '📦',
    currency: 'kronkorken',
    branch: 'automation',
    tier: 4,
    parentId: 'fullAutomation',
    x: 276,
    y: 456,
    effectLabel: '+65 % Förder-Kapazität & +12 % Vollautomatik-Basisdurchsatz pro Level (max. Lv. 5)',
    baseCost: 14,
    factor: 2.6,
    maxLevel: 5,
  },
  quantumLogistics: {
    id: 'quantumLogistics',
    name: 'Quanten-Logistik',
    shortName: 'Quanten-Netz',
    icon: '🔮',
    currency: 'kronkorken',
    branch: 'automation',
    tier: 5,
    isKeystone: true,
    parentId: 'logisticsCapacity',
    x: 100,
    y: 456,
    effectLabel: 'Endgame-Meilenstein: +18 % Vollautomatik-Basis & halbiert Umschaltzeit pro Laden',
    baseCost: 220,
    factor: 1.0,
    maxLevel: 1,
  },
  bots: {
    id: 'bots',
    name: 'Thomas & Starter-Crew',
    shortName: 'Thomas & Crew',
    icon: '🤖',
    currency: 'kronkorken',
    branch: 'automation',
    tier: 2,
    parentId: 'conveyorEG',
    x: 628,
    y: 554,
    effectLabel: '+1 NPC-Helfer pro Level (angeführt von Thomas, ab Bot #2 frei benennbar, max. 4)',
    baseCost: 10,
    factor: 2.2,
    maxLevel: 4,
  },
  speziFuel: {
    id: 'speziFuel',
    name: 'Spezi-Koffein',
    shortName: 'Spezi-Boost',
    icon: '🥤',
    currency: 'kronkorken',
    branch: 'automation',
    tier: 3,
    parentId: 'bots',
    x: 452,
    y: 524,
    effectLabel: '+25 % Bot-Tempo, Kapazität & Kasse pro Level; verkürzt Thomas’ Spezi-Pausen (max. Lv. 3)',
    baseCost: 38,
    factor: 2.8,
    maxLevel: 3,
  },
  crewExpansion: {
    id: 'crewExpansion',
    name: 'Profi-Crew',
    shortName: 'Profi-Crew',
    icon: '👥',
    currency: 'kronkorken',
    branch: 'automation',
    tier: 3,
    parentId: 'bots',
    x: 452,
    y: 604,
    effectLabel: '+2 weitere NPC-Helfer pro Level (erweitert deine Crew von 4 auf bis zu 12 Bots)',
    baseCost: 95,
    factor: 2.6,
    maxLevel: 4,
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
  { label: 'PLATIN', name: 'Platin-Schein', color: '#f1f5f9', bandColor: '#334155' },
];

export function calculateKronkorken(runSpent) {
  if (!Number.isFinite(runSpent) || runSpent < 1000) return 0;
  return Math.floor(Math.sqrt(runSpent / 1000));
}

export function getUpgradeCost(baseCost, factor, currentLevel) {
  return Math.round(baseCost * Math.pow(factor, currentLevel));
}

export function getPermUpgradeCost(upgradeId, currentLevel) {
  const def = PERM_UPGRADES[upgradeId];
  if (!def) throw new Error(`Unknown upgrade: ${upgradeId}`);
  return getUpgradeCost(def.baseCost, def.factor, currentLevel);
}

export function isPermUpgradeUnlocked(upgradeId, permUpgrades) {
  const def = PERM_UPGRADES[upgradeId];
  if (!def) return false;
  if ((permUpgrades?.[upgradeId] ?? 0) > 0) return true;
  if (!def.parentId) return true;
  return (permUpgrades?.[def.parentId] ?? 0) >= 1;
}

export function getSkillNodeDepth(upgradeId) {
  let depth = 0;
  let cur = PERM_UPGRADES[upgradeId];
  const visited = new Set();
  while (cur && !visited.has(cur.id)) {
    visited.add(cur.id);
    depth += 1;
    cur = cur.parentId ? PERM_UPGRADES[cur.parentId] : null;
  }
  return depth;
}

/**
 * Berechnet alle investierten Kosten im Skilltree getrennt nach Währung (für 100-%-Respec).
 */
export function calculateTotalInvested(permUpgrades) {
  let kronkorken = 0;
  let cashback = 0;
  for (const id of PERM_UPGRADE_IDS) {
    const def = PERM_UPGRADES[id];
    const level = Math.max(0, Math.floor(permUpgrades?.[id] ?? 0));
    let sum = 0;
    for (let lv = 0; lv < level; lv++) {
      sum += getPermUpgradeCost(id, lv);
    }
    if (def.currency === 'cashback') {
      cashback += sum;
    } else {
      kronkorken += sum;
    }
  }
  return { kronkorken, cashback };
}

/**
 * Berechnet die investierten Kosten eines Legacy-v4-Spielstands für die Best-Effort-Migration.
 */
export function calculateLegacyV4Invested(rawPerm) {
  let kronkorken = 0;
  let cashback = 0;
  for (const [id, def] of Object.entries(LEGACY_V4_UPGRADE_DEFS)) {
    const level = Math.min(def.maxLevel, Math.max(0, Math.floor(rawPerm?.[id] ?? 0)));
    let sum = 0;
    for (let lv = 0; lv < level; lv++) {
      sum += getUpgradeCost(def.baseCost, def.factor, lv);
    }
    if (def.currency === 'cashback') {
      cashback += sum;
    } else {
      kronkorken += sum;
    }
  }
  return { kronkorken, cashback };
}

export function getRunDuration(permUpgrades) {
  return (
    BASE_RUN_DURATION +
    (permUpgrades?.policeDelay ?? 0) * POLICE_DELAY_PER_LEVEL +
    (permUpgrades?.trafficJam ?? 0) * TRAFFIC_JAM_DELAY_PER_LEVEL +
    ((permUpgrades?.mallPhantom ?? 0) >= 1 ? MALL_PHANTOM_DELAY_BONUS : 0)
  );
}

export function getCashbackRate(permUpgrades) {
  return (
    CASHBACK_RATE +
    (permUpgrades?.cashbackCard ?? 0) * 0.02 +
    ((permUpgrades?.blackCard ?? 0) >= 1 ? 0.04 : 0)
  );
}

export function getBillValueMultiplier(permUpgrades) {
  const baseMult = Math.pow(2, permUpgrades?.billSize ?? 0);
  const vipMult = Math.pow(4, permUpgrades?.vipBills ?? 0);
  const blackMult = (permUpgrades?.blackCard ?? 0) >= 1 ? 2 : 1;
  return baseMult * vipMult * blackMult;
}

export function getEffectiveBillTier(permUpgrades) {
  return (
    (permUpgrades?.billSize ?? 0) +
    (permUpgrades?.vipBills ?? 0) +
    ((permUpgrades?.blackCard ?? 0) >= 1 ? 1 : 0)
  );
}

export function getMaxCapacity(permUpgrades) {
  const backpackMult = Math.pow(1.5, permUpgrades?.capacity ?? 0);
  const trolleyMult = Math.pow(2.1, permUpgrades?.moneyTrolley ?? 0);
  const palletMult = Math.pow(3.0, permUpgrades?.forkliftPallet ?? 0);
  const hyperMult = (permUpgrades?.hyperHands ?? 0) >= 1 ? 2.5 : 1;
  return (
    BASE_CARRY_CAPACITY *
    backpackMult *
    trolleyMult *
    palletMult *
    hyperMult *
    getBillValueMultiplier(permUpgrades)
  );
}

export function getWalkSpeed(permUpgrades) {
  const mult = Math.min(
    3.4,
    1 +
      0.15 * (permUpgrades?.speed ?? 0) +
      0.16 * (permUpgrades?.sprintShoes ?? 0) +
      ((permUpgrades?.escalatorExpress ?? 0) >= 1 ? 0.18 : 0) +
      ((permUpgrades?.mallPhantom ?? 0) >= 1 ? 0.38 : 0),
  );
  return BASE_WALK_SPEED * mult;
}

export function getSprintMultiplier(permUpgrades) {
  return (
    SPRINT_MULTIPLIER +
    0.1 * (permUpgrades?.sprintShoes ?? 0) +
    ((permUpgrades?.mallPhantom ?? 0) >= 1 ? 0.12 : 0)
  );
}

export function getEscalatorSpeed(permUpgrades) {
  return (permUpgrades?.escalatorExpress ?? 0) >= 1 ? ESCALATOR_SPEED * 1.65 : ESCALATOR_SPEED;
}

export function getCheckoutMultiplier(permUpgrades) {
  return (
    1 +
    0.25 * (permUpgrades?.checkout ?? 0) +
    0.4 * (permUpgrades?.expressScanner ?? 0) +
    0.8 * (permUpgrades?.vipCheckout ?? 0) +
    ((permUpgrades?.blackCard ?? 0) >= 1 ? 0.5 : 0)
  );
}

/**
 * Feste Aufhebe-Rate (Huebenthaler / Sek.), skaliert mit Schein-Größe & Aufhebe-Upgrades.
 */
export function getPickupRate(permUpgrades) {
  const grabMult = Math.pow(1.55, permUpgrades?.pickup ?? 0);
  const scoopMult = Math.pow(2.4, permUpgrades?.bulkScoop ?? 0);
  const palletMult = Math.pow(2.4, permUpgrades?.forkliftPallet ?? 0);
  const hyperMult = (permUpgrades?.hyperHands ?? 0) >= 1 ? 3.0 : 1;
  return BASE_PICKUP_RATE * getBillValueMultiplier(permUpgrades) * grabMult * scoopMult * palletMult * hyperMult;
}

export function getGoldCaseConfig(permUpgrades = null) {
  const magnet = (permUpgrades?.goldCaseMagnet ?? 0) >= 1;
  return {
    duration: magnet ? 14 : GOLD_CASE_DURATION,
    multiplier: GOLD_CASE_MULTIPLIER,
    spawnMinSec: magnet ? 14 : GOLD_CASE_SPAWN_MIN_SEC,
    spawnMaxSec: magnet ? 22 : GOLD_CASE_SPAWN_MAX_SEC,
    lifetimeSec: magnet ? 22 : GOLD_CASE_LIFETIME_SEC,
    pickupRadius: magnet ? 3.8 : GOLD_CASE_PICKUP_RADIUS,
  };
}

export function getTurboConfig(permUpgrades = null) {
  const oc = permUpgrades?.turboOverclock ?? 0;
  return {
    duration: TURBO_DURATION + oc * 2,
    multiplier: TURBO_MULTIPLIER + oc * 0.5,
    cooldown: Math.max(12, TURBO_COOLDOWN - oc * 4),
  };
}

export function getActiveBoostMultiplier(buffs = null, permUpgrades = null) {
  let mult = 1;
  if (buffs && buffs.goldCaseTimer > 0) mult *= GOLD_CASE_MULTIPLIER;
  if (buffs && buffs.turboActiveTimer > 0) {
    mult *= getTurboConfig(permUpgrades).multiplier;
  }
  return mult;
}

export function getShopById(shopId) {
  return SHOPS.find((s) => s.id === shopId) ?? null;
}

export function getShopSpendRate(shop, permUpgrades, buffs = null) {
  return (
    shop.baseSpendRate *
    getCheckoutMultiplier(permUpgrades) *
    getActiveBoostMultiplier(buffs, permUpgrades)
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

export function getBillStyle(billTierOrPerm) {
  const rawIdx =
    billTierOrPerm && typeof billTierOrPerm === 'object'
      ? getEffectiveBillTier(billTierOrPerm)
      : (billTierOrPerm ?? 0);
  const idx = Math.max(0, Math.min(BILL_TIERS.length - 1, Math.floor(rawIdx)));
  return BILL_TIERS[idx];
}

export function getTotalBotCount(permUpgrades) {
  const raw = (permUpgrades?.bots ?? 0) + (permUpgrades?.crewExpansion ?? 0) * 2;
  return Math.max(0, Math.min(DEFAULT_BOT_NAMES.length, Math.floor(raw)));
}

export function getBotEfficiencyMultiplier(permUpgrades) {
  return 1 + 0.25 * (permUpgrades?.speziFuel ?? 0);
}

export function getThomasBreakDuration(permUpgrades) {
  return Math.max(1.0, 3.2 - 0.7 * (permUpgrades?.speziFuel ?? 0));
}

export function getBotStats(permUpgrades, targetShop, buffs = null) {
  const eff = getBotEfficiencyMultiplier(permUpgrades);
  const maxCapacity = getMaxCapacity(permUpgrades) * 0.65 * eff;
  const moveSpeed = Math.max(5.5, getWalkSpeed(permUpgrades) * 0.85 * Math.min(1.5, eff));
  const spendRate = targetShop
    ? getShopSpendRate(targetShop, permUpgrades, buffs) * 0.65 * eff
    : 50;
  const pickupRate = Math.max(getPickupRate(permUpgrades) * 0.75 * eff, maxCapacity / 1.8);
  return { maxCapacity, moveSpeed, spendRate, pickupRate };
}

export function getLogisticsSpeedMultiplier(permUpgrades) {
  return 1 + 0.45 * (permUpgrades?.logisticsSpeed ?? 0);
}

export function getLogisticsCapacityMultiplier(permUpgrades) {
  return 1 + 0.65 * (permUpgrades?.logisticsCapacity ?? 0);
}

export function getEffectiveAutomationLevel(permUpgrades) {
  if ((permUpgrades?.conveyorEG ?? 0) < 1) return 0;
  if ((permUpgrades?.moneyElevator ?? 0) < 1) return 1;
  if ((permUpgrades?.fullAutomation ?? 0) < 1) return 2;
  return 3 + (permUpgrades?.logisticsCapacity ?? 0) + ((permUpgrades?.quantumLogistics ?? 0) >= 1 ? 2 : 0);
}

/**
 * 4-Stufen-Automatisierung über dedizierte Meilenstein-Knoten:
 * - Stufe 0: Handarbeit (+ optionale Mitläufer-Bots)
 * - `conveyorEG`: EG-Fließbänder mit Einwurfstation
 * - `moneyElevator`: + Gläserner 1.-Stock-Aufzug & OG-Bänder
 * - `fullAutomation`: Vollautomatik ab Van (Rohrpost & Drohnen), verstärkt durch
 *   `logisticsSpeed`, `logisticsCapacity` und `quantumLogistics`.
 */
export function getAutomationStats(permUpgrades, runSpent, buffs = null) {
  const beltsActive = (permUpgrades?.conveyorEG ?? 0) >= 1;
  const elevatorActive = beltsActive && (permUpgrades?.moneyElevator ?? 0) >= 1;
  const fullAutoActive = elevatorActive && (permUpgrades?.fullAutomation ?? 0) >= 1;
  const quantumActive = fullAutoActive && (permUpgrades?.quantumLogistics ?? 0) >= 1;
  const autoLv = getEffectiveAutomationLevel(permUpgrades);

  let targetShop = SHOPS[0];
  for (const shop of SHOPS) {
    if (!isShopUnlocked(shop, runSpent)) continue;
    if (!elevatorActive && shop.floor > 1) continue;
    targetShop = shop;
  }

  const speedMult = getLogisticsSpeedMultiplier(permUpgrades);
  const capacityMult = getLogisticsCapacityMultiplier(permUpgrades);
  const checkoutMult = getCheckoutMultiplier(permUpgrades);
  const boostMult = getActiveBoostMultiplier(buffs, permUpgrades);

  // Kontrollierte, spürbare Vollautomatik (0,22 Basis -> bis 1,00 mit Drohnen-Schwarm Lv. 5 + Quanten-Logistik)
  const fullAutoBase = fullAutoActive
    ? 0.22 + (permUpgrades?.logisticsCapacity ?? 0) * 0.12 + (quantumActive ? 0.18 : 0)
    : 0;
  const checkoutShare = 1 + (checkoutMult - 1) * 0.45;
  const boostShare = 1 + (boostMult - 1) * 0.4;
  const throughputPerSec = fullAutoActive
    ? targetShop.baseSpendRate * fullAutoBase * speedMult * capacityMult * checkoutShare * boostShare
    : 0;

  // Teilautomatik-Ablade-Tempo an der Band-Einwurfstation
  const beltUnloadRate = beltsActive
    ? targetShop.baseSpendRate *
      (fullAutoActive ? 1.55 : elevatorActive ? 1.35 : 1.15) *
      speedMult *
      checkoutShare *
      boostShare
    : 0;

  const autoUnloadRate = elevatorActive ? beltUnloadRate : 0;
  const tierRampSec = quantumActive ? AUTOMATION_TIER_RAMP_SEC * 0.5 : AUTOMATION_TIER_RAMP_SEC;

  const stageLabel = quantumActive
    ? 'Quanten-Logistik (ab Van)'
    : fullAutoActive
      ? 'Vollautomatik (ab Van)'
      : elevatorActive
        ? 'Teilautomatik (Bänder & Aufzug)'
        : beltsActive
          ? 'Teilautomatik (EG-Bänder)'
          : getTotalBotCount(permUpgrades) > 0
            ? 'Helfer-Bots aktiv'
            : 'Handarbeit';

  return {
    level: autoLv,
    beltsActive,
    elevatorActive,
    fullAutoActive,
    quantumActive,
    stageLabel,
    targetShop,
    speedMult,
    capacityMult,
    throughputPerSec,
    beltUnloadRate,
    autoUnloadRate,
    tierRampSec,
  };
}

/**
 * Berechnet, wie viele Level man für einen Skilltree-Knoten mit dem vorhandenen Guthaben maximal kaufen kann (MAX-Buy QoL).
 */
export function calculateMaxAffordableUpgrade(upgradeId, currentLevel, budget) {
  const def = PERM_UPGRADES[upgradeId];
  if (!def || budget <= 0) return { count: 0, totalCost: 0 };

  let level = currentLevel;
  let remaining = budget;
  let count = 0;
  let totalCost = 0;

  while (level < def.maxLevel && count < 100) {
    const cost = getPermUpgradeCost(upgradeId, level);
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
export function getEscalatorConveyorVz(surface, permUpgrades = null) {
  const spd = getEscalatorSpeed(permUpgrades);
  if (surface === 'rightRamp') return -spd;
  if (surface === 'leftRamp') return spd;
  return 0;
}

export function getEscalatorState(surface, playerMoveVz = 0, permUpgrades = null) {
  const conveyorVz = getEscalatorConveyorVz(surface, permUpgrades);
  if (conveyorVz === 0) return null;

  const spd = Math.abs(conveyorVz);
  const direction = conveyorVz < 0 ? 'up' : 'down';
  const movingAgainst =
    Math.abs(playerMoveVz) > 0.25 && Math.sign(playerMoveVz) !== Math.sign(conveyorVz);
  const mode = movingAgainst ? 'against' : 'boost';

  return {
    direction,
    mode,
    conveyorVz,
    speedDelta: movingAgainst ? -spd : spd,
  };
}

const DE_INT_FORMAT = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });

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
  return `${sign}${DE_INT_FORMAT.format(Math.floor(abs))}`;
}

/**
 * Plaintext-Formatierung (z. B. für Logs, Accessibility & Tests) mit „HT“ (Huebenthaler).
 */
export function formatMoney(amount) {
  return `${formatAmountNumber(amount)} HT`;
}

export function formatInteger(value) {
  if (!Number.isFinite(value)) return '0';
  return DE_INT_FORMAT.format(Math.floor(value));
}

export function formatTimer(seconds) {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const tenths = Math.floor((clamped - Math.floor(clamped)) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}
