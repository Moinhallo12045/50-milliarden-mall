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

  it('safely recovers from corrupted localStorage data', () => {
    const storage = createMemoryStorage();
    storage.setItem(STORAGE_KEY, '{broken json!!!');

    const gs = createGameState(storage);
    expect(gs.meta.hype).toBe(0);
    expect(gs.meta.runNumber).toBe(1);
  });
});
