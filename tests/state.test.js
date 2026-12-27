import { describe, expect, it } from 'vitest';
import { createAudioEngine } from '../src/audio.js';
import {
  GOAL_AMOUNT,
  LEGACY_KIOSK_STAGE1_BASE_COST,
  LOCKED_FIRST_BOT_NAME,
  MALL_PHANTOM_DELAY_BONUS,
  MALL_RELIC_IDS,
  PERM_UPGRADES,
  PERM_UPGRADE_IDS,
  POLICE_DELAY_PER_LEVEL,
  SHOPS,
  SHOP_AUTO_MAX_LEVEL,
  TRAFFIC_JAM_DELAY_PER_LEVEL,
  calculateLegacyV4Invested,
  calculateTotalInvested,
  getFunnelBufferCapacity,
  getFunnelFeederShare,
  getFunnelUnloadRate,
  getShopAutoStageCost,
  getShopBufferCapacity,
  getUpgradeCost,
} from '../src/economy.js';
import {
  SAVE_SLOT_COUNT,
  SETTINGS_STORAGE_KEY,
  STORAGE_KEY,
  computeSaveSignature,
  createGameState,
  getSlotStorageKey,
} from '../src/state.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

describe('game state v3.9: 38-Knoten-Skilltree, Synergien, Flash-Sales, Mall-Akten, 2. Ending & Tamper-Schutz', () => {
  it('picks up cash at fixed upgradable X/s rate, accumulates persistent Cashback & persists MAX buys across runs', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.startNewRun();

    // Feste Aufhebe-Rate 260 HT/s -> 1.0 s = 260 HT, weitere 1.0 s füllt auf 500 HT
    expect(gs.pickupCash(1.0)).toBeCloseTo(260, 5);
    expect(gs.pickupCash(1.0)).toBeCloseTo(240, 5);
    expect(gs.run.carriedCash).toBeCloseTo(500, 5);

    // Kiosk gibt 40 HT/s aus -> 12,5 s = 500 HT, 50 Cashback (10 %)
    const spendRes = gs.spendCashAtShop('kiosk', 12.5);
    expect(spendRes.spent).toBeCloseTo(500, 5);
    expect(gs.meta.cashback).toBeCloseTo(50, 5);

    // Mehr Cashback über Bot-Umsatz -> MAX-Kauf kauft Rucksack-Level!
    gs.spendBotCashAtShop('kiosk', 9_500); // +950 Cashback = 1.000 Cashback
    const maxBuy = gs.buyMaxPermUpgrade('capacity');
    expect(maxBuy.ok).toBe(true);
    expect(maxBuy.bought).toBe(4); // 50 + 110 + 242 + 532 = 934
    expect(gs.meta.permUpgrades.capacity).toBe(4);
    expect(gs.meta.cashback).toBeCloseTo(66, 5);

    // Neuer Run behält Cashback & gekaufte Skilltree-Knoten
    gs.finishRunToPrestige();
    gs.startNewRun();
    expect(gs.meta.permUpgrades.capacity).toBe(4);
    expect(gs.meta.cashback).toBeCloseTo(66, 5);
  });

  it('locks Bot #1 permanently to Thomas, sanitizes Bot #2+ against XSS and persists audio/mouse/theme settings', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);

    expect(gs.meta.botNames[0]).toBe(LOCKED_FIRST_BOT_NAME);
    expect(gs.setBotName(0, 'FalscherName')).toBe(false);
    expect(gs.meta.botNames[0]).toBe(LOCKED_FIRST_BOT_NAME);

    expect(gs.setBotName(1, '<b>Huebi</b>')).toBe(true);
    expect(gs.meta.botNames[1]).toBe('bHuebi/b');

    expect(gs.meta.theme).toBe('dark');
    gs.setVolume(0.45);
    gs.setMouseSensitivity(1.65);
    gs.setTheme('light');

    const reloaded = createGameState(storage);
    expect(reloaded.tamperDetected).toBe(false);
    expect(reloaded.meta.botNames[0]).toBe('Thomas');
    expect(reloaded.meta.botNames[1]).toBe('bHuebi/b');
    expect(reloaded.meta.volume).toBeCloseTo(0.45, 5);
    expect(reloaded.meta.mouseSensitivity).toBeCloseTo(1.65, 5);
    expect(reloaded.meta.theme).toBe('light');
  });

  it('rejects unsigned legacy saves, migrates signed v4 saves via best-effort mapping + exact residual refund, and detects tampering', () => {
    const storage = createMemoryStorage();
    // Unsigniertes JSON ohne format darf den Tamper-Schutz NICHT umgehen!
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 2,
        hype: 999_999,
        runNumber: 4,
      }),
    );

    const rejectedLegacy = createGameState(storage);
    expect(rejectedLegacy.tamperDetected).toBe(true);
    expect(rejectedLegacy.meta.kronkorken).toBe(0);
    expect(rejectedLegacy.meta.runNumber).toBe(1);

    // Simuliere signierten v3.7.4-Spielstand (version: 4, altes 14-Knoten-Schema)
    const legacyV4 = {
      version: 4,
      kronkorken: 120,
      cashback: 80_000,
      runNumber: 9,
      bestRunSpent: 15_000_000,
      totalLifetimeSpent: 45_000_000,
      victories: 0,
      bestVictorySeconds: null,
      muted: false,
      volume: 0.75,
      mouseSensitivity: 1.0,
      highQuality: true,
      fpsLimit: 60,
      theme: 'dark',
      introSeen: true,
      botNames: ['CustomFirstShouldResetToThomas', 'Huebi'],
      permUpgrades: {
        autoInteract: 1,
        mobileBanking: 1,
        speed: 6,
        policeDelay: 3,
        billSize: 4,
        goldCaseDrops: 1,
        checkout: 5,
        capacity: 7,
        pickup: 5,
        turboSkill: 1,
        automation: 3,
        logisticsSpeed: 3,
        logisticsCapacity: 3,
        bots: 5,
      },
    };
    const oldInvested = calculateLegacyV4Invested(legacyV4.permUpgrades);
    const totalOldCB = legacyV4.cashback + oldInvested.cashback;
    const totalOldKK = legacyV4.kronkorken + oldInvested.kronkorken;

    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        format: 'mall50b_v3',
        data: legacyV4,
        sig: computeSaveSignature(legacyV4),
      }),
    );

    const migrated = createGameState(storage);
    expect(migrated.tamperDetected).toBe(false);
    expect(migrated.meta.version).toBe(10);
    expect(migrated.migrationSummary?.migrated).toBe(true);
    expect(migrated.meta.botNames[0]).toBe('Thomas');
    expect(migrated.meta.botNames[1]).toBe('Huebi');

    // Wichtige Meilensteine wurden best-effort direkt übernommen
    expect(migrated.meta.permUpgrades.speed).toBeGreaterThanOrEqual(4);
    expect(migrated.meta.permUpgrades.autoInteract).toBe(1);
    expect(migrated.meta.permUpgrades.mobileBanking).toBe(1);
    expect(migrated.meta.permUpgrades.goldCaseDrops).toBe(1);
    expect(migrated.meta.permUpgrades.turboSkill).toBe(1);
    expect(migrated.meta.permUpgrades.conveyorEG).toBe(1);
    expect(migrated.meta.permUpgrades.moneyElevator).toBe(1);
    expect(migrated.meta.permUpgrades.fullAutomation).toBe(1);
    expect(migrated.meta.permUpgrades.bots).toBe(4);
    expect(migrated.meta.permUpgrades.crewExpansion).toBeGreaterThanOrEqual(1);

    // Exakte Währungserhaltung: neu investiert + Restguthaben === alt investiert + altes Guthaben!
    const newInvested = calculateTotalInvested(migrated.meta.permUpgrades);
    expect(newInvested.cashback + migrated.meta.cashback).toBeCloseTo(totalOldCB, 3);
    expect(newInvested.kronkorken + migrated.meta.kronkorken).toBe(totalOldKK);

    // Simuliere manuelle Manipulation im localStorage -> Tamper-Reset!
    const savedEnvelope = JSON.parse(storage.getItem(STORAGE_KEY));
    savedEnvelope.data.kronkorken = 999_999;
    storage.setItem(STORAGE_KEY, JSON.stringify(savedEnvelope));

    const tampered = createGameState(storage);
    expect(tampered.tamperDetected).toBe(true);
    expect(tampered.meta.kronkorken).toBe(0);
    expect(tampered.meta.runNumber).toBe(1);
  });

  it('enforces deep skilltree prerequisites & 100% dual-currency respec (Cashback + Kronkorken)', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.startNewRun();
    gs.spendBotCashAtShop('kiosk', 10_000_000); // 1.000.000 CB, 100 KK bei Prestige, inkl. 4 EG-Läden + Supercar (OG)
    gs.finishRunToPrestige();
    expect(gs.meta.kronkorken).toBe(100);
    expect(gs.meta.cashback).toBe(1_000_000);

    expect(gs.buyPermUpgrade('autoInteract').reason).toBe('prerequisite_locked');
    expect(gs.buyPermUpgrade('mobileBanking').reason).toBe('prerequisite_locked');
    expect(gs.buyPermUpgrade('escalatorRepair').reason).toBe('prerequisite_locked');
    expect(gs.buyPermUpgrade('goldCaseDrops').reason).toBe('prerequisite_locked');
    expect(gs.buyPermUpgrade('turboSkill').reason).toBe('prerequisite_locked');
    expect(gs.buyPermUpgrade('moneyElevator').reason).toBe('prerequisite_locked');
    expect(gs.buyPermUpgrade('fullAutomation').reason).toBe('prerequisite_locked');

    // Ketten-Freischaltungen über alle 4 Äste (inkl. Rolltreppen-Reparatur vor 1.-OG-Aufzug)
    expect(gs.buyPermUpgrade('speed').ok).toBe(true); // 70 CB
    expect(gs.buyPermUpgrade('autoInteract').ok).toBe(true); // 2 KK
    expect(gs.buyPermUpgrade('mobileBanking').ok).toBe(true); // 3 KK
    expect(gs.buyPermUpgrade('escalatorRepair').ok).toBe(true); // 35 KK
    expect(gs.buyPermUpgrade('checkout').ok).toBe(true); // 150 CB
    expect(gs.buyPermUpgrade('billSize').ok).toBe(true); // 3 KK
    expect(gs.buyPermUpgrade('goldCaseDrops').ok).toBe(true); // 4 KK
    expect(gs.buyPermUpgrade('capacity').ok).toBe(true); // 50 CB
    expect(gs.buyPermUpgrade('pickup').ok).toBe(true); // 120 CB
    expect(gs.buyPermUpgrade('turboSkill').ok).toBe(true); // 5 KK
    expect(gs.buyPermUpgrade('conveyorEG').ok).toBe(true); // 650 CB
    expect(gs.buyPermUpgrade('moneyElevator').ok).toBe(true); // 4.500 CB
    expect(gs.buyPermUpgrade('fullAutomation').ok).toBe(true); // 24.000 CB
    expect(gs.buyPermUpgrade('logisticsSpeed').ok).toBe(true); // 7 KK

    const invested = calculateTotalInvested(gs.meta.permUpgrades);
    expect(invested).toEqual({ kronkorken: 59, cashback: 29_540 });
    expect(gs.meta.cashback).toBe(1_000_000 - 29_540);
    expect(gs.meta.kronkorken).toBe(100 - 59);

    const respec = gs.respecPermUpgrades();
    expect(respec).toEqual({
      ok: true,
      refunded: 59,
      refundedKronkorken: 59,
      refundedCashback: 29_540,
    });
    expect(gs.meta.kronkorken).toBe(100);
    expect(gs.meta.cashback).toBe(1_000_000);
  });

  it('runs secret Slotmachine with persistent Cashback only, enforces 10-spin run cap & capped Kronkorken', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.startNewRun();

    expect(gs.spinSecretSlotmachine(0.25, 0.99).ok).toBe(false);

    gs.spendBotCashAtShop('kiosk', 10_000); // 1.000 Cashback (10 %)
    expect(gs.meta.cashback).toBeCloseTo(1_000, 5);

    const loss = gs.spinSecretSlotmachine(0.25, 0.1);
    expect(loss.ok).toBe(true);
    expect(loss.bet).toBe(250);
    expect(loss.cashbackWon).toBe(0);
    expect(gs.meta.cashback).toBeCloseTo(750, 5);

    const win = gs.spinSecretSlotmachine(0.5, 0.99);
    expect(win.ok).toBe(true);
    expect(win.bet).toBe(375);
    expect(win.cashbackWon).toBe(2_250);
    expect(win.kronkorkenWon).toBeGreaterThan(0);
    expect(gs.meta.kronkorken).toBe(win.kronkorkenWon);

    for (let i = 0; i < 8; i++) {
      expect(gs.spinSecretSlotmachine(0.5, 0.99).ok).toBe(true);
    }
    const blocked = gs.spinSecretSlotmachine(0.5, 0.99);
    expect(blocked.ok).toBe(false);
    expect(blocked.reason).toBe('spin_limit_reached');
    expect(gs.run.slotKronkorkenEarned).toBeLessThanOrEqual(8);
  });

  it('enforces per-shop 3-stage automation (Stage 1 Buffer without buy -> Stage 2 BuyMachine -> Stage 3 FullAuto)', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.startNewRun();

    // Genug Cashback besorgen (Infra + Laden-Stufen)
    gs.spendBotCashAtShop('kiosk', 10_000_000);
    // Vor conveyorEG transferiert der Trichter noch nichts
    gs.pickupCash(2.0);
    expect(gs.run.carriedCash).toBeGreaterThan(0);
    const beforeInfra = gs.autoUnloadAtBelt(0.5);
    expect(beforeInfra.transferred).toBe(0);
    expect(beforeInfra.spent).toBe(0);
    expect(beforeInfra.noShopUnlocked).toBe(true);

    expect(gs.buyPermUpgrade('conveyorEG').ok).toBe(true);
    expect(gs.spendAutomationCash(1.0).spent).toBe(0);
    // Kiosk-Band (Stufe 1) ist beim Kauf von conveyorEG Lv. 1 direkt inklusive!
    expect(gs.meta.shopAutomation.kiosk.stage1Level).toBe(1);
    expect(gs.buyShopAutoStage('kiosk', 1)).toMatchObject({ ok: false, reason: 'max_level' });

    // Stufe 2 ist an Läden ohne Band weiterhin gesperrt
    expect(gs.buyShopAutoStage('sneaker', 2)).toMatchObject({ ok: false, reason: 'missing_prev_stage' });

    // Puffer-Ausbau am Kiosk direkt verfügbar -> Band füllt 3D-Puffer, KAUFT aber NICHT!
    expect(gs.buyShopAutoStage('kiosk', 4).ok).toBe(true);
    expect(gs.meta.shopAutomation.kiosk.bufferLevel).toBe(1);
    const runSpentBefore = gs.run.runSpent;
    const transferRes = gs.autoUnloadAtBelt(1.0);
    expect(transferRes.transferred).toBeCloseTo(getFunnelUnloadRate(gs.meta.permUpgrades), 4);
    expect(transferRes.spent).toBe(0);
    expect(gs.run.runSpent).toBe(runSpentBefore);
    expect(gs.run.shopBuffers.kiosk).toBeCloseTo(transferRes.transferred, 4);
    expect(gs.spendAutomationCash(1.0).spent).toBe(0);

    // Trichter-Abgabegeschwindigkeit verdreifacht sich mit conveyorEG Lv. 1 -> Lv. 2 (unabhängig vom Laden)
    expect(gs.buyPermUpgrade('conveyorEG').ok).toBe(true);
    gs.pickupCash(5.0);
    const lv2Res = gs.autoUnloadAtBelt(0.25);
    expect(lv2Res.transferred).toBeCloseTo(getFunnelUnloadRate(gs.meta.permUpgrades) * 0.25, 4);
    expect(lv2Res.transferred / 0.25).toBeCloseTo(transferRes.transferred * 3, 4);

    // Gleichmäßige Verteilung auf mehrere angebundene Läden inkl. Überschuss-Weiterleitung (Water-Filling)
    expect(gs.buyShopAutoStage('sneaker', 1).ok).toBe(true);
    gs.run.shopBuffers.kiosk = 0;
    gs.run.shopBuffers.sneaker = 0;
    gs.run.carriedCash = 500;
    const splitRes = gs.autoUnloadAtBelt(0.25);
    expect(splitRes.transferred).toBeCloseTo(getFunnelUnloadRate(gs.meta.permUpgrades) * 0.25, 4);
    expect(gs.run.shopBuffers.kiosk).toBeCloseTo(splitRes.transferred / 2, 4);
    expect(gs.run.shopBuffers.sneaker).toBeCloseTo(splitRes.transferred / 2, 4);

    // Ist der Kiosk-Puffer fast voll, fließt der Überschuss im selben Tick in Sneaker weiter
    const kioskCap = 40 * 36 * 1.85; // baseSpendRate * 36 * bufferLevel(1)
    gs.run.shopBuffers.kiosk = kioskCap - 20;
    gs.run.shopBuffers.sneaker = 0;
    gs.run.carriedCash = 500;
    const overflowRes = gs.autoUnloadAtBelt(0.25);
    expect(overflowRes.transferred).toBeCloseTo(getFunnelUnloadRate(gs.meta.permUpgrades) * 0.25, 4);
    expect(gs.run.shopBuffers.kiosk).toBeCloseTo(kioskCap, 4);
    expect(gs.run.shopBuffers.sneaker).toBeCloseTo(overflowRes.transferred - 20, 4);

    // Spieler kann den Puffer am Kiosk auch mit leerer Hand abkassieren!
    gs.run.carriedCash = 0;
    const manualDrain = gs.spendCashAtShop('kiosk', 0.25);
    expect(manualDrain.spentFromBuffer).toBeGreaterThan(0);
    expect(manualDrain.spent).toBeCloseTo(manualDrain.spentFromBuffer, 5);

    // Laden-Kassierer (spendBotBufferAtShop) verkauft direkt aus dem Puffer (inkl. Flash-Sale-Bonus)
    const bufBeforeCashier = gs.run.shopBuffers.sneaker;
    const botSpentBefore = gs.run.botSpent;
    const cashierRes = gs.spendBotBufferAtShop('sneaker', 50);
    expect(cashierRes.spent).toBeCloseTo(50, 4);
    expect(gs.run.shopBuffers.sneaker).toBeCloseTo(bufBeforeCashier - 50, 4);
    expect(gs.run.botSpent).toBeCloseTo(botSpentBefore + 50, 4);
    gs.run.shopBuffers.sneaker = 0;
    expect(gs.spendBotBufferAtShop('sneaker', 50).spent).toBe(0);

    // STUFE 2 (Kaufmaschine am Band-Ende) kauft den restlichen Puffer automatisch aus!
    expect(gs.buyShopAutoStage('kiosk', 2).ok).toBe(true);
    const autoMachine = gs.spendAutomationCash(2.0);
    expect(autoMachine.machineSpent).toBeGreaterThan(0);
    expect(autoMachine.fullAutoSpent).toBe(0);

    // OG-Aufzug (nach Rolltreppen-Reparatur) + Stufe 1 für OG-Laden Supercar (dieselbe Trichter-Rate trotz teurerem Laden!)
    gs.meta.permUpgrades.escalatorRepair = 1;
    expect(gs.buyPermUpgrade('moneyElevator').ok).toBe(true);
    expect(gs.buyShopAutoStage('supercar', 1).ok).toBe(true);
    gs.run.shopBuffers.kiosk = 0;
    gs.run.shopBuffers.sneaker = 0;
    gs.run.shopBuffers.supercar = 0;
    gs.pickupCash(5.0);
    const ogTransfer = gs.autoUnloadAtElevator(0.25);
    expect(ogTransfer.transferred).toBeCloseTo(lv2Res.transferred, 4);
    expect(ogTransfer.spent).toBe(0);
    expect(gs.run.shopBuffers.kiosk).toBeCloseTo(ogTransfer.transferred / 3, 4);
    expect(gs.run.shopBuffers.sneaker).toBeCloseTo(ogTransfer.transferred / 3, 4);
    expect(gs.run.shopBuffers.supercar).toBeCloseTo(ogTransfer.transferred / 3, 4);

    // STUFE 3 (Vollautomatik ab Van) erfordert fullAutomation & liefert/kauft selbst bei leerem Puffer!
    expect(gs.buyShopAutoStage('kiosk', 3)).toMatchObject({ ok: false, reason: 'missing_infra' });
    expect(gs.buyPermUpgrade('fullAutomation').ok).toBe(true);
    expect(gs.buyShopAutoStage('kiosk', 3).ok).toBe(true);
    gs.run.shopBuffers.kiosk = 0;
    const autoFull = gs.spendAutomationCash(1.0);
    expect(autoFull.fullAutoSpent).toBeGreaterThan(0);
    expect(autoFull.spent).toBeGreaterThan(0);

    // Trichter-Zubringer (feedFunnelFromVan) verteilt gleichmäßig auf alle Läden ohne Stufe 3
    gs.meta.permUpgrades.logisticsSpeed = 1;
    gs.meta.permUpgrades.funnelFeeder = 1;
    gs.run.shopBuffers.kiosk = 0;
    gs.run.shopBuffers.sneaker = 0;
    gs.run.shopBuffers.supercar = 0;
    const feederRes = gs.spendAutomationCash(1.0);
    const expectedFeederTotal =
      getFunnelUnloadRate(gs.meta.permUpgrades) * getFunnelFeederShare(gs.meta.permUpgrades, 0);
    expect(feederRes.funnelFed).toBeCloseTo(expectedFeederTotal, 4);
    expect(gs.run.shopBuffers.kiosk).toBe(0); // Kiosk hat aktive Stufe 3 -> übersprungen
    expect(gs.run.shopBuffers.sneaker).toBeCloseTo(expectedFeederTotal / 2, 4);
    expect(gs.run.shopBuffers.supercar).toBeCloseTo(expectedFeederTotal / 2, 4);
  });

  it('stores overflow in funnelBuffer when shop buffers are full and drains it automatically', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.startNewRun();
    gs.spendBotCashAtShop('kiosk', 10_000_000);
    expect(gs.buyPermUpgrade('conveyorEG').ok).toBe(true);

    const kioskShop = SHOPS.find((s) => s.id === 'kiosk');
    const kioskCap = getShopBufferCapacity(kioskShop, 1, gs.meta.permUpgrades, 0);
    const funnelCap = getFunnelBufferCapacity(gs.meta.permUpgrades);
    const rate = getFunnelUnloadRate(gs.meta.permUpgrades);
    expect(funnelCap).toBeGreaterThan(0);

    // Kiosk-Puffer randvoll -> Einwurf am Trichter landet vollständig im Trichter-Puffer
    gs.run.shopBuffers.kiosk = kioskCap;
    gs.run.carriedCash = rate * 2;
    const storeRes = gs.autoUnloadAtBelt(1.0);
    expect(storeRes.transferredToShops).toBe(0);
    expect(storeRes.storedInFunnel).toBeCloseTo(rate, 4);
    expect(storeRes.transferred).toBeCloseTo(rate, 4);
    expect(storeRes.shopsFull).toBe(true);
    expect(storeRes.funnelFull).toBe(false);
    expect(storeRes.bufferFull).toBe(false);
    expect(gs.run.funnelBuffer).toBeCloseTo(rate, 4);
    expect(gs.run.carriedCash).toBeCloseTo(rate, 4);

    // Ist der Trichter-Puffer ebenfalls voll, wird gedeckelt und funnelFull/bufferFull gesetzt
    gs.run.funnelBuffer = funnelCap - 10;
    gs.run.carriedCash = 500;
    const fullRes = gs.autoUnloadAtBelt(1.0);
    expect(fullRes.storedInFunnel).toBeCloseTo(10, 4);
    expect(fullRes.funnelBufferAfter).toBeCloseTo(funnelCap, 4);
    expect(fullRes.funnelFull).toBe(true);
    expect(fullRes.bufferFull).toBe(true);
    expect(gs.run.carriedCash).toBeCloseTo(490, 4);

    // Sobald Platz im Laden-Puffer frei wird, leert spendAutomationCash den Trichter-Puffer automatisch
    gs.run.shopBuffers.kiosk = 0;
    const drainRes = gs.spendAutomationCash(1.0);
    expect(drainRes.funnelDrained).toBeCloseTo(rate, 4);
    expect(gs.run.shopBuffers.kiosk).toBeCloseTo(rate, 4);
    expect(gs.run.funnelBuffer).toBeCloseTo(funnelCap - rate, 4);

    // Ein neuer Run setzt den Trichter-Puffer sauber auf 0 zurück
    gs.startNewRun();
    expect(gs.run.funnelBuffer).toBe(0);
  });

  it('migrates signed v9 saves with stage1Level > 1 to stage1Level 1 and refunds excess cashback', () => {
    const storage = createMemoryStorage();
    const basePerms = Object.fromEntries(PERM_UPGRADE_IDS.map((id) => [id, 0]));
    basePerms.conveyorEG = 1;
    const v9ShopAuto = Object.fromEntries(
      SHOPS.map((s) => [s.id, { stage1Level: 0, bufferLevel: 0, stage2Level: 0, stage3Level: 0 }]),
    );
    v9ShopAuto.kiosk.stage1Level = 4;
    const expectedRefund =
      getUpgradeCost(LEGACY_KIOSK_STAGE1_BASE_COST, 2.25, 1) +
      getUpgradeCost(LEGACY_KIOSK_STAGE1_BASE_COST, 2.25, 2) +
      getUpgradeCost(LEGACY_KIOSK_STAGE1_BASE_COST, 2.25, 3);
    const v9Meta = {
      version: 9,
      kronkorken: 10,
      cashback: 1_000,
      runNumber: 3,
      bestRunSpent: 50_000,
      totalLifetimeSpent: 100_000,
      victories: 0,
      bestVictorySeconds: null,
      muted: false,
      volume: 0.75,
      mouseSensitivity: 1.0,
      highQuality: true,
      fpsLimit: 60,
      theme: 'dark',
      inputMode: 'auto',
      introSeen: true,
      botNames: ['Thomas', 'Alina'],
      botRoles: ['allrounder', 'allrounder'],
      permUpgrades: basePerms,
      shopAutomation: v9ShopAuto,
      foundRelics: [],
      discoveredShopIds: ['kiosk'],
      highestBillTier: 0,
      flashSalesClaimed: 0,
      totalSlotSpins: 0,
      secretEndingUnlocked: false,
      seenEvents: [],
    };
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        format: 'mall50b_v3',
        data: v9Meta,
        sig: computeSaveSignature(v9Meta),
      }),
    );

    const gs = createGameState(storage);
    expect(gs.tamperDetected).toBe(false);
    expect(gs.meta.version).toBe(10);
    expect(gs.meta.shopAutomation.kiosk.stage1Level).toBe(1);
    expect(gs.meta.cashback).toBeCloseTo(1_000 + expectedRefund, 5);
  });

  it('prevents 0.01s instant-wins even at 100% maxed 38-node skilltree & Lv.5 per-shop automation (realistic endgame Sub-30s requires active play & buffs)', () => {
    const storage = createMemoryStorage();
    const maxedPerms = Object.fromEntries(
      PERM_UPGRADE_IDS.map((id) => [id, PERM_UPGRADES[id].maxLevel]),
    );
    const maxedShopAuto = Object.fromEntries(
      SHOPS.map((s) => [
        s.id,
        {
          stage1Level: 1,
          stage2Level: SHOP_AUTO_MAX_LEVEL,
          stage3Level: SHOP_AUTO_MAX_LEVEL,
        },
      ]),
    );
    const maxedMeta = {
      version: 10,
      kronkorken: 0,
      cashback: 0,
      runNumber: 80,
      bestRunSpent: GOAL_AMOUNT,
      totalLifetimeSpent: GOAL_AMOUNT * 80,
      victories: 60,
      bestVictorySeconds: 35,
      muted: false,
      volume: 0.75,
      mouseSensitivity: 1.0,
      highQuality: true,
      fpsLimit: 60,
      theme: 'dark',
      introSeen: true,
      botNames: ['Thomas', 'Alina'],
      foundRelics: [],
      discoveredShopIds: ['kiosk'],
      highestBillTier: 10,
      flashSalesClaimed: 0,
      totalSlotSpins: 0,
      secretEndingUnlocked: false,
      permUpgrades: maxedPerms,
      shopAutomation: maxedShopAuto,
    };
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        format: 'mall50b_v3',
        data: maxedMeta,
        sig: computeSaveSignature(maxedMeta),
      }),
    );

    // 1) Reiner AFK-Vollautomatik-Durchlauf bei 100 % Max-Skilltree: NIEMALS 0,01s, sogar > 30 s!
    const gsIdle = createGameState(storage);
    gsIdle.startNewRun();
    let idleWon = false;
    while (gsIdle.run.elapsed < 180 && !idleWon) {
      gsIdle.tickTimer(0.05);
      const res = gsIdle.spendAutomationCash(0.05);
      if (res.triggeredVictory) idleWon = true;
    }
    expect(idleWon).toBe(true);
    expect(gsIdle.run.elapsed).toBeGreaterThan(30);
    expect(gsIdle.run.elapsed).toBeLessThan(90);

    // 2) 100 % Max-Skilltree + perfektes aktives Buff-Timing (Goldkoffer + Overclock-Turbo): echtes Sub-30s-Endgame, aber > 12 s!
    const gsActive = createGameState(storage);
    gsActive.startNewRun();
    let activeWon = false;
    while (gsActive.run.elapsed < 120 && !activeWon) {
      if (gsActive.run.elapsed >= 8 && gsActive.run.turboCooldown === 0) {
        gsActive.activateTurboSkill();
      }
      if (gsActive.run.elapsed >= 12 && gsActive.run.goldCasePickups === 0) {
        gsActive.triggerGoldCaseDrop();
      }
      gsActive.tickTimer(0.05);
      const autoRes = gsActive.spendAutomationCash(0.05);
      if (autoRes.triggeredVictory) {
        activeWon = true;
        break;
      }
      gsActive.pickupCash(0.05);
      const topShopId = gsActive.run.unlockedShopIds[gsActive.run.unlockedShopIds.length - 1];
      const shopRes = gsActive.spendCashAtShop(topShopId, 0.05);
      if (shopRes.triggeredVictory) activeWon = true;
    }
    expect(activeWon).toBe(true);
    expect(gsActive.run.elapsed).toBeGreaterThan(12);
    expect(gsActive.run.elapsed).toBeLessThan(30);
  });

  it('triggers victory directly at 50 Mrd. Huebenthaler and records PB', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.startNewRun();
    gs.tickTimer(42.5);

    const win = gs.spendBotCashAtShop('kiosk', GOAL_AMOUNT);
    expect(win.triggeredVictory).toBe(true);
    expect(gs.phase).toBe('victory');
    expect(gs.run.victoryIsNewPB).toBe(true);
    expect(gs.meta.bestVictorySeconds).toBeCloseTo(42.5, 4);
  });

  it('persists fpsLimit (default 60) and migrates signed v3 saves without fpsLimit cleanly', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    expect(gs.meta.fpsLimit).toBe(60);

    expect(gs.setFpsLimit(30)).toBe(30);
    expect(gs.setFpsLimit(144)).toBe(30);
    const reloaded = createGameState(storage);
    expect(reloaded.tamperDetected).toBe(false);
    expect(reloaded.meta.fpsLimit).toBe(30);

    const legacyStorage = createMemoryStorage();
    const legacyMeta = { ...reloaded.meta, version: 3, kronkorken: 123 };
    delete legacyMeta.fpsLimit;
    legacyStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        format: 'mall50b_v3',
        data: legacyMeta,
        sig: computeSaveSignature(legacyMeta),
      }),
    );

    const migrated = createGameState(legacyStorage);
    expect(migrated.tamperDetected).toBe(false);
    expect(migrated.meta.kronkorken).toBe(123);
    expect(migrated.meta.fpsLimit).toBe(60);
  });

  it('keeps endless mode truly endless after victory and preserves skilltreeContext', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.startNewRun();
    gs.tickTimer(40);
    gs.spendBotCashAtShop('kiosk', GOAL_AMOUNT);
    expect(gs.phase).toBe('victory');

    gs.continueEndlessAfterVictory();
    expect(gs.phase).toBe('playing');
    expect(gs.run.endlessContinued).toBe(true);

    const beforeRemaining = gs.run.timeRemaining;
    const tickRes = gs.tickTimer(600);
    expect(tickRes.expired).toBe(false);
    expect(gs.phase).toBe('playing');
    expect(gs.run.timeRemaining).toBe(beforeRemaining);
    expect(gs.run.elapsed).toBeCloseTo(640, 4);

    gs.finishRunToPrestige('victory');
    expect(gs.phase).toBe('prestige');
    expect(gs.skilltreeContext).toBe('victory');
    gs.setSkilltreeContext('title');
    expect(gs.skilltreeContext).toBe('title');
  });

  it('blocks Kronkorken upgrades & respec during active runs, allows Cashback mid-run, and refunds shopAutomation on outside-run respec', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.startNewRun();
    gs.spendBotCashAtShop('kiosk', 120_000_000); // 12 Mio. CB + 346 KK bei Prestige (genug für volle MAX-Kette)
    gs.finishRunToPrestige('police');
    gs.startNewRun();
    gs.setPhase('upgrades');

    // Cashback-Knoten & Laden-Logistik funktionieren IM Run (sichtbar ab maxLevel - 1, kaufbar erst bei MAX)
    expect(gs.buyPermUpgrade('speed').ok).toBe(true);
    expect(gs.buyPermUpgrade('sprintShoes').reason).toBe('prerequisite_locked');
    expect(gs.buyPermUpgrade('speed').ok).toBe(true);
    expect(gs.buyPermUpgrade('speed').ok).toBe(true); // Lv. 3 / 4 -> sichtbar, aber noch nicht kaufbar
    expect(gs.buyPermUpgrade('sprintShoes').reason).toBe('prerequisite_locked');
    expect(gs.buyPermUpgrade('speed').ok).toBe(true); // Lv. 4 / 4 (MAX)
    expect(gs.buyPermUpgrade('sprintShoes').ok).toBe(true);
    expect(gs.buyPermUpgrade('conveyorEG').ok).toBe(true);
    expect(gs.meta.shopAutomation.kiosk.stage1Level).toBe(1);
    expect(gs.buyShopAutoStage('kiosk', 1)).toMatchObject({ ok: false, reason: 'max_level' });
    expect(gs.buyShopAutoStage('kiosk', 4).ok).toBe(true); // 260 CB (kostenpflichtig)

    // VIP-Cashback-Karte erhöht dynamische Cashback-Quote direkt im Run
    expect(gs.buyPermUpgrade('checkout').ok).toBe(true);
    expect(gs.buyPermUpgrade('checkout').ok).toBe(true);
    expect(gs.buyPermUpgrade('checkout').ok).toBe(true); // Lv. 3 / 4 -> noch gesperrt
    expect(gs.buyPermUpgrade('expressScanner').reason).toBe('prerequisite_locked');
    expect(gs.buyPermUpgrade('checkout').ok).toBe(true); // Lv. 4 / 4 (MAX)
    expect(gs.buyPermUpgrade('expressScanner').ok).toBe(true);
    expect(gs.buyPermUpgrade('cashbackCard').ok).toBe(true); // 10 % -> 12 %
    const cbBefore = gs.meta.cashback;
    gs.spendBotCashAtShop('kiosk', 1_000);
    expect(gs.meta.cashback - cbBefore).toBeCloseTo(120, 4);

    // Kronkorken-Upgrades & Respec sind IM Run streng gesperrt!
    expect(gs.buyPermUpgrade('policeDelay')).toMatchObject({
      ok: false,
      reason: 'kronkorken_only_outside_run',
    });
    expect(gs.buyMaxPermUpgrade('policeDelay')).toMatchObject({
      ok: false,
      reason: 'kronkorken_only_outside_run',
    });
    expect(gs.buyPermUpgrade('autoInteract')).toMatchObject({
      ok: false,
      reason: 'kronkorken_only_outside_run',
    });
    expect(gs.respecPermUpgrades()).toMatchObject({
      ok: false,
      reason: 'respec_only_outside_run',
    });

    // Nach Run-Ende (prestige) sind Kronkorken-Upgrades & Respec wieder frei!
    gs.finishRunToPrestige('police');
    const cbBeforeRespec = gs.meta.cashback;
    expect(gs.buyPermUpgrade('policeDelay').ok).toBe(true);
    expect(gs.buyPermUpgrade('policeDelay').ok).toBe(true);
    expect(gs.buyPermUpgrade('policeDelay').ok).toBe(true); // Lv. 3 / 4 -> noch gesperrt
    expect(gs.buyPermUpgrade('trafficJam').reason).toBe('prerequisite_locked');
    expect(gs.buyPermUpgrade('policeDelay').ok).toBe(true); // Lv. 4 / 4 (MAX)
    expect(gs.buyPermUpgrade('trafficJam').ok).toBe(true);
    expect(gs.buyPermUpgrade('trafficJam').ok).toBe(true); // Lv. 2 / 3 -> noch gesperrt
    expect(gs.buyPermUpgrade('mallPhantom').reason).toBe('prerequisite_locked');
    expect(gs.buyPermUpgrade('trafficJam').ok).toBe(true); // Lv. 3 / 3 (MAX)
    expect(gs.buyPermUpgrade('mallPhantom').ok).toBe(true);
    expect(gs.buyPermUpgrade('autoInteract').ok).toBe(true);
    expect(gs.buyPermUpgrade('autoInteract').reason).toBe('max_level');

    // Neuer Run übernimmt die verlängerte Polizei-Zeit sauber
    gs.startNewRun();
    expect(gs.run.timeRemaining).toBe(
      150 + 4 * POLICE_DELAY_PER_LEVEL + 3 * TRAFFIC_JAM_DELAY_PER_LEVEL + MALL_PHANTOM_DELAY_BONUS,
    );

    // Außerhalb eines Runs erstattet Respec Skilltree-KK, Skilltree-CB UND Laden-Logistik-CB!
    gs.finishRunToPrestige('police');
    const respec = gs.respecPermUpgrades();
    expect(respec.ok).toBe(true);
    expect(respec.refundedKronkorken).toBeGreaterThan(0);
    expect(respec.refundedCashback).toBeGreaterThan(0);
    expect(gs.meta.shopAutomation.kiosk.stage1Level).toBe(0);
    expect(gs.meta.cashback).toBeGreaterThan(cbBeforeRespec);
    // Respec erstattet kein Extra-Cashback für das inklusive Kiosk-Band (Stufe 1)
    const storage2 = createMemoryStorage();
    const gs2 = createGameState(storage2);
    gs2.startNewRun();
    gs2.spendBotCashAtShop('kiosk', 10_000); // 1.000 CB
    gs2.finishRunToPrestige('police');
    const cbStart = gs2.meta.cashback;
    expect(gs2.buyPermUpgrade('conveyorEG').ok).toBe(true); // 650 CB, inkl. Kiosk-Band
    expect(gs2.meta.shopAutomation.kiosk.stage1Level).toBe(1);
    const respec2 = gs2.respecPermUpgrades();
    expect(respec2.ok).toBe(true);
    expect(respec2.refundedCashback).toBe(650);
    expect(gs2.meta.cashback).toBeCloseTo(cbStart, 5);
    expect(gs2.meta.shopAutomation.kiosk.stage1Level).toBe(0);
  });

  it('handles Turbo Overclock, Gold Case Magnet & 0% volume persistence accurately', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.startNewRun();
    expect(gs.activateTurboSkill().reason).toBe('locked');

    gs.spendBotCashAtShop('kiosk', 10_000_000); // 100 KK + 1 Mio. CB
    gs.finishRunToPrestige('police');

    // Kronkorken-Perks werden außerhalb des Runs gekauft
    expect(gs.buyPermUpgrade('capacity').ok).toBe(true);
    expect(gs.buyPermUpgrade('pickup').ok).toBe(true);
    expect(gs.buyPermUpgrade('turboSkill').ok).toBe(true);
    expect(gs.buyPermUpgrade('turboOverclock').ok).toBe(true);
    expect(gs.buyPermUpgrade('checkout').ok).toBe(true);
    expect(gs.buyPermUpgrade('billSize').ok).toBe(true);
    expect(gs.buyPermUpgrade('goldCaseDrops').ok).toBe(true);
    expect(gs.buyPermUpgrade('goldCaseMagnet').ok).toBe(true);

    gs.startNewRun();

    const turbo = gs.activateTurboSkill();
    expect(turbo).toMatchObject({ ok: true, duration: 8, multiplier: 3.5, cooldown: 21 });
    expect(gs.triggerGoldCaseDrop()).toMatchObject({ duration: 14, multiplier: 5 });

    // Lautstärke 0 % darf beim Neustart nicht auf 75 % zurückspringen!
    expect(gs.setVolume(0)).toBe(0);
    const reloaded = createGameState(storage);
    expect(reloaded.meta.volume).toBe(0);
    const audio = createAudioEngine(reloaded.meta.muted, reloaded.meta.volume);
    expect(audio.getVolume()).toBe(0);
  });

  it('supports VIP-Flash-Sales, multi-parent Synergy effects (synMagnetCash, synTurboRush, synSpeziHype), 5 Mall-Relics & Secret 2nd Ending', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.startNewRun();
    gs.spendBotCashAtShop('kiosk', 15_000_000); // reichlich CB + KK
    gs.finishRunToPrestige('police');

    // Multi-Parent-Synergie synMagnetCash blockiert bis BEIDE Eltern (autoInteract + billSize) da sind (Kauf im Prestige-Menü)
    expect(gs.buyPermUpgrade('synMagnetCash').reason).toBe('prerequisite_locked');
    expect(gs.buyPermUpgrade('speed').ok).toBe(true);
    expect(gs.buyPermUpgrade('autoInteract').ok).toBe(true);
    expect(gs.buyPermUpgrade('synMagnetCash').reason).toBe('prerequisite_locked');
    expect(gs.buyPermUpgrade('checkout').ok).toBe(true);
    expect(gs.buyPermUpgrade('billSize').ok).toBe(true);
    expect(gs.buyPermUpgrade('synMagnetCash').ok).toBe(true);

    // Auch synTurboRush & synSpeziHype außerhalb des Runs freischalten
    expect(gs.buyPermUpgrade('checkout').ok).toBe(true);
    expect(gs.buyPermUpgrade('checkout').ok).toBe(true);
    expect(gs.buyPermUpgrade('checkout').ok).toBe(true); // Lv. 4 / 4 (MAX)
    expect(gs.buyPermUpgrade('expressScanner').ok).toBe(true);
    expect(gs.buyPermUpgrade('capacity').ok).toBe(true);
    expect(gs.buyPermUpgrade('capacity').ok).toBe(true);
    expect(gs.buyPermUpgrade('capacity').ok).toBe(true);
    expect(gs.buyPermUpgrade('capacity').ok).toBe(true);
    expect(gs.buyPermUpgrade('capacity').ok).toBe(true); // Lv. 5 / 5 (MAX)
    expect(gs.buyPermUpgrade('pickup').ok).toBe(true);
    expect(gs.buyPermUpgrade('turboSkill').ok).toBe(true);
    expect(gs.buyPermUpgrade('synTurboRush').ok).toBe(true);
    expect(gs.buyPermUpgrade('conveyorEG').ok).toBe(true);
    expect(gs.buyPermUpgrade('bots').ok).toBe(true);
    expect(gs.buyPermUpgrade('moneyTrolley').ok).toBe(true);
    expect(gs.buyPermUpgrade('synSpeziHype').ok).toBe(true);

    gs.startNewRun();

    // VIP-Flash-Sale bei Kiosk -> +60 % Cashback & +2 KK durch synMagnetCash!
    const kkBefore = gs.meta.kronkorken;
    const cbBefore = gs.meta.cashback;
    const sale = gs.triggerFlashSale('kiosk');
    expect(sale.ok).toBe(true);
    expect(sale.cashbackBonus).toBeCloseTo(0.6, 5);
    gs.pickupCash(3.0);
    const spend = gs.spendCashAtShop('kiosk', 0.5);
    expect(spend.spent).toBeGreaterThan(0);
    expect(spend.flashSaleClaimed).toBe(true);
    expect(spend.flashSaleBonusKK).toBe(2);
    expect(gs.meta.kronkorken).toBe(kkBefore + 2);
    expect(gs.meta.cashback - cbBefore).toBeCloseTo(spend.spent * 0.16, 4);
    expect(gs.meta.flashSalesClaimed).toBe(1);

    // synTurboRush verkürzt Turbo-Cooldown doppelt so schnell beim aktiven Ausgeben
    expect(gs.activateTurboSkill().ok).toBe(true);
    const cdBefore = gs.run.turboCooldown;
    gs.pickupCash(2.0);
    gs.spendCashAtShop('kiosk', 0.5);
    expect(gs.run.turboCooldown).toBeCloseTo(cdBefore - 0.5, 4);

    // synSpeziHype startet 8 s Buff
    expect(gs.triggerSpeziHype()).toMatchObject({ ok: true, duration: 8 });
    expect(gs.run.speziHypeTimer).toBe(8);

    // 5 Mall-Akten einsammeln (je +3 KK, Duplikate abgelehnt) -> schaltet Geheimes 2. Ending frei!
    expect(gs.canSignSecretDeal().ok).toBe(false);
    expect(gs.signSecretMallDeal().ok).toBe(false);
    const kkPreRelics = gs.meta.kronkorken;
    for (const relicId of MALL_RELIC_IDS) {
      expect(gs.collectRelic(relicId).ok).toBe(true);
    }
    expect(gs.collectRelic(MALL_RELIC_IDS[0]).ok).toBe(false);
    expect(gs.meta.foundRelics).toHaveLength(5);
    expect(gs.meta.kronkorken).toBe(kkPreRelics + 15);

    expect(gs.canSignSecretDeal().ok).toBe(true);
    const deal = gs.signSecretMallDeal();
    expect(deal.ok).toBe(true);
    expect(gs.phase).toBe('secretEnding');
    expect(gs.meta.secretEndingUnlocked).toBe(true);

    // Persistenz in v10 nach Reload prüfen (inkl. Upgrade-Kompatibilität)
    const reloaded = createGameState(storage);
    expect(reloaded.tamperDetected).toBe(false);
    expect(reloaded.meta.version).toBe(10);
    expect(reloaded.meta.foundRelics).toHaveLength(5);
    expect(reloaded.meta.secretEndingUnlocked).toBe(true);
    expect(reloaded.meta.flashSalesClaimed).toBe(1);
  });

  it('isolates 3 save slots, keeps global settings across switches & wipes, and performs a full slot wipe incl. relics, secret ending & seenEvents', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    expect(SAVE_SLOT_COUNT).toBe(3);
    expect(gs.activeSlot).toBe(0);

    // Globale Einstellungen setzen
    gs.setVolume(0.35);
    gs.setMouseSensitivity(1.75);
    gs.setTheme('light');
    gs.setFpsLimit(30);
    expect(gs.setGraphicsQuality('ultra')).toBe('ultra');
    expect(gs.meta.graphicsQuality).toBe('ultra');
    expect(gs.meta.highQuality).toBe(true);
    gs.toggleHighQuality(); // -> low
    expect(gs.meta.graphicsQuality).toBe('low');
    expect(gs.meta.highQuality).toBe(false);
    expect(gs.setGraphicsQuality('high')).toBe('high');
    expect(gs.meta.highQuality).toBe(true);
    gs.toggleHighQuality(); // -> low (for downstream slot assertions)

    // Slot 1 mit vollem Fortschritt befüllen
    gs.startNewRun();
    gs.spendBotCashAtShop('kiosk', 5_000_000);
    gs.finishRunToPrestige('police');
    gs.setBotName(1, 'Slot1Bot');
    gs.markIntroSeen();
    gs.markEventSeen('goldCase');
    gs.markEventSeen('flashSale');
    for (const relicId of MALL_RELIC_IDS) {
      gs.collectRelic(relicId);
    }
    gs.signSecretMallDeal();
    expect(gs.meta.secretEndingUnlocked).toBe(true);
    expect(gs.meta.foundRelics).toHaveLength(5);
    expect(gs.hasSeenEvent('goldCase')).toBe(true);

    // Wechsel auf Slot 2 -> sauber leer, globale Settings bleiben erhalten!
    gs.selectSlot(1);
    expect(gs.activeSlot).toBe(1);
    expect(gs.meta.runNumber).toBe(1);
    expect(gs.meta.kronkorken).toBe(0);
    expect(gs.meta.cashback).toBe(0);
    expect(gs.meta.foundRelics).toHaveLength(0);
    expect(gs.meta.secretEndingUnlocked).toBe(false);
    expect(gs.meta.seenEvents).toEqual([]);
    expect(gs.meta.botNames[1]).not.toBe('Slot1Bot');
    expect(gs.meta.volume).toBeCloseTo(0.35, 5);
    expect(gs.meta.mouseSensitivity).toBeCloseTo(1.75, 5);
    expect(gs.meta.theme).toBe('light');
    expect(gs.meta.fpsLimit).toBe(30);
    expect(gs.meta.highQuality).toBe(false);

    // Slot 2 eigenen Fortschritt geben
    gs.startNewRun();
    gs.spendBotCashAtShop('kiosk', 20_000);
    gs.finishRunToPrestige('police');
    expect(gs.meta.runNumber).toBe(2);

    // Slot-Übersicht prüfen
    const summaries = gs.getSlotSummaries();
    expect(summaries).toHaveLength(3);
    expect(summaries[0].isEmpty).toBe(false);
    expect(summaries[0].secretEndingUnlocked).toBe(true);
    expect(summaries[0].foundRelicsCount).toBe(5);
    expect(summaries[1].active).toBe(true);
    expect(summaries[1].isEmpty).toBe(false);
    expect(summaries[1].runNumber).toBe(2);
    expect(summaries[2].isEmpty).toBe(true);

    // Zurück zu Slot 1 -> kompletter Wipe setzt ALLES auf 0, ohne Slot 2 oder globale Settings anzutasten!
    gs.selectSlot(0);
    expect(gs.meta.secretEndingUnlocked).toBe(true);
    gs.wipeSlot(0);
    expect(storage.getItem(getSlotStorageKey(0))).toBeNull();
    expect(storage.getItem(SETTINGS_STORAGE_KEY)).not.toBeNull();
    expect(gs.meta.runNumber).toBe(1);
    expect(gs.meta.kronkorken).toBe(0);
    expect(gs.meta.cashback).toBe(0);
    expect(gs.meta.bestRunSpent).toBe(0);
    expect(gs.meta.foundRelics).toEqual([]);
    expect(gs.meta.discoveredShopIds).toEqual(['kiosk']);
    expect(gs.meta.secretEndingUnlocked).toBe(false);
    expect(gs.meta.introSeen).toBe(false);
    expect(gs.meta.seenEvents).toEqual([]);
    expect(gs.meta.botNames[0]).toBe(LOCKED_FIRST_BOT_NAME);
    expect(gs.meta.botNames[1]).not.toBe('Slot1Bot');
    // Globale Settings unverändert erhalten!
    expect(gs.meta.volume).toBeCloseTo(0.35, 5);
    expect(gs.meta.mouseSensitivity).toBeCloseTo(1.75, 5);
    expect(gs.meta.theme).toBe('light');
    expect(gs.meta.fpsLimit).toBe(30);
    expect(gs.meta.highQuality).toBe(false);

    // Slot 2 weiterhin unberührt!
    const afterWipe = createGameState(storage);
    afterWipe.selectSlot(1);
    expect(afterWipe.meta.runNumber).toBe(2);
    expect(afterWipe.meta.theme).toBe('light');
  });

  it('gates assignable bot roles behind crewControl, persists roles for all bots incl. Thomas per slot & keeps inputMode globally across slots & wipes', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);

    expect(gs.meta.inputMode).toBe('auto');
    expect(gs.setInputMode('touch')).toBe('touch');
    expect(gs.setInputMode('invalid')).toBe('touch');

    // Ohne Skilltree-Knoten „crewControl“ sind Rollenänderungen gesperrt (alle Bots laufen als Allrounder)
    expect(gs.setBotRole(0, 'flashHunter')).toBe(false);
    expect(gs.setAllBotRoles('egOnly')).toBe(false);

    // Genug Cashback + Kronkorken erspielen und conveyorEG -> bots -> crewControl freischalten
    gs.startNewRun();
    gs.spendBotCashAtShop('kiosk', 100_000); // 10.000 CB + 10 KK
    gs.finishRunToPrestige('police');
    expect(gs.buyPermUpgrade('conveyorEG').ok).toBe(true);
    expect(gs.buyPermUpgrade('bots').ok).toBe(true);
    expect(gs.buyPermUpgrade('crewControl').ok).toBe(true);

    // Nach Freischaltung von crewControl kann auch Bot #1 (Thomas, Index 0) eine eigene Rolle erhalten!
    expect(gs.setBotRole(0, 'flashHunter')).toBe(true);
    expect(gs.setBotRole(1, 'egOnly')).toBe(true);
    expect(gs.setBotRole(2, 'ogOnly')).toBe(true);
    expect(gs.setBotRole(0, 'invalidRole')).toBe(false);

    const reloaded = createGameState(storage);
    expect(reloaded.tamperDetected).toBe(false);
    expect(reloaded.meta.botRoles[0]).toBe('flashHunter');
    expect(reloaded.meta.botRoles[1]).toBe('egOnly');
    expect(reloaded.meta.botRoles[2]).toBe('ogOnly');
    expect(reloaded.meta.inputMode).toBe('touch');

    // Slot-Wechsel behält globales inputMode, isoliert aber botRoles & crewControl!
    reloaded.selectSlot(1);
    expect(reloaded.meta.inputMode).toBe('touch');
    expect(reloaded.meta.botRoles[0]).toBe('allrounder');
    expect(reloaded.setAllBotRoles('egOnly')).toBe(false);

    // In Slot 2 ebenfalls crewControl freischalten -> setAllBotRoles & Slot-Wipe prüfen
    reloaded.startNewRun();
    reloaded.spendBotCashAtShop('kiosk', 100_000);
    reloaded.finishRunToPrestige('police');
    expect(reloaded.buyPermUpgrade('conveyorEG').ok).toBe(true);
    expect(reloaded.buyPermUpgrade('bots').ok).toBe(true);
    expect(reloaded.buyPermUpgrade('crewControl').ok).toBe(true);

    expect(reloaded.setAllBotRoles('egOnly')).toBe(true);
    expect(reloaded.meta.botRoles.every((r) => r === 'egOnly')).toBe(true);

    // Trichter-Füller-Bot füllt den Kiosk-Puffer schon ohne den Tier-5-Knoten `funnelFeeder`
    reloaded.meta.permUpgrades.funnelFeeder = 0;
    reloaded.meta.shopAutomation.kiosk.stage1Level = 1;
    reloaded.run.shopBuffers.kiosk = 0;
    expect(reloaded.setBotRole(0, 'funnelFeeder')).toBe(true);
    const botFeederRes = reloaded.spendAutomationCash(1.0);
    const expectedBotFeed =
      getFunnelUnloadRate(reloaded.meta.permUpgrades) *
      getFunnelFeederShare(reloaded.meta.permUpgrades, 1);
    expect(botFeederRes.funnelFed).toBeCloseTo(expectedBotFeed, 4);
    expect(reloaded.run.shopBuffers.kiosk).toBeCloseTo(expectedBotFeed, 4);

    // Bei vollem Laden-Puffer lagert der Trichter-Füller-Bot zuerst in den Trichter-Puffer ein
    reloaded.run.shopBuffers.kiosk = 1e15;
    const overflowBotFeedRes = reloaded.spendAutomationCash(1.0);
    expect(overflowBotFeedRes.funnelFed).toBeCloseTo(expectedBotFeed, 4);
    expect(reloaded.run.funnelBuffer).toBeCloseTo(expectedBotFeed, 4);

    // Wenn Laden- UND Trichter-Puffer voll sind, liefert funnelFed 0 zurück
    reloaded.run.funnelBuffer = getFunnelBufferCapacity(reloaded.meta.permUpgrades);
    expect(reloaded.spendAutomationCash(1.0).funnelFed).toBe(0);

    reloaded.wipeSlot(1);
    expect(reloaded.meta.botRoles[0]).toBe('allrounder');
    expect(reloaded.meta.inputMode).toBe('touch');
  });

  it('prevents infinite cashback farming by rolling back unfinished runs on abandon or mid-run reload', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);

    // 1. Regulären Ausgangsstand erzeugen (100 Cashback, capacity Lv. 1)
    gs.startNewRun();
    gs.spendBotCashAtShop('kiosk', 1_500); // +150 Cashback
    gs.finishRunToPrestige('police');
    expect(gs.meta.cashback).toBeCloseTo(150, 5);
    expect(gs.buyPermUpgrade('capacity').ok).toBe(true); // -50 Cashback -> 100
    expect(gs.meta.cashback).toBeCloseTo(100, 5);
    const savedRunNum = gs.meta.runNumber;
    const savedKk = gs.meta.kronkorken;

    // 2. Laufenden Run starten, Cashback farmen, Upgrade kaufen & abbrechen -> exakt zurückgerollt!
    gs.startNewRun();
    expect(gs.hasActiveUnfinishedRun()).toBe(true);
    gs.spendBotCashAtShop('kiosk', 5_000); // +500 Cashback
    expect(gs.meta.cashback).toBeCloseTo(600, 5);
    expect(gs.buyPermUpgrade('speed').ok).toBe(true); // -70 Cashback
    expect(gs.meta.permUpgrades.speed).toBe(1);

    gs.abandonActiveRun();
    expect(gs.hasActiveUnfinishedRun()).toBe(false);
    expect(gs.phase).toBe('title');
    expect(gs.meta.cashback).toBeCloseTo(100, 5);
    expect(gs.meta.kronkorken).toBe(savedKk);
    expect(gs.meta.permUpgrades.speed).toBe(0);
    expect(gs.meta.permUpgrades.capacity).toBe(1);
    expect(gs.meta.runNumber).toBe(savedRunNum);

    // 3. Simulierter App-Neustart mitten im Run (save() ohne Abschluss) -> darf kein Cashback speichern!
    gs.startNewRun();
    gs.spendBotCashAtShop('kiosk', 4_000); // +400 Cashback
    expect(gs.buyPermUpgrade('speed').ok).toBe(true);
    gs.save(); // z. B. beim Öffnen des Terminals

    const reloadedMidRun = createGameState(storage);
    expect(reloadedMidRun.tamperDetected).toBe(false);
    expect(reloadedMidRun.meta.cashback).toBeCloseTo(100, 5);
    expect(reloadedMidRun.meta.permUpgrades.speed).toBe(0);
    expect(reloadedMidRun.meta.permUpgrades.capacity).toBe(1);

    // 4. Regulärer Abschluss speichert alles sauber!
    reloadedMidRun.startNewRun();
    reloadedMidRun.spendBotCashAtShop('kiosk', 2_000); // +200 Cashback -> 300
    reloadedMidRun.finishRunToPrestige('police');
    expect(reloadedMidRun.hasActiveUnfinishedRun()).toBe(false);

    const reloadedFinished = createGameState(storage);
    expect(reloadedFinished.meta.cashback).toBeCloseTo(300, 5);
    expect(reloadedFinished.meta.runNumber).toBe(savedRunNum + 1);
  });

  it('rollt discoveredShopIds bei Run-Abbruch zurück, migriert alte conveyorEG-Saves sauber, rechnet Endlos-Siege ohne Verlust ab & leert funnelBuffer bei Respec', () => {
    // 1. discoveredShopIds-Rollback bei abandonActiveRun
    const storage1 = createMemoryStorage();
    const gs1 = createGameState(storage1);
    gs1.startNewRun();
    expect(gs1.meta.discoveredShopIds).toEqual(['kiosk']);
    gs1.spendBotCashAtShop('kiosk', 5_000); // schaltet Sneaker frei -> discoveredShopIds enthält 'sneaker'
    expect(gs1.meta.discoveredShopIds).toContain('sneaker');
    gs1.abandonActiveRun();
    expect(gs1.meta.discoveredShopIds).toEqual(['kiosk']);

    // 2. Migration: v6-Save mit conveyorEG >= 1 und ohne shopAutomation setzt kiosk.stage1Level = 1 (und fehlendes highQuality -> 'high')
    const storage2 = createMemoryStorage();
    const legacyPerms = Object.fromEntries(PERM_UPGRADE_IDS.map((id) => [id, 0]));
    legacyPerms.conveyorEG = 1;
    const legacyMeta = {
      version: 6,
      kronkorken: 0,
      cashback: 0,
      runNumber: 2,
      bestRunSpent: 10_000,
      totalLifetimeSpent: 10_000,
      victories: 0,
      permUpgrades: legacyPerms,
    };
    storage2.setItem(
      STORAGE_KEY,
      JSON.stringify({
        format: 'mall50b_v3',
        data: legacyMeta,
        sig: computeSaveSignature(legacyMeta),
      }),
    );
    const gs2 = createGameState(storage2);
    expect(gs2.meta.shopAutomation.kiosk.stage1Level).toBe(1);
    expect(gs2.meta.graphicsQuality).toBe('high');

    // 3. Endlos-Modus nach Sieg: settleWonRun verbucht Kronkorken/Lifetime exakt einmal (auch ohne Prestige-Button)
    const storage3 = createMemoryStorage();
    const gs3 = createGameState(storage3);
    gs3.startNewRun();
    gs3.spendBotCashAtShop('kiosk', GOAL_AMOUNT);
    expect(gs3.hasUnsettledWonRun()).toBe(true);
    const kkBeforeSettle = gs3.meta.kronkorken;
    const settled = gs3.settleWonRun();
    expect(settled.settled).toBe(true);
    expect(settled.kronkorkenEarned).toBeGreaterThan(7_000);
    expect(gs3.meta.kronkorken).toBe(kkBeforeSettle + settled.kronkorkenEarned);
    expect(gs3.hasUnsettledWonRun()).toBe(false);
    // Zweiter Aufruf ohne weitere Ausgaben darf NICHT doppelt gutschreiben
    const kkAfterSettle = gs3.meta.kronkorken;
    const lifetimeAfterSettle = gs3.meta.totalLifetimeSpent;
    const runNumAfterSettle = gs3.meta.runNumber;
    expect(gs3.settleWonRun().settled).toBe(false);
    // Regression: Weitere Ausgaben im Endlos-Modus nach Zwischenabrechnung müssen nachgebucht werden
    gs3.continueEndlessAfterVictory();
    gs3.spendBotCashAtShop('kiosk', 20_000_000_000);
    expect(gs3.hasUnsettledWonRun()).toBe(true);
    const settledEndless = gs3.settleWonRun();
    expect(settledEndless.settled).toBe(true);
    expect(settledEndless.kronkorkenEarned).toBeGreaterThan(0);
    expect(gs3.meta.kronkorken).toBe(kkAfterSettle + settledEndless.kronkorkenEarned);
    expect(gs3.meta.totalLifetimeSpent).toBe(lifetimeAfterSettle + 20_000_000_000);
    expect(gs3.meta.runNumber).toBe(runNumAfterSettle);
    expect(gs3.hasUnsettledWonRun()).toBe(false);
    const kkAfterEndless = gs3.meta.kronkorken;
    gs3.finishRunToPrestige('victory');
    expect(gs3.meta.kronkorken).toBe(kkAfterEndless);
    expect(gs3.meta.runNumber).toBe(runNumAfterSettle);

    // 4. Respec (außerhalb des aktiven Runs) leert funnelBuffer, sodass kein Geld im deaktivierten Trichter stecken bleibt
    gs3.startNewRun();
    gs3.spendBotCashAtShop('kiosk', 100_000);
    gs3.finishRunToPrestige('police');
    expect(gs3.buyPermUpgrade('conveyorEG').ok).toBe(true);
    gs3.run.funnelBuffer = 500;
    expect(gs3.respecPermUpgrades().ok).toBe(true);
    expect(gs3.run.funnelBuffer).toBe(0);

    // 5. Automatisierungs-Erst-Erklärungen werden pro Slot persistiert & beim Slot-Wipe zurückgesetzt
    expect(gs3.hasSeenEvent('automationUnlocked')).toBe(false);
    expect(gs3.markEventSeen('automationUnlocked')).toBe(true);
    expect(gs3.markEventSeen('moneyElevatorUnlocked')).toBe(true);
    expect(gs3.markEventSeen('fullAutomationUnlocked')).toBe(true);
    const reloadedEvents = createGameState(storage3);
    expect(reloadedEvents.hasSeenEvent('automationUnlocked')).toBe(true);
    expect(reloadedEvents.hasSeenEvent('moneyElevatorUnlocked')).toBe(true);
    expect(reloadedEvents.hasSeenEvent('fullAutomationUnlocked')).toBe(true);
    reloadedEvents.wipeSlot(0);
    expect(reloadedEvents.hasSeenEvent('automationUnlocked')).toBe(false);
  });

  it('auto-migrates escalatorRepair for existing saves with OG shop or moneyElevator', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.meta.discoveredShopIds = ['kiosk', 'sneaker', 'electronics', 'gucci', 'supercar'];
    gs.meta.permUpgrades.escalatorRepair = 0;
    gs.save();

    const reloaded = createGameState(storage);
    expect(reloaded.meta.permUpgrades.escalatorRepair).toBe(1);

    const storage2 = createMemoryStorage();
    const gs2 = createGameState(storage2);
    gs2.meta.discoveredShopIds = ['kiosk'];
    gs2.meta.permUpgrades.conveyorEG = 1;
    gs2.meta.permUpgrades.moneyElevator = 1;
    gs2.meta.permUpgrades.escalatorRepair = 0;
    gs2.save();

    const reloaded2 = createGameState(storage2);
    expect(reloaded2.meta.permUpgrades.escalatorRepair).toBe(1);
  });

  it('starts active police chase at timer expiry instead of ending the run immediately', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.startNewRun();
    gs.spendBotCashAtShop('kiosk', 100_000);
    gs.run.timeRemaining = 0.5;

    const tickStart = gs.tickTimer(1.0);
    expect(tickStart).toEqual({ expired: true, chaseStarted: true, chaseActive: true });
    expect(gs.phase).toBe('playing');
    expect(gs.run.policeChaseActive).toBe(true);
    expect(gs.run.timeRemaining).toBe(0);

    const tickChase = gs.tickTimer(2.5);
    expect(tickChase).toEqual({ expired: false, chaseStarted: false, chaseActive: true });
    expect(gs.run.policeChaseElapsed).toBeCloseTo(2.5, 4);
    expect(gs.phase).toBe('playing');

    const kkBefore = gs.meta.kronkorken;
    gs.finishRunToPrestige('police');
    expect(gs.phase).toBe('prestige');
    expect(gs.run.policeChaseActive).toBe(false);
    expect(gs.meta.kronkorken).toBeGreaterThan(kkBefore);
  });

  it('parks basket/trolley/forklift with cash preserved and drops effective capacity until picked up', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.meta.permUpgrades.capacity = 2; // 500 * 1.5^2 = 1125
    gs.meta.permUpgrades.moneyTrolley = 1; // * 2.1 = 2362.5
    gs.startNewRun();
    gs.run.carriedCash = 2000;

    const parkRes = gs.parkCarrier({ type: 'trolley', x: 1, y: 0, z: 2, yaw: 0.5, floor: 1 });
    expect(parkRes.ok).toBe(true);
    expect(parkRes.cashStored).toBeCloseTo(2000, 5);
    expect(gs.run.carriedCash).toBe(0);
    expect(gs.run.parkedCarrier).toMatchObject({ type: 'trolley', x: 1, y: 0, z: 2, floor: 1 });

    // Ohne Einkaufswagen gilt nur Hand+Korb-Kapazität (1125 HT)
    gs.pickupCash(20);
    expect(gs.run.carriedCash).toBeCloseTo(1125, 2);

    const pickRes = gs.pickupParkedCarrier();
    expect(pickRes.ok).toBe(true);
    expect(gs.run.parkedCarrier).toBeNull();
    expect(gs.run.carriedCash).toBeCloseTo(2362.5, 2);
  });

  it('deposits carried cash directly into an active shop buffer up to buffer capacity', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.meta.permUpgrades.conveyorEG = 1;
    gs.meta.shopAutomation.kiosk.stage1Level = 1;
    gs.startNewRun();
    const cap = getShopBufferCapacity(SHOPS[0], 1, gs.meta.permUpgrades, 0);
    gs.run.carriedCash = cap + 500;

    const depRes = gs.depositCashToShopBuffer('kiosk');
    expect(depRes.deposited).toBeCloseTo(cap, 2);
    expect(depRes.bufferFull).toBe(true);
    expect(gs.run.shopBuffers.kiosk).toBeCloseTo(cap, 2);
    expect(gs.run.carriedCash).toBeCloseTo(500, 2);

    const secondRes = gs.depositCashToShopBuffer('kiosk');
    expect(secondRes.deposited).toBe(0);
    expect(secondRes.bufferFull).toBe(true);
  });
});
