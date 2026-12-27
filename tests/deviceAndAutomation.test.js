import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  BELT_NETWORK_LAYOUT,
  JUNCTION_HALF,
  buildRibbonStripGeometry,
  computeJunctionOpenSides,
  createAutomationSystem,
  subdivideRoundedPath,
} from '../src/automation.js';
import { createPlayerController } from '../src/player.js';
import { SHOP_LAYOUTS, WORLD_CONFIG, buildMallWorld } from '../src/world.js';
import {
  detectDeviceProfile,
  isDocumentFullscreen,
  isFullscreenSupported,
  isIOSorIPadOS,
  requestMobileFullscreen,
  toggleMobileFullscreen,
} from '../src/deviceInput.js';

describe('Geräte-Weiche (Phone / Tablet / Desktop) & abgerundete Fließband-Kurven', () => {
  it('erkennt Phone (Querformat-Pflicht), Tablet (Touch ohne Lock) & Desktop (WASD/Maus) inkl. manuellem Override', () => {
    // Smartphone im Hochformat -> Touch + Querformat-Overlay aktiv!
    const phonePortrait = detectDeviceProfile({
      width: 390,
      height: 844,
      coarsePointer: true,
      maxTouchPoints: 5,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile',
    });
    expect(phonePortrait).toMatchObject({
      deviceType: 'phone',
      useTouchControls: true,
      needsLandscape: true,
    });

    // Smartphone im Querformat -> Touch ohne Overlay
    const phoneLandscape = detectDeviceProfile({
      width: 844,
      height: 390,
      coarsePointer: true,
      maxTouchPoints: 5,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile',
    });
    expect(phoneLandscape).toMatchObject({
      deviceType: 'phone',
      useTouchControls: true,
      needsLandscape: false,
    });

    // Tablet im Hochformat -> Touch-Controls, KEIN erzwungener Landscape-Lock
    const tabletPortrait = detectDeviceProfile({
      width: 768,
      height: 1024,
      coarsePointer: true,
      maxTouchPoints: 5,
      userAgent: 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)',
    });
    expect(tabletPortrait).toMatchObject({
      deviceType: 'tablet',
      useTouchControls: true,
      needsLandscape: false,
    });

    // Desktop -> klassisch Maus & WASD
    const desktop = detectDeviceProfile({
      width: 1440,
      height: 900,
      coarsePointer: false,
      maxTouchPoints: 0,
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    });
    expect(desktop).toMatchObject({
      deviceType: 'desktop',
      useTouchControls: false,
      needsLandscape: false,
    });

    // Manuelle Übersteuerung (Touch auf Desktop / Desktop auf Tablet)
    expect(
      detectDeviceProfile({ width: 1440, height: 900, inputOverride: 'touch' }).useTouchControls,
    ).toBe(true);
    expect(
      detectDeviceProfile({
        width: 1024,
        height: 768,
        coarsePointer: true,
        maxTouchPoints: 5,
        inputOverride: 'desktop',
      }).useTouchControls,
    ).toBe(false);
  });

  it('rundet 90°-Fließband-Ecken in glatte Bézier-Bögen ohne Sprünge ab', () => {
    const raw = [
      [0, -4.2],
      [7.4, -4.2],
      [7.4, -18.0],
      [12.2, -18.0],
    ];
    const { pts, corners } = subdivideRoundedPath(raw, 0.78, 6);
    expect(corners).toHaveLength(2);
    expect(pts.length).toBeGreaterThan(raw.length + 8);
    expect(pts[0]).toEqual(raw[0]);
    expect(pts[pts.length - 1]).toEqual(raw[raw.length - 1]);

    // Keine scharfe Ecke [7.4, -4.2] bleibt exakt als harter 90°-Knick erhalten
    const hasExactSharpCorner = pts.some(
      ([x, z]) => Math.abs(x - 7.4) < 1e-6 && Math.abs(z - -4.2) < 1e-6,
    );
    expect(hasExactSharpCorner).toBe(false);

    // Alle Oberseiten-Normalen der Fließband-Geometrie müssen nach oben (+Y) zeigen (kein Back-Face-Culling!)
    const geo = buildRibbonStripGeometry(pts, 0.07, 0.34, 0.06, 1.35);
    const normAttr = geo.attributes.normal;
    const topVertCount = pts.length * 2;
    for (let i = 0; i < topVertCount; i++) {
      expect(normAttr.getY(i)).toBeGreaterThan(0.95);
    }
    geo.dispose();
  });

  it('handhabt Mobile-Fullscreen-API (request, toggle, exit) und Fallbacks ohne Fehler', async () => {
    expect(isFullscreenSupported(null)).toBe(false);
    expect(isDocumentFullscreen(null)).toBe(false);

    let fsEl = null;
    const fakeDoc = {
      fullscreenEnabled: true,
      get fullscreenElement() {
        return fsEl;
      },
      documentElement: {
        requestFullscreen: async () => {
          fsEl = fakeDoc.documentElement;
        },
      },
      exitFullscreen: async () => {
        fsEl = null;
      },
    };

    expect(isFullscreenSupported(fakeDoc, { userAgent: 'Android Chrome', platform: 'Linux', maxTouchPoints: 5 })).toBe(true);
    // Auf iPadOS (Desktop-UA „Macintosh“ + Multi-Touch) und iOS darf Web-Fullscreen NICHT getriggert werden („Typing in Fullscreen“-Bug)!
    expect(
      isIOSorIPadOS({
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15',
        platform: 'MacIntel',
        maxTouchPoints: 5,
      }),
    ).toBe(true);
    expect(
      isFullscreenSupported(fakeDoc, {
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15',
        platform: 'MacIntel',
        maxTouchPoints: 5,
      }),
    ).toBe(false);
    expect(await requestMobileFullscreen({ doc: fakeDoc })).toBe(true);
    expect(isDocumentFullscreen(fakeDoc)).toBe(true);
    expect(await toggleMobileFullscreen({ doc: fakeDoc })).toBe(true);
    expect(isDocumentFullscreen(fakeDoc)).toBe(false);
  });

  it('verbindet alle 4 Glas-Weichen-Kammern bündig ohne überlappende OG-Strecken oder Rolltreppen-Kollisionen', () => {
    const { egRoutes, ogRoutes, junctions } = BELT_NETWORK_LAYOUT;
    expect(junctions.map((j) => j.id)).toEqual([
      'junc_eg_right',
      'junc_eg_left',
      'junc_og_center',
      'junc_og_right',
    ]);

    const byId = Object.fromEntries([...egRoutes, ...ogRoutes].map((r) => [r.id, r]));
    const jById = Object.fromEntries(junctions.map((j) => [j.id, j]));

    // Exakte bündige Anschlüsse im Abstand JUNCTION_HALF an allen 4 Weichen
    expect(byId.egRightTrunk.points.at(-1)).toEqual([jById.junc_eg_right.x, jById.junc_eg_right.z + JUNCTION_HALF]);
    expect(byId.kiosk.points[0]).toEqual([jById.junc_eg_right.x + JUNCTION_HALF, jById.junc_eg_right.z]);
    expect(byId.electronics.points[0]).toEqual([jById.junc_eg_right.x, jById.junc_eg_right.z - JUNCTION_HALF]);

    expect(byId.egLeftTrunk.points.at(-1)).toEqual([jById.junc_eg_left.x, jById.junc_eg_left.z + JUNCTION_HALF]);
    expect(byId.sneaker.points[0]).toEqual([jById.junc_eg_left.x - JUNCTION_HALF, jById.junc_eg_left.z]);
    expect(byId.gucci.points[0]).toEqual([jById.junc_eg_left.x, jById.junc_eg_left.z - JUNCTION_HALF]);

    expect(byId.ogTrunk.points.at(-1)).toEqual([jById.junc_og_center.x, jById.junc_og_center.z + JUNCTION_HALF]);
    expect(byId.ogRightTrunk.points[0]).toEqual([jById.junc_og_center.x + JUNCTION_HALF, jById.junc_og_center.z]);
    expect(byId.island.points[0]).toEqual([jById.junc_og_center.x - JUNCTION_HALF, jById.junc_og_center.z]);

    expect(byId.ogRightTrunk.points.at(-1)).toEqual([jById.junc_og_right.x, jById.junc_og_right.z + JUNCTION_HALF]);
    expect(byId.supercar.points[0]).toEqual([jById.junc_og_right.x + JUNCTION_HALF, jById.junc_og_right.z]);
    expect(byId.space.points[0]).toEqual([jById.junc_og_right.x, jById.junc_og_right.z - JUNCTION_HALF]);

    // Keine doppelt überlagerten OG-Segmente mehr (eindeutige Segment-Schlüssel)
    const ogSegKeys = new Set();
    for (const route of ogRoutes) {
      for (let i = 0; i < route.points.length - 1; i++) {
        const a = route.points[i];
        const b = route.points[i + 1];
        const key = [a, b].map(([x, z]) => `${x.toFixed(3)},${z.toFixed(3)}`).sort().join('->');
        expect(ogSegKeys.has(key)).toBe(false);
        ogSegKeys.add(key);
      }
    }

    // EG-Trichter-Bögen kollidieren nicht mit den Rolltreppen-Rechtecken (inkl. halber Tunnelbreite)
    const hitEscalator = (x, z, rampX) =>
      x > rampX.min - JUNCTION_HALF &&
      x < rampX.max + JUNCTION_HALF &&
      z > WORLD_CONFIG.rampEndZ - JUNCTION_HALF &&
      z < WORLD_CONFIG.rampBottomSafetyZ + JUNCTION_HALF;
    for (const id of ['egRightTrunk', 'egLeftTrunk']) {
      const { pts } = subdivideRoundedPath(byId[id].points, 0.85, 10);
      for (const [x, z] of pts) {
        expect(hitEscalator(x, z, WORLD_CONFIG.leftRampX)).toBe(false);
        expect(hitEscalator(x, z, WORLD_CONFIG.rightRampX)).toBe(false);
      }
    }

    // Dynamische Seitenöffnungen der Weichen-Kammern prüfen
    expect(computeJunctionOpenSides('junc_eg_right', { kiosk: true })).toEqual({
      visible: true,
      north: false,
      south: true,
      east: true,
      west: false,
    });
    expect(computeJunctionOpenSides('junc_eg_right', { kiosk: true, electronics: true })).toEqual({
      visible: true,
      north: true,
      south: true,
      east: true,
      west: false,
    });
    expect(computeJunctionOpenSides('junc_eg_left', { gucci: true })).toEqual({
      visible: true,
      north: true,
      south: true,
      east: false,
      west: false,
    });
    expect(computeJunctionOpenSides('junc_og_center', { supercar: true, island: true })).toEqual({
      visible: true,
      north: false,
      south: true,
      east: true,
      west: true,
    });
    expect(computeJunctionOpenSides('junc_og_right', { space: true })).toEqual({
      visible: true,
      north: true,
      south: true,
      east: false,
      west: false,
    });
  });

  it('schaltet sichtbare 3D-Upgrades in Player-Ausrüstung, Automatisierung & Welt sauber um', () => {
    const origDocument = globalThis.document;
    const origImage = globalThis.Image;
    const origWindow = globalThis.window;
    const fakeCtx = new Proxy(
      {},
      {
        get: (_, k) => {
          if (k === 'measureText') return () => ({ width: 50 });
          if (k === 'createLinearGradient' || k === 'createRadialGradient') {
            return () => ({ addColorStop() {} });
          }
          return () => {};
        },
      },
    );
    globalThis.document = {
      createElement: () => ({ width: 256, height: 256, getContext: () => fakeCtx }),
    };
    globalThis.Image = class {
      set src(_) {}
    };
    globalThis.window = { devicePixelRatio: 1 };

    try {
      // 1) Player First-Person-Ausrüstung: Hand -> Einkaufswagen -> Hubwagen + Gadgets
      const camera = new THREE.PerspectiveCamera(72, 16 / 9, 0.1, 185);
      const player = createPlayerController(camera);

      player.update(0.016, {
        permUpgrades: {},
        billSizeLevel: 0,
        carriedCash: 100,
        maxCapacity: 500,
        activeAction: null,
      });
      expect(player.getEquipmentState()).toMatchObject({
        mode: 'hand',
        backpackTray: false,
        goldenHands: false,
        phone: false,
        visibleHands: 1,
      });

      // Im Hand-Modus bleibt die linke Hand frei (Smartphone erscheint erst beim Öffnen außerhalb des Terminals)
      player.update(0.016, {
        permUpgrades: { mobileBanking: 1 },
        billSizeLevel: 0,
        carriedCash: 100,
        maxCapacity: 500,
        activeAction: null,
      });
      expect(player.getEquipmentState()).toMatchObject({
        mode: 'hand',
        phone: false,
        visibleHands: 1,
      });

      player.update(0.016, {
        permUpgrades: {
          capacity: 2,
          moneyTrolley: 3,
          autoInteract: 1,
          bulkScoop: 1,
          mobileBanking: 1,
          expressScanner: 1,
          turboSkill: 1,
          turboOverclock: 1,
          cashbackCard: 1,
        },
        buffs: { turboActiveTimer: 2 },
        billSizeLevel: 2,
        carriedCash: 500,
        maxCapacity: 1000,
        activeAction: 'spend',
      });
      expect(player.getEquipmentState()).toMatchObject({
        mode: 'trolley',
        backpackTray: true,
        basket: true,
        trolleyGoldTrim: true,
        goldenHands: false,
        phone: false,
        visibleHands: 2,
      });

      // Smartphone-Banking am Einkaufswagen bleibt exakt 2 Hände (kein 3.-Hand-Artefakt)
      player.setPhoneOverlayActive(true, { instant: true });
      player.update(0.016, {
        permUpgrades: {
          moneyTrolley: 1,
          mobileBanking: 1,
        },
        billSizeLevel: 2,
        carriedCash: 500,
        maxCapacity: 1000,
        activeAction: 'spend',
      });
      expect(player.getEquipmentState()).toMatchObject({
        mode: 'trolley',
        phone: true,
        visibleHands: 2,
      });

      // Smartphone-Banking hebt das Handy kurz hoch, ohne eine 3. Hand zu spawnen!
      player.setPhoneOverlayActive(true, { instant: true });
      player.update(0.016, {
        permUpgrades: {
          forkliftPallet: 1,
          hyperHands: 1,
          blackCard: 1,
          mobileBanking: 1,
        },
        billSizeLevel: 4,
        carriedCash: 900,
        maxCapacity: 1000,
        activeAction: 'pickup',
      });
      expect(player.getEquipmentState()).toMatchObject({
        mode: 'forklift',
        goldenHands: true,
        phone: true,
        visibleHands: 2,
      });
      player.setPhoneOverlayActive(false, { instant: true });
      player.update(0.016, {
        permUpgrades: {
          forkliftPallet: 1,
          hyperHands: 1,
          blackCard: 1,
          mobileBanking: 1,
        },
        billSizeLevel: 4,
        carriedCash: 900,
        maxCapacity: 1000,
        activeAction: 'pickup',
      });
      expect(player.getEquipmentState()).toMatchObject({
        mode: 'forklift',
        phone: false,
        visibleHands: 2,
      });

      // 2) Automatisierungs-Stufen (Trichter Lv. 1-5, Zubringer, Puffer, Auto-Kasse, Drohnen, Turbo-Rohrpost)
      const scene = new THREE.Scene();
      const auto = createAutomationSystem(scene);
      const shopAutomation = {
        kiosk: { stage1Level: 1, bufferLevel: 5, stage2Level: 5, stage3Level: 5 },
      };
      const baseStats = {
        beltsActive: true,
        elevatorActive: true,
        fullAutoInfra: true,
        fullAutoActive: true,
        quantumActive: true,
        speedMult: 2.0,
        funnelBufferCap: 5000,
      };
      for (const lv of [1, 2, 4, 5]) {
        expect(() =>
          auto.update(0.05, {
            stats: baseStats,
            unlockedShopIds: ['kiosk'],
            billSizeLevel: 2,
            activeZoneId: 'belt',
            spentThisTick: 100,
            shopAutomation,
            shopBuffers: { kiosk: 2000 },
            funnelBuffer: 1200,
            permUpgrades: {
              conveyorEG: lv,
              moneyElevator: 1,
              fullAutomation: 1,
              funnelFeeder: lv,
              logisticsSpeed: lv,
              logisticsCapacity: lv,
            },
          }),
        ).not.toThrow();
      }
      expect(() => auto.reset()).not.toThrow();

      // 2b) 3D-Pufferkiste, Boden-Auslauf-Rampe & Verkaufsautomat (Stufe 2) entnehmen & liefern an Tresen (auch ohne Stufe 3!)
      const delivered = [];
      const stage2OnlyAuto = {
        kiosk: { stage1Level: 1, bufferLevel: 2, stage2Level: 2, stage3Level: 0 },
        supercar: { stage1Level: 1, bufferLevel: 1, stage2Level: 1, stage3Level: 0 },
      };
      const stage2Stats = {
        beltsActive: true,
        elevatorActive: true,
        fullAutoInfra: false,
        fullAutoActive: false,
        quantumActive: false,
        speedMult: 1.0,
        funnelBufferCap: 5000,
      };
      auto.notifyManualFeed();
      let sawArmBundle = false;
      let sawCounterBundle = false;
      for (let i = 0; i < 40; i++) {
        auto.update(0.05, {
          stats: stage2Stats,
          unlockedShopIds: ['kiosk', 'supercar'],
          billSizeLevel: 2,
          activeZoneId: null,
          spentThisTick: 50,
          shopAutomation: stage2OnlyAuto,
          shopBuffers: { kiosk: 1500, supercar: 4000 },
          funnelBuffer: 0,
          permUpgrades: { conveyorEG: 1, moneyElevator: 1 },
          onDeliverFX: (from, to, shop) => delivered.push({ from: from.clone(), to: to.clone(), shopId: shop?.id }),
        });
        const ks = auto.getShopRigDebugState('kiosk');
        if (ks.armBundleVisible) sawArmBundle = true;
        if (ks.counterBundleVisible) sawCounterBundle = true;
      }
      expect(sawArmBundle).toBe(true);
      expect(sawCounterBundle).toBe(true);
      expect(delivered.some((d) => d.shopId === 'kiosk')).toBe(true);
      expect(delivered.some((d) => d.shopId === 'supercar')).toBe(true);
      auto.reset();
      expect(auto.getShopRigDebugState('kiosk')).toMatchObject({
        visible: false,
        machineVisible: false,
        armBundleVisible: false,
        counterBundleVisible: false,
        armPhase: 0,
      });

      // 3) Welt-Upgrades (Rolltreppen-Reparatur, Rolltreppen-Express, Pylonen, Straßen-Absperrung)
      const world = buildMallWorld(new THREE.Scene());
      expect(world.getUpgradeVisualState()).toEqual({
        escalatorExpress: false,
        policeCones: false,
        trafficJamBarrier: false,
      });
      // Ohne escalatorRepair bleibt der Express-Effekt auf den gesperrten Rolltreppen aus
      world.syncPermUpgrades({ escalatorExpress: 1 });
      expect(world.getUpgradeVisualState()).toEqual({
        escalatorExpress: false,
        policeCones: false,
        trafficJamBarrier: false,
      });
      world.syncPermUpgrades({ escalatorRepair: 1, escalatorExpress: 1, policeDelay: 1, trafficJam: 1 });
      expect(world.getUpgradeVisualState()).toEqual({
        escalatorExpress: true,
        policeCones: true,
        trafficJamBarrier: true,
      });
      world.syncPermUpgrades({});
      expect(world.getUpgradeVisualState()).toEqual({
        escalatorExpress: false,
        policeCones: false,
        trafficJamBarrier: false,
      });
    } finally {
      globalThis.document = origDocument;
      globalThis.Image = origImage;
      globalThis.window = origWindow;
    }
  });

  it('erkennt Interaktionskreise über die Wagen-/Hubwagen-Position mit Vorrang vor der Spielerposition', () => {
    const origDocument = globalThis.document;
    const origImage = globalThis.Image;
    const origWindow = globalThis.window;
    const fakeCtx = new Proxy(
      {},
      {
        get: (_, k) => {
          if (k === 'measureText') return () => ({ width: 50 });
          if (k === 'createLinearGradient' || k === 'createRadialGradient') {
            return () => ({ addColorStop() {} });
          }
          return () => {};
        },
      },
    );
    globalThis.document = {
      createElement: () => ({ width: 256, height: 256, getContext: () => fakeCtx }),
    };
    globalThis.Image = class {
      set src(_) {}
    };
    globalThis.window = { devicePixelRatio: 1 };
    try {
      const camera = new THREE.PerspectiveCamera(72, 16 / 9, 0.1, 185);
      const player = createPlayerController(camera);

      // Kiosk-Tresen-Zone vs. Pufferkisten-Zone mit aktiv geschobenem Einkaufswagen (yaw = 0 -> Blick -Z)
      const kiosk = SHOP_LAYOUTS.kiosk;
      const dynState = {
        permUpgrades: { conveyorEG: 1, moneyTrolley: 1 },
        shopAutomation: { kiosk: { stage1Level: 1 } },
        unlockedShopIds: ['kiosk'],
      };

      // 1) Spieler steht außerhalb des Trichters (maxZ/radius), aber der Einkaufswagen ragt hinein
      const belt = WORLD_CONFIG.beltUnloadZone;
      player.pos.set(belt.x, 0, belt.z + belt.radius + 0.45);
      player.update(0.016, {
        permUpgrades: dynState.permUpgrades,
        shopAutomation: dynState.shopAutomation,
        unlockedShopIds: dynState.unlockedShopIds,
        billSizeLevel: 0,
        carriedCash: 100,
        maxCapacity: 500,
        activeAction: null,
        parkedCarrier: null,
      });
      expect(player.detectActiveZone(dynState)?.type).toBe('belt');

      // 2) Ist der Wagen abgestellt, zählt wieder nur die Spielerposition -> außerhalb
      player.update(0.016, {
        permUpgrades: dynState.permUpgrades,
        shopAutomation: dynState.shopAutomation,
        unlockedShopIds: dynState.unlockedShopIds,
        billSizeLevel: 0,
        carriedCash: 100,
        maxCapacity: 500,
        activeAction: null,
        parkedCarrier: { type: 'trolley', x: 0, y: 0, z: 0, yaw: 0, cash: 50 },
      });
      expect(player.detectActiveZone(dynState)).toBeNull();

      // 3) Konfliktfall: Spieler steht noch im Kiosk-Tresen-Kreis, Wagen steht vorne im Pufferkisten-Kreis -> Wagen gewinnt
      player.pos.set(kiosk.zoneX, 0, kiosk.zoneZ - 1.35);
      const conflictZone = player.detectActiveZone({
        ...dynState,
        carryingCarrierType: 'forklift',
      });
      expect(conflictZone?.type).toBe('shopBuffer');
      expect(conflictZone?.id).toBe('kiosk');

      // Ohne Wagen am selben Punkt -> Tresen-Kreis
      const footZone = player.detectActiveZone({
        ...dynState,
        carryingCarrierType: 'hand',
      });
      expect(footZone?.type).toBe('shop');
      expect(footZone?.id).toBe('kiosk');
    } finally {
      globalThis.document = origDocument;
      globalThis.Image = origImage;
      globalThis.window = origWindow;
    }
  });
});
