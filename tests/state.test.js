import { describe, expect, it } from 'vitest';
import { GOAL_AMOUNT } from '../src/economy.js';
import { STORAGE_KEY, createGameState } from '../src/state.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

describe('game state, progression, prestige & persistence', () => {
  it('picks up cash, spends at unlocked shops, awards 20% cashback and unlocks Tier 2', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.startNewRun();

    // Fill to max capacity (500 €)
    const gained = gs.pickupCash(2.0);
    expect(gained).toBeCloseTo(500, 5);
    expect(gs.run.carriedCash).toBeCloseTo(500, 5);

    // Locked shop rejects spending
    const lockedRes = gs.spendCashAtShop('sneaker', 1.0);
    expect(lockedRes.spent).toBe(0);

    // Spend at Kiosk (50 €/s) for 10 seconds -> 500 € spent, 100 € cashback
    const spendRes = gs.spendCashAtShop('kiosk', 10.0);
    expect(spendRes.spent).toBeCloseTo(500, 5);
    expect(gs.run.carriedCash).toBeCloseTo(0, 5);
    expect(gs.run.runSpent).toBeCloseTo(500, 5);
    expect(gs.run.cashback).toBeCloseTo(100, 5);

    // Buy temporary capacity upgrade (costs 100 €)
    const buyRes = gs.buyRunUpgrade('capacity');
    expect(buyRes.ok).toBe(true);
    expect(gs.run.runUpgrades.capacity).toBe(1);
    expect(gs.run.cashback).toBeCloseTo(0, 5);

    // Unlock Sneaker-Store at 2.000 € total run spent via bot + player
    const botRes = gs.spendBotCashAtShop('kiosk', 1_500);
    expect(botRes.newlyUnlocked.map((s) => s.id)).toEqual(['sneaker']);
    expect(gs.run.unlockedShopIds).toContain('sneaker');
  });

  it('transitions to prestige when timer hits 0, awards Hype and persists permanent upgrades', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.startNewRun();

    // Simulate spending 100.000 € -> floor(sqrt(100)) = 10 Hype
    gs.spendBotCashAtShop('kiosk', 100_000);
    const tick = gs.tickTimer(150.5);

    expect(tick.expired).toBe(true);
    expect(gs.phase).toBe('prestige');
    expect(gs.run.lastHypeEarned).toBe(10);
    expect(gs.meta.hype).toBe(10);
    expect(gs.meta.runNumber).toBe(2);

    // Buy Police Delay (3 Hype) and Start Capacity (4 Hype)
    expect(gs.buyPermUpgrade('policeDelay').ok).toBe(true);
    expect(gs.buyPermUpgrade('startCapacity').ok).toBe(true);
    expect(gs.meta.hype).toBe(3);

    // Toggle graphics preset and verify reload persistence
    expect(gs.toggleHighQuality()).toBe(false);

    // Reload from storage into fresh instance
    const reloaded = createGameState(storage);
    expect(reloaded.meta.hype).toBe(3);
    expect(reloaded.meta.runNumber).toBe(2);
    expect(reloaded.meta.permUpgrades.policeDelay).toBe(1);
    expect(reloaded.meta.permUpgrades.startCapacity).toBe(1);
    expect(reloaded.meta.highQuality).toBe(false);

    reloaded.startNewRun();
    expect(reloaded.run.timeRemaining).toBe(175);
  });

  it('triggers victory at 50 Mrd. € in a single run and supports endless mode', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.startNewRun();

    const res = gs.spendBotCashAtShop('kiosk', GOAL_AMOUNT);
    expect(res.triggeredVictory).toBe(true);
    expect(gs.phase).toBe('victory');
    expect(gs.meta.victories).toBe(1);

    gs.continueEndlessAfterVictory();
    expect(gs.phase).toBe('playing');
    expect(gs.run.endlessContinued).toBe(true);

    // Further spending does not re-trigger victory modal
    const more = gs.spendBotCashAtShop('space', 10_000_000_000);
    expect(more.triggeredVictory).toBe(false);
    expect(gs.phase).toBe('playing');
  });

  it('supports temporary conveyors/elevator, auto-unload and permanent logistics persistence', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.startNewRun();

    // Give cashback to buy automation Lv 1 (600 €) and Lv 2 (1.440 €)
    gs.spendBotCashAtShop('kiosk', 12_000); // 2.400 € cashback, unlocks Sneaker
    expect(gs.buyRunUpgrade('automation').ok).toBe(true);
    expect(gs.run.runUpgrades.automation).toBe(1);

    // Passive conveyor spend works at Lv 1, but elevator auto-unload requires Lv 2
    const auto1 = gs.spendAutomationCash(1.0);
    expect(auto1.spent).toBeGreaterThan(0);
    expect(gs.run.automationSpent).toBeCloseTo(auto1.spent, 5);

    gs.pickupCash(2.0);
    expect(gs.autoUnloadAtElevator(1.0).spent).toBe(0);

    // Upgrade to Lv 2 (Elevator!) -> auto-unload drains carried cash directly into best shop
    expect(gs.buyRunUpgrade('automation').ok).toBe(true);
    const unload = gs.autoUnloadAtElevator(1.0);
    expect(unload.spent).toBeCloseTo(500, 5);
    expect(gs.run.carriedCash).toBeCloseTo(0, 5);

    // Prestige and buy permanent logistics speed & capacity
    gs.spendBotCashAtShop('kiosk', 500_000);
    gs.finishRunToPrestige();
    expect(gs.buyPermUpgrade('logisticsSpeed').ok).toBe(true);
    expect(gs.buyPermUpgrade('logisticsCapacity').ok).toBe(true);

    const reloaded = createGameState(storage);
    expect(reloaded.meta.permUpgrades.logisticsSpeed).toBe(1);
    expect(reloaded.meta.permUpgrades.logisticsCapacity).toBe(1);
  });

  it('enforces 2D skilltree prerequisites and refunds 100% Hype on respec', () => {
    const storage = createMemoryStorage();
    const gs = createGameState(storage);
    gs.startNewRun();
    // Earn 31 Hype (1.000.000 € spent)
    gs.spendBotCashAtShop('kiosk', 1_000_000);
    gs.finishRunToPrestige();
    expect(gs.meta.hype).toBe(31);

    // Child perks are locked before their parent node is purchased
    expect(gs.buyPermUpgrade('mobileBanking')).toMatchObject({
      ok: false,
      reason: 'prerequisite_locked',
      parentId: 'autoInteract',
    });
    expect(gs.buyPermUpgrade('gambaDrops').reason).toBe('prerequisite_locked');
    expect(gs.buyPermUpgrade('turboSkill').reason).toBe('prerequisite_locked');

    // Buy Auto-[E] (2 Hype) -> unlocks Smartphone-Banking (4 Hype)
    expect(gs.buyPermUpgrade('autoInteract').ok).toBe(true);
    expect(gs.buyPermUpgrade('mobileBanking').ok).toBe(true);
    // Buy Bill Size (5 Hype) -> unlocks Gamba-Drops (6 Hype)
    expect(gs.buyPermUpgrade('billSize').ok).toBe(true);
    expect(gs.buyPermUpgrade('gambaDrops').ok).toBe(true);
    // Buy Start Capacity (4 Hype) -> unlocks Turbo-Taste [Q] (7 Hype)
    expect(gs.buyPermUpgrade('startCapacity').ok).toBe(true);
    expect(gs.buyPermUpgrade('turboSkill').ok).toBe(true);

    // Total invested: 2 + 4 + 5 + 6 + 4 + 7 = 28 Hype -> 3 remaining
    expect(gs.meta.hype).toBe(3);

    // 100% Free Respec refunds every single Hype point cleanly
    const respec = gs.respecPermUpgrades();
    expect(respec).toEqual({ ok: true, refunded: 28 });
    expect(gs.meta.hype).toBe(31);
    expect(gs.meta.permUpgrades.autoInteract).toBe(0);
    expect(gs.meta.permUpgrades.mobileBanking).toBe(0);
    expect(gs.meta.permUpgrades.turboSkill).toBe(0);
  });

  it('handles Gamba 5x drop, Turbo [Q] 3x active skill & cooldown, custom bot names and v1.4 save migration', () => {
    const storage = createMemoryStorage();
    // Simulate an existing v1.4 save without v2.0 fields
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        hype: 50,
        runNumber: 4,
        bestRunSpent: 500_000,
        permUpgrades: {
          billSize: 2,
          policeDelay: 1,
          startCapacity: 1,
          bots: 2,
          logisticsSpeed: 1,
          logisticsCapacity: 0,
        },
      }),
    );

    const gs = createGameState(storage);
    expect(gs.meta.version).toBe(2);
    expect(gs.meta.hype).toBe(50);
    expect(gs.meta.permUpgrades.billSize).toBe(2);
    expect(gs.meta.permUpgrades.autoInteract).toBe(0);
    expect(gs.meta.botNames[0]).toBe('Thomas');
    expect(gs.meta.introSeen).toBe(false);

    // Unlock Turbo Skill (startCapacity is already 1 from v1.4 save!)
    expect(gs.buyPermUpgrade('turboSkill').ok).toBe(true);
    gs.markIntroSeen();
    gs.setBotName(1, 'Huebi');

    gs.startNewRun();
    // Trigger both Gamba (5x) & Turbo (3x) -> 15x total spend multiplier!
    gs.triggerGambaDrop();
    expect(gs.activateTurboSkill().ok).toBe(true);
    expect(gs.activateTurboSkill().reason).toBe('cooldown');

    gs.pickupCash(5.0);
    const spend = gs.spendCashAtShop('kiosk', 1.0);
    // Kiosk base 50 €/s * 15x = 750 €/s (capped by carried cash which is 4.000 €)
    expect(spend.spent).toBeCloseTo(750, 4);

    // Tick 7 seconds -> Turbo expires, Gamba remains 3s, cooldown remains 18s
    gs.tickTimer(7.0);
    expect(gs.run.turboActiveTimer).toBe(0);
    expect(gs.run.gambaTimer).toBeCloseTo(3.0, 5);
    expect(gs.run.turboCooldown).toBeCloseTo(18.0, 5);

    // Trigger Victory & check Personal Best tracking
    const win = gs.spendBotCashAtShop('kiosk', GOAL_AMOUNT);
    expect(win.triggeredVictory).toBe(true);
    expect(gs.run.victoryIsNewPB).toBe(true);
    expect(gs.meta.bestVictorySeconds).toBeCloseTo(7.0, 5);

    // Reload verifies persistence of botNames, introSeen, and PB
    const reloaded = createGameState(storage);
    expect(reloaded.meta.introSeen).toBe(true);
    expect(reloaded.meta.botNames[1]).toBe('Huebi');
    expect(reloaded.meta.bestVictorySeconds).toBeCloseTo(7.0, 5);
  });

  it('safely recovers from corrupted localStorage data', () => {
    const storage = createMemoryStorage();
    storage.setItem(STORAGE_KEY, '{broken json!!!');

    const gs = createGameState(storage);
    expect(gs.meta.hype).toBe(0);
    expect(gs.meta.runNumber).toBe(1);
  });
});
