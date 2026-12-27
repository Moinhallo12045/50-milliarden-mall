import { describe, expect, it } from 'vitest';
import {
  BASE_CARRY_CAPACITY,
  BASE_FUNNEL_UNLOAD_RATE,
  BASE_PICKUP_RATE,
  BASE_RUN_DURATION,
  BASE_WALK_SPEED,
  BILL_TIERS,
  BOT_ROLES,
  BOT_ROLE_IDS,
  ESCALATOR_SPEED,
  FIRST_TIME_EVENTS,
  FIRST_TIME_EVENT_IDS,
  FLASH_SALE_MULTIPLIER,
  FUNNEL_UNLOAD_LEVEL_FACTOR,
  GOLD_CASE_MULTIPLIER,
  GOAL_AMOUNT,
  MALL_RELICS,
  MALL_RELIC_IDS,
  PERM_UPGRADES,
  PERM_UPGRADE_IDS,
  SHOPS,
  SHOP_AUTO_MAX_LEVEL,
  SKILLTREE_STAGE,
  SLOT_OUTCOMES,
  SPEZI_HYPE_SPEND_MULT,
  SPEZI_HYPE_SPEED_MULT,
  SYNERGY_NODE_IDS,
  TURBO_MULTIPLIER,
  calculateKronkorken,
  calculateMaxAffordableUpgrade,
  calculateTotalInvested,
  computeCollectionProgress,
  createDefaultShopAutomation,
  formatMoney,
  formatTimer,
  getActiveBoostMultiplier,
  getAutomationStats,
  getBillStyle,
  getBotStats,
  getCashbackRate,
  getCheckoutMultiplier,
  softCapMultiplier,
  getFunnelFeederShare,
  isFunnelFeederUnlocked,
  CHECKOUT_SOFTCAP_KNEE,
  CHECKOUT_SOFTCAP_EXPONENT,
  getEffectiveBillTier,
  getEscalatorConveyorVz,
  getEscalatorSpeed,
  getEscalatorState,
  getFlashSaleConfig,
  getGoldCaseConfig,
  getHighestUnlockedShop,
  getLogisticsSpeedMultiplier,
  getMaxCapacity,
  getMetaSpendBonusMultiplier,
  getNextLockedShop,
  getPermUpgradeCost,
  getPickupRate,
  getRequiredParentLevel,
  getRunDuration,
  getShopAutoStageCost,
  getShopAutoStageMaxLevel,
  getFunnelBufferCapacity,
  getFunnelUnloadRate,
  getShopBufferCapacity,
  getShopBuyMachineRate,
  getShopFullAutoRate,
  getShopSpendRate,
  getSkillNodeDepth,
  getSkillParentIds,
  getSlotExpectedReturnRatio,
  getSprintMultiplier,
  getThomasBreakCooldownRange,
  getThomasBreakDuration,
  getTotalBotCount,
  getTurboConfig,
  getUpgradeCost,
  getVisibleParentLevel,
  getWalkSpeed,
  isPermUpgradeUnlocked,
  isPermUpgradeVisible,
  isShopAutoStageUnlocked,
  rollSlotOutcome,
  selectBotTargetShop,
  selectCashierTargetShop,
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

describe('economy formulas & deep 38-node skilltree with 4 synergies', () => {
  it('computes Kronkorken accurately per floor(sqrt(spent / 1000))', () => {
    expect(calculateKronkorken(0)).toBe(0);
    expect(calculateKronkorken(999)).toBe(0);
    expect(calculateKronkorken(1_000)).toBe(1);
    expect(calculateKronkorken(10_000)).toBe(3);
    expect(calculateKronkorken(1_000_000)).toBe(31);
    expect(calculateKronkorken(1_000_000_000)).toBe(1_000);
    expect(calculateKronkorken(GOAL_AMOUNT)).toBe(7_071);
  });

  it('defines a deep 4-to-5-tier skilltree (41 nodes = 37 branch + 4 golden synergy bridges, 4 roots, max Lv. <= 5)', () => {
    expect(PERM_UPGRADE_IDS).toHaveLength(41);
    expect(SYNERGY_NODE_IDS).toHaveLength(4);

    const roots = PERM_UPGRADE_IDS.filter((id) => getSkillParentIds(id).length === 0);
    expect(roots.sort()).toEqual(['capacity', 'checkout', 'conveyorEG', 'speed']);
    for (const rootId of roots) {
      expect(PERM_UPGRADES[rootId].currency).toBe('cashback');
    }

    let maxDepth = 0;
    const branchMaxDepth = { comfort: 0, cash: 0, active: 0, automation: 0, synergy: 0 };
    for (const id of PERM_UPGRADE_IDS) {
      const def = PERM_UPGRADES[id];
      expect(def.maxLevel).toBeGreaterThanOrEqual(1);
      expect(def.maxLevel).toBeLessThanOrEqual(5);
      const parents = getSkillParentIds(id);
      for (const pid of parents) {
        expect(PERM_UPGRADES[pid]).toBeDefined();
      }
      if (def.isSynergy) {
        expect(parents).toHaveLength(2);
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
    expect(branchMaxDepth.synergy).toBe(3);

    expect(getUpgradeCost(50, 2.2, 0)).toBe(50);
    expect(getUpgradeCost(50, 2.2, 1)).toBe(110);
    expect(getUpgradeCost(50, 2.2, 2)).toBe(242);
  });

  it('guarantees zero node overlaps, zero core overlaps, zero curve pass-throughs & zero line crossings across all 41 nodes & 45 edges', () => {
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

    // 3. Alle 42 Kanten (inkl. Multi-Parent-Synergie-Brücken) laufen durch keinen fremden Knoten & kreuzen sich nicht
    const edges = [];
    for (const id of PERM_UPGRADE_IDS) {
      const def = PERM_UPGRADES[id];
      const parents = getSkillParentIds(id);
      const sourceIds = parents.length > 0 ? parents : [null];
      for (const pid of sourceIds) {
        const p0 = pid
          ? { x: PERM_UPGRADES[pid].x, y: PERM_UPGRADES[pid].y }
          : { x: SKILLTREE_STAGE.coreX, y: SKILLTREE_STAGE.coreY };
        const p3 = { x: def.x, y: def.y };
        const isVertical = Math.abs(p0.x - p3.x) < 2;
        const midX = (p0.x + p3.x) / 2;
        const p1 = { x: midX, y: p0.y };
        const p2 = { x: midX, y: p3.y };
        const samples = [];
        for (let s = 0; s <= 24; s++) {
          const t = s / 24;
          samples.push(
            isVertical
              ? { x: p0.x + (p3.x - p0.x) * t, y: p0.y + (p3.y - p0.y) * t }
              : evalCubicBezier(p0, p1, p2, p3, t),
          );
        }
        edges.push({ id, parentId: pid, samples });
      }
    }
    expect(edges).toHaveLength(45);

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

    const crossings = [];
    for (let i = 0; i < edges.length; i++) {
      for (let j = i + 1; j < edges.length; j++) {
        const e1 = edges[i];
        const e2 = edges[j];
        // Kanten mit gemeinsamem Start-/Endpunkt treffen sich nur am Knoten selbst
        const shareEndpoint =
          e1.parentId === e2.parentId ||
          e1.id === e2.parentId ||
          e2.id === e1.parentId ||
          e1.id === e2.id;
        const startIdx = shareEndpoint ? 3 : 0;
        const endIdx = shareEndpoint ? e1.samples.length - 4 : e1.samples.length - 1;
        for (let a = startIdx; a < endIdx; a++) {
          for (let b = startIdx; b < endIdx; b++) {
            if (
              segmentsIntersect(
                e1.samples[a],
                e1.samples[a + 1],
                e2.samples[b],
                e2.samples[b + 1],
              )
            ) {
              crossings.push(`${e1.parentId ?? 'core'}->${e1.id} x ${e2.parentId ?? 'core'}->${e2.id}`);
            }
          }
        }
      }
    }
    expect(crossings).toEqual([]);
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
    ).toBeCloseTo(softCapMultiplier(1 + 0.5 + 0.4 + 0.8 + 0.5, CHECKOUT_SOFTCAP_KNEE, CHECKOUT_SOFTCAP_EXPONENT), 5);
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
    expect(getThomasBreakDuration(perm)).toBeCloseTo(3.1, 5);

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

  it('supports per-shop 3-stage automation (Stage 1 Belt -> Stage 2 BuyMachine -> Stage 3 FullAuto) with incremental Lv. 1-5 upgrades', () => {
    const basePerm = Object.fromEntries(PERM_UPGRADE_IDS.map((k) => [k, 0]));
    const shopAuto = createDefaultShopAutomation();

    // Ohne Infrastruktur ist alles gesperrt
    expect(isShopAutoStageUnlocked('kiosk', 1, shopAuto, basePerm)).toMatchObject({
      ok: false,
      reason: 'missing_infra',
      requiredPerm: 'conveyorEG',
    });
    expect(isShopAutoStageUnlocked('supercar', 1, shopAuto, { ...basePerm, conveyorEG: 1 })).toMatchObject({
      ok: false,
      reason: 'missing_infra',
      requiredPerm: 'moneyElevator',
    });

    const st0 = getAutomationStats(basePerm, 10_000_000, null, null, shopAuto);
    expect(st0.beltsActive).toBe(false);
    expect(st0.elevatorActive).toBe(false);
    expect(st0.fullAutoActive).toBe(false);
    expect(st0.throughputPerSec).toBe(0);

    // Nur conveyorEG (ohne Laden-Freischaltung) -> Trichter-Rate ist bereits unabhängig von Läden da, aber 0 Vollauto-Durchsatz
    const permEG = { ...basePerm, conveyorEG: 1 };
    const stInfraOnly = getAutomationStats(permEG, 10_000_000, null, null, shopAuto);
    expect(stInfraOnly.beltsActive).toBe(true);
    expect(stInfraOnly.stage1Count).toBe(0);
    expect(stInfraOnly.beltUnloadRate).toBe(getFunnelUnloadRate(permEG));
    expect(stInfraOnly.beltUnloadRate).toBe(BASE_FUNNEL_UNLOAD_RATE);
    expect(stInfraOnly.throughputPerSec).toBe(0);

    // Trichter-Rate: 0 ohne conveyorEG, ×3 pro Level, skaliert mit Scheinwert & Logistik-Tempo, unabhängig von Läden
    expect(getFunnelUnloadRate(basePerm)).toBe(0);
    expect(getFunnelUnloadRate({ ...basePerm, conveyorEG: 2 })).toBe(
      BASE_FUNNEL_UNLOAD_RATE * FUNNEL_UNLOAD_LEVEL_FACTOR,
    );
    expect(getFunnelUnloadRate({ ...basePerm, conveyorEG: 5 })).toBe(
      BASE_FUNNEL_UNLOAD_RATE * Math.pow(FUNNEL_UNLOAD_LEVEL_FACTOR, 4),
    );
    expect(
      getFunnelUnloadRate({ ...basePerm, conveyorEG: 1, billSize: 2, logisticsSpeed: 2 }),
    ).toBeCloseTo(
      BASE_FUNNEL_UNLOAD_RATE * 4 * (1 + 0.45 * 2),
      5,
    );
    expect(getAutomationStats(permEG, 0, null, null, shopAuto).beltUnloadRate).toBe(
      getAutomationStats(permEG, 50_000_000_000, null, null, shopAuto).beltUnloadRate,
    );

    // Trichter-Puffer-Kapazität: 0 ohne conveyorEG, skaliert mit conveyorEG & logisticsCapacity, stets >= 2x Hand-Kapazität
    expect(getFunnelBufferCapacity(basePerm)).toBe(0);
    const capLv1 = getFunnelBufferCapacity(permEG);
    const capLv2 = getFunnelBufferCapacity({ ...basePerm, conveyorEG: 2 });
    const capLog = getFunnelBufferCapacity({ ...basePerm, conveyorEG: 2, logisticsCapacity: 2 });
    expect(capLv1).toBeGreaterThanOrEqual(getMaxCapacity(permEG) * 2);
    expect(capLv2).toBeGreaterThan(capLv1);
    expect(capLog).toBeGreaterThan(capLv2);
    expect(stInfraOnly.funnelBufferCap).toBe(capLv1);
    const permHugeHand = { ...basePerm, conveyorEG: 1, carryCap: 5 };
    expect(getFunnelBufferCapacity(permHugeHand)).toBeGreaterThanOrEqual(
      getMaxCapacity(permHugeHand) * 2,
    );

    // Stufe 2 erfordert Stufe 1 am selben Laden
    expect(isShopAutoStageUnlocked('kiosk', 2, shopAuto, permEG)).toMatchObject({
      ok: false,
      reason: 'missing_prev_stage',
      requiredStage: 1,
    });

    // Stufe 1 für Kiosk + Sneaker freischalten (Transport zum Puffer, noch kein Kauf)
    shopAuto.kiosk.stage1Level = 1;
    shopAuto.sneaker.stage1Level = 1;
    const st1 = getAutomationStats(permEG, 10_000_000, null, null, shopAuto);
    expect(st1.stage1Count).toBe(2);
    expect(st1.stage2Count).toBe(0);
    expect(st1.beltUnloadRate).toBe(getFunnelUnloadRate(permEG));
    expect(st1.targetShop.id).toBe('sneaker');
    expect(st1.throughputPerSec).toBe(0);

    // Stufe 1 ist Einmal-Bau (max. Lv. 1), Stufen 2/3/4 bleiben Lv. 1–5
    const kiosk = SHOPS[0];
    expect(SHOP_AUTO_MAX_LEVEL).toBe(5);
    expect(getShopAutoStageMaxLevel(1)).toBe(1);
    expect(getShopAutoStageMaxLevel(2)).toBe(5);
    expect(getShopAutoStageMaxLevel(3)).toBe(5);
    expect(getShopAutoStageMaxLevel(4)).toBe(5);
    expect(getShopBufferCapacity(kiosk, 1, permEG, 0)).toBeGreaterThanOrEqual(1_400);
    expect(getShopBufferCapacity(kiosk, 1, permEG, 5)).toBeGreaterThan(
      getShopBufferCapacity(kiosk, 1, permEG, 0) * 15,
    );
    expect(getShopBuyMachineRate(kiosk, 5, permEG)).toBeGreaterThan(getShopBuyMachineRate(kiosk, 1, permEG));
    expect(getShopAutoStageCost('kiosk', 1, 0)).toBe(0);
    expect(getShopAutoStageCost('kiosk', 2, 4)).toBeGreaterThan(getShopAutoStageCost('kiosk', 2, 0));
    expect(getShopAutoStageCost('kiosk', 4, 4)).toBeGreaterThan(getShopAutoStageCost('kiosk', 4, 0));

    // Stufe 2 für Kiosk & Stufe 1+2 für OG-Laden Supercar nach moneyElevator
    const permOG = { ...permEG, moneyElevator: 1 };
    shopAuto.kiosk.stage2Level = 1;
    shopAuto.supercar.stage1Level = 1;
    shopAuto.supercar.stage2Level = 1;
    const st2 = getAutomationStats(permOG, 10_000_000, null, null, shopAuto);
    expect(st2.elevatorActive).toBe(true);
    expect(st2.stage2Count).toBe(2);
    expect(st2.fullAutoActive).toBe(false);
    expect(st2.throughputPerSec).toBe(0);
    expect(st2.autoUnloadRate).toBe(st2.beltUnloadRate);
    expect(st2.targetShop.id).toBe('supercar');

    // Stufe 3 (Vollautomatik ab Van) erfordert fullAutomation + Stufe 2
    expect(isShopAutoStageUnlocked('supercar', 3, shopAuto, permOG)).toMatchObject({
      ok: false,
      reason: 'missing_infra',
      requiredPerm: 'fullAutomation',
    });
    const permFull = { ...permOG, fullAutomation: 1 };
    expect(isShopAutoStageUnlocked('supercar', 3, shopAuto, permFull).ok).toBe(true);
    shopAuto.supercar.stage3Level = 1;

    const st3 = getAutomationStats(permFull, 10_000_000, null, null, shopAuto);
    expect(st3.fullAutoActive).toBe(true);
    expect(st3.stage3Count).toBe(1);
    expect(st3.throughputPerSec).toBeGreaterThan(0);
    expect(st3.tierRampSec).toBe(1.0);
    expect(getShopFullAutoRate(SHOPS[4], 5, permFull)).toBeGreaterThan(
      getShopFullAutoRate(SHOPS[4], 1, permFull),
    );

    const stQuantum = getAutomationStats(
      {
        ...permFull,
        logisticsCapacity: 5,
        quantumLogistics: 1,
      },
      10_000_000,
      null,
      null,
      shopAuto,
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

    // Sequenzielles Freischalten: sichtbar ab maxLevel - 1, kaufbar erst bei Vorgänger auf MAX!
    expect(getVisibleParentLevel('speed', 'sprintShoes')).toBe(3);
    expect(getRequiredParentLevel('speed', 'sprintShoes')).toBe(4);
    expect(isPermUpgradeVisible('sprintShoes', { ...empty, speed: 2 })).toBe(false);
    expect(isPermUpgradeUnlocked('sprintShoes', { ...empty, speed: 2 })).toBe(false);
    expect(isPermUpgradeVisible('sprintShoes', { ...empty, speed: 3 })).toBe(true);
    expect(isPermUpgradeUnlocked('sprintShoes', { ...empty, speed: 3 })).toBe(false);
    expect(isPermUpgradeVisible('sprintShoes', { ...empty, speed: 4 })).toBe(true);
    expect(isPermUpgradeUnlocked('sprintShoes', { ...empty, speed: 4 })).toBe(true);

    // Bereits gekaufte Knoten bleiben immer sichtbar & aktiv
    expect(isPermUpgradeVisible('sprintShoes', { ...empty, speed: 0, sprintShoes: 1 })).toBe(true);
    expect(isPermUpgradeUnlocked('sprintShoes', { ...empty, speed: 0, sprintShoes: 1 })).toBe(true);

    // Rolltreppen-Reparatur erst nach allen 4 EG-Läden; Geld-Aufzug erst nach Reparatur + 1 OG-Laden
    const egMeta = { discoveredShopIds: ['kiosk', 'sneaker', 'electronics', 'gucci'] };
    const partialEgMeta = { discoveredShopIds: ['kiosk', 'sneaker', 'electronics'] };
    const ogMeta = { discoveredShopIds: ['kiosk', 'sneaker', 'electronics', 'gucci', 'supercar'] };
    expect(isPermUpgradeUnlocked('escalatorRepair', { ...empty, autoInteract: 1 }, partialEgMeta)).toBe(false);
    expect(isPermUpgradeUnlocked('escalatorRepair', { ...empty, autoInteract: 1 }, egMeta)).toBe(true);
    expect(isPermUpgradeUnlocked('escalatorExpress', { ...empty, escalatorRepair: 1 })).toBe(true);
    expect(isPermUpgradeUnlocked('moneyElevator', { ...empty, conveyorEG: 1 }, ogMeta)).toBe(false);
    expect(isPermUpgradeUnlocked('moneyElevator', { ...empty, conveyorEG: 1, escalatorRepair: 1 }, egMeta)).toBe(false);
    expect(isPermUpgradeUnlocked('moneyElevator', { ...empty, conveyorEG: 1, escalatorRepair: 1 }, ogMeta)).toBe(true);

    // Bot-/Kassierer-Zielwahl ignoriert OG-Läden, solange Rolltreppen nicht repariert sind
    const unlockedWithOg = ['kiosk', 'sneaker', 'electronics', 'gucci', 'supercar'];
    expect(selectBotTargetShop(unlockedWithOg, null, {}, false)?.floor).toBe(1);
    expect(selectCashierTargetShop(unlockedWithOg, { supercar: 5000, kiosk: 10 }, null, false)?.id).toBe('kiosk');

    const invested = calculateTotalInvested({
      ...empty,
      capacity: 2, // 50 + 110 = 160 CB
      speed: 1, // 70 CB
      autoInteract: 1, // 2 KK
      mobileBanking: 1, // 3 KK
    });
    expect(invested).toEqual({ kronkorken: 5, cashback: 230 });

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

  it('validates all 4 multi-parent Synergy bridges, Flash-Sales, Spezi-Hype, 5 Mall-Relics & collection progress', () => {
    const empty = Object.fromEntries(PERM_UPGRADE_IDS.map((k) => [k, 0]));

    // Alle 4 Synergien brauchen BEIDE Elternknoten
    expect(isPermUpgradeUnlocked('synMagnetCash', { ...empty, autoInteract: 1 })).toBe(false);
    expect(isPermUpgradeUnlocked('synMagnetCash', { ...empty, billSize: 1 })).toBe(false);
    expect(isPermUpgradeUnlocked('synMagnetCash', { ...empty, autoInteract: 1, billSize: 1 })).toBe(true);

    expect(isPermUpgradeUnlocked('synTurboRush', { ...empty, expressScanner: 1, pickup: 1 })).toBe(true);
    expect(isPermUpgradeUnlocked('synSpeziHype', { ...empty, bots: 1, moneyTrolley: 1 })).toBe(true);
    expect(isPermUpgradeUnlocked('synExpressLogistics', { ...empty, sprintShoes: 1, moneyElevator: 1 })).toBe(
      true,
    );

    // 1. synMagnetCash: schnellere Flash-Sales, +60 % Cashback & +2 KK
    const baseSale = getFlashSaleConfig(empty);
    const synSale = getFlashSaleConfig({ ...empty, synMagnetCash: 1 });
    expect(baseSale.multiplier).toBe(FLASH_SALE_MULTIPLIER);
    expect(baseSale.cashbackBonus).toBeCloseTo(0.25, 5);
    expect(synSale.cashbackBonus).toBeCloseTo(0.6, 5);
    expect(synSale.spawnMinSec).toBeLessThan(baseSale.spawnMinSec);
    expect(synSale.bonusKronkorken).toBe(2);
    expect(getCashbackRate({ ...empty, synMagnetCash: 1 }, { inFlashSale: true })).toBeCloseTo(0.1 * 1.6, 5);
    expect(getCashbackRate(empty, { inFlashSale: true })).toBeCloseTo(0.1 * 1.25, 5);

    // 2. synTurboRush: +35 % Bonus-Kasse bei aktivem Buff oder Flash-Sale
    const flashBoost = getActiveBoostMultiplier(
      { flashSaleTimer: 8, flashSaleShopId: 'kiosk' },
      { ...empty, synTurboRush: 1 },
      'kiosk',
    );
    expect(flashBoost).toBeCloseTo(FLASH_SALE_MULTIPLIER * 1.35, 5);
    // In einem anderen Laden wirkt der Flash-Sale nicht
    expect(
      getActiveBoostMultiplier({ flashSaleTimer: 8, flashSaleShopId: 'kiosk' }, empty, 'sneaker'),
    ).toBe(1);

    // 3. synSpeziHype: Spezi-Hype Buff (+50 % Kasse & +35 % Lauftempo)
    expect(getWalkSpeed(empty, { speziHypeTimer: 5 })).toBeCloseTo(BASE_WALK_SPEED * SPEZI_HYPE_SPEED_MULT, 5);
    expect(getActiveBoostMultiplier({ speziHypeTimer: 5 }, empty)).toBeCloseTo(SPEZI_HYPE_SPEND_MULT, 5);

    // 4. synExpressLogistics: Logistik-Tempo skaliert mit Lauftempo-Bonus
    const fastPerm = { ...empty, speed: 4, sprintShoes: 4 };
    const logBase = getLogisticsSpeedMultiplier(fastPerm);
    const logSyn = getLogisticsSpeedMultiplier({ ...fastPerm, synExpressLogistics: 1 });
    expect(logSyn).toBeGreaterThan(logBase * 1.35);

    // 5 Mall-Relikte + Geheimes 2. Ending Meta-Bonus
    expect(MALL_RELICS).toHaveLength(5);
    expect(MALL_RELIC_IDS).toHaveLength(5);
    expect(getMetaSpendBonusMultiplier({ foundRelics: [], secretEndingUnlocked: false })).toBe(1);
    expect(getMetaSpendBonusMultiplier({ foundRelics: MALL_RELIC_IDS, secretEndingUnlocked: false })).toBeCloseTo(
      1.25,
      5,
    );
    expect(getMetaSpendBonusMultiplier({ foundRelics: MALL_RELIC_IDS, secretEndingUnlocked: true })).toBeCloseTo(
      1.5,
      5,
    );

    // Trophäen- & Sammel-Fortschritt (Startet ohne Basis-Ausstattung bei exakt 0 % -> 100 %)
    const emptyCol = computeCollectionProgress({ permUpgrades: empty });
    expect(emptyCol.counts.percent).toBe(0);
    expect(emptyCol.counts.completedItems).toBe(0);
    expect(emptyCol.counts.shopsDone).toBe(0);
    expect(emptyCol.counts.shopsTotal).toBe(6);
    expect(emptyCol.counts.billsDone).toBe(0);
    expect(emptyCol.counts.billsTotal).toBe(9);
    expect(emptyCol.counts.endingsTotal).toBe(2);
    expect(emptyCol.counts.relicsTotal).toBe(5);

    const fullPerms = Object.fromEntries(PERM_UPGRADE_IDS.map((k) => [k, PERM_UPGRADES[k].maxLevel]));
    const fullCol = computeCollectionProgress({
      victories: 1,
      secretEndingUnlocked: true,
      bestVictorySeconds: 25,
      foundRelics: MALL_RELIC_IDS,
      discoveredShopIds: SHOPS.map((s) => s.id),
      highestBillTier: 10,
      flashSalesClaimed: 5,
      totalSlotSpins: 3,
      permUpgrades: fullPerms,
    });
    expect(fullCol.counts.percent).toBe(100);
  });

  it('uses consistent Euro banknote colors, readable Mall-Akten dossiers, first-time event definitions & spoiler-free collection secrets', () => {
    // Euro-Banknoten-Farbreihenfolge: 5 € Grau, 10 € Rot, 20 € Blau, 50 € Orange, 100 € Grün, 200 € Gelb, 500 € Violett
    expect(BILL_TIERS.slice(0, 7).map((b) => [b.label, b.euroColor])).toEqual([
      ['5', 'Grau'],
      ['10', 'Rot'],
      ['20', 'Blau'],
      ['50', 'Orange'],
      ['100', 'Grün'],
      ['200', 'Gelb'],
      ['500', 'Violett'],
    ]);
    expect(getBillStyle(0).color).toBe('#a8b3c2');
    expect(getBillStyle(4).color).toBe('#4ade80');

    // Jede Mall-Akte enthält vollständige lesbare Dokument-Metadaten
    for (const relic of MALL_RELICS) {
      expect(relic.docCode).toMatch(/^AKTE-\d{3}$/);
      expect(relic.stamp.length).toBeGreaterThan(2);
      expect(relic.sender.length).toBeGreaterThan(2);
      expect(relic.subject.length).toBeGreaterThan(2);
      expect(Array.isArray(relic.body) && relic.body.length >= 2).toBe(true);
    }

    // Erst-Event-Definitionen vollständig
    expect(FIRST_TIME_EVENT_IDS).toEqual(
      expect.arrayContaining([
        'goldCase',
        'flashSale',
        'speziHype',
        'secretChamber',
        'firstShopUnlock',
        'turboUnlocked',
        'endlessMode',
        'firstRunIntro',
        'skilltreeTour',
        'automationUnlocked',
        'moneyElevatorUnlocked',
        'fullAutomationUnlocked',
      ]),
    );
    for (const id of FIRST_TIME_EVENT_IDS) {
      expect(FIRST_TIME_EVENTS[id].title.length).toBeGreaterThan(3);
      expect(FIRST_TIME_EVENTS[id].text.length).toBeGreaterThan(10);
    }
    expect(FIRST_TIME_EVENTS.automationUnlocked.cards).toHaveLength(3);
    for (const card of FIRST_TIME_EVENTS.automationUnlocked.cards) {
      expect(card.num).toBeTruthy();
      expect(card.title.length).toBeGreaterThan(3);
      expect(card.text.length).toBeGreaterThan(15);
    }

    // Spoilerfreie Geheimnisse: unentdecktes 2. Ending & unentdeckter Geheimkammer-Automat zeigen ??? ohne Poster-/Vertrag-Spoiler
    const empty = Object.fromEntries(PERM_UPGRADE_IDS.map((k) => [k, 0]));
    const lockedCol = computeCollectionProgress({ permUpgrades: empty });
    const secretEnding = lockedCol.endings.find((e) => e.id === 'ending_takeover');
    expect(secretEnding.done).toBe(false);
    expect(secretEnding.title).toBe('???');
    expect(secretEnding.desc.toLowerCase()).not.toContain('poster');
    expect(secretEnding.desc.toLowerCase()).not.toContain('kaufvertrag');

    const secretSlotMs = lockedCol.milestones.find((m) => m.id === 'ms_slot');
    expect(secretSlotMs.done).toBe(false);
    expect(secretSlotMs.title).toBe('???');
    expect(secretSlotMs.desc.toLowerCase()).not.toContain('poster');
    expect(secretSlotMs.desc.toLowerCase()).not.toContain('automat');

    // Nach Entdeckung werden vollständige Titel & Beschreibungen gezeigt
    const revealedCol = computeCollectionProgress({
      permUpgrades: empty,
      secretEndingUnlocked: true,
      totalSlotSpins: 1,
    });
    expect(revealedCol.endings.find((e) => e.id === 'ending_takeover').title).toContain('Mall-Übernahme');
    expect(revealedCol.milestones.find((m) => m.id === 'ms_slot').title).toContain('Geheimkammer');
  });

  it('supports assignable bot roles (allrounder, egOnly, ogOnly, flashHunter) and less reliable Thomas break cadence', () => {
    expect(BOT_ROLE_IDS).toEqual(['allrounder', 'egOnly', 'ogOnly', 'flashHunter', 'funnelFeeder', 'shopCashier']);
    for (const roleId of BOT_ROLE_IDS) {
      expect(BOT_ROLES[roleId].label.length).toBeGreaterThan(2);
    }

    // Laden-Kassierer bevorzugt Flash-Sale-Puffer, dann stärksten gefüllten Puffer, dann Band-Laden
    const shopAuto = createDefaultShopAutomation();
    shopAuto.kiosk.stage1Level = 1;
    shopAuto.sneaker.stage1Level = 1;
    expect(
      selectCashierTargetShop(10_000_000, { kiosk: 100, sneaker: 200 }, shopAuto, 'kiosk').id,
    ).toBe('kiosk');
    expect(
      selectCashierTargetShop(10_000_000, { kiosk: 100, sneaker: 200 }, shopAuto, null).id,
    ).toBe('sneaker');
    expect(
      selectCashierTargetShop(10_000_000, { kiosk: 0, sneaker: 0 }, shopAuto, null).id,
    ).toBe('sneaker');

    // Bei 10 Mio. Umsatz: EG bis Gucci, OG bis Supercar freigeschaltet
    expect(selectBotTargetShop('allrounder', 10_000_000).id).toBe('supercar');
    expect(selectBotTargetShop('egOnly', 10_000_000).id).toBe('gucci');
    expect(selectBotTargetShop('ogOnly', 10_000_000).id).toBe('supercar');
    // Wenn OG noch gesperrt ist, fällt ogOnly sauber auf den besten EG-Laden zurück
    expect(selectBotTargetShop('ogOnly', 50_000).id).toBe('electronics');
    // Flash-Sale-Jäger priorisiert den aktiven VIP-Flash-Sale-Laden
    expect(selectBotTargetShop('flashHunter', 10_000_000, 'sneaker').id).toBe('sneaker');
    expect(selectBotTargetShop('flashHunter', 10_000_000, null).id).toBe('supercar');

    // Thomas ist zu Beginn spürbar unzuverlässiger (längere & häufigere Pausen), durch speziFuel zähmbar
    const baseBreak = getThomasBreakDuration({ speziFuel: 0 });
    const fueledBreak = getThomasBreakDuration({ speziFuel: 4 });
    expect(baseBreak).toBeGreaterThanOrEqual(4.5);
    expect(fueledBreak).toBeLessThan(baseBreak);

    const baseCd = getThomasBreakCooldownRange({ speziFuel: 0 });
    const fueledCd = getThomasBreakCooldownRange({ speziFuel: 4 });
    expect(baseCd.min).toBeLessThan(10);
    expect(fueledCd.min).toBeGreaterThan(baseCd.min);
  });
});

describe('Trichter-Zubringer', () => {
  it('wirkt ab EG-Trichter mit Trichter-Füller-Bots oder Skill und ist gedeckelt', () => {
    expect(isFunnelFeederUnlocked({ funnelFeeder: 0 })).toBe(false);
    expect(getFunnelFeederShare({ funnelFeeder: 0 }, 5)).toBe(0);
    expect(getFunnelFeederShare({ conveyorEG: 1, funnelFeeder: 0 }, 2)).toBeCloseTo(0.08, 5);
    const lv1 = getFunnelFeederShare({ funnelFeeder: 1 });
    const lv5 = getFunnelFeederShare({ funnelFeeder: 5 });
    expect(lv5).toBeGreaterThan(lv1);
    expect(getFunnelFeederShare({ funnelFeeder: 1 }, 2)).toBeGreaterThan(lv1);
    expect(getFunnelFeederShare({ funnelFeeder: 5 }, 12)).toBeLessThanOrEqual(0.45);
  });

  it('lässt fullAutoActive bei nur gesperrten Stufe-3-Läden inaktiv, sichert NaN-Guards ab und gleicht Tooltips an Formeln an', () => {
    const basePerm = Object.fromEntries(PERM_UPGRADE_IDS.map((k) => [k, 0]));
    const fullInfra = { ...basePerm, conveyorEG: 1, moneyElevator: 1, fullAutomation: 1 };
    const lockedStage3Only = createDefaultShopAutomation();
    lockedStage3Only.space = { stage1Level: 1, bufferLevel: 0, stage2Level: 1, stage3Level: 1 };

    // Bei 0 HT Umsatz ist 'space' gesperrt -> fullAutoActive muss false sein
    const statsLocked = getAutomationStats(fullInfra, 0, null, null, lockedStage3Only);
    expect(statsLocked.fullAutoActive).toBe(false);
    expect(statsLocked.highestFullAutoShop).toBeNull();

    // NaN-/Infinity-Guards
    expect(calculateMaxAffordableUpgrade(NaN, 100, 1.5, 0, 5)).toEqual({ count: 0, totalCost: 0 });
    expect(calculateMaxAffordableUpgrade(1000, 0, 1.5, 0, 5)).toEqual({ count: 0, totalCost: 0 });
    expect(calculateMaxAffordableUpgrade(1000, 100, 1.5, NaN, 5)).toEqual({ count: 0, totalCost: 0 });
    expect(formatTimer(NaN)).toBe('00:00.0');
    expect(formatTimer(-5)).toBe('00:00.0');

    // Tooltips stimmen exakt mit den Puffer-Multiplikatoren überein (+8,5 % / +14 %)
    expect(PERM_UPGRADES.logisticsCapacity.effectLabel).toContain('8,5 %');
    expect(PERM_UPGRADES.quantumLogistics.effectLabel).toContain('14 %');
  });
});
