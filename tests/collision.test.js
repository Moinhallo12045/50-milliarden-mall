import { describe, expect, it } from 'vitest';
import { MALL_RELICS } from '../src/economy.js';
import {
  PLAYER_RADIUS,
  createEscalatorObstacles,
  resolveBoxCollision,
  resolveCircleCollision,
  resolveOrientedBoxCollision,
  resolvePlayerSurfaceMovement,
} from '../src/player.js';
import { SHOP_LAYOUTS, WORLD_CONFIG } from '../src/world.js';

describe('collision hitboxes – Rolltreppen-EG-Abdichtung & gedrehte Truck-OBB', () => {
  const obstacles = createEscalatorObstacles(WORLD_CONFIG);

  it('dichtet den flachen vorderen Rolltreppen-Bereich ab und erlaubt im hohen hinteren Bereich Unterlaufen im EG', () => {
    // Seitliches Anlaufen im flachen vorderen Bereich (inkl. Kammplatten-Bereich bis vor underClearZ)
    for (const zTest of [-2.4, -3.5, -5.0, -12.0]) {
      // Von rechts (Mittelgang X = -1.5) seitlich in die linke Rolltreppe (-5.6 .. -2.6) laufen
      const posL = { x: -2.9, y: 0, z: zTest };
      const nextSurfL = resolvePlayerSurfaceMovement(posL, 'ground', -1.8, zTest, WORLD_CONFIG, obstacles);
      expect(nextSurfL).toBe('ground');
      expect(posL.x).toBeGreaterThanOrEqual(WORLD_CONFIG.leftRampX.max + PLAYER_RADIUS - 0.01);

      // Von links (Mittelgang X = +1.5) seitlich in die rechte Rolltreppe (+2.6 .. +5.6) laufen
      const posR = { x: 2.9, y: 0, z: zTest };
      const nextSurfR = resolvePlayerSurfaceMovement(posR, 'ground', 1.8, zTest, WORLD_CONFIG, obstacles);
      expect(nextSurfR).toBe('ground');
      expect(posR.x).toBeLessThanOrEqual(WORLD_CONFIG.rightRampX.min - PLAYER_RADIUS + 0.01);
    }

    // Im hohen hinteren Bereich (Kopffreiheit >= 2,4 m, hinter underClearZ) ist Unterlaufen im EG frei!
    const underZ = -18.5;
    expect(underZ).toBeLessThan(obstacles.underClearZ);
    const posUnderL = { x: -4.1, y: 0, z: underZ };
    const surfUnderL = resolvePlayerSurfaceMovement(posUnderL, 'ground', -4.1, -21.2, WORLD_CONFIG, obstacles);
    expect(surfUnderL).toBe('ground');
    expect(posUnderL.z).toBeCloseTo(underZ, 4);

    const posUnderR = { x: 4.1, y: 0, z: underZ };
    const surfUnderR = resolvePlayerSurfaceMovement(posUnderR, 'ground', 4.1, -21.2, WORLD_CONFIG, obstacles);
    expect(surfUnderR).toBe('ground');
    expect(posUnderR.z).toBeCloseTo(underZ, 4);

    // Vorne an der Unterlauf-Grenze blockt der flache Trägerkörper wieder sauber ab
    const posStopL = { x: -4.1, y: 0, z: obstacles.underClearZ + 0.4 };
    resolvePlayerSurfaceMovement(posStopL, 'ground', -4.1, obstacles.underClearZ - 0.5, WORLD_CONFIG, obstacles);
    expect(posStopL.z).toBeLessThanOrEqual(obstacles.underClearZ - PLAYER_RADIUS + 0.01);
  });

  it('erlaubt weiterhin sauberes frontales Betreten der Rolltreppen im EG & OG', () => {
    // Frontales Betreten der rechten Hoch-Rolltreppe im EG (innerhalb X = 2.6..5.6)
    const posUp = { x: 4.1, y: 0, z: WORLD_CONFIG.rampStartZ - 0.25 };
    const nextUp = resolvePlayerSurfaceMovement(
      posUp,
      'ground',
      4.1,
      WORLD_CONFIG.rampStartZ + 0.4,
      WORLD_CONFIG,
      obstacles,
    );
    expect(nextUp).toBe('rightRamp');

    // Frontales Betreten der linken Runter-Rolltreppe im OG
    const posDown = { x: -4.1, y: WORLD_CONFIG.floor2Y, z: WORLD_CONFIG.rampEndZ + 0.25 };
    const nextDown = resolvePlayerSurfaceMovement(
      posDown,
      'upper',
      -4.1,
      WORLD_CONFIG.rampEndZ - 0.4,
      WORLD_CONFIG,
      obstacles,
    );
    expect(nextDown).toBe('leftRamp');
  });

  it('passt die gedrehte Truck-OBB exakt an Karosserie, Abholzone & Akte #1 an', () => {
    const truck = WORLD_CONFIG.truckObstacle;
    expect(truck.rotY).toBeCloseTo(-0.75, 5);

    // Mitten in der Transporter-Karosserie -> wird sauber herausgeschoben
    const insideCenter = { x: truck.centerX, y: 0, z: truck.centerZ };
    expect(resolveOrientedBoxCollision(insideCenter, truck, PLAYER_RADIUS)).toBe(true);
    expect(Math.hypot(insideCenter.x - truck.centerX, insideCenter.z - truck.centerZ)).toBeGreaterThan(1.5);

    // Pickup-Zone hinter dem offenen Heck bleibt komplett frei begehbar
    const pickupPos = { x: WORLD_CONFIG.pickupZone.x, y: 0, z: WORLD_CONFIG.pickupZone.z };
    expect(resolveOrientedBoxCollision(pickupPos, truck, PLAYER_RADIUS)).toBe(false);

    // Akte #1 links neben dem Transporter (-10.8, 7.2) bleibt komplett erreichbar
    const relic1 = MALL_RELICS.find((r) => r.id === 'akte_van');
    const relicPos = { x: relic1.x, y: 0, z: relic1.z };
    expect(resolveOrientedBoxCollision(relicPos, truck, PLAYER_RADIUS)).toBe(false);

    // Leerer Raum an der früher blockierten AABB-Ecke (-9.5, 3.2) ist jetzt frei begehbar!
    const oldFalseCorner = { x: -9.5, y: 0, z: 3.2 };
    expect(resolveOrientedBoxCollision(oldFalseCorner, truck, PLAYER_RADIUS)).toBe(false);
  });

  it('verhindert Seiten-Snaps beim Ausstieg aus den Rolltreppen, blockiert den Aufzug im OG und öffnet Thomas’ Pausenraum', () => {
    // Auf der linken/rechten Rolltreppe hält der Clamp den Spieler sauber frei von den Seiten-Hitboxen
    const onLeft = { x: WORLD_CONFIG.leftRampX.min + 0.1, y: 2, z: -10 };
    expect(resolvePlayerSurfaceMovement(onLeft, 'leftRamp', -4.1, -10, WORLD_CONFIG, obstacles)).toBe('leftRamp');
    expect(onLeft.x).toBeGreaterThanOrEqual(WORLD_CONFIG.leftRampX.min + 0.65);

    const onRight = { x: WORLD_CONFIG.rightRampX.max - 0.1, y: 2, z: -10 };
    expect(resolvePlayerSurfaceMovement(onRight, 'rightRamp', 4.1, -10, WORLD_CONFIG, obstacles)).toBe('rightRamp');
    expect(onRight.x).toBeLessThanOrEqual(WORLD_CONFIG.rightRampX.max - 0.65);

    // Aufzugsschacht wird auch im 1. OG sauber abgeblockt
    const inUpperElev = { x: 0, y: WORLD_CONFIG.floor2Y, z: WORLD_CONFIG.rampEndZ - 0.2 };
    expect(resolvePlayerSurfaceMovement(inUpperElev, 'upper', 0, -22, WORLD_CONFIG, obstacles)).toBe('upper');
    expect(inUpperElev.z).toBeLessThanOrEqual(WORLD_CONFIG.elevatorObstacle.minZ - PLAYER_RADIUS + 0.01);

    // Durch die offene Tür im EG kann der Spieler in Thomas’ Pausenraum laufen und bleibt in den Wänden
    const br = WORLD_CONFIG.thomasBreakRoom;
    const entering = { x: 14.5, y: 0, z: -19.0 };
    expect(resolvePlayerSurfaceMovement(entering, 'ground', 11.8, -19.0, WORLD_CONFIG, obstacles)).toBe('ground');
    expect(entering.x).toBeCloseTo(14.5, 2);

    const againstBackWall = { x: 25.0, y: 0, z: -30.0 };
    resolvePlayerSurfaceMovement(againstBackWall, 'ground', 15.0, -19.0, WORLD_CONFIG, obstacles);
    expect(againstBackWall.x).toBeLessThanOrEqual(br.roomMaxX + 0.01);
    expect(againstBackWall.z).toBeGreaterThanOrEqual(br.roomMinZ - 0.01);
  });

  it('blockt alle neuen Deko-, Möbel-, Pausenraum-Glaswand- und Geheimkammer-Hitboxes sauber', () => {
    // Runde Brunnen- & Terminal-Kreiskollision
    const inFountain = { x: 0.4, y: 0, z: -34.5 };
    expect(resolveCircleCollision(inFountain, WORLD_CONFIG.fountainCircle, PLAYER_RADIUS)).toBe(true);
    expect(Math.hypot(inFountain.x, inFountain.z + 34.5)).toBeGreaterThanOrEqual(
      WORLD_CONFIG.fountainCircle.radius + PLAYER_RADIUS - 0.01,
    );
    const inTerminal = { x: 7.2, y: 0, z: 5.1 };
    expect(resolveCircleCollision(inTerminal, WORLD_CONFIG.terminalCircle, PLAYER_RADIUS)).toBe(true);
    expect(Math.hypot(inTerminal.x - 7.2, inTerminal.z - 5.1)).toBeGreaterThanOrEqual(
      WORLD_CONFIG.terminalCircle.radius + PLAYER_RADIUS - 0.01,
    );

    // Alle 4 EG-Palmenkübel schieben den Spieler raus
    for (const circle of WORLD_CONFIG.groundCircles) {
      const p = { x: circle.x, y: 0, z: circle.z };
      expect(resolveCircleCollision(p, circle, PLAYER_RADIUS)).toBe(true);
      expect(Math.hypot(p.x - circle.x, p.z - circle.z)).toBeGreaterThanOrEqual(
        circle.radius + PLAYER_RADIUS - 0.01,
      );
    }

    // EG-Bänke, Spezi-Kiste, Geheimkammer-Möbel & OG-Hindernisse blocken
    for (const box of WORLD_CONFIG.groundObstacles) {
      const p = { x: (box.minX + box.maxX) / 2, y: 0, z: (box.minZ + box.maxZ) / 2 };
      expect(resolveBoxCollision(p, box, PLAYER_RADIUS)).toBe(true);
    }
    for (const box of WORLD_CONFIG.upperObstacles) {
      const p = { x: (box.minX + box.maxX) / 2, y: WORLD_CONFIG.floor2Y, z: (box.minZ + box.maxZ) / 2 };
      expect(resolveBoxCollision(p, box, PLAYER_RADIUS)).toBe(true);
    }

    // Thomas’ Pausenraum: Front-Glaswände von innen nicht durchlaufbar!
    const throughNorthGlass = { x: 13.0, y: 0, z: -21.2 };
    resolvePlayerSurfaceMovement(throughNorthGlass, 'ground', 14.5, -21.2, WORLD_CONFIG, obstacles);
    expect(throughNorthGlass.x).toBeGreaterThanOrEqual(13.38 + PLAYER_RADIUS - 0.01);

    const throughSouthGlass = { x: 13.0, y: 0, z: -16.8 };
    resolvePlayerSurfaceMovement(throughSouthGlass, 'ground', 14.5, -16.8, WORLD_CONFIG, obstacles);
    expect(throughSouthGlass.x).toBeGreaterThanOrEqual(13.38 + PLAYER_RADIUS - 0.01);

    // Offene Pausenraum-Tür bleibt komplett begehbar!
    const outDoor = { x: 12.6, y: 0, z: -19.0 };
    resolvePlayerSurfaceMovement(outDoor, 'ground', 14.4, -19.0, WORLD_CONFIG, obstacles);
    expect(outDoor.x).toBeCloseTo(12.6, 2);
  });

  it('lässt alle 5 Akten, alle 7 Laden-Zonen und alle Interaktionszonen komplett erreichbar', () => {
    const checkFree = (x, z, floor) => {
      const list = floor === 2 ? WORLD_CONFIG.upperObstacles : WORLD_CONFIG.groundObstacles;
      for (const box of list) {
        const probe = { x, z };
        expect(resolveBoxCollision(probe, box, 0.05)).toBe(false);
      }
      if (floor !== 2) {
        for (const circle of [WORLD_CONFIG.fountainCircle, WORLD_CONFIG.terminalCircle, ...WORLD_CONFIG.groundCircles]) {
          const probe = { x, z };
          expect(resolveCircleCollision(probe, circle, 0.05)).toBe(false);
        }
      }
    };

    for (const relic of MALL_RELICS) {
      checkFree(relic.x, relic.z, relic.floor);
    }
    for (const layout of Object.values(SHOP_LAYOUTS)) {
      checkFree(layout.zoneX, layout.zoneZ, layout.floor);
    }
    checkFree(WORLD_CONFIG.pickupZone.x, WORLD_CONFIG.pickupZone.z, 1);
    checkFree(WORLD_CONFIG.terminalZone.x, WORLD_CONFIG.terminalZone.z, 1);
    checkFree(WORLD_CONFIG.slotZone.x, WORLD_CONFIG.slotZone.z, 1);
    checkFree(WORLD_CONFIG.secretDealZone.x, WORLD_CONFIG.secretDealZone.z, 1);
  });

  it('aktiviert Trichter-, Laden-Puffer- und Auto-Kassen-Hitboxen dynamisch nur im gebauten Zustand', () => {
    const allUnlocked = Object.keys(SHOP_LAYOUTS);
    const fullShopAuto = Object.fromEntries(
      allUnlocked.map((id) => [id, { stage1Level: 1, stage2Level: 1, stage3Level: 0 }]),
    );
    const stage1OnlyAuto = Object.fromEntries(
      allUnlocked.map((id) => [id, { stage1Level: 1, stage2Level: 0, stage3Level: 0 }]),
    );

    // Ohne conveyorEG ist der Trichter komplett durchlaufbar
    const noFunnel = { x: 0, y: 0, z: -4.2 };
    resolvePlayerSurfaceMovement(noFunnel, 'ground', 0, -2.5, WORLD_CONFIG, obstacles, {
      permUpgrades: { conveyorEG: 0 },
      shopAutomation: fullShopAuto,
      unlockedShopIds: allUnlocked,
    });
    expect(noFunnel.x).toBe(0);
    expect(noFunnel.z).toBeCloseTo(-4.2, 2);

    // Mit conveyorEG >= 1 schiebt der Trichter den Spieler heraus
    const withFunnel = { x: 0, y: 0, z: -4.2 };
    resolvePlayerSurfaceMovement(withFunnel, 'ground', 0, -2.5, WORLD_CONFIG, obstacles, {
      permUpgrades: { conveyorEG: 1 },
      shopAutomation: fullShopAuto,
      unlockedShopIds: allUnlocked,
    });
    expect(
      withFunnel.z >= WORLD_CONFIG.funnelObstacle.maxZ + PLAYER_RADIUS - 0.01 ||
        withFunnel.z <= WORLD_CONFIG.funnelObstacle.minZ - PLAYER_RADIUS + 0.01 ||
        Math.abs(withFunnel.x) >= WORLD_CONFIG.funnelObstacle.maxX + PLAYER_RADIUS - 0.01,
    ).toBe(true);

    // Kiosk-Puffer (St. 1) & Auto-Kasse (St. 2) im EG: erst blockiert, wenn gebaut & freigeschaltet
    const kioskBuf = WORLD_CONFIG.shopAutomationObstacles.kiosk.bufferBox;
    const kioskMac = WORLD_CONFIG.shopAutomationObstacles.kiosk.machineBox;
    const kioskBufProbeLocked = { x: (kioskBuf.minX + kioskBuf.maxX) / 2, y: 0, z: -8.0 };
    resolvePlayerSurfaceMovement(kioskBufProbeLocked, 'ground', 10.4, -8.0, WORLD_CONFIG, obstacles, {
      permUpgrades: { conveyorEG: 1 },
      shopAutomation: stage1OnlyAuto,
      unlockedShopIds: [],
    });
    expect(kioskBufProbeLocked.x).toBeCloseTo((kioskBuf.minX + kioskBuf.maxX) / 2, 2);

    const kioskBufProbeBuilt = { x: kioskBuf.minX + 0.1, y: 0, z: -8.0 };
    resolvePlayerSurfaceMovement(kioskBufProbeBuilt, 'ground', 10.4, -8.0, WORLD_CONFIG, obstacles, {
      permUpgrades: { conveyorEG: 1 },
      shopAutomation: stage1OnlyAuto,
      unlockedShopIds: ['kiosk'],
    });
    expect(kioskBufProbeBuilt.x).toBeLessThanOrEqual(kioskBuf.minX - PLAYER_RADIUS + 0.01);

    // Auto-Kasse (St. 2) unabhängig vom Puffer prüfen: bei nur St. 1 durchlaufbar, bei St. 2 fest
    const machineOnlyConfig = {
      ...WORLD_CONFIG,
      shopAutomationObstacles: {
        ...WORLD_CONFIG.shopAutomationObstacles,
        kiosk: {
          ...WORLD_CONFIG.shopAutomationObstacles.kiosk,
          bufferBox: { minX: 99, maxX: 100, minZ: 99, maxZ: 100 },
        },
      },
    };
    const kioskMacStage1 = { x: 12.1, y: 0, z: -8.0 };
    resolvePlayerSurfaceMovement(kioskMacStage1, 'ground', 10.4, -8.0, machineOnlyConfig, obstacles, {
      permUpgrades: { conveyorEG: 1 },
      shopAutomation: stage1OnlyAuto,
      unlockedShopIds: ['kiosk'],
    });
    expect(kioskMacStage1.x).toBeCloseTo(12.1, 2);

    const kioskMacOnlyStage2 = { x: 12.1, y: 0, z: -8.0 };
    resolvePlayerSurfaceMovement(kioskMacOnlyStage2, 'ground', 10.4, -8.0, machineOnlyConfig, obstacles, {
      permUpgrades: { conveyorEG: 1 },
      shopAutomation: fullShopAuto,
      unlockedShopIds: ['kiosk'],
    });
    expect(kioskMacOnlyStage2.x).toBeLessThanOrEqual(kioskMac.minX - PLAYER_RADIUS + 0.01);

    const kioskMacStage2 = { x: kioskMac.minX + 0.1, y: 0, z: -8.0 };
    resolvePlayerSurfaceMovement(kioskMacStage2, 'ground', 10.4, -8.0, WORLD_CONFIG, obstacles, {
      permUpgrades: { conveyorEG: 1 },
      shopAutomation: fullShopAuto,
      unlockedShopIds: ['kiosk'],
    });
    expect(kioskMacStage2.x).toBeLessThanOrEqual(kioskBuf.minX - PLAYER_RADIUS + 0.01);

    // OG Space: erst mit moneyElevator >= 1 fest
    const spaceBuf = WORLD_CONFIG.shopAutomationObstacles.space.bufferBox;
    const spaceProbeNoElev = { x: 0, y: WORLD_CONFIG.floor2Y, z: (spaceBuf.minZ + spaceBuf.maxZ) / 2 };
    resolvePlayerSurfaceMovement(spaceProbeNoElev, 'upper', 0, -50.2, WORLD_CONFIG, obstacles, {
      permUpgrades: { conveyorEG: 1, moneyElevator: 0 },
      shopAutomation: fullShopAuto,
      unlockedShopIds: allUnlocked,
    });
    expect(spaceProbeNoElev.z).toBeCloseTo((spaceBuf.minZ + spaceBuf.maxZ) / 2, 2);

    const spaceProbeBuilt = { x: 0, y: WORLD_CONFIG.floor2Y, z: (spaceBuf.minZ + spaceBuf.maxZ) / 2 };
    resolvePlayerSurfaceMovement(spaceProbeBuilt, 'upper', 0, -50.2, WORLD_CONFIG, obstacles, {
      permUpgrades: { conveyorEG: 1, moneyElevator: 1 },
      shopAutomation: fullShopAuto,
      unlockedShopIds: allUnlocked,
    });
    expect(spaceProbeBuilt.z).toBeGreaterThanOrEqual(spaceBuf.maxZ + PLAYER_RADIUS - 0.01);

    // Stehpunkt rund um den Trichter & alle 7 Laden-Zonen bleiben trotz aktiver Automatik komplett frei
    const dynamicAllOn = {
      permUpgrades: { conveyorEG: 1, moneyElevator: 1 },
      shopAutomation: fullShopAuto,
      unlockedShopIds: allUnlocked,
    };
    const beltStand = { x: 0, y: 0, z: -2.6 };
    resolvePlayerSurfaceMovement(beltStand, 'ground', 0, -2.6, WORLD_CONFIG, obstacles, dynamicAllOn);
    expect(beltStand.x).toBeCloseTo(0, 2);
    expect(beltStand.z).toBeCloseTo(-2.6, 2);
    expect(Math.hypot(beltStand.x - WORLD_CONFIG.beltUnloadZone.x, beltStand.z - WORLD_CONFIG.beltUnloadZone.z)).toBeLessThanOrEqual(
      WORLD_CONFIG.beltUnloadZone.radius,
    );

    for (const layout of Object.values(SHOP_LAYOUTS)) {
      const p = { x: layout.zoneX, y: layout.y, z: layout.zoneZ };
      const surf = layout.floor === 2 ? 'upper' : 'ground';
      resolvePlayerSurfaceMovement(p, surf, layout.zoneX, layout.zoneZ, WORLD_CONFIG, obstacles, dynamicAllOn);
      expect(p.x).toBeCloseTo(layout.zoneX, 2);
      expect(p.z).toBeCloseTo(layout.zoneZ, 2);
    }
  });

  it('sichert Wand-Säulen, umgekippten Kübel, Geheimkammer-Wände, Hecktüren, OG-Geländer und Einstiegs-Kanten ab', () => {
    // Alle 12 Wand-Säulen verhindern Clipping im EG & 1. OG
    expect(WORLD_CONFIG.wallPillarCircles).toHaveLength(12);
    for (const pillar of WORLD_CONFIG.wallPillarCircles) {
      const blockingPot = WORLD_CONFIG.groundCircles.find(
        (pot) => Math.hypot(pot.x - pillar.x, pot.z - pillar.z) < pot.radius + pillar.radius + PLAYER_RADIUS * 2,
      );
      if (blockingPot) {
        // Hinter diesen beiden Säulen steht ein Palmenkübel im schmalen Spalt -> Spieler wird vom Kübel abgewiesen
        const pBlocked = { x: blockingPot.x, y: 0, z: blockingPot.z };
        resolvePlayerSurfaceMovement(pBlocked, 'ground', 0, blockingPot.z, WORLD_CONFIG, obstacles);
        expect(Math.hypot(pBlocked.x - blockingPot.x, pBlocked.z - blockingPot.z)).toBeGreaterThanOrEqual(
          blockingPot.radius + PLAYER_RADIUS - 0.01,
        );
      } else {
        const pGround = { x: pillar.x < 0 ? -12.35 : 12.35, y: 0, z: pillar.z };
        resolvePlayerSurfaceMovement(pGround, 'ground', 0, pillar.z, WORLD_CONFIG, obstacles);
        expect(Math.hypot(pGround.x - pillar.x, pGround.z - pillar.z)).toBeGreaterThanOrEqual(
          pillar.radius + PLAYER_RADIUS - 0.01,
        );
      }

      if (pillar.z <= -22.0) {
        const pUpper = { x: pillar.x < 0 ? -12.35 : 12.35, y: WORLD_CONFIG.floor2Y, z: pillar.z };
        resolvePlayerSurfaceMovement(pUpper, 'upper', pillar.x < 0 ? -8 : 8, pillar.z, WORLD_CONFIG, obstacles);
        expect(Math.hypot(pUpper.x - pillar.x, pUpper.z - pillar.z)).toBeGreaterThanOrEqual(
          pillar.radius + PLAYER_RADIUS - 0.01,
        );
      }
    }

    // Umgekippter Deko-Kübel am rechten Rand des Crash-Durchbruchs
    const pot = WORLD_CONFIG.groundCircles.find((c) => Math.abs(c.x + 3.45) < 0.01 && Math.abs(c.z - 9.95) < 0.01);
    expect(pot).toBeTruthy();
    const inPot = { x: pot.x, y: 0, z: pot.z };
    resolvePlayerSurfaceMovement(inPot, 'ground', -2.0, 9.5, WORLD_CONFIG, obstacles);
    expect(Math.hypot(inPot.x - pot.x, inPot.z - pot.z)).toBeGreaterThanOrEqual(pot.radius + PLAYER_RADIUS - 0.01);

    // Erweiterte Geheimkammer (-17.65, -32.05..-27.95) & Anti-Tunneling an den Westwand-Flanken
    expect(WORLD_CONFIG.secretPassage.chamberMinX).toBe(-17.65);
    const deepSecretNorth = { x: -15.6, y: 0, z: -31.9 };
    resolvePlayerSurfaceMovement(deepSecretNorth, 'ground', -15.0, -30.5, WORLD_CONFIG, obstacles);
    expect(deepSecretNorth.x).toBeCloseTo(-15.6, 2);
    expect(deepSecretNorth.z).toBeCloseTo(-31.9, 2);

    const deepSecretSouth = { x: -15.6, y: 0, z: -28.1 };
    resolvePlayerSurfaceMovement(deepSecretSouth, 'ground', -15.0, -30.0, WORLD_CONFIG, obstacles);
    expect(deepSecretSouth.x).toBeCloseTo(-15.6, 2);
    expect(deepSecretSouth.z).toBeCloseTo(-28.1, 2);

    const throughFlankNorth = { x: -13.0, y: 0, z: -31.9 };
    resolvePlayerSurfaceMovement(throughFlankNorth, 'ground', -14.8, -31.9, WORLD_CONFIG, obstacles);
    expect(throughFlankNorth.x).toBeLessThanOrEqual(-13.38 - PLAYER_RADIUS + 0.01);

    const throughFlankSouth = { x: -13.0, y: 0, z: -28.1 };
    resolvePlayerSurfaceMovement(throughFlankSouth, 'ground', -14.8, -28.1, WORLD_CONFIG, obstacles);
    expect(throughFlankSouth.x).toBeLessThanOrEqual(-13.38 - PLAYER_RADIUS + 0.01);

    // Weit geöffnete Transporter-Hecktüren blockieren, Abholzone bleibt frei
    expect(WORLD_CONFIG.truckDoorObstacles).toHaveLength(2);
    for (const door of WORLD_CONFIG.truckDoorObstacles) {
      const localMidZ = (door.minZ + door.maxZ) / 2;
      const localMidX = (door.minX + door.maxX) / 2;
      const cos = Math.cos(door.rotY);
      const sin = Math.sin(door.rotY);
      const wx = door.centerX + localMidX * cos + localMidZ * sin;
      const wz = door.centerZ - localMidX * sin + localMidZ * cos;
      const probe = { x: wx, y: 0, z: wz };
      expect(resolveOrientedBoxCollision(probe, door, PLAYER_RADIUS)).toBe(true);
      const pickupProbe = { x: WORLD_CONFIG.pickupZone.x, y: 0, z: WORLD_CONFIG.pickupZone.z };
      expect(resolveOrientedBoxCollision(pickupProbe, door, PLAYER_RADIUS)).toBe(false);
    }

    // 1. OG Front-Glasgeländer stoppt Spieler bei Z <= -21.11 außerhalb der Rolltreppen
    const atUpperRail = { x: 8.0, y: WORLD_CONFIG.floor2Y, z: -20.8 };
    resolvePlayerSurfaceMovement(atUpperRail, 'upper', 8.0, -22.5, WORLD_CONFIG, obstacles);
    expect(atUpperRail.z).toBeLessThanOrEqual(-20.66 - PLAYER_RADIUS + 0.01);

    // EG blockSideEntry hakt vor der Kammplatte (Z = -1.85) nicht mehr seitlich ein
    const beforeComb = { x: 2.8, y: 0, z: -1.85 };
    resolvePlayerSurfaceMovement(beforeComb, 'ground', 1.8, -1.85, WORLD_CONFIG, obstacles);
    expect(beforeComb.x).toBeCloseTo(2.8, 2);
  });

  it('verhindert Teleports in Geheimkammer oder Pausenraum beim Sprint gegen Säulen oder Seitenwände', () => {
    const { bounds, secretPassage, thomasBreakRoom } = WORLD_CONFIG;

    // Sprint gegen jede West-Säule mit starkem Overshoot (-13.4) darf NIE in die Geheimkammer teleportieren
    for (const pillar of WORLD_CONFIG.wallPillarCircles.filter((p) => p.x < 0)) {
      const sprintWest = { x: -13.4, y: 0, z: pillar.z };
      resolvePlayerSurfaceMovement(sprintWest, 'ground', -11.5, pillar.z, WORLD_CONFIG, obstacles);
      expect(sprintWest.x).toBeGreaterThanOrEqual(bounds.minX - 0.01);
      expect(Math.abs(sprintWest.z - pillar.z)).toBeLessThan(1.5);
    }

    // Sprint von der Mall aus gegen die Westwand-Flanken links & rechts vom Poster (-31.8, -28.2)
    for (const flankZ of [-31.8, -28.2]) {
      const sprintFlank = { x: -13.3, y: 0, z: flankZ };
      resolvePlayerSurfaceMovement(sprintFlank, 'ground', -11.8, flankZ, WORLD_CONFIG, obstacles);
      expect(sprintFlank.x).toBeGreaterThanOrEqual(bounds.minX - 0.01);
      expect(sprintFlank.z).toBeCloseTo(flankZ, 1);
    }

    // Sprint gegen jede Ost-Säule mit starkem Overshoot (+13.4) darf NIE in Thomas’ Pausenraum teleportieren
    for (const pillar of WORLD_CONFIG.wallPillarCircles.filter((p) => p.x > 0)) {
      const sprintEast = { x: 13.4, y: 0, z: pillar.z };
      resolvePlayerSurfaceMovement(sprintEast, 'ground', 11.5, pillar.z, WORLD_CONFIG, obstacles);
      expect(sprintEast.x).toBeLessThanOrEqual(bounds.maxX + 0.01);
      expect(Math.abs(sprintEast.z - pillar.z)).toBeLessThan(1.5);
    }

    // Regulärer Durchgang durch das Huebenthaler-Poster & Thomas’ Tür funktioniert weiter einwandfrei
    const enterSecret = { x: -14.2, y: 0, z: -30.0 };
    resolvePlayerSurfaceMovement(enterSecret, 'ground', -11.8, -30.0, WORLD_CONFIG, obstacles);
    expect(enterSecret.x).toBeCloseTo(-14.2, 2);
    expect(enterSecret.x).toBeGreaterThanOrEqual(secretPassage.chamberMinX);

    const enterBreak = { x: 14.5, y: 0, z: -19.0 };
    resolvePlayerSurfaceMovement(enterBreak, 'ground', 11.8, -19.0, WORLD_CONFIG, obstacles);
    expect(enterBreak.x).toBeCloseTo(14.5, 2);
    expect(enterBreak.x).toBeLessThanOrEqual(thomasBreakRoom.roomMaxX);
  });

  it('verhindert 1.-OG-Balustraden-Tunneling, klemmt das OG-Frontgeländer sauber vor dem Abgrund & lässt die Privatinsel-Öffnung frei', () => {
    // 1. OG-Rolltreppen-Balustraden: Sprint aus dem 1. OG seitlich gegen den Schacht tunnelt nicht durch
    const tunnelLeft = { x: -3.8, y: WORLD_CONFIG.floor2Y, z: -20.5 };
    const surfLeft = resolvePlayerSurfaceMovement(
      tunnelLeft,
      'upper',
      -6.2,
      -20.5,
      WORLD_CONFIG,
      obstacles,
    );
    expect(surfLeft).toBe('upper');
    expect(tunnelLeft.x).toBeLessThanOrEqual(WORLD_CONFIG.leftRampX.min - PLAYER_RADIUS + 0.01);

    // 2. OG-Front-Glasgeländer: Auch bei hohem Sprint-Overshoot landet z niemals über rampEndZ hinaus
    const overshotFront = { x: 8.5, y: WORLD_CONFIG.floor2Y, z: -19.0 };
    const surfFront = resolvePlayerSurfaceMovement(
      overshotFront,
      'upper',
      8.5,
      -22.0,
      WORLD_CONFIG,
      obstacles,
    );
    expect(surfFront).toBe('upper');
    expect(overshotFront.z).toBeLessThanOrEqual(WORLD_CONFIG.rampEndZ + 0.001);

    // 3. Westwand-Säule bei z = -32.7 blockiert die Privatinsel-Öffnung (-42.1..-33.9) nicht mehr
    const westPillars = WORLD_CONFIG.wallPillarCircles.filter((p) => p.x < 0);
    expect(westPillars.some((p) => p.z < -33.9 && p.z > -42.1)).toBe(false);
    expect(westPillars.some((p) => Math.abs(p.z + 32.7) < 0.05)).toBe(true);

    // 4. Im Türschwellenbereich der Geheimkammer (-12.7) ohne Durchschreiten kein 1,23-m-Türrahmen-Teleport auf -13.83
    const alongWestWall = { x: -12.7, y: 0, z: -31.7 };
    resolvePlayerSurfaceMovement(alongWestWall, 'ground', -12.7, -30.5, WORLD_CONFIG, obstacles);
    expect(alongWestWall.x).toBeGreaterThan(-13.0);
    expect(alongWestWall.z).toBeGreaterThanOrEqual(WORLD_CONFIG.secretPassage.minZ - 0.01);
  });

  it('sperrt die Rolltreppen im EG bei escalatorRepair: 0 und öffnet sie ab escalatorRepair: 1', () => {
    const blockedPos = { x: 4.1, y: 0, z: WORLD_CONFIG.rampStartZ - 0.25 };
    const blockedSurf = resolvePlayerSurfaceMovement(
      blockedPos,
      'ground',
      4.1,
      WORLD_CONFIG.rampStartZ + 1.4,
      WORLD_CONFIG,
      obstacles,
      { permUpgrades: { escalatorRepair: 0 } },
    );
    expect(blockedSurf).toBe('ground');
    expect(blockedPos.z).toBeGreaterThanOrEqual(WORLD_CONFIG.rampStartZ + 0.85);

    const openPos = { x: 4.1, y: 0, z: WORLD_CONFIG.rampStartZ - 0.25 };
    const openSurf = resolvePlayerSurfaceMovement(
      openPos,
      'ground',
      4.1,
      WORLD_CONFIG.rampStartZ + 0.4,
      WORLD_CONFIG,
      obstacles,
      { permUpgrades: { escalatorRepair: 1 } },
    );
    expect(openSurf).toBe('rightRamp');
  });

  it('hält Einkaufswagen/Hubwagen per Front-Hitbox sauber vor dem Einwurf-Trichter', () => {
    const f = WORLD_CONFIG.funnelObstacle;
    const startZ = f.maxZ + 1.0; // Wagen (offset 0.82) ragt sonst in den Trichter
    const pos = { x: 0, y: 0, z: startZ };
    resolvePlayerSurfaceMovement(pos, 'ground', 0, startZ + 0.5, WORLD_CONFIG, obstacles, {
      permUpgrades: { conveyorEG: 1, moneyTrolley: 1 },
      carryingVehicle: true,
      yaw: 0, // Blick Richtung -Z (auf den Trichter)
    });
    const frontZ = pos.z - 0.82;
    expect(frontZ).toBeGreaterThanOrEqual(f.maxZ + 0.42 - 0.01);
  });
});
