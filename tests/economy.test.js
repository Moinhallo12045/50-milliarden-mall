import { describe, expect, it } from 'vitest';
import {
  BASE_CARRY_CAPACITY,
  BASE_RUN_DURATION,
  BASE_WALK_SPEED,
  ESCALATOR_SPEED,
  GAMBA_MULTIPLIER,
  GOAL_AMOUNT,
  PERM_UPGRADES,
  SHOPS,
  TURBO_MULTIPLIER,
  calculateHype,
  calculateTotalInvestedHype,
  formatMoney,
  formatTimer,
  getActiveBoostMultiplier,
  getAutomationStats,
  getBillStyle,
  getBotStats,
  getEscalatorConveyorVz,
  getEscalatorState,
  getHighestUnlockedShop,
  getMaxCapacity,
  getNextLockedShop,
  getPermUpgradeCost,
  getRunDuration,
  getRunUpgradeCost,
  getShopSpendRate,
  getUpgradeCost,
  getWalkSpeed,
  isPermUpgradeUnlocked,
} from '../src/economy.js';

describe('economy formulas & balancing', () => {
  it('computes Hype exactly per CONCEPT.md formula floor(sqrt(spent / 1000))', () => {
    expect(calculateHype(0)).toBe(0);
    expect(calculateHype(999)).toBe(0);
    expect(calculateHype(1_000)).toBe(1);
    expect(calculateHype(10_000)).toBe(3);
    expect(calculateHype(1_000_000)).toBe(31);
    expect(calculateHype(1_000_000_000)).toBe(1_000);
    expect(calculateHype(GOAL_AMOUNT)).toBe(7_071);
  });

  it('computes exponential upgrade costs accurately', () => {
    expect(getUpgradeCost(100, 1.6, 0)).toBe(100);
    expect(getUpgradeCost(100, 1.6, 1)).toBe(160);
    expect(getUpgradeCost(100, 1.6, 2)).toBe(256);

    expect(getRunUpgradeCost('capacity', 0)).toBe(100);
    expect(getRunUpgradeCost('speed', 0)).toBe(150);
    expect(getRunUpgradeCost('checkout', 0)).toBe(200);

    expect(getPermUpgradeCost('billSize', 0)).toBe(5);
    expect(getPermUpgradeCost('policeDelay', 0)).toBe(3);
    expect(getPermUpgradeCost('startCapacity', 0)).toBe(4);
    expect(getPermUpgradeCost('bots', 0)).toBe(10);
  });

  it('scales carry capacity, walk speed, run duration and shop spend rate properly', () => {
    const basePerm = { billSize: 0, policeDelay: 0, startCapacity: 0, bots: 0 };
    const baseRun = { capacity: 0, speed: 0, checkout: 0 };

    expect(getRunDuration(basePerm)).toBe(BASE_RUN_DURATION);
    expect(BASE_RUN_DURATION).toBe(150);
    expect(getRunDuration({ ...basePerm, policeDelay: 3 })).toBe(225);

    expect(getMaxCapacity(basePerm, baseRun)).toBe(BASE_CARRY_CAPACITY);
    expect(getMaxCapacity({ ...basePerm, startCapacity: 2, billSize: 1 }, baseRun)).toBe(4_000);
    expect(getMaxCapacity(basePerm, { ...baseRun, capacity: 2 })).toBe(1_125);

    expect(getWalkSpeed(baseRun)).toBe(BASE_WALK_SPEED);
    expect(getWalkSpeed({ ...baseRun, speed: 2 })).toBeCloseTo(7.8, 5);
    expect(getWalkSpeed({ ...baseRun, speed: 99 })).toBeCloseTo(BASE_WALK_SPEED * 4, 5);

    expect(getShopSpendRate(SHOPS[0], baseRun)).toBe(50);
    expect(getShopSpendRate(SHOPS[0], { ...baseRun, checkout: 2 })).toBeCloseTo(78.125, 5);
  });

  it('tracks all 7 shops across Floor 1 (EG) and Floor 2 (OG)', () => {
    expect(SHOPS).toHaveLength(7);
    expect(SHOPS.filter((s) => s.floor === 1)).toHaveLength(4);
    expect(SHOPS.filter((s) => s.floor === 2)).toHaveLength(3);

    expect(getHighestUnlockedShop(0).id).toBe('kiosk');
    expect(getNextLockedShop(0).id).toBe('sneaker');
    expect(getHighestUnlockedShop(2_000).id).toBe('sneaker');
    expect(getHighestUnlockedShop(5_000_000).id).toBe('supercar');
    expect(getHighestUnlockedShop(5_000_000_000).id).toBe('space');
    expect(getNextLockedShop(5_000_000_000)).toBeNull();
  });

  it('scales bot stats and bill visuals smoothly', () => {
    const perm = { billSize: 3, policeDelay: 1, startCapacity: 2, bots: 2 };
    const run = { capacity: 2, speed: 2, checkout: 1 };
    const stats = getBotStats(perm, run, SHOPS[1]);

    expect(stats.maxCapacity).toBeCloseTo(getMaxCapacity(perm, run) * 0.65, 5);
    expect(stats.spendRate).toBeCloseTo(getShopSpendRate(SHOPS[1], run) * 0.65, 5);
    expect(getBillStyle(0).label).toBe('5 €');
    expect(getBillStyle(50).label).toBe('DIAMANT');
  });

  it('formats German money and timers clearly', () => {
    expect(formatMoney(0)).toBe('0 €');
    expect(formatMoney(500)).toBe('500 €');
    expect(formatMoney(50_000_000_000)).toBe('50,00 Mrd. €');
    expect(formatTimer(90)).toBe('01:30.0');
    expect(formatTimer(14.85)).toBe('00:14.8');
  });

  it('computes counter-directional escalator conveyor boost and resistance', () => {
    expect(getEscalatorConveyorVz('ground')).toBe(0);
    expect(getEscalatorConveyorVz('upper')).toBe(0);
    // Right escalator rides UP (toward -Z)
    expect(getEscalatorConveyorVz('rightRamp')).toBe(-ESCALATOR_SPEED);
    // Left escalator rides DOWN (toward +Z)
    expect(getEscalatorConveyorVz('leftRamp')).toBe(ESCALATOR_SPEED);

    expect(getEscalatorState('ground', -6)).toBeNull();
    // Standing still or riding WITH right escalator -> boost
    expect(getEscalatorState('rightRamp', 0)).toMatchObject({ direction: 'up', mode: 'boost', speedDelta: ESCALATOR_SPEED });
    expect(getEscalatorState('rightRamp', -6)).toMatchObject({ direction: 'up', mode: 'boost', speedDelta: ESCALATOR_SPEED });
    // Walking DOWN (+Z) against right UP escalator -> resistance
    expect(getEscalatorState('rightRamp', 6)).toMatchObject({ direction: 'up', mode: 'against', speedDelta: -ESCALATOR_SPEED });
    // Riding WITH left DOWN escalator (+Z) -> boost; walking UP (-Z) against it -> resistance
    expect(getEscalatorState('leftRamp', 6)).toMatchObject({ direction: 'down', mode: 'boost', speedDelta: ESCALATOR_SPEED });
    expect(getEscalatorState('leftRamp', -6)).toMatchObject({ direction: 'down', mode: 'against', speedDelta: -ESCALATOR_SPEED });
  });

  it('scales temporary conveyors/elevator with permanent logistics speed & capacity', () => {
    const basePerm = {
      billSize: 0,
      policeDelay: 0,
      startCapacity: 0,
      bots: 0,
      logisticsSpeed: 0,
      logisticsCapacity: 0,
    };
    const baseRun = { capacity: 0, speed: 0, checkout: 0, automation: 0 };

    // Level 0 inactive
    const lv0 = getAutomationStats(basePerm, baseRun, 10_000_000);
    expect(lv0.beltsActive).toBe(false);
    expect(lv0.elevatorActive).toBe(false);
    expect(lv0.throughputPerSec).toBe(0);

    // Level 1: EG belts only (caps to Floor 1 shop even if Floor 2 unlocked!)
    const lv1 = getAutomationStats(basePerm, { ...baseRun, automation: 1 }, 10_000_000);
    expect(lv1.beltsActive).toBe(true);
    expect(lv1.elevatorActive).toBe(false);
    expect(lv1.targetShop.id).toBe('gucci'); // highest EG shop
    expect(lv1.throughputPerSec).toBeCloseTo(50_000 * 0.45, 5);

    // Level 2: Elevator unlocks 1st Floor (OG) shops + auto-unload!
    const lv2 = getAutomationStats(basePerm, { ...baseRun, automation: 2 }, 10_000_000);
    expect(lv2.elevatorActive).toBe(true);
    expect(lv2.targetShop.id).toBe('supercar');
    expect(lv2.autoUnloadRate).toBeGreaterThan(0);

    // Permanent speed (+35%/lvl) and capacity (x2/lvl) scale throughput directly
    const boosted = getAutomationStats(
      { ...basePerm, logisticsSpeed: 2, logisticsCapacity: 3 },
      { ...baseRun, automation: 2 },
      10_000_000,
    );
    expect(boosted.speedMult).toBeCloseTo(1.7, 5);
    expect(boosted.capacityMult).toBe(8);
    expect(boosted.throughputPerSec).toBeCloseTo(lv2.throughputPerSec * 1.7 * 8, 2);
  });

  it('validates 2D skilltree prerequisites, invested Hype sum & Gamba/Turbo multipliers', () => {
    const empty = {
      autoInteract: 0,
      mobileBanking: 0,
      policeDelay: 0,
      billSize: 0,
      gambaDrops: 0,
      startCapacity: 0,
      turboSkill: 0,
      bots: 0,
      logisticsSpeed: 0,
      logisticsCapacity: 0,
    };

    // Root nodes are immediately unlocked, child nodes require their parent
    expect(isPermUpgradeUnlocked('autoInteract', empty)).toBe(true);
    expect(isPermUpgradeUnlocked('mobileBanking', empty)).toBe(false);
    expect(isPermUpgradeUnlocked('gambaDrops', empty)).toBe(false);
    expect(isPermUpgradeUnlocked('turboSkill', empty)).toBe(false);

    expect(isPermUpgradeUnlocked('mobileBanking', { ...empty, autoInteract: 1 })).toBe(true);
    expect(isPermUpgradeUnlocked('gambaDrops', { ...empty, billSize: 1 })).toBe(true);
    expect(isPermUpgradeUnlocked('turboSkill', { ...empty, startCapacity: 1 })).toBe(true);

    // Exact sum of invested Hype across multi-level & single-level perks
    const invested = calculateTotalInvestedHype({
      ...empty,
      autoInteract: 1, // 2
      mobileBanking: 1, // 4
      policeDelay: 2, // 3 + round(3*1.8)=5 => 8
    });
    expect(invested).toBe(
      PERM_UPGRADES.autoInteract.baseCost +
        PERM_UPGRADES.mobileBanking.baseCost +
        getPermUpgradeCost('policeDelay', 0) +
        getPermUpgradeCost('policeDelay', 1),
    );

    // Active Buff multipliers stack multiplicatively (5x Gamba * 3x Turbo = 15x)
    expect(getActiveBoostMultiplier({ gambaTimer: 0, turboActiveTimer: 0 })).toBe(1);
    expect(getActiveBoostMultiplier({ gambaTimer: 5, turboActiveTimer: 0 })).toBe(GAMBA_MULTIPLIER);
    expect(getActiveBoostMultiplier({ gambaTimer: 0, turboActiveTimer: 3 })).toBe(TURBO_MULTIPLIER);
    expect(getActiveBoostMultiplier({ gambaTimer: 5, turboActiveTimer: 3 })).toBe(
      GAMBA_MULTIPLIER * TURBO_MULTIPLIER,
    );

    const baseRun = { capacity: 0, speed: 0, checkout: 0, automation: 2 };
    const baseRate = getShopSpendRate(SHOPS[0], baseRun);
    const boostedRate = getShopSpendRate(SHOPS[0], baseRun, { gambaTimer: 4, turboActiveTimer: 2 });
    expect(boostedRate).toBeCloseTo(baseRate * 15, 5);
  });
});
