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
  PERM_UPGRADE_IDS,
  SHOPS,
  SKILLTREE_STAGE,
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
  getCashbackRate,
  getCheckoutMultiplier,
  getEffectiveBillTier,
  getEscalatorConveyorVz,
  getEscalatorSpeed,
  getEscalatorState,
  getGoldCaseConfig,
  getHighestUnlockedShop,
  getMaxCapacity,
  getNextLockedShop,
  getPermUpgradeCost,
  getPickupRate,
  getRunDuration,
  getShopSpendRate,
  getSkillNodeDepth,
  getSlotExpectedReturnRatio,
  getSprintMultiplier,
  getThomasBreakDuration,
  getTotalBotCount,
  getTurboConfig,
  getUpgradeCost,
  getWalkSpeed,
  isPermUpgradeUnlocked,
  rollSlotOutcome,
} from '../src/economy.js';

function evalCubicBezier(p0, p1, p2, p3, t) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return {
    x: mt2 * mt * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t2 * t * p3.x,
    y: mt2 * mt * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t2 * t * p3.y,
  };
}

function segmentsIntersect(a, b, c, d) {
  const cross = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  const d1 = cross(c, d, a);
  const d2 = cross(c, d, b);
  const d3 = cross(a, b, c);
  const d4 = cross(a, b, d);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

describe('economy formulas & deep 34-node skilltree', () => {
  it('computes Kronkorken accurately per floor(sqrt(spent / 1000))', () => {
    expect(calculateKronkorken(0)).toBe(0);
    expect(calculateKronkorken(999)).toBe(0);
    expect(calculateKronkorken(1_000)).toBe(1);
    expect(calculateKronkorken(10_000)).toBe(3);
    expect(calculateKronkorken(1_000_000)).toBe(31);
    expect(calculateKronkorken(1_000_000_000)).toBe(1_000);
    expect(calculateKronkorken(GOAL_AMOUNT)).toBe(7_071);
  });

  it('defines a deep 4-to-5-tier skilltree (34 nodes, 4 roots, max Lv. <= 5 per node)', () => {
    expect(PERM_UPGRADE_IDS).toHaveLength(34);

    const roots = PERM_UPGRADE_IDS.filter((id) => PERM_UPGRADES[id].parentId === null);
    expect(roots.sort()).toEqual(['capacity', 'checkout', 'conveyorEG', 'speed']);
    for (const rootId of roots) {
      expect(PERM_UPGRADES[rootId].currency).toBe('cashback');
    }

    let maxDepth = 0;
    const branchMaxDepth = { comfort: 0, cash: 0, active: 0, automation: 0 };
    for (const id of PERM_UPGRADE_IDS) {
      const def = PERM_UPGRADES[id];
      expect(def.maxLevel).toBeGreaterThanOrEqual(1);
      expect(def.maxLevel).toBeLessThanOrEqual(5);
      if (def.parentId) {
        expect(PERM_UPGRADES[def.parentId]).toBeDefined();
      }
      const depth = getSkillNodeDepth(id);
      expect(depth).toBe(def.tier);
      maxDepth = Math.max(maxDepth, depth);
      branchMaxDepth[def.branch] = Math.max(branchMaxDepth[def.branch], depth);
    }

    expect(maxDepth).toBe(5);
    expect(branchMaxDepth.comfort).toBe(5);
    expect(branchMaxDepth.automation).toBe(5);
    expect(branchMaxDepth.cash).toBe(4);
    expect(branchMaxDepth.active).toBe(4);

    expect(getUpgradeCost(50, 2.2, 0)).toBe(50);
    expect(getUpgradeCost(50, 2.2, 1)).toBe(110);
    expect(getUpgradeCost(50, 2.2, 2)).toBe(242);
  });

  it('guarantees zero node overlaps, zero core overlaps, zero curve pass-throughs & zero line crossings on the virtual stage', () => {
    const hw = SKILLTREE_STAGE.nodeWidth / 2;
    const hh = SKILLTREE_STAGE.nodeHeight / 2;
    const pad = 8;

    // 1. Jeder Knoten bleibt mit Sicherheitsrand innerhalb der Bühne & kollidiert nicht mit dem Kern
    for (const id of PERM_UPGRADE_IDS) {
      const n = PERM_UPGRADES[id];
      expect(n.x - hw).toBeGreaterThanOrEqual(20);
      expect(n.x + hw).toBeLessThanOrEqual(SKILLTREE_STAGE.width - 20);
      expect(n.y - hh).toBeGreaterThanOrEqual(60);
      expect(n.y + hh).toBeLessThanOrEqual(SKILLTREE_STAGE.height - 20);

      const coreDist = Math.hypot(n.x - SKILLTREE_STAGE.coreX, n.y - SKILLTREE_STAGE.coreY);
      expect(coreDist).toBeGreaterThan(SKILLTREE_STAGE.coreRadius + 60);
    }

    // 2. Keine paarweise Überlappung (inkl. Pufferabstand für Hover-Scale)
    for (let i = 0; i < PERM_UPGRADE_IDS.length; i++) {
      const a = PERM_UPGRADES[PERM_UPGRADE_IDS[i]];
      for (let j = i + 1; j < PERM_UPGRADE_IDS.length; j++) {
        const b = PERM_UPGRADES[PERM_UPGRADE_IDS[j]];
        const overlapX = Math.abs(a.x - b.x) < SKILLTREE_STAGE.nodeWidth + pad;
        const overlapY = Math.abs(a.y - b.y) < SKILLTREE_STAGE.nodeHeight + pad;
        expect(overlapX && overlapY, `Overlap between ${a.id} and ${b.id}`).toBe(false);
      }
    }

    // 3. Keine Bézier-Verbindung läuft durch einen fremden Knoten und keine zwei Kurven kreuzen sich
    const edges = PERM_UPGRADE_IDS.map((id) => {
      const def = PERM_UPGRADES[id];
      const p0 = def.parentId
        ? { x: PERM_UPGRADES[def.parentId].x, y: PERM_UPGRADES[def.parentId].y }
        : { x: SKILLTREE_STAGE.coreX, y: SKILLTREE_STAGE.coreY };
      const p3 = { x: def.x, y: def.y };
      const midX = (p0.x + p3.x) / 2;
      const p1 = { x: midX, y: p0.y };
      const p2 = { x: midX, y: p3.y };
      const samples = [];
      for (let s = 0; s <= 24; s++) {
        samples.push(evalCubicBezier(p0, p1, p2, p3, s / 24));
      }
      return { id, parentId: def.parentId, samples };
    });

    for (const edge of edges) {
      for (const otherId of PERM_UPGRADE_IDS) {
        if (otherId === edge.id || otherId === edge.parentId) continue;
        const n = PERM_UPGRADES[otherId];
        for (const pt of edge.samples) {
          const hits = Math.abs(pt.x - n.x) < hw + 2 && Math.abs(pt.y - n.y) < hh + 2;
          expect(hits, `Edge ${edge.parentId ?? 'core'}->${edge.id} passes through ${otherId}`).toBe(false);
        }
      }
    }

    for (let i = 0; i < edges.length; i++) {
      for (let j = i + 1; j < edges.length; j++) {
        const e1 = edges[i];
        const e2 = edges[j];
        // Kanten mit gemeinsamem Start-/Endpunkt treffen sich nur am Knoten selbst
        const shareEndpoint =
          e1.parentId === e2.parentId || e1.id === e2.parentId || e2.id === e1.parentId;
        const startIdx = shareEndpoint ? 3 : 0;
        const endIdx = shareEndpoint ? e1.samples.length - 4 : e1.samples.length - 1;
        for (let a = startIdx; a < endIdx; a++) {
          for (let b = startIdx; b < endIdx; b++) {
            const crosses = segmentsIntersect(
              e1.samples[a],
              e1.samples[a + 1],
              e2.samples[b],
              e2.samples[b + 1],
            );
            expect(crosses, `Edge crossing between ${e1.id} and ${e2.id}`).toBe(false);
          }
        }
      }
    }
  });

  it('scales carry capacity, pickup, walk/sprint/escalator speed, cashback, checkout & active buffs across tiers', () => {
    const basePerm = Object.fromEntries(PERM_UPGRADE_IDS.map((k) => [k, 0]));

    expect(getRunDuration(basePerm)).toBe(BASE_RUN_DURATION);
    expect(getRunDuration({ ...basePerm, policeDelay: 2, trafficJam: 1, mallPhantom: 1 })).toBe(
      150 + 70 + 55 + 60,
    );

    expect(getCashbackRate(basePerm)).toBeCloseTo(0.1, 5);
    expect(getCashbackRate({ ...basePerm, cashbackCard: 3, blackCard: 1 })).toBeCloseTo(0.2, 5);

    expect(getMaxCapacity(basePerm)).toBe(BASE_CARRY_CAPACITY);
    expect(
      getMaxCapacity({ ...basePerm, capacity: 2, moneyTrolley: 1, billSize: 1, vipBills: 1 }),
    ).toBeCloseTo(BASE_CARRY_CAPACITY * Math.pow(1.5, 2) * 2.1 * 2 * 4, 4);

    // Aufhebe-Rate skaliert mit Greifer, Saug-Greifer, Hubwagen, Goldene Hände & Scheinen
    expect(getPickupRate(basePerm)).toBe(BASE_PICKUP_RATE);
    expect(getPickupRate({ ...basePerm, capacity: 5 })).toBe(BASE_PICKUP_RATE);
    expect(getPickupRate({ ...basePerm, billSize: 1, pickup: 2, bulkScoop: 1 })).toBeCloseTo(
      BASE_PICKUP_RATE * 2 * Math.pow(1.55, 2) * 2.4,
      4,
    );

    expect(getWalkSpeed(basePerm)).toBe(BASE_WALK_SPEED);
    expect(getWalkSpeed({ ...basePerm, speed: 2 })).toBeCloseTo(BASE_WALK_SPEED * 1.3, 5);
    expect(getSprintMultiplier({ ...basePerm, sprintShoes: 2, mallPhantom: 1 })).toBeCloseTo(
      1.48 + 0.2 + 0.12,
      5,
    );
    expect(getEscalatorSpeed(basePerm)).toBe(ESCALATOR_SPEED);
    expect(getEscalatorSpeed({ ...basePerm, escalatorExpress: 1 })).toBeCloseTo(
      ESCALATOR_SPEED * 1.65,
      5,
    );

    expect(
      getCheckoutMultiplier({ ...basePerm, checkout: 2, expressScanner: 1, vipCheckout: 1, blackCard: 1 }),
    ).toBeCloseTo(1 + 0.5 + 0.4 + 0.8 + 0.5, 5);
    expect(getShopSpendRate(SHOPS[0], { ...basePerm, checkout: 2 })).toBeCloseTo(40 * 1.5, 5);

    // Goldkoffer-Magnet & Turbo-Overclock
    expect(getGoldCaseConfig(basePerm).duration).toBe(10);
    expect(getGoldCaseConfig({ ...basePerm, goldCaseMagnet: 1 })).toMatchObject({
      duration: 14,
      spawnMinSec: 14,
      spawnMaxSec: 22,
      pickupRadius: 3.8,
    });
    expect(getTurboConfig(basePerm)).toEqual({ duration: 6, multiplier: 3, cooldown: 25 });
    expect(getTurboConfig({ ...basePerm, turboOverclock: 2 })).toEqual({
      duration: 10,
      multiplier: 4,
      cooldown: 17,
    });
    expect(
      getActiveBoostMultiplier(
        { goldCaseTimer: 5, turboActiveTimer: 3 },
        { ...basePerm, turboOverclock: 2 },
      ),
    ).toBe(GOLD_CASE_MULTIPLIER * 4);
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

  it('scales bot count, Spezi fuel efficiency, bill tiers & Huebenthaler formatting cleanly', () => {
    const perm = {
      billSize: 3,
      vipBills: 2,
      capacity: 2,
      speed: 2,
      checkout: 1,
      pickup: 0,
      bots: 4,
      crewExpansion: 2,
      speziFuel: 2,
    };
    expect(getTotalBotCount(perm)).toBe(8);
    expect(getThomasBreakDuration(perm)).toBeCloseTo(1.8, 5);

    const stats = getBotStats(perm, SHOPS[1]);
    expect(stats.maxCapacity).toBeCloseTo(getMaxCapacity(perm) * 0.65 * 1.5, 5);
    expect(stats.spendRate).toBeCloseTo(getShopSpendRate(SHOPS[1], perm) * 0.65 * 1.5, 5);

    expect(getEffectiveBillTier(perm)).toBe(5);
    expect(getBillStyle(0).label).toBe('5');
    expect(getBillStyle(50).label).toBe('PLATIN');

    expect(formatMoney(0)).toBe('0 HT');
    expect(formatMoney(500)).toBe('500 HT');
    expect(formatMoney(50_000_000_000)).toBe('50,00 Mrd. HT');
    expect(formatTimer(90)).toBe('01:30.0');
  });

  it('computes counter-directional escalator boost and resistance', () => {
    expect(getEscalatorConveyorVz('ground')).toBe(0);
    expect(getEscalatorConveyorVz('rightRamp')).toBe(-ESCALATOR_SPEED);
    expect(getEscalatorConveyorVz('leftRamp')).toBe(ESCALATOR_SPEED);
    expect(getEscalatorConveyorVz('rightRamp', { escalatorExpress: 1 })).toBeCloseTo(
      -ESCALATOR_SPEED * 1.65,
      5,
    );

    expect(getEscalatorState('rightRamp', 0)).toMatchObject({ direction: 'up', mode: 'boost' });
    expect(getEscalatorState('rightRamp', 6)).toMatchObject({ direction: 'up', mode: 'against' });
    expect(getEscalatorState('leftRamp', 6)).toMatchObject({ direction: 'down', mode: 'boost' });
  });

  it('supports distinct milestone automation progression (conveyorEG -> moneyElevator -> fullAutomation -> quantumLogistics)', () => {
    const basePerm = Object.fromEntries(PERM_UPGRADE_IDS.map((k) => [k, 0]));

    const st0 = getAutomationStats(basePerm, 10_000_000);
    expect(st0.beltsActive).toBe(false);
    expect(st0.elevatorActive).toBe(false);
    expect(st0.fullAutoActive).toBe(false);
    expect(st0.throughputPerSec).toBe(0);

    const st1 = getAutomationStats({ ...basePerm, conveyorEG: 1 }, 10_000_000);
    expect(st1.beltsActive).toBe(true);
    expect(st1.elevatorActive).toBe(false);
    expect(st1.fullAutoActive).toBe(false);
    expect(st1.throughputPerSec).toBe(0);
    expect(st1.beltUnloadRate).toBeGreaterThan(0);
    expect(st1.targetShop.id).toBe('gucci');

    const st2 = getAutomationStats({ ...basePerm, conveyorEG: 1, moneyElevator: 1 }, 10_000_000);
    expect(st2.elevatorActive).toBe(true);
    expect(st2.fullAutoActive).toBe(false);
    expect(st2.throughputPerSec).toBe(0);
    expect(st2.autoUnloadRate).toBe(st2.beltUnloadRate);
    expect(st2.targetShop.id).toBe('supercar');

    const st3 = getAutomationStats(
      { ...basePerm, conveyorEG: 1, moneyElevator: 1, fullAutomation: 1 },
      10_000_000,
    );
    expect(st3.fullAutoActive).toBe(true);
    expect(st3.throughputPerSec).toBeGreaterThan(0);
    expect(st3.tierRampSec).toBe(1.0);

    const stQuantum = getAutomationStats(
      {
        ...basePerm,
        conveyorEG: 1,
        moneyElevator: 1,
        fullAutomation: 1,
        logisticsCapacity: 5,
        quantumLogistics: 1,
      },
      10_000_000,
    );
    expect(stQuantum.quantumActive).toBe(true);
    expect(stQuantum.tierRampSec).toBe(0.5);
    expect(stQuantum.throughputPerSec).toBeGreaterThan(st3.throughputPerSec);
  });

  it('validates deep prerequisite chains, dual-currency respec, MAX-buy & positive Slotmachine EV', () => {
    const empty = Object.fromEntries(PERM_UPGRADE_IDS.map((k) => [k, 0]));

    expect(isPermUpgradeUnlocked('speed', empty)).toBe(true);
    expect(isPermUpgradeUnlocked('autoInteract', empty)).toBe(false);
    expect(isPermUpgradeUnlocked('mobileBanking', empty)).toBe(false);
    expect(isPermUpgradeUnlocked('escalatorExpress', empty)).toBe(false);
    expect(isPermUpgradeUnlocked('goldCaseDrops', empty)).toBe(false);
    expect(isPermUpgradeUnlocked('turboSkill', empty)).toBe(false);
    expect(isPermUpgradeUnlocked('moneyElevator', empty)).toBe(false);
    expect(isPermUpgradeUnlocked('fullAutomation', empty)).toBe(false);
    expect(isPermUpgradeUnlocked('quantumLogistics', empty)).toBe(false);

    expect(isPermUpgradeUnlocked('autoInteract', { ...empty, speed: 1 })).toBe(true);
    expect(isPermUpgradeUnlocked('mobileBanking', { ...empty, speed: 1, autoInteract: 1 })).toBe(true);
    expect(isPermUpgradeUnlocked('turboSkill', { ...empty, capacity: 1, pickup: 1 })).toBe(true);
    expect(isPermUpgradeUnlocked('moneyElevator', { ...empty, conveyorEG: 1 })).toBe(true);

    const invested = calculateTotalInvested({
      ...empty,
      capacity: 2, // 50 + 110 = 160 CB
      speed: 1, // 80 CB
      autoInteract: 1, // 2 KK
      mobileBanking: 1, // 4 KK
    });
    expect(invested).toEqual({ kronkorken: 6, cashback: 240 });

    // Goldkoffer 5x + Basis-Turbo 3x = 15x
    expect(getActiveBoostMultiplier({ goldCaseTimer: 5, turboActiveTimer: 3 })).toBe(
      GOLD_CASE_MULTIPLIER * TURBO_MULTIPLIER,
    );

    // MAX-Kauf berechnet exakte Anzahl & Gesamtkosten (50 + 110 + 242 + 532 = 934)
    expect(calculateMaxAffordableUpgrade('capacity', 0, 950)).toEqual({
      count: 4,
      totalCost: 934,
    });

    // Geheime Slotmachine hat echte Nieten (0x), aber > 120 % EV
    expect(SLOT_OUTCOMES.some((o) => o.cashbackMult === 0)).toBe(true);
    expect(getSlotExpectedReturnRatio()).toBeGreaterThan(1.2);
    expect(rollSlotOutcome(0.05).cashbackMult).toBe(0);
    expect(rollSlotOutcome(0.99).cashbackMult).toBe(6.0);
  });
});
