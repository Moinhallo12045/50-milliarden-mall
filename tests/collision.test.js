import { describe, expect, it } from 'vitest';
import { MALL_RELICS } from '../src/economy.js';
import {
  PLAYER_RADIUS,
  createEscalatorObstacles,
  resolveOrientedBoxCollision,
  resolvePlayerSurfaceMovement,
} from '../src/player.js';
import { WORLD_CONFIG } from '../src/world.js';

describe('collision hitboxes – Rolltreppen-EG-Abdichtung & gedrehte Truck-OBB', () => {
  const obstacles = createEscalatorObstacles(WORLD_CONFIG);

  it('dichtet beide Rolltreppen im EG von den Seiten und von hinten komplett ab', () => {
    // Seitliches Anlaufen an die linke & rechte Rolltreppe (auf gesamter Länge inkl. Kammplatten-Bereich!)
    for (const zTest of [-2.4, -3.5, -5.0, -12.0, -19.8]) {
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

    // Von hinten (unter der Rolltreppe bei Z = -21.5 -> -20.0) nicht durchlaufbar!
    const posBackL = { x: -4.1, y: 0, z: -20.0 };
    const surfBackL = resolvePlayerSurfaceMovement(posBackL, 'ground', -4.1, -21.6, WORLD_CONFIG, obstacles);
    expect(surfBackL).toBe('ground');
    expect(posBackL.z).toBeLessThanOrEqual(WORLD_CONFIG.rampEndZ - 0.15 - PLAYER_RADIUS + 0.01);

    const posBackR = { x: 4.1, y: 0, z: -20.0 };
    const surfBackR = resolvePlayerSurfaceMovement(posBackR, 'ground', 4.1, -21.6, WORLD_CONFIG, obstacles);
    expect(surfBackR).toBe('ground');
    expect(posBackR.z).toBeLessThanOrEqual(WORLD_CONFIG.rampEndZ - 0.15 - PLAYER_RADIUS + 0.01);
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
});
