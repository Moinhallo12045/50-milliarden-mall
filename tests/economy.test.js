import { describe, expect, it } from 'vitest';
import {
  BASE_CARRY_CAPACITY,
  BASE_PICKUP_RATE,
  BASE_RUN_DURATION,
  BASE_WALK_SPEED,
  ESCALATOR_SPEED,
  GOLD_CASE_MULTIPLIER,
  GOAL_AMOUNT,
  PERM_UPGRADES,
  SHOPS,
  SLOT_OUTCOMES,
  TURBO_MULTIPLIER,
  calculateKronkorken,
  calculateMaxAffordableRunUpgrade,
  calculateTotalInvestedKronkorken,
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
  getPickupRate,
  getRunDuration,
  getRunUpgradeCost,
  getShopSpendRate,
  getSlotExpectedReturnRatio,
  getUpgradeCost,
  getWalkSpeed,
  isPermUpgradeUnlocked,
  rollSlotOutcome,
} from '../src/economy.js';

describe('economy formulas & v3.0 balancing', () => {
  it('computes Kronkorken accurately per floor(sqrt(spent / 1000))', () => {
    expect(calculateKronkorken(0)).toBe(0);
    expect(calculateKronkorken(999)).toBe(0);
    expect(calculateKronkorken(1_000)).toBe(1);
    expect(calculateKronkorken(10_000)).toBe(3);
    expect(calculateKronkorken(1_000_000)).toBe(31);
    expect(calculateKronkorken(1_000_000_000)).toBe(1_000);
    expect(calculateKronkorken(GOAL_AMOUNT)).toBe(7_071);
  });

  it('computes exponential upgrade costs including pickup upgrade', () => {
    expect(getUpgradeCost(100, 1.6, 0)).toBe(100);
    expect(getUpgradeCost(100, 1.6, 1)).toBe(160);
    expect(getUpgradeCost(100, 1.6, 2)).toBe(256);

    expect(getRunUpgradeCost('capacity', 0)).toBe(100);
    expect(getRunUpgradeCost('speed', 0)).toBe(150);
    expect(getRunUpgradeCost('checkout', 0)).toBe(200);
    expect(getRunUpgradeCost('automation', 0)).toBe(500);
    expect(getRunUpgradeCost('pickup', 0)).toBe(120);

    expect(getPermUpgradeCost('billSize', 0)).toBe(5);
    expect(getPermUpgradeCost('policeDelay', 0)).toBe(3);
    expect(getPermUpgradeCost('startCapacity', 0)).toBe(4);
    expect(getPermUpgradeCost('startPickup', 0)).toBe(4);
    expect(getPermUpgradeCost('startAutomation', 0)).toBe(8);
    expect(getPermUpgradeCost('bots', 0)).toBe(10);
  });

  it('scales carry capacity, fixed pickup rate X/s, walk speed & Start-Levels from Skilltree', () => {
    const basePerm = {
      billSize: 0,
      policeDelay: 0,
      startCapacity: 0,
      startSpeed: 0,
      startCheckout: 0,
      startPickup: 0,
      startAutomation: 0,
      bots: 0,
    };
    const baseRun = { capacity: 0, speed: 0, checkout: 0, automation: 0, pickup: 0 };

    expect(getRunDuration(basePerm)).toBe(BASE_RUN_DURATION);
    expect(getRunDuration({ ...basePerm, policeDelay: 3 })).toBe(225);

    expect(getMaxCapacity(basePerm, baseRun)).toBe(BASE_CARRY_CAPACITY);
    expect(getMaxCapacity({ ...basePerm, startCapacity: 2, billSize: 1 }, baseRun)).toBe(4_000);
    expect(getMaxCapacity(basePerm, { ...baseRun, capacity: 2 })).toBe(1_125);

    // Feste Aufhebe-Rate X HT/s: unabhängig von Kapazität, skaliert mit Schein-Größe & Aufhebe-Upgrades!
    expect(getPickupRate(basePerm, baseRun)).toBe(BASE_PICKUP_RATE);
    expect(getPickupRate(basePerm, { ...baseRun, capacity: 5 })).toBe(BASE_PICKUP_RATE);
    expect(getPickupRate({ ...basePerm, billSize: 1, startPickup: 1 }, { ...baseRun, pickup: 1 })).toBeCloseTo(
      BASE_PICKUP_RATE * 2 * Math.pow(1.6, 2),
      4,
    );

    // Start-Speed & Start-Checkout aus dem Skilltree greifen sofort ab Run-Start!
    expect(getWalkSpeed(baseRun, basePerm)).toBe(BASE_WALK_SPEED);
    expect(getWalkSpeed(baseRun, { ...basePerm, startSpeed: 2 })).toBeCloseTo(7.8, 5);
    expect(getShopSpendRate(SHOPS[0], baseRun, null, { ...basePerm, startCheckout: 2 })).toBeCloseTo(
      78.125,
      5,
    );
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

  it('scales bot stats, bill visuals & Huebenthaler formatting cleanly', () => {
    const perm = { billSize: 3, policeDelay: 1, startCapacity: 2, bots: 2 };
    const run = { capacity: 2, speed: 2, checkout: 1, pickup: 0 };
    const stats = getBotStats(perm, run, SHOPS[1]);

    expect(stats.maxCapacity).toBeCloseTo(getMaxCapacity(perm, run) * 0.65, 5);
    expect(stats.spendRate).toBeCloseTo(getShopSpendRate(SHOPS[1], run, null, perm) * 0.65, 5);
    expect(getBillStyle(0).label).toBe('5');
    expect(getBillStyle(50).label).toBe('DIAMANT');

    expect(formatMoney(0)).toBe('0 HT');
    expect(formatMoney(500)).toBe('500 HT');
    expect(formatMoney(50_000_000_000)).toBe('50,00 Mrd. HT');
    expect(formatTimer(90)).toBe('01:30.0');
  });

  it('computes counter-directional escalator boost and resistance', () => {
    expect(getEscalatorConveyorVz('ground')).toBe(0);
    expect(getEscalatorConveyorVz('rightRamp')).toBe(-ESCALATOR_SPEED);
    expect(getEscalatorConveyorVz('leftRamp')).toBe(ESCALATOR_SPEED);

    expect(getEscalatorState('rightRamp', 0)).toMatchObject({ direction: 'up', mode: 'boost' });
    expect(getEscalatorState('rightRamp', 6)).toMatchObject({ direction: 'up', mode: 'against' });
    expect(getEscalatorState('leftRamp', 6)).toMatchObject({ direction: 'down', mode: 'boost' });
  });

  it('supports 4-stage automation progression (Lv.0 Manual -> Lv.1-2 Partial Unload Only -> Lv.3+ Full-Auto)', () => {
    const basePerm = {
      billSize: 0,
      policeDelay: 0,
      startCapacity: 0,
      startAutomation: 0,
      bots: 0,
      logisticsSpeed: 0,
      logisticsCapacity: 0,
    };
    const baseRun = { capacity: 0, speed: 0, checkout: 0, automation: 0, pickup: 0 };

    // Lv. 0: Alles selbst machen
    const st0 = getAutomationStats(basePerm, baseRun, 10_000_000);
    expect(st0.beltsActive).toBe(false);
    expect(st0.elevatorActive).toBe(false);
    expect(st0.fullAutoActive).toBe(false);
    expect(st0.throughputPerSec).toBe(0);
    expect(st0.beltUnloadRate).toBe(0);
    expect(st0.autoUnloadRate).toBe(0);

    // Lv. 1: Teilautomatik (EG-Fließbänder mit Einwurf -> KEIN passiver Van-Durchsatz!)
    const st1 = getAutomationStats(basePerm, { ...baseRun, automation: 1 }, 10_000_000);
    expect(st1.beltsActive).toBe(true);
    expect(st1.elevatorActive).toBe(false);
    expect(st1.fullAutoActive).toBe(false);
    expect(st1.throughputPerSec).toBe(0);
    expect(st1.beltUnloadRate).toBeGreaterThan(0);
    expect(st1.autoUnloadRate).toBe(0);
    expect(st1.targetShop.id).toBe('gucci');

    // Lv. 2: Teilautomatik (+ 1.-OG-Aufzug & OG-Bänder -> weiterhin KEIN passiver Van-Durchsatz!)
    const st2 = getAutomationStats(basePerm, { ...baseRun, automation: 2 }, 10_000_000);
    expect(st2.elevatorActive).toBe(true);
    expect(st2.fullAutoActive).toBe(false);
    expect(st2.throughputPerSec).toBe(0);
    expect(st2.beltUnloadRate).toBeGreaterThan(st1.beltUnloadRate);
    expect(st2.autoUnloadRate).toBe(st2.beltUnloadRate);
    expect(st2.targetShop.id).toBe('supercar');

    // Lv. 3+: Echte Vollautomatik direkt ab Van (Rohrpost & Drohnen!)
    const st3 = getAutomationStats({ ...basePerm, startAutomation: 3 }, baseRun, 10_000_000);
    expect(st3.fullAutoActive).toBe(true);
    expect(st3.throughputPerSec).toBeGreaterThan(0);
  });

  it('validates 14-node Kronkorken skilltree, MAX-buy calculator, Goldkoffer/Turbo & positive Slotmachine EV', () => {
    const empty = Object.fromEntries(Object.keys(PERM_UPGRADES).map((k) => [k, 0]));

    expect(isPermUpgradeUnlocked('autoInteract', empty)).toBe(true);
    expect(isPermUpgradeUnlocked('mobileBanking', empty)).toBe(false);
    expect(isPermUpgradeUnlocked('goldCaseDrops', empty)).toBe(false);
    expect(isPermUpgradeUnlocked('turboSkill', empty)).toBe(false);

    expect(isPermUpgradeUnlocked('mobileBanking', { ...empty, autoInteract: 1 })).toBe(true);
    expect(isPermUpgradeUnlocked('goldCaseDrops', { ...empty, billSize: 1 })).toBe(true);
    expect(isPermUpgradeUnlocked('turboSkill', { ...empty, startCapacity: 1 })).toBe(true);

    const invested = calculateTotalInvestedKronkorken({
      ...empty,
      autoInteract: 1, // 2
      mobileBanking: 1, // 4
      policeDelay: 2, // 3 + 5 = 8
    });
    expect(invested).toBe(14);

    // Goldkoffer 5x + Turbo 3x = 15x
    expect(getActiveBoostMultiplier({ goldCaseTimer: 5, turboActiveTimer: 3 })).toBe(
      GOLD_CASE_MULTIPLIER * TURBO_MULTIPLIER,
    );

    // MAX-Kauf berechnet exakte Anzahl & Gesamtkosten (100 + 160 + 256 = 516)
    expect(calculateMaxAffordableRunUpgrade('capacity', 0, 520)).toEqual({
      count: 3,
      totalCost: 516,
    });

    // Geheime Slotmachine hat echte Short-Term-Loss-Nieten (0x), aber > 100 % positive Auszahlungsquote!
    expect(SLOT_OUTCOMES.some((o) => o.cashbackMult === 0)).toBe(true);
    expect(getSlotExpectedReturnRatio()).toBeGreaterThan(1.2);
    expect(rollSlotOutcome(0.05).cashbackMult).toBe(0); // Niete
    expect(rollSlotOutcome(0.99).cashbackMult).toBe(6.0); // SPEZI-SEVEN!
  });
});
