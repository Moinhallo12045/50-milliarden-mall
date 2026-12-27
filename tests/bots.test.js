import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BOT_ESCALATOR_BOXES,
  buildRouteBetweenShops,
  buildRouteFromFunnelToTruck,
  buildRouteToBreakRoom,
  buildRouteToFunnel,
  buildRouteToShop,
  buildRouteToTruck,
  createBotManager,
  hasAvailableFunnelBuffer,
  segmentIntersectsBox2D,
} from '../src/bots.js';
import {
  DEFAULT_BOT_NAMES,
  PERM_UPGRADE_IDS,
  SHOPS,
  getFunnelBufferCapacity,
  getShopBufferCapacity,
} from '../src/economy.js';
import { SHOP_LAYOUTS, WORLD_CONFIG } from '../src/world.js';

function createMockCanvasContext() {
  const gradientStub = { addColorStop: vi.fn() };
  return {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: '',
    textBaseline: '',
    globalAlpha: 1,
    shadowColor: '',
    shadowBlur: 0,
    lineCap: 'butt',
    lineJoin: 'miter',
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    bezierCurveTo: vi.fn(),
    arc: vi.fn(),
    ellipse: vi.fn(),
    rect: vi.fn(),
    roundRect: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    clearRect: vi.fn(),
    fillText: vi.fn(),
    strokeText: vi.fn(),
    measureText: vi.fn(() => ({ width: 50 })),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    scale: vi.fn(),
    setTransform: vi.fn(),
    drawImage: vi.fn(),
    createLinearGradient: vi.fn(() => gradientStub),
    createRadialGradient: vi.fn(() => gradientStub),
    getImageData: vi.fn(() => ({ data: new Uint8ClampedArray(4) })),
    putImageData: vi.fn(),
  };
}

function makeBasePerm(overrides = {}) {
  return {
    ...Object.fromEntries(PERM_UPGRADE_IDS.map((id) => [id, 0])),
    ...overrides,
  };
}

function makeShopAuto(overrides = {}) {
  const auto = Object.fromEntries(
    SHOPS.map((s) => [s.id, { stage1Level: 0, bufferLevel: 0, stage2Level: 0, stage3Level: 0 }]),
  );
  for (const [id, val] of Object.entries(overrides)) {
    auto[id] = { ...auto[id], ...val };
  }
  return auto;
}

describe('Trichter-Füller-Routen & Puffer-Prüfung', () => {
  it('buildRouteToFunnel und buildRouteFromFunnelToTruck umgehen Rolltreppen aus seitlichen EG-Gängen', () => {
    const direct = buildRouteToFunnel(0, { x: WORLD_CONFIG.pickupZone.x, z: WORLD_CONFIG.pickupZone.z });
    expect(direct).toHaveLength(1);
    expect(direct[0].x).toBeCloseTo(WORLD_CONFIG.beltUnloadZone.x, 4);
    expect(direct[0].z).toBeCloseTo(WORLD_CONFIG.beltUnloadZone.z + 1.35, 4);

    const fromRightAisle = buildRouteToFunnel(0, { x: 10.4, z: -8.0 });
    expect(fromRightAisle.length).toBeGreaterThanOrEqual(2);
    expect(fromRightAisle[0]).toMatchObject({ z: 0.6, mode: 'ground' });
    expect(fromRightAisle[fromRightAisle.length - 1].z).toBeCloseTo(
      WORLD_CONFIG.beltUnloadZone.z + 1.35,
      4,
    );

    const fromLeftAisleToTruck = buildRouteFromFunnelToTruck(0, { x: -10.4, z: -18.0 });
    expect(fromLeftAisleToTruck.length).toBeGreaterThanOrEqual(2);
    expect(fromLeftAisleToTruck[0]).toMatchObject({ z: 0.6, mode: 'ground' });
    expect(fromLeftAisleToTruck[fromLeftAisleToTruck.length - 1]).toMatchObject({
      x: WORLD_CONFIG.pickupZone.x,
      z: WORLD_CONFIG.pickupZone.z,
      mode: 'ground',
    });
  });

  it('hasAvailableFunnelBuffer prüft EG-Trichter, Stufe 1, Puffer-Kapazität und Vollautomatik', () => {
    const kioskAuto = makeShopAuto({ kiosk: { stage1Level: 1 } });
    expect(hasAvailableFunnelBuffer(makeBasePerm({ conveyorEG: 0 }), 0, { kiosk: 0 }, kioskAuto)).toBe(false);

    const permEG = makeBasePerm({ conveyorEG: 1 });
    expect(hasAvailableFunnelBuffer(permEG, 0, { kiosk: 0 }, kioskAuto)).toBe(true);

    const kioskShop = SHOPS.find((s) => s.id === 'kiosk');
    const kioskCap = getShopBufferCapacity(kioskShop, 1, permEG, 0);
    expect(hasAvailableFunnelBuffer(permEG, 0, { kiosk: kioskCap }, kioskAuto)).toBe(false);

    // Mit 5. Argument funnelBuffer darf trotz vollem Laden-Puffer noch in den Trichter geworfen werden, bis der Trichter voll ist
    const funnelCap = getFunnelBufferCapacity(permEG);
    expect(hasAvailableFunnelBuffer(permEG, 0, { kiosk: kioskCap }, kioskAuto, 0)).toBe(true);
    expect(hasAvailableFunnelBuffer(permEG, 0, { kiosk: kioskCap }, kioskAuto, funnelCap - 50)).toBe(true);
    expect(hasAvailableFunnelBuffer(permEG, 0, { kiosk: kioskCap }, kioskAuto, funnelCap)).toBe(false);

    // Stufe 3 Vollautomatik schließt den Laden aus, sofern fullAutomation + moneyElevator aktiv sind
    const permFullAuto = makeBasePerm({ conveyorEG: 1, moneyElevator: 1, fullAutomation: 1 });
    const fullAutoKiosk = makeShopAuto({
      kiosk: { stage1Level: 1, stage2Level: 1, stage3Level: 1 },
    });
    expect(hasAvailableFunnelBuffer(permFullAuto, 0, { kiosk: 0 }, fullAutoKiosk)).toBe(false);

    // Ohne Übergabe von Buffers/Automation bleibt Fallback true bei aktivem EG-Trichter
    expect(hasAvailableFunnelBuffer(permEG, 0, null, null)).toBe(true);
  });
});

describe('createBotManager – Thomas in der Trichter-Füller-Rolle', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('pendelt zwischen Geldtransporter und Trichter, ruft onBotFunnelFeed auf und reagiert auf Rollenwechsel', () => {
    const prevDocument = globalThis.document;
    vi.stubGlobal('document', {
      ...prevDocument,
      createElement: vi.fn((tag) => {
        if (tag === 'canvas') {
          return {
            width: 384,
            height: 96,
            getContext: () => createMockCanvasContext(),
          };
        }
        return {};
      }),
    });
    // Stabiler Zufallswert: verhindert vorzeitige Spezi-Pausen & Zufallsumwege im kurzen Testfenster
    vi.spyOn(Math, 'random').mockReturnValue(0.95);

    const scene = new THREE.Scene();
    const manager = createBotManager(scene);
    const permUpgrades = makeBasePerm({
      conveyorEG: 1,
      crewControl: 1,
      bots: 1,
    });
    const shopAutomation = makeShopAuto({ kiosk: { stage1Level: 1 } });
    const shopBuffers = { kiosk: 0 };
    const botNames = [...DEFAULT_BOT_NAMES];
    const botRoles = DEFAULT_BOT_NAMES.map((_, i) => (i === 0 ? 'funnelFeeder' : 'allrounder'));

    const onBotFunnelFeed = vi.fn();
    const onBotSpend = vi.fn();
    const onBotBufferSpend = vi.fn();

    const dt = 0.1;
    let botObj = null;
    let reachedFunnel = false;
    let returnedToTruckAfterFeed = false;
    let feedTime = null;

    for (let step = 0; step < 180; step++) {
      manager.update(dt, {
        permUpgrades,
        runSpent: 0,
        buffs: null,
        botNames,
        botRoles,
        shopBuffers,
        shopAutomation,
        onBotSpend,
        onBotBufferSpend,
        onBotFunnelFeed,
        onBotBubble: vi.fn(),
        onThomasBreak: vi.fn(),
      });
      if (!botObj) {
        botObj = scene.children[0];
        expect(botObj).toBeDefined();
      }
      const distToFunnel = Math.hypot(
        botObj.position.x - WORLD_CONFIG.beltUnloadZone.x,
        botObj.position.z - WORLD_CONFIG.beltUnloadZone.z,
      );
      const distToTruck = Math.hypot(
        botObj.position.x - WORLD_CONFIG.pickupZone.x,
        botObj.position.z - WORLD_CONFIG.pickupZone.z,
      );
      if (distToFunnel < 2.2) {
        reachedFunnel = true;
      }
      if (onBotFunnelFeed.mock.calls.length > 0 && feedTime === null) {
        feedTime = step * dt;
      }
      if (feedTime !== null && step * dt > feedTime + 0.5 && distToTruck < 1.5) {
        returnedToTruckAfterFeed = true;
        break;
      }
    }

    expect(reachedFunnel).toBe(true);
    expect(onBotFunnelFeed).toHaveBeenCalled();
    expect(returnedToTruckAfterFeed).toBe(true);

    // Rollenwechsel von funnelFeeder -> shopCashier: Bot läuft sofort Richtung Kiosk
    const startX = botObj.position.x;
    const startZ = botObj.position.z;
    botRoles[0] = 'shopCashier';
    shopBuffers.kiosk = 500;
    for (let step = 0; step < 60; step++) {
      manager.update(dt, {
        permUpgrades,
        runSpent: 0,
        buffs: null,
        botNames,
        botRoles,
        shopBuffers,
        shopAutomation,
        onBotSpend,
        onBotBufferSpend,
        onBotFunnelFeed,
        onBotBubble: vi.fn(),
        onThomasBreak: vi.fn(),
      });
    }
    const kioskLayout = SHOP_LAYOUTS.kiosk;
    const distStart = Math.hypot(startX - kioskLayout.zoneX, startZ - kioskLayout.zoneZ);
    const distAfter = Math.hypot(
      botObj.position.x - kioskLayout.zoneX,
      botObj.position.z - kioskLayout.zoneZ,
    );
    expect(distAfter).toBeLessThan(distStart);
  });
});

describe('Bot-Navigation um Rolltreppen-Kästen & Thomas’ Pausenraum', () => {
  function assertGroundSegmentsClear(start, route) {
    let prev = start;
    for (const wp of route) {
      if (wp.mode === 'ground' && prev.mode !== 'rampUp' && prev.mode !== 'rampDown') {
        for (const box of BOT_ESCALATOR_BOXES) {
          const inflated = {
            minX: box.minX - 0.36,
            maxX: box.maxX + 0.36,
            minZ: box.minZ - 0.36,
            maxZ: box.maxZ + 0.36,
          };
          expect(segmentIntersectsBox2D(prev.x, prev.z, wp.x, wp.z, inflated)).toBe(false);
        }
      }
      prev = wp;
    }
  }

  it('umgeht Rolltreppen-Kästen & Aufzug auf allen EG-Routen inkl. Umlenkungen & Pausenraum', () => {
    const kiosk = SHOPS.find((s) => s.id === 'kiosk');
    const sneaker = SHOPS.find((s) => s.id === 'sneaker');
    const elec = SHOPS.find((s) => s.id === 'electronics');
    const gucci = SHOPS.find((s) => s.id === 'gucci');

    const crossStarts = [
      { x: 10.4, z: -18.0 },
      { x: -10.4, z: -18.0 },
      { x: 10.4, z: -30.0 },
      { x: -10.4, z: -42.0 },
      { x: 0, z: -3.0 },
    ];

    for (const start of crossStarts) {
      for (const shop of [kiosk, sneaker, elec, gucci]) {
        assertGroundSegmentsClear(start, buildRouteToShop(shop, 0, start));
      }
      assertGroundSegmentsClear(start, buildRouteToBreakRoom(start, 0));
      assertGroundSegmentsClear(start, buildRouteToFunnel(0, start));
      assertGroundSegmentsClear(start, buildRouteFromFunnelToTruck(0, start));
    }

    assertGroundSegmentsClear(
      { x: SHOP_LAYOUTS.kiosk.zoneX, z: SHOP_LAYOUTS.kiosk.zoneZ },
      buildRouteBetweenShops(kiosk, gucci, 0, { x: SHOP_LAYOUTS.kiosk.zoneX, z: SHOP_LAYOUTS.kiosk.zoneZ }),
    );
    assertGroundSegmentsClear(
      { x: SHOP_LAYOUTS.sneaker.zoneX, z: SHOP_LAYOUTS.sneaker.zoneZ },
      buildRouteBetweenShops(sneaker, elec, 0, { x: SHOP_LAYOUTS.sneaker.zoneX, z: SHOP_LAYOUTS.sneaker.zoneZ }),
    );
    assertGroundSegmentsClear(
      { x: SHOP_LAYOUTS.elec?.zoneX ?? SHOP_LAYOUTS.electronics.zoneX, z: SHOP_LAYOUTS.electronics.zoneZ },
      buildRouteToTruck(elec, 0, { x: SHOP_LAYOUTS.electronics.zoneX, z: SHOP_LAYOUTS.electronics.zoneZ }),
    );
  });

  it('verhindert Aufzug-/Rolltreppen-Box-Überlappungen und nutzt rampDown bis zum Ausstieg der linken Rolltreppe', () => {
    const [leftEsc, rightEsc, elevator] = BOT_ESCALATOR_BOXES;
    const radius = 0.36;
    // Kein Überlappungs-Deadlock zwischen Aufzug und linker/rechter Rolltreppe nach Radius-Expansion
    expect(leftEsc.maxX + radius).toBeLessThan(elevator.minX - radius);
    expect(elevator.maxX + radius).toBeLessThan(rightEsc.minX - radius);

    // Vom OG runter zum Transporter: rampExit bleibt im Modus 'rampDown' (kein 1,7-m-Box-Teleport)
    const supercar = SHOPS.find((s) => s.id === 'supercar');
    const routeDown = buildRouteToTruck(supercar, 0);
    const rampExitWp = routeDown.find((wp) => Math.abs(wp.z - WORLD_CONFIG.rampStartZ) < 0.05);
    expect(rampExitWp).toBeTruthy();
    expect(rampExitWp.mode).toBe('rampDown');
  });
});
