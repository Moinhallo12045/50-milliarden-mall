import { describe, expect, it } from 'vitest';
import { createAudioEngine } from '../src/audio.js';
import {
  GOAL_AMOUNT,
  LOCKED_FIRST_BOT_NAME,
  MALL_PHANTOM_DELAY_BONUS,
  MALL_RELIC_IDS,
  PERM_UPGRADES,
  PERM_UPGRADE_IDS,
  POLICE_DELAY_PER_LEVEL,
  TRAFFIC_JAM_DELAY_PER_LEVEL,
  calculateLegacyV4Invested,
  calculateTotalInvested,
} from '../src/economy.js';
import { STORAGE_KEY, computeSaveSignature, createGameState } from '../src/state.js';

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
    expect(migrated.meta.version).toBe(6);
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
    gs.spendBotCashAtShop('kiosk', 4_000_000); // 400.000 CB, 63 KK bei Prestige
    gs.finishRunToPrestige();
    expect(gs.meta.kronkorken).toBe(63);
    expect(gs.meta.cashback).toBe(400_000);

    expect(gs.buyPermUpgrade('autoInteract').reason).toBe('prerequisite_locked');
    expect(gs.buyPermUpgrade('mobileBanking').reason).toBe('prerequisite_locked');
    expect(gs.buyPermUpgrade('goldCaseDrops').reason).toBe('prerequisite_locked');
    expect(gs.buyPermUpgrade('turboSkill').reason).toBe('prerequisite_locked');
    expect(gs.buyPermUpgrade('moneyElevator').reason).toBe('prerequisite_locked');
    expect(gs.buyPermUpgrade('fullAutomation').reason).toBe('prerequisite_locked');

    // Ketten-Freischaltungen über alle 4 Äste
    expect(gs.buyPermUpgrade('speed').ok).toBe(true); // 70 CB
    expect(gs.buyPermUpgrade('autoInteract').ok).toBe(true); // 2 KK
    expect(gs.buyPermUpgrade('mobileBanking').ok).toBe(true); // 3 KK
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
    expect(invested).toEqual({ kronkorken: 24, cashback: 29_540 });
    expect(gs.meta.cashback).toBe(400_000 - 29_540);
    expect(gs.meta.kronkorken).toBe(63 - 24);

    const respec = gs.respecPermUpgrades();
    expect(respec).toEqual({
      ok: true,
      refunded: 24,
      refundedKronkorken: 24,
      refundedCashback: 29_540,
    });
    expect(gs.meta.kronkorken).toBe(63);
    expect(gs.meta.cashback).toBe(400_000);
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

  it('enforces milestone automation progression (conveyorEG -> moneyElevator -> fullAutomation)', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.startNewRun();

    // Genug Cashback besorgen (1.000 + 8.000 + 45.000 = 54.000 CB -> 600.000 Umsatz)
    gs.spendBotCashAtShop('kiosk', 600_000);
    expect(gs.buyPermUpgrade('conveyorEG').ok).toBe(true);
    expect(gs.spendAutomationCash(1.0).spent).toBe(0);

    gs.pickupCash(2.0);
    expect(gs.run.carriedCash).toBeGreaterThan(0);
    expect(gs.autoUnloadAtBelt(0.5).spent).toBeGreaterThan(0);
    expect(gs.autoUnloadAtElevator(0.5).spent).toBe(0);

    expect(gs.buyPermUpgrade('moneyElevator').ok).toBe(true);
    expect(gs.spendAutomationCash(1.0).spent).toBe(0);
    gs.pickupCash(2.0);
    expect(gs.autoUnloadAtElevator(0.5).spent).toBeGreaterThan(0);

    expect(gs.buyPermUpgrade('fullAutomation').ok).toBe(true);
    expect(gs.spendAutomationCash(1.0).spent).toBeGreaterThan(0);
  });

  it('prevents 0.01s instant-wins even at 100% maxed 38-node skilltree (realistic endgame Sub-30s requires active play & buffs)', () => {
    const storage = createMemoryStorage();
    const maxedPerms = Object.fromEntries(
      PERM_UPGRADE_IDS.map((id) => [id, PERM_UPGRADES[id].maxLevel]),
    );
    const maxedMeta = {
      version: 6,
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

    const legacyMeta = { ...reloaded.meta, version: 3, kronkorken: 123 };
    delete legacyMeta.fpsLimit;
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        format: 'mall50b_v3',
        data: legacyMeta,
        sig: computeSaveSignature(legacyMeta),
      }),
    );

    const migrated = createGameState(storage);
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

  it('applies mid-run time extensions (policeDelay / trafficJam / mallPhantom), prevents respec exploits & scales Cashback dynamically', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.startNewRun();
    gs.spendBotCashAtShop('kiosk', 50_000_000); // 5 Mio. CB + 223 KK bei Prestige
    gs.finishRunToPrestige('police');
    gs.startNewRun();
    gs.setPhase('upgrades');

    // Pfad bis mallPhantom freischalten und Mid-Run-Zeitverlängerung prüfen
    expect(gs.buyPermUpgrade('speed').ok).toBe(true);
    expect(gs.buyPermUpgrade('sprintShoes').ok).toBe(true);

    const t0 = gs.run.timeRemaining;
    expect(gs.buyPermUpgrade('policeDelay').ok).toBe(true);
    expect(gs.run.timeRemaining).toBe(t0 + POLICE_DELAY_PER_LEVEL);

    expect(gs.buyPermUpgrade('trafficJam').ok).toBe(true);
    expect(gs.run.timeRemaining).toBe(t0 + POLICE_DELAY_PER_LEVEL + TRAFFIC_JAM_DELAY_PER_LEVEL);

    expect(gs.buyPermUpgrade('mallPhantom').ok).toBe(true);
    expect(gs.run.timeRemaining).toBe(
      t0 + POLICE_DELAY_PER_LEVEL + TRAFFIC_JAM_DELAY_PER_LEVEL + MALL_PHANTOM_DELAY_BONUS,
    );

    // VIP-Cashback-Karte erhöht dynamische Cashback-Quote
    expect(gs.buyPermUpgrade('checkout').ok).toBe(true);
    expect(gs.buyPermUpgrade('expressScanner').ok).toBe(true);
    expect(gs.buyPermUpgrade('cashbackCard').ok).toBe(true); // 10 % -> 12 %
    const cbBefore = gs.meta.cashback;
    gs.spendBotCashAtShop('kiosk', 1_000);
    expect(gs.meta.cashback - cbBefore).toBeCloseTo(120, 4);

    // Kaufe Kapazität + Greifer + Turbo -> Mid-Run-Respec kappt alles fair!
    expect(gs.buyPermUpgrade('capacity').ok).toBe(true);
    expect(gs.buyPermUpgrade('pickup').ok).toBe(true);
    expect(gs.buyPermUpgrade('turboSkill').ok).toBe(true);
    gs.setPhase('playing');
    gs.pickupCash(10);
    expect(gs.run.carriedCash).toBeGreaterThan(500);
    expect(gs.activateTurboSkill().ok).toBe(true);
    gs.triggerGoldCaseDrop();
    expect(gs.run.goldCaseTimer).toBeGreaterThan(0);

    gs.setPhase('upgrades');
    expect(gs.respecPermUpgrades().ok).toBe(true);
    expect(gs.run.timeRemaining).toBeLessThanOrEqual(150);
    expect(gs.run.carriedCash).toBeLessThanOrEqual(500);
    expect(gs.run.goldCaseTimer).toBe(0);
    expect(gs.run.turboActiveTimer).toBe(0);

    // maxLevel Enforcement auf Single-Level-Perk
    expect(gs.buyPermUpgrade('speed').ok).toBe(true);
    expect(gs.buyPermUpgrade('autoInteract').ok).toBe(true);
    expect(gs.buyPermUpgrade('autoInteract').reason).toBe('max_level');
  });

  it('handles Turbo Overclock, Gold Case Magnet & 0% volume persistence accurately', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.startNewRun();
    expect(gs.activateTurboSkill().reason).toBe('locked');

    gs.spendBotCashAtShop('kiosk', 10_000_000); // 100 KK + 1 Mio. CB
    gs.finishRunToPrestige('police');
    gs.startNewRun();

    expect(gs.buyPermUpgrade('capacity').ok).toBe(true);
    expect(gs.buyPermUpgrade('pickup').ok).toBe(true);
    expect(gs.buyPermUpgrade('turboSkill').ok).toBe(true);
    expect(gs.buyPermUpgrade('turboOverclock').ok).toBe(true);

    const turbo = gs.activateTurboSkill();
    expect(turbo).toMatchObject({ ok: true, duration: 8, multiplier: 3.5, cooldown: 21 });

    expect(gs.buyPermUpgrade('checkout').ok).toBe(true);
    expect(gs.buyPermUpgrade('billSize').ok).toBe(true);
    expect(gs.buyPermUpgrade('goldCaseDrops').ok).toBe(true);
    expect(gs.buyPermUpgrade('goldCaseMagnet').ok).toBe(true);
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
    gs.startNewRun();

    // Multi-Parent-Synergie synMagnetCash blockiert bis BEIDE Eltern (autoInteract + billSize) da sind
    expect(gs.buyPermUpgrade('synMagnetCash').reason).toBe('prerequisite_locked');
    expect(gs.buyPermUpgrade('speed').ok).toBe(true);
    expect(gs.buyPermUpgrade('autoInteract').ok).toBe(true);
    expect(gs.buyPermUpgrade('synMagnetCash').reason).toBe('prerequisite_locked');
    expect(gs.buyPermUpgrade('checkout').ok).toBe(true);
    expect(gs.buyPermUpgrade('billSize').ok).toBe(true);
    expect(gs.buyPermUpgrade('synMagnetCash').ok).toBe(true);

    // VIP-Flash-Sale bei Kiosk -> +60 % Cashback & +2 KK durch synMagnetCash!
    const kkBefore = gs.meta.kronkorken;
    const cbBefore = gs.meta.cashback;
    const sale = gs.triggerFlashSale('kiosk');
    expect(sale.ok).toBe(true);
    gs.pickupCash(3.0);
    const spend = gs.spendCashAtShop('kiosk', 0.5);
    expect(spend.spent).toBeGreaterThan(0);
    expect(spend.flashSaleClaimed).toBe(true);
    expect(spend.flashSaleBonusKK).toBe(2);
    expect(gs.meta.kronkorken).toBe(kkBefore + 2);
    expect(gs.meta.cashback - cbBefore).toBeCloseTo(spend.spent * 0.16, 4);
    expect(gs.meta.flashSalesClaimed).toBe(1);

    // synTurboRush verkürzt Turbo-Cooldown doppelt so schnell beim aktiven Ausgeben
    expect(gs.buyPermUpgrade('expressScanner').ok).toBe(true);
    expect(gs.buyPermUpgrade('capacity').ok).toBe(true);
    expect(gs.buyPermUpgrade('pickup').ok).toBe(true);
    expect(gs.buyPermUpgrade('turboSkill').ok).toBe(true);
    expect(gs.buyPermUpgrade('synTurboRush').ok).toBe(true);
    expect(gs.activateTurboSkill().ok).toBe(true);
    const cdBefore = gs.run.turboCooldown;
    gs.pickupCash(2.0);
    gs.spendCashAtShop('kiosk', 0.5);
    expect(gs.run.turboCooldown).toBeCloseTo(cdBefore - 0.5, 4);

    // synSpeziHype startet 8 s Buff
    expect(gs.buyPermUpgrade('conveyorEG').ok).toBe(true);
    expect(gs.buyPermUpgrade('bots').ok).toBe(true);
    expect(gs.buyPermUpgrade('moneyTrolley').ok).toBe(true);
    expect(gs.buyPermUpgrade('synSpeziHype').ok).toBe(true);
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

    // Persistenz in v6 nach Reload prüfen (inkl. v5 -> v6 Upgrade-Kompatibilität)
    const reloaded = createGameState(storage);
    expect(reloaded.tamperDetected).toBe(false);
    expect(reloaded.meta.version).toBe(6);
    expect(reloaded.meta.foundRelics).toHaveLength(5);
    expect(reloaded.meta.secretEndingUnlocked).toBe(true);
    expect(reloaded.meta.flashSalesClaimed).toBe(1);
  });
});
