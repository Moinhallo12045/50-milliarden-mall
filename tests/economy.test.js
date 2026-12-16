import { describe, expect, it } from 'vitest';
import {
  BASE_CARRY_CAPACITY,
  BASE_PICKUP_RATE,
  BASE_RUN_DURATION,
  BASE_WALK_SPEED,
  CASHBACK_UPGRADE_IDS,
  ESCALATOR_SPEED,
  GOLD_CASE_MULTIPLIER,
  GOAL_AMOUNT,
  PERM_UPGRADES,
  SHOPS,
  SLOT_OUTCOMES,
  TURBO_MULTIPLIER,
  calculateKronkorken,
  calculateMaxAffordableUpgrade,
  calculateTotalInvested,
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
  getShopSpendRate,
  getSlotExpectedReturnRatio,
  getUpgradeCost,
  getWalkSpeed,
  isPermUpgradeUnlocked,
  rollSlotOutcome,
} from '../src/economy.js';

describe('economy formulas & v3.5 unified dual-currency skilltree', () => {
  it('computes Kronkorken accurately per floor(sqrt(spent / 1000))', () => {
    expect(calculateKronkorken(0)).toBe(0);
    expect(calculateKronkorken(999)).toBe(0);
    expect(calculateKronkorken(1_000)).toBe(1);
    expect(calculateKronkorken(10_000)).toBe(3);
    expect(calculateKronkorken(1_000_000)).toBe(31);
    expect(calculateKronkorken(1_000_000_000)).toBe(1_000);
    expect(calculateKronkorken(GOAL_AMOUNT)).toBe(7_071);
  });

  it('computes exponential upgrade costs across all 14 unified nodes (5 Cashback + 9 Kronkorken)', () => {
    expect(Object.keys(PERM_UPGRADES)).toHaveLength(14);
    expect(CASHBACK_UPGRADE_IDS).toEqual(['capacity', 'speed', 'checkout', 'automation', 'pickup']);

    expect(getUpgradeCost(120, 2.15, 0)).toBe(120);
    expect(getUpgradeCost(120, 2.15, 1)).toBe(258);
    expect(getUpgradeCost(120, 2.15, 2)).toBe(555);

    // 5 permanente Cashback-Basis-Knoten (ausbalanciert für Langzeit-Progression)
    expect(PERM_UPGRADES.capacity.currency).toBe('cashback');
    expect(getPermUpgradeCost('capacity', 0)).toBe(120);
    expect(getPermUpgradeCost('speed', 0)).toBe(180);
    expect(getPermUpgradeCost('checkout', 0)).toBe(250);
    expect(getPermUpgradeCost('automation', 0)).toBe(1_200);
    expect(getPermUpgradeCost('pickup', 0)).toBe(140);

    // 9 Kronkorken-Perks & Crew
    expect(PERM_UPGRADES.billSize.currency).toBe('kronkorken');
    expect(getPermUpgradeCost('billSize', 0)).toBe(5);
    expect(getPermUpgradeCost('policeDelay', 0)).toBe(3);
    expect(getPermUpgradeCost('bots', 0)).toBe(10);
  });

  it('scales carry capacity, fixed pickup rate X/s, walk speed & checkout directly from unified permUpgrades', () => {
    const basePerm = Object.fromEntries(Object.keys(PERM_UPGRADES).map((k) => [k, 0]));

    expect(getRunDuration(basePerm)).toBe(BASE_RUN_DURATION);
    expect(getRunDuration({ ...basePerm, policeDelay: 3 })).toBe(225);

    expect(getMaxCapacity(basePerm)).toBe(BASE_CARRY_CAPACITY);
    expect(getMaxCapacity({ ...basePerm, capacity: 2, billSize: 1 })).toBeCloseTo(
      BASE_CARRY_CAPACITY * Math.pow(1.38, 2) * 2,
      4,
    );

    // Feste Aufhebe-Rate X HT/s: unabhängig von Kapazität, skaliert mit Schein-Größe & Aufhebe-Tempo!
    expect(getPickupRate(basePerm)).toBe(BASE_PICKUP_RATE);
    expect(getPickupRate({ ...basePerm, capacity: 5 })).toBe(BASE_PICKUP_RATE);
    expect(getPickupRate({ ...basePerm, billSize: 1, pickup: 2 })).toBeCloseTo(
      BASE_PICKUP_RATE * 2 * Math.pow(1.42, 2),
      4,
    );

    expect(getWalkSpeed(basePerm)).toBe(BASE_WALK_SPEED);
    expect(getWalkSpeed({ ...basePerm, speed: 2 })).toBeCloseTo(7.44, 5);
    expect(getShopSpendRate(SHOPS[0], { ...basePerm, checkout: 2 })).toBeCloseTo(
      40 * 1.4,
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
    const perm = { billSize: 3, policeDelay: 1, capacity: 2, speed: 2, checkout: 1, pickup: 0, bots: 2 };
    const stats = getBotStats(perm, SHOPS[1]);

    expect(stats.maxCapacity).toBeCloseTo(getMaxCapacity(perm) * 0.65, 5);
    expect(stats.spendRate).toBeCloseTo(getShopSpendRate(SHOPS[1], perm) * 0.65, 5);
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

  it('supports 4-stage permanent automation progression (Lv.0 Manual -> Lv.1-2 Partial -> Lv.3+ Full-Auto)', () => {
    const basePerm = Object.fromEntries(Object.keys(PERM_UPGRADES).map((k) => [k, 0]));

    // Lv. 0: Alles selbst machen
    const st0 = getAutomationStats(basePerm, 10_000_000);
    expect(st0.beltsActive).toBe(false);
    expect(st0.elevatorActive).toBe(false);
    expect(st0.fullAutoActive).toBe(false);
    expect(st0.throughputPerSec).toBe(0);
    expect(st0.beltUnloadRate).toBe(0);
    expect(st0.autoUnloadRate).toBe(0);

    // Lv. 1: Teilautomatik (EG-Fließbänder mit Einwurf -> KEIN passiver Van-Durchsatz!)
    const st1 = getAutomationStats({ ...basePerm, automation: 1 }, 10_000_000);
    expect(st1.beltsActive).toBe(true);
    expect(st1.elevatorActive).toBe(false);
    expect(st1.fullAutoActive).toBe(false);
    expect(st1.throughputPerSec).toBe(0);
    expect(st1.beltUnloadRate).toBeGreaterThan(0);
    expect(st1.autoUnloadRate).toBe(0);
    expect(st1.targetShop.id).toBe('gucci');

    // Lv. 2: Teilautomatik (+ 1.-OG-Aufzug & OG-Bänder -> weiterhin KEIN passiver Van-Durchsatz!)
    const st2 = getAutomationStats({ ...basePerm, automation: 2 }, 10_000_000);
    expect(st2.elevatorActive).toBe(true);
    expect(st2.fullAutoActive).toBe(false);
    expect(st2.throughputPerSec).toBe(0);
    expect(st2.beltUnloadRate).toBeGreaterThan(st1.beltUnloadRate);
    expect(st2.autoUnloadRate).toBe(st2.beltUnloadRate);
    expect(st2.targetShop.id).toBe('supercar');

    // Lv. 3+: Echte Vollautomatik direkt ab Van (Rohrpost & Drohnen!)
    const st3 = getAutomationStats({ ...basePerm, automation: 3 }, 10_000_000);
    expect(st3.fullAutoActive).toBe(true);
    expect(st3.throughputPerSec).toBeGreaterThan(0);
  });

  it('validates unified 14-node skilltree prerequisites, dual-currency respec, MAX-buy & positive Slotmachine EV', () => {
    const empty = Object.fromEntries(Object.keys(PERM_UPGRADES).map((k) => [k, 0]));

    expect(isPermUpgradeUnlocked('autoInteract', empty)).toBe(true);
    expect(isPermUpgradeUnlocked('mobileBanking', empty)).toBe(false);
    expect(isPermUpgradeUnlocked('goldCaseDrops', empty)).toBe(false);
    expect(isPermUpgradeUnlocked('turboSkill', empty)).toBe(false);
    expect(isPermUpgradeUnlocked('logisticsSpeed', empty)).toBe(false);
    expect(isPermUpgradeUnlocked('logisticsCapacity', empty)).toBe(false);

    expect(isPermUpgradeUnlocked('mobileBanking', { ...empty, autoInteract: 1 })).toBe(true);
    expect(isPermUpgradeUnlocked('goldCaseDrops', { ...empty, billSize: 1 })).toBe(true);
    expect(isPermUpgradeUnlocked('turboSkill', { ...empty, capacity: 1 })).toBe(true);
    expect(isPermUpgradeUnlocked('logisticsSpeed', { ...empty, automation: 1 })).toBe(true);
    expect(isPermUpgradeUnlocked('logisticsCapacity', { ...empty, automation: 1 })).toBe(true);

    const invested = calculateTotalInvested({
      ...empty,
      capacity: 2, // 120 + 258 = 378 Cashback
      autoInteract: 1, // 2 KK
      mobileBanking: 1, // 4 KK
      policeDelay: 2, // 3 + 6 = 9 KK
    });
    expect(invested).toEqual({ kronkorken: 15, cashback: 378 });

    // Goldkoffer 5x + Turbo 3x = 15x
    expect(getActiveBoostMultiplier({ goldCaseTimer: 5, turboActiveTimer: 3 })).toBe(
      GOLD_CASE_MULTIPLIER * TURBO_MULTIPLIER,
    );

    // MAX-Kauf berechnet exakte Anzahl & Gesamtkosten (120 + 258 + 555 = 933)
    expect(calculateMaxAffordableUpgrade('capacity', 0, 950)).toEqual({
      count: 3,
      totalCost: 933,
    });

    // Geheime Slotmachine hat echte Short-Term-Loss-Nieten (0x), aber > 100 % positive Auszahlungsquote!
    expect(SLOT_OUTCOMES.some((o) => o.cashbackMult === 0)).toBe(true);
    expect(getSlotExpectedReturnRatio()).toBeGreaterThan(1.2);
    expect(rollSlotOutcome(0.05).cashbackMult).toBe(0); // Niete
    expect(rollSlotOutcome(0.99).cashbackMult).toBe(6.0); // SPEZI-SEVEN!
  });
});
