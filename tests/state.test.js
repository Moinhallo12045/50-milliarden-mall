import { describe, expect, it } from 'vitest';
import { GOAL_AMOUNT, LOCKED_FIRST_BOT_NAME } from '../src/economy.js';
import { STORAGE_KEY, computeSaveSignature, createGameState } from '../src/state.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

describe('game state v3.5: Vereinter Skilltree, persistentes Cashback, Slotmachine & Tamper-Schutz', () => {
  it('picks up cash at fixed upgradable X/s rate, accumulates persistent Cashback & persists MAX buys across runs', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.startNewRun();

    // Feste Aufhebe-Rate 260 HT/s -> 1.0 s = 260 HT, weitere 1.0 s füllt auf 500 HT
    expect(gs.pickupCash(1.0)).toBeCloseTo(260, 5);
    expect(gs.pickupCash(1.0)).toBeCloseTo(240, 5);
    expect(gs.run.carriedCash).toBeCloseTo(500, 5);

    // Kiosk gibt 40 HT/s aus -> 12,5 s = 500 HT, 50 dauerhaftes Cashback (10 %)
    const spendRes = gs.spendCashAtShop('kiosk', 12.5);
    expect(spendRes.spent).toBeCloseTo(500, 5);
    expect(gs.meta.cashback).toBeCloseTo(50, 5);

    // Mehr Cashback über Bot-Umsatz -> MAX-Kauf kauft dauerhafte Kapazitäts-Level!
    gs.spendBotCashAtShop('kiosk', 9_500); // +950 Cashback = 1.000 Cashback
    const maxBuy = gs.buyMaxPermUpgrade('capacity');
    expect(maxBuy.ok).toBe(true);
    expect(maxBuy.bought).toBe(3); // 120 + 258 + 555 = 933
    expect(gs.meta.permUpgrades.capacity).toBe(3);
    expect(gs.meta.cashback).toBeCloseTo(67, 5);

    // Neuer Run behält sowohl Cashback als auch gekaufte Basis-Upgrades dauerhaft!
    gs.finishRunToPrestige();
    gs.startNewRun();
    expect(gs.meta.permUpgrades.capacity).toBe(3);
    expect(gs.meta.cashback).toBeCloseTo(67, 5);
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

  it('migrates legacy v1/v2 & signed v3.4 saves cleanly (start* -> unified nodes) and detects tampering', () => {
    const storage = createMemoryStorage();
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 2,
        hype: 42,
        runNumber: 4,
        bestRunSpent: 500_000,
        highQuality: false,
        permUpgrades: {
          billSize: 2,
          gambaDrops: 1,
          startCapacity: 3,
          startAutomation: 2,
        },
        botNames: ['CustomFirstShouldResetToThomas', 'Huebi'],
      }),
    );

    const migrated = createGameState(storage);
    expect(migrated.tamperDetected).toBe(false);
    expect(migrated.meta.version).toBe(4);
    expect(migrated.meta.kronkorken).toBe(42);
    expect(migrated.meta.permUpgrades.goldCaseDrops).toBe(1);
    expect(migrated.meta.permUpgrades.capacity).toBe(3);
    expect(migrated.meta.permUpgrades.automation).toBe(2);
    expect(migrated.meta.highQuality).toBe(true);
    expect(migrated.meta.botNames[0]).toBe('Thomas');
    expect(migrated.meta.botNames[1]).toBe('Huebi');

    // Simuliere signierten v3.4-Spielstand mit alten `start*`-Keys
    const legacyV34 = {
      version: 3,
      kronkorken: 88,
      runNumber: 6,
      bestRunSpent: 1_200_000,
      totalLifetimeSpent: 2_500_000,
      victories: 0,
      bestVictorySeconds: null,
      muted: false,
      volume: 0.75,
      mouseSensitivity: 1.0,
      highQuality: true,
      fpsLimit: 60,
      theme: 'dark',
      introSeen: true,
      botNames: ['Thomas', 'Huebi'],
      permUpgrades: {
        autoInteract: 1,
        startSpeed: 4,
        startCheckout: 2,
        startPickup: 3,
        startCapacity: 2,
        startAutomation: 1,
      },
    };
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        format: 'mall50b_v3',
        data: legacyV34,
        sig: computeSaveSignature(legacyV34),
      }),
    );
    const migratedV34 = createGameState(storage);
    expect(migratedV34.tamperDetected).toBe(false);
    expect(migratedV34.meta.kronkorken).toBe(88);
    expect(migratedV34.meta.permUpgrades.speed).toBe(4);
    expect(migratedV34.meta.permUpgrades.checkout).toBe(2);
    expect(migratedV34.meta.permUpgrades.pickup).toBe(3);
    expect(migratedV34.meta.permUpgrades.capacity).toBe(2);
    expect(migratedV34.meta.permUpgrades.automation).toBe(1);

    // Simuliere manuelle Manipulation im localStorage (Kronkorken auf 999.999 hochgedreht!)
    const savedEnvelope = JSON.parse(storage.getItem(STORAGE_KEY));
    savedEnvelope.data.kronkorken = 999_999;
    storage.setItem(STORAGE_KEY, JSON.stringify(savedEnvelope));

    const tampered = createGameState(storage);
    expect(tampered.tamperDetected).toBe(true);
    expect(tampered.meta.kronkorken).toBe(0);
    expect(tampered.meta.runNumber).toBe(1);
  });

  it('enforces unified skilltree prerequisites & 100% dual-currency respec (Cashback + Kronkorken)', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.startNewRun();
    gs.spendBotCashAtShop('kiosk', 2_000_000); // 200.000 Cashback (10 %), 44 Kronkorken bei Prestige
    gs.finishRunToPrestige();
    expect(gs.meta.kronkorken).toBe(44);
    expect(gs.meta.cashback).toBe(200_000);

    expect(gs.buyPermUpgrade('mobileBanking').reason).toBe('prerequisite_locked');
    expect(gs.buyPermUpgrade('goldCaseDrops').reason).toBe('prerequisite_locked');
    expect(gs.buyPermUpgrade('turboSkill').reason).toBe('prerequisite_locked');
    expect(gs.buyPermUpgrade('logisticsSpeed').reason).toBe('prerequisite_locked');

    // Cashback-Knoten schalten abhängige Perks frei!
    expect(gs.buyPermUpgrade('capacity').ok).toBe(true); // 120 Cashback
    expect(gs.buyPermUpgrade('automation').ok).toBe(true); // 1.200 Cashback
    expect(gs.buyPermUpgrade('turboSkill').ok).toBe(true); // 7 KK
    expect(gs.buyPermUpgrade('logisticsSpeed').ok).toBe(true); // 8 KK
    expect(gs.buyPermUpgrade('autoInteract').ok).toBe(true); // 2 KK
    expect(gs.buyPermUpgrade('mobileBanking').ok).toBe(true); // 4 KK
    expect(gs.buyPermUpgrade('billSize').ok).toBe(true); // 5 KK
    expect(gs.buyPermUpgrade('goldCaseDrops').ok).toBe(true); // 6 KK

    // Investiert: 1.320 Cashback + 32 Kronkorken
    expect(gs.meta.cashback).toBe(198_680);
    expect(gs.meta.kronkorken).toBe(12);

    const respec = gs.respecPermUpgrades();
    expect(respec).toEqual({
      ok: true,
      refunded: 32,
      refundedKronkorken: 32,
      refundedCashback: 1_320,
    });
    expect(gs.meta.kronkorken).toBe(44);
    expect(gs.meta.cashback).toBe(200_000);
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
    // 11. Spin im selben Run wird vom Spin-Limit (10/Run) blockiert!
    const blocked = gs.spinSecretSlotmachine(0.5, 0.99);
    expect(blocked.ok).toBe(false);
    expect(blocked.reason).toBe('spin_limit_reached');
    expect(gs.run.slotKronkorkenEarned).toBeLessThanOrEqual(8);
  });

  it('enforces permanent partial automation on Lv. 1-2 and full automation only from Lv. 3+', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.startNewRun();

    // Cashback besorgen (1.200 + 5.760 + 27.648 = 34.608 Cashback -> 400.000 Umsatz = 40.000 CB)
    gs.spendBotCashAtShop('kiosk', 400_000);
    expect(gs.buyPermUpgrade('automation').ok).toBe(true); // Lv. 1 (EG-Fließbänder Teilautomatik)
    expect(gs.spendAutomationCash(1.0).spent).toBe(0);

    gs.pickupCash(2.0);
    expect(gs.run.carriedCash).toBeGreaterThan(0);
    const beltRes = gs.autoUnloadAtBelt(0.5);
    expect(beltRes.spent).toBeGreaterThan(0);

    expect(gs.buyPermUpgrade('automation').ok).toBe(true); // Lv. 2 (Aufzug & OG-Bänder)
    expect(gs.spendAutomationCash(1.0).spent).toBe(0);

    expect(gs.buyPermUpgrade('automation').ok).toBe(true); // Lv. 3 (Vollautomatik ab Van)
    expect(gs.spendAutomationCash(1.0).spent).toBeGreaterThan(0);
  });

  it('prevents 0.01s instant-wins even at 100% maxed skilltree (realistic endgame Sub-30s requires active play & buffs)', () => {
    const storage = createMemoryStorage();
    const maxedMeta = {
      version: 4,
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
      permUpgrades: {
        autoInteract: 1,
        mobileBanking: 1,
        speed: 20,
        policeDelay: 12,
        billSize: 16,
        goldCaseDrops: 1,
        checkout: 25,
        capacity: 30,
        pickup: 30,
        turboSkill: 1,
        automation: 12,
        logisticsSpeed: 15,
        logisticsCapacity: 15,
        bots: 12,
      },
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

    // 2) 100 % Max-Skilltree + perfektes aktives Buff-Timing (Goldkoffer + Turbo): echtes Sub-30s-Endgame, aber > 12 s!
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
      // Simuliere zusätzlich aktives Mitkaufen am aktuellen Top-Laden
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

  it('persists fpsLimit (default 60) and migrates signed v3.3 saves without fpsLimit cleanly', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    expect(gs.meta.fpsLimit).toBe(60);

    expect(gs.setFpsLimit(30)).toBe(30);
    expect(gs.setFpsLimit(144)).toBe(30);
    const reloaded = createGameState(storage);
    expect(reloaded.tamperDetected).toBe(false);
    expect(reloaded.meta.fpsLimit).toBe(30);

    const legacyMeta = { ...reloaded.meta, kronkorken: 123 };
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
});
