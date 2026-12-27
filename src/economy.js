export const GOAL_AMOUNT = 50_000_000_000; // 50 Mrd. Huebenthaler
export const BASE_RUN_DURATION = 150; // Sekunden (2:30 Min.)
export const POLICE_DELAY_PER_LEVEL = 35; // Sekunden pro Level (Polizei-Verzögerung)
export const TRAFFIC_JAM_DELAY_PER_LEVEL = 55; // Sekunden pro Level (Innenstadt-Stau)
export const MALL_PHANTOM_DELAY_BONUS = 60; // Sekunden Bonus (Mall-Phantom)
export const CASHBACK_RATE = 0.1; // 10 % Basis-Cashback auf alle Ausgaben
export const BASE_CARRY_CAPACITY = 500; // 500 Huebenthaler Start-Kapazität
export const BASE_PICKUP_RATE = 260; // Basis-Aufhebe-Rate (Huebenthaler / Sek.)
export const BASE_FUNNEL_UNLOAD_RATE = 350; // Basis-Abgabe-Rate am Einwurf-Trichter (Huebenthaler / Sek.)
export const FUNNEL_UNLOAD_LEVEL_FACTOR = 3.0; // ×3 Trichter-Tempo pro Level von „EG-Einwurf-Trichter“
export const BASE_WALK_SPEED = 6; // 6 m/s
export const SPRINT_MULTIPLIER = 1.48;
export const ESCALATOR_SPEED = 4.5; // Förderband-Tempo (m/s): Rechts hoch (-Z), Links runter (+Z)

// Physikalischer Rohrpost-/Drohnen-Anlauf je Run & Laden-Stufe
export const AUTOMATION_STARTUP_RAMP_SEC = 2.0;
export const AUTOMATION_TIER_RAMP_SEC = 1.0;

// Goldkoffer, Turbo-Boost, VIP-Flash-Sale & Spezi-Hype
export const GOLD_CASE_DURATION = 10; // Sekunden
export const GOLD_CASE_MULTIPLIER = 5; // 5× Ausgabetempo
export const GOLD_CASE_SPAWN_MIN_SEC = 20;
export const GOLD_CASE_SPAWN_MAX_SEC = 30;
export const GOLD_CASE_LIFETIME_SEC = 18;
export const GOLD_CASE_PICKUP_RADIUS = 2.15;

export const TURBO_DURATION = 6; // Sekunden
export const TURBO_MULTIPLIER = 3; // 3× Kassier-Tempo
export const TURBO_COOLDOWN = 25; // Sekunden Gesamt-Cooldown

export const FLASH_SALE_DURATION = 14; // Sekunden
export const FLASH_SALE_MULTIPLIER = 4; // 4× Ausgabetempo im jeweiligen Laden
export const FLASH_SALE_SPAWN_MIN_SEC = 24;
export const FLASH_SALE_SPAWN_MAX_SEC = 36;
export const FLASH_SALE_CASHBACK_BONUS = 0.25; // +25 % Cashback-Multiplikator im Flash-Sale

export const SPEZI_HYPE_DURATION = 8; // Sekunden (durch Thomas' Spezi-Pause mit Synergie)
export const SPEZI_HYPE_SPEND_MULT = 1.5; // +50 % Ausgabetempo
export const SPEZI_HYPE_SPEED_MULT = 1.35; // +35 % Lauftempo

// Geheimes 2. Ending (Mall-Übernahme / Polizei-Deal nach 5/5 Akten)
export const RELIC_SPEND_BONUS_EACH = 0.05; // +5 % dauerhaftes Ausgabetempo pro gefundener Akte
export const RELIC_FIRST_FIND_KK = 3; // +3 Bonus-Kronkorken beim Erstfund jeder Akte
export const SECRET_DEAL_MIN_RUN_SPENT = 1_000_000; // 1 Mio. Run-Umsatz als Notar-Anzahlung
export const SECRET_DEAL_MIN_CASHBACK = 50_000; // Alternative: 50 Tsd. Cashback
export const MALL_OWNER_SPEND_BONUS = 0.25; // +25 % dauerhaftes Ausgabetempo für Mall-Eigentümer

export const SPEEDRUN_TARGET_SECONDS = 60; // Late-Game-Ziel: Sub-60s
export const SPEEDRUN_LEGEND_SECONDS = 30; // Endgame-Krone: Sub-30s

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

// Zuweisbare Crew-Aufgaben (gelten für ALLE Bots inkl. Thomas!)
export const BOT_ROLES = {
  allrounder: {
    id: 'allrounder',
    label: 'Allrounder',
    shortLabel: 'Alle',
    icon: '🧭',
    desc: 'Beliefert stets den stärksten freigeschalteten Laden (EG & OG).',
  },
  egOnly: {
    id: 'egOnly',
    label: 'EG-Läden',
    shortLabel: 'Nur EG',
    icon: '🏬',
    desc: 'Konzentriert sich auf den stärksten Laden im Erdgeschoss.',
  },
  ogOnly: {
    id: 'ogOnly',
    label: 'OG-Läden',
    shortLabel: 'Nur OG',
    icon: '🚀',
    desc: 'Beliefert den stärksten OG-Laden (solange OG gesperrt ist: bester EG-Laden).',
  },
  flashHunter: {
    id: 'flashHunter',
    label: 'Flash-Sale-Jäger',
    shortLabel: 'Flash-Sale',
    icon: '🔥',
    desc: 'Sprintet bei aktivem VIP-Flash-Sale sofort zum Sale-Laden (sonst stärkster Laden).',
  },
  funnelFeeder: {
    id: 'funnelFeeder',
    label: 'Trichter-Füller',
    shortLabel: 'Trichter',
    icon: '🚚',
    desc: 'Befüllt vom Geldtransporter aus automatisch den Einwurf-Trichter (+4 % Trichter-Tempo je Bot).',
  },
  shopCashier: {
    id: 'shopCashier',
    label: 'Laden-Kassierer',
    shortLabel: 'Kassierer',
    icon: '🏪',
    desc: 'Bleibt an Läden mit gefülltem Band-Puffer und kassiert dort direkt ab, ohne zum Transporter zurückzulaufen.',
  },
};

export const BOT_ROLE_IDS = Object.keys(BOT_ROLES);
export const DEFAULT_BOT_ROLES = DEFAULT_BOT_NAMES.map(() => 'allrounder');

export function selectBotTargetShop(
  roleId,
  runSpent,
  activeFlashSaleShopId = null,
  escalatorsRepaired = true,
) {
  const unlocked = SHOPS.filter(
    (s) => isShopUnlocked(s, runSpent) && (escalatorsRepaired || s.floor === 1),
  );
  if (unlocked.length === 0) return SHOPS[0];

  if (roleId === 'flashHunter' && activeFlashSaleShopId) {
    const saleShop = unlocked.find((s) => s.id === activeFlashSaleShopId);
    if (saleShop) return saleShop;
  }

  if (roleId === 'egOnly') {
    const egShops = unlocked.filter((s) => s.floor === 1);
    return egShops.length > 0 ? egShops[egShops.length - 1] : unlocked[unlocked.length - 1];
  }

  if (roleId === 'ogOnly') {
    const ogShops = unlocked.filter((s) => s.floor === 2);
    return ogShops.length > 0 ? ogShops[ogShops.length - 1] : unlocked[unlocked.length - 1];
  }

  return unlocked[unlocked.length - 1];
}

export function selectCashierTargetShop(
  runSpent,
  shopBuffers = null,
  shopAutomation = null,
  activeFlashSaleShopId = null,
  escalatorsRepaired = true,
) {
  const unlocked = SHOPS.filter(
    (s) => isShopUnlocked(s, runSpent) && (escalatorsRepaired || s.floor === 1),
  );
  if (unlocked.length === 0) return SHOPS[0];

  if (activeFlashSaleShopId) {
    const saleShop = unlocked.find((s) => s.id === activeFlashSaleShopId);
    if (saleShop && (shopBuffers?.[saleShop.id] ?? 0) > 0.01) {
      return saleShop;
    }
  }

  for (let i = unlocked.length - 1; i >= 0; i--) {
    const shop = unlocked[i];
    if ((shopBuffers?.[shop.id] ?? 0) > 0.01) {
      return shop;
    }
  }

  for (let i = unlocked.length - 1; i >= 0; i--) {
    const shop = unlocked[i];
    if ((shopAutomation?.[shop.id]?.stage1Level ?? 0) >= 1) {
      return shop;
    }
  }

  return unlocked[unlocked.length - 1];
}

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

// 5 versteckte Mall-Akten in EG & OG -> lesbare Dokumente, +5 % Kasse je Akte & Schlüssel zum 2. Ending
export const MALL_RELICS = [
  {
    id: 'akte_van',
    number: 1,
    docCode: 'AKTE-001',
    stamp: 'EILIG',
    title: 'Lieferschein #001',
    sender: 'Mall-Direktion · Logistikbüro',
    subject: 'Sonderfahrt Geldtransporter · Einfahrt Süd',
    floor: 1,
    floorLabel: 'EG',
    x: -10.8,
    y: 0,
    z: 7.2,
    hint: 'Irgendwo im Erdgeschoss.',
    lore: 'Absender: Mall-Direktion. Handschriftlicher Vermerk: „Bremsen defekt? Quatsch – wir wollten endlich eine Express-Lieferung direkt ins Foyer!“',
    body: [
      'Lieferumfang: 50.000.000.000 Huebenthaler (Euro-Sortierung, voll verladen).',
      'Handschriftlicher Vermerk am Rand: „Bremsen defekt? Quatsch – wir wollten endlich eine Express-Lieferung direkt ins Foyer!“',
      'Anmerkung des Fahrers: „Wenn das auffliegt, schieben wir es einfach auf die glatte Einfahrt.“',
    ],
  },
  {
    id: 'akte_fountain',
    number: 2,
    docCode: 'AKTE-002',
    stamp: 'VERTRAULICH',
    title: 'Durchnässter Bauplan',
    sender: 'Architekturbüro Mall-Nord',
    subject: 'Grundriss Erdgeschoss · Westwand',
    floor: 1,
    floorLabel: 'EG',
    x: 0.0,
    y: 0,
    z: -38.8,
    hint: 'Irgendwo im Erdgeschoss.',
    lore: 'Skizze am Rand: „Links hinter dem großen Huebenthaler-Poster liegt die alte Direktoren-Kammer. Der Durchgang bleibt für Eingeweihte offen.“',
    body: [
      'Der halb aufgeweichte Grundriss zeigt eine nachträglich verdeckte Nische an der Westwand im Erdgeschoss.',
      'Randnotiz in roter Tinte: „Links hinter dem großen Huebenthaler-Poster liegt die alte Direktoren-Kammer. Der Durchgang bleibt für Eingeweihte offen.“',
      'Ein Stempel bestätigt: „Zugang nicht vermauern – Reserve-Automat & Pult verbleiben im Raum.“',
    ],
  },
  {
    id: 'akte_gucci',
    number: 3,
    docCode: 'AKTE-003',
    stamp: 'STRENG GEHEIM',
    title: 'Schwarze VIP-Quittung',
    sender: 'Direktionskasse · Sonderposten',
    subject: 'Jahreslieferung Göttertrunk · Sondervereinbarung',
    floor: 1,
    floorLabel: 'EG',
    x: -10.6,
    y: 0,
    z: -48.6,
    hint: 'Irgendwo im Erdgeschoss.',
    lore: 'Quittung über 12.000 Flaschen eiskalte Spezi – unterschrieben vom Polizeichef: „Gegen das Jahresabo drücken wir bei der Übernahme beide Augen zu.“',
    body: [
      'Beleg über 12.000 Flaschen eiskalte Spezi – vollständig bezahlt aus der Direktionskasse.',
      'Gegengezeichnet vom Polizeichef: „Gegen das Jahresabo drücken wir bei der Übernahme beide Augen zu.“',
      'Zusatzstempel: „Gültig bei Vorlage sämtlicher Beweisstücke am Pult der Direktion.“',
    ],
  },
  {
    id: 'akte_balcony',
    number: 4,
    docCode: 'AKTE-004',
    stamp: 'INTERN',
    title: 'Thomas’ Pausen-Protokoll',
    sender: 'Thomas · Bot #1 (Crew-Leitung)',
    subject: 'Tätigkeitsbericht & Spezi-Pausen',
    floor: 2,
    floorLabel: 'OG',
    x: 0.0,
    y: 5.5,
    z: -23.4,
    hint: 'Irgendwo im 1. Obergeschoss.',
    lore: 'Thomas’ geheimer Bericht: „Alle denken, ich mache nur Spezi-Pausen – dabei verhandle ich heimlich den Kaufvertrag für die komplette Mall.“',
    body: [
      'Eintrag 14:07 Uhr: „Offiziell wieder kurze Spezi-Pause. Inoffiziell habe ich die letzten Klauseln im Obergeschoss geprüft.“',
      'Notiz von Thomas: „Alle denken, ich mache nur Spezi-Pausen – dabei verhandle ich heimlich den Kaufvertrag für die komplette Mall.“',
      'P.S.: „Stellvertretender Geschäftsführer klingt übrigens gar nicht so schlecht.“',
    ],
  },
  {
    id: 'akte_space',
    number: 5,
    docCode: 'AKTE-005',
    stamp: 'NOTARIELL',
    title: 'Goldener Kaufvertrag',
    sender: 'Notariat der 50-Milliarden-Mall',
    subject: '§1 Übernahme-Klausel · Gesamteigentum',
    floor: 2,
    floorLabel: 'OG',
    x: 9.8,
    y: 5.5,
    z: -50.6,
    hint: 'Irgendwo im 1. Obergeschoss.',
    lore: '§1 Übernahme-Klausel: Wer alle 5 Akten zusammenführt und am Vertragspult in der Geheimkammer hinter dem Poster unterschreibt, übernimmt die ganze Mall!',
    body: [
      '§1 Übernahme-Klausel: Wer alle 5 Beweis-Akten zusammenführt und am Vertragspult in der geheimen Direktoren-Kammer hinter dem Poster unterschreibt, übernimmt die gesamte 50-Milliarden-Mall.',
      '§2 Anzahlung: Erforderlich sind 1 Mio. Huebenthaler Run-Umsatz oder 50.000 Cashback als notarielle Sicherheitsleistung.',
      '§3 Eigentümer-Bonus: Die neue Leitung erhält dauerhaft +25 % Ausgabetempo in allen Läden.',
    ],
  },
];

export const MALL_RELIC_IDS = MALL_RELICS.map((r) => r.id);

// Einmalige Erst-Event-Erklärungen (pro Save-Slot in `meta.seenEvents` gespeichert)
export const FIRST_TIME_EVENTS = {
  goldCase: {
    id: 'goldCase',
    icon: '💼',
    kicker: 'NEUES EVENT',
    title: 'Goldkoffer gesichtet!',
    text: 'Am Geldtransporter ist ein schwebender Goldkoffer erschienen. Schnapp ihn dir rechtzeitig für 5× Ausgabetempo an jeder Kasse!',
    accent: 'brass',
  },
  flashSale: {
    id: 'flashSale',
    icon: '🔥',
    kicker: 'NEUES EVENT',
    title: 'VIP-Flash-Sale gestartet!',
    text: 'Ein freigeschalteter Laden leuchtet jetzt gold-orange auf. Folge dem Pfeil oben für 4× Ausgabetempo und Extra-Cashback!',
    accent: 'brass',
  },
  speziHype: {
    id: 'speziHype',
    icon: '🥤',
    kicker: 'SYNERGIE AKTIV',
    title: 'Thomas’ Spezi-Hype!',
    text: 'Immer wenn Thomas seine Spezi-Pause einlegt, erhältst du jetzt 8 Sekunden lang +50 % Kassier-Tempo und +35 % Lauftempo!',
    accent: 'emerald',
  },
  secretChamber: {
    id: 'secretChamber',
    icon: '🚪',
    kicker: 'GEHEIMNIS ENTDECKT',
    title: 'Versteckte Direktoren-Kammer!',
    text: 'Du hast den geheimen Durchgang hinter dem Poster gefunden! Hier warten der Huebenthaler-Automat und ein mysteriöses Vertragspult.',
    accent: 'brass',
  },
  firstShopUnlock: {
    id: 'firstShopUnlock',
    icon: '🛍️',
    kicker: 'NEUER LADEN',
    title: 'Erster neuer Laden geöffnet!',
    text: 'Mit steigendem Umsatz öffnen sich stärkere Läden im Erd- und Obergeschoss – sie schlucken dein Bargeld um ein Vielfaches schneller.',
    accent: 'emerald',
  },
  turboUnlocked: {
    id: 'turboUnlocked',
    icon: '⚡',
    kicker: 'AKTIVE FÄHIGKEIT',
    title: 'Turbo-Boost [Q] freigeschaltet!',
    text: 'Drücke im Spiel [Q], um für kurze Zeit 3× Kassier-Tempo zu zünden – ideal in Kombination mit Flash-Sales oder Goldkoffern.',
    accent: 'emerald',
  },
  endlessMode: {
    id: 'endlessMode',
    icon: '∞',
    kicker: 'ENDLOS-MODUS',
    title: 'Kein Polizei-Limit mehr!',
    text: 'Du hast die 50 Milliarden geknackt! Im Endlos-Modus bleibt die Polizei draußen – gib weiter aus, sammle Cashback und brich deinen Rekord.',
    accent: 'brass',
  },
  firstRunIntro: {
    id: 'firstRunIntro',
    icon: '🎯',
    kicker: 'DEIN ERSTER RUN',
    title: 'Ziel & Steuerung',
    text: 'Sammle Bargeld am Geldtransporter, gib es vor Eintreffen der Polizei an Kassen und Bändern aus und investiere Cashback sowie Kronkorken im Skilltree.',
    accent: 'emerald',
  },
  skilltreeTour: {
    id: 'skilltreeTour',
    icon: '🌳',
    kicker: 'KURZE FÜHRUNG',
    title: 'Skilltree-Rundgang',
    text: 'Überblick über Währungen, den Skilltree-Campus, den Knoten-Inspektor sowie die Tabs für Laden-Logistik und Crew-Kontrolle.',
    accent: 'brass',
  },
  automationUnlocked: {
    id: 'automationUnlocked',
    icon: '⚙️',
    kicker: 'AUTOMATISIERUNG FREIGESCHALTET',
    title: 'Deine Mall-Logistik läuft an!',
    text: 'Im Erdgeschoss steht jetzt dein Einwurf-Trichter – das Kiosk-Band ist direkt angeschlossen. So baust du dein Fördernetz Schritt für Schritt aus:',
    cards: [
      {
        num: '1',
        title: 'Am Trichter einwerfen',
        text: 'Bring Bargeld vom Geldtransporter zum Einwurf-Trichter im EG. Von dort fließt es automatisch in die Puffer aller angeschlossenen Läden.',
      },
      {
        num: '2',
        title: 'Laden-Logistik ausbauen',
        text: 'Im Tab „Laden-Logistik“ schaltest du pro Laden Band, Puffer-Größe und eine eigene Kaufmaschine frei, die den Puffer selbstständig ausgibt.',
      },
      {
        num: '3',
        title: 'Aufzug & Vollautomatik',
        text: 'Später verbindest du mit dem Geld-Aufzug das 1. OG und lässt die Van-Ansaugbrücke direkt vom Transporter in deine Kassen liefern.',
      },
    ],
    accent: 'emerald',
  },
  moneyElevatorUnlocked: {
    id: 'moneyElevatorUnlocked',
    icon: '🛗',
    kicker: '1.-OG-LOGISTIK FREIGESCHALTET',
    title: 'Geld-Aufzug zum 1. OG aktiv!',
    text: 'Dein Einwurf-Trichter fördert jetzt auch nach oben ins Obergeschoss. Öffne „Laden-Logistik → 1. OG“, um für Supercar, Privatinsel und Raumfahrt-Kiosk eigene Bänder, Puffer und Kaufmaschinen zu bauen.',
    accent: 'emerald',
  },
  fullAutomationUnlocked: {
    id: 'fullAutomationUnlocked',
    icon: '🤖',
    kicker: 'VOLLAUTOMATIK FREIGESCHALTET',
    title: 'Van-Ansaugbrücke & Drohnen bereit!',
    text: 'Die Ansaugbrücke am Geldtransporter ist aufgebaut. In „Laden-Logistik“ kannst du jetzt für jeden Laden mit Kaufmaschine Stufe 3 (Vollautomatik) freischalten – dann fließt Bargeld ohne eigenes Einwerfen direkt in die Kassen.',
    accent: 'brass',
  },
};

export const FIRST_TIME_EVENT_IDS = Object.keys(FIRST_TIME_EVENTS);

// Mapping für Legacy-v3.0–v3.4-Spielstände (`start*` -> v4-Basis-IDs)
export const LEGACY_START_UPGRADE_MAP = {
  startCapacity: 'capacity',
  startSpeed: 'speed',
  startCheckout: 'checkout',
  startPickup: 'pickup',
  startAutomation: 'automation',
};

// Exakte Kostentabelle der v3.5–v3.7-Knoten für verlustfreie Best-Effort-Migration (v4 -> v5+)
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
  synergy: {
    id: 'synergy',
    label: 'Synergie-Brücke',
    shortLabel: 'Synergien',
    color: 'var(--brass-bright)',
    focusX: 960,
    focusY: 330,
  },
};

export const EG_SHOP_IDS = ['kiosk', 'sneaker', 'electronics', 'gucci'];
export const OG_SHOP_IDS = ['supercar', 'island', 'space'];

export const SYNERGY_NODE_IDS = [
  'synMagnetCash',
  'synTurboRush',
  'synSpeziHype',
  'synExpressLogistics',
];

/**
 * Tiefer Skilltree (41 Knoten über 4 Äste + 4 goldene Synergie-Brücken, 4–5 Tiefenstufen, max. Lv. 1–5):
 * - 4 Einstiegs-Knoten am Kern (Cashback), sequenzielle Ketten (`maxLevel - 1`), verzweigte Spezial-Pfade,
 *   4 Endgame-Meilensteine (Keystones), `escalatorRepair` für das 1. OG und 4 Synergie-Knoten (`parentIds`).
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
    baseCost: 70,
    factor: 2.3,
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
    baseCost: 3,
    factor: 1.0,
    maxLevel: 1,
  },
  escalatorRepair: {
    id: 'escalatorRepair',
    name: 'Rolltreppen-Reparatur',
    shortName: '1. OG öffnen',
    icon: '🛠️',
    currency: 'kronkorken',
    branch: 'comfort',
    tier: 3,
    parentId: 'autoInteract',
    requiresAllEgShops: true,
    x: 452,
    y: 176,
    effectLabel: 'Repariert beide Rolltreppen und schaltet das komplette 1. Obergeschoss frei',
    baseCost: 35,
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
    parentId: 'escalatorRepair',
    x: 276,
    y: 176,
    effectLabel: '+65 % Rolltreppen-Schub zwischen EG & OG sowie +18 % Lauftempo',
    baseCost: 11,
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
    requireParentNearMax: true,
    x: 628,
    y: 256,
    effectLabel: '+16 % Lauftempo & +10 % stärkerer [Shift]-Sprint pro Level (max. Lv. 4)',
    baseCost: 900,
    factor: 2.8,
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
    factor: 2.0,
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
    requireParentNearMax: true,
    x: 276,
    y: 256,
    effectLabel: 'Blockiert die Zufahrt: +55 Sekunden pro Level auf den Polizei-Timer (max. Lv. 3)',
    baseCost: 20,
    factor: 2.35,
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
    requireParentNearMax: true,
    x: 100,
    y: 256,
    effectLabel: 'Endgame-Meilenstein: +60 Sek. Run-Zeit, +38 % Lauftempo & +12 % Sprint-Schub',
    baseCost: 85,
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
    baseCost: 150,
    factor: 2.35,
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
    baseCost: 3,
    factor: 2.1,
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
    baseCost: 4,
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
    baseCost: 24,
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
    requireParentNearMax: true,
    x: 1468,
    y: 182,
    effectLabel: 'Vervierfacht Scheinwert & Aufhebe-Rate (500er → Gold → Diamant → Platin, ×4, max. Lv. 5)',
    baseCost: 30,
    factor: 2.5,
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
    requireParentNearMax: true,
    x: 1644,
    y: 182,
    effectLabel: 'Endgame-Meilenstein: ×2 Scheinwert, +50 % Kassier-Tempo & +4 % Extra-Cashback',
    baseCost: 150,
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
    requireParentNearMax: true,
    x: 1292,
    y: 268,
    effectLabel: '+40 % Ausgabetempo in allen Läden pro Level (max. Lv. 4)',
    baseCost: 1_800,
    factor: 3.0,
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
    baseCost: 25_000,
    factor: 3.5,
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
    requireParentNearMax: true,
    x: 1644,
    y: 268,
    effectLabel: '+80 % Ausgabetempo in allen Läden pro Level (max. Lv. 3)',
    baseCost: 550_000,
    factor: 3.8,
    maxLevel: 3,
  },

  // =========================================================================
  // AST 3 (SE): KRAFT & TURBO — 8 Knoten, Tiefe 4
  // =========================================================================
  capacity: {
    id: 'capacity',
    name: 'Einkaufskorb',
    shortName: 'Korb',
    icon: '🧺',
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
    baseCost: 120,
    factor: 2.2,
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
    baseCost: 5,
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
    baseCost: 18,
    factor: 2.5,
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
    requireParentNearMax: true,
    x: 1468,
    y: 468,
    effectLabel: '×2,4 Aufhebe-Tempo pro Level am Geldtransporter (max. Lv. 4)',
    baseCost: 3_500,
    factor: 3.3,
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
    requireParentNearMax: true,
    x: 1292,
    y: 566,
    effectLabel: '×2,1 Tragekapazität pro Level (max. Lv. 4)',
    baseCost: 2_000,
    factor: 3.2,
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
    requireParentNearMax: true,
    x: 1468,
    y: 566,
    effectLabel: '×3,0 Tragekapazität & ×2,4 Aufhebe-Tempo pro Level (max. Lv. 4)',
    baseCost: 120_000,
    factor: 4.0,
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
    requireParentNearMax: true,
    x: 1644,
    y: 566,
    effectLabel: 'Endgame-Meilenstein: ×2,5 Tragekapazität & ×3,0 Aufhebe-Tempo',
    baseCost: 110,
    factor: 1.0,
    maxLevel: 1,
  },

  // =========================================================================
  // AST 4 (SW): AUTOMATION & CREW — 10 Knoten, Tiefe 5
  // =========================================================================
  conveyorEG: {
    id: 'conveyorEG',
    name: 'EG-Einwurf-Trichter',
    shortName: 'EG-Trichter',
    icon: '⚙️',
    currency: 'cashback',
    branch: 'automation',
    tier: 1,
    parentId: null,
    x: 804,
    y: 444,
    effectLabel: 'Lv. 1 baut den Einwurf-Trichter inkl. Kiosk-Band & schaltet Bänder + Kaufmaschinen pro EG-Laden frei • weitere Level: ×3 Abgabetempo am Trichter (max. Lv. 5, unabhängig von Läden)',
    baseCost: 650,
    factor: 2.8,
    maxLevel: 5,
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
    requiresEscalatorRepair: true,
    requiresAnyOgShop: true,
    x: 628,
    y: 404,
    effectLabel: 'Aktiviert den Glas-Aufzug & schaltet Stufe 1 (Band) + Stufe 2 (Kaufmaschine) pro OG-Laden frei',
    baseCost: 4_500,
    factor: 1.0,
    maxLevel: 1,
  },
  fullAutomation: {
    id: 'fullAutomation',
    name: 'Van-Ansaugbrücke',
    shortName: 'Van-Brücke',
    icon: '🛸',
    currency: 'cashback',
    branch: 'automation',
    tier: 3,
    parentId: 'moneyElevator',
    x: 452,
    y: 404,
    effectLabel: 'Baut Van-Ansaugbrücke & Drohnen-Zentrale: schaltet Stufe 3 (Vollautomatik ab Van) pro Laden frei',
    baseCost: 24_000,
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
    baseCost: 7,
    factor: 2.15,
    maxLevel: 5,
  },
  funnelFeeder: {
    id: 'funnelFeeder',
    name: 'Trichter-Zubringer',
    shortName: 'Zubringer',
    icon: '🚚',
    currency: 'kronkorken',
    branch: 'automation',
    tier: 5,
    parentId: 'logisticsSpeed',
    x: 100,
    y: 368,
    effectLabel: 'Befüllt den Einwurf-Trichter auch ohne Bots automatisch vom Geldtransporter: +6 % Trichter-Tempo pro Level (max. Lv. 5)',
    baseCost: 9,
    factor: 2.2,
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
    effectLabel: '+65 % Förder-Kapazität & +8,5 % Vollautomatik-Basisdurchsatz pro Level (max. Lv. 5)',
    baseCost: 10,
    factor: 2.3,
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
    requireParentNearMax: true,
    x: 100,
    y: 456,
    effectLabel: 'Endgame-Meilenstein: +14 % Vollautomatik-Basis & halbiert Umschaltzeit pro Laden',
    baseCost: 140,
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
    baseCost: 6,
    factor: 2.05,
    maxLevel: 4,
  },
  crewControl: {
    id: 'crewControl',
    name: 'Crew-Kontrolle',
    shortName: 'Crew-Kontrolle',
    icon: '📋',
    currency: 'cashback',
    branch: 'automation',
    tier: 3,
    parentId: 'bots',
    x: 452,
    y: 472,
    effectLabel: 'Schaltet den Tab „Crew-Kontrolle“ direkt im Terminal frei (Aufgaben & Namen für alle Bots inkl. Thomas)',
    baseCost: 3_200,
    factor: 1.0,
    maxLevel: 1,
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
    y: 542,
    effectLabel: '+25 % Bot-Tempo, Kapazität & Kasse pro Level; verkürzt Thomas’ Spezi-Pausen (max. Lv. 3)',
    baseCost: 24,
    factor: 2.4,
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
    requireParentNearMax: true,
    x: 452,
    y: 610,
    effectLabel: '+2 weitere NPC-Helfer pro Level (erweitert deine Crew von 4 auf bis zu 12 Bots)',
    baseCost: 55,
    factor: 2.3,
    maxLevel: 4,
  },

  // =========================================================================
  // 4 GOLDENE SYNERGIE-BRÜCKEN (koppeln jeweils zwei benachbarte Äste!)
  // =========================================================================
  synMagnetCash: {
    id: 'synMagnetCash',
    name: 'Magnet-Flash-Deal',
    shortName: 'Magnet-Sale',
    icon: '🔗',
    currency: 'kronkorken',
    branch: 'synergy',
    tier: 3,
    isSynergy: true,
    parentId: 'autoInteract',
    parentIds: ['autoInteract', 'billSize'],
    x: 960,
    y: 118,
    effectLabel: 'Synergie (Komfort × Kasse): VIP-Flash-Sales öfter (17–26 s), +35 % Extra-Cashback & +2 KK je Sale',
    baseCost: 14,
    factor: 1.0,
    maxLevel: 1,
  },
  synTurboRush: {
    id: 'synTurboRush',
    name: 'Turbo-Kassensturm',
    shortName: 'Kassensturm',
    icon: '💥',
    currency: 'kronkorken',
    branch: 'synergy',
    tier: 3,
    isSynergy: true,
    parentId: 'expressScanner',
    parentIds: ['expressScanner', 'pickup'],
    x: 1292,
    y: 340,
    effectLabel: 'Synergie (Kasse × Kraft): Aktives Ausgeben halbiert Turbo-Cooldown & +35 % Kasse bei Buff/Sale',
    baseCost: 18,
    factor: 1.0,
    maxLevel: 1,
  },
  synSpeziHype: {
    id: 'synSpeziHype',
    name: 'Thomas’ Spezi-Hype',
    shortName: 'Spezi-Hype',
    icon: '🎉',
    currency: 'kronkorken',
    branch: 'synergy',
    tier: 3,
    isSynergy: true,
    parentId: 'bots',
    parentIds: ['bots', 'moneyTrolley'],
    x: 960,
    y: 560,
    effectLabel: 'Synergie (Automation × Kraft): Jede Spezi-Pause von Thomas gibt 8 s lang +50 % Kasse & +35 % Tempo!',
    baseCost: 22,
    factor: 1.0,
    maxLevel: 1,
  },
  synExpressLogistics: {
    id: 'synExpressLogistics',
    name: 'Express-Logistik',
    shortName: 'Express-Netz',
    icon: '🚄',
    currency: 'kronkorken',
    branch: 'synergy',
    tier: 3,
    isSynergy: true,
    parentId: 'sprintShoes',
    parentIds: ['sprintShoes', 'moneyElevator'],
    x: 628,
    y: 330,
    effectLabel: 'Synergie (Komfort × Automation): 40 % deines Lauftempo-Bonus verstärken Bänder, Aufzug & Drohnen!',
    baseCost: 20,
    factor: 1.0,
    maxLevel: 1,
  },
};

export const PERM_UPGRADE_IDS = Object.keys(PERM_UPGRADES);

// Konsistente Euro-Banknoten-Farben (5 € Grau → 10 € Rot → 20 € Blau → 50 € Orange → 100 € Grün → 200 € Gelb → 500 € Violett) + Edel-Stufen
export const BILL_TIERS = [
  { label: '5', name: '5er-Schein', color: '#a8b3c2', bandColor: '#334155', euroColor: 'Grau' },
  { label: '10', name: '10er-Schein', color: '#f87171', bandColor: '#7f1d1d', euroColor: 'Rot' },
  { label: '20', name: '20er-Schein', color: '#60a5fa', bandColor: '#1e3a8a', euroColor: 'Blau' },
  { label: '50', name: '50er-Schein', color: '#fb923c', bandColor: '#7c2d12', euroColor: 'Orange' },
  { label: '100', name: '100er-Schein', color: '#4ade80', bandColor: '#14532d', euroColor: 'Grün' },
  { label: '200', name: '200er-Schein', color: '#fde047', bandColor: '#854d0e', euroColor: 'Gelb' },
  { label: '500', name: '500er-Schein', color: '#c084fc', bandColor: '#581c87', euroColor: 'Violett' },
  { label: 'GOLD', name: 'Gold-Schein', color: '#f59e0b', bandColor: '#78350f', euroColor: 'Gold' },
  { label: 'DIAMANT', name: 'Diamant-Schein', color: '#38bdf8', bandColor: '#0c4a6e', euroColor: 'Diamant' },
  { label: 'PLATIN', name: 'Platin-Schein', color: '#f1f5f9', bandColor: '#334155', euroColor: 'Platin' },
];

export function getSkillParentIds(upgradeId) {
  const def = PERM_UPGRADES[upgradeId];
  if (!def) return [];
  if (Array.isArray(def.parentIds) && def.parentIds.length > 0) return def.parentIds;
  return def.parentId ? [def.parentId] : [];
}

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

export function getVisibleParentLevel(parentId, childId) {
  const child = PERM_UPGRADES[childId];
  const parent = PERM_UPGRADES[parentId];
  if (!child || !parent) return 1;
  if (child.requireParentNearMax) {
    return Math.max(1, (parent.maxLevel ?? 1) - 1);
  }
  return 1;
}

export function getRequiredParentLevel(parentId, childId) {
  const child = PERM_UPGRADES[childId];
  const parent = PERM_UPGRADES[parentId];
  if (!child || !parent) return 1;
  if (child.requireParentNearMax) {
    return Math.max(1, parent.maxLevel ?? 1);
  }
  return 1;
}

export function isPermUpgradeVisible(upgradeId, permUpgrades, meta = null) {
  const def = PERM_UPGRADES[upgradeId];
  if (!def) return false;
  // Bereits gekaufte Knoten bleiben immer sichtbar & aktiv (kein Fortschrittsverlust)
  if ((permUpgrades?.[upgradeId] ?? 0) > 0) return true;
  const parents = getSkillParentIds(upgradeId);
  for (const pid of parents) {
    const visLv = getVisibleParentLevel(pid, upgradeId);
    if ((permUpgrades?.[pid] ?? 0) < visLv) return false;
  }
  if (def.requiresEscalatorRepair && (permUpgrades?.escalatorRepair ?? 0) < 1) {
    return false;
  }
  if (meta && Array.isArray(meta.discoveredShopIds)) {
    if (def.requiresAllEgShops && !EG_SHOP_IDS.every((sid) => meta.discoveredShopIds.includes(sid))) {
      return false;
    }
    if (def.requiresAnyOgShop && !OG_SHOP_IDS.some((sid) => meta.discoveredShopIds.includes(sid))) {
      return false;
    }
  }
  return true;
}

export function isPermUpgradeUnlocked(upgradeId, permUpgrades, meta = null) {
  const def = PERM_UPGRADES[upgradeId];
  if (!def) return false;
  // Bereits gekaufte Knoten bleiben immer sichtbar & aktiv (kein Fortschrittsverlust)
  if ((permUpgrades?.[upgradeId] ?? 0) > 0) return true;
  const parents = getSkillParentIds(upgradeId);
  for (const pid of parents) {
    const reqLv = getRequiredParentLevel(pid, upgradeId);
    if ((permUpgrades?.[pid] ?? 0) < reqLv) return false;
  }
  if (def.requiresEscalatorRepair && (permUpgrades?.escalatorRepair ?? 0) < 1) {
    return false;
  }
  if (meta && Array.isArray(meta.discoveredShopIds)) {
    if (def.requiresAllEgShops && !EG_SHOP_IDS.every((sid) => meta.discoveredShopIds.includes(sid))) {
      return false;
    }
    if (def.requiresAnyOgShop && !OG_SHOP_IDS.some((sid) => meta.discoveredShopIds.includes(sid))) {
      return false;
    }
  }
  return true;
}

export function getSkillNodeDepth(upgradeId, visited = new Set()) {
  if (!PERM_UPGRADES[upgradeId] || visited.has(upgradeId)) return 0;
  const nextVisited = new Set(visited);
  nextVisited.add(upgradeId);
  const parents = getSkillParentIds(upgradeId);
  if (parents.length === 0) return 1;
  let best = 0;
  for (const pid of parents) {
    best = Math.max(best, getSkillNodeDepth(pid, nextVisited));
  }
  return best + 1;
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

export function getCashbackRate(permUpgrades, { inFlashSale = false } = {}) {
  const base =
    CASHBACK_RATE +
    (permUpgrades?.cashbackCard ?? 0) * 0.02 +
    ((permUpgrades?.blackCard ?? 0) >= 1 ? 0.04 : 0);
  if (!inFlashSale) return base;
  const saleBonus =
    FLASH_SALE_CASHBACK_BONUS + ((permUpgrades?.synMagnetCash ?? 0) >= 1 ? 0.35 : 0);
  return base * (1 + saleBonus);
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

/**
 * Liefert den aktuell höchsten freigeschalteten Trage-Träger ('forklift' | 'trolley' | 'basket' | null).
 */
export function getActiveCarrierType(permUpgrades) {
  const p = permUpgrades ?? {};
  if ((p.forkliftPallet ?? 0) >= 1) return 'forklift';
  if ((p.moneyTrolley ?? 0) >= 1) return 'trolley';
  if ((p.capacity ?? 0) >= 1) return 'basket';
  return null;
}

/**
 * Effektive Tragekapazität des Spielers unter Berücksichtigung eines geparkten Trägers.
 * - Kein geparkter Träger -> volle getMaxCapacity
 * - Korb geparkt -> ohne Einkaufskorb-Multiplikator (reine Hand-Kapazität)
 * - Einkaufswagen/Hubwagen geparkt -> ohne Wagen-/Hubwagen-Multiplikator (Hand-/Korb-Kapazität bleibt erhalten)
 */
export function getEffectiveCarryCapacity(permUpgrades, parkedCarrierType = null) {
  if (!parkedCarrierType) {
    return getMaxCapacity(permUpgrades);
  }
  const p = permUpgrades ?? {};
  const basketMult = parkedCarrierType === 'basket' ? 1 : Math.pow(1.5, p.capacity ?? 0);
  const trolleyMult =
    parkedCarrierType === 'trolley' || parkedCarrierType === 'forklift'
      ? 1
      : Math.pow(2.1, p.moneyTrolley ?? 0);
  const palletMult =
    parkedCarrierType === 'trolley' || parkedCarrierType === 'forklift'
      ? 1
      : Math.pow(3.0, p.forkliftPallet ?? 0);
  const hyperMult = (p.hyperHands ?? 0) >= 1 ? 2.5 : 1;
  return (
    BASE_CARRY_CAPACITY *
    basketMult *
    trolleyMult *
    palletMult *
    hyperMult *
    getBillValueMultiplier(p)
  );
}

export function getWalkSpeedMultiplier(permUpgrades) {
  return Math.min(
    3.4,
    1 +
      0.15 * (permUpgrades?.speed ?? 0) +
      0.16 * (permUpgrades?.sprintShoes ?? 0) +
      ((permUpgrades?.escalatorExpress ?? 0) >= 1 ? 0.18 : 0) +
      ((permUpgrades?.mallPhantom ?? 0) >= 1 ? 0.38 : 0),
  );
}

export function getWalkSpeed(permUpgrades, buffs = null) {
  const hypeMult = buffs && buffs.speziHypeTimer > 0 ? SPEZI_HYPE_SPEED_MULT : 1;
  return BASE_WALK_SPEED * getWalkSpeedMultiplier(permUpgrades) * hypeMult;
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

export const CHECKOUT_SOFTCAP_KNEE = 3; // ab ×3 Kassier-Tempo greifen abnehmende Erträge
export const CHECKOUT_SOFTCAP_EXPONENT = 0.55;

/** Abnehmende Erträge: bis `knee` linear, darüber nur noch mit `exponent` skaliert. */
export function softCapMultiplier(value, knee, exponent) {
  if (!Number.isFinite(value) || value <= knee) return value;
  return knee * Math.pow(value / knee, exponent);
}

export function getMetaSpendBonusMultiplier(meta = null) {
  if (!meta) return 1;
  const relicCount = Array.isArray(meta.foundRelics) ? meta.foundRelics.length : 0;
  const ownerBonus = meta.secretEndingUnlocked ? MALL_OWNER_SPEND_BONUS : 0;
  return 1 + relicCount * RELIC_SPEND_BONUS_EACH + ownerBonus;
}

export function getCheckoutMultiplier(permUpgrades, meta = null) {
  const base =
    1 +
    0.25 * (permUpgrades?.checkout ?? 0) +
    0.4 * (permUpgrades?.expressScanner ?? 0) +
    0.8 * (permUpgrades?.vipCheckout ?? 0) +
    ((permUpgrades?.blackCard ?? 0) >= 1 ? 0.5 : 0);
  return softCapMultiplier(base, CHECKOUT_SOFTCAP_KNEE, CHECKOUT_SOFTCAP_EXPONENT) * getMetaSpendBonusMultiplier(meta);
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

export function getFlashSaleConfig(permUpgrades = null) {
  const hasSyn = (permUpgrades?.synMagnetCash ?? 0) >= 1;
  return {
    duration: FLASH_SALE_DURATION,
    multiplier: FLASH_SALE_MULTIPLIER,
    spawnMinSec: hasSyn ? 17 : FLASH_SALE_SPAWN_MIN_SEC,
    spawnMaxSec: hasSyn ? 26 : FLASH_SALE_SPAWN_MAX_SEC,
    bonusKronkorken: hasSyn ? 2 : 0,
    cashbackBonus: FLASH_SALE_CASHBACK_BONUS + (hasSyn ? 0.35 : 0),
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

export function getActiveBoostMultiplier(buffs = null, permUpgrades = null, shopId = null) {
  let mult = 1;
  const hasGoldCase = Boolean(buffs && buffs.goldCaseTimer > 0);
  const hasTurbo = Boolean(buffs && buffs.turboActiveTimer > 0);
  const hasFlashSale = Boolean(
    buffs &&
      buffs.flashSaleTimer > 0 &&
      shopId &&
      buffs.flashSaleShopId === shopId,
  );
  const hasSpeziHype = Boolean(buffs && buffs.speziHypeTimer > 0);

  if (hasGoldCase) mult *= GOLD_CASE_MULTIPLIER;
  if (hasTurbo) mult *= getTurboConfig(permUpgrades).multiplier;
  if (hasFlashSale) mult *= FLASH_SALE_MULTIPLIER;
  if (hasSpeziHype) mult *= SPEZI_HYPE_SPEND_MULT;

  // Synergie „Turbo-Kassensturm“: +35 % Ausgabetempo, sobald ein Goldkoffer oder Flash-Sale aktiv ist!
  if ((permUpgrades?.synTurboRush ?? 0) >= 1 && (hasGoldCase || hasFlashSale)) {
    mult *= 1.35;
  }
  return mult;
}

export function getShopById(shopId) {
  return SHOPS.find((s) => s.id === shopId) ?? null;
}

export function getShopSpendRate(shop, permUpgrades, buffs = null, meta = null) {
  return (
    shop.baseSpendRate *
    getCheckoutMultiplier(permUpgrades, meta) *
    getActiveBoostMultiplier(buffs, permUpgrades, shop?.id ?? null)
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

export function hasCrewControl(permUpgrades) {
  return (permUpgrades?.crewControl ?? 0) >= 1;
}

export const FUNNEL_FEEDER_SHARE_PER_LEVEL = 0.06; // Anteil des Band-Tempos pro Skill-Level
export const FUNNEL_FEEDER_SHARE_PER_BOT = 0.04; // Anteil des Band-Tempos pro Zubringer-Bot
export const FUNNEL_FEEDER_MAX_SHARE = 0.45;

export function isFunnelFeederUnlocked(permUpgrades) {
  return (permUpgrades?.funnelFeeder ?? 0) >= 1;
}

/** Anteil am Trichter-Tempo, den Trichter-Füller-Bots (ab EG-Trichter) & der Skill automatisch einwerfen. */
export function getFunnelFeederShare(permUpgrades, feederBots = 0) {
  const skillLv = Math.max(0, Math.floor(permUpgrades?.funnelFeeder ?? 0));
  const hasFunnel = (permUpgrades?.conveyorEG ?? 0) >= 1;
  const botShare =
    (hasFunnel || skillLv >= 1) && feederBots > 0
      ? Math.max(0, feederBots) * FUNNEL_FEEDER_SHARE_PER_BOT * getBotEfficiencyMultiplier(permUpgrades)
      : 0;
  const skillShare = skillLv * FUNNEL_FEEDER_SHARE_PER_LEVEL;
  return Math.min(FUNNEL_FEEDER_MAX_SHARE, skillShare + botShare);
}

export function getBotEfficiencyMultiplier(permUpgrades) {
  return 1 + 0.25 * (permUpgrades?.speziFuel ?? 0);
}

export function getThomasBreakDuration(permUpgrades) {
  // Thomas ist spürbar unzuverlässiger als spätere Crew-Bots (längere Pausen, erst durch Spezi-Koffein zähmbar)
  return Math.max(1.6, 4.6 - 0.75 * (permUpgrades?.speziFuel ?? 0));
}

export function getThomasBreakCooldownRange(permUpgrades) {
  const fuel = permUpgrades?.speziFuel ?? 0;
  return {
    min: 7.5 + fuel * 1.8,
    max: 12.5 + fuel * 2.4,
  };
}

export function getBotStats(permUpgrades, targetShop, buffs = null, meta = null) {
  const eff = getBotEfficiencyMultiplier(permUpgrades);
  const maxCapacity = getMaxCapacity(permUpgrades) * 0.65 * eff;
  const moveSpeed = Math.max(5.5, getWalkSpeed(permUpgrades, buffs) * 0.85 * Math.min(1.5, eff));
  const spendRate = targetShop
    ? getShopSpendRate(targetShop, permUpgrades, buffs, meta) * 0.65 * eff
    : 50;
  const pickupRate = Math.max(getPickupRate(permUpgrades) * 0.75 * eff, maxCapacity / 1.8);
  return { maxCapacity, moveSpeed, spendRate, pickupRate };
}

export function getLogisticsSpeedMultiplier(permUpgrades) {
  const base = 1 + 0.45 * (permUpgrades?.logisticsSpeed ?? 0);
  // Synergie „Express-Logistik“: 40 % des Lauftempo-Bonus überträgt sich direkt auf Bänder/Aufzug/Drohnen!
  const synBonus =
    (permUpgrades?.synExpressLogistics ?? 0) >= 1
      ? 1 + (getWalkSpeedMultiplier(permUpgrades) - 1) * 0.4
      : 1;
  return base * synBonus;
}

export function getLogisticsCapacityMultiplier(permUpgrades) {
  return 1 + 0.65 * (permUpgrades?.logisticsCapacity ?? 0);
}

export const SHOP_AUTO_MAX_LEVEL = 5;

export const SHOP_AUTO_STAGE_DEFS = {
  1: {
    stage: 1,
    key: 'stage1Level',
    maxLevel: 1,
    name: 'Band (Trichter → Laden)',
    shortName: '1. Band',
    icon: '➡️',
    desc: 'Verbindet den Laden mit dem Einwurf-Trichter und richtet den 3D-Laden-Puffer ein (Einmal-Bau; Abgabetempo über „EG-Einwurf-Trichter“ im Skilltree).',
  },
  4: {
    stage: 4,
    key: 'bufferLevel',
    maxLevel: SHOP_AUTO_MAX_LEVEL,
    name: 'Laden-Puffer',
    shortName: 'Puffer',
    icon: '📦',
    desc: 'Vergrößert die maximale Geldmenge in der 3D-Ablageschale am Laden (+85 % Puffer-Kapazität pro Level).',
  },
  2: {
    stage: 2,
    key: 'stage2Level',
    maxLevel: SHOP_AUTO_MAX_LEVEL,
    name: 'Kaufmaschine am Ende',
    shortName: '2. Kaufmaschine',
    icon: '🏧',
    desc: 'Stellt eine 3D-Kaufmaschine ans Band-Ende, die den Laden-Puffer automatisch ausgibt. Upgrades erhöhen das Kassier-Tempo.',
  },
  3: {
    stage: 3,
    key: 'stage3Level',
    maxLevel: SHOP_AUTO_MAX_LEVEL,
    name: 'Vollautomatik ab Van',
    shortName: '3. Vollautomatik',
    icon: '🛸',
    desc: 'Liefert automatisch direkt vom Geldtransporter in die Kaufmaschine. Upgrades erhöhen den Van-Durchsatz.',
  },
};

export function getShopAutoStageMaxLevel(stage) {
  return SHOP_AUTO_STAGE_DEFS[stage]?.maxLevel ?? SHOP_AUTO_MAX_LEVEL;
}

export const LEGACY_KIOSK_STAGE1_BASE_COST = 180;

export const SHOP_AUTO_BASE_COSTS = {
  kiosk: [0, 480, 2_400, 260],
  sneaker: [900, 2_400, 9_500, 1_350],
  electronics: [5_500, 14_000, 48_000, 7_800],
  gucci: [38_000, 95_000, 290_000, 52_000],
  supercar: [350_000, 900_000, 2_800_000, 490_000],
  island: [8_000_000, 22_000_000, 75_000_000, 11_500_000],
  space: [120_000_000, 320_000_000, 950_000_000, 175_000_000],
};

const SHOP_AUTO_STAGE_FACTORS = { 1: 2.25, 2: 2.45, 3: 2.65, 4: 2.15 };

export function createDefaultShopAutomation() {
  const out = {};
  for (const shop of SHOPS) {
    out[shop.id] = { stage1Level: 0, bufferLevel: 0, stage2Level: 0, stage3Level: 0 };
  }
  return out;
}

export function getShopAutoStageRequiredPerm(shopId, stage) {
  const shop = getShopById(shopId);
  if (!shop) return null;
  if (stage === 3) return 'fullAutomation';
  return shop.floor === 2 ? 'moneyElevator' : 'conveyorEG';
}

export function getShopAutoStageCost(shopId, stage, currentLevel = 0) {
  const bases = SHOP_AUTO_BASE_COSTS[shopId];
  if (!bases || stage < 1 || stage > 4) return Infinity;
  const base = bases[stage - 1];
  const factor = SHOP_AUTO_STAGE_FACTORS[stage] ?? 2.4;
  return getUpgradeCost(base, factor, currentLevel);
}

export function isShopAutoStageUnlocked(shopId, stage, shopAutomation, permUpgrades) {
  const shop = getShopById(shopId);
  if (!shop || stage < 1 || stage > 4) return { ok: false, reason: 'invalid' };
  const reqPerm = getShopAutoStageRequiredPerm(shopId, stage);
  if (reqPerm && (permUpgrades?.[reqPerm] ?? 0) < 1) {
    return { ok: false, reason: 'missing_infra', requiredPerm: reqPerm };
  }
  const entry = shopAutomation?.[shopId] ?? { stage1Level: 0, bufferLevel: 0, stage2Level: 0, stage3Level: 0 };
  if ((stage === 2 || stage === 4) && (entry.stage1Level ?? 0) < 1) {
    return { ok: false, reason: 'missing_prev_stage', requiredStage: 1 };
  }
  if (stage === 3 && (entry.stage2Level ?? 0) < 1) {
    return { ok: false, reason: 'missing_prev_stage', requiredStage: 2 };
  }
  return { ok: true, reason: null };
}

export function getShopBufferCapacity(shop, stage1Level, permUpgrades = null, bufferLevel = 0) {
  if (!shop || stage1Level < 1) return 0;
  // Großzügiger Start-Puffer (36× Grund-Kassenrate) + eigenes Puffer-Upgrade (×1,85 pro Level)
  const bufMult = Math.pow(1.85, Math.max(0, bufferLevel ?? 0));
  const capMult = getLogisticsCapacityMultiplier(permUpgrades);
  return Math.round(shop.baseSpendRate * 36 * bufMult * capMult);
}

/**
 * Unabhängige Abgabegeschwindigkeit am Einwurf-Trichter, 1.-OG-Geld-Aufzug und als Basis für den Trichter-Zubringer.
 */
export function getFunnelUnloadRate(permUpgrades) {
  const lv = Math.max(0, Math.floor(permUpgrades?.conveyorEG ?? 0));
  if (lv < 1) return 0;
  return (
    BASE_FUNNEL_UNLOAD_RATE *
    Math.pow(FUNNEL_UNLOAD_LEVEL_FACTOR, lv - 1) *
    getBillValueMultiplier(permUpgrades) *
    getLogisticsSpeedMultiplier(permUpgrades)
  );
}

/**
 * Automatisch skalierende Lagerkapazität des EG-Einwurf-Trichters.
 * Speichert überschüssig abgeladenes Geld, wenn die Laden-Puffer voll sind oder
 * schneller eingeworfen als weitergereicht wird.
 */
export function getFunnelBufferCapacity(permUpgrades) {
  if ((permUpgrades?.conveyorEG ?? 0) < 1) return 0;
  return Math.round(
    Math.max(
      getFunnelUnloadRate(permUpgrades) * 8 * getLogisticsCapacityMultiplier(permUpgrades),
      getMaxCapacity(permUpgrades) * 2,
    ),
  );
}

export function getShopBuyMachineRate(shop, stage2Level, permUpgrades = null, buffs = null, meta = null) {
  if (!shop || stage2Level < 1) return 0;
  const lvMult = 1 + (stage2Level - 1) * 0.55;
  const speedMult = getLogisticsSpeedMultiplier(permUpgrades);
  const checkoutShare = 1 + (getCheckoutMultiplier(permUpgrades, meta) - 1) * 0.42;
  const boostShare = 1 + (getActiveBoostMultiplier(buffs, permUpgrades, shop.id) - 1) * 0.4;
  return shop.baseSpendRate * 0.95 * lvMult * speedMult * checkoutShare * boostShare;
}

export function getShopFullAutoRate(shop, stage3Level, permUpgrades = null, buffs = null, meta = null) {
  if (!shop || stage3Level < 1) return 0;
  if ((permUpgrades?.fullAutomation ?? 0) < 1) return 0;
  const quantumActive = (permUpgrades?.quantumLogistics ?? 0) >= 1;
  // Stufe-3-Ausbau Lv. 1 -> Lv. 5 skaliert die Vollautomatik-Leistung von 45 % auf 101 % der vollen Logistik-Kapazität
  const lvMult = 0.45 + (stage3Level - 1) * 0.14;
  const baseShare = 0.18 + (permUpgrades?.logisticsCapacity ?? 0) * 0.085 + (quantumActive ? 0.14 : 0);
  const speedMult = getLogisticsSpeedMultiplier(permUpgrades);
  const capMult = getLogisticsCapacityMultiplier(permUpgrades);
  const checkoutShare = 1 + (getCheckoutMultiplier(permUpgrades, meta) - 1) * 0.38;
  const boostShare = 1 + (getActiveBoostMultiplier(buffs, permUpgrades, shop.id) - 1) * 0.35;
  return shop.baseSpendRate * baseShare * lvMult * speedMult * capMult * checkoutShare * boostShare;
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
 *   `logisticsSpeed`, `logisticsCapacity`, `quantumLogistics` & `synExpressLogistics`.
 */
export function getAutomationStats(
  permUpgrades,
  runSpent = 0,
  buffs = null,
  meta = null,
  shopAutomation = null,
) {
  const beltsActive = (permUpgrades?.conveyorEG ?? 0) >= 1;
  const elevatorActive = beltsActive && (permUpgrades?.moneyElevator ?? 0) >= 1;
  const fullAutoInfra = elevatorActive && (permUpgrades?.fullAutomation ?? 0) >= 1;
  const quantumActive = fullAutoInfra && (permUpgrades?.quantumLogistics ?? 0) >= 1;
  const autoLv = getEffectiveAutomationLevel(permUpgrades);
  const shopAuto = shopAutomation ?? meta?.shopAutomation ?? null;

  const speedMult = getLogisticsSpeedMultiplier(permUpgrades);
  const capacityMult = getLogisticsCapacityMultiplier(permUpgrades);
  const tierRampSec = quantumActive ? AUTOMATION_TIER_RAMP_SEC * 0.5 : AUTOMATION_TIER_RAMP_SEC;

  // Ermittle alle freigeschalteten Läden mit individuell gekauften Automatik-Stufen (Stufe 1 / 2 / 3)
  let highestBandShop = null;
  let highestMachineShop = null;
  let highestFullAutoShop = null;
  let stage1Count = 0;
  let stage2Count = 0;
  let stage3Count = 0;
  let totalFullAutoThroughput = 0;
  let totalMachineRate = 0;

  if (shopAuto) {
    for (const shop of SHOPS) {
      const entry = shopAuto[shop.id];
      if (!entry) continue;
      const s1 = entry.stage1Level ?? 0;
      const s2 = entry.stage2Level ?? 0;
      const s3 = entry.stage3Level ?? 0;
      const floorAllowed = shop.floor === 1 ? beltsActive : elevatorActive;
      if (floorAllowed && s1 >= 1) stage1Count += 1;
      if (floorAllowed && s1 >= 1 && s2 >= 1) stage2Count += 1;
      if (fullAutoInfra && s1 >= 1 && s2 >= 1 && s3 >= 1) stage3Count += 1;

      if (!isShopUnlocked(shop, runSpent)) continue;
      if (floorAllowed && s1 >= 1) {
        highestBandShop = shop;
      }
      if (floorAllowed && s1 >= 1 && s2 >= 1) {
        highestMachineShop = shop;
        totalMachineRate += getShopBuyMachineRate(shop, s2, permUpgrades, buffs, meta);
      }
      if (fullAutoInfra && s1 >= 1 && s2 >= 1 && s3 >= 1) {
        highestFullAutoShop = shop;
        totalFullAutoThroughput += getShopFullAutoRate(shop, s3, permUpgrades, buffs, meta);
      }
    }
  }

  const targetShop = highestFullAutoShop ?? highestMachineShop ?? highestBandShop ?? SHOPS[0];
  const funnelUnloadRate = getFunnelUnloadRate(permUpgrades);
  const beltUnloadRate = beltsActive ? funnelUnloadRate : 0;
  const autoUnloadRate = elevatorActive ? funnelUnloadRate : 0;
  const fullAutoActive = fullAutoInfra && highestFullAutoShop !== null;
  const throughputPerSec = totalFullAutoThroughput;

  const stageLabel =
    quantumActive && stage3Count > 0
      ? `Quanten-Logistik (${stage3Count}/7 Vollauto)`
      : stage3Count > 0
        ? `Vollautomatik (${stage3Count}/7 Läden)`
        : stage2Count > 0
          ? `Kaufmaschinen (${stage2Count}/7 Läden)`
          : stage1Count > 0
            ? `Trichter-Bänder (${stage1Count}/7 Läden)`
            : beltsActive
              ? 'Trichter bereit (Läden freischalten!)'
              : getTotalBotCount(permUpgrades) > 0
                ? 'Helfer-Bots aktiv'
                : 'Handarbeit';

  return {
    level: autoLv,
    beltsActive,
    egSplittersActive: elevatorActive,
    elevatorActive,
    fullAutoInfra,
    fullAutoActive,
    quantumActive,
    stage1Count,
    stage2Count,
    stage3Count,
    highestBandShop,
    highestMachineShop,
    highestFullAutoShop,
    stageLabel,
    targetShop,
    speedMult,
    capacityMult,
    throughputPerSec,
    totalMachineRate,
    funnelUnloadRate,
    funnelBufferCap: getFunnelBufferCapacity(permUpgrades),
    beltUnloadRate,
    autoUnloadRate,
    tierRampSec,
  };
}

/**
 * Berechnet den Gesamtfortschritt für das Trophäen- & Sammel-Buch (Endings, Akten, Läden, Scheine & Meilensteine).
 */
export function computeCollectionProgress(meta) {
  const perm = meta?.permUpgrades ?? {};
  const foundRelics = Array.isArray(meta?.foundRelics) ? meta.foundRelics : [];
  const discoveredShops = Array.isArray(meta?.discoveredShopIds) ? meta.discoveredShopIds : ['kiosk'];
  const highestBillTier = Math.max(
    meta?.highestBillTier ?? 0,
    Math.min(BILL_TIERS.length - 1, getEffectiveBillTier(perm)),
  );
  const unlockedSynergies = SYNERGY_NODE_IDS.filter((id) => (perm[id] ?? 0) >= 1).length;

  const secretTakeoverDone = Boolean(meta?.secretEndingUnlocked);
  const slotDone = (meta?.totalSlotSpins ?? 0) >= 1;

  const endings = [
    {
      id: 'ending_50b',
      icon: '🏆',
      title: '50-Milliarden-Sieg',
      desc: 'Gib 50 Mrd. Huebenthaler in einem Run aus, bevor die Polizei eintrifft.',
      hint: 'Erreiche 50 Mrd. Huebenthaler Umsatz in einem einzigen Run.',
      secret: false,
      done: (meta?.victories ?? 0) >= 1,
    },
    {
      id: 'ending_takeover',
      icon: secretTakeoverDone ? '🏛️' : '❓',
      title: secretTakeoverDone ? 'Geheimes Ending: Mall-Übernahme' : '???',
      desc: secretTakeoverDone
        ? 'Alle 5 Mall-Akten zusammengeführt und die gesamte Mall übernommen.'
        : 'Unentdecktes Geheimnis.',
      hint: 'Unentdecktes Geheimnis.',
      secret: true,
      done: secretTakeoverDone,
    },
  ];

  const milestones = [
    {
      id: 'ms_flash_sale',
      icon: '🔥',
      title: 'Schnäppchenjäger',
      desc: 'Ersten VIP-Flash-Sale (4× Tempo) in einem Laden abkassiert.',
      hint: 'Hinweis: Nutze ein zeitlich begrenztes Laden-Angebot.',
      secret: false,
      done: (meta?.flashSalesClaimed ?? 0) >= 1,
    },
    {
      id: 'ms_thomas',
      icon: '🤖',
      title: 'Thomas ist am Start',
      desc: 'Ersten Helfer-Bot (Thomas) im Skilltree angeheuert.',
      hint: 'Hinweis: Heuere im Skilltree den ersten Helfer an.',
      secret: false,
      done: getTotalBotCount(perm) >= 1,
    },
    {
      id: 'ms_full_crew',
      icon: '👥',
      title: 'Volle 12er-Crew',
      desc: 'Alle 12 Mitläufer-Bots gleichzeitig im Team.',
      hint: 'Hinweis: Baue deine Mitläufer-Crew bis zum Maximum aus.',
      secret: false,
      done: getTotalBotCount(perm) >= DEFAULT_BOT_NAMES.length,
    },
    {
      id: 'ms_full_auto',
      icon: '🛸',
      title: 'Vollautomatik aktiv',
      desc: 'Rohrpost & fliegende Geld-Drohnen ab Van freigeschaltet.',
      hint: 'Hinweis: Automatisiere den Geldfluss bis zur höchsten Stufe.',
      secret: false,
      done: (perm.fullAutomation ?? 0) >= 1,
    },
    {
      id: 'ms_synergies',
      icon: '🔗',
      title: 'Synergie-Meister',
      desc: 'Alle 4 goldenen Ast-Synergien im Skilltree verknüpft.',
      hint: 'Hinweis: Verbinde alle vier Brücken zwischen den Skilltree-Ästen.',
      secret: false,
      done: unlockedSynergies >= SYNERGY_NODE_IDS.length,
    },
    {
      id: 'ms_slot',
      icon: slotDone ? '🎰' : '❓',
      title: slotDone ? 'Geheimkammer-Zocker' : '???',
      desc: slotDone
        ? 'Am versteckten Huebenthaler-Automaten gespielt.'
        : 'Unentdecktes Geheimnis.',
      hint: 'Unentdecktes Geheimnis.',
      secret: true,
      done: slotDone,
    },
    {
      id: 'ms_sub60',
      icon: '⚡',
      title: 'Sub-60-Speedrunner',
      desc: '50 Milliarden Huebenthaler unter 01:00.0 ausgegeben.',
      hint: 'Hinweis: Knacke das 50-Mrd.-Ziel in unter einer Minute.',
      secret: false,
      done: meta?.bestVictorySeconds !== null && meta?.bestVictorySeconds < SPEEDRUN_TARGET_SECONDS,
    },
    {
      id: 'ms_sub30',
      icon: '👑',
      title: 'Sub-30-Endgame-Legende',
      desc: '50 Milliarden Huebenthaler unter 00:30.0 ausgegeben.',
      hint: 'Hinweis: Knacke das 50-Mrd.-Ziel in Rekordzeit unter 30 Sekunden.',
      secret: false,
      done: meta?.bestVictorySeconds !== null && meta?.bestVictorySeconds < SPEEDRUN_LEGEND_SECONDS,
    },
  ];

  // Start-Ausstattung (kostenloser Kiosk & 5er-Schein) zählt nicht als Fortschritt -> neuer Spielstand startet bei 0 %
  const unlockableShops = SHOPS.filter((s) => s.unlockThreshold > 0);
  const shopsDone = unlockableShops.filter((s) => discoveredShops.includes(s.id)).length;
  const unlockableBillsTotal = Math.max(0, BILL_TIERS.length - 1);
  const billsDone = Math.max(0, Math.min(unlockableBillsTotal, highestBillTier));
  const relicsDone = MALL_RELIC_IDS.filter((id) => foundRelics.includes(id)).length;
  const endingsDone = endings.filter((e) => e.done).length;
  const milestonesDone = milestones.filter((m) => m.done).length;

  const totalItems =
    endings.length + MALL_RELICS.length + unlockableShops.length + unlockableBillsTotal + milestones.length;
  const completedItems = endingsDone + relicsDone + shopsDone + billsDone + milestonesDone;
  const percent = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

  return {
    endings,
    milestones,
    foundRelics,
    discoveredShops,
    highestBillTier,
    unlockedSynergies,
    counts: {
      endingsDone,
      endingsTotal: endings.length,
      relicsDone,
      relicsTotal: MALL_RELICS.length,
      shopsDone,
      shopsTotal: unlockableShops.length,
      billsDone,
      billsTotal: unlockableBillsTotal,
      milestonesDone,
      milestonesTotal: milestones.length,
      completedItems,
      totalItems,
      percent,
    },
  };
}

/**
 * Berechnet, wie viele Level man für einen Skilltree-Knoten mit dem vorhandenen Guthaben maximal kaufen kann (MAX-Buy QoL).
 */
export function calculateMaxAffordableUpgrade(upgradeId, currentLevel, budget) {
  const def = PERM_UPGRADES[upgradeId];
  if (!def || !Number.isFinite(budget) || budget <= 0) return { count: 0, totalCost: 0 };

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
  const clamped = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const tenths = Math.floor((clamped - Math.floor(clamped)) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}
