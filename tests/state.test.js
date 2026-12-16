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

describe('game state v3.0: Huebenthaler, Kronkorken, Slotmachine, Bot-Lock & Tamper-Schutz', () => {
  it('picks up cash at fixed upgradable X/s rate, spends at shops & supports MAX buy', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.startNewRun();

    // Feste Aufhebe-Rate 260 HT/s -> 1.0 s = 260 HT, weitere 1.0 s füllt auf 500 HT
    expect(gs.pickupCash(1.0)).toBeCloseTo(260, 5);
    expect(gs.pickupCash(1.0)).toBeCloseTo(240, 5);
    expect(gs.run.carriedCash).toBeCloseTo(500, 5);

    // Kiosk gibt 50 HT/s aus -> 10 s = 500 HT, 100 HT Cashback
    const spendRes = gs.spendCashAtShop('kiosk', 10.0);
    expect(spendRes.spent).toBeCloseTo(500, 5);
    expect(gs.run.cashback).toBeCloseTo(100, 5);

    // Mehr Cashback über Bot-Umsatz -> MAX-Kauf kauft mehrere Level in einem Rutsch!
    gs.spendBotCashAtShop('kiosk', 3_000); // +600 Cashback = 700 Cashback
    const maxBuy = gs.buyMaxRunUpgrade('capacity');
    expect(maxBuy.ok).toBe(true);
    expect(maxBuy.bought).toBe(3); // 100 + 160 + 256 = 516
    expect(gs.run.runUpgrades.capacity).toBe(3);
  });

  it('locks Bot #1 permanently to Thomas, sanitizes Bot #2+ against XSS and persists audio/mouse settings', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);

    expect(gs.meta.botNames[0]).toBe(LOCKED_FIRST_BOT_NAME);
    // Versuch Bot #1 umzubenennen wird abgewiesen!
    expect(gs.setBotName(0, 'FalscherName')).toBe(false);
    expect(gs.meta.botNames[0]).toBe(LOCKED_FIRST_BOT_NAME);

    // Bot #2 darf umbenannt werden, gefährliche HTML-Zeichen werden entfernt
    expect(gs.setBotName(1, '<b>Huebi</b>')).toBe(true);
    expect(gs.meta.botNames[1]).toBe('bHuebi/b');

    // Lautstärke, Maus-Empfindlichkeit & Theme (Darkmode als Default!) speichern & neu laden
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

  it('migrates legacy v1/v2 saves cleanly (hype -> kronkorken, gambaDrops -> goldCaseDrops) and detects v3 tampering', () => {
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
          startCapacity: 1,
        },
        botNames: ['CustomFirstShouldResetToThomas', 'Huebi'],
      }),
    );

    const migrated = createGameState(storage);
    expect(migrated.tamperDetected).toBe(false);
    expect(migrated.meta.version).toBe(3);
    expect(migrated.meta.kronkorken).toBe(42);
    expect(migrated.meta.permUpgrades.goldCaseDrops).toBe(1);
    expect(migrated.meta.highQuality).toBe(true); // hoher Grafik-Standard bei v3-Migration!
    expect(migrated.meta.botNames[0]).toBe('Thomas');
    expect(migrated.meta.botNames[1]).toBe('Huebi');

    // Simuliere manuelle Manipulation im localStorage (Kronkorken auf 999.999 hochgedreht!)
    const savedEnvelope = JSON.parse(storage.getItem(STORAGE_KEY));
    savedEnvelope.data.kronkorken = 999_999;
    storage.setItem(STORAGE_KEY, JSON.stringify(savedEnvelope));

    const tampered = createGameState(storage);
    expect(tampered.tamperDetected).toBe(true);
    expect(tampered.meta.kronkorken).toBe(0);
    expect(tampered.meta.runNumber).toBe(1);
  });

  it('enforces Kronkorken skilltree prerequisites, Start-Levels & 100% Skilltree Reset', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.startNewRun();
    gs.spendBotCashAtShop('kiosk', 2_000_000); // floor(sqrt(2000)) = 44 Kronkorken
    gs.finishRunToPrestige();
    expect(gs.meta.kronkorken).toBe(44);

    expect(gs.buyPermUpgrade('mobileBanking').reason).toBe('prerequisite_locked');
    expect(gs.buyPermUpgrade('goldCaseDrops').reason).toBe('prerequisite_locked');
    expect(gs.buyPermUpgrade('turboSkill').reason).toBe('prerequisite_locked');

    expect(gs.buyPermUpgrade('autoInteract').ok).toBe(true); // 2
    expect(gs.buyPermUpgrade('mobileBanking').ok).toBe(true); // 4
    expect(gs.buyPermUpgrade('billSize').ok).toBe(true); // 5
    expect(gs.buyPermUpgrade('goldCaseDrops').ok).toBe(true); // 6
    expect(gs.buyPermUpgrade('startCapacity').ok).toBe(true); // 4
    expect(gs.buyPermUpgrade('turboSkill').ok).toBe(true); // 7
    expect(gs.buyPermUpgrade('startSpeed').ok).toBe(true); // 4
    expect(gs.buyPermUpgrade('startPickup').ok).toBe(true); // 4
    expect(gs.buyPermUpgrade('startAutomation').ok).toBe(true); // 8
    // Summe: 2+4+5+6+4+7+4+4+8 = 44 Kronkorken -> 0 übrig!
    expect(gs.meta.kronkorken).toBe(0);

    const respec = gs.respecPermUpgrades();
    expect(respec).toEqual({ ok: true, refunded: 44 });
    expect(gs.meta.kronkorken).toBe(44);
  });

  it('runs secret Slotmachine with Cashback only (supports short-term loss, wins Cashback + capped Kronkorken)', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.startNewRun();

    // Zu wenig Cashback (< 50)
    expect(gs.spinSecretSlotmachine(0.25, 0.99).ok).toBe(false);

    // 1.000 Cashback generieren
    gs.spendBotCashAtShop('kiosk', 5_000);
    expect(gs.run.cashback).toBeCloseTo(1_000, 5);

    // Short-Term-Loss (Niete bei rand = 0.10): 25% = 250 Einsatz weg -> 750 Cashback übrig
    const loss = gs.spinSecretSlotmachine(0.25, 0.1);
    expect(loss.ok).toBe(true);
    expect(loss.bet).toBe(250);
    expect(loss.cashbackWon).toBe(0);
    expect(loss.kronkorkenWon).toBe(0);
    expect(gs.run.cashback).toBeCloseTo(750, 5);

    // Mega-Treffer (SPEZI-SEVEN bei rand = 0.99): 50% von 750 = 375 Einsatz -> 6x = 2.250 Cashback + Kronkorken!
    const win = gs.spinSecretSlotmachine(0.5, 0.99);
    expect(win.ok).toBe(true);
    expect(win.bet).toBe(375);
    expect(win.cashbackWon).toBe(2_250);
    expect(win.kronkorkenWon).toBeGreaterThan(0);
    expect(gs.meta.kronkorken).toBe(win.kronkorkenWon);
    // Kronkorken-Cap verhindert Infinite-Kronkorken-Glitch auch bei wiederholtem Mega-Treffer!
    for (let i = 0; i < 10; i++) {
      gs.spinSecretSlotmachine(0.5, 0.99);
    }
    expect(gs.run.slotKronkorkenEarned).toBeLessThanOrEqual(8);
  });

  it('enforces partial automation on Lv. 1-2 (no passive spend) and full automation only from Lv. 3+', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.startNewRun();

    // Cashback für Run-Upgrades besorgen
    gs.spendBotCashAtShop('kiosk', 50_000); // 10.000 Cashback
    expect(gs.buyRunUpgrade('automation').ok).toBe(true); // Lv. 1 (EG-Fließbänder Teilautomatik)
    expect(gs.spendAutomationCash(1.0).spent).toBe(0);

    // Manuelles Einwerfen am Band leert getragenes Bargeld in den höchsten EG-Laden
    gs.pickupCash(2.0);
    expect(gs.run.carriedCash).toBeGreaterThan(0);
    const beltRes = gs.autoUnloadAtBelt(0.5);
    expect(beltRes.spent).toBeGreaterThan(0);

    // Lv. 2 (Aufzug & OG-Bänder): weiterhin KEIN passiver Vollautomatik-Durchsatz!
    expect(gs.buyRunUpgrade('automation').ok).toBe(true);
    expect(gs.spendAutomationCash(1.0).spent).toBe(0);

    // Lv. 3 (Vollautomatik ab Van): jetzt läuft spendAutomationCash selbstständig!
    expect(gs.buyRunUpgrade('automation').ok).toBe(true);
    expect(gs.spendAutomationCash(1.0).spent).toBeGreaterThan(0);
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
    expect(gs.setFpsLimit(144)).toBe(30); // ungültiger Wert wird ignoriert
    const reloaded = createGameState(storage);
    expect(reloaded.tamperDetected).toBe(false);
    expect(reloaded.meta.fpsLimit).toBe(30);

    // Simuliere bestehenden signierten v3.3-Stand (ohne `fpsLimit`-Feld)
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
